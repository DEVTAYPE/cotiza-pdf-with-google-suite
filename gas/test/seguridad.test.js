const { test } = require('node:test');
const assert = require('node:assert/strict');

const { sanearCelda, leerCelda } = require('../src/Seguridad.js');
Object.assign(global, { sanearCelda });
const { filaLog } = require('../src/Log.js');

test('sanearCelda antepone apóstrofo a textos peligrosos', () => {
  for (const v of ['=HYPERLINK("x")', '+51987654321', '-2+3', '@SUM(A1)', '\tx', '\rx', '\nx']) {
    assert.equal(sanearCelda(v), "'" + v, JSON.stringify(v));
  }
});

test('sanearCelda deja igual el resto', () => {
  for (const v of ['Ana', 'a=b', ' =x', '', "'ya"]) assert.equal(sanearCelda(v), v);
  const fecha = new Date();
  for (const v of [12, 0, -5, true, null, undefined, fecha]) assert.equal(sanearCelda(v), v);
});

test('leerCelda revierte solo lo que puso sanearCelda', () => {
  assert.equal(leerCelda(sanearCelda('=HYPERLINK("x")')), '=HYPERLINK("x")');
  assert.equal(leerCelda(sanearCelda('+51987654321')), '+51987654321');
  assert.equal(leerCelda("'hola"), "'hola");
  assert.equal(leerCelda(5), 5);
});

test('filaLog sanea, trunca y normaliza', () => {
  const fecha = new Date(0);
  const fila = filaLog(fecha, 'RARO', '=accion', 'ERROR_INTERNO', 12.7, 'x'.repeat(400));
  assert.equal(fila[0], fecha);
  assert.equal(fila[1], 'INFO');
  assert.equal(fila[2], "'=accion");
  assert.equal(fila[4], 13);
  assert.equal(fila[5].length, 300);
});
