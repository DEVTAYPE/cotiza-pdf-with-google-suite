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
