// Llenado de la plantilla de Google Docs (DESIGN.md §7). Marcadores {{NOMBRE}}.
// Las funciones puras arman los reemplazos; llenarDocumento() trabaja sobre el Doc copiado.

var MARCADORES_GENERALES = [
  'NUMERO', 'FECHA', 'VALIDO_HASTA', 'NOTAS',
  'CLIENTE_NOMBRE', 'CLIENTE_DOC', 'CLIENTE_CORREO', 'CLIENTE_TELEFONO',
  'SUBTOTAL', 'IGV', 'TOTAL', 'IGV_PORCENTAJE', 'NOTA_IGV',
  'EMPRESA_NOMBRE', 'EMPRESA_RUC', 'EMPRESA_DIRECCION', 'EMPRESA_TELEFONO', 'EMPRESA_CORREO',
  'CONDICIONES', 'FORMA_PAGO', 'TEXTO_PRIVACIDAD'
];
var MARCADORES_ITEM = ['ITEM_LINEA', 'ITEM_DESCRIPCION', 'ITEM_CANTIDAD', 'ITEM_UNIDAD', 'ITEM_PRECIO', 'ITEM_IMPORTE'];
// Cualquier marcador que quede sin reemplazar se borra con este patrón (nunca quedan llaves visibles).
var PATRON_SOBRANTE = '\\{\\{[A-Z0-9_]+\\}\\}';
// Después de reemplazar, quita separadores " · " que quedaron sueltos porque un dato venía vacío,
// y la línea "RUC " sin número. Se aplican en orden a cada párrafo (^ y $ = inicio y fin del párrafo).
var LIMPIEZA_SEPARADORES = [
  [' · (?: · )+', ' · '],
  ['^ · ', ''],
  [' · $', ''],
  ['^RUC\\s*$', '']
];
var MAX_NOMBRE_PDF = 120;
var NOTA_IGV_INCLUIDO = 'Precios incluyen IGV';
var NOTA_IGV_NO_INCLUIDO = 'Precios no incluyen IGV';

// ---------- Funciones puras ----------

/** Escapa los metacaracteres de una expresión regular para buscar el texto tal cual. */
function escaparRegex(texto) {
  return String(texto).replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}

/** 'NUMERO' → '\{\{NUMERO\}\}' (patrón para replaceText/findText). */
function patronMarcador(nombre) {
  return escaparRegex('{{' + nombre + '}}');
}

/** Texto seguro para la plantilla: null/undefined → '', saltos de línea normalizados. */
function textoPlantilla(valor) {
  if (valor === undefined || valor === null) return '';
  return String(valor).replace(/\r\n?/g, '\n');
}

/**
 * Nombre del PDF: "COT-2026-0001 - Nombre del cliente.pdf". Sin caracteres inválidos en Drive/Windows,
 * con un máximo de 120 caracteres (incluido ".pdf"); si hay que recortar, se recorta el nombre.
 * @param {string} numero
 * @param {string} nombre
 * @return {string}
 */
function nombreArchivoPdf(numero, nombre) {
  var limpiar = function (t) {
    return String(t === undefined || t === null ? '' : t)
      .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };
  var num = limpiar(numero);
  var base = limpiar(nombre);
  var sufijo = '.pdf';
  if (base === '') return (num + sufijo).slice(-MAX_NOMBRE_PDF);
  var prefijo = num + ' - ';
  var espacio = MAX_NOMBRE_PDF - prefijo.length - sufijo.length;
  base = base.slice(0, Math.max(espacio, 0)).replace(/[\s.]+$/, '');
  if (base === '') return num + sufijo;
  return prefijo + base + sufijo;
}

/**
 * Reemplazos de los marcadores generales.
 * @param {{numero: string, fecha: string, valido_hasta: string, notas: string,
 *          cliente: {tipo_doc: string, num_doc: string, nombre: string, correo: string, telefono: string},
 *          subtotal: number, igv: number, total: number, precios_incluyen_igv: boolean}} cot
 *        Fechas ya formateadas (dd/mm/aaaa); montos en céntimos.
 * @param {Object} cfg De obtenerConfig().
 * @return {Object<string,string>} Un valor (texto) por cada marcador de MARCADORES_GENERALES.
 */
function armarReemplazos(cot, cfg) {
  var c = cot.cliente || {};
  var simbolo = cfg.SIMBOLO;
  var doc = [c.tipo_doc, c.num_doc]
    .map(function (v) {
      return textoPlantilla(v).trim();
    })
    .filter(Boolean)
    .join(' ');
  var r = {
    NUMERO: cot.numero,
    FECHA: cot.fecha,
    VALIDO_HASTA: cot.valido_hasta,
    NOTAS: cot.notas,
    CLIENTE_NOMBRE: c.nombre,
    CLIENTE_DOC: doc,
    CLIENTE_CORREO: c.correo,
    CLIENTE_TELEFONO: c.telefono,
    SUBTOTAL: formatearMoneda(cot.subtotal, simbolo),
    IGV: formatearMoneda(cot.igv, simbolo),
    TOTAL: formatearMoneda(cot.total, simbolo),
    IGV_PORCENTAJE: formatearPorcentaje(cfg.IGV_PORCENTAJE),
    NOTA_IGV: cot.precios_incluyen_igv ? NOTA_IGV_INCLUIDO : NOTA_IGV_NO_INCLUIDO,
    EMPRESA_NOMBRE: cfg.EMPRESA_NOMBRE,
    EMPRESA_RUC: cfg.EMPRESA_RUC,
    EMPRESA_DIRECCION: cfg.EMPRESA_DIRECCION,
    EMPRESA_TELEFONO: cfg.EMPRESA_TELEFONO,
    EMPRESA_CORREO: cfg.EMPRESA_CORREO,
    CONDICIONES: cfg.CONDICIONES,
    FORMA_PAGO: cfg.FORMA_PAGO,
    TEXTO_PRIVACIDAD: cfg.TEXTO_PRIVACIDAD
  };
  var salida = {};
  MARCADORES_GENERALES.forEach(function (m) {
    salida[m] = textoPlantilla(r[m]);
  });
  return salida;
}

/** Marcadores (generales y de ítem) que no aparecen en el texto de la plantilla. */
function marcadoresFaltantes(texto) {
  return MARCADORES_GENERALES.concat(MARCADORES_ITEM).filter(function (m) {
    return String(texto).indexOf('{{' + m + '}}') < 0;
  });
}

/**
 * Reemplazos de una fila de ítems.
 * @param {{codigo: string, descripcion: string, unidad: string, cantidad: number, precio_unitario: number}} item
 * @param {number} linea Desde 1.
 * @param {number} importe En céntimos (de calcularTotales).
 * @param {string=} simbolo
 */
function armarReemplazosItem(item, linea, importe, simbolo) {
  return {
    ITEM_LINEA: String(linea),
    ITEM_DESCRIPCION: textoPlantilla(item.descripcion),
    ITEM_CANTIDAD: formatearCantidad(item.cantidad),
    ITEM_UNIDAD: textoPlantilla(item.unidad),
    ITEM_PRECIO: formatearMoneda(item.precio_unitario, simbolo),
    ITEM_IMPORTE: formatearMoneda(importe, simbolo)
  };
}

// ---------- Google Docs ----------

/**
 * Reemplaza todos los marcadores del mapa en un elemento (cuerpo, encabezado, pie o fila).
 * El patrón es una expresión regular (llaves escapadas); el reemplazo se inserta literal: verificado en vivo
 * (2026-11-30) que replaceText no interpreta $ ni \ en el valor, así que no se escapa.
 */
function reemplazarMarcadores(elemento, reemplazos) {
  Object.keys(reemplazos).forEach(function (m) {
    elemento.replaceText(patronMarcador(m), reemplazos[m]);
  });
}

/** Cuerpo, encabezados y pies (también los de primera página) con replaceText disponible. */
function seccionesDocumento(doc) {
  var cuerpo = doc.getBody();
  var padre = cuerpo.getParent();
  if (!padre) return [cuerpo, doc.getHeader(), doc.getFooter()].filter(Boolean);
  var tipos = DocumentApp.ElementType;
  var secciones = [];
  for (var i = 0; i < padre.getNumChildren(); i++) {
    var hijo = padre.getChild(i);
    var tipo = hijo.getType();
    if (tipo === tipos.BODY_SECTION) secciones.push(hijo.asBody());
    else if (tipo === tipos.HEADER_SECTION) secciones.push(hijo.asHeaderSection());
    else if (tipo === tipos.FOOTER_SECTION) secciones.push(hijo.asFooterSection());
  }
  return secciones.length ? secciones : [cuerpo];
}

/** Fila de tabla que contiene {{ITEM_LINEA}}. Lanza si la plantilla no la tiene. */
function filaModeloItems(cuerpo) {
  var hallazgo = cuerpo.findText(patronMarcador('ITEM_LINEA'));
  var el = hallazgo ? hallazgo.getElement() : null;
  while (el && el.getType() !== DocumentApp.ElementType.TABLE_ROW) el = el.getParent();
  if (!el) throw new Error('La plantilla no tiene la fila de ítems ({{ITEM_LINEA}} dentro de una tabla).');
  return el.asTableRow();
}

/**
 * Llena el Doc: duplica la fila modelo por cada ítem, borra la modelo, reemplaza los marcadores generales
 * en todas las secciones y al final borra cualquier marcador que haya quedado.
 * @param {Object} doc Document abierto con DocumentApp.
 * @param {Object<string,string>} reemplazos De armarReemplazos.
 * @param {Object<string,string>[]} filasItems De armarReemplazosItem, en orden.
 */
function llenarDocumento(doc, reemplazos, filasItems) {
  var modelo = filaModeloItems(doc.getBody());
  var tabla = modelo.getParent().asTable();
  var indice = tabla.getChildIndex(modelo);
  filasItems.forEach(function (item, i) {
    var fila = tabla.insertTableRow(indice + 1 + i, modelo.copy());
    reemplazarMarcadores(fila, item);
  });
  tabla.removeRow(indice);

  seccionesDocumento(doc).forEach(function (seccion) {
    reemplazarMarcadores(seccion, reemplazos);
    seccion.replaceText(PATRON_SOBRANTE, '');
    LIMPIEZA_SEPARADORES.forEach(function (par) {
      seccion.replaceText(par[0], par[1]);
    });
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    MARCADORES_GENERALES, MARCADORES_ITEM, PATRON_SOBRANTE, LIMPIEZA_SEPARADORES, MAX_NOMBRE_PDF, marcadoresFaltantes, NOTA_IGV_INCLUIDO, NOTA_IGV_NO_INCLUIDO,
    escaparRegex, patronMarcador, textoPlantilla, reemplazarMarcadores, nombreArchivoPdf, armarReemplazos, armarReemplazosItem
  };
}
