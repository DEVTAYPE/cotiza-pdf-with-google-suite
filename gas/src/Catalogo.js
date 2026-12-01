// Catálogo de productos y servicios (hoja Catalogo).

/**
 * Filtra los ítems activos y convierte el precio a céntimos. Puro.
 * Omite filas sin descripción o con precio que no es un número mayor o igual a 0.
 * @param {Object[]} filas Objetos con las columnas de ESQUEMA.Catalogo.
 * @return {{items: Object[], omitidas: string[]}} omitidas = códigos de filas activas inválidas.
 */
function interpretarCatalogo(filas) {
  var items = [];
  var omitidas = [];
  filas.forEach(function (f) {
    if (String(f.activo).trim().toUpperCase() !== 'SI') return;
    var descripcion = String(f.descripcion === undefined || f.descripcion === null ? '' : f.descripcion).trim();
    var precio = typeof f.precio_unitario === 'number' ? f.precio_unitario : Number(String(f.precio_unitario).replace(',', '.'));
    if (descripcion === '' || String(f.precio_unitario).trim() === '' || !isFinite(precio) || precio < 0) {
      omitidas.push(String(f.codigo || '(sin código)'));
      return;
    }
    items.push({
      codigo: String(f.codigo === undefined || f.codigo === null ? '' : f.codigo).trim(),
      descripcion: descripcion,
      unidad: String(f.unidad === undefined || f.unidad === null ? '' : f.unidad).trim(),
      precio_unitario: solesACentimos(precio)
    });
  });
  return { items: items, omitidas: omitidas };
}

/** Ítems activos del catálogo con precio en céntimos. */
function listarCatalogo() {
  var r = interpretarCatalogo(filasComoObjetos('Catalogo'));
  if (r.omitidas.length) console.warn('Catálogo: filas activas omitidas por datos inválidos: ' + r.omitidas.join(', '));
  return { items: r.items };
}

if (typeof module !== 'undefined') module.exports = { interpretarCatalogo };
