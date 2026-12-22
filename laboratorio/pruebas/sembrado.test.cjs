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
  for (const seed of [0,1,SEED,SEED+1,0xffffffff]) {
    const lista = scatter(seed).slice(HIGHLIGHTS.length)
    const variantes = new Set()
    for (const [id,x,y] of lista) {
      const borde = id.startsWith('base-') ? 14 : id.startsWith('j') ? 18 : 30
      assert(!nearPath(x,y,borde), JSON.stringify([seed,id,x,y]))
      if(Object.hasOwn(arboles,id))variantes.add(id)
    }
    assert.deepEqual(variantes,new Set(Object.keys(arboles)))
  }
})
