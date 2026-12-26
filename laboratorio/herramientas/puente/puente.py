"""Genera un puente medieval con color de piedra y normales por cara.

Ejecutar con Blender en modo de fondo y ajustes de fábrica. Las coordenadas
internas están en píxeles, Blender Z arriba, Godot Y arriba tras la exportación.
"""
import json
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent
rng = random.Random(421)
span = 68
height = 22.5
arches = [(-32, 12, 10.6), (0, 14, 13.6), (32, 12, 10.6)]
sun = json.loads((OUT.parent / "sol.json").read_text())
normals = []
vertices, faces, colors = [], [], []
base = ("e6be81", "c69258", "af8158", "deb885", "967058", "bc9168", "e4b071")
light = ("ffe4ae", "dfad72", "ffe0a5", "d0a06d", "e6bf8b")
paving = ("dda865", "f6cc8d", "ecbf86", "c89555", "e6af66", "ad7d53")
corner = ("b18f68", "906547", "a5886c", "cfb689", "b08c68")
green = ("707238", "515c18", "8b9639", "8b8238", "355228", "4d6729")
mortar = "493122"
dark = "38261c"


def deck(x):
    """Calzada elevada con arranques a nivel de la ribera."""
    return max(0.0, height * (1.0 - (x / span) ** 2))


def linear(n):
    n = min(max(n / 255, 0), 1)
    return n / 12.92 if n <= 0.04045 else ((n + 0.055) / 1.055) ** 2.4


def face(p, color, gain=1.0, reverse=False, tinted=False):
    if reverse:
        p = list(reversed(p))
    n = (Vector(p[1]) - Vector(p[0])).cross(Vector(p[2]) - Vector(p[0]))
    if n.length < 0.00001:
        return
    n.normalize()
    v = gain
    if n.z < -0.5:
        v *= 0.63
    center = sum(a[2] for a in p) / len(p)
    # El reflejo frío sólo afecta la piedra en contacto con el río.
    wet = max(0, 1 - center / 6) if tinted else 0
    r, g, b = bytes.fromhex(color)
    r, g, b = r - wet * 69, g - wet * 31, b + wet * 5
    values = []
    noise = rng.uniform(0.89, 1.09)
    for x, y, z in p:
        k = v * noise * rng.uniform(0.93, 1.08)
        k *= min(1.07, max(0.89, 1 + (z - center) * 0.032))
        values.append((linear(r * k), linear(g * k), linear(b * k), 1.0))
    start = len(vertices)
    vertices.extend(p)
    faces.append(tuple(range(start, start + len(p))))
    colors.extend(values)
    normals.extend([n] * len(p))


def prism(x0, y0, x1, y1, z0, z1, color, gain=1.0, bevel=0, lean=0, tinted=False):
    """Bloque de mampostería. La cara superior puede seguir la rampa."""
    def at(b, z):
        return [(x0 + b, y0 + b, z + b * lean),
                (x1 - b, y0 + b, z + (x1 - x0 - b) * lean),
                (x1 - b, y1 - b, z + (x1 - x0 - b) * lean),
                (x0 + b, y1 - b, z + b * lean)]
    lower = at(0, z0)
    upper = at(0, z1 - bevel)
    bevelled = at(bevel, z1)
    for j in range(4):
        n = (j + 1) % 4
        face([lower[j], lower[n], upper[n], upper[j]], color, gain, tinted=tinted)
        if bevel:
            face([upper[j], upper[n], bevelled[n], bevelled[j]], color, 1.17 * gain)
    face(bevelled, color, gain)


def segment(start, end, pitch, shift=0, scatter=0.21):
    x = start
    while x < end - 0.1:
        width = (shift if x == start and shift else pitch) * rng.uniform(1 - scatter, 1 + scatter)
        finish = x + width
        if finish > end - pitch * 0.58:
            finish = end
        yield x, finish
        x = finish


def arch_bottom(x):
    for cx, radius, rise in arches:
        a = (x - cx) / radius
        if abs(a) <= 1.0:
            return 0.62 + rise * math.sqrt(max(0, 1 - a * a))
    return -0.28


def core():
    # Los arcos son huecos a lo ancho del tablero. No hay planos recortados.
    limits = [-span, -56, -48, -44, -20, -14, 14, 20, 44, 48, 56, span]
    for x, w in zip(limits, limits[1:]):
        arc = next((a for a in arches if a[0] - a[1] == x), None)
        points = [x, w]
        if arc:
            points = [arc[0] - arc[1] * math.cos(j * math.pi / 18) for j in range(19)]
        for x0, x1 in zip(points, points[1:]):
            z0 = arch_bottom(x0) if arc else -0.28
            z1 = arch_bottom(x1) if arc else -0.28
            p0, p1 = deck(x0), deck(x1)
            for s in [-1, 1]:
                y = s * 15.45
                face([(x0, y, z0), (x1, y, z1), (x1, y, p1), (x0, y, p0)],
                     mortar, 0.92, reverse=s == 1)
            face([(x0, -15.45, p0), (x1, -15.45, p1), (x1, 15.45, p1), (x0, 15.45, p0)], "674127")
            face([(x0, -15.45, z0), (x0, 15.45, z0), (x1, 15.45, z1), (x1, -15.45, z1)],
                 "624836", 0.67)
        if not arc:
            continue
        for u in (x, w):
            face([(u, -15.45, -0.28), (u, 15.45, -0.28), (u, 15.45, 0.62), (u, -15.45, 0.62)],
                 dark, reverse=u == x)


def voussoirs(s):
    def point(cx, r, rise, a, e, y):
        return (cx + (r + e) * math.cos(a), s * y, 0.62 + (rise + e) * math.sin(a))
    for cx, r, rise in arches:
        count = 13 if cx else 15
        for i in range(count):
            key = i == count // 2
            a0, a1 = i * math.pi / count, (i + 1) * math.pi / count
            join = 0.026
            y = 16.82 + (0.42 if key else rng.uniform(-0.15, 0.15))
            thick = 4.7 if key else rng.uniform(3.2, 3.7)
            tone = rng.choice(light if key else base)
            # Cada dovela tiene un frente, un canto y un filete claro.
            pts = [(a0 + join, 0.03), (a0 + join, thick), (a1 - join, thick), (a1 - join, 0.03)]
            q = [point(cx, r, rise, a, e, y) for a, e in pts]
            back = [point(cx, r, rise, a, e, 15.30) for a, e in pts]
            face(q, tone, 1.53 if key else 1.20, reverse=s > 0, tinted=True)
            for j in range(4):
                n = (j + 1) % 4
                face([back[j], back[n], q[n], q[j]], tone, .74 if j == 3 else 1.0, reverse=s > 0)
            y0 = y + .08
            # Filete oscuro en el intradós para separar la rosca del agua.
            face([point(cx, r, rise, a0, 0, y0), point(cx, r, rise, a0, .78, y0),
                  point(cx, r, rise, a1, .78, y0), point(cx, r, rise, a1, 0, y0)],
                 "4c3324", .67, reverse=s > 0)
            face([q[1], point(cx, r, rise, a0 + join, thick + .42, y - .22),
                  point(cx, r, rise, a1 - join, thick + .42, y - .22), q[2]], "fff0bd", 1.10, reverse=s > 0)


def masonry(s):
    # Las hiladas se recortan en torno a la rosca del arco.
    def limit(x):
        for center, radius, rise in arches:
            k = (x - center) / (radius + 3)
            if abs(k) <= 1:
                return 0.62 + (rise + 3) * math.sqrt(1 - k * k)
        return -0.18
    for j in range(8):
        z0 = 2.85 * j
        for a, b in segment(-67.8, 67.8, 5.75, 3 if j % 2 else 5):
            x0, x1 = a + 0.32, b - 0.32
            l0, l1 = max(z0 + 0.27, limit(x0)), max(z0 + 0.27, limit(x1))
            h0, h1 = min(z0 + 2.54, deck(x0)), min(z0 + 2.54, deck(x1))
            if h0 < l0 + 0.16 or h1 < l1 + 0.16:
                continue
            y = s * rng.uniform(15.7, 15.98)
            p = [(x0, y, l0), (x1, y, l1), (x1, y, h1), (x0, y, h0)]
            tone = rng.choice(base)
            face(p, tone, .93, reverse=s > 0, tinted=True)
            face([p[3], p[2], (x1, y - s * .27, h1 + .30), (x0, y - s * .27, h0 + .30)],
                 tone, 1.2, reverse=s > 0)


def paving_stones():
    for j in range(5):
        y = -12.4 + j * 4.95
        for a, b in segment(-68, 68, 6.75, 3.4 if j % 2 else 6.2):
            x0, x1 = a + .31, b - .31
            z0, z1 = deck(x0) + .29, deck(x1) + .29
            c = rng.choice(paving)
            gain = (.62, .94, 1.04, 1, .78)[j]
            face([(x0, y, z0), (x1, y, z1), (x1, y + 4.08, z1), (x0, y + 4.08, z0)], c, gain)
            face([(x0, y + 4.08, z0), (x1, y + 4.08, z1), (x1, y + 4.31, z1 - .06),
                  (x0, y + 4.31, z0 - .06)], c, 1.22)


def parapet(s):
    def span_wall(d1, d2):
        return sorted((s * d1, s * d2))
    for j in range(2):
        for a, b in segment(-59.0, 59.0, 6.5 if j else 5.2, 3.2 if j else 5):
            shift = (deck(b) - deck(a)) / (b - a)
            if not j:
                y0, y1 = span_wall(12, 15.75)
                prism(a, y0, b, y1,
                      deck(a) - .48, deck(a) + 5.44, mortar, .94, lean=shift)
                y0, y1 = span_wall(11.8, 16.1)
                prism(a + .31, y0, b - .31, y1, deck(a) + .12, deck(a) + 2.24,
                      rng.choice(corner), .98, lean=shift)
                for y in (y0, y1):
                    q = [(a + .36, y, deck(a) + 2.7), (b - .35, y, deck(b) + 2.7),
                         (b - .35, y, deck(b) + 4.86), (a + .36, y, deck(a) + 4.86)]
                    face(q, rng.choice(base), .97, reverse=y == y1)
            else:
                y0, y1 = span_wall(11.24, 16.95)
                prism(a + .37, y0, b - .37, y1, deck(a) + 5.3, deck(a) + 7.12,
                      rng.choice(light), 1.0, bevel=.41, lean=shift)


def pillar(x, s):
    y = s * 14.05
    h = deck(x) + 9.25
    def block(w, lo, hi, tone, gain=1, bevel=0.0):
        prism(x - w/2, y - w/2, x + w/2, y + w/2, lo, hi, tone, gain, bevel=bevel, tinted=True)
    block(12.4, -.18, 1.31, "594731", bevel=.42)
    block(11.0, 1.34, 2.74, "ab8e66", bevel=.59)
    block(9.0, 2.3, h, dark)
    for i in range(5):
        bottom = 2.72 + i * (h - 2.7) / 5
        top = 2.72 + (i + 1) * (h - 2.7) / 5
        block(9.48 if i in (0, 3) else 9.21, bottom + .31, top - .35, rng.choice(base), bevel=.43)
    block(10.58, h - .03, h + 1.91, '987450', .94, .57)
    block(9.95, h + 1.87, h + 3.10, 'fbe1ac', 1.10, .41)
    block(7.8, h + 3.10, h + 4.35, 'eac491', bevel=.44)
    if s > 0:
        lantern(x, y, h + 4.35)


def lantern(x, y, z):
    def block(w, lo, hi, tone, gain=1, bevel=0.0):
        prism(x - w/2, y - w/2, x + w/2, y + w/2, z + lo, z + hi, tone, gain, bevel=bevel)
    block(3.54, 0, 1.20, '573621', bevel=.35)
    block(1.61, 1.14, 3.75, '2e1d11')
    block(5.1, 3.42, 4.5, '3f281a', bevel=.48)
    block(3.72, 4.5, 9.0, "ffbc43", 1.77)
    for u in (-1.8, 1.8):
        for v in (-1.8, 1.8):
            prism(x + u - .42, y + v - .42, x + u + .42, y + v + .42,
                  z + 4.20, z + 9.0, '482813')
    block(5.6, 8.97, 10.18, '39241f', bevel=.59)
    block(4.9, 10.18, 11.6, '9c5c24', bevel=1.4)
    block(1.54, 11.50, 13.12, 'ebad52', bevel=.41)


def buttress(x, s):
    """Tajamar en cuña hasta el arranque de las dovelas."""
    for i in range(4):
        r = (3.8, 3.7, 3.3, 3.1)[i]
        t = ((x - r, s * 15.5), (x, s * (20.6 - .36 * i)), (x + r, s * 15.5))
        for j in (0, 1):
            lo, hi = i * 2.26 - .18, i * 2.26 + 1.96
            q = [(*t[j], lo), (*t[j+1], lo), (*t[j+1], hi), (*t[j], hi)]
            face(q, rng.choice(base), .91, reverse=s == 1, tinted=True)
            face([q[-1], q[-2], (t[j+1][0], t[j+1][1] - s * .24, hi + .25),
                  (t[j][0], t[j][1] - s * .24, hi + .25)], rng.choice(light), .96, reverse=s == 1)
    face([(*p, 8.88) for p in t], 'd6a878', .91, reverse=s == 1)
    # Despiece en el basamento para contrastar con las ondas.
    for h, w, c in ((1.1, 4.0, "443427"), (2.1, 3.65, "a49578")):
        lo, hi = sorted((s * 14.7, s * 21.3))
        prism(x - w, lo, x + w, hi, h - 1.35, h - .10, c, .95, bevel=.4, tinted=True)


def ivy(x, y, z, width, count):
    for _ in range(count):
        x0 = x + rng.uniform(-width, width)
        z0 = z + rng.uniform(-.65, 1.13)
        w = rng.uniform(.40, 1.5)
        h = rng.uniform(.56, 2.0)
        a = y + rng.uniform(-.63, .24)
        face([(x0 - w, a, z0), (x0 + .4, a - .77, z0 - h), (x0 + w, a, z0 + .37),
              (x0, a + .37, z0 + h)], rng.choice(green), rng.uniform(.75, 1.2))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    core()
    paving_stones()
    for s in (-1, 1):
        masonry(s)
        voussoirs(s)
        parapet(s)
        for side in (-1, 1):
            pillar(54.4 * side, s)
            buttress(17 * side, s)
    for x in (-54, 54):
        ivy(x, -20.40, 1.52, 6.5, 22)
        ivy(x + 1, -19.66, 3.1, 4.5, 10)
        ivy(x - 6.4, -16.5, 4.28, 2.7, 7)
        ivy(x + 4.2, -18.1, 9.32, 1.9, 8)
    ivy(16.8, -18.9, 8.2, 1.78, 5)
    ivy(-18, -18.85, 6.2, 2.2, 6)
    ivy(-35, -16.9, 18.5, 2.1, 8)
    ivy(37.4, -16.6, 16.7, 2.4, 8)
    mesh = bpy.data.meshes.new("Mampostería")
    mesh.from_pydata(vertices, [], faces)
    mesh.validate()
    mesh.update()
    attr = mesh.color_attributes.new(name="Piedra", type='FLOAT_COLOR', domain='POINT')
    attr.data.foreach_set("color", [a for c in colors for a in c])
    mesh.color_attributes.active_color = attr
    obj = bpy.data.objects.new("Puente", mesh)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.new("Luz pintada")
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    vertex = tree.nodes.new("ShaderNodeVertexColor")
    vertex.layer_name = attr.name
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    tree.links.new(vertex.outputs[0], output.inputs[0])
    mesh.materials.append(mat)
    print(len(vertices), "vértices", len(faces), "caras", sum(len(f) - 2 for f in faces), "triángulos")
    return obj


def export(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT / "puente.glb"),
                              export_format='GLB', use_selection=True, export_animations=False,
                              export_vertex_color='ACTIVE', export_normals=True,
                              export_yup=True, export_materials='EXPORT')


def illuminate(obj, yaw):
    """Reproducir en las láminas la iluminación del shader de mampostería."""
    x, f = sun["derecha"], sun["frente"]
    c, s = math.cos(yaw), math.sin(yaw)
    direction = Vector((x*c+f*s, x*s-f*c, sun["altura"])).normalized()
    rgba = []
    for n, color in zip(normals, colors):
        value = .465 + .545 * max(0, n.dot(direction)) + .042 * max(0, n.z)
        rgba.extend([v*value**2.2 for v in color[:3]] + [1.0])
    obj.data.color_attributes["Piedra"].data.foreach_set("color", rgba)
    obj.data.update()


def render(obj):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.cycles.seed = 421
    scene.cycles.use_denoising = False
    scene.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
    scene.cycles.filter_width = 1.09
    scene.cycles.max_bounces = 0
    scene.render.resolution_x, scene.render.resolution_y = 192, 128
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    cam = bpy.data.cameras.new("Ortográfica")
    cam.type = 'ORTHO'
    cam.ortho_scale = 192
    cam.clip_end = 1000
    camera = bpy.data.objects.new("Cámara", cam)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for angle, elev, name in ((0, 30, "0"), (45, 30, "45"), (45, 22, "45-22"), (0, 22, "22"), (0, 35, "35")):
        theta = math.radians(elev)
        focus = Vector((0, 0, 16 / math.cos(theta)))
        yaw = math.radians(angle)
        illuminate(obj, yaw)
        camera.location = focus + Vector((math.sin(yaw) * math.cos(theta),
                                          -math.cos(yaw) * math.cos(theta), math.sin(theta))) * 350
        camera.rotation_euler = (math.pi / 2 - theta, 0, yaw)
        scene.render.filepath = str(OUT / f"render-{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bridge = build()
    export(bridge)
    render(bridge)
