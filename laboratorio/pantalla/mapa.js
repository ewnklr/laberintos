'use strict'

const raiz = document.documentElement
const porId = id => document.getElementById(id)
const recursos = porId('recursos')
const paisaje = porId('paisaje')
const ruta = '../godot/arte/aventura/'
const limitar = (n, min, max) => Math.max(min, Math.min(n, max))
const mover = (n, x, y) => n.setAttribute('transform', 'translate(' + x + ' ' + y + ')')

function agregar(padre, nombre, atributos) {
  const n = document.createElementNS(raiz.namespaceURI, nombre)
  for (const [k,v] of Object.entries(atributos)) n.setAttribute(k, v)
  padre.append(n)
  return n
}

const opciones = new URLSearchParams(location.search)
const grados = opciones.get('angulo') === '22' ? 22 : 35

function montar(datos) {
  const {ancho, angulos, sprites, proyecciones, piezas, atlas, mascaras} = datos
  const vista = angulos.indexOf(grados)
  if (vista < 0) throw Error('Proyección no disponible')
  const huellas = new Map()
  const valle = porId('valle')
  agregar(recursos, 'image', {id:'suelo', width:ancho, height:ancho, href:ruta+'suelo.png'})
  agregar(recursos, 'image', {id:'sombra', width:ancho, height:ancho, href:ruta+'sombras-'+grados+'.png'})
  agregar(valle, 'use', {href:'#suelo'})
  agregar(valle, 'use', {href:'#sombra'})
  agregar(valle, 'rect', {id:'grilla', width:ancho, height:ancho, fill:'url(#casilla)', visibility:'hidden'})
  agregar(recursos, 'image', {id:'atlas', width:atlas.ancho, height:atlas.alto, href:ruta+'piezas.png'})
  const figuras = piezas.map(([tipo,x,y]) => {
    const id = proyecciones[tipo][vista]
    const [u,v,w,h,ax,ay] = sprites[id]
    const referencia = 'pieza-' + id
    if (!porId(referencia)) {
      const simbolo = agregar(recursos, 'symbol', {id:referencia, viewBox:[u,v,w,h].join(' '), width:w, height:h})
      agregar(simbolo, 'use', {href:'#atlas'})
      huellas.set(id, atob(mascaras[id]))
    }
    return {tipo,x,y,huella:huellas.get(id),izq:x-ax,arriba:y-ay,w,h,href:'#'+referencia}
  }).sort((a,b) => a.y - b.y)
  for (const f of figuras) estampar(valle, f)
  return figuras
}

function estampar(grupo, f) {
  return agregar(grupo, 'use', {href:f.href, x:f.izq, y:f.arriba, width:f.w, height:f.h})
}

const nombres = {
  'carro-este':'Carro de troncos', torre:'Torre en ruinas', brujula:'Brújula', castillo:'Ciudad amurallada',
  molino:'Molino de viento', canto:'Bloque de granito', agujas:'Agujas de roca', tocon:'Tocón', tronco:'Tronco caído',
  granito:'Afloramiento de granito', laja:'Lajas', columnas:'Columnas en ruinas', dintel:'Portal en ruinas',
  flores:'Flores silvestres', puente:'Puente de piedra', desfiladero:'Mina', colina:'Galería', ladera:'Mina de montaña',
  pozo:'Pozo minero', carro:'Carro de troncos', tajo:'Tajo con hacha', ambar:'Ámbar', 'base-raices':'Raíces',
  r:'Roble', a:'Abedul', p:'Pino',
  j1:'Roble joven', j2:'Pino joven', j3:'Abedul joven',
  j4:'Roble joven', j5:'Pino joven', j6:'Abedul joven'
}

function nombre(tipo) {
  const clave = tipo.replace(/\d+$/, '').replace(/^base-/, '')
  return nombres[tipo] ?? nombres[clave] ?? (clave[0].toUpperCase() + clave.slice(1))
}

function identificar(figuras, x, y) {
  return figuras.findLast(f => {
    const dx = x - f.izq, dy = y - f.arriba
    if (dx < 0 || dy < 0 || dx >= f.w || dy >= f.h) return false
    const i = dy * f.w + dx
    return (f.huella.charCodeAt(i >> 3) & (1 << (i & 7))) !== 0
  })
}

const rotulo = porId('rotulo')
let aviso
function ocultar() {
  clearTimeout(aviso)
  rotulo.setAttribute('visibility','hidden')
}
function indicar(texto, x, y, ancho, alto, pie=y) {
  clearTimeout(aviso)
  const fondo = rotulo.querySelector('rect'), titulo = rotulo.querySelector('text')
  titulo.textContent = texto
  const margen = Math.ceil(titulo.getComputedTextLength() / 2) + 12
  fondo.setAttribute('x', -margen)
  fondo.setAttribute('width', margen * 2)
  // Reservar el rectángulo completo del objeto, incluido el pendón.
  const u = limitar(Math.round(x), margen + 6, ancho - margen - 6)
  const v = y >= 48 ? y - 29 : pie + 29
  mover(rotulo, u, limitar(Math.round(v), 20, alto-20))
  rotulo.setAttribute('visibility','visible')
}

async function iniciar() {
  async function leer(archivo) {
    const respuesta = await fetch(archivo)
    if (!respuesta.ok) throw Error('Mapa no disponible ('+respuesta.status+')')
    return respuesta.json()
  }
  const [datos,bosque] = await Promise.all([leer(ruta+'valle.json'),leer('bosques.json')])
  const tiposNaturales = new Set(bosque.tipos)
  const lado = datos.ancho
  const figuras = montar(datos)
  const jinete = figuras.find(f => f.tipo === 'jinete')
  const molinos = figuras.filter(f => f.tipo === 'molino').sort((a,b) => a.x - b.x)
  // El primer recurso de oro está junto al puente. Incluirlo en el
  // encuadre corto siempre que entren también las almenas de la ciudad.
  const oro = figuras.filter(f => f.tipo === 'oro').sort((a,b) =>
    Math.hypot(a.x-jinete.x,a.y-jinete.y) - Math.hypot(b.x-jinete.x,b.y-jinete.y))[0]
  const ciudad = figuras.find(f => f.tipo === 'castillo')
  const acciones = porId('acciones')
  porId('titulo').textContent = 'Laberintos. Valle de la ribera, '+grados+'°'
  const sitios = figuras.filter(f => !tiposNaturales.has(f.tipo))
  const guias = porId('apoyos')
  function alternar(id) {
    const grupo = porId(id)
    grupo.setAttribute('visibility', grupo.getAttribute('visibility') === 'hidden' ? 'visible' : 'hidden')
  }
  function apoyos() {
    if (!guias.childElementCount) {
      for (const f of figuras) {
        const puntos = datos.contactos[grados][f.tipo] ?? [[0,0]]
        for (const [u,v] of puntos) agregar(guias, 'use', {href:'#apoyo', x:f.x+u, y:f.y+v})
      }
    }
    alternar('apoyos')
  }
  const bordes = periferia(datos, bosque)
  let ancho, alto, x, y, gesto, ancla = 'inicio', molino = 0

  // Misma esquina al visitar cualquiera de los destinos con botón.
  // Buscarla sólo al cambiar el tamaño, sin mover el blanco de un toque.
  function colocarMandos() {
    const ys = alto < 430 ? [32, alto-32] : [alto-32, 32]
    const encuadres = ['inicio', ...molinos].map(encuadre)
    let mejor = Infinity
    for (const u of [ancho-120, 32, Math.round(ancho/2)-44]) for (const v of ys) {
      let coste = 0
      for (const [izq,arriba] of encuadres) {
        for (const f of sitios) {
          if (f.izq < izq+u+111 && f.izq+f.w > izq+u-23 &&
              f.arriba < arriba+v+23 && f.arriba+f.h > arriba+v-23) {
            coste += (f === jinete || f.tipo === 'molino') ? 10 : 1
          }
        }
      }
      if (coste < mejor) {
        mejor = coste
        mover(acciones, u, v)
      }
      if (!coste) return
    }
  }

  function limitarCamara(izq, arriba) {
    const extraX = Math.max(0, Math.ceil((ancho - lado) / 2)) + Math.min(270, Math.max(0, ancho - 1280))
    const extraY = Math.max(0, Math.ceil((alto - lado) / 2)) + Math.min(170, Math.max(0, alto - 1280))
    return [limitar(Math.round(izq), -extraX, lado - ancho + extraX),
            limitar(Math.round(arriba), -extraY, lado - alto + extraY)]
  }

  function posicion([izq, arriba]) {
    x = izq
    y = arriba
    mover(paisaje, -x, -y)
    bordes(x, y, ancho, alto)
    ocultar()
  }

  function encuadre(destino) {
    if (destino === 'inicio') {
      // Con espacio suficiente, incluir el trigal y el pendón completos.
      // En el teléfono se priorizan la puerta de la ciudad y el jinete.
      const derecha = jinete.izq + jinete.w
      const espacio = (ancho - (derecha - ciudad.izq)) / 2
      const margen = derecha + (espacio < 0 ? 10 : Math.min(10, espacio)) - ancho / 2
      const cx = margen <= molinos[0].izq - 9 + ancho/2
        ? limitar(535, margen, molinos[0].izq - 9 + ancho/2)
        : Math.max(535, Math.min(610, margen))
      const pie = oro.arriba + oro.h
      const margenY = limitar(Math.floor((alto - (pie - ciudad.arriba)) / 2), 2, 9)
      const inferior = Math.min(pie + margenY, ciudad.arriba - margenY + alto)
      const cy = Math.max(664, Math.max(jinete.y + 12, inferior) - alto / 2)
      const origen = (c, n) => n >= lado ? (lado-n)/2 : limitar(c-n/2, 0, lado-n)
      return limitarCamara(origen(cx,ancho), origen(cy,alto))
    }
    const izquierda = destino.izq + (destino.w - ancho)/2
    const arriba = destino.arriba + (destino.h - alto)/2
    const pie = oro.arriba + oro.h
    const asoma = destino === molinos[0] && arriba+alto > oro.arriba && arriba+alto < pie+8
    return limitarCamara(izquierda, asoma ? pie + 8 - alto : arriba)
  }

  function enfocar(destino) {
    ancla = destino
    posicion(encuadre(destino))
  }

  function dimensionar() {
    const cx = x + ancho / 2, cy = y + alto / 2
    // El navegador móvil redondea innerWidth e innerHeight antes de
    // exponerlos. Medir el área visual fraccionaria y redondear al final.
    const visual = window.visualViewport
    const escala = visual?.scale ?? 1
    ancho = Math.round(visual ? visual.width * escala : innerWidth)
    alto = Math.round(visual ? visual.height * escala : innerHeight)
    raiz.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto)
    if (ancla) enfocar(ancla)
    else posicion(limitarCamara(cx - ancho/2, cy - alto/2))
    colocarMandos()
  }

  // El visor integrado puede impedir la transición a pantalla completa.
  // El documento SVG mantiene el tamaño de toda la ventana en ese caso.
  async function pantalla() {
    ocultar()
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await raiz.requestFullscreen({navigationUI:'hide'})
    } catch {
      indicar('El visor limita la pantalla completa', ancho/2, alto-56, ancho, alto)
      aviso = setTimeout(ocultar, 2600)
    }
  }

  const mandos = {
    inicio() { molino = 0; enfocar('inicio') },
    molino() {
      const f = molinos[molino++ % molinos.length]
      enfocar(f)
      indicar(nombre(f.tipo), Math.round(f.izq + f.w/2 - x), f.arriba - y, ancho, alto, f.arriba + f.h - y)
      aviso = setTimeout(ocultar, 1600)
    },
    completa: pantalla
  }
  for (const boton of acciones.children) {
    boton.addEventListener('click', mandos[boton.id])
    boton.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        mandos[boton.id]()
      }
    })
  }
  document.addEventListener('fullscreenchange', () => {
    const texto = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'
    porId('completa').setAttribute('aria-label', texto)
    porId('completa').setAttribute('aria-pressed', String(!!document.fullscreenElement))
    porId('completa').querySelector('title').textContent = texto + ' (F)'
  })
  const punto = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(raiz.getScreenCTM().inverse())
  function inspeccionar(p) {
    const f = identificar(figuras, Math.floor(p.x+x), Math.floor(p.y+y))
    if (!f) return ocultar()
    const casilla = [f.x, f.y].map(t => Math.floor(t/32)+1).join(', ')
    indicar(nombre(f.tipo)+'   /   '+casilla, f.izq+f.w/2-x, f.arriba-y, ancho, alto, f.arriba+f.h-y)
  }
  raiz.addEventListener('pointerdown', e => {
    if (gesto || !e.isPrimary || e.button !== 0 || acciones.contains(e.target)) return
    clearTimeout(aviso)
    raiz.setPointerCapture(e.pointerId)
    gesto = {id:e.pointerId, p:punto(e), x, y}
  })
  raiz.addEventListener('pointermove', e => {
    if (!gesto && e.pointerType === 'mouse') {
      if (acciones.contains(e.target)) return ocultar()
      clearTimeout(aviso)
      const p = punto(e)
      aviso = setTimeout(() => inspeccionar(p), 190)
      return
    }
    if (gesto?.id !== e.pointerId) return
    const p = punto(e), dx = p.x - gesto.p.x, dy = p.y - gesto.p.y
    if (!gesto.movido && Math.hypot(dx, dy) < 4) return
    raiz.classList.add('moviendo')
    ancla = null
    gesto.movido = true
    posicion(limitarCamara(gesto.x - dx, gesto.y - dy))
  })
  raiz.addEventListener('pointerup', e => {
    if (gesto?.id !== e.pointerId || gesto.movido) return
    inspeccionar(punto(e))
  })
  raiz.addEventListener('lostpointercapture', e => {
    if (gesto?.id === e.pointerId) {
      gesto = null
      raiz.classList.remove('moviendo')
    }
  })
  raiz.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') ocultar()
  })
  const teclas = {
    Home:mandos.inicio,j:mandos.inicio,c:mandos.inicio,m:mandos.molino,
    f:pantalla,Escape:ocultar,p:apoyos,g:()=>alternar('grilla'),s:()=>{ alternar('sombra'); alternar('sombra-exterior') }
  }
  const pasos = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (pasos[tecla]) {
      e.preventDefault()
      const [dx,dy] = pasos[tecla], paso = e.shiftKey ? 128 : 32
      ancla = null
      posicion(limitarCamara(x+paso*dx, y+paso*dy))
    } else if (teclas[tecla] && !e.repeat) teclas[tecla]()
  })
  addEventListener('resize', dimensionar)
  window.visualViewport?.addEventListener('resize', dimensionar)
  dimensionar()
  porId('carga').remove()
  acciones.setAttribute('visibility','visible')
  if (opciones.get('foco') === 'molino') mandos.molino()
}

// El contorno queda detrás de las 50 × 50 casillas. Las extensiones
// se cargan sólo si la ventana llega a mostrar terreno exterior.
function periferia(datos, bosque) {
  const {x:mx,y:my,ancho,alto,paso,tipos,origen,piezas} = bosque
  const exterior = porId('alrededores')
  const vista = datos.angulos.indexOf(grados)
  const lado = datos.ancho
  const huellas = agregar(exterior,'g',{id:'sombra-exterior'})
  const plantas = agregar(exterior,'g',{})
  let montado = false
  const lotes = new Map()
  const tramo = 96

  function sombrear(tipo,x,y) {
    agregar(huellas,'use',{href:'#sombra-'+tipo,x:x-origen,y:y-origen,width:paso,height:paso})
  }

  function preparar() {
    // El fondo adicional sólo queda a la vista más allá del contorno.
    // Un patrón de claros conserva los píxeles de la pradera a 1:1.
    const claro = agregar(recursos,'pattern',{id:'claro',patternUnits:'userSpaceOnUse',width:512,height:512})
    agregar(claro,'use',{href:'#suelo',x:-16,y:-1010})
    const fondo = agregar(exterior,'rect',{x:-10000,y:-10000,width:20000,height:20000,fill:'url(#claro)'})
    const suelo = agregar(exterior,'image',{href:'contorno.webp',x:-mx,y:-my,width:ancho,height:alto})
    exterior.prepend(fondo,suelo)
    agregar(recursos,'image',{id:'atlas-sombras',href:'sombra-'+grados+'.png',width:lado,height:paso*Math.ceil(tipos.length/10)})
    for (const [i,k] of tipos.entries()) {
      const simbolo = agregar(recursos,'symbol',{id:'sombra-'+k,width:paso,height:paso,
        viewBox:[(i%10)*paso,Math.floor(i/10)*paso,paso,paso].join(' ')})
      agregar(simbolo,'use',{href:'#atlas-sombras'})
    }
    // Las sombras de los árboles del valle pueden salir al norte y al
    // oeste. Completar sólo la parte que cae fuera del PNG de 1600 px.
    for (const [tipo,x,y] of datos.piezas) {
      if ((x<origen || y<origen) && tipos.includes(tipo)) sombrear(tipo,x,y)
    }
    // Una banda conserva el orden de profundidad aunque sus columnas
    // se carguen por separado al desplazar la cámara.
    for (const [tipo,x,y] of piezas) {
      const fila = Math.floor(y/tramo)
      if (!lotes.has(fila)) lotes.set(fila,{grupo:agregar(plantas,'g',{}),piezas:[],desde:Infinity,hasta:-Infinity})
      lotes.get(fila).piezas.push({tipo,x,y})
    }
    montado = true
  }

  return (x,y,w,h) => {
    if (x>=0 && x+w<=lado && y>=0 && y+h<=lado) return
    if (!montado) preparar()
    // El orden de las piezas depende sólo del sembrado. No cambia al
    // arrastrar, girar el dispositivo o volver a un lugar ya visitado.
    for (const [fila,lote] of lotes) {
      if ((fila+1)*tramo < y-paso || fila*tramo > y+h+paso) continue
      if (lote.desde<=x-paso && lote.hasta>=x+w+paso) continue
      lote.desde = Math.min(lote.desde, x-2*paso)
      lote.hasta = Math.max(lote.hasta, x+w+2*paso)
      // Insertar de atrás hacia delante para que el orden de llegada
      // de cada pieza no determine qué copa queda en primer plano.
      let siguiente = null
      for (let i=lote.piezas.length-1; i>=0; i--) {
        const f = lote.piezas[i]
        if (f.nodo) { siguiente = f.nodo; continue }
        if (f.x<lote.desde || f.x>lote.hasta) continue
        const {tipo,x:u,y:v} = f
        const id = datos.proyecciones[tipo][vista]
        const [,,w,h,ax,ay] = datos.sprites[id]
        sombrear(tipo,u,v)
        f.nodo = estampar(lote.grupo,{href:'#pieza-'+id,izq:u-ax,arriba:v-ay,w,h})
        if (siguiente) lote.grupo.insertBefore(f.nodo,siguiente)
        siguiente = f.nodo
      }
    }
  }
}

iniciar().catch(error => {
  console.error(error)
  porId('carga')?.remove()
  indicar('No se pudo cargar el valle', innerWidth/2, innerHeight/2, innerWidth, innerHeight)
})
