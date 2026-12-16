# Evaluación del lector web

Usar un perfil de prueba con almacenamiento local habilitado. El lector aprueba si se pueden completar todos los casos sin solicitudes a servicios externos, errores de página ni cambios en el contenido de las fuentes.

| Prueba | Procedimiento | Resultado esperado |
|---|---|---|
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
| Acceso costero | Abrir Propiedades del terreno desde la portada. Buscar «amarrable» y «calado» | El lector encuentra la regla y sus ejemplos. Una costa no amarrable prohíbe arrimar aunque se pueda navegar al lado |
| Enlace al margen | Abrir Casos de acceso desde el índice del capítulo y recargar | Se conserva la sección y se leen las tres acciones por separado |
| Lectura de la lámina | Ampliar la costa y contrastar la ficha con el dibujo | Muelle al norte, pared al este y un único punto de atraque. Se puede marcar el muelle desde el lector |
| Revisión del modelo | Recorrer los casos de Validación del litoral con la ficha y el glosario | Cada fila se resuelve con las condiciones publicadas. La ocupación no cambia el perfil, un bloqueo de la salida no anula el amarre y no hay amarre diagonal |
| Escala fija | Abrir Referencias visuales, La escala del mapa. Repetir a 320, 390 y 1280 px de ventana | La lámina mide 608 × 256 píxeles CSS en las tres ventanas. Las celdas conservan 32 px de lado. Al faltar ancho, enfocar la lámina y desplazarla con flechas sin mover el resto de la página |
| Alcance por vista | Buscar «sin zoom» y «96 PPI». Comparar inventario, escala y glosario | Se llega al plano y a sus reglas. La ciudad en el mapa mantiene la escala de exploración. Las vistas de castillo o refugio y de batalla siguen pendientes |
| Estudio y plano | Ampliar la lámina del jinete y cerrar el visor. Volver al plano acotado | El estudio admite ampliación y notas. El plano conserva el tamaño 1:1 y carece de control de escala |
| Verificación de entrega | Contrastar la plantilla con la casilla (3, 5) y el vano de 76 px | La altura es de 64 px hasta la coronilla y 96 px a la punta del asta. El arco puede ocultar 20 px sin cambiar el tamaño del héroe |
