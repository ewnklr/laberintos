extends RefCounted

# Convención del suelo: x al este, y del mapa hacia el sur (z en Godot 3D).
enum Vista {PLANO, NORTE, DIAGONAL, BAJA, MIXTA, AVENTURA_22, AVENTURA_35}
const LADO := 1600.0
const CELDA := 32.0
const LAMINA := Vector2i(736, 480)
const INICIO := Vector2(535, 664)
const ELEVACION := 30.0
const ELEVACION_BAJA := 22.0

# En las pantallas angostas conservar al jinete y el umbral en el mismo
# encuadre. La distancia por píxel del mapa permanece constante.
static func inicio(ventana: Vector2, vista: int = Vista.PLANO) -> Vector2:
	var foco := INICIO
	var margen := 43 if aventura(vista) else 100
	foco.x = maxf(foco.x, minf(610, 688 + margen - ventana.x * .5))
	foco.y = maxf(foco.y, 816 + (12 if aventura(vista) else 36) - ventana.y * .5)
	return foco

static func aventura(vista: int) -> bool:
	return vista in [Vista.AVENTURA_22, Vista.AVENTURA_35]

static func elevacion(vista: int) -> float:
	if vista == Vista.AVENTURA_35:
		return 35.0
	return ELEVACION_BAJA if vista in [Vista.BAJA, Vista.AVENTURA_22] else ELEVACION

static func giro(vista: int) -> float:
	return 45.0 if vista in [Vista.DIAGONAL,Vista.BAJA] else 0.0

# El relieve de las piezas se resuelve en el atlas, sin escorzar el mapa.
static func suelo_cuadrado(vista: int) -> bool:
	return vista in [Vista.PLANO, Vista.MIXTA] or aventura(vista)

static func proyectar(delta: Vector2, vista: int) -> Vector2:
	if suelo_cuadrado(vista):
		return delta
	var v := delta.rotated(deg_to_rad(giro(vista)))
	return Vector2(v.x, v.y * sin(deg_to_rad(elevacion(vista))))

# En los empates elegir siempre el píxel de la derecha o de abajo.
# Así desplazar una fila no altera la separación al cruzar el centro.
static func pixel(delta: Vector2) -> Vector2:
	return (delta + Vector2(.5,.5)).floor()

static func invertir(delta: Vector2, vista: int) -> Vector2:
	if suelo_cuadrado(vista):
		return delta
	var v := Vector2(delta.x, delta.y / sin(deg_to_rad(elevacion(vista))))
	return v.rotated(-deg_to_rad(giro(vista)))

static func esquinas(centro: Vector2, ventana: Vector2, vista: int) -> PackedVector2Array:
	var puntos := PackedVector2Array()
	for signo: Vector2 in [Vector2(-1,-1), Vector2(1,-1), Vector2(1,1), Vector2(-1,1)]:
		puntos.append(centro + invertir(signo * ventana / 2, vista))
	return puntos

# Al abrir una vista, evitar que aparezcan los márgenes de la lámina.
static func interior(foco: Vector2, ventana: Vector2, vista: int) -> Vector2:
	var borde := Vector2.ZERO
	for v in esquinas(Vector2.ZERO, ventana, vista):
		borde = borde.max(v.abs().ceil())
	return foco.clamp(borde, Vector2.ONE * LADO - borde)

# En diagonal la huella de la ventana es un rombo. Restringir siempre las
# cuatro puntas al tablero haría inaccesibles las esquinas. Al explorar se
# permite ver el marco, conservando el foco sobre la superficie del mapa.
static func limitar(foco: Vector2, ventana: Vector2, vista: int) -> Vector2:
	if giro(vista) == 0:
		return interior(foco,ventana,vista)
	var borde := Vector2.ONE * minf(192.0, minf(ventana.x * .3, ventana.y * .64))
	return foco.clamp(borde, Vector2.ONE * LADO - borde)
