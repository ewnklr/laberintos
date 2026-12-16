# Propiedades del terreno

**El amarre se define por lado.** Una misma casilla puede tener costa amarrable al norte y costa no amarrable al este. Frente al acantilado un barco puede navegar por el canal, pero tiene prohibido arrimarse a la pared, amarrar o desembarcar.

![Al norte, un muelle con salida al sendero. Al este, un acantilado sin punto de atraque.](../arte/amarre.png)

## Una casilla con dos costas

En este ejemplo de diseño el norte queda arriba. La tierra está en (8, 5). Cada lado se identifica desde tierra hacia el agua. La ilustración de costa es un estudio del entorno. Las coordenadas corresponden al esquema lógico.

| Contacto | Agua vecina | Propiedad del lado | Resultado para un bote de poco calado |
|---|---|---|---|
| Norte | (8, 4) | Amarrable, con salida a tierra | Puede arrimarse al muelle libre, amarrar y bajar a (8, 5) si está libre |
| Este | (9, 5) | No amarrable | Puede navegar por (9, 5). No hay aproximación a la pared |
| Noreste | (9, 4) | Sólo comparten una esquina | No hay margen ni transferencia en diagonal |

Si otro barco ocupa el muelle, el lado norte conserva su propiedad. Si un héroe ocupa la salida terrestre, el bote todavía puede amarrar. En ese caso el pasajero debe esperar a que se libere la salida para bajar.

## Qué se declara en el mapa

La pregunta operativa es **qué puede hacer este actor, en este lugar, desde este lado y en este momento**. «Obstáculo» describe el resultado de una consulta de paso. Para resolver las demás acciones se conservan las siguientes dimensiones.

| Ámbito | Datos | Para qué se consultan |
|---|---|---|
| Zona | Bioma, humedad, temperatura y cota relativa | Elegir suelos, relieves, vegetación y materiales compatibles |
| Casilla | Medio, terreno base, cobertura, relieve, estado del agua y profundidad cuando corresponda | Sostener al actor, calcular el coste de entrada, excavar o admitir una huella |
| Lado compartido | Vecinos, orientación, pendiente, paso por modo de viaje y conectores | Impedir el cruce de una pared, enlazar un camino o acceder a una orilla |
| Objeto del mapa | Huella, apoyos, accesos y acciones | Bloquear el volumen de una mina y permitir la visita por su entrada |
| Actor | Medio de desplazamiento, calado si navega, equipo y presupuesto aplicable | Distinguir al héroe, al carro y a cada clase de barco |
| Estado de partida | Ocupación, reserva, cierre, uso previo y control de lugares | Distinguir un acceso ocupado de uno inexistente |
| Vista del jugador | Última observación y día, por casilla y conexión | Ofrecer sólo acciones conocidas e identificar las estimaciones |

El control de una mina pertenece al lugar. No cambia el terreno circundante. La silueta que tapa un camino, la huella que lo bloquea y la visibilidad estratégica se consultan por separado.

## Permisos por acción

| Situación | Movimiento del héroe | Otras acciones o restricciones |
|---|---|---|
| Pradera despejada | 2 PM en recta | Admite excavación si cumple los requisitos de pala, saldo y uso |
| Camino en pradera | 1 PM en recta | Admite carro sólo entre conectores recíprocos. Impide excavar |
| Pantano transitable | 4 PM en recta | Impide excavar. Una vía de tablones habilitada cambia el coste |
| Ladera con pared al este | Entrada por los lados habilitados | La pared bloquea el cruce de ese lado en ambos sentidos |
| Mina en la ladera | Su huella impide entrar | Se puede visitar desde un acceso habilitado sin pisar el edificio |
| Agua abierta sin puente | Sin paso terrestre | Puede admitir navegación. El acceso a tierra depende de cada margen |
| Paso habilitado sobre hielo | 4 PM en recta | Impide navegar y pasar con carro |

Primero se comprueban el medio, la conexión, la huella y la ocupación para la acción pedida. Sólo a un paso legal se le asigna su [coste de movimiento](movimiento.md). La falta de PM limita el alcance de hoy. La [excavación](eventos.md) y la visita tienen requisitos propios.

## Ficha de un margen

Por cada par cardinal tierra–agua se guarda una sola ficha, compartida al consultar desde ambos lados. La clave es **(casilla terrestre, lado cardinal)**. El agua vecina se deduce de la clave. En la punta de tierra del ejemplo hay dos fichas, una por cada lado.

| Campo | Valores de diseño | Restricción |
|---|---|---|
| Perfil físico | Pendiente, material y forma local | La pared vertical excluye el atraque. Una playa baja puede admitirlo |
| Amarrable | Sí o no | El valor «no» prohíbe incluso arrimar. Una ficha incompleta se rechaza al validar el mapa |
| Punto de atraque | Ninguno o uno | Existe exactamente uno por margen amarrable. Admite un barco por vez |
| Profundidad de aproximación | Somera o profunda | Se declara en el punto. Puede ser menor que la del canal contiguo |
| Salida a tierra | Sin salida o acceso a la casilla terrestre del margen | Sólo puede existir con punto de atraque. Debe ser transitable para el pasajero |
| Estado del punto | Libre, reservado o ocupado | Una reserva o una ocupación identifica al barco. El cierre de entrada se registra por separado |

La profundidad del canal pertenece a la casilla de agua. Como propuesta, un barco de poco calado admite agua somera o profunda y uno de gran calado exige agua profunda en cada tramo. El hielo parcial y el continuo excluyen la navegación en la casilla afectada. Una vía peatonal sobre hielo conserva esa restricción.

## De la navegación al desembarco

| Acción | Condición previa | Resultado |
|---|---|---|
| Navegar | Hay conexión entre centros de agua abierta, profundidad suficiente y destino libre | Se ocupa el centro de destino. Pasar junto a la costa no reserva ningún punto |
| Arrimar | Desde el centro navegable contiguo, margen amarrable, profundidad suficiente y punto libre con entrada abierta | El barco deja el centro y reserva el punto al entrar en contacto |
| Amarrar | El mismo barco está arrimado y conserva su reserva | El punto queda ocupado por ese barco |
| Desembarcar | Barco amarrado con pasajero, salida habilitada y casilla terrestre transitable y libre | El pasajero pasa a tierra. El barco sigue amarrado |
| Retirarse | Barco arrimado o amarrado, centro contiguo navegable y libre | En una sola operación el barco vuelve al centro y libera el punto |

Al confirmar cada maniobra se vuelven a comprobar sus condiciones. La posición, las amarras y la reserva cambian juntas o se conservan sin cambios. Un cierre de entrada impide iniciar otra aproximación. Respeta la reserva ya concedida y permite retirarse. Dos barcos que solicitan el mismo punto se resuelven en el orden de confirmación de sus órdenes.

**Centro ocupado durante la retirada.** Si otro barco ocupa el centro, el que está en el punto no puede retirarse. Conserva la reserva si está arrimado o las amarras si está amarrado. Puede terminar el amarre o desembarcar si cumple los demás requisitos. El siguiente paso terrestre se comprueba desde la casilla de llegada. Desembarcar no garantiza una ruta al objetivo.

Para las maniobras de costa se propone que el barco propio observe el margen incluso después de que el pasajero se aleje. Se aplica la regla de [visibilidad del margen](vision.md).

## Casos de acceso

Cada fila parte de un barco en el canal abierto contiguo y un pasajero a bordo. Salvo la restricción de cada fila, el punto y la salida están libres y son compatibles. Las columnas indican hasta dónde podría llegar siguiendo la secuencia completa sin cambios externos. «Sí» en desembarco requiere haber amarrado antes.

| Situación | Arrimar | Amarrar | Desembarcar |
|---|---|---|---|
| Costa no amarrable | No | No | No |
| Margen compatible, punto libre y salida libre | Sí | Sí | Sí |
| Margen compatible sin salida a tierra | Sí | Sí | No |
| Salida terrestre ocupada | Sí | Sí | No |
| Punto reservado por otro barco | No | No | No |
| Punto ocupado por otro barco | No | No | No |
| Entrada cerrada | No | No | No |
| Canal profundo, punto somero y gran calado | No | No | No |

El atlas especifica estas condiciones para el [trazado de rutas](rutas.md) y la [generación de escenarios](generacion.md). La navegación jugable, los costes navales y las órdenes de embarque quedan pendientes de diseño. Los materiales y accidentes geográficos se detallan en [Agua y litoral](agua.md).
