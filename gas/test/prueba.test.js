const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(global, require('../src/Seguridad.js'));
const { esNumeroPrueba, esClientePrueba, filasPrueba, bloquesABorrar } = require('../src/Prueba.js');
const { calcularSiguienteNumero } = require('../src/Correlativo.js');
const { ESQUEMA } = require('../src/Hojas.js');

const ahora = new Date('2026-12-05T12:00:00-05:00');
const { clientes, cotizaciones } = filasPrueba(ahora);

test('25 cotizaciones COT-PRUEBA-0001 a 0025 con todas las columnas', () => {
  assert.equal(cotizaciones.length, 25);
  assert.equal(cotizaciones[0].numero, 'COT-PRUEBA-0001');
  assert.equal(cotizaciones[24].numero, 'COT-PRUEBA-0025');
  for (const c of cotizaciones) {
    assert.deepEqual(Object.keys(c).sort(), [...ESQUEMA.Cotizaciones].sort());
    assert.ok(esNumeroPrueba(c.numero));
    assert.ok(esClientePrueba(c.cliente_id));
    assert.match(c.cliente_correo, /@[a-z.]*example\.com$/);
    assert.equal(c.pdf_id, '');
    assert.equal(c.idempotencia, '');
    assert.ok(Math.abs(c.total - c.subtotal - c.igv) < 1e-9);
  }
  assert.equal(cotizaciones[24].fecha.getTime(), ahora.getTime());
});

test('estados mezclados y nombres con tildes', () => {
  const estados = new Set(cotizaciones.map((c) => c.estado));
  for (const e of ['GENERADA', 'ENVIADA', 'ANULADA', 'ERROR']) assert.ok(estados.has(e), e);
  assert.ok(cotizaciones.some((c) => c.cliente_nombre.includes('García')));
  for (const c of cotizaciones) {
    assert.equal(c.enviada_en !== '', c.estado === 'ENVIADA', c.numero);
    if (c.estado !== 'ENVIADA') assert.equal(c.reenvios, 0);
  }
  assert.ok(cotizaciones.some((c) => c.reenvios > 0));
});

test('5 clientes de prueba con documento OTRO que no choca con DNI ni RUC', () => {
  assert.equal(clientes.length, 5);
  for (const c of clientes) {
    assert.deepEqual(Object.keys(c).sort(), [...ESQUEMA.Clientes].sort());
    assert.equal(c.tipo_doc, 'OTRO');
    assert.match(c.num_doc, /^PRUEBA-\d{2}$/);
  }
});

test('solo reconoce filas de prueba, nunca números reales', () => {
  for (const n of ['COT-PRUEBA-0001', ' COT-PRUEBA-0025 ']) assert.ok(esNumeroPrueba(n), n);
  for (const n of ['COT-2026-0001', 'COT-PRUEBA-1', 'cot-prueba-0001', 'COT-PRUEBA-0001X', '', null, undefined]) assert.equal(esNumeroPrueba(n), false, String(n));
  assert.ok(esClientePrueba('prueba-cliente-01'));
  for (const id of ['a1b2c3d4-0000-4000-8000-000000000000', 'prueba-cliente-1', 'PRUEBA-CLIENTE-01', '']) assert.equal(esClientePrueba(id), false, id);
});

test('el correlativo ignora las filas de prueba', () => {
  const numeros = cotizaciones.map((c) => c.numero);
  assert.equal(calcularSiguienteNumero(numeros, 2026), 'COT-2026-0001');
  assert.equal(calcularSiguienteNumero([...numeros, 'COT-2026-0004'], 2026), 'COT-2026-0005');
});

test('bloquesABorrar agrupa filas contiguas, de abajo hacia arriba', () => {
  assert.deepEqual(bloquesABorrar([]), []);
  assert.deepEqual(bloquesABorrar([0]), [[2, 1]]);
  assert.deepEqual(bloquesABorrar([3, 4, 5, 9, 1]), [[11, 1], [5, 3], [3, 1]]);
  assert.deepEqual(bloquesABorrar([7, 6]), [[8, 2]]);
});
