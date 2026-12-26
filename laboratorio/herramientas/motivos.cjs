'use strict'
// Recortes de las láminas del atlas. Los contornos de cada sierra siguen
// sus filos. Se oscurece el pie de roca para juntarlo con la hierba.
const sharp=require('sharp')
const {join}=require('node:path')
const {iluminar}=require('./iluminar.cjs')
const {min,max,round}=Math
const byte=x=>round(min(255,max(0,x)))
const estudio=nombre=>join(__dirname,'../../arte',nombre+'.png')
const motivos={
  // [lámina, x, y, ancho, alto, ancho de salida, apoyo horizontal, apoyo vertical]
  torre:['lugares',1060,56,453,417,86,236,323],
  posta:['lugares',1010,512,515,456,109,275,310],
  brujula:['bienes',44,409,430,511,33,215,466],
  herradura:['bienes',1006,478,501,413,36,216,390],
  sello:['bienes',520,435,410,465,31,190,426],
  loma:['montanas',988,533,399,387,79,195,330,
    'M991 874L1015 763 1040 729 1067 653 1088 642 1108 570 1122 549 1144 556 1173 618 1210 628 1230 659 1268 704 1312 749 1352 795 1374 846 1344 869 1280 859 1245 886 1214 880 1170 899 1124 889 1088 910 1059 886 1017 895Z'],
  cresta:['montanas',102,26,308,272,55,148,238,
    'M106 249L126 175 142 163 186 98 202 100 223 54 242 33 264 36 288 83 315 88 342 142 367 164 396 210 386 252 348 262 313 250 292 277 242 263 209 284 171 266 139 260 125 268Z'],
  sierra:['montanas',828,289,607,290,112,297,248,
    'M847 504L873 477 900 468 929 440 942 436 960 420 982 429 996 402 1015 382 1029 379 1045 362 1060 358 1077 333 1084 328 1096 329 1117 309 1147 293 1169 301 1176 325 1191 338 1205 355 1232 351 1249 349 1273 373 1288 373 1295 389 1312 387 1328 403 1356 413 1367 431 1391 446 1408 498 1401 520 1360 525 1341 549 1265 539 1242 562 1219 553 1204 567 1177 543 1156 555 1131 548 1104 559 1060 540 1019 551 959 526 916 533Z'],
  pico:['montanas',757,481,504,377,94,254,333,
    'M760 803L771 758 800 711 820 696 849 638 878 632 910 558 949 551 991 510 1014 494 1022 496 1043 521 1050 560 1080 572 1105 544 1121 547 1158 603 1168 656 1190 667 1218 723 1247 734 1252 798 1200 826 1173 810 1144 841 1114 835 1076 848 1022 827 1007 846 966 834 936 844 916 823 873 840 824 814 793 823Z'],
  risco:['montanas',383,255,390,279,66,177,236,
    'M392 510L414 480 443 462 472 393 491 367 499 330 526 305 560 300 572 318 585 314 611 359 637 368 652 398 670 411 692 407 732 434 741 457 714 465 682 460 646 484 603 477 585 505 552 507 516 498 479 515 443 527Z']
}
async function extraer(tipo){
  const [nombre,left,top,width,height,w,cx,cy,borde]=motivos[tipo]
  const raw={width,height,channels:4}
  const src=await sharp(estudio(nombre)).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  if(borde){
    const vector='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+
      [left,top,width,height].join(' ')+'"><path fill="white" d="'+borde+'"/></svg>'
    const mascara=await sharp(Buffer.from(vector)).ensureAlpha().extractChannel('alpha').raw().toBuffer()
    for(let i=0;i<mascara.length;i++)src[4*i+3]=mascara[i]
  }else{
    for(let i=0;i<src.length;i+=4){
      const [r,g,b]=[src[i],src[i+1],src[i+2]]
      if(nombre==='lugares'){
        // Fondo de papel. En la huella disminuye la cobertura al
        // acercarse al borde impreso para fundir el umbral con tierra.
        const y=Math.floor(i/4/width)
        const tinta=max(242-r,209-g,171-b)
        src[i+3]=byte((tinta-9)*10*min(1,(height-y)/60))
      } else {
        // Fondo de paño verde muy oscuro entre los brazos de la herradura.
        src[i+3]=byte(max(max(r,g,b)-42,r-g-1,b-g-2)*17)
      }
    }
  }
  const {data:pixels,info:{height:h}}=await sharp(src,{raw}).resize(w).sharpen({sigma:.63,m1:1.1,m2:1.35}).raw().toBuffer({resolveWithObject:true})
  const ax=round(cx*w/width),ay=round(cy*h/height)
  for(let i=0;i<w*h;i++){
    const k=4*i,y=Math.floor(i/w)
    const v=min(1,y/h)
    const roca=borde && pixels[k]>pixels[k+2]
    const f=borde ? .93-v*v*.27 : 1.06
    pixels[k]=byte(pixels[k]*f*(roca ? .97 : 1))
    pixels[k+1]=byte(pixels[k+1]*f+(roca?2:0))
    pixels[k+2]=byte(pixels[k+2]*f+(roca?1:0))
    if (nombre==='lugares') {
      const x=i%w
      const base=max(0, (v-.71)*3.4, (v-.47)*1.62*(2*x/w-1)**2)
      const tierra=pixels[k]*.65>pixels[k+2] && pixels[k]>pixels[k+1]*1.08
      const t=min(.99,base*(tierra ? 1.3:1.14)+.24*max(0,(v-.40)*2.4))
      pixels[k]=byte(pixels[k]*(1-t*.68))
      pixels[k+1]=byte(pixels[k+1]*(1-t*.54))
      pixels[k+2]=byte(pixels[k+2]*(1-t*.49))
      const celda=Math.imul(x+1,0x45d9f3b)^Math.imul(y+1,0x4192233)
      const ruido=(Math.imul(celda^celda>>>16,0x45d9f3b)>>>0)/4294967296-.5
      const peso=min(1,max(0,(.9-v+ruido*.1-Math.abs(2*x/w-1)**1.6*.19)*8))
      pixels[k+3]=byte(pixels[k+3]*peso)
    }
    if (borde) {
      // La base tiene musgo y cantos con un borde quebrado.
      const q=3.5*(v-.7)+.22*Math.sin(i*2.731)
      pixels[k]=byte(pixels[k]*(1-max(0,q)*.18))
      pixels[k+1]=byte(pixels[k+1]+max(0,q)*3)
      pixels[k+2]=byte(pixels[k+2]*(1-max(0,q)*.26))
      if(q>.35) pixels[k+3]=byte(pixels[k+3]*min(1,(1.05-q)*2.1))
    }
    if (nombre==='bienes') {
      const factor=tipo==='herradura'?1.42:1.18
      for(let j=k;j<k+3;j++)pixels[j]=byte(pixels[j]*factor)
    }
    pixels[k+3]=byte((pixels[k+3]-41)*1.44)
  }
  // Corregir la luz horneada de cada lámina con la dirección
  // del mismo sol. Las laderas de poniente ya traen luces intensas.
  const acabado=borde?'granito':nombre==='lugares'?'castillo':'mineral'
  iluminar(acabado,pixels,w,h)
  if(borde || tipo==='herradura'){
    const fuerza=tipo==='risco'?26:tipo==='cresta'?9:tipo==='herradura'?19:18
    for(let i=0;i<w*h;i++){
      const j=4*i
      if(!pixels[j+3])continue
      const peso=Math.tanh(2*((i%w+.5)/w-.5)+.6*(Math.floor(i/w)/h-.5))
      const luz=fuerza*peso*min(1,pixels[j+1]/54)
      for(let k=0;k<3;k++)pixels[j+k]=byte(pixels[j+k]+luz*(1.14-k*.19))
    }
  }
  return {pixels,w,h,ax,ay}
}
module.exports={motivos,extraer}
