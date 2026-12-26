'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const sharp = require('../../series/node_modules/sharp')
const valle = require('../godot/arte/valle.json')
const {project} = require('../herramientas/sembrar.cjs')
const imagen = nombre => sharp(path.join(__dirname,'../godot/arte',nombre+'.png'))
const media = lista => lista.reduce((a,b)=>a+b,0)/lista.length

// La cobertura parcial y la frontera transparente no miden grano interior.
// En árboles se evalúa la copa, para que la postura del tronco no sesgue la luz.
function lectura({data,info},clave,regiones=valle.sprites) {
  const [x0,y0,w,h] = regiones[clave]
  const y1 = /^[rap]\d+/.test(clave) ? .7*h : h-1
  const luma = i => .2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
  const izq=[],der=[],detalle=[]
  const paso = info.width*4
  for(let y=1;y<y1;y++)for(let x=1;x<w-1;x++){
    const i=(y+y0)*paso+4*(x+x0)
    if(data[i+3]<230)continue
    const v=luma(i)
    if(x<.42*w)izq.push(v)
    if(x>.58*w)der.push(v)
    const vecinos=[i-4,i+4,i-paso,i+paso]
    if(vecinos.every(j=>data[j+3]>=220))detalle.push(Math.abs(v-media(vecinos.map(luma))))
  }
  return {luz:media(der)-media(izq),detalle:media(detalle)}
}

const grupos = {
  copas:Object.keys(valle.sprites).filter(k=>/^[rap]\d+-22$/.test(k)),
  mixta:['castillo-mixta','aserradero-mixta','cobertizo-mixta'],
  talleres:['aserradero-45-22','cobertizo-45-22'],
  poblado:['castillo','molino'], ruinas:['columnas','dintel'], rocas:['granito','laja','agujas','estratos','canto'],
  matas:['flores','retama','rosal','tronco','tocon'],
  caballeria:['jinete'], madera:['carro','tablas'], piedra:['desfiladero','colina'],
  bienes:['ambar','oro','mineral','madera','provisiones'],
}
const mapa = imagen('piezas').ensureAlpha().raw().toBuffer({resolveWithObject:true})
test('Las copas, fachadas y piezas tienen su lado iluminado a la derecha',async()=>{
  const atlas=await mapa
  for(const [grupo,items] of Object.entries(grupos)){
    const luz=media(items.map(k=>lectura(atlas,k).luz))
    assert(luz>8,grupo+' ΔY = '+luz)
  }
  for(const k of Object.keys(valle.sprites)) {
    assert(lectura(atlas,k).luz>0,k)
  }
})
test('El detalle interior a escala nativa se mantiene en una banda común',async()=>{
  const atlas=await mapa
  const valores=Object.values(grupos).map(items=>media(items.map(k=>lectura(atlas,k).detalle)))
  const bajo=Math.min(...valores),alto=Math.max(...valores)
  assert(bajo>9 && alto<22 && alto/bajo<1.65,JSON.stringify(valores))
})
// Conservar los límites de iluminación y contraste en los materiales de
// cada elevación, incluidos los motivos que no cambian de proyección.
const aventura=require('../godot/arte/aventura/valle.json')
const piezas=imagen('aventura/piezas').ensureAlpha().raw().toBuffer({resolveWithObject:true})
for(const [i,g] of aventura.angulos.entries()){
  test('Luz lateral y nivel de detalle del mapa a '+g+'°',async()=>{
    const atlas=await piezas
    const familias={
      bosque:Object.keys(require('../herramientas/arboles/tipos.json')),
      talleres:['aserradero','cobertizo'],
      poblado:['castillo','molino','torre','posta'],
      ruinas:grupos.ruinas,rocas:grupos.rocas,matas:grupos.matas,
      bases:['base-acebo','base-helechos','base-raices','base-zarzas'],
      madera:['carro','carro-este','tablas','cerca','caballete','tajo'],
      minas:['colina','pozo','desfiladero','ladera'],
      cerros:['cresta','pico','sierra','loma','risco'],
      objetos:['brujula','herradura','sello'],
      caballeria:grupos.caballeria,bienes:grupos.bienes,
    }
    // El puente tiene iluminación de malla y control propio en el recorrido web.
    const tipos=new Set(aventura.piezas.map(p=>p[0]))
    assert.deepEqual(new Set([...Object.values(familias).flat(),'puente']),tipos)
    const niveles=[]
    for(const [nombre,claves] of Object.entries(familias)){
      const valores=claves.map(clave=>{
        const id=aventura.proyecciones[clave]?.[i]??clave
        const m=lectura(atlas,id,aventura.sprites)
        assert(m.luz>0,id+' con luz invertida')
        return m
      })
      const luz=media(valores.map(m=>m.luz))
      const detalle=media(valores.map(m=>m.detalle))
      assert(luz>8,nombre+' ΔY = '+luz)
      assert(detalle>9 && detalle<22,nombre+' detalle = '+detalle)
      niveles.push(detalle)
    }
    const alto=Math.max(...niveles),bajo=Math.min(...niveles)
    console.log('Detalle a '+g+'°',{bajo,alto,razon:alto/bajo})
    assert(alto/bajo<1.65,'Rango excesivo entre materiales')
  })
}

for(const [modo,capa] of ['2d','3d','45','45','mixta'].entries()){
  test('Sombra arriba a la izquierda del caballo, el carro y el roble en vista '+modo,async()=>{
    const alpha=await imagen('sombras-'+capa).extractChannel('alpha').raw().toBuffer()
    // Cuatro apoyos de casco medidos en el sprite. Solo en las vistas 3D
    // hay que deshacer el escorzo para medir el contacto en el mapa.
    for(const [u,v] of [[-22,-1],[-14,-2],[6,0],[14,-1]]){
      const [dx,dy]=modo===0||modo===4 ? [u,v] : modo===1 ? [u,2*v] : [(u+2*v)*Math.SQRT1_2,(2*v-u)*Math.SQRT1_2]
      const a=alpha[(816+Math.round(dy))*valle.ancho+688+Math.round(dx)]
      assert(a>=155,'Casco sin contacto en '+[modo,u,v,a])
    }
    const muestras=[['jinete',688,816],['carro',914,733],['r1',1200,1047]]
    for(const [clave,x,y] of muestras){
      assert(valle.piezas.some(([k,i,j])=>k===clave && x===i && y===j),clave)
      assert(alpha[y*valle.ancho+x]>140,'Contacto de '+clave)
      const atras=[],delante=[]
      // Regiones simétricas de pantalla de 6 a 29 px del apoyo.
      for(let j=-52;j<=52;j++)for(let i=-52;i<=52;i++){
        const [u,v]=project(i,j,modo)
        if(Math.abs(v)<3||Math.abs(v)>14||Math.abs(u)<6||Math.abs(u)>29)continue
        const a=alpha[(y+j)*valle.ancho+x+i]
        if(u<0&&v<0)atras.push(a)
        if(u>0&&v>0)delante.push(a)
      }
      const opacidad=media(atras)
      assert(opacidad>55 && opacidad>2.5*media(delante),clave)
    }
  })
}

test('Los tres mapas de sombra del puente dan la espalda al sol de la cámara',async()=>{
  const {sol,direccion}=require('../herramientas/sol.cjs')
  assert.deepEqual(valle.sol,sol)
  assert(sol.derecha>0 && sol.frente>0 && sol.altura>0)
  for(const [modo,capa] of ['2d','3d','45'].entries()){
    const [x,z]=direccion(modo===2?45:0)
    const [u,v]=project(x,z,modo)
    assert(u>0 && v>0)
    const alpha=await imagen('sombra-'+capa).extractChannel('alpha').raw().toBuffer()
    assert(alpha[80*192+96]>155,'Falta sombra bajo el arco en '+capa)
    let sx=0,sy=0,peso=0
    for(let y=0;y<128;y++)for(let x=0;x<192;x++){
      const a=alpha[x+192*y]
      const [i,j]=project(x-95.5,y-79.5,modo)
      sx+=i*a
      sy+=j*a
      peso+=a
    }
    assert(sx/peso<-.5 && sy/peso<-1,'Sombra del puente en '+capa)
  }
})

test('La sombra de los talleres mixtos toca los cuatro postes tras girar cada fachada',async()=>{
  const {dimensiones,girosMixtos}=require('../herramientas/edificios.cjs')
  const alpha=await imagen('sombras-mixta').extractChannel('alpha').raw().toBuffer()
  for(const [tipo,x,y] of valle.piezas){
    if(!Object.hasOwn(dimensiones,tipo))continue
    const [a,f]=dimensiones[tipo]
    const yaw=girosMixtos[tipo]*Math.PI/180
    for(const i of [-a,a])for(const j of [0,f]){
      const u=x+Math.round(i*Math.cos(yaw)+j*Math.sin(yaw))
      const v=y+Math.round((i*Math.sin(yaw)-j*Math.cos(yaw))/2)
      assert(alpha[v*valle.ancho+u]>=150,'Poste sin contacto en '+[tipo,u,v])
    }
  }
})
