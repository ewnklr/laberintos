"""Registro de imágenes, versiones del catálogo y lectura de la ruta."""
from unittest import TestCase
from xml.etree import ElementTree

from PIL import Image

import estudios
from generar import ROOT, render
from hilos import catalog
from storyboard import REVISIONS


class EstudiosTests(TestCase):
    def test_pairs_keep_originals_and_scale(self):
        modes = catalog(attribute="data-mode")
        html = render()
        self.assertEqual(set(REVISIONS), {"jinetes-v2", "muelle-v2", "minas-v2", "ruta-v2"})
        for key, original in REVISIONS.items():
            self.assertIn("storyboard--"+original, modes)
            self.assertEqual(modes["storyboard--"+key], "map")
            card = html.split(f'id="storyboard--{key}"', 1)[1].split("</a>", 1)[0]
            self.assertIn(f'data-original="storyboard--{original}"', card)
            self.assertIn('width="736" height="480"', card)

    def test_sprite_dimensions_and_registration(self):
        base = ROOT / "web/estudios"
        heroes = {f"f{i:02}-{mount}" for i in range(1, 5) for mount in estudios.MOUNTS}
        self.assertEqual(len(heroes), 8)
        self.assertEqual(len(estudios.MINES), 6)
        modes = catalog(attribute="data-mode")
        for key in heroes | set(estudios.MINES):
            with self.subTest(key=key), Image.open(base / f"{key}.png") as image:
                self.assertEqual(image.size, (128, 128) if key in heroes else (224, 192))
                self.assertEqual(tuple(round(d) for d in image.info["dpi"]), (96, 96))
                alpha = image.getchannel("A").point(lambda p: 255 if p > 20 else 0)
                left, top, right, bottom = alpha.getbbox()
                self.assertTrue(0 < left < right < image.width and 0 < top < bottom < image.height)
                if key in heroes:
                    self.assertEqual((top, bottom), (16, 112))
                    self.assertTrue(8 <= left < 64 < right <= 120)
                suffix = key if key in heroes else "mina-"+key
                self.assertEqual(modes["storyboard--"+suffix], "sprite")

    def test_pier_and_route(self):
        root = ElementTree.parse(ROOT / "web/estudios/piezas.svg")
        pier = root.find(".//{*}g[@id='muelle-oblicuo']")
        posts = pier.findall("{*}use[@href='#pilon']")
        self.assertEqual(len(posts), 4)
        self.assertEqual(len({p.get("y") for p in posts}), 4)
        self.assertIsNotNone(pier.find(".//{*}use[@href='#ancla']"))
        self.assertIn('href="#muelle-oblicuo" x="352" y="192"', estudios.landing())
        self.assertTrue(estudios.route().startswith(estudios.landing()))
        prev = estudios.START
        costs = []
        for c, r, dx, dy in estudios.ROAD:
            step = abs(c-prev[0]), abs(r-prev[1])
            self.assertEqual(max(step), 1)
            self.assertLess(max(abs(dx), abs(dy)), 16)
            costs.append(sum(step))
            prev = c, r
        self.assertEqual(costs, [2, 2, 1, 2, 1])
        trail, total = estudios.marks()
        self.assertEqual(sum(costs), total)
        self.assertEqual(trail.count("#huella-llena"), 3)
        self.assertEqual(trail.count("#huella-hueca"), 2)
        self.assertEqual(trail.count("#destino-abierto"), 1)
        for label in ("5 PM disponibles", "8 PM en total", "3 PM"):
            self.assertIn(label, estudios.route())
