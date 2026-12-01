const { test } = require('node:test');
const assert = require('node:assert/strict');

global.ZONA_HORARIA = 'America/Lima';
const { formatearMoneda, formatearCantidad, formatearPorcentaje, sumarDias, formatearFecha } = require('../src/Formato.js');

test('formatearMoneda: S/ con miles y 2 decimales', () => {
  assert.equal(formatearMoneda(0), 'S/ 0.00');
  assert.equal(formatearMoneda(5), 'S/ 0.05');
  assert.equal(formatearMoneda(50), 'S/ 0.50');
  assert.equal(formatearMoneda(123450), 'S/ 1,234.50');
  assert.equal(formatearMoneda(100000000), 'S/ 1,000,000.00');
  assert.equal(formatearMoneda(1000000000000), 'S/ 10,000,000,000.00');
  assert.equal(formatearMoneda(100000000000000), 'S/ 1,000,000,000,000.00');
  assert.equal(formatearMoneda(-100), '-S/ 1.00');
});

test('formatearMoneda: símbolo de Config o S/ por defecto', () => {
  assert.equal(formatearMoneda(1250, 'S/'), 'S/ 12.50');
  assert.equal(formatearMoneda(1250, ''), 'S/ 12.50');
  assert.equal(formatearMoneda(1250, 'US$'), 'US$ 12.50');
});

test('formatearCantidad: hasta 3 decimales, sin ceros sobrantes', () => {
  assert.equal(formatearCantidad(1), '1');
  assert.equal(formatearCantidad(1500), '1,500');
  assert.equal(formatearCantidad(100000), '100,000');
  assert.equal(formatearCantidad(2.5), '2.5');
  assert.equal(formatearCantidad(0.125), '0.125');
  assert.equal(formatearCantidad(0.145), '0.145');
  assert.equal(formatearCantidad(1.05), '1.05');
  assert.equal(formatearCantidad(1234.001), '1,234.001');
});

test('formatearPorcentaje', () => {
  assert.equal(formatearPorcentaje(18), '18');
  assert.equal(formatearPorcentaje(18.5), '18.5');
  assert.equal(formatearPorcentaje(0), '0');
});

test('sumarDias cruza meses y años', () => {
  const base = new Date('2026-11-30T15:00:00-05:00');
  assert.equal(sumarDias(base, 15).toISOString(), new Date('2026-12-15T15:00:00-05:00').toISOString());
  assert.equal(sumarDias(new Date('2026-12-20T23:59:00-05:00'), 15).toISOString(), new Date('2027-01-04T23:59:00-05:00').toISOString());
  assert.equal(sumarDias(new Date('2028-02-20T08:00:00-05:00'), 10).toISOString(), new Date('2028-03-01T08:00:00-05:00').toISOString());
});

test('formatearFecha usa dd/MM/yyyy en America/Lima', () => {
  const llamadas = [];
  global.Utilities = { formatDate: (d, zona, patron) => { llamadas.push([zona, patron]); return '30/11/2026'; } };
  assert.equal(formatearFecha(new Date()), '30/11/2026');
  assert.deepEqual(llamadas, [['America/Lima', 'dd/MM/yyyy']]);
  assert.equal(formatearFecha('no es fecha'), '');
  assert.equal(formatearFecha(new Date('x')), '');
});
