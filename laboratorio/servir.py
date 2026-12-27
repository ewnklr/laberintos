#!/usr/bin/env python3
"""Vista SVG del mapa y, si está instalada, la exportación de estudio."""
import argparse
import errno
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import urlopen
import webbrowser

BASE = Path(__file__).resolve().parent
MAPA = "/pantalla/valle.svg"
ARCHIVOS = {
    MAPA, "/pantalla/mapa.js", "/pantalla/contorno.webp", "/pantalla/bosques.json",
    "/pantalla/sombra-22.png", "/pantalla/sombra-35.png",
    "/godot/arte/aventura/valle.json", "/godot/arte/aventura/piezas.png",
    "/godot/arte/aventura/suelo.png", "/godot/arte/aventura/sombras-35.png",
    "/godot/arte/aventura/sombras-22.png",
}


class Visor(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map, ".svg": "image/svg+xml",
        ".wasm": "application/wasm", ".pck": "application/octet-stream",
        ".webp": "image/webp", ".js": "text/javascript", ".json": "application/json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, must-revalidate")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def send_head(self):
        uri = urlsplit(self.path)
        carpeta = Path(self.directory)
        if uri.path == "/":
            params = parse_qs(uri.query)
            variante = params.get("variant", ["G"])[0]
            if "comparar" not in params and variante in ("F", "G"):
                opciones = {}
                if variante == "F" or params.get("angulo") == ["22"]:
                    opciones["angulo"] = "22"
                if params.get("foco") == ["molino"]:
                    opciones["foco"] = "molino"
                self.send_response(302)
                self.send_header("Location", MAPA + ("?" + urlencode(opciones) if opciones else ""))
                self.end_headers()
                return None
            self.path = "/index.html"
        nombre = urlsplit(self.path).path
        if nombre not in ARCHIVOS:
            # Sólo la exportación del laboratorio contiene estos archivos.
            if not (carpeta / "index.wasm").is_file() or not re.fullmatch(r"/index\.[A-Za-z0-9_.-]+", nombre):
                self.send_error(404)
                return None
        archivo = Path(self.translate_path(self.path)).resolve()
        if not archivo.is_relative_to(carpeta) or not archivo.is_file():
            self.send_error(404)
            return None
        return super().send_head()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=5093)
    parser.add_argument("--sin-abrir", action="store_true")
    args = parser.parse_args()
    carpeta = BASE / "Web" if (BASE / "Web").is_dir() else BASE
    for nombre in sorted(ARCHIVOS):
        archivo = carpeta / nombre[1:]
        if not archivo.is_file():
            parser.error(f"Falta {nombre}. Verificar la instalación del mapa.")
        with archivo.open("rb") as f:
            if f.read(32).startswith(b"version https://git-lfs"):
                parser.error("Faltan los originales de Git LFS.")
    url = f"http://{args.bind}:{args.port}{MAPA}"
    try:
        servidor = ThreadingHTTPServer((args.bind, args.port), partial(Visor, directory=str(carpeta)))
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        with urlopen(url, timeout=2) as respuesta:
            if respuesta.read(65536) != (carpeta / MAPA[1:]).read_bytes():
                parser.error("El puerto está ocupado por otra aplicación.")
        if not args.sin_abrir:
            webbrowser.open(url)
        return
    with servidor:
        url = f"http://{args.bind}:{servidor.server_port}{MAPA}"
        print(url, flush=True)
        if not args.sin_abrir:
            webbrowser.open(url)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
