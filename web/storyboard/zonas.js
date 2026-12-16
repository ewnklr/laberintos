"use strict";

const storyboardZones = (() => {
  // Lectura de rectángulos guardados en las coordenadas originales de la pieza.
  function centerOf(box,width,height) {
    if (!box) return null;
    const {x,y,w,h} = box;
    if (![x,y,w,h].every(Number.isInteger) || x < 0 || y < 0 || w <= 0 || h <= 0
        || x+w > width || y+h > height) return null;
    return {x:x+w/2,y:y+h/2};
  }
  function indexTarget(anchor,back) {
    if (anchor?.matches("#sb-index h2")) return anchor;
    return anchor?.id === "storyboard--titulo" ? null : back;
  }
  return {centerOf,indexTarget};
})();
if (typeof module !== "undefined") module.exports = storyboardZones;
