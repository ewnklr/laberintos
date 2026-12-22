'use strict'
const assert = require('node:assert/strict')
const {test} = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('../../series/node_modules/sharp')
const {verificar} = require('./visibilidad.cjs')
const scene = require('../godot/arte/valle.json')
const arte = path.join(__dirname,'../godot/arte')

test('Las tres vistas de referencia conservan la lectura de los bienes, el jinete y el puente', async () => {
  assert.deepEqual(await verificar(),[])
})
test('La prueba a 22° conserva las posiciones y limita la oclusión de las piezas principales',async()=>{
  const solapes=await verificar([3])
  // Registrar por separado las oclusiones del ángulo de prueba. Un nuevo
  // objeto oculto o un empeoramiento en cualquiera de ellos debe fallar.
  const limites = new Map([
    ['madera:900:858',70], ['ambar:987:410',37],
    ['mineral:619:704',91], ['desfiladero:532:688',95]
  ])
  for (const s of solapes) {
    const umbral = limites.get([s.key,s.x,s.y].join(':')) ?? 98
    assert(s.visible >= umbral,JSON.stringify(s))
  }
  assert.equal(scene.piezas.length,422)
  const {project}=require('../herramientas/sembrar.cjs')
  for (const [,x,y] of scene.piezas) {
    const [u,v]=project(x-748,y-716,2)
    const [s,t]=project(x-748,y-716,3)
    assert.equal(u,s)
    assert(Math.abs(t-v*Math.sin(22*Math.PI/180)*2)<1e-6)
  }
})
test('Atlas y apoyos en píxeles enteros, sin sangrado',async () => {
  const {data,info:{width,height}} = await sharp(path.join(arte,'piezas.png')).raw().toBuffer({resolveWithObject:true})
  assert.equal(scene.ancho,50*32)
  const boxes=[]
  for(const [name,sprite] of Object.entries(scene.sprites)){
    const [x,y,w,h,ax,ay]=sprite
    assert.equal(sprite.length,6)
    assert(sprite.every(Number.isInteger))
    assert(x>0&&y>0&&x+w<width&&y+h<height&&ax>=0&&ay>=0&&ax<=w&&ay<=h,name)
    for(const [i,j,a,b] of boxes)assert(x>=i+a+3||y>=j+b+3||i>=x+w+3||j>=y+h+3,'Solapamiento de '+name)
    boxes.push(sprite)
    let nonempty=0
    for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)if(data[4*(row*width+col)+3]>127)nonempty++
    assert(nonempty>64,name)
  }
  for(const [k,x,y] of scene.piezas){
    assert(Object.hasOwn(scene.sprites,k))
    assert(x>=0&&x<1600&&y>=0&&y<1600&&Number.isInteger(x)&&Number.isInteger(y))
  }
  for(const name of ['puente','jinete','aserradero'])assert.equal(scene.piezas.filter(a=>a[0]===name).length,1)
})
test('El jinete coincide con la pieza original hasta el último píxel opaco', async () => {
  const [left,top,width,height,ax,ay]=scene.sprites.jinete
  assert.equal(ay,96)
  assert.equal(height,96)
  const bytes = async im=>im.ensureAlpha().raw().toBuffer()
  const ref=await bytes(sharp(path.resolve(arte,'../../../web/estudios/f01-castano.png')).extract({left:64-ax,top:112-ay,width,height}))
  const actual=await bytes(sharp(path.resolve(arte,'piezas.png')).extract({left,top,width,height}))
  for(let i=0;i<actual.length;i+=4){
    assert.equal(actual[i+3],ref[i+3])
    if (ref[i+3]===255)assert.equal(actual.readUInt32BE(i),ref.readUInt32BE(i))
  }
})
test('Capas continuas, nativas y sin mipmaps en las texturas principales',async()=>{
  for (const key of ['suelo','sombras-2d','sombras-3d','puente','puente-45','puente-45-22','piezas','minimapa']){
    const m=await sharp(path.join(arte,key+'.png')).metadata()
    assert.equal(m.density,96)
    if(key==='suelo'||key.startsWith('sombras-'))assert.deepEqual([m.width,m.height],[1600,1600])
    if(key.startsWith('puente'))assert.deepEqual([m.width,m.height],[192,128])
    const preset=path.join(arte,key+'.png.import')
    const settings=fs.readFileSync(preset,'utf8')
    assert.match(settings,/^mipmaps\/generate=false$/m)
    assert.match(settings,/^detect_3d\/compress_to=0$/m)
    assert.match(settings,/^compress\/mode=0$/m)
  }
})
test('GLB del puente con colores por vértice, 136 unidades de luz total',()=>{
  const glb=fs.readFileSync(path.join(arte,'puente.glb'))
  assert.equal(glb.toString('ascii',0,4),'glTF')
  assert.equal(glb.readUInt32LE(8),glb.length)
  const model=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  const mesh=model.meshes[0].primitives[0]
  const xyz=model.accessors[mesh.attributes.POSITION]
  assert.equal(model.meshes.length,1)
  assert.equal(xyz.max[0]-xyz.min[0],136)
  assert.equal(xyz.count,model.accessors[mesh.attributes.COLOR_0].count)
  assert(model.accessors[mesh.indices].count/3<7000)
})
