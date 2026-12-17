"""Componer las tarjetas y los cuadros del storyboard con el arte del atlas."""
from html import escape

CATEGORIES = {
    "escenas": "Escenas", "assets": "Assets", "pantallas": "Pantallas", "animaciones": "Animaciones",
}
# Recortes en píxeles del estudio de bienes. Cada elemento conserva identidad propia.
GOODS = (
    ("oro", "Oro", "recurso.oro", 20, 85, 304, 300),
    ("madera", "Madera", "recurso.madera", 324, 85, 316, 300),
    ("mineral", "Mineral", "recurso.mineral", 640, 85, 284, 300),
    ("provisiones", "Provisiones", "recurso.provision", 924, 85, 320, 300),
    ("ambar", "Ámbar", "recurso.ambar", 1244, 85, 292, 300),
    ("brujula", "Brújula", "artefacto.brujula", 0, 395, 500, 550),
    ("sello", "Sello", "artefacto.sello", 500, 395, 480, 550),
    ("herradura", "Herradura", "artefacto.herradura", 980, 395, 556, 550),
)
SEQUENCE = (
    ("llegada", "Aproximación", "El barco se acerca desde el noroeste. El ancla señala la plataforma libre.", 146),
    ("amarre", "Amarre", "El barco ocupa el agua frente al muelle. El cabo une el casco al poste.", 162),
    ("salida", "Salida a tierra", "El héroe desembarcó y dejó libre la plataforma. El barco sigue amarrado.", 218),
    ("camino", "Camino al interior", "El jinete sigue las roderas. El muelle queda atrás, todavía a la vista.", 278),
)


def coast(step, biome="pradera"):
    """Compartir los grupos de la lámina 1:1 sin repetir identificadores SVG."""
    def layer(key, x=0, y=0):
        return f'<use href="#costa-{key}" x="{x}" y="{y}"/>'

    parts = [layer("barco", -64, -64) if step == "llegada" else layer("barco"), layer("plataforma")]
    if step != "llegada":
        parts.append(layer("cabo"))
    if step in ("salida", "camino"):
        parts.append(layer("heroe", -64, -64) if step == "salida" else layer("heroe"))
    return (f'<img src="web/costa/{biome}.png" width="736" height="480" alt="" loading="lazy">'
            f'<svg width="736" height="480" aria-hidden="true">{"".join(parts)}</svg>')


def panel(step):
    """Tres estados estáticos de pantalla, con datos de los ejemplos del atlas."""
    if step == "cierre":
        return (f'<div class="sb-backdrop">{coast("camino")}</div>'
                '<div class="sb-ledger"><small>CIERRE DEL DÍA 2</small><b>Producción diaria</b>'
                '<span>Mina de oro <strong>+250</strong></span><span>Molino <strong>+2 provisiones</strong></span>'
                '<em>Saldo de oro 2250 / Provisiones 2</em></div>')
    if step == "consulta":
        return (f'{coast("amarre")}<div class="sb-hud">Barco propio</div>'
                '<div class="sb-inspect"><small>MUELLE / 11, 6</small><b>Desembarcar</b>'
                'Plataforma libre<br>El barco queda amarrado.</div>')
    return (f'{coast("camino")}<div class="sb-hud">Exploración</div>'
            '<div class="sb-strip">Jinete <span>Camino</span><span>12, 11</span></div>')


def storyboard(root, gallery):
    template = (root / "web/storyboard/tablero.html").read_text(encoding="utf8")
    template = template.replace("{{CANVAS}}", (root / "web/storyboard/lienzo.html").read_text(encoding="utf8"))
    groups, tabs = [], []
    count = 0

    def group(category, title, cards):
        nonlocal count
        count += len(cards)
        groups.append(f'<section data-category="{category}"><h2 id="storyboard--{category}-{len(groups)+1}">'
                      f'{title}</h2><div class="sb-cards">{"".join(cards)}</div></section>')

    def card(key, title, subtitle, visual, detail, ref, mode="map", focus=240):
        # El identificador permanece estable aunque cambie el orden o la descripción.
        target = f"storyboard--{key}"
        return (f'<a class="sb-card" id="{target}" href="#{target}" data-ref="{ref}" '
                f'data-detail="{escape(detail, quote=True)}" data-mode="{mode}">'
                f'<span class="sb-window"><span class="sb-art {mode}" aria-hidden="true" '
                f'style="--focus:{focus}px">{visual}</span></span>'
                f'<span class="sb-caption"><strong>{escape(title)}</strong><span>{escape(subtitle)}</span></span></a>')

    group("escenas", "Del mar al camino", [
        card(key, title, f"Plano {i:02d} / Pradera", coast(key), detail,
             "propiedades--de-la-navegacion-al-desembarco", focus=focus)
        for i, (key, title, detail, focus) in enumerate(SEQUENCE, 1)])
    group("escenas", "El mismo plano en otros terrenos", [
        card(key, gallery[key], "Plano 04 / Variante", coast("camino", key),
             "Comparar el contacto de los cascos y el camino, la orilla y la lectura del muelle.",
             f"laminas--costa-{key}", focus=279) for key in ("tundra", "nieve", "desierto")])

    pieces = [
        ("jinete", "Jinete", "actor.jinete", "128 × 128 px. Altura de 64 px hasta la coronilla y 96 px hasta el pendón.",
         '<img src="web/costa/jinete.png" width="128" height="128" alt="">'),
        ("barco", "Barco", "actor.barco", "Lienzo de 96 × 96 px. La proporción del casco y la vela está en estudio.",
         '<img src="web/costa/barco.png" width="96" height="96" alt="">'),
        ("muelle", "Muelle", "costa.muelle", "La plataforma de 32 × 32 px contiene los cuatro postes y el ancla.",
         '<svg width="32" height="32"><use href="#muelle" x="-352" y="-192"/></svg>'),
    ]
    group("assets", "Piezas del mapa", [
        card(key, title, code, art, desc, "inventario", "sprite") for key, title, code, desc, art in pieces])
    for kind, label in (("recurso", "Recursos"), ("artefacto", "Artefactos")):
        group("assets", label, [
            card(key, title, code,
                 f'<svg viewBox="{x} {y} {w} {h}" width="{w}" height="{h}">'
                 '<image href="arte/bienes.png" width="1536" height="1024"/></svg>',
                 "Estudio de material y silueta para el inventario. El tamaño del icono queda por definir.",
                 "inventario", "study")
            for key, title, code, x, y, w, h in GOODS if code.startswith(kind + ".")])
    def study(key):
        w, h = (1774, 887) if key == "heraldica" else (1536, 1024)
        return f'<img src="arte/{key}.png" width="{w}" height="{h}" alt="" loading="lazy">'

    group("assets", "Estudios de conjunto", [
        card("estudio-" + key, gallery[key], "Estudio visual",
             study(key), "Composición de referencia para revisar formas y materiales.",
             "laminas", "study")
        for key in ("jinete", "heraldica", "despiece", "lugares", "naturaleza", "caminos", "montanas",
                    "costas", "hidrografia", "ecotonos", "pradera", "tundra", "nieve", "desierto", "comarca")])

    group("pantallas", "Interfaz de exploración", [
        card("exploracion", "Mapa de exploración", "Boceto de pantalla", panel("mapa"),
             "Identificar el actor y su casilla sin tapar el camino.", "arte--interfaz-de-exploracion", focus=365),
        card("consulta", "Consulta del muelle", "Boceto de pantalla", panel("consulta"),
             "El pasajero puede bajar a tierra. La consulta previa conserva los puntos de movimiento.",
             "consulta", focus=281),
        card("cierre", "Cierre del día", "Boceto de pantalla", panel("cierre"),
             "Separar la producción de la mina y del molino del saldo final del segundo día.", "casos", focus=226),
        card("interfaz", "Distribución de paneles", "Estudio visual",
             study("interfaz"), "Composición de referencia, fuera de escala.",
             "arte--interfaz-de-exploracion", "study")])
    group("animaciones", "Referencias para animar más adelante", [
        card("trote", "Trote del jinete", "Pendiente", coast("camino"),
             "Referencia estática. Revisar el apoyo entre los cascos, el pendón y la capa antes de dibujar las seis fases.",
             "arte--animacion-del-desplazamiento", focus=318),
        card("fin-dia", "Transición de día", "Pendiente", panel("cierre"),
             "Referencia estática del cierre. Revisar qué información debe permanecer visible al pasar al día siguiente.",
             "turnos", focus=226)])

    for key, label in CATEGORIES.items():
        tabs.append(f'<a id="storyboard--{key}" href="#storyboard--{key}">{label}</a>')
    return (template.replace("{{CATEGORIES}}", "".join(tabs)).replace("{{CARDS}}", "".join(groups))
            .replace("{{TOTAL}}", str(count)))
