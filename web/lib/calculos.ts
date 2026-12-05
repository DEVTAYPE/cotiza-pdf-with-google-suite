// Cálculo de importes y totales. Módulo puro: misma regla que gas/src/Calculos.js.
// Montos en céntimos enteros. Casos de referencia: docs/casos-calculo.json (los prueban web y gas).

export type ItemCalculo = { cantidad: number; precio_unitario: number };
export type Totales = { importes: number[]; subtotal: number; igv: number; total: number };

/**
 * Importe de una línea en céntimos: Math.round(cantidad × precio).
 * Se calcula en milésimas enteras para evitar errores de coma flotante
 * (0.145 × 100 da 14.4999… en JS; el resultado correcto es 15).
 */
export function calcularImporte(cantidad: number, precioCentimos: number): number {
  const milesimas = Math.round(cantidad * 1000);
  return Math.round((milesimas * precioCentimos) / 1000);
}

/** Sin IGV incluido, el IGV se suma. Con IGV incluido, el subtotal se despeja del total. */
export function calcularTotales(items: ItemCalculo[], igvPorcentaje: number, preciosIncluyenIgv: boolean): Totales {
  const importes = items.map((it) => calcularImporte(it.cantidad, it.precio_unitario));
  const suma = importes.reduce((a, b) => a + b, 0);
  if (preciosIncluyenIgv) {
    const total = suma;
    const subtotal = Math.round((total * 100) / (100 + igvPorcentaje));
    return { importes, subtotal, igv: total - subtotal, total };
  }
  const subtotal = suma;
  const igv = Math.round((subtotal * igvPorcentaje) / 100);
  return { importes, subtotal, igv, total: subtotal + igv };
}
