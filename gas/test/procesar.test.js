const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');

// Dobles de los globales de Apps Script.
global.Utilities = {
  Charset: { UTF_8: 'UTF-8' },
  computeHmacSha256Signature(valor, clave) {
    return Array.from(createHmac('sha256', clave).update(valor, 'utf8').digest(), (b) => (b > 127 ? b - 256 : b));
  },
  formatDate() {
    return '2026-01-01T09:00:00.000-05:00';
  },
};
// En Apps Script todos los archivos comparten el ámbito global; aquí lo simulamos.
Object.assign(global, require('../src/Firma.js'), require('../src/Respuesta.js'));
const { procesar } = require('../src/Main.js');

const SECRETO = 'prueba';
const AHORA = 1_800_000_000_000;
const NONCE = '11111111-2222-4333-8444-555555555555';

function cacheFalsa() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? m.get(k) : null), put: (k, v) => m.set(k, v) };
}
function entorno(extra = {}) {
  return { secreto: SECRETO, cache: cacheFalsa(), ahora: AHORA, ...extra };
}
function cuerpo(obj, secreto = SECRETO) {
  const payload = JSON.stringify(obj);
  return JSON.stringify({ payload, firma: createHmac('sha256', secreto).update(payload).digest('hex') });
}
const base = { accion: 'ping', datos: {}, ts: AHORA, nonce: NONCE };
const codigo = (r) => (r.ok ? 'OK' : r.error.codigo);

test('ping válido responde pong con hora de Lima', () => {
  const r = procesar(cuerpo(base), entorno());
  assert.deepEqual(r, { ok: true, datos: { pong: true, hora: '2026-01-01T09:00:00.000-05:00' } });
});

test('firma de otro secreto → FIRMA_INVALIDA', () => {
  assert.equal(codigo(procesar(cuerpo(base, 'otro'), entorno())), 'FIRMA_INVALIDA');
});

test('cuerpo vacío o mal formado → FIRMA_INVALIDA', () => {
  assert.equal(codigo(procesar('', entorno())), 'FIRMA_INVALIDA');
  assert.equal(codigo(procesar('{"payload":1}', entorno())), 'FIRMA_INVALIDA');
});

test('ts fuera de ventana → PETICION_VENCIDA', () => {
  assert.equal(codigo(procesar(cuerpo({ ...base, ts: AHORA - 300001 }), entorno())), 'PETICION_VENCIDA');
  assert.equal(codigo(procesar(cuerpo({ ...base, ts: AHORA + 300000 }), entorno())), 'OK');
});

test('mismo sobre dos veces → PETICION_REPETIDA', () => {
  const e = entorno();
  const c = cuerpo(base);
  assert.equal(codigo(procesar(c, e)), 'OK');
  assert.equal(codigo(procesar(c, e)), 'PETICION_REPETIDA');
});

test('acción no registrada → ACCION_DESCONOCIDA', () => {
  assert.equal(codigo(procesar(cuerpo({ ...base, accion: 'cotizacion.generar' }), entorno())), 'ACCION_DESCONOCIDA');
  assert.equal(codigo(procesar(cuerpo({ ...base, accion: 'toString' }), entorno())), 'ACCION_DESCONOCIDA');
});

test('datos que no son objeto → DATOS_INVALIDOS con campos', () => {
  const r = procesar(cuerpo({ ...base, datos: [] }), entorno());
  assert.equal(codigo(r), 'DATOS_INVALIDOS');
  assert.ok(r.error.campos.datos);
});

test('sin HMAC_SECRETO → ERROR_INTERNO', () => {
  const original = console.error;
  console.error = () => {};
  try {
    assert.equal(codigo(procesar(cuerpo(base), entorno({ secreto: null }))), 'ERROR_INTERNO');
  } finally {
    console.error = original;
  }
});
