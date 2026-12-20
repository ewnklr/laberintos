"""Objetos privados del tablero y acceso local para el revisor."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import sys
import uuid

from series import CARDS, SHEET
from hilos import DEFAULT_DB, Conflict, catalog, clean, connection

SCHEMA = """
CREATE TABLE IF NOT EXISTS board(
 id TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL, writing INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pictures(
 id TEXT PRIMARY KEY, mime TEXT NOT NULL, content BLOB NOT NULL
);
"""
LIMIT = 16 * 1024 * 1024
TOKEN = re.compile(r"[a-zA-Z0-9_-]{1,90}")


def rows(db):
    return [dict(json.loads(r["data"]), id=r["id"], version=r["version"], writing=r["writing"])
            for r in db.execute("SELECT * FROM board ORDER BY rowid")]


def snapshot(path):
    with connection(path) as db:
        return rows(db)


def add(db, ident, data, writing=0):
    db.execute("INSERT INTO board VALUES(?,?,1,?)", (ident, json.dumps(data), writing))


def initialize_board(path):
    with connection(path) as db:
        db.executescript(SCHEMA)
    with connection(path, write=True) as db:
        if db.execute("SELECT 1 FROM board LIMIT 1").fetchone():
            return
        # Composición inicial editable. Nunca volver a sembrar un tablero vaciado.
        def place(key, x, y, width):
            add(db, key, dict(kind="plate", piece="storyboard--"+key, x=x, y=y, width=width))

        place("llegada", 0, 88, 736)
        place("estudio-costas", 786, 20, 420)
        place("amarre", 60, 700, 736)
        place("salida", 880, 715, 736)
        place("estudio-jinete", -504, 208, 445)
        add(db, "titulo", dict(kind="text", text="Llegar a la costa", x=0, y=6, width=510, size=36))
        positions = {i["piece"]:i for i in rows(db) if i["kind"] == "plate"}
        offsets = {}
        for t in db.execute("SELECT * FROM threads ORDER BY id"):
            base = positions.get(t["piece"])
            if not base:
                key = t["piece"].removeprefix("storyboard--")
                place(key, 0, 1500 + 1000*len(positions), 736)
                base = positions[t["piece"]] = rows(db)[-1]
            prev = base["id"]
            messages = db.execute("SELECT * FROM events WHERE thread=? AND kind='message' ORDER BY id",
                                  (t["id"],)).fetchall()
            for e in messages:
                y = offsets.get(base["id"], base["y"]+264)
                x = base["x"]+base["width"]+36
                if base["id"] == "amarre":
                    x = -269
                ident = "hist-"+str(e["id"])
                add(db, ident, dict(kind="note", author=e["author"], text=e["text"], x=x, y=y,
                                    width=300, parent=prev, legacy=t["id"],
                                    pin=json.loads(t["point"] or "null") if prev == base["id"] else None),
                    1 if e == messages[-1] and e["author"] == "user" and not t["closed"] else 0)
                offsets[base["id"]] = y + 105 + 23*(len(e["text"])//32 + e["text"].count("\n"))
                prev = ident


def image_data(blob):
    from io import BytesIO
    from PIL import Image
    if not blob or len(blob) > LIMIT:
        raise ValueError("Elegí una imagen de hasta 16 MB.")
    try:
        with Image.open(BytesIO(blob)) as img:
            if img.format not in ("PNG", "JPEG", "WEBP", "GIF") or img.width*img.height > 48000000:
                raise ValueError
            mime = Image.MIME[img.format]
            img.verify()
        with Image.open(BytesIO(blob)) as check:
            check.load()
    except (OSError, SyntaxError, ValueError, KeyError, Image.DecompressionBombError) as exc:
        raise ValueError("Usá una imagen PNG, JPEG, WebP o GIF válida de hasta 48 megapíxeles.") from exc
    return hashlib.sha256(blob).hexdigest(), mime


def store_picture(db, blob):
    ident, mime = image_data(blob)
    db.execute("INSERT OR IGNORE INTO pictures VALUES(?,?,?)", (ident, mime, blob))
    return ident


def put_picture(path, blob):
    with connection(path, write=True) as db:
        return store_picture(db, blob)


def get_picture(path, ident):
    with connection(path) as db:
        return db.execute("SELECT mime,content FROM pictures WHERE id=?", (ident,)).fetchone()


def validate(data, db, pieces):
    def number(key, low, high):
        v = data.get(key)
        if type(v) is not int or not low <= v <= high:
            raise ValueError("Posición o tamaño inválido.")
    number("x", -1000000, 1000000)
    number("y", -1000000, 1000000)
    number("width", 96, 2200)
    if type(data.get("hidden", False)) is not bool:
        raise ValueError("Visibilidad inválida.")
    kind = data["kind"]
    if kind in ("text", "note"):
        clean(data.get("text"), 16000)
        if len(data["text"]) > 16000:
            raise ValueError("Texto demasiado largo.")
        if "size" in data:
            number("size", 12, 72)
    elif kind == "plate":
        if not isinstance(data.get("piece"), str) or data["piece"] not in pieces:
            raise ValueError("Lámina inexistente.")
    elif kind == "image":
        if not isinstance(data.get("image"), str) or not db.execute(
                "SELECT 1 FROM pictures WHERE id=?", (data["image"],)).fetchone():
            raise ValueError("Imagen inexistente.")
    else:
        raise ValueError("Tipo desconocido.")


def update(path, body, pieces):
    if not isinstance(body, dict) or set(body) != {"id", "version", "change"}:
        raise ValueError("Solicitud inválida.")
    ident, version, change = body["id"], body["version"], body["change"]
    if not isinstance(ident, str) or not TOKEN.fullmatch(ident) or type(version) is not int:
        raise ValueError("Identificador inválido.")
    if not isinstance(change, dict) or not change:
        raise ValueError("Faltan cambios.")
    with connection(path, write=True) as db:
        old = db.execute("SELECT * FROM board WHERE id=?", (ident,)).fetchone()
        data = json.loads(old["data"]) if old else {}
        if old and version == 0 and "kind" in change:
            expected = {**change, "author":"user"} if change["kind"] in ("note","text") else change
            visible = {k:v for k,v in data.items() if k != "snapshot"}
            if visible == expected and old["version"] == 1 and data.get("author") != "codex":
                return dict(id=ident, version=1, writing=old["writing"], **data)
            raise Conflict("Este elemento ya existe.")
        allowed = {"x", "y", "width", "hidden"}
        if data.get("fixed") or data.get("snapshot"):
            allowed.remove("width")
        kind = data.get("kind", change.get("kind"))
        if not old:
            allowed.add("kind")
            if kind == "plate":
                allowed.add("piece")
            if kind == "image":
                allowed.add("image")
            if kind in ("text", "note"):
                data["author"] = "user"
                allowed.add("parent")
        if kind in ("text", "note"):
            allowed.add("size")
            if data.get("author") != "codex":
                allowed.add("text")
        if set(change) - allowed or not kind:
            raise ValueError("No se puede modificar ese campo.")
        if "parent" in change:
            parent = change["parent"]
            if not isinstance(parent, str) or not db.execute("SELECT 1 FROM board WHERE id=?", (parent,)).fetchone():
                raise ValueError("Referencia inválida.")
        result = {**data, **change}
        validate(result, db, pieces)
        if old and data == result:
            return dict(id=ident, version=old["version"], writing=old["writing"], **data)
        if version != (old["version"] if old else 0):
            raise Conflict("Otra ventana cambió este elemento.")
        writing = old["writing"] if old else 0
        if "text" in change and data.get("text") != result["text"]:
            result["author"] = "user"
            writing = version+1
        if old:
            db.execute("UPDATE board SET data=?,version=?,writing=? WHERE id=?",
                       (json.dumps(result), version+1, writing, ident))
        else:
            if kind == "plate" and result["piece"] in CARDS:
                if result["width"] != (736 if result["piece"] == "storyboard--"+SHEET else 224):
                    raise ValueError("Conservá el ancho de la pieza.")
                result["snapshot"] = store_picture(db, CARDS[result["piece"]].read_bytes())
            add(db, ident, result, writing)
        return dict(id=ident, version=version+1, writing=writing, **result)


def pending(items):
    answered = {(i.get("parent"), i.get("reviewed")) for i in items if i.get("author") == "codex"}
    return [i for i in items if i["writing"] and i.get("author") == "user" and not i.get("hidden")
            and (i["id"], i["writing"]) not in answered]


def variant_image(blob, fixed):
    """Validar la imagen antes de tomar el bloqueo de escritura."""
    from io import BytesIO
    from PIL import Image
    digest, mime = image_data(blob)
    with Image.open(BytesIO(blob)) as img:
        if fixed:
            dpi = img.info.get("dpi", ())
            if (img.format != "PNG" or img.size != (736, 480) or len(dpi) != 2
                    or any(abs(value-96) > .05 for value in dpi)):
                raise ValueError("El plano del mapa debe ser un PNG de 736 × 480 px y 96 PPI.")
            # Los PNG pueden incluir EXIF después de los datos de imagen.
            img.load()
            if img.getexif().get(274, 1) != 1:
                raise ValueError("El plano del mapa debe conservar la orientación original.")
        return digest, mime, img.width if fixed else min(736, max(96, img.width))


def add_variant(db, items, note, origin, blob, details, fixed):
    source = next((i for i in items if i["id"] == origin and not i.get("hidden")), None)
    if not source or source["kind"] not in ("plate", "image"):
        raise Conflict("Falta la lámina de origen. Volvé a leer el tablero.")
    is_map = source.get("fixed") or (source["kind"] == "plate" and
                                    catalog(attribute="data-mode").get(source["piece"]) == "map")
    if is_map and not fixed:
        raise ValueError("Conservá la escala del mapa con --mapa.")
    digest, mime, width = details
    if source.get("image") == digest:
        raise ValueError("La variante es idéntica a la imagen original.")
    # La franja a la derecha queda libre incluso si cambia el alto de las notas.
    x = source["x"] + source["width"] + 48
    for item in sorted(items, key=lambda i: i["x"]):
        if item.get("hidden"):
            continue
        right = item["x"] + item["width"]
        if item["x"] < x+width+360 and right+48 > x:
            x = right+48
    db.execute("INSERT OR IGNORE INTO pictures VALUES(?,?,?)", (digest, mime, blob))
    data = dict(kind="image", image=digest, original=origin, parent=note["id"], fixed=fixed,
                x=x, y=source["y"], width=width)
    validate(data, db, {})
    key = uuid.uuid4().hex
    add(db, key, data)
    return key, x+width+28, source["y"]


def reply(path, ident, writing, text, *, variant=None, origin=None, fixed=False):
    text = clean(text, 16000)
    if (variant is None) != (origin is None) or (fixed and variant is None):
        raise ValueError("Usá --variante y --origen juntos. --mapa requiere una variante.")
    details = variant_image(variant, fixed) if variant is not None else None
    with connection(path, write=True) as db:
        items = rows(db)
        target = next((i for i in pending(items) if i["id"] == ident and i["writing"] == writing), None)
        if not target:
            raise Conflict("La nota cambió, se retiró o ya tiene respuesta.")
        extra = {}
        if details:
            key, x, y = add_variant(db, items, target, origin, variant, details, fixed)
            extra["variant"] = key
            if x > 1000000:
                raise ValueError("No hay espacio para la respuesta en el tablero.")
        else:
            x, y = target["x"]+target["width"]+28, target["y"]
        for item in sorted(items, key=lambda i:i["y"]):
            if (not item.get("hidden") and item["kind"] in ("text", "note")
                    and item["x"] < x+320 and item["x"]+item["width"] > x):
                bottom = item["y"]+110+24*(len(item["text"])//30+item["text"].count("\n"))
                if item["y"] < y+240 and bottom > y:
                    y = bottom
        x, y = min(x, 1000000), min(y, 1000000)
        key = uuid.uuid4().hex
        add(db, key, dict(kind="note", author="codex", parent=ident, reviewed=writing,
                         text=text, width=300, x=x, y=y, **extra))
        return key


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=type(DEFAULT_DB), default=DEFAULT_DB)
    sub = parser.add_subparsers(required=True, dest="command")
    sub.add_parser("pendientes")
    sub.add_parser("listar")
    cmd = sub.add_parser("responder")
    cmd.add_argument("id")
    cmd.add_argument("--revision", type=int, required=True)
    cmd.add_argument("--variante", type=Path, help="Archivo local de la nueva imagen")
    cmd.add_argument("--origen", help="ID de la lámina o imagen a comparar")
    cmd.add_argument("--mapa", action="store_true", help="Validar y fijar la escala de exploración")
    args = parser.parse_args()
    if not args.db.is_file():
        parser.error("Falta el archivo de trabajo.")
    try:
        if args.command == "responder":
            blob = None
            if args.variante:
                with args.variante.open("rb") as source:
                    blob = source.read(LIMIT+1)
            print(reply(args.db, args.id, args.revision, sys.stdin.read(16001),
                        variant=blob, origin=args.origen, fixed=args.mapa))
        else:
            items = snapshot(args.db)
            print(json.dumps(pending(items) if args.command == "pendientes" else
                             [i for i in items if not i.get("hidden")], ensure_ascii=False, indent=2))
    except (OSError, ValueError, sqlite3.Error) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
