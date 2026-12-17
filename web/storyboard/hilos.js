"use strict";

// Los datos de revisión nunca forman parte de la compilación del atlas.
const threadModel = (() => {
  const key = value => value.trim().replace(/\s+/g, " ").toLowerCase().normalize("NFC");
  function matches(t, query, state, topic) {
    const last = t.events.filter(e => e.kind === "message").at(-1);
    if (topic && key(topic) !== key(t.concept)) return false;
    if (state === "closed" ? !t.closed : state && t.closed) return false;
    if (state === "pending" && last.author !== "user") return false;
    if (state === "answered" && last.author !== "codex") return false;
    return query(t);
  }
  function concepts(items) {
    const groups = new Map();
    for (const t of items) {
      const k = key(t.concept);
      if (!groups.has(k)) groups.set(k, {label:t.concept,count:0});
      groups.get(k).count++;
    }
    return [...groups.values()];
  }
  function locationOnImage(x,y,rect) {
    return [[x,rect.left,rect.width],[y,rect.top,rect.height]].map(
      ([v,offset,length]) => Math.max(0,Math.min(100,Math.round((v-offset)/length*10000)/100)));
  }
  return {key, matches, concepts, locationOnImage};
})();
if (typeof module !== "undefined") module.exports = threadModel;

function createThreads(cards, title, center) {
  const local = location.protocol === "http:" && ["127.0.0.1","localhost"].includes(location.hostname);
  const hub = $("#storyboard--conversaciones"), rail = $("#sb-discussion"), frame = $("#sb-frame");
  const alert = $("#sb-alert"), jump = $("#sb-jump-talk"), link = $("#sb-talk");
  const search = $("#sb-tools input"), status = $("#sb-tools select");
  const card = id => cards.find(c => c.id === id);
  const name = id => card(id) ? title(card(id)) : "Pieza archivada";
  const events = t => t.events.filter(e => e.kind === "message");
  const author = e => e.author === "codex" ? "Codex" : "Vos";
  const key = threadModel.key;
  const names = ["Escala", "Navegación", "Terreno", "Interfaz", "Recursos", "Movimiento"];
  const drafts = new Map();
  let active, currentId, group, inHub, topic, picking, items = [], ready = false, busy = false;
  let version = -1, reading = 0, draft, moving, point, firstFocus;
  const params = () => new URLSearchParams(location.hash.split("?").slice(1).join("?"));
  const selected = () => items.find(t => t.id === currentId && t.piece === active?.id);
  const forPiece = () => items.filter(t => t.piece === active?.id);
  const threadUrl = t => "#" + t.piece + "?hilo=" + t.id;
  const topicUrl = label => "#" + hub.id + (label ? "?concepto=" + encodeURIComponent(label) : "");
  function node(tag, text="", cls="") {
    const el = dom(tag,text);
    if (cls) el.className = cls;
    return el;
  }
  function action(label, fn, cls="") {
    const el = node("button",label,cls);
    el.type = "button";
    el.onclick = fn;
    return el;
  }
  function anchor(label, href, cls="") {
    const a = node("a",label,cls);
    a.href = href;
    return a;
  }
  function date(e) {
    const when = new Date(e.created);
    const time = node("time",when.toLocaleString("es-AR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}));
    time.dateTime = e.created;
    time.title = when.toLocaleString("es-AR");
    return time;
  }
  function notice(text) {
    alert.hidden = !text;
    alert.textContent = text;
  }
  function getDraft(id) {
    const name = "atlas.borrador." + id;
    if (!drafts.has(name)) {
      let data;
      try { data = JSON.parse(sessionStorage.getItem(name)); } catch {}
      drafts.set(name,{name, text:"", concept:"", point:null, ...data});
    }
    return drafts.get(name);
  }
  function remember(d) {
    delete d.token;
    try { sessionStorage.setItem(d.name,JSON.stringify(d)); } catch {}
  }
  function discard(d) {
    drafts.delete(d.name);
    try { sessionStorage.removeItem(d.name); } catch {}
  }
  function leave() {
    picking = false;
    frame.classList.remove("choosing");
    frame.querySelector(".talk-point")?.remove();
    active = null;
    inHub = false;
    moving = false;
    firstFocus = false;
    notice("");
    hub.hidden = true;
    rail.hidden = true;
    $("#sb-recent").hidden = true;
  }
  function index(target, category) {
    group = category;
    inHub = target === hub;
    if (inHub) {
      topic = params().get("concepto") || "";
      search.value = status.value = "";
      $("#sb-index").hidden = true;
      hub.hidden = false;
      document.title = (topic || "Conversaciones") + " | Storyboard | Laberintos";
      window.scrollTo(0,0);
    }
    if (local) {
      refresh();
      draw();
    } else if (inHub) notice("Las conversaciones son privadas y se abren en la Mac del atlas.");
    return inHub;
  }
  function open(piece, sequence) {
    active = piece;
    if (!local) return;
    currentId = Number(params().get("hilo")) || 0;
    firstFocus = !!currentId || params().has("nuevo");
    jump.hidden = rail.hidden = false;
    const strip = $("#sb-sequence");
    strip.replaceChildren();
    if (sequence.length > 1) {
      for (const c of sequence) {
        const a = anchor(title(c),"#"+c.id);
        if (c === piece) a.setAttribute("aria-current","step");
        a.prepend(thumbnail(c));
        strip.append(a);
      }
      const current = strip.querySelector("[aria-current]");
      strip.scrollLeft = current.offsetLeft - strip.clientWidth/2 + current.offsetWidth/2;
    }
    refresh();
    draw();
  }
  function thumbnail(c) {
    const crop = node("span","","talk-crop");
    crop.dataset.id = c.id.split("--")[1];
    const art = c.querySelector(".sb-art").cloneNode(true);
    crop.append(art);
    return crop;
  }
  function focus() {
    if (!active || !ready || !firstFocus) return;
    firstFocus = false;
    if (point) center(point);
    if (getComputedStyle(jump).display !== "none") jump.click();
    else rail.scrollIntoView({block:"nearest"});
  }
  jump.onclick = () => {
    rail.focus({preventScroll:true});
    rail.scrollIntoView({block:"start"});
  };
  function row(t, showName=true) {
    const message = events(t).at(-1);
    const last = t.events.at(-1);
    const item = anchor("",threadUrl(t),"talk-row");
    const c = card(t.piece);
    if (showName && c) item.append(thumbnail(c));
    const text = node("span","","talk-preview");
    const heading = node("span","","talk-by");
    heading.append(node("strong",showName ? name(t.piece) : t.concept),date(last));
    const desc = node("span","","talk-quote");
    desc.append(node("b",author(message)+" — "),document.createTextNode(message.text));
    const tags = node("span","","talk-meta");
    if (showName) tags.append(node("span",t.concept,"talk-tag"));
    tags.append(node("span",t.closed ? "Resuelta" : message.author === "user" ? "Para Codex" :
      events(t).length > 1 ? "Codex respondió" : "Propuesta de Codex"));
    text.append(heading,desc,tags);
    item.append(text);
    return item;
  }
  function activity() {
    const list = $("#sb-activity");
    const q = normalize(search.value.trim());
    const query = t => normalize([name(t.piece),t.concept,...t.events.map(e=>e.text)].join(" ")).includes(q);
    const found = items.filter(t => threadModel.matches(t,query,status.value,topic));
    list.replaceChildren(...found.map(t => row(t)));
    if (!found.length) {
      list.append(node("div",items.length ? "No hay conversaciones con estos filtros." :
        "Abrí una pieza para iniciar la primera conversación.","talk-empty"),anchor("Elegir una pieza →","#storyboard"));
    }
  }
  search.oninput = status.onchange = activity;
  function dashboard() {
    const topics = $("#sb-topics");
    topics.replaceChildren();
    for (const {label,count} of [{label:"",count:items.length},...threadModel.concepts(items)]) {
      const a = anchor((label || "Todos los conceptos")+"  "+count,topicUrl(label));
      if (key(topic) === key(label)) a.setAttribute("aria-current","page");
      topics.append(a);
    }
    activity();
  }
  function recent() {
    const place = $("#sb-recent");
    const found = items.filter(t => !group || card(t.piece)?.closest("section").dataset.category === group);
    place.hidden = !found.length;
    place.replaceChildren();
    if (found.length) {
      const head = node("div","","talk-by");
      head.append(node("strong","Última actividad"),anchor("Ver conversaciones →",topicUrl("")));
      place.append(head,row(found[0]));
    }
  }
  function draw() {
    link.hidden = !ready;
    link.querySelector("b").textContent = items.filter(t=>!t.closed).length;
    if (!ready) {
      if (active) rail.replaceChildren(node("span","Abriendo conversaciones…","talk-empty"));
      return;
    }
    for (const c of cards) {
      const count = items.filter(t=>t.piece === c.id && !t.closed).length;
      c.querySelector(".talk-count")?.remove();
      if (count) c.querySelector(".sb-caption").append(node("small",count === 1 ? "1 conversación abierta" :
        count+" conversaciones abiertas","talk-count"));
    }
    if (inHub) dashboard();
    else if (active) panel();
    else recent();
  }
  async function refresh(force=false) {
    if (!local || (busy && !force)) return;
    const read = ++reading;
    try {
      const response = await fetch("api/hilos",{cache:"no-store",signal:AbortSignal.timeout(6000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      if (read !== reading) return;
      const latest = data.threads[0]?.events.at(-1).id || 0;
      notice("");
      if (latest !== version || force) {
        const editing = rail.contains(document.activeElement);
        const old = editing ? document.activeElement : null;
        const composing = active && !currentId && draft && (draft.text || draft.concept || draft.point || picking);
        const start = old?.selectionStart, end = old?.selectionEnd;
        const pos = rail.scrollTop;
        version = latest;
        ready = true;
        items = data.threads;
        if (composing && !force && !params().has("nuevo") && forPiece().length) {
          history.replaceState(null,"","#"+active.id+"?nuevo");
        }
        draw();
        focus();
        if (editing && !force) {
          const next = old.id ? byId(old.id) : null;
          next?.focus({preventScroll:true});
          if (start != null) next?.setSelectionRange(start,end);
          rail.scrollTop = pos;
        }
      }
    } catch {
      if (read !== reading) return;
      notice("No hay conexión con las conversaciones. Los borradores se conservan en esta pestaña.");
      if (!ready && active) rail.replaceChildren(action("Volver a conectar",()=>refresh(true)));
    }
  }
  if (local) {
    const sync = () => {
      if (!document.hidden && !$("#storyboard").hidden) refresh();
    };
    setInterval(sync,10000);
    window.addEventListener("focus",sync);
  }
  async function submit(data,d) {
    if (busy) return;
    busy = true;
    ++reading;
    const token = d ? (d.token ||= crypto.randomUUID()) : crypto.randomUUID();
    if (d) {
      try { sessionStorage.setItem(d.name,JSON.stringify(d)); } catch {}
    }
    const piece = active, selectedId = currentId;
    const controls = Array.from(rail.querySelectorAll("button,input,textarea"));
    controls.forEach(el=>el.disabled=true);
    try {
      const response = await fetch("api/hilos",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...data,token}),signal:AbortSignal.timeout(8000)
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          if (d) remember(d);
          await refresh(true);
        }
        feedback(result.error || "Revisá el texto antes de guardar.");
        return;
      }
      if (d) discard(d);
      if (active === piece && currentId === selectedId) {
        currentId = result.id;
        moving = false;
        picking = false;
        frame.classList.remove("choosing");
        history.replaceState(null,"",threadUrl({id:currentId,piece:piece.id}));
      }
      await refresh(true);
      if (active === piece && currentId === result.id && data.action === "reply") {
        rail.querySelector(".talk-message:last-child")?.scrollIntoView({block:"nearest"});
      }
      feedback("Guardado");
    } catch {
      feedback("No se pudo confirmar el guardado. Volvé a intentar.");
    } finally {
      controls.forEach(el=>el.disabled=false);
      busy = false;
    }
  }

  function updatePoint() {
    frame.querySelector(".talk-point")?.remove();
    frame.classList.toggle("choosing",picking);
    if (point) {
      const dot = node("span","","talk-point");
      dot.style.left = point[0]+"%";
      dot.style.top = point[1]+"%";
      dot.setAttribute("aria-hidden","true");
      frame.append(dot);
    }
  }
  function pick(value) {
    if (!picking || !draft || busy) return;
    picking = false;
    draft.point = value;
    remember(draft);
    panel();
    $("#talk-text")?.focus();
  }
  frame.addEventListener("click",e => {
    if (picking) pick(threadModel.locationOnImage(e.clientX,e.clientY,frame.getBoundingClientRect()));
  });
  $("#sb-port").addEventListener("keydown",e => {
    if (!picking) return;
    const step = {ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if (step) {
      e.preventDefault();
      point = point.map((p,i)=>Math.max(0,Math.min(100,p+step[i])));
      updatePoint();
      center(point);
    } else if (e.key === "Enter") pick(point);
    else if (e.key === "Escape") { picking=false; panel(); }
  });
  function conceptField(value) {
    const field = node("label","Concepto","talk-field");
    const input = node("input");
    input.id = "talk-concept";
    input.required = true;
    input.maxLength = 64;
    input.value = value;
    input.setAttribute("list","talk-known");
    input.placeholder = "Elegí uno o escribí otro";
    input.autocomplete = "off";
    const suggestions = node("datalist");
    suggestions.id = "talk-known";
    const known = new Map();
    for (const label of [...threadModel.concepts(items).map(c=>c.label), ...names]) {
      if (!known.has(key(label))) known.set(key(label),label);
    }
    for (const label of known.values()) suggestions.append(new Option(label,label));
    const choices = node("div","","talk-choices");
    const highlight = () => {
      for (const option of choices.children) {
        option.setAttribute("aria-pressed",String(key(input.value)===key(option.textContent)));
      }
    };
    input.addEventListener("input",highlight);
    for (const label of [...known.values()].slice(0,3)) {
      choices.append(action(label,()=>{
        input.value = label;
        input.dispatchEvent(new Event("input"));
        $("#talk-text")?.focus();
      }));
    }
    highlight();
    field.append(input);
    const block = node("div");
    block.append(field,suggestions,choices);
    return [block,input];
  }
  function composer(t) {
    const form = node("form","","talk-form");
    draft = getDraft(t ? "hilo-"+t.id : active.id);
    if (!t) {
      form.append(node("strong","Nueva conversación","talk-heading"));
      const [field,input] = conceptField(draft.concept);
      input.oninput = () => {draft.concept=input.value; remember(draft);};
      form.append(field);
    }
    const body = node("textarea");
    body.id = "talk-text";
    body.setAttribute("aria-label",t ? "Respuesta" : "Comentario");
    body.placeholder = t ? "Seguí la conversación…" : "¿Qué cambiarías en esta pieza?";
    body.required = true;
    body.rows = 3;
    body.maxLength = 4000;
    body.value = draft.text;
    body.oninput = () => { draft.text=body.value; remember(draft); };
    form.append(body);
    const tools = node("div","","talk-actions");
    if (!t) {
      tools.append(action(picking ? "Cancelar punto" : point ? "Quitar punto" : "＋ Señalar detalle",()=>{
        if (point && !picking) {
          draft.point=null;
          remember(draft);
          panel();
          return;
        }
        picking = !picking;
        panel();
        if (picking) {
          const port = $("#sb-port");
          port.focus({preventScroll:true});
          port.scrollIntoView({block:"center"});
          feedback("Tocá el detalle o usá las flechas y Enter.");
        }
      }));
    }
    const save = node("button", t ? "Responder" : "Publicar","primary");
    save.type = "submit";
    tools.append(save);
    form.append(tools);
    form.onsubmit = e => {
      e.preventDefault();
      if (!body.value.trim()) {body.focus();return;}
      const data = t ? {action:"reply",id:t.id,last:t.events.at(-1).id} :
        {action:"create",piece:active.id,concept:draft.concept,point:draft.point};
      submit({...data,text:body.value},draft);
    };
    body.onkeydown = e => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") form.requestSubmit();
    };
    rail.append(form);
  }
  function discussion(t) {
    const latest = t.events.at(-1).id;
    const change = (action,extra) => submit({id:t.id,last:latest,action,...extra});
    const line = node("div","","talk-by");
    line.append(anchor(t.concept,topicUrl(t.concept),"talk-topic"),
      action(moving ? "Cancelar" : "Cambiar concepto",()=>{moving=!moving;panel();}));
    rail.append(line);
    if (moving) {
      const [field,input] = conceptField(getDraft("move-"+t.id).concept || t.concept);
      const move = getDraft("move-"+t.id);
      input.oninput=()=>{move.concept=input.value;remember(move);};
      field.append(action("Guardar concepto",()=>{
        submit({id:t.id,last:latest,action:"move",concept:input.value},move);
      },"talk-change"));
      rail.append(field);
    }
    if (point) rail.append(action("Ver detalle en la imagen",()=>{
      center(point);
      frame.querySelector(".talk-point").scrollIntoView({block:"center",inline:"nearest"});
    },"talk-change"));
    const history = node("div","","talk-history");
    history.setAttribute("role","log");
    for (const e of t.events) {
      if (e.kind !== "message") {
        const label = {close:"Conversación resuelta",reopen:"Conversación reabierta",move:"Nuevo concepto — "+e.text}[e.kind];
        const change = node("small",label);
        change.append(date(e));
        history.append(change);
        continue;
      }
      const block = node("div","","talk-message "+e.author);
      const meta = node("div","","talk-by");
      meta.append(node("strong",author(e)),date(e));
      block.append(meta,node("div",e.text,"talk-body"));
      history.append(block);
    }
    const tools = node("div","","talk-by");
    tools.append(action(t.closed ? "Reabrir" : "Resolver",()=>change(t.closed ? "reopen" : "close")),
      action("Copiar enlace al hilo",()=>copy(location.href)));
    rail.append(history,tools);
    if (!t.closed) composer(t);
    const related = items.filter(other=>other !== t && key(other.concept)===key(t.concept));
    if (related.length) {
      rail.append(anchor("Más sobre "+t.concept+" →",topicUrl(t.concept),"talk-sub"));
      for (const other of related.slice(0,3)) rail.append(row(other));
    }
  }
  function panel() {
    const t = selected();
    draft = null;
    rail.replaceChildren();
    const head = node("div","","talk-by talk-head");
    head.append(anchor("Conversaciones",topicUrl(""),"talk-heading"));
    if (currentId) head.append(anchor("＋ Nueva","#"+active.id+"?nuevo"));
    rail.append(head);
    if (currentId && !t) {
      rail.append(node("div","Esta conversación no está disponible en la pieza.","talk-empty"),
        anchor("Volver al índice","#storyboard"));
      return;
    }
    if (t) {
      point = t.point;
      discussion(t);
    } else {
      point = picking ? [50,50] : getDraft(active.id).point;
      const threads = forPiece();
      if (threads.length && !params().has("nuevo")) {
        head.append(anchor("＋ Nueva","#"+active.id+"?nuevo"));
        for (const item of threads) rail.append(row(item,false));
      } else {
        composer(null);
        rail.append(node("div","Al publicar, el hilo queda en esta Mac. Codex puede leerlo y responder acá.","talk-help"));
        if (threads.length) rail.append(anchor("Volver a los hilos de la pieza","#"+active.id,"talk-sub"));
      }
      const related = items.filter(item=>item.piece!==active.id && threads.some(x=>key(x.concept)===key(item.concept)));
      if (related.length) {
        rail.append(node("strong","En otras piezas","talk-sub"));
        for (const other of related.slice(0,2)) rail.append(row(other));
      }
    }
    updatePoint();
    rail.scrollTop = 0;
    jump.textContent = t ? "Ver hilo ↓" : "Conversar ↓";
  }
  function destination(note) {
    if (!local) return null;
    const coast = note.image?.match?.(/^laminas--costa-(.*)$/)?.[1];
    const id = coast ? "storyboard--"+(coast==="pradera" ? "camino" : coast) :
      note.image ? "storyboard--estudio-"+note.image : note.id;
    return card(id);
  }
  function prepare(note,c) {
    const d = getDraft(c.id);
    if (d.text && d.text !== note.comment) {
      feedback("Hay un borrador en esa pieza. Guardalo primero.");
      return false;
    }
    d.text = note.comment;
    if ([note.x,note.y].every(Number.isFinite)) d.point = [note.x,note.y];
    if (note.box) {
      const art = c.querySelector(".sb-art").firstElementChild;
      const [w,h] = c.dataset.mode==="map" ? [736,480] : c.dataset.mode==="sprite" ?
        [224,192] : ["width","height"].map(k=>Number(art.getAttribute(k)));
      const p = storyboardZones.centerOf(note.box,w,h);
      if (p) d.point = [p.x/w*100,p.y/h*100];
    }
    remember(d);
    go(c.id+"?nuevo");
    return true;
  }
  return {local,index,open,focus,leave,destination,prepare};
}
