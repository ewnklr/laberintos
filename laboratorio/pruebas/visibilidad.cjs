'use strict'
// Control de cobertura por píxel con las tres máscaras de la malla de Blender.
const {join}=require('node:path')
const assert=require('node:assert/strict')
const sharp=require('../../series/node_modules/sharp')
const {project}=require('../herramientas/sembrar.cjs')
const map=require('../godot/arte/valle.json')
const images=join(__dirname,'../godot/arte')
const important=new Set(['oro','ambar','mineral','provisiones','madera','aserradero','jinete','puente','desfiladero'])

async function verificar(modos=[0,1,2]){
  const {data,info}=await sharp(join(images,'piezas.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const issues=[]
  for(const mode of modos){
    const pixels=new Int32Array(2400*1800).fill(-1)
    const layers=map.piezas.map(([key,x,y],i)=> {
      const [cx,cy]=project(x-800,y-800,mode)
      return {i,key,x,y,cx:Math.round(cx)+1200,cy:Math.round(cy)+900,z:cy}
    })
    const refs=layers.map(o=>o.key)
    layers.sort((a,b)=>b.z-a.z || b.i-a.i)
    let count=0
    for(const o of layers){
      const {key,x,y,cx,cy,i}=o
      const mask=key==='puente' ? ['puente','puente','puente-45','puente-45-22'][mode] : key
      const [u,v,w,h,ax,ay]=map.sprites[mask]
      const src=data, stride=info.width
      let total=0,covered=0
      const blockers=new Set()
      for(let j=0;j<h;j++)for(let k=0;k<w;k++){
        if(src[4*(k+u+(j+v)*stride)+3]<127)continue
        const q=cx+k-ax+2400*(cy+j-ay)
        if(pixels[q]>=0){
          covered++
          blockers.add(refs[pixels[q]])
        }else pixels[q]=i
        total++
      }
      if(!important.has(key))continue
      count++
      if(covered/total>.02)issues.push({mode,key,x,y,visible:Math.round((1-covered/total)*1000)/10,blockers:[...blockers]})
    }
    assert(count>=12)
  }
  return issues
}
module.exports={verificar}
if(require.main===module)Promise.all([verificar(),verificar([3])]).then(([base,baja])=>{
  console.log({base,diagonal22:baja})
  assert.deepEqual(base,[])
})
