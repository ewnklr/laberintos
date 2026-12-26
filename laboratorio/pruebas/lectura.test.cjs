'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const sharp=require('../../series/node_modules/sharp')
const {sprites,proyecciones}=require('../godot/arte/valle.json')
const arboles=Object.keys(require('../herramientas/arboles/tipos.json'))
const atlas=path.join(__dirname,'../godot/arte/piezas.png')

const imagen=sharp(atlas).ensureAlpha().raw().toBuffer({resolveWithObject:true})

async function pieza(id,regiones=sprites,mapa=imagen) {
  assert(Object.hasOwn(regiones,id),'Falta la proyección '+id)
  const [left,top,width,height,ax,ay]=regiones[id]
  const {data:origen,info}=await mapa
  const data=Buffer.alloc(4*width*height)
  for(let y=0;y<height;y++){
    const offset=4*(left+(top+y)*info.width)
    origen.copy(data,4*width*y,offset,offset+4*width)
  }
  return {data,width,height,ax,ay}
}

test('Las cinco cámaras comparten una tabla de regiones con anclas propias',()=>{
  const objetos=['castillo','aserradero','cobertizo','puente',...arboles]
  assert.deepEqual(Object.keys(proyecciones).sort(),objetos.sort())
  for(const id of objetos){
    const vistas=proyecciones[id]
    assert.equal(vistas.length,5)
    assert.equal(vistas[0],id)
    for(const k of vistas)assert(Object.hasOwn(sprites,k),k)
    if(id!=='castillo')assert.notEqual(vistas[2],vistas[3])
    if(arboles.includes(id))assert.deepEqual(vistas,[id,id,id,id+'-22',id])
    if(['aserradero','cobertizo'].includes(id))assert.equal(new Set(vistas).size,5)
  }
})

// Medir la cubierta visible, sin incluir la luz entre las raíces ni el suelo.
function copa({data,width,height}){
  const luz=i=>.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
  const vecinos=[-width-1,-width,-width+1,-1,1,width-1,width,width+1]
  let picos=0,muestras=0,poros=0,pixeles=0
  const tonos=[]
  for(let y=1;y<Math.round(height*.72);y++)for(let x=1;x<width-1;x++){
    const i=4*(x+y*width)
    const opacos=vecinos.map(d=>i+4*d).filter(j=>data[j+3]>=180)
    if(data[i+3]<100&&opacos.length>=6)poros++
    if(data[i+3]<180)continue
    pixeles++
    if(opacos.length<8)continue
    const valores=opacos.map(luz).sort((a,b)=>a-b)
    const centro=luz(i)
    tonos.push(centro)
    if(Math.abs(centro-(valores[3]+valores[4])*.5)>36)picos++
    muestras++
  }
  tonos.sort((a,b)=>a-b)
  const amplitud=tonos[Math.floor(muestras*.95)]-tonos[Math.floor(muestras*.05)]
  return {picos,muestras,poros,pixeles,amplitud}
}

const aventura=require('../godot/arte/aventura/valle.json')
const bosque=sharp(path.join(__dirname,'../godot/arte/aventura/piezas.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})

for (const [nombre,elevacion,regiones,mapa] of [
  ['Valle',30,sprites,imagen],['Valle',22,sprites,imagen],
  ...aventura.angulos.map(g=>['Aventura',g,aventura.sprites,bosque])
]) {
  test(nombre+' con copas sin ruido aislado, con volumen a '+elevacion+'°',async()=>{
    let picos=0,muestras=0,poros=0,pixeles=0
    for(const clave of arboles) {
      const id=elevacion===30?clave:clave+'-'+elevacion
      const hoja=await pieza(id,regiones,mapa)
      const m=copa(hoja)
      // Ajustar sólo la superficie mínima al tamaño del ejemplar.
      // El ruido y el contraste tienen los mismos límites a ambas escalas.
      const joven=clave.startsWith('j')
      const minimo=mapa===bosque?(joven?80:190):(joven?160:380)
      const {data,width,height}=hoja
      const vecinos=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]
      for(let y=0;y<height*.72;y++)for(let x=0;x<width;x++){
        const i=4*(x+y*width)+3
        if(data[i]>=128&&!vecinos.some(([dx,dy])=>x+dx>=0 && x+dx<width && data[i+4*(dx+dy*width)]>=128))
          assert.fail(id+' en '+[x,y])
      }
      assert(m.amplitud>40&&m.muestras>minimo,'Contraste y superficie de '+id)
      assert(m.picos/m.muestras<.145,'Destellos aislados en '+id)
      picos+=m.picos;muestras+=m.muestras;poros+=m.poros;pixeles+=m.pixeles
    }
    console.log(nombre,elevacion+'°', {picos,muestras,poros,pixeles})
    assert(picos/muestras<.11,'Exceso de cambios de luz aislados en la copa')
    assert(poros/pixeles<.00285,'Perforaciones de uno o dos píxeles en la silueta')
  })
}

for (const elevacion of [30,22]) {
  for (const id of ['aserradero','cobertizo']) {
    test(id+' con cumbrera paralela al suelo a '+elevacion+'°',async()=>{
      const k=id+(elevacion===22?'-45-22':'-45')
      const {data,width,height,ax,ay}=await pieza(k)
      // En la diagonal se ve también la segunda vertiente y la chimenea.
      // Buscar la recta de máximo contraste cerca de la cumbrera visible,
      // sin suponer que coincide con el límite alfa del sprite.
      const altura=id==='aserradero'?74:42
      const tramo=id==='aserradero'?53:38
      const inicio=ay-Math.cos(elevacion*Math.PI/180)*altura
      const luz=(x,y)=>{
        const i=4*(x+y*width)
        return (.21*data[i]+.72*data[i+1]+.07*data[i+2])*data[i+3]/255
      }
      let mejor=0,real=NaN
      for(let angulo=0;angulo<=36;angulo+=.25){
        const pendiente=Math.tan(angulo*Math.PI/180)
        for(let offset=-5;offset<=6;offset+=.125){
          let suma=0
          for(let dx=1;dx<=tramo;dx++){
            const x=ax+dx,y=inicio+offset-dx*pendiente
            const fila=Math.floor(y),q=y-fila
            if(fila<2)continue
            suma+=(luz(x,fila+1)-luz(x,fila-1))*(1-q)+(luz(x,fila+2)-luz(x,fila))*q
          }
          if(suma>mejor){mejor=suma;real=angulo}
        }
      }
      const esperado=Math.atan(Math.sin(elevacion*Math.PI/180))*180/Math.PI
      console.log(k,'ángulo en pantalla',real.toFixed(2),'objetivo',esperado.toFixed(2))
      assert(Math.abs(real-esperado)<2,'La cumbrera se aparta de la cuadrícula')
      assert(data[4*(ax+ay*width)+3]>200,'Centro del umbral opaco')
      assert(ay>=height*.75&&ay<=height,'Umbral apoyado')
      assert(width>=(id==='aserradero'?115:75)&&width<=(id==='aserradero'?151:104))
    })
  }
}

test('La llanta y las paletas cierran el tambor visto de canto desde el norte',async()=>{
  const {data,width,ax,ay}=await pieza('aserradero-norte')
  // La rueda está centrada 39 unidades detrás del umbral, a 27,6 de altura.
  const centro=ay-Math.round(39*.5+27.6*Math.cos(Math.PI/6))
  for(let dy=-19;dy<=19;dy++)for(let x=51;x<=60;x++){
    const alfa=data[4*((centro+dy)*width+ax+x)+3]
    assert(alfa>=128,'Se ve suelo a través de la llanta en '+[x,dy])
  }
})

test('Las ocho vistas de los talleres se reproducen con el mismo recorte, apoyo y pintura',async()=>{
  const {edificio,girosMixtos}=require('../herramientas/edificios.cjs')
  const {iluminar}=require('../herramientas/iluminar.cjs')
  for(const tipo of ['aserradero','cobertizo']){
    for(const [vista,elevacion,giro] of [[1,30,0],[2,30,45],[3,22,45],[4,30,girosMixtos[tipo]]]){
      const id=proyecciones[tipo][vista]
      const [png,x,y]=await edificio(tipo,elevacion,giro)
      const {data,info}=await sharp(png).ensureAlpha().trim({threshold:1}).raw().toBuffer({resolveWithObject:true})
      const {width:w,height:h}=info
      assert.deepEqual([w,h,x+info.trimOffsetLeft,y+info.trimOffsetTop],sprites[id].slice(2),id)
      iluminar(id,data,w,h)
      const publicada=await pieza(id)
      for(let i=0;i<data.length;i+=4){
        assert.equal(data[i+3],publicada.data[i+3],id+' cobertura')
        if(data[i+3]===255)assert.equal(data.readUInt32BE(i),publicada.data.readUInt32BE(i),id+' color')
      }
    }
  }
})
