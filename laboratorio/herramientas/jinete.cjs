'use strict'

// Caballo en estación. El origen está entre los cuatro apoyos del camino,
// X hacia el hocico, Y al costado derecho del animal, Z hacia la coronilla.
const {abs,cos,hypot,max,min,PI,sin}=Math
const vuelta=PI*2
const cascos=[[-20,3.5,0],[-13,-3.5,0],[9,3.5,0],[16,-3.5,0]]
const interpolar=(a,b,t)=>a+(b-a)*t
const color=(c,k=1,b=0)=>[(c>>16)*k,(c>>8&255)*k,(c&255)*k,b]
const fijo=(c,b,k)=>{const rgb=color(c,k,b);return ()=>rgb}
const oro=fijo(0xe99d20,69,1.06),laton=fijo(0xb76a24,52)
const cuero=fijo(0x4b251b,11),sombra=fijo(0x21151a),noche=fijo(0x091648)
const hierro=fijo(0x484658,113),marfil=fijo(0xf3ddbf,29)
const acero=(u,v)=>color(0x948c84,.81+.15*cos(vuelta*(u-.21))-.19*cos(vuelta*v),109)
const pelo=(u,v)=>color(0x8c5033,.95+.083*sin(46*u+v*5)+.14*cos(8*u),48)
const crin=(u,v)=>color(0x603720,1.02+.33*sin(38*u+v*6),43)
const azul=(u,v)=>color(0x164aaf,.9+.25*sin(v*6+u*4),34)

// Contorno del león rampante bordado sobre el paño. Coordenadas locales
// del tejido, desde el asta hacia las farpas y desde la vaina al borde.
const leon=[
  [2,.2],[3,1],[4.4,0],[4.5,1.5],[5.5,2.3],[4.2,4.1],[6.6,6.6],[7.8,6.6],
  [7.3,4.5],[9.3,2.5],[8.5,1.3],[9.4,.6],[11,2],[10.4,3.6],[8.8,4.5],
  [9.6,6.5],[9.2,8],[7,8.3],[7,9.1],[8.9,9.5],[8.4,12],[5.9,12],
  [6.3,11],[7.1,10.8],[4.8,9.6],[4.4,8.4],[3.1,9.6],[3.6,11.7],[1,12],
  [.3,11],[1.6,10.5],[1.5,8.4],[3.6,7.1],[3,6.2],[1.4,7],[0,6.6],[.3,5.6],
  [1.4,5.5],[2.4,4.1],[.7,4.5],[0,3.6],[.9,3.2],[2.5,3.3],[1.5,2.6],[.7,2.5],
  [.9,1.1],[2.1,1]
]
function bordado(x,y){
  if(x<0||x>11||y<0||y>12)return false
  let dentro=false
  for(let i=0,j=leon.length-1;i<leon.length;j=i++){
    const [a,b]=leon[j],[c,d]=leon[i]
    if((b>y)!==(d>y)&&x<interpolar(a,c,(y-b)/(d-b)))dentro=!dentro
  }
  return dentro
}

// Sin el pendón y el penacho se mide hasta el metal del casco. Las dos
// cámaras usan la misma malla y el mismo plano de apoyo de las herraduras.
function modelo({pendon=true,penacho=true,grados=35}={}){
  const caras=[]
  const tri=(a,b,c,material)=>caras.push({vertices:[a,b,c],material})
  // Los extremos de radio nulo reciben un abanico de triángulos en lugar
  // de dos vértices coincidentes. U recorre el contorno y V sigue el eje.
  function malla(n,h,p,m){
    let fila
    for(let j=0;j<=h;j++){
      const sig=Array.from({length:n+1},(_,i)=>p(i/n,j/h,j))
      if(j)for(let i=0;i<n;i++){
        const a=fila[i],b=fila[i+1],c=sig[i+1],d=sig[i]
        if(a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2])tri(a,b,c,m)
        if(c[0]!==d[0]||c[1]!==d[1]||c[2]!==d[2])tri(a,c,d,m)
      }
      fila=sig
    }
  }
  function perfil(m,aros,n=16){
    malla(n,aros.length-1,(u,v,j)=>{
      const [x,y,z,r,a=r]=aros[j]
      return [x+r*cos(u*vuelta),y+a*sin(u*vuelta),z,u,v]
    },m)
  }
  function ovo(m,x,y,z,r,a=r,b=r,n=12){
    const h=n/2
    perfil(m,Array.from({length:h+1},(_,j)=>{
      const e=j===h?0:sin(PI*j/h)
      return [x,y,z-b*cos(PI*j/h),r*e,a*e]
    }),n)
  }
  // Secciones normales a la trayectoria. Los mechones, correas y pliegues
  // pueden cruzar el plano medio y conservan su espesor al elevar la cámara.
  function cordon(m,puntos,n=8){
    const cruz=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
    const unidad=v=>{const k=hypot(...v);return v.map(x=>x/k)}
    let b
    const ejes=puntos.map((p,i)=>{
      const a=puntos[max(i-1,0)],d=puntos[min(i+1,puntos.length-1)]
      const t=unidad([d[0]-a[0],d[1]-a[1],d[2]-a[2]])
      const normal=unidad(cruz(t,b??(abs(t[1])>.9?[1,0,0]:[0,1,0])))
      b=cruz(normal,t)
      return [normal,b]
    })
    malla(n,puntos.length-1,(u,v,j)=>{
      const [x,y,z,r,s=r]=puntos[j], [a,b]=ejes[j]
      const p=r*cos(u*vuelta),q=s*sin(u*vuelta)
      return [x+a[0]*p+b[0]*q,y+a[1]*p+b[1]*q,z+a[2]*p+b[2]*q,u,v]
    },m)
  }

  // Grupa, vientre y pecho comparten el mismo contorno. El corvejón
  // quiebra hacia atrás, el carpo de la mano apunta hacia adelante.
  perfil(pelo,[[-4,0,20,0],[-4,0,22,9,4],[-4,0,24,15,6.7],[-4,0,29,19.6,8.4],
    [-4,0,34,20.7,8.6],[-4,0,38,19.8,7.4],[-3,0,41,17,5.3],[-1,0,43,0]],32)
  ovo(pelo,-16.7,0,33.7,8.8,8,9.6,20)
  for(const [i,[x,y]] of cascos.entries()){
    const trasera=i<2
    const cadera=trasera?-16.6:10.4
    const codo=interpolar(cadera,x,.4)+(trasera?3:-1.32)
    const rodilla=interpolar(cadera,x,.84)+(trasera?-1.68:-.56)
    perfil((u,v,z)=>z<8.1+.85*cos(u*vuelta-1.4)?marfil():pelo(u,v),[
      [x,y,1,1.53,1.42],[x-.9,y,4,1.39,1.24],[x-1.3,y,5.8,1.85,1.54],
      [x-1.1,y,7.3,1.48,1.12],[rodilla-.35,y,11.6,1.57,1.33],[rodilla,y,14.1,1.88,1.54],
      [rodilla,y,15.7,1.75,1.5],[interpolar(rodilla,codo,.56),y,20.2,trasera?3.1:2.38,2.25],
      [codo,y,24,trasera?4.9:3.35,3],[cadera,y*.91,30,trasera?6.5:5,4.8],
      [cadera,y*.74,35,5.74,4.77],[cadera,y*.63,40,3.9,2.8],[cadera,y*.5,42,0]])
    perfil(fijo(0x382125,48),[[x,y,0,0],[x,y,0,2.51,1.8],[x,y,.72,2.42,1.76],
      [x-.33,y,2.35,1.85,1.58],[x-.46,y,2.55,1.46,1.43]],12)
  }
  // Cola con mechones de distinta longitud, separados en la punta.
  for(let i=-2;i<=2;i++){
    const a=i*.72
    cordon(i===-1||i===2?crin:fijo(0x35201d,31),[[-22,a,37,1],[-26,a,34.7,2.3],
      [-28+a*.5,a,30.6,2.7],[-29+a,a*1.4,24.2,2.1],[-29.66+a*.95,a,19+i,1.65],
      [-32.8+a*a,a,15.6+i,0]])
  }
  // Cuello arqueado, testuz, carrillos y ollares.
  perfil(pelo,[[10,0,25,0],[11,0,31,6.3,6.1],[12,0,36,7.1,6.2],
    [13.2,0,40,6.65,5.4],[14.2,0,44,6,4.9],[16.6,0,48,5.1,4.34],
    [19.4,0,52,4.43,3.74],[21,0,55,3.04,2.61],[22,0,56.3,0]],20)
  perfil((u,v,z)=>z<40.3?cuero():cos(vuelta*u)>.963?marfil():pelo(u,v),
    [[29.5,0,37.4,0],[29.8,0,37.9,2.27,2.2],[29.5,0,39.6,3.35,2.86],
      [29,0,41.2,3.45,2.9],[27.2,0,43.8,3.1,2.6],[25.4,0,46.8,4.25,3.2],
      [23.2,0,49,5.34,4.25],[22.9,0,51.8,5.04,4.27],[22.7,0,54.2,4,3.3],
      [22.1,0,55.8,2.76,2.58],[22,0,56.6,0]],20)
  for(const l of [-1,1]){
    perfil(pelo,[[22,l*2,54,1.38,1.36],[22.65,l*2.7,56.7,1.56,1.34],
      [23.52-l*.84,l*3.18,58.3,1.01,.82],[24.3-l*1.69,l*3.5,60.3,0]],10)
    ovo(sombra,26,l*3.68,50.4,1.19,.82,.94)
    ovo(marfil,26.29,l*4.37,50.84,.38)
    ovo(sombra,31.2,l*2.49,40.36,1.05,.7,.92)
    cordon(sombra,[[22,l*1.2,56,.7],[22.2,l*4.36,51.6,.75],[23.54,l*4.64,48,.78],
      [26.53,l*3.55,44.1,.78],[27.8,l*3.04,40.13,.74]])
    cordon(cuero,[[23.3,l*4.23,52,.72],[26.8,l*3.42,52.7,.73],[27.5,0,53.1,.55]])
    cordon(cuero,[[26.5,l*2.82,42.2,.77],[29.4,l*2.72,42.4,.79],[31.44,0,42.91,.81]])
    ovo(oro,22.4,l*4.73,51,.95)
    ovo(oro,27.9,l*2.89,40.38,.94)
    cordon(sombra,[[28,l*2.77,40,.67],[25,l*4.24,37.6,.67],[21,l*5.23,37.5,.71],
      [16,l*7.44,40,.92],[9,l*5.72,49.12,.82]])
  }
  // Las dos riendas llegan al guante derecho por encima del cuello.
  cordon(cuero,[[9,-5.72,49.12,.82],[7.4,-3.72,49.44,.63],
    [7.4,0,49.37,.63],[8.72,5.29,49.19,.63]])
  cordon(crin,[[6,0,39,1],[8,0,45,2.32],[12,0,50,2.84],[17,0,54,2.79],
    [21,0,56,2.47],[25,.5,55,0]],12)
  for(let i=0;i<9;i++){
    const u=i/8,x=8.4+12.1*u,z=45+12.1*u-1.26*u*u
    cordon(i%3===1?fijo(0x985c32,51):crin,[[x,0,z+1,1.52],[x-.42,2,z-.2,1.79],
      [x-.51,3.98,z-1.85,1.66],[x-3.13,5.63,z-5.3,.91],[x-3.85,5.64,z-7.4,0]])
  }

  // Gualdrapa. Las puntas del ribete siguen los pliegues de cada paño.
  for(const l of [-1,1]){
    const faldon=(u,v)=>{
      const t=4*u%1
      const x=-18+34*u
      const y=8.58+sin(PI*u)-2.65*u**5-.82*cos(vuelta*t)-4.5*(1-v)**5
      const z=42.8-v*(15.25+3.64*(1-abs(2*t-1)))+.8*sin(PI*u)
      return [x,l*y,z,u,v]
    }
    malla(48,10,faldon,(u,v)=>{
      const a=abs(4*u%1-.5),b=abs(v-.66)
      if(v>.98||u<.026||u>.974)return cuero()
      if(v>.883||v<.09||a+b<.155||a<.065&&b<.18)return oro()
      return color(0x184297,.82-.2*cos(4*u*vuelta))
    })
    cordon(cuero,[[9,l*3,43,1.6],[12,l*6,39,1.8],[16,l*6,35,1.67],[18,0,33,1.5]])
    cordon(laton,[[9,l*4,44,1.1],[12,l*7,40,1.12],[16.7,l*6.7,36,1.09],[18.6,0,34,1.1]])
    for(let i=0;i<3;i++)ovo(oro,12.6+2*i,l*(7.9-.42*i),40-1.8*i,.71)
    ovo(cuero,-2.85,l*6.2,39.63,8.5,3.1,5.53)
    cordon(laton,[[-3.4,l*8.66,40,.53],[-3.6,l*9.55,34,.66],[-3.58,l*9.67,28.38,.64]])
    ovo(oro,-3.55,l*9.72,34.6,1.18,.87,1.26)
  }
  // Jinete, botas en los estribos, placas de la armadura y visera.
  perfil(hierro,[[-3,0,39,0],[-3,0,43,5.7,6.71],[-2.9,0,48,4.8,5.4],
    [-2.2,0,54,5.75,6.44],[-1.68,0,58,5,6.39],[-1.6,0,62,3.1,3.82],[-2,0,64,0]])
  perfil(cuero,[[-2.74,0,46,5.25,5.92],[-2.69,0,48.3,5.37,5.91]])
  for(const l of [-1,1]){
    cordon((u,v)=>v>.84||v<.42?hierro():acero(u,v),[[-3,l*4.28,44.2,3.25],[-1,l*7,42.5,3.07],
      [4.64,l*8.5,36.88,2.64]])
    ovo(hierro,4.91,l*8.8,36.3,2.95,2.62,2.74)
    ovo(laton,4.96,l*11.1,36.4,1.36,.9,1.39)
    cordon(acero,[[4.47,l*9.8,35.2,2.53],[4.16,l*10,32.85,2.47],
      [3.52,l*10.21,28.51,1.86],[3.3,l*10,26,1.76]])
    cordon(cuero,[[3.4,l*10,27.1,1.88],[3.55,l*10.22,24.79,2.1],[7.4,l*10.32,24,1.39]])
    ovo(acero,6.78,l*10.33,24.48,2.49,1.92,1.63)
    cordon(laton,[[4,l*10.33,28,.47],[4.5,l*12,25,.51],[4.22,l*11.85,22.77,.52],
      [4.22,l*9.02,22.77,.58]])
    const mano=l===1?[8.68,5.36,49.24]:[3.58,-4.42,54.6]
    cordon(hierro,[[-1,l*5,58.4,2.9],[1,l*6.08,50,2.86],[...mano,1.85]])
    ovo((u,v)=>v<.44?hierro():acero(u,v),-.51,l*5.59,57.61,3.6,3.01,3.74)
    ovo(hierro,1,l*6.26,51,2.35)
    cordon((u,v)=>v>.78?laton():acero(u,v),[[1.66,l*6.36,50.5,2.39],[...mano,1.66]])
    ovo(cuero,...mano,2.09,1.7,1.97)
    ovo(laton,mano[0],mano[1]+l*1.74,mano[2],1.16,.44,1.3)
  }
  perfil((u,v)=>v<.19?hierro():acero(u,v),[[-1,0,61.15,4.81,4.7],[-1,0,62.6,4,4],[-1.43,0,65.2,4.6,4.23],
    [-1.44,0,68.6,4.79,4.63],[-1.52,0,70.5,4.23,4.27],[-1.72,0,72.03,3.04,3.1],
    [-1.84,0,72.84,1.42,1.51],[-1.89,0,73.15,0]],20)
  perfil(hierro,[[.21,0,62,3.71,3.56],[.12,0,65.7,4.67,4.02]])
  perfil(sombra,[[.22,0,65.4,4.4,4.2],[.1,0,67.32,4.83,4.31]])
  perfil(oro,[[.05,0,67.35,5.2,4.76],[-.44,0,68.41,4.45,4.68]])
  for(const l of [-1,1]){
    ovo(laton,-.16,l*4.73,66.71,.98,.62,1.09)
    cordon(hierro,[[-.3,l*4.74,66,.43],[-.2,l*4.56,63,.34],[2,l*3.1,62.45,.35]])
  }
  if(penacho){
    ovo(oro,-2,0,73.34,1.69)
    for(let i=-2;i<=2;i++){
      const y=i*.77
      cordon(i%2?noche:azul,[[-2,y,73.68,1.26],[-3.89,y,77,2.23],[-7.02,y,77.32,2.44],
        [-10,y,75.03,2.43],[-11.5,y,71.7,1.62],[-12.22+i*.62,y,68.6+i*.71,0]])
    }
  }

  // La capa rodea el cuello, se abre con el viento y cae sobre la grupa.
  // En cada sección la mitad próxima baja por el costado de la silla.
  const ondaCapa=(u,v)=>sin(vuelta*(3.66*u+.23*sin(v*3.5)))
  const capa=(u,v)=>{
    const t=u*PI/2
    const vuelo=v**1.82
    const x=interpolar(-5.6+5.42*u**3,-25.72+14.62*u**2.43,vuelo)
    const y=interpolar(-4.63+10.1*sin(t),-4.27+15.62*sin(t),v)+2.1*sin(v*PI)
    const z=interpolar(62.31-1.06*u,42.5-8.35*u*u,v)+.44*sin(PI*v)
    const pliegue=(.57+1.51*v)*ondaCapa(u,v)
    return [x-.58*pliegue,y+sin(t)*pliegue,z+cos(t)*pliegue,u,v]
  }
  malla(48,20,capa,(u,v)=>{
    if(u>.974||u<.028||v>.943)return oro()
    if(u>.948||v>.909||v<.09)return noche()
    return color(0x1346a7,.88+.27*ondaCapa(u,v),47)
  })
  cordon(oro,Array.from({length:21},(_,i)=>[...capa(1,i/20).slice(0,3),.52]))
  ovo(azul,-2.81,0,61.1,5.33,5.73,2.1)
  ovo(oro,.28,5.34,60.1,1.28,1,1.52)

  if(pendon){
    // Asta por detrás del yelmo, sujeta por la mano izquierda.
    const x=4.48,y=-4.7
    perfil(laton,[[x,y,41,1],[x,y,90,.91],[x,y,106.44,.87]],10)
    for(const z of [84.62,104.3,106.81])ovo(oro,x,y,z,1.33)
    perfil(oro,[[x,y,106.5,.87],[x,y,107.5,1.7],[x,y,110.22,0]],8)
    // Dos farpas con filete dorado y un león en el paño junto al asta.
    function estandarte(u,v){
      const f=max(0,2*u-1)
      const onda=sin(11.74*u+v*.86)*min(1,.15+2.54*u)
      return [x-.63-36.28*u,y+4*u+2.39*onda,103.9-18.88*v+.68*onda-2.8*u+(v-.5)*f*6.54,u,v]
    }
    const corte=u=>max(0,u-.5)*.59
    const tela=(u,v)=>{
      if(v<.083||v>.918||u<.045||u>.494&&abs(v-.5)<corte(u)+.085)return oro()
      if(bordado((u-.099)*37,(v-.138)*16.6))return color(0xffc02b,1.24,42)
      return color(0x133d9f,1+.19*sin(11*u))
    }
    for(const l of [-1,1]){
      malla(40,5,(u,v)=>estandarte(u,.5+l*interpolar(corte(u),.5,v)),tela)
    }
  }
  // La referencia de escala se mantiene en la toma baja de control.
  // Compensar la altura del modelo antes de calcular luces y sombras.
  if(grados===22)for(const v of new Set(caras.flatMap(c=>c.vertices)))v[2]*=.90
  return caras
}
module.exports={modelo,cascos}
