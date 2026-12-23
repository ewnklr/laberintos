# El paso del río

Laboratorio de cámaras para Laberintos, hecho con Godot 4.8 y el renderizador Compatibility. Las cuatro vistas usan una única lista de posiciones del valle. Sirve para evaluar cuánto terreno se ve, cómo se superponen los árboles y si el puente, las entradas y los recursos se reconocen a tamaño de juego. La animación se limita a los reflejos del río. El jinete permanece en el camino. Los turnos, la recolección y el combate quedan fuera de esta prueba.

## Primera comparación

1. Abrir `godot/project.godot` en Godot 4.8 y ejecutar con F5. Las texturas, la fuente y el modelo se obtienen con Git LFS.
2. La demo abre la diagonal a 22°. Pulsar **V** para comparar con la diagonal a 30° a la izquierda. Arrastrar el separador sobre el puente y el jinete. Se mantiene el giro de 45°.
3. Cerrar la comparación y alternar **3** y **4**. Para aislar el giro con una misma elevación, pasar de **2** a **3** y volver a pulsar **V**.
4. Activar la cuadrícula con **G** y detener el agua con **A**. Verificar la posición de los cascos, los accesos al puente y la puerta de la mina. Señalar una pieza o tocarla para ver su nombre y casilla.

| Vista | Tecla | Cámara | Huella de una casilla |
| --- | --- | --- | --- |
| Plano 2D | 1 | Norte arriba, posiciones sobre el plano | Cuadrado de 32 × 32 px |
| Norte 3D | 2 | Ortográfica, elevación 30°, giro 0° | Rectángulo de 32 × 16 px |
| Diagonal 30° | 3 | Ortográfica, elevación 30°, giro 45° | Rombo de 45,25 × 22,63 px entre puntas |
| Diagonal 22° | 4 | Ortográfica, elevación 22°, giro 45° | Rombo de 45,25 × 16,95 px entre puntas |

En la tercera vista el rombo tiene proporción 2:1. La proyección es dimétrica. La elevación se mide desde la horizontal. Con la ventana completa, 22° es el menor ángulo entero que conserva el centro inicial sin mostrar el exterior del terreno. En esta vista las casillas ocupan menos altura y el desplazamiento se limita antes al acercarse a los bordes. Estas alternativas sirven para discutir la [especificación del mapa](../capitulos/arte.md), que sigue vigente.

Arrastrar el terreno desplaza la cámara. En ventanas anchas también se puede pulsar o arrastrar dentro del minimapa. **C** o **Inicio** vuelve al puente. **S** alterna las sombras. Las flechas izquierda y derecha recorren las cámaras. **Esc** cierra el comparador y la selección. La inspección tiene en cuenta la transparencia de cada pieza. Se puede fijar una etiqueta con un clic o con un toque y soltarla tocando suelo libre.

## Escala y representación

El área de observación mide 736 × 480 píxeles lógicos. Si falta espacio se recorta el campo visible y se conserva la escala. Los PNG de producción se generan a 96 PPI. El navegador compensa la densidad del dispositivo al dibujar la interfaz y usa muestreo puntual para presentar el mapa. En pantallas con factores enteros de 2 o 3, un píxel del plano ocupa un bloque uniforme de 2 × 2 o 3 × 3. No hay control de zoom.

- El suelo mide 1600 × 1600 unidades, una muestra de 50 × 50 casillas para comparar cámaras. Los tamaños de escenario definidos en el atlas se mantienen.
- El norte corresponde a la dirección negativa del segundo eje. Para la vista 3D se rota el desplazamiento del suelo según el giro y se multiplica su segunda componente por el seno de la elevación. El desplazamiento por arrastre invierte esa transformación. En los bordes, el centro se limita al área que pueden mostrar ambas cámaras.
- El jinete usa la pieza del atlas a 64 px hasta la coronilla y 96 px hasta el asta. Cada sprite se orienta a cámara y tiene su propio punto de apoyo. El jinete conserva el frente pintado. Los talleres y los árboles cambian de región según la proyección. Las figuras usan muestreo puntual sin mipmaps. A 22° cada fila de pantalla abarca 2,67 texeles del suelo. El shader de terreno integra tres muestras lineales sólo en el eje comprimido, con pesos 0,23, 0,54 y 0,23.
- El puente es un modelo de 5770 triángulos con color por vértice y normales por cara. Su proyección frontal también sirve como sprite en la vista plana. Cada cámara 3D tiene su propia máscara para señalar el puente. Los huecos de los arcos dejan ver el río. La iluminación de la malla se calcula en el espacio de la cámara.
- [valle.json](godot/arte/valle.json) almacena la semilla, el vector de luz, el lado del terreno, las regiones `[x, y, ancho, alto, apoyoX, apoyoY]` y las instancias `[tipo, x, y]`. Para cada tipo con varias vistas, `proyecciones` identifica la región del plano, norte, diagonal a 30° y diagonal a 22°, en ese orden. El dibujo y la inspección consultan la misma región. El motor compone cada fotograma con esas piezas. El minimapa se genera por separado.

## Luz y definición a escala de juego

El sol se mantiene abajo a la derecha de la pantalla en las cuatro vistas. [sol.json](herramientas/sol.json) expresa la dirección hacia la fuente en unidades de mapa, con 0,66 a la derecha, 0,95 hacia el observador sobre el suelo y 1 de altura. Para un punto a una unidad del suelo, la sombra se desplaza 0,66 hacia la izquierda y 0,95 hacia el fondo antes de aplicar el escorzo. Con **S** se puede aislar la contribución de las sombras sobre el suelo.

- [Sombras](herramientas/sombras.cjs) proyecta los puntos de cada árbol, la planta y el tejado de los talleres, la silueta de las figuras planas y la malla del puente. La capa plana comprime la profundidad a la mitad. Las vistas 3D usan una capa por giro. A 22° y 30° la cámara proyecta la misma sombra diagonal. Los bordes de la grava y la hierba pequeña quedan pintados en el terreno común con la orientación intermedia entre los dos giros.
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

Abrir [Plano 2D](http://127.0.0.1:5093/?variant=A), [Norte 3D](http://127.0.0.1:5093/?variant=B), [Diagonal 30°](http://127.0.0.1:5093/?variant=C) o [Diagonal 22°](http://127.0.0.1:5093/?variant=D). La web utiliza la plantilla estándar del motor, WebAssembly y WebGL 2 en un solo hilo. La interfaz está dibujada en Godot. El visor funciona sin servidor de juego y sin conexión al Storyboard.

En macOS con Apple Silicon se puede exportar una aplicación local con firma ad hoc, sin notarización.

```sh
mkdir -p laboratorio/salida
godot --headless --path laboratorio/godot --export-release Mac ../salida/Laberintos.app
codesign --verify --deep --strict laboratorio/salida/Laberintos.app
```

## Reproducir el arte y evaluar

La semilla 45271 produce 422 instancias y 54 regiones. Las cuatro vistas comparten las posiciones y el tamaño del mapa. Las texturas se generan antes de exportar el proyecto.

- [Edificios](herramientas/edificios.cjs) define el aserradero y el cobertizo en coordenadas locales. El origen es el centro del umbral. Para cada cámara 3D se proyectan los vértices de la estructura, las tejas, los tablones y la rueda con el mismo giro y elevación que el suelo. Se rasteriza a cuatro veces la resolución de destino y se reduce una vez. La vista plana conserva la ilustración original. La sombra 3D sigue la planta, los postes y la rueda.
- [Botánica](herramientas/arboles/botanica.cjs) agrupa las hojas con una orientación e iluminación común por rama. [Proyección](herramientas/arboles/proyeccion.cjs) resuelve la cobertura del mismo ejemplar a 22° y 30°, elimina píxeles opacos aislados y cierra huecos de uno o dos píxeles dentro del follaje. El plano y el norte comparten la copa de 30°. Las doce variantes conservan el pie del tronco.
- [Sembrado](herramientas/sembrar.cjs) excluye el agua, los caminos y los accesos. En el último paso comprueba la altura y anchura estimadas de cada copa en la diagonal baja. Si invade el centro de un recurso, un taller o un tajo, sustituye el árbol por un ejemplar joven de la misma especie en el mismo lugar. El cambio se aplica al mundo entero. Para evaluar otra distribución hay que cambiar la semilla y regenerar las texturas y las sombras.

Las herramientas usan Node.js 24. Instalar las dependencias de ambos directorios. El atlas usa Sharp nativo para los marcos. Para las piezas de mapa, `laboratorio/.npmrc` excluye los módulos nativos opcionales y el archivo de bloqueo fija Sharp 0.35.5 con resvg 0.48.1 en WebAssembly. El mismo dibujo SVG puede variar un píxel al recortarse con otro rasterizador. El generador aísla los procesos de mapa de las rutas globales de Node para que el entorno del equipo no cambie el resultado. La prueba de las seis proyecciones de los talleres compara la cobertura, el apoyo y el color opaco con cada región publicada.

El paso opcional `--puente` requiere Blender 5.0.1, a través de `blender` en el PATH o de la variable `BLENDER`. Sin esa opción se conservan el GLB y las máscaras existentes.

```sh
npm ci --prefix series
npm ci --prefix laboratorio
node laboratorio/herramientas/generar.cjs
node --no-global-search-paths --test laboratorio/pruebas/*.test.cjs
godot --headless --path laboratorio/godot --import
godot --headless --path laboratorio/godot --script ../pruebas/motor.gd
```

Las pruebas validan la continuidad de los caminos, el área visible de las piezas principales, las dimensiones del atlas, el modelo, las cuatro proyecciones, su inversa, los bordes, las capas y los objetos identificables. [Lectura](pruebas/lectura.test.cjs) mide el ángulo de las cumbreras sobre los píxeles finales. En diagonal, la pendiente esperada es el seno de la elevación y se toleran 2° de diferencia angular. Para las copas se cuenta la fracción de píxeles interiores cuya luminancia difiere más de 36 niveles de la mediana de sus ocho vecinos. El límite conjunto es 11 % en cada elevación. También se comprueban contraste, perforaciones y bordes. [Visibilidad](pruebas/visibilidad.cjs) calcula oclusiones a partir de las máscaras y del centro inicial. Cada taller y recurso de esta escena debe conservar al menos el 98 % visible en las cuatro cámaras. En caso de cambiar el arte hay que volver a exportar antes del recorrido web.

[Luz](pruebas/luz.test.cjs) compara la luminancia de ambos lados de las piezas y la opacidad de la sombra en zonas simétricas respecto del apoyo. Para estimar el detalle interior se mide cuánto difiere cada píxel opaco de la media de sus cuatro vecinos opacos. Las medias de los seis grupos deben estar entre 9 y 22 niveles sobre 255 y la mayor debe ser inferior a 1,65 veces la menor. El recorrido de navegador comprueba que menos del 3,5 % de los píxeles interiores del puente supera 232 niveles de luminancia en cada vista.

Con Playwright disponible en Node.js y Chrome instalado, el siguiente recorrido sirve la exportación temporalmente en la interfaz local, ejercita los controles y deja las capturas fuera del repositorio.

```sh
node laboratorio/pruebas/web.cjs laboratorio/salida/web
```

El recorrido compara los píxeles de cada lado del separador con las vistas independientes, señala la rueda del aserradero y los techos de los dos cobertizos tras arrastrar el mapa, comprueba la nitidez en dos densidades y usa eventos de toque emulados en vertical y horizontal. El segundo argumento opcional elige una carpeta para las capturas.

La distribución incluye las licencias de [Godot](godot/licencias/Godot-LICENSE.txt) y de la fuente [Alegreya](godot/licencias/OFL.txt).
