# Glosario técnico

Términos del mapa de aventura. Las fórmulas y los casos de prueba se definen en las [reglas de movimiento](capitulos/movimiento.md) y los [casos de prueba](capitulos/casos.md).

## Calendario y entidades

**Día**. Unidad de tiempo del calendario de la partida. El primer día tiene índice 1.

**Turno**. Intervalo de decisiones del jugador que ocupa un día completo. El héroe puede recibir varias órdenes durante el turno.

**Apertura**. Inicio de un día en el que se fija el movimiento disponible para cada héroe.

**Cierre**. Fin de un día en el que se determina qué productores generan ingresos y a quién se acreditan.

**Jugador**. Titular de los recursos, el control de los lugares y el conocimiento del mapa.

**Facción**. Conjunto de rasgos compartidos por unidades y edificios. Distintos jugadores pueden elegir la misma facción sin compartir información.

**Héroe**. Unidad móvil con posición, tropas, inventario, equipo y puntos de movimiento propios.

**Tropas**. Individuos que acompañan al héroe. La cantidad se cuenta sumando efectivos de todos los grupos, sin incluir al héroe.

**Ciudad**. Lugar controlado por un jugador desde el que se administran construcciones, tropas y recursos.

## Recursos e interacciones

**Recurso**. Bien fungible que se mide en unidades enteras. Los cinco tipos son oro, madera, mineral, provisiones y ámbar.

**Saldo**. Cantidad disponible de un recurso en la reserva común del jugador.

**Productor**. Lugar que acredita recursos periódicamente al jugador que lo controla. Una mina y un molino son productores distintos.

**Control**. Relación entre un lugar y su propietario actual. Un lugar neutral carece de propietario.

**Captura**. Acción que asigna el control de un lugar neutral al jugador del héroe.

**Recompensa inicial**. Entrega única vinculada a la primera interacción válida con un lugar, independiente de su producción diaria.

**Recurso disperso**. Cantidad de un recurso situada en una casilla y disponible para una sola recogida.

**Evento de escenario**. Regla definida por el diseño del mapa que asocia un disparador, condiciones, efectos y una política de repetición.

**Disparador**. Hecho que inicia la evaluación de un evento, como entrar en una casilla o excavar.

**Excavación**. Acción explícita del héroe sobre su propia casilla que permite resolver hallazgos enterrados.

**Objeto de inventario**. Entidad individual que lleva el héroe, con identidad propia, como unas botas o una pala.

**Equipo activo**. Objetos equipados cuyos modificadores están vigentes durante el día actual.

## Desplazamiento y lugares

**Casilla**. Posición discreta identificada por columna y fila en la cuadrícula.

**Punto de movimiento (PM)**. Unidad entera de coste que se gasta en desplazamientos y determinadas acciones.

**Movilidad diaria**. Presupuesto de PM del héroe al abrir el día. Es la magnitud de juego que representa su velocidad de desplazamiento.

**PM restantes**. Parte del presupuesto que el héroe todavía puede gastar durante el día.

**Paso**. Desplazamiento desde una casilla a una vecina. La entrada ocurre al completar el paso.

**Coste de entrada**. PM necesarios para entrar en la casilla de destino desde una determinada dirección.

**Camino**. Infraestructura permanente que reduce el coste de entrada en las casillas por las que pasa.

**Pantano**. Superficie local transitable que eleva el coste de entrada. Puede aparecer dentro de un bioma.

**Ruta**. Secuencia ordenada de casillas que conecta el origen con un destino mediante pasos legales.

**Trazar ruta**. Consultar el recorrido y su coste sin mover la unidad. Se distinguen el tramo alcanzable hoy y el que queda fuera del presupuesto. **Derrota** es el término náutico para el trayecto de una embarcación. La interfaz emplea «Trazar ruta» en ambos medios.

**Búsqueda de rutas (pathfinding)**. Cálculo de una ruta de coste mínimo a partir de las casillas conocidas y las restricciones de paso.

**Alcance de movimiento**. Conjunto de casillas a las que se puede llegar con los PM restantes según el mapa conocido.

**Lugar**. Conjunto del mapa con identidad e interacciones propias, como una ciudad o una mina.

**Acceso**. Casilla habilitada para interactuar con un lugar. Varios accesos pueden referirse al mismo lugar.

**Visita**. Interacción del héroe con un lugar desde uno de sus accesos. Pasar por una casilla y visitar un lugar son hechos distintos.

**Posta**. Construcción opcional que produce ámbar cuando dispone de una ruta de abastecimiento.

**Ruta de abastecimiento**. Conexión por caminos aptos para carros entre una posta y la ciudad.

## Descubrimiento y visibilidad

**Fuente de visión**. Entidad controlada por el jugador que permite observar casillas cercanas.

**Radio de visión**. Distancia máxima que permite una fuente. Se mide en casillas y es independiente de los PM.

**Descubrimiento**. Primera observación de una casilla o de un lugar por parte de un jugador.

**Visibilidad**. Conjunto de casillas que el jugador puede observar en el momento actual.

**Niebla de guerra (fog of war)**. Regla que limita las consultas del jugador según la visibilidad actual y la información que conserva.

**Casilla desconocida**. Casilla que el jugador nunca observó.

**Casilla visible**. Casilla observada en este momento con sus datos públicos vigentes.

**Casilla recordada**. Casilla explorada fuera de la visión actual, con datos de su última observación.

**Mapa conocido**. Unión de casillas visibles y recordadas de un jugador, junto con los datos que tiene sobre ellas.

**Frontera de exploración**. Casilla conocida y transitable desde la que se podría observar al menos una casilla desconocida.

## Terreno, representación y generación

**Familia**. Conjunto de tipos visuales con una función semejante en el paisaje, como árboles o edificios.

**Tipo visual**. Tipo reconocible de elemento del mundo, como pino, roble o molino. Es independiente de cuántos dibujos y ejemplares tenga.
_Evitar_: objeto para referirse indistintamente al tipo y al ejemplar.

**Variante**. Una apariencia distinta del mismo tipo visual que conserva su identidad, perspectiva y función.

**Sprite**. Imagen aislada de una variante, con fondo transparente y un punto de apoyo definido.

**Instancia**. Un ejemplar colocado en el mapa, con variante, posición y tamaño determinados.

**Punto de apoyo**. Punto donde el elemento toca el suelo. Sitúa el sprite en el mundo y determina qué elementos quedan delante o detrás.
_Evitar_: centro para indicar dónde plantar un árbol.

**Bosque denso**. Grupo de casillas arboladas conectadas por lados. Bloquea el movimiento terrestre en toda su huella. Las copas, los troncos y el sotobosque se componen como una sola masa.

**Huella**. Área de suelo ocupada por el elemento que puede impedir el paso del héroe. No equivale al tamaño de su copa ni al rectángulo de la imagen.

**Copa**. Parte aérea del árbol que puede cubrir visualmente otras instancias aunque sus huellas no se toquen.

**Bioma**. Entorno natural que determina qué tipos visuales pueden aparecer y con qué frecuencia.

**Terreno**. Suelo base de una casilla. Los tipos iniciales son pradera, tundra, nieve y desierto. Cada terreno tiene un aspecto de suelo y una asociación de vegetación compatible.

**Pradera**. Terreno de hierba templada con pinos, robles y abedules.

**Tundra**. Terreno frío de musgos y líquenes, con vegetación baja y dispersa. En esta representación usa abedules de porte enano.

**Nieve**. Terreno cubierto de nieve con coníferas nevadas.

**Desierto**. Terreno de arena con vegetación escasa; las palmeras representan zonas aptas para ellas, no un bosque continuo.

**Semilla**. Valor que identifica un resultado de sembrado reproducible para una receta y un catálogo determinados.

**Receta de sembrado**. Reglas que distribuyen instancias en un bioma, respetando caminos, distancias y variaciones permitidas.

**Referencia de estilo**. Imagen que fija el aspecto común de las piezas, sin convertirse necesariamente en una pieza del mapa.

**Contrato visual**. Condiciones compartidas de cámara, iluminación, escala, transparencia y encuadre que permiten combinar sprites.

**Lote de generación**. Grupo de variantes producidas bajo un mismo contrato y pendientes de revisión o incorporación al catálogo.

**Conjunto**. Varias piezas con anclajes propios que se seleccionan como una unidad, por ejemplo la ciudad.

**Costura**. Franja gráfica compartida por dos superficies vecinas. Mezcla los materiales sin modificar el coste de entrada.

## Relieve, agua y escenarios

**Zona**. Área de extensión variable a la que se asignan condiciones de terreno, clima, relieve y población de objetos.

**Relieve**. Forma del terreno que condiciona las casillas transitables, las pendientes y los lugares compatibles.

**Obstáculo**. Restricción de paso para un tipo de viajero sobre una casilla o una conexión concreta.

**Reserva de colocación**. Espacio que debe quedar disponible para que un objeto se pueda usar. El muelle ocupa una casilla de tierra y requiere una [reserva de 3 × 3](capitulos/generacion.md) sin obstáculos ni otras interacciones. Un camino es compatible.

**Corredor**. Secuencia reservada de casillas entre dos zonas que debe permanecer libre de bloqueos incompatibles.

**Cuerpo de agua**. Extensión conectada de agua con identidad y propiedades comunes que puede tocar varias zonas.

**Margen**. Lado de una casilla terrestre en contacto con agua. Sus materiales dependen del terreno y la pendiente locales. Es una referencia gráfica. Las interacciones corresponden a la casilla.

**Litoral**. Conjunto de márgenes y formas de contacto entre la tierra y un cuerpo de agua.

**Fiordo**. Entrada alargada de mar en un valle de origen glaciar con laderas abruptas.

**Delta**. Desembocadura modelada con depósito de sedimentos y varios brazos de salida.

**Estuario**. Desembocadura abierta al mar con influencia marina y transición de agua dulce a salada.

**Congelación**. Estado de la superficie del agua. La posibilidad de cruzarla se asigna por separado.

**Siembra**. Distribución de instancias en posiciones compatibles con las condiciones del escenario.

**Escenario**. Combinación de zonas, estado inicial, lugares, restricciones, eventos y objetivos de una partida.

## Propiedades y acceso costero

**Objeto del mapa**. Instancia o conjunto situado en el escenario, con una posición y una función. Una mina ocupa una huella y ofrece una visita en su acceso.

**Perfil de movilidad**. Conjunto de condiciones que un actor necesita para usar una superficie o conexión. Por ejemplo, un carro exige continuidad de camino y un barco requiere agua abierta libre.

**Permiso de paso**. Autorización para cruzar una conexión desde un origen en un modo de desplazamiento determinado. El coste se calcula después de comprobar el permiso.

**Costa amarrable**. Casilla terrestre con muelle. Tiene una única casilla de agua frente a la plataforma.

**Costa no amarrable**. Casilla de costa sin muelle. Impide arrimar el barco, aunque se pueda navegar por delante.

**Muelle**. Destino de amarre y desembarco identificado por tablones, cuatro postes y un ancla. Tiene una sola plaza para barcos y una casilla de tierra para el pasajero.

**Calado**. Profundidad que necesita una embarcación. En esta edición, todos los barcos comparten la misma red de agua abierta.

**Arrimar**. Aproximar el barco al muelle dentro de la orden de amarre. Mantiene la posición lógica en el agua.

**Amarrar**. Ocupar la plaza del muelle elegido. El barco permanece en la casilla de agua desde la que llegó.

**Desembarcar**. Pasar al pasajero desde el barco amarrado a la casilla terrestre del muelle cuando está libre.

**Zarpar**. Dejar el amarre al completar el primer paso por agua desde la posición del barco.

Ver la [ficha de propiedades del terreno](capitulos/propiedades.md).

**Perfil de uso**. Funciones reconocibles de una casilla para un actor dado. Se mantienen con independencia de la dirección de llegada. Un cierre temporal o la presencia de otro actor pueden limitar la disponibilidad.

## Escala de exploración

**Escala fija 1:1**. Cada unidad del mapa ocupa un píxel del archivo final y un píxel CSS en la vista de exploración. La cámara puede desplazarse y mantiene esa relación.

**PPI**. Píxeles por pulgada que declara el archivo ráster en cada eje. La convención de producción es 96 PPI. Los monitores pueden tener otras densidades físicas.

**Píxel CSS**. Unidad de tamaño que usa la interfaz web. La pantalla puede emplear varios píxeles físicos para mostrarlo.

**Área útil del mapa**. Parte de la ventana disponible para ver terreno después de descontar la interfaz. Su tamaño determina cuántas casillas se ven.

**Cota del héroe**. Distancia vertical desde el apoyo entre los cascos hasta la coronilla o la punta del pendón. Excluye sombra y margen transparente. Ver [referencias visuales](capitulos/arte.md).

**Tamaño de mapa**. Extensión total del territorio en casillas. Los [formatos de escenario](capitulos/generacion.md) son S, M y L. La ventana muestra una parte del territorio a escala fija.

## Consulta y órdenes

**Consulta de destino**. Lectura gratuita de las acciones conocidas para una unidad y un objetivo. La [ficha de consulta](capitulos/consulta.md) muestra la acción, sus requisitos observables y el coste previsto sin modificar la partida.

**Destino fijado**. Objetivo que mantiene abierta la ficha al retirar el puntero o levantar el dedo. Se puede reemplazar o descartar sin consecuencias.

**Orden confirmada**. Instrucción que el jugador emite desde el control de una acción identificada. El juego comprueba su validez antes de ejecutarla. Una orden puede costar 0 PM.
