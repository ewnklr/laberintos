# Especificación y alcance

El atlas define el diseño de un juego de estrategia por turnos para una persona. La primera etapa cubre exploración, administración de una ciudad y control de rutas. El objetivo de esta edición es que se pueda resolver un día de partida en papel antes de programar el juego.

## Cómo leer las definiciones

| Nivel | Qué fija | Ejemplo |
|---|---|---|
| Regla base | Comportamiento común | Un turno equivale a un día y una carga se recoge una sola vez |
| Parámetro propuesto | Valor inicial para ajustar | 24 PM base, 4 PM por excavar y radio visual de 2 casillas |
| Escenario | Distribución, historia y objetivos concretos | Una crecida interrumpe el camino directo al molino |
| Regla visual | [Escala fija del mapa](arte.md) | Casilla de 32 × 32 px, héroe montado de 64 px y 96 px con pendón. Archivos a 96 PPI |
| Caso de prueba | Resultado que debería reproducirse | Con una mina capturada el primer cierre suma 250 de oro |

Los nombres funcionales identifican el comportamiento. Las facciones F01 a F04 describen identidad y entorno de referencia. Ni los nombres ni los colores determinan la propiedad, el coste de paso o la visibilidad.

## Dependencias de diseño

1. El calendario ordena movimientos, visitas e ingresos.
2. Las [propiedades del terreno](propiedades.md) definen qué acción ofrece cada destino según el actor. La casilla se reconoce antes de seleccionarla y conserva su función desde cualquier llegada legal. El mapa fija los costes y los accesos de cada lugar.
3. La visibilidad limita qué parte de ese mapa se puede consultar.
4. La búsqueda de rutas opera con el conocimiento de cada jugador.
5. Los pasos confirmados producen descubrimientos, recogidas y eventos. La visita y el control requieren una orden al acceso.
6. Al cierre, la ciudad recibe los ingresos de los productores controlados.

## Límites de la edición

La vista de exploración se desplaza a escala fija, sin zoom. La vista del castillo o refugio y la vista de batalla quedan por definir. El atlas funciona como documentación web independiente. Los ejemplos describen el comportamiento deseado. El combate táctico, los rivales activos y las campañas quedan fuera de alcance. Las cifras de balance y la distribución de semillas requieren pruebas de juego futuras.
