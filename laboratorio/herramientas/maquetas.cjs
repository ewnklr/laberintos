'use strict'
// Los orígenes del mundo están en el suelo. Las coordenadas de contacto
// se proyectan con la misma elevación que la malla y su sombra.
const {modelo:castillo}=require('./recinto.cjs')
const {modelo:molino}=require('./molino.cjs')
const {modelo:posta}=require('./posta.cjs')
const {modelo:jinete,cascos}=require('./jinete.cjs')
const bienes=require('./bienes.cjs')
const ruinas=require('./ruinas.cjs')
const minas=require('./minas.cjs')
const relieve=require('./relieve.cjs')
const sotobosque=require('./sotobosque.cjs')
const carpinteria=require('./carpinteria.cjs')
const {proyectar}=require('./proyeccion-recinto.cjs')
const sharp=require('sharp')
const modelos={castillo,molino,posta,jinete,...carpinteria.modelos,
  ...sotobosque.modelos,...relieve.modelos,...ruinas.modelos,...bienes.modelos,...minas.modelos}
const apoyos={jinete:cascos,...carpinteria.contactos,...ruinas.contactos,...bienes.contactos,...minas.contactos}

function contactos(grados){
  const s=Math.sin(grados*Math.PI/180)
  const puntos={puente:[[-68,0],[68,0]]}
  for(const [id,lista] of Object.entries(apoyos)){
    puntos[id]=lista.map(([x,y])=>[Math.round(x) || 0,Math.round(y*s)-desfase(id,grados) || 0])
  }
  return puntos
}

// El pendón se mide desde la fila de cascos más cercana. El pivote
// del resto de las mallas está en el origen de sus coordenadas locales.
function desfase(id,grados){
  return id==='jinete'?Math.ceil(Math.max(...cascos.map(c=>c[1]))*Math.sin(grados*Math.PI/180)):0
}

// Compensación de los materiales que más reflejan. Conservar las
// sombras de la geometría y evitar el blanco puro en las aristas.
const exposicion={molino:[24,.16],posta:[9,.18],jinete:[6,.10]}
function graduar(id,pixels,w,h){
  const ajuste=exposicion[id]??(sotobosque.modelos[id]?[9,.25]:relieve.modelos[id]?[15,.145]:null)
  if(!ajuste)return
  const [fuerza,mezcla]=ajuste
  const copia=Buffer.from(pixels)
  const recortar=n=>Math.min(255,Math.max(0,Math.round(n)))
  for(let i=0;i<w*h;i++){
    const p=i*4
    if(!copia[p+3])continue
    const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h
    const luz=Math.tanh(3.2*(x-.5)+.84*(y-.5))*fuerza
    const v=.21*copia[p]+.72*copia[p+1]+.07*copia[p+2]
    const k=luz*Math.min(1,v/65,(285-v)/66)
    for(let c=0;c<3;c++){
      let d=0
      for(const j of [i-1,i+1,i-w,i+w]){
        if(j<0||j>=w*h||Math.abs(i%w-j%w)>1)continue
        d+=(copia[4*j+c]-copia[p+c])*copia[4*j+3]/1020
      }
      pixels[p+c]=recortar(copia[p+c]+mezcla*d+k*(1.13-.17*c))
    }
  }
}
async function render(id,grados) {
  const {castillo:figura,sombra}=await proyectar(modelos[id]({grados}),grados)
  const {data:pixels,info}=await sharp(figura.png).raw().toBuffer({resolveWithObject:true})
  const dy=desfase(id,grados)
  sombra.ay+=dy
  graduar(id,pixels,info.width,info.height)
  return {pixels,w:info.width,h:info.height,ax:figura.ax,ay:figura.ay+dy,sombra}
}
module.exports={modelos,contactos,render}
