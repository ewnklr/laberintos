"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const model = require("../web/storyboard/hilos.js");

const message = author => ({kind:"message", author});
const open = {concept:"Escala",closed:false,events:[message("user")]};
const answered = {concept:"escala ",closed:false,events:[message("user"),message("codex"),{kind:"move"}]};
const closed = {...open,closed:true};

test("los conceptos agrupan piezas sin duplicar mayúsculas, espacios o tildes compuestas",()=>{
  assert.deepEqual(model.concepts([open,answered,closed,{concept:"Día  final"},{concept:"DI\u0301A FINAL"}]),
    [{label:"Escala",count:3},{label:"Día  final",count:2}]);
});
test("los cambios de concepto conservan el turno de respuesta",()=>{
  for(const [state,expected] of [["",[open,answered,closed]],["pending",[open]],["answered",[answered]],
    ["closed",[closed]],["open",[open,answered]]]){
    assert.deepEqual([open,answered,closed].filter(t=>model.matches(t,()=>true,state," ESCALA ")),expected);
  }
  assert.equal(model.matches(open,()=>false,"","Escala"),false);
  assert.equal(model.matches(open,()=>true,"","Barco"),false);
});
test("los puntos se calculan sobre la imagen completa aunque el encuadre esté desplazado",()=>{
  const rect={left:-222,top:30,width:736,height:480};
  assert.deepEqual(model.locationOnImage(146,270,rect),[50,50]);
  assert.deepEqual(model.locationOnImage(514,30,rect),[100,0]);
  assert.deepEqual(model.locationOnImage(-223,566,rect),[0,100]);
});
