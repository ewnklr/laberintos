extends SceneTree
# Pruebas del motor sin servidor ni pantalla. No dependen del orden de los nodos.
const P = preload("res://proyeccion.gd")
const INICIO = preload("res://laboratorio.tscn")
var errores: Array[String] = []
var cantidad := 0

func comprobar(condicion: bool, mensaje: String) -> void:
	cantidad += 1
	if not condicion:
		errores.append(mensaje)
		push_error(mensaje)

func _initialize() -> void:
	call_deferred("pruebas")

func pruebas() -> void:
	root.size = Vector2i(1280,800)
	root.content_scale_size = root.size
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var lab = INICIO.instantiate()
	root.add_child(lab)
	await process_frame
	var j = lab.juego
	comprobar(j.size==P.LAMINA, "Lámina a escala")
	comprobar(j.valle.piezas.size()==j.elementos.size()+1,"Una sola malla reemplaza al puente plano")
	comprobar(j.datos.sprites.jinete[3]==96,"Asta del jinete")
	comprobar(j.datos.sprites.jinete[5]==96,"Apoyo del caballo")
	comprobar(j.camara_3d.projection==Camera3D.PROJECTION_ORTHOGONAL,"Proyección real")
	comprobar(P.pixel(Vector2(-.5,.5))==Vector2(0,1), "Mismo desempate a ambos lados de la cámara")
	comprobar(P.proyectar(Vector2(0,32),0)==Vector2(0,32),"Cuadrícula cuadrada")
	comprobar(P.proyectar(Vector2(0,32),1).is_equal_approx(Vector2(0,16)),"Escorzo")
	comprobar(P.proyectar(Vector2(32,0),2).is_equal_approx(Vector2(22.627417,11.313708)),"Rombo")
	comprobar(j.vista==P.Vista.AVENTURA_35 and lab.previa==P.Vista.AVENTURA_22, "Par inicial de elevaciones locales")
	comprobar(j.datos.angulos==[22.0,35.0] and j.datos.piezas.size()>1000, "Siembra del mapa de aventura")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra.datos.piezas==j.datos.piezas and lab.otra.centro==j.centro, "Mismos apoyos en ambos lados")
	comprobar(lab.otra.pixeles==j.pixeles, "Compartir el atlas de las dos elevaciones")
	comprobar(not lab.ver_apoyos, "Guía opcional")
	lab.accion(lab.Accion.APOYOS)
	comprobar(lab.ver_apoyos and not j.grilla and not lab.otra.grilla, "Guía sin cuadrícula")
	lab.accion(lab.Accion.APOYOS)
	# Buscar píxeles que pertenecen a una silueta y quedan fuera de la otra.
	# Barrer el separador en ambos sentidos sobre los mismos puntos.
	for nombre: String in ["castillo","aserradero","cobertizo","puente"]:
		var item: Array = j.datos.piezas.filter(func(pieza): return pieza[0]==nombre)[0]
		var apoyo := Vector2(item[1],item[2])
		j.enfocar(apoyo)
		lab.sincronizar()
		for lado in [lab.otra,j]:
			var otro = j if lado==lab.otra else lab.otra
			var a: Array = lado.datos.sprites[lado.mascara(nombre)]
			var b: Array = otro.datos.sprites[otro.mascara(nombre)]
			var diferencias := 0
			for y in range(int(a[3])):
				for x in range(int(a[2])):
					# Mismo umbral de interacción. Los pocos píxeles exclusivos
					# del puente bajo están en la cobertura parcial del pretil.
					if lado.pixeles.get_pixel(int(a[0]+x),int(a[1]+y)).a<.25:
						continue
					var delta := Vector2(x-a[4],y-a[5])
					var q := delta+Vector2(b[4],b[5])
					if Rect2(0,0,b[2],b[3]).has_point(q) and otro.pixeles.get_pixel(int(b[0]+q.x),int(b[1]+q.y)).a>=.25:
						continue
					var punto: Vector2 = lab.pantalla.get_center()+apoyo-j.centro+delta
					lab.divisor = .94 if lado==lab.otra else .06
					lab.inspeccionar(punto)
					comprobar(lab.destacado==lab.NOMBRES[nombre] and lab.coordenada==apoyo,"Contorno de %s en %s" % [nombre,lado.vista])
					lab.divisor = 1-lab.divisor
					lab.inspeccionar(punto)
					comprobar(lab.destacado!=lab.NOMBRES[nombre],"Fondo de %s en %s" % [nombre,otro.vista])
					diferencias += 1
					if diferencias==5:
						break
				if diferencias==5:
					break
			comprobar(diferencias==5, "Contornos distintos en ambas direcciones para "+nombre)
	lab.accion(lab.Accion.CENTRAR)
	lab.accion(lab.Accion.COMPARAR)
	lab.accion(P.Vista.PLANO)
	lab.accion(P.Vista.MIXTA)
	comprobar(j.vista==P.Vista.MIXTA and lab.previa==P.Vista.PLANO, "Mixta con referencia plana")
	comprobar(j.centro==Vector2(535,664), "El plano abre sobre la puerta de la ciudad")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra.vista==0 and j.vista==4 and lab.otra.centro==j.centro,"Cámaras de inicio sincronizadas")
	var inicial: float = lab.divisor
	lab.pantalla.size = Vector2(366,480)
	lab.posicionar_separador()
	lab.sincronizar()
	comprobar(is_equal_approx(lab.divisor,.4) and j.centro==lab.otra.centro,"Corte entre las torres en teléfono")
	comprobar(j.centro==Vector2(399,619) and j.objetivo==P.INICIO,"Centrar la ciudad solo al comparar")
	lab.ajustar()
	lab.mover_mini(lab.mapa.get_center())
	comprobar(lab.divisor==.5 and lab.otra.centro==j.centro,"Corte central al explorar la ribera")
	lab.accion(lab.Accion.CENTRAR)
	comprobar(lab.divisor==inicial,"Recuperar el corte al regresar a la ciudad")
	lab.divisor = .61
	lab.divisor_manual = true
	lab.mover_mini(lab.mapa.get_center())
	lab.accion(lab.Accion.CENTRAR)
	comprobar(lab.divisor==.61,"Conservar el separador manual")
	lab.accion(lab.Accion.COMPARAR)
	lab.accion(P.Vista.DIAGONAL)
	lab.accion(P.Vista.BAJA)
	comprobar(P.proyectar(Vector2(32,0),3).is_equal_approx(Vector2(22.627417,8.47638)), "Rombo a 22 grados")
	comprobar(j.mascara("puente")=="puente-45-22", "Silueta de la malla a 22 grados")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra.vista==2 and j.vista==3 and lab.otra.mascara("puente")=="puente-45", "Comparación inicial de la inclinación")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(P.proyectar(Vector2(32,32),P.Vista.MIXTA)==Vector2(32,32),"La mixta conserva 32 px en ambos ejes")
	for m in P.Vista.size():
		var cuadrado := m in [0,4,5,6]
		lab.accion(m)
		await process_frame
		var suelo: ShaderMaterial = j.tinte_2d if cuadrado else j.tinte_3d
		var capa: Texture2D = suelo.get_shader_parameter("sombra")
		var nombre_capa: String = ["2d", "3d", "45", "45", "mixta", "22", "35"][m]
		var carpeta := "res://arte/aventura/" if m>=5 else "res://arte/"
		comprobar(capa.resource_path == carpeta+"sombras-" + nombre_capa + ".png", "Sombras de la vista %s" % m)
		if cuadrado:
			comprobar(j.terreno.texture.resource_path==carpeta+"suelo.png","Terreno de la vista %s" % m)
			comprobar(j.camara_2d.zoom==Vector2.ONE,"Escala fija")
			comprobar(j.planos.size()==j.datos.piezas.size(),"Una figura por ancla del mapa")
			for i in j.planos.size():
				var pieza: Array = j.datos.piezas[i]
				var id: String = pieza[0]
				if m==4 and id in ["castillo","aserradero","cobertizo"]:
					id += "-mixta"
				if m>=5 and j.datos.proyecciones.has(id):
					id += "-22" if m==5 else "-35"
				var ficha: Array = j.datos.sprites[id]
				var figura: Sprite2D = j.planos[i]
				comprobar(figura.region_rect==Rect2(ficha[0],ficha[1],ficha[2],ficha[3]) and j.mascara(pieza[0])==id,"Región de "+id)
				comprobar(figura.position==Vector2(pieza[1],pieza[2]) and figura.offset==-Vector2(ficha[4],ficha[5]),"Ancla de "+id)
		else:
			comprobar(j.camara_3d.rotation_degrees.is_equal_approx(Vector3(-22 if m==3 else -30,45 if m>=2 else 0,0)), "Ángulos de la cámara")
			for clave: String in ["aserradero","cobertizo","r1","a2","p3","j1"]:
				var id: String = j.mascara(clave)
				var sufijo: String = ["","-norte","-45","-45-22"][m] if clave in ["aserradero","cobertizo"] else ("-22" if m==3 else "")
				comprobar(id==clave+sufijo,"Proyección de %s en modo %s" % [clave,m])
				var ficha: Array = j.datos.sprites[id]
				var tarjeta: Sprite3D = j.elementos[j.nombres.find(clave)]
				comprobar(tarjeta.texture_filter == BaseMaterial3D.TEXTURE_FILTER_NEAREST and tarjeta.pixel_size == 1.0, "Píxel nativo de "+id)
				comprobar(tarjeta.region_rect==Rect2(ficha[0],ficha[1],ficha[2],ficha[3]),"Máscara y dibujo de "+id)
				comprobar(tarjeta.offset==(tarjeta.region_rect.size*.5-Vector2(ficha[4],ficha[5]))*Vector2(1,-1),"Apoyo de "+id)
			# Verificar la tarjeta real, además de la proyección matemática
			# del suelo. Los apoyos de fila impar caen entre dos píxeles en norte.
			for foco: Vector2 in [j.centro, Vector2(526.5,706.25), Vector2(711.25,847.0)]:
				j.enfocar(foco)
				var error_max := 0.0
				for i in j.elementos.size():
					var delta := P.proyectar(j.apoyos[i]-j.centro,m)
					var esperado := (delta+Vector2(.5,.5)).floor()+Vector2(j.size)*.5
					var real: Vector2 = j.camara_3d.unproject_position(j.elementos[i].position)
					error_max = maxf(error_max,real.distance_to(esperado))
				comprobar(error_max<.002,"Registro de todas las tarjetas %s / %s, error %s" % [m,foco,error_max])
			lab.accion(lab.Accion.CENTRAR)
		if m==P.Vista.NORTE:
			for xy: Vector2 in [Vector2(-12,49),Vector2(-12,50)]:
				lab.inspeccionar(lab.pantalla.get_center()+xy)
				comprobar((lab.destacado=="Ámbar")==(xy.y==50), "Contorno del ámbar en norte %s" % xy)
		var inicio := P.interior(P.INICIO,Vector2(j.size),m)
		var centros := [Vector2(535,664),Vector2(535,664),Vector2(600,664),Vector2(714,714),P.INICIO,P.INICIO,P.INICIO]
		comprobar(j.centro==centros[m],"Centro de la cámara %s en la ventana completa" % m)
		comprobar(j.objetivo==P.INICIO and j.centro==inicio, "Conservar el foco al limitar el encuadre")
		for ventana: Vector2 in [Vector2(736,480),Vector2(366,480),Vector2(300,420),Vector2(736,250)]:
			var foco := P.interior(P.inicio(ventana,m),ventana,m)
			var ventana_visible := Rect2(-ventana*.5,ventana)
			var heroe := P.proyectar(Vector2(688,816)-foco,m)
			comprobar(ventana_visible.encloses(Rect2(heroe-Vector2(33,96),Vector2(66,96))),"Jinete completo en %s, vista %s" % [ventana,m])
			var puerta := P.proyectar(Vector2(496,688)-foco,m)
			comprobar(ventana_visible.has_point(puerta), "Acceso de la ciudad visible en %s, vista %s" % [ventana,m])
		comprobar(j.mundo.visible==cuadrado and j.espacio.visible!=cuadrado,"Árbol visible")
		for pos: Vector2 in [Vector2(688,816),Vector2(800,800),Vector2(1200,110),Vector2(980,455)]:
			var delta := P.proyectar(pos-j.centro,m)
			var real: Vector2
			if cuadrado:
				real = j.canvas_transform * pos
			else:
				real = j.camara_3d.unproject_position(Vector3(pos.x,0,pos.y))
			comprobar(real.distance_to(delta+Vector2(j.size)*.5)<.002, "Proyección sobre el motor %s / %s" % [m,pos])
			comprobar((P.invertir(delta,m)+j.centro).distance_to(pos)<.001, "Inversión de píxeles")
		for vista: Vector2 in [Vector2(736,480),Vector2(342,460),Vector2(320,210),Vector2(736,198)]:
			for destino: Vector2 in [Vector2(-10,-10),Vector2(9999,9999),Vector2(0,1600),Vector2(1600,0)]:
				var centro_borde := P.limitar(destino,vista,m)
				var esquina := destino.clamp(Vector2.ZERO,Vector2.ONE*P.LADO)
				var distancia := P.proyectar(esquina-centro_borde,m).abs()
				comprobar(distancia.x<=vista.x*.5+.01 and distancia.y<=vista.y*.5+.01,"Esquina alcanzable en %s, vista %s" % [vista,m])
				for punto in P.esquinas(P.interior(destino,vista,m),vista,m):
					comprobar(punto.x>=-.001 and punto.y>=-.001 and punto.x<=1600.001 and punto.y<=1600.001,"Contención del mapa")
		var destinos := ["castillo","molino","pozo","ladera","colina","columnas","dintel",
				"granito","laja","canto","agujas","estratos","tronco","tocon","rosal","flores","retama",
				"jinete","aserradero","ambar","mineral","oro","madera","provisiones","desfiladero","puente"]
		if m>=5:
			destinos.append_array(["torre","posta","brujula","sello","herradura","pico","loma","cresta","risco","sierra"])
		for clave: String in destinos:
			var id: String = j.mascara(clave)
			var ficha: Array = j.datos.sprites[id]
			var hallado := false
			for item: Array in j.datos.piezas:
				if item[0]!=clave:
					continue
				var apoyo := Vector2(item[1],item[2])
				j.enfocar(apoyo)
				var ancla: Vector2 = lab.pantalla.get_center()+P.pixel(P.proyectar(apoyo-j.centro,m))
				for row in range(3,int(ficha[3]),5):
					for col in range(3,int(ficha[2]),5):
						var pixel := ancla+Vector2(col-ficha[4],row-ficha[5])
						if j.pixeles.get_pixel(int(ficha[0]+col),int(ficha[1]+row)).a<.7:
							continue
						lab.inspeccionar(pixel)
						if lab.destacado==lab.NOMBRES[clave] and lab.coordenada==apoyo:
							hallado = true
							break
					if hallado:
						break
				if hallado:
					break
			comprobar(hallado,"Objeto inspeccionable %s en vista %s" % [clave,m])
		# Los dos cobertizos requieren desplazar la cámara para ver la pieza completa.
		# Inspeccionar también partes del techo que antes quedaban fuera de la máscara.
		for item: Array in j.datos.piezas:
			var tipo: String = item[0]
			if tipo not in ["aserradero","cobertizo"]:
				continue
			var pie := Vector2(item[1],item[2])
			j.enfocar(pie)
			var centro: Vector2 = lab.pantalla.get_center()+P.pixel(P.proyectar(pie-j.centro,m))
			var dibujo: Array = j.datos.sprites[j.mascara(tipo)]
			var plano: Array = j.datos.sprites[j.datos.proyecciones[tipo][6-m] if m>=5 else tipo]
			var cubierto := false
			for y in range(1,int(dibujo[3])):
				for x in range(1,int(dibujo[2]),3):
					var d := Vector2(x-dibujo[4],y-dibujo[5])
					if j.pixeles.get_pixel(int(dibujo[0]+x),int(dibujo[1]+y)).a<.9:
						continue
					var antes := d+Vector2(plano[4],plano[5])
					if m>0 and Rect2(0,0,plano[2],plano[3]).has_point(antes):
						if j.pixeles.get_pixel(int(plano[0]+antes.x),int(plano[1]+antes.y)).a>=.25:
							continue
					lab.inspeccionar(centro+d)
					if lab.destacado==lab.NOMBRES[tipo] and lab.coordenada==pie:
						cubierto = true
						break
				if cubierto:
					break
			comprobar(cubierto,"Silueta seleccionable de %s en %s, vista %s" % [tipo,pie,m])
		lab.accion(lab.Accion.CENTRAR)
		j.enfocar(Vector2(800,800))
		j.desplazar(Vector2(-6,12))
		comprobar(P.proyectar(j.centro-Vector2(800,800),m).distance_to(Vector2(-6,12))<.001,"Arrastre")
		lab.accion(lab.Accion.CENTRAR)
	lab.accion(P.Vista.DIAGONAL)
	lab.accion(P.Vista.BAJA)
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra!=null and lab.otra.vista!=j.vista,"Comparador")
	comprobar((lab.divisor-.5)*lab.pantalla.size.x>126,"El separador inicial deja libre el puente")
	lab.pantalla.size = Vector2(366,480)
	lab.posicionar_separador()
	comprobar(lab.divisor<.7 and (lab.divisor-.5)*366>55, "Dos diagonales visibles en teléfono")
	lab.ajustar()
	for i in [2,3,1,0,4,0,1,2,4,3,0,5,6,4,5,3,1,6,0]:
		lab.accion(i)
		comprobar(lab.otra.vista!=j.vista,"Dos perspectivas")
		lab.mover_mini(lab.mapa.position)
		comprobar(lab.otra.centro.distance_to(j.centro)<.001,"Centro compartido junto al borde")
	lab.accion(lab.Accion.GRILLA)
	lab.accion(lab.Accion.SOMBRAS)
	lab.accion(lab.Accion.REFLEJOS)
	comprobar(j.grilla and not j.sombra and not j.animar and lab.otra.grilla and not lab.otra.sombra and not lab.otra.animar,"Capas compartidas")
	# La misma semilla debe dar la misma lámina con reflejos desactivados,
	# con independencia del momento en que se detenga el agua.
	for instante in [.75,9.25]:
		j.tiempo = instante
		j.refrescar()
		lab.sincronizar()
		for lado in [j,lab.otra]:
			for superficie: ShaderMaterial in [lado.tinte_2d,lado.tinte_3d]:
				comprobar(superficie.get_shader_parameter("reloj")==0.0,"Fase fija del agua en pausa")

	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra==null,"Cierre del comparador")
	lab.accion(lab.Accion.CENTRAR)
	comprobar(j.centro==P.INICIO,"Volver a la ciudad y el cruce")
	# En un cruce de proyecciones, tanto el trackpad como el arrastre
	# deben mover el terreno debajo de la posición de inicio del gesto.
	lab.accion(P.Vista.BAJA)
	lab.accion(P.Vista.AVENTURA_35)
	lab.accion(lab.Accion.COMPARAR)
	for derecha in [false,true]:
		j.enfocar(Vector2(800,800))
		lab.sincronizar()
		var lado = j if derecha else lab.otra
		var evento := InputEventPanGesture.new()
		evento.position = lab.pantalla.get_center()+Vector2(300 if derecha else -300,0)
		evento.delta = Vector2(1,-.5)
		var centro: Vector2 = lado.centro
		lab._input(evento)
		comprobar(P.proyectar(lado.centro-centro,lado.vista).distance_to(evento.delta*20)<.001,"Trackpad sobre la cámara %s" % lado.vista)
		comprobar(lab.otra.centro.distance_to(j.centro)<.001,"Trackpad sincronizado")
		# Cruzar el separador y continuar el gesto sobre la otra cámara.
		j.enfocar(Vector2(800,800))
		lab.sincronizar()
		lab.divisor = .5
		var eje: Vector2 = lab.pantalla.get_center()
		var paso := Vector2(32 if derecha else -32,0)
		var boton := InputEventMouseButton.new()
		boton.button_index = MOUSE_BUTTON_LEFT
		boton.pressed = true
		boton.position = eje+paso
		lab._input(boton)
		for tramo: int in [1,2]:
			var cambio := InputEventMouseMotion.new()
			cambio.position = eje - paso*tramo
			lab._input(cambio)
			var avance := P.proyectar(lado.centro-Vector2(800,800),lado.vista)
			comprobar(avance.distance_to(paso*(tramo+1))<.001,"Conservar proyección de inicio al cruzar el separador")
			comprobar(lab.otra.centro.distance_to(j.centro)<.001,"Cámaras sincronizadas en el arrastre")
		boton.position = eje - paso*2
		boton.pressed = false
		lab._input(boton)
		comprobar(not lab.arrastre and not lab.separando and lab.divisor==.5,"Soltar sin desplazar el separador")
	lab.accion(lab.Accion.COMPARAR)
	for tam: Vector2i in [Vector2i(320,568),Vector2i(390,844),Vector2i(320,320),Vector2i(375,320),Vector2i(480,320),Vector2i(540,320),Vector2i(640,360),Vector2i(610,775),Vector2i(992,550),Vector2i(1280,800)]:
		lab.size = Vector2(tam)
		lab.ajustar()
		if tam==Vector2i(480,320) or tam==Vector2i(390,844):
			comprobar(lab.cabe_pie()==(tam.y>tam.x),"Ubicación de la casilla")
			lab.accion(P.Vista.AVENTURA_35)
			lab.accion(lab.Accion.CENTRAR)
			lab.inspeccionar(lab.pantalla.get_center()+Vector2(688,778)-j.centro)
			comprobar(lab.descripcion_pieza()=="Jinete   /   Casilla 22, 26","Identificar la casilla del apoyo en %s" % tam)
		var disponibles: Array[Rect2] = []
		for boton: Button in lab.botones:
			var caja := boton.get_rect()
			comprobar(Rect2(Vector2.ZERO,Vector2(tam)).encloses(caja) and not caja.intersects(lab.pantalla),"Botón sobre el marco en %s" % tam)
			for vecino in disponibles:
				comprobar(not caja.intersects(vecino),"Botones superpuestos en %s" % tam)
			disponibles.append(caja)
		lab.accion(lab.Accion.CENTRAR)
		for m in P.Vista.size():
			lab.accion(m)
			var area := Rect2(-Vector2(j.size)/2,Vector2(j.size))
			var montura := P.proyectar(Vector2(688,816)-j.centro,m)
			comprobar(area.encloses(Rect2(montura-Vector2(33,96),Vector2(66,96))),"Jinete al girar a %s en %s" % [tam,m])
			comprobar(area.has_point(P.proyectar(Vector2(496,688)-j.centro,m)),"Puerta al girar a %s en %s" % [tam,m])
	lab.queue_free()
	await process_frame
	print("Comprobaciones de Godot ", cantidad, ", fallos ",errores.size())
	quit(0 if errores.is_empty() else 1)
