"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {maps, readCell, stateAfter, neighbor, drag} = require("../web/consulta.js");

test("las distancias de ambos recortes cumplen las reglas del atlas", () => {
  for (const [actor, map] of Object.entries(maps)) {
    const tiles = map.rows.join("");
    assert.equal(tiles.length, 35);
    assert.equal(tiles[map.start], actor === "hero" ? "h" : "s");
    const cost = actor === "hero" ? {f:2, g:1, h:1, r:1, p:4} : {w:1, s:1};
    // Cada celda alcanzable debe tener un predecesor de coste mínimo.
    const distances = map.costs.flat().map(n => n ?? Infinity);
    const at = (x,y) => x >= 0 && y >= 0 && x < 7 && y < 5 ? y*7+x : -1;
    for (const [i,d] of distances.entries()) {
      if (i === map.start) { assert.equal(d,0); continue; }
      if (!cost[tiles[i]]) { assert.equal(d,Infinity); continue; }
      let best = Infinity;
      const x = i%7, y = Math.floor(i/7);
      for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) {
        const from = at(x+dx,y+dy);
        if (i === from || from < 0) continue;
        const diagonal = dx !== 0 && dy !== 0;
        if (diagonal && (actor === "ship" || !cost[tiles[at(x+dx,y)]] || !cost[tiles[at(x,y+dy)]])) continue;
        best = Math.min(best, distances[from] + cost[tiles[i]] + Number(diagonal));
      }
      assert.equal(d,best, actor + " " + i);
    }
  }
});

test("visita, coste de viaje, desembarco y navegación tienen señales distintas", () => {
  const gate = readCell("hero", 17);
  assert.equal(gate.icon,"visit");
  assert.equal(gate.arrival,24);
  assert.equal(maps.hero.costs.flat()[gate.arrival],2);
  assert.match(gate.detail,/2 PM.*0 PM/);
  assert.match(gate.outcome,/1 PM/);
  assert.equal(readCell("hero",24).title,gate.title);
  assert.equal(readCell("hero",23).icon,"horse");
  assert.equal(readCell("hero",30).icon,"block");
  const dock = readCell("ship",24);
  const sea = readCell("ship",dock.arrival);
  assert.equal(dock.icon,"berth");
  assert.equal(sea.icon,"ship");
  assert.match(sea.detail,/3 pasos.*Sin amarre/);
  assert.match(dock.detail,/3 pasos.*bajar después/);
  assert.equal(readCell("ship",23).title,"Sin amarre");
  assert.equal(readCell("ship",5).icon,"block");
  assert.equal(readCell("ship",6).title,"Sin ruta conocida");
  assert.match(readCell("ship",6).detail,/hielo.*navegar/);
  for (let i=0; i<35; i++) {
    const {detail,outcome} = readCell("ship",i);
    assert.doesNotMatch(detail+outcome,/\d+ PM/);
  }
});

test("la cobertura nunca filtra tipos ni precios y la memoria se distingue de la visión", () => {
  for (let i=0; i<35; i++) {
    const x = i%7, y = Math.floor(i/7);
    const info = readCell("hero",i);
    if (x===6) {
      assert.deepEqual(info, {target:"(6, "+y+")", title:"Sin explorar", icon:"unknown",
        detail:"",outcome:"",memory:false,arrival:i});
    } else assert.equal(info.memory,Math.max(Math.abs(x-1),Math.abs(y-3))>2);
  }
  assert.match(readCell("hero",26).detail,/estimado de 4 PM/);
  assert.match(readCell("hero",26).outcome,/Falta 1 PM.*\(4, 3\) por 3 PM/);
  assert.match(readCell("hero",25).outcome,/0 PM/);
});

test("consultar, fijar, comparar y cancelar no alteran el saldo ni los recortes", () => {
  const before = JSON.stringify(maps);
  let current = stateAfter(null,{type:"unit",actor:"hero"});
  for (const actor of ["hero","ship","hero"]) {
    current = stateAfter(current,{type:"unit",actor});
    assert.equal(current.fixed,null);
    for (let i=0; i<35; i++) {
      const hover = stateAfter(current,{type:"hover",index:i});
      assert.equal(hover.shown,i);
      assert.equal(hover.fixed,null);
      const pinned = stateAfter(hover,{type:"select",index:i});
      assert.equal(pinned.fixed,i);
      assert.deepEqual(stateAfter(pinned,{type:"select",index:i}),pinned);
      assert.deepEqual(stateAfter(pinned,{type:"hover",index:(i+1)%35}),pinned);
      assert.deepEqual(stateAfter(pinned,{type:"leave"}),pinned);
      current = stateAfter(pinned,{type:"clear"});
      assert.equal(current.fixed,null);
      assert.equal(current.shown,null);
    }
  }
  assert.equal(JSON.stringify(maps),before);
});

test("las flechas respetan los bordes, el foco y la selección", () => {
  for (let i=0; i<35; i++) {
    for (const key of ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]) {
      const j = neighbor(i,key);
      assert.ok(j>=0 && j<35);
      assert.ok(Math.abs(i%7-j%7)+Math.abs(Math.floor(i/7)-Math.floor(j/7))<=1);
    }
  }
  const init = stateAfter(null,{type:"unit",actor:"ship"});
  const key = stateAfter(init,{type:"step",key:"ArrowUp",keyboard:true});
  assert.equal(key.fixed,null);
  assert.equal(key.focus,17);
  const pad = stateAfter(init,{type:"step",key:"ArrowUp"});
  assert.equal(pad.fixed,key.focus);
  assert.equal(stateAfter(pad,{type:"step",key:"ArrowDown",keyboard:true}).fixed,24);
});

test("el gesto de arrastre o un segundo dedo invalidan el toque", () => {
  const press = {x:20,y:20,id:1};
  assert.equal(drag(press,{clientX:22,clientY:23,pointerId:1}),false);
  assert.equal(drag(press,{clientX:28,clientY:20,pointerId:1}),true);
  assert.equal(drag(press,{clientX:20,clientY:20,pointerId:2}),true);
});
