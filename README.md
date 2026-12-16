# Laberintos

Atlas de diseño de un juego de estrategia por turnos. El contenido abarca reglas de exploración, marco narrativo, ontología del mapa y dirección visual. El repositorio contiene el lector web y su documentación. La simulación del juego queda fuera de alcance.

![Mapa de referencia con cuatro regiones](arte/comarca.png)

## Leer y comentar

Abrir `index.html` con un navegador. También se puede iniciar un servidor estático desde la raíz con Python 3.

```sh
python3 -m http.server 5091 --bind 127.0.0.1
```

Abrir [la portada local](http://127.0.0.1:5091/). El buscador admite términos sin tildes y se abre con la tecla `/`. El índice conserva un enlace directo a cada capítulo y apartado.

- Seleccionar un fragmento de texto y pulsar **Comentar selección**.
- Abrir una lámina, pulsar **Marcar punto** y señalar el detalle con el cursor o el dedo. También se puede mover la marca con las flechas y confirmar con Enter.
- Usar **Notas** para volver a una referencia, copiar los comentarios o descargarlos. Las notas se guardan en el navegador para la dirección utilizada. No se sincronizan con el repositorio ni con otros dispositivos.

## Storyboard

En el [índice visual](http://127.0.0.1:5091/#storyboard), filtrar por Escenas, Assets, Pantallas o Animaciones. Los planos del muelle forman una secuencia. Las pantallas son propuestas de composición. Las animaciones tienen referencias estáticas pendientes de producción.

Abrir una pieza y usar la herramienta de anotación del navegador integrado para comentar sobre la imagen. **Copiar enlace** copia la dirección de la pieza. El visor mantiene la escala fija de las escenas y permite desplazarlas cuando falta ancho.

Las notas locales de versiones anteriores se consultan desde **Notas** en Láminas o en otro capítulo. **Ver referencia** abre la pieza y centra el área guardada cuando sus coordenadas son válidas. El cuaderno del atlas y las anotaciones del navegador se conservan por separado.

El catálogo se compone en `storyboard.py`. Para preservar los enlaces y las referencias anteriores, cada pieza conserva su clave al reordenarse. Una composición incompatible recibe otra clave.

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

Los capítulos Markdown son la fuente de los textos. Las ilustraciones de concepto se encuentran en `arte/`. El lector utiliza rutas relativas y se puede consultar sin conexión. Para regenerar la edición estática desde las fuentes locales se necesita Python 3.10 o posterior con las dependencias de `requirements.txt`.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python generar.py
.venv/bin/python -m unittest discover -s pruebas
```

Para verificar también la consulta y el encuadre del litoral, ejecutar con Node.js 22 o posterior desde la raíz del atlas.

```sh
node --test pruebas/*.test.js
```

Los cambios de contenido deben incluir el `index.html` resultante. Los nombres de capítulo y los títulos de sección forman los enlaces directos. Al reorganizarlos, comprobar las referencias existentes. Las pruebas verifican el documento y sus ejemplos. La evaluación del equilibrio requiere una partida futura.
