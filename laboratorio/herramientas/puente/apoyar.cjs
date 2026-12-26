'use strict'
/** Sombra de la misma malla sobre un plano de agua. Pivote (96,80).
 * El plano local comprime la profundidad por el seno de su elevación. */
const {direccion} = require('../sol.cjs')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const folder = process.argv[2] ? path.resolve(process.argv[2]) : __dirname
const file = name => path.join(folder, name)
const bytes = fs.readFileSync(file('puente.glb'))
const end = 20 + bytes.readUInt32LE(12)
const info = JSON.parse(bytes.subarray(20, end))
const surface = info.meshes[0].primitives[0]
function values(index, type, components) {
  const accessor = info.accessors[index]
  const view = info.bufferViews[accessor.bufferView]
  const offset = bytes.byteOffset + end + 8 + (view.byteOffset || 0) + (accessor.byteOffset || 0)
  assert(!view.byteStride)
  assert.equal(accessor.componentType, type === Float32Array ? 5126 : 5123)
  return new type(bytes.buffer, offset, accessor.count * components)
}
const points = values(surface.attributes.POSITION, Float32Array, 3)
const indices = values(surface.indices, Uint16Array, 1)
const width = 192, height = 128
const edge = (a, b, x, y) => (x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])

// La proyección de la base se conserva con el disco solar extendido.
function silhouette(dx, dz, ratio) {
  const mask = Buffer.alloc(width * height)
  const projected = []
  for (let i = 0; i < points.length; i += 3) {
    const h = Math.max(0, points[i + 1])
    projected.push([96 + points[i] + h * dx, 80 + (points[i + 2] + h * dz) * ratio])
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = projected[indices[i]], b = projected[indices[i + 1]], c = projected[indices[i + 2]]
    const sign = Math.sign(edge(a, b, ...c))
    if (!sign) continue
    const left = Math.floor(Math.min(a[0], b[0], c[0]))
    const top = Math.floor(Math.min(a[1], b[1], c[1]))
    const right = Math.ceil(Math.max(a[0], b[0], c[0]))
    const bottom = Math.ceil(Math.max(a[1], b[1], c[1]))
    assert(left > 0 && right < width && top > 0 && bottom < height)
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        if (sign * edge(a, b, x + .5, y + .5) >= 0 &&
            sign * edge(b, c, x + .5, y + .5) >= 0 &&
            sign * edge(c, a, x + .5, y + .5) >= 0) mask[x + y * width] = 255
      }
    }
  }
  return mask
}
async function draw(name, ratio, giro) {
  const [dx,dz]=direccion(giro)
  const blur = async (mask, radius) =>
    sharp(mask, {raw: {width, height, channels: 1}}).blur(radius).greyscale().raw().toBuffer()
  const shade = await blur(silhouette(-dx, -dz, ratio), 1.35)
  const contact = await blur(silhouette(0, 0, ratio), 1.75)
  const data = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = Math.abs(x - 95.5)
      const v = (y - 79.5) / ratio
      const i = x + y * width
      const near = (a, b, radiusX, radiusY) =>
        Math.exp(-(((u - a) / radiusX)**2 + ((Math.abs(v) - b) / radiusY)**2))
      const pier = near(17, 21, 7.1, 4.5)
      const base = near(54, 18, 9.1, 5.8)
      const water = Math.min(1, Math.max(0, (47 - u) / 7))
      const attenuation = .95 + .04 * Math.sin(.83 * x + 2.61 * y)
      data[4*i] = 20 - 17 * water
      data[4*i + 1] = 27 - 3 * water
      data[4*i + 2] = 34 + 2 * water
      data[4*i + 3] = Math.min(209, Math.round(attenuation * (
        (.21 + .15 * water) * shade[i] + (.16 + .19 * water) * contact[i] + .65 * 255 * (pier + base)
      )))
    }
  }
  await sharp(data, {raw: {width, height, channels: 4}})
    .withMetadata({density: 96, orientation: 1}).png().toFile(file(name))
}
Promise.all([draw('sombra-2d.png', .5, 0), draw('sombra-3d.png', 1, 0), draw('sombra-45.png', 1, 45), ...[22,35].map(a=>draw('sombra-'+a+'.png',Math.sin(a*Math.PI/180),0))]).catch(error => {
  console.error(error)
  process.exitCode = 1
})
