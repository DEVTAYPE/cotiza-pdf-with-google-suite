// Cálculo de importes y totales. Funciones puras. Montos en céntimos (enteros).
// Casos de referencia: docs/casos-calculo.json (los usan las pruebas de gas y de web).

/**
 * Importe de una línea en céntimos: Math.round(cantidad × precio).
 * Se calcula en milésimas enteras para evitar errores de coma flotante
 * (0.145 × 100 da 14.4999… en JS; el resultado correcto es 15).
 * @param {number} cantidad Hasta 3 decimales.
 * @param {number} precioCentimos Entero.
 * @return {number}
 */
function calcularImporte(cantidad, precioCentimos) {
  var milesimas = Math.round(cantidad * 1000);
  return Math.round((milesimas * precioCentimos) / 1000);
}

/**
 * @param {{cantidad: number, precio_unitario: number}[]} items precio_unitario en céntimos.
 * @param {number} igvPorcentaje Por ejemplo 18.
 * @param {boolean} preciosIncluyenIgv
 * @return {{importes: number[], subtotal: number, igv: number, total: number}}
 */
function calcularTotales(items, igvPorcentaje, preciosIncluyenIgv) {
  var importes = items.map(function (it) {
    return calcularImporte(it.cantidad, it.precio_unitario);
  });
  var suma = importes.reduce(function (a, b) {
    return a + b;
  }, 0);
  var subtotal, igv, total;
  if (preciosIncluyenIgv) {
    total = suma;
    subtotal = Math.round((total * 100) / (100 + igvPorcentaje));
    igv = total - subtotal;
  } else {
    subtotal = suma;
    igv = Math.round((subtotal * igvPorcentaje) / 100);
    total = subtotal + igv;
  }
  return { importes: importes, subtotal: subtotal, igv: igv, total: total };
}

/** Soles (como vienen de la hoja) → céntimos enteros. 12.5 → 1250. */
function solesACentimos(soles) {
  return Math.round(Math.round(soles * 1000) / 10);
}

/** Céntimos → soles para escribir en la hoja. 1250 → 12.5. */
function centimosASoles(centimos) {
  return centimos / 100;
}

if (typeof module !== 'undefined') {
  module.exports = { calcularImporte, calcularTotales, solesACentimos, centimosASoles };
}
