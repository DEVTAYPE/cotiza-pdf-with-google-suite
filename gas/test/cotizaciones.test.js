const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(
  global,
  require('../src/Validacion.js'), require('../src/Seguridad.js'), require('../src/Calculos.js'), require('../src/Hojas.js'),
  require('../src/Respuesta.js'), require('../src/Main.js'),
);
const { validarGenerar, respuestaCotizacion, buscarFila, filaACotizacion } = require('../src/Cotizaciones.js');

const IDEM = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const valido = () => ({
  cliente: { tipo_doc: 'DNI', num_doc: '12345678', nombre: 'Ana Pérez', correo: 'ana@correo.pe' },
  items: [{ descripcion: 'Servicio', unidad: 'und', cantidad: 2, precio_unitario: 5000 }],
  notas: '  Entrega   en 3 días ',
  idempotencia: IDEM.toUpperCase(),
});

test('validarGenerar acepta datos válidos y normaliza', () => {
  const r = validarGenerar(valido());
  assert.equal(r.ok, true);
  assert.equal(r.valor.notas, 'Entrega en 3 días');
  assert.equal(r.valor.idempotencia, IDEM);
  assert.equal(r.valor.cliente.telefono, '');
  assert.deepEqual(r.valor.items, [{ codigo: '', descripcion: 'Servicio', unidad: 'und', cantidad: 2, precio_unitario: 5000 }]);
});

test('validarGenerar ignora los totales que mande el cliente', () => {
  const d = { ...valido(), subtotal: 1, igv: 2, total: 3 };
  d.items[0].importe = 999;
  const r = validarGenerar(d);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.valor).sort(), ['cliente', 'idempotencia', 'items', 'notas']);
  assert.ok(!('importe' in r.valor.items[0]));
});

test('validarGenerar exige idempotencia UUID v4', () => {
  for (const idempotencia of [undefined, '', 'abc', 123, '11111111-2222-1333-8444-555555555555']) {
    const r = validarGenerar({ ...valido(), idempotencia });
    assert.equal(r.ok, false);
    assert.ok(r.campos.idempotencia, String(idempotencia));
  }
});

test('validarGenerar: notas opcionales, texto y hasta 500 caracteres', () => {
  assert.equal(validarGenerar({ ...valido(), notas: undefined }).valor.notas, '');
  assert.equal(validarGenerar({ ...valido(), notas: 'x'.repeat(500) }).ok, true);
  assert.ok(validarGenerar({ ...valido(), notas: 'x'.repeat(501) }).campos.notas);
  assert.ok(validarGenerar({ ...valido(), notas: 42 }).campos.notas);
});

test('validarGenerar nombra los campos del cliente y de los ítems', () => {
  const r = validarGenerar({ ...valido(), cliente: { tipo_doc: 'DNI', num_doc: '1', nombre: 'A', correo: 'x' }, items: [{ descripcion: '', unidad: 'und', cantidad: 0, precio_unitario: 1 }] });
  assert.equal(r.ok, false);
  assert.ok(r.campos['cliente.num_doc'] && r.campos['cliente.nombre'] && r.campos['cliente.correo']);
  assert.ok(r.campos['items[0].descripcion'] && r.campos['items[0].cantidad']);
  assert.ok(validarGenerar({ ...valido(), cliente: null }).campos.cliente);
  assert.ok(validarGenerar({ ...valido(), items: [] }).campos.items);
});

test('respuestaCotizacion arma la URL de vista previa', () => {
  const r = respuestaCotizacion({ numero: 'COT-2026-0001', estado: 'GENERADA', subtotal: 100, igv: 18, total: 118, pdf_id: 'abc_123-X', pdf_url: 'https://drive.google.com/file/d/abc_123-X/view' });
  assert.deepEqual(r, {
    numero: 'COT-2026-0001', estado: 'GENERADA', subtotal: 100, igv: 18, total: 118, pdf_id: 'abc_123-X',
    pdf_url: 'https://drive.google.com/file/d/abc_123-X/view',
    pdf_vista_previa_url: 'https://drive.google.com/file/d/abc_123-X/preview',
  });
});

test('respuestaCotizacion sin PDF todavía (GENERANDO)', () => {
  const r = respuestaCotizacion({ numero: 'COT-2026-0001', estado: 'GENERANDO', subtotal: 1, igv: 0, total: 1, pdf_id: '', pdf_url: '' });
  assert.equal(r.pdf_vista_previa_url, '');
  assert.equal(r.pdf_id, '');
});

const tabla = () => {
  const encabezados = ESQUEMA.Cotizaciones;
  const indice = indiceColumnas(encabezados);
  const fila = (o) => encabezados.map((c) => (c in o ? o[c] : ''));
  return {
    indice,
    filas: [
      fila({ numero: 'COT-2026-0001', idempotencia: IDEM, estado: 'generada', subtotal: 1000.5, igv: 180.09, total: 1180.59, reenvios: '' }),
      fila({ numero: 'COT-2026-0002', idempotencia: 'otra', estado: 'ENVIADA', subtotal: 0.1, igv: 0.02, total: 0.12, reenvios: 2 }),
    ],
  };
};

test('buscarFila por idempotencia (sin distinguir mayúsculas) y por número', () => {
  const t = tabla();
  assert.equal(buscarFila(t, 'idempotencia', IDEM.toUpperCase()), 0);
  assert.equal(buscarFila(t, 'numero', 'COT-2026-0002'), 1);
  assert.equal(buscarFila(t, 'numero', 'COT-2026-0003'), -1);
  assert.throws(() => buscarFila({ indice: {}, filas: [] }, 'numero', 'x'));
});

test('filaACotizacion convierte montos a céntimos y normaliza estado', () => {
  const t = tabla();
  const c = filaACotizacion(t.indice, t.filas[0]);
  assert.equal(c.subtotal, 100050);
  assert.equal(c.igv, 18009);
  assert.equal(c.total, 118059);
  assert.equal(c.estado, 'GENERADA');
  assert.equal(c.reenvios, 0);
  assert.equal(filaACotizacion(t.indice, t.filas[1]).reenvios, 2);
  assert.equal(filaACotizacion(t.indice, t.filas[1]).total, 12);
});

// ---- Tramo B: validación y acciones con dobles ----

Object.assign(global, require('../src/Correlativo.js'), require('../src/Estados.js'), require('../src/Formato.js'), require('../src/Plantilla.js'));
global.RE_NUMERO_COTIZACION = /^COT-(\d{4})-(\d{4})$/;
const { validarNumero, validarReenviar } = require('../src/Cotizaciones.js');

test('validarNumero normaliza y rechaza formatos inválidos', () => {
  assert.deepEqual(validarNumero(' cot-2026-0001 '), { ok: true, campos: {}, valor: 'COT-2026-0001' });
  for (const n of [undefined, '', 'COT-2026-1', 'COT-26-0001', 12, 'COT-2026-0001x']) assert.ok(validarNumero(n).campos.numero, String(n));
});

test('validarReenviar exige confirmar === true', () => {
  assert.equal(validarReenviar({ numero: 'COT-2026-0001', confirmar: true }).valor, 'COT-2026-0001');
  for (const confirmar of [undefined, false, 'true', 1, 'si']) {
    const r = validarReenviar({ numero: 'COT-2026-0001', confirmar });
    assert.equal(r.ok, false);
    assert.ok(r.campos.confirmar, String(confirmar));
  }
  assert.ok(validarReenviar({ confirmar: true }).campos.numero);
});

// Hoja Cotizaciones en memoria + LockService, MailApp y DriveApp falsos.
function prepararHoja(filas) {
  const encabezados = ESQUEMA.Cotizaciones;
  const datos = filas.map((o) => encabezados.map((c) => (c in o ? o[c] : '')));
  const escritos = [];
  const hoja = { getRange: (f, c) => ({ setValue: (v) => { datos[f - 2][c - 1] = v; escritos.push([f, encabezados[c - 1], v]); } }) };
  const candado = { liberado: 0, waitLock() {}, releaseLock() { this.liberado++; } };
  const correos = [];
  Object.assign(global, {
    LockService: { getScriptLock: () => candado },
    leerTabla: () => ({ hoja, indice: indiceColumnas(encabezados), filas: datos }),
    obtenerConfig: () => ({ SIMBOLO: 'S/', EMPRESA_NOMBRE: 'ABC LIMA', EMPRESA_CORREO: 'hola@abc.pe', CORREO_COPIA: 'yo@abc.pe', TEXTO_PRIVACIDAD: 'p' }),
    MailApp: { cuota: 100, getRemainingDailyQuota() { return this.cuota; }, sendEmail: (o) => correos.push(o) },
    DriveApp: { getFileById: (id) => ({ getBlob: () => ({ pdf: id }) }) },
    ZONA_HORARIA: 'America/Lima',
    Utilities: { formatDate: () => '30/11/2026' },
    fechaAIso: () => '2026-11-30T22:00:00-05:00',
  });
  return { datos, escritos, candado, correos };
}
const fila = (estado, extra = {}) => ({
  numero: 'COT-2026-0001', estado, cliente_nombre: 'Ana', cliente_correo: 'ana@correo.pe', total: 118, reenvios: 0,
  precios_incluyen_igv: 'NO', pdf_id: 'pdf1', fecha: new Date(), valido_hasta: new Date(), ...extra,
});
const { enviarCotizacion, reenviarCotizacion, anularCotizacion } = (() => {
  const m = require('../src/Cotizaciones.js');
  Object.assign(global, m, require('../src/Correo.js'));
  return { enviarCotizacion: global.enviarCotizacion, reenviarCotizacion: global.reenviarCotizacion, anularCotizacion: global.anularCotizacion };
})();
const codigoDe = (fn) => { try { fn(); return 'OK'; } catch (e) { return e.codigo || e.message; } };

test('enviar una GENERADA: correo con PDF, bcc, name y replyTo; queda ENVIADA', () => {
  const h = prepararHoja([fila('GENERADA')]);
  const r = global.enviarCotizacion('COT-2026-0001');
  assert.deepEqual(r, { numero: 'COT-2026-0001', estado: 'ENVIADA', enviada_en: '2026-11-30T22:00:00-05:00', correo: 'ana@correo.pe' });
  assert.equal(h.correos.length, 1);
  const c = h.correos[0];
  assert.equal(c.to, 'ana@correo.pe');
  assert.equal(c.bcc, 'yo@abc.pe');
  assert.equal(c.name, 'ABC LIMA');
  assert.equal(c.replyTo, 'hola@abc.pe');
  assert.equal(c.subject, 'Cotización COT-2026-0001 · ABC LIMA');
  assert.deepEqual(c.attachments, [{ pdf: 'pdf1' }]);
  assert.deepEqual(h.escritos.map((e) => e[1]), ['estado', 'enviada_en']);
  assert.equal(h.escritos[0][2], 'ENVIADA');
  assert.equal(h.candado.liberado, 1);
});

test('enviar dos veces → YA_ENVIADA sin segundo correo', () => {
  const h = prepararHoja([fila('GENERADA')]);
  global.enviarCotizacion('COT-2026-0001');
  assert.equal(codigoDe(() => global.enviarCotizacion('COT-2026-0001')), 'YA_ENVIADA');
  assert.equal(h.correos.length, 1);
  assert.equal(h.candado.liberado, 2);
});

test('enviar en otros estados → ESTADO_INVALIDO; número inexistente → NO_ENCONTRADO', () => {
  for (const e of ['GENERANDO', 'ANULADA', 'ERROR']) {
    const h = prepararHoja([fila(e)]);
    assert.equal(codigoDe(() => global.enviarCotizacion('COT-2026-0001')), 'ESTADO_INVALIDO', e);
    assert.equal(h.correos.length, 0);
  }
  prepararHoja([fila('GENERADA')]);
  assert.equal(codigoDe(() => global.enviarCotizacion('COT-2026-0009')), 'NO_ENCONTRADO');
});

test('cuota menor que los destinatarios → CUOTA_AGOTADA sin enviar ni cambiar estado', () => {
  const h = prepararHoja([fila('GENERADA')]);
  global.MailApp.cuota = 1; // cliente + copia = 2
  assert.equal(codigoDe(() => global.enviarCotizacion('COT-2026-0001')), 'CUOTA_AGOTADA');
  assert.equal(h.correos.length, 0);
  assert.equal(h.escritos.length, 0);
});

test('Google rechaza por límite al enviar → CUOTA_AGOTADA y sigue GENERADA', () => {
  const h = prepararHoja([fila('GENERADA')]);
  global.MailApp.sendEmail = () => { throw new Error('Service invoked too many times for one day: email.'); };
  assert.equal(codigoDe(() => global.enviarCotizacion('COT-2026-0001')), 'CUOTA_AGOTADA');
  assert.equal(h.escritos.length, 0);
});

test('reenviar una ENVIADA suma 1 a reenvios; en otro estado → ESTADO_INVALIDO', () => {
  const h = prepararHoja([fila('ENVIADA', { reenvios: 2 })]);
  const r = global.reenviarCotizacion('COT-2026-0001');
  assert.equal(r.reenvios, 3);
  assert.equal(r.estado, 'ENVIADA');
  assert.deepEqual(h.escritos.map((e) => e[1]), ['reenvios', 'ultimo_reenvio_en']);
  assert.equal(h.correos.length, 1);
  prepararHoja([fila('GENERADA')]);
  assert.equal(codigoDe(() => global.reenviarCotizacion('COT-2026-0001')), 'ESTADO_INVALIDO');
});

test('anular: solo GENERADA → ANULADA, sin tocar el PDF', () => {
  const h = prepararHoja([fila('GENERADA')]);
  assert.deepEqual(global.anularCotizacion('COT-2026-0001'), { numero: 'COT-2026-0001', estado: 'ANULADA' });
  assert.deepEqual(h.escritos, [[2, 'estado', 'ANULADA']]);
  for (const e of ['ENVIADA', 'ANULADA', 'GENERANDO', 'ERROR']) {
    prepararHoja([fila(e)]);
    assert.equal(codigoDe(() => global.anularCotizacion('COT-2026-0001')), 'ESTADO_INVALIDO', e);
  }
});
