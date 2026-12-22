'use strict'
const {create,unit,sum,per,sub,mix,cross,dot,sat}=require('./botanica.cjs')
const dir=__dirname+'/sprites'
const key=process.argv[2],args=require('./tipos.json')[key],type=args[0],sh=require('../../../series/node_modules/sharp')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {round,min,max,sqrt,sin,cos,floor,pow,PI}=Math
const P=create(...args)
const L=unit([-.84,-.46,1])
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
const sources=[L,unit([.09,.11,1]),unit([.68,-.83,.55]),unit([-.94,.04,.52])]
const maps=sources.map((v,i)=>calcMap(v,180,265,360,368,1.52,1))
function lit(map,pt,id){
 const {w,h,x,y,v,S,dx,dy,index,depth}=map
 const ix=round(dot(x,pt)*S+dx),iy=round(dy-dot(y,pt)*S),z=dot(v,pt),q=ix+w*iy
 let f=0
 for(let k of [0,1,-1,w,-w]){
   const dist=depth[q+k]-z
   f+=dist<1.04?1:dist<3?.63:dist<5?.33:dist<13?.13:0
 }
 return f/5
}
let palette={
  leaves:[[11,17,12],[25,36,13],[48,62,14],[80,91,14],[123,127,20],[166,155,22],[202,178,35],[241,206,55],[253,227,73],[255,239,134]],
  wood:[[19,14,12],[41,28,17],[62,40,21],[83,55,29],[105,74,39],[123,90,56],[153,117,80],[185,148,97],[221,188,131],[251,218,151]]
}
if(type==='pino')palette.leaves=[[11,19,19],[22,37,26],[35,54,33],[49,73,34],[72,97,44],[101,125,52],[126,144,59],[177,183,76],[218,210,88],[249,237,149]]
if(type==='abedul')palette.leaves=[[19,24,12],[39,48,12],[69,74,17],[93,110,16],[143,137,30],[173,164,37],[215,182,31],[236,215,59],[255,231,101],[255,241,151]]
function color(t,arr){
 const d=sat(t,.0,.9999)*(arr.length-1),a=floor(d)
 return mix(arr[a],arr[a+1],d-a)
}
function illuminate(){
 for(let k=0;k<P.length;k++){
   const a=P[k],p=a.p
   const [sun,sky,right,left]=maps.map(m=>lit(m,p,k))
   const ambient=sky*.47+right*.28+left*.25
   const N=dot(a.n,L)
   if(a.k){
      const shine=pow(sat(.28+N*.72),1.3)
      const base=.073+.19*ambient+.046*sky+.05*(a.clr-.4)
      const radiance=base*.79+(.107+shine*.51)*sun
      const gain=sat(a.d,.21,1.4)*(type==="pino"?1.01:1)
      const rgb=color(radiance*gain,palette.leaves)
      let stain=31*(a.clr-.55);if(key==="r2"||key==="j1"||key==="a2"){rgb[0]*=.81;rgb[1]*=.95;rgb[2]+=4}if(key==="r3"||key==="a1"){rgb[0]*=1.025;rgb[1]*=.91;rgb[2]*=.92}
      a.color=[sat(rgb[0]+stain*.9,4,255),sat(rgb[1]-stain*.15,7,255),sat(rgb[2]-stain*.18,0,255)]
   }else{
      const highlight=sat(.24+N*.76)
      const radiance=(.087+.125*ambient+.119*left+.058*sky+highlight*(.331+.21*sun)+sun*.103)*(.37+.63*sat(p[2]/10))
      a.color=color(radiance*a.d*(.71+.29*sat(p[2]/16)),palette.wood); if(type==="abedul"){const [x,y,z]=p;const bark=(z+.13*y+sin(x*.57)*.46),scars=sin(bark*.91)+.65*cos(bark*2.67+x*.5)+.38*cos(bark*5.6+y*.82);const v=sat(.33+.39*highlight+.14*sun+.21*ambient+.26*(a.d-1)+.15*a.n[1])*(.32+.68*sat(z/12));if(scars<1.05 && z>0)a.color=mix(a.color,[v*269,v*246,v*211],sat(1-(scars-.68)*3.16)*sat(a.rad*5-1.))} if(p[2]<6 && (p[0]*p[0]+p[1]*p[1])>136) a.color=mix(a.color,[55,65,12],.38*sat(1-p[2]/6))
   }
 }
}
function view(deg){
 const angle=deg/180*PI
 const S=4,width=192,height=192,ax=96,ay=164
 const {w,h,index,depth}=calcMap([0,-cos(angle),sin(angle)],S*ax,S*ay,S*width,S*height,S,0)
 const rgba=Buffer.alloc(width*height*4)
 let top=height,bottom=0,left=width,right=0,wood=0,leaves=0,uncovered=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    let sample=[0,0,0],n=0,leavesN=0,woodN=0,highest=-1
    for(let v=0;v<S;v++)for(let u=0;u<S;u++){
      const q=(j*S+v)*w+i*S+u,id=index[q]
      if(id<0)continue
      const a=P[id]
      const other=depth[q-S*w-S]
      const outline=other-depth[q]>2?.76:1
      for(let k=0;k<3;k++)sample[k]+=a.color[k]*outline
      n++
      if(a.k)leavesN++
      else woodN++
    }
    if(n<3)continue
    const z=(i+j*width)*4
    for(let k=0;k<3;k++)rgba[z+k]=sat(round((sample[k]/n-62)*1.18+62),0,255)
    rgba[z+3]=round(255*sat((n-2.5)/(S*S-4)))
    if(n>7){
      if(woodN>leavesN)wood++;else leaves++
      if(woodN>leavesN&&Math.abs(i-ax)<13&&j>ay-50)uncovered++
      top=min(top,j);bottom=max(bottom,j);left=min(left,i);right=max(right,i)
    }
 }
 const raw={width,height,channels:4}
 const stats={deg,wood,leaves,uncovered,top,bottom,left,right,crownTop:ay-top};
 return {rgba,raw,ax,ay,stats}
}

;(async()=>{
  fs.mkdirSync(dir,{recursive:true})
  illuminate()
  const results=[]
  for(const deg of [30]){
   const {rgba,raw,ax,ay,stats}=view(deg)
   assert(stats.top>1&&stats.bottom<191&&stats.left>1&&stats.right<191,JSON.stringify(stats))
   results.push(stats)
   await sh(rgba,{raw}).png().withMetadata({density:96,orientation:1}).toFile(dir+'/'+key+'-'+deg+'.png')
  }
  fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify(results));console.log(key,results.map(a=>[a.crownTop,a.wood,a.leaves]))
})()
