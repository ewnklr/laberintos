"use strict";

// El índice y el cuaderno de Notas pertenecen al mismo documento del atlas.
function createStoryboard() {
  const {point,rect,valid,move,describe} = storyboardZones;
  const cards = all(".sb-card");
  const filters = all(".sb-filters a");
  const frame = $("#sb-frame"), port = $("#sb-port"), review = $("#sb-review");
  const add = $("#sb-add"), cursor = $("#sb-cursor"), selection = $("#sb-selection");
  const help = $("#sb-help"), marks = $("#sb-marks");
  const groups = all("#sb-index section");
  const category = card => card.closest("section").dataset.category;
  const title = card => card.querySelector(".sb-caption strong").textContent;
  const piece = id => cards.find(card => card.id === id);
  const filterId = group => group ? "storyboard--"+group : "storyboard";
  const label = group => filters.find(f => f.hash === "#"+filterId(group)).textContent;
  const boardNotes = card => notes.filter(n => n.id === card.id && n.box);
  const previous = $("#sb-prev"), next = $("#sb-next");
  const size = $("#sb-size");
  let active, origin, chosen, currentGroup = "", width, height, drawing = false;
  let start, pos, press, changing, pending, lastWidth;
  let focusPoint;

  function center(pt) {
    focusPoint = pt || {x:width/2,y:height/2};
    port.scrollLeft = focusPoint.x * frame.offsetWidth/width - port.clientWidth/2;
    port.scrollTop = focusPoint.y * frame.offsetHeight/height - port.clientHeight/2;
  }
  new ResizeObserver(() => {
    if (!active || !port.clientWidth || lastWidth === port.clientWidth) return;
    lastWidth = port.clientWidth;
    center(focusPoint);
  }).observe(port);
  port.addEventListener("scroll", () => {
    if (!active || !focusPoint || drawing || active.dataset.mode !== "map") return;
    const percent = focusAfterScroll(focusPoint.x*100/width,width,lastWidth,port.clientWidth,port.scrollLeft);
    focusPoint.x = percent*width/100;
  });
  function setFilter(group) {
    for (const f of filters) {
      if (f.hash === "#" + filterId(group)) f.setAttribute("aria-current","page");
      else f.removeAttribute("aria-current");
    }
  }
  function showIndex(anchor) {
    currentGroup = filters.find(f => f === anchor)?.id.split("--")[1] || "";
    setFilter(currentGroup);
    for (const g of groups) g.hidden = !!currentGroup && g.dataset.category !== currentGroup;
    const count = cards.filter(card => !card.closest("section").hidden).length;
    $("#sb-total").textContent = count + " piezas";
    const back = active && (!currentGroup || category(active) === currentGroup) ? active : null;
    active = null;
    review.hidden = true;
    $("#sb-index").hidden = false;
    const target = storyboardZones.indexTarget(anchor,back);
    if (target) {
      if (target !== back) target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:target === back ? "center" : "start"});
    } else window.scrollTo(0,0);
  }
  function open(anchor) {
    cancel();
    if (!anchor?.matches(".sb-card")) return showIndex(anchor);
    const group = category(anchor);
    const sequence = cards.filter(c => category(c) === group);
    const i = sequence.indexOf(anchor);
    const continuous = active && group === "escenas" && category(active) === group;
    const left = port.scrollLeft, top = port.scrollTop;
    if (!active || category(active) !== group) origin = currentGroup === group ? group : "";
    active = anchor;
    chosen = null;
    setFilter(group);
    $("#sb-back").href = "#" + filterId(origin);
    $("#sb-index").hidden = true;
    review.hidden = false;
    $("#sb-position").textContent = label(group) + " / " + (i+1) + " de " + sequence.length;
    $("#sb-total").textContent = anchor.querySelector(".sb-caption span").textContent;
    $("#sb-detail").textContent = anchor.dataset.detail;
    $(".sb-title").textContent = title(anchor);
    $("#sb-reference").href = "#" + anchor.dataset.ref;
    document.title = title(anchor) + " | Storyboard | Laberintos";
    for (const [link,target] of [[previous,sequence[i-1]],[next,sequence[i+1]]]) {
      if (target) link.href = target.hash;
      else link.removeAttribute("href");
      link.setAttribute("aria-disabled", String(!target));
    }
    const art = anchor.querySelector(".sb-art").cloneNode(true);
    const mode = anchor.dataset.mode;
    const source = art.firstElementChild;
    if (source.tagName === "IMG") source.loading = "eager";
    width = mode === "map" ? 736 : mode === "sprite" ? 224 : Number(source.getAttribute("width"));
    height = mode === "map" ? 480 : mode === "sprite" ? 192 : Number(source.getAttribute("height"));
    frame.style.setProperty("--w",width+"px");
    frame.style.setProperty("--ratio",width+"/"+height);
    frame.classList.toggle("fit",mode === "study");
    frame.querySelector(".sb-art")?.remove();
    frame.prepend(art);
    size.textContent = mode === "study" ? "Estudio visual" : "Escala 1:1";
    $("#sb-center").hidden = mode !== "map";
    frame.setAttribute("aria-label", title(active) + ". " + active.dataset.detail);
    refresh();
    center();
    if (continuous) {
      focusPoint = {x:left+port.clientWidth/2,y:top+port.clientHeight/2};
      port.scrollTo(left,top);
    }
    $(".sb-title").focus({preventScroll:true});
    window.scrollTo(0,0);
    if (pending?.id === active.id) showNote(pending);
    pending = null;
  }
  function reveal(note) {
    pending = note;
    go(note.id);
  }
  function boxStyle(el,box) {
    el.style.left = box.x/width*100+"%";
    el.style.top = box.y/height*100+"%";
    el.style.width = box.w/width*100+"%";
    el.style.height = box.h/height*100+"%";
  }
  function showNote(n, fromMap = false) {
    cancel();
    chosen = n;
    if (valid(n.box,width,height)) {
      const {x,y,w,h} = n.box;
      center({x:x+w/2,y:y+h/2});
    }
    const i = boardNotes(active).indexOf(n);
    const row = $("#sb-list").children[i];
    for (const it of all("#sb-list .sb-note, #sb-marks button")) {
      it.classList.toggle("picked", Number(it.dataset.index) === i);
    }
    if (fromMap) {
      row.querySelector("button").focus({preventScroll:true});
      row.scrollIntoView({block:"nearest"});
    } else port.scrollIntoView({block:"nearest"});
  }
  function refresh() {
    for (const card of cards) {
      const count = boardNotes(card).length;
      const el = card.querySelector(".sb-count");
      el.hidden = !count;
      el.textContent = count + (count === 1 ? " nota" : " notas");
    }
    if (!active) return;
    const list = $("#sb-list"), entries = boardNotes(active);
    marks.replaceChildren();
    list.replaceChildren();
    $("#sb-number").textContent = entries.length;
    if (!entries.length) {
      const empty = dom("div","Marcá una zona del dibujo para dejar el primer comentario.");
      empty.className = "sb-empty";
      list.append(empty);
    }
    entries.forEach((n,i) => {
      const row = dom("div","");
      row.className = "sb-note";
      row.dataset.index = i;
      const number = String(i+1);
      if (valid(n.box,width,height)) {
        const mark = dom("button","");
        boxStyle(mark,n.box);
        mark.dataset.index = i;
        mark.setAttribute("aria-label","Comentario "+number+". "+n.comment);
        mark.title = n.comment;
        const badge = dom("span",number);
        if (n.box.x < width*0.1) badge.style.left = "0";
        if (n.box.y < height*0.1) badge.style.top = "0";
        if (n.box.x > width*0.8) badge.style.left = "calc(100% - 24px)";
        if (n.box.y > height*0.8) badge.style.top = "calc(100% - 24px)";
        mark.append(badge);
        mark.onclick = () => showNote(n,true);
        mark.classList.toggle("picked",n === chosen);
        marks.append(mark);
      }
      const link = dom("button","");
      link.className = "sb-quote";
      link.append(dom("b",number),dom("span",n.comment));
      link.onclick = () => showNote(n);
      const actions = dom("div","");
      const change = dom("button","Editar");
      change.onclick = () => {showNote(n);edit(n,n);};
      const redraw = dom("button","Redibujar");
      redraw.onclick = () => {showNote(n);begin(n);};
      const remove = dom("button","Eliminar");
      remove.onclick = () => {
        if (remove.textContent !== "Confirmar") {
          remove.textContent = "Confirmar";
          return;
        }
        cancel();
        notes = notes.filter(item => item !== n);
        persist();
      };
      actions.append(change,redraw,remove);
      row.append(link,actions);
      row.classList.toggle("picked",n === chosen);
      list.append(row);
    });
  }
  function paint() {
    cursor.style.left = pos.x/width*100+"%";
    cursor.style.top = pos.y/height*100+"%";
    const box = start && rect(start,pos);
    selection.hidden = !box;
    if (box) boxStyle(selection,box);
    help.textContent = start ? "Fijá la otra esquina. " + (box ? describe(box) : "") :
      "Arrastrá o tocá dos esquinas. Teclado con flechas y Enter. Escape cancela.";
  }
  function cancel() {
    drawing = false;
    start = press = changing = null;
    cursor.hidden = selection.hidden = true;
    frame.classList.remove("drawing");
    frame.tabIndex = -1;
    marks.inert = false;
    add.setAttribute("aria-pressed","false");
    add.querySelector("span").textContent = "Marcar zona";
    help.textContent = "";
  }
  function begin(note = null) {
    const r = frame.getBoundingClientRect(), p = port.getBoundingClientRect();
    pos = point((p.left+port.clientWidth/2-r.left)*width/r.width,
                (p.top+port.clientHeight/2-r.top)*height/r.height,width,height);
    changing = note;
    drawing = true;
    frame.classList.add("drawing");
    marks.inert = true;
    cursor.hidden = false;
    add.setAttribute("aria-pressed","true");
    add.querySelector("span").textContent = "Cancelar";
    paint();
    frame.tabIndex = 0;
    frame.focus({preventScroll:true});
    $(".sb-tools").scrollIntoView({block:"start"});
  }
  function finish() {
    const box = rect(start,pos);
    if (!box) {
      paint();
      help.textContent = "Elegí una esquina distinta, con ancho y alto.";
      return;
    }
    const previousNote = changing;
    cancel();
    boxStyle(selection,box);
    selection.hidden = false;
    edit({id:active.id,label:"Storyboard / " + title(active),box,quote:describe(box),
          link:location.protocol === "file:" ? active.hash : location.origin+location.pathname+active.hash},previousNote);
  }
  $("#editor").addEventListener("close", () => { selection.hidden = true; });
  function locate(e) {
    const r = frame.getBoundingClientRect();
    return point((e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height,width,height);
  }
  frame.onpointerdown = e => {
    if (!drawing || !e.isPrimary || e.button !== 0 || press) return;
    press = {id:e.pointerId,x:e.clientX,y:e.clientY,first:!start};
    frame.setPointerCapture(e.pointerId);
    pos = locate(e);
    if (!start) start = pos;
    paint();
  };
  frame.onpointermove = e => {
    if (!drawing || !e.isPrimary || (press && press.id !== e.pointerId)) return;
    pos = locate(e);
    paint();
  };
  frame.onpointercancel = e => {
    if (press?.id !== e.pointerId) return;
    if (press.first) start = null;
    press = null;
    if (drawing) paint();
  };
  frame.onpointerup = e => {
    if (!drawing || press?.id !== e.pointerId) return;
    const firstTap = press.first && Math.hypot(e.clientX-press.x,e.clientY-press.y) < 4;
    press = null;
    pos = locate(e);
    if (!firstTap) finish();
    else paint();
  };
  frame.onkeydown = e => {
    if (!drawing) return;
    const nextPoint = move(pos,e.key,e.shiftKey ? 16 : 1,width,height);
    if (e.key === "Escape") {
      cancel();
      add.focus({preventScroll:true});
    } else if (e.key === "Enter" || e.key === " ") {
      if (!start) {start = pos;paint();}
      else finish();
    } else if (nextPoint) {
      pos = nextPoint;
      paint();
      cursor.scrollIntoView({block:"nearest",inline:"nearest"});
    } else return;
    e.preventDefault();
  };
  add.onclick = () => drawing ? cancel() : begin();
  $("#sb-center").onclick = () => center();
  $("#sb-link").onclick = () => copy(location.href);
  $("#sb-export").onclick = () => $("#notes").click();
  return {open,refresh,reveal,cancel,has:id => !!piece(id),saved:n => {
    if (active && n.id === active.id) chosen = n;
  }};
}
