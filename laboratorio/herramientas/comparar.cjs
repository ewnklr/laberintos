'use strict'
// Láminas de control a tamaño de mapa. Se recompone el fondo sin el objeto
// antes de dibujar su reemplazo, incluidos los objetos que pasan por delante.
const {join}=require('node:path')
const {mkdirSync,readFileSync,writeFileSync}=require('node:fs')
const sharp=require('sharp')
const {modelo:recinto}=require('./recinto.cjs')
const {modelo:posta}=require('./posta.cjs')
const {proyectar}=require('./proyeccion-recinto.cjs')
const {escala}=require('./aventura.cjs')
const {sombras}=require('./apoyos.cjs')
const {generar}=require('./sombras.cjs')
const arte=join(__dirname,'../godot/arte')
const tomas={
  posta:{id:'posta',carpeta:'aventura',indice:1,grados:35,mascara:'35',left:864,top:321},
  ciudad:{id:'castillo',carpeta:'',indice:4,grados:30,mascara:'mixta',left:60,top:345}
}

function ciudad(ancho){
  const caras=recinto({mixta:true})
  // Adaptar la maqueta a la huella de E antes de rasterizar. La puerta es
  // el origen y las tres dimensiones reciben el mismo factor.
  const puntos=new Set(caras.flatMap(c=>c.vertices))
  let iz=Infinity,de=-Infinity
  for(const [x] of puntos){iz=Math.min(iz,x);de=Math.max(de,x)}
  const factor=ancho/(de-iz)
  for(const p of puntos)for(let i=0;i<3;i++)p[i]*=factor
  return caras
}

async function texturas(dir,datos,indice){
  const {data,info}=await sharp(join(dir,'piezas.png')).raw().toBuffer({resolveWithObject:true})
  const sprites={}
  for(const [id] of datos.piezas){
    if(sprites[id])continue
    const k=datos.proyecciones[id]?.[indice]??id
    const [left,top,width,height,ax,ay]=datos.sprites[k]
    const pixels=await sharp(data,{raw:info}).extract({left,top,width,height}).raw().toBuffer()
    sprites[id]={pixels,w:width,h:height,ax,ay}
  }
  return sprites
}

async function fondo(toma,otros,sprites){
  if(toma.id==='posta'){
    const original=await proyectar(recinto(),toma.grados)
    return (await sombras(otros,sprites,escala,toma.grados,original.sombra)).png().toBuffer()
  }
  let mascara
  await generar(sprites,otros,file=>join(arte,file),async (img,nombre)=>{
    if(nombre==='sombras-mixta')mascara=await img.png().toBuffer()
  })
  return mascara
}

async function par(toma){
  const {id,carpeta,indice,grados,mascara,left,top}=toma
  const dir=join(arte,carpeta)
  const datos=JSON.parse(readFileSync(join(dir,'valle.json'),'utf8'))
  const sprites=await texturas(dir,datos,indice)
  const piezas=datos.piezas.sort((a,b)=>a[2]-b[2])
  const nuevo=await proyectar(id==='posta'?posta():ciudad(sprites[id].w),grados)
  const sin=await fondo(toma,piezas.filter(([k])=>k!==id),sprites)
  async function dibujar(reemplazar){
    const capas=[{input:reemplazar?sin:join(dir,'sombras-'+mascara+'.png'),left:0,top:0}]
    const poner=({png,ax,ay},x,y)=>capas.push({input:png,left:x-ax,top:y-ay})
    if(reemplazar)for(const [k,x,y] of piezas)if(k===id)poner(nuevo.sombra,x,y)
    for(const [k,x,y] of piezas){
      if(reemplazar&&k===id)poner(nuevo.castillo,x,y)
      else{
        const {pixels,w,h,ax,ay}=sprites[k]
        capas.push({input:pixels,raw:{width:w,height:h,channels:4},left:x-ax,top:y-ay})
      }
    }
    const valle=await sharp(join(dir,'suelo.png')).composite(capas).raw().toBuffer({resolveWithObject:true})
    return sharp(valle.data,{raw:valle.info}).extract({left,top,width:736,height:480})
      .removeAlpha().withMetadata({density:96,orientation:1}).png().toBuffer()
  }
  return [await dibujar(false),await dibujar(true)]
}
async function producir(){
  const dir=join(arte,'comparacion')
  mkdirSync(dir,{recursive:true})
  for(const [nombre,toma] of Object.entries(tomas)){
    const [a,b]=await par(toma)
    for(const [letra,png] of [['a',a],['b',b]]){
      writeFileSync(join(dir,nombre+'-'+letra+'.png'),png)
    }
  }
}
module.exports={par,tomas,ciudad}
if(require.main===module)producir()
