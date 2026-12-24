'use strict'
// Coordenadas sobre la lámina maestra, sin incluir el margen de corte.
// [izquierda, arriba, ancho, alto, ancho final, apoyo x, apoyo y].
// Los dos últimos valores se miden desde el origen del recorte, antes de reducir.
const path=require('node:path')
const sharp=require('sharp')
const fichas={
  castillo:['poblado',32,254,680,488,346,530,461],
  molino:['poblado',835,330,648,392,258,270,367],
  granito:['roquedo',14,126,478,306,109,246,274],
  laja:['roquedo',524,111,456,320,78,225,288],
  columnas:['roquedo',1024,109,502,328,130,258,274],
  retama:['roquedo',14,609,485,312,50,242,280],
  flores:['roquedo',518,595,480,326,40,236,286],
  canto:['sotobosque',24,178,472,270,83,237,225],
  estratos:['sotobosque',518,122,494,325,102,259,276],
  agujas:['sotobosque',1057,79,438,368,76,217,318],
  tocon:['sotobosque',23,580,449,348,48,207,287],
  rosal:['sotobosque',490,594,529,328,52,266,275],
  tronco:['sotobosque',1031,550,499,390,54,227,331],
  dintel:['roquedo',1026,545,486,402,112,242,342],
}
const clamp=t=>Math.max(0,Math.min(255,Math.round(t)))
async function recortar(id){
  const [name,left,top,width,height,target,ax,ay]=fichas[id]
  const png=path.join(__dirname,'originales',name+'.png')
  const input=await sharp(png).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  // Descartar el color residual con alfa casi nulo antes de filtrar. La
  // interpolación de área trabaja con RGB premultiplicado para no crear halos.
  for(let i=3;i<input.length;i+=4)input[i]=clamp((input[i]-12)*255/229)
  const {data,info}=await sharp(input,{raw:{width,height,channels:4}})
    .resize(target,null,{kernel:'lanczos3'}).sharpen({sigma:.64,m1:.76,m2:1.27})
    .raw().toBuffer({resolveWithObject:true})
  const piedra=['granito','laja','canto','estratos','agujas','columnas','dintel'].includes(id)
  for(let i=0;i<data.length;i+=4){
    data[i+3]=clamp((data[i+3]-25)*1.25)
    // Conservar la luz de los bordes de piedra, enfriar las grietas y
    // reservar los tonos de mayor valor para el metal y la cal de las torres.
    const l=.21*data[i]+.72*data[i+1]+.07*data[i+2]
    for(let k=0;k<3;k++){
      const col=data[i+k]
      data[i+k]=clamp((piedra ? .92 : .96)*col+(k===2?4:1)+(l-126)*.04)
    }
  }
  return [await sharp(data,{raw:info}).png().toBuffer(),Math.round(ax*target/width),Math.round(ay*info.height/height)]
}
module.exports={fichas,recortar}
