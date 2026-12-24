'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sharp=require('../../series/node_modules/sharp')
const {render,data:{izquierda,derecha,camino}}=require('../herramientas/terreno.cjs')

// Medir la salida del generador sin regenerar ni sobrescribir el atlas del motor.
const image=render().then(png=>sharp(png).removeAlpha().raw().toBuffer())
test('El suelo compuesto se reproduce píxel por píxel desde la semilla',async()=>{
  const file=require('node:path').join(__dirname,'../godot/arte/suelo.png')
  const actual=await sharp(file).removeAlpha().raw().toBuffer()
  assert(actual.equals(await image),'Hay que regenerar el suelo de Godot')
})
const {abs,round}=Math
const size=camino.length
const luma=([r,g,b])=>.21*r+.72*g+.07*b
function sample(buffer,half=false){
  return (x,y)=>{
    const i=3*(y*size+x)
    const rgb=[buffer[i],buffer[i+1],buffer[i+2]]
    // La vista norte proyecta dos filas del mundo sobre una fila de la pantalla.
    return half?rgb.map((c,k)=>(c+buffer[i+size*3+k])*.5):rgb
  }
}

for(const half of [false,true]){
  test('Oliva, brotes verdes y espigas con relieve en '+(half?'norte al 50 % de altura':'plano a 1:1'),async()=>{
    const pixel=sample(await image,half)
    let warmth=0,contrast=0,gold=0,greens=0,n=0
    for(let y=31;y<size-30;y+=9)for(let x=29;x<size-30;x+=7){
      if((x>izquierda[y]-45&&x<derecha[y]+45) || abs(y-camino[x])<30)continue
      const p=pixel(x,y),[r,g,b]=p
      warmth+=r-g
      contrast+=abs(luma(p)-luma(pixel(x+5,y)))
      if(r>206 && g>167 && b<86)gold++
      if(g>r+5 && b<64)greens++
      n++
    }
    assert(warmth/n>2 && warmth/n<22,'Balance de oliva y ocre')
    assert(contrast/n>18 && contrast/n<36,'Contraste entre manchones de cinco píxeles')
    assert(gold/n>.008 && gold/n<.08 && greens/n>.04,'Acentos dorados y zonas húmedas')
  })
}

test('Las dos márgenes alternan piedras, vegetación y remansos',async()=>{
  const pixel=sample(await image)
  for(const side of [-1,1]){
    let rocks=0,grass=0,leaves=0,water=0,rows=0
    for(let y=12;y<size-12;y++){
      if(abs(y-800)<42)continue
      const x=side<0?izquierda[y]:derecha[y]
      let mineral=0,green=0
      // Banda a ambos lados de la orilla y banda paralela dentro del agua.
      for(let i=-6;i<=7;i++){
        const [r,g,b]=pixel(x+side*i,y)
        if(abs(r-g)<40 && abs(g-b)<43 && r>97 && b>54)mineral++
        if(g>b+42 && g>85)green++
      }
      if(mineral>4)rocks++
      if(green>4)grass++
      for(let i=12;i<=24;i++){
        const [r,g,b]=pixel(x-side*i,y)
        if(r>95 && g>114 && b<65)leaves++
        if(b>r+40 && g>r+36)water++
      }
      rows++
    }
    assert(rocks/rows>.06 && rocks/rows<.44,'Evitar una hilera continua de piedras')
    assert(grass/rows>.18,'Vegetación junto al agua')
    assert(leaves/(13*rows)>.008 && water/(13*rows)>.56,'Hojas de nenúfar y agua libre')
  }
})

test('Las dos rodadas se distinguen y se desdibujan por tramos',async()=>{
  const pixel=sample(await image)
  for(const side of [-1,1]){
    let ruts=0,light=0,worn=0,n=0
    for(let x=20;x<size-20;x++){
      const y=camino[x]
      if(x>izquierda[y]-48 && x<derecha[y]+48)continue
      const slope=(camino[x+4]-camino[x-4])/8
      const step=side/Math.hypot(1,slope)
      const values=[3,4,5,6,7,8].map(i=>luma(pixel(round(x-step*i*slope),round(y+step*i))))
      const peak=Math.max(...values),depth=peak-Math.min(...values)
      if(depth>61)ruts++
      if(depth<41)worn++
      if(peak>196)light++
      n++
    }
    assert(ruts/n>.48 && light/n>.30 && worn/n>.014,'Rodada en margen '+side)
  }
})
