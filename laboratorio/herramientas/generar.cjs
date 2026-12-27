'use strict'
// Los intermedios se escriben al lado de su generador. Sólo godot/arte se importa.
const path = require('node:path')
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const {join} = path
const destino = join(__dirname,'../godot/arte')
const puente = join(__dirname,'puente')
const ejecutar = (nombre, ...args) => {
  const script = join(__dirname, nombre + '.cjs')
  // Evitar que NODE_PATH aporte otra implementación de SVG. Los marcos
  // conservan el generador de la interfaz del atlas y su propio Sharp.
  const opciones = nombre === 'marcos' ? [] : ['--no-global-search-paths']
  execFileSync(process.execPath, [...opciones, script, ...args], {cwd:path.dirname(script), stdio:'inherit'})
}

if (process.argv.includes('--puente')) {
  execFileSync(process.env.BLENDER || 'blender', [
    '--background','--factory-startup','--python-exit-code','1',
    '--python', join(puente,'puente.py')
  ], {cwd:puente, stdio:'inherit'})
  for (const script of ['terminar','apoyar','comprobar']) ejecutar('puente/'+script)
  for (const file of ['puente.glb','puente.png','puente-45.png','puente-45-22.png','puente-22.png','puente-35.png',
    'sombra-22.png','sombra-35.png','sombra-2d.png','sombra-3d.png','sombra-45.png']) {
    fs.copyFileSync(join(puente,file),join(destino,file))
  }
}
ejecutar('terreno')
for (const tipo of Object.keys(require('./arboles/tipos.json'))) ejecutar('arboles/proyeccion', tipo)
ejecutar('marcos')
ejecutar('materiales')
ejecutar('aventura')
ejecutar('contorno')
ejecutar('comparar')
