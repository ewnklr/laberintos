'use strict'
// Atlas de texturas con un margen transparente. El ancla queda en la misma
// posición relativa al recortar cada PNG. Un solo lote para todos los sprites 2D.
const sharp=require('sharp')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {scatter,SEED}=require('./sembrar.cjs')
const dir=path.join(__dirname,'../godot/arte')
const file=name=>path.join(dir,name)
const atlas=name=>path.join(__dirname,'../../web/estudios',name+'.png')
const {fichas,recortar}=require('./comarca.cjs')
const trees=require('./arboles/tipos.json')
const {sol}=require('./sol.cjs')
const {iluminar}=require('./iluminar.cjs')
const sombras=require('./sombras.cjs')
const {ciudad}=require('./ciudad.cjs')
const {edificio,dimensiones,girosMixtos}=require('./edificios.cjs')
// Los cinco índices siguen el orden de Vista en Godot. Render, inspección y
// prueba de oclusiones comparten el mismo nombre de región en cada vista.
const proyecciones={
  puente:['puente','puente','puente-45','puente-45-22','puente'],
  castillo:['castillo','castillo','castillo','castillo','castillo-mixta']
}
const talleres=Object.keys(dimensiones)
for(const k of talleres)proyecciones[k]=[k,k+'-norte',k+'-45',k+'-45-22',k+'-mixta']
for(const k of Object.keys(trees))proyecciones[k]=[k,k,k,k+'-22',k]
const catalog={...require('../../series/piezas.json'),...require('../../series/bosque.json')}
const make=(image,name)=>image.withMetadata({density:96,orientation:1}).png().toFile(file(name+'.png'))
const seeds=scatter()
const clamps=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const goods={oro:[38,121,254,232,31],madera:[333,104,310,251,36],mineral:[651,120,253,235,30],
  provisiones:[912,117,331,259,34],ambar:[1249,118,239,238,28]}
async function resource([left,top,width,height,target]){
  const data=await sharp(path.join(__dirname,'../../arte/bienes.png')).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2]
    data[i+3]=Math.round(255*Math.max(clamps((Math.max(r,g,b)-46)/29),clamps((r-g+2)/11)*(g-r>2&&g-b>3?0:1)))
  }
  const {data:p,info}=await sharp(data,{raw:{width,height,channels:4}}).resize({width:target,kernel:'lanczos3'})
    .sharpen({sigma:.65,m1:1.1,m2:1.65}).raw().toBuffer({resolveWithObject:true})
  for(let i=0;i<p.length;i+=4){
    p[i+3]=Math.round(255*clamps((p[i+3]-33)/168))
    for(let k=0;k<3;k++)p[i+k]=clamps(Math.round(p[i+k]*1.08+2),0,255)
  }
  return [await sharp(p,{raw:info}).png().toBuffer(),Math.round(target/2),info.height-3]
}
async function sprite(k){
  if(k==='castillo-mixta')return ciudad()
  if(Object.hasOwn(fichas,k))return recortar(k)
  const [nombre,sufijo]=k.split('-')
  if(trees[nombre])return [path.join(__dirname,'arboles/sprites/'+nombre+'-'+(sufijo||30)+'.png'),96,164]
  if(talleres.includes(nombre)&&sufijo==='mixta')return edificio(nombre,30,girosMixtos[nombre])
  if(talleres.includes(nombre)&&sufijo)return edificio(nombre,k.endsWith('-22')?22:30,sufijo==='norte'?0:45)
  if (goods[k]) return resource(goods[k])
  if (k==='puente-45'||k==='puente-45-22')return [file(k+'.png'),96,80]
  if (k==='puente')return [file('puente.png'),96,80]
  if (k==='jinete')return [atlas('f01-castano'),64,112]
  if (catalog[k])return [atlas(k),...catalog[k].apoyo]
  return [atlas(k),112,157]
}

async function materialize(){
  const all={},sheets=[]
  const width=1024
  let left=3,top=3,line=0
  for(const key of [...new Set([...seeds.map(a=>a[0]),...Object.keys(fichas),...Object.values(proyecciones).flat()])].sort()){
    const [input,px,py]=await sprite(key)
    const {data:pixels,info}=await sharp(input).ensureAlpha().trim({threshold:1}).raw().toBuffer({resolveWithObject:true})
    const w=info.width,h=info.height,ax=px+info.trimOffsetLeft,ay=py+info.trimOffsetTop
    // La ciudad ya incluye el pase de luz sobre la composición completa.
    if(key!=='castillo-mixta')iluminar(key,pixels,w,h)
    assert(Number.isInteger(ax)&&Number.isInteger(ay))
    if(left+w+3>width){left=3;top+=line+6;line=0}
    all[key]={pixels,w,h,ax,ay,rect:[left,top,w,h,ax,ay]}
    sheets.push({input:pixels,raw:info,top,left})
    left+=w+6
    line=Math.max(line,h)
  }
  await make(sharp({create:{width,height:top+line+3,channels:4,background:'#0000'}}).composite(sheets),'piezas')
  const recipes={}
  for(const [name,{rect}] of Object.entries(all))recipes[name]=rect
  fs.writeFileSync(file('valle.json'),JSON.stringify({semilla:SEED,ancho:1600,sol,sprites:recipes,proyecciones,piezas:seeds},null,0)+'\n')
  await sombras.generar(all,seeds,file,make)
  const land=path.join(__dirname,'terreno.png')
  await make(sharp(land),'suelo')
  for(const [modo,capa,nombre,salida] of [[0,'2d','minimapa',2],[4,'mixta','minimapa-mixta',3]]){
    const objects=[]
    for(const [k,x,y] of [...seeds].sort((a,b)=>a[2]-b[2])){
      const {pixels,w,h,ax,ay}=all[proyecciones[k]?.[modo]??k]
      objects.push({input:pixels,raw:{width:w,height:h,channels:4},left:x-ax,top:y-ay})
    }
    const full=await sharp(land).composite([{input:file('sombras-'+capa+'.png'),top:0,left:0},...objects]).png().toBuffer()
    await make(sharp(full).resize(256,256).modulate({saturation:.83,brightness:1.09}).sharpen(.65),nombre)
    // Muestra opcional sin interfaz, con el mismo centro que el visor.
    if(process.argv[salida])await sharp(full).extract({left:535-368,top:664-240,width:736,height:480})
      .withMetadata({density:96,orientation:1}).png().toFile(process.argv[salida])
  }
  console.log(seeds.length,'instancias,',sheets.length,'texturas')
}
materialize().catch(e=>{console.error(e);process.exitCode=1})
