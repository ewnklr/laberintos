# Propiedades del terreno

**Las ondas indican por dónde navegar. Sólo se baja donde hay un ancla.** Elegís el muelle y la ruta lleva el barco hasta la costa. El camino empieza en tierra firme.

![Las rocas, el muelle y el agua ocupan casillas distintas en este recorte de costa.](../web/lectura.svg)

## El muelle y su entorno

El muelle ocupa **una casilla**. Al crear el mapa se mantienen despejadas sus ocho vecinas. En la lámina, activá **Ver reserva de 3 × 3** para comprobar la separación. El recuadro es una ayuda del atlas. Durante la partida bastan la costa, los tablones y el ancla.

| Señal | Ejemplo | Acción |
|---|---|---|
| Ondas | (8, 4) | Navegar y dejar el barco frente al muelle |
| Tablones con ancla | (8, 5) | Amarrar y bajar a tierra |
| Camino | (8, 6) | Continuar a pie o a caballo |
| Playa | (7, 5) | Caminar por la arena. El barco sólo pasa por delante |
| Acantilado | (6, 5) | Rodear la roca |
| Placas de hielo | (10, 3) | Rodearlas con el barco. A pie hace falta un paso marcado |

## Qué se declara en el mapa

**Cada casilla tiene un perfil de uso.** El jugador reconoce el destino por su forma. El mapa conserva los datos necesarios para comprobar si el actor puede llegar y si el destino sigue disponible.

| Ámbito | Datos | Para qué se consultan |
|---|---|---|
| Zona | Bioma, humedad, temperatura y cota relativa | Elegir suelos, relieves, vegetación y materiales compatibles |
| Casilla | Medio, suelo, cobertura, relieve, estado del agua y uso | Reconocer dónde se puede caminar, navegar, amarrar o excavar |
| Vecindad | Posiciones contiguas, continuidad de vías y mezcla de materiales | Calcular la ruta y dibujar las uniones. Los permisos pertenecen al destino |
| Objeto del mapa | Huella, apoyos, accesos y acciones | Ocupar el volumen de una mina y permitir la visita por su entrada |
| Actor | Modo de desplazamiento, equipo y presupuesto aplicable | Distinguir al héroe, al carro y al barco |
| Estado de partida | Ocupación, cierre, uso previo y control de lugares | Distinguir un muelle ocupado de una costa sin muelle |
| Vista del jugador | Última observación y día por casilla | Ofrecer acciones conocidas e identificar las estimaciones |

Una pared ocupa una casilla de roca. Un paso es una abertura visible entre rocas. En un camino o puente la continuidad de la vía se reconoce en el dibujo. La dirección de llegada puede cambiar la ruta y su coste. La acción al llegar es la misma.

## Permisos por acción

| Situación | Movimiento del héroe | Otras acciones o restricciones |
|---|---|---|
| Pradera despejada | 2 PM en recta | Admite excavación si cumple los requisitos de pala, saldo y uso |
| Camino en pradera | 1 PM en recta | Admite carro sólo entre conectores recíprocos. Impide excavar |
| Pantano transitable | 4 PM en recta | Impide excavar. Una vía de tablones habilitada cambia el coste |
| Pared de roca | Sin entrada | Rodearla por terreno libre o usar un paso visible |
| Mina en la ladera | Su huella impide entrar | Elegir la mina. La ruta busca una de sus entradas visibles y alcanzables |
| Agua abierta sin puente | Sin paso terrestre | El barco navega. Sólo un muelle permite pasar a tierra |
| Paso habilitado sobre hielo | 4 PM en recta | Impide navegar y pasar con carro |

Primero se comprueban el medio, la conexión, la huella y la ocupación. Sólo a un paso legal se le asigna su [coste de movimiento](movimiento.md). La [excavación](eventos.md) y la visita tienen requisitos propios.

## Ficha de la casilla costera

La costa es **amarrable si tiene muelle**. Cada muelle tiene una plaza en el agua y una plataforma en tierra. La [generación del mapa](generacion.md) garantiza una llegada por agua, una salida terrestre y separación de otros muelles. La orientación sólo gira el dibujo y su entorno.

| Propiedad | Valor inicial |
|---|---|
| Superficie | Suelo costero transitable |
| Capacidad | Un barco en el agua y un héroe sobre la plataforma |
| Entorno | Reserva de 3 × 3 sin obstáculos ni otros destinos |
| Acceso | Una casilla de agua abierta frente a la plataforma |
| Salida | Desde la plataforma hacia tierra transitable |

Todos los barcos navegan por la misma agua abierta. El calado queda pendiente. La profundidad aparente y la variedad de materiales de cada [litoral](agua.md) conservan esta regla.

## De la navegación al desembarco

Elegir agua permite pasar frente a un muelle. Elegir el muelle incluye la aproximación y el amarre. El barco queda en el agua. El héroe puede bajar a la plataforma y seguir por tierra. El barco conserva su [visión local](vision.md).

## Casos de acceso

El mapa se genera con los accesos despejados. Durante la partida una ocupación temporal se ve en el propio destino.

| Señal | Resultado |
|---|---|
| Muelle libre | El barco puede amarrar y el héroe puede bajar |
| Barco con cabo sujeto al poste | La plaza está ocupada hasta que el barco zarpe |
| Figura sobre los tablones | Se puede amarrar si hay plaza. Para bajar hay que esperar a que se despeje la plataforma |
| Playa sin muelle o pared | Se puede navegar por delante. El barco no puede arrimarse |

Ver [rutas](rutas.md) y [pruebas de litoral](casos.md). Los costes navales y el embarque quedan pendientes.

## Estudio del litoral

[Comparar el muelle en cuatro terrenos](#laminas--costa-pradera). En estas láminas el barco ya está amarrado. La plataforma, los cuatro postes y el ancla caben en una casilla. La vela puede sobresalir de la plaza sin impedir el paso por el agua vecina.

El recorte mide 23 × 15 casillas. La primera es (0, 0), arriba a la izquierda. Las posiciones de esta muestra sirven para comparar los fondos y no condicionan al generador.

| Elemento | Casilla o intervalo | Lectura |
|---|---|---|
| Reserva | (10, 5) a (12, 7) | Tres casillas de agua al norte y seis de suelo al sur, incluida la plataforma |
| Llegada | (11, 5) | Un barco con el cabo sujeto al poste |
| Muelle | (11, 6) | Una plataforma de 32 × 32 px |
| Salida | (11, 7) | Camino libre |
| Jinete | (12, 11) | Apoyo en el píxel (400, 368) |

El tamaño dibujado de este barco es una prueba de proporción. La capacidad del muelle y la casilla ocupada en el agua se mantienen en los cuatro terrenos.
