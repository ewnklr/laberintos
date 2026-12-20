"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const {variant,compose,footprint,sceneImage}=require("../series/componer.cjs");
const {globales,bosque,paso,...rest}=require("../series/escenas.json");
const {plan,cells,groupTrees}=require("../series/masas.cjs");
const masks=require("../series/masas.json");
const woods=require("../series/bosque.json");
const pieces=require("../series/piezas.json");
const path=require("node:path");
const sharp=require("node:module").createRequire(require.resolve("../series/componer.cjs"))("sharp");
const background=path.resolve(__dirname,"../web/costa/pradera.png");

test("Apoyos de árboles en centros distintos de casilla",()=>{
  const used=new Set();
  for (const [scene,{objetos}] of Object.entries({bosque,paso,...rest})) {
    const occupied=new Set();
    for (const [name,x,y] of objetos) {
      const key=variant(name,x,y,globales.semilla);
      used.add(key);
      assert.equal(masks[scene][Math.floor(y/32)][Math.floor(x/32)],".");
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

test("Los árboles contiguos se integran sin mover los aislados ni los adornos",()=>{
  const blank=Array(15).fill(".".repeat(23));
  const a=["pino",240,176], b=["roble",272,176], c=["abedul",304,208], d=["renoval",240,208];
  const initial=groupTrees(blank,[a,c,d]);
  assert.deepEqual(initial,{rows:blank,objects:[a,c,d]});
  const mass=groupTrees(blank,[a,b,c,d]);
  assert.deepEqual(mass.objects,[c,d]);
  assert.deepEqual(cells(mass.rows),[{x:7,y:5,mask:2},{x:8,y:5,mask:8}]);
  const joined=groupTrees(mass.rows,[c,["pino",272,208],d]);
  assert.deepEqual(joined.objects,[d]);
  assert.equal(cells(joined.rows).length,4);
  assert.throws(()=>groupTrees(blank,[b,b]),/ocupado/);
  assert.throws(()=>groupTrees(blank,[["pino",32,32]]),/centro/);
  assert.equal(cells(blank).length,0);
});

test("Las 16 máscaras cardinales distinguen bordes, interior y árboles aislados",()=>{
  const grid=()=>Array.from({length:15},()=>Array(23).fill("."));
  for (let mask=0;mask<16;mask++) {
    const g=grid();
    g[7][11]=g[6][10]="#"; // El contacto diagonal por sí solo no agrupa.
    for (const [bit,x,y] of [[1,11,6],[2,12,7],[4,11,8],[8,10,7]]) {
      if (mask&bit) g[y][x]="#";
    }
    const rows=g.map(r=>r.join(""));
    assert.equal(cells(rows).find(c=>c.x===11 && c.y===7).mask,mask);
    if (!mask) assert.ok(plan(rows,15).every(({key})=>Object.hasOwn(pieces,key)));
  }
  assert.throws(()=>cells(masks.paso.slice(1)),/Huella/);
  assert.throws(()=>cells(["?".repeat(23),...masks.paso.slice(1)]),/Huella/);
});

test("Las variantes usan todas las capas y no alteran la huella",()=>{
  const rows=Object.freeze([...masks.paso]);
  const original=cells(rows);
  const draw=seed=>plan(rows,seed,paso.corredor);
  const layers=draw(15);
  assert.deepEqual(layers,draw(15));
  assert.notDeepEqual(layers,draw(16));
  assert.deepEqual(new Set(layers.map(p=>p.key).filter(k=>woods[k])),new Set(Object.keys(woods)));
  assert.deepEqual(cells(rows),original);
});

test("Ocupar una sola casilla une ambas masas y corta el único paso",()=>{
  const a=footprint("abierto"), b=footprint("cerrado");
  assert.deepEqual(footprint("huella"),a);
  const [cx,cy]=paso.cierre;
  const changes=cells(b).filter(({x,y})=>a[y][x]===".");
  assert.deepEqual(changes,[{x:cx,y:cy,mask:5}]);
  assert.equal(cells(b).length,cells(a).length+1);
  const [left,row,right]=paso.corredor;
  // Ambas casillas laterales deben estar libres para una diagonal, así
  // que la conectividad se puede verificar con los cuatro vecinos.
  function connected(rows,mark,start,end) {
    const todo=[start],seen=new Set();
    for(const [x,y] of todo) {
      if (rows[y]?.[x]!==mark || seen.has(y*23+x)) continue;
      if (x===end[0] && y===end[1]) return true;
      seen.add(y*23+x);
      todo.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
    }
    return false;
  }
  for(const rows of [a,b]) {
    assert.equal(connected(rows,".",[left,row],[right,row]),rows===a);
    assert.equal(connected(rows,"#",[cx,cy-1],[cx,cy+1]),rows===b);
  }
});

test("El paso conserva 32 px de suelo y el jinete queda en el mismo lugar",async()=>{
  const [left,y,right]=paso.paso;
  const strip=async(scene,semilla,x,row,width,height)=>{
    const image=await sceneImage(scene,null,{...globales,semilla,sombra:0,contacto:0});
    const buffer=await image.png().toBuffer();
    return sharp(buffer)
      .extract({left:x,top:row,width,height}).removeAlpha().raw().toBuffer();
  };
  const area=[left*32,y*32,(right-left+1)*32,32];
  const grass=await sharp(path.resolve(__dirname,"../web/estudios/pasto.png"))
    .extract({left:area[0],top:area[1],width:area[2],height:area[3]}).removeAlpha().raw().toBuffer();
  for(const seed of [0,15,101]) {
    assert.ok((await strip("abierto",seed,...area)).equals(grass),"Paso invadido con semilla "+seed);
    assert.ok(!(await strip("cerrado",seed,...area)).equals(grass));
  }
  const rider=scene=>strip(scene,15,112,128,128,128);
  assert.ok((await rider("abierto")).equals(await rider("cerrado")));
});
