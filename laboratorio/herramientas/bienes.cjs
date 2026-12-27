'use strict'

// Coordenadas de suelo del mapa, en píxeles. El proyector resuelve tanto
// las oclusiones de cada pieza como la sombra que arroja sobre la hierba.
const {PI,sin,cos,atan2,hypot,floor,abs,min,max,exp}=Math
const vuelta=2*PI
const fr=x=>x-floor(x)
const ruido=(u,v)=>fr(4729.51*sin(floor(u)*135.17+floor(v)*523.41))
const tono=(c,f=1,b=0)=>[(c>>16)*f,(c>>8&255)*f,(c&255)*f,b]
const metal=(c,b)=>(u,v)=>tono(c,.93+.14*ruido(7*u,2*v),b)
const laton=metal(0xb27c37,19),oroFino=metal(0xc89f5d,24),bronce=metal(0x845726,10)
const vertical=(x,y,z)=>(u,v,h)=>[x+u,y+v,z+h]

function malla(){
  const caras=[]
  function triangulo(a,b,c,material){
    caras.push({vertices:[a,b,c],material})
  }
  function cara(a,b,c,d,m){
    triangulo(a,b,c,m)
    triangulo(a,c,d,m)
  }
  // Cada fila describe distancia al origen, radio y acabado del tramo
  // siguiente. En una tapa se usan coordenadas cartesianas para el grabado.
  function torno(eje,perfil,n=24){
    for(let j=1;j<perfil.length;j++){
      const [z,r,m]=perfil[j-1],[h,s]=perfil[j]
      const p=(i,t,d)=>{
        const a=i*vuelta/n,x=d*cos(a),y=d*sin(a)
        return [...eje(x,y,t),...(z===h?[x,y]:[a,t])]
      }
      for(let i=0;i<n;i++){
        const a=p(i,z,r),b=p(i+1,z,r),c=p(i+1,h,s),d=p(i,h,s)
        if(r)triangulo(a,b,c,m)
        if(s)triangulo(a,c,d,m)
      }
    }
  }
  return {caras,triangulo,cara,torno}
}

function oro(){
  const {caras,torno}=malla()
  const canto=(a,h)=>tono(0xc7812b,.85+.09*sin(28*a)+.14*ruido(12*a,3*h),22)
  const flor=(x,y,z)=>{
    const d=hypot(x,y),a=atan2(y,x)
    const petalo=d<1.3||abs(d-5.7)<.36||d<3.9+1.2*cos(9*a)
    return tono(petalo?0xf8c86c:0xce902c,.95+.12*ruido(x*2,y*2)+(z<4?.26:0),26)
  }
  const moneda=[[0,0,bronce],[0,7.2,laton],[.48,7.75,canto],[3.15,7.75,laton],
    [3.46,7.25,oroFino],[3.46,6.65,laton],[3.19,6.35,flor],[3.19,0]]
  for(const [i,x,y] of [[0,3,-17.8],[1,4,-16.9],[2,4.7,-16.4],[3,2,-16.1],[4,3,-16.2]]){
    torno(vertical(x,y,3.46*i),moneda,32)
  }
  torno(vertical(7.4,-3,0),moneda,32)
  // La moneda de la izquierda descansa de canto contra la pila.
  torno((x,y,z)=>[-8.8+.8*x-.6*z,-8.5+.24*x+.9165*y+.32*z,4.925+.55*x-.4*y+.7332*z],moneda,32)
  return caras
}

// Los dos ejemplares tienen fracturas concoideas. La anchura de las
// secciones y el desplazamiento de la cresta dan a cada uno su silueta.
function roca(resina){
  const {caras,triangulo}=malla()
  const bandas=resina?
    [[.56,0,-3],[.89,4,-3],[1,9,0],[.72,15,3],[.49,20,5],[.16,23,7]]:
    [[.63,0,-3],[1,5,-1],[.85,10,0],[.72,15,2],[.49,21,3],[.29,24,5]]
  const n=resina?13:15
  const anillos=bandas.map(([r,h,x],j)=>Array.from({length:n},(_,i)=>{
    const a=(i+.42*(j%2)+.31*ruido(i,j))*vuelta/n
    const d=r*(.82+.28*ruido(i+5,7*j))
    const u=x+d*cos(a)*(resina?14:16.6),v=d*sin(a)*12.5
    const z=h+(h?2.8*ruido(i,j+5)-1.4:0)-v*.22*(h>6)
    return [u,v-6-.23*h,z,u-.5*v,z+.45*v]
  }))
  const material=(i,j)=>{
    const k=.7+.43*ruido(i,j)
    return (u,v,z)=>{
      const grano=ruido(u*2.4,v*2.4),estria=fr(.12*u+.18*v+.09*sin(u*.85)+.09*grano)
      if(resina){
        const miel=exp(-((u-2)**2+(z-6)**2)/25)
        const reflejo=estria<.065&&grano>.39
        return tono(reflejo?0xffda8e:0xe07110,(k+.77*miel)*(.81+.25*grano),34)
      }
      const oxido=estria<.2&&ruido(u+8,v)>.53
      const veta=abs(v-.54*u-20+.59*sin(u)+.89*grano)<1.8||grano>.975
      return tono(oxido?0x854e34:veta?0xb6b2ac:0x57565d,k*(.91+.2*grano),veta?47:14)
    }
  }
  for(let i=0;i<n;i++){
    const k=(i+1)%n
    for(let j=1;j<anillos.length;j++){
      const a=anillos[j-1],b=anillos[j]
      triangulo(a[i],a[k],b[i],material(i,j))
      triangulo(a[k],b[k],b[i],material(i+n,j))
    }
    for(const j of [0,anillos.length-1]){
      const [,h,x]=bandas[j]
      triangulo(anillos[j][i],anillos[j][k],[x,-6-.23*h,h,0,h],material(i,j))
    }
  }
  return caras
}

function madera(){
  const {caras,torno,cara}=malla()
  const eje=(u,v,h)=>[.68*u-.7332*v,-15.6+.7332*u+.68*v,h]
  const corteza=(a,t)=>{
    const v=7*a+.4*sin(.7*t+3*a),g=ruido(v,t/6)
    return tono(g<.16?0x462e20:0x7b502e,.83+.38*g+.19*ruido(2*v,t*2),6)
  }
  const corte=(x,y)=>{
    const d=hypot(x-.38,y+.21),f=fr(.87*d+.11*sin(atan2(y,x)*5))
    return tono(0xffbd67,(f<.23?.8:1.18)+.21*ruido(x*4,y*4))
  }
  for(const [u,z,t] of [[-8,4,12.7],[0,4,14],[8,4,13],[-4,10.9,14.4],[4,10.9,13.4]]){
    torno((x,y,h)=>eje(x+u,h,z+y),[[-15,0,corte],[-15,3.55,corteza],[-14.65,4,corteza],
      [t-.27,4,corteza],[t,3.48,corte],[t,0]],20)
  }
  // Dos vueltas de cuerda siguen los flancos y el lomo del haz.
  const soga=(u,v)=>tono(0xc3a174,.73+.15*sin(3.4*u+v)+.13*ruido(u,v))
  const arco=[[-8,4,PI,1.5*PI],[8,4,-PI/2,PI/6],[4,10.9,PI/6,PI/2],
    [-4,10.9,PI/2,5*PI/6],[-8,4,5*PI/6,PI]]
  const borde=[]
  for(const [x,z,a,b] of arco)for(let j=0;j<=6;j++){
    const t=a+(b-a)*j/6
    borde.push([x,z,t])
  }
  for(const h of [-3.95,-1.3]){
    function p(i,j){
      const [x,z,t]=borde[i],a=vuelta*j/8,d=4.15+.82*cos(a)
      return [...eje(x+d*cos(t),h+.82*sin(a),max(0,z+d*sin(t))),i,a]
    }
    for(let i=0;i<borde.length-1;i++)for(let j=0;j<8;j++){
      cara(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),soga)
    }
  }
  return caras
}

function provisiones(){
  const {caras,cara,triangulo}=malla()
  const tela=(u,v)=>{
    const franja=abs(abs(u)-9)
    const color=franja<.63||abs(franja-1.3)<.22?0x7b7e94:0xffe2ad
    return tono(color,.86+.19*ruido(u*3,v*3)+.13*sin(v*7))
  }
  const lienzo=(u,v,z)=>[.84*u-.5426*v,-14.4+.5426*u+.84*v,z,u,v]
  function p(u,v){
    const h=.17*cos(u*1.5+.3*v)+.14*sin(v*1.22)+.1*sin(2*u+v)
    return lienzo(u,v,2.3+h)
  }
  for(let u=-13;u<13;u++){
    for(let v=-13;v<13;v++)cara(p(u,v),p(u+1,v),p(u+1,v+1),p(u,v+1),tela)
    for(const v of [-13,13]){
      cara(p(u,v),p(u+1,v),lienzo(u+1,v,0),lienzo(u,v,0),tela)
      cara(p(v,u),p(v,u+1),lienzo(v,u+1,0),lienzo(v,u,0),tela)
    }
    const fleco=13+.9*ruido(u,1)
    cara(p(u,13),p(u+.62,13),lienzo(u+.66,fleco,.27),lienzo(u,fleco,.27),tela)
  }
  cara(lienzo(-13,-13,0),lienzo(13,-13,0),lienzo(13,13,0),lienzo(-13,13,0),tela)

  // Las dos greñas abren la corteza y muestran la miga tostada.
  const greña=(x,y)=>min(abs(x+.65*y),abs(y-1.45*x))
  const hogaza=(x,y,z)=>{
    const g=greña(x,y),r=ruido(2*x,2*y),harina=ruido(x,y)+.32*r
    const c=g<1.4&&z>8?0xc58d52:harina>.93&&z>10?0xcaa87a:0x9a5a30
    return tono(c,.73+.24*ruido(x*.8,y*.8)+.22*r+z*.011,4)
  }
  function bollo(i,j){
    const a=i*vuelta/48,t=-.76+2.26*j/16
    const r=12.7*cos(t)*(1+.026*sin(7*a)+.023*sin(3*a))
    const x=r*cos(a),y=r*sin(a)
    const z=8.3+9.4*sin(t)-2.32*max(0,sin(t))*exp(-(greña(x,y)**2)/1.54)
    return [x+.35,y-14.6,z,x,y]
  }
  for(let i=0;i<48;i++){
    for(let j=0;j<16;j++)cara(bollo(i,j),bollo(i+1,j),bollo(i+1,j+1),bollo(i,j+1),hogaza)
    triangulo(bollo(i,16),bollo(i+1,16),[.35,-14.6,15,0,0],hogaza)
    triangulo(bollo(i,0),bollo(i+1,0),[.35,-14.6,2,0,0],hogaza)
  }
  return caras
}

function brujula(){
  const {caras,torno,triangulo}=malla()
  const esfera=(x,y)=>{
    const d=hypot(x,y),a=atan2(y,x)
    const marca=d>8&&cos(32*a)>.28
    const rosa=d<3+3.65*max(0,cos(8*a))**4
    return tono(marca||rosa?0xb48a57:0xe5c48c,.91+.14*ruido(x*3,y*3),11)
  }
  const cincel=(a,h)=>tono(cos(14*a+sin(h*3))>.4?0xbe8845:0x9b622f,.93,21)
  const centro=vertical(.25,-9,0)
  torno(centro,[[0,0,bronce],[0,10,laton],[.86,11.6,cincel],[4,11.8,laton],
    [4.45,11.6,oroFino],[5,11.6,bronce],[5,10.62,laton],[6,10.62,oroFino],
    [6.2,10.24,oroFino],[6.2,9.77,bronce],[5.14,9.56,esfera],[5.14,0]],36)
  // La tapa gira sobre la bisagra oblicua del borde noroeste.
  const bisagra=(x,y,z)=>[.25+.8*x+.6*y,-9-.6*x+.8*y,z]
  const tapa=(x,y,z)=>bisagra(x,-10.75-.29*(y+10.8)+.957*z,5.6+.957*(y+10.8)+.29*z)
  const patina=(x,y)=>tono(ruido(x*.45,y*.45)<.13?0x403820:0x4e3219,.83+.19*ruido(2*x,2*y)+.28*sin(.08*x+.09*y),7)
  torno(tapa,[[-.75,0,bronce],[-.75,10.1,laton],[-.15,11,laton],[1,11,oroFino],
    [1.38,10.57,oroFino],[1.38,10.19,bronce],[.58,9.95,laton],[.25,9.56,patina],[.25,0]],32)
  torno((x,y,z)=>bisagra(z,-10.7+x,5+y),[[-3.6,0,bronce],[-3.6,1,laton],[3.6,1,laton],[3.6,0]],12)
  const azul=metal(0x233c65,5),azur=metal(0x3554a6,11)
  for(const v of [-1,1]){
    const punta=centro(v*5.62,-v*7.4,6.32),o=centro(0,0,7.26)
    for(const u of [-1,1]){
      const lado=centro(u*1.77,u*1.97,6.1)
      triangulo([...punta,0,0],[...o,9,0],[...lado,9,2],u<0?azul:azur)
    }
  }
  torno(centro,[[6,0,laton],[6,1.65,bronce],[7.4,1.65,oroFino],[8.3,1,laton],[8.3,0]],14)
  torno((x,y,z)=>bisagra(x,z,2.5+y),[[10,0,bronce],[10,1.65,laton],[13.4,1.65,oroFino],[13.4,0]],12)
  const argolla=[]
  for(let j=0;j<=8;j++){
    const t=j*PI/4
    argolla.push([.71*sin(t),3.4+.71*cos(t),j<4?oroFino:laton])
  }
  torno((x,y,z)=>bisagra(x,16+.88*y+.475*z,2.52-.475*y+.88*z),argolla,20)
  return caras
}

function herradura(){
  const {caras,triangulo,cara,torno}=malla()
  const hierro=(u,v)=>tono(ruido(u*.7,v*.8)<.1?0x917052:0x9b9488,.91+.13*ruido(3*u,3*v),6)
  const borde=metal(0x968d7f,6)
  const surco=metal(0x948c80,3)
  // Sección transversal del hierro, con canal y biseles reales.
  const perfil=[[-2.3,0,hierro],[-2.95,.72,hierro],[-2.95,3.6,borde],[-2.28,4.4,hierro],
    [-1,4.4,surco],[-.81,4.04,surco],[.82,4.04,borde],[1,4.4,hierro],
    [2.3,4.4,borde],[2.95,3.6,hierro],[2.95,.72,hierro],[2.3,0,surco],[-2.3,0]]
  function rama(t,r,z){
    const a=t*PI/2
    const x=sin(a)*(10+r),y=cos(a)*(15.55+r)
    const largo=max(0,abs(t)-1)
    const u=abs(t)<=1?x:Math.sign(t)*(10+r-3.5*largo*largo)
    const v=abs(t)<=1?y:-17*largo
    return [u-2+.075*v,v-14,z+max(0,-v)*.21,t*18,r]
  }
  for(let j=0;j<perfil.length-1;j++){
    const p=(i,k)=>rama(i/16,perfil[k][0],perfil[k][1])
    for(let i=-32;i<32;i++)cara(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),perfil[j][2])
    for(const i of [-32,32]){
      const c=rama(i/16,0,1.8)
      const a=p(i,j),b=p(i,j+1)
      triangulo(a,b,c,perfil[j][2])
    }
  }
  for(const t of [-1.87,-1.53,-.69,-.39,0,.36,.71,1.48]){
    const [x,y,z]=rama(t,0,4.04)
    if(t===0||abs(t)===.69||t===.71){
      torno(vertical(x,y,z),[[0,0,bronce],[0,1.68,laton],[1.4,1.68,oroFino],[2.1,.96,laton],[2.1,0]],14)
    }else{
      torno(vertical(x,y,z),[[.1,0,metal(0x44362c,0)],[.1,.85]],8)
    }
  }
  // La cinta se enrolla alrededor del talón derecho. Las dos colas
  // tienen longitudes y pliegues diferentes y caen sobre el terreno.
  const seda=(u,v)=>tono(abs(abs(u)-1.6)<.34?0xcab77e:0x6284c1,1.03+.12*sin(2.9*u+v),14)
  const cinta=(u,t)=>[5.1+.48*u+3.96*cos(t),-27.8+u,5.56+4.26*sin(t),u,t]
  for(let i=0;i<24;i++){
    const a=vuelta*i/24,b=vuelta*(i+1)/24
    cara(cinta(-2,a),cinta(2,a),cinta(2,b),cinta(-2,b),seda)
  }
  for(const k of [0,1]){
    const p=(i,j)=>{
      const u=i/2,v=j/20
      return [7+(k?6:12)*v+u+1.2*sin(PI*v),-28+(k?27:18)*v-.43*u,
        .51+(7.8+.54*sin(v*13))*(1-v)+.43*cos(u*2-v*8),u,v]
    }
    for(let i=-4;i<4;i++)for(let j=0;j<20;j++)cara(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),seda)
  }
  return caras
}

function sello(){
  const {caras,torno}=malla()
  // Mango de asta bifurcado. La virola y el pomo tocan la tierra.
  const eje=(x,y,t)=>[-9+.8542*x+.52*t,-5+.52*x-.8542*t,5.6+y]
  const asta=(a,h)=>tono(0xf3c989,.8+.11*sin(a*11+h*.32)+.15*ruido(a*6,h*.24),5)
  const estampa=(x,y)=>tono(hypot(x,y)<2.8+1.35*sin(6*atan2(y,x))?0x86431b:0xa1672b,.91,12)
  const orla=(a,t)=>tono(sin(9*a+t*.85)>.28?0xbe8439:0x764524,.9,20)
  torno(eje,[[0,0,estampa],[0,4.9,oroFino],[.44,5.6,laton],[2.8,5.6,oroFino],
    [3.33,4.84,bronce],[3.33,3,bronce],[5.5,2.86,oroFino],[6.38,4,bronce],[7.1,4,orla],
    [7.2,3.68,orla],[11,3.75,oroFino],[11.3,4,laton],[12.2,4,bronce],[12.5,3.36,asta],
    [21,3.57,asta],[26,4.2,asta],[29,5.6,asta],[30,5.1,asta],[32,3.75,asta],[32,0]],24)
  for(const [largo,signo] of [[7,-1],[10,1]]){
    const punta=(x,y,t)=>eje(x+signo*(2.7+3.1*t/largo),y+1.34+.94*t,28+t)
    torno(punta,[[0,0,asta],[0,2.67,asta],[largo*.66,1.52,asta],[largo,0]],14)
  }
  const lacre=(x,y,z)=>{
    const marca=hypot(x,y)<2.8+1.35*sin(6*atan2(y,x))
    return tono(z>1.85?0xb4261a:marca?0xe24432:0xf85b49,.91+.19*ruido(4*x,4*y),51)
  }
  const cera=(x,y,z)=>{
    const a=atan2(y,x),r=1+.04*sin(9*a)+.035*cos(13*a)
    return [6.8+r*x,-3.7+1.16*r*y,z*(1+.09*sin(9*a))]
  }
  torno(cera,[[0,0,lacre],[0,6,lacre],[.77,7.22,lacre],[2.1,7,lacre],
    [2.85,6.5,lacre],[2.9,5.9,lacre],[1.63,5.3,lacre],[1.63,0]],40)
  return caras
}

const modelos={oro,mineral:()=>roca(false),ambar:()=>roca(true),madera,provisiones,brujula,herradura,sello}
const contactos={
  oro:[[7,-4],[3,-17]],mineral:[[-3,-6]],ambar:[[-3,-6]],madera:[[-5,-10],[5,-21]],
  provisiones:[[0,-8]],brujula:[[0,-9]],herradura:[[-12,-13],[8,-13]],sello:[[7,-4]]
}
module.exports={modelos,contactos}
