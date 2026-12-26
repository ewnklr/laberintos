'use strict'
const assert = require('node:assert/strict')
const {test} = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('../../series/node_modules/sharp')
const {verificar} = require('./visibilidad.cjs')
const scene = require('../godot/arte/valle.json')
const arte = path.join(__dirname,'../godot/arte')

test('Las cinco vistas de referencia conservan la lectura de los bienes, el jinete y el puente', async () => {
  assert.deepEqual(await verificar(),[])
})
test('Desplazarse hasta el puente o el molino conserva umbrales y siluetas',async()=>{
  for(const centro of [[800,800],[1128,834]]){
    assert.deepEqual(await verificar([0,1,2,3,4],Array(5).fill(centro)),[])
  }
})
test('La prueba a 22° conserva las posiciones y limita la oclusión de las piezas principales',async()=>{
  assert.deepEqual(await verificar([3]),[])
  const {project}=require('../herramientas/sembrar.cjs')
  assert(scene.piezas.length>=500 && scene.piezas.length<=800)
  for (const [,x,y] of scene.piezas) {
    const [u,v]=project(x-800,y-800,2)
    const [s,t]=project(x-800,y-800,3)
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
test('La nueva luz conserva el contorno y la capa azul del jinete a escala nativa', async () => {
  const [left,top,width,height,ax,ay]=scene.sprites.jinete
  assert.equal(ay,96)
  assert.equal(height,96)
  const bytes = async im=>im.ensureAlpha().raw().toBuffer()
  const ref=await bytes(sharp(path.resolve(arte,'../../../web/estudios/f01-castano.png')).extract({left:64-ax,top:112-ay,width,height}))
  const actual=await bytes(sharp(path.resolve(arte,'piezas.png')).extract({left,top,width,height}))
  const azul=(p,i)=>p[i+2]>p[i]+30 && p[i+2]>p[i+1]+20
  let total=0,comunes=0
  for(let i=0;i<actual.length;i+=4){
    assert.equal(actual[i+3],ref[i+3])
    if(ref[i+3]<220)continue
    if(azul(actual,i)||azul(ref,i))total++
    if(azul(actual,i)&&azul(ref,i))comunes++
  }
  assert(comunes/total>.90)
})
test('Capas continuas, nativas y sin mipmaps en las texturas principales',async()=>{
  for (const key of ['suelo','sombras-2d','sombras-3d','sombras-45','puente','puente-45','puente-45-22','piezas','minimapa','minimapa-mixta','sombras-mixta']){
    const m=await sharp(path.join(arte,key+'.png')).metadata()
    assert.equal(m.density,96)
    if(key==='suelo'||key.startsWith('sombras-'))assert.deepEqual([m.width,m.height],[1600,1600])
    if(key.startsWith('minimapa'))assert.deepEqual([m.width,m.height],[256,256])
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
  assert.equal(xyz.count,model.accessors[mesh.attributes.NORMAL]?.count)
  assert(model.accessors[mesh.indices].count/3<7000)
})
