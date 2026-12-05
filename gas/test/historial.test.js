const { test } = require('node:test');
const assert = require('node:assert/strict');

global.ZONA_HORARIA = 'America/Lima';
global.Utilities = { formatDate: (d) => 'ISO:' + d.getTime() };
Object.assign(global, require('../src/Validacion.js'), require('../src/Seguridad.js'), require('../src/Calculos.js'), require('../src/Hojas.js'));
Object.assign(global, require('../src/Clientes.js'), require('../src/Cotizaciones.js'));
const { validarListar, filtrarCotizaciones, itemHistorial, listarCotizaciones } = require('../src/Historial.js');
global.limpiarCacheDocumentos = require('../src/Historial.js').limpiarCacheDocumentos;
const { filasPrueba } = require('../src/Prueba.js');

const base = { q: '', estado: '', pagina: 1, por_pagina: 20 };

test('validarListar: valores por defecto', () => {
  assert.deepEqual(validarListar({}), { ok: true, campos: {}, valor: base });
  assert.deepEqual(validarListar({ q: '', estado: null, pagina: '', por_pagina: undefined }).valor, base);
});

test('validarListar normaliza la búsqueda y el estado', () => {
  const r = validarListar({ q: '  José   García ', estado: ' enviada ', pagina: 2, por_pagina: 50 });
  assert.deepEqual(r.valor, { q: 'José García', estado: 'ENVIADA', pagina: 2, por_pagina: 50 });
  for (const estado of ['GENERADA', 'ENVIADA', 'ANULADA', 'ERROR']) assert.equal(validarListar({ estado }).ok, true);
});

test('validarListar rechaza datos fuera de regla', () => {
  assert.ok(validarListar({ q: 'x'.repeat(101) }).campos.q);
  assert.equal(validarListar({ q: 'x'.repeat(100) }).ok, true);
  assert.ok(validarListar({ q: 42 }).campos.q);
  for (const estado of ['GENERANDO', 'TODAS', 'x', 1]) assert.ok(validarListar({ estado }).campos.estado, String(estado));
  for (const pagina of [0, -1, 1.5, '2', NaN, Infinity]) assert.ok(validarListar({ pagina }).campos.pagina, String(pagina));
  for (const por_pagina of [0, 51, 2.5, '20']) assert.ok(validarListar({ por_pagina }).campos.por_pagina, String(por_pagina));
  assert.equal(validarListar({ por_pagina: 1 }).ok, true);
});

// 25 cotizaciones ficticias, como las convierte filaACotizacion (montos en céntimos).
const ahora = new Date('2026-12-05T12:00:00-05:00');
const prueba = filasPrueba(ahora);
const cotizaciones = prueba.cotizaciones.map((c) => ({ ...c, total: solesACentimos(c.total) }));
const docs = Object.fromEntries(prueba.clientes.map((c) => [c.id, c.num_doc]));
const listar = (f) => filtrarCotizaciones(cotizaciones, docs, { ...base, ...f });

test('25 registros: la página 1 trae 20 y la 2 trae 5', () => {
  const p1 = listar({ pagina: 1 });
  assert.equal(p1.items.length, 20);
  assert.equal(p1.total, 25);
  assert.equal(p1.paginas, 2);
  const p2 = listar({ pagina: 2 });
  assert.equal(p2.items.length, 5);
  assert.equal(p2.pagina, 2);
  const p3 = listar({ pagina: 3 });
  assert.deepEqual(p3.items, []);
  assert.equal(p3.paginas, 2);
});

test('orden: la más reciente primero; empate → la de más abajo en la hoja', () => {
  const p = listar({});
  assert.equal(p.items[0].numero, 'COT-PRUEBA-0025');
  assert.equal(p.items[19].numero, 'COT-PRUEBA-0006');
  assert.equal(listar({ pagina: 2 }).items[4].numero, 'COT-PRUEBA-0001');
  const f = new Date('2026-12-01T10:00:00-05:00');
  const r = filtrarCotizaciones([{ numero: 'A', fecha: f, estado: 'GENERADA' }, { numero: 'B', fecha: f, estado: 'GENERADA' }, { numero: 'C', fecha: '', estado: 'GENERADA' }], {}, base);
  assert.deepEqual(r.items.map((c) => c.numero), ['B', 'A', 'C']);
});

test('buscar "garcia" encuentra "García" sin distinguir tildes ni mayúsculas', () => {
  const r = listar({ q: 'garcia' });
  assert.equal(r.total, 5);
  assert.ok(r.items.every((c) => c.cliente_nombre === 'José García Pérez'));
  assert.equal(listar({ q: 'GARCÍA' }).total, 5);
  assert.equal(listar({ q: 'nahui' }).total, 5);
});

test('buscar por número exacto devuelve solo esa cotización', () => {
  const r = listar({ q: 'COT-PRUEBA-0007' });
  assert.equal(r.total, 1);
  assert.equal(r.items[0].numero, 'COT-PRUEBA-0007');
  assert.equal(listar({ q: 'cot-prueba-0007' }).total, 1);
});

test('busca también por el documento del cliente', () => {
  const r = listar({ q: 'prueba-03' });
  assert.equal(r.total, 5);
  assert.ok(r.items.every((c) => c.cliente_id === 'prueba-cliente-03'));
});

test('el filtro de estado muestra solo ese estado y se combina con la búsqueda', () => {
  const r = listar({ estado: 'ENVIADA' });
  assert.ok(r.total > 0);
  assert.ok(r.items.every((c) => c.estado === 'ENVIADA'));
  const ambos = listar({ estado: 'ENVIADA', q: 'garcia' });
  assert.ok(ambos.items.every((c) => c.estado === 'ENVIADA' && c.cliente_nombre.includes('García')));
  assert.equal(listar({ estado: 'ERROR', q: 'COT-PRUEBA-0007' }).total, 0);
});

test('sin resultados: total 0 y una página', () => {
  assert.deepEqual(listar({ q: 'no existe' }), { items: [], total: 0, pagina: 1, paginas: 1 });
});

test('itemHistorial: solo los campos del contrato', () => {
  const c = cotizaciones.find((x) => x.estado === 'ENVIADA');
  const it = itemHistorial(c);
  assert.deepEqual(Object.keys(it).sort(), ['cliente_correo', 'cliente_nombre', 'enviada_en', 'estado', 'fecha', 'numero', 'pdf_url', 'reenvios', 'total'].sort());
  assert.equal(it.fecha, 'ISO:' + c.fecha.getTime());
  assert.equal(it.enviada_en, 'ISO:' + c.enviada_en.getTime());
  assert.equal(it.total, c.total);
  assert.equal(itemHistorial({ ...c, enviada_en: '', pdf_url: null, reenvios: '' }).enviada_en, '');
  assert.equal(itemHistorial({ ...c, pdf_url: null }).pdf_url, '');
  assert.equal(itemHistorial({ ...c, reenvios: '' }).reenvios, 0);
});

test('listarCotizaciones lee las hojas, convierte montos y busca por documento', () => {
  const encabezados = ESQUEMA.Cotizaciones;
  const fila = (o) => encabezados.map((col) => (col in o ? o[col] : ''));
  const f = new Date('2026-12-01T10:00:00-05:00');
  global.leerTabla = () => ({
    indice: indiceColumnas(encabezados),
    filas: [
      fila({ numero: 'COT-2026-0001', fecha: f, cliente_id: 'c1', cliente_nombre: 'Ana', total: 118, estado: 'enviada', reenvios: 1 }),
      fila({ numero: '', fecha: f }),
      fila({ numero: 'COT-2026-0002', fecha: new Date(f.getTime() + 1000), cliente_id: 'c2', cliente_nombre: 'Beto', total: 59.5, estado: 'GENERADA' }),
    ],
  });
  const memoria = new Map();
  global.CacheService = { getScriptCache: () => ({ get: (k) => memoria.get(k) ?? null, put: (k, v) => memoria.set(k, v), remove: (k) => memoria.delete(k) }) };
  let lecturasClientes = 0;
  global.filasComoObjetos = () => { lecturasClientes++; return [{ id: 'c1', num_doc: '12345678' }, { id: '', num_doc: '99' }]; };
  const r = listarCotizaciones({ ...base });
  assert.equal(lecturasClientes, 0, 'sin búsqueda no lee Clientes');
  assert.equal(r.total, 2);
  assert.deepEqual(r.items.map((i) => [i.numero, i.total, i.estado]), [['COT-2026-0002', 5950, 'GENERADA'], ['COT-2026-0001', 11800, 'ENVIADA']]);
  assert.equal(listarCotizaciones({ ...base, q: '1234' }).items[0].numero, 'COT-2026-0001');
  assert.equal(lecturasClientes, 1);
  // La segunda búsqueda toma los documentos de la caché.
  assert.equal(listarCotizaciones({ ...base, q: '1234' }).total, 1);
  assert.equal(lecturasClientes, 1);
  global.limpiarCacheDocumentos();
  listarCotizaciones({ ...base, q: '1234' });
  assert.equal(lecturasClientes, 2);
});
