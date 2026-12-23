'use strict'
/* Pradera y río. Todas las coordenadas se expresan en píxeles del mundo. */
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')

// Las motas de suelo ocupan uno a cinco píxeles. En el tapiz común se
// hornea la dirección intermedia entre norte y diagonal, visible a la
// derecha y al frente en ambas orientaciones.
const [solX,solY] = require('./sol.cjs').direccion(22.5)
const size = 1600
const buffer = Buffer.alloc(size * size * 3)
const { floor, round, sqrt, abs, sin, min, max, PI } = Math
const clamp = (a, l=0, h=1) => min(h,max(l,a))
const lerp = (a,b,t) => a+(b-a)*t
const s = t => t*t*(3-2*t)
const ramp = (a,b,x) => s(clamp((x-a)/(b-a)))
const bell = v => max(0,1-v*v)
const inside = (x,y) => x>=0 && x<size && y>=0 && y<size
const mix = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const add = (p,d,g=d,b=d) => [p[0]+d,p[1]+g,p[2]+b]
let seed = 45271
function rand(){
  seed = (Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
}
const jitter = () => rand()+rand()+rand()-1.5
const pick = a => a[floor(rand()*a.length)]
const noiseField = Float32Array.from({length:512*512},()=>rand()*2-1)
function noise(x,y,dx,dy=dx){
  x/=dx; y/=dy
  const ix=floor(x),iy=floor(y),a=s(x-ix),b=s(y-iy)
  const row=(iy&511)*512,next=((iy+1)&511)*512,col=ix&511,right=(ix+1)&511
  return lerp(lerp(noiseField[row+col],noiseField[row+right],a),
              lerp(noiseField[next+col],noiseField[next+right],a),b)
}
function pixel(x,y,c,a=1){
  x=round(x); y=round(y)
  if(!inside(x,y) || a<=0) return
  const i=3*(x+y*size)
  for(let k=0;k<3;k++) buffer[i+k]=clamp(round(lerp(buffer[i+k],c[k],a)),0,255)
}
function write(i,r,g,b){
  buffer[i]=clamp(round(r),0,255); buffer[i+1]=clamp(round(g),0,255); buffer[i+2]=clamp(round(b),0,255)
}
function oval(x,y,w,h,c,a,edge=.7){
  for(let yy=floor(y-h);yy<=y+h;yy++) for(let xx=floor(x-w);xx<=x+w;xx++){
    const u=(xx-x)/w,v=(yy-y)/h
    pixel(xx,yy,c,a*ramp(1,edge,u*u+v*v))
  }
}
function stroke(x,y,u,v,c,a){
  const n=max(1,round(max(abs(x-u),abs(y-v))))
  for(let i=0;i<=n;i++) pixel(lerp(x,u,i/n),lerp(y,v,i/n),c,a)
}

function spline(points,u){
  let i=0
  while(i<points.length-2 && points[i+1][0]<u) i++
  const [x0,y0]=points[i], [x1,y1]=points[i+1],w=x1-x0
  const slope=j=>{
    const a=points[max(0,j-1)],b=points[min(points.length-1,j+1)]
    return points[j][2] ?? (b[1]-a[1])/(b[0]-a[0])
  }
  const t=clamp((u-x0)/w)
  return lerp(y0,y1,s(t))+w*t*(1-t)*((1-t)*slope(i)-t*slope(i+1))
}
// Hermite cúbica a lo largo del eje dominante. Tercer valor opcional para la tangente.
// Río y desvíos llevan [y, x]. La vía principal lleva [x, y].
const meander=[[-5,839],[116,738],[244,831],[335,846],[507,724],[607,750],[680,816],[756,800,0],[844,800,0],[918,830],[991,786],[1103,704],[1282,780],[1360,765],[1525,882],[1605,844]]
const route=[[-5,755],[123,788],[238,748],[367,776],[465,859],[531,886,0],[615,837],[688,816,-.23],[756,800,0],[844,800,0],[944,800,.19],[1044,860],[1141,869],[1281,780],[1402,754],[1510,802],[1605,808]]
const forkWest=[[-8,56],[90,77],[232,207],[338,356],[448,372],[548,413],[640,515],[723,539],[788,550],[851,598,.9]]
const forkEast=[[688,1008,0],[712,1002],[747,974],[780,960],[800,944,-1]]
const data={rio:[],izquierda:[],derecha:[],camino:[],oeste:[],este:[]}
for(let i=0;i<size;i++){
  const t=ramp(24,73,abs(i-800))
  const cx=spline(meander,i)+t*(noise(i,754,35)*4+noise(i,199,11)*1.1)
  const half=44+t*(noise(i,150,114)*10+noise(i,540,29)*4+noise(i,50,8)*2)
  const lip=j=>t*(noise(i,j,25)*6+noise(i,j,9)*3+noise(i,j,4)*2+noise(i,j,1.8)*1.6+jitter()*.55)
  const l=round(cx-half+lip(583)),r=round(cx+half+lip(248))
  data.izquierda.push(l); data.derecha.push(r); data.rio.push(round((l+r)*.5))
  data.camino.push(round(spline(route,i)))
  data.oeste.push(i <= 851 ? round(spline(forkWest,i)) : -1)
  data.este.push(i >= 688 && i <= 800 ? round(spline(forkEast,i)) : -1)
}
const {izquierda, derecha, rio} = data
// Las dos orillas son píxeles de tierra. El agua queda estrictamente entre ambas.
const distBank = (x,y)=>max(izquierda[y]-x,x-derecha[y])

// Distancias a los tres ejes. El relieve y los surcos usan distancia normal.
function signedDistance(curve,vertical){
  const d=new Float32Array(size*size).fill(90)
  const position=n=>vertical?[spline(curve,n),n]:[n,spline(curve,n)]
  const start=curve[0][0], end=curve[curve.length-1][0]
  for(let i=start;i<end;i+=2){
    const [x,y]=position(i),[u,v]=position(min(end,i+2))
    const dx=u-x,dy=v-y,m=dx*dx+dy*dy
    for(let py=max(0,floor(y-26));py<=min(size-1,y+26);py++)
      for(let px=max(0,floor(x-26));px<=min(size-1,x+26);px++){
        const q=py*size+px,a=px-x,b=py-y,t=clamp((a*dx+b*dy)/m)
        const l=a-t*dx,h=b-t*dy,dis=l*l+h*h
        if(dis<d[q]*d[q]) d[q]=(dx*b>=dy*a?1:-1)*sqrt(dis)
      }
  }
  return d
}
const roads=[signedDistance(route,false),signedDistance(forkWest,true),signedDistance(forkEast,true)]
function distRoad(x,y){
  const i=round(x)+round(y)*size
  return min(abs(roads[0][i]),abs(roads[1][i]),abs(roads[2][i]))
}

// Ondas alargadas en sentido horizontal y reflejos quebrados por las corrientes.
function water(x,y,d){
  const drift=noise(x,y,12,6)*1.7+noise(x,y,6,2)*.49
  const t=x+noise(y,50,21)*2
  const z=y+drift*.64-x*.028
  const edge=ramp(1,18,d),pool=noise(t+500,y,56,58)
  const wave=noise(t,z,10,3.1)*.63+noise(t,z,7.5,1.6)*.36+noise(t,z,3.1,1.1)*.22
  const grain=jitter()*8
  const patch=noise(t,z,25,9)
  const hue=15*pool+12*patch
  const depth=(edge-1)*(x<rio[y]?53:31)+hue
  const crest=ramp(.35,.84,wave+.16*patch-.16)
  const shimmer=111*crest+33*max(0,wave)+grain
  const sweep=ramp(.62,.88,noise(t+453,z,6,1)+.45*wave+.14*pool)*rand()*73
  const lumin=depth+30*wave+shimmer*.66+sweep
  write(3*(x+y*size), 3+shimmer+depth*.13+sweep*.88, 85+lumin, 106+lumin+8*pool-9*patch)
}

// Deformación del pasto a baja frecuencia y mezcla con materiales locales.
function world(pasto,w,h){
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const q=x+size*y, idx=3*q
    const d=distBank(x,y)
    if(d<0){ water(x,y,-d); continue }
    const dx=round(x+293+noise(x,y,226,177)*45+noise(x,y,72,51)*8)%w
    const dy=round(y+82+noise(x+495,y,210,235)*40+noise(x+397,y,80,63)*9)%h
    const tex=3*(dx+dy*w)
    const low=noise(x,y,109,73)
    const mid=noise(x,y,37,19)
    const high=noise(x+y*.28,y,8,5)
    const soil=noise(x,y,3.2,2.3)
    const pebble=jitter()
    const shadow=(1-ramp(0,26,d))
    const green=shadow*17 + mid*7+low*13+high*3
    const hay=ramp(.26,.77,-.54*low+.53*mid+.48*high+.17*soil)
    const rain=ramp(.13,.87,noise(x+56,y,123,84)-mid*.17+high*.23+soil*.25)
    const grassland=noise(x,y+42,50,35)*6+hay*5-rain*15-16*(1-ramp(8,59,d))
    const value=soil*4+pebble*4+low*8+mid*7+high*6
    // El tapiz comparte tonos entre briznas. Reservar los acentos puntuales
    // para los grupos de flores y las piedras de la orilla.
    let r=96+(pasto[tex]-126)*.52+value-green+hay*12+grassland
    let g=113+(pasto[tex+1]-131)*.69+value*.81-green*.31-hay*8+grassland
    let b=27+value*.39-green*.17+soil*6+pebble*2+hay*16+rain*13
    if(d<18){
      const grit=pebble*19+high*11+soil*15
      const dirt=ramp(14,3,d+soil*3+mid*4+high*3)
      const ledge=ramp(6,0,d+high)
      const light=grit+high*12-ledge*45
      r=lerp(r,93+light,dirt);g=lerp(g,77+light*.93,dirt);b=lerp(b,48+light*.81,dirt)
    }
    const main=roads[0][q], secondary=abs(roads[1][q])<abs(roads[2][q])?roads[1][q]:roads[2][q]
    const branch=abs(main)>abs(secondary)+1.3
    const path=branch?secondary:main
    if(abs(path)<22){
      const wear=noise(x+10,y+40,30,32)*.72+noise(x+49,y+3,9,7)*.4
      const wobbly=path+noise(x+84,y,16,14)*.8+noise(x,y,7,5)*.28
      const v=abs(wobbly),v2=abs(branch?main:secondary)
      const width=12.4+1.7*mid+low+wear-(branch?1.65:0)
      const weather=high*1.8+soil*1.6+pebble*1.7
      const ink=ramp(width+2.7,width-.85,v+weather)
      const verge=bell((v+weather*.33-width-1)/4)
      const verge2=bell((v+weather*.5-width)/1.2)
      r-=verge*17+verge2*30;g-=verge*28+verge2*30;b-=verge*4
      const rut=v-(branch?5.3:6.1)-wear*.95
      const tracks=(.18+.82*ramp(1,11,v2))*(.89+.24*mid+.11*high)
      const ridge= -57*bell(rut/1.07) +22*bell((rut-1.27)/1.18) +18*bell((rut+1.23)/1.35)
        -26*bell((v-10.3-wear)/.8)+16*bell((v-9.1-wear*.78)/1.05)
        -21*bell((v-2.86+wear)/.76) -7*bell((v-.2)/1.3)
      const value=tracks*ridge+mid*7+low*4+high*10+pebble*21+soil*11-15*ramp(6,12,v)
      r=lerp(r,207+value*1.04,ink)
      g=lerp(g,154+value,ink)
      b=lerp(b,83+value*.83,ink)
    }
    write(idx,r,g,b)
  }
}

// Rasgos de primer plano. Las pequeñas caras de piedra conservan contraste a 1:1.
const dark=[29,35,20],rockDark=[49,40,32],deep=[2,24,29],foam=[152,224,230]
function stone(x,y,r,wet=false,moss=false){
  x=round(x);y=round(y)
  const h=r*(wet ? .50+rand()*.4 : .75+rand()*.49)
  const w=r*(.87+rand()*.24)
  const phase=rand()*PI*2,slant=rand()*.48-.24
  const cut=rand()*.85-.42,ash=rand()*34,ochre=rand()*21
  const palette=[107+ochre,91+ochre*.61,68+ash]
  const contact=wet?deep:dark
  oval(x-.56*h*solX,y-.56*h*solY,w*1.45+1,h*.76+1,contact,.61,.14)
  oval(x-w*.12,y+.3,w*1.3+.9,h*.44+.5,contact,.65,.35)
  if(wet){
    for(let i=0;i<r*4;i++){
      const offs=jitter()*.52*r
      const py=y+floor(rand()*h*.68)+1
      const px=x+offs
      pixel(px,py,[78,83,70],.45*(1-abs(offs/r)))
      stroke(px,py+2,px+rand()*3,py+2,foam,.19*rand())
    }
  }
  const cy=y-h*.5
  for(let j=floor(cy-h*.97-1);j<=y+.34*h;j++){
    for(let i=floor(x-1.32*w);i<=x+1.32*w;i++){
      const v=(j-cy)/(h*.86),u=(i-x)/w+v*slant
      const dist=max(.89*sqrt(u*u+v*v),abs(u)*.94,abs(v+.08*u),.8*abs(v*.92+u),.68*abs(u-v))+
        .046*sin(3*u-4*v+phase)+.044*sin(5*v+phase)+noise(i,j,2)*.075
      if(dist>1.02)continue
      const k=u+.27*v+.13*sin(v*4+phase)
      const top=v+.16*u+noise(i,j,3)*.18
      const crack=k-cut-.28*v
      let intensity
      if(top<-.51) intensity=46-18*top+32*u
      else if(top<-.39) intensity=34+rand()*26+24*u
      else if(crack<-.53) intensity=-43-11*v+14*u
      else if(crack<-.23) intensity=-15-18*v
      else if(crack<-.035) intensity=22-19*v
      else if(crack<.09) intensity=-29-12*v
      else if(crack<.41) intensity=31+14*u-7*v
      else intensity=17+23*u-6*v
      intensity+=jitter()*15+noise(i,j,1.23)*9-26*ramp(.25,.68,v)
      let color=add(palette,intensity,intensity*.95,intensity*.87)
      if(moss && v>-.25 && noise(i+20,j,2)+v*.63>.65) color=mix(color,[106,113,21],.65)
      if(wet && v>.24)color=mix(color,[33,45,42],ramp(.24,.65,v)*.51)
      if(dist>.87) color=mix(color,rockDark,clamp(.43-.26*u+.16*v))
      if(dist>.97 && v>-.65) color=contact
      pixel(i,j,color)
    }
  }
  if(wet){
    for(let side of [-1,1]){
      const xx=x+side*w
      for(let i=0;i<r*1.5;i++){
        const offset=rand()*r*.58
        const px=xx+side*(rand()*r*.53-.2*r)
        const py=y+.12*h+offset+jitter()*h*.5
        if(distBank(round(px),round(py))<-1) stroke(px,py,px+2*rand(),py-.48,[185,238,239],.15+rand()*.56)
      }
    }
  }
}

function grass(x,y,r,reeds=false){
  const width=r*(reeds ? .63 : .87)
  const d=rand()*32-16
  const reedBase=[52+d,57+d*.67,6], low=[77+d,99+d*.88,7]
  const straw=[230,193,67],lime=[191+d,186+d,27]
  oval(x-r*.37*solX,y-r*.37*solY,width*1.25,r*.53+1,dark,.5,.12)
  for(let i=0;i<r*.8+4;i++){
    const l=rand()*2-1
    const x0=x+.33*l*width,y0=y+jitter()*1.8
    const up=r*(.43+.57*rand())*sqrt(1-.64*abs(l))
    const side=l*width
    const tuft=rand()>.83
    const c1=reeds?reedBase:low
    const c2=tuft?straw:lime
    const luma=.57+rand()*.38+.12*l
    for(let j=0;j<up;j++){
      const f=j/up
      const xx=round(x0+side*(.36*f+.64*f*f)),yy=round(y0-j)
      pixel(xx-1,yy+1,dark,reeds ? .63 : .48)
      pixel(xx,yy,mix(c1,c2,f*luma))
      if(j<up*.67 && rand()>.38)pixel(xx+1,yy,mix(c1,c2,(.18+f)*luma),.64)
    }
    if(reeds && tuft){
      const k=round(x0+side),v=round(y0-up)
      stroke(k-1,v+1,k-1,v-2,[47,31,8],.85)
      stroke(k,v,k,v-2,[163,91,33],1)
      pixel(k,v-2,[249,178,63])
    }
  }
}

const petals=[[255,222,177],[246,199,19],[244,236,214],[227,77,36],[175,139,218],[232,121,152]]
function flowers(x,y,r,type){
  const color=mix([106,111,42],petals[type],.71)
  const shade=mix([42,22,5],color,.32)
  for(let i=0;i<r*1.56;i++){
    const xx=round(x+jitter()*r), yy=round(y+jitter()*r*.59)
    if(!inside(xx,yy) || distBank(xx,yy)<0 || distRoad(xx,yy)<10) continue
    const h=1+rand()*3
    const tint=add(color,jitter()*26)
    if(rand()>.48)stroke(xx-1,yy+1,xx-1,yy+h,dark,.48)
    if(rand()>.38)pixel(xx+1,yy+1,[133,134,19])
    pixel(xx-1,yy,shade,.72);pixel(xx,yy+1,shade,.83)
    pixel(xx,yy,tint)
    if(rand()>.54){
      pixel(xx+1,yy,mix(tint,[247,230,135],.17))
      pixel(xx,yy-1,add(tint,13))
      pixel(xx+1,yy+1,mix(tint,[191,89,11],.45))
    }
  }
}
function chip(x,y,q){
  const mid=q?[196,142,76]:[134,102,74]
  const shadow=q?[83,41,4]:[35,30,3]
  pixel(x-1,y-1,shadow,.66);pixel(x,y-1,shadow,.71)
  pixel(x-1,y,mid)
  pixel(x,y,add(mid,jitter()*32+41))
  if(rand()>.51){
    pixel(x,y+1,mid)
    pixel(x+1,y-1,shadow,.58)
    pixel(x+1,y,add(mid,57))
  }
}

function decorate(){
  const clusters=[]
  for(let i=0;i<3150;i++){
    const x=floor(rand()*size), y=floor(rand()*size)
    const habitat=distBank(x,y),route=distRoad(x,y)
    if(habitat<4 || route<14) continue
    const richness=noise(x,y,56,42)+noise(x,y,81,77)*.32
    const n=rand()
    if(n<.115 && richness>-.25){
      const r=1.9+rand()*4.3
      clusters.push([x,y,()=>{stone(x,y,r,false,true)
        for(let j=0;j<r*.75;j++){
          const u=x+jitter()*r*1.7,v=y+jitter()*r*.71+2
          if(rand()>.4)chip(u,v,false)
          else stone(u,v,rand()*r*.37+1,false,true)
        }
        if(rand()>.18)grass(x-r*.74,y+2,r*.57)
      }])
    } else if(n<.54 && richness>-.42){
      const k=pick([1,1,0,2,2,3,4])
      clusters.push([x,y,()=>{grass(x,y,3+rand()*3)
        flowers(x,y-2,3+rand()*7,k)
        if(rand()>.48)flowers(x+jitter()*18,y+jitter()*7,3+rand()*3,pick([2,k,k,1]))
      }])
    } else {
      const h=1.5+rand()*3.25
      clusters.push([x,y,()=>grass(x,y,h)])
    }
  }
  for(let i=0;i<19000;i++){
    const x=floor(rand()*size), y=floor(rand()*size)
    if(distBank(x,y)<1) continue
    const d=distRoad(x,y)
    if(d<10){
      if(rand()>.88)chip(x,y,true)
      continue
    }
    if(d<17 && rand()>.65) chip(x,y,false)
    else if(d<24 && rand()>.65) grass(x,y,rand()*3+1.8)
    else if(d>13){
      const yellow=rand()>.75
      const c=yellow?[209,176,65]:[125,146,30]
      const dd=rand()
      pixel(x-1,y-1,dark,.19+dd*.21)
      pixel(x,y,c,.26+dd*.35)
      if(rand()>.61)pixel(x+1,y+1,c,.57)
      if(yellow && rand()>.83){
        for(let k=0;k<3;k++){
          const u=round(x+jitter()*5),v=round(y+jitter()*3)
          pixel(u,v+1,[68,46,1],.49);pixel(u,v,[225,181,65],.59)
          if(rand()>.58)pixel(u+1,v,[245,201,79],.57)
        }
      }
    }
  }
  // Espuma longitudinal y rápidos cortos en torno a las piedras sumergidas.
  for(let y=0;y<size;y+=2+floor(rand()*5)){
    for(const side of [-1,1]){
      const x=(side<0?izquierda: derecha)[y]-side*(1+rand()*2)
      for(let j=0;j<6;j++){
        const u=x-side*rand()*5,v=y+jitter()*4
        if(distBank(round(u),round(v))<-2)
          stroke(u,v,u+rand()*3,v-1,foam,.12+rand()*.42)
      }
    }
  }
  for(let y=20;y<size-10;y+=64+floor(rand()*105)){
    if(abs(y-800)<55)continue
    const x=rio[y]+jitter()*18
    for(let j=0;j<2+rand()*3;j++){
      const xx=x+jitter()*14,yy=y+jitter()*7
      clusters.push([xx,yy,()=>stone(xx,yy,2.7+rand()*5,true)])
    }
    for(let j=0;j<84;j++){
      const u=x+jitter()*21,v=y+rand()*12+jitter()*4
      if(distBank(round(u),round(v))<-9) stroke(u,v,u+rand()*6,v+jitter()*1.75,foam,.17+rand()*.68)
    }
  }
  for(let side of [-1,1]){
    const shore=side<0?izquierda:derecha
    for(let y=0;y<size;y+=3+floor(rand()*5)){
      if(abs(y-800)<17)continue
      const x=shore[y]+side*(rand()*9-2)
      const outcrop=noise(x,y,98,39)
      const r=3.2+rand()*3+(outcrop>-.15?rand()*4:0)
      const wet=side*(x-shore[y])<2
      clusters.push([x,y,()=>stone(x,y,r,wet,true)])
      if(rand()>.53){
        const xx=x+side*(rand()*9+9)
        clusters.push([xx,y,()=>stone(xx,y,r*.64,false,true)])
      }
      if(rand()>.4){
        const xx=x+side*(rand()*13+5)
        clusters.push([xx,y+1,()=>grass(xx,y+1,4+rand()*10,true)])
      }
      if(rand()>.48){
        const xx=x+side*(rand()*11+11)
        const h=pick([0,1,2,3,3,4,5])
        clusters.push([xx,y+2,()=>flowers(xx,y+1,4+rand()*5,h)])
      }
      if(rand()>.64){
        const xx=shore[y]-side*(rand()*7+5)
        clusters.push([xx,y,()=>stone(xx,y,1.8+rand()*3.8,true)])
      }
    }
  }
  clusters.sort((a,b)=>a[1]-b[1]).forEach(site=>site[2]())
  // Separar el borde de rodadura con grava y semillas claras.
  for(let i=0;i<3950;i++){
    const x=floor(rand()*size), y=floor(rand()*size),d=distRoad(x,y)
    if(distBank(x,y)<9 || d<11) continue
    if(d<20){
      for(let k=0;k<5;k++)chip(x+jitter()*6,y+jitter()*4,rand()<.5)
    } else if(noise(x,y,75,52)+noise(x+120,y,36,22)*.7>.38){
      for(let j=0;j<4;j++){
        const u=x+jitter()*10,v=y+jitter()*6
        pixel(u-1,v-1,[59,52,13],.69)
        pixel(u,v,pick([[232,162,45],[246,209,184],[245,223,100]]),.72)
      }
    }
  }
}
async function render(){
  const {data:grass,info}=await sharp(path.join(__dirname,'../../web/estudios/pasto.png')).removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(info.channels,3)
  world(grass,info.width,info.height)
  decorate()
  const img=sharp(buffer,{raw:{width:size,height:size,channels:3}})
  await img.withMetadata({density:96,orientation:1}).png().toFile(path.join(__dirname,'terreno.png'))
  assert.equal(rio[800],800)
  assert.equal(izquierda[800],756)
  assert.equal(derecha[800],844)
  for(const [x,y] of [[688,816],[800,800],[944,800]]) assert.equal(data.camino[x],y)
  for(const [x,y] of [[515,640],[1008,688]]) assert(distRoad(x,y)<.1)
}
module.exports={data}
if(require.main===module)render().catch(error=>{console.error(error);process.exitCode=1})
