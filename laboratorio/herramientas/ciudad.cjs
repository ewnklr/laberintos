'use strict'

const {join}=require('node:path')
const sharp=require('sharp')
const {iluminar}=require('./iluminar.cjs')

// Despiece de la lámina poblado. Las máscaras se miden en sus coordenadas,
// incluso cuando una torre queda delante del adarve o de una casa.
// [izquierda, arriba, ancho, alto, pivote X, pivote Y, contorno SVG].
const piezas={
  homenaje:[444,255,136,278,504,514,'M492 260H577V309L508 311V326Q525 377 555 404L551 419V445L543 464V531H465V460L456 446V418L450 403Q473 388 497 325Z'],
  torre:[565,324,114,321,614,601,'M604 330H676V376H619L618 385Q636 426 656 440L650 452V478L643 491L648 615L581 640V488L576 473V454L572 444Q592 430 608 385Z'],
  oeste:[565,324,114,321,614,601,'M609 375H618L618 385Q636 426 656 440L650 452V478L643 491L648 615L599 626V488L576 473V454L572 444Q592 430 608 385Z'],
  torreSur:[357,440,94,268,402,679,'M399 446L404 445L406 453Q426 494 446 506L440 513V541L434 556L442 677L414 701L374 691V561L367 546L366 515L362 510Q382 490 399 453Z'],
  frente:[429,480,176,204,524,649,'M431 529L448 533L457 529L457 519L470 515L477 522L477 525L488 522L488 509L502 504L512 509L512 515L518 512V502L529 497L540 501V507L551 504V493L565 488L575 493V498L588 494V484L601 489L598 620L556 637L516 620L498 655L479 681L437 681Z'],
  escalera:[474,617,139,111,566,709,'M478 645L496 643V625L512 620L549 637V628L561 624L596 646L610 697L533 721L498 698L499 676L479 675Z'],
  troneras:[100,508,99,146,103,520,'M103 518L118 511L131 518V531L137 533V525L150 529V542L156 545V536L173 544V555L188 561L194 650L105 620Z'],
  zocalo:[371,548,30,137,374,551,'M374 551H399V681H374Z'],
  rosas:[338,444,64,52,369,469,'M342 474L341 464L351 451L366 448L381 449L395 462L397 474L390 482L367 491L350 484Z'],
  almenasNorte:[435,475,56,72,437,484,'M437 484L455 477L463 482V501L488 512V522L459 536L437 543Z'],
  casa:[244,312,116,133,306,435,'M249 364L264 346V322L274 316L287 320L286 334L326 344L331 339L335 350L356 374L347 379V425L319 440L258 414V370Z'],
  posada:[159,358,118,130,220,480,'M163 424L188 388V369L202 362L214 368V387L238 395L236 385L246 384L250 395L247 400L272 431L264 436L261 483L218 481L197 459L164 444Z'],
  huerta:[102,456,122,94,163,520,'M106 479L133 469L151 475L176 460L198 471L218 497L197 546L157 535L127 516L104 508Z'],
  mercado:[269,456,81,67,308,507,'M273 472L321 459L345 485L337 491L337 513L305 521L298 515L291 492L276 484Z'],
  rocas:[105,623,99,85,149,663,'M110 669L118 659L125 646L144 627L161 636L172 656L181 659L196 680V702H111Z'],
  jardin:[234,610,277,130,329,699,'M240 697L240 663L259 652L271 634L286 614L300 640L319 661L343 633L358 660L389 643L404 673L426 691L442 675L452 677L466 669L481 677L503 701L485 736H256Z'],
  flor:[340,639,166,102,405,695,'M348 687L357 662L389 643L404 673L426 691L442 675L452 677L466 669L481 677L503 701L485 736H385Z'],
  retama:[582,582,130,111,635,633,'M585 629L596 608L610 585L625 602L647 597L658 585L708 592V665L615 686Z']
}

async function ciudad(){
  const {data:lamina,info:raw}=await sharp(join(__dirname,'originales/poblado.png')).raw().toBuffer({resolveWithObject:true})
  const defs=[]
  // Recortar las texturas antes de proyectar. El rasterizador decodifica
  // cada uso por separado, incluso si el recorte deja visible sólo una almena.
  for(const [id,[left,top,width,height,,,d]] of Object.entries(piezas)){
    const trozo=await sharp(lamina,{raw}).extract({left,top,width,height}).png().toBuffer()
    defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`,
      `<image id="p-${id}" x="${left}" y="${top}" width="${width}" height="${height}" xlink:href="data:image/png;base64,${trozo.toString('base64')}"/>`)
  }
  const capas=[]
  // Situar el pivote (u,v) en (x,y). Los lienzos de muralla cambian
  // su pendiente local y las torres cilíndricas mantienen su eje vertical.
  function montar(id,x,y,sx=1,sy=sx,dy=0,dx=0){
    const [,,,,u,v]=piezas[id]
    const t=[sx,dy,dx,sy,x-sx*u-dx*v,y-sy*v-dy*u]
    capas.push(`<g transform="matrix(${t.join(' ')})" clip-path="url(#${id})"><use xlink:href="#p-${id}"/></g>`)
  }
  // Un paso hacia la derecha de cada fachada avanza medio paso en la
  // proyección del suelo. La planta conserva su centro de acceso en (574,490).
  capas.push('<path d="M69 254L313 132L602 281L377 418Z" fill="#57402d"/>')
  for(let i=0;i<10;i++)montar('almenasNorte',68+i*26,255-i*13,.99,1,-.12)
  for(let i=0;i<3;i++)montar('troneras',312+i*94,136+i*47,1,1,.06)
  // Baldosas de la plaza superior, en los mismos ejes que las murallas.
  const cuadros=['#ad8861','#b39972','#9d7c53','#af8455','#bd995e','#d1ae76','#af9366']
  for(let u=0;u<21;u++)for(let v=0;v<17;v++){
    const x=310+u*13-v*13,y=169+6.5*(u+v)
    const color=cuadros[(u*5+v*11+v*u)%cuadros.length]
    capas.push(`<path fill="${color}" d="M${x} ${y}l12.2 6-12.2 6-12.2-6Z"/><path stroke="#efd398" d="M${x-11} ${y+6}l11 5.5 11-5.5" fill="none"/>`)
  }
  capas.push('<path d="M246 177L316 155L450 222L392 294Z M410 242L552 299L470 348L354 292Z" fill="#20171b" opacity=".41"/>')
  // Segundo plano, casas, rosales y la plaza entre los puestos.
  montar('huerta',220,192,.98)
  montar('casa',275,198,1.02)
  montar('rosas',215,206,.95)
  montar('rosas',329,191,.7)
  montar('huerta',372,212,.61)
  montar('posada',172,248,.97)
  montar('huerta',190,269,1.45)
  montar('casa',254,321,1.10)
  montar('mercado',296,236,.9)
  montar('huerta',246,328,.85)
  montar('rosas',289,319,.84)
  montar('homenaje',423,306,1.12)
  montar('posada',516,306,.91)
  montar('huerta',504,320,.79)
  montar('rosas',463,319,.72)
  montar('mercado',319,335,1)
  // La torre oeste pierde la bandera y recupera la cara que tapaba el pendón.
  capas.push('<path d="M79 270L375 416L375 507L79 366Z" fill="#715537"/>')
  for(let i=0;i<4;i++)montar('troneras',70+i*92,242+i*46,1.14,1.05,.054)
  montar('zocalo',55,238,.84,.92)
  montar('oeste',84,354,.88)
  montar('retama',88,369,.96)
  montar('jardin',164,399,.77,.79,.31)
  montar('rocas',178,411,.98)
  montar('jardin',315,476,.84,.83,.14)
  // El zócalo prolonga la piedra bajo la unión del arco y la escalinata.
  capas.push('<path d="M370 410L605 299V398L437 482L404 494H377Z" fill="#775935"/>')
  montar('frente',503,444,1.08,1,-.235)
  montar('torre',603,389,1.08)
  montar('retama',625,412,1.04)
  montar('torreSur',369,503,1.04)
  montar('escalera',574,495,1.08,1,-.185,.276)
  montar('flor',414,492,.86,.84,-.14)

  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="736" height="560"><defs>${defs.join('')}</defs>${capas.join('')}</svg>`
  const {data,info}=await sharp(Buffer.from(svg)).resize(368,280).sharpen({sigma:.62,m1:.85,m2:1.27}).raw().toBuffer({resolveWithObject:true})
  for(let p=3;p<data.length;p+=4)data[p]=Math.min(255,Math.max(0,Math.round((data[p]-27)*1.26)))
  iluminar('castillo-mixta',data,info.width,info.height)
  return [await sharp(data,{raw:info}).withMetadata({density:96}).png().toBuffer(),287,245]
}

module.exports={ciudad}
