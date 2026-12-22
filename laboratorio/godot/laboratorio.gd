extends "res://interfaz.gd"

# Laboratorio de tres vistas del mismo valle, con enlace ?variant=A, B o C.
const Escena = preload("res://escena.gd")
const NOMBRES := {
	"puente":"Puente de piedra", "jinete":"Jinete", "aserradero":"Aserradero",
	"desfiladero":"Mina", "colina":"Galería", "ladera":"Mina de montaña",
	"pozo":"Pozo minero", "cobertizo":"Cobertizo", "carro":"Carro de troncos",
	"cerca":"Cerca", "tajo":"Tajo con hacha", "tablas":"Tablas",
	"caballete":"Caballete", "oro":"Oro", "mineral":"Mineral",
	"ambar":"Ámbar", "madera":"Madera", "provisiones":"Provisiones",
	"base-helechos":"Helechos", "base-zarzas":"Zarzas",
	"base-raices":"Raíces", "base-acebo":"Acebo",
	"r":"Roble", "a":"Abedul", "p":"Pino", "j":"Renuevo"
}
var juego := Escena.new()
var otra: Escena
var previa := 1
var divisor := .5
var divisor_manual := false
var separando := false
var botones: Array[Button] = []
var foco := -1
var puntero := Vector2(-1,-1)
var origen := Vector2.ZERO
var anterior := Vector2.ZERO
var arrastre := false
var en_mapa := false
var movido := false
var destacado := ""
var fijo := false
var coordenada := Vector2.ZERO
var pixeles: Image


func _ready() -> void:
	super()
	# Mantener una unidad lógica por píxel del atlas en pantallas Retina. El
	# contenedor se dibuja a densidad nativa y el mapa conserva el filtro puntual.
	if OS.has_feature("web"):
		ajustar_densidad()
		get_window().size_changed.connect(ajustar_densidad)
	add_child(juego)
	pixeles = Escena.PIEZAS.get_image()
	for i in 8:
		var boton := Button.new()
		boton.flat = true
		boton.focus_mode = Control.FOCUS_ALL
		boton.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		boton.accessibility_name = (RECTO[i] if i<3 else CONTROL[i-3]) if i<7 else "Comparar"
		boton.accessibility_description = AYUDA[i]
		boton.tooltip_text = AYUDA[i] + "  [" + ATAJO[i] + "]"
		for estilo in ["normal","hover","pressed","focus","hover_pressed","disabled"]:
			boton.add_theme_stylebox_override(estilo,StyleBoxEmpty.new())
		boton.pressed.connect(accion.bind(i))
		boton.focus_entered.connect(resaltar.bind(i))
		boton.mouse_entered.connect(resaltar.bind(i))
		boton.mouse_exited.connect(resaltar.bind(-1))
		boton.focus_exited.connect(resaltar.bind(-1))
		add_child(boton)
		botones.append(boton)
	resized.connect(ajustar)
	ajustar()
	if OS.has_feature("web"):
		var ruta := str(JavaScriptBridge.eval("new URL(location.href).searchParams.get('variant') || 'A'"))
		accion(maxi(0,["A","B","C"].find(ruta.to_upper())))
	print("Escenas listas ",juego.datos.piezas.size())

func ajustar_densidad() -> void:
	var ventana := get_window()
	var escala := float(JavaScriptBridge.get_interface("window").devicePixelRatio)
	var destino := Vector2i((Vector2(ventana.size)/escala).round())
	if ventana.content_scale_size == destino and ventana.content_scale_mode == Window.CONTENT_SCALE_MODE_CANVAS_ITEMS:
		return
	ventana.content_scale_size = destino
	ventana.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	ventana.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_IGNORE

func ajustar() -> void:
	distribuir()
	if otra and not divisor_manual:
		posicionar_separador()
	juego.size = Vector2i(pantalla.size)
	juego.encuadrar()
	sincronizar()
	for i in 8:
		var r := (fichas[i] if i<3 else acciones[i-3]) if i<7 else comparar
		botones[i].position = r.position
		botones[i].size = r.size
	limpiar()

func _draw() -> void:
	if botones.is_empty():
		return
	cabecera()
	marco(pantalla)
	draw_texture(juego.get_texture(),pantalla.position)
	cartografia(juego.centro,juego.vista)
	var detalle := ""
	if otra:
		var corte := roundf(divisor*pantalla.size.x)
		var seccion := Vector2(corte,pantalla.size.y)
		draw_texture_rect_region(otra.get_texture(),Rect2(pantalla.position,seccion),Rect2(Vector2.ZERO,seccion))
		division(corte,otra.vista,juego.vista)
		detalle = "Arrastrá el separador o cambiá de vista"
	if not destacado.is_empty():
		marca(puntero,destacado)
		detalle = "%s   /   Casilla %d, %d" % [destacado,floori(coordenada.x/32)+1,floori(coordenada.y/32)+1]
	elif not otra and not lateral and not estrecho:
		detalle = DATOS[juego.vista]+"     /     Arrastrá para explorar o tocá una pieza"
	selector(juego.vista,[juego.grilla,juego.sombra,juego.animar,false,otra!=null],foco,detalle)

func resaltar(i: int) -> void:
	foco = i
	if not fijo:
		destacado = ""
	queue_redraw()

func limpiar() -> void:
	fijo = false
	destacado = ""
	queue_redraw()

func posicionar_separador() -> void:
	# Conservar completo el cruce del río incluso al girar el dispositivo.
	divisor_manual = false
	divisor = minf(.5 + 135.0 / pantalla.size.x,.89)

func accion(i: int) -> void:
	limpiar()
	if i in [0,1,2]:
		if i != juego.vista and (not otra or i==otra.vista):
			previa = juego.vista
		juego.mostrar(i)
		if OS.has_feature("web"):
			var clave := "ABC".substr(i,1)
			JavaScriptBridge.eval("(()=>{const u=new URL(location.href);u.searchParams.set('variant','"+clave+"');history.replaceState(null,'',u)})()")
	elif i == 3:
		juego.grilla = not juego.grilla
	elif i == 4:
		juego.sombra = not juego.sombra
	elif i == 5:
		juego.animar = not juego.animar
	elif i == 6:
		juego.enfocar(P.INICIO)
	elif i == 7:
		separando = false
		if otra:
			otra.queue_free()
			otra = null
			juego.encuadrar()
		else:
			otra = Escena.new()
			add_child(otra)
			posicionar_separador()
	juego.refrescar()
	sincronizar()

func sincronizar() -> void:
	if not otra:
		return
	otra.size = juego.size
	otra.grilla = juego.grilla
	otra.sombra = juego.sombra
	otra.animar = juego.animar
	otra.tiempo = juego.tiempo
	# El centro compartido se restringe al área válida de ambas proyecciones.
	var comun := P.limitar(juego.objetivo, pantalla.size, juego.vista)
	comun = P.limitar(comun, pantalla.size, previa)
	juego.encuadrar(comun)
	otra.objetivo = comun
	if otra.vista != previa:
		otra.mostrar(previa)
	else:
		otra.encuadrar()

func inspeccionar(p: Vector2) -> void:
	puntero = p
	destacado = ""
	queue_redraw()
	if not pantalla.has_point(p):
		return
	var rel := p - pantalla.get_center()
	var lado := otra if otra and p.x<pantalla.position.x+divisor*pantalla.size.x else juego
	coordenada = lado.centro + P.invertir(rel,lado.vista)
	var mayor := -INF
	for pieza: Array in juego.datos.piezas:
		var id: String = pieza[0]
		var apoyo := Vector2(pieza[1],pieza[2])
		var delta := P.proyectar(apoyo-lado.centro,lado.vista)
		if delta.y<mayor:
			continue
		var mascara := "puente-45" if id=="puente" and lado.vista==2 else id
		var s: Array = juego.datos.sprites[mascara]
		var local := (rel-delta.round()+Vector2(s[4],s[5])).floor()
		if not Rect2(0,0,s[2],s[3]).has_point(local):
			continue
		if pixeles.get_pixel(int(s[0]+local.x),int(s[1]+local.y)).a<.25:
			continue
		destacado = NOMBRES.get(id,NOMBRES.get(id.left(1),""))
		mayor = delta.y
		coordenada = apoyo

func mover_mini(pos: Vector2) -> void:
	juego.enfocar((pos-mapa.position)/mapa.size*P.LADO)
	sincronizar()
	limpiar()

func _notification(what: int) -> void:
	if what==NOTIFICATION_WM_WINDOW_FOCUS_OUT or what==NOTIFICATION_WM_MOUSE_EXIT:
		arrastre = false
		en_mapa = false
		separando = false
		if not fijo:
			limpiar()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed:
		if e.ctrl_pressed or e.meta_pressed or e.alt_pressed:
			return
		var orden := [KEY_1,KEY_2,KEY_3,KEY_G,KEY_S,KEY_A,KEY_C,KEY_V].find(e.keycode)
		if e.keycode==KEY_LEFT or e.keycode==KEY_RIGHT:
			orden = posmod(juego.vista+(1 if e.keycode==KEY_RIGHT else -1),3)
		if orden >= 0:
			if not e.echo:
				accion(orden)
			get_viewport().set_input_as_handled()
		elif e.keycode==KEY_ESCAPE:
			if otra:
				accion(7)
			limpiar()
		elif e.keycode==KEY_HOME:
			accion(6)
	if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT:
		if e.pressed:
			arrastre = pantalla.has_point(e.position)
			separando = arrastre and otra!=null and absf(e.position.x-pantalla.position.x-divisor*pantalla.size.x) < 20
			if separando:
				arrastre = false
				limpiar()
			en_mapa = lateral and mapa.has_point(e.position)
			origen = e.position
			anterior = origen
			movido = false
			if en_mapa:
				mover_mini(e.position)
		else:
			if arrastre and not movido:
				inspeccionar(e.position)
				fijo = not destacado.is_empty()
			arrastre = false
			en_mapa = false
			separando = false
		queue_redraw()
	if e is InputEventMouseMotion:
		if separando:
			divisor_manual = true
			divisor = clampf((e.position.x-pantalla.position.x)/pantalla.size.x,.045,.955)
			queue_redraw()
		elif en_mapa:
			mover_mini(e.position)
		elif arrastre:
			if movido or origen.distance_to(e.position)>3:
				movido = true
				var camara := otra if otra and origen.x<pantalla.position.x+divisor*pantalla.size.x else juego
				juego.enfocar(juego.centro + P.invertir(anterior-e.position,camara.vista))
				sincronizar()
				anterior = e.position
				limpiar()
		elif not fijo:
			inspeccionar(e.position)
		mouse_default_cursor_shape = CURSOR_DRAG if arrastre else (CURSOR_POINTING_HAND if mapa.has_point(e.position) else CURSOR_ARROW)
		if otra and pantalla.has_point(e.position) and absf(e.position.x-pantalla.position.x-divisor*pantalla.size.x)<18:
			mouse_default_cursor_shape = CURSOR_HSIZE
	if e is InputEventPanGesture and pantalla.has_point(e.position):
		juego.desplazar(e.delta*20)
		sincronizar()
		limpiar()
