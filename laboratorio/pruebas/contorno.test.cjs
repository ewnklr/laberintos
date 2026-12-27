'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {readFile,mkdtemp,rm}=require('node:fs/promises')
const {tmpdir}=require('node:os')
const sharp=require('sharp')
const {data}=require('../herramientas/terreno.cjs')
const {producir,sembrar,camino,perfil,distanciaRio,medirSombras}=require('../herramientas/contorno.cjs')
const valle=require('../godot/arte/aventura/valle.json')
const bosque=require('../pantalla/bosques.json')
const L=valle.ancho
const dir=join(__dirname,'../pantalla')

test('Los dos cauces exteriores enlazan las orillas y las tres calzadas conservan su eje',()=>{
  for(const [y,borde] of [[-1,0],[L,L-1]]){
    const {a,b}=perfil(y)
    assert(Math.abs(a-data.izquierda[borde])<=1)
    assert(Math.abs(b-data.derecha[borde])<=1)
    const vecinos=perfil(y+(y<0?-1:1))
    assert(vecinos.a<=a || y<0)
    assert(vecinos.b>=b || y>=L)
  }
  assert(camino(-1,data.camino[0])<1)
  assert(camino(L,data.camino[L-1])<1)
  assert(camino(data.norte[0],-1)<1)
  assert(bosque.ancho>=3840+2*270 && bosque.alto>=2160+2*170)
  assert.equal(bosque.ancho,L+2*bosque.x)
  assert.equal(bosque.alto,L+2*bosque.y)
})

test('La siembra exterior deja el valle, los caminos y el agua libres en ambas proyecciones',()=>{
  assert.deepEqual(sembrar(valle.semilla,bosque.limites),bosque.piezas)
  assert.notDeepEqual(sembrar(valle.semilla+1,bosque.limites),bosque.piezas)
  let anterior=-Infinity
  for(const [k,x,y] of bosque.piezas){
    assert(y>=anterior)
    anterior=y
    const [o,n,e,s]=bosque.limites[k]
    assert(x-o>=L||y-n>=L||x+e<0||y+s<0,'Sombra exterior cortada en '+[k,x,y])
    assert(bosque.tipos.includes(k))
    assert(!['molino','jinete','castillo','aserradero','oro','puente'].includes(k))
    assert(camino(x,y)>9 && distanciaRio(x,y)>4)
    for(const id of valle.proyecciones[k]){
      const [,,w,h,ax,ay]=valle.sprites[id]
      assert(x-ax>=L||x-ax+w<=0||y-ay>=L||y-ay+h<=0)
    }
  }
})

test('La sombra de cada copa y cada roca queda dentro de su región del atlas',async()=>{
  const {paso,tipos}=bosque
  const archivos=valle.angulos.map(g=>join(dir,'sombra-'+g+'.png'))
  assert.deepEqual(await medirSombras(archivos),bosque.limites)
  for(const g of valle.angulos){
    const imagen=sharp(join(dir,'sombra-'+g+'.png'))
    assert.equal((await imagen.metadata()).density,96)
    const {data:pix,info}=await imagen.extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
    for(const [i,nombre] of tipos.entries()){
      const a=i*paso%info.width,b=Math.floor(i*paso/info.width)*paso
      for(let k=0;k<paso;k++)for(const z of [0,paso-1]){
        if(pix[(b+k)*info.width+a+z]||pix[(b+z)*info.width+a+k])
          assert.fail('Sombra recortada en '+nombre+' a '+g+'°')
      }
    }
  }
})

if(process.argv.includes('--reproducir'))test('El perímetro completo se regenera byte a byte',async()=>{
  const destino=await mkdtemp(join(tmpdir(),'pradera-'))
  try{
    await producir(destino)
    for(const f of ['bosques.json','sombra-22.png','sombra-35.png','contorno.webp']){
      const [actual,publicado]=await Promise.all([destino,dir].map(c=>readFile(join(c,f))))
      assert(actual.equals(publicado),f)
    }
  }finally{await rm(destino,{recursive:true,force:true})}
})
