'use strict'
const {join}=require('node:path')
const sharp=require('sharp')
const {direccion}=require('./sol.cjs')
const {copa,edificio}=require('./sombras.cjs')
const arboles=require('./arboles/tipos.json')
const {girosMixtos}=require('./edificios.cjs')
const {ancho:lado}=require('../godot/arte/valle.json')
const {min,max,round,exp,sin,cos,PI}=Math
const bienes=new Set(['brujula','sello','herradura','oro','madera','mineral','provisiones','ambar'])

// Desplazamientos de contacto en píxeles finales, relativos al pivote.
// Para las piezas con un único punto de apoyo se usa el mismo pivote.
const contactos={
  jinete:[[-22,-1],[-14,-2],[6,0],[14,-1]],
  puente:[[-68,0],[68,0]],
  carro:[[-21,0],[-18,1],[9,-1]],
  'carro-este':[[20,0],[17,1],[-10,-1]],
  cerca:[[-11,1],[12,-8]]
}

// Una sola máscara por plano. Usar la cobertura máxima, incluso bajo
// varias copas. Sólo las huellas de contacto llegan a negro casi pleno.
async function sombras(piezas,texturas,escala,grados,ciudad) {
  const umbra=Buffer.alloc(lado*lado)
  const [sx,sy]=direccion(0)
  const fondo=sin(grados*PI/180)
  const capas=[]
  const copas={}
  function tinta(x,y,a) {
    if(x<0||y<0||x>=lado||y>=lado)return
    const i=x+y*lado
    umbra[i]=max(umbra[i],round(a))
  }
  for(const [key,x,y] of piezas){
    if(key==='puente'){
      capas.push({input:join(__dirname,'../godot/arte','sombra-'+grados+'.png'),left:x-96,top:y-80})
      continue
    }
    if(key==='castillo'){
      capas.push({input:ciudad.png,left:x-ciudad.ax,top:y-ciudad.ay})
      continue
    }
    const {w,h,ax,ay,pixels}=texturas[key]
    const punto=(u,v,a)=>tinta(x+round(u),y+round(v),a)
    function contacto(u,v,rx,ry,a){
      const dx=Math.ceil(rx*1.8),dy=Math.ceil(ry*1.8)
      for(let j=-dy;j<=dy;j++)for(let i=-dx;i<=dx;i++)
        punto(u+i,v+j,a*exp(-((i/rx)**2+(j/ry)**2)))
    }
    if(arboles[key]){
      const f=escala(key)
      copas[key]??=copa(key)
      for(const [i,j,a] of copas[key])punto(i*f,j*f*fondo,a*1.37)
      contacto(0,0,w*.26,3.1,235)
      continue
    }
    if(girosMixtos[key]){
      const f=escala(key),yaw=girosMixtos[key]*PI/180
      edificio(key,girosMixtos[key],(i,j,a)=>punto(f*(i*cos(yaw)-j*sin(yaw)),f*fondo*(i*sin(yaw)+j*cos(yaw)),a))
      contacto(0,0,w*.22,4,223)
      if(key==='aserradero'){
        // Extremo de las cuatro tablas junto al ramal de tierra.
        for(let i=-23;i<=6;i++)contacto(f*(i*cos(yaw)-25*sin(yaw)),f*fondo*(i*sin(yaw)+25*cos(yaw)),2.2,1.5,246)
      }
      continue
    }
    // La base de una pintura tiene profundidad. Proyectar cada columna
    // desde su propia línea de apoyo, nunca desde el borde del rectángulo.
    const bien=bienes.has(key),caballo=key==='jinete'
    for(let i=0;i<w;i++){
      let pie=h-1
      while(pie>=0 && pixels[4*(i+pie*w)+3]<128)pie--
      if(pie<0)continue
      const base=caballo||bien?ay:max(ay-round(h*.34),pie)
      for(let j=0;j<h;j++){
        const alfa=pixels[(i+j*w)*4+3]/255
        if(!alfa)continue
        const z=max(0,base-j)*(caballo ? .75 : bien ? .51 : .72)
        punto(i-ax-sx*z,base-ay-sy*z*fondo,alfa*(caballo?145:123))
      }
      if(caballo&&pie>=ay-4)contacto(i-ax, pie-ay+1,3,1.6,224)
      if(!caballo && pie>=base-1){
        for(let j=-6;j<=6;j++)punto(i-ax,pie-ay+j,202*exp(-((j/2.9)**2)))
      }
    }
    if(caballo){
      contacto(-15,-6,21,6,149)
      contacto(0,0,12,4.5,209)
    }else if(bien)contacto(0,0,w*.46,4,226)
    else if(key.startsWith('carro'))contacto(key==='carro'?-2:2,-4,16,4,138)
    if(contactos[key]) {
      for(const [i,j] of contactos[key])contacto(i,j,4.6,1.96,254)
    }
  }
  const alfa=await sharp(umbra,{raw:{width:lado,height:lado,channels:1}}).blur(.97).greyscale().raw().toBuffer()
  const rgba=Buffer.alloc(lado*lado*4)
  for(let i=0;i<alfa.length;i++){
    rgba[4*i]=9;rgba[4*i+1]=18;rgba[4*i+2]=29;rgba[4*i+3]=alfa[i]
  }
  return sharp(rgba,{raw:{width:lado,height:lado,channels:4}}).composite(capas)
}
module.exports={sombras,contactos}
