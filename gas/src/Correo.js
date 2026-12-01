// Correo de la cotización (DESIGN.md §6). armarCorreo() es puro; enviarCorreoCotizacion() usa MailApp y DriveApp.
// Hex permitidos aquí: los clientes de correo no entienden variables CSS (excepción documentada en DESIGN.md).

var COLOR_CORREO = {
  fondo: '#FAFAF9',
  caja: '#FFFFFF',
  resumen: '#F2F4F4',
  borde: '#DCE1E3',
  texto: '#1F2A37',
  secundario: '#4F5B66',
  acento: '#0F766E'
};
var FUENTE_CORREO = "'IBM Plex Sans', Arial, Helvetica, sans-serif";
var MENSAJE_CUOTA_CORREO = 'Llegamos al límite diario de correos de Google. Podrás enviar de nuevo mañana; el PDF ya está guardado.';

// ---------- Funciones puras ----------

/** Escapa & < > " ' para insertar texto en HTML. */
function escaparHtml(valor) {
  return String(valor === undefined || valor === null ? '' : valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "Cotización COT-2026-0001 · ABC LIMA" (sin " · " si no hay nombre de empresa). */
function asuntoCorreo(numero, empresa) {
  var e = String(empresa || '').trim();
  return 'Cotización ' + numero + (e ? ' · ' + e : '');
}

/**
 * Destinatarios: el cliente en "to" y CORREO_COPIA (uno o varios, separados por coma) en copia oculta.
 * Se ignoran las copias que no parecen correos. `cantidad` es lo que descuenta la cuota diaria.
 */
function destinatariosCorreo(correoCliente, correoCopia) {
  var bcc = String(correoCopia || '')
    .split(/[,;\s]+/)
    .map(function (c) {
      return c.trim().toLowerCase();
    })
    .filter(function (c) {
      return c !== '' && RE_CORREO.test(c) && c !== String(correoCliente).toLowerCase();
    });
  return { to: String(correoCliente), bcc: bcc.join(','), cantidad: 1 + bcc.length };
}

/**
 * Arma asunto, texto plano y HTML. Todos los valores se escapan en el HTML.
 * @param {{numero: string, cliente_nombre: string, fecha: string, valido_hasta: string, total: number,
 *          precios_incluyen_igv: boolean, simbolo: string, privacidad: string,
 *          empresa: {nombre: string, direccion: string, telefono: string, correo: string}}} d
 *        Fechas ya formateadas (dd/mm/aaaa); total en céntimos.
 * @return {{asunto: string, texto: string, html: string}}
 */
function armarCorreo(d) {
  var emp = d.empresa || {};
  var nombreEmpresa = String(emp.nombre || '').trim();
  var total = formatearMoneda(d.total, d.simbolo);
  var notaIgv = d.precios_incluyen_igv ? NOTA_IGV_INCLUIDO : NOTA_IGV_NO_INCLUIDO;
  var saludo = 'Hola, ' + String(d.cliente_nombre || '').trim() + ':';
  var intro = 'Te enviamos la cotización ' + d.numero + '.';
  var adjunto = 'El PDF va adjunto. Esta cotización es válida hasta el ' + d.valido_hasta + '.';
  var invitacion = 'Si tienes alguna pregunta, responde este correo o escríbenos.';
  var contacto = [
    nombreEmpresa,
    String(emp.direccion || '').trim(),
    emp.telefono ? 'Teléfono: ' + String(emp.telefono).trim() : '',
    emp.correo ? 'Correo: ' + String(emp.correo).trim() : ''
  ].filter(Boolean);
  var privacidad = String(d.privacidad || '').trim();
  var resumen = [
    ['Número', d.numero],
    ['Fecha', d.fecha],
    ['Válida hasta', d.valido_hasta]
  ];

  var texto = [saludo, '', intro, '']
    .concat(resumen.map(function (r) { return r[0] + ': ' + r[1]; }))
    .concat(['Total: ' + total + ' (' + notaIgv + ')', '', adjunto, '', invitacion])
    .concat(contacto.length ? [''].concat(contacto) : [])
    .concat(privacidad ? ['', '—', privacidad] : [])
    .join('\n');

  var c = COLOR_CORREO;
  var base = 'font-family:' + FUENTE_CORREO + ';color:' + c.texto + ';';
  var p = function (contenido, extra) {
    return '<p style="margin:0 0 16px 0;font-size:16px;line-height:24px;' + base + (extra || '') + '">' + contenido + '</p>';
  };
  var filaResumen = function (etiqueta, valor) {
    return '<tr><td style="padding:4px 0;font-size:14px;line-height:20px;' + base + 'color:' + c.secundario + ';">' + escaparHtml(etiqueta) + '</td>' +
      '<td align="right" style="padding:4px 0;font-size:14px;line-height:20px;' + base + '">' + escaparHtml(valor) + '</td></tr>';
  };

  var html =
    '<!DOCTYPE html><html lang="es-PE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escaparHtml(asuntoCorreo(d.numero, nombreEmpresa)) + '</title></head>' +
    '<body style="margin:0;padding:0;background-color:' + c.fondo + ';">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:' + c.fondo + ';">' +
    '<tr><td align="center" style="padding:24px 16px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:' + c.caja + ';border:1px solid ' + c.borde + ';border-radius:8px;">' +
    '<tr><td style="padding:24px;">' +
    (nombreEmpresa
      ? '<p style="margin:0 0 24px 0;font-size:20px;line-height:28px;font-weight:600;' + base + 'color:' + c.acento + ';">' + escaparHtml(nombreEmpresa) + '</p>'
      : '') +
    p(escaparHtml(saludo)) +
    p(escaparHtml(intro)) +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:' + c.resumen + ';border:1px solid ' + c.borde + ';border-radius:8px;margin:0 0 16px 0;">' +
    '<tr><td style="padding:16px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' +
    resumen.map(function (r) { return filaResumen(r[0], r[1]); }).join('') +
    '<tr><td style="padding:8px 0 0 0;font-size:16px;line-height:24px;font-weight:600;' + base + '">Total</td>' +
    '<td align="right" style="padding:8px 0 0 0;font-size:24px;line-height:32px;font-weight:600;' + base + 'color:' + c.acento + ';">' + escaparHtml(total) + '</td></tr>' +
    '<tr><td colspan="2" align="right" style="padding:0;font-size:12px;line-height:16px;' + base + 'color:' + c.secundario + ';">' + escaparHtml(notaIgv) + '</td></tr>' +
    '</table></td></tr></table>' +
    p(escaparHtml(adjunto)) +
    p(escaparHtml(invitacion)) +
    (contacto.length
      ? '<p style="margin:0;font-size:14px;line-height:20px;' + base + 'color:' + c.secundario + ';">' +
        contacto.map(escaparHtml).join('<br>') + '</p>'
      : '') +
    '</td></tr>' +
    (privacidad
      ? '<tr><td style="padding:16px 24px;border-top:1px solid ' + c.borde + ';font-size:12px;line-height:16px;' + base + 'color:' + c.secundario + ';">' +
        escaparHtml(privacidad) + '</td></tr>'
      : '') +
    '</table></td></tr></table></body></html>';

  return { asunto: asuntoCorreo(d.numero, nombreEmpresa), texto: texto, html: html };
}

/** Datos del correo a partir de la fila guardada (no de la Config actual) y de la empresa en Config. */
function datosCorreo(cot, cfg) {
  return {
    numero: cot.numero,
    cliente_nombre: cot.cliente_nombre,
    fecha: formatearFecha(cot.fecha),
    valido_hasta: formatearFecha(cot.valido_hasta),
    total: cot.total,
    precios_incluyen_igv: String(cot.precios_incluyen_igv).trim().toUpperCase() === 'SI',
    simbolo: cfg.SIMBOLO,
    privacidad: cfg.TEXTO_PRIVACIDAD,
    empresa: {
      nombre: cfg.EMPRESA_NOMBRE,
      direccion: cfg.EMPRESA_DIRECCION,
      telefono: cfg.EMPRESA_TELEFONO,
      correo: cfg.EMPRESA_CORREO
    }
  };
}

// ---------- MailApp ----------

/**
 * Envía la cotización con el PDF adjunto. Revisa antes la cuota diaria.
 * @throws errorNegocio CUOTA_AGOTADA si no alcanza la cuota o Google la rechaza por límite.
 */
function enviarCorreoCotizacion(cot, cfg) {
  if (!cot.pdf_id) throw new Error('La cotización ' + cot.numero + ' no tiene pdf_id.');
  var dest = destinatariosCorreo(cot.cliente_correo, cfg.CORREO_COPIA);
  if (MailApp.getRemainingDailyQuota() < dest.cantidad) throw errorNegocio('CUOTA_AGOTADA', MENSAJE_CUOTA_CORREO);

  var correo = armarCorreo(datosCorreo(cot, cfg));
  var opciones = {
    to: dest.to,
    subject: correo.asunto,
    body: correo.texto,
    htmlBody: correo.html,
    attachments: [DriveApp.getFileById(cot.pdf_id).getBlob()]
  };
  if (dest.bcc) opciones.bcc = dest.bcc;
  if (String(cfg.EMPRESA_NOMBRE || '').trim()) opciones.name = String(cfg.EMPRESA_NOMBRE).trim();
  if (String(cfg.EMPRESA_CORREO || '').trim()) opciones.replyTo = String(cfg.EMPRESA_CORREO).trim();
  try {
    MailApp.sendEmail(opciones);
  } catch (e) {
    if (/too many times|quota|limit/i.test(e && e.message ? e.message : String(e))) {
      throw errorNegocio('CUOTA_AGOTADA', MENSAJE_CUOTA_CORREO);
    }
    throw e;
  }
  return dest;
}

if (typeof module !== 'undefined') {
  module.exports = { escaparHtml, asuntoCorreo, destinatariosCorreo, armarCorreo, datosCorreo, enviarCorreoCotizacion, MENSAJE_CUOTA_CORREO };
}
