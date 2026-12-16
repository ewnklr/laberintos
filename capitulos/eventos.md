# Eventos y excavación

Un evento de escenario conecta una condición narrativa con una acción verificable en el mapa. Puede entregar recursos, revelar una pista o cambiar un objetivo.

## Definición de un evento

| Campo | Significado | Ejemplo |
|---|---|---|
| ID | Identidad estable dentro del escenario | E03 |
| Disparador | Hecho que inicia la evaluación | Excavar |
| Objetivo | Casilla o lugar al que se aplica | (5, 2) |
| Condiciones | Requisitos que deben cumplirse juntos | Pala disponible y pista E02 obtenida |
| Efectos | Cambios aplicados en una sola operación | Sumar 3 de mineral y registrar hallazgo |
| Ámbito | Quién consume la activación | Partida completa |
| Frecuencia | Límite de repetición | Una sola vez |
| Prioridad | Orden dentro del mismo disparador | 10 |

Se admiten activaciones únicas por partida o por jugador y activaciones diarias por jugador. La clave incluye ID, ámbito y, si corresponde, día. Las condiciones fallidas no consumen el evento. Los efectos de un mismo disparador se procesan por prioridad ascendente y luego por ID. Se evalúan las condiciones en ese orden, con el estado ya actualizado. Ningún evento se reactiva a sí mismo dentro de la misma acción.

## Hechos distintos

| Disparador | Momento preciso | Ejemplo |
|---|---|---|
| Descubrir | Primera observación por ese jugador | Añadir el molino a lugares conocidos |
| Entrar | Cada paso confirmado, incluido el último | Obtener la pista E02 al cruzar (3, 2) |
| Visitar | Orden de visita completada en un acceso | Leer información del edificio |
| Capturar | Cambio efectivo de neutral a propio | Cobrar el premio único E01 de la mina |
| Excavar | Uso válido de la pala en la casilla actual | Resolver el depósito E03 |

El guion sólo recibe hechos confirmados. Una simulación de ruta no revela una pista. Un evento de entrada puede detener el viaje en su propia casilla. Los efectos de un hecho se aplican antes de emitir el siguiente.

## Acción de excavar

El héroe debe tener una pala en su inventario, estar detenido sobre terreno excavable y disponer de al menos 4 PM. Son excavables el campo abierto de pradera, la tundra, la nieve y el desierto sin camino, acceso, pantano, agua, huella ni excavación previa. La pala es reutilizable y no ocupa la ranura de botas.

1. Comprobar los requisitos públicos. Si falla alguno, explicar el motivo y conservar los PM.
2. Al confirmar, descontar 4 PM y registrar la casilla excavada para toda la partida.
3. Evaluar los eventos de excavación. Si ninguno es aplicable, la búsqueda igualmente gastó los 4 PM y queda registrada sin hallazgo.
4. Mostrar el resultado, actualizar el saldo y dejar una señal de suelo removido.

La vista previa de excavación es idéntica con o sin depósito oculto. Una pista previa puede ser requisito de un evento. En el ejemplo E03, excavar antes de recibir E02 agota la casilla sin premio. Por eso este depósito es opcional. Un escenario con un hallazgo obligatorio debe impedir públicamente excavar en esa zona antes de desbloquear la búsqueda.

## Ejemplo de tránsito

El héroe parte de (2, 2), cruza (3, 2) y termina en (5, 2). E02 se activa durante el primer paso, entrega la pista y no exige detenerse. E03 sigue pendiente después de llegar. Sólo la orden de excavación puede resolverlo. Regresar por (3, 2) no repite E02.
