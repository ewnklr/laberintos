'use strict'
// Validación por interacción y lectura de píxeles de una exportación real.
const {chromium} = require('playwright')
const {contactos}=require('../godot/arte/aventura/valle.json')
const cascos=(u,v)=>contactos[35].jinete.map(([x,y])=>[u+x,v+y])
const {project} = require('../herramientas/sembrar.cjs')
const sharp = require('../../series/node_modules/sharp')
const assert = require('node:assert/strict')
const {readFileSync, mkdirSync, mkdtempSync} = require('node:fs')
const {join} = require('node:path')
const {tmpdir} = require('node:os')
const {createServer} = require('node:http')
const {once} = require('node:events')
const web = process.argv[2] || join(__dirname, '../salida/web')
const output = process.argv[3] || mkdtempSync(join(tmpdir(), 'camaras-'))
mkdirSync(output,{recursive:true})
const errores = []
const plano = [156,153,736,480]
const mime = {wasm:'application/wasm',js:'text/javascript',html:'text/html',png:'image/png'}
const server = createServer((req,res) => {
  const name = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html'
  if (/^index[.\w-]+$/.test(name)) {
    try {
      const file = readFileSync(join(web,name))
      res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]||'application/octet-stream'})
      return res.end(file)
    } catch {}
  }
  res.writeHead(404)
  res.end()
})
const esperar = page => page.evaluate(() => new Promise(done=>{
  let i=0
  function frame(){ if(++i>=8)done();else requestAnimationFrame(frame) }
  requestAnimationFrame(frame)
}))
async function abrir(browser,width,height,dpr,variant='',touch=false,comparar='') {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch})
  const base = 'http://127.0.0.1:'+server.address().port+'/'
  page.on('pageerror',e => errores.push(e.message))
  page.on('console',m => {
    if(m.type()==='error'||/SCRIPT ERROR|ERROR:/.test(m.text()))errores.push(m.text().slice(0,250))
  })
  const ready = page.waitForEvent('console',{predicate:m=>m.text().includes(comparar?'Comparación lista':'Escenas listas'),timeout:30000})
  await Promise.all([ready,page.goto(comparar?base+'?comparar='+comparar:variant?base+'?variant='+variant:base)])
  await esperar(page)
  assert.deepEqual(await page.locator('canvas').evaluate(c=>[c.width,c.height]),[width*dpr,height*dpr])
  return page
}
async function tomar(page,name,scale='css') {
  await esperar(page)
  return page.screenshot({scale,...name?{path:join(output,name+'.png')}:{}})
}
async function recorte(png,[left,top,width,height]=plano) {
  return sharp(png).extract({left,top,width,height}).removeAlpha().raw().toBuffer()
}
async function cambios(a,b,rect=plano) {
  const x=await recorte(a,rect),y=await recorte(b,rect)
  let n=0
  for(let i=0;i<x.length;i+=3)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2])n++
  return n
}
async function iguales(a,b,rect=plano) {
  assert.equal(await cambios(a,b,rect),0,'Diferencia en '+rect.join(','))
}
async function arrastrar(page,x,y,u,v) {
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(u,v,{steps:9})
  await page.mouse.up()
  await page.mouse.move(2,2)
}
async function densidad(page,d,[left,top,w,h]) {
  const png=await tomar(page,'dpr'+d,'device')
  const buf=await recorte(png,[left*d,top*d,w*d,h*d])
  let diferentes=0
  for(let y=0;y<h*d;y++)for(let x=0;x<w*d;x++){
    const p=3*(x+y*w*d), q=p-3*(x%d+(y%d)*w*d)
    if(buf[p]!==buf[q]||buf[p+1]!==buf[q+1]||buf[p+2]!==buf[q+2])diferentes++
  }
  console.log('Densidad',d,'píxeles alterados',diferentes,'de',w*h*d*d)
  assert.equal(diferentes,0)
}
// Medir sobre el fotograma real del navegador. En 3D el puente dibujado
// es la malla, y la región del atlas sirve únicamente de máscara de prueba.
const {centros,registro,atlas}=require('./visibilidad.cjs')
async function validarFotograma(png,modo){
  const [leftMap,topMap,widthMap,heightMap]=plano
  await registro(await sharp(png).extract({left:leftMap,top:topMap,width:widthMap,height:heightMap}).png().toBuffer(),modo)
  const {map:valle,indice,archivo}=atlas(modo)
  const [left,top,width,height,ax,ay]=valle.sprites[valle.proyecciones.puente[indice]]
  const [,x,y]=valle.piezas.find(([k])=>k==='puente')
  const [cx,cy]=centros[modo]
  const [u,v]=project(x-cx,y-cy,modo)
  const region=[plano[0]+368+Math.round(u)-ax,plano[1]+240+Math.round(v)-ay,width,height]
  const rgb=await recorte(png,region)
  const alfa=await sharp(archivo)
    .extract({left,top,width,height}).extractChannel('alpha').raw().toBuffer()
  let total=0,quemados=0,suma=0
  for(let i=0;i<alfa.length;i++){
    if(alfa[i]<240)continue
    const luma=.2126*rgb[3*i]+.7152*rgb[3*i+1]+.0722*rgb[3*i+2]
    if(luma>232)quemados++
    suma+=luma
    total++
  }
  console.log('Puente en vista',modo,'media',Math.round(suma/total),'luces altas',quemados,'de',total)
  assert(suma/total>95 && suma/total<150 && quemados/total<.035,'Exposición del puente')
}
async function aventura(browser){
  const page=await abrir(browser,1280,800,1)
  const tecla=k=>page.keyboard.press(k)
  const vista=v=>page.waitForURL('**/?variant='+v,{timeout:4000})
  const click=async(x,y)=>{await page.mouse.click(x,y);await page.mouse.move(2,2)}
  await vista('G')
  await tecla('a')
  const alta=await tomar(page,'aventura-35')
  await validarFotograma(alta,6)
  // Una segunda pausa recupera el mismo fotograma, incluidos los reflejos.
  await tecla('a')
  await page.waitForTimeout(220)
  assert(await cambios(alta,await tomar(page),[765,220,55,62])>160,'Reflejos animados del mapa')
  await tecla('a')
  await iguales(alta,await tomar(page,'aventura-pausa'))
  await click(1015,669)
  const par=await tomar(page,'aventura-par')
  await iguales(alta,par,[475,205,407,399])
  await arrastrar(page,430,547,673,547)
  const barrido=await tomar(page,'aventura-barrido')
  await tecla('Escape')
  await iguales(alta,await tomar(page))
  await click(762,107)
  await vista('F')
  const baja=await tomar(page,'aventura-22')
  await validarFotograma(baja,5)
  await iguales(baja,par,[162,205,248,399])
  await iguales(baja,barrido,[162,205,485,399])
  // Los cascos permanecen en el camino mientras se modifica el escorzo.
  assert(await cambios(baja,alta,[650,451,48,90])>650,'Cambio de elevación del jinete')
  assert(await cambios(baja,alta,[174,353,130,116])>3500,'Molino de viento en ambas vistas')
  await tecla('s')
  const sinSombraBaja=await tomar(page)
  await tecla('s')
  assert(await cambios(baja,alta,[359,291,185,152])>9000,'Profundidad de la muralla')
  assert(await cambios(baja,alta,[720,477,140,80])>2000,'Arcos y calzada del puente')
  await click(904,107)
  await vista('G')
  await iguales(alta,await tomar(page))
  await click(1042,107)
  const apoyos=await tomar(page,'aventura-apoyos')
  for(const [x,y] of [[485,417],...cascos(677,545),[721,529],[857,529]]){
    assert(await cambios(alta,apoyos,[x-4,y-4,9,9])>17,'Apoyo en '+[x,y])
  }
  await tecla('p')
  await iguales(alta,await tomar(page))
  await tecla('s')
  const sombra=await tomar(page,'aventura-sin-sombras')
  assert(await cambios(sinSombraBaja,sombra,[644,449,66,96])>780,'Volumen del jinete sin sombra')
  assert(await cambios(alta,sombra,[642,542,69,11])>100,'Sombra de contacto del caballo')
  await tecla('s')
  await iguales(alta,await tomar(page))
  await page.mouse.move(677,507)
  assert(await cambios(alta,await tomar(page,'aventura-jinete'),[687,465,90,38])>600,'Inspección del jinete')
  await page.mouse.move(2,2)
  for(const [id,dx,dy] of [['bosque',160,222],['ribera',-485,-36]]){
    await tecla('c')
    await arrastrar(page,690,313,690+dx,313+dy)
    await tomar(page,'aventura-'+id+'-35')
    await tecla('6')
    await vista('F')
    await tomar(page,'aventura-'+id+'-22')
    await tecla('7')
    await vista('G')
  }
  await tecla('c')
  await iguales(alta,await tomar(page))
  // Seguir la secuencia del manual. Cada nuevo par toma como referencia
  // la vista anterior al abrirlo, aunque la comparación previa fuera 3D.
  for(const k of ['3','4','v','Escape','5'])await tecla(k)
  const mixta=await tomar(page)
  await tecla('7')
  await tecla('v')
  const ciudades=await tomar(page,'ciudades')
  await iguales(mixta,ciudades,[166,205,192,388])
  await iguales(alta,ciudades,[423,205,455,385])
  await page.close()
  console.log('Aventura a 22° y 35°, par, alineación, apoyos y control de sombras correctos')
}
async function mixta(browser) {
  const page=await abrir(browser,1280,800,1,'E')
  const tecla=k=>page.keyboard.press(k)
  const vista=v=>page.waitForURL('**/?variant='+v,{timeout:4000})
  await vista('E')
  await tecla('a')
  const e=await tomar(page,'mixta')
  await validarFotograma(e,4)
  await page.mouse.move(454,361)
  assert(await cambios(e,await tomar(page,'puerta-mixta'),[463,308,200,55])>1200,'Arco de la ciudad mixta')
  await page.mouse.move(2,2)
  await tecla('v')
  const par=await tomar(page,'mixta-comparar')
  await iguales(e,par,[419,205,470,400])
  await arrastrar(page,392,394,615,379)
  const barrido=await tomar(page,'mixta-barrido')
  await tecla('Escape')
  await tecla('1')
  await vista('A')
  const a=await tomar(page)
  await iguales(a,par,[161,205,209,400])
  await iguales(a,barrido,[161,205,430,400])
  await iguales(a,e,[565,170,320,450])
  const ciudad=await cambios(a,e,[180,165,375,295])
  assert(ciudad>25000,'Cambio visible en la arquitectura')
  await page.mouse.click(1015,271)
  await page.mouse.move(2,2)
  const cruce=await tomar(page,'ribera-plana')
  await page.mouse.click(820,669)
  await vista('E')
  await page.mouse.move(2,2)
  const ribera=await tomar(page,'ribera-mixta')
  const taller=await cambios(cruce,ribera,[636,205,211,236])
  assert(taller>4500,'Cambio visible en el aserradero')
  await iguales(cruce,ribera,[332,320,277,196])
  console.log('Píxeles modificados en ciudad y taller',ciudad,taller)
  await tecla('c')
  await iguales(e,await tomar(page))
  await tecla('g')
  assert(await cambios(e,await tomar(page,'grilla-mixta'))>8000,'Grilla de la mixta')
  await page.close()
}
async function escritorio(browser) {
  const page=await abrir(browser,1280,800,1,'A')
  const tecla=k=>page.keyboard.press(k)
  const mover=(x,y)=>page.mouse.move(x,y)
  const click=async(x,y)=>{await page.mouse.click(x,y);await mover(2,2)}
  const vista=async v=>{await page.waitForURL(u=>u.searchParams.get('variant')===v,{timeout:4000})}
  await vista('A')
  const rio=await tomar(page)
  await page.waitForTimeout(270)
  assert(await cambios(rio,await tomar(page),[758,389,44,79])>100,'El río debe estar animado')
  await tecla('a')
  const a=await tomar(page,'plano')
  await iguales(a,await tomar(page))
  await mover(673,501)
  const nombre=await tomar(page,'inspeccion')
  assert(await cambios(a,nombre,[682,458,90,35])>600,'Identificación al pasar')
  await click(673,501)
  await iguales(nombre,await tomar(page))
  await tecla('Escape')
  await iguales(a,await tomar(page))
  await mover(499,362)
  assert(await cambios(a,await tomar(page,'ciudad'),[510,320,175,33])>1500,'Muralla identificable')
  await mover(2,2)
  await tecla('v')
  const ciudad=await tomar(page,'ciudad-comparar')
  await iguales(a,ciudad,[620,205,260,407])
  await tecla('Escape')
  await click(427,669)
  await vista('B')
  const b=await tomar(page,'norte')
  await iguales(b,ciudad,[165,205,410,407])
  // Dos píxeles consecutivos a ambos lados del borde del ámbar. Su
  // apoyo queda justo en media fila con Norte 3D.
  await mover(512,442)
  await iguales(b,await tomar(page),[519,392,115,43])
  await mover(512,443)
  assert(await cambios(b,await tomar(page,'ambar'),[519,392,115,43])>600,'Contorno del ámbar')
  await mover(2,2)
  await tecla('ArrowRight')
  await vista('C')
  const c=await tomar(page,'diagonal')
  for(const [modo,png] of [a,b,c].entries())await validarFotograma(png,modo)
  const diffs=await Promise.all([cambios(a,b),cambios(b,c),cambios(c,a)])
  assert(diffs.every(n=>n>300000))
  console.log('Píxeles distintos entre cámaras',diffs)
  // Ambas vistas deben mostrar exactamente el mismo ancla aun cuando
  // sus encuadres iniciales difieran por las esquinas de la diagonal.
  await click(1015,271)
  const cruceC=await tomar(page)
  await tecla('2')
  const cruceB=await tomar(page)
  await tecla('3')
  await click(1015,669)
  const comp=await tomar(page,'comparar')
  await iguales(cruceB,comp,[160,205,475,400])
  await iguales(cruceC,comp,[684,205,203,400])
  await arrastrar(page,659,393,351,415)
  const movida=await tomar(page,'separador')
  await iguales(cruceB,movida,[160,205,164,400])
  await iguales(cruceC,movida,[377,205,510,400])
  await tecla('Escape')
  await iguales(cruceC,await tomar(page))
  await tecla('c')
  await iguales(c,await tomar(page))
  await tecla('g')
  assert(await cambios(c,await tomar(page,'cuadricula'))>8000)
  await click(1013,464)
  await iguales(c,await tomar(page))
  await tecla('s')
  assert(await cambios(c,await tomar(page,'sin-sombra'))>2000)
  await click(1013,508)
  await iguales(c,await tomar(page))
  await arrastrar(page,416,342,631,288)
  assert(await cambios(c,await tomar(page,'arrastre'))>300000)
  await tecla('c')
  await iguales(c,await tomar(page))
  await tecla('1')
  await vista('A')
  await iguales(a,await tomar(page))
  await click(944,200)
  assert(await cambios(a,await tomar(page,'region'))>300000)
  await click(1013,596)
  await iguales(a,await tomar(page))
  await click(1015,271)
  await tecla('v')
  await tecla('2')
  await vista('B')
  const otra=await tomar(page)
  await iguales(cruceC,otra,[160,205,475,400])
  await iguales(cruceB,otra,[684,205,203,400])
  await tecla('v')
  await click(1013,552)
  const animada=await tomar(page)
  await page.waitForTimeout(240)
  assert(await cambios(animada,await tomar(page))>800,'Reanudar reflejos')
  await page.close()
  console.log('Mouse, teclado, señalamiento, arrastre, minimapa, capas y separador correctos')
}
async function diagonales(browser) {
  const page=await abrir(browser,1280,800,1,'D')
  const tecla=k=>page.keyboard.press(k)
  const vista=v=>page.waitForURL('**/?variant='+v,{timeout:4000})
  await tecla('a')
  const inicio=await tomar(page,'baja')
  await validarFotograma(inicio,3)
  const volver=async()=>{
    await page.mouse.click(1015,271)
    await page.mouse.move(2,2)
  }
  await volver()
  const d=await tomar(page,'cruce-baja')
  await tecla('v')
  const doble=await tomar(page,'inclinacion')
  await iguales(d,doble,[682,205,204,400])
  await arrastrar(page,656,393,315,393)
  const barrido=await tomar(page,'barrido')
  await iguales(d,barrido,[339,205,545,400])
  await tecla('Escape')
  await iguales(d,await tomar(page))
  await tecla('3')
  await vista('C')
  const c=await tomar(page,'referencia')
  await iguales(c,doble,[160,205,470,400])
  await iguales(c,barrido,[160,205,130,400])
  assert(await cambios(c,d)>300000,'La elevación altera la proyección del valle')
  await page.mouse.click(672,669)
  await vista('D')
  await page.mouse.move(2,2)
  await iguales(d,await tomar(page))
  await page.mouse.move(432,332)
  assert(await cambios(d,await tomar(page,'jinete-baja'),[443,287,89,40])>600,'Inspección del jinete a 22°')
  await page.mouse.move(518,369)
  assert(await cambios(d,await tomar(page,'puente-baja'),[529,325,165,45])>1200,'Inspección del puente a 22°')
  await page.mouse.move(819,397)
  assert(await cambios(d,await tomar(page,'aserradero-baja'),[774,351,115,38])>1200,'Señalar la rueda del aserradero')
  await arrastrar(page,600,446,454,417)
  const este=await tomar(page,'este')
  await page.mouse.move(758,426)
  assert(await cambios(este,await tomar(page,'cobertizo-este'),[769,383,115,36])>1100,'Señalar el techo del cobertizo este')
  await volver()
  await arrastrar(page,480,440,480,360)
  const sur=await tomar(page,'sur')
  await page.mouse.move(457,478)
  assert(await cambios(sur,await tomar(page,'cobertizo-sur'),[467,434,115,39])>1100,'Señalar el techo del cobertizo sur')
  await page.mouse.move(2,2)
  await tecla('c')
  await iguales(inicio,await tomar(page))
  await tecla('g')
  assert(await cambios(inicio,await tomar(page,'grilla-baja'))>8000,'Cuadrícula de la diagonal baja')
  await tecla('g')
  await arrastrar(page,460,425,396,342)
  assert(await cambios(inicio,await tomar(page,'borde-baja'))>300000)
  await tecla('c')
  await iguales(inicio,await tomar(page))
  for(const v of 'EFGA'){
    await tecla('ArrowRight')
    await vista(v)
  }
  for(const v of 'GFED'){
    await tecla('ArrowLeft')
    await vista(v)
  }
  await iguales(inicio,await tomar(page))
  await page.mouse.click(953,213)
  await page.mouse.move(2,2)
  const esquina=await tomar(page,'mina')
  await page.mouse.move(495,337)
  assert(await cambios(esquina,await tomar(page,'rotulo-mina'),[505,293,80,39])>500,'Mina accesible en la esquina noroeste')
  await page.mouse.move(2,2)
  await tecla('Home')
  await iguales(inicio,await tomar(page))
  await page.close()
  console.log('Diagonales a 22° y 30°, recorte sincronizado, puente, jinete, aserradero, dos cobertizos, borde y recentrado correctos')
}
async function aventuraTactil(browser){
  const page=await abrir(browser,390,844,3,'F',true)
  const tap=(x,y)=>page.touchscreen.tap(x,y)
  const rect=[12,148,366,480]
  await tap(235,659)
  const baja=await tomar(page,'movil-22')
  await tap(277,102)
  await page.waitForURL('**/?variant=G',{timeout:4000})
  const alta=await tomar(page,'movil-35')
  assert(await cambios(baja,alta,rect)>10000,'Tocar las dos elevaciones en vertical')
  assert(await cambios(baja,alta,[308,451,55,60])>800,'El jinete cambia de elevación en el teléfono')
  await densidad(page,3,[16,154,356,470])
  await tap(335,496)
  assert(await cambios(alta,await tomar(page,'movil-jinete'),[275,453,99,38])>600,'Toque en la montura')
  await tap(340,104)
  const guia=await tomar(page,'movil-apoyos')
  for(const [x,y] of [[143,412],...cascos(335,540)]){
    assert(await cambios(alta,guia,[x-4,y-4,9,9])>17,'Apoyo táctil en '+[x,y])
  }
  await tap(340,104)
  await iguales(alta,await tomar(page),rect)
  await tap(345,718)
  const par=await tomar(page,'movil-par')
  await iguales(alta,par,[127,192,245,428])
  await iguales(baja,par,[19,192,62,428])
  assert(await cambios(alta,par,[19,299,62,152])>700,'La muralla cambia al oeste del corte con el mismo encuadre')
  await tap(345,718)
  await iguales(alta,await tomar(page),rect)
  await page.setViewportSize({width:844,height:390})
  await page.waitForTimeout(350)
  const apaisada=await tomar(page,'movil-horizontal')
  await tap(524,310)
  await page.waitForURL('**/?variant=F',{timeout:4000})
  assert(await cambios(apaisada,await tomar(page,'movil-horizontal-22'),[57,11,730,260])>10000,'Ángulo en apaisado')
  await tap(630,310)
  await page.waitForURL('**/?variant=G',{timeout:4000})
  await tap(736,310)
  assert(await cambios(apaisada,await tomar(page,'movil-horizontal-guia'),[57,11,730,260])>200,'Apoyos en apaisado')
  await tap(736,310)
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(350)
  await iguales(alta,await tomar(page),rect)
  await page.close()
  const ventana=await abrir(browser,610,775,2,'G')
  await ventana.keyboard.press('a')
  await tomar(ventana,'compacta')
  await ventana.keyboard.press('v')
  await tomar(ventana,'compacta-par')
  await ventana.close()
  const corta=await abrir(browser,480,320,2,'G',true)
  await corta.touchscreen.tap(175,236)
  const apaisadaCorta=await tomar(corta,'apaisada-corta')
  // Se recorta la misma imagen de escritorio. Verificar la puerta y
  // el jinete fuera de la franja donde anima el agua.
  const referencia=await sharp(join(output,'aventura-35.png'))
    .extract({left:296,top:355,width:456,height:202})
    .extend({left:12,top:8,right:12,bottom:110}).png().toBuffer()
  await iguales(apaisadaCorta,referencia,[111,29,322,178])
  await corta.touchscreen.tap(393,153)
  const nombre=await tomar(corta,'apaisada-corta-casilla')
  // Al desaparecer el pie, la etiqueta incluye la casilla del jinete.
  assert(await cambios(apaisadaCorta,nombre,[238,112,125,32])>2400,'Falta la casilla en apaisado')
  await corta.touchscreen.tap(306,236)
  await corta.waitForURL('**/?variant=F',{timeout:4000})
  await tomar(corta,'apaisada-corta-22')
  await corta.close()
  console.log('Escala y alternancia táctil de aventura en vertical, horizontal y ventana angosta')
}
async function tactil(browser) {
  const page=await abrir(browser,390,844,3,'A',true)
  const tap=(x,y)=>page.touchscreen.tap(x,y)
  await tap(235,659)
  const a=await tomar(page,'telefono')
  await iguales(a,await tomar(page),[12,148,366,480])
  await densidad(page,3,[23,160,342,390])
  await tap(274,496)
  assert(await cambios(a,await tomar(page,'toque'),[279,447,95,55])>600,'Tocar al jinete')
  await tap(60,659)
  assert(await cambios(a,await tomar(page),[12,148,366,480])>5000)
  await tap(60,659)
  await iguales(a,await tomar(page),[12,148,366,480])
  await tap(289,718)
  await page.waitForURL('**/?variant=E',{timeout:4000})
  const e=await tomar(page,'telefono-mixta')
  assert(await cambios(a,e,[12,148,167,300])>5000,'La muralla cambia en vertical')
  await iguales(a,e,[202,165,171,440])
  await tap(274,496)
  assert(await cambios(e,await tomar(page,'toque-mixta'),[279,447,95,55])>600,'Tocar al jinete en mixta')
  await tap(345,718)
  const par=await tomar(page,'telefono-mixta-comparar')
  // La pantalla angosta recorta la misma ciudad de las vistas de
  // escritorio, sin ampliar ni achicar un píxel de las dos fachadas.
  // La laguna al sur se detuvo en instantes distintos en los dos dispositivos.
  const [cx,cy]=[399,619]
  const dx=cx-centros[0][0],dy=centros[0][1]-cy
  const region=async nombre=>sharp(join(output,nombre+'.png'))
    .extract({left:plano[0]+(plano[2]-366)/2+dx,top:plano[1],width:366,height:480-dy})
    .extend({top:148+dy,left:12,right:12,bottom:216}).png().toBuffer()
  const ciudadA=await region('plano'),ciudadE=await region('mixta')
  await iguales(ciudadA,par,[18,199,118,320])
  await iguales(ciudadE,par,[182,199,187,320])
  assert(await cambios(ciudadA,par,[182,205,171,274])>15000,'La fachada de Mixta tiene que quedar a la derecha del corte')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  await touch('touchStart',158,502)
  for(let i=1;i<=8;i++)await touch('touchMove',158+18*i,502)
  await touch('touchEnd')
  const arrastre=await tomar(page,'telefono-mixta-barrido')
  await iguales(ciudadA,arrastre,[18,199,252,320])
  await iguales(ciudadE,arrastre,[327,199,41,320])
  await tap(345,718)
  await iguales(e,await tomar(page),[12,148,366,480])
  await tap(163,718)
  await page.waitForURL('**/?variant=C',{timeout:4000})
  const c=await tomar(page,'telefono-diagonal')
  await touch('touchStart',100,306)
  for(let i=1;i<=8;i++)await touch('touchMove',100+12*i,306+7*i)
  await touch('touchEnd')
  assert(await cambios(c,await tomar(page),[12,148,366,480])>130000,'Desplazar con el dedo')
  await tap(334,659)
  await iguales(c,await tomar(page),[12,148,366,480])
  await tap(228,718)
  await page.waitForURL('**/?variant=D',{timeout:4000})
  const d=await tomar(page,'telefono-baja')
  assert(await cambios(c,d,[12,148,366,480])>130000)
  await tap(345,718)
  const doble=await tomar(page,'telefono-comparar')
  await iguales(c,doble,[16,193,223,430])
  await iguales(d,doble,[284,193,89,430])
  await page.setViewportSize({width:844,height:390})
  await page.waitForTimeout(350)
  const horizontal=await tomar(page,'horizontal')
  const meta=await sharp(horizontal).metadata()
  assert.deepEqual([meta.width,meta.height],[844,390])
  // Tras el giro, el tirador vuelve a dejar el puente a la izquierda.
  await tap(732,359)
  const diagonal=await tomar(page,'horizontal-diagonal')
  await iguales(horizontal,diagonal,[578,52,201,188])
  await tap(144,358)
  await page.waitForURL('**/?variant=A',{timeout:4000})
  await tomar(page,'horizontal-plano')
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(350)
  await iguales(a,await tomar(page,'telefono-vuelta'),[12,148,366,480])
  await page.close()
  console.log('Toque, giro y barrido en pantalla táctil emulada correctos')
}
async function laminas(browser){
  for(const telefono of [false,true]){
    const [w,h,dpr]=telefono?[390,844,3]:[1280,800,1]
    const prefijo=telefono?'movil-':'mesa-'
    const page=await abrir(browser,w,h,dpr,'',telefono,telefono?'ciudad':'posta')
    async function activar(x,y,tecla){
      if(telefono)await page.touchscreen.tap(x,y)
      else await page.keyboard.press(tecla)
      await esperar(page)
    }
    for(const pieza of telefono?['ciudad','posta']:['posta','ciudad']){
      assert.equal(new URL(page.url()).searchParams.get('comparar'),pieza)
      const par=await tomar(page,prefijo+pieza)
      // Un recorte central de cada lámina tiene que ser idéntico a la
      // textura original en móvil y escritorio, tanto sola como en pareja.
      const [cx,cy]=pieza==='posta'?[381,286]:[329,236]
      const [left,top]=telefono?[12,106]:[24,166]
      for(const [lado,letra] of ['a','b'].entries()){
        const png=readFileSync(join(__dirname,'../godot/arte/comparacion',pieza+'-'+letra+'.png'))
        const referencia=await recorte(png,[cx-130,cy-105,260,210])
        const region=telefono?[left+53,top+42+350*lado,260,210]:[left+172+628*lado,top+cy-105,260,210]
        assert(referencia.equals(await recorte(par,region)),prefijo+pieza+' junta '+letra)
        await activar(w/2+90*lado,818,letra)
        const sola=await tomar(page,prefijo+pieza+'-'+letra)
        const zona=telefono?[65,188+cy-105,260,210]:[272+cx-130,166+cy-105,260,210]
        assert(referencia.equals(await recorte(sola,zona)),prefijo+pieza+' sola '+letra)
      }
      await activar(105,818,'j')
      if(pieza===(telefono?'ciudad':'posta'))await activar(65,32,'2')
    }
    if(telefono){
      await page.setViewportSize({width:844,height:390})
      await page.waitForTimeout(350)
      await tomar(page,'movil-horizontal-par')
    }
    const ready=page.waitForEvent('console',{predicate:m=>m.text().includes('Escenas listas')})
    await Promise.all([ready,telefono?page.touchscreen.tap(784,24):page.keyboard.press('Escape')])
    assert.equal(new URL(page.url()).searchParams.get('variant'),telefono?'G':'E')
    await page.close()
  }
  console.log('Láminas por teclado y tacto, escala nativa y regreso al mapa verificados')
}
async function run(){
  let browser
  server.listen(0,'127.0.0.1')
  try{
    await once(server,'listening')
    browser=await chromium.launch({channel:process.env.CANAL||'chrome',headless:true})
    await laminas(browser)
    await aventura(browser)
    await aventuraTactil(browser)
    await mixta(browser)
    await escritorio(browser)
    await tactil(browser)
    await diagonales(browser)
    const retina=await abrir(browser,1280,720,2,'D')
    await densidad(retina,2,[180,150,670,380])
    await retina.keyboard.press('1')
    await retina.waitForURL('**/?variant=A',{timeout:4000})
    await retina.close()
    assert.deepEqual(errores,[])
    console.log('Exportación verificada. Capturas en',output)
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch(e=>{console.error(e,errores.slice(0,4));process.exitCode=1})
