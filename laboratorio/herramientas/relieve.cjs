'use strict'

// Cada filo se compone de estratos irregulares. La altura y la deriva
// lateral se especifican en el mismo espacio que los demás modelos.
const {planta}=require('./sotobosque.cjs')
const {PI,cos,sin,abs,min,max,floor}=Math
const vuelta=PI*2
const mezclar=(a,b,u)=>a+u*(b-a)
const fr=x=>x-floor(x)
const moteado=(x,y)=>fr(sin(floor(x)*377.21+floor(y)*67.29)*46719.643)
function ruido(x,y){
  const u=floor(x),v=floor(y)
  return mezclar(mezclar(moteado(u,v),moteado(u+1,v),fr(x)),mezclar(moteado(u,v+1),moteado(u+1,v+1),fr(x)),fr(y))
}

// La veta sigue el rumbo de la roca, también en las caras laterales.
// Las fracturas oscurecen la junta y aclaran sólo el borde superior.
function piedra(k,pendiente,semilla,musgo){
  return (u,v,z)=>{
    const ox=u+v*.44+semilla
    const grano=ruido(ox*.67,z*.89)
    const ondulacion=ruido((u+semilla)*.19,z*.24)
    const falla=ox+pendiente*z+1.78*ondulacion+grano*.68
    const f=fr(falla/5.6),veta=fr((z*.24-.33*falla+.81*ondulacion)/1.83)
    const grieta=(f<.126?.49:f>.88?1.34:1)*(veta<.127?.68:veta<.236?1.23:1)
    const vetaFina=.79+.18*grano+.26*moteado(falla*.48,z*.64)
    const foco=(.65+.52*ruido(falla*.23,z*.067))*k*vetaFina*grieta
    const liquen=.21+musgo+ruido((v+semilla)*.21,u*.28)+.68*grano-z*.038
    if(liquen>1.25)return [136*foco,138*foco,49*foco,6]
    const ocre=ruido(u*.24+z*.33,v*.08)-.5
    return [(150+ocre*61)*foco,(141+ocre*32)*foco,(123-ocre*42)*foco,13]
  }
}

function macizo(semilla,ancho,formaciones,vegetacion,clase){
  const p=planta(semilla+50),caras=p.caras
  const azar=()=>((semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296)
  const cara=(a,b,c,material)=>caras.push({vertices:[a,b,c],material})
  function bloque([x,y,rx,ry,h,dx=0,forma=.3,caida=-.15]){
    const n=h<5?6:10+floor(azar()*4)
    const giro=azar()*.86
    const salientes=Array.from({length:n},()=>.74+.42*azar())
    const pendiente=dx/h*.28+.04+azar()*.29
    const roca=piedra(.86+azar()*.23,pendiente,semilla%113,.1+azar()*.43)
    const perfil=forma<.5?
      [[0,1],[.23,.86],[.51,.59],[.84,forma],[1,forma*.44]]:
      [[0,.90],[.22,1],[.66,.93],[.91,forma],[1,forma*.75]]
    let anterior
    const centro=[x+dx,y+caida*ry,h,x+dx,y+caida*ry]
    for(const [nivel,r] of perfil){
      const anillo=[]
      for(let i=0;i<n;i++){
        const a=vuelta*i/n+giro
        const t=nivel===0?0:nivel*(.88+azar()*.12)
        const s=salientes[i]*r*(.84+azar()*.32)
        const u=x+dx*t+rx*cos(a)*s
        const v=y+caida*ry*t+ry*sin(a)*s
        const z=h*t*(.93+.07*sin(a+giro*.5))
        anillo.push([u,v,z,u,v])
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        if(anterior){
          cara(anterior[i],anterior[j],anillo[j],roca)
          cara(anterior[i],anillo[j],anillo[i],roca)
        }
        if(nivel===1)cara(anillo[i],anillo[j],centro,roca)
      }
      anterior=anillo
    }
  }
  for(const datos of formaciones)bloque(datos)
  // Los fragmentos sueltos y las hierbas interrumpen el borde de apoyo.
  for(let i=0;i<ancho*.45;i++){
    const a=azar()*PI,r=ancho*(.37+azar()*.09),s=1+azar()*2.5
    bloque([r*cos(a),-8+sin(a)*(clase==='monte'?17:11)*azar(),s,s*.82,s*(.8+azar()),.17*s,.76])
  }
  const hoja=[0x7f8629,0x8c9a2d,0x546e27,0xada839]
  for(const [x,y,r,h,c] of vegetacion){
    p.mata([x,y,0],r,h,hoja,c?[c]:[],10+floor(r))
  }
  const vertices=new Set(caras.flatMap(c=>c.vertices))
  let iz=Infinity,de=-Infinity
  for(const [u] of vertices){iz=min(iz,u);de=max(de,u)}
  // La escala de catálogo se aplica en el mundo, antes de la proyección.
  for(const v of vertices){
    v[0]-=(iz+de)*.5
    for(let i=0;i<3;i++)v[i]*=ancho/(de-iz)
  }
  return caras
}

// [x, y, radios de planta, altura, deriva de la cima, meseta, retirada]
const modelos={
  canto:()=>macizo(101,47,[
    [1,-9,21,16,19,5,.78],[-15,-4,9,9,12,2,.68],[-5,1,7,7,6,1,.82]
  ],[[13,-2,6,6,0xf7d14a],[6,2,5,4]]),
  granito:()=>macizo(233,72,[
    [-4,-17,19,16,35,7,.53],[11,-13,15,18,29,7,.62],
    [-21,-10,13,10,21,4,.66],[23,-4,10,7,11,2,.74],[-8,-3,9,8,12,4,.60]
  ],[[2,1,6,6],[-23,-3,5,5,0xcc8bc2],[21,-1,7,8]]),
  agujas:()=>macizo(342,54,[
    [-10,-12,14,12,42,4,.21],[10,-9,10,12,33,6,.31],
    [-18,-4,8,7,21,4,.43],[18,-3,8,6,13,3,.52]
  ],[[-1,-5,7,15],[7,0,5,8,0xe0c233]]),
  laja:()=>macizo(443,57,[
    [-16,-2,11,9,12,2,.81],[-5,-8,11,11,21,3,.68],
    [6,-16,13,10,29,7,.51],[19,-5,5,5,6,1,.64]
  ],[[17,-7,6,16,0xff6783],[1,-1,7,7],[12,0,6,5,0xffd563]]),
  estratos:()=>macizo(503,60,[
    [-11,-14,19,13,28,-1,.9],[-8,-8,19,12,21,3,.87],
    [6,-4,21,11,15,1,.93],[18,2,10,9,8,-1,.8]
  ],[[-16,-2,7,10],[1,-5,5,9,0xf59ea4],[7,3,4,6]]),
  loma:()=>macizo(614,79,[
    [-6,-18,26,21,65,-10,.40],[7,-15,21,17,52,-7,.25],
    [-23,-12,15,17,39,2,.4],[23,-8,15,12,28,-5,.37],
    [-7,-1,13,11,35,-4,.25],[9,0,8,11,18,-1,.46]
  ],[[-25,1,7,8],[15,2,5,9]],'monte'),
  risco:()=>macizo(771,66,[
    [-5,-13,20,16,42,1,.47],[-19,-6,13,10,24,2,.35],
    [12,-13,16,15,26,-6,.57],[21,-6,12,10,17,-6,.45],[-5,-2,11,10,14,1,.46]
  ],[[-11,0,8,10]],'monte'),
  pico:()=>macizo(839,94,[
    [0,-19,25,23,62,1,.22],[19,-12,21,18,50,2,.26],
    [-19,-11,18,16,47,5,.34],[-35,-4,11,13,26,6,.45],
    [8,-1,18,15,36,-3,.34],[34,-2,13,12,19,-7,.4],[-9,1,10,12,25,5,.38]
  ],[[-22,3,6,8],[16,4,8,8],[-4,3,7,5]],'monte'),
  cresta:()=>macizo(954,55,[
    [3,-13,18,15,37,1,.42],[-10,-12,12,14,31,3,.43],
    [16,-7,13,12,24,-4,.4],[-17,-3,10,10,18,3,.4],[1,-1,8,9,17,3,.48]
  ],[[-6,1,6,6]],'monte'),
  sierra:()=>macizo(1046,112,[
    [-41,-10,14,10,18,6,.29],[-27,-15,15,14,24,1,.36],
    [-15,-19,17,16,34,6,.43],[2,-16,22,17,42,5,.44],
    [22,-15,15,15,35,-2,.27],[36,-7,15,12,25,-6,.49],
    [45,-5,11,10,14,-4,.34],[-11,-5,15,13,22,6,.44],
    [13,-4,16,11,24,1,.23],[24,0,10,12,18,2,.48]
  ],[[-25,0,9,7],[3,3,7,9],[31,1,8,8]],'monte')
}
module.exports={modelos}
