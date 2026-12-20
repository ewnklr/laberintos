"""Regeneración con datos sintéticos en una base independiente."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from PIL import Image
from PIL.PngImagePlugin import PngInfo

import hilos
import lienzo
from series import CARDS, HERE, PIECES, SHEETS, WOODS
from series.actualizar import free_space, generate, pixels, publish


def flat(color, *, note="", size=(736, 480)):
    out = BytesIO()
    info = PngInfo()
    info.add_text("tag", note)
    Image.new("RGB", size, color).save(out, format="PNG", dpi=(96, 96), pnginfo=info)
    return out.getvalue()


class SeriesTests(TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)
        self.path = self.dir / "board.sqlite3"
        hilos.initialize(self.path)
        lienzo.initialize_board(self.path)
        self.digest = lienzo.put_picture(self.path, flat("white"))
        self.root = self.insert("raiz", "image", 0, image=self.digest)
        self.insert("nota", "note", 780, width=270, parent="raiz", text="Revisar apoyo")
        self.plan = {"raiz": ("Ensayo", self.digest, flat("red"))}

    def insert(self, key, kind, x, width=736, **fields):
        return lienzo.update(self.path, dict(id=key, version=0, change=dict(
            kind=kind, x=x, y=3000, width=width, **fields)), CARDS)

    def items(self):
        return {i["id"]:i for i in lienzo.snapshot(self.path)}

    def test_art_contract(self):
        inventory = (HERE.parent / "capitulos/inventario.md").read_text()
        self.assertEqual((len(PIECES), len(WOODS)), (12, 12))
        self.assertTrue(CARDS.keys() <= hilos.catalog().keys())
        for key, piece in (PIECES | WOODS).items():
            self.assertIn("`"+piece["tipo"]+"`", inventory)
            with self.subTest(key=key), Image.open(CARDS["storyboard--"+key]) as image:
                self.assertEqual(image.size, tuple(piece["tamano"]))
                self.assertEqual(tuple(round(d) for d in image.info["dpi"]), (96, 96))
                l, t, r, b = image.getchannel("A").getbbox()
                self.assertEqual((l, t, image.width-r, image.height-b), (11, 11, 11, 11))
                self.assertGreaterEqual(min(l/image.width, t/image.height,
                                            1-r/image.width, 1-b/image.height), .06)
                x, y = piece["apoyo"]
                self.assertTrue(l <= x < r and t <= y < b)
        for name in SHEETS:
            lienzo.variant_image(CARDS["storyboard--"+name].read_bytes(), True)

    def test_forest_sheet_versions_preserve_scale_and_position(self):
        key = "storyboard--bosque-paso"
        with self.assertRaises(ValueError):
            self.insert("angosto", "plate", 0, piece=key, width=224)
        plate = self.insert("bosque", "plate", 1700, piece=key)
        closed = CARDS["storyboard--bosque-cierre"].read_bytes()
        new, = publish(self.path, {}, cards={key: closed})
        self.assertEqual(self.items()["bosque"], plate)
        self.assertEqual(self.items()[new["id"]]["width"], 736)
        self.assertEqual(new["x"], 1700+736+40)
        self.assertEqual(publish(self.path, {}, cards={key: closed}), [])
        self.assertEqual(lienzo.get_picture(self.path, plate["snapshot"])["content"], CARDS[key].read_bytes())
        with patch("series.actualizar.ART", self.dir):
            original, = generate(self.path)
            self.assertEqual(original["edition"], 3)
            self.assertEqual(generate(self.path), [])
            for name in SHEETS:
                self.assertEqual(pixels((self.dir / (name+".png")).read_bytes()),
                                 pixels(CARDS["storyboard--"+name].read_bytes()))

    def test_place_twice_freeze_and_retry(self):
        piece = "storyboard--pino"
        for n in (0, 1):
            fields = dict(piece=piece, width=224)
            first = self.insert(str(n), "plate", n*260, **fields)
            self.assertEqual(self.insert(str(n), "plate", n*260, **fields), first)
            self.assertEqual(lienzo.get_picture(self.path, first["snapshot"])["content"], CARDS[piece].read_bytes())
        plan = {piece: flat("blue", size=tuple(PIECES["pino"]["tamano"]))}
        changes = publish(self.path, {}, cards=plan)
        self.assertEqual(len(changes), 2)
        self.assertEqual({self.items()[i["id"]]["seriesRoot"] for i in changes}, {"0", "1"})
        self.assertEqual(publish(self.path, {}, cards=plan), [])
        with self.assertRaises(ValueError):
            lienzo.update(self.path, dict(id="0", version=1, change=dict(snapshot="x")), CARDS)

        with self.assertRaises(ValueError):
            lienzo.update(self.path, dict(id="0", version=1, change=dict(width=345)), CARDS)

    def test_invisible_channels_and_independent_namespaces(self):
        def transparent(red):
            out = BytesIO()
            Image.new("RGBA", (20, 30), (red, 50, 10, 0)).save(out, "PNG")
            return out.getvalue()
        self.assertEqual(pixels(transparent(0)), pixels(transparent(128)))
        key = "storyboard--pino"
        self.insert(key, "image", 3000, image=self.digest)
        self.insert("sprite", "plate", 4700, width=224, piece=key)
        result = publish(self.path, {key: ("Ensayo", self.digest, flat("red"))},
                         cards={key: CARDS[key].read_bytes()})
        self.assertEqual(len(result), 1)
        self.assertEqual(self.items()[result[0]["id"]]["seriesRoot"], key)

    def test_sprite_with_multi_line_caption_keeps_clear_of_note(self):
        root = dict(x=8000, y=3000, width=224)
        note = dict(kind="note", x=8264, y=3260, width=270)
        x, y = free_space([note], root, 224, 192)
        self.assertEqual((x, y), (8574, 3000))

    def test_tall_note_cannot_overlap_new_plate(self):
        note = dict(kind="note", text="W"*600, width=140, size=36, x=800, y=0)
        x, y = free_space([note], self.root, 736, 480)
        self.assertGreaterEqual(x, 980)
        self.assertEqual(y, 3000)

    def test_revert_chain_retains_notes_and_positions(self):
        before = self.items()
        self.assertEqual(publish(self.path, {"raiz": ("Ensayo", self.digest, flat("white", note="otra"))}), [])
        first, = publish(self.path, self.plan)
        self.assertGreater(first["x"], 1050)
        self.assertEqual(first["y"], self.root["y"])
        self.assertEqual(publish(self.path, self.plan), [])
        last, = publish(self.path, {"raiz": ("Ensayo", self.digest, flat("white"))})
        after = self.items()
        self.assertEqual({k:after[k] for k in before}, before)
        self.assertEqual(after[last["id"]]["original"], first["id"])
        self.assertEqual(after[last["id"]]["edition"], 3)
        self.assertEqual(after[last["id"]]["seriesRoot"], "raiz")
        self.assertEqual(lienzo.pending(list(before.values())), lienzo.pending(list(after.values())))
        lienzo.update(self.path, dict(id=last["id"],version=1,change=dict(hidden=True)), CARDS)
        self.assertEqual(publish(self.path, self.plan), [])

    def test_atomic_batch_and_concurrent_generation(self):
        self.insert("otro", "image", 3000, image=self.digest)
        before = self.items()
        for digest, blob in [("no-coincide", flat("red")), (self.digest, flat("blue", size=(32, 32)))]:
            with self.assertRaises(ValueError):
                publish(self.path, {**self.plan, "otro": ("Otro", digest, blob)})
            self.assertEqual(before, self.items())
        with ThreadPoolExecutor(max_workers=2) as pool:
            changes = list(pool.map(lambda _: publish(self.path, self.plan), range(2)))
        self.assertEqual(sorted(map(len, changes)), [0, 1])

    def test_global_update_only_changes_affected_placements(self):
        (self.dir / "fondo.png").write_bytes(flat("olive"))
        config = dict(laminas={})
        for n, name in enumerate(("taller", "patio", "bosque", "inventario")):
            key = str(n)
            self.insert(key, "image", 1500*n, image=self.digest)
            config["laminas"][key] = dict(escena=name, fondo="fondo.png", imagen=self.digest)
        target = self.dir / "series.json"
        target.write_text(json.dumps(config))
        with patch("series.actualizar.ART", self.dir):
            self.assertEqual(len(generate(self.path)), 4)
            self.assertEqual(generate(self.path), [])
            config["globales"] = {"sombra": .12}
            target.write_text(json.dumps(config))
            changes = generate(self.path)
            self.assertEqual(len(changes), 3)
            self.assertEqual({i["edition"] for i in changes}, {3})
            self.assertEqual(generate(self.path), [])
        for change in changes:
            item = self.items()[change["id"]]
            self.assertEqual(item["width"], 736)
            a, b = (lienzo.get_picture(self.path, ident)["content"]
                    for ident in (item["image"], self.items()[item["original"]]["image"]))
            self.assertNotEqual(pixels(a), pixels(b))
        self.assertEqual(self.items()["raiz"], self.root)
