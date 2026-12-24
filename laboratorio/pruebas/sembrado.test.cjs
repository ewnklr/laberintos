'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const {scatter,nearPath,SEED,HIGHLIGHTS} = require('../herramientas/sembrar.cjs')
const valle = require('../godot/arte/valle.json')
const arboles = require('../herramientas/arboles/tipos.json')
test('La semilla reproduce la escena completa, la variación sólo cambia el bosque', () => {
  assert.equal(valle.semilla, SEED)
  assert.deepEqual(scatter(SEED), valle.piezas)
  const otra = scatter(SEED+1)
  assert.notDeepEqual(otra, valle.piezas)
  assert.deepEqual(otra.slice(0,HIGHLIGHTS.length), HIGHLIGHTS)
  assert.deepEqual(scatter(SEED+1), otra)
})
test('Las zonas de siembra excluyen los cruces, las orillas y la calzada', () => {
  for (const seed of [0,1,4,8,59,SEED,SEED+1,0xffffffff]) {
    const lista = scatter(seed).slice(HIGHLIGHTS.length)
    const variantes = new Set()
    const rocas = new Set()
    const tocones = []
    const ejemplares = new Map()
    for (const [id,x,y] of lista) {
      const borde = id.startsWith('base-') ? 14 : id.startsWith('j') ? 18 : 30
      assert(!nearPath(x,y,borde), JSON.stringify([seed,id,x,y]))
      if(['granito','estratos','laja','agujas','canto'].includes(id))rocas.add(id)
      if(id==='tocon'){
        assert(tocones.every(([u,v])=>Math.hypot(x-u,y-v)>=140),'Tocones repetidos en '+seed)
        tocones.push([x,y])
      }
      if(!Object.hasOwn(arboles,id))continue
      variantes.add(id)
      if(!ejemplares.has(id))ejemplares.set(id,[])
      const iguales=ejemplares.get(id)
      assert(iguales.every(([u,v])=>Math.hypot(x-u,y-v)>=69),'Árboles idénticos contiguos '+[seed,id,x,y])
      iguales.push([x,y])
    }
    assert(rocas.size>=4,'Faltan variantes de roca en '+seed)
    assert.deepEqual(variantes,new Set(Object.keys(arboles)))
  }
})
