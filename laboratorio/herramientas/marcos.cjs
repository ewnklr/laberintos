'use strict'
// Recortes para paneles extensibles del atlas de interfaz.
const sharp = require('../../series/node_modules/sharp')
const path = require('node:path')
const destino = path.join(__dirname, '../godot/arte')
const origen = path.join(__dirname, '../../arte/interfaz.png')
const label = (image, key) => image.withMetadata({density:96,orientation:1}).png().toFile(path.join(destino,key+'.png'))
async function panels() {
  function crop(left, top, width, height) {
    return sharp(origen).extract({left,top,width,height}).png().toBuffer()
  }
  const ends = [{left:0,top:0,input:await crop(0,0,92,86)}, {left:300,top:0,input:await crop(1444,0,92,86)}]
  const board = sharp(await crop(1256,0,188,86)).resize(392,86,{fit:'fill'}).composite(ends)
  await label(board,'madera')
  const sides = [
    {left:0,top:0,input:await crop(1177,86,54,63)},
    {left:138,top:0,input:await crop(1482,86,54,63)},
    {left:0,top:129,input:await crop(1177,953,54,63)},
    {left:138,top:129,input:await crop(1482,953,54,63)}
  ]
  const fill = await crop(1204,272,26,67)
  const base = await sharp({create:{width:192,height:192,channels:3,background:'#0b1c15'}})
    .composite([{input:fill,tile:true}]).png().toBuffer()
  const rim = [
    {left:54,top:0,input:await sharp(await crop(1260,86,142,27)).resize(84,27,{fit:'fill'}).png().toBuffer()},
    {left:54,top:165,input:await sharp(await crop(1260,989,142,27)).resize(84,27,{fit:'fill'}).png().toBuffer()},
    {left:0,top:63,input:await crop(1177,209,28,66)},
    {left:164,top:63,input:await crop(1508,209,28,66)}
  ]
  await label(sharp(base).composite([...sides,...rim]),'cuero')
  await label(sharp(path.join(__dirname,'../../web/rosa.svg'),{density:300}).resize(128,128),'rosa')
  // Textura de mesa sin textos ni imágenes de la partida.
  const size=768, data=Buffer.alloc(size*size*3)
  let seed=513
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const grid=Float32Array.from({length:64*64},()=>rng()-.5)
  const lerp=(a,b,r)=>a+(b-a)*r*r*(3-2*r)
  function noise(x,y,n) {
    x*=n/size;y*=n/size
    const i=Math.floor(x),j=Math.floor(y)
    const at=(a,b)=>grid[a%n+b%n*64]
    return lerp(lerp(at(i,j),at(i+1,j),x-i),lerp(at(i,j+1),at(i+1,j+1),x-i),y-j)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let shape=noise(x,y,5)+.45*noise(x,y,12)+.21*noise(x,y,24)+.06*noise(x,y,48)
    const contour=(1+Math.cos(shape*87))*.5
    const d=shape*4+(rng()-.5)*5+Math.pow(contour,14)*6
    const j=(x+y*size)*3
    data[j]=Math.round(9+d*.95);data[j+1]=Math.round(21+d);data[j+2]=Math.round(19+d*.86)
  }
  await label(sharp(data,{raw:{width:size,height:size,channels:3}}),'mesa')
}
panels()
