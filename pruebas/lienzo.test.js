"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const model = require("../web/storyboard/lienzo.js");

test("se puede escribir sobre cualquier punto al desplazar el tablero",()=>{
  const rect={left:0,top:64};
  assert.deepEqual(model.world(38,164,rect,{x:100,y:70}),{x:-62,y:30});
  assert.deepEqual(model.world(100,320,rect,{x:-1200,y:-800}),{x:1300,y:1056});
});
test("sólo se activan enlaces web y no se cargan automáticamente",()=>{
  for(const t of ["<b>Hola</b>","javascript:open()","data:image/png,x","/ruta","https://a.invalid/ texto"])
    assert.equal(model.url(t),null);
  assert.equal(model.url(" https://example.invalid/árbol "),"https://example.invalid/%C3%A1rbol");
});
test("la posición de cada objeto se guarda sin reemplazar autoría ni contenido",()=>{
  const before={id:"a",author:"codex",text:"P",x:-5,y:26};
  assert.deepEqual(model.difference(before,{...before,x:20,author:"user",kind:"text"}),{x:20});
  assert.deepEqual(model.difference(before,{...before,hidden:true}),{hidden:true});
  assert.deepEqual(model.difference({...before,hidden:true},{...before,hidden:false}),{hidden:false});
});
test("los bordes del tablero permiten recuperar el centro",()=>{
  assert.equal(model.clamp(-1000500,-1000000,1000000),-1000000);
  assert.equal(model.clamp(0,-1000000,1000000),0);
});
