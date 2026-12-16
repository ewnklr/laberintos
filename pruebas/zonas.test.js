"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {point,rect,valid,move,describe} = require("../web/storyboard/zonas.js");

test("las cuatro direcciones del arrastre dan el mismo rectángulo", () => {
  for (const x of [0,352,704]) for (const y of [0,192,448]) {
    for (const dx of [0,32]) for (const dy of [0,32]) {
      const box = rect({x:x+dx,y:y+dy},{x:x+32-dx,y:y+32-dy});
      assert.deepEqual(box,{x,y,w:32,h:32});
      assert.ok(valid(box,736,480));
    }
  }
});

test("el teclado llega a los cuatro postes del muelle", () => {
  const walk = (start,keys) => keys.reduce((p,k) => move(p,"Arrow"+k,16,736,480),start);
  const first = walk({x:368,y:240},["Left","Up","Up","Up"]);
  const last = walk(first,["Right","Right","Down","Down"]);
  assert.equal(describe(rect(first,last)),"Zona (352, 192) de 32 × 32 px");
  assert.deepEqual(move({x:735,y:1},"ArrowRight",16,736,480),{x:736,y:1});
  assert.deepEqual(move({x:1,y:1},"ArrowUp",1,736,480),{x:1,y:0});
});

test("se limitan las esquinas al dibujo y se descartan las cajas vacías o dañadas", () => {
  assert.deepEqual(point(-12,500,736,480),{x:0,y:480});
  assert.equal(rect({x:9,y:12},{x:9,y:6}),null);
  assert.equal(rect({x:9,y:12},{x:3,y:12}),null);
  for (const value of [null, {}, {x:0,y:0,w:0,h:3}, {x:-1,y:1,w:2,h:2},
                       {x:1,y:0,w:736,h:1}, {x:2,y:1,w:1,h:480}, {x:1.3,y:4,w:3,h:1}]) {
    assert.ok(!valid(value,736,480));
  }
});

test("una nota de un recorte conserva los píxeles originales al cambiar de ancho", () => {
  for (const shown of [269,339,550,736]) {
    const scale = shown/1536;
    const corner = (x,y) => point(x*scale*1536/shown,y*scale*1536/shown,1536,1024);
    assert.deepEqual(rect(corner(120,11),corner(1488,1014)),{x:120,y:11,w:1368,h:1003});
  }
});

test("el encabezado buscado tiene prioridad sobre la última pieza del índice", () => {
  const {indexTarget} = require("../web/storyboard/zonas.js");
  const heading = {matches:selector => selector === "#sb-index h2"};
  const back = {id:"storyboard--amarre"};
  assert.equal(indexTarget(heading,back),heading);
  assert.equal(indexTarget({matches:()=>false},back),back);
  assert.equal(indexTarget({id:"storyboard--titulo",matches:()=>false},back),null);
});

test("al ampliar el visor se conserva el borde elegido en el storyboard", () => {
  const {focusAfterScroll,coastOffset} = require("../web/costa/encuadre.js");
  for (const [left,expected] of [[0,0],[452,382],[226,191]]) {
    const focus = focusAfterScroll(50,736,284,284,left);
    assert.equal(coastOffset(focus,736,354),expected);
  }
});
