'use strict'

// Render ortográfico del recinto. (+x, +y, +z) son este, sur y altura
// en el mapa. La pantalla avanza hacia abajo y el suelo no gira.
const sharp = require('sharp')
const {sol} = require('./sol.cjs')
const {sin,cos,PI,max,min,abs,hypot,floor,ceil,round} = Math
const sx=sol.derecha/sol.altura, sy=sol.frente/sol.altura
const escalar=1/hypot(sx,sy,1)
const luz=[sx*escalar,sy*escalar,escalar]
const byte=x=>max(0,min(255,round(x)))
const limitar=x=>max(0,min(1,x))
const punto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sombra=([x,y,z])=>[x-sx*z,y-sy*z,z]
function normal([a,b,c]) {
  const [u,v,w]=b.map((x,i)=>x-a[i]), [p,q,r]=c.map((x,i)=>x-a[i])
  const n=[v*r-w*q,w*p-u*r,u*q-v*p]
  const k=hypot(...n)
  return n.map(v=>v/k)
}

// El plano de profundidad guarda el triángulo más cercano. Los pesos
// baricéntricos permiten leer el material una sola vez por muestra visible.
function barrer(caras,proyectar,escala,material=false) {
  const planos=caras.map(c=>c.vertices.map(proyectar))
  let x0=0,y0=0,x1=0,y1=0
  for (const plano of planos) for (const [x,y] of plano) {
    x0=min(x0,x); y0=min(y0,y); x1=max(x1,x); y1=max(y1,y)
  }
  const ax=ceil(-x0)+8, ay=ceil(-y0)+8
  const w=escala*(ceil(x1)+ax+8),h=escala*(ceil(y1)+ay+8)
  const d=new Float32Array(w*h).fill(-Infinity)
  const id=material?new Int32Array(w*h).fill(-1):null
  const u=material?new Float32Array(w*h):null, v=material?new Float32Array(w*h):null
  for (let i=0;i<planos.length;i++) {
    const [a,b,c]=planos[i]
    const x=(a[0]+ax)*escala-.5, y=(a[1]+ay)*escala-.5
    const dx=(b[0]-a[0])*escala, dy=(b[1]-a[1])*escala
    const ex=(c[0]-a[0])*escala, ey=(c[1]-a[1])*escala
    const det=dx*ey-dy*ex
    if (abs(det)<.000001) continue
    const iz=ceil(x+min(0,dx,ex)),de=floor(x+max(0,dx,ex))
    const ar=ceil(y+min(0,dy,ey)),ab=floor(y+max(0,dy,ey))
    for (let j=ar;j<=ab;j++) for (let k=iz;k<=de;k++) {
      const f=((k-x)*ey-(j-y)*ex)/det, g=((j-y)*dx-(k-x)*dy)/det
      if (f<-.000001||g<-.000001||f+g>1.000001)continue
      const q=k+j*w
      const z=a[2]+(b[2]-a[2])*f+(c[2]-a[2])*g
      if (z<d[q])continue
      d[q]=z
      if (material) {id[q]=i;u[q]=f;v[q]=g}
    }
  }
  return {d,w,h,ax,ay,escala,id,u,v}
}

function sombrear(caras,solMapa,angulo) {
  const s=sin(angulo),c=cos(angulo)
  const proyeccion=([x,y,z])=>[x,y*s-z*c,y*c+z*s]
  const escala=5
  const {d,w,h,ax,ay,id,u,v}=barrer(caras,proyeccion,escala,true)
  const vista=[0,c,s]
  const rayo=[luz[0],luz[1]+c,luz[2]+s], norma=hypot(...rayo)
  const reflejo=rayo.map(x=>x/norma)
  const normales=caras.map(({vertices})=>{
    const n=normal(vertices)
    if(punto(n,vista)<0)for(let i=0;i<3;i++)n[i]*=-1
    return {incidencia:max(0,punto(n,luz)), cielo:n[2], destello:max(0,punto(n,reflejo))**18}
  })
  const ancho=w/escala,alto=h/escala
  const datos=Buffer.alloc(ancho*alto*4)
  for(let j=0;j<alto;j++)for(let i=0;i<ancho;i++) {
    let r=0,g=0,b=0,a=0
    for(let yy=0;yy<escala;yy++) for(let xx=0;xx<escala;xx++) {
      const x=i*escala+xx,y=j*escala+yy, q=y*w+x, t=id[q]
      if(t<0)continue
      const {vertices:[p,e,f],material}=caras[t]
      const peso=1-u[q]-v[q]
      const m=peso*p[3]+u[q]*e[3]+v[q]*f[3]
      const l=peso*p[4]+u[q]*e[4]+v[q]*f[4]
      const mapaX=(x+.5)/escala-ax, altura=(y+.5)/escala-ay
      const mapaY=altura*s+d[q]*c, z=d[q]*s-altura*c
      const {incidencia,cielo,destello}=normales[t]
      const [cr,cg,cb,brillo=0]=material(m,l,z)
      const iSol=floor((mapaX-z*sx+solMapa.ax)*solMapa.escala)
      const jSol=floor((mapaY-z*sy+solMapa.ay)*solMapa.escala)
      const k=iSol+jSol*solMapa.w
      let oculto=0
      for(const delta of [0,1,-1,solMapa.w,-solMapa.w]) {
        if(solMapa.d[k+delta]>z+.92)oculto+=.2
      }
      // El encuentro de paredes, aleros y ménsulas recibe menos luz de cielo.
      let rincon=0
      for (const vecino of [-5,5,5*w,-5*w,-12,12,12*w,-12*w]) {
        const dz=d[q+vecino]-d[q]
        if (dz>3.1)rincon+=.043
      }
      const ambiente=.47+.09*cielo
      const sol=incidencia*(1-oculto*.88)
      const fuerza=(ambiente+.69*sol)*(1-rincon)*(.72+.28*limitar(z/6))
      const detalle=brillo*destello*(1-oculto)
      r+=byte(cr*fuerza*(.96+.10*sol)+detalle)
      g+=byte(cg*fuerza+detalle*.94)
      b+=byte(cb*fuerza*(1.13-.18*sol)+detalle*.79+6*(1-sol))
      a++
    }
    if(!a)continue
    const k=4*(i+j*ancho)
    datos[k]=byte(r/a); datos[k+1]=byte(g/a);datos[k+2]=byte(b/a)
    datos[k+3]=byte((a*255/(escala*escala)-26)*1.24)
  }
  const rgba=Buffer.from(datos)
  for(let y=1;y<alto-1;y++)for(let x=1;x<ancho-1;x++) {
    const k=4*(x+y*ancho)
    if(!datos[k+3])continue
    for(let t=0;t<3;t++) {
      let contraste=0
      for(const v of [-4,4,-4*ancho,4*ancho]) contraste+=(datos[k+t]-datos[k+v+t])*datos[k+v+3]/255
      rgba[k+t]=byte((datos[k+t]-76)*1.08+76+min(24,max(-23,contraste*.087)))
    }
  }
  return {rgba,ancho,alto,ax,ay}
}

async function sombraSuelo(caras,solMapa,angulo) {
  const s=sin(angulo)
  const planta=barrer(caras.filter(c=>c.vertices.every(p=>p[2]<=7)),([x,y,z])=>[x,y,z],4)
  const ax=max(planta.ax,solMapa.ax),ay=ceil(max(planta.ay,solMapa.ay)*s)
  const ancho=ax+max(planta.w/planta.escala-planta.ax,solMapa.w/solMapa.escala-solMapa.ax)
  const alto=ay+ceil(max(planta.h/planta.escala-planta.ay,solMapa.h/solMapa.escala-solMapa.ay)*s)+3
  const capa=Buffer.alloc(ancho*alto)
  const leer=(m,x,y)=>{
    const u=floor((x+m.ax)*m.escala),v=floor((y+m.ay)*m.escala)
    return u<0||v<0||u>=m.w||v>=m.h?-Infinity:m.d[u+m.w*v]
  }
  for(let j=0;j<alto;j++)for(let i=0;i<ancho;i++) {
    let peso=0
    for(let y=0;y<4;y++)for(let x=0;x<4;x++) {
      const u=i-ax+(x+.5)/4,v=(j-ay+(y+.5)/4)/s
      const suelo=leer(planta,u,v), altura=leer(solMapa,u,v)
      if (suelo>=0)peso+=219
      else if (altura>=0)peso+=142-min(24,altura*.26)
    }
    capa[i+j*ancho]=byte(peso/16)
  }
  const opacidad=await sharp(capa,{raw:{width:ancho,height:alto,channels:1}}).blur(1.16).greyscale().raw().toBuffer()
  const rgba=Buffer.alloc(ancho*alto*4)
  for(let i=0;i<opacidad.length;i++){
    rgba[4*i]=9;rgba[4*i+1]=18;rgba[4*i+2]=29;rgba[4*i+3]=opacidad[i]
  }
  return {rgba,ancho,alto,ax,ay}
}

async function recortar({rgba,ancho,alto,ax,ay}) {
  let iz=ancho,de=0,ar=alto,ab=0
  for(let y=0;y<alto;y++)for(let x=0;x<ancho;x++) {
    if(!rgba[4*(x+y*ancho)+3])continue
    iz=min(iz,x); de=max(de,x); ar=min(ar,y); ab=max(ab,y)
  }
  const png=await sharp(rgba,{raw:{width:ancho,height:alto,channels:4}})
    .extract({left:iz,top:ar,width:de-iz+1,height:ab-ar+1})
    .withMetadata({density:96,orientation:1}).png().toBuffer()
  return {png,ax:ax-iz,ay:ay-ar}
}

async function proyectar(caras,grados) {
  const angulo=grados*PI/180
  const solMapa=barrer(caras,sombra,4)
  return {
    castillo:await recortar(sombrear(caras,solMapa,angulo)),
    sombra:await recortar(await sombraSuelo(caras,solMapa,angulo))
  }
}

module.exports={proyectar}
