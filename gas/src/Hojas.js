// Esquema de las hojas (docs/DATOS.md) e instalación. instalar() se ejecuta a mano desde el editor.

var ESQUEMA = {
  Config: ['clave', 'valor'],
  Catalogo: ['codigo', 'descripcion', 'unidad', 'precio_unitario', 'activo'],
  Clientes: ['id', 'tipo_doc', 'num_doc', 'nombre', 'correo', 'telefono', 'creado_en', 'actualizado_en'],
  Cotizaciones: [
    'numero', 'fecha', 'valido_hasta', 'cliente_id', 'cliente_nombre', 'cliente_correo', 'moneda',
    'subtotal', 'igv', 'total', 'precios_incluyen_igv', 'estado', 'pdf_id', 'pdf_url', 'notas',
    'idempotencia', 'enviada_en', 'reenvios', 'ultimo_reenvio_en', 'creada_en'
  ],
  Items: ['numero_cotizacion', 'linea', 'codigo', 'descripcion', 'unidad', 'cantidad', 'precio_unitario', 'importe'],
  Log: ['fecha', 'nivel', 'accion', 'codigo', 'duracion_ms', 'mensaje']
};

/** Columnas que se guardan como texto (conservan ceros a la izquierda y el +). */
var COLUMNAS_TEXTO = {
  Config: ['valor'],
  Clientes: ['num_doc', 'telefono'],
  Cotizaciones: ['numero', 'idempotencia'],
  Items: ['numero_cotizacion']
};

/** Columnas de montos (soles con 2 decimales). */
var COLUMNAS_MONTO = {
  Catalogo: ['precio_unitario'],
  Cotizaciones: ['subtotal', 'igv', 'total'],
  Items: ['precio_unitario', 'importe']
};

/** Claves de Config con su valor por defecto, en orden. */
var CONFIG_POR_DEFECTO = [
  ['EMPRESA_NOMBRE', ''],
  ['EMPRESA_RUC', ''],
  ['EMPRESA_DIRECCION', ''],
  ['EMPRESA_TELEFONO', ''],
  ['EMPRESA_CORREO', ''],
  ['MONEDA', 'PEN'],
  ['SIMBOLO', 'S/'],
  ['IGV_PORCENTAJE', '18'],
  ['PRECIOS_INCLUYEN_IGV', 'NO'],
  ['VALIDEZ_DIAS', '15'],
  ['CONDICIONES', ''],
  ['FORMA_PAGO', ''],
  ['TEXTO_PRIVACIDAD', ''],
  ['PLANTILLA_DOC_ID', ''],
  ['CARPETA_PDF_ID', ''],
  ['CARPETA_RESPALDO_ID', ''],
  ['CORREO_COPIA', '']
];

var NOMBRES_HOJA_POR_DEFECTO = ['Hoja 1', 'Hoja1', 'Sheet1', 'Sheet 1'];

// ---------- Funciones puras ----------

/** Encabezados esperados que no están en la fila existente, en el orden del esquema. */
function encabezadosFaltantes(existentes, esperados) {
  var presentes = existentes.map(function (e) {
    return String(e).trim();
  });
  return esperados.filter(function (e) {
    return presentes.indexOf(e) < 0;
  });
}

/** Pares [clave, valor] de CONFIG_POR_DEFECTO cuyas claves no están en la hoja. */
function clavesFaltantes(clavesExistentes) {
  var presentes = clavesExistentes.map(function (c) {
    return String(c).trim();
  });
  return CONFIG_POR_DEFECTO.filter(function (par) {
    return presentes.indexOf(par[0]) < 0;
  });
}

/** { encabezado: índice base 0 } a partir de la fila de encabezados. */
function indiceColumnas(encabezados) {
  var indice = {};
  encabezados.forEach(function (e, i) {
    var nombre = String(e).trim();
    if (nombre !== '' && !(nombre in indice)) indice[nombre] = i;
  });
  return indice;
}

/**
 * Arma una fila para escribir con setValues, poniendo cada valor en la posición real de su columna.
 * Todo pasa por sanearCelda. Las columnas que no vienen en `registro` conservan el valor de `filaActual`.
 * @param {Object<string,number>} indice De indiceColumnas.
 * @param {number} ancho Cantidad de columnas de la hoja.
 * @param {Object} registro { columna: valor }
 * @param {Array=} filaActual Fila existente (al actualizar).
 * @return {Array}
 */
function armarFila(indice, ancho, registro, filaActual) {
  var fila = [];
  for (var i = 0; i < ancho; i++) fila.push(filaActual && i < filaActual.length ? filaActual[i] : '');
  Object.keys(registro).forEach(function (col) {
    if (!(col in indice)) throw new Error('Falta la columna ' + col + '. Ejecuta instalar().');
    fila[indice[col]] = registro[col];
  });
  return fila.map(sanearCelda);
}

// ---------- Acceso a Sheets ----------

function libro() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/** Hoja por nombre; lanza si no existe (falta correr instalar()). */
function hoja(nombre) {
  var h = libro().getSheetByName(nombre);
  if (!h) throw new Error('Falta la hoja ' + nombre + '. Ejecuta instalar().');
  return h;
}

/**
 * Lee una hoja completa.
 * @return {{hoja: Object, indice: Object<string,number>, filas: Array[]}} filas sin encabezado.
 */
function leerTabla(nombre) {
  var h = hoja(nombre);
  // getDataRange = de A1 a la última fila y columna con datos, en una sola llamada (una hoja vacía da [['']]).
  var valores = h.getDataRange().getValues();
  if (!valores.length) return { hoja: h, indice: {}, filas: [] };
  return { hoja: h, indice: indiceColumnas(valores[0]), filas: valores.slice(1) };
}

/** Convierte filas en objetos con las columnas del esquema (texto pasado por leerCelda). */
function filasComoObjetos(nombre) {
  var t = leerTabla(nombre);
  return t.filas.map(function (fila) {
    var obj = {};
    ESQUEMA[nombre].forEach(function (col) {
      obj[col] = col in t.indice ? leerCelda(fila[t.indice[col]]) : '';
    });
    return obj;
  });
}

/** Aplica formatos de texto y monto a toda la columna (desde la fila 2). */
function aplicarFormatos(h, nombre, indice) {
  var filas = Math.max(h.getMaxRows() - 1, 1);
  (COLUMNAS_TEXTO[nombre] || []).forEach(function (col) {
    if (col in indice) h.getRange(2, indice[col] + 1, filas, 1).setNumberFormat('@');
  });
  (COLUMNAS_MONTO[nombre] || []).forEach(function (col) {
    if (col in indice) h.getRange(2, indice[col] + 1, filas, 1).setNumberFormat('0.00');
  });
}

/** Aplica formatos de texto y monto solo a unas filas (las que se acaban de agregar). */
function aplicarFormatosFilas(h, nombre, indice, desde, cantidad) {
  (COLUMNAS_TEXTO[nombre] || []).forEach(function (col) {
    if (col in indice) h.getRange(desde, indice[col] + 1, cantidad, 1).setNumberFormat('@');
  });
  (COLUMNAS_MONTO[nombre] || []).forEach(function (col) {
    if (col in indice) h.getRange(desde, indice[col] + 1, cantidad, 1).setNumberFormat('0.00');
  });
}

/**
 * Crea o completa las 6 hojas. No borra datos. Se puede ejecutar varias veces.
 * Ejecútala desde el editor de Apps Script (la primera vez pide autorización).
 */
function instalar() {
  var ss = libro();
  ss.setSpreadsheetTimeZone(ZONA_HORARIA);
  var resumen = { hojasCreadas: [], encabezadosAgregados: {}, clavesAgregadas: [], hojaBorrada: null };

  Object.keys(ESQUEMA).forEach(function (nombre) {
    var esperados = ESQUEMA[nombre];
    var h = ss.getSheetByName(nombre);
    if (!h) {
      h = ss.insertSheet(nombre);
      resumen.hojasCreadas.push(nombre);
    }
    var ultimaCol = h.getLastColumn();
    var existentes = ultimaCol > 0 ? h.getRange(1, 1, 1, ultimaCol).getValues()[0] : [];
    // Quita celdas vacías del final para no dejar huecos.
    while (existentes.length && String(existentes[existentes.length - 1]).trim() === '') existentes.pop();

    var faltantes = encabezadosFaltantes(existentes, esperados);
    if (faltantes.length) {
      h.getRange(1, existentes.length + 1, 1, faltantes.length).setValues([faltantes]);
      resumen.encabezadosAgregados[nombre] = faltantes;
    }
    var total = existentes.length + faltantes.length;
    h.getRange(1, 1, 1, total).setFontWeight('bold');
    h.setFrozenRows(1);

    var indice = indiceColumnas(h.getRange(1, 1, 1, total).getValues()[0]);
    aplicarFormatos(h, nombre, indice);
  });

  // Config: solo agrega las claves que faltan; nunca pisa valores.
  var config = ss.getSheetByName('Config');
  var ultima = config.getLastRow();
  var claves = ultima > 1 ? config.getRange(2, 1, ultima - 1, 1).getValues().map(function (f) { return f[0]; }) : [];
  var nuevas = clavesFaltantes(claves);
  if (nuevas.length) {
    config.getRange(ultima + 1, 1, nuevas.length, 2).setNumberFormat('@').setValues(nuevas);
    resumen.clavesAgregadas = nuevas.map(function (p) { return p[0]; });
  }

  // Borra la hoja por defecto solo si está totalmente vacía.
  ss.getSheets().forEach(function (h) {
    var n = h.getName();
    if (NOMBRES_HOJA_POR_DEFECTO.indexOf(n) >= 0 && !(n in ESQUEMA) &&
        h.getLastRow() === 0 && h.getLastColumn() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(h);
      resumen.hojaBorrada = n;
    }
  });

  if (typeof limpiarCacheConfig === 'function') limpiarCacheConfig();
  Logger.log(JSON.stringify(resumen, null, 2));
  return resumen;
}

if (typeof module !== 'undefined') {
  module.exports = {
    ESQUEMA, COLUMNAS_TEXTO, COLUMNAS_MONTO, CONFIG_POR_DEFECTO,
    encabezadosFaltantes, clavesFaltantes, indiceColumnas, armarFila
  };
}
