'use strict'
const sharp = require('sharp')
const {create} = require('./arboles/botanica.cjs')
const arboles = require('./arboles/tipos.json')
const {dimensiones} = require('./edificios.cjs')
const {direccion} = require('./sol.cjs')
const {abs,exp,max,min,round} = Math

// La diagonal comparte el mapa de sombras en ambas elevaciones. El escorzo
// de la profundidad corre por cuenta de la cámara, salvo en el plano 2D.
const vistas = [
  {nombre:'2d', giro:0, fondo:.5},
  {nombre:'3d', giro:0, fondo:1},
  {nombre:'45', giro:45, fondo:1},
]
const [lateral,frente] = direccion(0)
const lado = 1600

// El generador de árboles reutiliza su nube de puntos. Conservar únicamente
// la huella de cada copa sobre el suelo. En profundidad el árbol mira hacia -Y.
function copa(tipo) {
  const puntos=new Map()
  for(const {p:[x,y,z],k,rad} of create(...arboles[tipo])){
    const u=round(x-lateral*z), v=round(-y-frente*z)
    const r=min(3,round(rad))
    const intensidad=k?98:round(158-55*min(1,z/58))
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(i*i+j*j>r*r+.5)continue
      const id=(v+j)*1024+u+i
      if((puntos.get(id)||0)<intensidad)puntos.set(id,intensidad)
    }
  }
  return Array.from(puntos,([id,a])=>[id-1024*round(id/1024),round(id/1024),a])
}

function figura(d,depositar,carro) {
  const {pixels,w,h,ax,ay}=d
  for(let j=0;j<min(ay,h);j++)for(let i=0;i<w;i++){
    const a=pixels[4*(i+w*j)+3]/255
    if(!a)continue
    const z=ay-j
    depositar(i-ax-lateral*z,-frente*z,a*((carro?141:119)-29*min(1,z/64)))
  }
}

// Las paredes y el tejado se proyectan desde el umbral en coordenadas
// de mundo. La rueda llega al suelo en la cara este del aserradero.
function edificio(tipo,giro,depositar) {
  const [a,f,h,pico,vuelo]=dimensiones[tipo]
  const [dx,dz]=direccion(giro)
  // Barrer toda la anchura por el rayo, sin surcos entre los dos faldones.
  for(let i=-a-vuelo;i<=a+vuelo;i++){
    const altura=pico-(pico-h)*abs(i)/a
    for(let z=0;z<=altura;z++){
      const borde=z>=altura-1 ? vuelo : 0
      if(!borde && abs(i)>a)continue
      for(let j=-f-borde;j<=borde;j++)
        depositar(i-dx*z,j-dz*z,z===0?158:104)
    }
  }
  for(const x of [-a,a])for(const y of [-f,0]){
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)depositar(x+i,y+j,209)
  }
  if(tipo!=='aserradero')return
  for(let j=0;j<=26;j++)for(let i=-24;i<=8;i++)depositar(i,j,139)
  for(let j=-22;j<=22;j++)for(let i=a;i<=a+24;i++){
    const z=22+Math.sqrt(22*22-j*j)
    depositar(i-dx*z,j-39-dz*z,98)
    depositar(i,j-39,abs(j)<6?204:91)
  }
}

async function generar(all,piezas,archivo,guardar){
  const copas = Object.fromEntries(Object.keys(arboles).map(k=>[k,copa(k)]))
  for(const {nombre,giro,fondo} of vistas) {
    const capa = Buffer.alloc(lado*lado)
    const c=giro ? Math.SQRT1_2 : 1, s=giro ? Math.SQRT1_2 : 0
    let puente
    for(const [k,x,y] of piezas){
      if(k==='puente'){
        puente={input:archivo('sombra-'+nombre+'.png'),left:x-96,top:y-80}
        continue
      }
      function mundo(u,v,a){
        const i=x+round(u),j=y+round(v)
        if(i<0||j<0||i>=lado||j>=lado)return
        const n=i+j*lado
        capa[n]=max(capa[n],round(a))
      }
      function local(u,v,a){
        // El giro en píxeles enteros dejaría huecos de un píxel en diagonal.
        const px=c*u+s*v*fondo, py=-s*u+c*v*fondo
        mundo(px,py,a)
        if(giro){
          mundo(px+.51,py,a*.85)
          mundo(px-.51,py,a*.85)
          mundo(px,py+.51,a*.85)
          mundo(px,py-.51,a*.85)
        }
      }
      if(dimensiones[k] && nombre!=='2d'){
        edificio(k,giro,mundo)
        continue
      }
      if(copas[k]){
        for(const [i,j,a] of copas[k])local(i,j,a)
      }else figura(all[k],local,k==='carro')
      // Oclusión de contacto, independiente de la altura y del disco solar.
      const r=k==='jinete'?16:copas[k]?(k.startsWith('j')?7:13):all[k].w*.34
      for(let j=-12;j<=12;j++)for(let i=-2*round(r);i<=2*round(r);i++){
        local(i,j,213*exp(-((i/r)**2+(j/6)**2)))
      }
    }
    const raw={width:lado,height:lado,channels:1}
    const mascara=await sharp(capa,{raw}).blur(1.52).greyscale().raw().toBuffer()
    const rgba=Buffer.alloc(lado*lado*4)
    for(let i=0;i<mascara.length;i++){
      rgba[4*i]=19
      rgba[4*i+1]=27
      rgba[4*i+2]=34
      rgba[4*i+3]=mascara[i]
    }
    const imagen=sharp(rgba,{raw:{...raw,channels:4}}).composite([puente])
    await guardar(imagen,'sombras-'+nombre)
  }
}
module.exports={generar}
