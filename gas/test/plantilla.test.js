const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(global, require('../src/Formato.js'));
const {
  MARCADORES_GENERALES, MARCADORES_ITEM, PATRON_SOBRANTE, escaparRegex, patronMarcador, reemplazarMarcadores,
  nombreArchivoPdf, armarReemplazos, armarReemplazosItem,
} = require('../src/Plantilla.js');

const MARCADORES_ENUNCIADO = (
  'NUMERO FECHA VALIDO_HASTA NOTAS CLIENTE_NOMBRE CLIENTE_DOC CLIENTE_CORREO CLIENTE_TELEFONO SUBTOTAL IGV TOTAL ' +
  'IGV_PORCENTAJE NOTA_IGV EMPRESA_NOMBRE EMPRESA_RUC EMPRESA_DIRECCION EMPRESA_TELEFONO EMPRESA_CORREO CONDICIONES ' +
  'FORMA_PAGO TEXTO_PRIVACIDAD'
).split(' ');

const cfg = {
  SIMBOLO: 'S/', IGV_PORCENTAJE: 18, PRECIOS_INCLUYEN_IGV: false,
  EMPRESA_NOMBRE: 'Taller Uno', EMPRESA_RUC: '20123456789', EMPRESA_DIRECCION: 'Av. Lima 123',
  EMPRESA_TELEFONO: '999888777', EMPRESA_CORREO: 'hola@taller.pe', CONDICIONES: 'Línea 1\r\nLínea 2',
  FORMA_PAGO: 'Transferencia', TEXTO_PRIVACIDAD: 'Tus datos se usan solo para esta cotización.',
};
const cot = {
  numero: 'COT-2026-0001', fecha: '30/11/2026', valido_hasta: '15/12/2026', notas: 'Entrega en 3 días',
  cliente: { tipo_doc: 'DNI', num_doc: '12345678', nombre: 'Ana Pérez', correo: 'ana@correo.pe', telefono: '' },
  subtotal: 100000, igv: 18000, total: 118000, precios_incluyen_igv: false,
};

// ---- Patrones ----

test('patronMarcador escapa las llaves', () => {
  assert.equal(patronMarcador('NUMERO'), '\\{\\{NUMERO\\}\\}');
  const re = new RegExp(patronMarcador('NUMERO'));
  assert.ok(re.test('N.º {{NUMERO}}'));
  assert.ok(!re.test('NUMERO'));
  assert.ok(!re.test('{NUMERO}'));
});

test('escaparRegex escapa todos los metacaracteres', () => {
  const texto = 'a.b*c+d?e^f$g(h)i[j]k{l}m|n\\o';
  assert.ok(new RegExp('^' + escaparRegex(texto) + '$').test(texto));
});

test('PATRON_SOBRANTE casa con cualquier marcador y no con texto normal', () => {
  const re = new RegExp(PATRON_SOBRANTE, 'g');
  assert.equal('A {{OTRO_1}} B {{X}}'.replace(re, ''), 'A  B ');
  assert.equal('Precio {S/ 10} y {{minúscula}}'.replace(re, ''), 'Precio {S/ 10} y {{minúscula}}');
});

test('reemplazarMarcadores pasa el patrón escapado y el valor sin tocar ($ y \\ literales)', () => {
  const llamadas = [];
  const elemento = { replaceText: (patron, valor) => llamadas.push([patron, valor]) };
  reemplazarMarcadores(elemento, { NOTAS: '$1 y \\ y $&', TOTAL: 'S/ 10.00' });
  assert.deepEqual(llamadas, [['\\{\\{NOTAS\\}\\}', '$1 y \\ y $&'], ['\\{\\{TOTAL\\}\\}', 'S/ 10.00']]);
});

// ---- Nombre del PDF ----

test('nombreArchivoPdf arma "número - cliente.pdf"', () => {
  assert.equal(nombreArchivoPdf('COT-2026-0001', 'Ana Pérez'), 'COT-2026-0001 - Ana Pérez.pdf');
  assert.equal(nombreArchivoPdf('COT-2026-0001', 'Ñandú & Cía. S.A.C.'), 'COT-2026-0001 - Ñandú & Cía. S.A.C.pdf');
});

test('nombreArchivoPdf quita caracteres inválidos y espacios repetidos', () => {
  assert.equal(nombreArchivoPdf('COT-2026-0002', 'A/B\\C:D*E?F"G<H>I|J\tK\nL'), 'COT-2026-0002 - A B C D E F G H I J K L.pdf');
  assert.equal(nombreArchivoPdf('COT-2026-0002', '  Ana    Pérez...  '), 'COT-2026-0002 - Ana Pérez.pdf');
});

test('nombreArchivoPdf: nombre vacío o solo inválidos', () => {
  assert.equal(nombreArchivoPdf('COT-2026-0003', ''), 'COT-2026-0003.pdf');
  assert.equal(nombreArchivoPdf('COT-2026-0003', '///'), 'COT-2026-0003.pdf');
  assert.equal(nombreArchivoPdf('COT-2026-0003', null), 'COT-2026-0003.pdf');
});

test('nombreArchivoPdf recorta a 120 caracteres con .pdf', () => {
  const n = nombreArchivoPdf('COT-2026-0004', 'x'.repeat(300));
  assert.equal(n.length, 120);
  assert.ok(n.startsWith('COT-2026-0004 - x') && n.endsWith('x.pdf'));
  const conEspacio = nombreArchivoPdf('COT-2026-0004', 'a'.repeat(99) + ' bbbbbbbbbb');
  assert.ok(conEspacio.length <= 120 && !/\s\.pdf$/.test(conEspacio));
});

// ---- Reemplazos ----

test('armarReemplazos tiene los 21 marcadores del enunciado, todos texto', () => {
  const r = armarReemplazos(cot, cfg);
  assert.deepEqual(Object.keys(r).sort(), [...MARCADORES_ENUNCIADO].sort());
  assert.deepEqual([...MARCADORES_GENERALES].sort(), [...MARCADORES_ENUNCIADO].sort());
  for (const [k, v] of Object.entries(r)) assert.equal(typeof v, 'string', k);
});

test('armarReemplazos: valores formateados', () => {
  const r = armarReemplazos(cot, cfg);
  assert.equal(r.NUMERO, 'COT-2026-0001');
  assert.equal(r.CLIENTE_DOC, 'DNI 12345678');
  assert.equal(r.CLIENTE_TELEFONO, '');
  assert.equal(r.SUBTOTAL, 'S/ 1,000.00');
  assert.equal(r.IGV, 'S/ 180.00');
  assert.equal(r.TOTAL, 'S/ 1,180.00');
  assert.equal(r.IGV_PORCENTAJE, '18');
  assert.equal(r.NOTA_IGV, 'Precios no incluyen IGV');
  assert.equal(r.CONDICIONES, 'Línea 1\nLínea 2');
  assert.equal(r.EMPRESA_RUC, '20123456789');
});

test('armarReemplazos: nota de IGV incluido y valores vacíos', () => {
  const r = armarReemplazos({ ...cot, precios_incluyen_igv: true, notas: undefined, cliente: { tipo_doc: 'OTRO', num_doc: 'X-1' } },
    { SIMBOLO: 'S/', IGV_PORCENTAJE: 18 });
  assert.equal(r.NOTA_IGV, 'Precios incluyen IGV');
  assert.equal(r.NOTAS, '');
  assert.equal(r.CLIENTE_DOC, 'OTRO X-1');
  assert.equal(r.CLIENTE_CORREO, '');
  assert.equal(r.EMPRESA_NOMBRE, '');
  assert.equal(r.TEXTO_PRIVACIDAD, '');
  assert.ok(!Object.values(r).some((v) => v.includes('undefined') || v.includes('null')));
});

test('armarReemplazosItem arma los 6 marcadores de la fila', () => {
  const r = armarReemplazosItem({ codigo: 'P-1', descripcion: 'Pintura $ 1', unidad: 'gal', cantidad: 2.5, precio_unitario: 4590 }, 3, 11475, 'S/');
  assert.deepEqual(Object.keys(r), MARCADORES_ITEM);
  assert.deepEqual(r, {
    ITEM_LINEA: '3', ITEM_DESCRIPCION: 'Pintura $ 1', ITEM_CANTIDAD: '2.5', ITEM_UNIDAD: 'gal',
    ITEM_PRECIO: 'S/ 45.90', ITEM_IMPORTE: 'S/ 114.75',
  });
});

// ---- Plantilla creada por crearPlantilla() y limpieza de separadores ----

const { LIMPIEZA_SEPARADORES, marcadoresFaltantes } = require('../src/Plantilla.js');
const limpiar = (t) => LIMPIEZA_SEPARADORES.reduce((acc, [p, r]) => acc.replace(new RegExp(p), r), t);

test('limpieza de separadores cuando faltan datos', () => {
  assert.equal(limpiar('DNI 12345678 · ana@correo.pe · 999888777'), 'DNI 12345678 · ana@correo.pe · 999888777');
  assert.equal(limpiar('DNI 12345678 · ana@correo.pe · '), 'DNI 12345678 · ana@correo.pe');
  assert.equal(limpiar('DNI 12345678 ·  · 999888777'), 'DNI 12345678 · 999888777');
  assert.equal(limpiar(' · ana@correo.pe · '), 'ana@correo.pe');
  assert.equal(limpiar(' ·  · '), '');
  assert.equal(limpiar(' · '), '');
  assert.equal(limpiar('RUC '), '');
  assert.equal(limpiar('RUC 20123456789'), 'RUC 20123456789');
  assert.equal(limpiar('Precio·unitario'), 'Precio·unitario');
});

test('marcadoresFaltantes detecta los que no están', () => {
  const todos = [...MARCADORES_GENERALES, ...MARCADORES_ITEM].map((m) => `{{${m}}}`).join(' ');
  assert.deepEqual(marcadoresFaltantes(todos), []);
  assert.deepEqual(marcadoresFaltantes(todos.replace('{{ITEM_PRECIO}}', '')), ['ITEM_PRECIO']);
  assert.equal(marcadoresFaltantes('').length, 27);
});
