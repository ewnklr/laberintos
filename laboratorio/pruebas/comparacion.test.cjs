'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {readFileSync}=require('node:fs')
const sharp=require('sharp')
const {par,ciudad,tomas}=require('../herramientas/comparar.cjs')
const {modelo:posta}=require('../herramientas/posta.cjs')
const {proyectar}=require('../herramientas/proyeccion-recinto.cjs')
const {cos,sin,PI,abs,hypot}=Math
const carpeta=join(__dirname,'../godot/arte/comparacion')
const datos={
  posta:{modelo:posta,ancho:100,limites:[310,194,443,300],cambios:[5500,8000]},
  ciudad:{modelo:()=>ciudad(329),ancho:329,limites:[90,96,510,396],cambios:[48000,61500]}
}

test('Las dos aguas de la posta comparten dirección y largo de fondo con la cumbrera',()=>{
  const caras=posta(),g=tomas.posta.grados*PI/180
  // En las dos caras inclinadas, la primera coordenada de textura sigue
  // la profundidad de la casa desde 3 hasta 39. Leer los bordes de la malla.
  const lados=[]
  for(const {vertices} of caras){
    if(!vertices.some(p=>p[2]===40)||!vertices.some(p=>p[2]===23))continue
    for(const [i,j] of [[0,1],[1,2],[2,0]]){
      const a=vertices[i],b=vertices[j]
      if(a[2]!==b[2]||![23,40].includes(a[2])||abs(a[3]-b[3])!==36)continue
      const d=Math.sign(b[3]-a[3])
      lados.push([(b[0]-a[0])*d,((b[1]-a[1])*sin(g)-(b[2]-a[2])*cos(g))*d])
    }
  }
  assert.equal(lados.length,4)
  for(const [dx,dy] of lados){
    assert(abs(dx-lados[0][0])<1e-8&&abs(dy-lados[0][1])<1e-8)
    assert(abs(hypot(dx,dy/sin(g))-36)<1e-8)
  }
})

for(const [nombre,{modelo,ancho,limites,cambios}] of Object.entries(datos)){
  test(nombre+' conserva el apoyo y el ancho de referencia sin caras degeneradas',async()=>{
    const caras=modelo()
    for(const {vertices:[a,b,c]} of caras){
      const [u,v,w]=b.map((x,i)=>x-a[i])
      const [p,q,r]=c.map((x,i)=>x-a[i])
      const area=hypot(v*r-w*q,w*p-u*r,u*q-v*p)
      assert(Number.isFinite(area)&&area>1e-8)
    }
    const {castillo:{png,ax,ay}}=await proyectar(caras,tomas[nombre].grados)
    const {data,info}=await sharp(png).raw().toBuffer({resolveWithObject:true})
    assert(abs(info.width-ancho)<=1)
    assert(data[(ax+ay*info.width)*4+3]>230)
  })
  test(nombre+' conserva los píxeles fuera de la pieza y su sombra',async()=>{
    const [a,b]=await Promise.all(['a','b'].map(async letra=>{
      const imagen=sharp(join(carpeta,nombre+'-'+letra+'.png'))
      const {width,height,density}=await imagen.metadata()
      assert.deepEqual([width,height,density],[736,480,96])
      return imagen.removeAlpha().raw().toBuffer()
    }))
    let total=0
    const [x0,y0,x1,y1]=limites
    for(let i=0;i<a.length;i+=3){
      if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])continue
      const x=i/3%736,y=Math.floor(i/3/736)
      assert(x>=x0&&y>=y0&&x<=x1&&y<=y1,'Diferencia fuera del objeto en '+[x,y])
      total++
    }
    assert(total>cambios[0]&&total<cambios[1],String(total))
  })
}
// La reconstrucción completa se evalúa aparte del recorrido rápido.
if(require.main===module && process.argv.includes('--reproducir')){
  for(const [nombre,toma] of Object.entries(tomas)){
    test('Regeneración exacta de '+nombre,async()=>{
      const [a,b]=await par(toma)
      for(const [letra,imagen] of [['a',a],['b',b]]){
        assert(imagen.equals(readFileSync(join(carpeta,nombre+'-'+letra+'.png'))))
      }
    })
  }
}
