# Evaluación del lector web

Usar un perfil de prueba con almacenamiento local habilitado. El lector aprueba si se pueden completar todos los casos sin solicitudes a servicios externos, errores de página ni cambios en el contenido de las fuentes.

| Prueba | Procedimiento | Resultado esperado |
|---|---|---|
| Tablero | Abrir Storyboard a 320, 390 y 1280 px. Hacer doble clic sobre una lámina y escribir. Usar también Texto y Nota | El cursor aparece sin pedir datos previos. El texto se guarda sobre el lienzo y sobrevive a una recarga |
| Edición | Mover la nota, editarla y quitarla. Deshacer, rehacer y volver al centro | Se recuperan posición y texto. El mapa conserva 736 × 480 píxeles |
| Comparación | Desde Láminas abrir cada estudio 1:1, ir al original y volver. Usar también una copia estática | Las cuatro parejas mantienen su identidad. Se ven cuatro facciones en dos posturas, seis soportes de mina y cuatro postes en escorzo. Los 5 PM disponibles cubren tres marcas de latón. Las dos huecas cuestan otros 3 PM |
| Piezas | Abrir Bosque y aserradero. Arrastrar un pino y abrir la lámina de conjunto | Doce miniaturas independientes y una lámina. La copa y la raíz entran en el marco. El sprite conserva el tamaño del archivo después de recargar |
| Recetas | Regenerar dos veces con la misma configuración sobre una copia del tablero. Variar la sombra y repetir | Una versión por plano afectado a la derecha. Ninguna copia por un cambio de metadatos. La sombra deja intacto el inventario. El árbol se apoya en la misma celda |
| Historial | Anotar el original. Abrir Siguiente, volver con Ver original y saltar a Última después de un tercer cambio | La nota y el enlace de origen se conservan. El tablero muestra un solo recorrido por colocación sin respuestas ficticias |
| Variante privada | Contestar una nota de prueba con imagen. Actualizar la página, abrir la variante y regresar a su origen. Reintentar con la misma revisión | Una respuesta, una imagen asociada y ningún cambio en la pieza original. Un plano con tamaño o densidad incorrectos o con rotación EXIF se rechaza y la nota sigue pendiente |
| Referencias | Pegar una imagen de prueba, arrastrar una lámina, cargar una referencia local y pegar una URL. Reiniciar el servidor de prueba | Los objetos se pueden mover por separado. Se recuperan posiciones, imagen y enlace sin carga remota automática |
| Respuestas | Escribir sobre una pieza, responder mediante la herramienta local y volver a editar el original | Aparece una nota atribuida a Codex con acceso al origen. Sólo la versión nueva queda pendiente |
| Guardado | Escribir durante un corte, restablecer conexión y reintentar. Editar una nota en dos ventanas | Las versiones en conflicto conservan ambos textos y un reintento idéntico no crea duplicados |
| Privacidad | Abrir la copia estática. En el servidor privado llevar una nota al tablero | La copia estática permite consultar el catálogo. El original de la nota queda intacto y la copia privada aparece en el tablero |
| Catálogo estático | Abrir el archivo local a 320, 390 y 1280 px. Pasar de Aproximación a Amarre y Salida a tierra, filtrar Assets y abrir Madera | Se conserva el filtro al volver al índice. Las escenas se desplazan sin cambiar su escala |
| Pantallas y animaciones | Comprobar el cierre del día 2 y abrir la referencia de trote | Los saldos coinciden con el caso de dos días. El trote sigue siendo una referencia estática |
| Navegación | Abrir Agua y litoral, entrar en Agua congelada y cruces, visitar otro tema y volver | Se recupera la sección seleccionada |
| Búsqueda | Escribir «laminas» sin tilde, confirmar el primer resultado y repetir con «excavacion» | Se abren la galería y el capítulo o fragmento coincidente |
| Glosario | Buscar «fiordo» y «obstaculo» | Se encuentran la definición y sus usos en la geografía |
| Texto | Seleccionar una frase de movimiento, guardar una nota y recargar | Ver referencia abre el párrafo citado |
| Imagen | Marcar un punto del delta, alternar la ampliación y volver a abrir la lámina | La posición se conserva respecto de la ilustración |
| Exportación | Copiar las notas y descargar el archivo | Incluye capítulo o lámina, fragmento o coordenadas y comentario |
| Eliminación | Pedir eliminar una nota y confirmar | Desaparece sólo el registro seleccionado, incluso después de recargar |
| Pantalla angosta | Revisar el menú y las tablas a 320 y 390 píxeles | El menú cerrado no intercepta el foco. Las tablas se desplazan dentro de su contenedor |
| Accesibilidad | Abrir búsqueda con la barra, navegar con Tab, confirmar y cerrar con Escape | Foco visible y retorno al documento. Activar Marcar punto, mover con flechas y confirmar la coordenada con Enter |
| Imágenes | Recorrer la galería y ampliar sus referencias | Todas se cargan desde el repositorio y sus proporciones se conservan al ampliar |
| Lectura de costa | Abrir Propiedades del terreno desde la portada. Antes de desplegar la respuesta, señalar el muelle, el agua de llegada y el camino de salida | Muelle (8, 5), agua (8, 4), camino (8, 6). La plataforma permite amarrar sin elegir una cara |
| Sin color | Activar Ver sin color y repetir a 320 px y en escritorio. Recorrer con Tab y abrir Ver respuesta con Enter | Se conservan las ondas, la roca, el hielo, el sendero, el barco y el ancla. El recorte mide 252 × 188 px y cada casilla mide 32 × 32 px |
| Reserva | Activar Ver reserva de 3 × 3 con y sin color | El marco cubre las columnas 7 a 9 y filas 4 a 6, sin incluir rocas ni hielo. La plataforma está centrada. El barco y las demás celdas no se mueven |
| Enlaces de costa | Abrir el enlace antiguo con fragmento `#propiedades--ficha-de-un-margen` y buscar «costa amarrable» | El enlace llega a la ficha costera vigente. El buscador encuentra la definición por casilla. Las notas de una fila sustituida conservan su cita y se abren en la sección correspondiente |
| Enlaces de filas | Abrir `#propiedades--de-la-navegacion-al-desembarco--5` y `#rutas--conexiones-de-la-costa--7`. Buscar «barco con cabo» y volver al resultado por su enlace | Los enlaces originales llevan al apartado pertinente. El nuevo enlace señala la fila del amarre ocupado |
| Comparar costas | Abrir Láminas a 320, 390 y 1280 px. Activar Medidas, desplazar la escena y recorrer los cuatro terrenos | Cambia sólo el paisaje. Escena de 736 × 480 px, muelle de 32 × 32, reserva de 96 × 96. Las cotas de 64 y 96 px llegan al casco y al asta. Centrar recupera el muelle |
| Anotar la costa | A 320 px, marcar un punto al 99 % del ancho en Nieve, cambiar a Desierto, entrar a la ficha, recargar y volver desde Notas. Comprobarlo después de cerrar el diálogo y al cambiar el ancho. Probar también las flechas y Enter | Sólo Nieve recupera la marca. Su enlace y el encuadre permiten identificar el punto. Las notas del boceto anterior abren la imagen original desde el archivo |
| Escala fija | Abrir Referencias visuales, La escala del mapa. Repetir a 320, 390 y 1280 px de ventana | La lámina mide 608 × 256 píxeles CSS en las tres ventanas. Las celdas conservan 32 px de lado. Al faltar ancho, enfocar la lámina y desplazarla con flechas sin mover el resto de la página |
| Alcance por vista | Buscar «sin zoom» y «96 PPI». Comparar inventario, escala y glosario | Se llega al plano y a sus reglas. La ciudad en el mapa mantiene la escala de exploración. Las vistas de castillo o refugio y de batalla siguen pendientes |
| Estudio y plano | Ampliar la lámina del jinete y cerrar el visor. Volver al plano acotado | El estudio admite ampliación y notas. El plano conserva el tamaño 1:1 y carece de control de escala |
| Verificación de entrega | Contrastar la plantilla con la casilla (3, 5) y el vano de 76 px | La altura es de 64 px hasta la coronilla y 96 px a la punta del asta. El arco puede ocultar 20 px sin cambiar el tamaño del héroe |
| Puntero | Abrir Consulta del mapa. Pasar el puntero por el camino, el molino y la roca | Caballo, puerta y cruz. Llegar al molino cuesta 2 PM y visitarlo 0. El presupuesto sigue en 3 PM |
| Selección | Tocar el molino dos veces, arrastrar hasta otra celda, soltar, usar una flecha y cerrar | El doble toque y el arrastre conservan la selección. La flecha la cambia. El cierre la borra. El héroe permanece en su casilla |
| Memoria | Comparar (5, 3) y (6, 3) del ejemplo terrestre | La primera recuerda el día 2 y avisa que falta 1 PM. La segunda sólo muestra coordenadas y Sin explorar. Verificar también los nombres accesibles |
| Barco | Elegir Barco, señalar (8, 4), (8, 5) y (7, 5) | Velero, ancla y cruz. Navegar y amarrar terminan en la misma agua tras tres pasos. El ejemplo no asigna PM navales |
| Agua aislada | Señalar (11, 2) y luego el hielo en (10, 2) | La primera admite navegar pero está sin ruta conocida. La segunda bloquea el paso. Ambos mensajes son distintos en la ficha y el nombre accesible |
| Teclado y panel | Fijar con Intro, mover con flechas, cancelar con Escape. Revisar ambos recortes a 320, 390 y 1280 px | Una casilla de 32 px por paso. Controles de al menos 44 px fuera de la cuadrícula, ficha visible y página sin desplazamiento horizontal |
