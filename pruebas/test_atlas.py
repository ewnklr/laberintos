"""Comprobaciones de las fuentes y del documento publicado."""
from html.parser import HTMLParser
from pathlib import Path
from unittest import TestCase
from urllib.parse import urlsplit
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

    def test_home_offers_direct_access_to_board(self):
        home = self.document.split('<article id="inicio"')[1].split('</article>')[0]
        self.assertEqual(home.count('href="#storyboard"'), 1)
        self.assertIn('href="#marco"', home)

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
        self.assertCountEqual(self.refs.articles, keys | {"inicio", "laminas", "storyboard"})
        self.assertNotIn("{{", self.document)

    def test_markdown_links(self):
        for source in ROOT.rglob("*.md"):
            if {".venv", "node_modules"}.intersection(source.parts):
                continue
            for ref in re.findall(r"\]\(([^)]+)\)", source.read_text(encoding="utf8")):
                if ref.startswith("#"):
                    self.assertIn(ref[1:], self.refs.ids)
                elif source.name == "README.md" and ref.startswith("https://"):
                    # Las referencias técnicas externas sólo se permiten en los
                    # manuales. El lector y sus recursos siguen siendo locales.
                    url = urlsplit(ref)
                    self.assertTrue(url.hostname and not re.search(r"\s", ref), (source, ref))
                elif not ref.startswith("http://127.0.0.1:"):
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

    def coast_tiles(self):
        # Reconstruir la cuadrícula a partir de la propia lámina de lectura.
        svg = ElementTree.parse(ROOT / "web/lectura.svg").getroot()
        self.assertEqual(svg.get("viewBox"), "0 0 252 188")
        grid = svg.find(".//*[@id='grid']")
        self.assertEqual((grid.get("width"), grid.get("height")), ("32", "32"))
        tiles = {}
        for cell in svg.findall("./{*}g/{*}use"):
            x, y = (int(cell.get(k)) for k in ("x", "y"))
            self.assertEqual((x % 32, y % 32), (0, 0))
            coord = (5 + x // 32, 2 + y // 32)
            self.assertNotIn(coord, tiles)
            tiles[coord] = cell.get("href")
        self.assertEqual(set(tiles), {(x, y) for x in range(5, 12) for y in range(2, 7)})
        self.assertEqual([k for k, v in tiles.items() if v == "#berth"], [(8, 5)])
        self.assertEqual(tiles[8, 6], "#road")
        self.assertEqual(tiles[6, 3], "#ship")
        self.assertEqual(tiles[6, 5], "#cliff")
        self.assertEqual(tiles[7, 5], "#beach")
        self.assertEqual(tiles[10, 3], "#ice")
        return tiles

    def test_inspection_chart(self):
        article = self.document.split('<article id="consulta"')[1].split('</article>')[0]
        self.assertIn('aria-label="Mapa de consulta"', article)
        self.assertIn('role="status" aria-live="polite"', article)
        self.assertNotIn('<!-- consulta -->', article)
        self.assertIn('viewBox="-64 -112 128 128"', article)
        for name in ("campo", "lectura"):
            chart = ElementTree.parse(ROOT / f"web/{name}.svg").getroot()
            self.assertEqual(chart.get("viewBox"), "0 0 252 188")
        for name in ("ship", "horse", "visit", "unknown", "berth", "block", "eye"):
            self.assertIn(f"i-{name}", self.refs.ids)
        for name in ("vision", "rutas", "arte", "turnos", "glosario", "inventario"):
            section = self.document.split(f'<article id="{name}"')[1].split('</article>')[0]
            self.assertIn('href="#consulta"', section)

    def test_coast_contacts(self):
        tiles = self.coast_tiles()

        def neighbors(x, y):
            return {(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}

        water = {k for k, v in tiles.items() if v in ("#water", "#ship")}
        self.assertEqual(neighbors(8, 5) & water, {(8, 4)})
        distances = {(6, 3): 0}
        todo = [(6, 3)]
        for cell in todo:
            for nxt in neighbors(*cell) & water - distances.keys():
                distances[nxt] = distances[cell] + 1
                todo.append(nxt)
        self.assertEqual(distances[8, 4], 3)
        self.assertIn("El barco queda en (8, 4)", self.document)

    def test_coast_reservation(self):
        tiles = self.coast_tiles()
        areas = {"#water": "Agua abierta", "#field": "Tierra transitable",
                 "#beach": "Tierra transitable", "#road": "Tierra transitable",
                 "#berth": "Muelle"}
        source = (ROOT / "capitulos/generacion.md").read_text(encoding="utf8")
        sample = source.split("## Reserva de muelles\n")[1].split("\n1.")[0]
        template = [line.strip("|").strip().split(" | ") for line in sample.splitlines()
                    if line.startswith("| ")][1:]
        self.assertEqual(template, [["Agua abierta"] * 3,
                                    ["Tierra transitable", "Muelle", "Tierra transitable"],
                                    ["Tierra transitable"] * 3])
        # Las cuatro orientaciones conservan una sola llegada desde el agua.
        offsets = {(x - 8, y - 5): areas[tiles[x, y]] for x in range(7, 10) for y in range(4, 7)}
        for _ in range(4):
            self.assertEqual([[offsets[x, y] for x in (-1, 0, 1)] for y in (-1, 0, 1)], template)
            self.assertEqual(sum(v == "Agua abierta" for (x, y), v in offsets.items()
                                 if abs(x) + abs(y) == 1), 1)
            offsets = {(-y, x): v for (x, y), v in offsets.items()}
            template = [list(row) for row in zip(*template[::-1])]
        for coord in offsets:
            for obstacle in ("#ice", "#cliff", "#tree", None):
                self.assertNotEqual(areas.get(obstacle), offsets[coord])
        self.assertIn("Una punta entre dos canales queda descartada", self.document)

    def test_coast_separation(self):
        def reserve(x, y):
            return {(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)}

        center = reserve(8, 5)
        self.assertTrue(center <= self.coast_tiles().keys())
        self.assertFalse(reserve(5, 5) <= self.coast_tiles().keys())
        for x in range(5, 12):
            for y in range(2, 9):
                overlap = center & reserve(x, y)
                self.assertEqual(bool(overlap), max(abs(x - 8), abs(y - 5)) < 3)
        self.assertEqual(center & reserve(10, 5), {(9, 4), (9, 5), (9, 6)})
        self.assertIn("Las reservas de dos muelles no pueden superponerse", self.document)

    def test_coast_access_matrix(self):
        source = (ROOT / "capitulos/propiedades.md").read_text(encoding="utf8")
        section = source.split("## Casos de acceso\n")[1].split("\n## ")[0]
        rows = dict(line.strip("|").strip().split(" | ") for line in section.splitlines()
                    if line.startswith("| "))
        self.assertIn("puede amarrar", rows["Muelle libre"])
        self.assertIn("ocupada", rows["Barco con cabo sujeto al poste"])
        self.assertIn("esperar", rows["Figura sobre los tablones"])
        self.assertIn("no puede arrimarse", rows["Playa sin muelle o pared"])
        self.assertNotRegex(self.document, r"se define por lado|por lado de casilla|punto de atraque|barco arrimado|calado suficiente|desde ambos canales")

    def test_coast_reader(self):
        self.assertIn('href="#propiedades"', self.document)
        self.assertIn('propiedades--casos-de-acceso', self.refs.ids)
        self.assertEqual(self.document.count('data-image="amarre"'), 1)
        archive = self.document.split('<details id="archivo">')[1].split("</details>")[0]
        self.assertIn('data-image="amarre"', archive)
        self.assertIn("fuera de escala", archive)
        self.assertEqual(self.document.count('src="arte/amarre.png"'), 1)
        self.assertIn('<details>\n      <summary>Ver respuesta</summary>', self.document)
        self.assertIn('class="coast-gray"> Ver sin color', self.document)
        self.assertIn('class="coast-area"> Ver reserva de 3 × 3', self.document)
        css = (ROOT / "web/atlas.css").read_text(encoding="utf8")
        self.assertIn(f"left:{24 + 2*32}px;top:{24 + 2*32}px;width:{3*32}px;height:{3*32}px", css)
        self.assertIn('src="web/lectura.svg" width="252" height="188"', self.document)
        for chapter in ("agua", "generacion", "rutas", "vision", "glosario"):
            article = self.document.split(f'<article id="{chapter}"')[1].split('</article>')[0]
            self.assertIn('href="#propiedades"', article, chapter)

    def test_coast_links(self):
        script = (ROOT / "web/atlas.js").read_text(encoding="utf8")
        aliases = dict(re.findall(r'\["([a-z]+--[a-z-]+)", "([a-z]+--[a-z-]+)"\]', script))
        for legacy in ("propiedades--una-casilla-con-dos-costas", "propiedades--ficha-de-un-margen",
                       "vision--observacion-de-un-margen", "generacion--reserva-de-margenes"):
            self.assertIn(aliases[legacy], self.refs.ids)
            self.assertEqual(legacy.split("--")[0], aliases[legacy].split("--")[0])

        versioned = script.split("const revisedSections = new Set([")[1].split("]);")[0]
        sections = set(re.findall(r'"([a-z]+--[a-z-]+)"', versioned))
        self.assertTrue(sections <= set(self.refs.ids))
        for section in ("propiedades--de-la-navegacion-al-desembarco", "propiedades--casos-de-acceso",
                        "rutas--conexiones-de-la-costa"):
            self.assertIn(section, sections)
        self.assertIn('revisedSections.has(section) ? "--v2-"', script)

    def test_fixed_map_scale(self):
        article = self.document.split('<article id="arte"')[1].split('</article>')[0]
        self.assertIn("arte--la-escala-del-mapa", self.refs.ids)
        self.assertIn("Escala fija 1:1, sin zoom", article)
        self.assertIn("96 PPI", article)
        self.assertIn("casillas de 32 × 32 px", article)
        self.assertIn("proyección ortográfica local a 35° sobre la horizontal", article)
        self.assertIn("La vista a 22° permite comparar el relieve", article)
        self.assertIn("desde abajo a la derecha de la pantalla", article)
        self.assertIn("hacia arriba a la izquierda", article)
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
