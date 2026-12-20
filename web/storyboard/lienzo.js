"use strict";

const deskModel = (() => {
  function url(text) {
    if (!/^https?:\/\/\S+$/i.test(text.trim())) return null;
    try { return new URL(text.trim()).href; } catch { return null; }
  }
  function clamp(value,min,max) { return Math.max(min,Math.min(value,max)); }
  function world(x,y,rect,pan) {
    return {x:Math.round(x-rect.left-pan.x), y:Math.round(y-rect.top-pan.y)};
  }
  function difference(before,after) {
    const patch = {};
    for (const k of ["x","y","width","size","hidden","text"]) {
      if (after[k] !== undefined && before[k] !== after[k]) patch[k] = after[k];
    }
    return patch;
  }
  return {url,clamp,world,difference};
})();
if (typeof module !== "undefined") module.exports = deskModel;

function createDesk(cards,title) {
  const root = $("#canvas"), plane = $("#plane"), world = $("#world"), toolbar = $("#object-tools");
  const stock = $("#stock"), search = $("#stock input"), shelf = $("#stock-list"), state = $("#desk-state");
  const notice = $("#desk-update");
  const objects = new Map(), nodes = new Map(), pending = new Map(), saved = new Map();
  const back = [], forward = [], pan = {x:0,y:0};
  const box = () => plane.getBoundingClientRect();
  const card = id => cards.find(c=>c.id===id);
  const editable = i => i && ["note","text"].includes(i.kind) && i.author !== "codex";
  const limit = deskModel.clamp;
  const bounds = i => nodes.get(i.id).getBoundingClientRect();
  const point = e => deskModel.world(e.clientX,e.clientY,box(),pan);
  const status = (text,retry=false) => {
    state.textContent = text;
    state.disabled = !retry;
    state.classList.toggle("error",retry);
  };
  const stashKey = "laberintos.lienzo.local.v1";
  let current, typing, drag, space=false, loaded=false, saving=false, start, failed=false;
  let timer, bringNote, stockMode, cameraSet=false, syncId=0, handMode=false;
  const visible = () => !root.hidden && !$("#storyboard").hidden;
  const newId = () => crypto.randomUUID();
  const middle = () => ({x:Math.round(box().width/2-pan.x),y:Math.round((box().height-70)/2-pan.y)});
  function label(item) {
    const edition=item.edition ? " / v"+item.edition : "";
    if (item.kind==="plate") return (card(item.piece) ? title(card(item.piece)) : "Lámina archivada")+edition;
    if (item.title) return item.title+edition;
    if (item.kind==="image") return item.original ? "Variante visual" : "Referencia propia";
    return item.text.trim().slice(0,90) || "Texto";
  }
  function sizeOf(c) {
    if (c.dataset.mode==="map") return [736,480];
    if (c.dataset.mode==="sprite") return [224,192];
    const src=c.querySelector(".sb-art").firstElementChild;
    return ["width","height"].map(k=>Number(src.getAttribute(k)));
  }
  function art(c) {
    const copy=c.querySelector(".sb-art").cloneNode(true);
    copy.querySelectorAll("img").forEach(img=>img.loading="eager");
    return copy;
  }
  function camera(x,y) {
    pan.x = Math.round(limit(x,-1000000,1000000));
    pan.y = Math.round(limit(y,-1000000,1000000));
    world.style.transform="translate("+pan.x+"px,"+pan.y+"px)";
    plane.style.backgroundPosition=(pan.x%24)+"px "+(pan.y%24)+"px";
    placeTools();
    cameraSet=true;
    try {sessionStorage.setItem("laberintos.vista",JSON.stringify(pan));} catch {}
  }
  function origin() {
    const w=box().width;
    const first=objects.get("llegada");
    if (w<710 && first && !first.hidden) camera(w/2-first.x-368,14-first.y);
    else camera((w-Math.min(w-80,1230))/2,Math.max(10,(box().height-763)/2));
  }
  function focusItem(i) {
    finish();
    i=objects.get(i.id);
    if (!i || i.hidden) return;
    const rect=bounds(i);
    camera((box().width-rect.width)/2-i.x,(box().height-76-Math.min(box().height-120,rect.height))/2-i.y);
    choose(i);
    // Al abrir un enlace directo la foto puede no tener aún una altura.
    // Centrarla al cargar sólo si el usuario no se desplazó ni cambió de objeto.
    const photo=i.kind==="image" && !i.fixed && nodes.get(i.id).querySelector("img");
    if (photo && !photo.naturalWidth) {
      const {x,y}=pan;
      photo.addEventListener("load",()=>{
        if (visible() && current===i && !drag && !typing && pan.x===x && pan.y===y) focusItem(i);
      },{once:true});
    }
  }
  function saveDraft() {
    try {
      if (!pending.size) sessionStorage.removeItem(stashKey);
      else sessionStorage.setItem(stashKey, JSON.stringify([...pending]));
    } catch {}
  }
  function queue(i,now=false) {
    if (!saved.has(i.id) && editable(i) && !i.text.trim()) return;
    pending.set(i.id,{item:{...i},version:saved.get(i.id)?.version || 0});
    status("Guardando…");
    saveDraft();
    clearTimeout(timer);
    if (now) flush();
    else timer=setTimeout(flush,480);
  }
  function requestData(entry) {
    const {item,version}=entry;
    const before=saved.get(item.id);
    let change;
    if (!version) {
      const {id,author,version:v,writing,...fields}=item;
      change=fields;
    } else {
      change=deskModel.difference(before||{},item);
    }
    return {id:item.id,version,change};
  }
  async function flush() {
    if (saving) return;
    saving=true;
    failed=false;
    ++syncId;
    try {
      while (pending.size) {
        const [id,entry]=pending.entries().next().value;
        const data=requestData(entry);
        if (!Object.keys(data.change).length) {
          pending.delete(id);
          continue;
        }
        const res=await fetch("api/tablero",{method:"POST",body:JSON.stringify(data),
          headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(8000),keepalive:true});
        const reply=await res.json();
        if (res.status===409) {
          const remote=await read();
          const entryNow=pending.get(id);
          const newer=remote.find(i=>i.id===id);
          if (!newer) throw Error("Falta una referencia. Reintentá.");
          const local=entryNow.item;
          const original=saved.get(id);
          pending.delete(id);
          forget(id);
          saved.set(id,newer);
          const wasWriting=typing?.id===id;
          if (wasWriting) finish(false);
          let retained;
          if (editable(local) && local.text.trim() && local.text!==newer.text && local.text!==original?.text) {
            const duplicate={id:newId(),kind:local.kind,x:local.x+local.width+26,y:local.y,width:local.width,
                             text:local.text,size:local.size||18,author:"user"};
            if (local.parent) duplicate.parent=local.parent;
            retained=insert(duplicate);
            feedback("Se conservaron ambas versiones del texto.");
          } else {
            feedback("Otra ventana cambió el elemento. Se actualizó el tablero.");
          }
          replace(newer);
          if (retained && wasWriting) edit(retained);
          saveDraft();
          continue;
        }
        if (!res.ok) throw Error(reply.error || "Falló el guardado.");
        saved.set(id,reply.item);
        if (reply.item.snapshot && !objects.get(id)?.snapshot) {
          replace({...objects.get(id),snapshot:reply.item.snapshot});
        }
        if (pending.get(id)===entry) pending.delete(id);
        else pending.get(id).version=reply.item.version;
        saveDraft();
      }
      saveDraft();
      status("Guardado");
    } catch (e) {
      failed=true;
      status("Reintentar",true);
      feedback(e instanceof TypeError ? "Sin conexión. El cambio sigue en esta pestaña." : e.message);
    } finally {saving=false;}
  }
  async function read() {
    const response=await fetch("api/tablero",{cache:"no-store",signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error("No se pudo abrir el tablero.");
    return (await response.json()).items;
  }
  async function sync() {
    if (!visible() || saving || !loaded) return;
    if (pending.size) {
      if (failed) flush();
      return;
    }
    const sequence=++syncId;
    try {
      const data=await read();
      if (sequence!==syncId || !visible()) return;
      for (const i of data) {
        if (pending.has(i.id) || typing?.id===i.id || drag?.item?.id===i.id) continue;
        if (i.version===saved.get(i.id)?.version) continue;
        if (!saved.has(i.id) && (i.author==="codex" || i.seriesRoot) && !i.hidden) {
          notice.hidden=false;
          notice.textContent=i.seriesRoot ? "Nueva versión ↗" : "Respuesta de Codex ↗";
          notice.onclick=()=>{focusItem(i);notice.hidden=true;};
        }
        forget(i.id);
        saved.set(i.id,i);
        replace(i);
      }
      if (!pending.size) status("Guardado");
    } catch {status("Reconectar",true);}
  }
  async function load() {
    const data=await read();
    for (const i of data) objects.set(i.id,i);
    for (const i of data) {saved.set(i.id,i); replace(i);}
    loaded=true;
    root.classList.add("ready");
    status("Guardado");
    let draft,view;
    try {
      draft=JSON.parse(sessionStorage.getItem(stashKey));
      view=JSON.parse(sessionStorage.getItem("laberintos.vista"));
    } catch {}
    if (Array.isArray(draft)) {
      for (const [id,entry] of draft) {
        pending.set(id,entry);
        replace(entry.item);
      }
      flush();
    }
    if (view && [view.x,view.y].every(Number.isFinite)) camera(view.x,view.y);
  }
  function open(anchor,previous) {
    root.hidden=false;
    document.body.classList.add("on-desk");
    const route=location.hash;
    if (!start) start=load();
    start.then(()=>{
      if (!visible() || location.hash!==route) return;
      if (!cameraSet) origin();
      const list=[...objects.values()].filter(o=>!o.hidden);
      const params=new URLSearchParams(route.split("?")[1]);
      let target=list.find(i=>i.id===params.get("objeto"));
      if (params.has("hilo")) target=list.find(i=>i.legacy===Number(params.get("hilo")));
      if (bringNote) {
        const n=bringNote;
        bringNote=null;
        addText("note",null,n.comment);
      } else if (target) focusItem(target);
      else if (params.has("objeto")) feedback("Este elemento ya no está en el tablero.");
      else if (anchor?.matches(".sb-card")) {
        const match=list.find(i=>i.piece===anchor.id);
        if (match) {
          focusItem(match);
          if (previous?.box) {
            const [w,h]=sizeOf(anchor);
            const p=storyboardZones.centerOf(previous.box,w,h);
            if (p) camera(box().width/2-match.x-p.x*bounds(match).width/w,
              (box().height-70)/2-match.y-p.y*bounds(match).width/w);
          }
        } else library("plates",title(anchor));
      } else if (anchor?.id==="storyboard--conversaciones") library("find");
      else if (anchor?.matches(".sb-filters a,#sb-index h2")) library("plates");
      sync();
    }).catch(()=>{
      start=null;
      status("Reintentar",true);
      feedback("No se pudo abrir el tablero. Revisá la conexión local.");
    });
  }
  function leave() {
    if (root.hidden) return;
    finish();
    choose(null);
    closeStock();
    document.body.classList.remove("on-desk");
    root.hidden=true;
    flush();
  }
  state.onclick=()=>loaded ? (pending.size ? flush() : sync()) : open(byId("storyboard"));
  setInterval(()=>{if (!document.hidden) sync();},8000);
  window.addEventListener("focus",sync);
  window.addEventListener("pagehide",()=>{finish();flush();});
  function position(item,el) {
    el.style.left=item.x+"px";
    el.style.top=item.y+"px";
    const c=card(item.piece);
    el.style.width=(c && c.dataset.mode!=="study" ? sizeOf(c)[0] : item.width)+"px";
    if (item.kind==="text" || item.kind==="note") el.style.fontSize=(item.size||18)+"px";
  }
  function write(body,text) {
    body.replaceChildren();
    const link=deskModel.url(text);
    if (link) {
      const a=dom("a",text.trim());
      a.href=link;
      a.rel="noreferrer noopener";
      a.target="_blank";
      body.append(a);
    } else body.textContent=text;
  }
  function jump(id) {
    const target=objects.get(id);
    if (target && !target.hidden) focusItem(target);
    else feedback("El elemento fue retirado del tablero.");
  }
  function jumpLink(id,title) {
    const link=dom("button",title);
    link.onclick=()=>jump(id);
    return link;
  }
  function comparison(c,caption) {
    const other=c.dataset.original || cards.find(item=>item.dataset.original===c.id)?.id;
    if (!other) return;
    const link=dom("button",c.dataset.original ? "Ver original" : "Ver variante");
    link.onclick=()=>{
      const target=[...objects.values()].find(o=>o.piece===other && !o.hidden);
      if (target) focusItem(target);
      else library("plates",title(card(other)));
    };
    caption.append(link);
  }
  function versionLinks(item) {
    const id=item.seriesRoot || item.id;
    const chain=[objects.get(id),...[...objects.values()].filter(i=>i.seriesRoot===id)]
      .filter(i=>i && !i.hidden);
    for (const [n,entry] of chain.entries()) {
      const node=nodes.get(entry.id);
      if (!node) continue;
      let caption=node.querySelector(".desk-caption");
      caption?.querySelector(".versions")?.remove();
      if (chain.length===1) {
        if (caption?.classList.contains("series-only")) caption.remove();
        continue;
      }
      if (!caption) {
        caption=dom("div","");
        caption.className="desk-caption series-only";
        caption.append(dom("span",label(entry)));
        node.append(caption);
      }
      const links=dom("div","");
      links.className="versions";
      if (n) links.append(jumpLink(chain[n-1].id,chain[n-1].id===id ? "Ver original" : "Anterior"));
      if (n<chain.length-1) links.append(jumpLink(chain[n+1].id,"Siguiente"));
      if (n<chain.length-2) links.append(jumpLink(chain.at(-1).id,"Última"));
      caption.append(links);
    }
  }
  function replace(item) {
    const i={...item};
    objects.set(i.id,i);
    const old=nodes.get(i.id);
    const el=dom("div","");
    el.className="desk-item "+i.kind;
    el.dataset.id=i.id;
    el.hidden=!!i.hidden;
    el.tabIndex=0;
    el.setAttribute("aria-label",label(i));
    if (i.author==="codex") el.classList.add("codex");
    if (i.kind==="plate") {
      const c=card(i.piece);
      if (c) {
        const [w,h]=sizeOf(c);
        const visual=art(c);
        if (i.snapshot) visual.querySelector("img").src="api/imagenes/"+i.snapshot;
        visual.style.aspectRatio=w+"/"+h;
        el.append(visual);
      }
      const caption=dom("div","");
      caption.append(dom("span",label(i)));
      caption.className="desk-caption";
      if (c) comparison(c,caption);
      if (c?.dataset.mode==="map") caption.append(dom("small","1:1"));
      el.append(caption);
    } else if (i.kind==="image") {
      const img=dom("img","");
      img.src="api/imagenes/"+i.image;
      img.alt=label(i);
      img.draggable=false;
      if (i.fixed) {
        img.width=736;
        img.height=480;
      }
      el.append(img);
      if (i.original || i.fixed) {
        const caption=dom("div","");
        caption.className="desk-caption";
        caption.append(dom("span",label(i)));
        if (i.original && !i.seriesRoot) caption.append(jumpLink(i.original,"Ver original"));
        if (i.parent) caption.append(jumpLink(i.parent,"Ver nota"));
        if (i.fixed) caption.append(dom("small","1:1"));
        el.append(caption);
      }
    } else {
      if (i.kind==="note") {
        const by=dom("div",i.author==="codex"?"Codex":"Vos");
        by.className="by";
        const iteration=i.variant || (i.author==="codex" && i.parent &&
          [...objects.values()].find(o=>o.kind==="plate" && o.parent===i.parent && o.reviewed===i.reviewed)?.id);
        if (iteration) by.append(jumpLink(iteration,"Ver variante"));
        if (i.parent) {
          const source=jumpLink(i.parent,"↖");
          source.title="Ir al origen";
          source.setAttribute("aria-label","Ir al origen");
          by.append(source);
        }
        el.append(by);
      }
      const body=dom("div","");
      body.className="words";
      write(body,i.text);
      el.append(body);
    }
    position(i,el);
    if (old) old.replaceWith(el);
    else world.append(el);
    nodes.set(i.id,el);
    if (i.seriesRoot || i.kind==="image" || i.snapshot) versionLinks(i);
    if (current?.id===i.id) choose(i.hidden ? null : i);
    return i;
  }
  function placeTools() {
    if (toolbar.hidden || !current) return;
    const r=bounds(current), b=box(), t=toolbar.getBoundingClientRect();
    toolbar.style.left=limit(r.left,6,b.width-t.width-6)+"px";
    toolbar.style.top=limit(r.top-t.height-9,b.top+5,b.bottom-130)+"px";
  }
  function choose(i) {
    if (current) nodes.get(current.id)?.classList.remove("chosen");
    current=i;
    toolbar.hidden=!i || !!typing;
    if (!i) return;
    nodes.get(i.id).classList.add("chosen");
    const fixed=i.fixed || (card(i.piece) && card(i.piece).dataset.mode!=="study");
    $("#edit-text").hidden=!editable(i);
    $("#smaller").hidden=$("#bigger").hidden=!!fixed;
    placeTools();
  }
  function forget(id) {
    // Un deshacer local nunca debe revertir una edición recibida de otra ventana.
    for (const stack of [back,forward]) {
      for (let n=stack.length-1;n>=0;n--) if (stack[n].id===id) stack.splice(n,1);
    }
    buttons();
  }
  function record(change) {
    back.push(change);
    if (back.length>100) back.shift();
    forward.length=0;
    buttons();
  }
  function buttons() {
    $("#undo").disabled=!back.length;
    $("#redo").disabled=!forward.length;
  }
  function apply(id,change,remember=true) {
    const i=objects.get(id);
    if (!i) return;
    if (remember) {
      const before={};
      for (const k of Object.keys(change)) before[k]=i[k] ?? (k==="hidden" ? false : 18);
      record({id,before,after:change});
    }
    const next=replace({...i,...change});
    queue(next,true);
    return next;
  }
  function undo(from,to) {
    finish();
    const step=from.pop();
    if (!step) return;
    to.push(step);
    const i=apply(step.id,from===back ? step.before : step.after,false);
    if (i && !i.hidden) choose(i);
    buttons();
  }
  $("#undo").onclick=()=>undo(back,forward);
  $("#redo").onclick=()=>undo(forward,back);
  function rememberNew(i) {record({id:i.id,before:{hidden:true},after:{hidden:false}});}
  function insert(i) {
    const item=replace(i);
    rememberNew(item);
    queue(item,true);
    return item;
  }

  function finish(commit=true) {
    if (!typing) return;
    const {id,body,before,fresh}=typing;
    typing=null;
    body.contentEditable="false";
    body.parentElement.classList.remove("editing");
    if (!commit) return;
    const i=objects.get(id);
    if (!i.text.trim()) {
      if (fresh && !saved.has(id) && !pending.has(id)) {
        choose(null);
        nodes.get(id).remove();
        nodes.delete(id);
        objects.delete(id);
        return;
      }
      i.text=before || pending.get(id)?.item.text || saved.get(id)?.text;
      if (!before) {
        if (fresh) rememberNew(i);
        apply(id,{hidden:true});
        return;
      }
    }
    write(body,i.text);
    nodes.get(id).setAttribute("aria-label",label(i));
    if (i.text!==before) {
      if (fresh) rememberNew(i);
      else record({id,before:{text:before},after:{text:i.text}});
      queue(i,true);
    } else if (saved.get(id)?.text!==i.text || pending.has(id)) queue(i,true);
    choose(i);
  }
  function edit(i,fresh=false) {
    if (!editable(i) || typing?.id===i.id) return;
    finish();
    const el=nodes.get(i.id), body=el.querySelector(".words");
    body.textContent=i.text;
    typing={id:i.id,before:i.text,body,fresh};
    choose(i);
    el.classList.add("editing");
    body.contentEditable="plaintext-only";
    body.setAttribute("role","textbox");
    body.setAttribute("aria-label","Escribir en el tablero");
    body.focus({preventScroll:true});
    const range=document.createRange();
    range.selectNodeContents(body);
    range.collapse(false);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    body.oninput=()=>{
      const text=body.innerText;
      i.text=text;
      if (text.length>16000) {
        i.text=text.slice(0,16000);
        body.textContent=i.text;
        feedback("El límite por texto es de 16.000 caracteres.");
      }
      if (i.text.trim()) queue(i);
    };
    body.onblur=()=>{if (typing?.body===body) finish();};
  }
  function addText(kind,at,text="",parent) {
    if (!loaded) return;
    finish();
    closeStock();
    const width=kind==="note"?272:300;
    const m=middle();
    const i={id:newId(),kind,text,width,size:kind==="note"?18:23,author:"user",
      x:at?.x ?? m.x-Math.round(width/2),y:at?.y ?? m.y-40};
    if (parent) i.parent=parent.id;
    if (text.length>16000) {feedback("Pegá hasta 16.000 caracteres por texto.");return;}
    const item=text ? insert(i) : replace(i);
    if (text) choose(item);
    else edit(item,true);
    return item;
  }
  $("#add-text").onclick=()=>addText("text");
  $("#add-note").onclick=()=>addText("note");
  $("#answer").onclick=()=>{
    const r=bounds(current);
    const item=addText("note",{x:current.x+Math.round(r.width)+24,y:current.y},"",current);
    const dest=bounds(item);
    if (dest.right>innerWidth-12 || dest.top<box().top+10 || dest.bottom>box().bottom-100)
      camera((box().width-item.width)/2-item.x,box().height/3-item.y);
  };
  $("#edit-text").onclick=()=>edit(current);
  $("#desk-link").onclick=()=>copy(location.href.split("#")[0]+"#storyboard?objeto="+current.id);
  function remove() {
    if (!current) return;
    const id=current.id;
    choose(null);
    apply(id,{hidden:true});
  }
  $("#desk-remove").onclick=remove;
  function resize(factor) {
    if (["text","note"].includes(current.kind)) apply(current.id,{size:limit((current.size||18)+factor*3,12,72)});
    else apply(current.id,{width:limit(current.width+factor*72,120,2200)});
  }
  $("#smaller").onclick=()=>resize(-1);
  $("#bigger").onclick=()=>resize(1);
  $("#origin").onclick=()=>{finish();closeStock();choose(null);origin();};
  function closeStock() {
    stock.hidden=true;
    $("#plates").setAttribute("aria-expanded","false");
  }
  function addPlate(c,at) {
    closeStock();
    const [w,h]=sizeOf(c);
    const width=c.dataset.mode==="study"?Math.min(480,w):w;
    const m=middle();
    const item=insert({id:newId(),kind:"plate",piece:c.id,width,
      x:at?.x ?? m.x-Math.round(width/2),y:at?.y ?? m.y-Math.round(width*h/w/2)});
    choose(item);
    return item;
  }
  function library(mode,query="") {
    finish();
    choose(null);
    stockMode=mode;
    stock.hidden=false;
    $("#plates").setAttribute("aria-expanded",String(mode==="plates"));
    stock.querySelector("strong").textContent=mode==="plates"?"Láminas":"En el tablero";
    search.placeholder=mode==="plates"?"Buscar una lámina":"Buscar texto o imagen";
    search.value=query;
    search.oninput=()=>{
      const q=normalize(search.value.trim());
      shelf.replaceChildren();
      const sources=mode==="plates" ? cards : [...objects.values()].filter(i=>!i.hidden).reverse();
      for (const src of sources) {
        const c=mode==="plates" ? src : card(src.piece);
        const name=mode==="plates" ? title(src) : label(src);
        const full=mode==="plates" ? name+" "+src.dataset.detail : src.text || name;
        if (!normalize(full).includes(q)) continue;
        const b=dom("button","");
        const preview=dom("span","");
        preview.className="sb-window";
        if (c) {
          const visual=art(c);
          if (src.snapshot) visual.querySelector("img").src="api/imagenes/"+src.snapshot;
          preview.append(visual);
        }
        else if (src.kind==="image") {
          const image=dom("img","");
          image.src="api/imagenes/"+src.image;
          preview.append(image);
        } else {
          preview.textContent=src.author==="codex" ? "Codex" : "T";
          preview.classList.add("glyph");
        }
        b.append(preview,dom("span",name));
        if (mode==="plates") {
          b.draggable=true;
          b.ondragstart=e=>e.dataTransfer.setData("application/x-atlas",src.id);
          b.onclick=()=>addPlate(src);
        } else b.onclick=()=>{closeStock();focusItem(src);};
        shelf.append(b);
      }
      if (!shelf.children.length) shelf.append(dom("span","Sin resultados"));
    };
    search.oninput();
    search.focus();
  }
  $("#plates").onclick=()=>!stock.hidden && stockMode==="plates"?closeStock():library("plates");
  $("#locate").onclick=()=>!stock.hidden && stockMode==="find"?closeStock():library("find");
  $("#stock-close").onclick=closeStock;
  const picker=$("#attachments");
  $("#upload").onclick=()=>{closeStock();picker.click();};
  picker.onchange=()=>{attach([...picker.files]);picker.value="";};
  async function attach(files,at) {
    finish();
    closeStock();
    const m=middle();
    let x=at?.x ?? m.x-165, y=at?.y ?? m.y-140;
    for (const f of files) {
      try {
        if (f.size>16*1024*1024) throw Error("La imagen supera los 16 MB.");
        const res=await fetch("api/imagenes",{method:"POST",body:f});
        const reply=await res.json();
        if (!res.ok) throw Error(reply.error);
        const i=insert({id:newId(),kind:"image",image:reply.image,width:340,x,y});
        choose(i);
        x+=42; y+=42;
      } catch (err) {feedback(err.message||"No se pudo agregar la referencia.");}
    }
  }
  function transfer(data,at) {
    const ref=card(data.getData("application/x-atlas"));
    if (ref) return addPlate(ref,at);
    if (data.files.length) return attach([...data.files],at);
    const text=data.getData("text/plain") || data.getData("text/uri-list");
    if (text.trim()) addText("text",at,text);
  }
  document.addEventListener("paste",e=>{
    if (!visible() || !loaded || e.target===search || $("dialog[open]")) return;
    if (typing && !e.clipboardData.files.length) return;
    e.preventDefault();
    transfer(e.clipboardData);
  });
  root.ondragover=e=>e.preventDefault();
  root.ondrop=e=>{
    e.preventDefault();
    if (loaded) transfer(e.dataTransfer,point(e));
  };
  plane.onwheel=e=>{
    if (!loaded) return;
    e.preventDefault();
    camera(pan.x-e.deltaX,pan.y-e.deltaY);
  };
  plane.onpointerdown=e=>{
    if (!loaded || e.button>1 || e.target.closest("button,a,[contenteditable=true],[contenteditable=plaintext-only]")) return;
    if (!stock.hidden && e.target.closest("#stock")) return;
    closeStock();
    finish();
    const el=e.target.closest(".desk-item");
    const item=space || handMode || e.button===1 ? null : objects.get(el?.dataset.id);
    choose(item);
    drag={id:e.pointerId,item,start:{x:e.clientX,y:e.clientY},base:item?{x:item.x,y:item.y}:{...pan}};
  };
  plane.onpointermove=e=>{
    if (!drag || e.pointerId!==drag.id) return;
    const dx=Math.round(e.clientX-drag.start.x),dy=Math.round(e.clientY-drag.start.y);
    if (!drag.moved && Math.hypot(dx,dy)<4) return;
    if (!drag.moved) {
      plane.setPointerCapture(e.pointerId);
      plane.classList.add("moving");
      toolbar.hidden=true;
      drag.moved=true;
    }
    const x=drag.base.x+dx,y=drag.base.y+dy;
    if (drag.item) {
      drag.place={x:limit(x,-1000000,1000000),y:limit(y,-1000000,1000000)};
      position({...drag.item,...drag.place},nodes.get(drag.item.id));
    } else camera(x,y);
  };
  function endDrag(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const d=drag;
    drag=null;
    plane.classList.remove("moving");
    if (d.place) {
      if (e.type==="pointercancel") position(d.item,nodes.get(d.item.id));
      else apply(d.item.id,d.place);
      choose(objects.get(d.item.id));
    }
  }
  window.addEventListener("pointerup",endDrag);
  window.addEventListener("pointercancel",endDrag);
  plane.ondblclick=e=>{
    if (!loaded || handMode || e.target.closest("button,a") || e.target.isContentEditable) return;
    const item=objects.get(e.target.closest(".desk-item")?.dataset.id);
    if (editable(item)) edit(item);
    else {
      const p=point(e);
      addText("text",{x:p.x-5,y:p.y-13},"",item);
    }
  };
  window.addEventListener("keydown",e=>{
    if (!visible() || !loaded || $("dialog[open]")) return;
    if (e.key==="Escape") {finish();closeStock();choose(null);if (handMode) $("#pan-toggle").click();return;}
    if (typing || e.target===search || e.target.isContentEditable) return;
    if (e.metaKey || e.ctrlKey) {
      if (e.key.toLowerCase()==="z") {
        e.preventDefault();
        e.shiftKey ? undo(forward,back) : undo(back,forward);
      }
      return;
    }
    if (e.key===" " && !e.target.closest("button,a")) {
      space=true;
      plane.classList.add("hand");
      e.preventDefault();
    }
    if (e.key==="Backspace" || e.key==="Delete") {e.preventDefault();remove();}
    if (e.key==="t") addText("text");
    if (e.key==="n") addText("note");
    if (["t","n"].includes(e.key)) e.preventDefault();
    if (e.key==="Enter" && editable(current) && !e.target.closest("button,a")) {e.preventDefault();edit(current);}
  });
  $("#pan-toggle").onclick=()=>{
    handMode=!handMode;
    $("#pan-toggle").setAttribute("aria-pressed",String(handMode));
    plane.classList.toggle("hand",handMode);
    if (handMode) choose(null);
  };
  const relax=()=>{space=false;plane.classList.toggle("hand",handMode);};
  window.addEventListener("keyup",e=>{if(e.key===" ") relax();});
  window.addEventListener("blur",relax);
  window.addEventListener("resize",placeTools);
  return {open,leave,bring:n=>{bringNote=n;go("storyboard");}};
}
