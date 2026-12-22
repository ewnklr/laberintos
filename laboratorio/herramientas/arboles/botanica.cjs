'use strict'
const {cos,sin,sqrt,PI,hypot,round,min,max,exp,pow,floor,abs}=Math
const tau=2*PI, sat=(a,x=0,y=1)=>min(y,max(x,a))
const sum=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],per=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const sub=(a,b)=>sum(a,per(b,-1))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>per(a,1/Math.max(.00001,hypot(...a)))
const mix=(a,b,k)=>sum(per(a,1-k),per(b,k))
let seed=34193
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const r=(a,b)=>a+(b-a)*rng(), jitter=()=>r(-1,1)
const vec=()=>unit([jitter(),jitter(),jitter()])
const rays=[]
function put(p,rad,n,k,d,clr=0){
  if(p[2]<-.22)return
  rays.push({p,rad,n,k,d,clr})
}
const frame=(D,prior)=>{let V=unit(cross(D,prior||[1,0,0]));return [unit(cross(V,D)),V]}
const spl=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
function wood(knots,n=0){
 knots=knots.map(([x,y,z,r])=>[x,y,z,r*(r>4?.8:r>1?.85:1)])
 let ha=r(0,tau),hb=r(0,tau),hc=r(0,tau),path=[]
 const maxRad=max(...knots.map(a=>a[3]))
 const grooves=round(max(5,maxRad*1.65))
 for(let j=1;j<knots.length;j++){
    let a=knots[max(0,j-2)],b=knots[j-1],c=knots[j],d=knots[min(j+1,knots.length-1)]
    let samples=Math.ceil(hypot(...sub(b,c))/.39)
    for(let l=0;l<samples;l++)path.push(a.map((v,k)=>spl(v,b[k],c[k],d[k],l/samples)))
 }
 path.push(knots.at(-1))
 let prev=null,L=0
 for(let j=0;j<path.length;j++){
   let knot=path[j],pos=knot.slice(0,3),radius=max(.07,knot[3]),D=unit(sub(path[min(j+1,path.length-1)],path[max(j-1,0)]))
   if(j)L+=hypot(...sub(knot,path[j-1]))
   let [u,v]=frame(D,prev|| (abs(D[0])>.88?[0,1,0]:[1,0,0]))
   prev=u
   const count=Math.ceil(tau*radius/.41)
   for(let l=0;l<count;l++){
     let theta=tau*l/count
     let normal=sum(per(u,cos(theta)),per(v,sin(theta)))
     let phi=theta+.020*L+.081*sin(L*.23+ha)+.027*sin(L*.54+hb)+.102*cos(theta*4+L*.06+hb)
     let ridges=sin(grooves*phi+hb+sin(phi*4+L*.17)),crack=cos(phi*grooves*1.83+L*.1+hc+sin(L*.5+phi*7))
     let g=.11*cos(5*theta+.035*L+ha)+.061*sin(3*theta-L*.09+hb)
     let rr=radius*(1+g)+min(radius*.1,.65)*ridges+.154*crack+.07*jitter()
     let color=1+.33*ridges+.2*crack+.2*sin(L*.26+phi*5)+.27*jitter()
     if(crack<-.79||ridges<-.86)color*=.66
     if(ridges>.87&&crack>.2)color*=1.4
     const p=sum(pos,per(normal,max(.04,rr)))
     put(p,sat(radius*.51,.26,.46),unit(sum(normal,per(vec(),.15))),0,color,0)
   }
 }
}
function line(a,b,ra,rb,warp=.095){
 const mag=hypot(...sub(a,b))*warp,n=sqrt(hypot(...sub(a,b)))
 const p=[...a,ra],q=[...b,rb]
 let path=[p]
 for(let t of [.23,.46,.66,.84]){
  let m=sum(mix(a,b,t),per(vec(),mag*r(.2,1)))
  path.push([...m,ra+(rb-ra)*t])
 }
 path.push(q)
 wood(path)
}
function leaves(C,S,warm,droop=false){
 const B=round(S[0]*S[1]*S[2]*.17)
 for(let i=0;i<B;i++){
   const av=vec(),u=rng()**.38
   const d=av.map((a,j)=>a*S[j]*u)
   const pos=sum(C,d)
   if(pos[2]<0)continue
   // Una ramita comparte orientación, valor y color. Los brotes cortos
   // describen su contorno sin convertir cada hoja en un reflejo.
   const normal=unit(sum([av[0],av[1],av[2]*1.15+.23],per(vec(),.30)))
   const tone=r(.84,1.07)*(1+av[2]*.046)
   const s=r(.84,1.13)*(droop ? .76 : 1)
   for(let b=0;b<5;b++){
      const offset=vec()
      offset[2]=droop ? offset[2]-.23 : offset[2]*.7+.32
      const xy=sum(pos,per(offset,r(.19,droop ? 1.02 : 1.51)))
      const N=unit(sum(sum(normal,per(offset,.21)),[0,0,r(-.16,.23)]))
      const col=tone*r(.947,1.028)
      const rad=s*r(.70,1.10)
      put(xy,rad,N,1,col,warm+.047*jitter())
      put(sum(xy,per(offset,.64)),rad*.77,N,1,col*1.04,warm+.047*jitter())
   }
   put(pos,s*1.85,normal,1,.86*tone,warm)
 }
}
function bough(bud,rx,ry,rz,warm){
 const num=round(2+(rx*ry*rz)**.333*.65)
 const phase=r(0,tau)
 for(let j=0;j<num;j++){
    let a=phase+j*2.39996,b=j/(num-1),h=1-b*1.57,x=cos(a)*sqrt(1-h*h),y=sin(a)*sqrt(1-h*h)
    let L=sum(bud,[x*rx*r(.62,1.03),y*ry*r(.62,1.04),h*rz*.83])
    const size=r(.31,.51)
    let start=sum(bud,[0,0,-rz*.78])
    line(start,L,min(1,rx*.11),.19,.13)
    leaves(L,[rx*size,ry*size,rz*size],warm+r(-.2,.15))
 }
 leaves(bud,[rx*.63,ry*.69,rz*.61],warm-.1)
}
function form(){
 wood([[0,0,-3,14],[-1,0,4,14],[-1,-1,9,11],[-3,0,17,10],[-.5,-1,23,11.9],[6,0,31,10.2],[10,1,38,10],[8,2,44,9],[6,2,50,8.7],[6,2,54,9.2],[11,4,60,7],[14,5,68,6.1],[14,3,76,5.8],[11,4,83,4.8],[14,3,89,4],[12,5,96,3.2],[6,6,102,1.8],[9,8,108,.5]])
 for(let j=0;j<14;j++){
    let angle=j*tau/14+r(-.1,.1),len=r(20,34),ex=cos(angle),ey=sin(angle)
    let root=(dist,z,rad,wob=0)=>[ex*dist+ey*wob-1,ey*dist*.49-ex*wob,z,rad]
    let t=r(.5,1.12)
    wood([root(6,r(7,19),4*t,-1),root(11,r(5,8),4.1*t,1),root(17,r(2,4),3*t,-1),root(len*.79,1.25,1.9*t,2),root(len,.96,.72*t,0),root(len*1.13,.17,.13*t,1)])
 }
 // Branches overlap and fork in three dimensions.
 const paths=[
 [[6,2,41,6],[2,-6,48,4.7],[3,-9,53,4.1],[-3,-11,57,3.4],[-9,-10,58,2.2],[-13,-9,57,.8]],
 [[7,1,35,4],[15,-3,39,3],[20,-6,43,1.8],[21,-6,49,1.1],[19,-6,50,.4]],
 [[6,3,46,3.5],[0,1,43,3.2],[-5,1,46,2.4],[-10,2,51,1.5],[-17,1,54,.4]],
 [[30,-6,55,1.9],[30,-8,63,1.3],[33,-10,65,1],[36,-10,65,.4]],
 [[-23,-4,62,1.8],[-28,-6,64,1.2],[-32,-6,61,.8],[-33,-7,58,.35]],
 [[-2,-6,20,4],[1,-8,24,3.7],[6,-8,28,3],[11,-6,31,1]],
 [[-2,-5,21,3],[-10,-5,13,3.7],[-13,-4,8,2.8],[-19,-4,5,2.4],[-26,-5,4,.92],[-36,-6,.25,.2]],
 [[5,1,46,7],[-1,0,53,6.2],[-5,-1,57,5],[-14,-2,58,4.7],[-23,-3,62,3.8],[-29,-6,70,2.4],[-42,-7,72,1.8],[-48,-7,68,1],[-55,-8,69,.3]],
 [[-20,-3,62,3.2],[-25,-3,58,3.1],[-34,-4,57,2.3],[-38,-8,53,2.55],[-44,-9,46,1.86],[-53,-13,42,.96]],
 [[-26,-6,68,3],[-29,-6,76,2.8],[-33,-11,81,2.4],[-39,-14,88,1.4],[-38,-18,93,.5]],
 [[8,2,37,6],[14,1,47,5.5],[21,2,50,4.6],[29,0,55,3.8],[35,0,55,3.1],[41,0,61,2.1],[46,-1,68,1.4],[52,-3,72,.3]],
 [[26,0,54,3.5],[33,-4,52,2.8],[38,-5,48,2],[48,-7,49,1.4],[53,-9,46,.4]],
 [[7,0,50,5],[3,9,60,4.8],[-4,16,65,3.8],[-14,21,69,3.1],[-16,27,76,1.7],[-28,31,82,.45]],
 [[-15,24,73,2.4],[-21,24,74,2],[-33,24,67,1.5],[-44,24,69,.45]],
 [[8,4,58,6],[10,17,67,5],[7,24,77,4.3],[9,28,85,3.4],[3,35,91,2.3],[6,41,96,.3]],
 [[8,23,75,3.3],[15,24,80,3.1],[24,27,83,2.5],[31,29,81,2],[40,29,86,.5]],
 [[14,4,67,4.9],[23,6,72,4.5],[26,3,78,3.6],[31,2,86,3.1],[37,3,90,2.4],[44,5,97,.45]],
 [[13,5,79,3],[5,-1,85,3.5],[-3,-6,87,2.6],[-9,-12,91,1.5],[-17,-13,99,.4]],
 [[12,3,89,3],[20,2,94,2.9],[24,-3,100,2],[32,-3,103,.5]],
 [[13,4,68,4.7],[9,-6,73,4],[1,-9,72,3.3],[-6,-17,74,2.9],[-16,-23,74,2.4],[-20,-29,77,1.6],[-30,-37,78,.4]],
 [[11,4,63,4.1],[17,-7,65,3.4],[20,-15,68,2.7],[26,-21,69,2],[32,-29,75,.6]],
 [[12,2,80,3.2],[8,-9,83,2.8],[9,-18,91,2],[6,-27,93,1.1],[11,-29,101,.4]]
 ]
 paths.forEach(p=>wood(p))
 const clusters=[
 [-47,-8,74,16,16,10,.66],[-59,-7,68,13,12,10,.52],[-53,-13,42,14,12,10,.15],[-36,-16,55,10,12,10,.33],[-37,-15,89,17,15,13,.74],
 [48,-3,77,14,16,13,.27],[53,-7,49,11,11,10,.11],[39,-5,56,11,12,9,.23],
 [-27,28,90,22,18,15,.45],[-47,26,71,16,17,10,.41],[-13,37,75,17,13,14,.1],
 [4,37,101,19,17,14,.49],[36,27,90,18,15,14,.22],[10,20,90,15,16,11,.42],
 [36,4,97,17,16,14,.29],[9,6,114,20,20,13,.82],[-12,-10,104,16,14,13,.83],[23,-9,108,15,14,12,.58],
 [-10,-30,83,14,15,12,.48],[-31,-33,78,16,14,10,.63],[31,-25,78,14,14,11,.19],[6,-24,101,19,14,14,.66],
 [18,-25,72,11,12,9,.23],[-22,-2,81,16,13,13,.52],[4,2,88,13,14,15,.41]
 ]
 for(const [x,y,z,w,d,h,warm] of clusters)bough([x,y,z],w,d,h,warm)
 return rays
}
function roots(count,maxLen,rad){
 for(let j=0;j<count;j++){
   const a=tau*(j+r(-.2,.2))/count,c=cos(a),s=sin(a),l=maxLen*r(.45,1.05),w=rad*r(.7,1.25)
   wood([[c*w,s*w,rad*3.3,w],[c*4,s*3,4,w],[c*l*.56+jitter(),s*l*.39,1.6,w*.5],[c*l*.8,s*l*.6,.6,w*.27],[c*l,s*l*.73,.2,.24]])
 }
}
function pino(){
 const lean=r(-3,4)
 const core=t=>[sin(t*.079)*.59+lean*t/150,cos(t*.048)*.77,t]
 wood([[0,0,-1,7.2],[0,0,5,5.7],...[13,32,55,76,100,117,129,139,150].map(t=>[...core(t),.49+4.8*(1-t/158)])])
 roots(10,20,2.9)
 function fan(attach,h,l,a,tone){
    const ex=cos(a),ey=sin(a)
    const q=(length,wob,z)=>sum(attach,[ex*length-wob*ey,ey*length+wob*ex,z])
    const down=r(.28,.56),curve=r(.58,1.1)
    const loc=u=>q(u*l,sin(u*3.18)*curve*l*.077,l*(-down*u+.17*u**3+u**7*.085))
    const width=.44+l*.027
    wood([0,.18,.53,.77,.9,1].map(t=>[...loc(t),width*(1.09-t)+.08]))
    const groups=Math.ceil(l*.65)
    for(let v=1;v<=groups;v++){
      const t=v/groups,side=v%2?1:-1
      const junction=loc(t)
      const size=(sin(t*PI)*.75+.39)*(l*.18+1.2)*r(.56,1.24)
      const forward=r(.38,.82)*size
      const dv=r(.48,.88)*size*side
      const drop=r(.49,1.35)*size
      const b=[forward*ex-dv*ey,forward*ey+dv*ex,-drop]
      const spread=unit([-b[1],b[0],0])
      // Las acículas forman abanicos. Cada hilera se oscurece al caer.
      const sat0=(.69+tone*.35)*r(.86,1.05)
      const normal=unit([ex+spread[0]*side*.6,ey+spread[1]*side*.6,.80])
      const n=round(size*2.9)+5
      for(let j=0;j<=n;j++){
        let t0=j/n
        let tip=sum(junction,per(b,t0));tip[2]+=sin(t0*PI)*size*.17
        const side2=j%2===0?-1:1
        let shoot=sum(per(spread,side2*r(.56,1.71)),[ex*.78,ey*.78,r(-.69,1.27)+t*.53])
        const leaf=unit(sum(normal,[r(-.13,.13),r(-.13,.13),jitter()*.13]))
        const g=(.995+.085*jitter()-.26*t0+.04*t)*sat0
        put(tip,1.04,leaf,1,g*.80,tone)
        for(let f=1;f<=3;f++)put(sum(tip,per(shoot,f/3)),r(.60,.86),leaf,1,g*(.90+f*.041),tone)
      }
    }
 }
 let phi=rng()*tau
 for(let j=0;j<16;j++){
   const h=45+6.53*j+r(-1.8,1.8),length=4+42*(1-j/16)**.77
   phi+=2.4
   const n=round(r(5.4,7.9))
   for(let i=0;i<n;i++){
     if(rng()<.18&&j<11)continue
     fan(core(h+r(-2,2)),h,length*r(.64,1.17),phi+tau*(i+r(-.24,.24))/n,r(.57,.96))
   }
 }
 for(let q=0;q<10;q++){
  const p=core(r(14,38)),a=r(0,tau),l=r(6,19)
  line(p,sum(p,[l*cos(a),l*sin(a),-l*r(.3,.88)]),1.06,.13,.15)
 }
 for(let i=0;i<13;i++)fan(core(143+r(0,6)),146,r(1.7,5),i*2.4,.8)
 return rays
}
function abedul(){
 const c=r(-7,7)
 const trunk=t=>[Math.sin(t*.065)*1.55+c*t/120,0,t]
 wood([[0,0,-1,4.3],[0,0,6,3.6],...[14,25,38,49,60,69,79,87,99,112,118].map(z=>[...trunk(z),.59+2.78*(1-z/120)])])
 roots(8,14,2)
 const stem2=t=>[trunk(18)[0]+t*24+1.58*sin(t*10),-5*t,18+83*t]
 wood([0,.1,.25,.35,.52,.7,.85,1].map(t=>[...stem2(t),2.31*(1-t)+.49]))
 const high=[]
 for(let i=0;i<24;i++){
   const t=i/24, a=i*2.4+r(-.35,.35)
   const l=r(.69,1.21)*(17+15*sin(t*PI)-9*t)
   let pt=i%4===1?stem2(.36+.6*t):trunk(45+64*t+r(-4,3))
   const h=r(14,29)-t*8
   const v=[cos(a)*l,sin(a)*l,h]
   const end=sum(pt,v)
   const fork=sum(mix(pt,end,.52),per(vec(),l*.116))
   const bif=sum(fork,[cos(a+1.03)*l*.53,sin(a+1.03)*l*.53,9])
   line(pt,fork,1.45-t*.5,.77)
   line(fork,end,.9,.2,.12)
   line(fork,bif,.69,.17,.1)
   for(const [k,z] of [end,bif].entries()){
     const w=(k?.75:1)*r(6.5,10.4)
     const tint=r(.37,.99)
     leaves(z,[w,w*.88,w*.75],tint)
     for(let count=0;count<3;count++){
       const b=a+r(-1.44,1.44)
       const dp=sum(z,[cos(b)*.69*w,sin(b)*.69*w,0])
       const dz=r(8,19)
       let endtip=sum(dp,[cos(b)*3,sin(b)*3,-dz])
       line(z,endtip,.36,.115,.06)
       for(let j=0;j<7;j++){
         const pos=mix(dp,endtip,j/7)
         leaves(pos,[2.84-j*.23,2.6-j*.19,2.96-j*.12],tint-.1,true)
       }
     }
   }
 }
 leaves(trunk(118),[9.5,9.6,10],.9)
 return rays
}
function create(species,number,azimuth=0,width=1,height=1){
 seed=number;rays.length=0
 if(species==='roble')form()
 if(species==='pino')pino()
 if(species==='abedul')abedul()
 const a=azimuth*PI/180
 const turn=([x,y,z])=>[x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z]
 for(const obj of rays){
    const [x,y,z]=turn(obj.p)
    obj.p=[x*width,y*width,z*height]
    obj.n=turn(obj.n)
    obj.rad*=Math.max(.58,Math.sqrt(height*width))
 }
 return rays
}
module.exports={create,unit,sum,per,sub,mix,cross,dot,sat}
