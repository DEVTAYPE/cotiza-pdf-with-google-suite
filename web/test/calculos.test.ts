import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calcularImporte, calcularTotales } from "../lib/calculos.ts";
import type { ItemCalculo, Totales } from "../lib/calculos.ts";

// Los mismos casos que prueba gas/test/calculos.test.js: web y Apps Script deben dar lo mismo.
type Caso = {
  nombre: string;
  entrada: { items: ItemCalculo[]; igv_porcentaje: number; precios_incluyen_igv: boolean };
  esperado: Totales;
};
const casos: Caso[] = JSON.parse(readFileSync(new URL("../../docs/casos-calculo.json", import.meta.url), "utf8"));

test("docs/casos-calculo.json tiene casos", () => {
  assert.ok(casos.length >= 15);
});

for (const caso of casos) {
  test(`caso: ${caso.nombre}`, () => {
    const { items, igv_porcentaje, precios_incluyen_igv } = caso.entrada;
    assert.deepEqual(calcularTotales(items, igv_porcentaje, precios_incluyen_igv), caso.esperado);
  });
}

test("calcularImporte evita el error de coma flotante", () => {
  assert.equal(calcularImporte(0.145, 100), 15);
  assert.equal(calcularImporte(1.005, 100), 101);
});

test("sin ítems, todo en cero", () => {
  assert.deepEqual(calcularTotales([], 18, false), { importes: [], subtotal: 0, igv: 0, total: 0 });
});
