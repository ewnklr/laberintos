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
	comprobar(j.datos.piezas.size()==j.elementos.size()+1,"Una sola malla reemplaza al puente plano")
	comprobar(j.datos.sprites.jinete[3]==96,"Asta del jinete")
	comprobar(j.datos.sprites.jinete[5]==96,"Apoyo del caballo")
	comprobar(j.camara_3d.projection==Camera3D.PROJECTION_ORTHOGONAL,"Proyección real")
	comprobar(P.proyectar(Vector2(0,32),0)==Vector2(0,32),"Cuadrícula cuadrada")
	comprobar(P.proyectar(Vector2(0,32),1).is_equal_approx(Vector2(0,16)),"Escorzo")
	comprobar(P.proyectar(Vector2(32,0),2).is_equal_approx(Vector2(22.627417,11.313708)),"Rombo")
	comprobar(j.vista==P.Vista.BAJA and lab.previa==P.Vista.DIAGONAL, "Arranque con las dos diagonales")
	comprobar(P.proyectar(Vector2(32,0),3).is_equal_approx(Vector2(22.627417,8.47638)), "Rombo a 22 grados")
	comprobar(j.mascara("puente")=="puente-45-22", "Silueta de la malla a 22 grados")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra.vista==2 and j.vista==3 and lab.otra.mascara("puente")=="puente-45", "Comparación inicial de la inclinación")
	lab.accion(lab.Accion.COMPARAR)
	for m in 4:
		lab.accion(m)
		await process_frame
		var suelo: ShaderMaterial = j.tinte_2d if m == 0 else j.tinte_3d
		var capa: Texture2D = suelo.get_shader_parameter("sombra")
		var nombre_capa: String = ["2d", "3d", "45", "45"][m]
		comprobar(capa.resource_path == "res://arte/sombras-" + nombre_capa + ".png", "Sombras de la vista %s" % m)
		if m > 0:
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
		comprobar(j.centro==P.INICIO, "Cambiar de vista conserva el centro")
		comprobar(j.mundo.visible==(m==0) and j.espacio.visible==(m!=0),"Árbol visible")
		for pos: Vector2 in [Vector2(688,816),Vector2(800,800),Vector2(1200,110),Vector2(980,455)]:
			var delta := P.proyectar(pos-j.centro,m)
			var real: Vector2
			if m==0:
				real = j.canvas_transform * pos
			else:
				real = j.camara_3d.unproject_position(Vector3(pos.x,0,pos.y))
			comprobar(real.distance_to(delta+Vector2(j.size)*.5)<.002, "Proyección sobre el motor %s / %s" % [m,pos])
			comprobar((P.invertir(delta,m)+j.centro).distance_to(pos)<.001, "Inversión de píxeles")
		for vista: Vector2 in [Vector2(736,480),Vector2(342,460),Vector2(320,210)]:
			for destino: Vector2 in [Vector2(-10,-10),Vector2(9999,9999),Vector2(0,1600),Vector2(1600,0)]:
				for punto in P.esquinas(P.limitar(destino,vista,m),vista,m):
					comprobar(punto.x>=-.001 and punto.y>=-.001 and punto.x<=1600.001 and punto.y<=1600.001,"Contención del mapa")
		for clave: String in ["jinete","aserradero","ambar","mineral","oro","madera","provisiones","desfiladero","puente"]:
			var id: String = j.mascara(clave)
			var ficha: Array = j.datos.sprites[id]
			var hallado := false
			for item: Array in j.datos.piezas:
				if item[0]!=clave:
					continue
				var apoyo := Vector2(item[1],item[2])
				var ancla: Vector2 = lab.pantalla.get_center()+P.proyectar(apoyo-j.centro,m).round()
				for row in range(3,int(ficha[3]),5):
					var pixel := ancla+Vector2(floor(ficha[2]/2.0)-ficha[4],row-ficha[5])
					lab.inspeccionar(pixel)
					if lab.destacado==lab.NOMBRES[clave] and lab.coordenada==apoyo:
						hallado = true
						break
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
			var centro: Vector2 = lab.pantalla.get_center()+P.proyectar(pie-j.centro,m).round()
			var dibujo: Array = j.datos.sprites[j.mascara(tipo)]
			var plano: Array = j.datos.sprites[tipo]
			var cubierto := false
			for y in range(1,int(dibujo[3])):
				for x in range(1,int(dibujo[2]),3):
					var d := Vector2(x-dibujo[4],y-dibujo[5])
					if lab.pixeles.get_pixel(int(dibujo[0]+x),int(dibujo[1]+y)).a<.9:
						continue
					var antes := d+Vector2(plano[4],plano[5])
					if m>0 and Rect2(0,0,plano[2],plano[3]).has_point(antes):
						if lab.pixeles.get_pixel(int(plano[0]+antes.x),int(plano[1]+antes.y)).a>=.25:
							continue
					lab.inspeccionar(centro+d)
					if lab.destacado==lab.NOMBRES[tipo] and lab.coordenada==pie:
						cubierto = true
						break
				if cubierto:
					break
			comprobar(cubierto,"Silueta seleccionable de %s en %s, vista %s" % [tipo,pie,m])
		lab.accion(lab.Accion.CENTRAR)
		j.desplazar(Vector2(-6,12))
		comprobar(P.proyectar(j.centro-P.INICIO,m).distance_to(Vector2(-6,12))<.001,"Arrastre")
		lab.accion(lab.Accion.CENTRAR)
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra!=null and lab.otra.vista!=j.vista,"Comparador")
	comprobar((lab.divisor-.5)*lab.pantalla.size.x>126,"El separador inicial deja libre el puente")
	lab.pantalla.size = Vector2(366,480)
	lab.posicionar_separador()
	comprobar(lab.divisor<.7 and (lab.divisor-.5)*366>55, "Dos diagonales visibles en teléfono")
	lab.ajustar()
	for i in [2,3,1,0,1,2,3,0]:
		lab.accion(i)
		comprobar(lab.otra.vista!=j.vista,"Dos perspectivas")
		lab.mover_mini(lab.mapa.position)
		comprobar(lab.otra.centro.distance_to(j.centro)<.001,"Centro compartido junto al borde")
	lab.accion(lab.Accion.GRILLA)
	lab.accion(lab.Accion.SOMBRAS)
	lab.accion(lab.Accion.REFLEJOS)
	comprobar(j.grilla and not j.sombra and not j.animar and lab.otra.grilla and not lab.otra.sombra and not lab.otra.animar,"Capas compartidas")
	lab.accion(lab.Accion.COMPARAR)
	comprobar(lab.otra==null,"Cierre del comparador")
	lab.accion(lab.Accion.CENTRAR)
	comprobar(j.centro==P.INICIO,"Volver al paso del río")
	lab.queue_free()
	await process_frame
	print("Comprobaciones de Godot ", cantidad, ", fallos ",errores.size())
	quit(0 if errores.is_empty() else 1)
