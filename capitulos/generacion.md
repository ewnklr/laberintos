# Generación del mapa

La semilla de geografía determina el tablero, los accesos y el coste de las rutas. La semilla de apariencia sólo elige piezas compatibles y detalles sin colisión. Repetir ambas semillas y las versiones debe reproducir las mismas instancias. El plano resuelto se conserva con la partida.

## Tamaños de mapa

El escenario admite tres tamaños de mapa, **S** (pequeño), **M** (mediano) y **L** (grande). El tamaño determina la extensión del territorio en casillas. Quedan por definir las filas y columnas de cada formato.

Los tres conservan la [escala de exploración](arte.md). Cada casilla mide 32 × 32 px y el héroe conserva sus dimensiones. Para recorrer un mapa mayor se desplaza la cámara, sin zoom.

## Preparación del escenario

Definir primero las regiones y las reservas de movimiento. Las zonas aptas para pantanos y eventos se declaran antes de trazar vías. La posición definitiva se elige entre las casillas compatibles. No colocar un depósito obligatorio bajo una huella ni una carga dispersa sobre un acceso. Los elementos narrativos deben conservar su identificador aunque cambie el dibujo.

## Composición por zonas

La disposición de continentes, montañas y agua queda a cargo del futuro generador. La autoría de un escenario define restricciones y objetivos. Una imagen de referencia no impone una distribución ni coordenadas.

| Paso del asistente propuesto | Entrada | Resultado que se valida |
|---|---|---|
| 1. Escenario | Tamaño (S, M o L), semilla y objetivos | Reservas de inicio, destino y condiciones de victoria |
| 2. Zonas | Biomas permitidos, proporciones y vecindades | Regiones conectadas y transiciones válidas |
| 3. Geografía | Relieve, cuencas, temperatura y límites marinos | Cumbres, pasos, cauces y perfiles de costa |
| 4. Objetos | Familias permitidas, cantidad, separación y dependencias | Productores, cargas, eventos y vegetación compatibles |
| 5. Red | Lugares, reservas, puentes y corredores | Alcance a pie, conexiones de carros y exploración posible |
| 6. Apariencia | Semilla visual y catálogo | Variantes, sombras y costuras con la geometría ya validada |

Cada zona declara el terreno base, la cota relativa, la humedad, la temperatura, los vecinos admisibles, las familias permitidas y las cantidades mínimas y máximas. El orden de las zonas y su posición exacta son variables del escenario. Un asistente futuro podría fijar unas zonas y volver a sembrar el resto. No hay editor ni generación activa en el atlas.

## Restricciones de siembra

- Sembrar primero los objetos obligatorios y las conexiones. Elegir una casilla únicamente entre candidatos compatibles. Si no hay ninguno, reintentar la zona o rechazar el mapa, sin saltarse una condición obligatoria.
- Para una [mina](relieve.md) se prefiere roca compatible con un acceso libre. Si el escenario admite un pozo, también se puede reservar suelo firme en llano. Un molino requiere suelo firme y espacio para su huella. Las palmeras del desierto sólo se siembran cerca de agua dulce u oasis. Ninguna raíz cierra un acceso reservado.
- Trazar el agua desde la cuenca hasta su destino. Reservar los brazos de un delta antes de distribuir las islas. En un estuario reservar la salida ancha al mar. Una entrada de fiordo debe seguir conectada al mar entre flancos de relieve alto.
- Resolver los materiales de cada margen por separado y aplicar la congelación sólo en zonas compatibles. Comprobar continuidad de los pasos sobre hielo, de los puentes y de sus accesos. No activar lava ni volcanes.
- Un cambio de apariencia no desplaza un río, seca un paso ni altera el coste. Cambiar una zona vuelve a validar los contactos, caminos, instancias dependientes y objetivos afectados.

## Ejemplo acotado de receta terrestre

Las bandas, coordenadas y distancias de esta receta son datos de prueba para un único escenario sin litoral. Las plantillas con agua definen sus propios límites y relaciones. Las dimensiones y el orden cardinal siguientes no se trasladan al resto de los mapas.

La prueba usa 48 columnas y 32 filas. Este recorte queda sin asignar a un formato. El objetivo es repetir la geografía con la misma receta y versiones fijadas. El plano resuelto forma parte de la partida. Las nuevas recetas de equilibrio deberán versionar sus umbrales y pruebas.

1. Numerar los intentos de 0 a 15. Ordenar candidatos por fila y columna. Los sorteos geográficos usan peso uno por candidato salvo indicación expresa y claves de celda con fila y columna de dos dígitos. En el ámbito mundo, anteponer al anclaje el número de intento seguido de una barra. La salida está en (24,20), con sus cuatro vecinos reservados para tránsito.
2. Distribuir de oeste a este los núcleos de nieve, tundra, pradera y desierto en las bandas de columnas 2 a 7, 14 a 19, 26 a 31 y 38 a 43. Sortear una celda por banda en filas 8 a 23, usando núcleo seguido de barra y nombre del terreno. Asignar cada casilla al núcleo que minimiza la suma de los cuadrados de las diferencias de fila y columna. Para empates de proximidad preferir desierto, pradera, tundra y nieve, en ese orden. En la pasada simultánea de suavizado gana la frecuencia mayor entre los ocho vecinos sin contar la propia casilla. Ante empate conservar el terreno propio si es candidato, después aplicar el mismo orden. Omitir vecinos exteriores.
3. Usar índices térmicos desde 0 para desierto hasta 3 para nieve. Para un contacto de ocho vecinos con salto mayor que uno, sustituir la celda más fría por el índice del vecino más cálido incrementado en uno. Hacer pasadas simultáneas hasta estabilizar. Rechazar la distribución si desaparece alguna región. El primer mapa mixto usa tierra firme. Las lagunas y puentes pertenecen a recetas con agua declarada, como el recorte de estudio para lagunas.
4. Para la misión, reservar los accesos en zonas relativas a la salida. Ciudad al oeste a distancia Manhattan de 8 a 14, mina al norte de 10 a 16, molino al este de 10 a 16, torre al oeste de 5 a 9 y ruinas al este de 4 a 8. Cada dirección significa estar en ese semiplano estricto. Sortear en ese orden con clave lugar seguida de barra e identificador. Situar recinto centrado una fila sobre el acceso, creciendo hacia el norte, de 7 × 4 para la ciudad, 5 × 3 para el molino y 3 × 2 para el resto. Reservar también el acceso oeste de las ruinas, una columna a la izquierda de su fila inferior. Rechazar candidatos que salgan del mapa, se superpongan o bloqueen una reserva previa.
5. Trazar primero de la ciudad a la salida, luego desde la salida a la mina, molino y torre en ese orden. Trazar por coste mínimo usando sólo conexiones cardinales para carros. El coste de obra al entrar es 1 por vía existente, 2 por pradera, 3 por tundra o desierto, 4 por nieve y 6 por celda de puente si la receta admite agua. Prohibir huellas, cortes y giros sobre agua. Usar el mismo desempate de marcha. Exigir dos salidas cardinales distintas del inicio y llegada a las ruinas aunque sea por terreno abierto.
6. Reservar los recorridos antes de plantar. Fuera de las reservas, recorrer por fila y columna y sortear para cada celda libre con anclaje raíz/fila/columna. Usar pesos de presencia sobre 100 de 9 en pradera, 2 en tundra, 6 en nieve y 2 en desierto. Para pradera sortear pino, roble, abedul o roca con pesos 5, 3, 1 y 1. Para el resto usar árbol local o roca a partes iguales, excluyendo palmeras sin agua dulce u oasis a distancia Manhattan de dos o menos. Los grupos auxiliares de detalle siguen siendo transitables. Esta receta admite un árbol por posición elegida. Las masas más densas se reservan para las recetas de bosque.
7. Verificar que la ciudad, el molino y la mina se puedan visitar, que la producción y el retorno sean posibles y que exista una cadena de caminos apta para carros entre ciudad y molino. La expedición debe poder descubrirla por avances a fronteras conocidas. Mantener un camino libre desde el inicio y una alternativa de exploración. Si falla cualquiera de las condiciones, descartar el intento y avanzar al siguiente. Tras 16 intentos rechazados informar la causa.

## Bosque por casillas

1. Marcar la ocupación del bosque sobre el terreno compatible. Conservar libres los accesos, los claros y los corredores reservados. La zona se define antes de sortear las piezas.
2. Para cada casilla ocupada, sumar 1 por norte, 2 por este, 4 por sur y 8 por oeste si el vecino pertenece al bosque. El valor 0 indica un árbol aislado. El 15 indica interior. Los demás valores describen el borde o una unión. Una diagonal por sí sola no une dos grupos.
3. Componer la [familia de bosque](#inventario--bosque-denso) de arriba abajo. Variar las copas y las bases por coordenada y capa, evitando repetir frentes cercanos. Usar la versión `bosque.1`, el ámbito `apariencia` y el anclaje columna/fila/capa para el sorteo estable. Conservar la orientación y escala de cada pieza.
4. Verificar las rutas sobre las casillas ocupadas. Cambiar la semilla de apariencia conserva las rutas. En la [prueba del paso](#storyboard--bosque-huella), la única diferencia de ocupación entre las dos versiones es la casilla (11, 7).

## Sorteo estable de una pieza

Revisión de referencia para el caso bosque/alto. El texto es UTF-8 en forma NFC y la semilla se recorta en ambos extremos. Serializar un arreglo JSON sin espacios intermedios, en este orden, versión, semilla, ámbito y anclaje. Ejemplo exacto `["cruce.1","ALBA-001","apariencia","bosque/alto"]`.

1. Iniciar en 2166136261. Por cada byte aplicar XOR y multiplicar por 16777619 conservando los 32 bits bajos.
2. Al valor actual aplicar XOR con su desplazamiento lógico de 16 bits a la derecha. Multiplicar por 0x85ebca6b. Repetir con 13 bits y 0xc2b2ae35. Terminar con XOR de 16 bits. Todas las operaciones son sin signo y módulo 2 elevado a 32.
3. Ordenar las claves por unidades UTF-16, sin orden regional. Multiplicar el entero por la suma de pesos y dividir por 4294967296. Elegir el primer acumulado estrictamente mayor al resultado. Los pesos válidos son enteros positivos. Si falta una pieza obligatoria compatible se rechaza el conjunto. Un adorno sin opciones se omite.
4. Para ALBA-001 se obtiene 3623825699, en el tramo de 8 incluido a 10 excluido. Para ALBA-002 se obtiene 3388530554, en el tramo de 5 a 8. Los umbrales de pine-a, pine-b y pine-c son 5, 8 y 10. Cambiar el orden de los registros preserva las selecciones.

Para el mundo se usa el mismo sorteo con ámbito mundo, versión de receta y semilla de geografía. El anclaje identifica etapa, intento, conjunto y componente o celda. Para una costura usar los índices de ambas celdas en orden creciente, con índice igual a fila por ancho más columna. El sorteo se hace una sola vez por borde compartido. La versión de reglas y el catálogo se fijan junto con el mapa. Una modificación de pesos cambia la versión de apariencia.

## Plano acotado del cruce

Recorte de estudio, con suelo de pradera. Coordenadas desde cero, ancho 48, alto 32. Inicio (24,20). Cada rectángulo va de su esquina superior izquierda a la inferior derecha, ambas incluidas. Marcar primero las vías, después aplicar las huellas como bloqueo. En la intersección de dos huellas se bloquea una sola vez. Éste es un plano de navegación de prueba y carece de mina.

| Conjunto | Rectángulos | Accesos |
|---|---|---|
| ciudad | (0,0) a (12,10), (3,11) a (12,12) | (13,13) |
| molino | (37,4) a (44,9) | (40,10) |
| torre | (9,22) a (10,25) | (11,26) |
| ruinas | (33,15) a (37,18) | (32,17) y (35,19) |
| bosque | (18,0) a (33,6), (0,10) a (6,15), (18,8) a (22,10), (40,21) a (47,27), (28,26) a (33,31) | Ninguno |
| laguna | (16,28) a (21,31), (3,17) a (6,19) | Ninguno |

Los ejes de camino se recorren en el orden indicado.

- (13,13) → (14,15) → (18,17) → (21,18) → (24,20)
- (24,20) → (26,18) → (29,15) → (31,14) → (34,13) → (37,11) → (40,10)
- (24,20) → (27,21) → (32,23) → (36,25) → (40,28) → (45,30) → (47,31)
- (24,20) → (21,22) → (17,24) → (11,26)

Entre dos puntos usar tantos pasos como el mayor desplazamiento absoluto en uno de los ejes. Interpolar linealmente desde el paso cero hasta el último. Redondear cada coordenada al entero más cercano, con medios hacia arriba. Para mantener conexión cardinal marcar en la fila nueva tanto la columna anterior como la nueva. Cada contacto cardinal entre celdas de camino del recorte es un conector mutuo. La puerta de la ciudad en (13,13) pertenece al pie exterior de la escalinata, unida al recinto por su esquina (12,12). La torre extiende su umbral hasta (11,26). El recorte permite medir costes sin deducir la geometría de los colores.

## Resultados esperados del plano

Suponer el recorte completamente conocido. Es una prueba geométrica independiente del escenario inicial.

Malla de 48 por 32. Origen en la esquina superior izquierda, columnas hacia la derecha y filas hacia abajo, desde cero. El héroe sale de (24,20) con 24 puntos. La puerta de la ciudad en (13,13) cuesta 18 y la torre en (11,26) cuesta 19. El molino en (40,10) cuesta 26. Con dos puntos más se puede llegar.

Elegir las ruinas lleva al acceso oeste en (32,17) por 16. Al cerrar esa casilla se ofrece el sur en (35,19) por 21. Si ambos se cierran, el destino queda tachado. Un solo cofre pertenece a las ruinas. Llegar por el segundo lado después de abrirlo deja el mismo cofre vacío.

Bloquear la columna 30 entre las filas 12 y 17 inclusive eleva el viaje al molino a 34 y desconecta al carro. El trazado vuelve a su coste anterior al reabrir.

## Reserva de muelles

**Cada muelle necesita una franja de costa despejada.** La plataforma ocupa una casilla. Su reserva mide 3 × 3, centrada en la plataforma. La plantilla tiene cuatro orientaciones y se gira de a 90 grados. La [lámina de lectura](propiedades.md) muestra la orientación con el agua al norte.

| Izquierda | Centro | Derecha |
|---|---|---|
| Agua abierta | Agua abierta | Agua abierta |
| Tierra transitable | Muelle | Tierra transitable |
| Tierra transitable | Tierra transitable | Tierra transitable |

1. **Espacio.** Las nueve casillas deben estar dentro del mapa. Las reservas de dos muelles no pueden superponerse, ni siquiera en una esquina. Dos muelles en la misma fila o columna dejan al menos dos casillas libres entre ellos. Una punta entre dos canales queda descartada.
2. **Accesos.** Comprobar que la casilla de agua frente al muelle pertenece a la red navegable prevista y que la plataforma permite continuar hasta el destino terrestre. Reservar ambas rutas. Una laguna aislada o una playa encerrada pueden cumplir la plantilla y fallar esta prueba.
3. **Siembra.** Admitir camino, playa y decoración baja que conserve el paso y la visibilidad. Excluir obstáculos, hielo, rocas, edificios, cargas y otros destinos en la reserva. Verificar de nuevo las rutas y el área al terminar la siembra. Ninguna variante de apariencia puede tapar la plataforma o simular una segunda entrada.

En un escenario con navegación se indican las redes de agua y los destinos terrestres que se deben conectar. Si falta sitio, probar el siguiente candidato en el orden determinado por la semilla de geografía. Si se agotan, omitir el muelle opcional o regenerar la zona cuando sea obligatorio. Rechazar el mapa si sigue faltando una conexión obligatoria. Los escenarios terrestres pueden tener costas sin muelles.

## Restricciones por tipo de objeto

La misma comprobación se aplica al colocar a mano y al sembrar por zona. Cada tipo declara el suelo compatible, la huella, el espacio que debe quedar libre y las conexiones que necesita. La reserva se comprueba antes de aceptar el objeto y al completar el mapa.

| Tipo | Entorno que se protege | Motivo de rechazo |
|---|---|---|
| Muelle | La reserva de 3 × 3 y sus dos rutas | Otra reserva de muelle se superpone o una salida queda aislada |
| Puente | Tablero y accesos en las dos orillas | Un extremo termina en roca o queda sin conexión terrestre |
| Mina o molino | Huella, entrada y camino de abastecimiento si se exige | Una carga o una raíz cierra el único acceso |
| Paso de montaña | Corredor entre las dos zonas previstas | Un bloque de roca interrumpe el paso |
| Recurso disperso | Casilla de recogida alcanzable | Ocupa una entrada reservada o queda encerrado por obstáculos |

Una vía puede atravesar una reserva compatible. Una reserva mantiene el espacio utilizable y no aumenta la huella del objeto. La plantilla de 3 × 3 es propia del muelle.
