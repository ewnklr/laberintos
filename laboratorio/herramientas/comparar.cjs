'use strict'
// Láminas de control a tamaño de mapa. Se recompone el fondo sin el objeto
// antes de dibujar su reemplazo, incluidos los objetos que pasan por delante.
const {join}=require('node:path')
const {mkdirSync,readFileSync,writeFileSync}=require('node:fs')
const sharp=require('sharp')
const {modelo:recinto}=require('./recinto.cjs')
const {extraer}=require('./motivos.cjs')
const {modelos,render}=require('./maquetas.cjs')
const {proyectar}=require('./proyeccion-recinto.cjs')
const {escala}=require('./aventura.cjs')
const {sombras}=require('./apoyos.cjs')
const {generar}=require('./sombras.cjs')
const arte=join(__dirname,'../godot/arte')
const tomas={
  posta:{id:'posta',carpeta:'aventura',indice:1,grados:35,mascara:'35',left:864,top:281},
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
    // Reconstruir la sombra sin las postas. El resto del valle se mantiene
    // idéntico al generado, incluso donde se solapan dos sombras.
    for(const id of Object.keys(modelos)){
      if(id!==toma.id)sprites[id].sombra=(await render(id,toma.grados)).sombra
    }
    return (await sombras(otros,sprites,escala,toma.grados)).png().toBuffer()
  }
  let mascara
  await generar(sprites,otros,file=>join(arte,file),async (img,nombre)=>{
    if(nombre==='sombras-mixta')mascara=await img.png().toBuffer()
  })
  return mascara
}

// Sólo el testigo histórico A de la posta carece de malla. Calcular la
// profundidad de su huella por columna, igual que en la lámina impresa.
async function sombraDePintura({pixels,w,h,ax,ay},grados){
  const {direccion}=require('./sol.cjs')
  const [sx,sy]=direccion(0),fondo=Math.sin(grados*Math.PI/180)
  const margen=h,ancho=w+margen*2,alto=h+margen*2
  const alfa=Buffer.alloc(ancho*alto)
  const tinta=(u,v,a)=>{
    const i=margen+Math.round(u)+ancho*(margen+Math.round(v))
    alfa[i]=Math.max(alfa[i],Math.round(a))
  }
  for(let x=0;x<w;x++){
    let pie=h-1
    while(pie>=0 && pixels[4*(x+pie*w)+3]<128)pie--
    if(pie<0)continue
    const base=Math.max(ay-Math.round(h*.34),pie)
    for(let y=0;y<h;y++){
      const z=Math.max(0,base-y)*.72
      tinta(x-sx*z,base-sy*z*fondo,pixels[(x+y*w)*4+3]*123/255)
    }
    if(pie>=base-1)for(let j=-6;j<=6;j++)tinta(x,pie+j,202*Math.exp(-((j/2.9)**2)))
  }
  const mask=await sharp(alfa,{raw:{width:ancho,height:alto,channels:1}}).blur(.97).greyscale().raw().toBuffer()
  const png=await sharp({create:{width:ancho,height:alto,channels:3,background:'#09121d'}})
    .joinChannel(mask,{raw:{width:ancho,height:alto,channels:1}}).png().toBuffer()
  return {png,ax:ax+margen,ay:ay+margen}
}

async function par(toma){
  const {id,carpeta,indice,grados,mascara,left,top}=toma
  const dir=join(arte,carpeta)
  const datos=JSON.parse(readFileSync(join(dir,'valle.json'),'utf8'))
  const sprites=await texturas(dir,datos,indice)
  const piezas=datos.piezas.sort((a,b)=>a[2]-b[2])
  const maqueta=id==='posta'?null:await proyectar(ciudad(sprites[id].w),grados)
  const pintura=id==='posta'?await extraer('posta'):null
  const sin=await fondo(toma,piezas.filter(([k])=>k!==id),sprites)
  async function dibujar(ladoB){
    const reemplazar=pintura?!ladoB:ladoB
    const capas=[{input:reemplazar?sin:join(dir,'sombras-'+mascara+'.png'),left:0,top:0}]
    const poner=({png,ax,ay},x,y)=>capas.push({input:png,left:x-ax,top:y-ay})
    if(reemplazar&&maqueta)for(const [k,x,y] of piezas)if(k===id)poner(maqueta.sombra,x,y)
    if(reemplazar&&pintura){
      const penumbra=await sombraDePintura(pintura,grados)
      for(const [k,x,y] of piezas)if(k===id)poner(penumbra,x,y)
    }
    for(const [k,x,y] of piezas){
      if(reemplazar&&maqueta&&k===id)poner(maqueta.castillo,x,y)
      else{
        const {pixels,w,h,ax,ay}=reemplazar&&pintura&&k===id?pintura:sprites[k]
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
