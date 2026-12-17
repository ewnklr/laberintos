// Evaluación visual local opcional. Requiere Playwright y Chrome, con una base descartable.
"use strict";
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const {spawn,execFileSync} = require("node:child_process");
const {mkdtempSync,rmSync} = require("node:fs");
const {tmpdir} = require("node:os");
const path = require("node:path");
const {setTimeout:wait} = require("node:timers/promises");

const python = process.env.PYTHON || "python3";
const root = path.resolve(__dirname,"..");
const dir = mkdtempSync(path.join(tmpdir(),"atlas-"));
const db = path.join(dir,"prueba.sqlite3");
const cli = (args,input="") => JSON.parse(execFileSync(python,["-B","hilos.py","--db",db,...args],
  {cwd:root,encoding:"utf8",input}));
let srv;
async function start() {
  const port = Number(execFileSync(python,["-c",
    'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])']));
  const url = "http://127.0.0.1:"+port+"/";
  srv = spawn(python,["-B","servidor.py","--db",db,"--port",String(port)],{cwd:root,stdio:"ignore"});
  for (let n=0;n<100;n++) {
    await wait(50);
    if (srv.exitCode !== null) throw Error("No se inició el servidor.");
    try { if ((await fetch(url+"api/hilos")).ok) return url; } catch {}
  }
  throw Error("Servidor no disponible");
}
async function stop() {
  if (srv && srv.exitCode === null && !srv.signalCode) {
    const exit = new Promise(resolve=>srv.once("exit",resolve));
    srv.kill();
    await exit;
  }
}
async function run(b) {
  const p = await b.newPage({viewport:{width:1280,height:900}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const at = selector=>p.locator(selector);
  const press = name=>p.getByRole("button",{name,exact:true}).click();
  const snap = async name=>{
    if (process.env.ATLAS_SHOTS) await p.screenshot({path:path.join(process.env.ATLAS_SHOTS,name+".png"),fullPage:true});
  };
  const size = async width=>{
    await p.setViewportSize({width,height:900});
    await wait(100);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    if (await at("#sb-frame").isVisible()) {
      const box = await at("#sb-frame").boundingBox();
      assert.deepEqual([box.width,box.height],[736,480]);
    }
  };
  let url = await start();
  await p.goto(url+"#storyboard--llegada");
  await at("#talk-text").waitFor();
  await size(1280);
  await snap("vacio");
  await at("#talk-concept").fill("Lectura del puerto");
  await at("#talk-text").fill("¿Se distingue el ancla / la plataforma?");
  await press("＋ Señalar detalle");
  await at("#sb-frame").click({position:{x:370,y:210}});
  await at("#sb-next").click();
  await at("#sb-prev").click();
  await p.reload();
  await at("#talk-text").waitFor();
  assert.match(await at("#talk-text").inputValue(),/plataforma/);
  assert.equal(await at(".talk-point").count(),1);
  await press("Publicar");
  await at(".talk-message.user").waitFor();
  const fragment=new URL(p.url()).hash;
  const [pending] = cli(["pendientes"]);
  assert.equal(fragment,"#storyboard--llegada?hilo="+pending.id);
  // Chrome redondea los eventos a píxeles enteros y el marco puede empezar en una fracción.
  assert.ok(Math.abs(pending.point[0]*736/100-370) < 1.05);
  assert.ok(Math.abs(pending.point[1]*480/100-210) < 1.05);
  await at("#talk-text").fill("Borrador / prueba");
  await press("Resolver");
  await press("Reabrir");
  await at("#talk-text").waitFor();
  assert.equal(await at("#talk-text").inputValue(),"Borrador / prueba");
  const [item]=cli(["pendientes"]);
  cli(["responder",String(item.id),"--ultimo",String(item.last)],"Al llegar, el ancla se ve sobre el tablón.");
  await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await at(".talk-message.codex").waitFor();
  assert.equal(await at("#talk-text").inputValue(),"Borrador / prueba");
  assert.deepEqual(cli(["pendientes"]),[]);
  await snap("hilo");
  await at("#sb-next").click();
  await at("#talk-concept").fill("Otro");
  await at("#talk-text").fill("El cabo toca el muelle.");
  await press("Publicar");
  await press("Cambiar concepto");
  await at("#talk-concept").fill("Lectura del puerto");
  await press("Guardar concepto");
  await at(".talk-sub").waitFor();
  await at(".talk-topic").click();
  await at("#sb-activity .talk-row").first().waitFor();
  assert.equal(await at("#sb-activity .talk-row").count(),2);
  await snap("actividad");
  await at("#sb-tools select").selectOption("answered");
  assert.equal(await at("#sb-activity .talk-row").count(),1);
  await at("#sb-activity .talk-row").click();
  await at(".talk-message.codex").waitFor();
  await at("#talk-text").fill("Segunda vuelta");
  await p.route("**/api/hilos",route=>route.request().method()==="POST" ? route.abort() : route.continue());
  await press("Responder");
  await p.getByText(/No se pudo confirmar/).waitFor();
  assert.equal(await at("#talk-text").inputValue(),"Segunda vuelta");
  await p.unroute("**/api/hilos");
  await press("Responder");
  await at(".talk-message.user").nth(1).waitFor();
  assert.equal(cli(["pendientes"]).length,2);
  await stop();
  url=await start();
  await p.goto(url+fragment);
  await at(".talk-message.codex").waitFor();
  for (const width of [1280,390,320]) {
    await size(width);
    assert.equal(await at(".talk-point").count(),1);
    assert.equal(await at(".talk-body").last().textContent(),"Segunda vuelta");
    await snap("revision"+width);
  }
  await p.goto(url+"#laminas");
  await p.evaluate(()=>localStorage.setItem("laberintos.atlas.revision.v1",JSON.stringify([
    {id:"storyboard--salida",comment:"Apoyo",label:"Prueba",quote:"Detalle",box:{x:320,y:192,w:32,h:32}}
  ])));
  await p.reload();
  await at("#notes").click();
  await press("Llevar al Storyboard");
  await at("#talk-text").waitFor();
  assert.equal(await at("#talk-text").inputValue(),"Apoyo");
  assert.equal(await at(".talk-point").count(),1);
  assert.equal(cli(["listar"]).length,2);
  await p.goto(url+"#storyboard--llegada?hilo=9999");
  await p.getByText(/Esta conversación no está disponible/).waitFor();
  await at("#sb-back").click();
  await at("#sb-index").waitFor();
  assert.equal(await at(".sb-card").count(),39);
  await size(320);
  await size(1280);
  await snap("indice");
  assert.deepEqual(errors,[]);
  console.log("OK: borradores, punto, respuesta local, filtros, caída, reinicio, notas, enlaces y tres anchos.");
}
(async()=>{
  let b;
  try {
    b=await chromium.launch({channel:"chrome",headless:true});
    await run(b);
  } finally {
    if (b) await b.close();
    await stop();
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
