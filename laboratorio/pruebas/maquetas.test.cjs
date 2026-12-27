'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const sharp=require('sharp')
const {modelos,render,contactos}=require('../herramientas/maquetas.cjs')
const {modelo:jinete}=require('../herramientas/jinete.cjs')
const {proyectar}=require('../herramientas/proyeccion-recinto.cjs')
const datos=require('../godot/arte/aventura/valle.json')
const imagen=join(__dirname,'../godot/arte/aventura/piezas.png')
const atlas=sharp(imagen).raw().toBuffer({resolveWithObject:true})

test('La máscara de inspección coincide con la cobertura del atlas en cada píxel',async()=>{
  const {data,info}=await atlas
  assert.deepEqual(datos.atlas,{ancho:info.width,alto:info.height})
  assert.deepEqual(Object.keys(datos.mascaras),Object.keys(datos.sprites))
  for(const [id,[u,v,w,h]] of Object.entries(datos.sprites)){
    const bits=Buffer.from(datos.mascaras[id],'base64')
    assert.equal(bits.length,Math.ceil(w*h/8))
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=i+w*j
      const valor=!!(bits[k>>3]&(1<<(k&7)))
      const opaco=data[4*(u+i+(v+j)*info.width)+3]>=64
      if(valor!==opaco)assert.fail('Hueco o cobertura incorrectos en '+[id,i,j])
    }
  }
})

test('Cada malla tiene volumen y caras válidas con coordenadas de textura finitas',()=>{
  assert.equal(Object.keys(modelos).length,44)
  for(const [tipo,crear] of Object.entries(modelos)){
    const caras=crear({grados:35})
    const max=[-Infinity,-Infinity,-Infinity],min=[Infinity,Infinity,Infinity]
    for(const {vertices,material} of caras){
      if(vertices.length!==3||typeof material!=='function')assert.fail(tipo)
      for(const p of vertices){
        if(p.length!==5||!p.every(Number.isFinite))assert.fail('Vértice inválido en '+tipo)
        for(let j=0;j<3;j++){
          max[j]=Math.max(max[j],p[j])
          min[j]=Math.min(min[j],p[j])
        }
      }
      const [a,b,c]=vertices
      const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
      const p=c[0]-a[0],q=c[1]-a[1],r=c[2]-a[2]
      if(Math.hypot(v*r-w*q,w*p-u*r,u*q-v*p)<=1e-8)assert.fail('Cara degenerada en '+tipo)
    }
    assert(max.every((v,i)=>v-min[i]>1),tipo)
    assert(min[2]<=.05,tipo+' por encima del suelo')
  }
})

for(const grados of datos.angulos){
  test('El jinete conserva 64 px hasta la coronilla y 96 px con asta a '+grados+'°',async()=>{
    const cuerpo=jinete({pendon:false,penacho:false,grados})
    const {castillo:{png}}=await proyectar(cuerpo,grados)
    const {width,height}=await sharp(png).metadata()
    assert.deepEqual([width,height],[66,64])
    const completo=await render('jinete',grados)
    assert.deepEqual([completo.w,completo.h,completo.ax,completo.ay],[66,96,33,96])
    assert.deepEqual(contactos(grados),datos.contactos[grados])
  })
}

// El recorrido lento vuelve a rasterizar los cuarenta y cuatro modelos.
// Comparar píxeles y pivotes con la región empaquetada, sin escribir sobre ella.
if(process.argv.includes('--reproducir')){
  for(const [i,grados] of datos.angulos.entries()){
    test('Proyección exacta de todas las mallas a '+grados+'°',async()=>{
      const {data,info}=await atlas
      for(const tipo of Object.keys(modelos)){
        const t=await render(tipo,grados)
        const [left,top,width,height,ax,ay]=datos.sprites[datos.proyecciones[tipo][i]]
        assert.deepEqual([t.w,t.h,t.ax,t.ay],[width,height,ax,ay],tipo)
        const pixels=await sharp(data,{raw:info}).extract({left,top,width,height}).raw().toBuffer()
        assert(t.pixels.equals(pixels),tipo)
      }
    })
  }
}
