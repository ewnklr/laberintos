'use strict'
// Validación por interacción y lectura de píxeles de una exportación real.
const {chromium} = require('playwright')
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
async function abrir(browser,width,height,dpr,variant='A',touch=false) {
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch})
  const base = 'http://127.0.0.1:'+server.address().port+'/'
  page.on('pageerror',e => errores.push(e.message))
  page.on('console',m => {
    if(m.type()==='error'||/SCRIPT ERROR|ERROR:/.test(m.text()))errores.push(m.text().slice(0,250))
  })
  const ready = page.waitForEvent('console',{predicate:m=>m.text().includes('Escenas listas'),timeout:30000})
  await Promise.all([ready,page.goto(base+'?variant='+variant)])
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
async function escritorio(browser) {
  const page=await abrir(browser,1280,800,1)
  const tecla=k=>page.keyboard.press(k)
  const mover=(x,y)=>page.mouse.move(x,y)
  const click=async(x,y)=>{await page.mouse.click(x,y);await mover(2,2)}
  const vista=async v=>{await page.waitForURL(u=>u.searchParams.get('variant')===v,{timeout:4000})}
  const rio=await tomar(page)
  await page.waitForTimeout(270)
  assert(await cambios(rio,await tomar(page),[555,335,40,75])>100,'El río debe estar animado')
  await tecla('a')
  const a=await tomar(page,'plano')
  await iguales(a,await tomar(page))
  await mover(460,449)
  const nombre=await tomar(page,'inspeccion')
  assert(await cambios(a,nombre,[470,405,90,35])>600,'Identificación al pasar')
  await click(460,449)
  await iguales(nombre,await tomar(page))
  await tecla('Escape')
  await iguales(a,await tomar(page))
  await click(523,669)
  await vista('B')
  const b=await tomar(page,'norte')
  await tecla('ArrowRight')
  await vista('C')
  const c=await tomar(page,'diagonal')
  const diffs=await Promise.all([cambios(a,b),cambios(b,c),cambios(c,a)])
  assert(diffs.every(n=>n>300000))
  console.log('Píxeles distintos entre cámaras',diffs)
  await click(1015,669)
  const comp=await tomar(page,'comparar')
  await iguales(b,comp,[160,205,475,400])
  await iguales(c,comp,[684,205,203,400])
  await arrastrar(page,659,393,351,415)
  const movida=await tomar(page,'separador')
  await iguales(b,movida,[160,205,164,400])
  await iguales(c,movida,[377,205,510,400])
  await tecla('Escape')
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
  await tecla('v')
  await tecla('2')
  await vista('B')
  const otra=await tomar(page)
  await iguales(c,otra,[160,205,475,400])
  await iguales(b,otra,[684,205,203,400])
  await tecla('v')
  await click(1013,552)
  const animada=await tomar(page)
  await page.waitForTimeout(240)
  assert(await cambios(animada,await tomar(page))>800,'Reanudar reflejos')
  await page.close()
  console.log('Mouse, teclado, señalamiento, arrastre, minimapa, capas y separador correctos')
}
async function tactil(browser) {
  const page=await abrir(browser,390,844,3,'A',true)
  const tap=(x,y)=>page.touchscreen.tap(x,y)
  await tap(235,659)
  const a=await tomar(page,'telefono')
  await iguales(a,await tomar(page),[12,148,366,480])
  await densidad(page,3,[23,160,342,390])
  await tap(135,446)
  assert(await cambios(a,await tomar(page,'toque'),[139,395,102,55])>600,'Tocar al jinete')
  await tap(60,659)
  assert(await cambios(a,await tomar(page),[12,148,366,480])>5000)
  await tap(60,659)
  await iguales(a,await tomar(page),[12,148,366,480])
  await tap(241,718)
  await page.waitForURL('**/?variant=C',{timeout:4000})
  const c=await tomar(page,'telefono-diagonal')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  await touch('touchStart',100,306)
  for(let i=1;i<=8;i++)await touch('touchMove',100+12*i,306+7*i)
  await touch('touchEnd')
  assert(await cambios(c,await tomar(page),[12,148,366,480])>130000,'Desplazar con el dedo')
  await tap(334,659)
  await iguales(c,await tomar(page),[12,148,366,480])
  await tap(334,718)
  assert(await cambios(c,await tomar(page,'telefono-comparar'),[12,148,366,480])>65000)
  await page.setViewportSize({width:844,height:390})
  await page.waitForTimeout(350)
  const horizontal=await tomar(page,'horizontal')
  const meta=await sharp(horizontal).metadata()
  assert.deepEqual([meta.width,meta.height],[844,390])
  // Tras el giro, el tirador vuelve a dejar el puente a la izquierda.
  await tap(701,342)
  const diagonal=await tomar(page,'horizontal-diagonal')
  await iguales(horizontal,diagonal,[578,52,201,188])
  await tap(144,342)
  await page.waitForURL('**/?variant=A',{timeout:4000})
  await page.close()
  console.log('Toque, giro y barrido en pantalla táctil emulada correctos')
}
async function run(){
  let browser
  server.listen(0,'127.0.0.1')
  try{
    await once(server,'listening')
    browser=await chromium.launch({channel:process.env.CANAL||'chrome',headless:true})
    await escritorio(browser)
    const retina=await abrir(browser,1280,720,2,'B')
    await densidad(retina,2,[180,150,670,380])
    await retina.keyboard.press('1')
    await retina.waitForURL('**/?variant=A',{timeout:4000})
    await retina.close()
    await tactil(browser)
    assert.deepEqual(errores,[])
    console.log('Exportación verificada. Capturas en',output)
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch(e=>{console.error(e,errores.slice(0,4));process.exitCode=1})
