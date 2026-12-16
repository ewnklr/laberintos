"""Contrato de producción de las láminas de exploración."""
from struct import unpack
from unittest import TestCase
from xml.etree import ElementTree

from generar import ROOT, coast_reader

COAST = ROOT / "web/costa"


def png_chunks(path):
    with path.open("rb") as file:
        if file.read(8) != b"\x89PNG\r\n\x1a\n":
            raise ValueError(path)
        while True:
            size, name = unpack(">I4s", file.read(8))
            yield name, file.read(size)
            file.read(4)
            if name == b"IEND":
                break


class CoastPlateTests(TestCase):
    def test_map_size_and_density(self):
        html = coast_reader()
        self.assertNotIn("data-image", html)
        for key in ("pradera", "tundra", "nieve", "desierto"):
            self.assertIn(f'id="laminas--costa-{key}" href="#laminas--costa-{key}"', html)
            self.assertIn(f'src="web/costa/{key}.png" width="736" height="480"', html)
        self.assertEqual(html.count('aria-current="true"'), 1)
        for path in COAST.glob("*.png"):
            with self.subTest(file=path.stem):
                chunks = dict(png_chunks(path))
                size = {"jinete": (128, 128), "barco": (96, 96)}.get(path.stem, (23*32, 15*32))
                self.assertEqual(unpack(">II", chunks[b"IHDR"][:8]), size)
                self.assertEqual(unpack(">IIB", chunks[b"pHYs"]), (3780, 3780, 1))

    def test_coast_anchors(self):
        scene, guides = (ElementTree.parse(COAST / f"{key}.svg").getroot()
                         for key in ("escena", "medidas"))
        for svg in scene, guides:
            self.assertEqual((svg.get("width"), svg.get("height")), ("736", "480"))
            self.assertEqual(svg.get("viewBox"), "0 0 736 480")
        actors = {node.get("href"): tuple(int(node.get(k)) for k in ("x", "y", "width", "height"))
                  for node in scene.findall(".//{*}image")}
        self.assertEqual(actors["web/costa/jinete.png"], (400-64, 368-112, 128, 128))
        self.assertEqual(actors["web/costa/barco.png"], (368-48, 176-73, 96, 96))
        shadow = scene.find(".//{*}ellipse[@cy='368']")
        self.assertEqual((shadow.get("cx"), shadow.get("rx"), shadow.get("ry")), ("400", "12", "4.5"))
        pier = scene.find(".//{*}g[@id='muelle']")
        self.assertEqual(pier.get("transform"), f"translate({11*32} {6*32})")
        self.assertEqual(len(pier.findall("{*}use[@href='#pilon']")), 4)
        self.assertIsNotNone(pier.find("{*}use[@href='#ancla']"))
        pattern = guides.find(".//{*}pattern")
        self.assertEqual((pattern.get("width"), pattern.get("height")), ("32", "32"))
        marks = guides.find(".//{*}path[@id='cotas']").get("d")
        self.assertIn(f"M{10*32} {5*32}h96v96h-96z", marks)
        self.assertIn(f"M352 192h32v32h-32z", marks)
        self.assertIn(f"M396 {368-96}h-49v96h113v-64", marks)
