// Correlativo de cotizaciones: COT-AAAA-NNNN, se reinicia cada año.

var RE_NUMERO_COTIZACION = /^COT-(\d{4})-(\d{4})$/;
var ESPERA_CORRELATIVO_MS = 10000;

/**
 * Siguiente número del año a partir de los números existentes. Puro.
 * Ignora otros años y valores que no siguen el formato.
 * @param {Array<*>} numeros
 * @param {number} anio
 * @return {string} COT-AAAA-NNNN
 */
function calcularSiguienteNumero(numeros, anio) {
  if (!Number.isInteger(anio) || anio < 2000 || anio > 9999) throw new Error('Año inválido para el correlativo.');
  var mayor = 0;
  numeros.forEach(function (n) {
    var m = RE_NUMERO_COTIZACION.exec(String(n === undefined || n === null ? '' : n).trim());
    if (m && Number(m[1]) === anio) mayor = Math.max(mayor, Number(m[2]));
  });
  if (mayor >= 9999) throw new Error('Se agotó el correlativo de ' + anio + '.');
  return 'COT-' + anio + '-' + String(mayor + 1).padStart(4, '0');
}

/** Año actual en Lima. */
function anioActualLima() {
  return Number(Utilities.formatDate(new Date(), ZONA_HORARIA, 'yyyy'));
}

/**
 * Reserva el siguiente número bajo el candado del script (espera máx. 10 s).
 * Si se pasa alReservar(numero, tabla), se ejecuta dentro del candado para escribir la fila sin carreras.
 * `tabla` es la hoja Cotizaciones ya leída (leerTabla), para revisar otras columnas sin leer dos veces.
 * @param {number=} anio Por defecto, el año actual en Lima.
 * @param {function(string, Object): *=} alReservar
 * @return {string}
 */
function siguienteNumero(anio, alReservar) {
  var a = anio || anioActualLima();
  var candado = LockService.getScriptLock();
  candado.waitLock(ESPERA_CORRELATIVO_MS);
  try {
    var t = leerTabla('Cotizaciones');
    var col = t.indice.numero;
    if (col === undefined) throw new Error('Falta la columna numero en Cotizaciones. Ejecuta instalar().');
    var numero = calcularSiguienteNumero(
      t.filas.map(function (f) {
        return leerCelda(f[col]);
      }),
      a
    );
    if (typeof alReservar === 'function') alReservar(numero, t);
    return numero;
  } finally {
    candado.releaseLock();
  }
}

if (typeof module !== 'undefined') module.exports = { calcularSiguienteNumero, siguienteNumero };
