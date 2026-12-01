const { test } = require('node:test');
const assert = require('node:assert/strict');

Object.assign(global, require('../src/Formato.js'), require('../src/Plantilla.js'), require('../src/Validacion.js'));
const { escaparHtml, asuntoCorreo, destinatariosCorreo, armarCorreo } = require('../src/Correo.js');

const datos = (extra = {}) => ({
  numero: 'COT-2026-0012', cliente_nombre: 'Ana Pérez', fecha: '30/11/2026', valido_hasta: '15/12/2026',
  total: 118000, precios_incluyen_igv: false, simbolo: 'S/', privacidad: 'Tus datos se usan solo para esta cotización.',
  empresa: { nombre: 'ABC LIMA', direccion: 'Av. Lima 123', telefono: '987654321', correo: 'hola@abc.pe' },
  ...extra,
});

test('escaparHtml escapa los 5 caracteres', () => {
  assert.equal(escaparHtml(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  assert.equal(escaparHtml(null), '');
  assert.equal(escaparHtml(12), '12');
});

test('asunto con y sin nombre de empresa', () => {
  assert.equal(asuntoCorreo('COT-2026-0001', 'ABC LIMA'), 'Cotización COT-2026-0001 · ABC LIMA');
  assert.equal(asuntoCorreo('COT-2026-0001', '  '), 'Cotización COT-2026-0001');
  assert.equal(armarCorreo(datos()).asunto, 'Cotización COT-2026-0012 · ABC LIMA');
});

test('destinatarios: cliente en to, copias válidas en bcc y cantidad para la cuota', () => {
  assert.deepEqual(destinatariosCorreo('ana@correo.pe', ''), { to: 'ana@correo.pe', bcc: '', cantidad: 1 });
  assert.deepEqual(destinatariosCorreo('ana@correo.pe', 'Yo@Abc.pe'), { to: 'ana@correo.pe', bcc: 'yo@abc.pe', cantidad: 2 });
  assert.deepEqual(destinatariosCorreo('ana@correo.pe', 'yo@abc.pe, no-es-correo; otro@abc.pe ana@correo.pe'),
    { to: 'ana@correo.pe', bcc: 'yo@abc.pe,otro@abc.pe', cantidad: 3 });
});

test('texto plano: saludo, adjunto, validez, total con IGV, contacto y privacidad', () => {
  const { texto } = armarCorreo(datos());
  for (const parte of ['Hola, Ana Pérez:', 'Te enviamos la cotización COT-2026-0012.', 'El PDF va adjunto.',
    'válida hasta el 15/12/2026', 'Total: S/ 1,180.00 (Precios no incluyen IGV)', 'ABC LIMA', 'Teléfono: 987654321',
    'Correo: hola@abc.pe', 'Tus datos se usan solo para esta cotización.']) {
    assert.ok(texto.includes(parte), parte);
  }
  assert.ok(armarCorreo(datos({ precios_incluyen_igv: true })).texto.includes('(Precios incluyen IGV)'));
});

test('HTML según DESIGN.md §6: tablas, 600 px, colores y estructura', () => {
  const { html } = armarCorreo(datos());
  assert.ok(html.includes('role="presentation"'));
  assert.ok(html.includes('max-width:600px'));
  for (const hex of ['#FAFAF9', '#FFFFFF', '#F2F4F4', '#DCE1E3', '#1F2A37', '#4F5B66', '#0F766E']) assert.ok(html.includes(hex), hex);
  assert.ok(html.includes('font-size:24px') && html.includes('S/ 1,180.00'));
  assert.ok(html.includes('font-size:12px'));
  assert.ok(!/<style|<link|<script|<img|href=/i.test(html), 'sin CSS externo, scripts, imágenes ni enlaces');
  const orden = ['ABC LIMA', 'Hola, Ana Pérez:', 'Te enviamos', 'Válida hasta', 'El PDF va adjunto', 'Teléfono', 'Tus datos'];
  const posiciones = orden.map((t) => html.indexOf(t));
  assert.deepEqual([...posiciones].sort((a, b) => a - b), posiciones);
});

test('HTML escapa todos los valores; el texto plano los deja crudos', () => {
  const malo = '<script>alert("x")</script> & Cía';
  const c = armarCorreo(datos({
    cliente_nombre: malo, privacidad: '<b>p</b>', empresa: { nombre: 'A&B <S.A.C.>', direccion: '"dir"', telefono: "9'9", correo: 'x@y.pe' },
  }));
  assert.ok(!c.html.includes('<script>') && !c.html.includes('<b>p</b>') && !c.html.includes('A&B <S.A.C.>'));
  assert.ok(c.html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; Cía'));
  assert.ok(c.html.includes('A&amp;B &lt;S.A.C.&gt;') && c.html.includes('9&#39;9'));
  assert.ok(c.texto.includes(`Hola, ${malo}:`));
  assert.equal(c.asunto, 'Cotización COT-2026-0012 · A&B <S.A.C.>');
});

test('sin datos opcionales no deja etiquetas vacías', () => {
  const c = armarCorreo(datos({ privacidad: '', empresa: { nombre: '', direccion: '', telefono: '', correo: '' } }));
  assert.equal(c.asunto, 'Cotización COT-2026-0012');
  assert.ok(!c.texto.includes('Teléfono:') && !c.texto.includes('Correo:') && !c.texto.includes('—'));
  assert.ok(!c.html.includes('border-top'));
});

test('nunca usa palabras prohibidas', () => {
  const c = armarCorreo(datos());
  assert.ok(!/factura|boleta|comprobante|garantizado/i.test(c.asunto + c.texto + c.html));
});
