# La comarca

Laboratorio de cámaras para Laberintos, hecho con Godot 4.8 y el renderizador Compatibility. Las cinco vistas usan una única lista de posiciones del valle. Sirve para evaluar cuánto terreno se ve, cómo se superponen los árboles y si el puente, las entradas y los recursos se reconocen a tamaño de juego. La animación se limita a los reflejos del río. El jinete permanece en el camino. Los turnos, la recolección y el combate quedan fuera de esta prueba.

## Primera comparación

1. Abrir `godot/project.godot` en Godot 4.8 y ejecutar con F5. Las texturas, la fuente y el modelo se obtienen con Git LFS.
2. La demo abre **Mixta 30°**. Pulsar **V** o tocar **Comparar** (**Ver par** en teléfono) y arrastrar el separador. A la izquierda está el plano anterior. Observar el giro de la muralla, la plaza y la escalera. En vertical la comparación inicial centra la ciudad sin cambiar la escala. Al cerrar se recupera el encuadre sobre el jinete. Para comparar el aserradero, desplazar la vista hacia el este, al otro lado del puente, y alternar **1** y **5**.
3. Alternar **3** y **4** y pulsar **V** para comparar las elevaciones de 30° y 22° con un giro de 45°. Para comparar giros a la misma elevación, cerrar el comparador, pulsar **2**, **3** y luego **V**.
4. Activar la cuadrícula con **G** y detener el agua con **A**. Verificar la posición de los cascos, los accesos al puente y la puerta de la mina. Señalar una pieza o tocarla para ver su nombre y casilla.

| Vista | Tecla | Cámara | Huella de una casilla |
| --- | --- | --- | --- |
| Plano 2D | 1 | Norte arriba, posiciones sobre el plano | Cuadrado de 32 × 32 px |
| Norte 3D | 2 | Ortográfica, elevación 30°, giro 0° | Rectángulo de 32 × 16 px |
| Diagonal 30° | 3 | Ortográfica, elevación 30°, giro 45° | Rombo de 45,25 × 22,63 px entre puntas |
| Diagonal 22° | 4 | Ortográfica, elevación 22°, giro 45° | Rombo de 45,25 × 16,95 px entre puntas |
| Mixta 30° | 5 | Suelo norte arriba, relieve local por pieza | Cuadrado de 32 × 32 px |

En la tercera vista el rombo tiene proporción 2 a 1. La proyección es dimétrica. La elevación se mide desde la horizontal. En la vista a 22° las casillas ocupan menos altura y se ve más terreno. Estas alternativas sirven para discutir la [especificación del mapa](../capitulos/arte.md).

Arrastrar el terreno desplaza la cámara. En ventanas anchas también se puede pulsar o arrastrar dentro del minimapa. **C** o **Inicio** vuelve al encuadre de la ciudad. Para encontrar el molino, seguir el río hacia el norte por la orilla este. **S** alterna las sombras. Las flechas izquierda y derecha recorren las cámaras. **Esc** cierra el comparador y la selección. La inspección tiene en cuenta la transparencia de cada pieza. Se puede fijar una etiqueta con un clic o con un toque y soltarla tocando suelo libre.

## Perspectiva mixta

La referencia para el suelo es el [modelo de coordenadas del mapa de VCMI](https://github.com/vcmi/vcmi/blob/ef9dd96f8be24228e24a3d45d95d87face57e95f/client/mapView/MapViewModel.cpp#L16-L24). La elevación de 30° es una decisión visual de Laberintos. La grilla, el recorrido, la inspección y el minimapa usan los dos ejes del terreno sin comprimir. Un desplazamiento de 32 px equivale a una casilla en cualquiera de los dos ejes.

- La [ciudad](herramientas/ciudad.cjs) se compone con recortes de la lámina local del poblado. Las murallas y la plaza avanzan un píxel en vertical por cada dos en horizontal. Las torres mantienen su vertical. La escalera fija la ciudad al camino.
- El aserradero gira 36° alrededor de su umbral y los cobertizos, 24°. Los vértices de cada taller se proyectan con 30° de elevación. La sombra del tejado, los postes y la rueda sigue el mismo giro local. El puente y las copas ya tienen proyecciones a 30°. El jinete, los recursos y el molino conservan sus ilustraciones.
- En [Godot](godot/escena.gd), las dos vistas cuadradas comparten los mismos nodos 2D ordenados por la altura del apoyo en pantalla. Cambian las regiones del atlas, sus pivotes, las sombras y el minimapa. Las tres cámaras 3D conservan su proyección global.

## Escala y representación

La [ilustración de referencia](../arte/comarca.png) muestra cuatro regiones. El laboratorio toma un sector de pradera. La distancia entre los cascos y la punta del asta sirve de referencia de escala, unos 60 px en la ilustración y 96 px en el motor. Esto equivale a un acercamiento aproximado de 1,6 veces. El encuadre se obtiene colocando el jinete y el resto de las piezas a su resolución de juego.

El área de observación mide 736 × 480 píxeles lógicos. Si falta espacio se recorta el campo visible y se conserva la escala. Los PNG de producción se generan a 96 PPI. El navegador compensa la densidad del dispositivo al dibujar la interfaz y usa muestreo puntual para presentar el mapa. En pantallas con factores enteros de 2 o 3, un píxel del plano ocupa un bloque uniforme de 2 × 2 o 3 × 3. No hay control de zoom.

- El suelo mide 1600 × 1600 unidades, una muestra de 50 × 50 casillas para comparar cámaras. Los tamaños de escenario definidos en el atlas se mantienen.
- El norte corresponde a la dirección negativa del segundo eje. Para la vista 3D se rota el desplazamiento del suelo según el giro y se multiplica su segunda componente por el seno de la elevación. El desplazamiento por arrastre invierte esa transformación. Al abrir la escena, el centro se ajusta para que las esquinas de la ventana queden sobre el mapa. Durante el arrastre se permite ver el marco de la mesa en diagonal para poder llegar hasta las cuatro esquinas. En comparación ambas vistas se desplazan juntas.
- El jinete usa la pieza del atlas a 64 px hasta la coronilla y 96 px hasta el asta. Cada sprite se orienta a cámara y tiene su propio punto de apoyo. El jinete, la fortaleza y el molino conservan el frente pintado al girar la cámara. Los talleres y los árboles cambian de región según la proyección. Las figuras usan muestreo puntual sin mipmaps. A 22° cada fila de pantalla abarca 2,67 texeles del suelo. El shader de terreno integra tres muestras lineales sólo en el eje comprimido, con pesos 0,23, 0,54 y 0,23.
- El puente es un modelo de 5770 triángulos con color por vértice y normales por cara. Su proyección frontal también sirve como sprite en las dos vistas de suelo cuadrado. Cada cámara 3D tiene su propia máscara para señalar el puente. Los huecos de los arcos dejan ver el río. La iluminación de la malla se calcula en el espacio de la cámara.
- [valle.json](godot/arte/valle.json) almacena la semilla, el vector de luz, el lado del terreno, las regiones `[x, y, ancho, alto, apoyoX, apoyoY]` y las instancias `[tipo, x, y]`. Para cada tipo con varias vistas, `proyecciones` identifica la región del plano, norte, diagonal a 30°, diagonal a 22° y mixta, en ese orden. El dibujo y la inspección consultan la misma región. La tarjeta 3D se alinea al píxel más cercano en el plano de la cámara. En un empate se elige el píxel de la derecha o de abajo. Los apoyos conservan sus coordenadas de mundo y los objetos a igual profundidad se ordenan por siembra. El motor compone cada fotograma con esas piezas. El minimapa se genera por separado.

## Luz y definición a escala de juego

El sol se mantiene abajo a la derecha de la pantalla en las cinco vistas. [sol.json](herramientas/sol.json) expresa la dirección hacia la fuente en unidades de mapa, con 0,66 a la derecha, 0,95 hacia el observador sobre el suelo y 1 de altura. Para un punto a una unidad del suelo, la sombra se desplaza 0,66 hacia la izquierda y 0,95 hacia el fondo antes de aplicar el escorzo. Con **S** se puede aislar la contribución de las sombras sobre el suelo.

- [Sombras](herramientas/sombras.cjs) proyecta los puntos de cada árbol, la planta y el tejado de los talleres, la silueta de las figuras planas y la malla del puente. En las dos vistas cuadradas se acorta a la mitad la profundidad local de la sombra. Las vistas 3D usan una capa por giro. A 22° y 30° la cámara proyecta la misma sombra diagonal. Los bordes de la grava y la hierba pequeña quedan pintados en el terreno común con la orientación intermedia entre los dos giros.
- [Iluminación](herramientas/iluminar.cjs) trata la textura de cada material en su tamaño de salida. En las piezas pintadas aproxima el relieve a partir de la cobertura y la luminancia de píxeles vecinos. Conserva la transparencia original, el apoyo y la orientación. La luz de las copas se calcula con la geometría de ramas y hojas. En las vistas 3D del aserradero y los cobertizos se calcula la incidencia sobre los faldones y paredes antes del acabado.
- El puente almacena la piedra sin luz directa. Blender y [el shader de mampostería](godot/mamposteria.gdshader) usan los mismos coeficientes de luz ambiente, incidencia directa y cielo. Si cambia el sol hay que volver a generar también el puente con `node laboratorio/herramientas/generar.cjs --puente`, importar y exportar de nuevo. La orientación es fija durante la partida.

## Ejecutar y exportar

Ejecutar los comandos desde la raíz del atlas con Godot 4.8 en el PATH y las plantillas de exportación de la misma versión. Para ejecutar en el editor alcanza con la importación inicial.

```sh
git lfs pull
godot --headless --path laboratorio/godot --import
mkdir -p laboratorio/salida/web
godot --headless --path laboratorio/godot --export-release Web ../salida/web/index.html
python3 -m http.server 5093 --bind 127.0.0.1 --directory laboratorio/salida/web
```

Abrir [Mixta 30°](http://127.0.0.1:5093/?variant=E), [Plano 2D](http://127.0.0.1:5093/?variant=A), [Norte 3D](http://127.0.0.1:5093/?variant=B), [Diagonal 30°](http://127.0.0.1:5093/?variant=C) o [Diagonal 22°](http://127.0.0.1:5093/?variant=D). La web utiliza la plantilla estándar del motor, WebAssembly y WebGL 2 en un solo hilo. La interfaz está dibujada en Godot. El visor funciona sin servidor de juego y sin conexión al Storyboard.

En macOS con Apple Silicon se puede exportar una aplicación local con firma ad hoc, sin notarización.

```sh
mkdir -p laboratorio/salida
godot --headless --path laboratorio/godot --export-release Mac ../salida/Laberintos.app
codesign --verify --deep --strict laboratorio/salida/Laberintos.app
```

## Reproducir el arte y evaluar

La semilla 45271 produce 563 instancias, 330 de ellas árboles. El atlas de texturas contiene 87 regiones para 56 tipos de pieza y sus proyecciones. Las cinco vistas comparten las posiciones y el tamaño del mapa. Las texturas se generan antes de exportar el proyecto.

- [Edificios](herramientas/edificios.cjs) define el aserradero y el cobertizo en coordenadas locales. El origen es el centro del umbral. Para cada cámara 3D se proyectan los vértices de la estructura, las tejas, los tablones y la rueda con el mismo giro y elevación que el suelo. Se rasteriza a cuatro veces la resolución de destino y se reduce una vez. La vista plana conserva la ilustración original. La sombra 3D sigue la planta, los postes y la rueda.
- [Botánica](herramientas/arboles/botanica.cjs) agrupa las hojas con una orientación e iluminación común por rama. [Proyección](herramientas/arboles/proyeccion.cjs) resuelve la cobertura del mismo ejemplar a 22° y 30°, elimina píxeles opacos aislados y cierra huecos de uno o dos píxeles dentro del follaje. El plano, la mixta y el norte comparten la copa de 30°. Las veinte variantes conservan el pie del tronco. Hay cinco robles, cinco pinos y cuatro abedules adultos, más dos ejemplares jóvenes de cada especie.
- [Comarca](herramientas/comarca.cjs) prepara catorce piezas a partir de las láminas de [poblado](herramientas/originales/poblado.png), [roquedo](herramientas/originales/roquedo.png) y [sotobosque](herramientas/originales/sotobosque.png). Cada recorte define dimensiones, ancho de salida y punto de apoyo. La puerta y el cerco se apoyan donde termina su acceso. Se limpia el alfa residual antes de reducir a la escala del motor.
- [Terreno](herramientas/terreno.cjs) calcula el cauce, la laguna y cinco trazados. El camino principal cruza el río en el puente. La misma curva gobierna las rodadas, la grava y el espacio libre para la siembra. Las orillas combinan cantos, juncos y nenúfares.
- [Sembrado](herramientas/sembrar.cjs) parte de hitos fijos y distribuye árboles en 35 grupos con una especie dominante. Antes de aceptar una posición comprueba la distancia al agua, los accesos y las siluetas en las cuatro proyecciones del suelo que comparten las cinco vistas. Elige variantes según la distancia a ejemplares idénticos y completa los bordes con sotobosque y rocas. Para evaluar otra distribución se cambia `SEED` y se regeneran el manifiesto, las texturas y las sombras. El terreno y las construcciones se conservan.

Las herramientas usan Node.js 24. Instalar las dependencias de ambos directorios. El atlas usa Sharp nativo para los marcos. Para las piezas de mapa, `laboratorio/.npmrc` excluye los módulos nativos opcionales y el archivo de bloqueo fija Sharp 0.35.5 con resvg 0.48.1 en WebAssembly. El mismo dibujo SVG puede variar un píxel al recortarse con otro rasterizador. El generador aísla los procesos de mapa de las rutas globales de Node para que el entorno del equipo no cambie el resultado. La prueba de las ocho proyecciones de los talleres compara la cobertura, el apoyo y el color opaco con cada región publicada.

El paso opcional `--puente` requiere Blender 5.0.1, a través de `blender` en el PATH o de la variable `BLENDER`. Sin esa opción se conservan el GLB y las máscaras existentes.

```sh
npm ci --prefix series
npm ci --prefix laboratorio
node laboratorio/herramientas/generar.cjs
node --no-global-search-paths --test laboratorio/pruebas/*.test.cjs
godot --headless --path laboratorio/godot --import
godot --headless --path laboratorio/godot --script ../pruebas/motor.gd
```

Las pruebas validan la continuidad de los caminos, el área visible de las piezas principales, las dimensiones del atlas, el modelo, las cinco vistas, su inversa, los bordes, las capas y los objetos identificables. [Lectura](pruebas/lectura.test.cjs) mide el ángulo de las cumbreras sobre los píxeles finales. En diagonal, la pendiente esperada es el seno de la elevación y se toleran 2° de diferencia angular. Para las copas se cuenta la fracción de píxeles interiores cuya luminancia difiere más de 36 niveles de la mediana de sus ocho vecinos. El límite conjunto es 11 % en cada elevación. También se comprueban contraste, perforaciones y bordes. [Visibilidad](pruebas/visibilidad.cjs) calcula oclusiones a partir de las máscaras, tanto en el encuadre inicial como al desplazar la cámara. Los umbrales de la ciudad y el molino deben quedar libres. El límite de oclusión es del 8 % para la ciudad y del 6 % para el molino. Cada taller y recurso de esta escena debe conservar al menos el 98 % visible en las cinco vistas. En caso de cambiar el arte hay que volver a exportar antes del recorrido web.

[Luz](pruebas/luz.test.cjs) compara la luminancia de ambos lados de las piezas y la opacidad de la sombra en zonas simétricas respecto del apoyo. Para estimar el detalle interior se mide cuánto difiere cada píxel opaco de la media de sus cuatro vecinos opacos. Las medias de los grupos de materiales deben estar entre 9 y 22 niveles sobre 255 y la mayor debe ser inferior a 1,65 veces la menor. El recorrido de navegador comprueba que menos del 3,5 % de los píxeles interiores del puente supera 232 niveles de luminancia en cada vista.

Con Playwright disponible en Node.js y Chrome instalado, el siguiente recorrido sirve la exportación temporalmente en la interfaz local, ejercita los controles y deja las capturas fuera del repositorio.

```sh
node laboratorio/pruebas/web.cjs laboratorio/salida/web
```

Las [pruebas de ciudad](pruebas/ciudad.test.cjs) miden las pendientes opuestas de la muralla y la escalera, recorren el acceso desde el portal y comprueban el recorte contra la región publicada.

En las cinco vistas el recorrido compara los píxeles opacos visibles de las piezas con la captura del navegador. Se excluyen la transparencia parcial, el marco y la malla iluminada del puente. Debe haber menos de un desvío de más de 15 niveles en cualquier canal por cada 10 000 píxeles medidos. También compara los píxeles de cada lado del separador con las vistas independientes, señala la rueda del aserradero y los techos de los dos cobertizos tras arrastrar el mapa, comprueba la nitidez en dos densidades y usa eventos de toque emulados en vertical y horizontal. Al volver a vertical se comprueba el encuadre original píxel por píxel. El segundo argumento opcional elige una carpeta para las capturas.

La distribución incluye las licencias de [Godot](godot/licencias/Godot-LICENSE.txt) y de la fuente [Alegreya](godot/licencias/OFL.txt).
