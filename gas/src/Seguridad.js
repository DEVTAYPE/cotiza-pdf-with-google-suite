// Protección contra inyección de fórmulas en Sheets. Funciones puras.
// Toda escritura a una hoja pasa por sanearCelda().

var RE_INICIO_PELIGROSO = /^[=+\-@\t\r\n]/;

/**
 * Si el texto empieza con = + - @, tabulación o salto de línea, antepone un apóstrofo
 * para que Sheets lo guarde como texto y no lo ejecute. Los no-texto pasan igual.
 * @param {*} valor
 * @return {*}
 */
function sanearCelda(valor) {
  if (typeof valor !== 'string') return valor;
  return RE_INICIO_PELIGROSO.test(valor) ? "'" + valor : valor;
}

/**
 * Inverso de sanearCelda al leer: quita el apóstrofo solo si lo pusimos nosotros.
 * @param {*} valor
 * @return {*}
 */
function leerCelda(valor) {
  if (typeof valor !== 'string') return valor;
  return valor.charAt(0) === "'" && RE_INICIO_PELIGROSO.test(valor.slice(1)) ? valor.slice(1) : valor;
}

if (typeof module !== 'undefined') module.exports = { sanearCelda, leerCelda };
