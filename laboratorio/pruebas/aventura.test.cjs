'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const sharp=require('../../series/node_modules/sharp')
const anterior=require('../godot/arte/valle.json')
const mapa=require('../godot/arte/aventura/valle.json')
const {ancho,angulos,contactos,piezas,sprites,proyecciones}=mapa
const {project,SEED,HIGHLIGHTS}=require('../herramientas/sembrar.cjs')
const {distBank}=require('../herramientas/terreno.cjs')
const {camino}=require('../herramientas/pradera.cjs')
const {sembrar}=require('../herramientas/arboledas.cjs')
const {girosMixtos,dimensiones}=require('../herramientas/edificios.cjs')
const {escala}=require('../herramientas/aventura.cjs')
const especies=require('../herramientas/arboles/tipos.json')
const dir=join(__dirname,'../godot/arte/aventura')
const archivo=id=>join(dir,id+'.png')
const imagen=id=>sharp(archivo(id))
const tipos=new Set(piezas.map(p=>p[0]))
const clave=(id,i)=>proyecciones[id]?.[i]??id
const {sin,cos,round,PI,hypot}=Math

// Recuperar las piezas finales desde el atlas publicado. Así el control
// de siembra ve las mismas siluetas y apoyos que la exportación de Godot.
async function leer(){
  const {data,info}=await imagen('piezas').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const regiones={}
  for(const [key,[x,y,w,h,ax,ay]] of Object.entries(sprites)){
    assert([x,y,w,h,ax,ay].every(Number.isInteger))
    assert(x>=3 && y>=3 && x+w+3<=info.width && y+h+3<=info.height,key)
    assert(ax>=0 && ay>=0 && ax<=w && ay<=h,key)
    const pixels=Buffer.alloc(w*h*4)
    for(let j=0;j<h;j++){
      const p=4*(x+(j+y)*info.width)
      data.copy(pixels,j*w*4,p,p+w*4)
    }
    regiones[key]={pixels,w,h,ax,ay}
  }
  return angulos.map((_,i)=>Object.fromEntries([...tipos].map(id=>[id,regiones[clave(id,i)]])))
}
const atlas=leer()

test('Dos proyecciones locales por modelo, mismas dimensiones de suelo y mismo jinete',async()=>{
  const [baja,alta]=await atlas
  assert.deepEqual(angulos,[22,35])
  assert.equal(ancho,50*32)
  assert.equal(mapa.semilla,SEED)
  assert.deepEqual(mapa.sol,anterior.sol)
  const modelos=['castillo','puente','aserradero','cobertizo',...Object.keys(especies)]
  assert.deepEqual(new Set(Object.keys(proyecciones)),new Set(modelos))
  assert.deepEqual(new Set(Object.keys(sprites)),new Set([...tipos].flatMap(id=>proyecciones[id]??[id])))
  for(const id of tipos){
    if(!proyecciones[id]){
      assert.equal(baja[id],alta[id])
      continue
    }
    assert.deepEqual(proyecciones[id],angulos.map(a=>id+'-'+a))
    assert(!baja[id].pixels.equals(alta[id].pixels),'Modelo sin reproyectar '+id)
    assert(Math.abs(baja[id].w-alta[id].w)<=2,'Cambio de escala horizontal en '+id)
  }
  for(const [k,x,y] of piezas){
    assert(Number.isInteger(x)&&Number.isInteger(y))
    assert.deepEqual(project(x,y,5),[x,y])
    assert.deepEqual(project(x,y,6),[x,y])
    for(const t of [alta[k],baja[k]])assert(x>=t.ax&&y>=t.ay&&x+t.w-t.ax<=ancho&&y+t.h-t.ay<=ancho,k)
  }
  const [left,top,width,height,ax,ay]=anterior.sprites.jinete
  assert.deepEqual(sprites.jinete.slice(2),[66,96,33,96])
  assert.deepEqual([width,height,ax,ay],sprites.jinete.slice(2))
  const original=await imagen('../piezas').extract({left,top,width,height}).raw().toBuffer()
  assert(original.equals(alta.jinete.pixels),'Montura o pendón modificados')
})

test('Densidad y muestreo puntual de todas las capas de aventura',async()=>{
  for(const nombre of ['piezas','suelo',...angulos.flatMap(a=>['sombras-'+a,'minimapa-'+a])]){
    const m=await imagen(nombre).metadata()
    assert.deepEqual([m.density,m.orientation],[96,1],nombre)
    if(nombre!=='piezas'){
      const lado=nombre.startsWith('mini')?256:ancho
      assert.deepEqual([m.width,m.height],[lado,lado],nombre)
    }
    const config=readFileSync(archivo(nombre)+'.import','utf8')
    assert.match(config,/mipmaps\/generate=false/)
    assert.match(config,/compress\/mode=0/)
  }
  const cajas=[]
  for(const [id,rect] of Object.entries(sprites)){
    const [x,y,w,h]=rect
    for(const [u,v,a,b] of cajas)assert(x>=u+a+6||u>=x+w+6||y>=v+b+6||v>=y+h+6,'Solapamiento en '+id)
    cajas.push(rect)
  }
})

test('Repetir la siembra recupera la escena y una nueva semilla conserva los destinos',async()=>{
  const vistas=await atlas
  const a=sembrar(vistas,SEED)
  assert.deepEqual(a,piezas)
  assert.deepEqual(a.slice(0,HIGHLIGHTS.length).map(([k,x,y])=>[k==='carro-este'?'carro':k,x,y]),HIGHLIGHTS)
  const b=sembrar(vistas,SEED+1)
  assert.notDeepEqual(b,a)
  assert.deepEqual(b.slice(0,65),a.slice(0,65))
  for(const lista of [a,b]){
    const bosque=lista.filter(([id])=>especies[id])
    assert(bosque.length>800)
    assert.deepEqual(new Set(bosque.map(p=>p[0])),new Set(Object.keys(especies)))
    for(const [id,x,y] of bosque){
      assert(camino(x,y)>=7 && distBank(x,y)>0,'Tronco en el paso '+[id,x,y])
    }
  }
})

function distanciaAlDibujo({pixels,w,h,ax,ay},dx,dy){
  let d=Infinity
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(pixels[4*(x+y*w)+3]<127)continue
    d=Math.min(d,hypot(x-ax-dx,y-ay-dy))
  }
  return d
}

test('Calzada continua desde el portal, el molino y el acceso al taller hasta los estribos',async()=>{
  for(const [id,x,y] of piezas){
    if(['castillo','molino','aserradero','puente','jinete'].includes(id))assert(camino(x,y)<.1,id)
  }
  for(const [x,y] of [[499,691],[505,696],[512,703],[992,694],[988,698],[985,706],[982,724],[979,731]]){
    assert(camino(x,y)<1.1,'Huella descentrada en '+[x,y])
  }
  assert.deepEqual(contactos.puente,[[-68,0],[68,0]])
  for(const [dx,dy] of contactos.puente){
    assert(camino(800+dx,800+dy)<4 && distBank(800+dx,800+dy)>0)
  }
  const rgb=await imagen('suelo').removeAlpha().raw().toBuffer()
  for(let x=690;x<=891;x++){
    if(distBank(x,800)<16)continue
    let piedras=0
    for(let y=789;y<830;y++){
      if(camino(x,y)>4)continue
      const i=3*(x+y*ancho)
      if(rgb[i]>rgb[i+1] && rgb[i+1]>rgb[i+2])piedras++
    }
    assert(piedras>=4,'Corte del camino antes del estribo en '+x)
  }
})

for(const [i,grados] of angulos.entries()){
  test('Cascos, ruedas, estribos y raíces registrados en la sombra a '+grados+'°',async()=>{
    const vista=(await atlas)[i]
    const alpha=await imagen('sombras-'+grados).extractChannel('alpha').raw().toBuffer()
    const sombra=(x,y)=>alpha[x+y*ancho]
    assert.deepEqual(contactos.jinete,[[-22,-1],[-14,-2],[6,0],[14,-1]])
    for(const [id,puntos] of Object.entries(contactos)){
      for(const [dx,dy] of puntos){
        assert(distanciaAlDibujo(vista[id],dx,dy)<=1,'Apoyo separado de '+[id,dx,dy])
        for(const [k,x,y] of piezas)if(k===id){
          assert(sombra(x+dx,y+dy)>=(id==='puente'?25:190),'Contacto perdido '+[id,x+dx,y+dy])
        }
      }
    }
    for(const id of Object.keys(especies))assert(distanciaAlDibujo(vista[id],0,0)<=2,'Raíz '+id)
    for(const [id,x,y] of piezas){
      if(especies[id])assert(sombra(x,y)>190,'Raíz sin sombra '+[id,x,y])
      if(id==='castillo')assert(distanciaAlDibujo(vista[id],0,0)<=1 && sombra(x,y)>145,'Escalón')
      if(!dimensiones[id])continue
      const [a,f]=dimensiones[id],giro=girosMixtos[id]*PI/180
      const esquinas=[[-a,0],[a,0],[-a,f],[a,f]]
      if(id==='aserradero')esquinas.push([59,39],[-8,-25])
      for(const [u,v] of esquinas){
        const dx=round(escala(id)*(u*cos(giro)+v*sin(giro)))
        const dy=round(escala(id)*sin(grados*PI/180)*(u*sin(giro)-v*cos(giro)))
        assert(sombra(x+dx,y+dy)>=150,'Poste, rueda o tabla sin sombra '+[id,u,v,dx,dy])
        if(v===-25)assert(camino(x+dx,y+dy)<3,'Camino separado de las tablas')
      }
    }
  })
}

test('La ciudad se proyecta desde caras con área y reproduce el umbral en las dos vistas',async()=>{
  const {modelo}=require('../herramientas/recinto.cjs')
  const {proyectar}=require('../herramientas/proyeccion-recinto.cjs')
  const caras=modelo()
  let invalidas=0
  for(const {vertices:[a,b,c]} of caras){
    const [u,v,w]=b.map((x,i)=>x-a[i])
    const [p,q,r]=c.map((x,i)=>x-a[i])
    const superficie=hypot(v*r-w*q,w*p-u*r,u*q-v*p)
    if(!Number.isFinite(superficie)||superficie<1e-8)invalidas++
  }
  assert.equal(invalidas,0,'Triángulos sin normal definida')
  for(const [i,grados] of angulos.entries()){
    const {castillo:{png,ax,ay}}=await proyectar(caras,grados)
    const ciudad=(await atlas)[i].castillo
    const {data,info}=await sharp(png).raw().toBuffer({resolveWithObject:true})
    assert.deepEqual([info.width,info.height,ax,ay],[ciudad.w,ciudad.h,ciudad.ax,ciudad.ay])
    assert(data.equals(ciudad.pixels),'Pintura diferente del modelo a '+grados+'°')
  }
})
