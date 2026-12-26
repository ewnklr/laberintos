'use strict'
// Prueba las posiciones de los puntos del glTF y la cobertura sobre la referencia ortográfica.
const fs=require('node:fs'), assert=require('node:assert/strict'), sharp=require('sharp')
const glb=fs.readFileSync('puente.glb'), end=20+glb.readUInt32LE(12)
const info=JSON.parse(glb.subarray(20,end))
const prim=info.meshes[0].primitives[0]
const acc=info.accessors[prim.attributes.POSITION]
const buf=info.bufferViews[acc.bufferView]
const vertices=new Float32Array(glb.buffer,glb.byteOffset+end+8+(buf.byteOffset||0),acc.count*3)
const index=info.accessors[prim.indices], ixView=info.bufferViews[index.bufferView]
const ix=new Uint16Array(glb.buffer,glb.byteOffset+end+8+ixView.byteOffset,index.count)
const area=(a,b,x,y)=>(x-a[0])*(b[1]-a[1])-(y-a[1])*(b[0]-a[0])
async function verify(deg, png, elevation=30) {
 const pitch=elevation*Math.PI/180
 const aa=4, w=192*aa, h=128*aa, pixels=Buffer.alloc(w*h)
 const yaw=deg*Math.PI/180, cs=Math.cos(yaw),sn=Math.sin(yaw), proj=[]
 for(let j=0;j<vertices.length;j+=3){
  const [x,y,z]=vertices.slice(j,j+3)
  proj.push([(96+cs*x-sn*z)*aa,(80+Math.sin(pitch)*(sn*x+cs*z)-Math.cos(pitch)*y)*aa])
 }
 for(let i=0;i<ix.length;i+=3){
   const [a,b,c]=[proj[ix[i]],proj[ix[i+1]],proj[ix[i+2]]]
   const sign=Math.sign(area(a,b,...c)); if(!sign)continue
   const [x0,x1]=[Math.floor(Math.min(a[0],b[0],c[0])),Math.ceil(Math.max(a[0],b[0],c[0]))]
   const [y0,y1]=[Math.floor(Math.min(a[1],b[1],c[1])),Math.ceil(Math.max(a[1],b[1],c[1]))]
   assert(x0>0&&x1<w&&y0>0&&y1<h)
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
     if(sign*area(a,b,x+.5,y+.5)>=0&&sign*area(b,c,x+.5,y+.5)>=0&&sign*area(c,a,x+.5,y+.5)>=0) pixels[x+w*y]=1
   }
 }
 const img=await sharp(png).ensureAlpha().raw().toBuffer()
 let total=0, overlap=0, union=0
 for(let j=0;j<128;j++)for(let i=0;i<192;i++){
   let s=0
   for(let v=0;v<aa;v++)for(let u=0;u<aa;u++) s+=pixels[i*aa+u+w*(j*aa+v)]
   const actual=img[4*(i+j*192)+3]>=128, expected=s>=aa*aa/2
   if(actual||expected)union++
   if(actual&&expected)overlap++
   total+=Math.abs(s/(aa*aa)-img[4*(i+j*192)+3]/255)
 }
 const r=overlap/union
 console.log(png,{overlap,union,iou:r,alphaError:total/union})
 assert(r>.98)
}
void Promise.all([verify(0,'puente.png'),verify(45,'puente-45.png'),verify(45,'puente-45-22.png',22),verify(0,'puente-22.png',22),verify(0,'puente-35.png',35)])
