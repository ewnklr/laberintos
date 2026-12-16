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

Usar la [casilla con dos costas](propiedades.md) como ejemplo independiente del escenario terrestre. Salvo indicación contraria, el centro de agua es navegable, el punto norte está libre y la salida a tierra está despejada. Cada fila restablece estas condiciones.

| Caso | Acción | Resultado esperado |
|---|---|---|
| Dos lados | Navegar de (9, 5) a (9, 4) y luego a (8, 4) | Se puede pasar frente a la pared este. Sólo desde (8, 4) se admite arrimar a la cara norte |
| Esquina | Intentar arrimar desde (9, 4) a (8, 5) | No existe punto diagonal |
| Gran calado | Llegar por el canal profundo a un punto somero | Puede pasar por el canal. El punto sigue disponible para un bote compatible |
| Hielo | Sustituir el agua norte por hielo parcial o por un paso sobre hielo | Se excluye el centro de la red naval. El paso habilitado admite al héroe por tierra |
| Dos barcos | A reserva el punto. B entra al centro libre e intenta arrimar | Se rechaza a B. A conserva su reserva si intenta retirarse, puede amarrar y puede desembarcar al pasajero |
| Retirada | B ocupa el centro cuando A quiere retirarse del punto | A conserva su sitio y sus amarras. Al quedar libre el centro, A puede volver y liberar el punto |
| Salida ocupada | Un héroe ocupa (8, 5) | Se admite el amarre. Se impide desembarcar hasta que el héroe se retire |
| Casilla aislada | Cerrar todas las salidas terrestres posteriores al desembarco | Se puede bajar, pero se rechaza la siembra si la misión exige llegar a una ciudad inaccesible |
| Barco sin pasajero | El héroe desembarca y se aleja fuera de alcance de la costa. La ciudad queda lejos | El barco propio sigue viendo ambos extremos del margen y puede retirarse al centro libre |
| Memoria | Sin barco propio ni otra fuente cercana, comparar dos mapas recordados idénticos y ocupar un punto fuera de visión en uno solo | Misma previsión estimada hasta observar de nuevo el margen |
| Apariencia | Repetir la geografía y cambiar sólo la semilla visual | Se conservan ambos perfiles, la profundidad, la salida y los recorridos |
