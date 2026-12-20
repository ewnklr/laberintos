"""Catálogo de piezas con archivo propio y tamaño de mapa."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "web" / "estudios"
PIECES = json.loads((HERE / "piezas.json").read_text(encoding="utf8"))
SHEET = "bosque-aserradero"
WOODS = json.loads((HERE / "bosque.json").read_text(encoding="utf8"))
SHEETS = {
    SHEET: "inventario",
    "bosque-denso": "inventario-bosque",
    "bosque-paso": "abierto",
    "bosque-cierre": "cerrado",
    "bosque-huella": "huella",
}
CARDS = {"storyboard--"+key: ART / (key+".png") for key in (*PIECES, *WOODS, *SHEETS)}


def is_sheet(card):
    return card.removeprefix("storyboard--") in SHEETS
