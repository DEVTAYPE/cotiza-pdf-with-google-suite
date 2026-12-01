const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const { calcularTotales, calcularImporte, solesACentimos, centimosASoles } = require('../src/Calculos.js');

const casos = JSON.parse(fs.readFileSync(path.join(__dirname, '../../docs/casos-calculo.json'), 'utf8'));

test('hay al menos 10 casos de cálculo', () => {
  assert.ok(casos.length >= 10);
});

for (const caso of casos) {
  test(`caso: ${caso.nombre}`, () => {
    const { items, igv_porcentaje, precios_incluyen_igv } = caso.entrada;
    assert.deepEqual(calcularTotales(items, igv_porcentaje, precios_incluyen_igv), caso.esperado);
  });
}

test('los casos cubren lo pedido', () => {
  const entradas = casos.map((c) => c.entrada);
  assert.ok(entradas.some((e) => e.precios_incluyen_igv), 'con IGV incluido');
  assert.ok(entradas.some((e) => !e.precios_incluyen_igv), 'sin IGV incluido');
  assert.ok(entradas.some((e) => e.items.some((i) => !Number.isInteger(i.cantidad))), 'cantidades decimales');
  assert.ok(entradas.some((e) => e.items.some((i) => i.precio_unitario === 0)), 'precio 0');
  assert.ok(entradas.some((e) => e.items.length === 50), '50 ítems');
});

test('total = subtotal + igv en todos los casos', () => {
  for (const c of casos) assert.equal(c.esperado.subtotal + c.esperado.igv, c.esperado.total, c.nombre);
});

test('calcularImporte evita el error de coma flotante', () => {
  assert.equal(Math.round(0.145 * 100), 14); // lo que haría la fórmula directa
  assert.equal(calcularImporte(0.145, 100), 15);
  assert.equal(calcularImporte(1.005, 1000), 1005);
});

test('soles ↔ céntimos', () => {
  assert.equal(solesACentimos(12.5), 1250);
  assert.equal(solesACentimos(0.29), 29);
  assert.equal(solesACentimos(19.99), 1999);
  assert.equal(solesACentimos(10.125), 1013);
  assert.equal(solesACentimos(0), 0);
  assert.equal(centimosASoles(1250), 12.5);
});
