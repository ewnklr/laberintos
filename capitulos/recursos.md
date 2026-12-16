# Recursos y productores

El jugador administra una reserva compartida entre la ciudad y el héroe. Cada ingreso tiene un recurso, una cantidad, una fuente identificable y un momento de acreditación.

![Cinco recursos en la fila superior. Los objetos de la fila inferior se identifican individualmente en el inventario.](../arte/bienes.png)

## Tipos de recurso

| Recurso | Unidad visual | Fuente de referencia | Uso previsto |
|---|---|---|---|
| Oro | Moneda | Mina de oro | Obras y compra de equipo |
| Madera | Haz de troncos | Carga dispersa o aserradero | Estructuras de madera |
| Mineral | Bloque de roca | Mina de mineral o excavación | Obras y herramientas |
| Provisiones | Pan | Molino | Abastecimiento de la ciudad |
| Ámbar | Fragmento | Hallazgo de escenario | Objetivos especiales |

Los usos económicos son posibilidades de diseño. No se descuenta comida por soldado, ni se otorgan PM por acumular recursos. Todos los saldos son enteros mayores o iguales a cero. Si un gasto excede el saldo, se rechaza completo.

## Tres fuentes de ingreso

| Fuente | Activación | Frecuencia | Ejemplo propuesto |
|---|---|---|---|
| Productor | Cierre del día bajo control | Cada día | Mina de oro, 250 de oro |
| Recurso disperso | Entrar en su casilla | Una vez por instancia | Carga de 5 de madera |
| Evento de escenario | Cumplir disparador y condiciones | Según el evento | Excavar y obtener 3 de mineral |

Un premio de captura se define como un evento separado. El mismo lugar puede entregar un premio inicial y generar ingresos diarios. La economía registra dos movimientos con causas distintas.

## Producción diaria

El productor tiene identidad, tipo de recurso, rendimiento por día, propietario y estado operativo. Al cerrar el día, para cada recurso se suma el rendimiento de los productores operativos del jugador. Un productor neutral o inactivo aporta cero.

| Productor | Rendimiento por día | Premio inicial en el ejemplo |
|---|---|---|
| Mina de oro | 250 de oro | 250 de oro por primera captura |
| Molino | 2 provisiones | Ninguno |
| Mina de mineral | 1 de mineral | Ninguno |
| Aserradero | 2 de madera | Ninguno |

El propietario al cierre recibe la producción completa, incluso el día de captura. Si una regla de escenario retira el control antes del cierre, se conserva cualquier premio ya cobrado y se pierde el ingreso de ese día. Un sitio con dos accesos produce una vez. No hace falta dejar al héroe allí.

## Recogida en el mapa

Una carga dispersa ocupa una casilla transitable y tiene identidad propia, tipo, cantidad y estado disponible o recogida. El héroe la toma automáticamente al entrar, aunque siga viaje. El saldo y la retirada del objeto se confirman juntos. Verla, trazar una ruta o pasar por al lado no la consume.

Una carga de madera no bloquea el paso. Un árbol sí puede hacerlo, según su huella. Una carga recogida fuera de la visión de otro jugador sigue figurando en su memoria con la fecha de la última observación.

## Consulta del saldo

La interfaz muestra por separado saldo actual, producción prevista al cierre y último movimiento confirmado. Las recompensas ocultas y las cargas sin recoger no se cuentan como ingreso previsto. Cada asiento registra día, jugador, recurso, variación, fuente y saldo resultante.
