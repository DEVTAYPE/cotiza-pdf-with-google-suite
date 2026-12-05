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
Object.assign(global, require('../src/Firma.js'), require('../src/Respuesta.js'), require('../src/Validacion.js'));
const { procesar, ACCIONES } = require('../src/Main.js');

const SECRETO = 'prueba';
const AHORA = 1_800_000_000_000;
const NONCE = '11111111-2222-4333-8444-555555555555';

function cacheFalsa() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? m.get(k) : null), put: (k, v) => m.set(k, v) };
}
function entorno(extra = {}) {
  const registros = [];
  return { secreto: SECRETO, cache: cacheFalsa(), ahora: AHORA, registros, registrar: (...a) => registros.push(a), ...extra };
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
  assert.equal(codigo(procesar(cuerpo({ ...base, accion: 'catalogo.guardar' }), entorno())), 'ACCION_DESCONOCIDA');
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

// ---- Acciones de la Fase 2 ----

let n = 0;
const nonce = () => `11111111-2222-4333-8444-${String(++n).padStart(12, '0')}`;
const llamar = (accion, datos, e = entorno()) => procesar(cuerpo({ accion, datos, ts: AHORA, nonce: nonce() }), e);

test('acciones de la Fase 2 registradas', () => {
  for (const a of ['config.obtener', 'catalogo.listar', 'clientes.buscar', 'clientes.guardar']) assert.equal(typeof ACCIONES[a], 'function', a);
});

test('clientes.guardar con DNI de 7 dígitos → DATOS_INVALIDOS con campos.num_doc, sin tocar la hoja', () => {
  global.guardarCliente = () => assert.fail('no debe escribir');
  const e = entorno();
  const r = llamar('clientes.guardar', { cliente: { tipo_doc: 'DNI', num_doc: '1234567', nombre: 'Ana Pérez', correo: 'ana@correo.pe' } }, e);
  assert.equal(codigo(r), 'DATOS_INVALIDOS');
  assert.equal(r.error.campos.num_doc, 'El DNI debe tener 8 dígitos.');
  // El Log solo guarda nombres de campos, nunca valores.
  assert.deepEqual(e.registros[0].slice(0, 3), ['WARN', 'clientes.guardar', 'DATOS_INVALIDOS']);
  assert.ok(!JSON.stringify(e.registros).includes('1234567'));
  assert.ok(!JSON.stringify(e.registros).includes('Ana'));
});

test('clientes.guardar sin cliente → DATOS_INVALIDOS con campos.cliente', () => {
  assert.ok(llamar('clientes.guardar', {}).error.campos.cliente);
});

test('clientes.guardar válido pasa el cliente normalizado', () => {
  let recibido;
  global.guardarCliente = (c) => { recibido = c; return { cliente: { id: 'x' }, creado: true }; };
  const r = llamar('clientes.guardar', { cliente: { tipo_doc: 'dni', num_doc: '12345678', nombre: ' Ana ', correo: 'ANA@X.PE' } });
  assert.equal(codigo(r), 'OK');
  assert.deepEqual(recibido, { tipo_doc: 'DNI', num_doc: '12345678', nombre: 'Ana', correo: 'ana@x.pe', telefono: '' });
});

test('clientes.buscar con 1 carácter → DATOS_INVALIDOS con campos.texto', () => {
  global.buscarClientes = () => assert.fail('no debe buscar');
  assert.ok(llamar('clientes.buscar', { texto: 'a' }).error.campos.texto);
});

test('excepción en una acción → ERROR_INTERNO genérico y registro en Log', () => {
  global.listarCatalogo = () => { throw new Error('Falta la hoja Catalogo. Ejecuta instalar().'); };
  const e = entorno();
  const r = llamar('catalogo.listar', {}, e);
  assert.deepEqual(r, { ok: false, error: { codigo: 'ERROR_INTERNO', mensaje: MENSAJES.ERROR_INTERNO } });
  assert.equal(e.registros.length, 1);
  assert.deepEqual(e.registros[0].slice(0, 3), ['ERROR', 'catalogo.listar', 'ERROR_INTERNO']);
  assert.match(e.registros[0][4], /Falta la hoja Catalogo/);
});

test('config.obtener devuelve la versión pública', () => {
  global.obtenerConfig = () => ({ PLANTILLA_DOC_ID: 'secreto', MONEDA: 'PEN', IGV_PORCENTAJE: 18 });
  global.configPublica = require('../src/Config.js').configPublica;
  const r = llamar('config.obtener', {});
  assert.equal(r.datos.moneda, 'PEN');
  assert.ok(!JSON.stringify(r).includes('secreto'));
});

// ---- Fase 3 ----

const IDEM = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const datosGenerar = () => ({
  cliente: { tipo_doc: 'DNI', num_doc: '12345678', nombre: 'Ana Pérez', correo: 'ana@correo.pe' },
  items: [{ descripcion: 'Servicio', unidad: 'und', cantidad: 1, precio_unitario: 100 }],
  idempotencia: IDEM,
});

test('cotizacion.generar con datos inválidos → DATOS_INVALIDOS sin generar', () => {
  Object.assign(global, require('../src/Cotizaciones.js'), { RE_UUID_V4: require('../src/Main.js').RE_UUID_V4 });
  global.generarCotizacion = () => assert.fail('no debe generar');
  const e = entorno();
  const r = llamar('cotizacion.generar', { ...datosGenerar(), idempotencia: 'x' }, e);
  assert.equal(codigo(r), 'DATOS_INVALIDOS');
  assert.ok(r.error.campos.idempotencia);
  assert.ok(!JSON.stringify(e.registros).includes('Ana'));
});

test('cotizacion.generar válido pasa los datos normalizados', () => {
  let recibido;
  global.generarCotizacion = (v) => { recibido = v; return { numero: 'COT-2026-0001' }; };
  const r = llamar('cotizacion.generar', { ...datosGenerar(), total: 1 });
  assert.equal(codigo(r), 'OK');
  assert.equal(recibido.idempotencia, IDEM);
  assert.equal(recibido.items[0].precio_unitario, 100);
});

test('errorNegocio → su código, mensaje propio y registro WARN', () => {
  const { errorNegocio } = require('../src/Main.js');
  global.generarCotizacion = () => { throw errorNegocio('ESTADO_INVALIDO'); };
  const e = entorno();
  const r = llamar('cotizacion.generar', datosGenerar(), e);
  assert.deepEqual(r, { ok: false, error: { codigo: 'ESTADO_INVALIDO', mensaje: MENSAJES.ESTADO_INVALIDO } });
  assert.deepEqual(e.registros[0].slice(0, 3), ['WARN', 'cotizacion.generar', 'ESTADO_INVALIDO']);
});

test('ERROR_INTERNO con mensaje claro y ya registrado no se registra dos veces', () => {
  const { errorNegocio } = require('../src/Main.js');
  global.generarCotizacion = () => { throw errorNegocio('ERROR_INTERNO', 'No pudimos generar el PDF de la cotización COT-2026-0001. Inténtalo de nuevo.', true); };
  const e = entorno();
  const r = llamar('cotizacion.generar', datosGenerar(), e);
  assert.equal(codigo(r), 'ERROR_INTERNO');
  assert.match(r.error.mensaje, /COT-2026-0001/);
  assert.equal(e.registros.length, 0);
});

test('acciones de la Fase 3 registradas', () => {
  for (const a of ['cotizacion.generar', 'cotizacion.enviar', 'cotizacion.reenviar', 'cotizacion.anular', 'cotizaciones.listar']) assert.equal(typeof ACCIONES[a], 'function', a);
});

test('cotizacion.reenviar sin confirmar: true → DATOS_INVALIDOS sin reenviar', () => {
  global.RE_NUMERO_COTIZACION = /^COT-(\d{4})-(\d{4})$/;
  global.reenviarCotizacion = () => assert.fail('no debe reenviar');
  const r = llamar('cotizacion.reenviar', { numero: 'COT-2026-0001', confirmar: 'true' });
  assert.equal(codigo(r), 'DATOS_INVALIDOS');
  assert.ok(r.error.campos.confirmar);
});

test('cotizacion.enviar con número mal formado → DATOS_INVALIDOS', () => {
  global.enviarCotizacion = () => assert.fail('no debe enviar');
  assert.ok(llamar('cotizacion.enviar', { numero: 'COT-1' }).error.campos.numero);
});
