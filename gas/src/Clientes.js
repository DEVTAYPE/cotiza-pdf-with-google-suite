// Clientes (hoja Clientes): búsqueda y alta/actualización por tipo_doc + num_doc.

var MAX_RESULTADOS_CLIENTES = 10;
var ESPERA_CANDADO_MS = 10000;

/** Minúsculas y sin tildes, para comparar. Puro. */
function normalizarBusqueda(texto) {
  return String(texto === undefined || texto === null ? '' : texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Busca en nombre y num_doc sin distinguir mayúsculas ni tildes. Primero los que empiezan con el texto. Puro.
 * @param {Object[]} clientes
 * @param {string} texto Ya validado (2+ caracteres).
 * @param {number=} max
 */
function filtrarClientes(clientes, texto, max) {
  var limite = max || MAX_RESULTADOS_CLIENTES;
  var buscado = normalizarBusqueda(texto);
  var alInicio = [];
  var enMedio = [];
  clientes.forEach(function (c) {
    var nombre = normalizarBusqueda(c.nombre);
    var doc = normalizarBusqueda(c.num_doc);
    if (nombre.indexOf(buscado) === 0 || doc.indexOf(buscado) === 0) alInicio.push(c);
    else if (nombre.indexOf(buscado) > 0 || doc.indexOf(buscado) > 0) enMedio.push(c);
  });
  return alInicio.concat(enMedio).slice(0, limite);
}

/** Fecha de la hoja → ISO 8601 en hora de Lima ('' si no hay fecha). */
function fechaAIso(valor) {
  if (!(valor instanceof Date) || isNaN(valor.getTime())) return valor ? String(valor) : '';
  return Utilities.formatDate(valor, ZONA_HORARIA, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

/** Cliente para la API (sin fechas). */
function clientePublico(c) {
  return {
    id: String(c.id),
    tipo_doc: String(c.tipo_doc),
    num_doc: String(c.num_doc),
    nombre: String(c.nombre),
    correo: String(c.correo),
    telefono: String(c.telefono)
  };
}

/** @param {string} texto Ya validado con validarTextoBusqueda. */
function buscarClientes(texto) {
  var clientes = filasComoObjetos('Clientes').filter(function (c) {
    return String(c.id).trim() !== '';
  });
  return { clientes: filtrarClientes(clientes, texto).map(clientePublico) };
}

/**
 * Crea o actualiza un cliente. Clave única: tipo_doc + num_doc.
 * @param {Object} cliente Ya validado y normalizado con validarCliente.
 * @return {{cliente: Object, creado: boolean}}
 */
function guardarCliente(cliente) {
  var candado = LockService.getScriptLock();
  candado.waitLock(ESPERA_CANDADO_MS);
  try {
    var t = leerTabla('Clientes');
    var ix = t.indice;
    var cols = ESQUEMA.Clientes;
    cols.forEach(function (col) {
      if (!(col in ix)) throw new Error('Falta la columna ' + col + ' en Clientes. Ejecuta instalar().');
    });
    var ahora = new Date();

    var filaHoja = -1;
    for (var i = 0; i < t.filas.length; i++) {
      var f = t.filas[i];
      if (String(leerCelda(f[ix.tipo_doc])).toUpperCase() === cliente.tipo_doc &&
          String(leerCelda(f[ix.num_doc])).toUpperCase() === cliente.num_doc.toUpperCase()) {
        filaHoja = i + 2;
        break;
      }
    }

    var registro;
    var creado = filaHoja < 0;
    if (creado) {
      registro = {
        id: Utilities.getUuid(), tipo_doc: cliente.tipo_doc, num_doc: cliente.num_doc, nombre: cliente.nombre,
        correo: cliente.correo, telefono: cliente.telefono, creado_en: ahora, actualizado_en: ahora
      };
      filaHoja = Math.max(t.hoja.getLastRow(), 1) + 1;
    } else {
      var actual = t.filas[filaHoja - 2];
      registro = {
        id: leerCelda(actual[ix.id]), tipo_doc: cliente.tipo_doc, num_doc: cliente.num_doc, nombre: cliente.nombre,
        correo: cliente.correo, telefono: cliente.telefono, creado_en: actual[ix.creado_en], actualizado_en: ahora
      };
    }

    // Escribe toda la fila respetando el orden real de las columnas en la hoja.
    var ancho = t.hoja.getLastColumn();
    var fila = creado ? new Array(ancho).fill('') : t.filas[filaHoja - 2].slice(0, ancho);
    cols.forEach(function (col) {
      fila[ix[col]] = registro[col];
    });
    fila = fila.map(sanearCelda);
    var rango = t.hoja.getRange(filaHoja, 1, 1, ancho);
    t.hoja.getRange(filaHoja, ix.num_doc + 1).setNumberFormat('@');
    t.hoja.getRange(filaHoja, ix.telefono + 1).setNumberFormat('@');
    rango.setValues([fila]);
    // El historial guarda en caché los documentos de los clientes (Historial.js).
    if (typeof limpiarCacheDocumentos === 'function') {
      try {
        limpiarCacheDocumentos();
      } catch (e) {
        console.warn('No se pudo limpiar la caché de documentos: ' + (e && e.message ? e.message : e));
      }
    }

    var salida = clientePublico(registro);
    salida.creado_en = fechaAIso(registro.creado_en);
    salida.actualizado_en = fechaAIso(registro.actualizado_en);
    return { cliente: salida, creado: creado };
  } finally {
    candado.releaseLock();
  }
}

if (typeof module !== 'undefined') module.exports = { normalizarBusqueda, filtrarClientes, fechaAIso, guardarCliente };
