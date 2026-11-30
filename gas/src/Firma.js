// Firma HMAC-SHA256 del contrato (ver docs/API.md). Funciones puras.

/**
 * Convierte bytes a hex minúscula. Apps Script devuelve bytes con signo
 * (-128..127), por eso se normalizan con (b & 0xff).
 * @param {number[]} bytes
 * @return {string}
 */
function bytesAHex(bytes) {
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i] & 0xff;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}

/**
 * HMAC-SHA256(secreto, payload) en hex minúscula. Firma el string exacto recibido.
 * @param {string} secreto
 * @param {string} payload
 * @return {string}
 */
function calcularFirma(secreto, payload) {
  var bytes = Utilities.computeHmacSha256Signature(payload, secreto, Utilities.Charset.UTF_8);
  return bytesAHex(bytes);
}

/**
 * Compara dos strings en tiempo constante respecto al contenido.
 * Si el largo difiere, rechaza de inmediato (el largo de una firma no es secreto).
 * @param {string} a
 * @param {string} b
 * @return {boolean}
 */
function compararSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  var diferencia = 0;
  for (var i = 0; i < a.length; i++) {
    diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diferencia === 0;
}

if (typeof module !== 'undefined') module.exports = { bytesAHex, calcularFirma, compararSeguro };
