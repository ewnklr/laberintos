"use strict";

// Todas las cajas se guardan en el sistema de coordenadas propio de la pieza.
const storyboardZones = (() => {
  const clamp = (v,max) => Math.min(max,Math.max(0,v));
  function point(x,y,w,h) {
    return {x:clamp(Math.round(x),w),y:clamp(Math.round(y),h)};
  }
  function rect(a,b) {
    const w = Math.abs(a.x-b.x), h = Math.abs(a.y-b.y);
    if (!w || !h) return null;
    return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w,h};
  }
  function valid(box,w,h) {
    return !!box && [box.x,box.y,box.w,box.h].every(Number.isInteger)
      && box.x >= 0 && box.y >= 0 && box.w > 0 && box.h > 0
      && box.x+box.w <= w && box.y+box.h <= h;
  }
  function move(p,key,step,w,h) {
    const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[key];
    return delta && point(p.x+delta[0]*step,p.y+delta[1]*step,w,h);
  }
  function describe({x,y,w,h}) {
    return "Zona ("+x+", "+y+") de "+w+" × "+h+" px";
  }
  function indexTarget(anchor,back) {
    if (anchor?.matches("#sb-index h2")) return anchor;
    return anchor?.id === "storyboard--titulo" ? null : back;
  }
  return {point,rect,valid,move,describe,indexTarget};
})();
if (typeof module !== "undefined") module.exports = storyboardZones;
