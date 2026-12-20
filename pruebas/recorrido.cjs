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
const cli = (args,input="") => execFileSync(python,["-B","lienzo.py","--db",db,...args],
  {cwd:root,encoding:"utf8",input}).trim();
let srv;
async function start() {
  const port = Number(execFileSync(python,["-c",
    'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])']));
  const url = "http://127.0.0.1:"+port+"/";
  srv = spawn(python,["-B","servidor.py","--db",db,"--port",String(port)],{cwd:root,stdio:"ignore"});
  for (let n=0;n<100;n++) {
    await wait(50);
    if (srv.exitCode !== null) throw Error("No se inició el servidor.");
    try { if ((await fetch(url+"api/tablero")).ok) return url; } catch {}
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
  let url=await start();
  const done=()=>p.getByText("Guardado",{exact:true}).waitFor();
  const list=()=>JSON.parse(cli(["listar"]));
  const paste=async(text,img=false)=>p.evaluate(({text,img})=>{
    const data=new DataTransfer();
    if (img) {
      const canvas=document.createElement("canvas");
      canvas.width=60;canvas.height=40;
      const raw=atob(canvas.toDataURL().split(",")[1]);
      const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      data.items.add(new File([bytes],"prueba.png",{type:"image/png"}));
    } else data.setData("text/plain",text);
    document.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,cancelable:true}));
  },{text,img});
  await p.goto(url);
  const boardLink=at("#inicio").getByRole("link",{name:"Storyboard",exact:true});
  await boardLink.click();
  await done();
  assert.equal(await at("#canvas form, #canvas select").count(),0);
  await snap("inicio");
  await p.mouse.dblclick(402,354);
  const write=async txt=>{
    assert.equal(await p.evaluate(()=>document.activeElement.isContentEditable),true);
    await p.keyboard.insertText(txt);
    await p.keyboard.press("Escape");
    await done();
  };
  await write("Comparar / el ancla");
  const loc=at(".desk-item.text").filter({hasText:"Comparar"});
  const startBox=await loc.boundingBox();
  assert.ok(Math.abs(startBox.x-402)<10);
  const id=await loc.getAttribute("data-id");
  assert.equal(list().find(i=>i.id===id).parent,"llegada");
  await p.mouse.move(startBox.x+26,startBox.y+22);
  await p.mouse.down();
  await p.mouse.move(startBox.x+56,startBox.y+108,{steps:5});
  await p.mouse.up();
  await done();
  assert.equal((await loc.boundingBox()).x,startBox.x+30);
  await press("Quitar del tablero");
  await done();
  assert.equal(await loc.isVisible(),false);
  await press("Deshacer");
  await done();
  assert.equal(await loc.isVisible(),true);
  await press("Rehacer");
  await done();
  await press("Deshacer");
  await done();
  await loc.dblclick();
  await write(" en invierno");
  await press("Nota");
  await write("Probar el contraste");
  const pending=JSON.parse(cli(["pendientes"]));
  const note=pending.find(i=>i.kind==="note");
  assert.equal(pending.length,2);
  const reply=cli(["responder",note.id,"--revision",String(note.writing)],"Revisar el fondo.");
  await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await at(".desk-item.codex").waitFor();
  assert.ok(list().find(i=>i.id===reply).parent===note.id);
  await at(".desk-item.codex").click();
  assert.equal(await at("#edit-text").isVisible(),false);
  await press("Responder");
  await write("De acuerdo");
  assert.equal(list().find(i=>i.text==="De acuerdo").parent,reply);
  await snap("intercambio");
  await press("Láminas");
  assert.equal(await at("#stock-list button").count(),await at("#sb-index .sb-card").count());
  await at("#stock input").fill("Tundra");
  await at("#stock-list button").first().click();
  await done();
  assert.equal(list().filter(i=>i.piece==="storyboard--tundra").length,1);
  await paste("https://example.invalid/plano");
  await done();
  assert.equal(await at('.words a[href="https://example.invalid/plano"]').count(),1);
  await paste("",true);
  await at(".desk-item.image img").waitFor();
  await done();
  assert.ok(await at(".desk-item.image img").evaluate(el=>el.naturalWidth===60));
  await p.reload();
  await done();
  assert.equal(await at(".desk-item.image img").count(),1);
  assert.ok(list().find(i=>i.id===id).text.includes("invierno"));
  await p.route("**/api/tablero",r=>r.request().method()==="POST"?r.abort():r.continue());
  await press("Texto");
  await p.keyboard.insertText("Guardar tras un corte");
  await p.keyboard.press("Escape");
  await p.getByText("Reintentar",{exact:true}).waitFor();
  await p.unroute("**/api/tablero");
  await at("#desk-state").click();
  await done();
  // Otra edición no se puede deshacer desde el historial de esta ventana.
  await p.goto(url+"#storyboard?objeto="+id);
  const chosen=at(".desk-item.chosen .words");
  await chosen.dblclick();
  await write(" / local");
  const before=list().find(i=>i.id===id);
  const r=await fetch(url+"api/tablero",{
    method:"POST",headers:{"Content-Type":"application/json",Origin:url.slice(0,-1)},
    body:JSON.stringify({id,version:before.version,change:{text:"Desde otra ventana"}})
  });
  assert.equal(r.status,200);
  await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await p.getByText("Desde otra ventana",{exact:true}).waitFor();
  if (await at("#undo").isEnabled()) {
    await press("Deshacer");
    await done();
    await press("Rehacer");
    await done();
  }
  assert.equal(list().find(i=>i.id===id).text,"Desde otra ventana");
  const total=list().length;
  assert.equal(list().filter(i=>i.text==="Guardar tras un corte").length,1);
  await stop();
  url=await start();
  await p.goto(url+"#storyboard?objeto="+note.id);
  await done();
  assert.equal(list().length,total);
  assert.equal(await at(".desk-item.chosen").getAttribute("data-id"),note.id);
  for (const width of [1280,390,320]) {
    await p.setViewportSize({width,height:820});
    await at('#canvas a[href="#inicio"]').click();
    await boardLink.waitFor();
    const box=await boardLink.boundingBox();
    assert.ok(box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=820);
    await boardLink.click();
    await done();
    await press("Volver al centro");
    const r=await at('[data-id="llegada"] .sb-art').boundingBox();
    assert.deepEqual([r.width,r.height],[736,480]);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    await press("Texto");
    await write("Ancho "+width);
    await p.getByText("Ancho "+width,{exact:true}).click();
    const del=await at("#desk-remove").boundingBox();
    assert.ok(del.x+del.width<=width);
    await snap("tablero"+width);
  }
  await p.goto(url+"#laminas");
  await p.evaluate(()=>localStorage.setItem("laberintos.atlas.revision.v1",JSON.stringify([
    {id:"storyboard--salida",comment:"Apoyo",label:"Prueba",quote:"Detalle"}
  ])));
  await p.reload();
  await at("#notes").click();
  await press("Llevar al Storyboard");
  await at(".desk-item").filter({hasText:"Apoyo"}).waitFor();
  await done();
  assert.ok(list().find(i=>i.text==="Apoyo"));
  for (const key of ["muelle","jinetes","minas","ruta"]) {
    const piece="storyboard--"+key+"-v2";
    const card=at("#"+piece);
    const name=await card.locator("strong").innerText();
    await press("Láminas");
    await at("#stock input").fill(name);
    await at("#stock-list button").filter({hasText:name}).first().click();
    await done();
    const added=list().find(i=>i.piece===piece);
    const area=at('[data-id="'+added.id+'"] .sb-art');
    const box=await area.boundingBox();
    assert.deepEqual([box.width,box.height],[736,480]);
    assert.equal(await at("#bigger").isVisible(),false);
    await snap(key);
  }
  await p.setViewportSize({width:1280,height:900});
  await p.goto(url+"#storyboard--muelle-v2");
  await p.reload();
  await done();
  const selected=at(".desk-item.chosen");
  await selected.getByRole("button",{name:"Ver original"}).click();
  assert.equal(await selected.getAttribute("data-id"),"salida");
  await selected.getByRole("button",{name:"Ver variante"}).click();
  assert.equal(await selected.getAttribute("aria-label"),"Muelle en escorzo");
  const note2=list().find(i=>i.text==="Apoyo");
  const answer=cli(["responder",note2.id,"--revision",String(note2.writing),
    "--variante",path.join(root,"web/costa/nieve.png"),"--origen","salida","--mapa"],"Contraste");
  await p.goto(url+"#storyboard?objeto="+answer);
  await p.reload();
  await done();
  await selected.getByRole("button",{name:"Ver variante"}).click();
  assert.equal((await selected.locator("img").boundingBox()).width,736);
  assert.equal(await at("#bigger").isVisible(),false);
  await selected.getByRole("button",{name:"Ver original"}).click();
  assert.equal(await selected.getAttribute("data-id"),"salida");
  await press("Láminas");
  await at("#stock input").fill("Bosque y aserradero");
  assert.equal(await at("#stock-list button").count(),13);
  await at("#stock-list button").filter({hasText:"Pino"}).click();
  await done();
  const pine=list().find(i=>i.piece==="storyboard--pino");
  assert.ok(pine.snapshot);
  await p.reload();
  await done();
  const frozen=at('[data-id="'+pine.id+'"] img');
  assert.equal(await frozen.getAttribute("src"),"api/imagenes/"+pine.snapshot);
  assert.equal((await frozen.boundingBox()).height,167);
  for (const [label,key,w,h] of [["Paso abierto","bosque-paso",736,480],["Paso cerrado","bosque-cierre",736,480],
                                ["Huella del bosque","bosque-huella",736,480],["Copa al sol","copa-sol",112,100]]) {
    await press("Láminas");
    await at("#stock input").fill("Bosque denso");
    assert.equal(await at("#stock-list button").count(),16);
    await at("#stock-list button").filter({hasText:label}).click();
    await done();
    const card=list().find(i=>i.piece==="storyboard--"+key);
    assert.ok(card.snapshot);
    const img=at('[data-id="'+card.id+'"] img');
    await img.evaluate(i=>i.decode());
    assert.deepEqual(await img.evaluate(i=>[i.width,i.height]),[w,h]);
    await snap(key);
  }
  // Emular una nueva composición mientras el tablero está abierto.
  const publish=(name,source=revision)=>JSON.parse(execFileSync(python,["-B","-c",
    'import json,sys;from pathlib import Path;from series.actualizar import publish;'+
    'print(json.dumps(publish(Path(sys.argv[1]), {sys.argv[2]:("Estudio",sys.argv[3],Path(sys.argv[4]).read_bytes())})))',
    db, source.id, source.image, path.join(root,"web/costa",name+".png")],{cwd:root,encoding:"utf8"}));
  const revision=list().find(i=>i.kind==="image" && i.parent===note2.id);
  const [second]=publish("pradera");
  assert.deepEqual(publish("pradera"),[]);
  assert.ok(second.x>revision.x+revision.width);
  await p.evaluate(()=>window.dispatchEvent(new Event("focus")));
  await at("#desk-update").click();
  assert.equal(await selected.getAttribute("data-id"),second.id);
  assert.equal(await selected.getByRole("button",{name:"Ver nota"}).count(),0);
  await selected.getByRole("button",{name:"Ver original"}).click();
  assert.equal(await selected.getAttribute("data-id"),revision.id);
  await selected.getByRole("button",{name:"Siguiente"}).click();
  assert.equal(await selected.getAttribute("data-id"),second.id);
  assert.deepEqual(await selected.locator("img").evaluate(i=>[i.width,i.height]),[736,480]);
  const [third]=publish("tundra");
  await p.goto(url+"#storyboard?objeto="+revision.id);
  await p.reload();
  await done();
  await selected.getByRole("button",{name:"Última"}).click();
  assert.equal(await selected.getAttribute("data-id"),third.id);
  await selected.getByRole("button",{name:"Anterior"}).click();
  assert.equal(await selected.getAttribute("data-id"),second.id);
  await snap("versiones");
  for (const width of [390,320]) {
    await p.setViewportSize({width,height:820});
    await p.goto(url+"#storyboard?objeto="+second.id);
    await p.reload();
    await done();
    const next=selected.getByRole("button",{name:"Siguiente"});
    const box=await next.boundingBox();
    assert.ok(box.x>=0 && box.x+box.width<=width && box.height>=44);
    const frame=await selected.locator("img").boundingBox();
    assert.ok(box.y>=frame.y+frame.height,JSON.stringify({box,frame}));
    assert.equal((await selected.locator("img").boundingBox()).width,736);
    await next.click();
    assert.equal(await selected.getAttribute("data-id"),third.id);
    await selected.getByRole("button",{name:"Anterior"}).click();
    assert.equal(await selected.getAttribute("data-id"),second.id);
    await snap("versiones"+width);
  }
  const upload=list().find(i=>i.kind==="image" && !i.original);
  const photo=at('[data-id="'+upload.id+'"]');
  const beforeHeight=(await photo.boundingBox()).height;
  const [linked]=publish("nieve",upload);
  let loaded;
  const delay=new Promise(resolve=>{loaded=resolve;});
  const urlPhoto="**/api/imagenes/"+upload.image;
  await p.route(urlPhoto,async route=>{await delay;await route.continue();});
  await p.goto(url+"#storyboard?objeto="+upload.id);
  await p.reload({waitUntil:"domcontentloaded"});
  await done();
  loaded();
  await p.waitForLoadState("load");
  await p.unroute(urlPhoto);
  const nextPhoto=await selected.getByRole("button",{name:"Siguiente"}).boundingBox();
  assert.ok(nextPhoto.y+nextPhoto.height<730);
  assert.equal((await photo.boundingBox()).height,beforeHeight);
  await selected.getByRole("button",{name:"Siguiente"}).click();
  assert.equal(await selected.getAttribute("data-id"),linked.id);
  await at("#desk-remove").click();
  await done();
  assert.equal(await at('[data-id="'+upload.id+'"] .desk-caption').count(),0);
  assert.deepEqual(errors,[]);
  console.log("OK: texto, nota, arrastre, deshacer, rehacer, lámina, enlace, imagen, respuesta, recuperación, reinicio, tres anchos, piezas, bosque denso y versiones.");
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
