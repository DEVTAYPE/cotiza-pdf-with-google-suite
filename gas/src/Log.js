// Registro de eventos en la hoja Log y en la consola (Stackdriver).
// NUNCA pasar nombres, documentos, correos ni teléfonos en el mensaje.

var NIVELES_LOG = ['INFO', 'WARN', 'ERROR'];
var MAX_MENSAJE_LOG = 300;

/**
 * Arma la fila del Log. Puro.
 * @return {Array} [fecha, nivel, accion, codigo, duracion_ms, mensaje] saneados.
 */
function filaLog(fecha, nivel, accion, codigo, duracionMs, mensaje) {
  var n = NIVELES_LOG.indexOf(nivel) >= 0 ? nivel : 'INFO';
  var texto = String(mensaje === undefined || mensaje === null ? '' : mensaje).slice(0, MAX_MENSAJE_LOG);
  var ms = typeof duracionMs === 'number' && isFinite(duracionMs) ? Math.round(duracionMs) : '';
  return [fecha, n, String(accion || ''), String(codigo || ''), ms, texto].map(sanearCelda);
}

/**
 * Registra un evento. Nunca lanza: si la hoja falla, queda solo en la consola.
 * @param {string} nivel INFO | WARN | ERROR
 * @param {string} accion
 * @param {string} codigo
 * @param {number} duracionMs
 * @param {string} mensaje Sin datos personales.
 */
function registrar(nivel, accion, codigo, duracionMs, mensaje) {
  var fila = filaLog(new Date(), nivel, accion, codigo, duracionMs, mensaje);
  var linea = '[' + fila[1] + '] ' + fila[2] + ' ' + fila[3] + ' (' + fila[4] + ' ms) ' + fila[5];
  if (fila[1] === 'ERROR') console.error(linea);
  else if (fila[1] === 'WARN') console.warn(linea);
  else console.log(linea);
  try {
    hoja('Log').appendRow(fila);
  } catch (e) {
    console.error('No se pudo escribir en la hoja Log: ' + (e && e.message ? e.message : e));
  }
}

if (typeof module !== 'undefined') module.exports = { filaLog, registrar };
