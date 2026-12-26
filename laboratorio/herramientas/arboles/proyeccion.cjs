'use strict'
const {create,unit,mix,cross,dot,sat}=require('./botanica.cjs')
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
const palette={
  leaves:[[16,20,16],[30,37,22],[49,59,26],[69,82,26],[94,105,26],[127,124,22],[166,151,27],[206,176,32],[235,203,45],[255,232,87]],
  wood:[[19,14,12],[41,28,17],[62,40,21],[83,55,29],[105,74,39],[123,90,56],[153,117,80],[171,130,79],[193,152,97],[218,177,118]]
}
if(type==='pino')palette.leaves=[[12,19,23],[15,28,30],[17,39,40],[20,51,48],[23,63,54],[29,74,56],[45,90,53],[99,123,45],[177,164,39],[247,214,61]]
if(type==='abedul')palette.leaves=[[17,23,15],[29,38,17],[46,53,15],[74,76,17],[103,101,19],[142,125,26],[185,155,23],[220,179,31],[254,217,69],[255,241,145]]
function color(t,arr){
 const d=sat(t,.0,.9999)*(arr.length-1),a=floor(d)
 return mix(arr[a],arr[a+1],d-a)
}
function barkColor(point,radiance,highlight,sun,ambient){
 const [x,y,z]=point.p
 let rgb=color(radiance*point.d*(.71+.29*sat(z/16)),palette.wood)
 if(type==='abedul'&&z>0){
   const bark=z+.13*y+sin(x*.57)*.46
   const scars=sin(bark*.91)+.65*cos(bark*2.67+x*.5)+.38*cos(bark*5.6+y*.82)
   const v=sat(.29+.46*highlight+.12*sun+.17*ambient+.19*(point.d-1)+.09*point.n[1])*(.36+.64*sat(z/9))
   const white=sat(1-(scars-.59)*2.81)*sat(point.rad*6.3-.41)*(.68+.31*highlight)
   rgb=mix(rgb,[v*253,v*236,v*213],white)
 }
 if(z<6&&x*x+y*y>136)rgb=mix(rgb,[55,65,12],.38*sat(1-z/6))
 return rgb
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
      const exposure=type==='pino'?1:.9+.16*sat((p[0]+p[2]*.42)/32)
      const radiance=(base*.84+(.082+shine*.393)*sun**1.48)*exposure
      const gain=sat(a.d,.21,1.4)*(type==='pino' ? .93 : 1)
      const rgb=color(radiance*gain,palette.leaves)
      const stain=(type==='pino'?6:31)*(a.clr-.55)
      if(['r4','p4','a4','j5'].includes(key)){
        rgb[0]*=.75
        rgb[1]*=.98
        rgb[2]+=3
      }
      if(['r2','j1','a2','r5'].includes(key)){
        rgb[0]*=.81
        rgb[1]*=.95
        rgb[2]+=4
      }
      if(key==='r3'||key==='a1'){
        rgb[0]*=1.025
        rgb[1]*=.91
        rgb[2]*=.92
      }
      a.color=[sat(rgb[0]+stain*.9,4,255),sat(rgb[1]-stain*.15,7,255),sat(rgb[2]-stain*.18,0,255)]
   }else{
      const highlight=sat(.24+N*.76)
      const radiance=(.087+.125*ambient+.105*right+.064*sky+highlight*(.315+.19*sun)+sun*.097)*(.37+.63*sat(p[2]/10))
      a.color=barkColor(a,radiance,highlight,sun,ambient)
   }
 }
}
// Tras resolver la cobertura a 4x, descartar píxeles opacos desconectados.
// En la copa, reducir los picos de contraste sin suavizar los bordes.
// Conservar los huecos entre ramas y atenuar las perforaciones puntuales.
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
     const values=ring.map(d=>value(i+d)).sort((a,b)=>a-b)
     const median=.5*(values[3]+values[4])
     const here=value(i)
     const delta=here-median
     if(Math.abs(delta)>16){
       const target=here-(type==='pino' ? .2 : .41)*(delta-16*Math.sign(delta))
       for(let c=0;c<3;c++)output[4*i+c]=min(255,round(rgba[4*i+c]*target/max(1,here)))
     }
     continue
   }
   if(solid(i)||!steps.some(d=>solid(i+d)))continue
   const rim=ring.map(d=>i+d).filter(solid)
   if(rim.length<6)continue
   rim.sort((a,b)=>value(a)-value(b))
   rgba.copy(output,i*4,rim[1]*4,rim[1]*4+3)
   output[i*4+3]=rim.length>6?255:166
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
  for(const deg of [30,22,35]){
   const {rgba,raw,ax,ay,stats}=view(deg)
   assert(stats.top>1&&stats.bottom<191&&stats.left>1&&stats.right<191,JSON.stringify(stats))
   results.push(stats)
   await sh(rgba,{raw}).png().withMetadata({density:96,orientation:1}).toFile(dir+'/'+key+'-'+deg+'.png')
  }
  fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify(results));console.log(key,results.map(a=>[a.crownTop,a.wood,a.leaves]))
})()
