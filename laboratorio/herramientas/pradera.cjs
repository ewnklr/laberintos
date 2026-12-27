'use strict'

// La humedad y la insolación varían a escalas distintas. La tierra de
// las orillas y el agua mantienen la geometría y los rápidos de terreno.cjs.
const sharp = require('sharp')
const {distBank,distRoad} = require('./terreno.cjs')
const {abs,round,floor,min,max,sqrt} = Math
const lado=1600
const molino=[244,728]
const unit=x=>max(0,min(1,x))
const curva=x=>x*x*(3-2*x)
const rampa=(a,b,x)=>curva(unit((x-a)/(b-a)))
const mezclar=(a,b,t)=>a+(b-a)*t
const byte=x=>round(max(0,min(255,x)))

function aleatorio(semilla) {
  return ()=>((semilla=(Math.imul(1664525,semilla)+1013904223)>>>0)/4294967296)
}

function campo(azar) {
  const matriz=Float32Array.from({length:512*512},()=>azar()*2-1)
  return (x,y,dx,dy=dx)=>{
    x/=dx; y/=dy
    const i=floor(x),j=floor(y)
    const ax=curva(x-i),ay=curva(y-j)
    const izq=i&511, der=(i+1)&511
    const a=(j&511)*512,b=((j+1)&511)*512
    return mezclar(mezclar(matriz[a+izq],matriz[a+der],ax),mezclar(matriz[b+izq],matriz[b+der],ax),ay)
  }
}

// El ramal desciende hasta la curva frente a la laguna. Medir por
// proyección sobre cada tramo evita discontinuidades en las rodadas.
const ramal=[molino,[246,735],[242,748],[234,759],[220,770],[211,780]]
// Las tablas del aserradero se adelantan 16 píxeles hacia el oeste
// respecto del centro de la fachada. Curvar sólo el acceso a ese patio.
const aserradero=[[1008,688],[993,694],[987,700],[984,708],[983,717],[982,724],
                   [979,731],[977,739],[974,747],[970,754]]
function distancia(x,y) {
  if (x>=947 && x<=1055 && y>=657 && y<=752) {
    const original=distRoad(x,y)
    const t=rampa(732,750,y)
    return mezclar(tramo(x,y,aserradero,90),original,t)
  }
  const d=distRoad(x,y)
  return x<174 || x>281 || y<694 || y>820 ? d : tramo(x,y,ramal,d)
}
function tramo(x,y,ramal,d) {
  for (let i=1; i<ramal.length; i++) {
    const [u,v]=ramal[i-1],dx=ramal[i][0]-u,dy=ramal[i][1]-v
    const t=unit(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy))
    d=min(d,sqrt((x-u-t*dx)**2+(y-v-t*dy)**2))
  }
  return d
}

function sotobosque(piezas) {
  const sombra=new Uint8Array(lado*lado)
  for (const [k,x,y] of piezas) {
    const arbol=/^[rapj][1-9]$/.test(k)
    const piedra=['sierra','pico','risco','loma','cresta','granito','laja','agujas','estratos','columnas','canto','dintel'].includes(k)
    const arbusto=k.startsWith('base-')||['retama','flores','rosal','tronco','tocon'].includes(k)
    if (!arbol && !piedra && !arbusto) continue
    const radio=arbol?(k[0]==='j'?20:31):piedra?45:23
    for (let j=-radio;j<=radio;j++) for (let i=-radio;i<=radio;i++) {
      if (x+i<0||x+i>=lado||y+j<0||y+j>=lado)continue
      const d=(i*i+j*j*1.75)/(radio*radio)
      if (d>=1)continue
      const q=x+i+lado*(y+j)
      sombra[q]=min(255,sombra[q]+(arbol?186:104)*(1-d)**2)
    }
  }
  return sombra
}

// Bajos de tierra apisonada. Cada carro ensancha la huella, y el paso
// hacia el cobertizo deja una franja de suelo seco entre los troncos.
function patios(piezas) {
  const capa=new Uint8Array(lado*lado)
  const radios={
    castillo:[37,20],molino:[47,17],aserradero:[69,36],cobertizo:[53,31],torre:[41,18],posta:[52,23],
    colina:[48,24],desfiladero:[48,28],ladera:[54,26],pozo:[54,29],dintel:[40,16],columnas:[50,17],
    carro:[44,22],'carro-este':[44,22],tablas:[37,21],caballete:[39,25],tajo:[30,21],cerca:[27,15],
  }
  const pisar=(x,y,ancho,alto,peso)=>{
    for (let j=max(0,y-alto); j<=min(lado-1,y+alto); j++) {
      for (let i=max(0,x-ancho); i<=min(lado-1,x+ancho); i++) {
        const d=((x-i)/ancho)**2+((y-j)/alto)**2
        if (d>1) continue
        const q=i+j*lado
        capa[q]=max(capa[q],byte(peso*rampa(1,0,d)))
      }
    }
  }
  for (const [id,x,y] of piezas) {
    if (radios[id]) pisar(x,y,...radios[id],id==='cerca'?150:id.startsWith('carro')||id==='tajo'?184:202)
  }
  for (const [x,y] of [[1196,772],[1212,756],[1227,745],[935,716],[957,706],[988,701],
                       [1017,699],[1046,711],[1060,718],[1080,722]]) pisar(x,y,39,19,163)
  return capa
}

function calzada(d,x,y,n,grano) {
  const borde=n(x,y,10,13), terron=n(x+53,y,3,2)
  const ancho=5.75+borde*.74+terron*.71
  const rodada=abs(d-2.75-.38*n(x,y,10)-.20*terron)
  const huella=rampa(1.69,.44,rodada)*(.79+.39*n(x+43,y,19))
  const cresta=rampa(2.8,1.4,rodada)-rampa(1.4,.4,rodada)
  const cuneta=rampa(ancho-1.3,ancho+.9,d)
  const tierra=grano*1.2+terron*15+borde*8+30*cresta-35*huella-42*cuneta
  const camino=1-rampa(ancho-1.1,ancho+3.2+grano*.065,d)
  // La calzada de la ciudad sigue al puente hasta la bifurcación
  // del aserradero. La tierra es visible en las juntas gastadas.
  const caliza=rampa(4,-1,d-ancho+.6)*rampa(483,503,x)*rampa(955,935,x)*rampa(689,719,y+.30*(x-496))*rampa(860,843,y)
  if(caliza<.01) return [151+tierra,119+tierra*.90,86+tierra*.73,camino]
  const a=x*.243+y*.044,b=y*.318-x*.057
  let cerca=10,otra=10,tono=0,incidencia=0
  for(let i=floor(a)-1;i<=floor(a)+1;i++) for(let j=floor(b)-1;j<=floor(b)+1;j++){
    const dx=a-i-.5-n(i,j,1)*.38,dy=b-j-.5-n(i+72,j,1)*.34
    const dist=dx*dx+dy*dy
    if(dist<cerca){
      otra=cerca
      cerca=dist
      tono=n(i,j+127,1)*32
      incidencia=dx*.54+dy
    }else if(dist<otra)otra=dist
  }
  const junta=rampa(.32,.02,otra-cerca)
  const piedra=tono*.78-53*junta+27*incidencia+35*rampa(.16,.52,incidencia)*(1-junta)
              +borde*9+grano*.88-23*rampa(3,6,d)
  return [mezclar(151+tierra,155+piedra,caliza),mezclar(119+tierra*.90,138+piedra*.93,caliza),
    mezclar(86+tierra*.73,118+piedra*.85,caliza),camino]
}

function sembrarHierba(destino,n,azar) {
  // Los mechones se agrupan en pequeñas islas. Se preserva una franja
  // limpia en la vereda y el espacio de las rodadas en el camino.
  function punto(x,y,c,a) {
    if (x<0||x>=lado||y<0||y>=lado)return
    const k=3*(x+y*lado)
    for (let i=0;i<3;i++) destino[k+i]=byte(mezclar(destino[k+i],c[i],a))
  }
  const tintes=[[214,206,102],[152,172,50],[198,183,54],[160,189,61],[225,206,119]]
  const flores=[[251,223,98],[255,236,183],[248,163,96],[179,151,235],[216,72,56]]
  const sombra=[28,45,15]
  const elegir=lista=>lista[floor(azar()*lista.length)]
  for(let j=0; j<10900; j++) {
    const x=floor(azar()*lado), y=floor(azar()*lado)
    const d=distancia(x,y)
    if (distBank(x,y)<17 || d<5) continue
    if (d<11) {
      if(azar()<.24) continue
      for(let u=0;u<4;u++) {
        const a=x+round(azar()*8-4), b=y+round(azar()*7-3)
        punto(a-1,b,[69,44,26],.76)
        punto(a,b,[251,208,151],.86)
        if (azar()<.63) punto(a+1,b,[241,205,153],.57)
      }
      continue
    }
    const grupo=n(x,y,38,24)
    if (grupo<-.12 && azar()<.76) continue
    const tono=elegir(tintes)
    const flor=azar()<.016 && grupo>.07 && d>21 ? elegir(flores) : null
    const cantidad=3+floor(azar()*9)
    for(let i=0;i<cantidad;i++) {
      const a=x+round((azar()+azar()-1)*14), b=y+round((azar()+azar()-1)*7)
      if(a<0 || a>=lado || b<0 || b>=lado || distancia(a,b)<8)continue
      const h=1+floor(azar()*2)
      const luz=.10+azar()*.14
      punto(a-1,b,sombra,luz*.79)
      punto(a,b,tono,luz)
      punto(a+1,b,tono,luz*.75)
      if (h===2) {
        punto(a+1,b-1,tono,luz)
        punto(a-1,b-1,sombra,luz*.66)
      }
      if (flor && azar()<.64) {
        punto(a-1,b-2,sombra,.75)
        punto(a,b-2,flor,.94)
        punto(a+1,b-2,flor,.80)
        punto(a+1,b-3,[254,242,211],.73)
      }
    }
  }
}

// Compartir materiales y coordenadas de ruido con las extensiones
// exteriores para que la transición se haga a la escala de la pradera.
function color(x,y,d,n,azar,sombra=0,patio=0) {
  const norte=n(x,y,74,52)
  const calido=n(x+243,y,94,135)+n(x,y,27,19)*.54
  const loma=n(x,y,19,13)+.64*n(x+83,y,8,5)
  const espiga=n(x,y,3.8,2.4)+.64*n(x+132,y,2.1,1.5)
  const grano=(azar()+azar()-1)*19+n(x,y,1.6,1.4)*7
  const umbria=unit(sombra/255*(1+.36*loma+.24*espiga))
  const sol=norte*5+loma*5+espiga*4+grano*.76
  const seco=rampa(-.30,.80,calido+.16*loma+.12*espiga)
  let r=46+sol+18*seco-20*umbria
  let g=79+sol+5*seco-28*umbria
  let b=40+sol*.52-6*seco-10*umbria
  const gastado=rampa(.46,.92,calido*.48+.28*loma+.20*espiga+.14*norte)
  r+=gastado*34
  g-=gastado*12
  b+=gastado*4
  if (patio) {
    const fuerza=rampa(.06,.88,patio/255+espiga*.17+grano*.006)
    const tierra=sol*.93+espiga*10+n(x,y,4,2)*12
    r=mezclar(r,127+tierra,fuerza)
    g=mezclar(g,92+tierra*.83,fuerza)
    b=mezclar(b,57+tierra*.65,fuerza)
  }
  if (d<17) {
    const [tr,tg,tb,a]=calzada(d,x,y,n,grano)
    const talud=rampa(14,8,d)
    r=mezclar(r+12*talud,tr,a)
    g=mezclar(g-8*talud,tg,a)
    b=mezclar(b-7*talud,tb,a)
  }
  return [r,g,b,loma]
}

async function pradera(archivo,piezas) {
  const azar=aleatorio(646704)
  const n=campo(azar), sombra=sotobosque(piezas), patio=patios(piezas)
  const {data:pix,info}=await sharp(archivo).removeAlpha().raw().toBuffer({resolveWithObject:true})
  for(let y=0;y<lado;y++) for(let x=0;x<lado;x++) {
    const i=x+y*lado,k=3*i
    const orilla=distBank(x,y)
    if (orilla<1) {
      if (pix[k+2]<=pix[k]+15) continue
      pix[k]=byte(pix[k]*.96+5)
      pix[k+1]=byte(pix[k+1]*.84+2)
      pix[k+2]=byte(pix[k+2]*.86+8)
      continue
    }
    const d=distancia(x,y)
    const [r,g,b,loma]=color(x,y,d,n,azar,sombra[i],patio[i])
    // Los cantos, los juncos y las flores de ribera sobresalen de la
    // línea de costa. El borde irregular impide leerla como una banda.
    const franja=rampa(3,17+loma*4,orilla)
    const verde=pix[k+1]>pix[k]*.94 && pix[k+2]<pix[k]*.78
    pix[k]=byte(mezclar(pix[k]*(verde ? .74 : 1),r,franja))
    pix[k+1]=byte(mezclar(pix[k+1],g,franja))
    pix[k+2]=byte(mezclar(pix[k+2]+(verde?8:0),b,franja))
  }
  sembrarHierba(pix,n,azar)
  return sharp(pix,{raw:info})
}

module.exports={pradera,molino,camino:distancia,campo,aleatorio,color}
