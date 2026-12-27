'use strict'
// Recorrido de la página SVG servida directamente. Las capturas sólo
// se guardan en el directorio de evaluación que recibe el programa.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {mkdtempSync,mkdirSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {tmpdir}=require('node:os')
const {createInterface}=require('node:readline')
const sharp=require('../../series/node_modules/sharp')
const datos=require('../godot/arte/aventura/valle.json')
const salida=process.argv[2]||mkdtempSync(join(tmpdir(),'valle-'))
const base=process.argv[3]
const errores=[]
const tamanos=[
  [736,480],[610,775],[982,1224],[390,844,3],[844,390,2],[320,568,2],[412,915,2],[568,320,2],
  [360,640,3],[375,667,2],[1280,800],[1512,806],[1920,1080],[2560,1440],[3840,2160],
]

async function comprobarCapa(pagina,archivo) {
  const {data,info}=await sharp(archivo).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const origen=await pagina.evaluate(()=>{
    const m=document.getElementById('paisaje').transform.baseVal.getItem(0).matrix
    return [m.e,m.f]
  })
  const [dx,dy]=origen
  const atlas=await sharp(join(__dirname,'../godot/arte/aventura/piezas.png')).raw().toBuffer()
  const ancho=datos.atlas.ancho
  // Fuera del valle, las extensiones de pradera deben conservar un
  // solo cauce. Una reflexión completa duplicaría el paso del puente.
  if (info.width >= 3840) {
    // La transición en cada borde mantiene el grano de la hierba.
    // Un suelo reflejado produciría filas o columnas casi idénticas.
    for(const eje of [0,1]){
      const paso=eje===0?4:4*info.width, tam=eje===0?info.height:info.width
      for(const inicio of [eje===0?dx:dy,(eje===0?dx:dy)+datos.ancho]){
        let iguales=0
        for(let j=0;j<tam;j++){
          const i=inicio*paso+j*(eje===0?info.width*4:4)
          if (data[i]===data[i-paso] && data[i+1]===data[i+1-paso] && data[i+2]===data[i+2-paso]) iguales++
        }
        assert(iguales<tam*.1,'Unión reflejada en '+[eje,inicio])
      }
    }
    for (const x of [dx-800,dx+2400]) {
      let agua=0
      for (let y=dy;y<dy+datos.ancho;y++){
        const k=4*(y*info.width+x)
        if (data[k+2]>data[k]+35 && data[k+2]>data[k+1]+10) agua++
      }
      assert(agua<32,'Cauce repetido fuera del mapa')
    }
  }
  let pruebas=0
  for(const [id,x,y] of datos.piezas){
    const oro=id==='oro'&&x===654&&y===881
    if(!oro&&!['jinete','castillo','molino'].includes(id))continue
    const [u,v,w,h,ax,ay]=datos.sprites[datos.proyecciones[id][1]]
    const izq=x-ax+dx,arriba=y-ay+dy
    if(izq<0||arriba<0||izq+w>info.width||arriba+h>info.height){
      if(id==='jinete'||oro||(id==='castillo'&&info.width>=360))
        assert.fail('Recorte de '+id+' en '+info.width+'x'+info.height)
      continue
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const a=4*(u+i+(v+j)*ancho)
      if(atlas[a+3]!==255)continue
      const b=4*(izq+i+(arriba+j)*info.width)
      if(!data.subarray(b,b+3).equals(atlas.subarray(a,a+3)))assert.fail('Color de '+id+' en '+[i,j,info.width])
      pruebas++
    }
  }
  assert(pruebas>1400)
  return pruebas
}

async function sesion(browser,url,width,height,dpr=1){
  const movil=dpr!==1
  const p=await browser.newPage({viewport:{width,height},hasTouch:movil,isMobile:movil,deviceScaleFactor:dpr})
  const peticiones=[]
  p.on('pageerror',e=>errores.push(e.message))
  p.on('response',r=>peticiones.push([new URL(r.url()).pathname,r.status()]))
  // Mantener la emulación y el recorte en la misma sesión de Chrome.
  const cdp=movil ? await p.context().newCDPSession(p) : null
  const dimensionar=(width,height)=>cdp ? cdp.send('Emulation.setDeviceMetricsOverride',{
    width,height,screenWidth:width,screenHeight:height,deviceScaleFactor:dpr,mobile:true
  }) : p.setViewportSize({width,height})
  if(movil)await dimensionar(width,height)
  await p.goto(url,{waitUntil:'networkidle'})
  const accion=nombre=>p.locator('#'+nombre)
  await accion('acciones').waitFor({state:'visible',timeout:5000})
  const estado=()=>p.evaluate(()=>{
    const raiz=document.documentElement
    const matriz=id=>document.getElementById(id).transform.baseVal.getItem(0).matrix
    const a=matriz('acciones'),t=matriz('paisaje')
    return {
      origen:[t.e,t.f],mandos:[a.e,a.f],tipo:document.contentType,
      escala:raiz.getScreenCTM().a*visualViewport.scale,
      tam:raiz.getAttribute('viewBox'),zoom:visualViewport.scale,
      visible:[visualViewport.width*visualViewport.scale,visualViewport.height*visualViewport.scale],
      prohibidos:document.querySelectorAll('html,canvas,foreignObject,iframe').length,
      figuras:document.querySelectorAll('#valle > use').length-2,
    }
  })
  const inicio=await estado()
  assert.equal(inicio.tipo,'image/svg+xml')
  assert.equal(inicio.prohibidos,0)
  assert.equal(inicio.figuras,datos.piezas.length)
  assert(Math.abs(inicio.escala-1)<.0001)
  assert.equal(inicio.tam,'0 0 '+width+' '+height)
  assert(peticiones.every(([ruta,status])=>!/\.(wasm|pck|html)$/.test(ruta)&&status<400),JSON.stringify(peticiones))
  assert.equal(await p.getByRole('button').count(),3)
  // El recorte de Playwright trunca 389.999988 a 389 en un teléfono
  // horizontal de 844 × 390. Conservar las dimensiones fraccionarias.
  const tomar=async clave=>{
    const path=join(salida,width+'-'+clave+'.png')
    if(!cdp)return p.screenshot({path,scale:'css'})
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    const {cssVisualViewport:v}=await cdp.send('Page.getLayoutMetrics')
    const clip={x:v.pageX,y:v.pageY,width:v.clientWidth,height:v.clientHeight,scale:v.scale/dpr}
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',clip,captureBeyondViewport:false})
    const archivo=Buffer.from(data,'base64')
    const {width:w,height:h}=await sharp(archivo).metadata()
    const actual=await estado()
    assert.deepEqual([w,h],actual.visible.map(Math.round),'Área visual y área capturada')
    assert.equal(actual.tam,'0 0 '+w+' '+h)
    writeFileSync(path,archivo)
    return archivo
  }
  const imagen=await tomar('inicio')
  const controles=async nombre=>{
    const [x,y]=(await estado()).mandos
    const cx=x+['inicio','molino','completa'].indexOf(nombre)*44
    await pulsar(cx,y)
  }
  const [dx,dy]=inicio.origen
  const pulsar=(x,y)=>movil?p.touchscreen.tap(x/inicio.zoom,y/inicio.zoom):p.mouse.click(x,y)
  const etiqueta=accion('rotulo')
  const rotulo=()=>etiqueta.locator('text').textContent()
  const tecla=t=>p.keyboard.press(t)
  const pixels=await comprobarCapa(p,imagen)
  if(!movil){
    await p.mouse.move(688+dx,784+dy)
    await etiqueta.waitFor({state:'visible',timeout:1500})
    assert.match(await rotulo(),/Jinete.*22, 26/)
  }
  await pulsar(688+dx,784+dy)
  assert.match(await rotulo(),/Jinete.*22, 26/)
  const caja=await etiqueta.evaluate(n=>n.transform.baseVal.getItem(0).matrix.f)
  assert(caja+15<dy+720||caja-15>dy+816,'El rótulo tapa la montura o el pendón')
  if(width===736||width===390)await tomar('seleccion')
  await pulsar(656+dx,722+dy)
  assert.equal(await etiqueta.getAttribute('visibility'),'hidden','Hueco del estandarte')
  if(movil){
    for(const [type,x,y] of [['touchStart',186,190],['touchMove',111,145],['touchEnd',0,0]]){
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x/inicio.zoom,y:y/inicio.zoom}]})
    }
  }else{
    await p.mouse.move(186,190)
    await p.mouse.down()
    await p.mouse.move(111,145,{steps:5})
    await p.mouse.up()
  }
  assert.deepEqual((await estado()).origen,[dx-75,dy-45])
  if(width===736||width===390)await tomar('arrastre')
  if(width===3840){
    await tecla('j')
    const sinMover=await tomar('regreso')
    assert(imagen.equals(sinMover),'El paisaje cambia después de arrastrar y volver')
    await tecla('s')
    assert.equal(await accion('sombra-exterior').getAttribute('visibility'),'hidden')
    await tecla('s')
  }
  await controles('molino')
  const primero=await estado()
  assert.deepEqual(primero.mandos,inicio.mandos)
  if(width<=1280){
    assert.notDeepEqual(primero.origen,inicio.origen)
    assert.match(await rotulo(),/Molino de viento/)
    await tomar('molino')
    const [u,v]=primero.origen
    await pulsar(244+u,714+v)
    assert.match(await rotulo(),/Molino de viento/)
    if(width===736){
      const [l,t]=primero.mandos
      assert(654+u<l-42||654+u>l+129||Math.abs(869+v-t)>36,'Los mandos tapan las monedas')
    }
  }
  await tecla('m')
  assert.notDeepEqual((await estado()).origen,primero.origen)
  assert.deepEqual((await estado()).mandos,inicio.mandos)
  await controles('inicio')
  assert.deepEqual((await estado()).origen,inicio.origen)
  await tecla('ArrowRight')
  assert.deepEqual((await estado()).origen,[dx-32,dy])
  await tecla('Home')
  for(const [t,k] of [['g','grilla'],['p','apoyos'],['s','sombra']]){
    const antes=await accion(k).getAttribute('visibility')
    await tecla(t)
    assert.notEqual(await accion(k).getAttribute('visibility'),antes)
    if(width===736)await tomar(k)
    await tecla(t)
    assert.equal(await accion(k).getAttribute('visibility'),antes??'visible')
  }
  if(movil)await controles('completa')
  else await tecla('f')
  await p.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:2500})
  await p.locator('#completa[aria-pressed=true]').waitFor({state:'visible',timeout:2000})
  if(width===736||width===390)await tomar('completa')
  await tecla('f')
  await p.waitForFunction(()=>!document.fullscreenElement,null,{timeout:2500})
  await p.locator('#completa[aria-pressed=false]').waitFor({state:'visible',timeout:2000})
  await dimensionar(height,width)
  const tam=async(a,b)=>p.waitForFunction(t=>document.documentElement.getAttribute('viewBox')===t,'0 0 '+a+' '+b,{timeout:3500})
  await tam(height,width)
  if(width===736||width===390)await tomar('giro')
  if(width===390||width===320)await comprobarCapa(p,await tomar('horizontal'))
  await dimensionar(width,height)
  await tam(width,height)
  assert.deepEqual((await estado()).origen,inicio.origen)
  if(cdp)await cdp.detach()
  await p.close()
  const {width:w,height:h}=await sharp(imagen).metadata()
  assert.deepEqual([w,h],[width,height])
  console.log(JSON.stringify({width,height,dpr,visible:inicio.visible,png:[w,h],pixels,entrada:movil?'toque':'puntero',arrastre:[-75,-45],molinos:2,fullscreen:true,giro:true,escala:inicio.escala,canvas:inicio.prohibidos}))
}

async function run(){
  mkdirSync(salida,{recursive:true})
  let server,browser
  try{
    let url=base
    if(!url){
      server=spawn(process.env.PYTHON||'python3',['-B',join(__dirname,'../servir.py'),'--port','0','--sin-abrir'],{stdio:['ignore','pipe','inherit']})
      const lineas=createInterface({input:server.stdout})
      const [direccion]=await Promise.race([once(lineas,'line'),once(server,'exit').then(status=>{throw Error('Servidor '+status)})])
      lineas.close()
      url=new URL(direccion).origin+'/'
    }
    const mapa=new URL('/pantalla/valle.svg',url)
    for(const [desde,hasta] of [['',''],['?variant=G',''],['?variant=F','?angulo=22'],['?foco=molino','?foco=molino']]){
      const r=await fetch(new URL(desde,url))
      assert.equal(r.url,mapa.href+hasta)
      assert.match(await r.text(),/<title.*Laberintos/)
    }
    for(const nombre of ['servir.py','pantalla/','godot/project.godot','index.%2f..%2fservir.py']){
      assert.equal((await fetch(new URL(nombre,url))).status,404,nombre)
    }
    browser=await chromium.launch({channel:'chrome',headless:true})
    for(const tamaño of tamanos)await sesion(browser,url,...tamaño)
    const corta=await browser.newPage({viewport:{width:610,height:775}})
    await corta.goto(url+'?variant=F&foco=molino',{waitUntil:'networkidle'})
    assert.match(await corta.title(),/22°/)
    assert.equal(await corta.locator('#sombra').getAttribute('href'),'../godot/arte/aventura/sombras-22.png')
    assert.equal(await corta.locator('#valle use[href="#pieza-molino-22"]').count(),2)
    assert.match(await corta.locator('#rotulo text').textContent(),/Molino de viento/)
    assert.equal(await corta.locator('#valle use[href$="-35"]').count(),0)
    await corta.close()
    assert.deepEqual(errores,[])
    console.log('SVG directo, foco, controles, escala y orientaciones correctos')
  }finally{
    if(browser)await browser.close()
    if(server)server.kill()
  }
}
run().catch(e=>{console.error(e,errores);process.exitCode=1})
