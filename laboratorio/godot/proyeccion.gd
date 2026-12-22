extends RefCounted

# Convención del suelo: x al este, y del mapa hacia el sur (z en Godot 3D).
enum Vista {PLANO, NORTE, DIAGONAL, BAJA}
const LADO := 1600.0
const CELDA := 32.0
const LAMINA := Vector2i(736, 480)
const INICIO := Vector2(748, 716)
const ELEVACION := 30.0
const ELEVACION_BAJA := 22.0

static func elevacion(vista: int) -> float:
	return ELEVACION_BAJA if vista == Vista.BAJA else ELEVACION

static func mascara(id: String, vista: int) -> String:
	if id == "puente":
		if vista == Vista.BAJA:
			return "puente-45-22"
		if vista == Vista.DIAGONAL:
			return "puente-45"
	return id

static func giro(vista: int) -> float:
	return 45.0 if vista in [Vista.DIAGONAL,Vista.BAJA] else 0.0

static func proyectar(delta: Vector2, vista: int) -> Vector2:
	if vista == Vista.PLANO:
		return delta
	var v := delta.rotated(deg_to_rad(giro(vista)))
	return Vector2(v.x, v.y * sin(deg_to_rad(elevacion(vista))))

static func invertir(delta: Vector2, vista: int) -> Vector2:
	if vista == Vista.PLANO:
		return delta
	var v := Vector2(delta.x, delta.y / sin(deg_to_rad(elevacion(vista))))
	return v.rotated(-deg_to_rad(giro(vista)))

static func esquinas(centro: Vector2, ventana: Vector2, vista: int) -> PackedVector2Array:
	var puntos := PackedVector2Array()
	for signo: Vector2 in [Vector2(-1,-1), Vector2(1,-1), Vector2(1,1), Vector2(-1,1)]:
		puntos.append(centro + invertir(signo * ventana / 2, vista))
	return puntos

static func limitar(foco: Vector2, ventana: Vector2, vista: int) -> Vector2:
	var borde := Vector2.ZERO
	for v in esquinas(Vector2.ZERO, ventana, vista):
		borde = borde.max(v.abs().ceil())
	return foco.clamp(borde, Vector2.ONE * LADO - borde)
