"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {centerOf,indexTarget} = require("../web/storyboard/zonas.js");

test("la referencia original centra la pieza sin modificar la anotación", () => {
  const box = Object.freeze({x:352,y:192,w:32,h:32});
  assert.deepEqual(centerOf(box,736,480),{x:368,y:208});
  assert.deepEqual(centerOf({x:0,y:0,w:1,h:1},224,192),{x:0.5,y:0.5});
  assert.deepEqual(centerOf({x:1512,y:994,w:24,h:30},1536,1024),{x:1524,y:1009});
});

test("una referencia antigua inválida no desplaza la pieza", () => {
  for (const box of [null,undefined,{}, {x:3,y:5,w:0,h:1}, {x:3,y:-1,w:6,h:1},
                     {x:0,y:12,w:737,h:3}, {x:1,y:2,w:3,h:479}, {x:1.5,y:1,w:2,h:3}]) {
    assert.equal(centerOf(box,736,480),null);
  }
});

test("el encabezado buscado tiene prioridad sobre la última pieza del índice", () => {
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
