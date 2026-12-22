'use strict'
// Todas las posiciones son apoyos en el piso del mismo mundo de 50 x 50.
const {data:paths} = require('./terreno.cjs')
const presets = require('./arboles/tipos.json')
const DETAIL = ['base-helechos','base-raices','base-zarzas','base-acebo']
const ADULTS = Object.keys(presets).filter(k => !k.startsWith('j'))
const SEED = 45271
const HIGHLIGHTS = [
  ['jinete',688,816], ['puente',800,800], ['aserradero',1008,688],
  ['desfiladero',532,688], ['carro',914,733], ['tablas',1083,716],
  ['tajo',1116,672], ['cerca',929,694], ['caballete',1090,748],
  ['oro',654,881], ['madera',900,858], ['mineral',638,704], ['provisiones',1034,777],
  ['ambar',592,788], ['cobertizo',1242,732], ['carro',1154,795],
  ['tablas',1220,780], ['cerca',1309,715], ['tajo',1327,751],
  ['colina',258,670], ['mineral',288,697], ['oro',371,787],
  ['ladera',1088,368], ['ambar',987,410], ['madera',965,484],
  ['pozo',375,1177], ['carro',496,1186], ['mineral',433,1222],
  ['cobertizo',1136,1250], ['tajo',1201,1270], ['tablas',1094,1282],
  ['ambar',873,1102], ['provisiones',438,740], ['oro',1280,847]
]
const WOODS = [
  [628,553,79,123,7], [895,567,56,107,5], [1194,610,111,79,10],
  [379,731,86,60,6], [443,1006,117,80,9], [652,1105,59,102,6],
  [1074,1068,137,158,12], [1278,918,90,67,8], [708,1299,57,84,6],
  [300,401,149,114,15], [532,302,171,155,15], [901,244,137,90,12],
  [1354,376,112,228,19], [1262,1396,218,94,16], [174,1146,126,238,18],
  [449,1410,186,127,15], [1483,824,83,346,20], [101,426,86,350,18],
  [818,1463,287,74,12], [414,96,280,69,9], [1127,94,195,72,12]
]
function project(x,y,m){
  if (m === 0) return [x,y]
  if (m === 1) return [x,y*.5]
  const foreshortening=m===3 ? Math.sin(22*Math.PI/180) : .5
  return [(x-y)*Math.SQRT1_2,(x+y)*Math.SQRT1_2*foreshortening]
}
function nearPath(x,y,r=25) {
  if (y < 0 || y >= 1600 || x < 0 || x >= 1600) return true
  return (x > paths.izquierda[y]-r && x < paths.derecha[y]+r)
    || Math.abs(y-paths.camino[x]) < r+7
    || (paths.oeste[y] >= 0 && Math.abs(x-paths.oeste[y]) < r+7)
    || (paths.este[y] >= 0 && Math.abs(x-paths.este[y]) < r+7)
}
function scatter(seed=SEED){
  let n=seed
  const next=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const pick=items=>items[Math.floor(items.length*next())]
  const entries=HIGHLIGHTS.map(p=>[...p])
  const woods=[]
  const masks = {jinete:[33,95],puente:[70,23],aserradero:[65,94],desfiladero:[67,115],carro:[30,29],cobertizo:[44,53]}
  function clear(key,x,y) {
    const juvenile=key[0]==='j', pine=key[0]==='p'
    const w=juvenile?20:pine?34:47, h=juvenile?55:pine?128:111
    if (x<20||x>1580||y<24||y>1575 || nearPath(x,y,juvenile?18:30))return false
    if (woods.some(([other,a,b]) => Math.hypot(a-x,b-y) < (juvenile||other[0]==='j'?28:47)))return false
    for(const [id,a,b] of HIGHLIGHTS) {
      const [u,v]=masks[id]||[17,16]
      if(Math.hypot(x-a,y-b)<u+15)return false
      for(let m=0;m<3;m++){
        const [dx,dy]=project(x-a,y-b,m)
        if(Math.abs(dx)<u+w && dy>=-1 && dy<h+13)return false
        if(Math.abs(dx)<u+w*.55 && dy<0 && dy>-v*.82)return false
      }
    }
    return true
  }
  function place(k,x,y){
    if(!clear(k,x,y))return false
    const item=[k,x,y]
    entries.push(item)
    woods.push(item)
    return true
  }
  // Pies de referencia de los bosquecillos próximos al puente.
  for (const t of [['a1',663,694],['r3',591,728],['p3',627,641],['a3',891,649],
    ['j2',716,759],['a2',557,1010],['r1',493,1031],['p3',690,1072],
    ['p1',1147,835],['j2',1009,959],['r2',1074,1064],['j1',948,970]])place(...t)
  for(const [cx,cy,rx,ry,count] of WOODS){
    let added=0
    for(let i=0;i<count*6 && added<count;i++){
      const angle=next()*Math.PI*2,dist=Math.sqrt(next())
      const x=Math.round(cx+rx*dist*Math.cos(angle)),y=Math.round(cy+ry*dist*Math.sin(angle))
      const key=next()<.25?pick(['j1','j2','j3']):pick(ADULTS)
      if(place(key,x,y))added++
    }
  }
  for(const [,x,y] of woods){
    if(next()<.64){
      const a=Math.round(x+(next()-.5)*72),b=Math.round(y+next()*18)
      if(!nearPath(a,b,14))entries.push([pick(DETAIL),a,b])
    }
  }
  // En la diagonal baja, conservar los apoyos del bosque pero elegir el
  // ejemplar joven de la misma especie frente a un bien o a la zona de trabajo.
  const despejados=HIGHLIGHTS.filter(([k])=>['oro','ambar','madera','mineral','provisiones','cobertizo','tajo','aserradero'].includes(k))
  const joven={roble:'j1',pino:'j2',abedul:'j3'}
  for(const item of woods){
    const [k,x,y]=item
    if(k.startsWith('j'))continue
    const [especie,,,ancho,alto]=presets[k]
    const altura={roble:126,pino:140,abedul:127}[especie]*alto
    for(const [,a,b] of despejados){
      const [u,v]=project(x-a,y-b,3)
      // Un pino se afina hacia la punta. Un roble mantiene la copa ancha.
      const radio=ancho*(especie==='pino'?42*(1-v/altura):especie==='roble'?48:32)
      if(v>0&&v<altura&&Math.abs(u)<radio+8){
        item[0]=joven[especie]
        break
      }
    }
  }
  return entries
}
module.exports={scatter,nearPath,project,SEED,HIGHLIGHTS}
