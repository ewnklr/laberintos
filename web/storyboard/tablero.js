"use strict";

// La imagen queda libre para las herramientas de revisión del navegador.
function createStoryboard() {
  const cards = all(".sb-card");
  const filters = all(".sb-filters a");
  const frame = $("#sb-frame"), port = $("#sb-port"), review = $("#sb-review");
  const groups = all("#sb-index section");
  const category = card => card.closest("section").dataset.category;
  const title = card => card.querySelector(".sb-caption strong").textContent;
  const piece = id => cards.find(card => card.id === id);
  const filterId = group => group ? "storyboard--"+group : "storyboard";
  const label = group => filters.find(f => f.hash === "#"+filterId(group)).textContent;
  const previous = $("#sb-prev"), next = $("#sb-next");
  const size = $("#sb-size");
  let active, origin, currentGroup = "", width, height, pending, lastWidth;
  let focusPoint;
  const desk = typeof createDesk === "function" && $("#canvas") &&
    location.protocol === "http:" && ["localhost","127.0.0.1"].includes(location.hostname)
    ? createDesk(cards,title) : null;

  function center(pt) {
    focusPoint = pt || {x:width/2,y:height/2};
    port.scrollLeft = focusPoint.x * frame.offsetWidth/width - port.clientWidth/2;
    port.scrollTop = focusPoint.y * frame.offsetHeight/height - port.clientHeight/2;
  }
  new ResizeObserver(() => {
    if (!active || !port.clientWidth || lastWidth === port.clientWidth) return;
    lastWidth = port.clientWidth;
    $("#sb-center").hidden = active.dataset.mode !== "map" || lastWidth >= width;
    center(focusPoint);
  }).observe(port);
  port.addEventListener("scroll", () => {
    if (!active || !focusPoint || active.dataset.mode !== "map") return;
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
    if (desk) {
      desk.open(anchor,pending);
      pending = null;
      return;
    }
    if (!anchor?.matches(".sb-card")) return showIndex(anchor);
    const group = category(anchor);
    const sequence = cards.filter(c => category(c) === group);
    const i = sequence.indexOf(anchor);
    const continuous = active && (active === anchor || group === "escenas" && category(active) === group);
    const left = port.scrollLeft, top = port.scrollTop;
    if (!active || category(active) !== group) origin = currentGroup === group ? group : "";
    active = anchor;
    setFilter(group);
    $("#sb-back").href = "#" + filterId(origin);
    $("#sb-index").hidden = true;
    review.hidden = false;
    $("#sb-position").textContent = label(group) + " / " + (i+1) + " de " + sequence.length;
    $("#sb-total").textContent = anchor.querySelector(".sb-caption span").textContent;
    $("#sb-detail").textContent = anchor.dataset.detail;
    $(".sb-title").textContent = title(anchor);
    $("#sb-reference").href = "#" + anchor.dataset.ref;
    const compare = $("#sb-compare");
    const other = anchor.dataset.original || cards.find(c=>c.dataset.original===anchor.id)?.id;
    compare.hidden = !other;
    if (other) {
      compare.href = "#" + other;
      compare.textContent = anchor.dataset.original ? "Ver original" : "Ver variante";
    }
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
    frame.replaceChildren(art);
    review.dataset.mode = mode;
    size.textContent = mode === "study" ? "Estudio visual" : "Escala 1:1";
    $("#sb-center").hidden = mode !== "map" || port.clientWidth >= width;
    frame.setAttribute("aria-label", title(active) + ". " + active.dataset.detail);
    center();
    if (continuous) {
      focusPoint = {x:left+port.clientWidth/2,y:top+port.clientHeight/2};
      port.scrollTo(left,top);
    }
    $(".sb-title").focus({preventScroll:true});
    window.scrollTo(0,0);
    if (pending?.id === active.id) {
      // Las referencias del cuaderno anterior sólo cambian el encuadre.
      center(storyboardZones.centerOf(pending.box,width,height));
      port.scrollIntoView({block:"nearest"});
    }
    pending = null;
  }
  function reveal(note) {
    pending = note;
    go(note.id);
  }
  $("#sb-center").onclick = () => center();
  $("#sb-link").onclick = () => copy(location.href.split("#")[0]+"#"+active.id);
  return {open,reveal,desk,has:id => !!piece(id)};
}
