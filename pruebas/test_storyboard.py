"""El catálogo usa el inventario y los recursos locales del atlas."""
from html.parser import HTMLParser
from unittest import TestCase
import re
import struct

from generar import ROOT, GALLERY, render
from storyboard import CATEGORIES, GOODS, SEQUENCE, coast, panel, storyboard


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.pieces = {}
        self.filters = []
        self.group = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "data-category" in a:
            self.group = a["data-category"]
        if a.get("class") == "sb-card":
            self.pieces[a["id"]] = (self.group, a)
        if a.get("id", "").removeprefix("storyboard--") in CATEGORIES:
            self.filters.append(a["id"])


class StoryboardTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = render()
        cls.board = storyboard(ROOT, GALLERY)
        cls.index = Catalog()
        cls.index.feed(cls.board)

    def test_navigation(self):
        self.assertIn(self.board, self.page)
        self.assertEqual(self.index.filters, ["storyboard--"+key for key in CATEGORIES])
        self.assertEqual(set(CATEGORIES), {g for g, _ in self.index.pieces.values()})
        self.assertIn(f">{len(self.index.pieces)} piezas<", self.board)
        for key, (category, data) in self.index.pieces.items():
            self.assertEqual(data["href"], "#"+key)
            self.assertIn(f'id="{data["data-ref"]}"', self.page)
            self.assertIn(data["data-mode"], {"map", "sprite", "study"})
            if category == "animaciones":
                self.assertEqual(data["data-mode"], "map")
        self.assertNotRegex(self.board, "<(video|animate|audio)\\b")
        self.assertNotIn("arte/amarre.png", self.board)

    def test_pier_sequence(self):
        self.assertEqual([s[0] for s in SEQUENCE], ["llegada", "amarre", "salida", "camino"])
        for i, (key, *_) in enumerate(SEQUENCE):
            frame = coast(key)
            self.assertIn('width="736" height="480"', frame)
            self.assertIn('#costa-plataforma', frame)
            self.assertEqual('#costa-cabo' in frame, i >= 1)
            self.assertEqual('#costa-heroe' in frame, i >= 2)
            self.assertEqual('href="#costa-barco" x="-64" y="-64"' in frame, i == 0)
            self.assertEqual('href="#costa-heroe" x="-64" y="-64"' in frame, i == 2)
        for key in ("pradera","tundra","nieve","desierto"):
            self.assertIn(coast("camino", key), self.board)

    def test_inventory_and_crops(self):
        inventory = (ROOT / "capitulos/inventario.md").read_text(encoding="utf8")
        with (ROOT / "arte/bienes.png").open("rb") as source:
            width, height = struct.unpack(">II", source.read(24)[16:])
        self.assertEqual((width, height), (1536,1024))
        self.assertEqual(len({item[0] for item in GOODS}), 8)
        for key, _, code, x, y, w, h in GOODS:
            self.assertIn(f"`{code}`", inventory)
            self.assertIn("storyboard--"+key, self.index.pieces)
            self.assertTrue(0 <= x < x+w <= width and 0 <= y < y+h <= height)
            self.assertIn(f'viewBox="{x} {y} {w} {h}"', self.board)
        for code in ("actor.jinete", "actor.barco", "costa.muelle"):
            self.assertIn(code, self.board)
            self.assertIn(f"`{code}`", inventory)

    def test_balance(self):
        cases = (ROOT / "capitulos/casos.md").read_text(encoding="utf8")
        gold, food = re.search(r"\| Cierre 2 \| (\d+) \| \d+ \| \d+ \| (\d+) \|", cases).groups()
        self.assertIn(f"Saldo de oro {gold} / Provisiones {food}", panel("cierre"))
        self.assertIn(panel("cierre"), self.board)

    def test_unobstructed_viewer(self):
        self.assertIn('id="sb-frame" role="img"', self.board)
        for old in ("sb-add", "sb-count", "sb-marks", "sb-selection", "sb-cursor",
                    "sb-comments", "sb-export", "Marcar zona", "Redibujar"):
            self.assertNotIn(old, self.page)
        self.assertIn('id="sb-link"', self.board)
        self.assertIn('id="sb-reference"', self.board)
        js = (ROOT / "web/storyboard/tablero.js").read_text(encoding="utf8")
        self.assertNotRegex(js, r"onpointer|setPointerCapture|localStorage|\.preventDefault\(")
        self.assertNotIn("touch-action:none", (ROOT / "web/storyboard/tablero.css").read_text(encoding="utf8"))
        self.assertIn('id="notebook"', self.page)
        self.assertIn('id="pin"', self.page)
