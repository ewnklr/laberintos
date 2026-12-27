extends "res://interfaz.gd"

# Una letra estable por cámara, también para los enlaces web.
const VARIANTES := "ABCDEFG"
enum Accion {GRILLA = P.Vista.AVENTURA_35 + 1, SOMBRAS, REFLEJOS, CENTRAR, COMPARAR, APOYOS}
const Escena = preload("res://escena.gd")
const NOMBRES := {
	"carro-este":"Carro de troncos", "torre":"Torre en ruinas", "posta":"Posta", "brujula":"Brújula",
	"herradura":"Herradura", "sello":"Sello", "loma":"Loma",
	"cresta":"Cresta", "sierra":"Sierra", "pico":"Pico", "risco":"Risco",
	"castillo":"Ciudad amurallada", "molino":"Molino de viento",
	"canto":"Bloque de granito", "estratos":"Estratos", "agujas":"Agujas de roca",
	"tocon":"Tocón", "tronco":"Tronco caído", "rosal":"Rosal",
	"granito":"Afloramiento de granito", "laja":"Lajas", "columnas":"Columnas en ruinas",
	"dintel":"Portal en ruinas", "flores":"Flores silvestres", "retama":"Retama",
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
var juego: Escena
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
var ver_apoyos := false


func _ready() -> void:
	super()
	# Mantener una unidad lógica por píxel del atlas en pantallas Retina. El
	# contenedor se dibuja a densidad nativa y el mapa conserva el filtro puntual.
	if OS.has_feature("web"):
		ajustar_densidad()
		get_window().size_changed.connect(ajustar_densidad)
		var pieza := str(JavaScriptBridge.eval("new URL(location.href).searchParams.get('comparar')"))
		if pieza in ["posta","ciudad"]:
			set_process_input(false)
			var par := preload("res://comparacion.gd").new()
			par.ciudad = pieza == "ciudad"
			add_child(par)
			par.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
			return
	juego = Escena.new()
	add_child(juego)
	for i in ATAJO.size():
		var boton := Button.new()
		boton.flat = true
		boton.focus_mode = Control.FOCUS_ALL
		boton.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		boton.accessibility_name = (RECTO + CONTROL + ["Comparar","Apoyos"])[i]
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
	var inicial: int = P.Vista.AVENTURA_35
	if OS.has_feature("web"):
		var ruta := str(JavaScriptBridge.eval("new URL(location.href).searchParams.get('variant') || 'G'")).to_upper()
		if ruta.length()==1 and VARIANTES.contains(ruta):
			inicial = VARIANTES.find(ruta)
	accion(inicial)
	if P.aventura(inicial):
		previa = P.Vista.AVENTURA_22 if inicial == P.Vista.AVENTURA_35 else P.Vista.AVENTURA_35
	elif inicial == P.Vista.BAJA:
		previa = P.Vista.DIAGONAL
	elif inicial == P.Vista.DIAGONAL:
		previa = P.Vista.BAJA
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
	if juego.en_inicio:
		juego.objetivo = P.inicio(pantalla.size, juego.vista)
	juego.encuadrar()
	sincronizar()
	var zonas := fichas + acciones + [comparar,guia]
	for i in ATAJO.size():
		var r: Rect2 = zonas[i]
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
		# El borde de una diagonal puede dejar la mesa a la vista.
		draw_texture_rect(MESA,Rect2(pantalla.position,seccion),true)
		draw_texture_rect_region(otra.get_texture(),Rect2(pantalla.position,seccion),Rect2(Vector2.ZERO,seccion))
		if ver_apoyos:
			marcar_apoyos(otra,0,corte)
			marcar_apoyos(juego,corte,pantalla.size.x)
		division(corte,otra.vista,juego.vista)
		detalle = "Arrastrá el separador o cambiá de vista"
	elif ver_apoyos:
		marcar_apoyos(juego,0,pantalla.size.x)
	if ver_apoyos:
		detalle = "Los círculos marcan apoyos en el suelo"
	if not destacado.is_empty():
		detalle = descripcion_pieza()
		marca(puntero,destacado if cabe_pie() else detalle)
	elif not ver_apoyos and not otra and not lateral and not estrecho:
		detalle = DATOS[juego.vista]+"     /     Arrastrá para explorar o tocá una pieza"
	selector(juego.vista,[juego.grilla,juego.sombra,juego.animar,false,otra!=null,ver_apoyos],foco,detalle)

func descripcion_pieza() -> String:
	return "%s   /   Casilla %d, %d" % [destacado,floori(coordenada.x/P.CELDA)+1,floori(coordenada.y/P.CELDA)+1]

# Usar la misma matriz y el mismo redondeo que al consultar la pieza.
# Los contactos de cascos, ruedas, varas y estribos son píxeles del
# atlas. La posición de la pieza se conserva como referencia de casilla.
func centro_visible(lado: Escena) -> Vector2:
	return lado.camara_2d.position if P.suelo_cuadrado(lado.vista) else lado.centro

func marcar_apoyos(lado: Escena, desde: float, hasta: float) -> void:
	var centro := centro_visible(lado)
	var zona := Rect2(pantalla.position + Vector2(desde,0), Vector2(hasta-desde,pantalla.size.y))
	var contactos: Dictionary = lado.datos.get("contactos",{}).get(str(int(P.elevacion(lado.vista))),{})
	var recorte := zona.grow(-7)
	for pieza: Array in lado.datos.piezas:
		var id: String = pieza[0]
		var origen_pieza := Vector2(pieza[1],pieza[2])
		var p := pantalla.get_center()+P.pixel(P.proyectar(origen_pieza-centro,lado.vista))
		if contactos.has(id):
			for par: Array in contactos[id]:
				var punto := p + Vector2(par[0],par[1])
				if recorte.has_point(punto):
					if id == "puente":
						diana(punto,5)
					else:
						draw_circle(punto,3,NEGRO)
						draw_circle(punto,1.6,MARFIL)
		elif recorte.has_point(p):
			if lado.datos.proyecciones.has(id) and not NOMBRES.has(id):
				draw_circle(p,2,NEGRO)
				draw_circle(p,1,CLARO)
			elif id in ["jinete","puente","castillo","aserradero","cobertizo","torre","posta","molino",
					"desfiladero","ladera","pozo","colina","carro","madera","mineral","ambar","oro",
					"provisiones","brujula","herradura","sello"]:
				diana(p,5 if id in ["jinete","castillo","puente","aserradero"] else 4)

func resaltar(i: int) -> void:
	foco = i
	if not fijo:
		destacado = ""
	queue_redraw()

func limpiar() -> void:
	fijo = false
	destacado = ""
	queue_redraw()

func comparar_planos() -> bool:
	return P.suelo_cuadrado(previa) and P.suelo_cuadrado(juego.vista)

func centro_ciudad() -> Vector2:
	# Centrar el conjunto de ambas siluetas sin tocar el objetivo de la
	# cámara individual. Dejar los rótulos por encima de los pendones.
	for pieza: Array in juego.datos.piezas:
		if pieza[0] != "castillo":
			continue
		var puerta := Vector2(pieza[1],pieza[2])
		var zona := Rect2(puerta, Vector2.ZERO)
		for lado: Escena in [juego,otra]:
			var s: Array = lado.datos.sprites[lado.mascara("castillo")]
			zona = zona.merge(Rect2(puerta-Vector2(s[4],s[5]), Vector2(s[2],s[3])))
		return (zona.get_center() + Vector2(0, pantalla.size.y * .08)).round()
	return juego.objetivo

func posicionar_separador() -> void:
	# Conservar completo el cruce del río incluso al girar el dispositivo.
	divisor_manual = false
	if P.aventura(previa) and P.aventura(juego.vista):
		# El par comparte encuadre incluso al abrir o cerrar el comparador.
		# Dejar al menos un cuarto de la pantalla a cada lado de la torre.
		var eje := 441.0 - P.inicio(pantalla.size,juego.vista).x
		divisor = maxf(.25,.5+eje/pantalla.size.x) if juego.en_inicio else .5
		return
	if comparar_planos():
		divisor = (.40 if pantalla.size.x < 560 else .32) if juego.en_inicio else .5
		return
	var margen := 135.0
	if P.giro(previa) == 0 and P.giro(juego.vista) == 0:
		# Alinear el corte con el claro entre la muralla y el jinete.
		margen = clampf((pantalla.size.x - 420.0) * .22, 0.0, 68.0)
	elif P.giro(previa) == 45 and P.giro(juego.vista) == 45:
		# Las dos diagonales ocupan menos ancho al este del cruce.
		margen = clampf(.18 * pantalla.size.x, 56.0, 135.0)
	divisor = minf(.5 + margen / pantalla.size.x,.89)

func accion(i: int) -> void:
	limpiar()
	if i >= 0 and i < RECTO.size():
		if i != juego.vista and (not otra or i==otra.vista):
			previa = juego.vista
		if juego.en_inicio:
			juego.objetivo = P.inicio(pantalla.size, i)
		juego.mostrar(i)
		if otra and not divisor_manual:
			posicionar_separador()
		if OS.has_feature("web"):
			var clave := VARIANTES.substr(i,1)
			JavaScriptBridge.eval("(()=>{const u=new URL(location.href);u.searchParams.set('variant','"+clave+"');history.replaceState(null,'',u)})()")
	elif i == Accion.GRILLA:
		juego.grilla = not juego.grilla
	elif i == Accion.SOMBRAS:
		juego.sombra = not juego.sombra
	elif i == Accion.REFLEJOS:
		juego.animar = not juego.animar
	elif i == Accion.CENTRAR:
		juego.en_inicio = true
		# Conservar el objetivo original al alternar con una cámara cuyo
		# campo visible obliga a desplazar el centro hacia el interior.
		juego.objetivo = P.inicio(pantalla.size, juego.vista)
		juego.encuadrar()
	elif i == Accion.APOYOS:
		ver_apoyos = not ver_apoyos
	elif i == Accion.COMPARAR:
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
	if otra.en_inicio != juego.en_inicio and not divisor_manual:
		posicionar_separador()
	otra.en_inicio = juego.en_inicio
	if otra.vista != previa:
		otra.mostrar(previa)
	var comun := juego.objetivo
	if juego.en_inicio and comparar_planos() and pantalla.size.x < 560 and not (P.aventura(previa) and P.aventura(juego.vista)):
		comun = centro_ciudad()
	for vista in [juego.vista,previa]:
		if juego.en_inicio:
			comun = P.interior(comun, pantalla.size, vista)
		else:
			comun = P.limitar(comun, pantalla.size, vista)
	juego.encuadrar(comun)
	otra.objetivo = comun
	otra.encuadrar()

func vista_en(p: Vector2) -> Escena:
	var limite := pantalla.position.x + roundf(divisor*pantalla.size.x)
	return otra if otra and p.x<limite else juego

func desplazar_desde(p: Vector2, distancia: Vector2) -> void:
	var lado := vista_en(p)
	juego.enfocar(juego.centro + P.invertir(distancia,lado.vista))
	sincronizar()
	limpiar()

func inspeccionar(p: Vector2) -> void:
	puntero = p
	destacado = ""
	queue_redraw()
	if not pantalla.has_point(p):
		return
	var rel := p - pantalla.get_center()
	var lado := vista_en(p)
	var centro := centro_visible(lado)
	coordenada = centro + P.invertir(rel,lado.vista)
	var mayor := -INF
	var diagonal := P.giro(lado.vista) == 45
	for pieza: Array in lado.datos.piezas:
		var id: String = pieza[0]
		var apoyo := Vector2(pieza[1],pieza[2])
		# La profundidad de una fila se compara en coordenadas enteras para
		# desempatar según el orden de siembra sin error de giro.
		var fila := apoyo.x+apoyo.y if diagonal else apoyo.y
		if fila<mayor:
			continue
		var delta := P.proyectar(apoyo-centro,lado.vista)
		var mascara := lado.mascara(id)
		var s: Array = lado.datos.sprites[mascara]
		var local := (rel-P.pixel(delta)+Vector2(s[4],s[5])).floor()
		if not Rect2(0,0,s[2],s[3]).has_point(local):
			continue
		if lado.pixeles.get_pixel(int(s[0]+local.x),int(s[1]+local.y)).a<.25:
			continue
		destacado = NOMBRES.get(id,NOMBRES.get(id.left(1),""))
		mayor = fila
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
		var orden := [KEY_1,KEY_2,KEY_3,KEY_4,KEY_5,KEY_6,KEY_7,KEY_G,KEY_S,KEY_A,KEY_C,KEY_V,KEY_P].find(e.keycode)
		if e.keycode==KEY_LEFT or e.keycode==KEY_RIGHT:
			orden = posmod(juego.vista+(1 if e.keycode==KEY_RIGHT else -1),RECTO.size())
		if orden >= 0:
			if not e.echo:
				accion(orden)
			get_viewport().set_input_as_handled()
		elif e.keycode==KEY_ESCAPE:
			if otra:
				accion(Accion.COMPARAR)
			limpiar()
		elif e.keycode==KEY_HOME:
			accion(Accion.CENTRAR)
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
				desplazar_desde(origen,anterior-e.position)
				anterior = e.position
		elif not fijo:
			inspeccionar(e.position)
		mouse_default_cursor_shape = CURSOR_DRAG if arrastre else (CURSOR_POINTING_HAND if mapa.has_point(e.position) else CURSOR_ARROW)
		if otra and pantalla.has_point(e.position) and absf(e.position.x-pantalla.position.x-divisor*pantalla.size.x)<18:
			mouse_default_cursor_shape = CURSOR_HSIZE
	if e is InputEventPanGesture and pantalla.has_point(e.position):
		desplazar_desde(e.position,e.delta*20)
