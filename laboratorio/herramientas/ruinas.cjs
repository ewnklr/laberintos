'use strict'

// Planta en píxeles de mapa, Y hacia el sur. Los apoyos indican centros
// de basamentos y el umbral de la torre, antes de proyectar la profundidad.
const contactos={
  columnas:[[-34,5],[-20,-2],[3,-14],[26,-26]],
  dintel:[[-16,-1],[16,-17]],
  torre:[[0,0],[-13,-9],[13,-9]]
}
const {PI,sin,cos,floor,abs,min,max}=Math
const vuelta=2*PI
const frac=x=>x-floor(x)
const ruido=(x,y)=>frac(3245.78*sin(71.23*floor(x)+481.19*floor(y)))
const tono=(c,f=1,b=0)=>[(c>>16)*f,(c>>8&255)*f,(c&255)*f,b]
const liso=(c,f)=>()=>tono(c,f)
const caliza=0xd9ad72, roca=0xa98c6a, marmol=0xeac28f
const musgo=0x819231, grieta=liso(0x423528)

// La variación gruesa recorre la piedra. Las motas más finas rompen el
// reflejo en los cantos y las juntas acumulan pátina cerca del suelo.
function cantera(color,tinte=1) {
  return (u,v,z)=>{
    const n=ruido(u*1.5,v*1.5), veta=ruido(.39*u,.53*v)
    const k=tinte*(.708+.20*veta+.18*n)*(n<.035?.64:1)
    if(z<5 && veta+.36*n>.82+.055*z)return tono(musgo,k*.8)
    return tono(color,k,12*n)
  }
}
const moldura=cantera(marmol),umbral=cantera(0xcda46a)

function taller(semilla) {
  const caras=[]
  const azar=()=>((semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296)
  const elegir=lista=>lista[floor(azar()*lista.length)]
  function tri(a,b,c,material){
    caras.push({vertices:[a,b,c],material})
  }
  function cara(a,b,c,d,m){
    tri(a,b,c,m)
    tri(a,c,d,m)
  }
  // Secciones consecutivas de perímetro cerrado. El último índice
  // comparte la costura geométrica con el primero pero conserva su UV.
  function unir(a,b,m) {
    for(let i=1;i<a.length;i++)cara(a[i-1],a[i],b[i],b[i-1],m)
  }
  function tapa(borde,x,y,z,m){
    const p=([a,b,h])=>[a,b,h,a,b]
    for(let i=1;i<borde.length;i++)tri(p([x,y,z]),p(borde[i-1]),p(borde[i]),m)
  }
  // Los sillares y las basas tienen esquinas golpeadas y un bisel
  // superior. El eje U de cada cara sigue el contorno tallado.
  function losa(x,y,z,w,d,h,giro=0,m=cantera(caliza),bisel=.54,superficie=m) {
    const c=cos(giro),s=sin(giro),a=w/2,b=d/2
    const filo=min(bisel,a*.35,b*.35,h*.44),f=filo*1.43
    const esquinas=[[-a+f,b],[a-f,b],[a,b-f],[a,-b+f],[a-f,-b],[-a+f,-b],[-a,-b+f],[-a,b-f],[-a+f,b]]
    const capa=(t,k)=>esquinas.map(([p,q],i)=>{
      const u=p*(1-k/a),v=q*(1-k/b)
      return [x+u*c-v*s,y+u*s+v*c,z+t,i%4<2?p:q,t]
    })
    const base=capa(0,0),hombro=capa(h-filo,0),tope=capa(h,filo)
    unir(base,hombro,m)
    unir(hombro,tope,superficie)
    tapa(tope,x,y,z+h,superficie)
    tapa(base,x,y,z,m)
  }
  function torno(x,y,perfil,m) {
    let borde
    for(const [z,r] of perfil) {
      const aro=Array.from({length:25},(_,i)=>[x+r*cos(i*PI/12),y+r*sin(i*PI/12),z,i*1.6,z])
      if(borde)unir(borde,aro,m)
      else tapa(aro,x,y,z,m)
      borde=aro
    }
    tapa(borde,x,y,borde[0][2],m)
  }
  // Un núcleo de roca quebrado por planos irregulares. Se usa también
  // para los pequeños terrones de musgo y la mata bajo las hojas.
  function canto(x,y,z,r,d,h,m=cantera(elegir([roca,caliza,0x94837a]))) {
    const puntos=[]
    const giro=azar(),n=7
    for(let i=0;i<n;i++) {
      const a=giro+i*vuelta/n,k=.79+.31*azar()
      puntos.push([k*r*cos(a),k*d*sin(a),azar()])
    }
    puntos.push(puntos[0])
    const capa=(t,s)=>puntos.map(([u,v,k])=>[x+u*s,y+v*s,z+h*t*(.68+.32*k),u,v+t*h])
    const base=capa(0,1),medio=capa(.61,.91),alto=capa(1,.56)
    unir(base,medio,m)
    unir(medio,alto,m)
    tapa(alto,x,y,z+h,m)
    tapa(base,x,y,z,m)
  }
  function hojas(x,y,z,r,n,clara=false) {
    const colores=clara?[0xa1ae37,0x849229,0xbeba38,0x718326]:[0x58702d,0x8b9b34,0x3d5728,0x6b8328]
    for(let i=0;i<n;i++) {
      const a=azar()*vuelta,l=r*(.55+.65*azar()),c=l*cos(a),s=l*sin(a)
      const h=r*(azar()*.95-.17),m=liso(elegir(colores))
      const inicio=[x,y,z,0,0],punta=[x+c,y+s,max(0,z+h),1,0]
      for(const k of [-.34,.34])tri(inicio,punta,[x+c*.52-s*k,y+s*.52+c*k,z+h*.5+l*.19,.5,k],m)
    }
  }
  function mata(x,y,z,r,h,flor=0,tamano=1.6) {
    canto(x,y,z,r*.94,r*.89,h*.83,cantera(0x364525))
    for(let i=0;i<r*2.6;i++){
      const a=azar()*vuelta,k=azar()**.55
      const u=x+cos(a)*r*k,v=y+sin(a)*r*k,t=z+h*(.9-.52*k*k)
      hojas(u,v,t,min(2.7,r*.56),7,i%3===0)
    }
    if(!flor)return
    for(let i=0;i<r*.76;i++){
      const a=i*2.4,k=.73*azar()**.5
      const u=x+cos(a)*r*k,v=y+sin(a)*r*k,t=z+h*(1.03-.45*k*k)
      const radio=tamano*(.78+.42*azar())
      const raiz=t-h*.27
      cara([u-.22,v,raiz,0,0],[u+.22,v,raiz,1,0],[u+.15,v,t,1,1],[u-.15,v,t,0,1],liso(0x758326))
      const p=(a,l)=>[u+radio*cos(a)*l,v+.77*radio*sin(a)*l,t-.64*radio*sin(a)*l,a,l]
      for(let j=0;j<5;j++) {
        const b=j*vuelta/5
        cara(p(b,0),p(b-.64,.53),p(b,1),p(b+.64,.53),liso(flor,1.12))
      }
      const polen=a=>[u+radio*.34*cos(a),v+radio*.3*sin(a)+.17,t+.18,a,0]
      tri(polen(0),polen(2),polen(4),liso(0xffca3f,1.16))
    }
  }
  function derrumbe(grupos) {
    for(const [x,y,r,h] of grupos){
      canto(x,y,0,r,r*.86,h)
      for(let i=0;i<5;i++){
        const a=azar()*vuelta,k=r*(.2+azar()*.34)
        const u=x+r*cos(a),v=y+r*.91*sin(a)
        if(i%3===0)hojas(u,v,.48,k,9,true)
        else canto(u,v,0,k,k,k*(.48+azar()))
      }
    }
  }
  return {caras,tri,cara,unir,tapa,losa,torno,canto,hojas,mata,derrumbe,azar,elegir}
}

function columnas(){
  const {caras,azar,unir,tapa,torno,losa,mata,derrumbe,canto,hojas}=taller(831)
  const perfil=[[5.3,5.9],[5.9,6.47],[6.8,6.49],[7.5,5.22],[8,5.17],[8.4,5.92],[9,5.93],[9.6,5.3]]
  for(const [i,[x,y]] of contactos.columnas.entries()){
    const z=[23,31,32,38][i],radio=[4.54,5.44,5.42,5.6][i]
    const color=[0xb29b79,0xc3a77c,0xd6b886,0xe8c793][i]
    const m=cantera(color,.93+.09*azar())
    losa(x,y,0,15.5,15.5,4,-.42,cantera(roca,.83),.87)
    losa(x,y,3.8,13,13,1.8,-.42,m)
    torno(x,y,perfil,m)
    // Dieciséis estrías continúan hasta el corte oblicuo. La última
    // sección tiene retrocesos de distinta profundidad en cada arista.
    const rotura=Array.from({length:16},()=>azar())
    const aro=(alto,fractura)=>Array.from({length:33},(_,j)=>{
      const a=j*PI/16,q=rotura[floor(j/2)%16]
      const r=radio+(j%2?-.28:.19)-fractura*q*1.09
      const h=alto+fractura*(sin(a+i*2)*2.44+q*2-1)
      return [x+r*cos(a),y+r*sin(a),h,j,h]
    })
    const base=aro(9.1,0),fuste=aro(z-4,.41),corte=aro(z,1)
    const estria=(u,v)=>{
      const k=frac(u*.5)
      const t=k>.34&&k<.64?.78:1
      const falla=i===3 && abs(v-28+1.8*sin(.54*u))<.57
      return tono(color,t*(falla?.31:.81+.28*ruido(u,v*.63)))
    }
    unir(base,fuste,estria)
    unir(fuste,corte,m)
    tapa(corte,x,y,z-.29,cantera(color,1.08))
  }
  derrumbe([[-41,8,3.64,3],[-28,10,3,2],[-14,5,4,5],[-6,7,5,3],[8,-2,4.9,3.8],[17,-12,6,6],[32,-18,5.8,5]])
  mata(-31,8,0,4.6,3.9)
  mata(-14,3,0,3.6,6.4)
  mata(-9,-7,0,8,13,0xfa5392,2.19)
  mata(14,-19,0,7.3,13,0xfa5392,2.19)
  mata(-1,0,0,6.7,10,0xfa5392,2.19)
  for(const [x,y,r] of [[-29,13,2.8],[-21,9,3.2],[3,5,3],[13,-2,2],[37,-20,3.5]]){
    canto(x,y,0,r,r*.94,r*.8)
    hojas(x-r,y-1,.53,r*.8,12,true)
  }
  return caras
}

// La trama del relieve alterna dos cintas labradas en cada cruce. Se asigna
// en coordenadas de cada cara del pilar, sin depender de la cámara.
function talla(u,v,z){
  const a=v*.83,b=2.38*sin(a)
  const cinta=min(abs(u-b),abs(u+b))
  const filete=abs(abs(u)-3.66)
  let k=.61
  if(cinta<.74)k=1.06-.34*cinta
  if(cinta<.27 && abs(b)>.4)k=.78
  if(filete<.38||abs(u)>4.57)k=1.13
  if(abs(filete-.56)<.2)k=.49
  return tono(caliza,k*(.84+.31*ruido(2*u,z)),6)
}
function dintel(){
  const {caras,azar,tri,cara,losa,mata,derrumbe,hojas,canto}=taller(367)
  const giro=-Math.atan(.5),c=cos(giro),s=sin(giro)
  for(const [x,y] of contactos.dintel){
    const base=(z,w,h,m,b)=>losa(x,y,z,w,w,h,giro,m,b)
    base(0,16,5,cantera(roca,.81),1)
    base(4.8,13.7,2.3,moldura)
    base(7,11.9,1.6,cantera(caliza))
    base(8.4,10.65,23,talla,.39)
    base(31.1,11.2,1.02,moldura)
    // El capitel se abre en cuatro caras con pétalos en relieve.
    const p=(a,b,z)=>[x+a*c-b*s,y+a*s+b*c,z,a,z]
    for(const k of [-1,1]){
      const labra=(u,v)=>{
        const t=abs(u)/(v-30)
        return tono(marmol,.65+sin(t*11)*.39+.18*ruido(u*2,v))
      }
      cara(p(-5,k*5,32),p(5,k*5,32),p(7,k*7,37.5),p(-7,k*7,37.5),labra)
      cara(p(k*5,-5,32),p(k*5,5,32),p(k*7,7,37.5),p(k*7,-7,37.5),cantera(caliza))
    }
    base(37.3,14.9,1.5,cantera(caliza))
    base(38.7,15.2,1.62,moldura)
  }
  // Dintel partido. Las dos dovelas se encuentran en una junta oblicua
  // que atraviesa el frente, la coronación y la cara posterior.
  const p=(x,y,z)=>[x*c-y*s,x*s+y*c-9,z,x,y*.94+.35*z]
  const bloque=(u,v,a,b)=>{
    const contorno=(x,t)=>[p(x,5.6,40.15),p(x,6.13,41.48),p(t,5.96,47.2),
      p(t-.49,4.8,48.67),p(t,-4.9,48.62),p(t,-6,47.52),p(x,-6,40.15)]
    const m=cantera(v<0?0xa58a63:0xd1aa75),borde=cantera(v<0?0xbaa07d:0xe1bc82)
    const A=contorno(u,a),B=contorno(v,b)
    // Varios planos de fractura se alternan en el borde expuesto.
    let previa=A
    for(let j=1;j<=6;j++){
      const x=u+(v-u)*j/6,t=a+(b-a)*j/6
      const k=1.27*sin(x*5)
      const actual=j===6?B:[p(x,5.2+k*.36,40.15),p(x+.42,6.1,41.5+k*.82),
        p(t,5.84,46.7+k),p(t-.77,4.21+k*.54,48.32-k*.42),p(t,-4.84,48.39),
        p(t,-6.2,47),p(x,-6,40.15)]
      for(let i=0;i<7;i++){
        const l=(i+1)%7
        cara(previa[i],actual[i],actual[l],previa[l],i===2?borde:m)
      }
      previa=actual
    }
    for(const extremo of [A,B])for(let i=2;i<7;i++) {
      tri(extremo[0],extremo[i-1],extremo[i],m)
    }
  }
  bloque(-25,-2.15,-24,2.55)
  bloque(-1.04,25.2,3.64,23.9)
  for(const [x,y,r] of [[-19,2,6.12],[-12,4,4.63],[-6,-2,4],[14,-3,3]]) {
    const u=x*c-y*s,v=x*s+y*c-9
    canto(u,v,48.2,r,r*.84,1.85,cantera(musgo))
    for(let i=0;i<6;i++)hojas(u+(azar()-.5)*r*2,v+(azar()-.5)*r,49,1.85,5,true)
  }
  for(let i=0;i<16;i++)hojas(-18+sin(i*.72),6-i*.19,47-i,3.06,7,true)
  derrumbe([[-33,1,5,4],[-22,7,6.9,8.7],[-10,10,4,3],[-2,2,5.4,3.8],[4,-17,7,10],[11,-1,5,3],[23,-6,6,5],[32,-12,4,3]])
  mata(-30,-5,0,8.49,15,0x9e57e4)
  mata(-27,-13,0,6.65,18,0xffc51d)
  mata(-7,5,0,4.39,6,0xb865e3)
  mata(-4,-9,0,4.54,9,0xffeac8)
  mata(26,-21,0,6.55,13,0x9962d6)
  mata(31,-14,0,7.52,11,0xffbc13)
  for(const [x,y,r] of [[-37,3,2.6],[-26,10,3.3],[3,8,4],[15,-1,4.4],[28,-2,3.69]]){
    canto(x,y,0,r,r*.88,r*.95)
    hojas(x-r,y-1,.46,r*.8,10,true)
  }
  // El esbelto pórtico comparte vértices entre aristas contiguas.
  for(const vertice of new Set(caras.flatMap(c=>c.vertices)))vertice[2]*=1.11
  return caras
}

function torre(){
  const {caras,azar,cara,unir,losa,hojas,mata,derrumbe,canto,elegir}=taller(914)
  const centro=-15
  const piedra=()=>cantera(elegir([0xad956e,0xd8b57e,0xc1a37f,0xd1b189]),.9+.18*azar())
  const polar=(a,r,z)=>[r*sin(a),centro+r*cos(a),z,16*a,z]
  // Sillares anulares. La segunda sección asoma sobre la junta y deja
  // un canto claro en la cara superior. Cada pieza vuelve hacia el patio.
  function sillar(a,b,z,h,r,d,m){
    const aro=(t,k)=>{
      const A=a+k*.036,B=b-k*.036
      return [polar(A,r-k,t),polar(B,r-k,t),polar(B,d+k,t),polar(A,d+k,t),polar(A,r-k,t)]
    }
    const base=aro(z,.19),pie=aro(z+.24,0),frente=aro(z+h-.36,0),alto=aro(z+h,.35)
    unir(base,pie,m)
    unir(pie,frente,m)
    unir(frente,alto,m)
    cara(alto[0],alto[1],alto[2],alto[3],m)
    cara(base[0],base[1],base[2],base[3],m)
  }
  const filas=13
  for(let i=0;i<filas;i++){
    const z=i*3.6,r=15.8+max(0,23-z)*.066+(i===6?.68:0)
    const vano=i<5?5.3:i>=8&&i<11?2.31:0
    const inicio=Math.asin(vano/r)
    const n=18+i%2
    const paso=(vuelta-2*inicio)/n
    const borde=j=>inicio+paso*(j+(i%2 && (!vano||j!==0&&j!==n) ? .43 : 0))
    for(let j=0;j<n;j++){
      const a=borde(j),b=borde(j+1)
      sillar(a,b,z,3.62,r+azar()*.52,10.7,piedra())
      // El mortero queda detrás del bisel exterior.
      cara(polar(a,r-1,z),polar(b,r-1,z),polar(b,r-1,z+3.6),polar(a,r-1,z+3.6),grieta)
    }
  }
  const altura=filas*3.6
  for(let i=0;i<8;i++){
    const a=i*vuelta/8+.04
    for(let j=0;j<2;j++)sillar(a-.22,a+.22,altura+3.1*j,3.14,16.48,10.73,piedra())
    if(i===5||i===1)hojas(14*sin(a),centro+14*cos(a),altura+6.1,2.48,7,true)
  }
  // Dovelas salientes alrededor de los vanos. Los intradoses vuelven
  // hasta el hueco en sombra varios píxeles detrás de la fachada.
  function arco(z,h,r,g,frente,n){
    const ancho=r+g
    const m=cantera(marmol,1.19)
    losa(0,frente-8,z,2*r+.4,1,h+r,0,grieta)
    const punto=(a,d,y)=>[d*cos(a),y,z+h+d*sin(a),d*cos(a),z+h+d*sin(a)]
    for(let i=0;i<n;i++){
      const a=i*PI/n+.009,b=(i+1)*PI/n-.009
      const y=frente+azar()*.48,clave=i===floor(n*.5)
      const d=ancho+(clave?.82:0),s=clave?m:cantera(elegir([caliza,marmol]),1.02+.12*azar())
      const tramo=t=>[punto(a,r,t),punto(b,r,t),punto(b,d,t),punto(a,d,t),punto(a,r,t)]
      const A=tramo(y),B=tramo(frente-7.72)
      cara(A[0],A[1],A[2],A[3],s)
      unir(A,B,s)
    }
    const alto=h/Math.ceil(h/3.72)
    for(const lado of [-1,1])for(let i=0;i<Math.ceil(h/3.72);i++){
      losa(lado*(r+g/2),frente-3.68,z+i*alto,g,8,alto,0,i%2?m:piedra(),.38)
    }
  }
  arco(0,12.8,5.21,3.17,3.72,9)
  arco(28.8,8.4,2.31,1.92,2.36,7)
  losa(0,1.69,27.92,7.14,3.76,1.17,0,moldura)
  for(let i=0;i<5;i++) {
    const w=9+i*.73
    losa(0,i*3.27-2,0,w,3.4,1.24-i*.19,.03*i,umbral,.2)
  }
  derrumbe([[-33,-8,5,6],[-21,-8,8,12],[-15,3,5,4],[-10,9,4,3],[16,3,5,4],[23,-4,7,10],[32,-9,4,4]])
  losa(-20,-10,0,9,9,13,.36,piedra(),1.38)
  losa(-21,-9,12.1,7,7,4,.33,piedra(),1.14)
  mata(-33,-18,0,9,16,0xb74821,1.17)
  mata(-22,-25,0,7,19,0xb75c25,1.08)
  mata(29,-19,0,9.5,16,0xc64827,1.18)
  mata(19,-25,0,7,19,0xbd411e,1.08)
  for(const [x,y] of [[-29,1],[-20,7],[-12,12],[15,11],[26,3],[33,-6]]) {
    mata(x,y,0,5.8,5,elegir([0xe9b625,0xe2cfa2,0xecbd45]),1.1)
  }
  for(const [x,y] of [[-9,16],[-4,16],[6,15],[8,11]])canto(x,y,0,1.8,1.48,.92)
  // Enredaderas pegadas a la curvatura de la pared.
  for(const [a,z,h] of [[.57,2,43],[-1.53,23,26],[1.26,25,22],[-.56,1,12]]){
    for(let j=0;j<h;j++){
      const angulo=a+.12*sin(j*.26)+azar()*.11
      const [x,y]=polar(angulo,16.13+max(0,23-z-j)*.067,z+j)
      hojas(x,y,z+j,1.95+azar()*1.48,7,j%4===0)
    }
  }
  for(const [x,y,r] of [[-35,0,3.63],[-19,13,3.2],[-10,20,2.1],[18,13,3.24],[33,2,3.62]]){
    canto(x,y,0,r,r,r*.77)
    hojas(x-r,y-1,.53,r*.8,12,true)
  }
  return caras
}

module.exports={modelos:{columnas,dintel,torre},contactos}
