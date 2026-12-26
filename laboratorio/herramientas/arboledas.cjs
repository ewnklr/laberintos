'use strict'
const {distBank}=require('./terreno.cjs')
const {camino,molino}=require('./pradera.cjs')
const {HIGHLIGHTS}=require('./sembrar.cjs')
const {ancho:lado}=require('../godot/arte/valle.json')

// Destinos adicionales con salida hacia terreno libre. Los apoyos de la
// ciudad y los talleres siguen siendo los extremos de sus caminos.
const hitos=[
  ['colina',275,534],['mineral',322,580],['molino',...molino],
  ['torre',510,518],['brujula',567,575],['madera',441,776],
  ['ambar',342,299],['madera',462,197],['provisiones',488,370],['dintel',409,414],
  ['dintel',678,1302],['provisiones',606,1324],['oro',1196,1073],
  ['madera',1298,959],['ambar',1429,1124],['provisiones',1350,393],
  ['posta',1250,591],['herradura',1204,663],['torre',879,1215],['sello',974,1222],
  ['torre',99,1021],['herradura',248,1293],['posta',1443,1421],['torre',375,1550],
]

// Manchas elípticas solapadas. Cada una tiene una especie dominante,
// semiejes en píxeles y una densidad objetivo de troncos adultos.
const rodales=[
  [85,266,89,194,35,'p'], [183,90,152,65,24,'r'],[305,163,88,83,19,'a'],
  [452,213,60,137,19,'p'], [584,129,110,75,26,'p'], [704,273,73,65,11,'r'],
  [115,458,92,119,28,'r'],[248,398,126,70,22,'p'], [363,463,75,77,17,'p'],
  [506,337,54,74,12,'r'],[407,536,74,45,7,'a'],
  [120,636,113,119,27,'p'],[196,632,51,32,10,'r'],[344,686,39,54,8,'p'],
  [382,722,61,27,12,'r'],[690,565,56,118,23,'p'],[716,655,30,30,5,'r'],
  [935,580,84,85,19,'a'],[882,463,62,60,11,'p'],[975,330,103,73,17,'r'],[1220,578,62,55,10,'p'],
  [1040,192,123,99,28,'p'],[1250,75,141,76,19,'r'],[1418,198,130,115,31,'a'],
  [1253,445,78,108,16,'p'],[1352,571,146,87,30,'r'],[1538,681,61,90,13,'p'],
  [57,927,84,80,16,'p'],[211,924,102,69,15,'r'],[316,905,64,46,8,'a'],
  [379,1018,89,71,16,'p'],[189,1101,131,85,23,'p'],[296,1226,52,81,11,'a'],
  [135,1318,84,101,19,'r'],[351,1447,117,99,23,'p'],[512,1449,122,53,11,'a'],
  [598,1193,53,103,13,'p'],[620,1020,74,85,12,'r'],[815,1468,95,103,18,'p'],
  [891,961,64,61,11,'p'],[1033,1003,103,92,26,'p'],[1110,1080,73,69,12,'r'],
  [375,328,48,29,6,'a'],[498,604,22,33,5,'p'],[1037,577,56,31,8,'a'],[1150,734,16,20,4,'r'],
  [1338,901,91,84,21,'a'],[1473,1032,78,72,15,'p'],[1458,1255,130,78,21,'p'],
  [1277,1354,110,100,26,'r'],[1005,1352,89,73,17,'a'],[1104,1502,115,64,19,'p']
]
const familias={
  r:['r1','r2','r3','r4','r5'], p:['p1','p2','p3','p4','p5'],
  a:['a1','a2','a3','a4'], j:['j1','j2','j3','j4','j5','j6'],
}
// La siembra se decide una vez sobre la envolvente de ambas cámaras.
// La silueta precisa se usa sólo tras descartar posiciones imposibles.
function sembrar(vistas,semilla){
  const texturas={}
  for(const k of Object.keys(vistas[0])){
    const siluetas=vistas.map(t=>t[k])
    const ax=Math.max(...siluetas.map(t=>t.ax)),ay=Math.max(...siluetas.map(t=>t.ay))
    const w=ax+Math.max(...siluetas.map(t=>t.w-t.ax)),h=ay+Math.max(...siluetas.map(t=>t.h-t.ay))
    texturas[k]={ax,ay,w,h,siluetas}
  }
  let estado=semilla
  const azar=()=>((estado=(Math.imul(estado,1664525)+1013904223)>>>0)/4294967296)
  const elegir=lista=>lista[Math.floor(azar()*lista.length)]
  const piezas=[...HIGHLIGHTS,...hitos].map(t=>[...t])
  // El carro del depósito mira hacia el camino que sale del taller.
  for(const p of piezas) if(p[0]==='carro' && p[1]>1100)p[0]='carro-este'
  const ocupados=piezas.map(([k,x,y])=>{
    const {w,h,ax,ay}=texturas[k]
    const margen=['madera','brujula','oro','provisiones','mineral','ambar','sello','herradura'].includes(k)?6:0
    return [x-ax-margen,y-ay-margen,x-ax+w+margen,y-ay+h+margen]
  })
  const relieves=[
    ['pico',296,454],['risco',236,454],['cresta',338,470],['loma',240,433],
    ['sierra',121,328],['loma',63,360],['cresta',176,332],['cresta',157,363],
    ['pico',405,244],['loma',440,281],['cresta',462,301],
    ['pico',152,566],['risco',185,585],['cresta',403,541],['loma',393,502],['cresta',420,564],
    ['cresta',683,590],['risco',722,651],
    ['risco',1265,267],['pico',1340,210],['sierra',1398,243],
    ['pico',1388,504],['risco',1504,459],['sierra',1458,424],
    ['pico',1381,604],['loma',1448,581],['cresta',1444,622],['risco',1323,632],
    ['loma',325,1090],['sierra',239,1118],['risco',296,1127],['risco',195,1153],
    ['pico',600,1193],['sierra',514,1277],['risco',572,1308],
    ['pico',1096,1067],['cresta',1141,1089],['sierra',1174,1038],
    ['pico',1199,1401],['risco',1299,1408],['cresta',1254,1382],
    ['loma',1485,1360],['sierra',1399,1289],['risco',1440,1301]
  ]
  const troncos=[]
  const piedras=[]
  const nFijo=piezas.length
  function fuera(k,x,y,evitarHitos=false) {
    for(const {pixels,w,h,ax,ay} of texturas[k].siluetas){
      if(x<ax||x-ax+w>lado||y<ay||y-ay+h>lado)return true
      for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        if(pixels[4*(u+v*w)+3]<127)continue
        const c=x+u-ax,d=y+v-ay
        if(camino(c,d)<7 || (v>=ay-10 && distBank(c,d)<1))return true
        if(evitarHitos)for(let i=0;i<nFijo;i++){
          const [x0,y0,x1,y1]=ocupados[i]
          if(c>=x0&&c<x1&&d>=y0&&d<y1)return true
        }
      }
    }
    return false
  }
  function libre(k,x,y){
    const {w,h,ax,ay}=texturas[k]
    if(x<ax||x-ax+w>=lado||y<ay||y-ay+h>=lado||distBank(x,y)<w*.4)return false
    for(const [a,b,c,d] of ocupados) {
      if (x-ax+w<a-4||x-ax>c+4||y-ay+h<b-5||y-ay>d+6) continue
      if (y<d-16 && w<50 && (x<a-12||x>c+12)) continue
      return false
    }
    for(let j=0;j<ay;j+=5){
      const ancho=/^p[0-9]/.test(k) ? w*(.41-.34*j/ay) : .43*w
      if(camino(x,y-j)<ancho+8) return false
    }
    return !fuera(k,x,y)
  }
  const macizos=[]
  for(const [k,x,y] of relieves) {
    if(!libre(k,x,y)) continue
    piezas.push([k,x,y])
    const {w,h,ax,ay}=texturas[k]
    macizos.push([x-ax+w*.28,y-ay+h*.10,x-ax+w*.70,y-ay+h*.85])
  }
  ocupados.push(...macizos)
  // Quebrar la unión con el suelo mediante sotobosque y roca baja.
  for(const [k,x,y] of piezas.slice(nFijo)){
    const {w,ax}=texturas[k]
    for(const f of [.23,.83]){
      const matas=['base-acebo','base-helechos','base-zarzas','retama','j1','j5']
      const n=(x*7+y*41+Math.round(f*81))%matas.length
      const u=x-ax+Math.round(w*f)
      const v=y+9+n%3
      if(!fuera(matas[n],u,v,true))piezas.push([matas[n],u,v])
    }
  }
  // Reservar el paso a la mina y la salida del taller. La tierra del
  // camino puede acercarse al umbral sin que un árbol oculte la entrada.
  ocupados.push([234,540,269,603],[259,576,268,623],[458,482,461,562],[309,545,337,626],[273,584,324,595],[1150,635,1182,714])
  for(const [a,b,u,v,n,tipo] of rodales){
    const local=[]
    for(let i=0;i<12*n && local.length<n*1.18;i++){
      const angulo=2*Math.PI*azar(),r=Math.sqrt(azar())
      const x=Math.round(a+u*r*Math.cos(angulo)),y=Math.round(b+v*r*Math.sin(angulo))
      const familia=(r>.7 && azar()<.22) ? 'j' : azar()<.64 ? tipo : elegir(['p','r','a'])
      const key=elegir(familias[familia])
      if(!libre(key,x,y))continue
      const espacio=(id)=>Math.max(12,.43*texturas[id].w)
      if(troncos.some(([k,c,d])=>{
        const limite=k===key?60:(espacio(k)+espacio(key))*.54
        return (x-c)**2+1.19*(y-d)**2<limite*limite
      })) continue
      const p=[key,x,y]
      local.push(p); troncos.push(p); piezas.push(p)
    }
    if(local.length<3) continue
    for(let i=0;i<11;i++){
      const [,x,y]=elegir(local)
      const key=elegir(['canto','agujas','granito','laja','estratos'])
      const xx=x+Math.round(48*azar()-24),yy=y+Math.round(azar()*14+8)
      if(!libre(key,xx,yy) || piedras.some(([,c,d])=>(xx-c)**2+(yy-d)**2<118**2)) continue
      const p=[key,xx,yy]
      piedras.push(p);piezas.push(p)
      break
    }
    for(let i=0;i<local.length*.29;i++){
      const [,x,y]=elegir(local)
      const key=elegir(['base-helechos','base-acebo','base-raices','retama','flores','rosal','tronco','tocon'])
      const xx=x+Math.round(50*azar()-25),yy=y+Math.round(azar()*16+7)
      if(libre(key,xx,yy)) piezas.push([key,xx,yy])
    }
  }
  // Conservar sólo ejemplares que se puedan ver en los dos ángulos.
  const orden=piezas.map(([,x,y],i)=>({i,x,y})).sort((a,b)=>b.y-a.y||b.i-a.i)
  const cubiertas=vistas.map(()=>new Uint8Array(lado*lado))
  const visibles=new Set()
  for(const {x,y,i} of orden){
    const perfiles=vistas.map((vista,j)=>{
      const {pixels,w,h,ax,ay}=vista[piezas[i][0]]
      const perfil=[]
      for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        const q=x-ax+u+(y-ay+v)*lado
        if(pixels[4*(u+v*w)+3]>=127 && !cubiertas[j][q])perfil.push(q)
      }
      return perfil
    })
    if(i>=nFijo && perfiles.some(p=>p.length<7))continue
    for(const [j,perfil] of perfiles.entries())for(const p of perfil)cubiertas[j][p]=1
    visibles.add(i)
  }
  return piezas.filter((_,i)=>visibles.has(i))
}
module.exports={sembrar}
