extends "res://interfaz.gd"
# Láminas estáticas del atlas. El tamaño de la ventana sólo recorta el mapa.
const LAMINAS := [
	[preload("res://arte/comparacion/posta-a.png"),preload("res://arte/comparacion/posta-b.png")],
	[preload("res://arte/comparacion/ciudad-a.png"),preload("res://arte/comparacion/ciudad-b.png")]
]
const OPCIONES := ["Posta","Ciudad","Mapa","Juntas","A","B"]
const TECLAS := [KEY_1,KEY_2,KEY_ESCAPE,KEY_J,KEY_A,KEY_B]
var ciudad := false
var modo := 0
var botones: Array[Button] = []
var cuadros: Array[Rect2] = []
var cab := Rect2()
var pie := Rect2()

func _ready() -> void:
	super()
	for i in OPCIONES.size():
		var b := Button.new()
		b.flat = true
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		b.accessibility_name = OPCIONES[i]
		for estilo in ["normal","hover","pressed","focus","hover_pressed","disabled"]:
			b.add_theme_stylebox_override(estilo,StyleBoxEmpty.new())
		b.pressed.connect(elegir.bind(i))
		for evento in [b.mouse_entered,b.mouse_exited,b.focus_entered,b.focus_exited]:
			evento.connect(queue_redraw)
		add_child(b)
		botones.append(b)
	resized.connect(ajustar)
	ajustar()
	print("Comparación lista")

func elegir(i: int) -> void:
	if i == 2:
		JavaScriptBridge.eval("location.search = '?variant=%s'" % ("E" if ciudad else "G"))
		return
	if i < 2:
		ciudad = i == 1
		JavaScriptBridge.eval("history.replaceState(null,'','?comparar=%s')" % ("ciudad" if ciudad else "posta"))
	else:
		modo = i - 3
	ajustar()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo and not e.is_command_or_control_pressed():
		var i := TECLAS.find(e.keycode)
		if i >= 0:
			elegir(i)
			get_viewport().set_input_as_handled()

func ajustar() -> void:
	var vertical := size.x < 766 and size.y > size.x
	var fila := modo == 0 and not vertical
	var columna := modo == 0 and vertical
	bajo = size.y < 520
	var margen := 12 if size.x < 520 or bajo else 24
	ancho = mini(736*2+24, int(size.x)-2*margen)
	var w := mini(736,floori((ancho-24)*.5)) if fila else mini(736,ancho)
	var titulo := 0 if bajo else 40
	var cabeza := 48 if bajo else 66
	var notas := 54 if bajo else 94
	var espacio := int(size.y)-cabeza-notas
	var h := mini(480, maxi(1,(floori((espacio-16)*.5) if columna else espacio)-titulo))
	var alto := (h+titulo)*2+16 if columna else h+titulo
	var y := floorf((size.y-alto-cabeza-notas)*.5)+cabeza
	var x := floorf((size.x-(2*w+24 if fila else w))*.5)
	cuadros = [Rect2(x,y+titulo,w,h)]
	if fila:
		cuadros.append(Rect2(x+w+24,y+titulo,w,h))
	if columna:
		cuadros.append(Rect2(x,y+h+2*titulo+16,w,h))
	var banda := mini(ancho, 2*w+24 if fila else w)
	cab = Rect2(floorf((size.x-banda)*.5),0 if vertical else y-cabeza,banda,cabeza)
	pie = Rect2(cab.position.x,size.y-notas if vertical else y+alto,banda,notas)
	var centro := floorf(size.x*.5)
	var tab := mini(112,floori((banda-86)*.5))
	var origen := centro-tab if banda >= 640 else cab.position.x
	var cy := floorf(cab.get_center().y)-20
	botones[0].position = Vector2(origen,cy)
	botones[1].position = Vector2(origen+tab,cy)
	for i in 2:
		botones[i].size = Vector2(tab,40)
	botones[2].size = Vector2(80,40)
	botones[2].position = Vector2(cab.end.x-80,cy)
	for i in 3:
		botones[3+i].position = Vector2(centro-135+90*i,pie.end.y-45)
		botones[3+i].size = Vector2(90,40)
	queue_redraw()

func _draw() -> void:
	draw_texture_rect(MESA,Rect2(Vector2.ZERO,size),true)
	if cuadros.is_empty():
		return
	var cy := cab.get_center().y
	if cab.size.x >= 640:
		draw_texture_rect(BRUJULA,Rect2(cab.position.x,cy-19,38,38),false)
		texto("Laberintos",cab.position.x+46,cy+9,148,27,CLARO,HORIZONTAL_ALIGNMENT_LEFT,true)
	if cab.size.x >= 855:
		texto("Escala 1:1",cab.end.x-260,cy+6,159,18,MATIZ,HORIZONTAL_ALIGNMENT_RIGHT)
	for i in botones.size():
		var r := botones[i].get_rect()
		var activo := i==int(ciudad) or i==modo+3
		var foco := botones[i].is_hovered() or botones[i].has_focus()
		placa(r.grow(-1),Color("714324") if activo else Color("18221e"),CLARO if foco else (DORADO if activo else LINEA))
		texto(OPCIONES[i],r.position.x,r.get_center().y+6,r.size.x,19,MARFIL if activo or foco else DORADO,HORIZONTAL_ALIGNMENT_CENTER,true)
	for i in cuadros.size():
		var r := cuadros[i]
		var lado := i if modo==0 else modo-1
		var lamina: Texture2D = LAMINAS[int(ciudad)][lado]
		var centro := Vector2(329,236) if ciudad else Vector2(381,286)
		var desde := (centro-r.size*.5).floor().clamp(Vector2.ZERO,lamina.get_size()-r.size)
		marco(r)
		draw_texture_rect_region(lamina,r,Rect2(desde,r.size))
		var titulo := "A   Ilustración" if lado==0 else "B   Ortográfica"
		if bajo:
			placa(Rect2(r.position+Vector2(4,4),Vector2(121,26)),NEGRO,DORADO)
			texto(titulo,r.position.x+4,r.position.y+23,121,16,CLARO,HORIZONTAL_ALIGNMENT_CENTER,true)
		else:
			texto(titulo,r.position.x,r.position.y-13,r.size.x,22,MARFIL,HORIZONTAL_ALIGNMENT_CENTER,true)
	if not bajo:
		var pista := "30°   Compará las torres y la escalera." if ciudad else "35°   Compará los aleros y la entrada."
		texto(pista,pie.position.x,pie.position.y+32,pie.size.x,16 if size.x<500 else 19,CLARO,HORIZONTAL_ALIGNMENT_CENTER)
