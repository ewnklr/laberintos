'use strict'
/**
 * Normaliza la densidad del PNG de Blender sin volver a muestrear sus píxeles.
 * Usar una instalación local de sharp disponible en Node.
 */
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('../../../series/node_modules/sharp')
const folder = process.argv[2] ? path.resolve(process.argv[2]) : __dirname
const file = name => path.join(folder, name)
const glb = fs.readFileSync(file('puente.glb'))
assert.equal(glb.toString('ascii', 0, 4), 'glTF')
assert.equal(glb.readUInt32LE(4), 2)
assert.equal(glb.readUInt32LE(8), glb.length)
const info = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
assert.equal(info.nodes.length, 1)
assert.equal(info.meshes.length, 1)
assert.equal(info.materials.length, 1)
assert(info.materials[0].extensions.KHR_materials_unlit)
assert(!info.materials[0].emissiveFactor)
const [surface] = info.meshes[0].primitives
assert.equal(info.meshes[0].primitives.length, 1)
const position = info.accessors[surface.attributes.POSITION]
const colors = info.accessors[surface.attributes.COLOR_0]
assert.equal(position.count, colors.count)
assert.equal(position.min[0], -68)
assert.equal(position.max[0], 68)
assert(position.max[1] > 30 && position.max[1] < 40)
assert(position.min[1] < 0 && position.min[1] > -1)
assert(position.min[2] < -16 && position.max[2] > 16)
const triangles = info.accessors[surface.indices].count / 3
assert(triangles > 0 && triangles < 7000)
console.log('Geometría verificada', {triangles, box: [position.min, position.max]})
async function publish(angle) {
  const name = angle === 0 ? 'puente.png' : 'puente-' + angle + '.png'
  const src = file('render-' + angle + '.png')
  // Descartar las marcas variables de fecha y tiempo de render de Blender.
  const {data, info} = await sharp(src).ensureAlpha().raw().toBuffer({resolveWithObject: true})
  const target = await sharp(data, {raw: info}).withMetadata({density: 96, orientation: 1}).png().toBuffer()
  const {width, height, density, hasAlpha} = await sharp(target).metadata()
  assert.deepEqual([width, height, density, hasAlpha], [192, 128, 96, true])
  const rgba = await sharp(target).ensureAlpha().raw().toBuffer()
  assert(rgba.equals(await sharp(src).ensureAlpha().raw().toBuffer()))
  const alphaAt = (x, y) => rgba[(y * width + x) * 4 + 3]
  const bounds = [width, height, 0, 0]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alphaAt(x, y) < 128) continue
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], y)
      bounds[2] = Math.max(bounds[2], x)
      bounds[3] = Math.max(bounds[3], y)
    }
  }
  assert(bounds[0] > 4 && bounds[1] > 4 && bounds[2] < width - 5 && bounds[3] < height - 5)
  if (angle === 0) {
    assert.equal((bounds[0] + bounds[2] + 1) / 2, 96)
    for (const x of [-32, 0, 32]) {
      assert(alphaAt(x + 96, 84) < 10, 'El arco permite ver el río')
      assert(alphaAt(x + 96, 65) === 255, 'La calzada cruza el río')
    }
    for (const x of [-54, -17, 17, 54]) {
      assert(alphaAt(x + 96, 87) > 230, 'Las pilas llegan al suelo')
    }
  }
  fs.writeFileSync(file(name), target)
  console.log(name, {density, bounds})
}
Promise.all([publish(0), publish(45), publish('45-22')]).catch(error => {
  console.error(error)
  process.exitCode = 1
})
