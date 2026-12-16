# Referencias visuales

Las láminas muestran materiales, proporciones y relaciones entre piezas. Los recortes individuales, sus máscaras y los ciclos de marcha requieren producción independiente.

## Influencias y cámara

La estrategia de aventuras por turnos de fines de los noventa inspira la lectura de destinos a distancia y la decisión de desviarse antes de cerrar el día. Las miniaturas pintadas guían la proporción entre edificios, árboles y personajes. La ilustración botánica orienta la comparación de especies.

Cámara ortográfica elevada 45°, norte arriba, sin horizonte. Luz cálida desde arriba a la izquierda, sombra corta hacia la derecha y abajo. A escala de trabajo una casilla equivale a 32 unidades. La ventana de referencia de 1536 × 1024 abarca 48 × 32 casillas.

## Escala y apoyo del héroe

![Escala ambiental y estudio de posturas](../arte/jinete.png)

### La escala del mapa

A 100 %, una unidad equivale a un píxel de la ilustración. El caballo con jinete ocupa de 60 a 68 unidades de alto, de 88 a 96 con pendón. Apoyo entre los cascos, sombra de contacto de 24 por 9 y proyección suave hacia el sudeste. La cara se sugiere con una mancha. El retrato detallado se reserva al panel.

### Igualar la pincelada

El retrato del héroe admite más detalle que su representación en el mapa. Pintar el cuerpo a la escala del mundo, con grupos de luz de 2 a 4 unidades, como la corteza y las piedras vecinas. Preparar al mismo tiempo las escalas de 50, 100 y 200 % de todos los planos. Evitar afilar sólo al héroe o invertir la dirección de la luz al girar.

### Prueba junto a la puerta

En dos praderas distintas, fijar cámara, suelo, árbol y arco. Comparar quieto y al paso. Rechazar contorno blanco, sombras dobles, riendas más nítidas que una rama, cascos que patinan o capa invisible sobre la copa. Corregir primero escala, apoyo y valores de luz. Las poses son estudios, faltan los fotogramas finales.

## Piezas de la ciudad

![Ciudad y ocho familias de piezas](../arte/despiece.png)

### El conjunto manda

La ciudad reúne muralla, arco, escalinata, torres, cubiertas, casa, toldo y pendón. Un umbral la une al camino. Cada módulo tiene un punto de apoyo y encastres con nombre. La torre oeste y su gemela comparten tipo, cada una tiene su propio anclaje. La sombra del conjunto se calcula una sola vez.

### Piezas obligatorias

Fijar antes el recinto, el vano practicable y un acceso exterior. Puerta de al menos 76 unidades de alto y 44 de ancho. Las torres de F01 superan los árboles próximos. Cambiar tejas, remiendos y bultos dentro de la envolvente. Para cambiar la silueta principal se elige la receta de otra facción.

### Prueba de montaje

Armar dos versiones con igual entrada y distinta cubierta. Al tocar el techo se selecciona la ciudad. Al tocar el hueco del arco se ofrece el acceso. Un travesaño por delante del caballo admite oclusión parcial. La puerta, el jinete y la escalera deben seguir leyéndose a media escala.

## Lugares e interacciones

![Molino, mina, torre, ruinas y dos estados de una posta opcional.](../arte/lugares.png)

El molino se anuncia por el aspa y el trigal, la mina por el hueco de roca y el carro, la torre por su coronamiento solitario. En las ruinas se distinguen fustes rotos y dos claros de entrada. Al seleccionar un conjunto se ilumina el umbral elegido. Un desvío que pasa por delante no cobra la visita.

Un lugar neutral carece de bandera de propiedad. Capturarlo añade la insignia del jugador. La carga recogida desaparece y el cofre queda abierto al cobrar. La actividad de un productor se identifica por separado del estado de su premio inicial.

## Interfaz de exploración

![Referencia del mapa, barra de recursos y panel del héroe. La composición muestra el terreno completo para estudiar la ilustración.](../arte/interfaz.png)

Arriba se muestran cinco iconos con saldo y producción prevista. Al costado, retrato, facción, día, PM, minimapa, Ciudad y Terminar turno. La ficha de destino indica coste, PM restantes al llegar y acciones conocidas.

Seleccionar revela herraduras llenas hasta agotar puntos y huecas a partir de ahí. Un anillo abierto marca el destino y una cruz indica bloqueo. Alcance dibuja pequeñas muescas en el contorno transitable. Viajar exige el coste completo. Para acortar, elegir la última marca llena. Al avanzar se borran las pisadas recorridas y al llegar se retiran las demás.

Las marcas estimadas incluyen un signo de interrogación. La cobertura opaca de zonas desconocidas oculta incluso las siluetas de las piezas. La lista y el minimapa respetan la visión. El teclado permite elegir, confirmar y cancelar. En anchos inferiores a 760 píxeles se usa un panel plegable con controles de 44 píxeles.

## Animación del desplazamiento

Ocho direcciones pintadas, cada una con una postura quieta y seis fases de trote. Son 56 poses por montura, con capa y pendón registrados al mismo apoyo. Dos apoyos diagonales alternos, transferencia de peso y suspensión breve. Una zancada completa cubre dos casillas rectas. Avanzar una en 125 ms y una diagonal en 177 ms. Interpolar por distancia y terminar en reposo en la última dirección.

La visita y la bandera de captura duran hasta 240 ms, la actualización de cifras 180 ms y el cierre del día 320 ms. En movimiento reducido se muestra el resultado final sin transición. El estado se resuelve paso a paso antes de visualizar los efectos. Omitir la animación conserva los ingresos y los bloqueos. La vegetación, las aspas y el agua quedan estáticas en esta fase.

## Lectura de la costa

En la [lámina de amarre](propiedades.md), los postes y el extremo del muelle indican dónde cabe el barco. La abertura del sendero muestra por dónde saldría el pasajero. La pared del este mantiene un perfil continuo, sin escalón ni plataforma. Conservar esos rasgos al reducir la imagen al tamaño de juego.

| Estado observado al consultar el lado | Señal sobre el margen | Texto de la acción |
|---|---|---|
| Costa no amarrable | Ancla tachada alineada con ese lado | No se puede arrimar |
| Atraque libre y compatible | Ancla abierta | Arrimar |
| Barco propio arrimado | Cabo hacia el poste | Amarrar o retirarse |
| Barco propio amarrado, salida libre y pasajero a bordo | Cabo tenso y huellas hacia tierra | Desembarcar |
| Salida bloqueada | Huellas tachadas sin tachar el ancla | Desembarco bloqueado |
| Punto ocupado por otro barco | Silueta en el punto | Punto ocupado |
| Última observación | Signo de interrogación y día | Acceso estimado |

Los símbolos aparecen al consultar el margen y llevan texto accesible con orientación y motivo. Un cambio de color por sí solo es insuficiente. El amarre se señala en el lado, sin cubrir el centro del canal ni extender la marca al lado vecino. La profundidad insuficiente y el hielo se explican en la acción afectada. No se dibujan indicadores de un margen sin descubrir.
