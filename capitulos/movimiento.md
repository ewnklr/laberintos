# Movimiento del héroe

La movilidad diaria fija cuántos puntos puede gastar el héroe. El terreno determina cuánto cuesta cada paso. El alcance efectivo depende de ambos y de las casillas que el jugador conoce.

## Presupuesto diario

**PM iniciales = máx(8, 24 − 2 × piso(efectivos / 20) + bono de botas)**

Los efectivos son la suma de individuos de todos los grupos. Dividir un grupo en dos no cambia la penalización. La fórmula usa un mínimo de 8 PM después de aplicar todos los modificadores. La ranura de pies admite un par de botas. El bono de ejemplo es 4 PM con botas de marcha y 0 sin ellas.

| Efectivos | Penalización | Sin botas | Con botas |
|---|---|---|---|
| 0 a 19 | 0 | 24 | 28 |
| 20 a 39 | 2 | 22 | 26 |
| 40 a 59 | 4 | 20 | 24 |
| 60 a 79 | 6 | 18 | 22 |
| 160 a 179 | 16 | 8 | 12 |
| 200 o más | 20 o más | 8 | 8 |

La base de 24 PM se conserva como referencia. El mínimo, los tramos y el bono son valores de prueba. La penalización por tropas aumenta cada 20 individuos hasta alcanzar el mínimo efectivo. Con 200 efectivos el mínimo absorbe toda la mejora de las botas.

## Cuándo cambia la movilidad

La apertura usa una única instantánea de tropas y equipo asignado. Un objeto sólo se puede asignar a un héroe. Incorporar o transferir tropas y equipar o quitar botas durante el día cambia la previsión de mañana. Los PM de hoy quedan fijados. Los sobrantes se pierden al cerrar.

El panel distingue el presupuesto inicial, lo que queda hoy y la previsión para mañana. Con 19 efectivos y 12 PM ya gastados quedan 12. Si se incorpora un soldado y se equipan botas, mañana habrá 26 PM. Cambiar las botas otra vez hoy no devuelve puntos.

## Coste por casilla

| Superficie efectiva | Paso recto | Paso diagonal |
|---|---|---|
| Camino o paso de tablones | 1 | 2 |
| Campo abierto de pradera | 2 | 3 |
| Tundra o desierto | 3 | 4 |
| Nieve | 4 | 5 |
| Pantano transitable | 4 | 5 |
| Paso sobre hielo habilitado | 4 | 5 |
| Puente | 1 por su eje | Prohibido |
| Agua sin cruce habilitado, grieta, tronco o edificio | Prohibido | Prohibido |

El coste es el de **entrar** en el destino. No se cobra el origen. Una diagonal legal suma 1. El pantano es una condición local sobre el suelo base. Un paso elevado habilitado sobre pantano cuesta 1. Una turbera profunda señalada como obstáculo sigue siendo infranqueable.

Primero resolver el bloqueo físico y las excepciones explícitas de puente o paso sobre hielo. Luego aplicar la infraestructura transitable, después el pantano y finalmente el terreno base. Las mezclas visuales entre casillas no cambian el coste.

## Ejemplo de alcance

Con 24 PM, sobre una línea sin obstáculos, se pueden recorrer 24 casillas de camino, 12 de campo abierto o 6 de pantano. Un tramo de tres caminos, un campo diagonal y un pantano recto cuesta 3 + 3 + 4 = 10 PM. Con 40 efectivos y botas se sale con 24 y quedan 14.

La duración de la animación es independiente del coste. Acelerar u omitir el movimiento conserva los PM, las observaciones y los eventos.
