const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ESTADOS, puedeEnviar, puedeReenviar, puedeAnular, textoEstado } = require('../src/Estados.js');

const tabla = {
  GENERANDO: [false, false, false],
  GENERADA: [true, false, true],
  ENVIADA: [false, true, false],
  ANULADA: [false, false, false],
  ERROR: [false, false, false],
};

test('los 5 estados de docs/DATOS.md', () => {
  assert.deepEqual(ESTADOS, Object.keys(tabla));
});

for (const [estado, [enviar, reenviar, anular]] of Object.entries(tabla)) {
  test(`transiciones desde ${estado}`, () => {
    assert.equal(puedeEnviar(estado), enviar);
    assert.equal(puedeReenviar(estado), reenviar);
    assert.equal(puedeAnular(estado), anular);
  });
}

test('tolera mayúsculas y espacios; rechaza vacíos y desconocidos', () => {
  assert.equal(puedeEnviar(' generada '), true);
  for (const e of ['', null, undefined, 'BORRADOR']) {
    assert.equal(puedeEnviar(e) || puedeReenviar(e) || puedeAnular(e), false);
  }
});

test('textoEstado en palabras', () => {
  assert.equal(textoEstado('COT-2026-0001', 'ANULADA'), 'La cotización COT-2026-0001 está anulada.');
  assert.equal(textoEstado('COT-2026-0001', 'GENERANDO'), 'La cotización COT-2026-0001 está en proceso.');
});
