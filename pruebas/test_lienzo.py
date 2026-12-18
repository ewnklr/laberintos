"""El tablero y el revisor comparten una base privada descartable."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stderr, redirect_stdout
from io import BytesIO, StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
import unittest
from unittest.mock import patch

from PIL import Image

import hilos
import lienzo
from servidor import create_app

HOST = "http://127.0.0.1:5091"
URL = HOST + "/api/tablero"
IMAGES = HOST + "/api/imagenes"
ORIGIN = {"Origin": HOST}
TEXT = dict(kind="text", x=-33, y=48, width=252, text="A\nhttps://example.invalid/imagen")


def raster(fmt):
    out = BytesIO()
    Image.new("RGB", (64, 64), (44, 99, 31)).save(out, format=fmt)
    return out.getvalue()


class BoardTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "board.sqlite3"
        self.restart()

    def restart(self):
        self.app = create_app(self.path)
        self.app.testing = True
        self.client = self.app.test_client()

    def state(self):
        r = self.client.get(URL)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers["Cache-Control"], "no-store")
        self.assertNotIn("Access-Control-Allow-Origin", r.headers)
        return {item["id"]: item for item in r.json["items"]}

    def save(self, key, version, change, status=200):
        payload = dict(id=key, version=version, change=change)
        response = self.client.post(URL, json=payload, headers=ORIGIN)
        self.assertEqual(response.status_code, status, response.data)
        if status == 200:
            return response.json["item"]
        self.assertTrue(response.json["error"])

    def cli(self, *args, text=""):
        argv = ["lienzo.py", "--db", str(self.path), *map(str, args)]
        with patch("sys.argv", argv), patch("sys.stdin", StringIO(text)), redirect_stdout(StringIO()) as out:
            lienzo.main()
        return out.getvalue().strip() if args[0] == "responder" else json.loads(out.getvalue())

    def test_edit_hide_and_restore(self):
        a = self.save("a", 0, TEXT)
        self.assertEqual(a["author"], "user")
        b = self.save("b", 0, dict(kind="plate", x=12, y=1, width=736, piece="storyboard--nieve"))
        self.assertEqual(b["piece"], "storyboard--nieve")
        edit = self.save("a", 1, dict(x=203, width=175, size=22))
        self.assertEqual(edit["writing"], a["writing"])
        self.assertEqual(edit["text"], TEXT["text"])
        self.save("a", 2, dict(hidden=True))
        self.restart()
        self.assertEqual(self.cli("pendientes"), [])
        self.assertNotIn("a", [i["id"] for i in self.cli("listar")])
        visible = self.save("a", 3, dict(hidden=False))
        self.assertEqual(self.cli("pendientes"), [visible])
        self.assertEqual(self.state()["b"], b)
        for i in self.state().values():
            self.save(i["id"], i["version"], dict(hidden=True))
        self.restart()
        self.assertEqual(self.cli("listar"), [])

    def test_seed_title_is_editable(self):
        title = self.state()["titulo"]
        self.assertEqual(self.cli("pendientes"), [])
        changed = self.save(title["id"], title["version"], dict(text="Prueba de edición"))
        self.assertEqual(changed["author"], "user")
        self.assertEqual(self.cli("pendientes"), [changed])

    def test_history_is_imported_once_and_only_open_questions_pending(self):
        self.path = self.path.with_name("anterior.sqlite3")
        hilos.initialize(self.path)
        pieces = hilos.catalog()

        def add(token):
            return hilos.record(self.path, dict(action="create", piece="storyboard--oro",
                                point=[17.5, 45], token=token, concept="Prueba", text=token), pieces)

        def follow(thread, action, token, author="user"):
            events = next(t["events"] for t in hilos.conversations(self.path) if t["id"] == thread)
            hilos.record(self.path, dict(action=action, id=thread, last=events[-1]["id"],
                         token=token, text=token), pieces, author)

        a = add("A")
        follow(a, "reply", "B", "codex")
        b = add("C")
        follow(b, "close", "D")
        c = add("E")
        follow(c, "reply", "F", "codex")
        follow(c, "reply", "G")
        old = hilos.conversations(self.path)
        self.restart()
        before = self.state()
        notes = [i for i in before.values() if i.get("legacy")]
        self.assertEqual([i["text"] for i in notes], list("ABCEFG"))
        self.assertEqual(notes[0]["pin"], [17.5, 45])
        self.assertEqual(before[notes[0]["parent"]]["piece"], "storyboard--oro")
        self.assertEqual(notes[1]["parent"], notes[0]["id"])
        self.assertEqual(notes[1]["author"], "codex")
        self.assertEqual(self.cli("pendientes"), [notes[-1]])
        self.restart()
        self.assertEqual(self.state(), before)
        self.assertEqual(hilos.conversations(self.path), old)

    def test_reviewer_guard_and_authorship(self):
        a = self.save("a", 0, dict(TEXT, kind="note", parent="llegada"))
        b = self.save("a", 1, dict(text="B"))
        self.save("a", 2, dict(x=110))

        def respond(revision):
            return self.cli("responder", "a", "--revision", revision, text="C")

        with self.assertRaises(SystemExit), redirect_stderr(StringIO()):
            respond(a["writing"])
        key = respond(b["writing"])
        with self.assertRaises(SystemExit), redirect_stderr(StringIO()):
            respond(b["writing"])
        self.restart()
        reply = self.state()[key]
        self.assertEqual((reply["author"], reply["text"], reply["parent"]), ("codex", "C", "a"))
        self.assertEqual(self.cli("pendientes"), [])
        self.save(key, 1, dict(text="D"), 400)
        self.save(key, 1, dict(x=777))
        self.assertEqual(self.state()[key]["text"], "C")
        change = self.save("a", 3, dict(text="E"))
        self.assertEqual(self.cli("pendientes"), [change])

    def test_retry_does_not_duplicate_or_rewind(self):
        first = self.save("n", 0, TEXT)
        self.assertEqual(self.save("n", 0, TEXT), first)
        self.save("n", 0, dict(TEXT, text="B"), 409)
        edit = self.save("n", 1, dict(x=40))
        self.assertEqual(self.save("n", 1, dict(x=40)), edit)
        self.save("n", 1, dict(text="Otra versión"), 409)
        self.assertEqual(self.state()["n"], edit)

    def test_visual_reply_is_atomic_and_keeps_original(self):
        a = self.save("a", 0, dict(TEXT, parent="salida"))
        before = self.state()
        png = self.path.with_name("variante.png")
        Image.new("RGB", (736, 480), (74, 88, 20)).save(png, dpi=(96, 96))
        args = ("responder", "a", "--revision", a["writing"], "--variante", png,
                "--origen", "salida", "--mapa")
        key = self.cli(*args, text="Cambio de contraste")
        with self.assertRaises(SystemExit), redirect_stderr(StringIO()):
            self.cli(*args, text="Duplicado")
        self.restart()
        after = self.state()
        self.assertEqual(len(after), len(before)+2)
        self.assertEqual({k: after[k] for k in before}, before)
        variant = after[after[key]["variant"]]
        self.assertEqual((variant["original"], variant["parent"], variant["width"]), ("salida", "a", 736))
        self.assertTrue(variant["fixed"])
        self.assertEqual(self.client.get(IMAGES+"/"+variant["image"]).data, png.read_bytes())
        self.assertFalse(self.cli("pendientes"))
        self.save(variant["id"], 1, dict(width=320), 400)
        self.save(variant["id"], 1, dict(x=500))
        self.assertEqual(self.state()[variant["id"]]["width"], 736)

    def test_failed_variant_keeps_request_pending_without_orphans(self):
        self.save("a", 0, dict(TEXT, parent="salida"))
        current = self.save("a", 1, dict(text="Revisión"))
        before = self.state()
        blob = raster("PNG")
        for kwargs in (dict(variant=blob, origin="salida", fixed=True), dict(variant=b"abc", origin="salida"),
                       dict(variant=blob, origin="salida"), dict(variant=blob, origin="llegada"),
                       dict(variant=blob), dict(origin="salida"), dict(variant=blob, origin="titulo")):
            with self.assertRaises(ValueError):
                lienzo.reply(self.path, "a", current["writing"], "Error", **kwargs)
        with self.assertRaises(hilos.Conflict):
            lienzo.reply(self.path, "a", 1, "Antigua", variant=blob, origin="salida")
        with patch.object(lienzo, "add", side_effect=ValueError("Fallo de escritura")), self.assertRaises(ValueError):
            lienzo.reply(self.path, "a", current["writing"], "Error", variant=blob, origin="estudio-jinete")
        with hilos.connection(self.path) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM pictures").fetchone()[0], 0)
        self.assertEqual(self.state(), before)
        self.assertEqual(self.cli("pendientes"), [current])

    def test_original_and_successive_map_variants_require_registered_scale(self):
        self.save("a", 0, dict(TEXT, parent="salida"))
        correct = (Path(__file__).parents[1] / "web/costa/nieve.png").read_bytes()
        with self.assertRaisesRegex(ValueError, "--mapa"):
            lienzo.reply(self.path, "a", 1, "Error", variant=correct, origin="salida")
        answer = lienzo.reply(self.path, "a", 1, "Muestra", variant=correct, origin="salida", fixed=True)
        origin = self.state()[answer]["variant"]
        self.save("b", 0, dict(TEXT, parent=origin))
        with self.assertRaisesRegex(ValueError, "--mapa"):
            lienzo.reply(self.path, "b", 1, "Error", variant=raster("PNG"), origin=origin)
        out = BytesIO()
        Image.new("RGB", (736, 480)).save(out, format="PNG", dpi=(72, 72))
        with self.assertRaisesRegex(ValueError, "96 PPI"):
            lienzo.reply(self.path, "b", 1, "Error", variant=out.getvalue(), origin=origin, fixed=True)
        self.assertEqual([i["id"] for i in self.cli("pendientes")], ["b"])

    def test_map_variants_require_native_orientation(self):
        self.save("a", 0, dict(TEXT, parent="salida"))
        for orientation in range(2, 9):
            with self.subTest(orientation=orientation):
                out = BytesIO()
                exif = Image.Exif()
                exif[274] = orientation
                Image.new("RGB", (736, 480)).save(out, format="PNG", dpi=(96, 96), exif=exif)
                with self.assertRaisesRegex(ValueError, "orientación"):
                    lienzo.reply(self.path, "a", 1, "Error", variant=out.getvalue(), origin="salida", fixed=True)
        self.assertEqual([i["id"] for i in self.cli("pendientes")], ["a"])

    def test_followup_to_private_image(self):
        png = raster("PNG")
        digest = lienzo.put_picture(self.path, png)
        self.save("foto", 0, dict(kind="image", image=digest, x=0, y=0, width=360))
        self.save("a", 0, dict(TEXT, parent="foto"))
        with self.assertRaises(ValueError):
            lienzo.reply(self.path, "a", 1, "Error", variant=png, origin="foto")
        key = lienzo.reply(self.path, "a", 1, "Cambios", variant=raster("JPEG"), origin="foto")
        items = self.state()
        self.assertEqual(items[items[key]["variant"]]["original"], "foto")
        self.assertEqual(items["foto"]["image"], digest)

    def test_concurrent_edits_are_scoped_to_each_item(self):
        self.save("a", 0, TEXT)
        self.save("b", 0, TEXT)
        barrier = Barrier(3, timeout=5)

        def edit(task):
            ident, text = task
            client = self.app.test_client()
            payload = dict(id=ident, version=1, change=dict(text=text))
            barrier.wait()
            return client.post(URL, json=payload, headers=ORIGIN).status_code

        with ThreadPoolExecutor(max_workers=3) as pool:
            left, right, other = pool.map(edit, [("a", "A"), ("a", "B"), ("b", "C")])
        self.assertCountEqual([left, right], [200, 409])
        self.assertEqual(other, 200)
        items = self.state()
        self.assertEqual(items["a"]["text"], "A" if left == 200 else "B")
        self.assertEqual(items["b"]["text"], "C")

    def test_stored_raster_roundtrip_and_rejection(self):
        data = raster("PNG")
        r = self.client.post(IMAGES, data=data, headers=ORIGIN)
        self.assertEqual(r.status_code, 200)
        digest = r.json["image"]
        self.assertEqual(self.client.post(IMAGES, data=data, headers=ORIGIN).json, r.json)
        self.save("foto", 0, dict(kind="image", image=digest, x=46, y=10, width=306))
        self.restart()
        self.assertEqual(self.state()["foto"]["image"], digest)
        url = IMAGES + "/" + digest
        response = self.client.get(url)
        self.assertEqual((response.data, response.mimetype), (data, "image/png"))
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(self.client.get(IMAGES + "/absent").status_code, 404)
        for invalid in [b"", b"<svg/>", raster("BMP"), raster("JPEG")[:-12]]:
            self.assertEqual(self.client.post(IMAGES, data=invalid, headers=ORIGIN).status_code, 400)
        with patch.object(lienzo, "LIMIT", len(data) - 1):
            self.assertEqual(self.client.post(IMAGES, data=data, headers=ORIGIN).status_code, 413)

    def test_origin_and_input(self):
        before = self.state()
        for target in [URL, IMAGES + "/ref"]:
            for headers in [dict(Origin="https://example.invalid"), {"Sec-Fetch-Site": "cross-site"}]:
                self.assertEqual(self.client.get(target, headers=headers).status_code, 403)
        for target in [URL, IMAGES]:
            self.assertEqual(self.client.post(target, json={}).status_code, 403)
            self.assertEqual(self.client.post(target, json={}, headers={"Origin": "null"}).status_code, 403)
        for change in [dict(author="codex"), dict(x=False), dict(width=0), dict(y=1.5),
                       dict(size=95), dict(text="  "), dict(text="x"*16001), dict(kind="bad"),
                       dict(hidden=1), dict(parent="nada"), dict(legacy=2), dict(reviewed=3)]:
            self.save("a", 0, dict(TEXT, **change), 400)
        for kind, field in [("plate", "piece"), ("image", "image")]:
            self.save("a", 0, dict(kind=kind, x=1, y=1, width=110, **{field:"missing"}), 400)
        self.save("../a", 0, TEXT, 400)
        self.save("a", False, TEXT, 400)
        self.assertEqual(self.state(), before)


if __name__ == "__main__":
    unittest.main()
