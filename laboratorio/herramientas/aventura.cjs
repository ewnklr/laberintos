'use strict'
// Las dos tomas comparten el terreno, la siembra, el atlas y el marco de
// coordenadas. Cambia la elevación de las piezas que tienen modelo.
const fs=require('node:fs/promises')
const {join}=require('node:path')
const sharp=require('sharp')
const original=require('../godot/arte/valle.json')
const {sol}=require('./sol.cjs')
const {modelo}=require('./recinto.cjs')
const {proyectar:recinto}=require('./proyeccion-recinto.cjs')
const {iluminar}=require('./iluminar.cjs')
const {sembrar}=require('./arboledas.cjs')
const {pradera}=require('./pradera.cjs')
const {motivos,extraer}=require('./motivos.cjs')
const especies=require('./arboles/tipos.json')
const {edificio,girosMixtos}=require('./edificios.cjs')
const {sombras,contactos}=require('./apoyos.cjs')
const {ancho:lado,semilla}=original
const arte=join(__dirname,'../godot/arte')
const {min,max,round}=Math
const byte=n=>max(0,min(255,round(n)))
const bienes=new Set(['oro','mineral','ambar','madera','provisiones'])
const taller=new Set(['tablas','carro','cerca','tajo','caballete','carro-este'])
const anchos={
  molino:121, pozo:111, colina:105, desfiladero:138, ladera:135,
  aserradero:102, cobertizo:67, carro:44, cerca:36, caballete:30, tablas:32, tajo:24, columnas:87, dintel:81,
  oro:33, mineral:34, ambar:29, madera:38, provisiones:37,
  granito:72, estratos:60, agujas:54, laja:57, canto:47
}
const recta=(width,height)=>({width,height,channels:4})
const png=image=>image.withMetadata({density:96,orientation:1}).png()
const angulos=[22,35]
const modelados=new Set(['puente','castillo',...Object.keys(girosMixtos),...Object.keys(especies)])
function escala(k){
  if(especies[k])return {r:.68,p:.53,a:.67,j:.76}[k[0]]
  if(!anchos[k])return .76
  return anchos[k]/original.sprites[original.proyecciones[k]?.[4]??k][2]
}

// Al recortar se descuenta el margen transparente del pivote. Se usa
// una sola escala de producción por modelo en las dos proyecciones.
async function reducir(imagen,ox,oy,factor) {
  const {data,info}=await sharp(imagen).ensureAlpha().trim({threshold:1}).raw().toBuffer({resolveWithObject:true})
  const {width,height,trimOffsetLeft,trimOffsetTop}=info
  const w=round(width*factor),h=round(height*factor)
  const pixels=factor===1?data:await sharp(data,{raw:info}).resize(w,h,{fit:'fill'}).raw().toBuffer()
  const ax=round((ox+trimOffsetLeft)*w/width),ay=round((oy+trimOffsetTop)*h/height)
  return {pixels,w,h,ax,ay}
}

// La reducción de una pintura ya realza sus aristas. Dosificar el
// contraste interno a resolución final sin modificar el canal alfa.
function contraste(key) {
  if(especies[key])return .29
  if(key.startsWith('base-'))return -.18
  if(key==='molino')return -.14
  if(girosMixtos[key])return .13
  if(bienes.has(key)||taller.has(key))return .35
  if(['colina','desfiladero','ladera','pozo'].includes(key))return .29
  return .02
}

function acabado(key,{w,h,pixels}) {
  const arbol=especies[key]
  const intensidad=contraste(key)
  const copia=Buffer.from(pixels)
  for (let i=0;i<w*h;i++) {
    const p=4*i
    const alpha=copia[p+3]
    if(!alpha)continue
    let masa=0,suma=0
    for (const j of [i-w,i+w,i-1,i+1]) {
      if(j<0 || j>=w*h || Math.abs(i%w-j%w)>1)continue
      const a=copia[4*j+3]
      suma+=(copia[4*j]*.26+copia[4*j+1]*.62+copia[4*j+2]*.12)*a
      masa+=a
    }
    const [r,g,b]=[copia[p],copia[p+1],copia[p+2]]
    const l=.26*r+.62*g+.12*b
    const relieve=(l-(masa?suma/masa:l))*intensidad
    const borde=bienes.has(key)?29*(1-masa/1020):0
    const luz=relieve+(l-95)*.085+(bienes.has(key)?13:0)-borde
    const tallo=arbol && g>b && g>r*.68
    const conifera=arbol && arbol[0]==='pino'
    const factor=taller.has(key) ? .84 : arbol ? .56+min(1,l/210)**2*.32 : 1
    pixels[p]=byte((r+luz)*factor*(tallo ? .79 : 1)+(conifera?5:0))
    pixels[p+1]=byte((g+luz)*factor+(tallo?2:0))
    pixels[p+2]=byte((b+luz*.84)*factor+(tallo?5:4))
    pixels[p+3]=byte((alpha-35)*1.42)
  }
}

// Corregir reflejos aislados en el interior de las ramas sin tocar la
// cobertura ni los bordes. Se conserva la diferencia entre canales.
function ajustarCopa({pixels,w,h}) {
  const luz=new Float32Array(w*h)
  for(let i=0;i<w*h;i++){
    const p=4*i
    luz[i]=pixels[p+3]<180?-1:.2126*pixels[p]+.7152*pixels[p+1]+.0722*pixels[p+2]
  }
  const pasos=[-w-1,-w,-w+1,-1,1,w-1,w,w+1]
  for(let y=1;y<round(h*.72);y++)for(let x=1;x<w-1;x++){
    const i=y*w+x
    if(luz[i]<0)continue
    const vecinos=pasos.map(d=>luz[i+d]).sort((a,b)=>a-b)
    if(vecinos[0]<0)continue
    const delta=luz[i]-(vecinos[3]+vecinos[4])*.5
    if(Math.abs(delta)<=22)continue
    const ajuste=round(Math.sign(delta)*min(20,(Math.abs(delta)-22)*.4))
    for(let c=i*4;c<i*4+3;c++)pixels[c]=byte(pixels[c]-ajuste)
  }
}

async function proyectar(key,angulo,ciudad) {
  if(key==='castillo'){
    const {png,ax,ay}=ciudad.castillo
    const {data:pixels,info}=await sharp(png).raw().toBuffer({resolveWithObject:true})
    return {pixels,w:info.width,h:info.height,ax,ay}
  }
  if(key==='puente')return reducir(join(arte,'puente-'+angulo+'.png'),96,80,1)
  const entrada=especies[key] ? [join(__dirname,'arboles/sprites',key+'-'+angulo+'.png'),96,164]
     : await edificio(key,angulo,girosMixtos[key])
  const t=await reducir(...entrada,escala(key))
  iluminar(key+'-'+angulo,t.pixels,t.w,t.h)
  acabado(key,t)
  if(especies[key])ajustarCopa(t)
  return t
}

async function pintar(imagen,key) {
  if (motivos[key])return extraer(key)
  if(key==='carro-este'){
    // Reorientar el original antes de iluminarlo. Invertir la pieza
    // terminada también invertiría su incidencia de luz.
    const ficha=require('../../series/piezas.json').carro
    const imagen=await sharp(join(__dirname,'../../web/estudios/carro.png')).flop().png().toBuffer()
    const t=await reducir(imagen,ficha.tamano[0]-ficha.apoyo[0],ficha.apoyo[1],escala('carro'))
    iluminar(key,t.pixels,t.w,t.h)
    acabado(key,t)
    return t
  }
  const [left,top,width,height,ax,ay]=original.sprites[key]
  const f=key==='jinete'?1:escala(key)
  const w=round(width*f),h=round(height*f)
  const fragmento=sharp(imagen.data,{raw:imagen.info}).extract({left,top,width,height})
  const pixels=await (f===1?fragmento:fragmento.resize(w,h,{fit:'fill'})).raw().toBuffer()
  const obj={pixels,w,h,ax:round(ax*w/width),ay:round(ay*h/height)}
  if (key!=='jinete')acabado(key,obj)
  return obj
}

async function empaquetar(texturas,archivo) {
  let left=3,top=3,alto=0
  const width=1024,sprites={}
  for(const [key,{w,h,ax,ay}] of Object.entries(texturas)) {
    if(left+w+3>width){left=3;top+=alto+6;alto=0}
    sprites[key]=[left,top,w,h,ax,ay]
    left+=w+6
    alto=max(alto,h)
  }
  // Copiar también los píxeles semitransparentes del jinete sin volver a premultiplicar.
  const height=top+alto+3
  const atlas=Buffer.alloc(width*height*4)
  for(const [key,[x,y,w,h]] of Object.entries(sprites)){
    const {pixels}=texturas[key]
    for(let j=0;j<h;j++)pixels.copy(atlas,4*(x+(j+y)*width),4*j*w,4*(j+1)*w)
  }
  await png(sharp(atlas,{raw:recta(width,height)})).toFile(archivo)
  return sprites
}

async function producir(outputDir=join(arte,'aventura')){
  await fs.mkdir(outputDir,{recursive:true})
  const archivo=nombre=>join(outputDir,nombre+'.png')
  const base=await sharp(join(arte,'piezas.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const texturas={},vistas=[],proyecciones={},ciudades=[]
  const tipos=[...new Set(original.piezas.map(p=>p[0]).concat(Object.keys(motivos),'carro-este'))].sort()
  for(const k of tipos)if(!modelados.has(k))texturas[k]=await pintar(base,k)
  const caras=modelo()
  for(const angulo of angulos){
    const ciudad=await recinto(caras,angulo)
    ciudades.push(ciudad)
    const vista={}
    for(const key of tipos){
      if(!modelados.has(key)){vista[key]=texturas[key];continue}
      const region=key+'-'+angulo
      vista[key]=texturas[region]=await proyectar(key,angulo,ciudad)
      proyecciones[key]??=[]
      proyecciones[key].push(region)
    }
    vistas.push(vista)
  }
  const sprites=await empaquetar(texturas,archivo('piezas'))
  const piezas=sembrar(vistas,semilla)
  const valle={semilla,ancho:lado,sol,angulos,contactos,sprites,proyecciones,piezas}
  await fs.writeFile(join(outputDir,'valle.json'),JSON.stringify(valle)+'\n')
  await png(await pradera(join(arte,'suelo.png'),piezas)).toFile(archivo('suelo'))
  for(const [i,a] of angulos.entries()) {
    const t=vistas[i],nombre='sombras-'+a
    await png(await sombras(piezas,t,escala,a,ciudades[i].sombra)).toFile(archivo(nombre))
    const capas=[{input:archivo(nombre),top:0,left:0}]
    for(const [key,x,y] of piezas.slice().sort((a,b)=>a[2]-b[2])){
      const {pixels,w,h,ax,ay}=t[key]
      capas.push({input:pixels,raw:recta(w,h),left:x-ax,top:y-ay})
    }
    const total=await sharp(archivo('suelo')).composite(capas).png().toBuffer()
    await png(sharp(total).resize(256,256).sharpen(.62)).toFile(archivo('minimapa-'+a))
  }
  console.log(piezas.length,'instancias,',Object.keys(sprites).length,'regiones')
}
module.exports={producir,escala,angulos}
if(require.main===module)producir(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
