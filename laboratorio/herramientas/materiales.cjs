'use strict'
// Atlas de texturas con un margen transparente. El ancla queda en la misma
// posición relativa al recortar cada PNG. Un solo lote para todos los sprites 2D.
const sharp=require('../../series/node_modules/sharp')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {scatter,SEED}=require('./sembrar.cjs')
const dir=path.join(__dirname,'../godot/arte')
const file=name=>path.join(dir,name)
const atlas=name=>path.join(__dirname,'../../web/estudios',name+'.png')
const trees=require('./arboles/tipos.json')
const catalog={...require('../../series/piezas.json'),...require('../../series/bosque.json')}
const make=(image,name)=>image.withMetadata({density:96,orientation:1}).png().toFile(file(name+'.png'))
const seeds=scatter()
const clamps=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const goods={oro:[38,121,254,232,31],madera:[333,104,310,251,36],mineral:[651,120,253,235,30],
  provisiones:[912,117,331,259,34],ambar:[1249,118,239,238,28]}
async function resource([left,top,width,height,target]){
  const data=await sharp(path.join(__dirname,'../../arte/bienes.png')).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2]
    data[i+3]=Math.round(255*Math.max(clamps((Math.max(r,g,b)-46)/29),clamps((r-g+2)/11)*(g-r>2&&g-b>3?0:1)))
  }
  const {data:p,info}=await sharp(data,{raw:{width,height,channels:4}}).resize({width:target,kernel:'lanczos3'})
    .sharpen({sigma:.65,m1:1.1,m2:1.65}).raw().toBuffer({resolveWithObject:true})
  for(let i=0;i<p.length;i+=4){
    p[i+3]=Math.round(255*clamps((p[i+3]-33)/168))
    for(let k=0;k<3;k++)p[i+k]=clamps(Math.round(p[i+k]*1.08+2),0,255)
  }
  return [await sharp(p,{raw:info}).png().toBuffer(),Math.round(target/2),info.height-3]
}
async function sprite(k){
  if (trees[k])return [path.join(__dirname,'arboles/sprites/'+k+'-30.png'),96,164]
  if (goods[k]) return resource(goods[k])
  if (k==='puente-45'||k==='puente-45-22')return [file(k+'.png'),96,80]
  if (k==='puente')return [file('puente.png'),96,80]
  if (k==='jinete')return [atlas('f01-castano'),64,112]
  if (catalog[k])return [atlas(k),...catalog[k].apoyo]
  return [atlas(k),112,157]
}
const dirt=Buffer.alloc(1600*1600)
const deposit=(x,y,a)=>{
  if(x<0||y<0||x>=1600||y>=1600)return
  const i=x+y*1600
  dirt[i]=Math.max(dirt[i],Math.round(a))
}
function cast(d,k,x,y) {
  const {pixels,w,h,ax,ay}=d
  const plant=!!trees[k]
  const radius=k==='jinete'?14:plant?(k.startsWith('j')?6:10):Math.round(w*.33)
  for(let j=-9;j<=9;j++)for(let i=-radius*2;i<=radius*2;i++){
    const v=Math.exp(-((i/radius)**2+(j/4)**2))
    deposit(x+i,y+j,201*v)
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=pixels[4*(i+w*j)+3]/255
    if(!a)continue
    const dx=i-ax,dy=ay-j
    if(dy<0||dy>135)continue
    const strength=plant?.45:.37
    const drift=plant?.37:.29
    deposit(x+Math.round(dx*(plant?.79:.94)+dy*drift),y+Math.round(dy*.21+dx*.075),strength*255*a)
  }
}
async function materialize(){
  const all={},sheets=[]
  const width=1024
  let left=3,top=3,line=0
  for(const key of [...new Set([...seeds.map(a=>a[0]),'puente-45','puente-45-22'])].sort()){
    const [input,px,py]=await sprite(key)
    const {data:pixels,info}=await sharp(input).ensureAlpha().trim({threshold:1}).raw().toBuffer({resolveWithObject:true})
    const w=info.width,h=info.height,ax=px+info.trimOffsetLeft,ay=py+info.trimOffsetTop
    assert(Number.isInteger(ax)&&Number.isInteger(ay))
    if(left+w+3>width){left=3;top+=line+6;line=0}
    all[key]={pixels,w,h,ax,ay,rect:[left,top,w,h,ax,ay]}
    sheets.push({input:pixels,raw:info,top,left})
    left+=w+6
    line=Math.max(line,h)
  }
  await make(sharp({create:{width,height:top+line+3,channels:4,background:'#0000'}}).composite(sheets),'piezas')
  const recipes={}
  for(const [name,{rect}] of Object.entries(all))recipes[name]=rect
  fs.writeFileSync(file('valle.json'),JSON.stringify({semilla:SEED,ancho:1600,sprites:recipes,piezas:seeds},null,0)+'\n')
  for (const [key,x,y] of seeds)if(key!=='puente')cast(all[key],key,x,y)
  const soft=await sharp(dirt,{raw:{width:1600,height:1600,channels:1}}).blur(1.4).greyscale().raw().toBuffer()
  const shadows=Buffer.alloc(1600*1600*4)
  for(let i=0;i<soft.length;i++){
    shadows[4*i]=28;shadows[4*i+1]=22;shadows[4*i+2]=7;shadows[4*i+3]=soft[i]
  }
  for(const suffix of ['2d','3d']){
    const sheet=sharp(shadows,{raw:{width:1600,height:1600,channels:4}})
    await make(sheet.composite([{input:file('sombra-'+suffix+'.png'),left:704,top:720}]),'sombras-'+suffix)
  }
  const land=path.join(__dirname,'terreno.png')
  await make(sharp(land),'suelo')
  const objects=[]
  for(const [k,x,y] of [...seeds].sort((a,b)=>a[2]-b[2])){
    const {pixels,w,h,ax,ay}=all[k]
    objects.push({input:pixels,raw:{width:w,height:h,channels:4},left:x-ax,top:y-ay})
  }
  const full=await sharp(land).composite([{input:file('sombras-2d.png'),top:0,left:0},...objects]).png().toBuffer()
  await make(sharp(full).resize(256,256).modulate({saturation:.83,brightness:1.09}).sharpen(.65),'minimapa')
  if(process.argv[2])await sharp(full).extract({left:380,top:476,width:736,height:480}).png().toFile(process.argv[2])
  console.log(seeds.length,'instancias,',sheets.length,'texturas')
}
materialize().catch(e=>{console.error(e);process.exitCode=1})
