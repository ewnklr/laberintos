"""Catálogo de piezas con archivo propio y tamaño de mapa."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "web" / "estudios"
PIECES = json.loads((HERE / "piezas.json").read_text(encoding="utf8"))
SHEET = "bosque-aserradero"
CARDS = {"storyboard--"+key: ART / (key+".png") for key in (*PIECES, SHEET)}
