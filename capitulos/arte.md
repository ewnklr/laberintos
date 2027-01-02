# Referencias visuales

El mapa de exploración tiene **escala fija, sin zoom**. La lámina acotada de este capítulo reúne las medidas de producción. Las demás ilustraciones son estudios de materiales, luz y composición.

## Influencias y cámara

La estrategia de aventuras por turnos de fines de los noventa inspira la lectura de destinos a distancia y la decisión de desviarse antes de cerrar el día. Las miniaturas pintadas guían la proporción entre edificios, árboles y personajes. La ilustración botánica orienta la comparación de especies.

La luz cálida llega desde abajo a la derecha de la pantalla. El sol está por encima del terreno y del lado del observador. Las sombras se proyectan hacia arriba a la izquierda y se oscurecen en el apoyo. Esta referencia se mantiene al girar la cámara. En los estudios anteriores puede variar la dirección de luz.

El terreno se ve desde arriba, con el norte arriba y casillas de 32 × 32 px. Las 67 piezas del mapa de referencia usan proyección ortográfica local a 35° sobre la horizontal. La altura de la cámara se reconoce en los tejados, las copas y las caras superiores de los objetos. La distancia entre casillas se conserva en ambos ejes. El área útil de referencia de 1536 × 1024 px, descontados los paneles, abarca 48 × 32 casillas.

La vista a 22° permite comparar el relieve sobre el mismo terreno. Al alternar entre ambas elevaciones, la raíz del árbol, el primer escalón y los extremos del puente conservan su posición. La lámina de escala a 45° queda como estudio de proporciones. El laboratorio también conserva las pruebas de proyección global del terreno a 22° y 30°.

### Proyección de la posta y la ciudad

**La variante B es la referencia de producción para ambos edificios.** Las aristas paralelas del modelo se mantienen paralelas en pantalla. Dos elementos de igual tamaño y orientación se ven del mismo tamaño a cualquier profundidad. La variante A se conserva para comparar el acabado de los materiales.

- **Posta.** La cumbrera y los dos aleros siguen la misma dirección. El carro y los cajones dejan visible la entrada.
- **Ciudad.** Los torreones del mismo tipo conservan su diámetro. La torre de homenaje se distingue por sus propias dimensiones. El primer escalón queda anclado al camino.

La lámina B de la ciudad muestra el modelo a 30°. Para colocar la ciudad en el mapa se proyectan el edificio y su sombra a 35°, igual que en la posta. El punto de apoyo permanece fijo.

## La escala del mapa

**Escala fija 1:1, sin zoom.** Una unidad de mapa ocupa un píxel del archivo final y un píxel CSS en el mapa. Los archivos se entregan a 96 PPI. Toda composición que muestre al héroe en exploración usa la misma escala, desde la primera prueba sobre terreno hasta la captura con interfaz.

![Una casilla mide 32 × 32 px. Los puntos marcan el apoyo. Si falta ancho, desplazá la lámina horizontalmente.](../web/escala.svg)

| Medida de producción | Valor fijo | Cómo comprobarla |
|---|---|---|
| Casilla | 32 × 32 px | Medir entre dos líneas consecutivas de la cuadrícula |
| Héroe montado | 64 px | Desde el apoyo entre los cascos hasta la coronilla, dos casillas |
| Héroe con pendón | 96 px | Desde el mismo apoyo hasta la punta del asta, tres casillas |
| Sombra de contacto | 24 × 9 px | Centrada bajo los cascos. La sombra proyectada va en otra capa |
| Apoyo en reposo | (16, 16) px | Desde la esquina superior izquierda de su casilla |
| Densidad del archivo ráster | 96 PPI en ambos ejes | Comprobar los metadatos y el tamaño en píxeles por separado |

Las cotas del héroe se miden antes de cualquier oclusión. El margen transparente del archivo queda fuera de la medición. La silueta puede cubrir varias casillas y el héroe ocupa una sola. La [plantilla del inventario](inventario.md) fija el lienzo de 128 × 128 px y el apoyo en (64, 112). El esquema compara tamaños. El roble de 128 px es un ejemplar de referencia dentro de la familia de [terrenos y vegetación](terreno.md).

### Archivos y pantalla

Fijar **96 píxeles por pulgada (PPI)** en los dos ejes de cada entrega ráster del mapa. En PNG corresponde a 3780 píxeles por metro en cada eje, redondeados al entero más próximo. Cambiar sólo ese dato de densidad conserva el número de píxeles de la imagen. El tamaño en pantalla se fija con la correspondencia 1:1 y puede medir distintos centímetros en diferentes monitores.

La cámara se desplaza sin variar la escala. Cuando cambia el espacio disponible, aparecen o se recortan casillas en los bordes. Con 960 × 640 px útiles entran 30 × 20 casillas completas si el origen coincide con la cuadrícula. Un panel que ocupe 320 px de ese ancho deja visibles 20 × 20. El terreno, las construcciones, los actores, las sombras, las señales de ruta y la niebla mantienen su registro.

En las [cuatro láminas del muelle](#laminas--costa-pradera), **Medidas** superpone la cuadrícula y las cotas sobre una ventana de 736 × 480 px. Al cambiar de terreno se conserva el encuadre. El fondo pintado es una referencia de composición. El jinete, el barco y el muelle se superponen como piezas independientes, siempre en las mismas coordenadas.

## Alcance por vista

| Vista | Criterio de producción |
|---|---|
| Exploración | Escala fija en todos los biomas, facciones, direcciones y fotogramas. Incluye el exterior del castillo o refugio colocado sobre el mapa |
| Castillo o refugio | Vista propia pendiente de definición, incluida su escala |
| Batalla | Vista propia pendiente de definición, incluida su escala |

El retrato del panel y los símbolos del minimapa son piezas de interfaz con dibujo propio. La ampliación del lector permite examinar bocetos y hacer anotaciones. Los ajustes de accesibilidad del navegador siguen disponibles.

## Escala y apoyo del héroe

![Estudio de posturas y pincelada. Para medir al jinete se usa la lámina acotada.](../arte/jinete.png)

### Igualar la pincelada

El retrato del héroe admite más detalle que su representación en el mapa. La cara del jinete se sugiere con una mancha. Pintar el cuerpo a la escala del mundo, con grupos de luz de 2 a 4 unidades, como la corteza y las piedras vecinas. Producir una sola versión a tamaño final de cada pieza, con una única densidad de detalle para todas las capas. Evitar afilar sólo al héroe o invertir la dirección de la luz al girar.

### Prueba junto a la puerta

En dos praderas distintas, fijar cámara, suelo, árbol y arco. Comparar quieto y al paso. Rechazar contorno blanco, sombras dobles, riendas más nítidas que una rama, cascos que patinan o capa invisible sobre la copa. Corregir primero escala, apoyo y valores de luz. Comprobar las ocho direcciones con las mismas guías de altura. Las poses ilustradas son estudios previos a los fotogramas finales.

## Piezas de la ciudad

![Ciudad y ocho familias de piezas](../arte/despiece.png)

### El conjunto manda

La ciudad reúne muralla, arco, escalinata, torres, cubiertas, casa, toldo y pendón. Un umbral la une al camino. Cada módulo tiene un punto de apoyo y encastres con nombre. La torre oeste y su gemela comparten tipo, cada una tiene su propio anclaje. La sombra del conjunto se calcula una sola vez.

### Piezas obligatorias

Fijar antes el recinto, el vano practicable y un acceso exterior. Puerta de al menos 76 unidades de alto y 44 de ancho. Las torres de F01 superan los árboles próximos. Cambiar tejas, remiendos y bultos dentro de la envolvente. Para cambiar la silueta principal se elige la receta de otra facción.

### Prueba de montaje

Armar dos versiones con igual entrada y distinta cubierta. Al tocar el techo se selecciona la ciudad. Al tocar el hueco del arco se ofrece el acceso. Un travesaño por delante del caballo admite oclusión parcial. El vano mínimo de 76 px supera en 12 px la altura del jinete y queda 20 px por debajo de la punta del pendón. Al atravesarlo, el arco puede tapar parte del asta. Conservar el tamaño del héroe y el apoyo de sus cascos.

## Lugares e interacciones

![Molino, mina, torre, ruinas y dos estados de una posta opcional.](../arte/lugares.png)

El molino se anuncia por el aspa y el trigal, la mina por el carro junto a la bocamina o al torno, la torre por su coronamiento solitario. En las ruinas se distinguen fustes rotos y dos claros de entrada. Al seleccionar un conjunto se ilumina el umbral elegido. Un desvío que pasa por delante no cobra la visita.

Un lugar neutral carece de bandera de propiedad. Capturarlo añade la insignia del jugador. La carga recogida desaparece y el cofre queda abierto al cobrar. La actividad de un productor se identifica por separado del estado de su premio inicial.

## Interfaz de exploración

![Referencia del mapa, barra de recursos y panel del héroe. La composición muestra el terreno completo para estudiar la ilustración.](../arte/interfaz.png)

Arriba se muestran cinco iconos con saldo y producción prevista. Al costado, retrato, facción, día, PM, minimapa, Ciudad y Terminar turno. La [consulta del mapa](consulta.md) ofrece el mismo símbolo y verbo con puntero, toque y teclado. La ficha separa el coste de llegar del de actuar, e indica el saldo previsto o los PM que faltan.

Seleccionar revela herraduras llenas hasta agotar puntos y huecas a partir de ahí. Un anillo abierto marca el destino y una cruz indica bloqueo. Alcance dibuja pequeñas muescas en el contorno transitable. Viajar exige el coste completo. Para acortar, elegir la última marca llena. Al avanzar se borran las pisadas recorridas y al llegar se retiran las demás.

Las marcas estimadas incluyen un signo de interrogación. La cobertura opaca de zonas desconocidas oculta incluso las siluetas de las piezas. La lista y el minimapa respetan la visión. El teclado permite elegir, confirmar y cancelar. En anchos inferiores a 760 píxeles se usa un panel plegable con controles de 44 píxeles.

### Trazar ruta

En el [estudio de interfaz](#storyboard--ruta-v2) se ve una consulta de movimiento en el día 3. El panel reserva una franja a la derecha para el retrato y el coste. El paño oscuro separa los números del paisaje. La barra de madera muestra los saldos del cierre anterior y la producción prevista. Esta vista parcial se concentra en la consulta.

El jinete parte de (10, 9) con 5 PM. Entra en (11, 10), (12, 11) y (12, 12) por camino. Los pasos cuestan 2, 2 y 1 PM. Las tres herraduras son de latón. Las dos marcas huecas, en (11, 13) y (11, 14), indican los 3 PM que faltan. Un anillo abierto señala el destino. El trazado completo cuesta 8 PM. La consulta conserva los 5 PM hasta que se elige un tramo alcanzable y se confirma el viaje.

## Animación del desplazamiento

Ocho direcciones pintadas, cada una con una postura quieta y seis fases de trote. Son 56 poses por montura, con capa y pendón registrados al mismo apoyo. Dos apoyos diagonales alternos, transferencia de peso y suspensión breve. Cada fotograma conserva el mismo lienzo y las cotas de 64 y 96 px respecto del apoyo local. Durante el trote se desplaza el conjunto, sin ajustar cada silueta a su caja de píxeles visibles. Una zancada completa cubre dos casillas rectas. Avanzar una en 125 ms y una diagonal en 177 ms. Interpolar por distancia y terminar en reposo en la última dirección.

La visita y la bandera de captura duran hasta 240 ms, la actualización de cifras 180 ms y el cierre del día 320 ms. En movimiento reducido se muestra el resultado final sin transición. El estado se resuelve paso a paso antes de visualizar los efectos. Omitir la animación conserva los ingresos y los bloqueos. La vegetación, las aspas y el agua quedan estáticas en esta fase.

## Lectura de la costa

El [ejercicio de navegación](propiedades.md) muestra las señales principales a 32 × 32 px por casilla. El jugador debe reconocer los destinos sin seleccionar, abrir una ficha o pasar el cursor. En la ilustración de referencia el muelle, la playa y la pared son casillas distintas.

| Señal permanente | Qué anticipa | Acción o estado |
|---|---|---|
| Roca con picos o playa sin tablones | Costa no amarrable | Se puede pasar por el agua vecina |
| Plataforma de tablones, postes y ancla sin barco | Muelle libre | Elegir el muelle para amarrar |
| Ondas continuas sin obstáculos | Agua navegable | Elegir el agua para navegar |
| Barco junto al muelle y cabo sujeto al poste | Amarre en uso | El dueño puede zarpar o desembarcar si hay salida |
| Figura en la salida | Muelle ocupado en tierra | Se puede amarrar, el pasajero debe esperar |
| Placas angulosas con grietas | Agua helada | Impide navegar. Sólo las marcas de paso habilitan el cruce terrestre |
| Sombreado y signo de interrogación | Última observación | Ruta estimada |

En el mapa se distinguen **el ancla y el cabo sujeto** por su silueta. El ancla sigue visible si hay una figura sobre la salida. Si el barco queda oculto por la niebla se conserva sólo la señal de ocupación conocida del muelle. Los textos accesibles nombran casilla, acción y motivo de bloqueo.

La misma regla se aplica fuera del litoral. El camino muestra dos roderas, el puente un tablero continuo, la mina una abertura con un umbral despejado y el paso de montaña un hueco entre siluetas de roca. Al reducir la saturación deben seguir siendo distinguibles. Una copa, bandera o sombra que tape la señal principal requiere corregir el montaje.
