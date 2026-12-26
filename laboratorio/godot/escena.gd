extends SubViewport
const P = preload("res://proyeccion.gd")
const PIEZAS = preload("res://arte/piezas.png")
const SUELO = preload("res://arte/suelo.png")
const PUENTE = preload("res://arte/puente.glb")
const PLANO = preload("res://plano.gdshader")
const RELIEVE = preload("res://suelo.gdshader")
const SOMBRA_PLANO = preload("res://arte/sombras-2d.png")
const SOMBRA_MIXTA = preload("res://arte/sombras-mixta.png")
const SOMBRA_NORTE = preload("res://arte/sombras-3d.png")
const SOMBRA_DIAGONAL = preload("res://arte/sombras-45.png")

var mundo := Node2D.new()
var espacio := Node3D.new()
var camara_2d := Camera2D.new()
var camara_3d := Camera3D.new()
var tinte_2d := ShaderMaterial.new()
var tinte_3d := ShaderMaterial.new()
var vista := -1
var centro := P.INICIO
var objetivo := P.INICIO
var en_inicio := true
var datos: Dictionary
var elementos: Array[Sprite3D] = []
var nombres: Array[String] = []
var planos: Array[Sprite2D] = []
var apoyos: Array[Vector2] = []
var tiempo := 0.0
var animar := true
var sombra := true
var grilla := false

func _ready() -> void:
	size = P.LAMINA
	render_target_update_mode = SubViewport.UPDATE_ALWAYS
	canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	snap_2d_transforms_to_pixel = true
	own_world_3d = true
	# La mesa del visor se ve detrás del tablero en los extremos de la diagonal.
	transparent_bg = true
	add_child(mundo)
	add_child(espacio)
	datos = JSON.parse_string(FileAccess.get_file_as_string("res://arte/valle.json"))
	_crear_suelos()
	_crear_objetos()
	mundo.add_child(camara_2d)
	camara_3d.projection = Camera3D.PROJECTION_ORTHOGONAL
	camara_3d.keep_aspect = Camera3D.KEEP_HEIGHT
	camara_3d.near = 1.0
	camara_3d.far = 4300.0
	espacio.add_child(camara_3d)
	mostrar(0)

func _crear_suelos() -> void:
	var terreno := Sprite2D.new()
	terreno.centered = false
	terreno.texture = SUELO
	tinte_2d.shader = PLANO
	terreno.material = tinte_2d
	mundo.add_child(terreno)
	var plano := PlaneMesh.new()
	plano.size = Vector2.ONE * P.LADO
	var piso := MeshInstance3D.new()
	piso.mesh = plano
	piso.position = Vector3(800, 0, 800)
	tinte_3d.shader = RELIEVE
	tinte_3d.set_shader_parameter("suelo", SUELO)
	piso.material_override = tinte_3d
	espacio.add_child(piso)

func mascara(id: String) -> String:
	if datos.proyecciones.has(id):
		return datos.proyecciones[id][vista]
	return id

func _crear_objetos() -> void:
	var bosque := Node2D.new()
	bosque.y_sort_enabled = true
	mundo.add_child(bosque)
	for atributo: Array in datos.piezas:
		var nombre: String = atributo[0]
		var p := Vector2(atributo[1], atributo[2])
		var obj := Sprite2D.new()
		obj.texture = PIEZAS
		obj.region_enabled = true
		obj.centered = false
		obj.position = p
		bosque.add_child(obj)
		planos.append(obj)
		if nombre == "puente":
			var puente: Node3D = PUENTE.instantiate()
			puente.position = Vector3(p.x, 0, p.y)
			var material := ShaderMaterial.new()
			material.shader = preload("res://mamposteria.gdshader")
			var sol: Dictionary = datos.sol
			material.set_shader_parameter("sol", Vector3(sol.derecha, sol.frente, sol.altura))
			for malla: MeshInstance3D in puente.find_children("*","MeshInstance3D",true,false):
				malla.material_override = material
			espacio.add_child(puente)
			continue
		var tarjeta := Sprite3D.new()
		tarjeta.texture = PIEZAS
		tarjeta.region_enabled = true
		tarjeta.pixel_size = 1.0
		tarjeta.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		tarjeta.shaded = false
		tarjeta.sorting_use_aabb_center = false
		tarjeta.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		nombres.append(nombre)
		elementos.append(tarjeta)
		apoyos.append(p)
		espacio.add_child(tarjeta)

func mostrar(modo: int) -> void:
	vista = modo
	var cuadrado := P.suelo_cuadrado(modo)
	mundo.visible = cuadrado
	espacio.visible = not cuadrado
	disable_3d = cuadrado
	if cuadrado:
		tinte_2d.set_shader_parameter("sombra", SOMBRA_MIXTA if modo == P.Vista.MIXTA else SOMBRA_PLANO)
		for i in planos.size():
			var s: Array = datos.sprites[mascara(datos.piezas[i][0])]
			planos[i].region_rect = Rect2(s[0], s[1], s[2], s[3])
			planos[i].offset = -Vector2(s[4], s[5])
	else:
		tinte_3d.set_shader_parameter("sombra", SOMBRA_NORTE if P.giro(modo) == 0 else SOMBRA_DIAGONAL)
		camara_3d.rotation_degrees = Vector3(-P.elevacion(modo), P.giro(modo), 0)
		camara_3d.current = true
		msaa_3d = Viewport.MSAA_4X
		for i in elementos.size():
			var s: Array = datos.sprites[mascara(nombres[i])]
			var rect := Rect2(s[0], s[1], s[2], s[3])
			# Desempatar apoyos a la misma profundidad por orden de siembra.
			# El sesgo máximo es inferior al salto de una fila en diagonal.
			elementos[i].sorting_offset = .4 * i / elementos.size()
			elementos[i].region_rect = rect
			elementos[i].offset = (rect.size * .5 - Vector2(s[4], s[5])) * Vector2(1,-1)
	encuadrar()

func encuadrar(ancla: Vector2 = objetivo) -> void:
	var ventana := Vector2(size)
	centro = P.interior(ancla, ventana, vista) if en_inicio else P.limitar(ancla, ventana, vista)
	if P.suelo_cuadrado(vista):
		camara_2d.position = centro.round()
		camara_2d.force_update_scroll()
	else:
		camara_3d.size = ventana.y
		var base := camara_3d.basis
		camara_3d.position = Vector3(centro.x, 0, centro.y) + base.z * 2000.0
		# Las tarjetas deben caer en el mismo píxel que la inspección.
		# Ajustar sobre el plano de imagen conserva la profundidad y el
		# apoyo del mundo. El avance común evita recortes al pie de la figura.
		for i in elementos.size():
			var punto := apoyos[i]
			var delta := P.proyectar(punto-centro,vista)
			var ajuste := P.pixel(delta)-delta
			var pos := Vector3(punto.x,0,punto.y) + base.z * 74.0
			elementos[i].transform = Transform3D(base, pos + base.x*ajuste.x - base.y*ajuste.y)
	refrescar()

func enfocar(destino: Vector2) -> void:
	en_inicio = false
	objetivo = P.limitar(destino, Vector2(size), vista)
	encuadrar()

func desplazar(pixeles: Vector2) -> void:
	enfocar(centro + P.invertir(pixeles,vista))

func refrescar() -> void:
	for tinte in [tinte_2d,tinte_3d]:
		tinte.set_shader_parameter("cuadricula",grilla)
		tinte.set_shader_parameter("sombras",sombra)
		tinte.set_shader_parameter("reloj",tiempo)
	tocar()

func tocar() -> void:
	render_target_update_mode = SubViewport.UPDATE_ONCE if not animar else SubViewport.UPDATE_ALWAYS

func _process(delta: float) -> void:
	if animar:
		tiempo += delta
		var material := tinte_2d if P.suelo_cuadrado(vista) else tinte_3d
		material.set_shader_parameter("reloj", tiempo)
