const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(global, require('../src/Seguridad.js'));
const { calcularSiguienteNumero, siguienteNumero } = require('../src/Correlativo.js');

test('primer número del año', () => {
  assert.equal(calcularSiguienteNumero([], 2026), 'COT-2026-0001');
});

test('toma el mayor del año, no el último', () => {
  assert.equal(calcularSiguienteNumero(['COT-2026-0003', 'COT-2026-0010', 'COT-2026-0007'], 2026), 'COT-2026-0011');
});

test('se reinicia cada año e ignora otros años', () => {
  assert.equal(calcularSiguienteNumero(['COT-2025-0150', 'COT-2025-0151'], 2026), 'COT-2026-0001');
  assert.equal(calcularSiguienteNumero(['COT-2025-0150', 'COT-2026-0002'], 2026), 'COT-2026-0003');
});

test('ignora valores mal formados', () => {
  assert.equal(calcularSiguienteNumero(['', null, undefined, 42, 'COT-2026-99', 'cot-2026-0500', 'COT-2026-0004 '], 2026), 'COT-2026-0005');
});

test('rellena con ceros a 4 dígitos', () => {
  assert.equal(calcularSiguienteNumero(['COT-2026-0099'], 2026), 'COT-2026-0100');
  assert.equal(calcularSiguienteNumero(['COT-2026-0999'], 2026), 'COT-2026-1000');
});

test('lanza si se agota el correlativo o el año es inválido', () => {
  assert.throws(() => calcularSiguienteNumero(['COT-2026-9999'], 2026));
  assert.throws(() => calcularSiguienteNumero([], 26));
  assert.throws(() => calcularSiguienteNumero([], '2026'));
});

// ---- siguienteNumero con dobles de LockService y de la hoja ----

function preparar(numeros) {
  const candado = { esperas: [], liberado: 0, waitLock(ms) { this.esperas.push(ms); }, releaseLock() { this.liberado++; } };
  global.LockService = { getScriptLock: () => candado };
  global.leerTabla = () => ({ indice: { numero: 0 }, filas: numeros.map((n) => [n, 'otra']) });
  return candado;
}

test('siguienteNumero espera el candado 10 s y lo libera', () => {
  const candado = preparar(['COT-2026-0001']);
  let reservado = null;
  assert.equal(siguienteNumero(2026, (n) => { reservado = n; }), 'COT-2026-0002');
  assert.equal(reservado, 'COT-2026-0002');
  assert.deepEqual(candado.esperas, [10000]);
  assert.equal(candado.liberado, 1);
});

test('siguienteNumero libera el candado aunque falle', () => {
  const candado = preparar([]);
  assert.throws(() => siguienteNumero(2026, () => { throw new Error('falla al escribir'); }));
  assert.equal(candado.liberado, 1);
});
