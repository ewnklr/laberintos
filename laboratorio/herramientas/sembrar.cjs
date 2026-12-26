'use strict'
// Todas las posiciones son apoyos en el piso del mismo mundo de 50 x 50.
const {distRoad,distBank,tracks,data} = require('./terreno.cjs')
const presets = require('./arboles/tipos.json')
const DETAIL = ['base-helechos','base-raices','base-zarzas','base-acebo']
const SEED = 45271
const HIGHLIGHTS = [
  ['jinete',688,816], ['puente',800,800], ['aserradero',1008,688],
  ['castillo',496,688], ['molino',1118,406], ['desfiladero',201,238], ['carro',914,733], ['tablas',1089,723],
  ['tajo',1160,663], ['cerca',929,694], ['caballete',1082,751],
  ['oro',654,881], ['madera',900,858], ['mineral',718,704], ['provisiones',1034,777],
  ['ambar',527,801], ['cobertizo',1242,732], ['carro',1177,822],
  ['tablas',1220,780], ['cerca',1309,715], ['tajo',1327,751],
  ['colina',1450,486], ['mineral',1492,527], ['oro',289,250],
  ['ladera',1267,188], ['ambar',921,395], ['madera',968,508],
  ['pozo',375,1177], ['carro',496,1186], ['mineral',433,1222],
  ['cobertizo',1136,1250], ['tajo',1201,1270], ['tablas',1094,1282],
  ['ambar',873,1102], ['provisiones',422,852], ['oro',1280,847],
  ['columnas',511,1087], ['dintel',1440,963], ['columnas',684,185],
  ['dintel',218,1450], ['columnas',927,1383]
]

// La composición de cada hito se conserva entre semillas. Estos apoyos
// obedecen las mismas restricciones que el resto de la siembra.
const ROBLE_SUR = ['r1',1200,1047]
const LINDES = [
  // Orillas
  ['p3',866,543], ['p1',887,520], ['r2',865,579], ['j1',842,547],
  ['j3',897,560], ['flores',888,601], ['p1',721,618], ['p3',738,644],
  ['j1',758,659], ['j3',684,570], ['retama',718,670], ['flores',691,687], ['j2',745,680],
  ['j3',667,473], ['retama',673,460],
  // Laguna y camino de poniente
  ['r2',230,735], ['r3',362,880], ['j1',332,865],
  ['flores',362,877], ['j2',385,859], ['j1',201,894], ['retama',177,876],
  ['base-helechos',312,758],
  // El pino y la retama unen las copas de poniente con el muro.
  ['p1',212,563], ['retama',216,582], ['flores',227,578],
  // Muralla
  ['p2',212,678], ['p3',229,646], ['j3',213,620],
  ['p3',294,705], ['granito',315,735], ['laja',431,751], ['retama',369,744],
  ['r1',183,699], ['retama',271,717],
  ['j1',309,742], ['flores',453,758], ['flores',393,739],
  // Piedras emergentes en torno a la columnata.
  ['estratos',439,1061], ['canto',576,1020], ['flores',417,1088],
  // Conífera en el acceso al pozo y roble joven en el abedular.
  ['p1',139,1201], ['j1',1301,1020],
  // Falda de la sierra y molino
  ['flores',1297,551], ['flores',354,462], ['granito',470,405], ['granito',1007,1009], ['r2',492,394], ['retama',723,655],
  ['p3',915,638], ['flores',1224,467], ['flores',1050,424], ['p3',966,363],
]

// Cada rodal tiene centro, semiejes, densidad y especie dominante. Sus
// bordes admiten renovales, flores y piedra que no comparten el eje de siembra.
const WOODS = [
  [161,615,87,78,8,'p'], [265,535,81,45,7,'r'], [339,450,94,56,8,'p'], [473,353,90,67,9,'r'], [172,883,59,42,7,'r'],
  [262,698,64,45,8,'r'], [439,742,60,24,4,'r'], [660,502,48,70,4,'p'],
  [674,651,46,59,6,'p'], [394,1006,87,65,11,'p'], [614,1102,70,98,9,'r'],
  [934,615,68,71,8,'r'], [1258,544,84,62,10,'p'], [1383,847,98,74,11,'p'],
  [932,997,58,56,6,'p'], [1104,1034,104,104,17,'p'], [1298,953,76,70,9,'a'],
  [730,1355,40,64,4,'p'], [263,163,141,98,18,'r'], [566,193,141,108,14,'p'],
  [993,233,125,91,18,'p'], [1381,322,105,98,12,'a'], [1201,1416,214,96,24,'p'],
  [160,1112,117,201,25,'r'], [436,1409,169,118,21,'p'], [1482,1157,74,270,22,'p'],
  [108,431,81,212,14,'p'], [814,1486,223,99,16,'p'], [1266,98,223,65,12,'r'],
  [294,930,40,47,6,'a'], [219,1265,67,68,7,'a'], [768,111,69,46,7,'a'],
  [1393,694,91,56,9,'p'], [89,902,63,74,9,'p'], [961,1288,80,47,9,'a']
]
function project(x,y,m){
  if (m === 0 || m === 4 || m === 5 || m === 6) return [x,y]
  if (m === 1) return [x,y*.5]
  const foreshortening=m===3 ? Math.sin(22*Math.PI/180) : .5
  return [(x-y)*Math.SQRT1_2,(x+y)*Math.SQRT1_2*foreshortening]
}
function nearPath(x,y,r=25) {
  return y<0||y>=1600||x<0||x>=1600||distBank(x,y)<r||distRoad(x,y)<r+3
}

// Envolventes de la silueta desde su punto de apoyo, a izquierda,
// derecha y abajo. El umbral de la muralla se sitúa junto a la
// escalera. El patio se prolonga mucho más a su izquierda.
const sizes={
  castillo:[267,73,11], molino:[105,146,7],
  jinete:[33,33,0], puente:[68,68,27], aserradero:[62,92,18],
  desfiladero:[92,91,23], colina:[84,89,21], pozo:[88,89,18],
  ladera:[88,85,20], carro:[29,29,2], cobertizo:[42,64,9],
  columnas:[66,60,12], dintel:[54,54,12],
}
const ROCAS=new Set(['granito','laja','canto','agujas','estratos'])
const cover={
  granito:[53,62], laja:[38,49], estratos:[53,62], canto:[42,45], flores:[20,24], retama:[24,28],
  p:[25,112], r:[35,85], a:[20,78], j:[15,52]
}
// Índice espacial de los ejes de calzada. Una copa alta puede cubrir el
// camino incluso cuando la raíz se encuentra a varias casillas de distancia.
const TRAMO=32
const caminos=Array.from({length:4},(_,m)=>{
  const filas=new Map()
  for(const {key,vertical} of tracks){
    for(const [i,j] of data[key].entries()){
      if(j<0||i%3)continue
      const [x,y]=vertical?project(j,i,m):project(i,j,m)
      const id=Math.floor(y/TRAMO)
      if(!filas.has(id))filas.set(id,[])
      filas.get(id).push([x,y])
    }
  }
  return filas
})
function interrumpe(key,x,y,w,h){
  const roca=ROCAS.has(key)
  for(let m=0;m<4;m++){
    const [u,v]=project(x,y,m)
    let puntos=0
    for(let fila=Math.floor((v-h)/TRAMO);fila<=Math.floor((v+6)/TRAMO);fila++){
      for(const [a,b] of caminos[m].get(fila)||[]){
        const z=(v-b)/h
        if(z<-.1||z>1||Math.abs(a-u)>w+3)continue
        const radio=roca?w*(1-.45*z):key[0]==='p'?w*(1-z*.8):w*.85
        if(Math.abs(a-u)<radio+3)puntos++
      }
    }
    // El relieve no puede pisar la vía. En las cámaras bajas se admite
    // que una rama asome algunos píxeles sin ocultar un tramo completo.
    if(puntos>(roca?0:[1,4,13,17][m]))return true
  }
  return false
}

// Separar siluetas idénticas sin cambiar la semilla ni los apoyos originales.
// Los árboles mantienen edad y especie. En las rocas y el sotobosque se
// escogen variantes de la misma escala. En caso de empate se prefiere la base.
const ALTERNATIVAS={
  r1:['r4','r5'], r2:['r4','r5'], r3:['r4','r5'],
  p1:['p4','p5'], p2:['p4','p5'], p3:['p4','p5'],
  a1:['a4'], a2:['a4'], a3:['a4'], j1:['j4'], j2:['j5'], j3:['j6'],
  granito:['estratos','agujas','canto'], laja:['canto'],
  retama:['rosal','tocon'], 'base-raices':['tronco','tocon']
}
function variar(entries,fijos){
  const grupos=new Map()
  for(const [i,item] of entries.entries()){
    const [key,x,y]=item
    if(i>=fijos && Object.hasOwn(ALTERNATIVAS,key)){
      // Los troncos y tocones requieren más espacio que una mata de raíces.
      if(key==='base-raices' && nearPath(x,y,30))continue
      const rango=key==='granito'||key==='laja'?620:210
      let mejor=-1
      for(const variante of [key,...ALTERNATIVAS[key]]){
        let libre=rango*rango
        for(const [,u,v] of grupos.get(variante)||[]){
          libre=Math.min(libre,(u-x)**2+(v-y)**2)
        }
        // Las raíces abiertas se reconocen aun entre las copas. Reservar
        // un radio mayor para no repetir la misma silueta en un claro.
        if(variante==='tocon' && libre<140**2)continue
        if(libre>mejor){
          mejor=libre
          item[0]=variante
        }
      }
    }
    if(!grupos.has(item[0]))grupos.set(item[0],[])
    grupos.get(item[0]).push(item)
  }
}

function scatter(seed=SEED){
  let n=seed
  const next=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const pick=items=>items[Math.floor(items.length*next())]
  const entries=HIGHLIGHTS.map(p=>[...p])
  const woods=[]
  const [,hx,hy]=HIGHLIGHTS.find(([k])=>k==='jinete')
  function clear(key,x,y) {
    const tree=Object.hasOwn(presets,key)
    // El roble de la linde sur queda aislado en un claro.
    if(woods.length && Math.hypot(x-ROBLE_SUR[1],y-ROBLE_SUR[2])<74)return false
    const [w,h]=cover[key]||cover[key[0]]||[26,30]
    const juvenile=tree&&key[0]==='j'
    // Dejar libre el fondo de la bandera. En norte, una fila de la
    // pantalla abarca dos píxeles de profundidad.
    if(tree && x>hx-27 && x<hx+19 && y>hy-184 && y<hy-128+2*h)return false
    const radius=(key.startsWith('base-')||juvenile)?18:Math.max(30,w*.8)
    if(x<w||x>1599-w||y<h||y>1583||nearPath(x,y,radius))return false
    if(ROCAS.has(key)&&entries.some(([id,a,b])=>
      ROCAS.has(id)&&Math.hypot(a-x,b-y)<108))return false
    if(tree&&woods.some(([id,a,b])=>id===key&&Math.hypot(a-x,b-y)<69))return false
    if(interrumpe(key,x,y,w,h))return false
    if(tree&&woods.some(([other,a,b])=>Math.hypot(a-x,b-y)<(juvenile||other[0]==='j'?18:27)))return false
    for(const [id,a,b] of HIGHLIGHTS){
      const [left,right,bottom]=sizes[id]||[18,18,3]
      // La fachada tolera sotobosque y piedras en los flancos, sin invadir
      // la puerta. Las siluetas de acceso y de bienes se reservan en las 4 vistas.
      const facade=id==='molino'||id==='castillo'
      if(facade && x>=a-left+10 && x<=a+right-10 && y>b-145 && y<b+6)return false
      if(Math.hypot(x-a,y-b)<(facade?47:24))return false
      for(let m=0;m<4;m++){
        const [u,v]=project(x-a,y-b,m)
        if(v<0)continue
        const span=w*(tree&&key[0]==='p'?Math.max(.27,1-v/h*.8):1)
        if(facade){
          if(v<h+bottom && Math.abs(u)<span+27)return false
          if(tree && v<h*.45 && u>-left+72 && u<right-39)return false
        }else if(v<h+bottom+2&&u>=-left-span-2&&u<=right+span+2)return false
      }
    }
    return true
  }
  // Interrumpir filas de tres coníferas altas con un abedul. Se usa
  // el mismo número de variante para no consumir otro valor al azar.
  function flanqueado(x,y){
    const vecinos=woods.filter(([id,a,b])=>id[0]==='p'&&Math.hypot(a-x,b-y)<46)
    return vecinos.some(([,a,b])=>vecinos.some(([,c,d])=>
      (a-x)*(c-x)+(b-y)*(d-y)<-.88*Math.hypot(a-x,b-y)*Math.hypot(c-x,d-y)))
  }
  function place(key,x,y){
    if(!clear(key,x,y))return false
    const item=[key,x,y]
    entries.push(item)
    if(Object.hasOwn(presets,key))woods.push(item)
    return true
  }
  if(!place(...ROBLE_SUR))throw new Error('El claro del sur debe conservar el roble aislado')
  for(const item of LINDES){
    if(!place(...item))throw new Error('Apoyo fijo incompatible '+item)
  }
  const fijos=entries.length
  for(const [cx,cy,rx,ry,count,dominant] of WOODS){
    let added=0
    for(let i=0;i<count*10 && added<count;i++){
      const angle=next()*Math.PI*2,dist=Math.sqrt(next())
      const x=Math.round(cx+rx*dist*Math.cos(angle)),y=Math.round(cy+ry*dist*Math.sin(angle))
      const family=next()<.57?dominant:pick(['p','r','r','a'])
      const key=(dist>.64&&next()<.35?'j':family)+pick([1,2,3])
      if(key[0]==='p' && flanqueado(x,y) && place('a'+key[1],x,y))added++
      else if(place(key,x,y))added++
    }
  }
  for(const [,x,y] of woods){
    if(next()<.52){
      const a=Math.round(x+(next()-.5)*65),b=Math.round(y+next()*24+5)
      place(pick([...DETAIL,'flores','retama','flores','retama']),a,b)
    }
  }
  for(const [x,y,rx,ry] of WOODS){
    for(let i=0;i<5;i++){
      const t=next()*2*Math.PI
      const a=Math.round(x+Math.cos(t)*rx),b=Math.round(y+Math.sin(t)*ry)
      if(place(pick(['granito','laja']),a,b))break
    }
  }
  variar(entries,fijos)
  return entries
}
module.exports={scatter,nearPath,project,SEED,HIGHLIGHTS}
