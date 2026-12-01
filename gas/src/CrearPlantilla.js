// Crea la plantilla de Google Docs del PDF según DESIGN.md §7 y guarda su ID en Config (PLANTILLA_DOC_ID).
// Se ejecuta una vez desde el editor de Apps Script: crearPlantilla(). Si ya hay una plantilla válida, no crea otra.
// Limitaciones de DocumentApp: no hay seminegrita (se usa negrita) ni bordes por lado (la tabla de ítems lleva
// bordes finos #DCE1E3 en todos los lados; los verticales se pueden quitar a mano en Docs). El logo se agrega a mano.

var PLANTILLA_NOMBRE = 'Plantilla de cotización';
var PLANTILLA_FUENTE = 'IBM Plex Sans';
var PLANTILLA_COLOR = {
  texto: '#1F2A37',
  secundario: '#4F5B66',
  acento: '#0F766E',
  fondoTabla: '#F2F4F4',
  linea: '#DCE1E3'
};
var PT_POR_CM = 28.3465;
var A4_ANCHO_PT = 595.28;
var A4_ALTO_PT = 841.89;
var MARGEN_PT = 2 * PT_POR_CM;
var ANCHO_UTIL_PT = A4_ANCHO_PT - 2 * MARGEN_PT;

/** Aplica fuente, tamaño, color, negrita, alineación y espaciado a un párrafo. */
function estiloParrafo(p, o) {
  var op = o || {};
  var a = {};
  a[DocumentApp.Attribute.FONT_FAMILY] = PLANTILLA_FUENTE;
  a[DocumentApp.Attribute.FONT_SIZE] = op.tam || 10;
  a[DocumentApp.Attribute.FOREGROUND_COLOR] = op.color || PLANTILLA_COLOR.texto;
  a[DocumentApp.Attribute.BOLD] = op.negrita === true;
  p.setAttributes(a);
  p.setAlignment(op.derecha ? DocumentApp.HorizontalAlignment.RIGHT : DocumentApp.HorizontalAlignment.LEFT);
  p.setSpacingBefore(op.antes || 0);
  p.setSpacingAfter(op.despues === undefined ? 2 : op.despues);
  p.setLineSpacing(1.15);
  return p;
}

/** Agrega un párrafo con estilo al final de un contenedor (cuerpo, celda o pie). */
function agregarLinea(contenedor, texto, o) {
  return estiloParrafo(contenedor.appendParagraph(texto), o);
}

/** Usa el primer párrafo (vacío) de una celda o sección. */
function primeraLinea(contenedor, texto, o) {
  var p = contenedor.getChild(0).asParagraph();
  p.setText(texto);
  return estiloParrafo(p, o);
}

/** Etiqueta de sección: 8 pt, mayúsculas, negrita, color secundario. */
function etiqueta(contenedor, texto, antes, usarPrimera) {
  var o = { tam: 8, negrita: true, color: PLANTILLA_COLOR.secundario, antes: antes || 0, despues: 2 };
  return usarPrimera ? primeraLinea(contenedor, texto, o) : agregarLinea(contenedor, texto, o);
}

function sinBordes(tabla) {
  tabla.setBorderWidth(0);
  return tabla;
}

function rellenoCelda(celda, arriba, derecha, abajo, izquierda) {
  celda.setPaddingTop(arriba).setPaddingRight(derecha).setPaddingBottom(abajo).setPaddingLeft(izquierda);
}

/** Construye el contenido del Doc. Devuelve el texto completo (cuerpo + pie) para revisar los marcadores. */
function construirPlantilla(doc) {
  var cuerpo = doc.getBody();
  cuerpo.setPageWidth(A4_ANCHO_PT).setPageHeight(A4_ALTO_PT)
    .setMarginTop(MARGEN_PT).setMarginBottom(MARGEN_PT).setMarginLeft(MARGEN_PT).setMarginRight(MARGEN_PT);

  // 1. Empresa (izquierda) y datos de la cotización (derecha).
  var enc = sinBordes(cuerpo.appendTable([['', '']]));
  enc.setColumnWidth(0, ANCHO_UTIL_PT * 0.6).setColumnWidth(1, ANCHO_UTIL_PT * 0.4);
  var izq = enc.getCell(0, 0);
  var der = enc.getCell(0, 1);
  rellenoCelda(izq, 0, 6, 0, 0);
  rellenoCelda(der, 0, 0, 0, 6);
  var sec9 = { tam: 9, color: PLANTILLA_COLOR.secundario };
  primeraLinea(izq, '{{EMPRESA_NOMBRE}}', { tam: 14, negrita: true, despues: 4 });
  agregarLinea(izq, 'RUC {{EMPRESA_RUC}}', sec9);
  agregarLinea(izq, '{{EMPRESA_DIRECCION}}', sec9);
  agregarLinea(izq, '{{EMPRESA_TELEFONO}} · {{EMPRESA_CORREO}}', sec9);
  var sec9d = { tam: 9, color: PLANTILLA_COLOR.secundario, derecha: true };
  primeraLinea(der, 'COTIZACIÓN', { tam: 16, negrita: true, color: PLANTILLA_COLOR.acento, derecha: true, despues: 2 });
  agregarLinea(der, '{{NUMERO}}', { tam: 12, negrita: true, derecha: true, despues: 4 });
  agregarLinea(der, 'Fecha: {{FECHA}}', sec9d);
  agregarLinea(der, 'Válida hasta: {{VALIDO_HASTA}}', sec9d);

  // 2. Línea divisoria.
  cuerpo.appendHorizontalRule();

  // 3. Cliente.
  etiqueta(cuerpo, 'CLIENTE', 6);
  agregarLinea(cuerpo, '{{CLIENTE_NOMBRE}}', { tam: 11, negrita: true });
  agregarLinea(cuerpo, '{{CLIENTE_DOC}} · {{CLIENTE_CORREO}} · {{CLIENTE_TELEFONO}}', { tam: 10, color: PLANTILLA_COLOR.secundario, despues: 12 });

  // 4. Ítems: encabezado + fila modelo (Apps Script la duplica por ítem).
  var items = cuerpo.appendTable([
    ['N.º', 'DESCRIPCIÓN', 'CANT.', 'UNIDAD', 'P. UNIT.', 'IMPORTE'],
    ['{{ITEM_LINEA}}', '{{ITEM_DESCRIPCION}}', '{{ITEM_CANTIDAD}}', '{{ITEM_UNIDAD}}', '{{ITEM_PRECIO}}', '{{ITEM_IMPORTE}}']
  ]);
  items.setBorderWidth(0.5).setBorderColor(PLANTILLA_COLOR.linea);
  var anchos = [0.06, 0.46, 0.1, 0.1, 0.14, 0.14];
  var derecha = [false, false, true, false, true, true];
  anchos.forEach(function (a, j) {
    items.setColumnWidth(j, ANCHO_UTIL_PT * a);
    var cab = items.getCell(0, j);
    cab.setBackgroundColor(PLANTILLA_COLOR.fondoTabla);
    rellenoCelda(cab, 4, 4, 4, 4);
    estiloParrafo(cab.getChild(0).asParagraph(), { tam: 8, negrita: true, color: PLANTILLA_COLOR.secundario, derecha: derecha[j], despues: 0 });
    var celda = items.getCell(1, j);
    rellenoCelda(celda, 4, 4, 4, 4);
    estiloParrafo(celda.getChild(0).asParagraph(), { tam: 10, derecha: derecha[j], despues: 0 });
  });

  // 5. Notas (izquierda) y totales (derecha).
  var nt = sinBordes(cuerpo.appendTable([['', '']]));
  nt.setColumnWidth(0, ANCHO_UTIL_PT * 0.55).setColumnWidth(1, ANCHO_UTIL_PT * 0.45);
  var celNotas = nt.getCell(0, 0);
  var celTotales = nt.getCell(0, 1);
  rellenoCelda(celNotas, 10, 12, 0, 0);
  rellenoCelda(celTotales, 10, 0, 0, 0);
  etiqueta(celNotas, 'NOTAS', 0, true);
  agregarLinea(celNotas, '{{NOTAS}}', { tam: 10 });

  var totales = sinBordes(celTotales.appendTable([
    ['Subtotal', '{{SUBTOTAL}}'],
    ['IGV ({{IGV_PORCENTAJE}} %)', '{{IGV}}'],
    ['Total', '{{TOTAL}}']
  ]));
  var anchoTotales = ANCHO_UTIL_PT * 0.45;
  totales.setColumnWidth(0, anchoTotales * 0.45).setColumnWidth(1, anchoTotales * 0.55);
  for (var f = 0; f < 3; f++) {
    var esTotal = f === 2;
    for (var c = 0; c < 2; c++) {
      var ct = totales.getCell(f, c);
      rellenoCelda(ct, esTotal ? 6 : 2, 0, 2, c === 0 ? 0 : 6);
      estiloParrafo(ct.getChild(0).asParagraph(), {
        tam: esTotal ? 14 : 10,
        negrita: esTotal,
        color: esTotal ? PLANTILLA_COLOR.acento : PLANTILLA_COLOR.texto,
        derecha: c === 1,
        despues: 0
      });
    }
  }
  agregarLinea(celTotales, '{{NOTA_IGV}}', { tam: 8, color: PLANTILLA_COLOR.secundario, derecha: true });
  // La celda empieza con un párrafo vacío antes de la tabla anidada: se quita si Docs lo permite.
  try {
    celTotales.getChild(0).removeFromParent();
  } catch (e) {
    estiloParrafo(celTotales.getChild(0).asParagraph(), { tam: 1, despues: 0 });
  }

  // 6 y 7. Condiciones y forma de pago.
  etiqueta(cuerpo, 'CONDICIONES', 14);
  agregarLinea(cuerpo, '{{CONDICIONES}}', { tam: 10 });
  etiqueta(cuerpo, 'FORMA DE PAGO', 10);
  agregarLinea(cuerpo, '{{FORMA_PAGO}}', { tam: 10 });

  // 8. Privacidad en el pie de página.
  var pie = doc.getFooter() || doc.addFooter();
  primeraLinea(pie, '{{TEXTO_PRIVACIDAD}}', { tam: 8, color: PLANTILLA_COLOR.secundario, despues: 0 });

  // El Doc nuevo empieza con un párrafo vacío antes de la primera tabla.
  try {
    cuerpo.getChild(0).removeFromParent();
  } catch (e) {
    estiloParrafo(cuerpo.getChild(0).asParagraph(), { tam: 1, despues: 0 });
  }

  return cuerpo.getText() + '\n' + pie.getText();
}

/** Escribe un valor en Config (crea la clave si no existe). */
function guardarClaveConfig(clave, valor) {
  var t = leerTabla('Config');
  var iClave = t.indice.clave;
  var iValor = t.indice.valor;
  if (iClave === undefined || iValor === undefined) throw new Error('Faltan encabezados en Config. Ejecuta instalar().');
  for (var i = 0; i < t.filas.length; i++) {
    if (String(t.filas[i][iClave]).trim() === clave) {
      t.hoja.getRange(i + 2, iValor + 1).setNumberFormat('@').setValue(sanearCelda(valor));
      return;
    }
  }
  var fila = Math.max(t.hoja.getLastRow(), 1) + 1;
  t.hoja.getRange(fila, iClave + 1).setValue(sanearCelda(clave));
  t.hoja.getRange(fila, iValor + 1).setNumberFormat('@').setValue(sanearCelda(valor));
}

/**
 * Ejecútala una vez desde el editor. Crea "Plantilla de cotización" junto a la carpeta de PDF
 * y escribe su ID en Config → PLANTILLA_DOC_ID. No crea otra si la actual abre bien.
 */
function crearPlantilla() {
  limpiarCacheConfig();
  var cfg = obtenerConfig();
  if (cfg.PLANTILLA_DOC_ID) {
    try {
      var actual = DocumentApp.openById(cfg.PLANTILLA_DOC_ID);
      Logger.log('Ya tienes una plantilla: ' + actual.getUrl() + '\nSi quieres crear otra, borra PLANTILLA_DOC_ID en Config y vuelve a ejecutar.');
      return actual.getId();
    } catch (e) {
      Logger.log('El PLANTILLA_DOC_ID de Config no abre. Creo una plantilla nueva.');
    }
  }

  var doc = DocumentApp.create(PLANTILLA_NOMBRE);
  var texto = construirPlantilla(doc);
  doc.saveAndClose();

  var faltan = marcadoresFaltantes(texto);
  if (faltan.length) throw new Error('A la plantilla le faltan marcadores: ' + faltan.join(', '));

  var archivo = DriveApp.getFileById(doc.getId());
  if (cfg.CARPETA_PDF_ID) {
    var padres = DriveApp.getFolderById(cfg.CARPETA_PDF_ID).getParents();
    if (padres.hasNext()) archivo.moveTo(padres.next());
  }

  guardarClaveConfig('PLANTILLA_DOC_ID', doc.getId());
  limpiarCacheConfig();
  Logger.log('Plantilla creada y guardada en Config: ' + archivo.getUrl() + '\nAgrégale tu logo a mano a la izquierda del nombre de la empresa, si quieres.');
  return doc.getId();
}
