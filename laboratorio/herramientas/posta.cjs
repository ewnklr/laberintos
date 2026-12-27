'use strict'

const {cos,sin,PI,floor,abs,hypot}=Math
// Ejes locales: X sigue el alero frontal, Y entra en la sala, Z es la altura.
const giro=24*PI/180
const fr=x=>x-floor(x)
const ruido=(u,v)=>fr(6423.737*sin(floor(u)*57+floor(v)*917))
const tono=(color,k=1)=>[(color>>16)*k,(color>>8&255)*k,(color&255)*k]
const liso=c=>()=>tono(c)
const veta=c=>(u,v)=>tono(c,.72+.51*ruido(u*.4,v*2)+.2*ruido(u*2,v*2))
const viga=veta(0xa26631),miel=veta(0xd99849),oscuro=veta(0x563427),oro=liso(0xffb631)
const piedra=(u,v)=>{
  const x=u/3.4+.5*(floor(v/2)%2),y=v/2
  return tono(0xc6ab84,((fr(x)<.09||fr(y)<.16) ? .36 : .66+.52*ruido(x,y))+.15*ruido(u*2,v*2))
}
const teja=(u,v)=>{
  const x=u/2.2,y=v/2.46
  const k=(fr(x)<.12||fr(y)<.22) ? .22 : (.63+.39*ruido(x,y)+.25*sin(fr(x)*PI))*(fr(y)<.46?1.38:1)
  return tono(0xbd712d,k)
}
function modelo(){
  const caras=[]
  const proyectar=([x,y,z,u=0,v=0])=>[x*cos(giro)-y*sin(giro),-x*sin(giro)-y*cos(giro),z,u,v]
  function triangulo(a,b,c,material){
    caras.push({vertices:[a,b,c].map(proyectar),material})
  }
  function cara(a,b,c,d,m){
    triangulo(a,b,c,m)
    triangulo(a,c,d,m)
  }
  function caja(x,y,z,X,Y,Z,m=viga,tapa=m){
    for(const h of [z,Z])cara([x,y,h,x,y],[X,y,h,X,y],[X,Y,h,X,Y],[x,Y,h,x,Y],tapa)
    for(const a of [x,X])cara([a,y,z,y,z],[a,Y,z,Y,z],[a,Y,Z,Y,Z],[a,y,Z,y,Z],m)
    for(const b of [y,Y])cara([x,b,z,x,z],[X,b,z,X,z],[X,b,Z,X,Z],[x,b,Z,x,Z],m)
  }
  function agua(a,b,h,H,y,Y,m){
    const l=hypot(b-a,H-h)
    cara([a,y,h,y,0],[b,y,H,y,l],[b,Y,H,Y,l],[a,Y,h,Y,0],m)
    for(const t of [y,Y])cara([a,t,h],[b,t,H,l,0],[b,t,H-1.3,l,1],[a,t,h-1.3,0,1],viga)
    caja(a-.5,y,h-1.4,a+.5,Y,h,viga)
  }

  // Pórtico y sala
  const cal=veta(0xffd49b)
  caja(-17,15,0,17,37,23,oscuro)
  caja(-8,6,0,8,15,.8,viga)
  caja(-7,11,0,-1,15,8,oscuro)
  caja(-7,11,8,1,15,9,viga,miel)
  for(const x of [-17,15])caja(x,35,0,x+2,37,24,viga)
  for(const s of [-1,1]){
    const x=s<0?-17:8
    caja(x,6,0,x+9,37,24,cal)
    caja(x-.3,5.7,0,x+9.3,37,5,piedra)
    for(const p of [x,x+7.3])caja(p,5,0,p+1.7,7,25,viga)
    for(const h of [6,17])caja(x,5.2,h,x+9,7,h+1.1,viga)
    agua(s*20,0,23,40,3,39,teja)
    cara([0,2.8,40],[s*20,2.8,23,24],[s*20,2.8,22,24,1],[0,2.8,39,0,1],miel)
    cara([s*8,4.5,16],[s*3,4.5,21,7],[s*5,4.5,21,7,2],[s*8,4.5,18,0,2],viga)
    cara([s*10,4,31],[s*4,4,25,6],[s*2,4,25,6,2],[s*8,4,31,0,2],viga)
    caja(s*5-.8,4,24,s*5+.8,6,35,viga)
  }
  triangulo([-18,6,23],[18,6,23,36],[0,6,39,18,16],cal)
  for(const h of [21,24,31]) {
    const w=h===31?10:17
    caja(-w,4,h,w,6,h+1.7,viga,miel)
  }
  caja(-1,4,24,1,6,40,viga)
  caja(-2.6,4.2,26,2.6,5.8,31,oscuro)
  caja(-1,3,39,1,39,40.5,viga,miel)
  caja(-7,5,.8,7,9,2,miel)
  caja(-16,4,8,-10,5,17,viga)
  caja(-15.4,3.8,9,-10.6,4.2,16,cal)
  for(const h of [11,13])caja(-15,3.6,h,-12,4,h+.5,viga)
  caja(11,4,11,14,5.6,15,oscuro)
  caja(11.7,3.9,11.9,13.3,4,14,miel)
  // La losa cruza el punto de apoyo para cubrir el píxel del umbral.
  caja(-7,-3,0,7,.2,.26,piedra,veta(0xf7ca88))
  for(const x of [-7,0]){
    cara([x,0,0,x,0],[x+7,0,0,x+7,0],[x+7,6,2,x+7,6],[x,6,2,x,6],veta(0xffd491))
  }
  caja(-14,24,23,-8,30,44,piedra)
  caja(-14.7,23.3,43,-7.3,30.7,45,piedra)
  caja(-13,25,45,-9,29,45.2,oscuro)

  // Cobertizo, toldo y cajones
  agua(36,16,17,24,7,34,teja)
  caja(17,29,0,34,33,17,cal)
  for(const z of [4,12,15])caja(17,28,z,34,30,z+1.2,viga)
  caja(17,7,15,34,8,16.5,viga)
  caja(-19,6,20.7,-17,33,22,viga)
  for(const [x,h] of [[-40,17],[-20,21],[33,17.7]])for(const y of [7,31]){
    caja(x-1,y-1,0,x+1,y+1,h,viga)
    caja(x-1.3,y-1.3,0,x+1.3,y+1.3,3,piedra)
  }
  const lona=u=>tono(floor(u/3)%2?0xffdb7e:0x446533,.88-.11*sin(PI*u*2/3))
  const t=(x,u)=>[x,u,17+5*((x+41)/23)**2,u,x]
  for(let i=-41;i<-18;i++)cara(t(i,6),t(i+1,6),t(i+1,33),t(i,33),lona)
  caja(-42,6,16,-40,34,17,viga)
  for(let u=6;u<33;u+=3){
    cara(t(-41,u),t(-41,u+3),[-41,u+2.6,14,u+2.6],[-41,u+.4,14,u+.4],lona)
  }
  function cajon(x,y,z){
    caja(x,y,z,x+7,y+7,z+6,viga,miel)
    for(const p of [x,x+6])caja(p,y-.3,z,p+1,y,z+6,miel)
    for(const h of [z,z+5])caja(x,y-.4,h,x+7,y,h+1,miel)
  }
  for(const [x,y,z] of [[-37,8,0],[-29,10,0],[-29,10,6],[-35,16,0],[-35,16,6],[-26,0,0],[22,12,0],[24,21,0]])cajon(x,y,z)

  // Los dos extremos del paño se separan a partir del último tercio.
  caja(19,4,0,20.25,5.25,63,viga)
  caja(18.3,3.3,62,21,6,64.5,oro)
  const paño=(u,v)=>{
    const x=(u-.27)*1.6, y=v-.5
    const emblema=hypot(x,y)<.21+.10*cos(5*Math.atan2(y,x))
    return v<.08||v>.92||emblema ? [255,198,39] : tono(0x10489e,.85+.23*sin(10*u))
  }
  const p=(u,v)=>{
    const cola=Math.max(0,3*u-2)
    return [20+20*u,4-6*u+sin(u*9),61-v*10-1.4*sin(u*9)-u*2+Math.sign(.5-v)*cola*.75,u,v]
  }
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18,c=i<12 ? .5 : .5-.06*(i-12),d=i<12 ? .5 : c-.06
    cara(p(a,0),p(a,c),p(b,d),p(b,0),paño)
    cara(p(a,1-c),p(a,1),p(b,1),p(b,1-d),paño)
  }

  // Las ruedas tienen una llanta gruesa y ocho radios en un plano vertical.
  function rueda(x,y){
    const r=(i,d,a=0)=>[x+d*cos(i*PI/12),y+a,5.4+d*sin(i*PI/12)]
    for(let i=0;i<24;i++){
      cara(r(i,5.4),r(i+1,5.4),r(i+1,4.3),r(i,4.3),miel)
      cara(r(i,5.4),r(i+1,5.4),r(i+1,5.4,1.5),r(i,5.4,1.5),oscuro)
      if(i%3===0)triangulo(r(i,4.5),r(i+.8,4.5),r(i,0),miel)
    }
    caja(x-1,y-1,4.3,x+1,y+2,6.5,oscuro,miel)
  }
  function fardo(x){
    const saco=(u,v)=>tono(0xe8b36b,abs(v)<.46 ? .25 : .82+ruido(3*u,3*v)*.23)
    const punto=(i,y,r)=>{
      const a=i*PI/8
      return [x+r*3.65*cos(a),y,12+r*4.5*sin(a),i,y+10.5]
    }
    const bandas=[[-15,0],[-14,.8],[-13,1],[-7,1],[-6,.8],[-5,0]]
    for(let i=0;i<16;i++){
      for(let j=1;j<bandas.length;j++){
        const [y,r]=bandas[j-1], [Y,R]=bandas[j]
        if(r)triangulo(punto(i,y,r),punto(i+1,y,r),punto(i+1,Y,R),saco)
        if(R)triangulo(punto(i,y,r),punto(i+1,Y,R),punto(i,Y,R),saco)
      }
    }
  }
  const inicioCarro=caras.length
  caja(10,-15,5,39,-4,11,viga,miel)
  for(const z of [5,8,11])caja(10,-15.6,z,39,-15,z+.7,miel)
  for(const x of [10,19,28,38])caja(x,-16,5,x+1,-15,12,oscuro)
  for(const y of [-15,-5])caja(3,y,3,13,y+1,5,viga)
  for(const x of [16,33]){
    caja(x-1,-18,4,x+1,-2,6,oscuro)
    for(const y of [-18.8,-4])rueda(x,y)
  }
  cajon(10,-14,11)
  for(const x of [21,28,35])fardo(x)
  for(const cara of caras.slice(inicioCarro)){
    for(const p of cara.vertices)p[0]+=4
  }
  return caras
}
module.exports={modelo}
