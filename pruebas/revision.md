# Evaluación del lector web

Usar un perfil de prueba con almacenamiento local habilitado. El lector aprueba si se pueden completar todos los casos sin solicitudes a servicios externos, errores de página ni cambios en el contenido de las fuentes.

| Prueba | Procedimiento | Resultado esperado |
|---|---|---|
| Índice del storyboard | Abrir Storyboard desde el menú a 320, 390 y 1280 px. Filtrar Assets, abrir Madera y volver con Índice | Se conserva el filtro y el foco regresa a la pieza. Las cinco categorías de navegación, incluida Todas, están al alcance sin desbordar el documento |
| Búsqueda desde una pieza | Desde Amarre, buscar Recursos y elegir el encabezado del Storyboard | El foco se sitúa sobre Recursos |
| Encuadre manual | Desplazarse hasta la izquierda en Amarre a 320 px y pasar a 390 px. Abrir el plano siguiente | Se conserva a la vista el borde de la costa. Una anotación elegida desde Notas tiene precedencia sobre el encuadre manual |
| Secuencia | Pasar de Aproximación a Amarre, Salida a tierra y Camino al interior. Pasar a otras costas | El barco se acerca y queda unido al poste, el jinete aparece en tierra. Las escenas mantienen escala y desplazamiento. La plataforma ocupa 32 × 32 px |
| Visor del Storyboard | Recorrer una escena, un asset y una pantalla. Usar las flechas y desplazarse sobre la imagen | La imagen permite la anotación del navegador. Sólo se señala un punto tras activar la acción del formulario. Las escenas mantienen la escala fija |
| Conversaciones | En el servidor privado, crear dos hilos con un concepto común en piezas distintas y asignar un punto. Recargar y filtrar por concepto | La lista muestra ambas piezas y autores. El enlace del hilo recupera la marca. El enlace de la pieza abre la vista general |
| Iteración | Escribir una respuesta, cambiar de pieza, volver y simular un corte. Reintentar y responder desde la herramienta local. Resolver y reabrir | El borrador se conserva hasta la confirmación. Ningún reintento duplica el mensaje. La respuesta aparece como Codex. El historial sobrevive al reinicio |
| Privacidad | Comparar la versión estática y el servidor local. Trasladar una nota de una lámina compatible a un borrador | El lector estático conserva las ilustraciones. Las conversaciones quedan fuera de sus archivos. Hasta publicar el borrador sólo existe la nota original |
| Notas anteriores | Con una referencia de prueba guardada sobre Amarre, abrir Notas en Láminas y elegir Ver referencia. Volver a Láminas y abrir Notas | La pieza se centra sobre la zona guardada sin superponer controles. El cuaderno conserva el texto y las coordenadas |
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
