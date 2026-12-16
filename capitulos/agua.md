# Agua y litoral

El cuerpo de agua, la forma geográfica y el estado de la superficie se definen por separado. Cada tramo de costa toma sus materiales de la tierra que toca. Un mismo lago puede tener más de un tipo de orilla.

![Costas de pradera y tundra arriba. Borde con hielo y costa de desierto abajo.](../arte/costas.png)

## Compatibilidad por margen

| Tierra adyacente | Borde principal | Detalles opcionales | Restricciones |
|---|---|---|---|
| Pradera | Barro, grava y pasto degradado | Juncos, cantos, vegetación baja | Nenúfares sólo en agua dulce tranquila |
| Tundra | Turba, piedra oscura, grava | Líquenes y matas bajas | Hielo sólo si se declara el estado frío |
| Nieve | Roca expuesta o nieve acumulada | Placas de hielo y escarcha | La nieve de la orilla no congela automáticamente el agua |
| Desierto | Playa arenosa, grava o cornisa de arenisca | Sal, cantos secos y dunas bajas | Palmeras sólo junto a agua dulce u oasis compatible |

La pendiente decide si corresponde playa, orilla baja o acantilado. La proximidad del mar no basta para crear un oasis. En una costa de desierto puede haber una playa de arena y, a pocas casillas, un frente vertical de arenisca.

## Cuerpos de agua y accidentes geográficos

![Arriba, fiordo y delta. Abajo, estuario y lago de montaña.](../arte/hidrografia.png)

| Forma | Estructura que debe generar el mapa | Combinaciones compatibles |
|---|---|---|
| Mar | Masa conectada con un límite marino del escenario | Costa baja, acantilado, isla, bahía |
| Lago o laguna | Cuenca interior cerrada al mar en superficie | Ribera de varias zonas, isla, río afluente |
| Río | Curso continuo con sentido de flujo y destino | Afluente, meandro, puente y desembocadura |
| Bahía | Entrada ancha de mar con costa envolvente | Playas, promontorios e islas |
| Fiordo | Entrada marina alargada y profunda entre laderas abruptas | Relieve montañoso de origen glaciar, agua abierta o parcialmente helada |
| Delta | Curso que se divide en varios brazos antes de llegar al agua receptora | Tierras bajas, bancos de sedimentos e islas |
| Estuario | Desembocadura abierta al mar con transición entre agua dulce y salada | Canal ensanchado, orillas bajas y marismas |

Las plantillas de delta y estuario representan dos perfiles diferenciables a escala de juego. Una desembocadura real puede combinar rasgos de ambos. Un estrecho valle junto a un lago sin salida al mar se etiqueta como costa escarpada. Para identificar un fiordo se exige una entrada marina y el perfil de relieve correspondiente.

## Agua congelada y cruces

| Estado de la casilla | Héroe | Carro | Representación |
|---|---|---|---|
| Agua abierta | No cruza | No cruza | Agua con orilla húmeda |
| Hielo parcial | No cruza | No cruza | Placas separadas y agua visible |
| Hielo continuo sin paso autorizado | No cruza | No cruza | Capa continua sin señal de paso |
| Paso sobre hielo habilitado | 4 PM recto y 5 en diagonal legal | No cruza | Superficie compacta y marcas de paso |
| Puente habilitado | 1 PM axial | Sólo si enlaza dos extremos de camino | Tablero, estribos y dos bocas |

El hielo describe el estado del agua. Para cruzarlo se necesita un paso explícito con continuidad entre orillas. El hielo visual carece de efecto mecánico por sí solo. En esta etapa el estado se fija al generar el escenario. Los [permisos de aproximación y amarre](propiedades.md) se especifican por margen. La navegación jugable, los deshielos diarios y la rotura dinámica del hielo quedan fuera de esta edición.

## Unión entre dos márgenes

Cada lado compartido entre tierra y agua tiene un único perfil de costa. Se combinan suelo de la margen, pendiente, tipo de agua, estado y orientación. El par ordenado de coordenadas y la semilla de apariencia fijan el dibujo. Sólo una pieza compone la costura. La superficie de agua conserva su continuidad al cambiar el suelo vecino.

En un río entre pradera y desierto, el lado oeste puede llevar juncos y el este arena. Dentro de la curva se reserva una margen de sedimento y el lado escarpado admite roca. Nunca se siembra una planta en el tablero del puente ni se extiende la arena al centro del canal para permitir el cruce.

## Extensión futura

Un volcán sería una forma de relieve con cráter y laderas. La lava sería una superficie de peligro distinta del agua, con bordes propios de roca enfriada. Ambos se reservan como tipos inactivos. No se generan en el escenario inicial ni heredan congelación, riberas o puentes de agua.

## Acceso desde el agua

La forma geográfica orienta la siembra de [márgenes amarrables](propiedades.md). En un fiordo, un rellano puede servir de atraque entre dos paredes inaccesibles. En el desierto dos playas de arena idéntica pueden diferir por un banco sumergido. En un delta se comprueba cada brazo hasta su desembocadura. En un estuario, que el canal sea profundo permite pasar por él, aunque ambas orillas sean demasiado someras para cierto barco.

Una costa no amarrable carece de punto de contacto, incluso para un bote de poco calado. La casilla de agua que tiene delante conserva las condiciones de navegación que le correspondan. Una ribera amarrable junto al hielo puede quedar inutilizable sin perder su clasificación.
