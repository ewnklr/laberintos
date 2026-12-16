"use strict";

// Dos recortes del manual con distancias de referencia. No hay estado de partida.
(() => {
  const maps = {
    hero: {
      image: "campo", offset: [0, 0], start: 22, example: 17, budget: 3,
      rows: ["ffffff?", "fffmff?", "fffmfx?", "rhrgrr?", "fpxfff?"],
      costs: [
        [7, 6, 7, 9, 9, 10, null],
        [5, 4, 5, null, 7, 9, null],
        [3, 2, 3, null, 5, null, null],
        [1, 0, 1, 2, 3, 4, null],
        [3, 4, null, 4, 5, 6, null],
      ],
    },
    ship: {
      image: "lectura", offset: [5, 2], start: 8, example: 24,
      rows: ["wwwwwiw", "wswwwii", "wwwwwwi", "bxbdbbx", "fffrfff"],
      costs: [
        [2, 1, 2, 3, 4, null, null],
        [1, 0, 1, 2, 3, null, null],
        [2, 1, 2, 3, 4, 5, null],
        [null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null],
      ],
    },
  };
  const directions = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
  const labels = {f:"Pradera", r:"Camino", m:"Molino", g:"Entrada del molino", x:"Roca",
    p:"Pantano", h:"Héroe", s:"Barco", w:"Agua", b:"Playa", i:"Hielo", d:"Muelle"};

  function readCell(actor, index) {
    const map = maps[actor];
    const x = index % 7, y = Math.floor(index / 7);
    const type = map.rows[y][x], cost = map.costs[y][x];
    const point = "(" + (x + map.offset[0]) + ", " + (y + map.offset[1]) + ")";
    const memory = actor === "hero" && type !== "?" && (x > 3 || y === 0);
    const target = (labels[type] ? labels[type] + " " : "") + point;
    const card = (icon, title, detail, outcome = "", arrival = index) =>
      ({icon, title, target, detail, outcome, arrival, memory});
    if (type === "?") return card("unknown", "Sin explorar", "");
    if (index === map.start) return card("eye", "Posición actual",
      actor === "hero" ? "El héroe está en el camino." : "El barco está en el agua, con un pasajero.");
    if (actor === "ship") {
      if (type === "d") return card("berth", "Amarrar en el muelle",
        "3 pasos hasta el agua (8, 4). Plaza libre. Podrías bajar después a (8, 5).", "PM navales por definir.", 17);
      if (type === "w") {
        if (cost === null) return card("block", "Sin ruta conocida", "El agua es navegable. El hielo impide navegar hasta aquí por el mapa conocido.");
        return card("ship", "Navegar", cost + (cost === 1 ? " paso" : " pasos") + " por agua. Sin amarre.", "PM navales por definir.");
      }
      if (type === "i") return card("block", "Paso bloqueado", "El barco no puede cruzar el hielo.");
      return card("block", "Sin amarre", type === "b" ? "Playa sin muelle. Podés navegar por delante." :
        "El barco necesita un muelle para arrimarse a tierra.");
    }
    if (type === "x") return card("block", "Paso bloqueado", "La roca ocupa la casilla.");
    if (type === "m" || type === "g") return card("visit", "Visitar el molino",
      "Llegar a (3, 3) cuesta 2 PM. Visitar cuesta 0 PM.", "Quedaría 1 PM.", 24);
    const delta = map.budget - cost;
    const balance = delta < 0 ? (delta === -1 ? "Falta 1 PM." : "Faltan " + (-delta) + " PM.") :
      (delta === 1 ? "Quedaría 1 PM." : "Quedarían " + delta + " PM.");
    return card("horse", "Ir a la casilla",
      (memory ? "Viaje estimado de " : "Viaje de ") + cost + " PM.", balance +
      (index === 26 ? " Podrías elegir (4, 3) por 3 PM." : ""));
  }

  function neighbor(index, key) {
    const [dx, dy] = directions[key];
    const x = index % 7 + dx, y = Math.floor(index / 7) + dy;
    return x < 0 || x >= 7 || y < 0 || y >= 5 ? index : y * 7 + x;
  }

  function stateAfter(state, event) {
    if (event.type === "unit") {
      const map = maps[event.actor];
      return {actor:event.actor, focus:map.example, fixed:null, shown:map.example};
    }
    if (event.type === "clear") return {...state, fixed:null, shown:null};
    if (event.type === "leave") return {...state, shown:state.fixed};
    if (event.type === "hover") return {...state, shown:state.fixed ?? event.index};
    if (event.type === "select") return {...state, focus:event.index, fixed:event.index, shown:event.index};
    if (event.type === "step") {
      const next = neighbor(state.focus, event.key);
      const fixed = event.keyboard && state.fixed === null ? null : next;
      return {...state, focus:next, fixed, shown:next};
    }
    return state;
  }

  function drag(start, event) {
    return start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 7;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {maps, readCell, stateAfter, neighbor, drag};
    return;
  }
  const root = document.querySelector(".inspect");
  if (!root) return;
  const el = selector => root.querySelector(selector);
  const grid = el(".inspect-cells");
  const marker = el(".inspect-cursor");
  const arrows = Array.from(root.querySelectorAll("[data-step]"));
  const actors = Array.from(root.querySelectorAll("[data-actor]"));
  let state, cells, cards, press, ignoreClick = false;
  const icon = (container, name) => container.querySelector("use").setAttribute("href", "#i-" + name);

  function render(event) {
    const next = stateAfter(state, event);
    if (state && Object.keys(next).every(k => state[k] === next[k])) return;
    state = next;
    const card = cards[state.shown];
    const pinned = state.fixed !== null;
    cells.forEach((cell, i) => {
      cell.tabIndex = i === state.focus ? 0 : -1;
      cell.setAttribute("aria-pressed", String(i === state.fixed));
      cell.classList.toggle("pointed", i === state.shown);
      cell.classList.toggle("landing", i === card?.arrival && i !== state.shown);
    });
    const status = pinned ? "Selección fija" : "Vista previa";
    el(".inspect-mode").textContent = status + (card?.memory ? " / Visto el día 2" : " / Consulta gratuita");
    icon(el(".inspect-badge"), card?.icon || "eye");
    el(".inspect-heading strong").textContent = card?.title || "Elegí otra casilla";
    el(".inspect-target").textContent = card?.target || "";
    el(".inspect-detail").textContent = card?.detail ?? "El puntero o un toque muestran la acción disponible.";
    el(".inspect-outcome").textContent = card?.outcome || "";
    for (const button of arrows) {
      button.setAttribute("aria-disabled", String(neighbor(state.focus, button.dataset.step) === state.focus));
    }
  }

  function loadChart(actor) {
    const map = maps[actor];
    press = null;
    ignoreClick = false;
    marker.hidden = true;
    actors.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.actor === actor)));
    el(".inspect-paper img").src = "web/" + map.image + ".svg";
    el(".inspect-rider").style.display = actor === "hero" ? "" : "none";
    el(".inspect-balance").textContent = actor === "hero" ? "Día 3 / 3 PM disponibles" : "PM navales por definir";
    cards = Array.from({length:35}, (_,i) => readCell(actor, i));
    cells = cards.map((card, i) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.dataset.cell = i;
      cell.setAttribute("aria-label", [card.target, card.title, card.memory ? "Estimación del día 2" : "",
        card.detail, card.outcome].filter(Boolean).join(". ").replaceAll("..", "."));
      return cell;
    });
    grid.replaceChildren(...cells);
    state = null;
    render({type:"unit",actor});
  }

  const id = e => Number(e.target.dataset.cell);
  function leave() {
    marker.hidden = true;
    render({type:"leave"});
  }
  grid.addEventListener("pointerdown", e => {
    press = {x:e.clientX, y:e.clientY, id:e.pointerId};
    ignoreClick = !e.isPrimary;
    marker.hidden = true;
  });
  grid.addEventListener("pointermove", e => {
    if (press) {
      if (drag(press, e)) ignoreClick = true;
      return;
    }
    if (e.pointerType !== "mouse" || e.buttons || !cards[id(e)]) return;
    const i = id(e);
    render({type:"hover", index:i});
    const rect = grid.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    marker.style.left = (x + (x > rect.width - 42 ? -34 : 13)) + "px";
    marker.style.top = (y + (y < 30 ? 16 : -28)) + "px";
    marker.hidden = false;
    icon(marker, cards[i].icon);
    marker.classList.toggle("remembered", cards[i].memory);
  });
  grid.addEventListener("pointerleave", () => {
    if (press) ignoreClick = true;
    leave();
  });
  grid.addEventListener("pointercancel", () => {
    ignoreClick = true;
    press = null;
    leave();
  });
  window.addEventListener("pointerup", e => {
    if (press && drag(press, e)) ignoreClick = true;
    press = null;
  });
  grid.addEventListener("focusin", e => {
    if (!press && cards[id(e)]) render({type:"hover", index:id(e)});
  });
  grid.addEventListener("click", e => {
    if ((ignoreClick && e.detail !== 0) || !cards[id(e)]) return;
    marker.hidden = true;
    render({type:"select", index:id(e)});
  });
  for (const button of actors) button.onclick = () => loadChart(button.dataset.actor);
  function move(key, focus) {
    marker.hidden = true;
    if (neighbor(state.focus, key) === state.focus) return;
    render({type:"step", key, keyboard:focus});
    if (focus) cells[state.focus].focus({preventScroll:true});
  }
  grid.addEventListener("keydown", e => {
    if (!directions[e.key]) return;
    e.preventDefault();
    move(e.key, true);
  });
  for (const button of arrows) button.onclick = () => move(button.dataset.step, false);
  function clear() {
    if (press) ignoreClick = true;
    marker.hidden = true;
    render({type:"clear"});
  }
  el(".inspect-close").onclick = clear;
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !root.closest("[hidden]") && !document.querySelector("dialog[open]")) clear();
  });
  window.addEventListener("hashchange", () => {
    if (root.closest("[hidden]")) clear();
  });
  loadChart("hero");
})();
