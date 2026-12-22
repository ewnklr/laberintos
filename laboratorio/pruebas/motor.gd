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
	for m in 3:
		lab.accion(m)
		await process_frame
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
			var id := "puente-45" if clave=="puente" and m==2 else clave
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
		j.desplazar(Vector2(20,-15))
		comprobar(P.proyectar(j.centro-P.INICIO,m).distance_to(Vector2(20,-15))<.001,"Arrastre")
		lab.accion(6)
	lab.accion(7)
	comprobar(lab.otra!=null and lab.otra.vista!=j.vista,"Comparador")
	comprobar((lab.divisor-.5)*lab.pantalla.size.x>126,"El separador inicial deja libre el puente")
	for i in [2,1,0,1,2,0]:
		lab.accion(i)
		comprobar(lab.otra.vista!=j.vista,"Dos perspectivas")
		lab.mover_mini(lab.mapa.position)
		comprobar(lab.otra.centro.distance_to(j.centro)<.001,"Centro compartido junto al borde")
	lab.accion(3)
	lab.accion(4)
	lab.accion(5)
	comprobar(j.grilla and not j.sombra and not j.animar and lab.otra.grilla and not lab.otra.sombra and not lab.otra.animar,"Capas compartidas")
	lab.accion(7)
	comprobar(lab.otra==null,"Cierre del comparador")
	lab.accion(6)
	comprobar(j.centro==P.INICIO,"Volver al paso del río")
	lab.queue_free()
	await process_frame
	print("Comprobaciones de Godot ", cantidad, ", fallos ",errores.size())
	quit(0 if errores.is_empty() else 1)
