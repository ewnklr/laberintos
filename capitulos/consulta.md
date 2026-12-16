# Consulta del mapa

**Consultar cuesta 0 PM.** Pasá el puntero o tocá una casilla para saber qué puede hacer la unidad seleccionada y cuánto le costaría llegar. En el atlas podés comparar destinos sin dar órdenes.

<!-- consulta -->

## Cómo se da una orden

| Dispositivo | Consultar y comparar | Fijar el destino | Confirmar en la partida |
|---|---|---|---|
| Mouse | Pasar el puntero cambia el símbolo y muestra la ficha | Clic en la casilla o el objeto | Clic en la acción de la ficha |
| Pantalla táctil | Tocar el destino o ajustar con las flechas | El primer toque ya fija la ficha | Tocar la acción en el panel inferior |
| Teclado | Mover el foco con las flechas | Intro o espacio en el mapa | Tab hasta la acción y luego Intro |

**El mapa siempre consulta.** Repetir el toque, hacer doble clic o mantener pulsado nunca confirma. No hace falta mantener el dedo apoyado. En el juego, arrastrar desplaza la cámara y conserva el destino fijado. Soltar tras arrastrar o interrumpir el gesto descarta el toque. La lámina del atlas es fija y permite desplazar la página.

Al fijar un destino, la ficha permanece abierta aunque el puntero salga del mapa. El símbolo junto al puntero sigue indicando otras posibilidades. Para consultar el detalle de otra casilla basta con fijarla o cerrar la selección anterior. Elegir otra casilla reemplaza la selección. Las flechas del panel permiten corregir el destino de a una casilla. **Cerrar**, Escape o cambiar de unidad descarta la selección. En el teléfono la ficha se ubica debajo del mapa y mantiene visible la casilla a escala fija. Los controles del panel miden al menos 44 × 44 px.

En la partida, sólo el botón que nombra la acción y el destino emite la orden. **Visitar el molino** incluye el viaje al acceso. **Capturar el molino** requiere una confirmación propia. Lo mismo vale para **Amarrar en el muelle** y luego **Desembarcar**. El botón se habilita al terminar el gesto de selección, fuera del mapa. Si cambia la información visible que afecta al recorrido, el precio o el acceso, se actualiza la ficha y se pide una nueva confirmación antes de partir.

## Señales de interacción

La forma del objeto permite reconocerlo a distancia. El símbolo y el verbo indican qué puede hacer la unidad elegida. En escritorio el símbolo acompaña al puntero. En el mapa de juego se apunta al objeto visible completo. Sus piezas remiten a la misma acción. Las flechas permiten consultar la casilla de suelo que queda detrás. En táctil y con teclado aparece en la ficha y se distingue la casilla consultada. El texto y la forma conservan el significado sin color. En la lámina, el contorno claro indica consulta y el marco redondeado indica selección fija. Un anillo abierto señala dónde termina el viaje si difiere del objeto apuntado.

| Señal | Acción prevista | Qué falta comprobar |
|---|---|---|
| Caballo | Ir a una casilla | Coste del viaje y saldo al llegar |
| Caballo junto a una puerta | Visitar un lugar | Entrada conocida, coste hasta ella y coste de la visita |
| Mano | Recoger una carga visible | Viaje hasta la carga. Se recoge al entrar |
| Velero | Navegar | Agua abierta y conexión conocida |
| Ancla | Amarrar | Plaza libre y llegada por agua. La ficha informa además si se puede bajar |
| Pasarela | Desembarcar | Barco propio amarrado con pasajero y plataforma libre |
| Pala | Excavar aquí | Héroe detenido, terreno apto, pala y 4 PM. El resultado permanece oculto |
| Cruz | Acción imposible a la vista | Motivo público, por ejemplo hielo o playa sin muelle |
| Interrogación | Dato incierto | Distinguir una estimación fechada de una casilla sin explorar |

## Qué puede anticipar el jugador

La ficha parte del actor seleccionado, el objetivo señalado y la [vista del jugador](vision.md). Se puede consultar incluso con 0 PM. Una acción gratuita que cambia la partida también requiere confirmación. La consulta mantiene el día, el saldo y la posición. El descubrimiento de terreno, la recogida, el amarre y los eventos dependen de hechos de la partida. La consulta por sí sola nunca los activa.

- **Visible.** Mostrar acción, acceso elegido, coste hasta el acceso, coste de la acción y saldo previsto. Si no alcanza, indicar cuánto falta. La acción sigue siendo reconocible. Acortar el viaje requiere elegir la última marca alcanzable y confirmar un destino nuevo.
- **Recordado.** Mostrar el último dato y su día. El recorrido es estimado si depende de memoria, incluso en una casilla lateral necesaria para una diagonal. Una novedad oculta nunca cambia el símbolo, el texto accesible, el precio ni el estado de la orden.
- **Sin explorar.** Mostrar sólo coordenadas y «Sin explorar». Sin silueta, nombre, acción ni precio. No se dan órdenes hacia lo desconocido. Consultar otra casilla conocida de la frontera permite planear el reconocimiento.
- **Sin ruta conocida.** Conservar el tipo de interacción conocido y explicar la falta de conexión. Una puerta sin descubrir o una ruta incompleta nunca se presentan como prueba de que el sitio sea inaccesible.

La [ruta](rutas.md) se comprueba de nuevo antes y durante el viaje. Se pagan sólo los pasos completados y las acciones ejecutadas. Los cambios de ocupación o de coste percibidos durante la marcha pueden detenerla.

## Datos de la lámina

Los dos recortes independientes miden 7 × 5 casillas de 32 px. En esta cuadrícula técnica se apunta a las casillas, aunque el pendón o las aspas se extiendan sobre otras. Las posiciones se leen por columna y fila. Los símbolos de la ficha ejemplifican el cursor del juego. Las flechas ajustan la selección fija. Las del teclado también permiten recorrer casillas antes de fijar. Las órdenes se muestran como texto para poder revisarlas.

**Héroe.** Día 3, posición (1, 3), radio 2 y 3 PM restantes. La entrada del molino está en (3, 3). Dos pasos rectos de camino cuestan 2 PM. Visitar cuesta 0 PM y quedaría 1 PM. La columna 6 sigue desconocida. Las casillas fuera de visión en las otras columnas se recuerdan del día 2. El camino a (5, 3) costaría 4 PM y faltaría 1. Se podría viajar hasta (4, 3) tras elegirlo por separado.

**Barco.** El [recorte de costa](propiedades.md) se muestra con visibilidad completa para estudiar los accesos. Desde (6, 3) hay tres pasos hasta (8, 4). Navegar a esa agua y amarrar en el muelle de (8, 5) tienen la misma llegada y efectos distintos. El desembarco se decide después. El coste en PM navales y las condiciones para embarcar siguen pendientes.
