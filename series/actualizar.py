"""Regenerar todas las colocaciones vinculadas sin modificar las anteriores."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory, NamedTemporaryFile
import uuid

from PIL import Image

from hilos import DEFAULT_DB, connection
import lienzo
from series import ART, CARDS, HERE, SHEET, SHEETS, is_sheet


def pixels(blob):
    with Image.open(BytesIO(blob)) as image:
        rgba = image.convert("RGBA")
        # El color fuera de la silueta carece de efecto sobre cualquier fondo.
        if rgba.getextrema()[3][0] == 0:
            empty = rgba.getchannel("A").point(lambda a: 255 if not a else 0)
            rgba.paste((0, 0, 0, 0), mask=empty)
        return image.size, rgba.tobytes()


def free_space(items, previous, width, height):
    """Reservar también el pie de las láminas y el espacio de las notas."""
    x, y = previous["x"] + previous["width"] + 40, previous["y"]
    # Los nombres largos y los dos enlaces del sprite ocupan hasta tres líneas.
    reserve = 120 if width == 224 else 68
    for item in sorted(items, key=lambda i: i["x"]):
        right = item["x"] + item["width"]
        if right+40 <= x or item["x"] >= x+width+40:
            continue
        # El alto de un texto depende de la fuente y del ajuste del navegador.
        # Reservar la columna hacia abajo si la altura no está garantizada.
        if (item.get("fixed") or item.get("snapshot")) and item["width"] == 736:
            bottom = item["y"] + 480 + 46
        else:
            bottom = float("inf")
        if y < bottom+22 and item["y"] < y+height+reserve:
            x = right+40
    return x, y


def publish(path, plans, *, cards=None):
    """Comparar bajo bloqueo para que dos regeneraciones no dupliquen una edición."""
    result = []
    cards = cards or {}
    with connection(path, write=True) as db:
        items = lienzo.rows(db)
        order = {key: n for n, key in enumerate(plans)}
        for root in sorted(items, key=lambda i: order.get(i["id"], len(order))):
            if root.get("hidden") or root.get("seriesRoot"):
                continue
            if root.get("snapshot") and root["piece"] in cards:
                title, expected, blob = None, None, cards[root["piece"]]
            elif root["kind"] == "image" and root["id"] in plans:
                title, expected, blob = plans[root["id"]]
            else:
                continue
            if expected and root.get("image") != expected:
                raise ValueError("La imagen registrada ya no coincide con el origen.")
            chain = [i for i in items if i.get("seriesRoot") == root["id"]]
            prev = chain[-1] if chain else root
            if prev.get("hidden"):
                continue
            digest = prev.get("snapshot") or prev["image"]
            old = db.execute("SELECT content FROM pictures WHERE id=?", (digest,)).fetchone()[0]
            card = root.get("piece")
            sprite = card and not is_sheet(card)
            if sprite:
                with Image.open(BytesIO(blob)) as img:
                    dpi = img.info.get("dpi", ())
                    if (img.format != "PNG" or len(dpi) != 2 or any(abs(d-96) > .05 for d in dpi)
                            or img.size != pixels(old)[0] or img.getexif().get(274, 1) != 1):
                        raise ValueError("La pieza cambió de tamaño, densidad u orientación.")
                width, height = 224, 192
            else:
                lienzo.variant_image(blob, True)
                width, height = 736, 480
            if pixels(old) == pixels(blob):
                continue
            x, y = free_space(items, prev, width, height)
            data = dict(original=prev["id"], seriesRoot=root["id"], edition=len(chain)+2,
                        title=title, fixed=True, width=width, x=x, y=y)
            digest = lienzo.store_picture(db, blob)
            if card:
                data.update(kind="plate", piece=card, snapshot=digest)
            else:
                data.update(kind="image", image=digest)
            lienzo.validate(data, db, CARDS)
            ident = uuid.uuid4().hex
            lienzo.add(db, ident, data)
            items.append(dict(data, id=ident))
            result.append(dict(id=ident, title=title, edition=data["edition"], x=x, y=y))
    return result


def generate(path=DEFAULT_DB, *, static=False):
    """Sólo un manifiesto local de confianza puede vincular fondos a imágenes."""
    manifest = path.with_name("series.json")
    if not static and not path.is_file():
        if manifest.is_file():
            raise FileNotFoundError(path)
        return []
    config = {} if static or not manifest.is_file() else json.loads(manifest.read_text(encoding="utf8"))
    scenes = json.loads((HERE / "escenas.json").read_text(encoding="utf8"))
    with TemporaryDirectory() as folder:
        targets = {key: Path(folder) / (key+".png") for key in SHEETS}
        jobs = [dict(scene=name, output=str(targets[key])) for key, name in SHEETS.items()]
        bindings = config.get("laminas", {})
        for index, entry in enumerate(bindings.values()):
            name = entry["escena"]
            if name == "inventario":
                continue
            if "titulo" not in scenes.get(name, {}):
                raise ValueError("Escena desconocida.")
            jobs.append(dict(scene=name, background=str(manifest.parent / entry["fondo"]),
                             output=str(Path(folder) / f"{index}.png"), options=config.get("globales", {})))
        subprocess.run(["node", HERE / "componer.cjs"], input=json.dumps(jobs), text=True, check=True)
        rendered = {key: file.read_bytes() for key, file in targets.items()}
        for blob in rendered.values():
            lienzo.variant_image(blob, True)
        if not static:
            plans = {}
            for index, (ident, entry) in enumerate(bindings.items()):
                name = entry["escena"]
                if name == "inventario":
                    title, blob = "Bosque y aserradero", rendered[SHEET]
                else:
                    title, blob = scenes[name]["titulo"], (Path(folder) / f"{index}.png").read_bytes()
                if not entry["imagen"]:
                    raise ValueError("Falta la huella de la imagen de origen.")
                plans[ident] = title, entry["imagen"], blob
            cards = {key: rendered[file.stem] if is_sheet(key) else file.read_bytes()
                     for key, file in CARDS.items()}
            changes = publish(path, plans, cards=cards)
        for key, blob in rendered.items():
            target = ART / (key+".png")
            if target.exists() and pixels(target.read_bytes()) == pixels(blob):
                continue
            with NamedTemporaryFile(dir=target.parent, delete=False) as temp:
                temp.write(blob)
            Path(temp.name).replace(target)
        return [] if static else changes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--estatico", action="store_true")
    args = parser.parse_args()
    print(json.dumps(generate(args.db, static=args.estatico), ensure_ascii=False))
