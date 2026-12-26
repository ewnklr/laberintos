'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const valle=require('../godot/arte/valle.json')
const {data,tracks,distBank}=require('../herramientas/terreno.cjs')
const {scatter,nearPath,HIGHLIGHTS,SEED,project}=require('../herramientas/sembrar.cjs')
const {join}=require('node:path')
const sharp=require('../../series/node_modules/sharp')
const tipos=require('../herramientas/arboles/tipos.json')

test('En el plano nativo el castillo y el molino tienen acceso, escala y región propia',()=>{
  for(const [key,via,min,max] of [['castillo','oeste',300,390],['molino','trigo',212,320]]){
    const items=valle.piezas.filter(([k])=>k===key)
    assert.equal(items.length,1,key)
    const [,x,y]=items[0]
    assert.equal(data[via][y],x)
    assert(nearPath(x,y))
    const [,,ancho,alto,ax,ay]=valle.sprites[key]
    assert(ancho>=min&&ancho<=max)
    assert(ay>alto*.88 && ax>0 && ax<ancho)
    assert(key!=='castillo'||(ay>valle.sprites.jinete[5]*2&&ay<valle.sprites.jinete[5]*3))
  }
})
test('El sembrado construye grupos mixtos y deja libre el acceso al castillo',()=>{
  for(const seed of [SEED,SEED+1,31337,0]){
    const bosque=scatter(seed).slice(HIGHLIGHTS.length)
    const arboles=bosque.filter(([k])=>tipos[k])
    const vecinos=arboles.filter(([k,x,y])=>arboles.some(([id,u,v])=>
      tipos[id][0]!==tipos[k][0]&&Math.hypot(x-u,y-v)<55))
    assert(vecinos.length>arboles.length*.55,'Faltan grupos mixtos en la semilla '+seed)
    for(const k of ['granito','laja','retama','flores'])assert(bosque.some(([id])=>id===k),k)
    for(const [id,x,y] of bosque)assert(!nearPath(x,y,id.startsWith('base-')?14:18),id)
  }
})

test('Los desvíos se unen por el eje y sólo el puente cruza agua',()=>{
  assert(distBank(329,813)<0 && distBank(222,813)>0)
  for(const {key,vertical,curve} of tracks){
    if(vertical){
      const [y,x]=curve.at(-1)
      assert.equal(data[key][y],x)
      if(key==='norte')assert.equal(data.oeste[y],x)
      else assert.equal(data.camino[x],y)
    }
    for(const [i,j] of data[key].entries()){
      if(j<0)continue
      const [x,y]=vertical?[j,i]:[i,j]
      const enAgua=distBank(x,y)<0
      assert.equal(enAgua,key==='camino'&&x>756&&x<844)
    }
  }
})

test('Ninguna roca proyectada tapa el eje de los caminos en las cinco cámaras',async()=>{
  const png=join(__dirname,'../godot/arte/piezas.png')
  const {data:alpha,info}=await sharp(png).extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
  const rocas=new Set(['granito','laja','canto','estratos','agujas'])
  const muestras=[0,1,31337,SEED,SEED+1,0xffffffff].map(seed=>
    [seed,scatter(seed).filter(([id])=>rocas.has(id))])
  for(const modo of [0,1,2,3,4]){
    const camino=[]
    for(const {key,vertical} of tracks){
      for(const [i,j] of data[key].entries()){
        if(j>=0)camino.push(vertical?project(j,i,modo):project(i,j,modo))
      }
    }
    for(const [seed,piezas] of muestras){
      for(const [id,x,y] of piezas){
        const [ox,oy]=project(x,y,modo)
        const [u,v,w,h,ax,ay]=valle.sprites[id]
        for(const [a,b] of camino){
          const i=Math.round(a-ox+ax), j=Math.round(b-oy+ay)
          if(i<0||i>=w||j<0||j>=h)continue
          assert(alpha[u+i+(v+j)*info.width]<128,'Camino oculto '+[seed,modo,id,x,y])
        }
      }
    }
  }
})
