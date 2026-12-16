"""Comprobaciones de las fuentes y del documento publicado."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
from xml.etree import ElementTree
import json
import re

from generar import CHAPTERS, GALLERY, ROOT, render


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.targets = []
        self.articles = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "article":
            self.articles.append(attrs["id"])
        for attribute in ("href", "src"):
            if attribute in attrs:
                self.targets.append(attrs[attribute])


class AtlasTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.document = render()
        cls.refs = References()
        cls.refs.feed(cls.document)

    def test_reproducible(self):
        self.assertEqual(self.document, (ROOT / "index.html").read_text(encoding="utf8"))

    def test_internal_links_and_icons(self):
        ids = self.refs.ids
        self.assertEqual(len(ids), len(set(ids)))
        for target in self.refs.targets:
            if target.startswith("#"):
                self.assertIn(target[1:], ids)
            else:
                self.assertTrue((ROOT / target).is_file(), target)
        self.assertIn("laminas--laminas", ids)

    def test_chapters(self):
        sources = {p.stem for p in (ROOT / "capitulos").glob("*.md")} | {"glosario"}
        keys = {chapter[0] for section in CHAPTERS.values() for chapter in section}
        self.assertEqual(keys, sources)
        self.assertCountEqual(self.refs.articles, keys | {"inicio", "laminas"})
        self.assertNotIn("{{", self.document)

    def test_markdown_links(self):
        for source in ROOT.rglob("*.md"):
            if ".venv" in source.parts:
                continue
            for ref in re.findall(r"\]\(([^)]+)\)", source.read_text(encoding="utf8")):
                if not ref.startswith("http://127.0.0.1:"):
                    self.assertTrue((source.parent / ref).is_file(), (source, ref))

    def test_gallery(self):
        self.assertEqual({p.stem for p in (ROOT / "arte").glob("*.png")}, set(GALLERY))
        for key in GALLERY:
            self.assertIn(f'data-image="{key}"', self.document)
            with (ROOT / f"arte/{key}.png").open("rb") as f:
                self.assertEqual(f.read(8), b"\x89PNG\r\n\x1a\n")

    def test_inventory_references(self):
        text = (ROOT / "capitulos/inventario.md").read_text(encoding="utf8")
        entries = re.findall(r"^\| \x60([^\x60]+)\x60 \|", text, re.M)
        self.assertEqual(len(entries), len(set(entries)))
        self.assertIn(f"Catálogo de {len(entries)} tipos", text)
        for item in re.findall(r"→ \x60([^\x60]+)\x60", text):
            self.assertIn(item, entries)

    def test_calendar_examples(self):
        text = (ROOT / "capitulos/turnos.md").read_text(encoding="utf8")
        rows = re.findall(r"^\| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$", text, re.M)
        self.assertGreaterEqual(len(rows), 5)
        for row in rows:
            day, month, week, weekday = map(int, row)
            self.assertEqual(day, 28 * (month - 1) + 7 * (week - 1) + weekday)

    def test_example_balances(self):
        text = (ROOT / "capitulos/casos.md").read_text(encoding="utf8")
        for day in (1, 2):
            gold = 1500 + 250 + day * 250
            self.assertIn(f"| Cierre {day} | {gold} | 15 | 8 | {2 * (day - 1)} | 0 |", text)
        self.assertIn(f"| 1 | Excavar con pala | {24 - 3 - 2 - 4} |", text)
        self.assertIn(f"| 2 | Apertura con 20 efectivos y botas | {24 - 2 + 4} |", text)

    def test_seed_examples(self):
        example = (ROOT / "capitulos/generacion.md").read_text(encoding="utf8")
        for seed in ("ALBA-001", "ALBA-002"):
            data = ["cruce.1", seed, "apariencia", "bosque/alto"]
            n = 2166136261
            for byte in json.dumps(data, separators=(",", ":")).encode():
                n = (n ^ byte) * 16777619 % (1 << 32)
            for shift, factor in ((16, 0x85ebca6b), (13, 0xc2b2ae35)):
                n = (n ^ (n >> shift)) * factor % (1 << 32)
            self.assertIn(f"{seed} se obtiene {n ^ (n >> 16)}", example)

    def test_coast_contacts(self):
        source = (ROOT / "capitulos/propiedades.md").read_text(encoding="utf8")
        x, y = map(int, re.search(r"La tierra está en \((\d+), (\d+)\)", source).groups())
        offsets = {"Norte": (0, -1), "Este": (1, 0), "Noreste": (1, -1)}
        contacts = re.findall(r"^\| (\w+) \| \((\d+), (\d+)\) \| ([^|]+) \|", source, re.M)
        self.assertCountEqual([row[0] for row in contacts], offsets.keys())
        for direction, col, row, profile in contacts:
            self.assertEqual((int(col) - x, int(row) - y), offsets[direction])
            if direction == "Noreste":
                self.assertIn("esquina", profile)
            else:
                expected = "Amarrable" if direction == "Norte" else "No amarrable"
                self.assertEqual(profile.split(",")[0], expected)

    def test_coast_access_matrix(self):
        source = (ROOT / "capitulos/propiedades.md").read_text(encoding="utf8")
        section = source.split("## Casos de acceso\n")[1].split("\n## ")[0]
        rows = [line.strip("|").strip().split(" | ") for line in section.splitlines()
                if line.startswith("| ")][1:]
        required = {
            "Costa no amarrable": 0, "Margen compatible, punto libre y salida libre": 3,
            "Margen compatible sin salida a tierra": 2, "Salida terrestre ocupada": 2,
            "Punto reservado por otro barco": 0, "Punto ocupado por otro barco": 0,
            "Entrada cerrada": 0, "Canal profundo, punto somero y gran calado": 0,
        }
        self.assertCountEqual([row[0] for row in rows], required.keys())
        for case, *answers in rows:
            allowed = required[case]
            self.assertEqual(answers, ["Sí"] * allowed + ["No"] * (3 - allowed), case)

    def test_coast_reader(self):
        self.assertIn('href="#propiedades"', self.document)
        self.assertIn('propiedades--casos-de-acceso', self.refs.ids)
        self.assertEqual(self.document.count('data-image="amarre"'), 2)
        for chapter in ("agua", "generacion", "rutas", "vision", "glosario"):
            article = self.document.split(f'<article id="{chapter}"')[1].split('</article>')[0]
            self.assertIn('href="#propiedades"', article, chapter)

    def test_fixed_map_scale(self):
        article = self.document.split('<article id="arte"')[1].split('</article>')[0]
        self.assertIn("arte--la-escala-del-mapa", self.refs.ids)
        self.assertIn("Escala fija 1:1, sin zoom", article)
        self.assertIn("96 PPI", article)
        self.assertIn(f"{round(96 / 0.0254)} píxeles por metro", article)
        for width, height in [(1536, 1024), (960, 640)]:
            self.assertIn(f"{width} × {height} px", article)
            self.assertIn(f"{width // 32} × {height // 32} casillas", article)
        self.assertIn(f"{(960 - 320) // 32} × {640 // 32}", article)
        for view in ("Castillo o refugio", "Batalla"):
            self.assertIn(f"<td>{view}</td>\n<td>Vista propia pendiente de definición", article)
        self.assertNotRegex(self.document, r"50, 100 y 200|a media escala|al alejar la cámara|88 (a|y) 96")

    def test_fixed_scale_diagram(self):
        svg = ElementTree.parse(ROOT / "web/escala.svg").getroot()
        width, height = (int(svg.get(k)) for k in ("width", "height"))
        self.assertEqual((width, height), (608, 256))
        self.assertEqual(svg.get("viewBox"), f"0 0 {width} {height}")
        self.assertIn(f'<img src="web/escala.svg" width="{width}" height="{height}"', self.document)
        grid = svg.find(".//*[@id='grid']")
        self.assertEqual((grid.get("width"), grid.get("height")), ("32", "32"))
        self.assertEqual(grid.get("patternUnits"), "userSpaceOnUse")
        shadow = svg.find(".//*[@id='contact']")
        self.assertEqual([float(shadow.get(k)) * 2 for k in ("rx", "ry")], [24, 9])
        for item, col in (("rider", 3), ("gate", 9), ("oak", 15)):
            group = svg.find(f".//*[@id='{item}']")
            self.assertEqual(group.get("transform"), f"translate({32 * col + 16} 176)")

    def test_rider_template(self):
        template = (ROOT / "capitulos/inventario.md").read_text(encoding="utf8").split(
            "## Plantilla del héroe de exploración")[1]
        self.assertIn("128 × 128 px", template)
        self.assertIn("96 PPI", template)
        self.assertIn(f"{round(96 / 0.0254)} píxeles por metro", template)
        anchor = (64, 112)
        self.assertIn(f"en {anchor}", template)
        center = (3 * 32 + 16, 5 * 32 + 16)
        self.assertIn(f"centro es {center}", template)
        self.assertIn(f"lienzo queda en {(center[0] - anchor[0], center[1] - anchor[1])}", template)
        for size in (64, 96):
            self.assertIn(f"y = {anchor[1] - size}", template)
            self.assertIn(f"y = {center[1] - size}", template)
        self.assertGreaterEqual(min(128 - anchor[1], anchor[1] - 96), 128 * 0.06)
