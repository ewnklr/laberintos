'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sharp=require('sharp')
const {join}=require('node:path')
const {sprites}=require('../godot/arte/valle.json')
const {ciudad}=require('../herramientas/ciudad.cjs')

const lectura=ciudad().then(async ([png,ax,ay])=>{
  const {density}=await sharp(png).metadata()
  const {data,info}=await sharp(png).trim({threshold:1}).raw().toBuffer({resolveWithObject:true})
  const {width:w,height:h}=info
  const pixel=(x,y)=>4*(y*w+x)
  const alfa=(x,y)=>data[pixel(x,y)+3]
  function luz(x,y){
    const i=pixel(x,y)
    return .2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
  }
  return {density,data,w,h,x:ax+info.trimOffsetLeft,y:ay+info.trimOffsetTop,alfa,luz}
})

test('La ciudad mixta se apoya en el camino y conserva el paso bajo el arco',async()=>{
  const {density,w,h,x,y,alfa,luz}=await lectura
  assert.equal(density,96)
  assert(w>=300&&w<=390&&y>192&&y<288&&y>h*.88)
  assert(alfa(x,y)>230)
  // Franjas transversales desde el interior de la puerta hasta el último
  // escalón. Una junta abierta dejaría ver el terreno a través del arco.
  for(let i=0;i<=40;i++){
    for(let d=-6;d<=6;d++)assert(alfa(x-i+d,y-i-3)>220,'Hueco en '+[i,d])
  }
  assert(luz(x-39,y-42)+60<luz(x-39,y-30),'El arco debe distinguirse del rellano')
})

test('La muralla y el escalón de entrada siguen las dos diagonales a 30°',async()=>{
  const {h,x,y,luz,alfa}=await lectura
  // La distancia entre dos contrafuertes permite recuperar el escorzo de la
  // pared sin depender del color exacto de la piedra ni del recorte exterior.
  let mejor=Infinity,alto=0
  for(let dy=10;dy<=36;dy++){
    let suma=0
    for(let i=x-227;i<x-177;i++)for(let j=y-120;j<y-67;j++){
      suma+=Math.abs(luz(i,j)-luz(i+46,j+dy))
    }
    if(suma<mejor){mejor=suma;alto=dy}
  }
  const pie=u=>{
    let v=h-1
    while(v>0&&alfa(u,v)<180)v--
    return v
  }
  const pendiente=(pie(x-14)-pie(x+14))/28
  console.log('Ciudad, pendientes de muralla y entrada',alto/46,-pendiente)
  assert(Math.abs(alto/46-.5)<.04)
  assert(Math.abs(pendiente-.5)<.05)
})

test('El atlas contiene la misma ciudad, con un solo pase de iluminación',async()=>{
  const {data,w,h,x,y}=await lectura
  const [left,top,width,height,ax,ay]=sprites['castillo-mixta']
  assert.deepEqual([width,height,ax,ay],[w,h,x,y])
  const final=await sharp(join(__dirname,'../godot/arte/piezas.png'))
    .extract({left,top,width,height}).raw().toBuffer()
  for(let i=0;i<data.length;i+=4){
    assert.equal(data[i+3],final[i+3],'Cobertura')
    if(data[i+3]===255)assert.equal(data.readUInt32BE(i),final.readUInt32BE(i),'Color')
  }
})
