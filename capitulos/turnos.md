# Turnos y calendario

Un turno representa un día del calendario. El jugador puede mover al héroe varias veces, interactuar con lugares y administrar la ciudad antes de terminar el turno.

## Fecha de la partida

El contador absoluto D empieza en 1. Cada semana tiene 7 días y cada mes tiene 4 semanas. El calendario de 28 días por mes es un parámetro inicial. No se usa el reloj real.

| Día absoluto | Mes | Semana del mes | Día de la semana |
|---|---|---|---|
| 1 | 1 | 1 | 1 |
| 7 | 1 | 1 | 7 |
| 8 | 1 | 2 | 1 |
| 28 | 1 | 4 | 7 |
| 29 | 2 | 1 | 1 |

Se calcula el mes como 1 + piso((D − 1) / 28). Para la semana se toma el resto de dividir D − 1 por 28, se divide por 7, se redondea hacia abajo y se suma 1. Para el día de la semana se suma 1 al resto de dividir D − 1 por 7.

## Orden de resolución

| Fase | Datos de entrada | Resultado |
|---|---|---|
| Apertura | Día, tropas y equipo asignado | Fijar el presupuesto diario, restablecer los PM y actualizar la visión |
| Acciones | Órdenes confirmadas | Resolver cada paso, recogida, evento, visita o excavación en orden |
| Cierre | Propiedad final de los productores | Calcular y acreditar la producción del día una sola vez |
| Cambio de fecha | Cierre confirmado | Descartar PM sobrantes, incrementar D en 1 y abrir el día siguiente |

El día 1 se abre sin producción previa. Al terminar el día 7 se cobra el día 7 y se abre el día 8. El cambio de semana o de mes no paga una segunda vez.

## Qué consume tiempo

Moverse y excavar gastan PM. [Consultar el mapa](consulta.md), seleccionar una ruta, asignar equipo, capturar un lugar desde su acceso o consultar la ciudad cuestan 0 PM. Al quedar sin movimiento todavía se pueden realizar acciones gratuitas.

**Terminar turno** es una orden explícita. Antes de confirmarla se ven los PM que se perderán y el ingreso por productor. La orden espera a que termine el desplazamiento activo. Cuando un escenario finaliza por una acción, la partida queda cerrada sin una liquidación posterior.

## Integridad de una orden

Cada orden identifica partida, día, jugador, número de orden y revisión de la vista del jugador. Una orden procesada devuelve su resultado anterior si se repite con los mismos datos. Reutilizar su número con otros datos se rechaza.

Registrar el cierre, los ingresos y la nueva fecha en una misma operación. La clave de cierre es la pareja partida y día. Si llegan dos órdenes distintas para cerrar el mismo día sólo la primera tiene efecto. Una recarga conserva fecha, PM, ingresos, acciones consumidas y observaciones.

## Estado mínimo persistente

| Entidad | Datos que deben conservarse |
|---|---|
| Partida | Versiones, semillas, plano resuelto, día, fase y objetivos |
| Jugador | Facción, cinco saldos, lugares propios y memoria del mapa |
| Héroe | Posición, efectivos, inventario, equipo actual y previsto, PM iniciales y restantes |
| Lugar y recurso disperso | Identidad, accesos, propietario, recompensa inicial y disponibilidad |
| Evento | Condiciones, activaciones por ámbito, efectos y casillas excavadas |
| Orden | Identidad, último paso confirmado, resultado, cobros y cierres aplicados |
