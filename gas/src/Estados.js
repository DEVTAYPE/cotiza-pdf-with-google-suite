// Estados de una cotización y transiciones permitidas. Funciones puras.
// GENERANDO → GENERADA → ENVIADA (reenvíos) · GENERADA → ANULADA · GENERANDO → ERROR

var ESTADOS = ['GENERANDO', 'GENERADA', 'ENVIADA', 'ANULADA', 'ERROR'];

/** Estado en palabras, para los mensajes al usuario. */
var ESTADO_TEXTO = {
  GENERANDO: 'en proceso',
  GENERADA: 'generada',
  ENVIADA: 'enviada',
  ANULADA: 'anulada',
  ERROR: 'con error'
};

function normalizarEstado(estado) {
  return String(estado === undefined || estado === null ? '' : estado).trim().toUpperCase();
}

/** Solo una cotización GENERADA se puede enviar. */
function puedeEnviar(estado) {
  return normalizarEstado(estado) === 'GENERADA';
}

/** Solo una cotización ENVIADA se puede reenviar. */
function puedeReenviar(estado) {
  return normalizarEstado(estado) === 'ENVIADA';
}

/** Solo una cotización GENERADA (aún no enviada) se puede anular. */
function puedeAnular(estado) {
  return normalizarEstado(estado) === 'GENERADA';
}

/** "La cotización COT-2026-0001 está anulada." */
function textoEstado(numero, estado) {
  var e = normalizarEstado(estado);
  return 'La cotización ' + numero + ' está ' + (ESTADO_TEXTO[e] || 'en un estado desconocido') + '.';
}

if (typeof module !== 'undefined') {
  module.exports = { ESTADOS, ESTADO_TEXTO, puedeEnviar, puedeReenviar, puedeAnular, textoEstado };
}
