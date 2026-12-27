# La comarca

El mapa de exploración abre a 35° y ocupa toda la ventana. Las dos vistas de mapa y el laboratorio usan las mismas piezas, sombras y coordenadas. Esta prueba estudia la cámara, la escala y el apoyo de los objetos. El jinete permanece en el camino. Los turnos, la recolección y el combate quedan fuera de la prueba.

## Mapa directo en el navegador

Desde la raíz del proyecto, con Python 3.9 o posterior y Git LFS instalado, ejecutar

```sh
git lfs pull
python3 laboratorio/servir.py
```

Se abre [el valle a 35°](http://127.0.0.1:5093/). También se puede entrar [frente al molino](http://127.0.0.1:5093/?foco=molino) o [comparar el molino a 22°](http://127.0.0.1:5093/?angulo=22&foco=molino). Para elegir la interfaz o el puerto se admiten `--bind` y `--port`. El valor predeterminado de la interfaz es `127.0.0.1`. Con `--sin-abrir` el servidor imprime la dirección y deja la apertura a cargo del navegador. Para detenerlo, pulsar Ctrl+C.

| Acción | En la pantalla | Teclado |
| --- | --- | --- |
| Explorar | Arrastrar con el dedo o el ratón | Flechas, con Mayús para avanzar cuatro casillas |
| Identificar una pieza | Señalarla o tocarla. Tocar suelo libre para ocultar el nombre y la casilla | Esc oculta la etiqueta |
| Volver al jinete | Caballo | J o Inicio |
| Recorrer los molinos | Aspas | M |
| Alternar pantalla completa | Cuatro esquinas | F |
| Ver casillas, apoyos o sombras | | G, P o S |

El navegador carga [un documento SVG](pantalla/valle.svg) y [su controlador](pantalla/mapa.js) directamente por HTTP, sin página HTML, canvas ni WebAssembly. Cada pieza es una instancia SVG de una región del atlas PNG. El orden de pintura se determina por la coordenada vertical del apoyo y, en empates, por el orden de siembra. La inspección recorre las siluetas en orden inverso. Los huecos transparentes dejan seleccionar lo que hay detrás. Inspeccionar o desplazar la cámara mantiene al héroe en la misma casilla.

La vista conserva un píxel lógico por muestra y se adapta al área visible al girar el teléfono. Si el navegador limita el acceso a pantalla completa, el documento sigue ocupando toda la ventana disponible. En pantallas más grandes que la muestra, las orillas y los claros de pradera continúan fuera del valle con arboledas decorativas. Las casillas, los destinos y la inspección se limitan a las 50 × 50 casillas del valle. La animación del agua pertenece al laboratorio de cámaras.

El [generador del contorno](herramientas/contorno.cjs) prolonga el prado y los caminos hacia el exterior con el mismo campo de ruido y las tangentes de salida. La capa de terreno cubre 4608 × 2752 px. Por encima o por debajo del valle se prolongan las orillas del río. Antes de colocar un grupo de vegetación se comprueban la silueta y los límites de su sombra a ambas elevaciones. El SVG carga esas capas al llegar a los bordes y reutiliza las regiones de las piezas del valle. Los claros restantes se rellenan con una textura de hierba cuando la ventana excede la extensión preparada.

## Laboratorio de cámaras

Godot 4.8 y el renderizador Compatibility permiten comparar siete vistas de la misma región. Las vistas 1 a 5 comparten una composición. Las vistas 6 y 7 comparten otra, con edificios más chicos, más destinos y bosque más denso. Sirve para evaluar cuánto terreno se ve, cómo se superponen los árboles y si el puente, las entradas y los recursos se reconocen a tamaño de juego. La animación se limita a los reflejos del río.

### Comparar edificios en la exportación de Godot

Abrir la exportación con `?comparar=posta` o `?comparar=ciudad`. Las teclas **1** y **2** cambian de pieza. **J** muestra la pareja y **A** o **B** permite alternar sobre el mismo encuadre. En el teléfono se usan los botones equivalentes. **Mapa** o **Esc** vuelve a la vista de origen.

- **Posta** usa el mapa G de 35°. Observar los dos aleros, la cumbrera y el paso entre los cajones y el carro.
- **Ciudad** usa el mapa E de 30°. Observar el diámetro de las tres torres exteriores y el primer escalón sobre el camino.

A conserva la ilustración del atlas. B usa un modelo ortográfico con luz desde abajo a la derecha, proyectado antes de componer el mapa. Cambian también los materiales y algunos detalles de construcción. El suelo, la siembra, el orden de dibujo y el ancla del acceso son comunes dentro de cada pareja. Las imágenes son estáticas, sin reflejos animados. Cada una mide 736 × 480 px a 96 PPI. Las ventanas menores recortan el campo de visión a escala 1:1.

[El generador de láminas](herramientas/comparar.cjs) se ejecuta al final de la generación del atlas. Para validar que las cuatro imágenes se reproducen byte a byte, ejecutar desde la raíz `node --no-global-search-paths laboratorio/pruebas/comparacion.test.cjs --reproducir`. El recorrido web también compara muestras de la pantalla con las láminas, en pareja e individuales.

### Primera comparación de cámaras

1. Abrir `godot/project.godot` en Godot 4.8 y ejecutar con F5. Las texturas, la fuente y el modelo se obtienen con Git LFS.
2. La demo abre en **Mapa 35°**. Pulsar **V** o tocar **Comparar** (**Ver par** o **Par** en pantallas estrechas). A la izquierda aparece **Mapa 22°**. Arrastrar el separador desde la torre hasta la escalera. Cambia la cantidad de patio visible. El primer escalón permanece sobre el empedrado.
3. Activar **Apoyos** con **P**. Pasar el separador por los cascos del jinete. Arrastrar el terreno hacia la izquierda hasta ver ambas orillas y la rampa del aserradero. Alternar las sombras con **S** para revisar los contactos. Volver a activarlas, ocultar los apoyos con **P** y centrar con **C**.
4. Cerrar la comparación y alternar **6** y **7** para ver el efecto sobre toda la lámina. Para aislar un cambio de cámara global, pulsar **3**, **4** y **V**. Al abrir el comparador se fija la vista anterior a la izquierda y aparece la actual a la derecha. Para comparar las dos ciudades después de las diagonales, pulsar **Esc**, **5**, **7** y **V**. Entre esas composiciones también cambian el terreno y los objetos.
5. Activar la cuadrícula con **G**. Desactivar los reflejos con **A** para recuperar siempre el mismo fotograma del agua. Señalar una pieza o tocarla para ver su nombre y casilla. Cuando falta espacio para el pie, ambos datos aparecen en la etiqueta. La inspección usa la silueta de la vista que queda debajo del puntero.

| Vista | Tecla | Cámara | Huella de una casilla |
| --- | --- | --- | --- |
| Plano 2D | 1 | Norte arriba, posiciones sobre el plano | Cuadrado de 32 × 32 px |
| Norte 3D | 2 | Ortográfica, elevación 30°, giro 0° | Rectángulo de 32 × 16 px |
| Diagonal 30° | 3 | Ortográfica, elevación 30°, giro 45° | Rombo de 45,25 × 22,63 px entre puntas |
| Diagonal 22° | 4 | Ortográfica, elevación 22°, giro 45° | Rombo de 45,25 × 16,95 px entre puntas |
| Mixta 30° | 5 | Suelo norte arriba, relieve local por pieza | Cuadrado de 32 × 32 px |
| Mapa 22° | 6 | Norte arriba, relieve local a 22° | Cuadrado de 32 × 32 px |
| Mapa 35° | 7 | Norte arriba, relieve local a 35° | Cuadrado de 32 × 32 px |

En la tercera vista el rombo tiene proporción 2 a 1. La proyección es dimétrica. La elevación se mide desde la horizontal. En Diagonal 22° las casillas ocupan menos altura y se ve más terreno. Estas alternativas sirven para discutir la [especificación del mapa](../capitulos/arte.md).

Arrastrar el terreno desplaza la cámara. En ventanas anchas también se puede pulsar o arrastrar dentro del minimapa. **C** o **Inicio** vuelve al encuadre de la ciudad. En las vistas de mapa hay un molino al oeste de la ciudad. En el valle de las cinco primeras vistas hay que seguir el río hacia el norte por la orilla este. **S** alterna las sombras. Las flechas izquierda y derecha recorren las cámaras. **Esc** cierra el comparador y la selección. La inspección tiene en cuenta la transparencia de cada pieza. Se puede fijar una etiqueta con un clic o con un toque y soltarla tocando suelo libre.

## Mapa a 22° y 35°

El [manifiesto del mapa](godot/arte/aventura/valle.json) guarda un único conjunto de posiciones y dos proyecciones por modelo. El terreno se desplaza un píxel por unidad de mundo. La elevación afecta al **volumen local** de las piezas. Tras el giro de la planta, un punto local tiene desplazamiento este `x`, desplazamiento sur `y` y altura `z`. Para una elevación `a` medida desde la horizontal, su posición en pantalla respecto del apoyo es `(x, y sen(a) - z cos(a))`. El origen local siempre se proyecta en el apoyo.

- [La ciudad](herramientas/recinto.cjs) gira 38° en planta. Su origen es el primer escalón. El [render ortográfico](herramientas/proyeccion-recinto.cjs) calcula la profundidad, la luz directa y la sombra del mismo modelo en las dos tomas. La región ocupa 170 × 142 px a 22° y 170 × 148 px a 35°. La ciudad y el jinete son símbolos de mapa de distinta escala física. El acceso identifica el destino.
- El conjunto tiene 67 tipos de pieza. Hay [44 modelos de malla](herramientas/maquetas.cjs), veinte variantes de árboles, dos talleres y el puente de Blender. El aserradero gira 36° en planta, el cobertizo 24° y el puente mantiene el eje este-oeste.
- El [molino](herramientas/molino.cjs) ocupa 133 × 116 px a 35°. La escalera apoya sobre el ramal de tierra. Su altura supera la del aserradero (92 px) y queda por debajo de la ciudad (148 px). El [jinete](herramientas/jinete.cjs) mide 64 px hasta la coronilla y 96 px hasta el asta. La proyección de referencia a 35° usa la geometría original. Sólo en la comparación a 22° se multiplica la altura local del jinete por 0,90 antes de proyectar para conservar esas dos cotas. El penacho queda fuera de la medición de la coronilla.
- [Recursos](herramientas/bienes.cjs), [minas](herramientas/minas.cjs), [ruinas](herramientas/ruinas.cjs), [carros y cercas](herramientas/carpinteria.cjs), [rocas](herramientas/relieve.cjs) y [sotobosque](herramientas/sotobosque.cjs) se proyectan con la misma cámara local y el mismo sol que la ciudad. Cada familia controla sus materiales y la escala física de sus modelos.
- [Los apoyos](herramientas/apoyos.cjs) se expresan en píxeles relativos al origen de cada pieza. El árbol se fija en la raíz y los edificios en el acceso. La montura tiene cuatro contactos. El puente tiene dos, a 68 px del centro sobre cada orilla. También se registran los postes de la cerca y las ruedas y varas de los carros. Las sombras se preparan por elevación. El botón **Apoyos** usa esos mismos datos. En las vistas 1 a 5 señala el pivote de la pieza.
- [Los caminos](herramientas/pradera.cjs) y [la siembra](herramientas/arboledas.cjs) comparten el trazado de los accesos. Una única decisión de posición considera las dos siluetas. Las copas pueden superponerse en un bosque. Se descartan los ejemplares con menos de siete píxeles visibles en alguna de las dos vistas. Los hitos fijos quedan excluidos de ese descarte.

## Perspectiva mixta

La referencia para el suelo es el [modelo de coordenadas del mapa de VCMI](https://github.com/vcmi/vcmi/blob/ef9dd96f8be24228e24a3d45d95d87face57e95f/client/mapView/MapViewModel.cpp#L16-L24). La elevación de 30° es una decisión visual de Laberintos. La grilla, el recorrido, la inspección y el minimapa usan los dos ejes del terreno sin comprimir. Un desplazamiento de 32 px equivale a una casilla en cualquiera de los dos ejes.

- La [ciudad](herramientas/ciudad.cjs) se compone con recortes de la lámina local del poblado. Las murallas y la plaza avanzan un píxel en vertical por cada dos en horizontal. Las torres mantienen su vertical. La escalera fija la ciudad al camino.
- El aserradero gira 36° alrededor de su umbral y los cobertizos, 24°. Los vértices de cada taller se proyectan con 30° de elevación. La sombra del tejado, los postes y la rueda sigue el mismo giro local. El puente y las copas ya tienen proyecciones a 30°. El jinete, los recursos y el molino conservan sus ilustraciones.
- En [Godot](godot/escena.gd), el plano y la mixta comparten los mismos nodos 2D ordenados por la altura del apoyo en pantalla. Cambian las regiones del atlas, sus pivotes, las sombras y el minimapa. Las tres cámaras 3D conservan su proyección global.

## Escala y representación

La [ilustración de referencia](../arte/comarca.png) muestra cuatro regiones. El laboratorio toma un sector de pradera. La distancia entre los cascos y la punta del asta sirve de referencia de escala, unos 60 px en la ilustración y 96 px en el motor. Esto equivale a un acercamiento aproximado de 1,6 veces. El encuadre se obtiene colocando el jinete y el resto de las piezas a su resolución de juego.

El área de observación del laboratorio de Godot mide 736 × 480 píxeles lógicos. Si falta espacio se recorta el campo visible y se conserva la escala. Los PNG de producción se generan a 96 PPI. El navegador compensa la densidad del dispositivo al dibujar la interfaz y usa muestreo puntual para presentar el mapa. En pantallas con factores enteros de 2 o 3, un píxel del plano ocupa un bloque uniforme de 2 × 2 o 3 × 3. No hay control de zoom.

- El suelo mide 1600 × 1600 unidades, una muestra de 50 × 50 casillas para comparar cámaras. Los tamaños de escenario definidos en el atlas se mantienen.
- El norte corresponde a la dirección negativa del segundo eje. Para la vista 3D se rota el desplazamiento del suelo según el giro y se multiplica su segunda componente por el seno de la elevación. El desplazamiento por arrastre invierte esa transformación. Al abrir la escena, el centro se ajusta para que las esquinas de la ventana queden sobre el mapa. Durante el arrastre se permite ver el marco de la mesa en diagonal para poder llegar hasta las cuatro esquinas. En comparación ambas vistas se desplazan juntas.
- El jinete usa la pieza del atlas a 64 px hasta la coronilla y 96 px hasta el asta. Cada sprite se orienta a cámara y tiene su propio punto de apoyo. En las vistas 1 a 5 el jinete, la fortaleza y el molino conservan el frente pintado al girar la cámara. Los talleres y los árboles cambian de región según la proyección. Las figuras usan muestreo puntual sin mipmaps. En Diagonal 22° cada fila de pantalla abarca 2,67 texeles del suelo. El shader de terreno integra tres muestras lineales sólo en el eje comprimido, con pesos 0,23, 0,54 y 0,23.
- El puente es un modelo de 5770 triángulos con color por vértice y normales por cara. Su proyección frontal sirve como sprite en las cuatro vistas de suelo cuadrado. Cada cámara 3D tiene su propia máscara para señalar el puente. Los huecos de los arcos dejan ver el río. La iluminación de la malla se calcula en el espacio de la cámara.
- [valle.json](godot/arte/valle.json) almacena la semilla, el vector de luz, el lado del terreno, las regiones `[x, y, ancho, alto, apoyoX, apoyoY]` y las instancias `[tipo, x, y]`. Para cada tipo con varias vistas, `proyecciones` identifica la región del plano, norte, diagonal a 30°, diagonal a 22° y mixta, en ese orden. El dibujo y la inspección consultan la misma región. La tarjeta 3D se alinea al píxel más cercano en el plano de la cámara. En un empate se elige el píxel de la derecha o de abajo. Los apoyos conservan sus coordenadas de mundo y los objetos a igual profundidad se ordenan por siembra. El motor compone cada fotograma con esas piezas. El minimapa se genera por separado.

## Luz y definición a escala de juego

El sol se mantiene abajo a la derecha de la pantalla en las siete vistas. [sol.json](herramientas/sol.json) expresa la dirección hacia la fuente en unidades de mapa, con 0,66 a la derecha, 0,95 hacia el observador sobre el suelo y 1 de altura. Para un punto a una unidad del suelo, la sombra se desplaza 0,66 hacia la izquierda y 0,95 hacia el fondo antes de aplicar el escorzo. Con **S** se puede aislar la contribución de las sombras sobre el suelo.

- [Sombras](herramientas/sombras.cjs) proyecta los puntos de cada árbol, la planta y el tejado de los talleres, la silueta de las figuras planas y la malla del puente. En el plano y la mixta se acorta a la mitad la profundidad local de la sombra. Las vistas 3D usan una capa por giro. A 22° y 30° la cámara proyecta la misma sombra diagonal. Los bordes de la grava y la hierba pequeña quedan pintados en el terreno común con la orientación intermedia entre los dos giros.
- [Iluminación](herramientas/iluminar.cjs) trata la textura de cada material en su tamaño de salida. En las piezas pintadas aproxima el relieve a partir de la cobertura y la luminancia de píxeles vecinos. Conserva la transparencia original, el apoyo y la orientación. La luz de las copas se calcula con la geometría de ramas y hojas. En las vistas 3D del aserradero y los cobertizos se calcula la incidencia sobre los faldones y paredes antes del acabado.
- El puente almacena la piedra sin luz directa. Blender y [el shader de mampostería](godot/mamposteria.gdshader) usan los mismos coeficientes de luz ambiente, incidencia directa y cielo. Si cambia el sol hay que volver a generar también el puente con `node laboratorio/herramientas/generar.cjs --puente`, importar y exportar de nuevo. La orientación es fija durante la partida.

## Ejecutar y exportar el laboratorio de Godot

Ejecutar los comandos desde la raíz del atlas con Godot 4.8 en el PATH y las plantillas de exportación de la misma versión. Para ejecutar en el editor alcanza con la importación inicial. Si se usa el mismo puerto para la exportación y el mapa SVG, cerrar el primer servidor antes de iniciar el segundo.

```sh
git lfs pull
godot --headless --path laboratorio/godot --import
mkdir -p laboratorio/salida/web
godot --headless --path laboratorio/godot --export-release Web ../salida/web/index.html
python3 -m http.server 5093 --bind 127.0.0.1 --directory laboratorio/salida/web
```

Abrir [Mapa 35°](http://127.0.0.1:5093/index.html?variant=G), [Mapa 22°](http://127.0.0.1:5093/index.html?variant=F), [Mixta 30°](http://127.0.0.1:5093/index.html?variant=E), [Plano 2D](http://127.0.0.1:5093/index.html?variant=A), [Norte 3D](http://127.0.0.1:5093/index.html?variant=B), [Diagonal 30°](http://127.0.0.1:5093/index.html?variant=C) o [Diagonal 22°](http://127.0.0.1:5093/index.html?variant=D). La web utiliza la plantilla estándar del motor, WebAssembly y WebGL 2 en un solo hilo. La interfaz está dibujada en Godot. El visor funciona sin servidor de juego y sin conexión al Storyboard.

En macOS con Apple Silicon se puede exportar una aplicación local con firma ad hoc, sin notarización.

```sh
mkdir -p laboratorio/salida
godot --headless --path laboratorio/godot --export-release Mac ../salida/Laberintos.app
codesign --verify --deep --strict laboratorio/salida/Laberintos.app
```

## Reproducir el arte y evaluar

La semilla 45271 produce dos composiciones sobre el mismo cauce. Las texturas se generan antes de exportar el proyecto.

| Composición | Vistas | Instancias | Árboles | Tipos | Regiones |
| --- | --- | --- | --- | --- | --- |
| Valle | 1 a 5 | 563 | 330 | 56 | 87 |
| Mapa | 6 y 7 | 1362 | 964 | 67 | 134 |

[El generador de mapa](herramientas/aventura.cjs) parte de las piezas y la semilla del valle. Genera dos proyecciones, dos capas de sombras y dos minimapas. `proyecciones` identifica las dos regiones de cada tipo en el orden de `angulos`. `contactos` almacena los puntos relativos al apoyo para cada elevación. En `mascaras`, cada región guarda un bit por píxel de izquierda a derecha y de arriba abajo, con el bit menos significativo primero y codificación Base64. El bit se activa cuando el alfa es al menos 64 sobre 255. El contraste interior se regula por familia de materiales para que las juntas de la madera se distingan y el sotobosque tenga menos grano. En las copas se moderan los destellos aislados sin alterar la cobertura de la silueta. La prueba de siembra cambia la semilla y verifica que se conserven los primeros 65 hitos.

- [Edificios](herramientas/edificios.cjs) define el aserradero y el cobertizo en coordenadas locales. El origen es el centro del umbral. Para cada cámara 3D se proyectan los vértices de la estructura, las tejas, los tablones y la rueda con el mismo giro y elevación que el suelo. Se rasteriza a cuatro veces la resolución de destino y se reduce una vez. La vista plana conserva la ilustración original. La sombra 3D sigue la planta, los postes y la rueda.
- [Botánica](herramientas/arboles/botanica.cjs) agrupa las hojas con una orientación e iluminación común por rama. [Proyección](herramientas/arboles/proyeccion.cjs) resuelve la cobertura del mismo ejemplar a 22°, 30° y 35°, elimina píxeles opacos aislados y cierra huecos de uno o dos píxeles dentro del follaje. El plano, la mixta y el norte comparten la copa de 30°. Las veinte variantes conservan el pie del tronco. Hay cinco robles, cinco pinos y cuatro abedules adultos, más dos ejemplares jóvenes de cada especie.
- [Comarca](herramientas/comarca.cjs) prepara catorce piezas a partir de las láminas de [poblado](herramientas/originales/poblado.png), [roquedo](herramientas/originales/roquedo.png) y [sotobosque](herramientas/originales/sotobosque.png). Cada recorte define dimensiones, ancho de salida y punto de apoyo. La puerta y el cerco se apoyan donde termina su acceso. Se limpia el alfa residual antes de reducir a la escala del motor.
- [Terreno](herramientas/terreno.cjs) calcula el cauce, la laguna y cinco trazados. El camino principal cruza el río en el puente. La misma curva gobierna las rodadas, la grava y el espacio libre para la siembra. Las orillas combinan cantos, juncos y nenúfares.
- [Sembrado](herramientas/sembrar.cjs) parte de hitos fijos y distribuye árboles en 35 grupos con una especie dominante. Antes de aceptar una posición comprueba la distancia al agua, los accesos y las siluetas en las cuatro proyecciones del suelo que comparten las cinco vistas. Elige variantes según la distancia a ejemplares idénticos y completa los bordes del valle con sotobosque y rocas. Para evaluar otra distribución se cambia `SEED` y se regeneran el manifiesto, las texturas y las sombras. El terreno y las construcciones se conservan.

Las herramientas usan Node.js 24. Instalar las dependencias de ambos directorios. El atlas usa Sharp nativo para los marcos. Para las piezas de mapa, `laboratorio/.npmrc` excluye los módulos nativos opcionales y el archivo de bloqueo fija Sharp 0.35.5 con resvg 0.48.1 en WebAssembly. El mismo dibujo SVG puede variar un píxel al recortarse con otro rasterizador. El generador aísla los procesos de mapa de las rutas globales de Node para que el entorno del equipo no cambie el resultado. La prueba de las ocho proyecciones de los talleres compara la cobertura, el apoyo y el color opaco con cada región publicada.

El paso opcional `--puente` requiere Blender 5.0.1, a través de `blender` en el PATH o de la variable `BLENDER`. Sin esa opción se conservan el GLB y las máscaras existentes.

```sh
npm ci --prefix series
npm ci --prefix laboratorio
node laboratorio/herramientas/generar.cjs
node --no-global-search-paths --test laboratorio/pruebas/*.test.cjs
node laboratorio/pruebas/visibilidad.cjs
godot --headless --path laboratorio/godot --import
godot --headless --path laboratorio/godot --script ../pruebas/motor.gd
```

Las pruebas validan la continuidad de los caminos, el área visible de las piezas principales, las dimensiones del atlas, el modelo, las siete vistas, su inversa, los bordes, las capas y los objetos identificables. [Lectura](pruebas/lectura.test.cjs) mide el ángulo de las cumbreras sobre los píxeles finales. En diagonal, la pendiente esperada es el seno de la elevación y se toleran 2° de diferencia angular. Para las copas se cuenta la fracción de píxeles interiores cuya luminancia difiere más de 36 niveles de la mediana de sus ocho vecinos. El límite conjunto es 11 % en cada elevación. También se comprueban contraste, perforaciones y bordes. [Visibilidad](pruebas/visibilidad.cjs) calcula oclusiones a partir de las máscaras, tanto en el encuadre inicial como al desplazar la cámara. Los umbrales de la ciudad y el molino deben quedar libres. El límite de oclusión es del 8 % para la ciudad y del 6 % para el molino. Cada taller y recurso de esta escena debe conservar al menos el 98 % visible en las siete vistas. En caso de cambiar el arte hay que volver a exportar antes del recorrido web.

[Luz](pruebas/luz.test.cjs) compara la luminancia de ambos lados de las piezas y la opacidad de la sombra en zonas simétricas respecto del apoyo. Para estimar el detalle interior se mide cuánto difiere cada píxel opaco de la media de sus cuatro vecinos opacos. Las medias de los grupos de materiales deben estar entre 9 y 22 niveles sobre 255 y la mayor debe ser inferior a 1,65 veces la menor. El recorrido de navegador comprueba que menos del 3,5 % de los píxeles interiores del puente supera 232 niveles de luminancia en cada vista.

Para comprobar el arte publicado y la vista SVG, ejecutar las pruebas de reproducción y el recorrido de navegador desde la raíz. El recorrido necesita Chrome y Playwright disponible en Node.js. Arranca un servidor temporal, prueba ventanas de 320 × 568 a 3840 × 2160, gira las vistas táctiles, compara los píxeles del mapa con el atlas y comprueba que el documento abre sin canvas.

```sh
node --no-global-search-paths laboratorio/pruebas/maquetas.test.cjs --reproducir
node --no-global-search-paths laboratorio/pruebas/contorno.test.cjs --reproducir
node laboratorio/pruebas/pantalla.cjs
```

Para probar también la exportación de Godot, el siguiente recorrido sirve la exportación temporalmente en la interfaz local, ejercita los controles y deja las capturas fuera del repositorio.

```sh
node laboratorio/pruebas/web.cjs laboratorio/salida/web
```

Las [pruebas de mapa](pruebas/aventura.test.cjs) verifican el registro de la sombra en los contactos, la calzada, las áreas de los triángulos y la reproducción del color y el pivote de la ciudad para cada elevación. Las [pruebas de ciudad](pruebas/ciudad.test.cjs) miden las pendientes opuestas de la muralla y la escalera, recorren el acceso desde el portal y comprueban el recorte contra la región publicada.

En las siete vistas el recorrido compara los píxeles opacos visibles de las piezas con la captura del navegador. Se excluyen la transparencia parcial, el marco y la malla del puente con iluminación en tiempo real. Debe haber menos de un desvío de más de 15 niveles en cualquier canal por cada 10 000 píxeles medidos. También compara los píxeles de cada lado del separador con las vistas independientes, señala la rueda del aserradero y los techos de los dos cobertizos tras arrastrar el mapa, comprueba la nitidez en dos densidades y usa eventos de toque emulados en vertical y horizontal. Al volver a vertical se comprueba el encuadre original píxel por píxel. El segundo argumento opcional elige una carpeta para las capturas.

La distribución incluye las licencias de [Godot](godot/licencias/Godot-LICENSE.txt) y de la fuente [Alegreya](godot/licencias/OFL.txt).
