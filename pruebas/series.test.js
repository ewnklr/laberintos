"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {variant,compose}=require("../series/componer.cjs");
const {globales,bosque,taller,patio}=require("../series/escenas.json");
const pieces=require("../series/piezas.json");
const background=require("node:path").resolve(__dirname,"../web/costa/pradera.png");

test("Apoyos de árboles en centros distintos de casilla",()=>{
  const used=new Set();
  for (const {objetos} of [bosque,taller,patio]) {
    const occupied=new Set();
    for (const [name,x,y] of objetos) {
      const key=variant(name,x,y,globales.semilla);
      used.add(key);
      if (!["flora.roble","flora.pino","flora.abedul"].includes(pieces[key].tipo)) continue;
      assert.equal(x%32,16);
      assert.equal(y%32,16);
      assert.ok(!occupied.has([x,y].join(",")));
      occupied.add([x,y].join(","));
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(pieces).sort());
});
test("La semilla sólo elige entre robles compatibles",async()=>{
  const keys=new Set(Array.from({length:32},(_,s)=>variant("roble",112,432,s)));
  assert.deepEqual([...keys].sort(),["roble-ancho","roble-inclinado"]);
  const render=async objects=>(await compose(background,objects,globales)).raw().toBuffer();
  assert.deepEqual(await render(bosque.objetos),await render([...bosque.objetos].reverse()));
  await assert.rejects(compose(background,[["pino",16,16]],globales),/Recorte/);
  await assert.rejects(compose(background,[],{...globales,sombra:2}),/globales/);
});
