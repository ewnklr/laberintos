"""Conversaciones privadas del atlas. La interfaz de agente usa sólo la biblioteca estándar."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3
import sys
import uuid

DEFAULT_DB = Path.home() / "Library" / "Application Support" / "Laberintos" / "conversaciones.sqlite3"
SCHEMA = """
CREATE TABLE IF NOT EXISTS threads (
 id INTEGER PRIMARY KEY, piece TEXT NOT NULL, concept TEXT NOT NULL,
 point TEXT, closed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY, thread INTEGER NOT NULL REFERENCES threads(id),
 author TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL,
 created TEXT NOT NULL, token TEXT UNIQUE NOT NULL, digest TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS by_thread ON events(thread,id);
"""


class Conflict(ValueError):
    """La revisión ya cambió en otra ventana."""


def clean(value, limit):
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit or "\0" in value:
        raise ValueError(f"Escribí entre 1 y {limit} caracteres.")
    if any(0xD800 <= ord(c) <= 0xDFFF for c in value):
        raise ValueError("Texto no válido.")
    return value.strip()


def concept(value):
    return " ".join(clean(value, 64).split())


def position(point):
    if point is None:
        return None
    if (not isinstance(point, list) or len(point) != 2 or
            any(type(v) not in (float, int) or not 0 <= v <= 100 for v in point)):
        raise ValueError("El punto debe estar dentro de la imagen.")
    return json.dumps(point)


def initialize(path):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    path.touch(mode=0o600, exist_ok=True)
    with connection(path) as db:
        db.executescript(SCHEMA)


@contextmanager
def connection(path, write=False):
    db = sqlite3.connect(path, timeout=5)
    db.row_factory = sqlite3.Row
    try:
        with db:
            db.execute("PRAGMA foreign_keys = ON")
            db.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield db
    finally:
        db.close()


def conversations(path):
    with connection(path) as db:
        result = {}
        for row in db.execute("SELECT * FROM threads ORDER BY id"):
            item = dict(row)
            item.update(closed=bool(row["closed"]), point=json.loads(row["point"] or "null"), events=[])
            result[row["id"]] = item
        for event in db.execute("SELECT id,thread,author,kind,text,created FROM events ORDER BY id"):
            result[event["thread"]]["events"].append(dict(event))
        return sorted(result.values(), key=lambda t: t["events"][-1]["id"], reverse=True)


def pending(threads):
    for thread in threads:
        if not thread["closed"]:
            last = next(e for e in reversed(thread["events"]) if e["kind"] == "message")
            if last["author"] == "user":
                yield thread


def record(path, data, pieces, author="user"):
    """Una operación es atómica. Los reintentos usan el mismo token."""
    if not isinstance(data, dict) or author not in ("user", "codex"):
        raise ValueError("Solicitud inválida.")
    if set(data) - {"action", "token", "piece", "concept", "point", "text", "id", "last"}:
        raise ValueError("Campos no admitidos.")
    token = clean(data.get("token"), 80)
    digest = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    action = data.get("action")
    with connection(path, write=True) as db:
        prev = db.execute("SELECT thread,author,digest FROM events WHERE token=?", (token,)).fetchone()
        if prev:
            if prev["author"] != author or prev["digest"] != digest:
                raise Conflict("La operación ya está registrada.")
            return prev["thread"]
        if action == "create":
            piece = data.get("piece")
            if not isinstance(piece, str) or piece not in pieces:
                raise ValueError("Elegí una pieza del Storyboard.")
            thread = db.execute("INSERT INTO threads(piece,concept,point) VALUES(?,?,?)",
                                (piece, concept(data.get("concept")), position(data.get("point")))).lastrowid
        else:
            thread = data.get("id")
            if type(thread) is not int or not 0 < thread < 2**63:
                raise ValueError("Falta el número de conversación.")
            row = db.execute("SELECT * FROM threads WHERE id=?", (thread,)).fetchone()
            if not row:
                raise ValueError("No se encontró esa conversación.")
            last = db.execute("SELECT id FROM events WHERE thread=? ORDER BY id DESC LIMIT 1",
                              (thread,)).fetchone()["id"]
            if type(data.get("last")) is not int or data["last"] != last:
                raise Conflict("La conversación cambió. Revisá lo nuevo y volvé a guardar.")
        if action in ("create", "reply"):
            if action == "reply" and row["closed"]:
                raise Conflict("Reabrí la conversación antes de responder.")
            kind, text = "message", clean(data.get("text"), 4000)
        elif action in ("close", "reopen"):
            closed = action == "close"
            if bool(row["closed"]) == closed:
                raise Conflict("Ese estado ya está guardado.")
            db.execute("UPDATE threads SET closed=? WHERE id=?", (closed, thread))
            kind, text = action, ""
        elif action == "move":
            text = concept(data.get("concept"))
            if text == row["concept"]:
                raise ValueError("Elegí otro concepto.")
            db.execute("UPDATE threads SET concept=? WHERE id=?", (text, thread))
            kind = "move"
        else:
            raise ValueError("Acción desconocida.")
        db.execute("INSERT INTO events(thread,author,kind,text,created,token,digest) VALUES(?,?,?,?,?,?,?)",
                   (thread, author, kind, text, datetime.now(timezone.utc).isoformat(), token, digest))
        return thread


def catalog(*, attribute="data-detail"):
    from html.parser import HTMLParser

    class Cards(HTMLParser):
        def handle_starttag(self, tag, attrs):
            a = dict(attrs)
            if a.get("class") == "sb-card":
                pieces[a["id"]] = a[attribute]

    pieces = {}
    Cards().feed(Path(__file__).with_name("index.html").read_text(encoding="utf8"))
    return pieces


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    sub = parser.add_subparsers(required=True, dest="mode")
    sub.add_parser("pendientes")
    sub.add_parser("listar")
    reply = sub.add_parser("responder", help="Leer la respuesta de Codex por entrada estándar")
    reply.add_argument("id", type=int)
    reply.add_argument("--ultimo", type=int, required=True)
    for name in ("proponer", "incorporar"):
        cmd = sub.add_parser(name, help="Propuesta de Codex" if name == "proponer" else "Marca recibida del navegador")
        cmd.add_argument("piece")
        cmd.add_argument("concept")
        cmd.add_argument("--punto", type=float, nargs=2, help="Coordenadas porcentuales x e y")
    args = parser.parse_args()
    path = args.db
    if not path.is_file():
        parser.error("No existe la base local. Iniciá primero el servidor del atlas.")
    pieces = catalog()
    if args.mode in ("pendientes", "listar"):
        threads = conversations(path)
        if args.mode == "pendientes":
            threads = list(pending(threads))
        for thread in threads:
            thread["detail"] = pieces.get(thread["piece"])
            thread["last"] = thread["events"][-1]["id"]
        print(json.dumps(threads, ensure_ascii=False, indent=2))
        return
    data = dict(token=uuid.uuid4().hex, text=sys.stdin.read(16001))
    if args.mode == "responder":
        data.update(action="reply", id=args.id, last=args.ultimo)
    else:
        data.update(action="create", piece=args.piece, concept=args.concept, point=args.punto)
    try:
        print(record(path, data, pieces, "user" if args.mode == "incorporar" else "codex"))
    except ValueError as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
