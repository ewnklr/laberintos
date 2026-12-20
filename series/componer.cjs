"use strict";
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const pieces = require("./piezas.json");
const scenes = require("./escenas.json");
const directory = path.join(__dirname,"../web/estudios");
const size = {width:736, height:480};
const svg = content => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="736" height="480">'+content+'</svg>');
const source = key => path.join(directory,key+".png");
const finish = (base, layers) => sharp(base).composite(layers).withMetadata({density:96,orientation:1}).png();

// La elección depende del apoyo, nunca del índice de la pieza en el archivo.
function variant(key, x, y, seed) {
  if (key !== "roble") return key;
  const bit = createHash("sha256").update([seed,key,x,y].join("/")).digest()[0] & 1;
  return bit ? "roble-ancho" : "roble-inclinado";
}

async function compose(background, objects, options) {
  const {sombra, contacto, semilla} = options;
  if (![sombra,contacto].every(v=>Number.isFinite(v) && v>=0 && v<=1) || !Number.isSafeInteger(semilla))
    throw Error("Parámetros globales inválidos");
  const meta = await sharp(background).metadata();
  if (meta.width!==736 || meta.height!==480 || meta.density!==96 || (meta.orientation||1)!==1)
    throw Error("Fondo fuera de escala");
  const layers=[], shadows=[], bases=[];
  for (const [name,x,y] of [...objects].sort((a,b)=>a[2]-b[2] || a[1]-b[1])) {
    const key=variant(name,x,y,semilla);
    if (!Object.hasOwn(pieces,key) || ![x,y].every(Number.isSafeInteger)) throw Error("Pieza inválida");
    const {apoyo:[ax,ay],tamano:[w,h],sombra:[rx,ry,dx,dy],contacto:d}=pieces[key];
    const left=x-ax, top=y-ay;
    if (left<0 || top<0 || left+w>size.width || top+h>size.height) throw Error("Recorte en "+key);
    shadows.push('<ellipse cx="'+(x+dx)+'" cy="'+(y+dy)+'" rx="'+rx+'" ry="'+ry+'"/>');
    bases.push('<path transform="translate('+x+' '+y+')" d="'+d+'"/>');
    const image=await sharp(source(key)).metadata();
    if (image.width!==w || image.height!==h || image.density!==96 || (image.orientation||1)!==1)
      throw Error("Pieza fuera de escala: "+key);
    layers.push({input:source(key),left,top});
  }
  const ground=svg('<defs><filter id="penumbra" x="-50%" y="-100%" width="200%" height="300%">'+
    '<feGaussianBlur stdDeviation="2.1"/></filter></defs><g filter="url(#penumbra)" fill="#30210a" opacity="'+
    sombra+'">'+shadows.join("")+'</g><g fill="#281908" opacity="'+contacto+'">'+bases.join("")+'</g>');
  return finish(background,[{input:ground,left:0,top:0},...layers]);
}

async function inventory() {
  const tile=await sharp(path.join(__dirname,"../arte/jinete.png")).extract({left:506,top:942,width:184,height:72}).png().toBuffer();
  const bar=await sharp(path.join(__dirname,"../arte/interfaz.png")).extract({left:1199,top:220,width:37,height:51}).png().toBuffer();
  const band=await sharp({create:{width:736,height:51,channels:3,background:"#122016"}}).composite([{input:bar,tile:true}]).png().toBuffer();
  const layers=[{input:band,left:0,top:0}],labels=[];
  for (const [i,[key,p]] of Object.entries(pieces).entries()) {
    const x=92+184*(i%4), row=Math.floor(i/4), y=[134,299,418][row];
    const [w,h]=p.tamano;
    layers.push({input:source(key),left:x-Math.floor(w/2),top:y-Math.floor(h/2)});
    labels.push('<text x="'+x+'" y="'+[227,371,466][row]+'" font-size="16" text-anchor="middle">'+p.nombre+'</text>');
  }
  const art=svg('<path d="M0 50H736" stroke="#b78242" stroke-width="3"/>'+
    '<path d="M14 238H722 M14 382H722 M184 63V469 M368 63V469 M552 63V469" stroke="#a9753e" opacity=".46"/>'+
    '<g font-family="Georgia,serif" fill="#392313"><text x="24" y="33" font-size="23" fill="#ffe6bb">Bosque y aserradero</text>'+
    '<text x="712" y="31" text-anchor="end" font-size="15" fill="#ecce94">Escala del mapa 1:1</text>'+labels.join("")+'</g>');
  return finish({create:{...size,channels:3,background:"#f4e5c9"}},[{input:tile,tile:true,gravity:"northwest"},...layers,{input:art,left:0,top:0}]);
}

async function run() {
  const jobs=JSON.parse(fs.readFileSync(0,"utf8"));
  for (const {scene,background,output,options} of jobs) {
    if (scene==="inventario") await (await inventory()).toFile(output);
    else {
      const {objetos}=scenes[scene];
      await (await compose(background,objetos,{...scenes.globales,...options})).toFile(output);
    }
  }
}
if (require.main===module) run().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={variant,compose};
