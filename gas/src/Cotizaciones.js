// Cotizaciones: generación del PDF y estados. Hojas Cotizaciones e Items (docs/DATOS.md).
// Depende de Validacion.js, Calculos.js, Correlativo.js, Clientes.js, Config.js, Formato.js, Plantilla.js,
// Hojas.js, Seguridad.js, Log.js, Estados.js, Correo.js y Main.js (errorNegocio, RE_UUID_V4).

var MAX_NOTAS = 500;
var URL_VISTA_PREVIA_PDF = 'https://drive.google.com/file/d/';
var ESPERA_CANDADO_COTIZACION_MS = 10000;

// ---------- Funciones puras ----------

/**
 * Valida los datos de cotizacion.generar. Los totales que mande el cliente se ignoran.
 * Los campos con error del cliente se nombran "cliente.num_doc"; los de ítems, "items[0].cantidad".
 * @return {{ok: boolean, campos: Object<string,string>, valor: ?Object}}
 */
function validarGenerar(datos) {
  var campos = {};

  var rc = validarCliente(datos.cliente);
  Object.keys(rc.campos).forEach(function (k) {
    campos[k === 'cliente' ? k : 'cliente.' + k] = rc.campos[k];
  });

  var ri = validarItems(datos.items);
  Object.keys(ri.campos).forEach(function (k) {
    campos[k] = ri.campos[k];
  });

  var notas = '';
  if (datos.notas !== undefined && datos.notas !== null && datos.notas !== '') {
    notas = limpiarTexto(datos.notas);
    if (notas === null) campos.notas = 'Las notas deben ser texto.';
    else if (notas.length > MAX_NOTAS) campos.notas = 'Las notas pueden tener hasta ' + MAX_NOTAS + ' caracteres.';
  }

  var idem = datos.idempotencia;
  if (typeof idem !== 'string' || !RE_UUID_V4.test(idem)) {
    campos.idempotencia = 'Falta el identificador de la solicitud.';
  }

  var ok = Object.keys(campos).length === 0;
  return {
    ok: ok,
    campos: campos,
    valor: ok ? { cliente: rc.valor, items: ri.valor, notas: notas, idempotencia: idem.toLowerCase() } : null
  };
}

/**
 * Respuesta de cotizacion.generar.
 * @param {{numero, estado, subtotal, igv, total, pdf_id, pdf_url}} reg Montos en céntimos.
 */
function respuestaCotizacion(reg) {
  var pdfId = reg.pdf_id ? String(reg.pdf_id) : '';
  return {
    numero: String(reg.numero),
    estado: String(reg.estado),
    subtotal: reg.subtotal,
    igv: reg.igv,
    total: reg.total,
    pdf_id: pdfId,
    pdf_url: reg.pdf_url ? String(reg.pdf_url) : '',
    pdf_vista_previa_url: pdfId ? URL_VISTA_PREVIA_PDF + encodeURIComponent(pdfId) + '/preview' : ''
  };
}

/** numero con formato COT-AAAA-NNNN (mayúsculas y sin espacios). */
function validarNumero(numero) {
  var n = typeof numero === 'string' ? numero.trim().toUpperCase() : null;
  if (n === null || !RE_NUMERO_COTIZACION.test(n)) {
    return { ok: false, campos: { numero: 'El número debe tener el formato COT-2026-0001.' }, valor: null };
  }
  return { ok: true, campos: {}, valor: n };
}

/** cotizacion.reenviar exige confirmar === true (no basta "true" ni 1). */
function validarReenviar(datos) {
  var r = validarNumero(datos.numero);
  var campos = {};
  Object.keys(r.campos).forEach(function (k) {
    campos[k] = r.campos[k];
  });
  if (datos.confirmar !== true) campos.confirmar = 'Confirma que quieres reenviar la cotización.';
  var ok = Object.keys(campos).length === 0;
  return { ok: ok, campos: campos, valor: ok ? r.valor : null };
}

/** Índice (base 0, sin encabezado) de la primera fila cuya columna vale `valor`; -1 si no hay. */
function buscarFila(tabla, columna, valor) {
  var col = tabla.indice[columna];
  if (col === undefined) throw new Error('Falta la columna ' + columna + '. Ejecuta instalar().');
  var buscado = String(valor).trim().toLowerCase();
  for (var i = 0; i < tabla.filas.length; i++) {
    var v = leerCelda(tabla.filas[i][col]);
    if (String(v === undefined || v === null ? '' : v).trim().toLowerCase() === buscado) return i;
  }
  return -1;
}

/** Fila de Cotizaciones → objeto con montos en céntimos y reenvios numérico. */
function filaACotizacion(indice, fila) {
  var obj = {};
  ESQUEMA.Cotizaciones.forEach(function (col) {
    obj[col] = col in indice ? leerCelda(fila[indice[col]]) : '';
  });
  ['subtotal', 'igv', 'total'].forEach(function (col) {
    obj[col] = solesACentimos(Number(obj[col]) || 0);
  });
  obj.reenvios = Number(obj.reenvios) || 0;
  obj.numero = String(obj.numero).trim();
  obj.estado = String(obj.estado).trim().toUpperCase();
  return obj;
}

// ---------- Hojas ----------

function conCandado(fn) {
  var candado = LockService.getScriptLock();
  candado.waitLock(ESPERA_CANDADO_COTIZACION_MS);
  try {
    return fn();
  } finally {
    candado.releaseLock();
  }
}

/** Agrega filas al final de una hoja, con formatos y saneadas (armarFila). Llamar bajo candado. */
function agregarFilas(nombre, registros) {
  var t = leerTabla(nombre);
  var ancho = t.hoja.getLastColumn();
  var desde = Math.max(t.hoja.getLastRow(), 1) + 1;
  var filas = registros.map(function (r) {
    return armarFila(t.indice, ancho, r);
  });
  aplicarFormatosFilas(t.hoja, nombre, t.indice, desde, filas.length);
  t.hoja.getRange(desde, 1, filas.length, ancho).setValues(filas);
}

/** Cambia solo las celdas indicadas de una cotización. Llamar bajo candado. */
function actualizarCeldasCotizacion(tabla, i, cambios) {
  Object.keys(cambios).forEach(function (col) {
    if (!(col in tabla.indice)) throw new Error('Falta la columna ' + col + ' en Cotizaciones. Ejecuta instalar().');
    tabla.hoja.getRange(i + 2, tabla.indice[col] + 1).setValue(sanearCelda(cambios[col]));
  });
}

/** Relee Cotizaciones bajo candado y actualiza la fila del número. */
function actualizarCotizacion(numero, cambios) {
  conCandado(function () {
    var t = leerTabla('Cotizaciones');
    var i = buscarFila(t, 'numero', numero);
    if (i < 0) throw new Error('No se encontró la fila de ' + numero + ' en Cotizaciones.');
    actualizarCeldasCotizacion(t, i, cambios);
  });
}

/**
 * Bajo candado: relee Cotizaciones, busca el número y llama fn(cotizacion, actualizar).
 * Así el estado se revisa y se cambia sin carreras (dos clics no envían dos correos).
 * @throws errorNegocio NO_ENCONTRADO si el número no existe.
 */
function conCotizacion(numero, fn) {
  return conCandado(function () {
    var t = leerTabla('Cotizaciones');
    var i = buscarFila(t, 'numero', numero);
    if (i < 0) throw errorNegocio('NO_ENCONTRADO', 'No encontramos la cotización ' + numero + '.');
    return fn(filaACotizacion(t.indice, t.filas[i]), function (cambios) {
      actualizarCeldasCotizacion(t, i, cambios);
    });
  });
}

// ---------- Drive y Docs ----------

/**
 * Copia la plantilla en la carpeta, la llena, la exporta a PDF y manda la copia a la papelera (siempre).
 * @return {Object} File del PDF.
 */
function crearPdf(cfg, numero, nombreCliente, reemplazos, filasItems) {
  var carpeta = DriveApp.getFolderById(cfg.CARPETA_PDF_ID);
  var nombrePdf = nombreArchivoPdf(numero, nombreCliente);
  var copia = DriveApp.getFileById(cfg.PLANTILLA_DOC_ID).makeCopy(nombrePdf.replace(/\.pdf$/, ''), carpeta);
  try {
    var doc = DocumentApp.openById(copia.getId());
    llenarDocumento(doc, reemplazos, filasItems);
    doc.saveAndClose();
    var blob = DriveApp.getFileById(copia.getId()).getAs('application/pdf').setName(nombrePdf);
    return carpeta.createFile(blob);
  } finally {
    try {
      copia.setTrashed(true);
    } catch (e) {
      console.error('No se pudo mandar a la papelera la copia de ' + numero + ': ' + (e && e.message ? e.message : e));
    }
  }
}

// ---------- Acción cotizacion.generar ----------

/**
 * Genera la cotización: guarda el cliente, reserva el número (fila GENERANDO), crea el PDF,
 * escribe los ítems y marca GENERADA. Si falla tras reservar, la fila queda en ERROR.
 * @param {Object} v Datos ya validados con validarGenerar.
 */
function generarCotizacion(v) {
  var cfg = obtenerConfig();
  if (!cfg.PLANTILLA_DOC_ID) throw new Error('Config sin PLANTILLA_DOC_ID.');
  if (!cfg.CARPETA_PDF_ID) throw new Error('Config sin CARPETA_PDF_ID.');

  var totales = calcularTotales(v.items, cfg.IGV_PORCENTAJE, cfg.PRECIOS_INCLUYEN_IGV);
  var cliente = guardarCliente(v.cliente).cliente;
  var ahora = new Date();
  var validoHasta = sumarDias(ahora, cfg.VALIDEZ_DIAS);
  var anio = Number(Utilities.formatDate(ahora, ZONA_HORARIA, 'yyyy'));

  var existente = null;
  var numero = siguienteNumero(anio, function (num, t) {
    var i = buscarFila(t, 'idempotencia', v.idempotencia);
    if (i >= 0) {
      existente = filaACotizacion(t.indice, t.filas[i]);
      return;
    }
    agregarFilas('Cotizaciones', [{
      numero: num,
      fecha: ahora,
      valido_hasta: validoHasta,
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre,
      cliente_correo: cliente.correo,
      moneda: cfg.MONEDA,
      subtotal: centimosASoles(totales.subtotal),
      igv: centimosASoles(totales.igv),
      total: centimosASoles(totales.total),
      precios_incluyen_igv: cfg.PRECIOS_INCLUYEN_IGV ? 'SI' : 'NO',
      estado: 'GENERANDO',
      pdf_id: '',
      pdf_url: '',
      notas: v.notas,
      idempotencia: v.idempotencia,
      enviada_en: '',
      reenvios: 0,
      ultimo_reenvio_en: '',
      creada_en: ahora
    }]);
  });

  // Doble clic: la misma idempotencia devuelve la misma cotización, sin crear otra.
  if (existente) {
    if (existente.estado === 'ERROR') {
      throw errorNegocio('ERROR_INTERNO', 'No pudimos generar la cotización ' + existente.numero + '. Genera la cotización otra vez.');
    }
    return respuestaCotizacion(existente);
  }

  var inicio = Date.now();
  var pdf = null;
  try {
    var reemplazos = armarReemplazos({
      numero: numero,
      fecha: formatearFecha(ahora),
      valido_hasta: formatearFecha(validoHasta),
      notas: v.notas,
      cliente: cliente,
      subtotal: totales.subtotal,
      igv: totales.igv,
      total: totales.total,
      precios_incluyen_igv: cfg.PRECIOS_INCLUYEN_IGV
    }, cfg);
    var filasItems = v.items.map(function (it, i) {
      return armarReemplazosItem(it, i + 1, totales.importes[i], cfg.SIMBOLO);
    });

    pdf = crearPdf(cfg, numero, cliente.nombre, reemplazos, filasItems);
    var pdfId = pdf.getId();
    var pdfUrl = pdf.getUrl();

    conCandado(function () {
      agregarFilas('Items', v.items.map(function (it, i) {
        return {
          numero_cotizacion: numero,
          linea: i + 1,
          codigo: it.codigo,
          descripcion: it.descripcion,
          unidad: it.unidad,
          cantidad: it.cantidad,
          precio_unitario: centimosASoles(it.precio_unitario),
          importe: centimosASoles(totales.importes[i])
        };
      }));
    });
    actualizarCotizacion(numero, { estado: 'GENERADA', pdf_id: pdfId, pdf_url: pdfUrl });

    return respuestaCotizacion({
      numero: numero, estado: 'GENERADA', subtotal: totales.subtotal, igv: totales.igv, total: totales.total,
      pdf_id: pdfId, pdf_url: pdfUrl
    });
  } catch (err) {
    var detalle = err && err.message ? (err.name || 'Error') + ': ' + err.message : String(err);
    try {
      actualizarCotizacion(numero, { estado: 'ERROR' });
    } catch (e2) {
      console.error('No se pudo marcar ERROR en ' + numero + ': ' + (e2 && e2.message ? e2.message : e2));
    }
    if (pdf) {
      try {
        pdf.setTrashed(true);
      } catch (e3) {
        console.error('No se pudo mandar a la papelera el PDF de ' + numero + '.');
      }
    }
    registrar('ERROR', 'cotizacion.generar', 'ERROR_INTERNO', Date.now() - inicio, numero + ' quedó en ERROR. ' + detalle);
    throw errorNegocio('ERROR_INTERNO', 'No pudimos generar el PDF de la cotización ' + numero + '. Inténtalo de nuevo.', true);
  }
}

// ---------- Acciones enviar, reenviar y anular ----------

/** GENERADA → ENVIADA. Envía el correo con el PDF y guarda enviada_en. */
function enviarCotizacion(numero) {
  var cfg = obtenerConfig();
  return conCotizacion(numero, function (cot, actualizar) {
    if (cot.estado === 'ENVIADA') {
      throw errorNegocio('YA_ENVIADA', 'La cotización ' + numero + ' ya se envió. Si hace falta, reenvíala.');
    }
    if (!puedeEnviar(cot.estado)) throw errorNegocio('ESTADO_INVALIDO', textoEstado(numero, cot.estado) + ' No se puede enviar.');
    enviarCorreoCotizacion(cot, cfg);
    var ahora = new Date();
    actualizar({ estado: 'ENVIADA', enviada_en: ahora });
    return { numero: numero, estado: 'ENVIADA', enviada_en: fechaAIso(ahora), correo: String(cot.cliente_correo) };
  });
}

/** Reenvía una ENVIADA: suma 1 a reenvios y guarda ultimo_reenvio_en. */
function reenviarCotizacion(numero) {
  var cfg = obtenerConfig();
  return conCotizacion(numero, function (cot, actualizar) {
    if (!puedeReenviar(cot.estado)) {
      throw errorNegocio('ESTADO_INVALIDO', textoEstado(numero, cot.estado) + ' Solo se reenvía una cotización ya enviada.');
    }
    enviarCorreoCotizacion(cot, cfg);
    var ahora = new Date();
    var reenvios = cot.reenvios + 1;
    actualizar({ reenvios: reenvios, ultimo_reenvio_en: ahora });
    return {
      numero: numero, estado: 'ENVIADA', reenvios: reenvios, ultimo_reenvio_en: fechaAIso(ahora),
      correo: String(cot.cliente_correo)
    };
  });
}

/** GENERADA → ANULADA. El PDF se conserva en Drive. */
function anularCotizacion(numero) {
  return conCotizacion(numero, function (cot, actualizar) {
    if (!puedeAnular(cot.estado)) {
      throw errorNegocio('ESTADO_INVALIDO', textoEstado(numero, cot.estado) + ' Solo se anula una cotización que aún no se envió.');
    }
    actualizar({ estado: 'ANULADA' });
    return { numero: numero, estado: 'ANULADA' };
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    validarNumero, validarReenviar, validarGenerar, respuestaCotizacion, buscarFila, filaACotizacion, MAX_NOTAS,
    enviarCotizacion, reenviarCotizacion, anularCotizacion
  };
}
