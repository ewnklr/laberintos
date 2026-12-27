'use strict'

// El valle jugable termina en 1600. Los márgenes sólo contienen paisaje.
// Las salidas continúan con la tangente del camino y el ancho de cada orilla.
const {join}=require('node:path')
const fs=require('node:fs/promises')
const sharp=require('sharp')
const {data,spline,pintarRiberas}=require('./terreno.cjs')
const {aleatorio,campo,color}=require('./pradera.cjs')
const {render,modelos}=require('./maquetas.cjs')
const {escala}=require('./aventura.cjs')
const {sombras}=require('./apoyos.cjs')
const {min,max,round,abs,hypot}=Math
const mapa=require('../godot/arte/aventura/valle.json')
const L=mapa.ancho
const X=1504,Y=576
const ancho=L+2*X,alto=L+2*Y
const dir=join(__dirname,'../pantalla')
const cota=t=>max(0,min(1,t))
const suave=t=>cota(t)**2*(3-2*cota(t))
const byte=n=>max(0,min(255,round(n)))
const segmentar=(pts,a,b)=>Array.from({length:b-a},(_,i)=>{
  const t=a+i
  return [spline(pts,t),1/hypot(1,(spline(pts,t+1)-spline(pts,t-1))/2)]
})
const oeste=segmentar([[-X,624],[-868,719],[-653,639],[-441,703],[-314,782],
  [-232,775],[-106,727],[0,data.camino[0],.28],[1,data.camino[1]]],-X,0)
const este=segmentar([[L-1,data.camino[L-1],.06],[L+79,814],[L+190,789],
  [L+314,699],[L+459,695],[L+688,766],[L+954,660],[L+X,711]],L,L+X)
const norte=segmentar([[-Y,331],[-342,410],[-199,345],[-100,355],
  [0,data.norte[0],.95],[1,data.norte[1]]],-Y,0)
const salidaNorte=[[-Y,749],[-426,697],[-278,812],[-119,901],[-62,880],[0,data.rio[0],-.86]]
const salidaSur=[[L-1,data.rio[L-1],-.5],[L+108,757],[L+209,723],[L+386,832],[L+Y,717]]

// Los dos brazos se dibujan sobre un único campo de 1600 filas.
// Hay holgura antes y después de las uniones para las piedras y los juncos.
const ruido=campo(aleatorio(mapa.semilla))
const bordeN=Y+64,bordeS=L-Y-65
function perfil(y) {
  if(y>=0&&y<L)return null
  const arriba=y<0
  const borde=arriba?0:L-1
  const v=arriba?bordeN+y:bordeS+y-L+1
  const centro=spline(arriba?salidaNorte:salidaSur,y)
  const peso=suave(abs(y-borde)/40)
  const lado=(orilla,i,signo)=>{
    const irregularidad=ruido(v,i,21)*5+ruido(v,i+53,8)*2.5+ruido(v,i,2.8)*1.7
    const semiancho=44+ruido(v,103,75)*8+ruido(v,43,16)*3
    const inicial=orilla[borde]-data.rio[borde]
    return round(centro+(1-peso)*inicial+peso*(signo*semiancho+irregularidad))
  }
  return {v,a:lado(data.izquierda,72,-1),b:lado(data.derecha,290,1)}
}

function orillas(){
  const rio=[],izquierda=[],derecha=[]
  for(let v=0;v<L;v++){
    const norte=v<L/2
    const y=norte?v-bordeN:L-1+v-bordeS
    const borde=max(0,min(L-1,y))
    const p=perfil(y)??{a:data.izquierda[borde],b:data.derecha[borde]}
    izquierda.push(p.a)
    derecha.push(p.b)
    rio.push(round((p.a+p.b)*.5))
  }
  return pintarRiberas({rio,izquierda,derecha})
}
const perfilRio=Array.from({length:alto},(_,j)=>perfil(j-Y))
function camino(x,y){
  let d=Infinity
  if(x<0 || x>=L){
    const [cy,k]=x<0?oeste[x+X]:este[x-L]
    d=abs(y-cy)*k
  }
  if(y<0) {
    const [cx,k]=norte[y+Y]
    d=min(d,abs(x-cx)*k)
  }
  return d
}

function exterior(x,y){return x<0||y<0||x>=L||y>=L}
function distanciaRio(x,y){
  const p=perfilRio[y+Y]
  return p?max(p.a-x,x-p.b):Infinity
}

const natural=k=>/^(?:[rapj]\d|base-|agujas|canto|cresta|estratos|flores|granito|laja|loma|pico|retama|risco|rosal|sierra|tocon|tronco)/.test(k)
const tipos=Object.keys(mapa.proyecciones).filter(natural)
const rectangulos=Object.fromEntries(tipos.map(k=>[k,mapa.proyecciones[k].map(id=>mapa.sprites[id].slice(2))]))
const arbol=id=>/^[rapj]\d/.test(id)
const bajos=tipos.filter(k=>!arbol(k)&&k!=='tronco'&&rectangulos[k][1][1]<34)
const piedras=tipos.filter(k=>!arbol(k)&&k!=='tronco'&&rectangulos[k][1][1]>=34)
const elegir=(lista,azar)=>lista[Math.floor(azar()*lista.length)]

function sembrar(semilla,limites){
  const azar=aleatorio(semilla)
  const piezas=[],ocupados=new Set()
  const sitio=(x,y)=>Math.floor(x/14)+1024*Math.floor(y/11)
  function plantar(tipo,x,y){
    if(!exterior(x,y)||x<12-X||y<12-Y||x>=L+X-12||y>=L+Y-12)return
    if(ocupados.has(sitio(x,y)))return
    // Las sombras exteriores se dibujan detrás del suelo del valle.
    // Rechazar un apoyo si su sombra quedaría cortada en esa unión.
    const [oeste,norte,este,sur]=limites[tipo]
    if(x-oeste<L && y-norte<L && x+este>=0 && y+sur>=0)return
    for(const [w,h,ax,ay] of rectangulos[tipo]){
      const izq=x-ax,arriba=y-ay
      if(izq< -X||izq+w>L+X||arriba< -Y||arriba+h>L+Y)return
      if(izq<L&&izq+w>0&&arriba<L&&arriba+h>0)return
      for(let j=0;j<h;j+=7){
        const v=arriba+j
        const r=w*(.28+.20*j/h)
        if(camino(x,v)<r+10||distanciaRio(x,v)<r+5)return
      }
    }
    piezas.push([tipo,x||0,y||0])
    ocupados.add(sitio(x,y))
  }
  const mezcla=['r','p','a','p','r','p','a']
  // Los claros dejan ver el perfil de la calzada. Las lomas alternan
  // con pinares densos y ejemplares jóvenes en los bordes de los grupos.
  for(let i=0;i<415;i++){
    const x=round(azar()*ancho-X),y=round(azar()*alto-Y)
    const especie=elegir(mezcla,azar)
    const roca=azar()<.08
    const rx=46+azar()*121,ry=34+azar()*85
    const cantidad=roca?8:8+round(azar()*23)
    for(let j=0;j<cantidad;j++){
      const a=azar()*Math.PI*2,r=Math.sqrt(azar())
      const u=round(x+Math.cos(a)*r*rx),v=round(y+Math.sin(a)*r*ry)
      const k=azar()<.69?especie:elegir(mezcla,azar)
      const tipo=roca?elegir(piedras,azar):azar()<.18?'j'+(1+Math.floor(azar()*6)):
        k+(1+Math.floor(azar()*(k==='a'?4:5)))
      plantar(tipo,u,v)
      if(azar()<.49)plantar(elegir(bajos,azar),u+round(azar()*46-23),v+round(azar()*16))
    }
  }
  return piezas.sort((a,b)=>a[2]-b[2])
}

async function terreno(){
  const azar=aleatorio(646704),n=campo(azar)
  const origen=await sharp(join(__dirname,'../godot/arte/aventura/suelo.png')).removeAlpha().raw().toBuffer()
  const pix=Buffer.alloc(ancho*alto*3)
  const agua=orillas()
  for(let y=-Y;y<L+Y;y++){
    const perfil=perfilRio[y+Y]
    for(let x=-X;x<L+X;x++) {
      if(!exterior(x,y))continue
      const k=3*((y+Y)*ancho+x+X)
      const d=camino(x,y)
      const [r,g,b,loma]=color(x,y,d,n,azar)
      pix[k]=byte(r)
      pix[k+1]=byte(g)
      pix[k+2]=byte(b)
      if(perfil){
        const margen=distanciaRio(x,y)
        if(margen<24){
          const t=suave((21-margen+loma*4)/17)
          const idx=3*(x+perfil.v*L)
          const azul=margen<1&&agua[idx+2]>agua[idx]+15
          const verde=margen>=1&&agua[idx+1]>agua[idx]*.94&&agua[idx+2]<agua[idx]*.78
          const tono=azul?[agua[idx]*.96+5,agua[idx+1]*.84+2,agua[idx+2]*.86+8]
            :[agua[idx]*(verde ? .74 : 1),agua[idx+1],agua[idx+2]+(verde?8:0)]
          // Fundir la última fila de agua en los tres primeros píxeles.
          const cerca=y<0?-y:y-L+1
          const borde=y<0?0:L-1
          const v=suave((cerca+ruido(x,77,5)*1.1)/3.5)
          for(let c=0;c<3;c++){
            const transicion=v*tono[c]+(1-v)*origen[3*(borde*L+x)+c]
            pix[k+c]=byte(pix[k+c]*(1-t)+transicion*t)
          }
        }
      }
    }
  }
  // Agregar grava a las dos rodadas usando la distancia al eje de cada salida.
  for(let i=0;i<135000;i++){
    const x=Math.floor(azar()*ancho)-X,y=Math.floor(azar()*alto)-Y
    if(!exterior(x,y))continue
    const d=camino(x,y)
    if(d<3||d>10)continue
    const k=3*((y+Y)*ancho+x+X)
    if(x===-X||x===L+X-1||y===-Y)continue
    for(let c=0;c<3;c++){
      pix[k+c]=[233,205,163][c]
      pix[k+c-3]=byte(pix[k+c-3]*.57)
      pix[k+c+3]=byte(pix[k+c+3]*.5+[119,105,77][c])
    }
  }
  // Separar el centro vacío de los primeros píxeles de cada camino.
  for(let y=0;y<L;y++){
    const k=3*((y+Y)*ancho+X),a=3*y*L
    const b=y<4||y>=L-4?L:4
    origen.copy(pix,k,a,a+3*b)
    if(b!==L)origen.copy(pix,k+3*(L-b),a+3*(L-b),a+3*L)
  }
  return sharp(pix,{raw:{width:ancho,height:alto,channels:3}}).withMetadata({density:96,orientation:1})
    .webp({quality:95,effort:4,smartSubsample:true}).toBuffer()
}

// Sólo se necesitan las sombras de cada tipo una vez. El visor vuelve
// a usarlas en cada grupo, por debajo de todas las copas.
const paso=160,origen=100
async function sombrasDeBorde(grados){
  const texturas={},muestras=[]
  for(const [i,k] of tipos.entries()){
    const [w]=rectangulos[k][mapa.angulos.indexOf(grados)]
    texturas[k]=modelos[k]?await render(k,grados):{w}
    muestras.push([k,i%10*paso+origen,Math.floor(i/10)*paso+origen])
  }
  const bloque=await sombras(muestras,texturas,escala,grados)
  const h=paso*Math.ceil(tipos.length/10)
  return sharp(await bloque.png().toBuffer()).extract({left:0,top:0,width:L,height:h})
    .withMetadata({density:96,orientation:1}).png().toBuffer()
}

async function medirSombras(archivos) {
  const limites=Object.fromEntries(tipos.map(k=>[k,[0,0,0,0]]))
  for(const archivo of archivos) {
    const alfa=await sharp(archivo).extractChannel('alpha').raw().toBuffer()
    for(const [i,k] of tipos.entries()){
      const inicio=paso*((i%10)+Math.floor(i/10)*L)
      const r=limites[k]
      for(let y=0;y<paso;y++)for(let x=0;x<paso;x++){
        if(!alfa[inicio+x+y*L])continue
        r[0]=max(r[0],origen-x)
        r[1]=max(r[1],origen-y)
        r[2]=max(r[2],x-origen)
        r[3]=max(r[3],y-origen)
      }
    }
  }
  return limites
}

async function producir(salida=dir) {
  await fs.mkdir(salida,{recursive:true})
  const archivos=[]
  for(const g of mapa.angulos) {
    const archivo=await sombrasDeBorde(g)
    archivos.push(archivo)
    await fs.writeFile(join(salida,'sombra-'+g+'.png'),archivo)
  }
  const limites=await medirSombras(archivos)
  const bosque={x:X,y:Y,ancho,alto,paso,origen,tipos,limites,piezas:sembrar(mapa.semilla,limites)}
  await fs.writeFile(join(salida,'bosques.json'),JSON.stringify(bosque)+'\n')
  await fs.writeFile(join(salida,'contorno.webp'),await terreno())
  console.log('Pradera exterior',ancho,alto,bosque.piezas.length)
}
module.exports={producir,sembrar,camino,perfil,distanciaRio,medirSombras}
if(require.main===module)producir(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
