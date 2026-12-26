'use strict'
// Cobertura por píxel de la máscara que usa cada cámara para dibujar e inspeccionar.
const {join}=require('node:path')
const assert=require('node:assert/strict')
const sharp=require('../../series/node_modules/sharp')
const {project}=require('../herramientas/sembrar.cjs')
const valle=require('../godot/arte/valle.json')
const aventura=require('../godot/arte/aventura/valle.json')
const images=join(__dirname,'../godot/arte')
function atlas(mode){
  const mapa=mode>=5
  return {map:mapa?aventura:valle,indice:mapa?mode-5:mode,archivo:join(images,mapa?'aventura':'','piezas.png')}
}
const important=new Set(['oro','ambar','mineral','provisiones','madera','aserradero','cobertizo','jinete','puente','desfiladero'])
const destinos=new Set([...important,'torre','posta','brujula','sello','herradura','ladera','colina','pozo',
  'castillo','molino','dintel','columnas','carro','carro-este','tablas','tajo','cerca','caballete'])

// Anclas del encuadre de 736 x 480. Al girar el tablero, las esquinas
// de la cámara obligan a acercar el centro al interior del mapa.
const centros=[[535,664],[535,664],[600,664],[714,714],[535,664],[535,664],[535,664]]
// El motor desempata profundidades por fila de suelo y orden de
// siembra. Math.round coincide con floor(x + .5) también al oeste del foco.
function capas(mode,[fx,fy]){
  return atlas(mode).map.piezas.map(([key,x,y],i)=>{
    const [u,v]=project(x-fx,y-fy,mode)
    return {i,key,x,y,cx:Math.round(u),cy:Math.round(v),z:[2,3].includes(mode)?x+y:y}
  }).sort((a,b)=>b.z-a.z || b.i-a.i)
}
async function registro(png,mode){
  const {map,indice,archivo}=atlas(mode)
  const {data:src,info}=await sharp(archivo).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const imagen=await sharp(png).removeAlpha().raw().toBuffer()
  const ancho=736,alto=480
  assert.equal(imagen.length,ancho*alto*3)
  const cubierto=new Uint8Array(ancho*alto)
  let total=0,distintos=0
  for(const {key,cx,cy} of capas(mode,centros[mode])){
    const [u,v,w,h,ax,ay]=map.sprites[map.proyecciones[key]?.[indice]??key]
    const x=ancho/2+cx-ax,y=alto/2+cy-ay
    for(let j=Math.max(0,3-y);j<Math.min(h,alto-3-y);j++){
      for(let i=Math.max(0,3-x);i<Math.min(w,ancho-3-x);i++){
        const q=x+i+(y+j)*ancho
        if(cubierto[q])continue
        const k=4*(u+i+(v+j)*info.width)
        if(!src[k+3])continue
        cubierto[q]=1
        // Los bordes con alfa parcial mezclan el suelo y la malla
        // del puente tiene su propia iluminación.
        if(src[k+3]!==255 || (mode>0&&mode<4&&key==='puente'))continue
        if([0,1,2].some(c=>Math.abs(imagen[3*q+c]-src[k+c])>15))distintos++
        total++
      }
    }
  }
  console.log('Registro en vista',mode,'desvíos de color',distintos,'de',total)
  assert(total>(mode>=5?50000:90000) && distintos/total<.0001,'Máscara y dibujo desalineados en vista '+mode)
}
async function verificar(modos=[0,1,2,3,4,5,6],focos=centros){
  const cache=new Map()
  const issues=[]
  for(const mode of modos){
    const {map,indice,archivo}=atlas(mode)
    if(!cache.has(archivo))cache.set(archivo,await sharp(archivo).ensureAlpha().raw().toBuffer({resolveWithObject:true}))
    const {data,info}=cache.get(archivo)
    // La cobertura relativa sólo depende de la fracción de píxel del
    // centro. Situar el mundo entero sobre el búfer, incluido el margen
    // superior de estandartes en el perímetro.
    const [ox,oy]=project(800-focos[mode][0],800-focos[mode][1],mode)
    const pixels=new Int32Array(2500*2100).fill(-1)
    const layers=capas(mode,focos[mode])
    const refs=map.piezas.map(o=>o[0])
    let count=0
    for(const o of layers){
      const {key,x,y,i}=o
      const cx=o.cx+1250-Math.floor(ox),cy=o.cy+1120-Math.floor(oy)
      const mask=map.proyecciones[key]?.[indice] ?? key
      const [u,v,w,h,ax,ay]=map.sprites[mask]
      assert(cx>=ax&&cy>=ay&&cx-ax+w<=2500&&cy-ay+h<=2100,key)
      const src=data, stride=info.width
      let total=0,covered=0
      const blockers=new Set()
      for(let j=0;j<h;j++)for(let k=0;k<w;k++){
        if(src[4*(k+u+(j+v)*stride)+3]<127)continue
        const q=cx+k-ax+2500*(cy+j-ay)
        if(pixels[q]>=0){
          covered++
          blockers.add(refs[pixels[q]])
        }else pixels[q]=i
        total++
      }
      // En los edificios grandes el sotobosque puede cubrir el pie
      // de la pared, pero la entrada debe permanecer libre.
      if(key==='molino'||key==='castillo'){
        const limite=key==='molino' ? .06 : .08
        if(covered/total>limite)issues.push({mode,key,x,y,covered,total})
        const idx=cy*2500+cx
        assert(pixels[idx]===-1||pixels[idx]===i, 'Umbral tapado '+key+' en vista '+mode)
      }
      if(!(mode>=5?destinos:important).has(key))continue
      count++
      if(covered/total>.02)issues.push({mode,key,x,y,visible:Math.round((1-covered/total)*1000)/10,blockers:[...blockers]})
    }
    assert(count>=(mode>=5?65:12))
  }
  return issues
}
module.exports={verificar,centros,registro,atlas}
if(require.main===module)Promise.all([verificar(),verificar([3])]).then(([base,baja])=>{
  console.log({base,diagonal22:baja})
  assert.deepEqual(base,[])
  assert.deepEqual(baja,[])
})
