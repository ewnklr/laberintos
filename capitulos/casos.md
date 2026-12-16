# Casos de prueba

Estos ejemplos fijan resultados esperados para contrastar una implementación futura. Las cifras son parámetros iniciales de diseño.

## Dos días de partida

Al empezar hay 1500 de oro, 10 de madera, 5 de mineral, 0 provisiones y 0 ámbar. El héroe lleva una pala, dirige 19 efectivos y no tiene botas activas. La ciudad está fuera de la zona del ejemplo.

| Día | Acción | PM restantes | Resultado |
|---|---|---|---|
| 1 | Apertura en (1, 2) | 24 | Todos los productores neutrales |
| 1 | Entrar por camino en (2, 2) y capturar la mina | 23 | 1750 de oro por el premio inicial |
| 1 | Cruzar (3, 2) y (4, 2) por camino | 21 | Pista E02 y 5 de madera dispersa |
| 1 | Entrar en el campo de (5, 2) | 19 | Casilla excavable |
| 1 | Excavar con pala | 15 | E03 entrega 3 de mineral |
| 1 | Incorporar 1 efectivo y asignar botas | 15 | Mañana se prevén 26 PM |
| 1 | Cierre | 0 | La mina acredita 250 de oro |
| 2 | Apertura con 20 efectivos y botas | 26 | Nuevo presupuesto |
| 2 | Pantano en (6, 2) y camino hasta el molino en (7, 2) | 21 | Captura sin premio inicial |
| 2 | Cierre | 0 | Mina y molino acreditan 250 de oro y 2 provisiones |

Los desplazamientos se confirman por tramos conocidos. La incorporación y las botas son datos de prueba de una transferencia permitida, sin definir todavía el sistema de reclutamiento.

| Momento | Oro | Madera | Mineral | Provisiones | Ámbar |
|---|---|---|---|---|---|
| Inicio | 1500 | 10 | 5 | 0 | 0 |
| Cierre 1 | 2000 | 15 | 8 | 0 | 0 |
| Cierre 2 | 2250 | 15 | 8 | 2 | 0 |

## Una ruta interrumpida

En un corredor de una sola fila desde la columna 0 hasta la 6, el héroe recuerda un camino continuo. Con radio 2, una barrera nueva en la columna 5 queda inicialmente fuera de visión. La ruta estimada al extremo cuesta 6 PM.

Al llegar a la columna 3 se ve la barrera. El héroe se detiene en 3 tras gastar 3 PM. Con un presupuesto inicial de 24 conserva 21. No cobra una visita al extremo. En un segundo mapa sin barrera, la consulta inicial debe ser idéntica y al llegar a 3 se puede seguir.

## Casos límite de aceptación

| Caso | Acción | Resultado esperado |
|---|---|---|
| Cierre repetido | Reenviar el cierre del día 1 | Día 2, un solo ingreso y 26 PM iniciales |
| Pérdida de control | Neutralizar la mina antes del primer cierre | 1750 de oro, se conserva el premio |
| Molino con dos entradas | Visitar ambas, con el molino operativo y bajo control al cierre | Una producción de 2 provisiones |
| Equipo | Quitar y volver a asignar botas el mismo día | Los PM actuales no cambian |
| Excavación inválida | Intentar con 3 PM o sin pala | Sin gasto y sin información del depósito |
| Excavación vacía | Excavar campo válido sin hallazgo con 7 PM | Quedan 3 PM, casilla agotada |
| Reentrada | Volver por una carga ya tomada y por E02 | Sin segundo cobro ni segunda pista |
| Esquina | Intentar una diagonal con un lateral desconocido o bloqueado | Arista excluida |
| Destino remoto | Seleccionar una casilla desconocida | Sin coste ni pista sobre lo que hay debajo |
| Acceso alternativo | Cerrar la entrada más barata observada | Se propone la siguiente conocida y se espera confirmación |
| Memoria | Recargar fuera de visión | Se conserva la última observación y su fecha |
| Presentación | Repetir con animaciones reducidas | Mismos saldos, descubrimientos y activaciones |

## Validación del litoral

En la [prueba de lectura](propiedades.md) las coordenadas indican columna y fila. Cada prueba parte de la misma costa. Para comprobar la [reserva](generacion.md), activar el recuadro de 3 × 3.

| Caso de generación | Resultado esperado |
|---|---|
| Muelle en (8, 5) | Aceptar. Reserva de columnas 7 a 9 y filas 4 a 6. Agua abierta arriba y sendero abajo |
| Segundo muelle en (9, 5) o (9, 6) | Rechazar incluso en diagonal |
| Segundo muelle en (10, 5) | Rechazar. Ambas reservas incluyen la columna 9 |
| Dos muelles en una costa recta despejada, separados por tres columnas | Aceptar si ambas reservas caben y las rutas conectan |
| Roca en (7, 4), árbol bloqueante en (9, 6) o hielo en (8, 4) | Rechazar cada caso por separado |
| Agua en (9, 5) | Rechazar. La plataforma quedaría entre dos frentes de agua |
| Reserva cortada por el borde del mapa | Rechazar. Se requieren las nueve casillas |
| Costa con reserva válida pero sin conexión al mar previsto o al objetivo en tierra | Rechazar incluso si la plataforma está libre |
| Otra semilla de apariencia | Conservar ubicación, accesos y lectura de la plataforma |

| Caso de partida | Resultado esperado |
|---|---|
| Elegir el muelle desde (6, 3) | Tres pasos hasta (8, 4). El pasajero baja a (8, 5) y puede seguir a (8, 6) |
| Elegir el agua en (8, 4) | Navegar sin amarrar. Elegir luego el muelle permite amarrar sin otro paso |
| Otro barco amarrado | El cabo indica que la plaza ya está ocupada |
| Otro héroe sobre los tablones | Puede amarrar un barco si hay plaza. El pasajero espera para bajar |
| Muelle recordado | La vista mantiene el último estado observado hasta recuperar la visión |
