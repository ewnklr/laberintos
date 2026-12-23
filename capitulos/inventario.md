# Inventario visual

Catálogo de 144 tipos destinados a la producción de piezas independientes. Las variantes de un mismo tipo conservan las reglas de juego. La lámina de pradera fija la pincelada. La [dirección de luz del mapa](arte.md) se aplica a todas las piezas, incluidas las variantes de una misma especie. Los objetos y construcciones opcionales no habilitan por sí mismos una acción en el escenario inicial.

## Relaciones de la ontología

| Origen | Relación | Destino y cardinalidad | Restricción |
|---|---|---|---|
| Tipo | admite | 1 o más variantes | La variante conserva huella, conectores y función |
| Instancia | realiza | 1 tipo con 1 variante | Identidad estable dentro del mapa |
| Conjunto | compuesto de | 1 o más instancias | Un padre por pieza, sin ciclos. Las piezas internas heredan interacción |
| Volumen | ocupa | 1 o más celdas | Sólo el conjunto exterior aporta colisión. Se admite superposición declarada de puente y agua |
| Celda | linda con | 0 a 4 lados y 0 a 4 diagonales | Simétrica. La diagonal sólo afecta esquinas y marcha |
| Camino | conecta | 0 a 4 lados | Cada conector exige retorno. La boca de salida al borde del mapa termina allí |
| Lugar | permite visita en | 1 o más accesos | Acceso exclusivo transitable al lado del recinto o tocando su esquina, con paso legal. La escalera es parte del acceso |
| Jugador | controla | 1 ciudad y varios lugares | Las ruinas sólo se exploran. El control persiste al agotarse la recompensa |
| Posta | requiere | 1 lugar y 1 ruta de carros al fundar | Máximo una por lugar, según el escenario |
| Posta enlazada (extensión futura) | produce | 1 de ámbar por cierre productivo | Varios recorridos al mismo lugar cuentan una vez |
| Copa o arco | oculta | 0 o más apoyos | Ocultar no modifica ocupación |
| Héroe | equipa | 0 o 1 par de botas | Una ranura de pies. La pala es una herramienta del inventario |
| Margen | mezcla | 1 casilla terrestre y 1 de agua | Costura visual que conserva el uso de las dos casillas |
| Casilla terrestre costera | admite | 0 o 1 muelle | Requiere una [reserva despejada de 3 × 3](generacion.md) y conexión por agua y tierra |
| Muelle | recibe | 0 o 1 pasajero en tierra a la vez | La casilla de la plataforma es también la salida |
| Muelle | da amarre a | 0 o 1 barco | El barco sigue en su casilla de agua hasta zarpar |

## Tipos visuales de base

El peso se escribe entre paréntesis. Primero se filtran opciones compatibles con la facción, posición, orientación y estado. Después se ponderan sus alternativas. Una única opción es fija. Una casilla sin detalle conserva el coste de su suelo. Los nombres descriptivos son prospectivos. Los objetos ilustrados sin regla activa son referencias visuales.

| ID | Ítem | Capa | Función o condición | Variantes y pesos |
|---|---|---|---|---|
| `actor.jinete` | Jinete y capa | actor | móvil | capa corta (1) |
| `actor.montura` | Caballo | actor | móvil | castaño (3), alazán (1) |
| `agua.laguna` | Laguna | medio | sin paso terrestre libre | turquesa (3), agua oscura (2) |
| `agua.orilla` | Orilla | borde | mezcla | barro (3), cantos (2) |
| `artefacto.brujula` | Brújula | interfaz | equipable | rosa de latón (1) |
| `artefacto.herradura` | Herradura | interfaz | equipable | lazo azul (1) |
| `artefacto.sello` | Sello | interfaz | equipable | asta y lacre (1) |
| `borde.bioma` | Transición de terreno | borde | mezcla | moteado (3), lenguas (2) |
| `ciudad.aguja` | Pináculo | remate | F03 | cobre (2), nieve (1) |
| `ciudad.casa` | Casa interior | volumen | hereda | teja (3), entramado (2) |
| `ciudad.cupula` | Cúpula | remate | F04 | azulejo (3), cerámica (1) |
| `ciudad.escalera` | Escalinata | vía | acceso | granito (3), losa (2) |
| `ciudad.hastial` | Hastial sobre pilotes | volumen | F02 | césped (2), tablilla (1) |
| `ciudad.mercado` | Toldo del mercado | remate | hereda | rayas (2), lona (1) |
| `ciudad.muro` | Lienzo de muralla | volumen | hereda | almena (4), aspillera (1) |
| `ciudad.puerta` | Puerta y arco | volumen | hereda | dovelas (3), sillar (2) |
| `ciudad.techo` | Cubierta de torre | remate | hereda | pizarra (5), teja esmaltada (2) |
| `ciudad.torre` | Torre de flanco | volumen | hereda | lisa (2), saetera (3) |
| `efecto.contacto` | Sombra de contacto | sombra | decoración | difusa (1) |
| `flora.abedul` | Abedul | volumen | bloquea | birch-a (1) |
| `flora.abeto` | Abeto nevado | volumen | bloquea | snow-pine-a (1) |
| `flora.esparto` | Esparto | detalle | desierto | mata (3), paja seca (2) |
| `flora.flores` | Mancha floral | detalle | decoración | blanca (5), amarilla (3), malva (2) |
| `flora.junco` | Junco | detalle | decoración | enea (4), caña (2) |
| `flora.liquen` | Liquen | detalle | tundra | cobre (3), verde gris (2) |
| `flora.nenufar` | Nenúfar | detalle | sólo agua dulce tranquila | blanco (3), hoja (2) |
| `flora.palmera` | Palmera | volumen | bloquea | palm-a (1) |
| `flora.pino` | Pino | volumen | bloquea | pine-a (5), pine-b (3), pine-c (2) |
| `flora.roble` | Roble | volumen | bloquea | ancho (1), inclinado (1) |
| `flora.seto` | Matorral | detalle | decoración | chaparro (4), extendido (2), baya (1) |
| `interfaz.alcance` | Contorno de alcance | interfaz | estado | muesca (1) |
| `interfaz.cierre` | Sol de cierre | interfaz | estado | disco (1) |
| `interfaz.destino` | Anillo de llegada | interfaz | estado | bronce (1) |
| `interfaz.minimapa` | Minimapa | interfaz | estado | comarca (1) |
| `interfaz.panel` | Panel de ciudad o sitio | interfaz | estado | madera y bronce (1) |
| `interfaz.retrato` | Retrato | interfaz | por facción | busto (1) |
| `interfaz.ruta` | Herradura de ruta | interfaz | estado | grabado (1) |
| `marca.pendon` | Pendón de facción | remate | estado | paño entero (4), paño gastado (1) |
| `molino.aspas` | Aspas y eje | remate | hereda | lino (4), lino remendado (1) |
| `molino.carga` | Barriles y cajones | detalle | hereda | tonel (3), caja (2) |
| `molino.carro` | Carro | volumen | hereda | cajón (2), sacos (3) |
| `molino.cuerpo` | Molino | volumen | hereda | piedra (4), madera (1) |
| `molino.trigo` | Trigal | detalle | decoración | espiga (3), gavillas (1) |
| `molino.valla` | Cerca | volumen | hereda | tabla (4), vara (2) |
| `peligro.grieta` | Grieta de hielo | volumen | bloquea | corta (3), ramificada (2) |
| `peligro.turbera` | Turbera abierta | volumen | bloquea | charca (2), cauce (1) |
| `recurso.ambar` | Ámbar | interfaz | saldo | gota (1) |
| `recurso.madera` | Madera | interfaz | saldo | haz (1) |
| `recurso.mineral` | Mineral | interfaz | saldo | bloque (1) |
| `recurso.oro` | Oro | interfaz | saldo | monedas (1) |
| `recurso.provision` | Provisión | interfaz | saldo | pan (1) |
| `roca.arenisca` | Risco de arenisca | volumen | bloquea | aguja (1), terraza (2) |
| `roca.canto` | Canto suelto | detalle | decoración | gris (4), ocre (2) |
| `roca.macizo` | Afloramiento | volumen | bloquea | laja (3), granito (2), cresta (1) |
| `sitio.atalaya` | Torre de observación | volumen | hereda | piedra clara (3), piedra con musgo (2) |
| `sitio.bocamina` | Bocamina | volumen | hereda | vigas (2), arco (1) |
| `sitio.torno` | Torno de pozo | volumen | suelo firme | rueda de madera y cobertizo (1) |
| `sitio.carreta` | Carreta de posta | volumen | estado | de lona (1), de tablas (2) |
| `sitio.cofre` | Cofre | volumen | estado | herrajes (1) |
| `sitio.columnas` | Ruinas | volumen | hereda | dintel (3), fuste partido (2) |
| `sitio.posta` | Puesto de relevo | remate | estado | marquesina (1) |
| `suelo.desierto` | Desierto | suelo | coste 3 | arena (6), estrías (3), costra salina (1) |
| `suelo.nieve` | Nieve | suelo | coste 4 | polvo (6), costra (3), ventisquero (1) |
| `suelo.pradera` | Pradera | suelo | coste 2 | hierba corta (6), trébol (3), calva (1) |
| `suelo.tundra` | Tundra | suelo | coste 3 | musgo (5), turba (3), liquen (2) |
| `via.arcen` | Banquina | borde | mezcla | hierba rala (5), grava fina (3), tierra (2) |
| `via.cruce` | Cruce | vía | coste 1 | pisoteado (4), grava suelta (1) |
| `via.lecho` | Tierra apisonada | vía | coste 1 | seca (6), pedregosa (3), húmeda (1) |
| `via.puente` | Puente | vía | coste 1 | madera (2), cantería (1) |
| `via.rodera` | Rodera | detalle | decoración | doble rota (4), marca tenue (3), canto visto (1) |
| `via.tablon` | Paso de tablones | vía | coste 1 | viejo (2), repuesto (1) |
| `via.umbral` | Umbral | vía | acceso | losas gastadas (3), adoquines (2) |
| `equipo.botas` | Botas de marcha | interfaz | pies | cuero (1) |
| `herramienta.pala` | Pala | interfaz | inventario | madera (1) |
| `superficie.pantano` | Pantano | suelo | coste 4 | barro (2), juncos (1) |
| `recurso.disperso` | Carga | volumen | recogida | según recurso (1) |
| `marca.excavacion` | Suelo removido | detalle | agotado | surco (1) |
| `interfaz.desconocida` | Cobertura opaca | interfaz | sin información | opaca (1) |
| `interfaz.recordada` | Sombreado | interfaz | memoria | desaturado (1) |

## Relieve, agua y elementos asociados

Las alternativas sin peso indicado tienen peso 1 entre variantes de la misma huella y función. Los tipos de conjunto se resuelven al fijar la geografía. Una forma de costa no es una pieza de una sola casilla.

| ID | Ítem | Capa | Función o condición | Variantes |
|---|---|---|---|---|
| `relieve.montana` | Montaña | conjunto | huella y pasos | granito, caliza, nevada |
| `relieve.cordillera` | Cordillera | conjunto | agrupa cimas | continua, con pasos |
| `relieve.cima` | Cima | volumen | bloquea | aguda, redondeada |
| `relieve.cresta` | Cresta | volumen | bloquea | rocosa, nevada |
| `relieve.ladera` | Ladera | suelo | según pendiente | herbosa, pedregosa |
| `relieve.pie` | Pie de monte | borde | mezcla | cantos, arbustos bajos |
| `relieve.talud` | Talud | borde | según desnivel | grava, piedra |
| `relieve.cantil` | Acantilado | volumen | bloquea su casilla | roca, arenisca, hielo |
| `relieve.paso` | Paso de montaña | vía | corredor | roca, tierra, nieve |
| `relieve.desfiladero` | Desfiladero | conjunto | entre paredes | estrecho, ancho |
| `relieve.colina` | Colina | suelo | conserva coste | hierba, roca baja |
| `relieve.duna` | Duna | volumen | según huella | loma, cresta |
| `relieve.glaciar` | Glaciar | volumen | bloquea | lengua, frente |
| `relieve.volcan` | Volcán | conjunto | futuro | cráter, ladera |
| `peligro.lava` | Lava | superficie | futuro | flujo, costra |
| `peligro.grieta_larga` | Grieta de dos casillas | volumen | bloquea | recta, partida |
| `agua.mar` | Mar | medio | sin paso terrestre libre | verde, azul |
| `agua.lago` | Lago | medio | sin paso terrestre libre | claro, oscuro |
| `agua.rio` | Río | medio | curso dirigido | recta, meandro |
| `agua.afluente` | Afluente | medio | confluencia | estrecho, ancho |
| `agua.hielo_parcial` | Placas de hielo | superficie | bloquean | placas, bordes |
| `agua.hielo` | Hielo continuo | superficie | exige habilitación | azul, blanco |
| `via.paso_hielo` | Paso sobre hielo | vía | sólo héroe | marcas, hitos |
| `costa.playa` | Playa | borde | tierra baja | arena, cantos |
| `costa.fiordo` | Fiordo | conjunto | entrada de mar | flancos nevados, rocosos |
| `costa.bahia` | Bahía | conjunto | entrada de mar | abierta, protegida |
| `costa.delta` | Delta | conjunto | varios brazos | islas, bancos |
| `costa.estuario` | Estuario | conjunto | desembocadura marina | canal, marisma |
| `costa.isla` | Isla | conjunto | tierra rodeada | roca, sedimento |
| `costa.banco` | Banco de sedimentos | borde | según medio | limo, arena |
| `costa.marismas` | Marisma | superficie | agua o pantano de pradera o tundra | hierbas, barro |
| `costa.espuma` | Espuma | detalle | decoración | rompiente, ondas |
| `costa.ribera` | Ribera | borde | según margen | hierba, turba, hielo, arena |
| `sitio.oasis` | Oasis | conjunto | agua y margen | pozo, manantial |
| `sitio.pozo` | Pozo | volumen | inspección | piedra, madera |
| `sitio.aserradero` | Aserradero | volumen | productor | madera |
| `sitio.puesto` | Puesto comercial | volumen | referencia visual | toldo, pórtico |
| `via.estribo` | Estribo | borde | conector | roca, madera |
| `via.mojon` | Mojón | detalle | señal de acceso | piedra |
| `via.pasarela` | Pasarela | vía | coste 1 | tablas, troncos |
| `ciudad.pilote` | Pilote | volumen | hereda | madera |
| `ciudad.parapeto` | Parapeto | volumen | hereda | adobe, piedra |
| `ciudad.pergola` | Pérgola | remate | hereda | toldo, celosía |
| `ciudad.farol` | Farol | remate | decoración | ámbar |
| `actor.gualdrapa` | Gualdrapa | actor | por facción | cuatro cortes |
| `detalle.gavilla` | Gavilla | detalle | decoración | trigo, paja |
| `detalle.caja` | Caja | detalle | decoración | tablas |
| `detalle.tonel` | Tonel | detalle | decoración | madera |
| `interfaz.niebla` | Límite de visión | interfaz | memoria | recorte por casilla |
| `interfaz.consulta` | [Indicador de acción](consulta.md) | interfaz | unidad, objetivo y observación | caballo, caballo con puerta, mano, velero, ancla, pasarela, pala, cruz, interrogación |

## Recetas de referencia

El primer término de cada par es el anclaje, el segundo es el tipo. Los conjuntos definen el espacio que ocupan antes de elegir dibujos. Los elementos de estado se instalan sólo cuando corresponde. En estas recetas el identificador de anclaje es estable aunque cambie el orden de producción.

- **ciudad**. `muro` → `ciudad.muro`, `arco` → `ciudad.puerta`, `subida` → `ciudad.escalera`, `torre.oeste` → `ciudad.torre`, `torre.este` → `ciudad.torre`, `torre.alta` → `ciudad.torre`, `techo.oeste` → `ciudad.techo`, `techo.este` → `ciudad.techo`, `techo.alto` → `ciudad.techo`, `tejado` → `ciudad.casa`, `plaza` → `ciudad.mercado`, `insignia` → `marca.pendon`, `umbral` → `via.umbral`.
- **molino**. `cuerpo` → `molino.cuerpo`, `eje` → `molino.aspas`, `campo` → `molino.trigo`, `cerca` → `molino.valla`, `carro` → `molino.carro`, `carga` → `molino.carga`.
- **torre**. `cuerpo` → `sitio.atalaya`, `piedras` → `roca.canto`.
- **ruinas**. `norte` → `sitio.columnas`, `sur` → `sitio.columnas`, `maleza` → `flora.seto`, `tesoro` → `sitio.cofre`.
- **bosque**. `alto` → `flora.pino`, `medio` → `flora.roble`, `bajo` → `flora.seto`, `flores` → `flora.flores`, `roca` → `roca.macizo`.
- **laguna**. `agua` → `agua.laguna`, `orilla` → `agua.orilla`, `junco` → `flora.junco`, `canto` → `roca.canto`, `flor` → `flora.nenufar`.
- **cruce**. `suelo` → `suelo.pradera`, `base` → `via.lecho`, `nudo` → `via.cruce`, `borde` → `via.arcen`, `huellas` → `via.rodera`.
- **heroe**. `caballo` → `actor.montura`, `capa` → `actor.jinete`, `bandera` → `marca.pendon`, `apoyo` → `efecto.contacto`.
- **mina**. En roca, `boca` → `sitio.bocamina` y `roca` → `roca.macizo`. En llano, `pozo` → `sitio.torno`. Ambos usan `carga` → `molino.carro` y una casilla de acceso libre. Ver [soportes](relieve.md).
- **posta**. `toldo` → `sitio.posta`, `propietario` → `marca.pendon`, `carro` → `sitio.carreta`.
- **puente**. `tablero` → `via.puente`, `norte` → `via.umbral`, `sur` → `via.umbral`.

La receta ciudad representa F01. F02 usa dos hastiales laterales, pilotes y tablones en lugar de la torre central y la escalera pétrea. F03 eleva el pináculo central. F04 sustituye las tres cubiertas por cúpula baja y dos parapetos de adobe. Conservar el vano y el único umbral. Los pendones aplican el corte y la figura de la facción. Intercambiar norte y sur por oeste y este en el puente horizontal. Las cargas dispersas se retiran al entrar en su casilla. La carreta de posta sólo aparece con enlace.

## Bosque denso

En pradera, un árbol aislado ocupa una casilla. Cuando dos o más casillas de árboles comparten lados, forman una zona continua. El conjunto conserva las casillas ocupadas y comparte el dibujo del follaje. Dos árboles que sólo se tocan en diagonal quedan separados. Para cruzar en diagonal deben estar libres las dos casillas laterales.

| Tipo | Pieza | Capa | Función | Variante |
|---|---|---|---|---|
| `bosque.denso` | Conjunto de árboles | huella | bloquea el paso terrestre | forma de la zona |
| `bosque.copa` | Follaje superior | volumen | hereda | roble, copa al sol, pinos, mixta |
| `bosque.frente` | Grupo de troncos | volumen | hereda | robles, abedules, pinos, mixto |
| `bosque.sotobosque` | Pie del bosque | detalle | hereda | helechos, zarzas, raíces y rocas, acebo |

La [lámina de piezas](#storyboard--bosque-denso) reúne las doce variantes a escala del mapa. Las copas se superponen en el interior. Los troncos y el sotobosque delimitan el borde que mira al jugador. El sombreado de contacto sigue la zona entera para evitar juntas entre casillas. Una rama que sobresale deja transitable el suelo de al lado. La zona permite ver detrás dentro del radio de visión.

Comparar el [paso abierto](#storyboard--bosque-paso) con el [paso cerrado](#storyboard--bosque-cierre). Desde el jinete en (5, 7) se ve una franja de pasto de una casilla de ancho. Al ocupar (11, 7) se unen ambos bosques y se corta el cruce. La [huella del bosque](#storyboard--bosque-huella) muestra sólo el bloqueo forestal del primer plano. Las cinco casillas doradas van de (9, 7) a (13, 7). La cuadrícula sólo se usa para revisar la composición.

## Bosque y aserradero

La [lámina de conjunto](#storyboard--bosque-aserradero) muestra doce piezas de pradera a escala de exploración. Cada árbol se apoya en el centro de una casilla. El roble ancho y el inclinado comparten huella. La semilla y las coordenadas del apoyo determinan cuál aparece. El renoval es decorativo.

| Tipo | Pieza | Capa | Función | Variante |
|---|---|---|---|---|
| `flora.renoval` | Árboles jóvenes | detalle | decoración | helecho |
| `aserradero.cobertizo` | Secadero | volumen | hereda | techo de tablas |
| `aserradero.carro` | Carro de troncos | volumen | hereda | dos ruedas |
| `aserradero.tablas` | Pila de tablas | detalle | hereda | dos durmientes |
| `aserradero.caballete` | Caballete | detalle | hereda | sierra de mano |
| `aserradero.tajo` | Tajo de leña | detalle | hereda | hacha |
| `aserradero.cerca` | Cerca | volumen | hereda | dos travesaños |

La rueda del [aserradero](#storyboard--aserradero) toca la orilla. La entrada queda en tierra firme, libre de carga. El patio comparte la interacción del productor. Las tablas y el carro del patio forman parte del edificio y se distinguen de los recursos sueltos. Las sombras de contacto se dibujan debajo de las ruedas, postes y raíces antes de ordenar los volúmenes por su apoyo vertical.

## Reglas de montaje

- Un archivo por variante y dirección. Registrar identificador, versión, SHA-256, vista, ancho y alto en píxeles, PPI por eje para archivos ráster, límites alfa, apoyo en píxeles desde la esquina superior izquierda, tamaño en el mundo, terreno, clase, familia, huella relativa, accesos, conectores, orden de pintado, peso y estados compatibles. Registrar el punto de unión de la pieza hija y el que ofrece la pieza madre. Ambos deben coincidir tras situarlas.
- Una celda (x,y) tiene centro (32x + 16, 32y + 16) en unidades de mapa. El exterior del tablero nunca es destino. Los apoyos de árbol, roca pequeña bloqueante y actor quedan en su centro. Masa de roca grande y grieta alargada ocupan dos celdas contiguas. Los adornos carecen de huella bloqueante. Ninguna raíz sobre acceso, calzada, agua o punto de partida. El héroe ocupa temporalmente su propio destino.
- El tablero de puente sustituye la superficie sobre agua en una hilera recta de hasta tres casillas. Permite entrar y salir sólo por sus dos extremos cardinales. Verificar ambos extremos antes de situarlo. Los puentes sobre el agua nunca admiten un salto diagonal. Los arcos de orilla y vallas dejan el vano libre. Los caminos sobre suelo firme permiten al jinete salir al campo.
- Producir cada orientación con idéntica luz. Una máscara por dirección de empalme. Los canales de lecho, rodadura y banquina se recortan con el mismo perfil en los dos lados del empalme. En una intersección de tres suelos recortar las máscaras por prioridad antes de mezclar, sin sumar opacidades dos veces. El borde exterior prolonga la textura bajo el marco.
- No voltear, deformar ni recolorear al cargar. La variante fija las dimensiones de la pieza antes de colocarla. El héroe conserva las mismas cotas en todas sus variantes. Un recorte transparente deja al menos 6 % libre a cada borde. Las sombras se componen por separado. El panel, las marcas de alcance y las luces de visita quedan fuera del cálculo de tránsito. El umbral y su señal se pueden seleccionar por teclado aunque se oculte su volumen.

## Piezas de acceso costero

| Tipo | Nombre | Capa | Condición de montaje | Variantes de referencia |
|---|---|---|---|---|
| `costa.muelle` | Muelle | infraestructura | Plataforma terrestre, dos pares de postes y ancla visibles | madera clara, madera oscura |
| `costa.poste` | Poste de amarre | apoyo | Parte del muelle sin acción propia | madera clara, oscura |
| `actor.barco` | Embarcación | actor | Apoyo en el centro del agua incluso al amarrar | casco claro, casco oscuro |
| `interfaz.amarre` | Indicador de acceso | interfaz | Conserva la silueta del muelle e indica disponibilidad | ancla, cabo |

La receta de la [lámina de amarre](propiedades.md) combina muelle → `costa.muelle`, poste → `costa.poste` y barco → `actor.barco`. La pared → `relieve.cantil` se sitúa fuera de la reserva. En una ribera sin muelle se excluyen postes de amarre y anclas decorativas. El indicador → `interfaz.amarre` debe leerse a tamaño de juego sin activar la selección.

El [muelle en escorzo](#storyboard--muelle-v2) mantiene el mismo acceso y la misma plaza de agua. El entablado se dibuja en diagonal dentro de los 32 × 32 px para exponer el canto frontal y un lateral. Los cuatro pilotes se mantienen verticales y el cabo llega al pilote del fondo. La inclinación de los tablones no habilita una maniobra diagonal.

## Plantilla del héroe de exploración

El [plano de escala fija](arte.md) rige en cada entrega de la receta **heroe**, incluidas las pruebas junto a otras piezas del mapa. La densidad de todos los archivos ráster de exploración es 96 PPI en ambos ejes.

- Usar un lienzo transparente de 128 × 128 px por fotograma. Origen arriba a la izquierda, eje vertical hacia abajo. El apoyo local entre los cascos está en (64, 112). La coronilla queda en y = 48 y la punta del asta en y = 16. El ancho visible depende de la orientación del caballo.
- Registrar montura, jinete, capa y pendón sobre el mismo lienzo y apoyo. Dejar al menos 8 px transparentes por borde. Medir el conjunto antes de superponer copas o arcos. Componer la sombra de contacto de 24 × 9 px por separado.
- En reposo, alinear el apoyo con el centro de la casilla. Por ejemplo, para (3, 5) el centro es (112, 176). La esquina superior izquierda del lienzo queda en (48, 64), la coronilla en y = 112 y el extremo del asta en y = 80. La figura sigue ocupando una casilla.
- Al variar dirección, terreno, facción, postura o semilla conservar cotas, apoyo y escala. Rechazar recortes automáticos, estiramientos, ajustes al ancho disponible y cambios de tamaño para compensar una puerta baja.

### Encargo de arte para el mapa

Componer a tamaño final con casillas de 32 × 32 px. Mantener 64 px entre cascos y coronilla y 96 px entre cascos y punta del pendón. Entregar a 96 PPI. Conservar estas medidas al variar el encuadre o añadir la interfaz. Usar la ilustración de concepto para la luz, el material y la pincelada. Comprobar las proporciones con el plano acotado.

### Control de entrega

Revisar la pieza en reposo y al paso dentro de una escena a tamaño final, junto a un árbol y una entrada. Exigir coordenadas de apoyo y cotas en la ficha de cada fotograma. Para PNG comprobar el bloque `pHYs` con 3780 píxeles por metro en ambos ejes y unidad metro. Se rechazan archivos con medidas incorrectas o sin la densidad especificada. Las láminas de concepto previas quedan fuera del catálogo de sprites aprobados.
