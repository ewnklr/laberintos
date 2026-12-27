'use strict'
const {join}=require('node:path')
const sharp=require('sharp')
const {copa,edificio}=require('./sombras.cjs')
const arboles=require('./arboles/tipos.json')
const {girosMixtos}=require('./edificios.cjs')
const {ancho:lado}=require('../godot/arte/valle.json')
const {max,round,exp,sin,cos,PI}=Math

const {contactos}=require('./maquetas.cjs')

// Una sola máscara por plano. Usar la cobertura máxima, incluso bajo
// varias copas. Sólo las huellas de contacto llegan a negro casi pleno.
async function sombras(piezas,texturas,escala,grados) {
  const umbra=Buffer.alloc(lado*lado)
  const fondo=sin(grados*PI/180)
  const proyectadas=Buffer.alloc(lado*lado)
  const huellas=contactos(grados), perfiles={}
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
    const {w,sombra}=texturas[key]
    const punto=(u,v,a)=>tinta(x+round(u),y+round(v),a)
    function contacto(u,v,rx,ry,a){
      const dx=Math.ceil(rx*1.8),dy=Math.ceil(ry*1.8)
      for(let j=-dy;j<=dy;j++)for(let i=-dx;i<=dx;i++)
        punto(u+i,v+j,a*exp(-((i/rx)**2+(j/ry)**2)))
    }
    if(sombra){
      perfiles[key]??=await sharp(sombra.png).extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
      const {data,info:{width,height}}=perfiles[key]
      for(let j=0;j<height;j++)for(let i=0;i<width;i++){
        const u=x-sombra.ax+i,v=y-sombra.ay+j
        if(u<0||v<0||u>=lado||v>=lado)continue
        const k=u+v*lado
        proyectadas[k]=max(proyectadas[k],data[i+j*width])
      }
      if(key==='jinete')contacto(-4,-3,22,5,147)
      for(const [i,j] of huellas[key]??[])contacto(i,j,4.6,1.96,254)
      continue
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
    throw new Error('Falta la proyección de la sombra de '+key)
  }
  const alfa=await sharp(umbra,{raw:{width:lado,height:lado,channels:1}}).blur(.97).greyscale().raw().toBuffer()
  const rgba=Buffer.alloc(lado*lado*4)
  for(let i=0;i<alfa.length;i++){
    rgba[4*i]=9;rgba[4*i+1]=18;rgba[4*i+2]=29;rgba[4*i+3]=max(alfa[i],proyectadas[i])
  }
  return sharp(rgba,{raw:{width:lado,height:lado,channels:4}}).composite(capas)
}
module.exports={sombras}
