# Laberintos

Atlas de diseño de un juego de estrategia por turnos. El contenido abarca reglas de exploración, marco narrativo, ontología del mapa y dirección visual. El repositorio contiene el lector web y su documentación. La simulación del juego queda fuera de alcance.

![Mapa de referencia con cuatro regiones](arte/comarca.png)

Para recorrer el mapa, ejecutar `python3 laboratorio/servir.py` desde la raíz con las imágenes de Git LFS descargadas. [Abrir el valle](http://127.0.0.1:5093/) o [ir al molino](http://127.0.0.1:5093/?foco=molino). El mapa SVG ocupa la ventana a escala fija. **F** alterna la pantalla completa, **M** recorre los molinos y **J** vuelve al jinete. Arrastrar para explorar y tocar una pieza para identificarla. Ver los [controles y requisitos](laboratorio/README.md).

El [laboratorio de cámaras en Godot](laboratorio/README.md) muestra un sector de pradera a escala de juego. Abre en **Mapa 35°**. Con **V** se compara la misma escena a 22° y 35°, y con **P** se marcan las raíces, los umbrales, los estribos y los cascos. Las siete vistas permiten estudiar el plano, el relieve por pieza y la proyección del terreno completo. El motor compone cada escena con un suelo y objetos independientes a partir de una semilla fija.

## Leer y comentar

Para leer sin conexión, abrir `index.html`. Para editar el tablero privado, seguir los pasos de la sección **Mantener el atlas** y ejecutar desde la raíz del atlas en la Mac.

```sh
.venv/bin/python servidor.py
```

Abrir [la portada local](http://127.0.0.1:5091/). El buscador admite términos sin tildes y se abre con la tecla `/`. El índice conserva un enlace directo a cada capítulo y apartado.

- Seleccionar un fragmento de texto y pulsar **Comentar selección**.
- Abrir una lámina, pulsar **Marcar punto** y señalar el detalle con el cursor o el dedo. También se puede mover la marca con las flechas y confirmar con Enter.
- Usar **Notas** para volver a una referencia, copiar los comentarios o descargarlos. Las notas se guardan en el navegador para la dirección utilizada. No se sincronizan con el repositorio ni con otros dispositivos.

## Storyboard

En **Vista general**, pulsar **Storyboard** junto a **Marco narrativo** para abrir el [tablero local](http://127.0.0.1:5091/#storyboard). La superficie se desplaza arrastrando el fondo, con la rueda o con la herramienta **Mover el lienzo**. Mantener la barra espaciadora permite desplazar desde cualquier imagen. **Volver al centro** recupera el encuadre inicial. La lupa encuentra objetos por texto o nombre.

- Hacer doble clic sobre el fondo o una imagen y escribir. **Texto** y **Nota** también empiezan a escribir directamente. Pulsar Escape o tocar afuera para terminar. Los cambios se guardan en la Mac.
- Abrir **Láminas** y pulsar una pieza o arrastrarla hasta el lugar elegido. Las escenas del mapa permanecen a escala 1:1.
- Pegar texto, enlaces o imágenes. Para agregar archivos se puede usar **Referencia** o soltarlos sobre el tablero. Se admiten PNG, JPEG, WebP y GIF de hasta 16 MB y 48 megapíxeles. Los enlaces web se abren sólo al elegirlos.
- Arrastrar para mover. Seleccionar un objeto para responder a su lado, cambiar el tamaño cuando corresponda, copiar su enlace o quitarlo. Deshacer y rehacer funcionan durante la sesión. La flecha de una respuesta localiza el original.
- Abrir los jinetes, las minas, el muelle y la ruta desde **Láminas**. Usar **Ver original** y **Ver variante** para alternar. Si una pieza todavía no está en el tablero, el enlace la busca en la biblioteca.
- En **Notas** del resto del atlas, **Llevar al Storyboard** copia una nota al tablero conservando el original. Las marcas del navegador integrado siguen llegando al chat por separado.

### Versiones de bosque y aserradero

En **Láminas**, buscar «Bosque y aserradero» para ver el conjunto y las doce piezas sueltas. Al colocar una pieza, el tablero guarda una copia del PNG. **Siguiente**, **Anterior** y **Última** permiten comparar las versiones de una misma colocación. El primer paso hacia atrás se llama **Ver original**. Los enlaces y las notas permanecen en su versión.

Las escenas usan [apoyos y sombras por pieza](series/piezas.json) y [recetas de composición](series/escenas.json). La sombra general y la de contacto aceptan opacidades de 0 a 1. La semilla entera elige la variante de cada roble sin desplazar el apoyo. Cada receta parte siempre del fondo limpio de esa escena. Los planos miden 736 × 480 px a 96 PPI.

Buscar «Bosque denso» reúne doce piezas, el inventario y tres planos del paso. Las [huellas de bosque](series/masas.json) tienen 23 columnas por 15 filas. Cada `#` ocupa una casilla de bosque y cada `.` deja el terreno disponible para otras capas. El [catálogo](series/bosque.json) define el tamaño y apoyo de cada pieza. En la receta de prueba, `corredor` reserva el suelo visible y `paso` marca su tramo estrecho. Ambos usan columna inicial, fila y columna final inclusivas, con origen cero. La versión cerrada añade la coordenada `cierre`. Para recomponer los cinco planos públicos sin consultar datos privados, ejecutar `.venv/bin/python -B -m series.actualizar --estatico`.

Al ejecutar `generar.py` con un tablero local existente se recomponen las láminas de la serie y se revisan las colocaciones vinculadas. Si cambian los píxeles respecto de la última versión, se agrega una sola copia a la derecha en el primer espacio disponible. Quitar la primera o la última versión de una serie pausa su actualización. Las fotos pegadas, las comparaciones históricas y las láminas sin receta se conservan tal como están.

Para vincular una escena anterior, usar un archivo privado `series.json` junto a la base SQLite. El campo `laminas` asocia el identificador de cada imagen de origen con tres campos. En `imagen` se registra su SHA-256, en `escena` la receta (`bosque`, `taller`, `patio` o `inventario`) y en `fondo` la ruta al PNG sin las capas que agrega la receta. El inventario prescinde de fondo. Las claves opcionales de `globales` en ese archivo se aplican a los fondos vinculados. Las láminas públicas usan los parámetros del atlas. Mantener el archivo y los fondos privados fuera del repositorio.

### Almacenamiento y respuestas

El servidor Flask escucha en la dirección local de la Mac. El archivo SQLite predeterminado es `~/Library/Application Support/Laberintos/conversaciones.sqlite3`. Contiene textos, posiciones y referencias privadas. Debe mantenerse fuera del repositorio y de cualquier carpeta publicada. Para hacer una copia, detener las escrituras y copiar ese archivo. Al abrir el servidor por primera vez se trasladan los mensajes anteriores a notas independientes sin modificar el historial original. Quitar oculta el elemento. La edición estática conserva el catálogo de lectura sin datos privados.

Cada objeto tiene una versión de guardado. Los textos también tienen una revisión que cambia con la escritura. El tablero consulta novedades mientras está abierto. Si dos ventanas modifican el mismo texto, se conserva una copia para evitar que una versión reemplace la otra.

La herramienta de revisión local se ejecuta desde el directorio del atlas. `python3 lienzo.py pendientes` devuelve los textos pendientes y `python3 lienzo.py listar` permite consultar los objetos visibles y sus posiciones. Para responder, usar `python3 lienzo.py responder ID --revision WRITING` con el identificador y la revisión de escritura devueltos y el texto por entrada estándar. Se agrega una nota de Codex vinculada al original. Si la revisión ya cambió, volver a leer. La ejecución periódica se configura por separado en el equipo.

Para adjuntar una variante privada se usa el intérprete de la aplicación con Pillow. Añadir `--variante ARCHIVO --origen ID_ORIGINAL` al comando de respuesta. El origen es el objeto del tablero que contiene la pieza, distinto del texto que se contesta. Los planos requieren además `--mapa` y una imagen PNG de 736 × 480 px a 96 PPI sin giros ni reflejos por metadatos. La imagen y la respuesta se guardan juntas, sin cambiar los objetos previos. Una revisión obsoleta, una respuesta previa o una imagen inválida cancelan la operación completa.

## Consultar sin gastar movimiento

Abrir [Consulta del mapa](http://127.0.0.1:5091/#consulta). Probar el recorrido al molino y cambiar a Barco para comparar agua y muelle. La lámina sólo mantiene la selección de lectura. No ejecuta órdenes ni guarda una partida.

## Comparar las costas

Abrir [El muelle](http://127.0.0.1:5091/#laminas--costa-pradera). Activar **Medidas** y cambiar de terreno. En pantallas angostas se puede desplazar la lámina y volver al muelle con **Centrar**. Las notas se identifican por terreno. El boceto anterior está en el archivo al final de Láminas.

Los fondos y las dos figuras de `web/costa/` se usan a tamaño nativo. `generar.py` incorpora `escena.svg` en el documento para que las figuras usen las mismas rutas locales incluso sin servidor. `medidas.svg` es una capa opcional del lector.

## Lectura del terreno

En [Propiedades del terreno](http://127.0.0.1:5091/#propiedades) se puede comprobar la lectura del mapa a escala fija. Identificar el muelle y el agua de llegada antes de desplegar la respuesta. La opción **Ver sin color** permite comprobar si las siluetas bastan para orientarse. **Ver reserva de 3 × 3** muestra el espacio que se debe proteger al [colocar el muelle](capitulos/generacion.md).

## Escala de producción

Consultar la [lámina acotada del mapa](http://127.0.0.1:5091/#arte--la-escala-del-mapa) y la [especificación visual](capitulos/arte.md). La exploración usa una única escala 1:1. Las casillas miden 32 × 32 px y el héroe montado 64 px, 96 px con pendón. La densidad de los archivos ráster de producción es de 96 PPI en cada eje. Las ilustraciones de concepto de `arte/` se conservan como estudios, sin valor de medición.

## Guía de lectura

| Área | Capítulos |
|---|---|
| Diseño | [Marco narrativo](capitulos/marco.md), [alcance](capitulos/alcance.md) y [glosario](glosario.md) |
| Economía | [Calendario](capitulos/turnos.md), [recursos](capitulos/recursos.md) y [eventos](capitulos/eventos.md) |
| Exploración | [Movimiento](capitulos/movimiento.md), [visibilidad](capitulos/vision.md), [consulta](capitulos/consulta.md) y [rutas](capitulos/rutas.md) |
| Geografía | [Propiedades del terreno](capitulos/propiedades.md), [agua](capitulos/agua.md), [relieve](capitulos/relieve.md), [transiciones](capitulos/terreno.md) y [generación](capitulos/generacion.md) |
| Arte | [Facciones](capitulos/facciones.md), [referencias](capitulos/arte.md) e [inventario](capitulos/inventario.md) |
| Validación | [Casos de prueba](capitulos/casos.md) y [revisión del lector](pruebas/revision.md) |

## Mantener el atlas

Los PNG de `web/estudios/` usan Git LFS. Al clonar, comprobar que Git LFS esté instalado y ejecutar `git lfs pull` para materializar las piezas antes de abrir el atlas o ejecutar las pruebas.

Los capítulos Markdown son la fuente de los textos. Las ilustraciones de concepto se encuentran en `arte/`. El lector utiliza rutas relativas y se puede consultar sin conexión. Para regenerar el atlas y las series se necesita Python 3.10 o posterior y Node.js 22.12 o posterior. Para reconstruir sólo el HTML sin acceder al tablero ni usar Node.js, ejecutar `.venv/bin/python generar.py --estatico` después de instalar las dependencias de Python.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --prefix series
.venv/bin/python generar.py
.venv/bin/python -m unittest discover -s pruebas
```

Para verificar también la consulta, las conversaciones y el encuadre del litoral, ejecutar desde la raíz del atlas.

```sh
node --test pruebas/*.test.js
```

La evaluación de navegador requiere Chrome y Playwright para Node. Con esas dependencias disponibles, `PYTHON=.venv/bin/python node pruebas/recorrido.cjs` abre un navegador aislado, levanta la aplicación en un puerto temporal y verifica el flujo completo con una base descartable.

Los cambios de contenido deben incluir el `index.html` resultante. Los nombres de capítulo y los títulos de sección forman los enlaces directos. Al reorganizarlos, comprobar las referencias existentes. Las pruebas verifican el documento y sus ejemplos. La evaluación del equilibrio requiere una partida futura.
