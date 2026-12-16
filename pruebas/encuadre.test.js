"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {coastOffset, focusAfterScroll} = require("../web/costa/encuadre.js");

test("la casilla de amarre arranca centrada en la ventana", () => {
  for (const width of [269,284,339,354,736]) {
    assert.equal(coastOffset(50,736,width) + width/2, 368);
  }
});

test("la nota del borde queda a la vista al cerrarse el diálogo y cambiar el ancho", () => {
  for (const width of [269,284,269,339,736,284]) {
    for (const percent of [0,10,50,90,100]) {
      const x = coastOffset(percent,736,width);
      const pixel = 736*percent/100;
      assert.ok(0 <= x && x + width <= 736);
      assert.ok(x <= pixel && pixel <= x + width);
    }
  }
  assert.equal(coastOffset(90,736,284),452);
});

test("una marca al 99 % sigue visible si el scroll llega antes o después del cambio de ancho", () => {
  const old = coastOffset(99,736,284);
  const before = focusAfterScroll(99,736,284,269,old);
  const fresh = coastOffset(before,736,269);
  const after = focusAfterScroll(99,736,269,269,fresh);
  assert.equal(old,452);
  assert.equal(fresh,467);
  assert.equal(before,99);
  assert.equal(after,99);
  assert.ok(736*0.99 <= fresh + 269);
});

test("un desplazamiento manual actualiza el centro que se conserva al girar la pantalla", () => {
  const focus = focusAfterScroll(50,736,284,284,150);
  assert.ok(Math.abs(coastOffset(focus,736,354) - 115) < 1e-9);
});
