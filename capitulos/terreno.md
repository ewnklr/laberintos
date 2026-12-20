# Terrenos y transiciones

Cada casilla tiene un suelo base y puede incorporar superficies locales, infraestructura y obstáculos. La representación visual mezcla materiales vecinos. El coste corresponde a la casilla lógica y se consulta en la tabla de [movimiento](movimiento.md).

![Pradera, tundra, nieve y desierto en una misma región.](../arte/comarca.png)

## Pantano y agua

El pantano transitable se distingue por agua somera, barro y juncos espaciados. Es una condición local de pradera o tundra. Los tablones habilitan una vía rápida. La turbera profunda muestra agua continua y bordes hundidos. Su huella bloquea al héroe. El héroe a pie o montado sólo cruza el agua abierta por un puente. El [acceso desde un barco](propiedades.md) se reconoce por la plataforma y el ancla del muelle. Los tablones de camino y los puentes carecen de ancla. Para el agua congelada se aplican las reglas del [litoral](agua.md).

## Transiciones entre suelos

![Pradera con tundra, deshielo, pasto seco y ribera](../arte/ecotonos.png)

### Vecinos admitidos

Pradera y tundra se entrelazan con turba. Tundra y nieve se salpican de deshielo. Pradera y desierto comparten pasto seco y grava. Para los demás pares, incluso en contacto diagonal, intercalar las tierras intermedias en el orden desierto, pradera, tundra, nieve. El agua admite los cuatro bordes.

### Una sola costura

Cada par comparte una máscara de 8 a 14 unidades de ancho total. La semilla y las dos coordenadas ordenadas fijan el recorte en ambos lados. Sobre pradera pintan tundra o desierto, sobre tundra pinta nieve. La orilla del agua se aplica al final con barro, turba, hielo o arena según el vecino.

### Esquinas y coste

Por material vecino, sumar norte 1, este 2, sur 4 y oeste 8. Norte y este dan 3. El diagonal afina la esquina interior sólo si ambos lados coinciden. Resolver solapamientos por orden fijo, pradera, tundra, desierto, nieve, agua. El centro conserva el coste de su casilla. Revisar las 16 máscaras y los vértices compartidos.

## Geometría del camino

![Rodadas de pradera, turba, umbral y pozo](../arte/caminos.png)

### Perfil del firme

En una casilla de 32 unidades, pintar un lecho irregular de 19 a 25, con banquinas de 3 a 6 que invaden el suelo. Dos roderas interrumpidas de 2 a 3 separadas por 10 a 13, guijarros y hierba central. Para esta familia hacen falta texturas y recortes que encajen en los extremos.

### Piezas que se encuentran

Los cuatro lados declaran salida o cierre. Dibujar terminal, recta, curva, empalme de tres y cruce de cuatro con todas sus orientaciones. La curva abre el radio exterior. En el cruce las ruedas se pierden en una calva pisada. El lecho llega a ras de los peldaños. El puente tiene dos bocas opuestas y barandas fuera del paso.

### La misma vía en cuatro suelos

Tierra y trébol, turba hundida, nieve prensada o grava invadida por arena. Comparar una curva, una bifurcación y una puerta en cada suelo. Descartar el tramo si se lee como una cinta lisa o si una rodera invita a cruzar agua. El sendero existe con el héroe quieto y sin selección.

## Vegetación y rocas

![Guía de formas y tamaños relativos](../arte/naturaleza.png)

### Cinco siluetas

Pino estrecho de 128 a 150 unidades, roble ancho de 108 a 136, abedul de 112 a 132 en pradera y de 54 a 64 en tundra, abeto con pisos nevados de 124 a 148, palmera inclinada de 100 a 128. El apoyo del tronco ocupa una casilla. Para una masa rocosa de dos casillas se declaran ambas.

### Agrupar sin tapar el mapa

Reservar primero accesos y caminos. En la siembra dispersa, alrededor de un árbol madre se admiten de cero a tres ejemplares a entre dos y cuatro casillas. Variar contorno y altura dentro de la especie. Alternar grupos con claros. Un mismo perfil no puede repetirse tres veces seguidas a lo largo de una hilera.

En una [zona de bosque denso](#inventario--bosque-denso) los árboles ocupan casillas contiguas. Resolver primero los límites y los claros. Un paso de una casilla debe reconocerse por la continuidad del suelo. Evitar que las copas del borde sur oculten el paso o los cascos del jinete.

### Primer plano

Los arbustos bajos, flores, líquenes y cantos son detalles transitables. Juncos en tierra húmeda, nenúfares sobre agua dulce tranquila. El agua sin cruce impide el paso terrestre incluso con plantas. Dejar libres las puertas, el centro de las rodadas y la base de los hitos. Si un detalle parece una barrera, reducir su volumen.
