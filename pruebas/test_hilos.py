"""Integración del visor y la herramienta local sobre una base descartable."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
import unittest
from unittest.mock import patch

import hilos
from servidor import create_app

HOST = "http://127.0.0.1:5091"
API = HOST + "/api/hilos"
CREATE = dict(action="create", piece="storyboard--llegada", token="a",
              concept="  Acceso  al muelle  ", point=[0, 100], text="Caso A")


class ThreadTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = Path(folder.name) / "privado" / "prueba.sqlite3"
        self.app = create_app(self.db)
        self.app.testing = True
        self.client = self.app.test_client()

    def post(self, payload, expected=200):
        result = self.client.post(API, json=payload, headers={"Origin": HOST})
        self.assertEqual(result.status_code, expected, result.data)
        if expected == 200:
            return result.json["id"]
        self.assertTrue(result.json["error"])

    def read(self):
        result = self.client.get(API)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.headers["Cache-Control"], "no-store")
        self.assertNotIn("Access-Control-Allow-Origin", result.headers)
        return result.json["threads"]

    def cli(self, *args, text=""):
        command = ["hilos.py", "--db", str(self.db), *map(str, args)]
        with patch("sys.argv", command), patch("sys.stdin", StringIO(text)), redirect_stdout(StringIO()) as out:
            hilos.main()
        return json.loads(out.getvalue())

    def test_history_and_restart(self):
        first = self.post(CREATE)
        self.post(dict(CREATE, token="b", piece="storyboard--amarre", point=None))
        item = self.read()[1]
        self.assertEqual(item["point"], [0, 100])
        self.assertEqual(item["concept"], "Acceso al muelle")
        self.assertEqual(item["events"][0]["author"], "user")
        self.assertNotIn("token", item["events"][0])
        for action, extra in [("move", {"concept": "Escala"}), ("close", {}), ("reopen", {})]:
            self.post(dict(id=first, last=item["events"][-1]["id"], token=action, action=action, **extra))
            item = self.read()[0]
            self.assertEqual(item["id"], first)
            self.assertEqual(item["closed"], action == "close")
            self.assertEqual(item["concept"], "Escala")
            if item["closed"]:
                self.post(dict(action="reply", id=first, token="c", last=item["events"][-1]["id"], text="C"), 409)
                self.assertNotIn(first, [row["id"] for row in self.cli("pendientes")])
        self.assertEqual([e["kind"] for e in item["events"]], ["message", "move", "close", "reopen"])
        self.assertEqual(self.cli("pendientes")[0]["id"], first)
        before = self.read()
        self.client = create_app(self.db).test_client()
        self.assertEqual(self.read(), before)

    def test_author_and_pending(self):
        self.post(dict(CREATE, author="codex"), 400)
        self.post(dict(CREATE, role="codex"), 400)
        self.assertEqual(self.read(), [])
        first = self.cli("incorporar", CREATE["piece"], "Ámbar", "--punto", 35.5, 0, text="A")
        item, = self.cli("pendientes")
        self.assertEqual(item["point"], [35.5, 0])
        self.assertTrue(item["detail"])
        self.assertEqual(self.cli("responder", first, "--ultimo", item["last"], text="B"), first)
        self.cli("proponer", "storyboard--amarre", "Ámbar", text="C")
        self.assertEqual(self.cli("pendientes"), [])
        proposal, answered = self.read()
        self.assertEqual(proposal["events"][0]["author"], "codex")
        self.assertEqual([(e["author"], e["text"]) for e in answered["events"]], [("user", "A"), ("codex", "B")])
        self.post(dict(action="reply", token="b", id=first, last=answered["events"][-1]["id"], text="D"))
        self.assertEqual([t["id"] for t in self.cli("pendientes")], [first])
        self.assertEqual(len(self.cli("listar")), 2)

    def test_idempotency_and_collisions(self):
        first = self.post(CREATE)
        self.assertEqual(first, self.post(dict(reversed(CREATE.items()))))
        self.post(dict(CREATE, text="B"), 409)
        self.post(dict(CREATE, piece="storyboard--amarre"), 409)
        reply = dict(action="reply", id=first, token="b", last=self.read()[0]["events"][0]["id"], text="C")
        self.assertEqual(first, self.post(reply))
        self.assertEqual(first, self.post(reply))
        item, = self.read()
        self.assertEqual([e["text"] for e in item["events"]], ["Caso A", "C"])

    def test_concurrent_replies(self):
        first = self.post(CREATE)
        last = self.read()[0]["events"][0]["id"]
        barrier = Barrier(2, timeout=5)

        def write(token):
            client = self.app.test_client()
            data = dict(action="reply", id=first, token=token, text=token, last=last)
            barrier.wait()
            return client.post(API, json=data, headers={"Origin": HOST}).status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertCountEqual(pool.map(write, ["b", "c"]), [200, 409])
        events = self.read()[0]["events"]
        self.assertEqual(len(events), 2)
        other = "c" if events[-1]["text"] == "b" else "b"
        self.post(dict(action="reply", id=first, token=other, text=other, last=events[-1]["id"]))
        self.assertEqual(self.read()[0]["events"][-1]["text"], other)

    def test_invalid_create_rolls_back(self):
        for key, value in [("text", " "), ("text", "a" * 4001), ("text", "a\x00"),
                           ("piece", "storyboard--inexistente"), ("concept", "a"*65), ("token", None),
                           ("point", [-1, 1]), ("point", [100.1, 10]), ("point", [False, 10]),
                           ("point", [1]), ("point", {}), ("point", ["0", "1"])]:
            with self.subTest(key=key, value=str(value)[:12]):
                self.post(dict(CREATE, **{key: value}), 400)
        self.post([], 400)
        self.assertEqual(self.read(), [])
        first = self.post(CREATE)
        before = self.read()
        last = before[0]["events"][0]["id"]
        reply = dict(action="reply", token="b", id=first, last=last, text="B")
        for invalid in [dict(id=True), dict(id=2**63), dict(action="unknown"), dict(text="")]:
            self.post(dict(reply, **invalid), 400)
        for version in [True, float(last), None, last + 1]:
            with self.subTest(last=version):
                response = self.client.post(API, json=dict(reply, last=version), headers={"Origin": HOST})
                self.assertIn(response.status_code, (400, 409))
        self.assertEqual(self.read(), before)

    def test_origin_and_host(self):
        for headers in [{"Origin": "https://example.invalid"}, {"Origin": HOST + "0"}, {"Origin": "null"},
                        {"Origin": HOST, "Sec-Fetch-Site": "cross-site"}]:
            with self.subTest(headers=headers):
                self.assertEqual(self.client.get(API, headers=headers).status_code, 403)
                self.assertEqual(self.client.post(API, json=CREATE, headers=headers).status_code, 403)
        self.assertEqual(self.client.post(API, json=CREATE).status_code, 403)
        self.assertEqual(self.client.post(API, data=json.dumps(CREATE), headers={"Origin": HOST}).status_code, 403)
        self.assertEqual(self.client.get(API, headers={"Host": "localhost:9999"}).status_code, 403)
        self.assertIn(self.client.get(API, headers={"Host": "example.invalid"}).status_code, (400, 403))
        self.assertEqual(self.read(), [])

    def test_public_files(self):
        for name in ["/", "/index.html", "/web/atlas.js", "/web/atlas.css", "/web/rosa.svg", "/arte/comarca.png"]:
            with self.subTest(name=name), self.client.get(HOST + name) as response:
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        for name in ["/hilos.py", "/servidor.py", "/web/atlas.html", "/web/../index.html", "/prueba.sqlite3"]:
            with self.subTest(name=name):
                self.assertEqual(self.client.get(HOST + name).status_code, 404)


if __name__ == "__main__":
    unittest.main()
