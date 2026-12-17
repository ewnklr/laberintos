"""Servidor del atlas privado. La copia estática se puede servir por separado."""
import argparse
from pathlib import Path
import sqlite3

from flask import Flask, Response, abort, jsonify, request, send_from_directory
import lienzo
from hilos import DEFAULT_DB, Conflict, catalog, conversations, initialize, record

ROOT = Path(__file__).resolve().parent


def create_app(path=DEFAULT_DB, port=5091):
    app = Flask(__name__, static_folder=None)
    app.config.update(MAX_CONTENT_LENGTH=65536, TRUSTED_HOSTS=["127.0.0.1", "localhost"])
    pieces = catalog()
    initialize(path)
    lienzo.initialize_board(path)

    @app.before_request
    def local():
        host = request.host
        if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
            abort(403)
        if request.path.startswith("/api/"):
            if (request.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin" or
                    request.headers.get("Origin", f"http://{host}") != f"http://{host}"):
                abort(403)
            if request.method == "POST":
                if request.headers.get("Origin") != f"http://{host}":
                    abort(403)
                if request.path == "/api/imagenes":
                    request.max_content_length = lienzo.LIMIT
                elif not request.is_json:
                    abort(403)

    @app.after_request
    def private(response):
        response.headers["Cache-Control"] = "no-store" if request.path.startswith("/api/") else "no-cache"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
        return response

    @app.get("/")
    @app.get("/index.html")
    def index():
        return send_from_directory(ROOT, "index.html")

    @app.get("/web/<path:name>")
    @app.get("/arte/<path:name>")
    def files(name):
        directory = request.path.split("/")[1]
        if Path(name).suffix.lower() not in {".js", ".css", ".svg", ".png"}:
            abort(404)
        return send_from_directory(ROOT / directory, name)

    @app.route("/api/hilos", methods=["GET", "POST"])
    def threads():
        try:
            if request.method == "POST":
                thread = record(path, request.get_json(), pieces)
                return jsonify(id=thread)
            return jsonify(threads=conversations(path))
        except Conflict as exc:
            return jsonify(error=str(exc)), 409
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        except sqlite3.Error:
            return jsonify(error="No se pudo acceder al archivo local. Volvé a intentar."), 503

    @app.route("/api/tablero", methods=["GET", "POST"])
    @app.post("/api/imagenes")
    def workspace():
        try:
            if request.method == "GET":
                return jsonify(items=lienzo.snapshot(path))
            if request.path == "/api/imagenes":
                return jsonify(image=lienzo.put_picture(path, request.get_data()))
            return jsonify(item=lienzo.update(path, request.get_json(), pieces))
        except Conflict as exc:
            return jsonify(error=str(exc)), 409
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        except sqlite3.Error:
            return jsonify(error="No se pudo acceder al tablero."), 503

    @app.get("/api/imagenes/<ident>")
    def picture(ident):
        image = lienzo.get_picture(path, ident)
        if not image:
            abort(404)
        return Response(image["content"], mimetype=image["mime"],
                        headers={"Content-Security-Policy": "default-src 'none'; sandbox"})

    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5091)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    args = parser.parse_args()
    create_app(args.db, args.port).run(host="127.0.0.1", port=args.port, debug=False)
