'use strict'
const sol = require('./sol.json')

// Ejes del suelo de Godot. El extremo cercano de la lámina es +Z antes
// del giro de cámara. El desplazamiento negativo da la sombra por unidad de alto.
function direccion(giro) {
  const t=giro*Math.PI/180, c=Math.cos(t), s=Math.sin(t)
  return [(c*sol.derecha+s*sol.frente)/sol.altura,
          (c*sol.frente-s*sol.derecha)/sol.altura]
}
module.exports={sol,direccion}
