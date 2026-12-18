"""Láminas a tamaño de exploración. Las piezas conservan sus coordenadas al compararlas."""
from math import atan2, degrees

FACTIONS = ("Pradera", "Tundra", "Nieve", "Desierto")
MOUNTS = ("castano", "alazan")
MINES = {
    "ladera": "Ladera", "piedemonte": "Pie de monte", "colina": "Colina",
    "talud": "Talud de arenisca", "desfiladero": "Desfiladero", "pozo": "Pozo independiente",
}
# Casilla y ajuste visual hasta el centro de las roderas, en píxeles.
START = (10, 9)
ROAD = ((11, 10, 14, -4), (12, 11, 0, 0), (12, 12, -10, -2),
        (11, 13, -10, -2), (11, 14, -14, -2))
AVAILABLE = 5


def use(key, x=0, y=0):
    return f'<use href="#{key}" x="{x}" y="{y}"/>'


def image(key, x, y, width, height):
    return (f'<image href="web/estudios/{key}.png" x="{x}" y="{y}" '
            f'width="{width}" height="{height}"/>')


def frame(body):
    return (f'<svg width="736" height="480" viewBox="0 0 736 480" '
            f'font-family="Georgia, serif" aria-hidden="true">{body}</svg>')


def rider(faction, mount, x, y):
    return (f'<g transform="translate({x} {y})">'
            '<path d="M-23-1Q-12-6 6-3L31 4 35 8 7 5-12 3Z" fill="#281a0d" opacity=".44"/>'
            '<ellipse rx="12" ry="4.5" fill="#211805" opacity=".56"/>'
            + image(f"f{faction:02}-{mount}", -64, -112, 128, 128) + '</g>')


def riders():
    # Cuatro recortes del mismo tamaño nativo, todos con el mismo origen.
    columns = []
    for index, biome in enumerate(FACTIONS):
        x = 184*index
        ground = ''.join(
            f'<svg y="{y}" width="184" height="192" overflow="hidden">'
            f'<image href="web/costa/{biome.lower()}.png" width="736" height="480" x="-308" y="-224"/>'
            + rider(index+1, mount, 92, 144) + '</svg>'
            for y, mount in zip((46, 238), MOUNTS))
        columns.append(f'<svg x="{x}" width="184" height="480" viewBox="0 0 184 480" overflow="hidden">'
                       + ground +
                       '<rect width="184" height="46" fill="url(#nogal)"/>'
                       + use("filete-oro", 0, 45)
                       + f'<text x="92" y="30" fill="#ffe4a1" font-size="20" text-anchor="middle">{biome}</text>'
                       + use("filete-oro", 0, 238)
                       + '<rect y="429" width="184" height="51" fill="url(#pano-verde)"/>'
                       + use("filete-oro", 0, 431)
                       + '<path d="M0 0V480" stroke="#33230d" stroke-width="4"/>'
                       '<path d="M1 0V480" stroke="#d79943"/></svg>')
    return frame(''.join(columns)
                 + '<text x="368" y="462" text-anchor="middle" fill="#ffe4ac" font-size="17">'
                 'Arriba, castaño en reposo. Abajo, alazán al paso con el pendón gastado.</text>')


def mines():
    pieces = ['<rect width="736" height="480" fill="url(#papel-fibra)"/>',
              '<path d="M18 240H718M249 24V456M487 24V456" stroke="#a9753e" opacity=".5"/>',
              use("floron", 249, 240), use("floron", 487, 240)]
    for index, (key, label) in enumerate(MINES.items()):
        x, y = 130 + (index % 3)*238, (index // 3)*236
        pieces += [image(key, x-112, y+6, 224, 192),
                   f'<text x="{x}" y="{y+218}" text-anchor="middle" font-size="18" fill="#382111">{label}</text>']
    return frame(''.join(pieces))


def landing():
    return ('<img src="web/costa/pradera.png" width="736" height="480" alt="" loading="lazy">'
            + frame(use("costa-barco") + use("muelle-oblicuo", 352, 192) + use("cabo-oblicuo")
                    + rider(1, "castano", 32*START[0]+16, 32*START[1]+16)))


def crop(x, y, width, height, source):
    return (f'<svg x="{x}" y="{y}" width="{width}" height="{height}" viewBox="{source}" '
            f'preserveAspectRatio="none" overflow="hidden">{use("modelo-interfaz")}</svg>')


def resources():
    bar = [crop(0, 0, 736, 42, "0 0 1536 86")]
    # Saldos al cierre del segundo día, a la derecha de cada icono.
    for x, count, gain in ((125, 2250, 250), (256, 15, 0), (372, 8, 0), (483, 2, 2), (579, 0, 0)):
        bar.append(f'<text x="{x}" y="26" fill="#fff0bf" font-size="16">{count}'
                   f'<tspan dx="4" font-size="12" fill="#e6c078">+{gain}</tspan></text>')
    return ''.join(bar)


def marks():
    prev = START
    cost = 0
    result = []
    for col, row, dx, dy in ROAD:
        step = col-prev[0], row-prev[1]
        cost += 2 if all(step) else 1
        angle = round(degrees(atan2(step[1], step[0]))) + 90
        key = "huella-llena" if cost <= AVAILABLE else "huella-hueca"
        x, y = col*32+16+dx, row*32+16+dy
        result.append(f'<g transform="translate({x} {y}) rotate({angle})">{use(key)}</g>')
        prev = col, row
    result.append(use("destino-abierto", x, y))
    return ''.join(result), cost


def panel(cost):
    return (crop(544, 42, 192, 438, "1168 86 368 938")
            + '<rect x="554" y="164" width="174" height="207" fill="#142015"/>'
            '<rect x="554" y="164" width="174" height="207" fill="url(#pano-verde)"/>'
            + '<g fill="#ffe5aa" font-size="16" text-anchor="middle">'
            '<text x="640" y="183">Pradera, día 3</text>'
            f'<text x="640" y="207" font-size="15" fill="#fff4d1">{AVAILABLE} PM disponibles</text>'
            + use("floron", 640, 222)
            + '<text x="640" y="251" font-size="21">Trazar ruta</text>'
            + f'<text x="640" y="276">{cost} PM en total</text></g>'
            + use("huella-llena", 575, 303) + use("huella-hueca", 575, 332)
            + '<g fill="#fff2d3" font-size="15"><text x="591" y="308">Hoy</text>'
            '<text x="591" y="337">Mañana</text>'
            + f'<text x="708" y="308" text-anchor="end">{AVAILABLE} PM</text>'
            + f'<text x="708" y="337" text-anchor="end">{cost-AVAILABLE} PM</text></g>'
            + use("floron", 640, 356)
            + '<text x="640" y="462" text-anchor="middle" fill="#ffe9b4" font-size="15">Terminar turno</text>')


def route():
    trail, cost = marks()
    return landing() + frame(trail + resources() + panel(cost))
