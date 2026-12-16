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

La [consulta previa](consulta.md), el símbolo del puntero, el minimapa, la búsqueda, el texto accesible, la lista de lugares, los precios de ruta y los mensajes usan la misma vista del jugador. Un cambio fuera de visión no modifica la ruta ofrecida, el orden de la lista ni su revisión visible. Una ficha recordada muestra la fecha de su última observación. Al recuperar visión se sustituye esa información.

La autoridad de la partida mantiene separados el estado real y la vista de cada jugador. El cliente recibe sólo su vista, los datos propios y los hechos públicos. Una imagen completa del mapa detrás de una capa oscura expondría terreno desconocido. La ilustración del atlas es una referencia de arte con todos los elementos visibles.

## Descubrimiento del muelle

Al ver la casilla costera se reconoce la playa, la roca o el [muelle](propiedades.md) con su disponibilidad pública. La silueta y los postes quedan dentro de la casilla. Una costa visible junto a agua desconocida permite identificar el destino, sin revelar si existe una ruta por la zona cubierta.

Fuera de visión se conservan el último estado observado y el día. La ruta se marca como estimada. La llegada de otro barco fuera de visión no actualiza la previsión. Ver el muelle ocupado permite conocer su disponibilidad, sin revelar la posición ni la identidad de un ocupante oculto.

En escenarios navales, un barco propio observa su casilla de agua y las cuatro vecinas cardinales, incluso amarrado y sin pasajero. Al llegar se ven el agua de llegada y el muelle. Se comprueban nuevamente la disponibilidad al amarrar y la salida terrestre al desembarcar. La fuente de visión permanece en el agua cuando el pasajero se aleja.
