'use strict'

// La planta se expresa en coordenadas del mapa. En la galería, X recorre el
// dintel e Y sale de la boca siguiendo los rieles hacia el sudeste.
const {PI,cos,sin,hypot,abs,floor,max,min}=Math
const vuelta=2*PI, seno=sin(29*PI/180), coseno=cos(29*PI/180)
const fract=x=>x-floor(x)
const tono=(c,k=1,b=0)=>[(c>>16)*k,(c>>8&255)*k,(c&255)*k,b]
const fijo=(c,k,b)=>{const t=tono(c,k,b);return ()=>t}
function grano(u,v){
  let n=Math.imul(floor(u),0x45d9f3b)^Math.imul(floor(v),0x4192233)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
function ruido(u,v){
  const i=floor(u),j=floor(v),x=u-i,y=v-j
  return (1-y)*((1-x)*grano(i,j)+x*grano(i+1,j))+
    y*((1-x)*grano(i,j+1)+x*grano(i+1,j+1))
}
const veta=c=>(u,v)=>tono(c,.63+.52*grano(u*.27,v*2)+.21*grano(u*1.7,v*1.8))
const roble=veta(0xb87e46),canto=veta(0xeeb974),nogal=veta(0x794629)
const hierro=fijo(0x635553,1,56),acero=fijo(0xc2afa0,1,65),hueco=fijo(0x291819)
const pabilo=fijo(0xffb831,2,90),cobre=fijo(0xca7d32,1,42)
const nieve=(u,v)=>tono(0xebf0ff,.77+.15*grano(u,v),10)
const hierba=(u,v)=>tono(grano(u*.23,v*.27)<.32?0x696c21:0x90882e,
  .69+.25*grano(u,v)+.08*grano(u*1.7,v*2)+.19*ruido(u*.37,v*.26))
const tierra=(u,v)=>tono(0xffba70,.89+.19*grano(u*.38,v*.27)+.23*grano(u,v))
const esquisto=0x806e59,caliza=0xdfbc96,plata=0xb9b6ae
// Las vetas se continúan entre facetas de la misma peña. Las bandas
// ferruginosas y el cuarzo afloran en los quiebres del estrato inclinado.
function mineral(c,pendiente){
  return (x,y,z)=>{
    const v=z-.67*y
    const u=x+.35*y-z*pendiente+.95*sin(x*.2+z*.11)-1.8*ruido(x*.34,v*.27)
    const poro=grano(u*1.23,v*1.23),fisura=ruido(u*.36,v*.123)
    const veta=fract(.2*u+.16*fisura+.048*poro)
    let k=.36+.34*fisura+.26*poro+.7*ruido(u*.22,v*.062)
    if(veta<.11)k*=.59
    else if(veta<.21)k*=1.45
    const banda=fract(.094*(v+.27*x)+.15*fisura+.12*ruido(u*.48,v*.36))
    if(banda<.057)k*=.72
    if(banda>.918&&poro>.4)return tono(0xc19555,k,15)
    return tono(c,k,8)
  }
}
const tejas=(u,v)=>{
  const a=u/3.3+.5*(floor(v/2.4)%2),b=v/2.4
  return tono(0xb88555,fract(a)<.12||fract(b)<.21 ? .47 :
    .77+.47*grano(a,b)+.34*Number(fract(b)<.46))
}

const sitios={
  // Semilla, umbral, planta del claro, longitud de vía.
  desfiladero:[191,-25,-18,67,48,28],
  ladera:[386,-3,-14,65,45,30],
  colina:[752,0,-13,50,37,26],
  pozo:[926,-5,-17,55,36,27],
}
function mina(tipo){
  const [semilla,ox,oy,rx,ry,largo]=sitios[tipo]
  let estado=semilla
  const azar=()=>((estado=(Math.imul(estado,1664525)+1013904223)>>>0)/4294967296)
  const caras=[]
  let local=false
  const p=([x,y,z,u=x,v=y])=>local?
    [ox+x*coseno+y*seno,oy-x*seno+y*coseno,z,u,v]:[x,y,z,u,v]
  function tri(a,b,c,material){caras.push({vertices:[p(a),p(b),p(c)],material})}
  function cara(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
  function caja(x,y,z,X,Y,Z,m=roble,tapa=m){
    for(const h of [z,Z])cara([x,y,h],[X,y,h],[X,Y,h],[x,Y,h],tapa)
    for(const s of [x,X])cara([s,y,z,y,z],[s,Y,z,Y,z],[s,Y,Z,Y,Z],[s,y,Z,y,Z],m)
    for(const t of [y,Y])cara([x,t,z,x,z],[X,t,z,X,z],[X,t,Z,X,Z],[x,t,Z,x,Z],m)
  }
  // Viga de sección cuadrada, con fibra a lo largo del eje entre cabezas.
  function viga([x,y,z],[X,Y,Z],g,m=roble){
    const l=hypot(X-x,Y-y,Z-z)
    const a=(X-x)/l,b=(Y-y)/l,c=(Z-z)/l
    const h=hypot(a,b),u=h?-b/h:1,v=h?a/h:0
    const vertice=(t,i,j)=>[x+t*a+(i*u-j*c*v)*g/2,y+t*b+(i*v+j*c*u)*g/2,
      z+t*c+j*(a*v-b*u)*g/2,t,(i+2*j)*g/2]
    const anillo=t=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>vertice(t,i,j))
    const pie=anillo(0),cabeza=anillo(l)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      cara(pie[i],pie[j],cabeza[j],cabeza[i],m)
    }
    cara(...pie,m);cara(...cabeza,m)
  }

  // Descontar el volumen de la galería de la roca y de las matas.
  // Cada plano conserva el fragmento exterior antes de pasar el
  // interior al siguiente. El último fragmento queda dentro del túnel.
  function excavar(desde){
    const u=([x,y])=>(x-ox)*coseno-(y-oy)*seno
    const v=([x,y])=>(x-ox)*seno+(y-oy)*coseno
    const planos=[p=>p[2]-27-max(0,v(p))*.84,p=>-19-v(p),
      p=>u(p)-14.4,p=>-u(p)-14.4]
    const roca=caras.splice(desde)
    for(const {vertices,material} of roca){
      if(planos.some(f=>vertices.every(p=>f(p)>=0))){caras.push({vertices,material});continue}
      let poligono=vertices
      for(const f of planos){
        const fuera=[],dentro=[]
        for(let i=0;i<poligono.length;i++){
          const a=poligono[i],b=poligono[(i+1)%poligono.length]
          const j=f(a),k=f(b)
          if(j>=0)fuera.push(a)
          if(j<=0)dentro.push(a)
          if(j*k<0){
            const corte=a.map((x,t)=>x+(b[t]-x)*j/(j-k))
            fuera.push(corte)
            dentro.push(corte)
          }
        }
        for(let i=2;i<fuera.length;i++)tri(fuera[0],fuera[i-1],fuera[i],material)
        if(dentro.length<3)break
        poligono=dentro
      }
    }
  }

  // Los perfiles cortos generan escombro y terrones. En las crestas
  // un mismo filo sube por varios estratos hasta la punta desplazada.
  function roca(x,y,z,r,f,h,dx=0,dy=0,color=esquisto,cubierta){
    const grande=h>=21,mediana=h>=5
    const n=grande?17:mediana?9:5
    const faja=.27+.18*grano(x,y)
    const perfil=grande?[[0,1],[faja-.09,.93],[faja,.8],[faja+.19,.72],[faja+.25,.52],[.84,.39]]:
      mediana?[[0,1],[.55,.86],[.84,.53]]:[[0,1],[.72,.72]]
    const carasRoca=typeof color==='function'?color:mineral(color,dx/h+.49*(azar()-.5)+.23)
    const cumbre=(u,v,w)=>{
      const cota=(w-z)/h+.044*sin(.37*u+.54*v)+.10*(ruido(u*.58,v*.49)-.5)
      return cota>.904||cota>.76&&fract((w+.3*u)/10)<.21 ? nieve(u,v) : carasRoca(u,v,w)
    }
    const coronacion=cubierta===nieve?cumbre:cubierta??carasRoca
    const cornisa=(u,v,w)=>{
      const k=ruido(u*.27,v*.24)+.12*grano(u,v)
      if(cubierta===nieve&&k<.34)return nieve(u,v)
      return k<.48?hierba(u,v):carasRoca(u,v,w)
    }
    const puntas=Array.from({length:n},(_,i)=>{
      const a=vuelta*(i+.5*azar())/n
      const k=.73+.36*azar()
      return [k*cos(a),k*sin(a),azar()-.5]
    })
    let previo
    for(const [nivel,radio] of perfil){
      const actual=puntas.map(([a,b,c])=>{
        const t=nivel===0?0:nivel+.125*c+.057*(azar()-.5)+.028*a
        const d=radio*(.83+azar()*.3)
        return [x+dx*t+r*d*a,y+dy*t+f*d*b,z+h*t]
      })
      if(previo)for(let i=0;i<n;i++){
        const j=(i+1)%n
        const repisa=(nivel===faja||nivel===faja+.25)&&puntas[i][2]<.19
        const m=repisa?cornisa:nivel===.84&&cubierta===nieve?cumbre:carasRoca
        cara(previo[i],previo[j],actual[j],actual[i],m)
      }
      previo=actual
    }
    for(let i=0;i<n;i++)tri(previo[i],previo[(i+1)%n],[x+dx,y+dy,z+h],coronacion)
  }
  function derrubio(x,y,r,f,densidad){
    for(let i=0;i<densidad;i++){
      const a=vuelta*azar(),k=Math.sqrt(azar()),s=.6+3.6*azar()**2
      roca(x+r*k*cos(a),y+f*k*sin(a),.35,s,s*.86,s*(.6+.64*azar()),0,0,
        azar()<.22?caliza:esquisto)
    }
  }
  function mata(x,y,z,r){
    for(let i=0;i<9;i++){
      const t=vuelta*azar(),d=r*azar(),s=(.23+azar()*.52)*r
      roca(x+cos(t)*d,y+sin(t)*d,z,s,s,s*(.93+azar()),0,0,hierba)
    }
  }
  function pino(x,y,h){
    viga([x,y,0],[x,y,h],1.45,nogal)
    for(let i=0;i<7;i++){
      const r=h*(.24-.027*i),z=h*(.17+.119*i)
      for(let j=0;j<9;j++){
        const a=vuelta*(j+i*.5)/9,d=r*(.58+azar()*.41)
        const follaje=azar()>.52?fijo(0x384d2a):fijo(0x162b1c)
        tri([x,y,z+h*.16],[x+d*cos(a),y+d*sin(a),z-h*.084],
            [x+d*cos(a+.91),y+d*sin(a+.91),z-h*.04],follaje)
      }
    }
  }
  // Claro de bordes quebrados con un camino sinuoso entre las dos paredes.
  function claro(){
    const sur=tipo==='desfiladero'?28:tipo==='pozo'?19:24
    const cy=sur-ry
    const camino=(x,y)=>{
      const u=(x-ox)*coseno-(y-oy)*seno,v=(x-ox)*seno+(y-oy)*coseno
      const margen=grano(x,y)*3+ruido(x*.2,y*.25)*4
      const paso=tipo==='desfiladero'&&abs(x-(6+6*sin(.118*y)))<6+margen
      if(paso||abs(u)<14+margen&&v>-15)return tierra(x,y)
      return hierba(x,y)
    }
    const borde=Array.from({length:104},(_,i)=>{
      const a=i*vuelta/104,d=.91+.13*azar()
      return [rx*d*cos(a),cy+ry*d*sin(a),.11]
    })
    const centro=[0,cy,1]
    for(let i=0;i<borde.length;i++){
      const a=borde[i],b=borde[(i+1)%borde.length]
      tri(centro,a,b,camino)
      if(azar()<.49&&abs(a[0])>18)mata(.92*a[0],cy+.91*(a[1]-cy),0,1.3+azar()*1.9)
    }
  }

  function desfiladero(){
    // Afloramientos separados por el paso. Las dos aristas se abren al sur.
    roca(-34,-49,0,36,28,94,7,-9,0x756454)
    roca(-48,-35,0,21,31,69,9,-7,0x756454)
    roca(-55,-18,0,14,23,43,4,-8,0x756454)
    roca(-48,-6,0,12,15,32,4,-11)
    roca(-20,-51,0,20,24,71,7,-8)
    roca(-9,-40,0,14,18,48,-3,-4,0x897869)
    roca(-12,-30,0,10,13,33,2,-9)
    roca(41,-47,0,29,25,85,-9,-11,0xaa9175)
    roca(39,-26,0,26,25,63,5,-9,0xa78668)
    roca(47,-9,0,19,23,48,4,-7,0xa58769)
    roca(37,1,0,17,19,31,8,-9)
    roca(25,6,0,10,13,14,6,-4)
    for(const [x,y] of [[-49,3],[-35,11],[-21,17],[19,13],[38,7]]){
      roca(x,y,0,11,9,10,4,-3)
      derrubio(x,y,11,6,19)
      mata(x-4,y+1,.2,4)
    }
    pino(-58,4,24)
    // El sendero gana altura al pasar entre los dos macizos.
    const senda=(t,d)=>{
      const r=1-.49*t
      const x=7+4.6*sin(13*t)+d*r,y=7-78*t
      const z=1.17+19*t*t+max(0,abs(d)-7)*.17
      return [x,y,z,d,t*88]
    }
    const grava=mineral(esquisto,.16)
    const polvo=(u,v,z)=>{
      const borde=abs(u)+grano(u,v)*1.7+ruido(u*.3,v*.25)*3
      if(borde>10)return borde>14?hierba(u,v):grava(u,v,z)
      const brillo=.68+.12*ruido(u*.22,v*.22)+.17*grano(u,v)+.08*cos(u*1.6)
      return tono(borde<7?0xffba72:0xc69766,brillo)
    }
    for(let j=0;j<60;j++){
      const a=j/60,b=(j+1)/60
      for(const d of [-1,1]){
        for(const [i,k] of [[0,7],[7,23]])cara(senda(a,d*i),senda(a,d*k),senda(b,d*k),senda(b,d*i),polvo)
      }
    }
    for(let j=0;j<56;j++){
      const t=azar(),d=(8+6*azar())*(j%2?1:-1)
      const [x,y,z]=senda(t,d)
      const f=.8+2.3*azar()
      roca(x,y,z-.37,f,f,f,0,0,azar()<.34?hierba:esquisto)
    }
    roca(7,-72,0,19,8,28,0,2,0x5d5942,hierba)
    for(const [x,y] of [[-55,5],[-44,10],[-31,18],[25,17],[42,13]]){
      mata(x,y,.45,4)
      derrubio(x,y,9,7,9)
    }
  }
  function ladera(){
    roca(-8,-49,0,45,31,97,-1,-10,esquisto,nieve)
    roca(20,-45,0,38,31,86,-1,-8,0x967e62,nieve)
    roca(-30,-38,0,31,33,78,7,-7,0x877163,nieve)
    roca(38,-41,0,29,28,63,1,-8,0x8d7960,nieve)
    roca(-47,-19,0,19,33,46,13,-9,0x756457)
    roca(-32,-11,0,23,19,57,8,-13)
    roca(-20,-10,0,11,17,33,5,-9)
    roca(28,-29,0,23,22,58,4,-10,0x958066)
    roca(31,-12,0,15,14,28,6,-6)
    for(const [x,y] of [[-36,9],[-19,13],[32,4],[45,-4]]){
      derrubio(x,y,12,7,22)
      mata(x-4,y-2,0,4)
    }
    for(const [x,y,h] of [[-55,-26,49],[-59,-19,34],[-44,10,39],[-39,11,22],
      [47,-6,40],[55,-14,24]])pino(x,y,h)
  }
  function colina(){
    // El césped cubre las cornisas de caliza y deja expuesto el corte.
    const loma=(x,y,r,f,h,dx,dy)=>{
      roca(x,y,0,r,f,h,dx,dy,caliza,hierba)
      roca(x+dx*.73,y+dy*.73,h*.65,r*.65,f*.59,h*.40,dx*.3,dy*.31,hierba)
    }
    loma(-6,-34,39,24,45,0,-3)
    loma(-23,-21,24,24,32,6,-5)
    loma(-33,-6,17,18,21,10,-6)
    loma(23,-28,26,24,30,-4,-6)
    loma(34,-13,17,19,22,-4,-4)
    for(const [x,y] of [[-40,3],[-26,9],[27,0],[36,-4]]){
      derrubio(x,y,10,5,11)
      mata(x,y,0,5)
    }
  }
  function flores(x,y,r){
    for(let i=0;i<20;i++){
      const t=vuelta*azar(),u=x+cos(t)*r*azar(),v=y+sin(t)*r*.55*azar()
      const s=.7+.6*azar()
      roca(u,v,.25,s,s,2*s,0,.4,hierba)
      roca(u,v+.41,1.78*s,.73,.73,.75,0,0,azar()<.57?fijo(0xe54928):fijo(0xffc341))
    }
  }
  // La rueda motriz y los pares del carretón comparten eje y llanta,
  // en planos perpendiculares entre sí.
  function rueda(x,y,z,r,ancho,frontal){
    const punto=(i,t,w=0)=>{
      const a=vuelta*i/20,u=t*cos(a)
      return [x+(frontal?u:w),y+(frontal?w:u),z+t*sin(a),i,t]
    }
    const aro=frontal?roble:hierro
    for(let i=0;i<20;i++){
      cara(punto(i,r),punto(i+1,r),punto(i+1,r,ancho),punto(i,r,ancho),aro)
      for(const w of [0,ancho]){
        cara(punto(i,r,w),punto(i+1,r,w),punto(i+1,.74*r,w),punto(i,.74*r,w),frontal?canto:aro)
        if(i%2===0)tri(punto(i,.83*r,w),punto(i+.76,.83*r,w),punto(0,0,w),aro)
      }
    }
    if(frontal)viga([x,y-1,z],[x,y+ancho+1,z],r*.35,hierro)
    else viga([x-.4,y,z],[x+ancho+.4,y,z],1,cobre)
  }
  function vagoneta(){
    const y=largo-14
    caja(-4.8,y-5.2,4.2,4.8,y+5.2,6,nogal)
    for(const d of [y-3.8,y+3.8]){
      caja(-5,d-.45,3.75,5,d+.45,4.65,hierro)
      for(const x of [-5,3.65])rueda(x,d,4.2,2.25,1.35,false)
    }
    for(let i=0;i<3;i++)caja(-5-i*.35,y-5.5-i*.25,6+i*1.65,
      5+i*.35,y+5.5+i*.25,7.55+i*1.65,i===1?roble:canto)
    for(const s of [-1,1])for(const t of [-1,1]){
      viga([s*5,y+5.2*t,5.5],[s*5.8,y+6*t,11.35],1.09,hierro)
    }
    for(let i=0;i<20;i++){
      const x=8*azar()-4,d=9*azar()-4.5
      const h=2.6+1.8*azar()-.29*hypot(x,d)
      roca(x,y+d,10.5,2,2,h,0,0,azar()>.3?plata:0xf4ac44)
    }
  }
  function galeria(){
    // Tres pórticos reales, cada uno ocultando parte del siguiente.
    caja(-15,-22,0,15,-18,29,hueco)
    caja(-15,-20,24,15,0,27,nogal)
    for(const s of [-1,1]){
      const x=11.5*s
      caja(x-1.1,-20,0,x+1.1,0,24,nogal)
      caja(13.5*s-1.2,-19,0,13.5*s+1.2,.2,25,nogal)
      for(let y=-17;y<=0;y+=8.5){
        viga([x,y,0],[x,y,25],3.1,roble)
        viga([x,y,16],[s*4.5,y,23],1.8,canto)
        caja(x-1.86,y-1.9,18.4,x+1.86,y+1.9,19.48,hierro)
      }
      caja(x-2.1,-2,0,x+2.1,2,3.5,nogal)
      viga([s*15.6,5,1],[x,1.9,17.6],1.8,roble)
      caja(x-1.9,-1.9,3.5,x+1.9,1.9,4.7,hierro)
      caja(x-.91,1.9,22.1,x+.91,2.31,28.3,hierro)
      for(const h of [23,26.7])caja(x-.51,2.3,h,x+.51,2.66,h+.8,acero)
    }
    for(const [y,z] of [[-16,22],[-8,22],[0,22],[0,25.45]]){
      caja(-15,y-2,z,15,y+2,z+2.86,roble,canto)
      viga([-15,y+2,z+2.65],[15,y+2,z+2.65],.49,canto)
    }
    // Farol de cobre suspendido al costado de la entrada.
    viga([12,1,20],[19,3,20],1.15,nogal)
    viga([17.5,3,20],[17.5,3,16],.69,hierro)
    caja(15.9,1.5,11,19.1,4.5,16,cobre)
    caja(16.4,1.35,12,18.6,4.65,15,pabilo)
    caja(15.5,1,15.45,19.5,5,16.4,hierro)
    caja(15.5,1,10.55,19.5,5,11.5,hierro)
    for(let y=-16;y<=largo;y+=3.9)caja(-6.4,y,.76,6.4,y+1.55,1.45,nogal,roble)
    for(const x of [-4.3,4.3])caja(x-.5,-18,1.44,x+.5,largo,2.14,hierro,acero)
    vagoneta()
    for(const [x,y] of [[17,8],[22,7]]){
      caja(x-2,y-2,0,x+2,y+2,5.9,roble,canto)
      for(const h of [1.4,4.5])caja(x-2.2,y-2.2,h,x+2.2,y+2.2,h+.57,hierro)
    }
  }
  function pozo(){
    // Castillete de madera con andamio de polea y contrafuertes oblicuos.
    caja(-13,-25,0,13,-19,27,nogal)
    for(const s of [-1,1]){
      const x=15*s
      for(const y of [-23,-1]){
        const base=y===-1?0:-26
        viga([s*24,base,1],[s*8,y,58],3,roble)
        viga([s*24,base+1.5,1],[s*8,y+1.5,58],.7,canto)
        caja(s*24-2.5,base-2.5,0,s*24+2.5,base+2.5,4.8,nogal)
        viga([x,y,29],[s*8,y,57],1.9,canto)
      }
      for(const h of [15,31,45,56]){
        const d=s*(24-16*h/58)
        viga([d,-27,h],[d,1,h],2.4,roble)
      }
      viga([s*23,-2,2],[s*15,-25,30],1.7,canto)
      viga([s*15,-2,30],[s*8,-24,56],1.8,canto)
      viga([s*14,0,30],[s*4,-18,55],1.5,hierro)
    }
    for(const y of [-24,-1]){
      viga([-18,y,29],[18,y,29],2.5,canto)
      viga([-11,y,55],[11,y,55],2.8,roble)
      viga([-14,y,30],[8,y,54],1.8,nogal)
      viga([14,y,30],[-8,y,54],1.8,nogal)
    }
    for(let i=-25;i<0;i+=3)caja(-17,i,29,17,i+2.8,30.3,roble,canto)
    for(const y of [-21,-3])rueda(0,y,56,10.4,2.5,true)
    viga([0,-24,56],[0,2,56],3.2,nogal)
    viga([-10,-2,56],[-10,-2,30],.8,hierro)
    viga([10,-2,56],[15,-21,30],.8,hierro)
    // Caseta contigua con tablones, claraboya y dos faldones de teja.
    for(let z=0;z<21;z+=2.6)caja(15,-25,z,42,0,z+2.44,roble)
    for(const x of [16,40.5])viga([x,0,0],[x,0,22],2.2,nogal)
    caja(22,0,8,33,.7,16,nogal)
    caja(23,.7,9,32,.9,15,hueco)
    for(const x of [23,27.5,32])viga([x,1,9],[x,1,15],.87,canto)
    viga([22,1,8],[33,1,8],1.26,canto)
    for(const y of [-28,3]){
      const t=(x,d,z)=>[x,d,z,x,hypot(d+12,z-31)]
      cara(t(12,-12,31),t(44,-12,31),t(44,y,21),t(12,y,21),tejas)
      viga([12,y,21],[44,y,21],1.6,nogal)
      for(const x of [15,42]){
        tri([x,-12,30.8],[x,y,21],[x,-12,21],roble)
        viga([x,-12,31],[x,y,21],1.1,canto)
      }
    }
    viga([12,-12,31],[44,-12,31],1.8,canto)
    // Cajón de mineral cribado a los pies de la estructura.
    caja(-24,4,0,-15,13,7,nogal)
    for(const h of [2,4.5,7])caja(-24.4,3.6,h,-14.6,13.4,h+1.2,roble,canto)
    for(const x of [-24,-15])viga([x,13,0],[x,13,8.6],1.1,canto)
    for(const [x,y] of [[-21,6],[-18,9],[-22,10],[-19,7]]){
      roca(x,y,8,2.1,2,2.8,.5,-.3,plata)
    }
    for(const [x,y] of [[-34,1],[-25,10],[24,13]]){
      derrubio(x,y,9,7,24)
      mata(x-3,y+3,.1,3.1)
    }
  }
  claro()
  const inicio=caras.length
  if(tipo==='desfiladero')desfiladero()
  if(tipo==='colina'){
    colina()
    flores(36,4,7);flores(-28,11,6)
  }
  if(tipo==='ladera'){
    ladera()
    derrubio(-31,14,12,6,26);derrubio(29,9,13,7,19);flores(-43,11,6)
  }
  if(tipo==='pozo'){flores(35,3,8);flores(-31,5,8)}
  excavar(inicio)
  local=true
  if(tipo==='pozo')pozo()
  galeria()
  return caras
}
const modelos=Object.fromEntries(Object.keys(sitios).map(k=>[k,()=>mina(k)]))
// Apoyo de las dos jambas frontales en la planta, antes de la proyección.
const contactos=Object.fromEntries(Object.entries(sitios).map(([k,[,x,y]])=>
  [k,[-11.5,11.5].map(d=>[x+d*coseno,y-d*seno])]))
module.exports={modelos,contactos}
