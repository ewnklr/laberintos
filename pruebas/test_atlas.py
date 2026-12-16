"""Comprobaciones de las fuentes y del documento publicado."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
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
