extends Control
# Dibujo de las capas fijas del visor. Las zonas activas usan Button de Godot.
const P = preload("res://proyeccion.gd")
const TEXTO = preload("res://arte/Alegreya.ttf")
const BRUJULA = preload("res://arte/rosa.png")
const CUERO = preload("res://arte/cuero.png")
const MINI = preload("res://arte/minimapa.png")
const MINI_MIXTA = preload("res://arte/minimapa-mixta.png")
const MESA = preload("res://arte/mesa.png")
const MADERA = preload("res://arte/madera.png")
const DORADO := Color("dcb575")
const CLARO := Color("f9e2a9")
const MARFIL := Color("fff2cc")
const MATIZ := Color("bcb8a0")
const NEGRO := Color("090d0c")
const LINEA := Color("755635")
const RECTO := ["Plano 2D","Norte 3D","Diagonal 30°","Diagonal 22°","Mixta 30°"]
const BREVE := ["2D","Norte","Diag. 30°","Diag. 22°","Mixta"]
const DATOS := ["Casilla de 32 × 32 px","30° de elevación, giro 0°","30° de elevación, giro 45°","22° de elevación, giro 45°","Suelo 32 × 32, relieve a 30°"]
const CONTROL := ["Cuadrícula","Sombras","Reflejos","Centrar"]
const CORTO := ["Grilla","Sombra","Reflejos","Centrar"]
const ATAJO := ["1","2","3","4","5","G","S","A","C","V"]
const AYUDA := [
	"Mapa plano con sprites y casillas cuadradas.",
	"Vista ortográfica desde el sur, a 30° de elevación.",
	"Vista ortográfica a 30°, con 45° de giro.",
	"Vista ortográfica a 22°, con 45° de giro.",
	"Suelo de casillas cuadradas y edificios con orientación propia a 30°.",
	"Mostrar u ocultar los límites de las casillas.",
	"Alternar las sombras proyectadas en el suelo.",
	"Animar o detener los reflejos del agua.",
	"Volver al encuadre inicial.",
	"Comparar con la vista anterior arrastrando el separador."
]

var pantalla := Rect2()
var panel := Rect2()
var mapa := Rect2()
var comparar := Rect2()
var fichas: Array[Rect2] = []
var acciones: Array[Rect2] = []
var inicio := Vector2.ZERO
var ancho := 0
var lateral := false
var estrecho := false
var bajo := false
var fuerte := FontVariation.new()
var normal := FontVariation.new()
var fondo := StyleBoxTexture.new()
var tabla := StyleBoxTexture.new()

func _ready() -> void:
	fuerte.base_font = TEXTO
	fuerte.variation_opentype = {"wght": 650}
	normal.base_font = TEXTO
	normal.variation_opentype = {"wght": 500}
	fondo.texture = CUERO
	tabla.texture = MADERA
	for lado in [SIDE_LEFT,SIDE_RIGHT,SIDE_TOP,SIDE_BOTTOM]:
		fondo.set_texture_margin(lado,42)
		tabla.set_texture_margin(lado,53 if lado==SIDE_LEFT or lado==SIDE_RIGHT else 12)

func distribuir() -> void:
	fichas.clear()
	acciones.clear()
	var w := int(size.x)
	var h := int(size.y)
	lateral = w >= 992 and h >= 550
	estrecho = w < 590
	bajo = h < 500
	var aire := 12
	var instrumentacion := 0 if lateral else 53
	var alto_pie := 94 if h >= 660 else (83 if h >= 490 else 71)
	# Dar prioridad al área de observación cuando la ventana es baja.
	var libre := h - alto_pie - instrumentacion - 16
	var alto_cab := 80 if libre >= 560 else (50 if libre >= 530 else 0)
	var alto := mini(480, maxi(48, libre - alto_cab))
	alto -= alto%2
	var ext := 232 if lateral else 0
	var ancho_mapa := mini(736, maxi(120,w-2*aire-ext))
	ancho_mapa -= ancho_mapa%2
	ancho = ancho_mapa + ext
	var conjunto := alto_cab + alto + alto_pie + instrumentacion
	inicio = Vector2(floor((w-ancho)*0.5),floor((h-conjunto)*.5))
	pantalla = Rect2(inicio+Vector2(0,alto_cab),Vector2(ancho_mapa,alto))
	mapa = Rect2()
	panel = Rect2()
	if lateral:
		panel = Rect2(pantalla.end.x+15,pantalla.position.y-6,217,alto+12)
		var lado := mini(166,alto-255)
		mapa = Rect2(panel.position.x+floor((217-lado)*.5),panel.position.y+41,lado,lado)
		for i in 4:
			acciones.append(Rect2(panel.position.x+18,panel.end.y-195+i*44,181,40))
	else:
		var paso := int((ancho_mapa+4)/4.0)
		for i in 4:
			acciones.append(Rect2(pantalla.position.x+i*paso,pantalla.end.y+9,paso-4,43))
	var ini_y := pantalla.end.y+instrumentacion+(5 if bajo else 12)
	var hbtn := 38 if bajo else 48
	var paso_x := (ancho_mapa+6.0)/(RECTO.size() if lateral else RECTO.size()+1)
	var ultimo := floorf(pantalla.position.x + RECTO.size()*paso_x)
	comparar = Rect2(ultimo,ini_y,pantalla.end.x-ultimo,hbtn)
	if lateral:
		comparar = Rect2(panel.position.x,ini_y,panel.size.x,hbtn)
	for i in RECTO.size():
		fichas.append(Rect2(floor(pantalla.position.x+i*paso_x),ini_y,floor(paso_x-6),hbtn))

func texto(t: String, x: float, y: float, longitud: float, tam: int, color: Color, alinear:=HORIZONTAL_ALIGNMENT_LEFT, negrita:=false) -> void:
	var fuente := fuerte if negrita else normal
	draw_string(fuente,Vector2(x,y+1).round(),t,alinear,longitud,tam,NEGRO)
	draw_string(fuente,Vector2(x,y).round(),t,alinear,longitud,tam,color)

func diamante(p: Vector2, r: float, color: Color) -> void:
	draw_colored_polygon(PackedVector2Array([p+Vector2.UP*r,p+Vector2.RIGHT*r,p+Vector2.DOWN*r,p+Vector2.LEFT*r]),color)

func placa(rect: Rect2, c: Color, l: Color, bisel:=4.0) -> void:
	var a := rect.position
	var b := rect.end
	var xs := Vector2.RIGHT*bisel
	var ys := Vector2.DOWN*bisel
	var der := Vector2(b.x,a.y)
	var izq := Vector2(a.x,b.y)
	var linea := PackedVector2Array([a+xs,der-xs,der+ys,b-ys,b-xs,izq+xs,izq-ys,a+ys,a+xs])
	draw_colored_polygon(linea,c)
	draw_polyline(linea,l,1.0,true)

func marco(r: Rect2) -> void:
	draw_rect(r.grow(8),Color(0,0,0,.4))
	draw_rect(r.grow(6),Color("2e1f14"))
	draw_texture_rect(MESA,r,true)
	draw_rect(r.grow(5),Color("94633b"),false,1.0)
	draw_rect(r.grow(3),Color("e2bd72"),false,1.5)
	draw_rect(r.grow(1),NEGRO,false,2.0)
	for d in [Vector2.ZERO,Vector2.RIGHT,Vector2.ONE,Vector2.DOWN]:
		var v: Vector2 = Vector2.ONE-2*d
		var p: Vector2 = r.position+r.size*d-v*3
		for i in [Vector2(v.x,0),Vector2(0,v.y)]:
			draw_line(p,p+i*33,CLARO,1.5,true)
			diamante(p+i*29,2,DORADO)
		diamante(p,5,LINEA)
		diamante(p,3,CLARO)

func icono(id: int, p: Vector2, c: Color) -> void:
	if id == P.Vista.MIXTA:
		var frente := PackedVector2Array([p+Vector2(-9,-4), p+Vector2(0,1), p+Vector2(9,-4)])
		draw_polyline(frente,c,1.5,true)
		draw_polyline(PackedVector2Array([frente[0],p+Vector2(0,-9),frente[2]]),c,1.5,true)
		for v in frente:
			draw_line(v,v+Vector2(0,9),c,1.5,true)
		draw_polyline(PackedVector2Array([frente[0]+Vector2(0,9),frente[1]+Vector2(0,9),frente[2]+Vector2(0,9)]),c,1.5,true)
	elif id <= RECTO.size():
		for i in 3:
			var k := (i-1)*9
			for axis in 2:
				var puntos := PackedVector2Array()
				for j in [-9,9]:
					var u := Vector2(j,k) if axis==0 else Vector2(k,j)
					if id in [2,3]:
						u = u.rotated(PI*.25)
					if id in [1,2,3]:
						u.y *= .44 if id==3 else .58
					puntos.append(p+u)
				draw_polyline(puntos,c,1.5,true)
	elif id==RECTO.size()+1:
		draw_circle(p,8,c,false,1.5,true)
		draw_colored_polygon(PackedVector2Array([p+Vector2(0,-8),p+Vector2(6,-6),p+Vector2(8,0),p+Vector2(6,6),p+Vector2(0,8)]),c)
		for i in 8:
			var v := Vector2.UP.rotated(i*PI/4)
			draw_line(p+v*10,p+v*12,c,1.5,true)
	elif id==RECTO.size()+2:
		for j in [-5,1,7]:
			var pt := PackedVector2Array()
			for i in 21:
				pt.append(p+Vector2(i-10,j+sin(i*.45)*1.6))
			draw_polyline(pt,c,1.5,true)
	else:
		draw_circle(p,8,c,false,1.5,true)
		diamante(p,3,c)
		for i in 4:
			var v := Vector2.UP.rotated(i*PI/2)
			draw_line(p+v*6,p+v*12,c,1.5,true)

func cabecera() -> void:
	draw_texture_rect(MESA,Rect2(Vector2.ZERO,size),true)
	var h := pantalla.position.y-inicio.y
	if h<1:
		return
	var mitad := inicio.y+h*.43
	var x := inicio.x
	var tam := 39 if h>65 and not estrecho else 30
	var escudo := 48 if tam>32 else 35
	draw_texture_rect(BRUJULA,Rect2(x,mitad-escudo*.5,escudo,escudo),false)
	texto("Laberintos",x+escudo+10,mitad+tam*.32,195,tam,CLARO,HORIZONTAL_ALIGNMENT_LEFT,true)
	if estrecho and ancho<320:
		return
	if estrecho:
		texto("La comarca",x+ancho-120,mitad+6,120,17,MATIZ,HORIZONTAL_ALIGNMENT_RIGHT)
	else:
		var linea := x + (262 if tam>32 else 206)
		var fin := x+ancho-166
		draw_line(Vector2(linea,mitad),Vector2(fin,mitad),LINEA,1)
		diamante(Vector2(linea,mitad),3,DORADO)
		diamante(Vector2(fin,mitad),3,DORADO)
		texto("La comarca",fin+10,mitad+8,156,26,MARFIL,HORIZONTAL_ALIGNMENT_RIGHT)

func cartografia(centro: Vector2, vista: int) -> void:
	if not lateral:
		return
	draw_style_box(fondo,panel)
	texto("Región",panel.position.x,panel.position.y+32,panel.size.x,21,CLARO,HORIZONTAL_ALIGNMENT_CENTER,true)
	draw_rect(mapa.grow(3),NEGRO)
	draw_rect(mapa.grow(2),DORADO,false)
	draw_texture_rect(MINI_MIXTA if vista == P.Vista.MIXTA else MINI,mapa,false)
	var puntos := PackedVector2Array()
	for p in P.esquinas(centro,pantalla.size,vista):
		puntos.append(mapa.position + mapa.size*p/P.LADO)
	# Representar sólo la parte de la ventana que cae dentro del atlas.
	var limites := PackedVector2Array([mapa.position,Vector2(mapa.end.x,mapa.position.y),
		mapa.end,Vector2(mapa.position.x,mapa.end.y)])
	puntos = Geometry2D.intersect_polygons(puntos,limites)[0]
	draw_colored_polygon(puntos,Color(1,.96,.7,.12))
	puntos.append(puntos[0])
	draw_polyline(puntos,NEGRO,3,true)
	draw_polyline(puntos,MARFIL,1.5,true)
	var heroe := mapa.position+mapa.size*Vector2(688,816)/P.LADO
	diamante(heroe,5,CLARO)
	diamante(heroe,3,Color("184cad"))
	var y := (mapa.end.y+acciones[0].position.y)*.5
	texto(DATOS[vista],panel.position.x,y+4,panel.size.x,16,MARFIL,HORIZONTAL_ALIGNMENT_CENTER)
	texto("Escala 1:1",panel.position.x,y+22,panel.size.x,15,MATIZ,HORIZONTAL_ALIGNMENT_CENTER)

func selector(vista: int, estados: Array, foco: int, seleccion: String) -> void:
	for i in RECTO.size():
		var r := fichas[i]
		var elegido := vista==i
		var tono := MARFIL if elegido or foco==i else MATIZ
		placa(r, Color("48341b") if elegido else Color("112521"),DORADO if elegido or i==foco else LINEA)
		if elegido and lateral:
			draw_style_box(tabla,r)
			draw_rect(r.grow(-5),Color(0.25,0.12,0.03,0.27))
		var sz := 13 if ancho < 345 else (15 if estrecho else 16)
		var dy := r.get_center().y
		var leyenda: String = BREVE[i] if not lateral else RECTO[i]
		if lateral and not elegido and i in [2,3]:
			leyenda = BREVE[i]
		elif ancho < 560 and i in [2,3]:
			leyenda = "30°" if i==2 else "22°"
		if lateral and not elegido:
			icono(i,Vector2(r.position.x+18,dy),tono)
			texto(str(i+1),r.end.x-29,dy+5,18,15,DORADO,HORIZONTAL_ALIGNMENT_CENTER)
		texto(leyenda,r.position.x,dy+sz*.31,r.size.x,sz,tono,HORIZONTAL_ALIGNMENT_CENTER,true)
	var color_boton := CLARO if estados[4] or foco==ATAJO.size()-1 else MARFIL
	placa(comparar,Color("48341b") if estados[4] else Color("1d3426"),DORADO if estados[4] or foco==ATAJO.size()-1 else LINEA)
	if lateral:
		var a := comparar.position + Vector2(32, comparar.size.y*.5)
		draw_line(a-Vector2(0,12),a+Vector2(0,12),color_boton,1.5)
		diamante(a+Vector2(7,0),3,color_boton)
		diamante(a-Vector2(7,0),3,color_boton)
		texto("V",comparar.end.x-38,a.y+5,18,15,DORADO,HORIZONTAL_ALIGNMENT_CENTER)
	var comparar_txt := "Cerrar" if estados[4] else ("Par" if ancho<345 else ("Ver par" if ancho<540 else "Comparar"))
	texto(comparar_txt,comparar.position.x,comparar.get_center().y+(5 if estrecho else 6),comparar.size.x,14 if estrecho else 19,color_boton,HORIZONTAL_ALIGNMENT_CENTER,true)
	for i in 4:
		var r := acciones[i]
		var activo: bool = estados[i]
		var tono := CLARO if activo or foco==RECTO.size()+i else MATIZ
		var dy := r.get_center().y
		placa(r,Color("1d3426") if activo else Color("101c18"),DORADO if foco==RECTO.size()+i else Color("745a36"))
		if not estrecho:
			icono(i+RECTO.size(),Vector2(r.position.x+22,dy),tono)
		if lateral:
			texto(CONTROL[i],r.position.x+45,dy+5,111,18,tono)
			texto(ATAJO[i+RECTO.size()],r.end.x-31,dy+5,18,14,DORADO,HORIZONTAL_ALIGNMENT_CENTER)
		else:
			texto(CORTO[i],r.position.x+(0 if estrecho else 13),dy+5,r.size.x,15 if ancho<340 else 16,tono,HORIZONTAL_ALIGNMENT_CENTER)
		if activo:
			diamante(Vector2(r.position.x+2,dy),3,CLARO)
	if fichas[0].end.y+24<=size.y:
		var y := fichas[0].end.y+20
		var t := seleccion
		if t.is_empty():
			t = "Arrastrá para explorar o tocá una pieza" if estrecho else "Arrastrá para explorar     /     Tocá una pieza para identificarla     /     1 a 5 para cambiar de vista"
		texto(t,pantalla.position.x,y,ancho,15,MATIZ,HORIZONTAL_ALIGNMENT_CENTER)

func division(corte: float, fija: int, activa: int) -> void:
	var x := pantalla.position.x + corte
	var y := pantalla.get_center().y
	if estrecho and P.suelo_cuadrado(fija) and P.suelo_cuadrado(activa):
		y += pantalla.size.y * .24
	draw_line(Vector2(x,pantalla.position.y),Vector2(x,pantalla.end.y),NEGRO,4.0)
	draw_line(Vector2(x,pantalla.position.y),Vector2(x,pantalla.end.y),CLARO,2.0)
	draw_circle(Vector2(x,y),16,NEGRO)
	draw_circle(Vector2(x,y),15,CLARO,false,1.5,true)
	for i: int in [-1,1]:
		var pos := Vector2(x+4*i,y)
		draw_polyline(PackedVector2Array([pos+Vector2(0,-4),pos+Vector2(5*i,0),pos+Vector2(0,4)]),MARFIL,2.0,true)
		var vista := fija if i<0 else activa
		var titulo: String = BREVE[vista] if estrecho else RECTO[vista]
		var ancho_label := normal.get_string_size(titulo,HORIZONTAL_ALIGNMENT_LEFT,-1,16).x+22
		var disponible := corte if i < 0 else pantalla.size.x-corte
		if ancho_label + 12 > disponible:
			titulo = ["2D", "N", "30°", "22°", "M"][vista]
			ancho_label = 33
		if ancho_label + 12 > disponible:
			continue
		var rotulo := Vector2(pantalla.position.x+9 if i<0 else pantalla.end.x-ancho_label-9,pantalla.position.y+9)
		placa(Rect2(rotulo,Vector2(ancho_label,28)),Color("0a1a13ee"),DORADO)
		texto(titulo,rotulo.x,rotulo.y+19,ancho_label,16,CLARO,HORIZONTAL_ALIGNMENT_CENTER)

func marca(pos: Vector2, titulo: String) -> void:
	var ancho_texto := normal.get_string_size(titulo,HORIZONTAL_ALIGNMENT_LEFT,-1,16).x+22
	var punto := pos+Vector2(12,-40)
	punto.x = clampf(punto.x,pantalla.position.x+6,pantalla.end.x-ancho_texto-6)
	if punto.y < pantalla.position.y+6:
		punto.y = pos.y+16
	punto.y = minf(punto.y,pantalla.end.y-35)
	placa(Rect2(punto,Vector2(ancho_texto,29)),Color("0c1814f5"),DORADO)
	texto(titulo,punto.x,punto.y+20,ancho_texto,16,CLARO,HORIZONTAL_ALIGNMENT_CENTER)
