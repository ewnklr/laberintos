'use strict'
/* Pradera y río. Todas las coordenadas se expresan en píxeles del mundo. */
const path = require('node:path')
const assert = require('node:assert/strict')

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
const meander=[[-5,839],[116,738],[244,831],[335,846],[496,735],[589,784],[675,832],[756,800,0],[844,800,0],[918,830],[991,786],[1103,704],[1282,780],[1360,765],[1525,882],[1605,844]]
const route=[[-5,755],[118,790],[200,779],[263,836],[338,913],[422,934],[496,892],[553,880],[615,837],[688,816,-.23],[756,800,0],[844,800,0],[944,800,.19],[1044,860],[1141,869],[1281,780],[1402,754],[1510,802],[1605,808]]
const forkWest=[[688,496,.85],[734,554],[772,570],[790,572],[848,598,.95]]
const upland=[[-8,432],[93,522],[231,549],[358,629],[528,611],[637,648],[690,632],[754,round(spline(forkWest,754))]]
const wheat=[[406,1118,-.4],[454,1113],[535,1158],[613,1116],[727,1122],[814,1108],[872,1128,.38]]
const forkEast=[[688,1008,0],[712,1002],[747,974],[780,960],[800,944,-1]]
// La misma curva define la máscara de acceso, los surcos y la grava.
// Cada desvío tiene eje dominante, nombre de máscara y semiancho en píxeles.
const tracks=[
  {key:'camino',curve:route,vertical:false,width:12.4},
  {key:'oeste',curve:forkWest,vertical:true,width:10.75},
  {key:'este',curve:forkEast,vertical:true,width:10.75},
  {key:'norte',curve:upland,vertical:true,width:9.6},
  {key:'trigo',curve:wheat,vertical:true,width:9.8}
]

const data={rio:[],izquierda:[],derecha:[]}
for(let i=0;i<size;i++){
  const t=ramp(24,73,abs(i-800))
  const cx=spline(meander,i)+t*(noise(i,754,35)*4+noise(i,199,11)*1.1)
  const half=44+t*(noise(i,150,114)*10+noise(i,540,29)*4+noise(i,50,8)*2)
  const lip=j=>t*(noise(i,j,25)*6+noise(i,j,9)*3+noise(i,j,4)*2+noise(i,j,1.8)*1.6+jitter()*.55)
  const l=round(cx-half+lip(583)),r=round(cx+half+lip(248))
  data.izquierda.push(l); data.derecha.push(r); data.rio.push(round((l+r)*.5))
}
const {izquierda, derecha, rio} = data
// Las dos orillas son píxeles de tierra. El agua queda estrictamente entre ambas.
// Distancia a la costa de la laguna del pueblo. Dos cubetas desplazadas
// y erosión local comparten la misma máscara con la vegetación y la siembra.
function pond(x,y){
  const u=x-329,v=y-813
  const west=sqrt((u+18)**2*.52+(v+6)**2)-25
  const east=sqrt((u-19)**2*.36+(v-6)**2)-26
  return min(west,east)+noise(x,y,13)*4+noise(x+97,y,4)*2+noise(x,y,1.8)*1.6
}
function distBank(x,y){
  const river=max(izquierda[y]-x,x-derecha[y])
  if(abs(x-329)>198 || abs(y-813)>123)return river
  return min(river,pond(x,y))
}

// El relieve y los surcos usan la distancia normal al eje de cada camino.
function signedDistance(curve,vertical){
  const d=new Float32Array(size*size).fill(90)
  const position=n=>vertical?[spline(curve,n),n]:[n,spline(curve,n)]
  const start=curve[0][0], end=curve[curve.length-1][0]
  for(let i=start;i<end;i+=2){
    const [x,y]=position(i),[u,v]=position(min(end,i+2))
    const dx=u-x,dy=v-y,m=dx*dx+dy*dy
    for(let py=max(0,floor(y-62));py<=min(size-1,y+62);py++)
      for(let px=max(0,floor(x-62));px<=min(size-1,x+62);px++){
        const q=py*size+px,a=px-x,b=py-y,t=clamp((a*dx+b*dy)/m)
        const l=a-t*dx,h=b-t*dy,dis=l*l+h*h
        if(dis<d[q]*d[q]) d[q]=(dx*b>=dy*a?1:-1)*sqrt(dis)
      }
  }
  return d
}
// En un cruce se conserva el eje cuya calzada cubre más terreno y la
// distancia al otro. Los campos permanentes no crecen con cada desvío.
const axis=new Float32Array(size*size).fill(90)
const second=new Float32Array(size*size).fill(90)
const segment=new Uint16Array(size*size)
for(const [id,{key,curve,vertical,width}] of tracks.entries()){
  assert(!Object.hasOwn(data,key),'Máscara repetida '+key)
  data[key]=Array.from({length:size},(_,i)=>
    i<curve[0][0] || i>curve.at(-1)[0] ? -1 : round(spline(curve,i)))
  const signed=signedDistance(curve,vertical)
  for(let q=0;q<signed.length;q++){
    if(signed[q]===90)continue
    const distance=abs(signed[q])
    if(distance-width<abs(axis[q])-tracks[segment[q]].width){
      second[q]=min(second[q],abs(axis[q]))
      segment[q]=id
      axis[q]=signed[q]
    }else second[q]=min(second[q],distance)
  }
}
function distRoad(x,y){
  const i=round(x)+round(y)*size
  return min(abs(axis[i]),second[i])
}

// La curva de cada margen se prolonga en el agua como un reflejo roto.
// El cauce central recoge más cielo y las ondas cortas sólo iluminan crestas.
function water(x,y,d,rio=data.rio){
  const u=x+noise(y,50,21)*2
  const v=y+noise(x,y,12,6)*1.5+noise(x,y,6,2)*.45-x*.043
  const pool=noise(u+500,y,56,63)
  const patch=noise(u,v,23,11)
  const wave=.74*noise(u,v,10,3.4)+.48*noise(u,v,6.7,1.71)+.27*noise(u,v,3.7,1.2)
  const side=x<rio[y]?-1:1
  const eddy=noise(x,y+94,15,30)
  const depth=ramp(-2,17+8*eddy,d+wave*3)
  const slope=side*(rio[min(y+8,size-1)]-rio[max(0,y-8)])*.055
  const shadow=(1-depth)*(48+side*12+8*slope)
  const fleck=ramp(.49,.98,wave+.19*patch)
  const gleam=fleck*(55+40*rand())+ramp(.72,1,noise(u+453,v,6,1)+wave*.29)*rand()*63
  const light=wave*24+patch*11+pool*18+jitter()*12+gleam
  const shallow=(1-depth)*ramp(-.09,.64,eddy+wave*.4)
  write(3*(x+y*size),
    19+wave*8+patch*4+gleam+shallow*34+7*(1-depth),
    103+light-shadow+shallow*5,
    125+light*.89+pool*6-patch*5-shadow*1.32-shallow*26)
}

// El ancho transitable no depende de los surcos. En los cruces las dos
// rodadas se pierden bajo una zona de tierra más pisada.
function trail(q,x,y,base,grit,clump){
  const {vertical,width}=tracks[segment[q]]
  const path=axis[q]
  const direction=path>0?1:-1
  const verge=noise(x+10,y+40,30,25)+noise(x+49,y+3,9,8)*.5
  const bend=noise(x+84,y,19,21)*1.15+noise(x,y,7,6)*.47
  const v=abs(path+bend)
  const r=width+verge*1.9+clump*1.45
  const weather=grit*1.68+noise(x+99,y,4,4)*1.8
  const worn=ramp(r+4,r-1,v+weather*1.4)
  const dust=ramp(r+10,r-2,v+weather*2)
  const bank=bell((v+weather*.75-r-1)/3.35)
  const track=v-width*.46-verge*1.05-grit*.58-noise(x+158,y,9,14)*.75
  const light=direction*(vertical?-1:1)
  const treads=(.35+.65*ramp(2,13,second[q]))*(.73+.45*verge+.45*clump+.28*grit)
  const prints=68*bell(track/2.55)-118*bell((track-light*1.25)/1.28)
    +21*bell((track+light*.38)/1.05)-15*bell((v-r+1.25)/1.8)
  const l=prints*treads+verge*8+clump*13+grit*16-22*ramp(r-3,r+2,v)
  const rim=add(base,31*dust-34*bank,8*dust-27*bank,10*dust-15*bank)
  return mix(rim,[208+l,150+l*.98,85+l*.93],worn)
}

// Trazos de hierba de varias escalas. Los manchones grandes definen la
// humedad y el tono. Los trazos pequeños siguen la ondulación del suelo.
function world(pasto,w,h){
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const q=x+size*y, idx=3*q
    const d=distBank(x,y)
    if(d<0){ water(x,y,-d); continue }
    const low=noise(x,y,99,89)
    const mid=noise(x+247,y,37,32)
    const shear=noise(x,y,26,17)
    const u=x+low*38+shear*6
    const v=y+noise(x+247,y,84,57)*11+noise(x+352,y,21,17)*4
    const a=noise(u,v,10.6,9.2)
    const b=noise(u+y*.17,v,5.7,5.1)
    const tip=noise(x+y*.27+2*a,y+1.4*b,2.95,2.45)
    const grit=noise(x+54,y,1.6,1.39)+jitter()*.69
    const dx=round(u+293)%w,dy=round(v+82)%h
    const ground=(pasto[3*(dx+dy*w)+1]-131)*.29
    const clump=.55*a+.51*b+mid*.27
    const damp=ramp(.21,.92,shear*.58-low*.41-a*.28-tip*.21)+(1-ramp(0,69,d))*.65
    const ochre=ramp(.42,.94,mid*.54+b*.48+tip*.36+grit*.20+low*.32)
    const petal=ramp(.41,.95,tip*.71+b*.51+grit*.35)
    // Claros de hierba corta con menos reflejo, a la escala de una parcela.
    const meadow=ramp(.07,.65,noise(x+123,y-13,122,78)+mid*.31)
    // Los cruces pierden brillos de la hierba por el tránsito. La pintura
    // del sendero conserva el contraste de las rodadas y de la grava.
    const pisado=1-ramp(12,44,distRoad(x,y))
    const light=low*10+mid*14+(ground+a*19+b*23+tip*21+grit*14+petal*20)*(1-.40*meadow)*(1-.18*pisado)
    const sun=9*noise(x+82,y,46,29)+8*mid
    let r=133+meadow*6+light*1.28+sun+ochre*25-damp*36
    let g=127+meadow*4+light+sun*.22-ochre*10-damp*12
    let blue=25+light*.19+grit*6+ochre*18+petal*8+damp*8
    if(d<24){
      const side=x<rio[y]?-1:1
      const level=d+tip*2.5+grit*1.2+b*2
      const bed=noise(x+72,y,32,24)
      const shore=ramp(10+bed*11,-1,level)
      const cliff=ramp(5,0,d+tip)
      const value=grit*28+a*18+b*19+tip*16-cliff*(49+side*17)+bed*31
      r=lerp(r,109+value,shore)
      g=lerp(g,86+value*.83,shore)
      blue=lerp(blue,49+value*.68,shore)
    }
    if(distRoad(x,y)<26)[r,g,blue]=trail(q,x,y,[r,g,blue],grit,clump)
    write(idx,r,g,blue)
  }
}

// Rasgos de primer plano. Las pequeñas caras de piedra conservan contraste a 1:1.
const dark=[29,35,20],rockDark=[53,42,31],deep=[2,24,29],foam=[152,224,230]
function stone(x,y,r,wet=false,moss=false){
  x=round(x);y=round(y)
  const h=r*(wet ? .69+rand()*.5 : .89+rand()*.68)
  const w=r*(.81+rand()*.36)
  const phase=rand()*PI*2,slant=rand()*.48-.24
  const cut=rand()*.85-.42,ash=rand()*29,ochre=rand()*24
  const palette=[115+ochre,97+ochre*.61,71+ash]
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
        .046*sin(3*u-4*v+phase)+.044*sin(5*v+phase)+noise(i,j,2)*.11
      if(dist>1.02)continue
      const k=u+v*(.4+.32*sin(phase))+.08*sin(v*4+phase)
      const top=v+(.23+.28*sin(phase*2))*u+noise(i,j,3)*.17
      const crack=k-cut+.14*v
      let intensity
      if(top<-.51) intensity=66-23*top+39*u
      else if(top<-.39) intensity=79+rand()*29+30*u
      else if(crack<-.53) intensity=-64-12*v+14*u
      else if(crack<-.23) intensity=-24-16*v
      else if(crack<-.035) intensity=7-25*v
      else if(crack<.11) intensity=-62-21*v
      else if(crack<.41) intensity=68+24*u-13*v
      else intensity=12+30*u-5*v
      intensity+=jitter()*27+noise(i,j,1.23)*11-39*ramp(.17,.68,v)
      let color=add(palette,intensity*1.07,intensity*.95,intensity*.77)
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
  const width=r*(reeds ? .59 : .86)
  const d=rand()*32-16
  const reedBase=[52+d,57+d*.67,6], low=[77+d,99+d*.88,7]
  const straw=[251,208,78],lime=[210+d,195+d,27]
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
      stroke(k,v,k,v-3,[228,125,37],1)
      pixel(k+1,v-2,[249,178,42],.92)
      pixel(k,v-2,[255,204,84])
    }
  }
}

const petals=[
  [255,210,92],[255,219,35],[253,240,211],[255,74,28],[204,148,255],[252,115,156]
]

// Un mismo tallo sostiene el cáliz y los pétalos. Cerca del río las matas
// nacen más altas, con el centro a la sombra y un borde de hojas a contraluz.
function flowers(x,y,r,type,high=false){
  const mound=high?r*1.02:r*.47
  const n=high?r*3:4+r*.89
  if(high){
    oval(x-solX*mound*.75,y-solY*mound*.6,r*1.96,mound*1.17,dark,.68,.05)
    oval(x,y-mound*.44,r*1.11,mound*.81,[52,63,13],.71,.21)
  }
  for(let i=0;i<n;i++){
    const u=jitter(),v=jitter()
    const xx=round(x+u*r), yy=round(y+v*r*.43)
    if(!inside(xx,yy) || distBank(xx,yy)<0 || distRoad(xx,yy)<11)continue
    const h=round(1.2+mound*(.35+.81*rand())*bell(u*.7))
    const a=xx+round((u*.52+v*.27)*h),b=yy-h
    const shade=clamp(.44+.28*u+.42*rand())
    if(high){
      stroke(xx-1,yy,a-1,b,[27,32,15],.82)
      const leaf=mix([39,58,20],[226,212,34],shade)
      stroke(xx,yy,a,b,leaf,.89)
      oval(a+u,b+2,2.8,2.1,mix([25,54,22],leaf,.58),.89,.55)
      stroke(xx,yy-2,a+u*3,b+1,leaf,.84)
      stroke(xx+1,yy-1,xx+2,yy-2,[166,183,38],.66)
    }
    const tint=add(petals[type],shade*54-27)
    pixel(a-1,b-1,[70,53,12],.61)
    pixel(a,b+1,mix([40,28,7],tint,.18),.8)
    if(high)oval(a,b,2.37,1.86,mix([94,61,22],tint,.63),.97,.62)
    else oval(a,b,1.76,1.48,tint,.54,.62)
    pixel(a,b,tint)
    if(rand()>.35){
      pixel(a+1,b,mix(tint,[255,245,155],.37))
      pixel(a,b-1,add(tint,23),.96)
      pixel(a-1,b,mix(tint,[255,242,191],.58),.91)
      pixel(a+1,b-1,add(tint,25),high ? .81 : .54)
      pixel(a+1,b+1,mix(tint,[176,86,20],.69))
    }
  }
}

// Una nueva entrada en la calzada descarta las matas que invade sin
// volver a sortear las demás ni modificar las orillas.
function sow(count,visit){
  for(let i=0;i<count;i++){
    const x=floor(rand()*size),y=floor(rand()*size)
    const next=seed
    seed=next^0x9e3779b9
    visit(x,y)
    seed=next
  }
}

// Las hojas al sol, la hierba tendida y las espigas secas se agrupan
// en mechones. La frecuencia varía entre las lomas y los bajos.
function pasture(){
  sow(25000,(x,y)=>{
    if(distBank(x,y)<1 || distRoad(x,y)<12)return
    const meadow=noise(x+41,y,38,27)+.6*noise(x,y,14,11)
    if(meadow<-.38 && rand()>.47)return
    const dry=rand()<.17+meadow*.11
    const tint=dry?pick([[250,203,115],[247,222,161],[226,174,71]]):pick([[199,184,26],[215,201,53],[171,163,45],[146,161,20]])
    const lean=jitter()*.48
    const n=2+floor(rand()*7)
    const spread=4+rand()*9
    for(let j=0;j<n;j++){
      const a=jitter()*spread
      const xx=round(x+a),yy=round(y+a*lean+jitter()*5)
      if(!inside(xx,yy) || distBank(xx,yy)<0 || distRoad(xx,yy)<10)continue
      const u=1+floor(rand()*3),v=round(jitter()-.38)
      const gain=.32+rand()*.48
      stroke(xx-1,yy-1,xx+u-1,yy+v-1,[48,53,9],gain*.64)
      stroke(xx,yy,xx+u,yy+v,tint,gain)
      if(rand()<.41){
        pixel(xx+u,yy+v+1,add(tint,49),gain)
        if(dry || meadow>.62){
          pixel(xx+1,yy+1,dry?[254,218,153]:[254,219,45],.72)
          pixel(xx,yy+1,dry?[252,241,201]:[248,208,27],.83)
        }
      }
    }
  })
}

function wildflowers(place){
  sow(3050,(x,y)=>{
    const coast=distBank(x,y),road=distRoad(x,y)
    if(coast<10 || road<14)return
    const richness=noise(x,y,56,42)+noise(x,y,81,77)*.32
    const kind=rand()
    if(kind<.095 && richness>-.45 && road>19){
      const r=min(3.4+rand()*6.4,(road-9)*.75)
      place(stone,x,y,r,false,true)
      for(let j=0;j<r*.72;j++){
        const u=round(x+jitter()*r*2),v=round(y+jitter()*r+1)
        if(!inside(u,v) || distRoad(u,v)<13 || distBank(u,v)<3)continue
        place(stone,u,v,rand()*r*.49+1,false,true)
      }
      place(grass,x-r*.85,y+2,r*.83)
      if(rand()<.57)place(flowers,x+r*.91,y+4,3+rand()*4,pick([0,1,2,2,3,4,5]))
    }else if(kind<.59 && richness>-.46){
      const high=rand()<.29 && road>23 && richness>-.04
      const k=high?pick([2,3,4,5]):pick([1,1,0,2,2,2,0,3,4,5])
      const r=4.1+rand()*(high?8.3:5.8)
      place(grass,x-1,y+1,high?5+r:2+rand()*4)
      place(flowers,x,y+1,r,k,high)
      if(high || rand()<.34){
        place(flowers,x+jitter()*21,y+jitter()*11,3+rand()*3,pick([2,k,k,1]),high)
      }
    }else place(grass,x,y,2+rand()*4)
  })
}

// Las piedras de la banquina se agrupan en tramos de grava, con algunas
// empotradas en la huella. El eje limpio queda libre para el jinete.
function gravel(x,y,r){
  const pale=rand()>.45
  const mid=pale?[207,172,130]:[157,128,92]
  const brown=[91,57,36]
  const a=1+r*.85
  oval(x-r*.5,y-r*.4,r*1.42,a,brown,.82,.55)
  oval(x,y,r+.37,a*.74,mid,1,.83)
  stroke(x-.41*r,y,x+.56*r,y-r*.39,pale?[255,240,215]:[222,197,162],.96)
  if(r>1.4)pixel(x+r*.57,y+1,[238,227,199])
}

function wheelTracks(place){
  for(const {curve,vertical,width} of tracks){
    // Unidad tangente y normal de las curvas de Hermite en píxeles de mundo.
    const end=curve.at(-1)[0]
    for(let i=curve[0][0]+4;i<end;i+=4+floor(rand()*6)){
      const t=spline(curve,i)
      const x=vertical?t:i,y=vertical?i:t
      const slope=(spline(curve,i+2)-spline(curve,i-2))*.25
      const len=sqrt(1+slope*slope)
      const dx=(vertical?slope:1)/len,dy=(vertical?1:slope)/len
      const across=(r,u=0)=>[round(x-dy*r+dx*u),round(y+dx*r+dy*u)]
      if(distBank(round(x),round(y))<16)continue
      const side=rand()<.5?1:-1
      const offset=width+.5+jitter()*6
      const n=1+floor(rand()*4)
      for(let j=0;j<n;j++){
        const [u,v]=across(side*(offset+jitter()*3),jitter()*8)
        if(!inside(u,v) || distRoad(u,v)<7 || distBank(u,v)<7)continue
        gravel(u,v,.6+rand()*1.43)
      }
      if(rand()<.22){
        const [u,v]=across(side*(offset+5))
        if(inside(u,v) && distRoad(u,v)>13 && distBank(u,v)>8){
          place(stone,u,v,min(3.6+rand()*5.1,(distRoad(u,v)-8)*.78),false,true)
          place(grass,u-3,v+3,2+rand()*4)
        }
      }
      if(rand()<.54){
        const [u,v]=across(width*.46*side+jitter()*1.5)
        if(distRoad(u,v)>=4 && distBank(u,v)>6)gravel(u,v,.86+rand()*.93)
      }
      if(rand()<.46+noise(x+129,y,32,22)*.42){
        // Dos pequeñas impresiones escalonadas en la tierra entre las ruedas.
        const [u,v]=across(1.6*side+jitter())
        for(const p of [-1,1]){
          const a=u+p*dx*1.7,b=v+p*dy*1.7
          stroke(a-1,b-1,a-1+dx,b-1+dy,[96,45,15],.87)
          stroke(a,b,a+dx,b+dy,[252,189,114],.67)
        }
      }
    }
  }
}

// Los remansos admiten pequeños grupos de nenúfares. Una hoja es ovalada,
// con reflejo oscuro, un nervio y una muesca que señala el pecíolo.
function lily(x,y,r){
  const tone=pick([[155,168,36],[211,197,29],[121,157,16],[185,172,21]])
  const side=rand()>.5?1:-1
  const h=r*(.52+.3*rand())
  oval(x-.47*r,y-.29*r,r*1.28,h*1.33,deep,.66,.35)
  oval(x,y,r,h,tone,1,.89)
  stroke(x,y+.12*h,x+side*r*.8,y-.5*h,[47,76,30],.87)
  stroke(x-r*.35,y+h*.4,x+r*.61,y+.3*h,add(tone,49),.93)
  if(r>3 && rand()<.19){
    oval(x,y-h*.55,1.77,1.24,[251,217,155],1)
    pixel(x,y-h,[255,246,210])
  }
}

function stream(place,orillas=data){
  const {rio,izquierda,derecha}=orillas
  const distBank=(x,y)=>max(izquierda[y]-x,x-derecha[y])
  const rapids=[]
  for(let y=19;y<size-14;y+=86+floor(rand()*138)){
    if(abs(y-800)<61)continue
    rapids.push(y)
    const x=rio[y]+jitter()*24
    // Alternar cantos bajos y afloramientos en los rápidos.
    const escala=.96+.32*Math.cos(rapids.length*2.4)
    for(let j=0;j<2+rand()*3;j++){
      const xx=x+jitter()*19,yy=y+jitter()*11
      if(distBank(round(xx),round(yy))<-7)place(stone,xx,yy,Math.max(2,(2.2+rand()*5.9)*escala),true)
    }
    for(let j=0;j<58;j++){
      const u=x+jitter()*24,v=y+rand()*13+jitter()*4
      if(distBank(round(u),round(v))<-8)stroke(u,v,u+rand()*5,v+jitter()*1.75,foam,.14+rand()*.68)
    }
  }
  for(const side of [-1,1]){
    const shore=side<0?izquierda:derecha
    const exposed=y=>noise(379+side*214,y,27)+noise(94+side*36,y,12)*.51
    for(let y=0;y<size;y+=2+floor(rand()*6)){
      if(abs(y-800)<19)continue
      const x=shore[y]
      const outcrop=exposed(y)
      if(outcrop>.13 && rand()<.31+outcrop*.7){
        // Bloques en el exterior de la curva y fragmentos al pie del talud.
        const radius=2.8+rand()*5.8+outcrop*2.9
        const offset=rand()*17-7
        place(stone,x+side*offset,y,radius,offset<2,true)
        if(rand()<.63)place(stone,x+side*(offset+9),y+jitter()*9,radius*.66,false,true)
        if(rand()<.54)place(stone,x-side*(rand()*7+4),y+1,1.7+rand()*3.6,true)
      }else{
        for(let j=0;j<4;j++){
          const u=round(x+side*(rand()*9-2)),v=round(y+jitter()*4)
          const d=distBank(u,v)
          if(d>=0 && d<8)gravel(u,v,.64+rand()*.96)
          if(d<0 && d>-4 && rand()<.63)stroke(u,v,u+2,v,foam,.41)
        }
      }
      if(rand()<.48)place(grass,x+side*(5+rand()*13),y+1,4+rand()*5)
      if(rand()<.28)place(flowers,x+side*(10+rand()*9),y+2,4+rand()*5,pick([0,1,2,3,4,5]),rand()<.38)
    }
    for(let y=9;y<size-10;y+=16+floor(rand()*33)){
      if(abs(y-800)<42 || exposed(y)>.53)continue
      const reeds=2+floor(rand()*5)
      for(let j=0;j<reeds;j++){
        const v=clamp(round(y+jitter()*11),0,size-1),u=shore[v]+side*(rand()*13-3)
        const tall=ramp(-.3,.66,noise(498+side*149,y,59))
        const h=(9+rand()*19)*(.46+.59*tall)
        // El reflejo está en el agua, por debajo de las hojas y las piedras.
        for(let k=0;k<h*3;k++){
          const i=round(u+jitter()*h),w=round(v+rand()*h*.73)
          if(distBank(i,w)<0)stroke(i,w,i+1,w,k%9?deep:[132,135,31],.29)
        }
        if(tall>.2 || j===0)place(grass,u,v,h,tall>.35)
      }
      if(rand()<.4){
        const n=5+floor(rand()*6)
        for(let j=0;j<n;j++){
          const u=round(shore[y]-side*(11+rand()*18)),v=round(y+jitter()*17)
          if(distBank(u,v)<-5 && rapids.every(near=>abs(v-near)>21))lily(u,v,1.85+rand()*3.07)
        }
      }
    }
  }
}

function lagoon(place){
  for(const [x,y] of [[293,804],[362,830],[344,809]]){
    for(let i=0;i<10;i++){
      const u=round(x+jitter()*11),v=round(y+jitter()*8)
      if(pond(u,v)<-5)lily(u,v,1.8+rand()*3.2)
    }
  }
  // Las matas más altas crecen en manchones y dejan visibles las dos bahías.
  for(let y=772;y<=855;y+=4)for(let x=260;x<=405;x+=5){
    const u=round(x+jitter()*2),v=round(y+jitter()*2)
    const d=pond(u,v)
    if(abs(d)>16 || distRoad(u,v)<18)continue
    const patch=noise(u,v,23,26)
    if(d<-6 && patch>.13 && rand()<.4)lily(u,v,1.9+rand()*3.2)
    if(d>=-2 && d<=4){
      if(patch<-.27 && rand()<.6)place(stone,u,v,3+rand()*7,d<2,true)
      else if(patch>.15 && rand()<.66)place(grass,u,v,9+rand()*12,true)
      else if(rand()<.75)gravel(u,v,1+rand())
    }
    if(d>6 && rand()<.18)place(grass,u,v,3+rand()*5)
    if(d>8 && patch>.2 && rand()<.33)place(flowers,u,v,4+rand()*5,pick([1,2,3,4,5]),true)
  }
}

function decorate(orillas=data){
  const clusters=[]
  function place(painter,x,y,...params){
    rand()
    clusters.push({painter,x,y,seed,params})
  }
  if(orillas===data){
    pasture()
    wildflowers(place)
  }
  stream(place,orillas)
  if(orillas===data){
    wheelTracks(place)
    lagoon(place)
  }
  clusters.sort((a,b)=>a.y-b.y)
  for(const site of clusters){
    // El orden de profundidad sólo modifica la oclusión, no la forma.
    seed=site.seed
    site.painter(site.x,site.y,...site.params)
  }
}

// Una mezcla muy corta conserva los trazos de dos a cuatro píxeles y suaviza
// la transición de los detalles de una sola muestra al inclinar el terreno.
function finish(){
  const pixels=Buffer.from(buffer)
  const stride=size*3
  for(let y=1;y<size-1;y++)for(let i=y*stride+3;i<(y+1)*stride-3;i++){
    const avg=(buffer[i-3]+buffer[i+3]+buffer[i-stride]+buffer[i+stride])*.25
    const blend=.35+.18*ramp(24,88,abs(buffer[i]-avg))
    pixels[i]=round(lerp(buffer[i],avg,blend))
  }
  return pixels
}

// Cada render parte de la semilla que deja la geometría de las orillas.
const paintSeed=seed
async function render(){
  const sharp = require('sharp')
  const {data:grass,info}=await sharp(path.join(__dirname,'../../web/estudios/pasto.png')).removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(info.channels,3)
  seed=paintSeed
  world(grass,info.width,info.height)
  decorate()
  assert.equal(rio[800],800)
  assert.equal(izquierda[800],756)
  assert.equal(derecha[800],844)
  for(const [x,y] of [[688,816],[800,800],[944,800]]) assert.equal(data.camino[x],y)
  for(const [x,y] of [[496,688],[1008,688],[1118,406]]) assert(distRoad(x,y)<.1)
  return sharp(finish(),{raw:{width:size,height:size,channels:3}})
    .withMetadata({density:96,orientation:1}).png().toBuffer()
}

// Franja independiente para continuar el río más allá de la muestra.
// El recorrido se pinta en el mismo sentido que el valle, de norte a sur.
// Toda la operación es síncrona, como la fase de pintura de render().
function pintarRiberas(orillas) {
  const {rio,izquierda,derecha}=orillas
  const anterior=seed
  seed=paintSeed+37
  for(let y=0;y<size;y++){
    for(let x=izquierda[y]-51;x<=derecha[y]+51;x++){
      const d=max(izquierda[y]-x,x-derecha[y])
      if(d<0)water(x,y,-d,rio)
      else {
        const v=noise(x+72,y,32,24)
        const textura=21*jitter()+22*noise(x,y,3)+24*v
        const sombra=ramp(5,0,d)*(x<rio[y]?32:66)
        const orilla=ramp(12+v*7,0,d)
        write(3*(y*size+x), 68+textura+41*orilla-sombra,
          88+textura*.9-sombra, 31+textura*.55+18*orilla-sombra*.6)
      }
    }
  }
  decorate(orillas)
  seed=anterior
  return finish()
}

module.exports={data,render,distRoad,distBank,tracks,spline,pintarRiberas}
if(require.main===module)render()
  .then(png=>require('node:fs').promises.writeFile(path.join(__dirname,'terreno.png'),png))
  .catch(error=>{console.error(error);process.exitCode=1})
