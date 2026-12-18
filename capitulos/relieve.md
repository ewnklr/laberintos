# Relieve y obstáculos

Una montaña es una forma del relieve. Las [propiedades del terreno](propiedades.md) definen los usos de cada casilla. **Obstáculo** describe su efecto sobre un movimiento concreto. El mismo macizo puede bloquear varias casillas, contener una mina visitable y dejar abierto un paso de montaña.

![Relieve montañoso, sendero y acceso a una mina. El recorrido válido debe definirse por casillas.](../arte/montanas.png)

## Capas de una casilla

| Capa | Ejemplo | Decisión que permite tomar |
|---|---|---|
| Zona | Pradera de altura | Qué especies y materiales se pueden sembrar |
| Relieve | Ladera, cima o desfiladero | Qué huellas, pendientes y conectores admite |
| Medio y estado | Tierra firme, agua abierta o hielo | Qué superficie sustenta el paso |
| Cobertura | Hierba, nieve, pantano | Qué coste corresponde si se puede entrar |
| Infraestructura | Camino, puente o escalera | Qué pasos están habilitados y en qué dirección |
| Instancia | Árbol, carga, mina o ciudad | Qué ocupa, qué oculta y qué acción ofrece |
| Conocimiento | Desconocida, visible o recordada | Qué puede consultar ese jugador |

No se deduce la colisión de los píxeles del dibujo. La huella bloquea casillas completas y el volumen puede ocultar imágenes vecinas. Un paso se reconoce por el hueco visible entre las huellas. Una copa que tapa visualmente una casilla no limita la visión estratégica de esta edición.

## Tipos de restricción

| Elemento | Héroe | Carro | Interacción |
|---|---|---|---|
| Cima o roca maciza | Huella bloqueada | Bloqueado | Inspección |
| Acantilado | Casilla de roca bloqueada | Igual | Se puede rodear si existe paso |
| Paso de montaña | Coste de su superficie | Sólo por camino continuo | Tránsito |
| Desfiladero | Por el corredor visible entre las paredes | Exige además vía compatible | Tránsito |
| Mina en ladera | La roca bloquea, el acceso es libre | Acceso por camino | Visitar y capturar |
| Pantano | Coste alto | Exige tablones conectados | Tránsito |
| Árbol | El tronco bloquea | El tronco bloquea | Inspección |
| Hierba o flores | Conserva el coste del suelo | Conserva la vía si existe | Decoración |
| Carga dispersa | Permite entrar y recoger | No abre una vía | Recogida |
| Laguna, mar o río | Bloqueo salvo cruce habilitado | Sólo puente apto | Agua abierta para barcos, muelle para desembarcar |

## Montaña, cordillera y paso

**Montaña.** Conjunto de cima, flancos, pie, rocas y detalles compatibles con la zona. Su huella bloqueante puede ser menor que el volumen ilustrado.

**Cordillera.** Agrupación de montañas y crestas con continuidad. El generador puede reservar uno o más corredores antes de colocar sus piezas bloqueantes. La disposición concreta pertenece al escenario.

**Paso.** Corredor de casillas transitables reservado entre huellas. Se especifican bocas, ancho y continuidad. Si una boca termina en agua o en una pared, el corredor se descarta. Pintar un sendero sobre una cima bloqueada no habilita el paso.

**Mina.** Productor con una entrada exterior transitable. Se prefiere una bocamina integrada en roca. En un llano compatible se admite un pozo con torno independiente. El recurso lo determina el productor. La roca y el torno conservan su huella aunque cambie el propietario.

### Implantación de minas

La [lámina de minas](#storyboard--minas-v2) compara seis conjuntos. En todos se reserva una casilla libre ante la entrada. La vagoneta, los escombros y el farol se colocan fuera de esa casilla.

| Soporte | Lectura de la entrada | Restricción |
|---|---|---|
| Ladera | Vigas sobre roca expuesta bajo una cumbre | No interrumpir la continuidad del flanco |
| Pie de monte | Arco bajo de piedra entre bloques | Dejar una explanada al pie del macizo |
| Colina | Corte en la hierba con dintel de madera | Mantener visible el perfil redondeado |
| Talud | Galería en una pared escalonada de arenisca | Conservar una terraza firme bajo los rieles |
| Desfiladero | Galería lateral con camino entre dos paredes | Reservar la vía antes de elegir la boca |
| Llano | Torno alto con cobertizo | Requiere suelo firme y una huella propia |

La primera selección del generador filtra los soportes por accesibilidad y compatibilidad. Si hay varios válidos, se desempata con la semilla del escenario. La semilla de apariencia puede cambiar la madera y el desgaste una vez elegido el emplazamiento. En un desfiladero se comprueba que el corredor siga conectado tras la colocación.

## Ejemplo de validación

En una cresta vertical de cinco casillas, reservar el centro como único paso horizontal. Las otras cuatro casillas son roca. Con camino continuo de oeste a este pueden cruzar héroe y carro. Quitar el camino mantiene el paso del héroe a coste del suelo. Rellenar el centro con roca corta las dos conexiones. Si esa era la única salida obligatoria, se rechaza el mapa.
