// Funciones puras de Hojas, Config, Catalogo y Clientes.
const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(global, require('../src/Hojas.js'), require('../src/Calculos.js'), require('../src/Seguridad.js'));
const { ESQUEMA, CONFIG_POR_DEFECTO, encabezadosFaltantes, clavesFaltantes, indiceColumnas, armarFila } = require('../src/Hojas.js');
const { interpretarConfig, configPublica } = require('../src/Config.js');
const { interpretarCatalogo } = require('../src/Catalogo.js');
const { normalizarBusqueda, filtrarClientes } = require('../src/Clientes.js');

// ---- Hojas ----

test('el esquema tiene las 6 hojas de docs/DATOS.md', () => {
  assert.deepEqual(Object.keys(ESQUEMA), ['Config', 'Catalogo', 'Clientes', 'Cotizaciones', 'Items', 'Log']);
  assert.equal(ESQUEMA.Cotizaciones.length, 20);
});

test('encabezadosFaltantes: vacío, completo y parcial', () => {
  assert.deepEqual(encabezadosFaltantes([], ['a', 'b']), ['a', 'b']);
  assert.deepEqual(encabezadosFaltantes(['a', 'b'], ['a', 'b']), []);
  assert.deepEqual(encabezadosFaltantes(['b', ' extra '], ['a', 'b', 'c']), ['a', 'c']);
});

test('armarFila respeta el orden real de las columnas y sanea', () => {
  const indice = indiceColumnas(['b', 'extra', 'a']);
  assert.deepEqual(armarFila(indice, 3, { a: '=1+1', b: 5 }), [5, '', "'=1+1"]);
  assert.deepEqual(armarFila(indice, 3, { a: 'nuevo' }, ['viejo-b', 'x', 'viejo-a']), ['viejo-b', 'x', 'nuevo']);
  assert.throws(() => armarFila(indice, 3, { c: 1 }));
});

test('clavesFaltantes no duplica ni pisa', () => {
  assert.equal(clavesFaltantes([]).length, 17);
  assert.deepEqual(clavesFaltantes(CONFIG_POR_DEFECTO.map((p) => p[0])), []);
  const faltan = clavesFaltantes(['MONEDA', ' IGV_PORCENTAJE ']).map((p) => p[0]);
  assert.equal(faltan.length, 15);
  assert.ok(!faltan.includes('MONEDA') && !faltan.includes('IGV_PORCENTAJE'));
});

test('valores por defecto de Config', () => {
  const d = Object.fromEntries(CONFIG_POR_DEFECTO);
  assert.equal(d.MONEDA, 'PEN');
  assert.equal(d.SIMBOLO, 'S/');
  assert.equal(d.IGV_PORCENTAJE, '18');
  assert.equal(d.PRECIOS_INCLUYEN_IGV, 'NO');
  assert.equal(d.VALIDEZ_DIAS, '15');
});

test('indiceColumnas', () => {
  assert.deepEqual(indiceColumnas(['id', ' nombre ', '', 'id']), { id: 0, nombre: 1 });
});

// ---- Config ----

const filasConfig = [
  ['EMPRESA_NOMBRE', 'Mi Empresa'],
  ['EMPRESA_RUC', '20123456789'],
  ['IGV_PORCENTAJE', '18'],
  ['PRECIOS_INCLUYEN_IGV', 'no'],
  ['VALIDEZ_DIAS', 15],
  ['PLANTILLA_DOC_ID', 'doc-secreto'],
  ['CARPETA_PDF_ID', 'carpeta-1'],
  ['CARPETA_RESPALDO_ID', 'carpeta-2'],
  ['CORREO_COPIA', 'copia@x.pe'],
];

test('interpretarConfig tipa los valores y usa los por defecto', () => {
  const cfg = interpretarConfig(filasConfig);
  assert.equal(cfg.IGV_PORCENTAJE, 18);
  assert.equal(cfg.PRECIOS_INCLUYEN_IGV, false);
  assert.equal(cfg.VALIDEZ_DIAS, 15);
  assert.equal(cfg.MONEDA, 'PEN');
  assert.equal(cfg.SIMBOLO, 'S/');
  assert.equal(cfg.EMPRESA_RUC, '20123456789');
  assert.equal(interpretarConfig([['PRECIOS_INCLUYEN_IGV', 'Sí']]).PRECIOS_INCLUYEN_IGV, true);
  assert.equal(interpretarConfig([['IGV_PORCENTAJE', '']]).IGV_PORCENTAJE, 18);
  assert.equal(interpretarConfig([]).IGV_PORCENTAJE, 18);
});

test('interpretarConfig rechaza valores inválidos', () => {
  assert.throws(() => interpretarConfig([['IGV_PORCENTAJE', 'dieciocho']]), /IGV_PORCENTAJE/);
  assert.throws(() => interpretarConfig([['IGV_PORCENTAJE', '150']]), /IGV_PORCENTAJE/);
  assert.throws(() => interpretarConfig([['PRECIOS_INCLUYEN_IGV', 'TAL VEZ']]), /PRECIOS_INCLUYEN_IGV/);
  assert.throws(() => interpretarConfig([['VALIDEZ_DIAS', '1.5']]), /VALIDEZ_DIAS/);
});

test('configPublica nunca expone IDs ni correo de copia', () => {
  const pub = configPublica(interpretarConfig(filasConfig));
  const texto = JSON.stringify(pub);
  for (const prohibido of ['doc-secreto', 'carpeta-1', 'carpeta-2', 'copia@x.pe', 'PLANTILLA', 'CARPETA']) {
    assert.ok(!texto.includes(prohibido), prohibido);
  }
  assert.deepEqual(Object.keys(pub).sort(), [
    'condiciones', 'empresa', 'forma_pago', 'igv_porcentaje', 'moneda', 'precios_incluyen_igv', 'simbolo', 'validez_dias',
  ]);
  assert.equal(pub.empresa.nombre, 'Mi Empresa');
  assert.equal(pub.igv_porcentaje, 18);
});

// ---- Catálogo ----

test('interpretarCatalogo: solo activos y precio en céntimos', () => {
  const r = interpretarCatalogo([
    { codigo: 'A1', descripcion: 'Instalación', unidad: 'und', precio_unitario: 150.5, activo: 'SI' },
    { codigo: 'A2', descripcion: 'Viejo', unidad: 'und', precio_unitario: 10, activo: 'NO' },
    { codigo: 'A3', descripcion: 'Visita', unidad: 'hora', precio_unitario: 0, activo: ' si ' },
    { codigo: 'A4', descripcion: '', unidad: 'und', precio_unitario: 5, activo: 'SI' },
    { codigo: 'A5', descripcion: 'Sin precio', unidad: 'und', precio_unitario: '', activo: 'SI' },
    { codigo: 'A6', descripcion: 'Negativo', unidad: 'und', precio_unitario: -1, activo: 'SI' },
    { codigo: 'A7', descripcion: 'Texto', unidad: 'm', precio_unitario: '19.99', activo: 'SI' },
  ]);
  assert.deepEqual(r.items, [
    { codigo: 'A1', descripcion: 'Instalación', unidad: 'und', precio_unitario: 15050 },
    { codigo: 'A3', descripcion: 'Visita', unidad: 'hora', precio_unitario: 0 },
    { codigo: 'A7', descripcion: 'Texto', unidad: 'm', precio_unitario: 1999 },
  ]);
  assert.deepEqual(r.omitidas, ['A4', 'A5', 'A6']);
});

// ---- Clientes ----

test('normalizarBusqueda quita tildes y mayúsculas', () => {
  assert.equal(normalizarBusqueda('  JOSÉ  Muñoz '), 'jose munoz');
});

test('filtrarClientes busca en nombre y documento sin tildes ni mayúsculas', () => {
  const clientes = [
    { nombre: 'José Pérez', num_doc: '12345678' },
    { nombre: 'Constructora Andina SAC', num_doc: '20123456789' },
    { nombre: 'María Josefina Ruiz', num_doc: '87654321' },
  ];
  assert.deepEqual(filtrarClientes(clientes, 'jose').map((c) => c.num_doc), ['12345678', '87654321']);
  assert.deepEqual(filtrarClientes(clientes, 'PEREZ').map((c) => c.num_doc), ['12345678']);
  assert.deepEqual(filtrarClientes(clientes, '2012').map((c) => c.num_doc), ['20123456789']);
  assert.deepEqual(filtrarClientes(clientes, '4321').map((c) => c.num_doc), ['87654321']);
  assert.deepEqual(filtrarClientes(clientes, 'zz'), []);
});

test('filtrarClientes devuelve máximo 10, primero los que empiezan con el texto', () => {
  const muchos = Array.from({ length: 15 }, (_, i) => ({ nombre: 'Cliente Ana ' + i, num_doc: String(i) }));
  muchos.push({ nombre: 'Ana al inicio', num_doc: 'x' });
  const r = filtrarClientes(muchos, 'ana');
  assert.equal(r.length, 10);
  assert.equal(r[0].nombre, 'Ana al inicio');
});
