'use strict'
const {cos,sin,sqrt,PI,hypot,round,min,max,abs}=Math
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
let rays=[]
function put(p,rad,n,k,d,clr=0){
  if(p[2]<-.22)return
  rays.push({p,rad,n,k,d,clr})
}
const frame=(D,prior)=>{let V=unit(cross(D,prior||[1,0,0]));return [unit(cross(V,D)),V]}
const spl=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
function wood(knots){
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
 const mag=hypot(...sub(a,b))*warp
 const p=[...a,ra],q=[...b,rb]
 let path=[p]
 for(let t of [.23,.46,.66,.84]){
  let m=sum(mix(a,b,t),per(vec(),mag*r(.2,1)))
  path.push([...m,ra+(rb-ra)*t])
 }
 path.push(q)
 wood(path)
}
// Las hojas nacen en ramilletes de varias yemas. El centro oscuro es compacto,
// los bordes se abren y cada brote comparte el matiz de su rama.
function crown(center,radius,warm,stem=null){
 // Los racimos laterales comparten una base a la sombra. El hueco en
 // la horquilla deja ver la madera entre las dos ramas.
 const outward=stem&&unit(sub(center,stem))
 if(stem){
   const normal=unit([outward[0],outward[1],.34])
   for(let i=0;i<=7;i++){
     const t=i/7
     const pos=mix(center,stem,t*.62)
     pos[2]-=radius*.15
     const rad=radius*(.79-.41*t)
     put(pos,rad,normal,1,.7,warm-.12)
   }
 }
 const size=radius*r(.89,1.09)
 const n=Math.ceil(size*.51)+4,phase=r(0,tau)
 for(let k=0;k<n;k++){
   const angle=phase+2.39996*k
   const h=1-1.82*(k+.1)/n
   const len=sqrt(1-h*h)
   const axis=[cos(angle)*len,sin(angle)*len,h]
   const offset=per(axis,size*r(.53,.97))
   if(stem){
     const reach=dot(offset,outward)
     offset[0]+=outward[0]*reach*.21
     offset[1]+=outward[1]*reach*.21
     offset[2]=offset[2]*.81+reach*.14
   }
   const p=sum(center,offset)
   const rad=size*r(.31,.46)
   const tint=warm+r(-.18,.12)
   const shade=r(.86,1.08)*(1+h*.21)*(.71+.36*sat(warm))
   put(p,rad*(stem?1.08:.84),axis,1,shade*(stem ? .72 : .54),tint)
   // La orientación del ramillete mezcla el relieve local de la hoja con
   // la curvatura de la copa. Los brotes colgantes siguen su propio eje.
   const base=stem?mix(axis,unit([p[0]*.62,p[1],p[2]-78]),.23):axis
   const shoots=round(4+rad*1.81)
   for(let j=0;j<shoots;j++){
     const v=vec(),a=sum(p,per(v,rad*r(.55,.98)))
     const normal=unit(sum([base[0],base[1],base[2]+.25],per(v,.66)))
     const s=(.8+rad*r(.09,.26))*(stem?1.08:1)
     const d=shade*(stem?r(.93,1.08):r(.86,1.11))
     put(a,s*1.32,normal,1,d*(stem ? .92 : .85),tint)
     const up=unit(sum(normal,per(vec(),stem ? .34 : .47)))
     const direction=unit([jitter(),jitter(),r(.07,1)])
     for(const side of [-1,1]){
       const tip=sum(a,per(direction,side*s*.87))
       put(tip,s*.78,up,1,d*(side===1?1.14:.90),tint)
       put(sum(tip,per(up,s*.83)),s*.67,up,1,d*(side===1?1.16:.93),tint)
     }
   }
 }
 put(center,size*.48,[0,0,1],1,.54,warm)
}
function roble(joven){
 const lean=r(-6,6),twist=r(0,tau)
 const trunk=z=>[lean*z/110+2.5*sin(z*.071),2.2*(cos(z*.052)-1),z]
 const radius=z=>(joven?4:6)*(1-z/118)+.71
 wood([[0,0,-1,7.2],[0,0,4,6.3],...[9,22,32,46,58,75,91,102,115].map(z=>[...trunk(z),radius(z)])])
 roots(joven?5:9,16,2.1)
 const n=joven?8:11
 for(let i=0;i<n;i++){
   const t=i/(n-1)
   const angle=twist+i*2.39996+r(-.21,.21)
   const length=(joven?43:52)*r(.85,1.06)*(1-.63*t**2)
   const endZ=53+56*t+r(-5,6)
   const start=trunk(24+t*58+r(-3,3))
   const offset=(a,l,z)=>[cos(a)*l,sin(a)*l,z]
   const tip=sum(trunk(endZ),offset(angle,length,0))
   const fork=sum(mix(start,tip,r(.37,.57)),[r(-3,3),r(-3,3),r(-6,3)])
   line(start,fork,radius(start[2])*.65,1.81,.063)
   line(fork,tip,1.83,.46,.086)
   const warm=.37+t*.49
   const head=r(10.4,15.5)
   crown(tip,head,warm,fork)
   const side=rng()<.5?-1:1
   const forks=!joven&&i%3===0?2:1
   for(let j=0;j<forks;j++){
     const spread=angle+side*(j?-1:1)*r(.75,1.49)
     const end=sum(fork,offset(spread,r(16,28),j?r(3,14):r(18,29)))
     line(fork,end,1.24,.42,.11)
     crown(end,head*r(.63,.86),warm+r(-.11,.12),fork)
   }
 }
 crown(trunk(112),14,.87,trunk(87))
}
function roots(count,maxLen,rad){
 for(let j=0;j<count;j++){
   const a=tau*(j+r(-.2,.2))/count,c=cos(a),s=sin(a),l=maxLen*r(.45,1.05),w=rad*r(.7,1.25)
   wood([[c*w,s*w,rad*3.3,w],[c*4,s*3,4,w],[c*l*.56+jitter(),s*l*.39,1.6,w*.5],[c*l*.8,s*l*.6,.6,w*.27],[c*l,s*l*.73,.2,.24]])
 }
}
function pino(joven){
 const lean=r(-3,4)
 const core=t=>[sin(t*.079)*.59+lean*t/150,cos(t*.048)*.77,t]
 wood([[0,0,-1,5.6],[0,0,5,4.6],...[13,32,55,76,100,117,129,139,150].map(t=>[...core(t),.49+3.8*(1-t/158)])])
 roots(8,17,2.2)
 // Cada verticilo nace a la misma altura y cae hacia el extremo. El raquis
 // es continuo y de él cuelgan los ramillos con acículas a ambos lados.
 function fan(origin,l,a,tone){
   const ex=cos(a),ey=sin(a)
   const local=(dist,side,z)=>[ex*dist-ey*side,ey*dist+ex*side,z]
   const drop=r(.34,.63),bend=r(-.16,.16)
   const reach=l*(1+.17*sin(PI*sat((origin[2]-45)/100)))
   const loc=t=>sum(origin,local(reach*t,l*bend*sin(t*PI),l*(-drop*t-.087*sin(t*PI)+.078*t**6)))
   const size=.84+.056*l
   const rows=Math.ceil(l*.64)+1
   const normal=unit([ex*.74,ey*.74,1])
   for(let j=0;j<=rows;j++){
     const t=j/rows,root=loc(t),side=(j%2)*2-1
     const width=size*(.66+.48*sin(t*PI)-.4*t)
     // Un eje compacto en penumbra, brotes en el lomo, flecos oscuros debajo.
     const stem=sum(root,[0,0,-width*.64])
     put(stem,width*1.69,normal,1,tone*.82,.26)
     for(const wing of [-1,1]){
       const collar=local(.1,wing*width*1.14,-width*1.05)
       put(sum(root,collar),width*1.38,normal,1,tone*.84,.16)
       const falloff=sin(j*2.4+a+wing)
       const veil=local(width*.35,wing*width*(1.28+.45*t),-width*(1.79+.37*cos(3*t*PI+a)+.26*falloff))
       const underside=sum(root,veil)
       put(underside,width*1.05,normal,1,tone*.68,.08)
       if(falloff>.02){
         const tip=local(width*.33,width*.48*wing,-width*(.62+falloff*.71))
         put(sum(underside,tip),.51+width*.38,normal,1,tone*.73,.37)
       }
     }
     const up=unit(sum(normal,local(0,side*.52,.29)))
     const sprig=local(r(.5,1.3),side*width*.67,width*1.17)
     put(sum(root,sprig),width*.68+.47,up,1,tone*r(.89,1.48),.87)
     const len=width*r(1.37,3.51)
     const fall=local(len*r(.48,.89),side*len*r(.47,.89),-len*(j%3===1?1.39:.86))
     const steps=Math.ceil(len*1.5)
     const sun=unit(sum(normal,local(.12,.61*side,-.42)))
     const grade=r(.77,1.07)*tone
     for(let k=0;k<=steps;k++){
       const u=k/steps
       const mid=sum(root,per(fall,u))
       mid[2]+=sin(u*PI)*len*.19
       const rad=.78+width*.69*(1-u**2)
       put(mid,rad,sun,1,grade*(1.08-.32*u),.25)
       const spur=local(1.53,side*(k%2===0?2.04:-.70),r(-1.23,1.48))
       put(sum(mid,spur),rad*.81,sun,1,grade*(1.35-.51*u),.59)
     }
   }
 }
 const levels=joven?[46,69,91,111,127,141]:[45,63,81,98,113,126,137,146]
 let phase=rng()*tau
 for(const h of levels){
   phase+=2.4
   // La edad y la inclinación de la guía dejan pisos enteros en penumbra.
   const grade=.96+.13*sin(h*.21+lean*5.63)
   const n=round(r(5,7)),length=2.6+44*((150-h)/105)**.89
   for(let i=0;i<n;i++){
     const a=phase+tau*(i+r(-.19,.19))/n
     fan(core(h+r(-1.7,1.7)),length*r(.81,1.14),a,grade*r(.89,1.12))
   }
 }
 for(let i=0;i<7;i++){
   const p=core(r(13,41)),a=r(0,tau),l=r(6,14)
   line(p,sum(p,[l*cos(a),l*sin(a),-l*r(.3,.74)]),1.06,.13,.12)
 }
 for(let i=0;i<14;i++)fan(core(144+i*.6),r(1.2,4.7)*(1-i/20),i*2.4,1)
}
function abedul(joven){
 const lean=r(-8,8)
 const trunk=t=>[sin(t*.074)*2.18+lean*t/116,1.42*sin(t*.06),t]
 wood([[0,0,-1,3.86],[0,0,6,3.32],...[14,25,38,49,60,69,79,87,99,112,118].map(z=>[...trunk(z),.61+2.49*(1-z/120)])])
 roots(7,13,1.75)
 // El segundo fuste se aparta del primero. Las ramillas colgantes dejan
 // el blanco de la horquilla a la vista por debajo de los grupos de hojas.
 const forkZ=16+5*cos(lean)
 const second=t=>sum(trunk(forkZ),[t*25+7*sin(t*PI)+1.55*sin(t*10),-10*t,(105-forkZ)*t])
 if(!joven)wood([0,.12,.23,.35,.52,.7,.85,1].map(t=>[...second(t),1.71*(1-t)+.53]))
 const count=joven?10:14
 for(let i=0;i<count;i++){
   const t=i/count,angle=i*2.4+r(-.33,.33)
   const l=(joven?.87:1)*r(.82,1.24)*(18+11*sin(t*PI)-9*t)
   const stem=!joven&&i%3===1?second(.26+.63*t):trunk(33+51*t+r(-4,4))
   const tip=sum(stem,[cos(angle)*l,sin(angle)*l,r(35,47)-t*4])
   const elbow=sum(mix(stem,tip,.48),per(vec(),l*.145))
   const fork=sum(elbow,[cos(angle+1.3)*l*.55,sin(angle+1.3)*l*.55,r(12,21)])
   line(stem,elbow,1.87-t*.39,1.06,.068)
   line(elbow,tip,1.02,.33,.07)
   line(elbow,fork,.81,.28,.09)
   for(const [k,bud] of [tip,fork].entries()){
     const w=(k?.81:1)*r(6.3,9.4)
     const tint=r(.45,1.13)
     crown(bud,w,tint)
     const a=angle+r(-.88,.88)
     const tail=sum(bud,[cos(a)*6,sin(a)*6,-r(5,13)])
     line(bud,tail,.46,.16,.05)
     crown(mix(bud,tail,.59),w*.52,tint-.18)
     crown(tail,w*.31,tint-.25)
   }
 }
 crown(trunk(118),10.7,.91)
 if(!joven)crown(second(1),10.6,.84)
}
function create(species,number,azimuth=0,width=1,height=1){
 seed=number
 rays=[]
 // En tipos.json los plantines usan menos del 40 % de la altura base.
 const joven=height<.4
 if(species==='roble')roble(joven)
 if(species==='pino')pino(joven)
 if(species==='abedul')abedul(joven)
 const a=azimuth*PI/180
 const turn=([x,y,z])=>[x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z]
 // Al reducir el porte, no perder agujas de menos de un píxel ni hinchar
 // el núcleo de cada ramillete hasta ocultar las hojas de la periferia.
 const scale=sqrt(height*width)
 for(const obj of rays){
    const [x,y,z]=turn(obj.p)
    obj.p=[x*width,y*width,z*height]
    obj.n=turn(obj.n)
    obj.rad=max(obj.rad*scale,min(1,obj.rad*.56))
 }
 return rays
}
module.exports={create,unit,sum,per,sub,mix,cross,dot,sat}
