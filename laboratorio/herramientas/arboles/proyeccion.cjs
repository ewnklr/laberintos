'use strict'
const {create,unit,sum,per,sub,mix,cross,dot,sat}=require('./botanica.cjs')
const dir=__dirname+'/sprites'
const key=process.argv[2],args=require('./tipos.json')[key],type=args[0],sh=require('sharp')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {round,min,max,sqrt,sin,cos,floor,pow,PI}=Math
const P=create(...args)
// Cámara mirando hacia +Y. El sol entra por la derecha y por delante
// del tronco en ambas vistas. La oclusión se calcula desde ese mismo sol.
const {sol}=require('../sol.cjs')
const L=unit([sol.derecha,-sol.frente,sol.altura])
const fr=(v)=>{let x=unit(cross([0,0,1],v)),y=cross(v,x);return {x,y,v}}
function calcMap(v,dx,dy,w,h,S,t){
 const depth=new Float32Array(w*h).fill(-5000),index=new Int32Array(w*h).fill(-1)
 const {x,y}=fr(v)
 let i=-1
 for(const a of P){
    i++
    const px=dot(x,a.p)*S+dx,py=dy-dot(y,a.p)*S,pz=dot(v,a.p)
    const r=(t===1?a.rad:a.rad*1.02)*S;
    const left=max(0,Math.ceil(px-r)),right=min(w-1,floor(px+r)),lo=max(0,Math.ceil(py-r)),hi=min(h-1,floor(py+r))
    for(let b=lo;b<=hi;b++){
       const dv=(b-py)**2;
       for(let l=left;l<=right;l++){
          const sq=r*r-dv-(l-px)**2
          if(sq<0)continue
          let z=pz+.8*sqrt(sq)/S
          const q=b*w+l
          if(z>depth[q]){depth[q]=z;index[q]=i}
       }
    }
 }
 return {w,h,x,y,v,S,dx,dy,index,depth}
}
const sources=[L,unit([.09,.11,1]),unit([.94,-.16,.55]),unit([-.65,-.84,.64])]
const maps=sources.map((v,i)=>calcMap(v,180,265,360,368,1.52,1))
function lit(map,pt,id){
 const {w,h,x,y,v,S,dx,dy,index,depth}=map
 const ix=round(dot(x,pt)*S+dx),iy=round(dy-dot(y,pt)*S),z=dot(v,pt),q=ix+w*iy
 // Compensar el espesor de la ramita al tomar la luz desde su centro.
 const bias=P[id].k ? .54 : 0
 let f=0
 for(let k of [0,1,-1,w,-w]){
   const dist=depth[q+k]-z-bias
   f+=dist<1.04?1:dist<3?.63:dist<5?.33:dist<13?.13:0
 }
 return f/5
}
let palette={
  leaves:[[11,17,16],[24,34,20],[42,59,19],[73,88,19],[116,122,23],[155,145,27],[191,169,36],[232,199,60],[252,224,93],[255,239,154]],
  wood:[[19,14,12],[41,28,17],[62,40,21],[83,55,29],[105,74,39],[123,90,56],[153,117,80],[171,130,79],[193,152,97],[218,177,118]]
}
if(type==='pino')palette.leaves=[[11,19,19],[21,35,30],[31,52,36],[44,71,39],[67,95,43],[96,122,53],[131,149,64],[181,184,83],[218,210,102],[249,237,149]]
if(type==='abedul')palette.leaves=[[19,24,12],[39,48,12],[69,74,17],[93,110,16],[143,137,30],[173,164,37],[215,182,31],[236,215,59],[255,231,101],[255,241,151]]
function color(t,arr){
 const d=sat(t,.0,.9999)*(arr.length-1),a=floor(d)
 return mix(arr[a],arr[a+1],d-a)
}
function illuminate(){
 for(let k=0;k<P.length;k++){
   const a=P[k],p=a.p
   const [sun,sky,right,left]=maps.map(m=>lit(m,p,k))
   const ambient=sky*.53+right*.26+left*.21
   const N=dot(a.n,L)
   if(a.k){
      const shine=pow(sat(.28+N*.72),1.16)
      const base=.115+.185*ambient+.044*sky+.046*(a.clr-.4)
      const radiance=base*.84+(.082+shine*.393)*sun**1.48
      const gain=sat(a.d,.21,1.4)*(type==="pino" ? .93 : 1)
      const rgb=color(radiance*gain,palette.leaves)
      let stain=31*(a.clr-.55);if(key==="r2"||key==="j1"||key==="a2"){rgb[0]*=.81;rgb[1]*=.95;rgb[2]+=4}if(key==="r3"||key==="a1"){rgb[0]*=1.025;rgb[1]*=.91;rgb[2]*=.92}
      a.color=[sat(rgb[0]+stain*.9,4,255),sat(rgb[1]-stain*.15,7,255),sat(rgb[2]-stain*.18,0,255)]
   }else{
      const highlight=sat(.24+N*.76)
      const radiance=(.087+.125*ambient+.105*right+.064*sky+highlight*(.315+.19*sun)+sun*.097)*(.37+.63*sat(p[2]/10))
      a.color=color(radiance*a.d*(.71+.29*sat(p[2]/16)),palette.wood); if(type==="abedul"){const [x,y,z]=p;const bark=(z+.13*y+sin(x*.57)*.46),scars=sin(bark*.91)+.65*cos(bark*2.67+x*.5)+.38*cos(bark*5.6+y*.82);const v=sat(.33+.39*highlight+.14*sun+.21*ambient+.26*(a.d-1)+.15*a.n[1])*(.32+.68*sat(z/12));if(scars<1.05 && z>0)a.color=mix(a.color,[v*269,v*246,v*211],sat(1-(scars-.68)*3.16)*sat(a.rad*5-1.))} if(p[2]<6 && (p[0]*p[0]+p[1]*p[1])>136) a.color=mix(a.color,[55,65,12],.38*sat(1-p[2]/6))
   }
 }
}
// Tras resolver la cobertura a 4x, descartar píxeles opacos desconectados.
// En la copa, cerrar poros de una o dos celdas y limitar brillos aislados.
// El contorno continuo, los huecos de rama y la corteza quedan intactos.
function finishLeaves(rgba,foliage,width){
 const steps=[-width,-1,1,width]
 const ring=[...steps,-width-1,-width+1,width-1,width+1]
 const solid=i=>rgba[4*i+3]>=128
 const inside=i=>solid(i) && foliage[i]
 const value=i=>.21*rgba[i*4]+.72*rgba[i*4+1]+.07*rgba[i*4+2]
 const output=Buffer.from(rgba)
 for(let i=width+1;i<foliage.length-width-1;i++){
   if(solid(i)&&!ring.some(d=>solid(i+d))){
     output.fill(0,4*i,4*i+4)
     continue
   }
   if(inside(i)){
     if(!ring.every(d=>inside(i+d)))continue
     const limit=14+max(...ring.map(d=>value(i+d)))
     const here=value(i)
     if(here>limit){
       for(let c=0;c<3;c++)output[4*i+c]=round(rgba[4*i+c]*limit/here)
     }
     continue
   }
   if(solid(i))continue
   if(!steps.some(d=>inside(i+d)))continue
   const gaps=steps.filter(d=>!inside(i+d))
   if(gaps.length>1)continue
   if(gaps.length===1){
     const j=i+gaps[0]
     if(solid(j) || !steps.every(d=>j+d===i||inside(j+d)))continue
   }
   const rim=steps.map(d=>i+d).filter(inside).sort((a,b)=>value(a)-value(b))
   rgba.copy(output,i*4,rim[1]*4,rim[1]*4+3)
   output[i*4+3]=255
 }
 return output
}
// Realzar las crestas iluminadas y el envés de cada masa según su relieve.
function edgeGain(point,sol,sombra){
 if(!point.k)return sol>2 ? .76 : 1
 if(sombra<-4.5)return .76
 if(sol<-6 && point.color[1]>76)return 1.18
 return sol>3.8 ? .87 : 1
}
function view(deg){
 const angle=deg/180*PI
 const S=4,width=192,height=192,ax=96,ay=164
 const {w,index,depth}=calcMap([0,-cos(angle),sin(angle)],S*ax,S*ay,S*width,S*height,S,0)
 const rgba=Buffer.alloc(width*height*4),foliage=new Uint8Array(width*height)
 let top=height,bottom=0,left=width,right=0,wood=0,leaves=0,uncovered=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    let sample=[0,0,0],n=0,leavesN=0,woodN=0
    for(let v=0;v<S;v++)for(let u=0;u<S;u++){
      const q=(j*S+v)*w+i*S+u,id=index[q]
      if(id<0)continue
      const a=P[id]
      const offset=S*(1-w)
      const outline=edgeGain(a,depth[q+offset]-depth[q],depth[q-offset]-depth[q])
      for(let k=0;k<3;k++)sample[k]+=a.color[k]*outline
      n++
      if(a.k)leavesN++
      else woodN++
    }
    if(n<3)continue
    const z=(i+j*width)*4
    for(let k=0;k<3;k++)rgba[z+k]=sat(round((sample[k]/n-62)*1.18+62),0,255)
    rgba[z+3]=round(255*sat((n-2.5)/(S*S-4)))
    foliage[z/4]=leavesN>woodN?1:0
    if(n>7){
      if(woodN>leavesN)wood++;else leaves++
      if(woodN>leavesN&&Math.abs(i-ax)<13&&j>ay-50)uncovered++
      top=min(top,j);bottom=max(bottom,j);left=min(left,i);right=max(right,i)
    }
 }
 const raw={width,height,channels:4}
 const stats={deg,wood,leaves,uncovered,top,bottom,left,right,crownTop:ay-top};
 return {rgba:finishLeaves(rgba,foliage,width),raw,ax,ay,stats}
}

;(async()=>{
  fs.mkdirSync(dir,{recursive:true})
  illuminate()
  const results=[]
  for(const deg of [30,22]){
   const {rgba,raw,ax,ay,stats}=view(deg)
   assert(stats.top>1&&stats.bottom<191&&stats.left>1&&stats.right<191,JSON.stringify(stats))
   results.push(stats)
   await sh(rgba,{raw}).png().withMetadata({density:96,orientation:1}).toFile(dir+'/'+key+'-'+deg+'.png')
  }
  fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify(results));console.log(key,results.map(a=>[a.crownTop,a.wood,a.leaves]))
})()
