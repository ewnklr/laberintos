"use strict";

// El recorte se desplaza dentro del mapa y se detiene al llegar a sus extremos.
function coastOffset(percent, width, visible) {
  const centered = width * percent/100 - visible/2;
  return Math.max(0, Math.min(width - visible, centered));
}

// Un evento pendiente del encuadre anterior puede llegar antes del nuevo tamaño.
function focusAfterScroll(percent, width, previousWidth, visible, left) {
  if (!visible || visible !== previousWidth) return percent;
  if (Math.abs(left - coastOffset(percent,width,visible)) <= 1) return percent;
  return (left + visible/2) * 100/width;
}

if (typeof module !== "undefined") module.exports = {coastOffset, focusAfterScroll};
