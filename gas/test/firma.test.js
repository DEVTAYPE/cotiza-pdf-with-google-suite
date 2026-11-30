const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');

// Doble de Utilities: igual que Apps Script, devuelve bytes CON SIGNO (-128..127).
global.Utilities = {
  Charset: { UTF_8: 'UTF-8' },
  computeHmacSha256Signature(valor, clave) {
    return Array.from(createHmac('sha256', clave).update(valor, 'utf8').digest(), (b) => (b > 127 ? b - 256 : b));
  },
};

const { bytesAHex, calcularFirma, compararSeguro } = require('../src/Firma.js');

const SECRETO = 'prueba';
const PAYLOAD = '{"accion":"ping","datos":{},"ts":0,"nonce":"00000000-0000-4000-8000-000000000000"}';
const ESPERADO = createHmac('sha256', SECRETO).update(PAYLOAD, 'utf8').digest('hex');

test('el vector fijo produce el mismo hex que web (node:crypto)', () => {
  assert.equal(calcularFirma(SECRETO, PAYLOAD), ESPERADO);
});

test('bytes negativos se convierten bien', () => {
  assert.equal(bytesAHex([-1, -128, 0, 1, 15, 16, 127]), 'ff8000010f107f');
});

test('compararSeguro rechaza firmas de distinto largo', () => {
  assert.equal(compararSeguro(ESPERADO, ESPERADO.slice(0, -1)), false);
  assert.equal(compararSeguro('', 'a'), false);
});

test('compararSeguro acepta iguales y rechaza un carácter distinto', () => {
  assert.equal(compararSeguro(ESPERADO, ESPERADO), true);
  const otro = ESPERADO.slice(0, -1) + (ESPERADO.at(-1) === '0' ? '1' : '0');
  assert.equal(compararSeguro(ESPERADO, otro), false);
});

test('compararSeguro rechaza valores que no son string', () => {
  assert.equal(compararSeguro(undefined, ESPERADO), false);
});
