"use strict";

// El recorte se desplaza dentro del mapa y se detiene al llegar a sus extremos.
function coastOffset(percent, width, visible) {
  const centered = width * percent/100 - visible/2;
  return Math.max(0, Math.min(width - visible, centered));
}

if (typeof module !== "undefined") module.exports = {coastOffset};
