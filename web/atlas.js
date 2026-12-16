"use strict";
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const byId = id => document.getElementById(id);
const dom = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
const normalize = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const pages = all("main article");
const nav = $("nav");
const pageLinks = all("nav a");
const noteKey = "laberintos.atlas.revision.v1";
let current, selection, draft, imageKey, toastTimer, notes = [];

function feedback(message) {
  clearTimeout(toastTimer);
  const t = $("#toast");
  (all("dialog[open]").pop() || document.body).append(t);
  t.textContent = message;
  t.hidden = false;
  toastTimer = setTimeout(() => { t.hidden = true; }, 2700);
}
function sidebar(open) {
  nav.classList.toggle("open", open);
  $("#shade").hidden = !open;
  $("#menu").setAttribute("aria-expanded", String(open));
}
$("#menu").onclick = () => sidebar(!nav.classList.contains("open"));
$("#shade").onclick = () => sidebar(false);
nav.onclick = () => sidebar(false);
all("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
all("dialog").forEach(d => d.addEventListener("click", e => {
  if (e.target === d && !d.matches("#editor")) {
    const r = d.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }
}));

// Una URL numérica guardada antes de reordenar estas filas debe llegar al título.
// Las filas actuales tienen su propia versión para que no hereden esos enlaces.
const revisedSections = new Set([
  "rutas--conexiones-de-la-costa",
  "propiedades--propiedades-del-terreno",
  "propiedades--que-se-declara-en-el-mapa",
  "propiedades--permisos-por-accion",
  "propiedades--de-la-navegacion-al-desembarco",
  "propiedades--casos-de-acceso",
  "arte--lectura-de-la-costa",
  "glosario--relieve-agua-y-escenarios",
  "glosario--propiedades-y-acceso-costero",
  "inventario--relaciones-de-la-ontologia",
  "inventario--piezas-de-acceso-costero",
  "casos--validacion-del-litoral",
]);
const rowSuffix = /--(?:v\d+-)?\d+$/;
const index = [];
for (const page of pages.slice(1)) {
  const title = page.querySelector("h1").textContent;
  let section = page.id, offset = 0;
  for (const node of page.querySelectorAll("h1,h2,h3,p,li,tr,figcaption")) {
    if (node.matches("h1,h2,h3")) {
      section = node.id;
      offset = 0;
    } else node.id = section + (revisedSections.has(section) ? "--v2-" : "--") + (++offset);
    const text = (node.matches("tr") ? Array.from(node.cells, c => c.textContent).join(" / ") : node.textContent).trim().replace(/\s+/g, " ");
    index.push({title, heading: node.matches("h1"), id: node.id, text, search: normalize(text)});
  }
}

// Los enlaces anteriores a la regla por casilla llevan a la sección que sustituyó la ficha.
const renamedSections = new Map([
  ["propiedades--una-casilla-con-dos-costas", "propiedades--el-muelle-y-su-entorno"],
  ["propiedades--ficha-de-un-margen", "propiedades--ficha-de-la-casilla-costera"],
  ["vision--observacion-de-un-margen", "vision--descubrimiento-del-muelle"],
  ["generacion--reserva-de-margenes", "generacion--reserva-de-muelles"],
]);
function resolveAnchor(id) {
  const section = id.replace(rowSuffix, "");
  return byId(id) || byId(renamedSections.get(section) || section);
}

function renderPage() {
  const anchor = resolveAnchor(location.hash.slice(1));
  current = anchor?.closest("article") || byId("inicio");
  const chapter = !!current.dataset.group;
  pages.forEach(p => p.hidden = p !== current);
  document.body.classList.toggle("reading", chapter);
  document.title = current.querySelector("h1").textContent + " | Laberintos";
  for(const a of pageLinks) {
    if(a.hash === "#" + current.id) {
      a.setAttribute("aria-current","page");
      const y = a.getBoundingClientRect().top;
      if(y<70 || y>innerHeight-45) nav.scrollTop += y - innerHeight/2;
    } else a.removeAttribute("aria-current");
  }
  const aside = $("#contents");
  aside.hidden = !chapter;
  aside.replaceChildren(dom("h2","En este capítulo"));
  for(const h of current.querySelectorAll("h2[id]")) {
    const a = dom("a", h.textContent);
    a.href = "#" + h.id;
    aside.append(a);
  }
  const link = dom("button", "Copiar enlace");
  link.onclick = () => copy(location.href);
  const comment = dom("button","Comentar capítulo");
  comment.onclick = () => edit({id:current.id, quote:current.querySelector("h1").textContent});
  aside.append(link, comment);
  document.querySelector(".chapter-tools")?.remove();
  if (chapter) {
    const tools = dom("div","");
    tools.className = "chapter-tools";
    for (const b of [link, comment]) {
      const clone = b.cloneNode(true);
      clone.onclick = b.onclick;
      tools.append(clone);
    }
    current.querySelector("h1").before(tools);
  }
  const n = pages.indexOf(current);
  $("footer").hidden = n === 0;
  for(const [selector, target, prev] of [["#prev",pages[n-1],true],["#next",pages[n+1],false]]) {
    const a = $(selector);
    a.hidden = !target;
    if(target) {
      a.href = "#" + target.id;
      a.textContent = (prev ? "← " : "") + target.querySelector("h1").textContent + (prev ? "" : " →");
    }
  }
  $("#quote").hidden = true;
  if (anchor && anchor !== current && current.contains(anchor) && !anchor.matches("h1")) {
    anchor.scrollIntoView({block:"start"});
    if (!anchor.matches("h1,h2,h3")) {
      anchor.classList.add("spot");
      setTimeout(() => anchor.classList.remove("spot"), 2600);
    }
  } else window.scrollTo(0,0);
}
function go(id) {
  if(location.hash === "#" + id) renderPage();
  else location.hash = id;
}
window.addEventListener("hashchange", renderPage);
window.addEventListener("resize", () => { if(innerWidth>790) sidebar(false); });
window.addEventListener("keydown", e => {
  if(e.key === "Escape" && nav.classList.contains("open")) {
    sidebar(false);
    $("#menu").focus();
  }
  if($("dialog[open]")) return;
  if(e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key === "k")) {
    e.preventDefault();
    $("#search").click();
  }
});
function search() {
  const results = $("#results");
  results.replaceChildren();
  const terms = normalize($("#query").value.trim()).split(/\s+/);
  let count = 0;
  for(const row of index) {
    if (terms[0] ? !terms.every(t => row.search.includes(t)) : !row.heading) continue;
    const a = dom("a", row.title);
    a.href = "#" + row.id;
    const from = Math.max(0,row.search.indexOf(terms[0])-55);
    if(row.text !== row.title) a.append(dom("span",(from ? "…":"") + row.text.slice(from,from+180) + (row.text.length>from+180 ? "…" : "")));
    a.onclick = event => {
      event.preventDefault();
      $("#find").close();
      go(row.id);
    };
    results.append(a);
    if (++count === 50) break;
  }
  if (!count) results.append(dom("p","Sin coincidencias. Probá con otra palabra."));
}
$("#search").onclick = () => {
  sidebar(false);
  $("#find").showModal();
  $("#query").value = "";
  search();
  $("#query").focus();
};
$("#query").oninput = search;
$("#query").onkeydown = e => {
  if(e.key === "Enter") $("#results a")?.click();
};

function refreshNotes() {
  $("#notes b").textContent = notes.length;
  $("#entries").replaceChildren();
  if(!notes.length) $("#entries").append(dom("p","Seleccioná texto de un capítulo o usá Marcar punto en una lámina ampliada."));
  $("#copy").disabled = $("#download").disabled = !notes.length;
  for(const n of notes) {
    const row = dom("div","");
    row.className = "review";
    row.append(dom("small", n.label + " / " + n.quote), dom("p", n.comment));
    const show = dom("button","Ver referencia");
    show.onclick = () => {
      $("#notebook").close();
      if(n.image) openImage(n.image);
      else {
        const target = resolveAnchor(n.id);
        // Una fila reescrita puede conservar número y tratar otro caso.
        const changed = target && rowSuffix.test(n.id) && !target.textContent.includes(n.quote);
        const section = changed && resolveAnchor(n.id.replace(rowSuffix, ""));
        go(section?.id || target?.id || n.id);
      }
    };
    const remove = dom("button","Eliminar");
    remove.onclick = () => {
      if (remove.textContent === "Confirmar eliminación") {
        notes = notes.filter(x => x !== n);
        persist();
      } else remove.textContent = "Confirmar eliminación";
    };
    row.append(show,remove);
    $("#entries").append(row);
  }
  drawMarkers();
}
function persist() {
  refreshNotes();
  try {
    localStorage.setItem(noteKey, JSON.stringify(notes));
    feedback("Notas actualizadas");
  } catch {
    feedback("Sin almacenamiento. Descargá las notas antes de salir.");
  }
}
function edit(value) {
  draft = {...value,label:value.image ? $("#imageName").textContent : current.querySelector("h1").textContent};
  $("#context").textContent = value.quote;
  $("#entry textarea").value = "";
  $("#editor").showModal();
  $("#entry textarea").focus();
}
$("#entry").onsubmit = event => {
  event.preventDefault();
  const comment = $("#entry textarea").value.trim();
  if(!comment) return;
  notes.push({...draft,comment});
  $("#editor").close();
  window.getSelection().removeAllRanges();
  persist();
};
$("#notes").onclick = () => {sidebar(false);$("#notebook").showModal();};
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    feedback("Copiado al portapapeles");
  } catch {
    const field = dom("textarea",text);
    field.readOnly = true;
    ($("dialog[open]") || document.body).append(field);
    field.select();
    if(document.execCommand("copy")) {field.remove();feedback("Copiado al portapapeles");}
    else feedback("Seleccioná y copiá el texto");
  }
}
$("#copy").onclick = () => copy(notes.map((n,i) => (i+1)+". "+n.label+" / "+n.id+"\n"+n.quote+"\n"+n.comment).join("\n\n"));
$("#download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:"application/json"}));
  a.download="notas-atlas.json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
document.addEventListener("selectionchange", () => {
  const s = window.getSelection();
  const b = $("#quote");
  b.hidden = true;
  if(!s.rangeCount || !current?.dataset.group || s.isCollapsed || $("dialog[open]")) return;
  const range = s.getRangeAt(0);
  if(!current.contains(range.commonAncestorContainer)) return;
  const text = s.toString().trim();
  if(!text) return;
  const start = range.startContainer;
  const block = (start.nodeType === 1 ? start : start.parentElement).closest("[id]");
  selection = {id:block?.id || current.id,quote:text.slice(0,1500)};
  const rect = range.getBoundingClientRect();
  b.hidden = false;
  b.style.left = Math.min(innerWidth-b.offsetWidth-12,Math.max(12,rect.left)) + "px";
  b.style.top = Math.max(6, Math.min(innerHeight-50, rect.top > 118 ? rect.top-52 : rect.bottom+8)) + "px";
});
$("#quote").onpointerdown = e => e.preventDefault();
$("#quote").onclick = () => {
  $("#quote").hidden = true;
  edit(selection);
};
window.addEventListener("scroll",()=>$("#quote").hidden=true);

const cursor = dom("span", "+");
cursor.className = "aim-marker";
cursor.hidden = true;
$("#frame").append(cursor);
let point;
function placeCursor() {
  cursor.style.left = point.x + "%";
  cursor.style.top = point.y + "%";
}
function aim(on) {
  $("#frame").classList.toggle("aim",on);
  $("#pin").setAttribute("aria-pressed",String(on));
  $("#instruction").textContent = on ? "Señalá un punto o usá las flechas y Enter. Mayús permite pasos más largos." : "Usá Marcar punto para señalar un detalle de la lámina.";
  cursor.hidden = !on;
  if(on) {
    const frame = $("#frame").getBoundingClientRect();
    const stage = $(".stage").getBoundingClientRect();
    point = {x:50, y:50};
    if (frame.width && frame.height) {
      point.x = Math.round((stage.left + stage.width/2 - frame.left)/frame.width*100);
      point.y = Math.round((stage.top + stage.height/2 - frame.top)/frame.height*100);
    }
    placeCursor();
    $("#large").tabIndex = 0;
    $("#large").focus({preventScroll:true});
  } else $("#large").tabIndex = -1;
}
function drawMarkers() {
  all("#frame .marker").forEach(b => b.remove());
  notes.forEach((n,i) => {
    if(!imageKey || n.image !== imageKey) return;
    const b = dom("button",i+1);
    b.className = "marker";
    b.style.left = n.x + "%";
    b.style.top = n.y + "%";
    b.title = n.comment;
    b.onclick = () => $("#instruction").textContent = n.comment;
    $("#frame").append(b);
  });
}
function openImage(key) {
  const picture = all(".gallery button").find(b => b.dataset.image === key);
  if(!picture) return;
  imageKey = key;
  $("#large").src = picture.querySelector("img").src;
  $(".stage").scrollTo(0,0);
  $("#imageName").textContent = $("#large").alt = picture.querySelector("img").alt;
  $("#frame").parentElement.classList.remove("big");
  $("#scale").textContent = "Ampliar";
  aim(false);
  drawMarkers();
  if(!$("#zoom").open) $("#zoom").showModal();
}
all("[data-image]").forEach(b => b.onclick = () => openImage(b.dataset.image));
$("#scale").onclick = () => {
  const large = $(".stage").classList.toggle("big");
  $("#scale").textContent = large ? "Ajustar" : "Ampliar";
};
$("#pin").onclick = () => aim(!$("#frame").classList.contains("aim"));
$("#large").onkeydown = e => {
  if(cursor.hidden) return;
  if(e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    commentAt(point.x,point.y);
    return;
  }
  const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta) return;
  e.preventDefault();
  const step = e.shiftKey ? 5 : 1;
  point.x = Math.max(0,Math.min(100,point.x + step*delta[0]));
  point.y = Math.max(0,Math.min(100,point.y + step*delta[1]));
  placeCursor();
  cursor.scrollIntoView({block:"nearest",inline:"nearest"});
  $("#instruction").textContent = "Punto " + point.x + " % horizontal, " + point.y + " % vertical. Enter para comentar.";
};
$("#large").onclick = e => {
  if(!$("#frame").classList.contains("aim")) return;
  const rect = e.target.getBoundingClientRect();
  const x = +((e.clientX-rect.left)/rect.width*100).toFixed(1);
  const y = +((e.clientY-rect.top)/rect.height*100).toFixed(1);
  commentAt(x,y);
};
function commentAt(x,y) {
  aim(false);
  edit({id:"arte/"+imageKey+".png",image:imageKey,x,y,quote:"Punto "+x+" % horizontal, "+y+" % vertical"});
};
try {
  const saved = JSON.parse(localStorage.getItem(noteKey));
  if(Array.isArray(saved)) notes = saved.filter(n=>n && typeof n.comment === "string" && typeof n.id === "string");
} catch { feedback("No se pudieron recuperar las notas guardadas."); }
refreshNotes();
renderPage();
