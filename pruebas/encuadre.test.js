"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {coastOffset} = require("../web/costa/encuadre.js");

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
