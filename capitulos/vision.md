# Descubrimiento y niebla de guerra

Cada jugador conserva su propia versión del mapa. Descubrir una casilla es permanente. Ver lo que ocurre ahora en esa casilla depende de las fuentes de visión que estén cerca.

## Estados de una casilla

| Estado | Qué se dibuja | Qué se puede consultar |
|---|---|---|
| Desconocida | Cobertura opaca uniforme | Coordenadas y límites del tablero |
| Visible | Terreno e ítems observables actuales | Coste, obstáculos y datos públicos del lugar |
| Recordada | Último terreno observado con sombreado y fecha | Última información conocida, marcada como estimada |

Una casilla pasa de desconocida a visible al observarse, de visible a recordada al salir de visión y de recordada a visible al volver. Nunca regresa al estado desconocido. Los depósitos enterrados y los guiones ocultos no se revelan al observar el terreno.

## Cálculo de visibilidad

Se propone un radio de 2 casillas para el héroe y 3 para la ciudad propia, medido desde su acceso principal. Una casilla está en radio si el mayor de los desplazamientos horizontal y vertical no supera ese valor. La visión del jugador es la unión de todas sus fuentes, recortada al tablero.

La primera versión no tiene oclusión por altura. El bosque y los edificios bloquean el paso según su huella y permiten ver detrás dentro del radio. Los productores no otorgan visión. El propietario conoce sus ingresos y su control efectivo, sin recibir datos de las casillas vecinas.

Se recalcula al abrir la partida, al abrir cada día, tras cada paso y al ganar o perder una fuente. Un cambio observable actualiza la memoria en ese momento. Una casilla que deja de verse conserva su última observación pública y el día correspondiente.

## Descubrimiento de lugares

Al observar el primer acceso de un lugar se registra el lugar y ese acceso. Otros accesos se incorporan a medida que se observan. Ver una parte del edificio no revela la posición de una entrada oculta. Un lugar puede estar descubierto sin haber sido visitado ni capturado.

Al descubrir varias casillas en el mismo paso se actualiza la visión completa y se resuelven los descubrimientos por fila y columna. Si dos accesos aparecen a la vez, se emite un solo descubrimiento del lugar. Observar un tramo de costa o ladera no descubre el contorno completo del accidente geográfico. Una marca de misión puede indicar una zona aproximada sin dar de alta un destino.

## Ejemplo en una fila

En un tablero de 9 columnas, con un héroe en (2, 2), radio 2 y sin otra fuente cercana, se ven las columnas 0 a 4 de la fila 2. Al llegar a (5, 2) se ven las columnas 3 a 7. Las columnas 0 a 2 quedan recordadas y la 8 sigue desconocida.

## Límite de información

La búsqueda, el minimapa, el texto accesible, la lista de lugares, los precios de ruta y los mensajes usan la misma vista del jugador. Un cambio fuera de visión no modifica la ruta ofrecida, el orden de la lista ni su revisión visible. Una ficha recordada muestra la fecha de su última observación. Al recuperar visión se sustituye esa información.

La autoridad de la partida mantiene separados el estado real y la vista de cada jugador. El cliente recibe sólo su vista, los datos propios y los hechos públicos. Una imagen completa del mapa detrás de una capa oscura expondría terreno desconocido. La ilustración del atlas es una referencia de arte con todos los elementos visibles.

## Observación de un margen

Un margen se observa cuando ambas casillas son visibles a la vez. Hasta observarlo por primera vez, el buscador de rutas lo trata como desconocido, aunque se hayan visto sus dos extremos en días distintos. El borde de la niebla recorta las señales de amarre y las piezas que revelarían la conexión.

Al perder de vista un extremo se conservan el perfil, la última ocupación observada y el día. La opción se marca como estimada. Si llega otro barco fuera de visión, la vista previa permanece igual. Para confirmar una maniobra de costa se exige ver el margen y se comprueban las [condiciones de cada acción](propiedades.md). Sólo entonces se informa, por ejemplo, «Punto ocupado».

Para los escenarios navales se propone que cada barco propio observe su casilla de agua y sus vecinas cardinales mientras navega. Al arrimarse o amarrar observa las dos casillas del margen, incluso sin pasajeros. Esta fuente se actualiza al cambiar de posición y se suma a las demás. Para navegar entre centros de agua se comprueba la conexión visible entre ellos. La maniobra no exige descubrir una costa.
