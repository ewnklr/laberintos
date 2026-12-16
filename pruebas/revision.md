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
