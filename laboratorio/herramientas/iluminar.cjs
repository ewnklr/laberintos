'use strict'

// Exposición de cada cara en niveles de luminancia, peso del detalle fino y
// relieve. La madera labrada y las tejas traen un enfoque de origen más fuerte.
const {sol} = require('./sol.cjs')
const arboles = require('./arboles/tipos.json')
const acabados = {
  pueblo:  [10, .66, 4],
  relieve: [13, .66, 6],
  pino:   [ 0, 1.17, 0],
  taller: [16,  .81, 7],
  roca:   [21, 1.05, 12],
  bien:   [40,  .65, 11],
  jinete: [15, 1.075, 12],
  mata:   [21,  .91, 8],
  carro:  [23,  .69, 9],
}
// Los bienes pintados llevan luces propias. El corte de los troncos, por
// ejemplo, es mucho más claro que la corteza que mira hacia la derecha.
const exposicion = {molino:21, ambar:15, madera:65, oro:51, mineral:27, provisiones:43,
  carro:32, tablas:18, tajo:12, cobertizo:14}
function material(nombre){
  if (['castillo','molino'].includes(nombre)) return 'pueblo'
  if (['granito','laja','canto','estratos','agujas','columnas','dintel',
       'flores','retama','tocon','rosal','tronco'].includes(nombre)) return 'relieve'
  if (arboles[nombre]) return arboles[nombre][0]
  if (['aserradero','cobertizo'].includes(nombre)) return 'taller'
  if (['colina','desfiladero','ladera','pozo'].includes(nombre)) return 'roca'
  if (['oro','mineral','provisiones','madera','ambar'].includes(nombre)) return 'bien'
  if (nombre==='base') return 'mata'
  if (nombre==='jinete') return 'jinete'
  return 'carro'
}
const sat = v => Math.max(0,Math.min(1,v))
const byte = v => Math.round(255*sat(v/255))

// El volumen de las copas ya se ilumina en 3D. En las pinturas planas,
// estimar las aristas a partir del relieve local y la máscara de cobertura.
// Ninguna muestra transparente aporta color a sus vecinas.
function iluminar(key,pixels,w,h) {
  const nombre = key.split('-')[0]
  if (nombre==='puente') return
  const tipo=material(nombre)
  if (tipo==='roble' || tipo==='abedul') return
  const [intensidad,detalle,relieve]=acabados[tipo]
  const fuerza=exposicion[nombre] ?? intensidad
  // Proyectar el vector de incidencia a la escala de una arista pintada.
  const grados=key.endsWith('-22')?22:key.endsWith('-35')?35:30
  const luzX=sol.derecha, luzY=sol.frente*Math.sin(grados*Math.PI/180)
  const norma=Math.hypot(luzX,luzY)
  const u=Math.round(2.4*luzX/norma), v=Math.round(2.4*luzY/norma)
  const valor = new Float32Array(w*h)
  for (let i=0;i<valor.length;i++) {
    const p=4*i
    valor[i]=.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2]
  }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=x+y*w,p=4*i
    if(!pixels[p+3]) continue
    const luz=valor[i]
    function leer(u,v) {
      if(u<0||u>=w||v<0||v>=h) return luz
      const j=u+v*w
      return luz+(valor[j]-luz)*pixels[4*j+3]/255
    }
    function perfil(u,v) {
      if(u<0||u>=w||v<0||v>=h) return 0
      const j=u+v*w
      return (.68+valor[j]/180)*pixels[4*j+3]/255
    }
    const cerca=(leer(x-1,y)+leer(x+1,y)+leer(x,y-1)+leer(x,y+1))*.25
    const grano=(luz-cerca)*(detalle-1)
    const dx=(2*x+1)/w-1,dy=(2*y+1)/h-1
    const caida=Math.tanh((2.1*luzX*dx+.70*luzY*dy)/norma)
    const filo=perfil(x-u,y-v)-perfil(x+u,y+v)
    const lomo=perfil(x-2*u,y-2*v)-perfil(x+2*u,y+2*v)
    const cara=fuerza*caida+relieve*(filo+.57*lomo)
    // La tinta en las junturas conserva su negro. Las luces toman ocre y
    // las caras en sombra conservan un reflejo frío del cielo.
    const base=luz+grano
    const tono=cara*sat(base/78)*sat((277-base)/62)
    for(let k=0;k<3;k++) {
      const c=pixels[p+k]
      const tinte=k===0?1.14:k===1?1:.66
      const reflejo=tinte*.65+.35*c/Math.max(38,luz)
      pixels[p+k]=byte(c+grano+tono*reflejo)
    }
  }
}
module.exports={iluminar}
