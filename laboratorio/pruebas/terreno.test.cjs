'use strict'
const { test }=require('node:test')
const assert=require('node:assert/strict')
const { join }=require('node:path')
const sharp=require('../../series/node_modules/sharp')
const { izquierda, derecha, rio, camino }=require('../herramientas/terreno.cjs').data

test('Coordenadas, acceso y anchura del río',()=>{
  for(const array of [izquierda,derecha,rio,camino]){
    assert.equal(array.length,1600)
    assert(array.every(n=>Number.isInteger(n)&&n>=0&&n<1600))
  }
  for(let j=0;j<1600;j++){
    assert.equal(rio[j],Math.round((izquierda[j]+derecha[j])/2))
    assert(derecha[j]-izquierda[j]>50)
    if(j>0)assert(Math.abs(camino[j]-camino[j-1])<=2)
    if(Math.abs(j-800)<=46)assert(Math.abs(rio[j]-800)<=5)
    if(Math.abs(j-800)<=16)assert.deepEqual([izquierda[j],derecha[j]],[756,844])
  }
  for(const [x,y] of [[688,816],[800,800],[944,800]])assert.equal(camino[x],y)
})

test('Escala y continuidad de las calzadas hasta las dos orillas',async()=>{
  const src=sharp(join(__dirname,'../godot/arte/suelo.png'))
  const m=await src.metadata()
  assert.deepEqual([m.width,m.height,m.density,m.orientation],[1600,1600,96,1])
  const {data,info}=await src.removeAlpha().raw().toBuffer({resolveWithObject:true})
  const color=(x,y)=>{const i=(x+y*info.width)*3;return [data[i],data[i+1],data[i+2]]}
  const surface=([r,g,b])=>r>=g+30&&g>=b+30
  for(let x=0;x<1600;x++){
    const y=camino[x]
    if(x>izquierda[y]&&x<derecha[y]) continue
    const points=Array.from({length:7},(_,i)=>color(x,y-3+i))
    assert(points.filter(surface).length>=4,'Corte en x='+x)
  }
  for(const [x,y] of [[496,688],[1008,688],[1118,406]]) assert(surface(color(x,y)))
  for(let x=760;x<=840;x++){
    const [r,g,b]=color(x,800)
    assert(r<g&&r<b)
  }
})

test('La pradera conserva volumen sin competir con las copas por contraste',async()=>{
  const textura=sharp(join(__dirname,'../godot/arte/suelo.png')).removeAlpha()
  for(const [left,top] of [[637,915],[903,825],[643,629]]){
    const n=40
    const data=await textura.clone().extract({left,top,width:n,height:n}).raw().toBuffer()
    const y=i=>.21*data[3*i]+.72*data[3*i+1]+.07*data[3*i+2]
    let ruido=0
    const intensidades=[]
    for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
      const q=i+j*n
      intensidades.push(y(q))
      ruido+=Math.abs(y(q)-(y(q-1)+y(q+1)+y(q-n)+y(q+n))*.25)
    }
    intensidades.sort((a,b)=>a-b)
    assert(ruido/intensidades.length<12,'Textura de alta frecuencia en '+[left,top])
    assert(intensidades.at(-72)-intensidades[72]>28,'Pradera sin variación tonal')
  }
})
