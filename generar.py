"""Genera el documento estático a partir de capítulos Markdown locales de confianza."""
from html import escape
from pathlib import Path
import re

import markdown

ROOT = Path(__file__).resolve().parent
CHAPTERS = {
    "Introducción": [
        ("marco", "Marco narrativo", "book", "pradera", "Una ciudad aislada y una ruta comercial por recuperar."),
        ("alcance", "Alcance del diseño", "layers", "despiece", "Reglas, parámetros y límites de la primera etapa."),
    ],
    "Mecánicas": [
        ("turnos", "Turnos y calendario", "calendar", "pradera", "Apertura, acciones y cierre de cada día."),
        ("recursos", "Recursos", "coins", "bienes", "Productores, recogida e ingresos diarios."),
        ("movimiento", "Movimiento del héroe", "horse", "jinete", "Puntos diarios, tropas, equipo y terreno."),
        ("vision", "Niebla de guerra", "eye", "tundra", "Visibilidad, descubrimiento y memoria."),
        ("consulta", "Consulta del mapa", "pin", "interfaz", "Anticipar una acción con el puntero, el teclado o un toque."),
        ("rutas", "Búsqueda de rutas", "route", "caminos", "Costes, accesos y rutas para carros."),
        ("eventos", "Eventos y excavación", "shovel", "lugares", "Condiciones, recompensas y acciones."),
    ],
    "Geografía": [
        ("propiedades", "Propiedades del terreno", "grid", "amarre", "Cómo reconocer el paso, el muelle y los obstáculos."),
        ("agua", "Agua y litoral", "waves", "hidrografia", "Fiordos, deltas, estuarios y costas por terreno."),
        ("relieve", "Relieve y obstáculos", "mountain", "montanas", "Cordilleras, pasos y restricciones de tránsito."),
        ("terreno", "Terrenos y transiciones", "layers", "ecotonos", "Suelos, vegetación y bordes entre casillas."),
    ],
    "Mundo y arte": [
        ("facciones", "Facciones", "flag", "heraldica", "Cuatro identidades visuales y sus entornos."),
        ("generacion", "Generación del mapa", "map", "desierto", "Semillas, geografía y variaciones."),
        ("arte", "Referencias visuales", "image", "interfaz", "Escala fija, cámara, animación e interfaz."),
    ],
    "Referencia": [
        ("glosario", "Glosario técnico", "library", "naturaleza", "Definiciones del modelo de juego."),
        ("inventario", "Inventario visual", "grid", "despiece", "Tipos, relaciones y montaje de piezas."),
        ("casos", "Casos de prueba", "check", "nieve", "Resultados de referencia para dos días."),
    ],
}
GALLERY = {
    "montanas": "Relieve y pasos", "costas": "Costas por terreno", "hidrografia": "Formas del agua",
    "comarca": "Mapa regional", "pradera": "Pradera", "tundra": "Tundra",
    "nieve": "Nieve", "desierto": "Desierto", "heraldica": "Emblemas",
    "ecotonos": "Transiciones", "caminos": "Caminos", "naturaleza": "Vegetación y relieve",
    "jinete": "Estudio de héroe y montura", "despiece": "Módulos de ciudad", "lugares": "Lugares visitables",
    "bienes": "Recursos y objetos", "interfaz": "Estudio de interfaz",
    "amarre": "Estudio de materiales del muelle y del acantilado",
}


def icon(name):
    return f'<svg class="icon" aria-hidden="true"><use href="#i-{name}"/></svg>'


def picture(name, caption):
    if not (ROOT / "arte" / f"{name}.png").is_file():
        raise FileNotFoundError(name)
    return (f'<figure><button class="open-image" data-image="{name}" aria-label="Ampliar {caption}">'
            f'<img alt="{caption}" src="arte/{name}.png" loading="lazy">{icon("expand")}</button>'
            f'<figcaption>{caption}</figcaption></figure>')


def chapter(key, group):
    source = ROOT / ("glosario.md" if key == "glosario" else f"capitulos/{key}.md")
    content = markdown.markdown(source.read_text(encoding="utf8"), extensions=["tables", "toc"])
    content = re.sub(r'<p><img alt="([^"]+)" src="\.\./arte/([a-z-]+)\.png" /></p>',
                     lambda m: picture(m[2], m[1]), content)
    content = re.sub(r'<p><img alt="([^"]+)" src="\.\./web/escala\.svg" /></p>',
                     r'<figure class="scale"><div tabindex="0" role="region" aria-label="Escala fija del mapa">'
                     r'<img src="web/escala.svg" width="608" height="256" '
                     r'alt="Héroe de 64 px, 96 con pendón, vano de 44 por 76 px y roble de 128 px.">'
                     r'</div><figcaption>\1</figcaption></figure>', content)
    if key == "propiedades":
        exercise = (ROOT / "web/lectura.html").read_text(encoding="utf8")
        content = re.sub(r'<p><img alt="[^"]+" src="\.\./web/lectura\.svg" /></p>',
                         lambda _: exercise, content)
    content = re.sub(r'href="(?:capitulos/)?([a-z]+)\.md"', r'href="#\1"', content)
    content = content.replace(' id="', f' id="{key}--')
    content = content.replace("<table>", '<div class="table-wrap" tabindex="0"><table>').replace("</table>", "</table></div>")
    if key == "consulta":
        sample = (ROOT / "web/consulta.html").read_text(encoding="utf8")
        # Usar directamente el dibujo acotado, incluso al abrir index.html sin servidor.
        scale = (ROOT / "web/escala.svg").read_text(encoding="utf8")
        rider = re.search(r'<g id="rider"[^>]*>(.*?)</g>', scale, re.S)[1]
        content = content.replace('<!-- consulta -->', sample.replace('{{RIDER}}', rider))
    return (f'<article id="{key}" data-group="{group}" hidden><div class="eyebrow">{group}</div>'
            f'{content}</article>')


def render():
    navigation, home, chapters = [], [], []
    for group, items in CHAPTERS.items():
        navigation.append(f'<h2>{group}</h2>')
        cards = []
        for key, title, symbol, art, description in items:
            navigation.append(f'<a href="#{key}">{icon(symbol)}{title}</a>')
            chapters.append(chapter(key, group))
            cards.append(f'<a class="card {art}" href="#{key}"><img src="arte/{art}.png" alt="" loading="lazy">'
                         f'<div><h3>{title}{icon("arrow")}</h3><p>{description}</p></div></a>')
        if group != "Introducción":
            home.append(f'<section class="collection"><h2>{group}</h2><div class="cards">{"".join(cards)}</div></section>')
    gallery = "".join(picture(key, escape(caption)) for key, caption in GALLERY.items())
    template = (ROOT / "web/atlas.html").read_text(encoding="utf8")
    values = {"NAV": "".join(navigation), "HOME": "".join([home[1],home[0],*home[2:]]), "PAGES": "\n".join(chapters),
              "GALLERY": gallery, "ICONS": (ROOT / "web/iconos.svg").read_text(encoding="utf8")}
    return re.sub(r"\{\{([A-Z]+)}}", lambda m: values[m[1]], template)


if __name__ == "__main__":
    (ROOT / "index.html").write_text(render(), encoding="utf8")
