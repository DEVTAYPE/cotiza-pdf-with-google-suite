// Formatos de presentación para el PDF y el correo (es-PE). Sin Intl: el resultado no depende del motor.
// Funciones puras, salvo formatearFecha (usa Utilities.formatDate; las pruebas lo sustituyen).

var MS_POR_DIA = 86400000;

/** Agrega separadores de miles con coma a una cadena de dígitos. "1234567" → "1,234,567". */
function separarMiles(digitos) {
  return digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Céntimos enteros → "S/ 1,234.50". Negativos: "-S/ 1.00".
 * @param {number} centimos
 * @param {string=} simbolo Por defecto "S/".
 * @return {string}
 */
function formatearMoneda(centimos, simbolo) {
  var s = simbolo === undefined || simbolo === null || simbolo === '' ? 'S/' : String(simbolo);
  var n = Math.round(Number(centimos) || 0);
  var signo = n < 0 ? '-' : '';
  var abs = Math.abs(n);
  var enteros = Math.floor(abs / 100);
  var decimales = abs % 100;
  return signo + s + ' ' + separarMiles(String(enteros)) + '.' + (decimales < 10 ? '0' : '') + decimales;
}

/**
 * Cantidad con hasta 3 decimales, sin ceros sobrantes. 1500 → "1,500"; 2.5 → "2.5"; 0.125 → "0.125".
 * @param {number} n
 * @return {string}
 */
function formatearCantidad(n) {
  var milesimas = Math.round(Math.abs(Number(n) || 0) * 1000);
  var signo = Number(n) < 0 && milesimas > 0 ? '-' : '';
  var enteros = Math.floor(milesimas / 1000);
  var resto = milesimas % 1000;
  var texto = separarMiles(String(enteros));
  if (resto > 0) texto += '.' + String(resto).padStart(3, '0').replace(/0+$/, '');
  return signo + texto;
}

/** Porcentaje sin ceros sobrantes: 18 → "18"; 18.5 → "18.5". */
function formatearPorcentaje(n) {
  return formatearCantidad(n);
}

/**
 * Suma días a una fecha. Lima no tiene horario de verano, así que sumar 24 h por día es exacto.
 * @param {Date} fecha
 * @param {number} dias
 * @return {Date}
 */
function sumarDias(fecha, dias) {
  return new Date(fecha.getTime() + dias * MS_POR_DIA);
}

/** Fecha → "dd/mm/aaaa" en hora de Lima. */
function formatearFecha(fecha) {
  if (!(fecha instanceof Date) || isNaN(fecha.getTime())) return '';
  return Utilities.formatDate(fecha, ZONA_HORARIA, 'dd/MM/yyyy');
}

if (typeof module !== 'undefined') {
  module.exports = { formatearMoneda, formatearCantidad, formatearPorcentaje, sumarDias, formatearFecha, MS_POR_DIA };
}
