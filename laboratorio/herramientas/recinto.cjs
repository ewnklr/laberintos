'use strict'

const {floor,sin,cos,PI,max,hypot,abs,round}=Math
const vuelta=2*PI
const frac=x=>x-floor(x)
const rgb=c=>[c>>16,c>>8&255,c&255]
const tono=(c,a=1,b=0)=>[c[0]*a,c[1]*a,c[2]*a,b]
const fijo=(c,a,b)=>{const t=tono(rgb(c),a,b);return ()=>t}
function grano(i,j) {
  let n=Math.imul(i,0x45d9f3b)^Math.imul(j,0x4192233)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
const caliza=rgb(0xe8c99d),cantera=rgb(0xc39e74)
const oro=fijo(0xffb127,1.08,135), hueco=fijo(0x23151a)
const madero=fijo(0xa8602c), borde=fijo(0x673922), crema=fijo(0xffdaa1)
function piedras(base=caliza,ancho=5.4,alto=2.9) {
  return (u,v)=>{
    const fila=floor(v/alto), x=u/ancho+(fila%2)*.52, a=frac(x), b=frac(v/alto)
    const azar=grano(floor(x),fila)
    const poro=grano(floor(u*2),floor(v*2))
    let k=.84+azar*.27+(poro-.5)*.21
    if(a<.057||b<.124)k*=.52
    else if(a>.89||b>.77)k*=1.22
    if(poro<.028)k*=.59
    return tono(base,k)
  }
}
const sillares=piedras(), suelo=piedras(cantera,5,4), adarve=piedras(rgb(0xffdeb3),4,2.7)
function arco(u,z,ancho,alto) {
  return hypot(u,max(0,z-alto+ancho))<ancho && z>=0
}
function saetera(u,z,base) {
  const m=abs(u)
  if(arco(m,z,1.27,5.7))return [27,13,14]
  if(arco(m,z,1.92,6.6))return u<0?[176,123,75]:[89,57,43]
  if(m<2.5&&z>-.87&&z<0)return [255,227,180]
  if(m<2.5&&z>-1.42&&z<-.8)return [103,61,36]
  return base
}
function tejas(azul) {
  const fondo=rgb(azul?0x0c3e8c:0xb94e22)
  return (u,v)=>{
    const fila=floor(v/2.34)
    const x=u/3.4+.5*(fila%2),a=frac(x),b=frac(v/2.34)
    const azar=grano(floor(x),fila)
    let k=.89+azar*.34
    if (a<.12||b<.18) k*=.52
    else if (a>.78||b<.38)k*=1.41
    if(azul)return [fondo[0]*k,fondo[1]*k,fondo[2]*k,53]
    return [fondo[0]*k,fondo[1]*k+azar*20,fondo[2]*k,18]
  }
}
const pizarra=tejas(true), barro=tejas(false)
const tela=(u,v)=>{
  if (u<.08||u>.93||v<.045||v>.945)return [255,184,31]
  const x=u-.52,y=(v-.54)*1.45
  if(hypot(x,y)<.18+.10*cos(6*Math.atan2(y,x)))return [255,210,41]
  return tono([11,58,170],.90+.2*sin(8*u))
}

// Ejes de la planta local. X sigue la fachada, Y se interna en el patio,
// Z mide altura. El primer escalón arranca en (0,0,0) y sale al sudeste.
function modelo({mixta=false}={}) {
  const giro=(mixta?44:38)*PI/180
  const caras=[]
  let seed=144063
  const azar=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  let escalera=false
  const vertice=([x,y,z,u=0,v=0])=>{
    // La planta de la ilustración E tiene una escalera más larga. El tramo
    // entre el camino y la puerta termina en y=14, sin desplazar el apoyo.
    if(mixta)y+=escalera ? Math.min(14,Math.max(y,0))*.72 : 14*.72
    return [x*cos(giro)-y*sin(giro),-x*sin(giro)-y*cos(giro),z,u,v]
  }
  function triangulo(a,b,c,material) {
    caras.push({vertices:[a,b,c].map(vertice),material})
  }
  function cara(a,b,c,d,m) {
    triangulo(a,b,c,m); triangulo(a,c,d,m)
  }
  function bloque(x,y,z,X,Y,Z,m=sillares,tapa=m) {
    // Las juntas se continúan entre tramos adyacentes de muro.
    for (const v of [y,Y])cara([x,v,z,x,z],[X,v,z,X,z],[X,v,Z,X,Z],[x,v,Z,x,Z],m)
    for (const u of [x,X])cara([u,y,z,y,z],[u,Y,z,Y,z],[u,Y,Z,Y,Z],[u,y,Z,y,Z],m)
    for(const h of [z,Z])cara([x,y,h,x,y],[X,y,h,X,y],[X,Y,h,X,Y],[x,Y,h,x,Y],tapa)
  }
  function tambor(x,y,z,Z,r,R,m,n=32) {
    const p=(i,h,d)=>[x+d*sin(vuelta*i/n),y-d*cos(vuelta*i/n),h,vuelta*r*i/n,h]
    for(let i=0;i<n;i++){
      // En los polos sólo hay un triángulo por segmento. Omitir la
      // cara de ancho nulo y su normal indefinida antes de proyectar.
      if(r>0)triangulo(p(i,z,r),p(i+1,z,r),p(i+1,Z,R),m)
      if(R>0){
        triangulo(p(i,z,r),p(i+1,Z,R),p(i,Z,R),m)
        triangulo([x,y,Z],p(i,Z,R),p(i+1,Z,R),m)
      }
    }
  }
  function esfera(x,y,z,r,m,n=10) {
    for(let i=0;i<5;i++){
      const a=PI*i/5, b=PI*(i+1)/5
      tambor(x,y,z-r*cos(a),z-r*cos(b),r*sin(a),i===4?0:r*sin(b),m,n)
    }
  }
  function pendon(x,y,z,tam) {
    tambor(x,y,z,z+tam,.58,.49,oro,8)
    esfera(x,y,z+tam+.28,1.32,oro)
    const p=(u,v)=>[x+tam*1.44*u,y-.87*sin(8*u)-u*5,
      z+tam-1.6-.88*sin(7*u)-tam*.58*v*(1-.55*u),u,v]
    for(let i=0;i<14;i++) {
      const u=i/14, v=(i+1)/14
      cara(p(u,0),p(v,0),p(v,1),p(u,1),tela)
    }
  }
  function torre(x,y,r,h,pico,bandera=0) {
    tambor(x,y,0,7,r+1.78,r+.3,piedras(cantera,5.2,2.7))
    tambor(x,y,7,8,r+.84,r+.84,adarve)
    const marcas=round(r*.74)
    const huecos=(u,z)=>{
      const local=frac(u*marcas/(vuelta*r)+.5)-.5
      const a=saetera(local*vuelta*r/marcas,z-h+14,sillares(u,z))
      if (h<50&&z>h-25&&z<h-22)return tono(caliza,.78+.12*(z-h+25))
      return saetera((frac(local+.5+.25)-.5)*vuelta*r/marcas,z-h+29,a)
    }
    tambor(x,y,7.8,h-3,r,r,huecos,48)
    tambor(x,y,h-5,h-2,r,r+1.74,sillares)
    for(let j=0;j<14;j++){
      const t=j*vuelta/14, p=(a,d,z)=>[x+sin(a)*d,y-cos(a)*d,z,a*r,z]
      const a=t-.094,b=t+.094
      cara(p(a,r,h-7),p(b,r,h-7),p(b,r+2,h-2),p(a,r+2,h-2),adarve)
    }
    tambor(x,y,h-2.89,h-1.53,r+2.1,r+2.1,borde)
    tambor(x,y,h-16.2,h-15,r+.65,r+.65,adarve)
    tambor(x,y,h-1.7,h-.64,r+2.32,r+2.42,adarve)
    tambor(x,y,h-.64,h+1,r+1.63,r+1.63,(u,z)=>{
      const v=frac(u*13/(vuelta*(r+1.63)))
      return v<.44?[48,29,27]:sillares(u,z)
    })
    tambor(x,y,h+.9,h+2.05,r+2.55,r+2.55,hueco)
    tambor(x,y,h+2,h+3,r+2.86,r+2.6,fijo(0x104c99,1.1,38))
    const bordeTecho=r+2.64
    let bajo=bordeTecho
    for (let j=0;j<10;j++) {
      const t=(j+1)/10, alto=.52+(bordeTecho-.52)*(1-t)**1.27
      tambor(x,y,h+3+pico*j/10,h+3+pico*t,bajo,alto,pizarra,48)
      bajo=alto
    }
    const z=h+3+pico
    tambor(x,y,z-2,z+.6,1.31,.47,oro,12)
    esfera(x,y,z+.1,1.12,oro)
    if (bandera)pendon(x,y,z+.73,bandera)
  }
  function lienzo(x,y,largo,h,vertical=false) {
    const caja=(a,b,z,d,e,t,m,tapa)=>vertical?
      bloque(x+b,y+a,z,x+e,y+d,t,m,tapa):bloque(x+a,y+b,z,x+d,y+e,t,m,tapa)
    caja(0,-.9,0,largo,6,6,piedras(cantera))
    caja(0,0,5,largo,6,h-1,sillares)
    caja(0,-.7,5.7,largo,6,7,adarve)
    caja(0,-.59,h-3,largo,6,h-2,borde)
    caja(0,-1,h-2,largo,6,h,adarve)
    const n=round(largo/7.3),paso=largo/n
    for(let i=0;i<n;i++) {
      const a=paso*i
      caja(a,-.66,h,a+paso*.56,2.8,h+4.1,sillares,crema)
      if(i%3===1)caja(a,-1.4,0,a+3.1,2,h-2,adarve)
    }
  }
  function puerta() {
    const y=14
    // Cada dovela prolonga el vano hacia el patio. Las hojas de roble
    // quedan retiradas de la cara del portal y reciben la sombra del arco.
    for(const lado of [-1,1]){
      const x=lado<0?-15:8
      bloque(x,y,0,x+7,29,33,sillares)
      bloque(x-.4,y-1,0,x+7.4,20,6,adarve)
      bloque(x-1,y-1,14,x+8,19,16,adarve)
    }
    const punto=(a,r,d)=>[r*cos(a),d,16+r*sin(a),r*cos(a),16+r*sin(a)]
    for(let i=0;i<17;i++) {
      const a=PI*i/17,b=PI*(i+1)/17
      const k=i===8?12.8:11.8
      const color=fijo([0xce9558,0x97663b,0xe1b77d,0xdaa065][i%4])
      cara(punto(a,8,y-1),punto(b,8,y-1),punto(b,k,y-1),punto(a,k,y-1),color)
      cara(punto(a,7.5,y-1.08),punto(b,7.5,y-1.08),punto(b,8.6,y-1.08),punto(a,8.6,y-1.08),borde)
      cara(punto(a,8,y-1),punto(b,8,y-1),punto(b,8,26),punto(a,8,26),borde)
      cara(punto(a,8,y),punto(b,8,y),[8*cos(b),y,33,8*cos(b),33],[8*cos(a),y,33,8*cos(a),33],sillares)
    }
    bloque(-8,19,0,8,25,26,(u,v)=>{
      if (v>21||abs(u)>7)return [31,19,24]
      if (abs(u)<.65||frac(u/2)<.13)return [39,19,16]
      if(abs(v-10)<.65||abs(v-16)<.62)return [39,26,24]
      return [108,49,23]
    })
    bloque(-15.8,y-1,30,15.8,30,31,borde)
    bloque(-16,y-1.7,31,16,30,33,adarve)
    for(let i=-2;i<=2;i++) bloque(i*6-1.95,y-1.5,33,i*6+1.95,y+2,37.1,sillares,crema)
    // La primera losa cruza el eje local del camino. El píxel del apoyo
    // mantiene cobertura aunque la coordenada se redondee hacia el sur.
    escalera=true
    bloque(-10.6,-3,0,10.6,.1,.78,canteria,adarve)
    // Escalones y pretiles laterales.
    for(let i=0;i<7;i++) {
      const z=i+1
      bloque(-9.2,i*2,0,9.2,i*2+2.1,z,canteria,adarve)
      bloque(-9.3,i*2,z-.87,9.3,i*2+.68,z-.41,borde)
      bloque(-9.3,i*2,z-.38,9.3,i*2+.68,z,crema)
      for(const x of [-11.2,9.2])bloque(x,i*2,0,x+2.1,i*2+2,z+2.18,sillares,crema)
    }
    escalera=false
    bloque(-8,14,0,8,19,7,suelo,crema)
    for(const x of [-10.6,10.6]) {
      bloque(x-.6,12.7,5,x+.6,14.1,16.2,adarve)
      bloque(x-.8,11.4,9,x+.8,14,13.2,borde)
      esfera(x,11.1,13.1,1.21,fijo(0xffb524,1.3,110))
    }
    escalera=true
    for(const x of [-10.2,10.2])bloque(x-1.46,0,0,x+1.46,2.7,4,sillares,crema)
    escalera=false
  }
  const canteria=piedras(cantera,4.8,3)
  function estandarte(x,y,h) {
    const p=(u,v)=>[x+10*(u-.5),y-.92*sin(v*PI)-.43*sin(10*u),h-v*(14+3*(1-abs(2*u-1))),u,v]
    for(let j=0;j<3;j++)for(let i=0;i<12;i++) {
      const a=i/12,b=(i+1)/12,v=j/3,w=(j+1)/3
      cara(p(a,v),p(b,v),p(b,w),p(a,w),tela)
    }
    bloque(x-6,y-.42,h,x+6,y+.42,h+.83,oro)
  }
  function casa(x,y,z,a,f,h,techo) {
    const alto=z+h
    const revoque=(u,v)=>{
      const j=frac((u-x)/7)
      if(j<.09||frac((v-z)/9)<.1)return [104,54,30]
      if(j>.37&&j<.71&&frac((v-z)/9)>.26&&frac((v-z)/9)<.77)return [53,31,31]
      return [242,191,136]
    }
    bloque(x-a,y,z,x+a,y+f,alto,revoque)
    bloque(x-a-.55,y-.6,alto-1,x+a+.55,y+f+.6,alto+.54,borde)
    const A=a+1.62
    for(const v of [y,y+f]) {
      triangulo([x-a,v,alto],[x+a,v,alto],[x,v,alto+techo],crema)
      bloque(x-.59,v-.42,alto,x+.59,v+.42,alto+techo,madero)
      bloque(x-1.72,v-.64,alto+.71,x+1.72,v+.64,alto+3.8,hueco)
    }
    for(const i of [-1,1]){
      const pos=(u,v,t=0)=>[x+i*A*v,y+u,alto+techo*(1-v)+t,u,v*h*.78]
      cara(pos(-1.65,0),pos(f+1,0),pos(f+1,1),pos(-1.65,1),barro)
      cara(pos(-1.65,0),pos(-1.65,1),pos(-1.65,1,-1),pos(-1.65,0,-1),borde)
      cara(pos(-1.65,1),pos(f+1,1),pos(f+1,1,-1),pos(-1.65,1,-1),borde)
    }
    bloque(x-.76,y-1.78,alto+techo-1,x+.76,y+f+1,alto+techo+.78,fijo(0xd07139))
    bloque(x-6,y+f*.64,alto,x-2.55,y+f*.64+3.15,alto+techo+2,sillares)
    bloque(x-6.42,y+f*.64-.36,alto+techo+1.8,x-2.26,y+f*.64+3.44,alto+techo+3,borde)
  }
  function mata(x,y,z,r) {
    const colores=[0x76822d,0xb4ac1f,0x5c8219,0x345323,0xcead19,0x8f9512,0x697b19]
    esfera(x,y,z+1,r*.84,fijo(0x314421),8)
    for(let i=0;i<(mixta?70:26);i++){
      const a=vuelta*azar(), v=r*azar(), h=(1-v/r)*r
      const tono=azar()<.13?0xf03f70:colores[floor(azar()*colores.length)]
      esfera(x+v*cos(a),y+v*sin(a)*.79,z+1+h*.74+azar()*1.5,r*(mixta ? .07+azar()*.18 : .13+azar()*.32),fijo(tono),6)
    }
  }
  // Recinto bajo y torre de homenaje en la segunda línea.
  bloque(-78,19,0,40,90,10,canteria,suelo)
  lienzo(-78,19,66,26)
  lienzo(12,19,28,26)
  lienzo(-78,19,71,26,true)
  lienzo(34,19,71,26,true)
  lienzo(-78,84,116,28)
  puerta()
  estandarte(-22,17.2,23.4)
  estandarte(24,17.2,23.4)
  if(mixta){
    // Tres torreones idénticos y una torre de homenaje. En el cuarto
    // ángulo del recinto de E hay viviendas, sin otro chapitel.
    for(const [x,y] of [[-78,19],[-78,90],[40,19]]){
      torre(x,y,8.7,40,19,x===40 ? 13.8 : 0)
    }
    torre(-11,59,12.4,62,29,16.2)
    casa(17,69,10,12,13,19,12)
  }else{
    torre(-78,19,10.6,37,17.5)
    torre(-78,90,10.5,39,16)
    torre(40,19,10.8,44,22.5,13.8)
    torre(40,90,8.6,30,13)
    torre(-17,67,13.7,62,30,16.2)
  }
  casa(-54,70,10,12,17,25,14)
  casa(-62,42,10,10,15,21,12)
  casa(-35,36,10,10,17,19,12)
  casa(18,50,10,9,16,23,12)
  for (const [x,y,z,r] of [
    [-73,69,22,9],[-51,36,27,7],[-49,53,28,9],[-16,40,24,7],
    [-91,23,0,4.7],[-89,33,0,6],[-84,55,0,4.6],[-84,68,0,5.3],
    [-88,77,0,5.7],[-89,90,0,4.6],[-79,8,0,5.5],[-71,10,0,4.3],
    [-61,14,0,4.9],[-55,15,0,3.9],[-48,14,0,4.7],[-44,15,3,4.7],
    [-42,12,0,5.8],[-35,14,0,4.4],[-15,12,0,4.7],
    [16,11,0,4.4],[24,12,0,3.8],[38,7,0,4.1],[48,11,0,4.7]
  ])mata(x,y,z,r)
  if(mixta){
    for(const [x,y] of [[-78,8],[-67,9],[-62,9],[-53,10],[-35,12],[-22,10],[-15,9],[20,10],[30,9],[45,14],[49,17]]){
      mata(x,y,0,5.2)
    }
  }
  return caras
}

module.exports={modelo}
