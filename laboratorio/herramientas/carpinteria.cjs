'use strict'

// La veta corre a lo largo de cada pieza, incluso en los radios y las
// raíces. Las tapas tienen sus propias coordenadas de corte transversal.
const {PI,sin,cos,hypot,abs,max}=Math
const vuelta=2*PI
const tono=(c,k=1,brillo=0)=>[(c>>16)*k,(c>>8&255)*k,(c&255)*k,brillo]
const fijo=(c,brillo)=>()=>tono(c,1,brillo)
function veta(c,profundidad=.15,semilla=0) {
  return (u,v)=>{
    const f=semilla+v*3.4+.64*sin(.45*u+v*.83)+.23*sin(2*u+v)
    return tono(c,1+profundidad*(sin(f)+.42*cos(2.4*f)+.37*cos(v+8*u)),9)
  }
}
function corte(radio) {
  return (u,v)=>{
    const r=hypot(u,v)/radio
    const k=.97+.18*sin(15*r+v*.3)+.09*cos(27*r+u)
    if(r>.78)return tono(0x523722,k)
    if(abs(u-.18*v)<.2 && v>.34*radio)return tono(0x855132)
    return tono(0xffc774,k,16)
  }
}
const albura=veta(0xc99051),roble=veta(0x977244),nogal=veta(0x724c2b)
const corteza=veta(0x876444,.29),savia=veta(0xb78c54,.23)
const hierro=fijo(0x51453b,23),acero=fijo(0xa9adab,94),laton=fijo(0xba8549,29)
const cuerda=(u,v)=>tono(0xcaa76d,1+.23*sin(6*u+3*v))
const pasto=fijo(0x86922b),hoja=fijo(0xcaca3d),musgo=fijo(0x52631a)

// El giro y la reflexión se aplican también a los puntos de contacto.
// Las dos orientaciones del carro reciben así el mismo sol en el mundo.
function taller(grados,dx,dy,reflejo=1) {
  const caras=[],apoyos=[]
  const s=sin(grados*PI/180),c=cos(grados*PI/180)
  const situar=([x,y,z])=>[reflejo*(dx+c*x-s*y),dy+s*x+c*y,max(0,z)]
  const vertice=([x,y,z,u=0,v=0])=>[...situar([x,y,z]),u,v]
  const apoyo=(x,y)=>apoyos.push(situar([x,y,0]))
  function tri(a,b,c,material) {
    caras.push({vertices:[a,b,c].map(vertice),material})
  }
  function cara(a,b,c,d,m) {
    tri(a,b,c,m)
    tri(a,c,d,m)
  }
  // Tronco de cono entre dos extremos arbitrarios. También permite
  // dejar abierto un extremo para empalmar dos tramos de una rama.
  function palo(a,b,r,R,m,tapa=m,n=10) {
    const [x,y,z]=b.map((v,i)=>v-a[i])
    const h=hypot(x,y,z),l=hypot(x,y)
    const [p,q]=l>0?[-y/l,x/l]:[1,0]
    const punto=(base,t,d,u,corte)=>{
      const i=d*cos(t),j=d*sin(t)
      return [base[0]+p*i-q*z*j/h,base[1]+q*i+p*z*j/h,base[2]+l*j/h,
        corte?i:u,corte?j:t*r]
    }
    for(let i=0;i<n;i++) {
      const t=i*vuelta/n,w=(i+1)*vuelta/n
      const A=punto(a,t,r,0),B=punto(a,w,r,0),C=punto(b,w,R,h),D=punto(b,t,R,h)
      tri(A,B,D,m)
      if(R)tri(B,C,D,m)
      if(tapa) {
        tri(a,punto(a,t,r,0,true),punto(a,w,r,0,true),tapa)
        if(R)tri(b,punto(b,t,R,0,true),punto(b,w,R,0,true),tapa)
      }
    }
  }
  // Tabla de caras biseladas. Los cantos levantan filetes de luz sin
  // dibujar contornos a mano en la proyección.
  function tabla(x,X,y,z,ancho,alto,m,bisel=.28) {
    const a=ancho/2,h=alto/2,d=bisel
    const perfil=[[-a+d,-h],[a-d,-h],[a,-h+d],[a,h-d],[a-d,h],[-a+d,h],[-a,h-d],[-a,-h+d]]
    const punto=(u,i,fin=false)=>{
      const [v,w]=perfil[i%8]
      return [u,y+v,z+w,fin?v:u,fin?w:v+w]
    }
    for(let i=0;i<8;i++) {
      cara(punto(x,i),punto(x,i+1),punto(X,i+1),punto(X,i),m)
      for(const u of [x,X])tri([u,y,z],punto(u,i,true),punto(u,i+1,true),albura)
    }
  }
  function mata(x,y,z,r,tinte=hoja) {
    for(let i=0;i<9;i++) {
      const t=i*2.4,p=cos(t)*r,q=sin(t)*r,h=r*(.85+.38*sin(i*8+x))
      const a=[x,y,z],b=[x+p,y+q,z+h*.84]
      const centro=[x+p*.53,y+q*.53,z+h*.8]
      for(const j of [-.34,.34]) {
        const borde=[centro[0]+q*j,centro[1]-p*j,centro[2]-.13*r]
        const color=j<0?(i%3?pasto:musgo):tinte
        tri(a,centro,borde,color)
        tri(b,centro,borde,color)
      }
    }
  }
  return {caras,apoyos,apoyo,tri,cara,palo,tabla,mata}
}

function carro(signo) {
  const pieza=taller(-29,1,-9.6,signo)
  const {apoyo,cara,palo,tabla}=pieza
  const x=2.6,r=8.6
  palo([x,-12,r],[x,12,r],1.12,1.12,nogal,hierro)
  for(const lado of [-1,1]) {
    const y=lado*9.5
    apoyo(x,y)
    // Ocho radios encastrados en la llanta, aro de hierro forjado y
    // una chaveta exterior. El hueco deja ver el suelo detrás de los radios.
    const rueda=(t,d,b=0)=>[x+d*cos(t),y+b*lado,r+d*sin(t),t*d,b+d]
    for(let i=0;i<32;i++) {
      const t=i*vuelta/32,w=(i+1)*vuelta/32
      const moldura=[[r,-.85],[r,.85],[r-.5,1.07],[r-1.66,1.07],[r-1.8,.69],[r-1.8,-.85]]
      for(let j=0;j<moldura.length;j++) {
        const a=moldura[j],b=moldura[(j+1)%moldura.length]
        cara(rueda(t,...a),rueda(w,...a),rueda(w,...b),rueda(t,...b),
          [hierro,laton,roble,albura,nogal,nogal][j])
      }
      if(i%4===0)palo(rueda(t,1),rueda(t,r-1.54),.86,.55,roble,null,8)
    }
    palo([x,y-lado,r],[x,y+1.72*lado,r],2.16,1.89,roble,roble,12)
    palo([x,y+1.67*lado,r],[x,y+2.33*lado,r],1.46,1.27,hierro,laton,12)
    const v=lado*3.85
    apoyo(-24.7,v)
    palo([-23.8,v,1],[-7,v,8.9],.95,1.3,roble,albura)
    palo([-26.2,v,1],[-23.7,v,1],1.12,1.12,roble,albura,12)
    palo([-23.94,v,1],[-23.18,v,1.28],1.15,1.15,hierro)
    tabla(-9.6,14.5,v,9,2,2.1,nogal)
    tabla(-10,14.8,lado*6.9,10.8,1.38,2.5,roble)
  }
  for(const y of [-4.8,0,4.8])tabla(-10.5,15,y,10.5,4.72,1.4,roble)
  for(const x of [-8.6,12.6])palo([x,-8,9.7],[x,8,9.7],.94,.94,nogal,albura,8)

  const carga=[[-4.8,13.6], [0,13.6], [4.8,13.6], [-2.4,17.72], [2.4,17.72]]
  for(const [i,[y,z]] of carga.entries()){
    palo([-11.8+sin(i*2),y,z],[16.6+cos(i*7),y,z],2.6,2.55,
      veta([0x65452b,0x835e36,0x654329,0xaf8852,0x80512e][i],.22,i),corte(2.6),16)
  }
  for(const x of [-5.8,9.7]) {
    // El amarre rodea los rollizos y vuelve por debajo de la caja.
    for(const lado of [-1,1]) {
      const ruta=[[0,20.28],[3.48,20.28],[4.9,19.16],[7.48,14.7],[7.77,9.6],[5,9.1]]
      for(let i=1;i<ruta.length;i++) {
        const p=([y,z])=>[x,y*lado,z]
        for(const [d,m] of [[.73,nogal],[.53,cuerda]]) {
          const punto=a=>p(a).map((v,j)=>j===0&&m===cuerda?v+.32:v)
          palo(punto(ruta[i-1]),punto(ruta[i]),d,d,m,m,8)
        }
      }
    }
    palo([x,-5,9.1],[x,5,9.1],.57,.57,cuerda)
  }
  return pieza
}

function cerca() {
  const pieza=taller(-36,0,-8.2)
  const {apoyo,palo,tabla,mata}=pieza
  const liston=(u,v)=>tono(0x987644,1+.014*u+.1*sin(2.8*v+sin(u*.3)))
  for(const z of [6.5,14.7])tabla(-20.6,20.4,-2,z,2.46,2.58,liston,.46)
  for(const lado of [-1,1]) {
    const x=14.4*lado,h=20+lado*.37
    apoyo(x,0)
    palo([x,0,0],[x,0,h],2.47,2.1,lado>0?savia:corteza,corte(2),9)
    palo([x,0,h],[x,0,h+.58],2.1,1.75,savia,corte(1.52),9)
    for(const z of [6.5,14.7]) {
      palo([x,0,z-.5],[x,0,z+.5],2.5,2.5,nogal)
      palo([x,2.25,z],[x,2.83,z],.69,.6,hierro,laton,7)
    }
    for(let i=-1;i<=1;i++)mata(x+2.2*i,1.18,.05,2.4+.34*i,lado>0?hoja:pasto)
  }
  return pieza
}

function caballete() {
  const pieza=taller(-30,0,-8.85)
  const {apoyo,palo,cara,tri}=pieza
  for(const x of [-8.6,8.6]){
    for(const lado of [-1,1]){
      apoyo(x,(8-1.72*15/hypot(13,15))*lado)
      palo([x,8*lado,.6],[x,-5*lado,15.6],1.72,1.48,lado>0?roble:albura,corte(1.72),8)
    }
    palo([x-1.6,0,9.82],[x+1.8,0,9.82],1,1,hierro,laton)
  }
  for(const y of [-5,5])palo([-10,y,4.12],[10,y,4.12],1.03,1.03,roble,albura,8)
  palo([-15.2,0,16.65],[15.2,0,16.65],4.3,4.12,veta(0x7a6037,.19),corte(4.3),16)
  // Dientes hundidos en la ranura de la troza y empuñaduras de olmo.
  for(const x of [-9,10]) {
    palo([x,0,19.65],[x,0,25.95],.64,.84,nogal,albura)
    palo([x,0,23.8],[x,0,26.2],.77,.89,roble,albura)
  }
  const sierra=(u,v,z)=>tono(0x797673,.91+.22*sin(z*2)+.023*u,20)
  for(const y of [-.27,.27]) {
    for(let i=0;i<15;i++) {
      const t=-9+i*19/15,u=t+19/15
      const altura=x=>22.85+.88*cos(x*.15)
      cara([t,y,20.75,t],[u,y,20.75,u],[u,y,altura(u),u],[t,y,altura(t),t],sierra)
      tri([t,y,20.75],[u,y,20.75],[t+.5,y,20.07],acero)
      if(y>0)cara([t,-.27,altura(t)],[u,-.27,altura(u)],[u,.27,altura(u)],[t,.27,altura(t)],acero)
    }
  }
  return pieza
}

function tablas() {
  const pieza=taller(-28,0,-10.6)
  const {apoyo,palo,tabla}=pieza
  for(const x of [-10.8,10.8]) {
    for(const y of [-6.6,6.6])apoyo(x,y)
    palo([x,-8,1.37],[x,8,1.37],1.47,1.47,nogal,corte(1.47),8)
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
    const k=i*4+j
    const c=[0x925d36,0xaa7643,0x9c6d41,0xa77947,0xb88649][(j+2*i)%5]
    tabla(-14.2+.53*cos(k*3.8),14.2+.58*sin(k*8),3.45*(j-1.5),3.55+1.87*i,
      3.38,1.85,veta(c,.17,k),.4)
  }
  return pieza
}

// El tocón quebrado y el tajo comparten las costillas de la raíz. En el
// primero la corteza se abre en astillas alrededor de la médula expuesta.
function cepa({palo,tri,cara,apoyo},x,y,r,h,quebrado) {
  apoyo(x,y)
  const n=22
  const seccion=(i,piso)=>{
    const t=i*vuelta/n
    const base=1+.096*cos(t*7)+.047*sin(13*t)
    const punta=h+(quebrado?4.6*cos(t+.4)+1.69*cos(t*7)+1.1*sin(t*5):.29*cos(t*4))
    const d=r*base*[1.35,1.08,1,.77,.49][piso]
    const z=[0,h*.4,punta,punta-.12,quebrado?h*.51:punta-.12][piso]
    return [x+d*cos(t),y+d*sin(t),z,t*r,z]
  }
  for(let i=0;i<n;i++) {
    const canto=i%3===0?nogal:quebrado&&cos(i*vuelta/n)>.5?savia:corteza
    for(let j=0;j<4;j++) {
      const m=[canto,canto,savia,quebrado?roble:corte(r)][j]
      const p=(i,k)=>{
        const a=seccion(i,k)
        return j===3?[a[0],a[1],a[2],a[0]-x,a[1]-y]:a
      }
      cara(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),m)
    }
    const punto=i=>{
      const [u,v,w]=seccion(i,4)
      return [u,v,w,u-x,v-y]
    }
    tri([x,y,(quebrado?.42:1)*h],punto(i),punto(i+1),quebrado?nogal:corte(r))
  }
  for(let i=0;i<8;i++){
    const t=.27+i*vuelta/8,d=r*(1.51+.17*sin(4*i))
    const a=[x+r*.63*cos(t),y+r*.63*sin(t),h*.65]
    const b=[x+d*cos(t),y+d*sin(t),r*.19]
    const c=[x+d*1.43*cos(t+.2),y+d*1.43*sin(t+.2),.43]
    palo(a,b,r*.32,r*.21,i%2?savia:corteza,null,7)
    palo(b,c,r*.21,.37,i%2?roble:corteza,corteza,7)
  }
}

function tajo() {
  const pieza=taller(-12,-3,-6)
  const {palo,cara,tabla,mata}=pieza
  cepa(pieza,0,0,5.25,9.1,false)
  // La hoja se ensancha hacia el filo. El ojo rodea el mango inclinado.
  for(const lado of [-1,1]) {
    const y=lado*1.14,j=lado*.24
    cara([-2.7,y,13.7],[1.6,y,13.7],[2.9,j,9.9],[-3.37,j,9.9],hierro)
    cara([-3.37,j,9.9],[2.9,j,9.9],[3.24,0,8.7],[-3.52,0,8.7],acero)
    if(lado>0)cara([1.6,-1.14,13.7],[1.6,1.14,13.7],[2.9,.24,9.9],[2.9,-.24,9.9],acero)
  }
  tabla(-2.93,1.44,0,13.52,2.4,1.8,acero)
  palo([.6,0,13.39],[8.5,0,16.57],1.16,.84,roble,albura,10)
  palo([8.28,0,16.46],[12.9,0,19.3],.86,.88,savia,albura,10)
  palo([10.5,0,17.8],[14.5,0,20.13],.93,1.24,roble,albura,10)
  // Cuñas de leña partida y virutas al pie del tajo.
  for(const [x,y,z] of [[6.8,3.9,1.8],[10.18,3,1.8],[7.9,3.6,4.85]]) {
    palo([x-2,y-5,z],[x+2,y+1,z],1.8,1.8,z>3?albura:roble,corte(1.8),6)
  }
  palo([3.6,6.8,.62],[4.8,3.4,7.6],1.35,1.2,albura,roble,5)
  for(const [x,y] of [[.2,7.7],[-1,6.6],[-6.8,3.6],[11.7,.1]]) {
    palo([x,y,.29],[x+1.46,y+.56,.33],.41,.09,albura,albura,4)
  }
  mata(-6,1,0,2,pasto)
  return pieza
}

function tocon() {
  const pieza=taller(-9,0,-10.2)
  const {mata,palo}=pieza
  cepa(pieza,-1,-1,6.6,13.4,true)
  palo([-5,2,5],[-13.6,4,1.24],1.98,1.21,nogal,corteza)
  palo([-13.6,4,1.24],[-18,4,.28],1.21,.2,corteza,corteza)
  for(const [x,y,z,r] of [[-9,-4,0,5.7],[-12,-1,.6,3.2],[-5,-4,4,4.6],
    [7,-2,1,6.3],[12,.8,0,5.2],[11,1.2,2,4.8],[6,3,0,2.9],[-9,6,0,1.8],[1,9,0,1.6],[10,5,0,2.3]]) {
    mata(x,y,z,r,x>0?fijo(0xf2ef62):pasto)
  }
  return pieza
}

function tronco() {
  const pieza=taller(-38,0,-11)
  const {palo,cara,mata,apoyo}=pieza
  apoyo(-13,0)
  apoyo(11,0)
  // Hueco con bordes rotos y anillos no concéntricos.
  const n=16
  function punto(i,k) {
    const t=i*vuelta/n
    const d=[3.07,1.92,3.04,4.88,5.05,4.47][k]*(1+.034*sin(3*t)+.052*sin(7*t))
    const x=[-12.4,-13,-16,-16.46,-15.5,14.1][k]+.4*cos(t*7)
    return [x,cos(t)*d,(k===5?4.38:5.02)+sin(t)*d,x,t*5]
  }
  for(let i=0;i<n;i++)for(let j=0;j<5;j++) {
    const m=[nogal,nogal,savia,roble,i%3===1?nogal:corteza][j]
    cara(punto(i,j),punto(i,j+1),punto(i+1,j+1),punto(i+1,j),m)
  }
  palo([-12.1,0,5],[13.98,0,5],4.46,4.2,nogal,nogal,14)
  palo([7,0,7],[10.3,.4,17.2],1.76,.64,corteza,corte(1))
  const ramas=[[[9.5,.3,14.5],[6.6,-3.6,20.4]],[[9,.2,12],[13.74,2.6,14.4]],
    [[12.8,2,13.9],[16,2.1,17.1]],[[7.7,-2.35,18.1],[3.5,-3.5,18.7]]]
  for(const [a,b] of ramas) {
    palo(a,b,.72,.24,roble)
    mata(...b,2.73,fijo(0xeae660))
  }
  for(const [x,y,z,r] of [[-9,-1,8,2.75],[-5,.6,8.1,3.24],[.8,1,8.4,2.3],[12,2,7.8,2.24],
    [-15,3.8,.1,2.7],[-9,4,1,3.37],[2.7,5.1,0,4.8],[9,7.4,0,4.45],[13.2,6,0,4.7],[14.7,8,0,4.1]]) {
    mata(x,y,z,r,x>0?fijo(0xe4df4c):pasto)
  }
  for(const [x,y,h] of [[-3,5.6,9.8],[1,6.26,13.7],[4.8,7.1,9.1],[8,6.5,11.5],[11.6,7.4,8]]) {
    palo([x,y,0],[x+.46,y,h],.47,.22,musgo)
    mata(x,y,.1,3.4,pasto)
    for(let i=0;i<7;i++) {
      const u=x+.34+cos(4*i)*.83,v=y+sin(4*i)*.86,w=h-i*.85
      const flor=fijo([0xf0a0cb,0xd468aa,0xa9497a][i%3])
      palo([u,v,w-1.38],[u+.24,v,w+.83],1.04,.41,flor,flor,6)
    }
  }
  return pieza
}

const piezas={carro:carro(1),'carro-este':carro(-1),cerca:cerca(),caballete:caballete(),
  tablas:tablas(),tajo:tajo(),tronco:tronco(),tocon:tocon()}
const modelos={},contactos={}
for(const [nombre,{caras,apoyos}] of Object.entries(piezas)) {
  modelos[nombre]=()=>caras
  contactos[nombre]=apoyos
}
module.exports={modelos,contactos}
