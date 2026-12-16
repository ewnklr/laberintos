# Búsqueda de rutas

El héroe elige el recorrido de menor coste en PM según el mapa conocido. Una ruta más larga por camino puede costar menos que un atajo por pantano.

## Cuatro relaciones independientes

| Relación | Conecta | Uso |
|---|---|---|
| Vecindad | Casillas contiguas | Costuras, vegetación y contacto visual |
| Movimiento | Casillas transitables mediante pasos dirigidos | Coste y alcance del héroe |
| Visita | Un lugar con uno o varios accesos | Elegir la entrada conocida de menor coste |
| Abastecimiento | Tramos cardinales de camino con extremos compatibles | Comprobar si un carro puede llegar a la ciudad |

Coordenadas desde (0, 0) en la esquina superior izquierda. La columna crece hacia la derecha y la fila hacia abajo. Un recorrido se representa como una lista de coordenadas, con origen incluido a coste cero.

## Grafo de movimiento

Cada nodo es una casilla conocida y transitable. Se admiten hasta ocho vecinos. Una diagonal requiere que las dos casillas laterales sean conocidas y transitables. No se puede recortar una esquina entre dos obstáculos ni atravesar el costado de un puente. Entrar o salir de un puente exige respetar su eje cardinal.

Cuando un borde es infranqueable, se elimina ese paso en ambos sentidos. Una diagonal requiere los dos recorridos ortogonales de dos pasos libres de paredes y conexiones prohibidas.

Cada arista dirigida cuesta lo que indica la tabla de movimiento para su destino y dirección. Entrar en campo desde un camino cuesta 2 y volver por el mismo paso cuesta 1. El coste de la ruta es la suma de sus pasos.

## Algoritmo de selección

1. Ejecutar Dijkstra desde la posición del héroe sobre la vista del jugador. Ordenar la cola por coste acumulado, fila y columna, en ese orden. Sustituir un predecesor sólo si mejora el coste.
2. Para una casilla, usar su distancia mínima. Para un lugar, elegir entre sus accesos conocidos y alcanzables por coste, fila y columna. Un héroe ya en el acceso puede visitar por 0 PM.
3. Reconstruir la secuencia de pasos. Marcarla como estimada si un destino o lateral necesario es recordado. Distinguir estar fuera del presupuesto de no tener conexión conocida.
4. Si el coste supera los PM restantes, indicar el déficit y ofrecer la última casilla alcanzable del recorrido. Sólo se viaja hasta ella si el jugador la elige. Una ruta imposible no consume PM.

## Exploración de frontera

Un objetivo desconocido devuelve «Sin explorar» sin consultar el terreno real. El jugador puede seleccionar una frontera conocida y alcanzable desde la que el radio de visión abarque al menos una casilla desconocida. Al llegar se actualiza el mapa y termina la orden. El jugador elige el próximo destino con la nueva información.

## Ejecución paso a paso

Validar la orden y fijar la secuencia mostrada. Antes de cada paso comprobar destino, laterales, eje, PM y coste previsto. Los vecinos inmediatos están dentro del radio del héroe. Si el paso es inválido no se cobra ni se mueve al héroe.

Después de descontar el paso y mover, actualizar visión y descubrimientos, recoger recursos y resolver eventos de entrada. Si un evento cambia el mapa, refrescar la vista. Detenerse ante una interrupción explícita o un cambio observado que invalide el trayecto pendiente, su coste o el acceso elegido. Un cambio ajeno a la ruta no la desvía.

Conservar los pasos ya completados y sus efectos. Mostrar el motivo, el saldo y un nuevo cálculo sin redirigir automáticamente. Al llegar al acceso elegido, completar la visita solicitada y luego la captura si se confirmó esa acción y el sitio sigue neutral. Una parada forzada o un simple tránsito no cuenta como visita.

## Ejemplo de coste mínimo

En esta cuadrícula conocida de 5 por 2, toda la fila superior es camino. En la inferior el origen y la meta son camino y las tres posiciones intermedias son pantano.

| Fila | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| 0 | Camino | Camino | Camino | Camino | Camino |
| 1 | Origen | Pantano | Pantano | Pantano | Meta |

El recorrido recto cuesta 4 + 4 + 4 + 1 = 13 PM. El camino por la fila superior cuesta 6 PM. Con el desempate definido se eligen (0, 1), (1, 0), (2, 0), (3, 0) y (4, 1). Los dos pasos diagonales cuestan 2 cada uno. Con 5 PM falta 1 y la última casilla del plan que se puede pagar es (3, 0).

## Rutas de abastecimiento

Un carro sólo recorre caminos conocidos y conectados por lados cardinales recíprocos. Se confirma la ruta cuando existe una cadena de tramos observados entre los dos accesos. Si falta información se indica «Conexión sin confirmar». Se vuelve a evaluar ante observaciones nuevas. El escenario de introducción tiene infraestructura fija tras generar el mapa. Varias conexiones con un productor nunca multiplican su rendimiento.

## Conexiones de la costa

Para analizar un escenario naval se distinguen tres posiciones en el grafo. El centro del agua permite navegar, el punto de atraque pertenece a un único margen y el destino terrestre recibe al pasajero. Las conexiones se consultan según las [propiedades del terreno](propiedades.md).

| Desde | Hasta | Condición del enlace |
|---|---|---|
| Centro de agua | Centro de agua vecino por lado | Canal abierto, conexión habilitada, profundidad compatible y destino libre |
| Centro de agua | Punto del margen compartido | Se permite arrimar y reservar ese punto |
| Punto de atraque | Mismo punto | El barco arrimado confirma el amarre y cambia de estado |
| Punto de atraque | Centro de agua correspondiente | El barco puede retirarse y liberar el punto |
| Barco amarrado | Casilla terrestre del margen | Sólo se traslada al pasajero si puede desembarcar |

Un lado no amarrable elimina el enlace de aproximación. Se conserva la conexión entre centros navegables, incluso si el barco pasa entre dos costas inaccesibles. La esquina no proporciona un enlace. Desembarcar habilita el cálculo terrestre desde la casilla de llegada. El viaje inverso requeriría una orden de embarque propia. El análisis naval comprueba conectividad y permisos, sin asignar PM ni alterar las rutas de carros.
