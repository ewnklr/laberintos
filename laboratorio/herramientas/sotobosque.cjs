'use strict'

// Plantas de borde. Cada mata conserva su patrón de ramificación al
// cambiar de elevación. El tallo, la nervadura y el envés tienen relieve.
const {PI,sin,cos,floor}=Math
const vuelta=2*PI
const mezclar=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const mover=([x,y,z],a,r,h=0)=>[x+cos(a)*r,y+sin(a)*r,z+h]
const tono=(c,f=1,b=0)=>[(c>>16)*f,(c>>8&255)*f,(c&255)*f,b]
const liso=(c,f,b)=>{const t=tono(c,f,b);return ()=>t}

function planta(semilla) {
  const caras=[]
  const azar=()=>((semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296)
  const elegir=colores=>colores[floor(azar()*colores.length)]
  function cara(a,b,c,material){
    caras.push({vertices:[[...a,0,0],[...b,1,0],[...c,.5,1]],material})
  }
  function vara(a,b,r,r2,material){
    const t=Math.atan2(b[1]-a[1],b[0]-a[0])
    const elev=Math.atan2(b[2]-a[2],Math.hypot(b[1]-a[1],b[0]-a[0]))
    function borde([x,y,z],u,l){
      const v=l*sin(u)*sin(elev),w=l*cos(u)
      return [x-w*sin(t)-v*cos(t),y+w*cos(t)-v*sin(t),z+l*sin(u)*cos(elev)]
    }
    for(let i=0;i<5;i++){
      const u=vuelta*i/5,v=vuelta*(i+1)/5
      cara(borde(a,u,r),borde(a,v,r),borde(b,u,r2),material)
      cara(borde(b,v,r2),borde(b,u,r2),borde(a,v,r),material)
    }
  }
  function hoja(a,b,r,c,f=1){
    const t=Math.atan2(b[1]-a[1],b[0]-a[0])
    const m=mezclar(a,b,.45)
    const nervio=[m[0],m[1],m[2]+r*.68]
    for (const s of [-1,1]){
      const v=mover(m,t+s*PI/2,r,.06*r)
      const k=f*(s===1?1:.87)
      cara(a,nervio,v,liso(c,k*.75))
      cara(v,nervio,b,liso(c,k*1.13,13))
    }
  }
  function flor(p,c,r=1){
    const giro=azar()*vuelta
    for(let i=0;i<5;i++){
      const a=giro+i*vuelta/5
      const v=mover(p,a,r,.69*r)
      const iz=mover(v,a-PI/2,.55*r),de=mover(v,a+PI/2,.55*r)
      cara(p,iz,de,liso(c,1.20,18))
      cara(iz,de,mover(v,a,.37*r,-.1*r),liso(c,1.5))
    }
    hoja(mover(p,0,-.6*r,.45*r),mover(p,0,.55*r,.65*r),.44*r,0xffab24)
  }
  function ramita(p,t,l,h,colores,capullo){
    const medio=mover(p,t,l*.37,h*.67)
    const punta=mover(p,t,l,h)
    const tallo=liso(0x8b8736)
    vara(p,medio,.47,.35,tallo)
    vara(medio,punta,.35,.19,tallo)
    for(let i=0;i<8;i++){
      const n=i/8,u=n<.5?mezclar(p,medio,n*2):mezclar(medio,punta,n*2-1)
      const ang=t+(i%2?1:-1)*(.84+azar()*.9)
      const s=1.6+azar()*1.3
      hoja(u,mover(u,ang,s,1+azar()*1.45),.42*s,elegir(colores),.62+.58*n)
    }
    if(capullo)flor(punta,capullo,.75+azar()*.77)
    else hoja(mezclar(medio,punta,.66),mover(punta,t,1.8,1),1.1,elegir(colores),1.34)
  }
  function mata([x,y,z],r,h,colores,flores=[],n=26){
    for(let i=0;i<n;i++){
      const t=i*2.4, f=.12+.88*Math.sqrt((i+1)/n)
      const base=mover([x,y,z],t,azar()*f*.37*r)
      const fin=r*f*(.66+azar()*.18)
      const alto=h*(1.10-.52*f*f)*(.71+.44*azar())
      ramita(base,t,fin,alto,colores,flores.length && azar()<.43 ? elegir(flores) : null)
    }
  }
  function helecho(p,r,h){
    for(let i=0;i<14;i++){
      const a=i*2.4,s=.35+.65*i/13
      const l=r*s*(.79+azar()*.27)
      const tallo=t=>mover(p,a,l*t,h*t*(2.6-1.28*t-s*.98))
      const c=elegir([0x859526,0x9fa137,0xa6911b,0xb5bb38,0x637827])
      for(let j=0;j<8;j++){
        const n=j/8,b=tallo(n)
        vara(b,tallo(n+.125),.34-.2*n,.3-.17*n,liso(0xcbba46,.8))
        if(!j)continue
        for(const k of [-1,1]){
          const d=(.76+.72*s)*(1.2+1.46*sin(PI*n))
          const f=mover(b,a+k*.72,d,.3+azar()*.9)
          hoja(b,f,d*.26,c,.65+.65*n)
        }
      }
    }
  }
  function raiz(p,a,r){
    const c=liso(0x92602f),filo=liso(0xc8944e),negro=liso(0x613c22)
    const b=mover(p,a,r*.44,2.4),d=mover(p,a+.18,r,.32)
    vara(p,b,2.55,1.67,c)
    vara(b,d,1.67,.45,c)
    vara(mover(p,a,0,1.9),mover(b,a,0,1.46),.52,.31,filo)
    vara(mover(b,a,0,1.46),mover(d,a,0,.35),.36,.14,filo)
    vara(mezclar(p,b,.6),mover(p,a-.59,r*.75,.52),.86,.41,negro)
  }
  return {caras,mata,helecho,raiz,flor,ramita}
}

const verde=[0xa5a122,0x728323,0xbabc36,0x999428,0x50621b]
const oscuro=[0x49612a,0x76832b,0x355128,0xa9a138,0x8c8c1f]
const modelos={
  retama(){
    const p=planta(351)
    p.mata([-7,-8,0],9,11,oscuro,[],21)
    p.mata([6,-10,0],10.6,16,verde,[0xffbd15,0xffdc42,0xffd526],36)
    p.mata([-2,-4,0],7,6,verde,[0xffc429],10)
    return p.caras
  },
  rosal(){
    const p=planta(140)
    p.mata([-7,-10,0],9,13,oscuro,[0xeb543a,0xfe967e,0xffc1ac])
    p.mata([6,-9,0],11,13,verde,[0xffe8ca,0xfffceb,0xffe9ca])
    p.mata([3,-2,0],8,6,oscuro,[],10)
    return p.caras
  },
  flores(){
    const p=planta(47)
    p.mata([0,-5,0],14.8,6,verde,[0xffdb22,0xffdc65,0xffdba1],30)
    for(let i=0;i<17;i++){
      const a=2.4*i,r=2+i*.52,h=17.5-i*.49
      p.ramita([cos(a)*r*.8,-8+r*.54*sin(a),0],a,2.8,h,oscuro,[0xef67bd,0xe1b3ff,0xc688ee][i%3])
    }
    return p.caras
  },
  'base-acebo'(){
    const p=planta(612)
    p.mata([-7,-8,0],9,10,oscuro)
    p.mata([5,-10,0],10.5,12,verde,[0xfa5636,0xd83214],31)
    p.mata([6,-3,0],7,6,verde,[],12)
    return p.caras
  },
  'base-helechos'(){
    const p=planta(740)
    p.helecho([-5,-8,0],16.5,18.8)
    p.helecho([9,-9,0],12.5,12.7)
    p.mata([2,0,0],6,4,oscuro,[],9)
    return p.caras
  },
  'base-zarzas'(){
    const p=planta(98)
    p.mata([-6,-12,0],11,10,oscuro,[0xaf73ad,0xc6344e])
    p.mata([6,-7,0],11,7,verde,[],20)
    p.raiz([-11,-1,0],-.58,22)
    p.raiz([-11,-1,0],-2.11,10)
    return p.caras
  },
  'base-raices'(){
    const p=planta(51)
    for(let i=0;i<8;i++)p.raiz([-2,-10,0],vuelta*i/8,i%4===0?17:11)
    p.helecho([-6,-11,0],12,15)
    p.mata([11,-5,0],8,6,verde,[0xffcf2b],15)
    return p.caras
  }
}
module.exports={modelos,planta}
