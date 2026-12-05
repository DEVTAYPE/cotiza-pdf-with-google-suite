// SOLO DESARROLLO. Datos ficticios para probar el historial (cotizaciones.listar).
// sembrarDatosPrueba() y borrarDatosPrueba() se ejecutan a mano desde el editor de Apps Script.
// Solo tocan filas con número COT-PRUEBA-NNNN (Cotizaciones) e id prueba-cliente-NN (Clientes).
// El correlativo las ignora: no siguen el formato COT-AAAA-NNNN.
// Depende de Hojas.js (leerTabla), Cotizaciones.js (agregarFilas, conCandado), Calculos.js y Formato.js.

var RE_NUMERO_PRUEBA = /^COT-PRUEBA-\d{4}$/;
var RE_ID_CLIENTE_PRUEBA = /^prueba-cliente-\d{2}$/;
var CANTIDAD_PRUEBA = 25;
var HORA_MS = 3600000;

var CLIENTES_PRUEBA = [
  { nombre: 'José García Pérez', correo: 'jose.garcia@example.com', telefono: '987654321' },
  { nombre: 'María Núñez Quispe', correo: 'maria.nunez@example.com', telefono: '' },
  { nombre: 'Constructora Ñahui S.A.C.', correo: 'compras@nahui.example.com', telefono: '014567890' },
  { nombre: 'Óscar Ramírez Díaz', correo: 'oscar.ramirez@example.com', telefono: '' },
  { nombre: 'Lucía Fernández Ávila', correo: 'lucia.fernandez@example.com', telefono: '956123478' }
];

// Ciclo de 6 estados contra 5 clientes: cada cliente queda con estados distintos.
var ESTADOS_PRUEBA = ['ENVIADA', 'GENERADA', 'ENVIADA', 'ANULADA', 'GENERADA', 'ERROR'];

// ---------- Funciones puras ----------

function esNumeroPrueba(numero) {
  return RE_NUMERO_PRUEBA.test(String(numero === undefined || numero === null ? '' : numero).trim());
}

function esClientePrueba(id) {
  return RE_ID_CLIENTE_PRUEBA.test(String(id === undefined || id === null ? '' : id).trim());
}

/**
 * Registros ficticios: 5 clientes (OTRO, PRUEBA-01…) y 25 cotizaciones COT-PRUEBA-0001…0025.
 * La 0025 es la más reciente (fecha = ahora); las demás, 36 h antes cada una.
 * Montos en soles, como se escriben en la hoja.
 * @param {Date} ahora
 * @return {{clientes: Object[], cotizaciones: Object[]}}
 */
function filasPrueba(ahora) {
  var t0 = ahora.getTime();
  var clientes = CLIENTES_PRUEBA.map(function (c, i) {
    var n = String(i + 1).padStart(2, '0');
    return {
      id: 'prueba-cliente-' + n,
      tipo_doc: 'OTRO',
      num_doc: 'PRUEBA-' + n,
      nombre: c.nombre,
      correo: c.correo,
      telefono: c.telefono,
      creado_en: new Date(t0 - 60 * 24 * HORA_MS),
      actualizado_en: new Date(t0 - 60 * 24 * HORA_MS)
    };
  });

  var cotizaciones = [];
  for (var n = 1; n <= CANTIDAD_PRUEBA; n++) {
    var cliente = clientes[(n - 1) % clientes.length];
    var estado = ESTADOS_PRUEBA[(n - 1) % ESTADOS_PRUEBA.length];
    var fecha = new Date(t0 - (CANTIDAD_PRUEBA - n) * 36 * HORA_MS);
    var subtotal = 15000 + n * 23750; // céntimos
    var igv = Math.round(subtotal * 18 / 100);
    var reenvios = estado === 'ENVIADA' ? n % 3 : 0;
    cotizaciones.push({
      numero: 'COT-PRUEBA-' + String(n).padStart(4, '0'),
      fecha: fecha,
      valido_hasta: new Date(fecha.getTime() + 15 * 24 * HORA_MS),
      cliente_id: cliente.id,
      cliente_nombre: cliente.nombre,
      cliente_correo: cliente.correo,
      moneda: 'PEN',
      subtotal: subtotal / 100,
      igv: igv / 100,
      total: (subtotal + igv) / 100,
      precios_incluyen_igv: 'NO',
      estado: estado,
      pdf_id: '',
      pdf_url: '',
      notas: 'Dato de prueba. Bórralo con borrarDatosPrueba().',
      idempotencia: '',
      enviada_en: estado === 'ENVIADA' ? new Date(fecha.getTime() + 2 * HORA_MS) : '',
      reenvios: reenvios,
      ultimo_reenvio_en: reenvios > 0 ? new Date(fecha.getTime() + 24 * HORA_MS) : '',
      creada_en: fecha
    });
  }
  return { clientes: clientes, cotizaciones: cotizaciones };
}

/**
 * Índices de fila (base 0, sin encabezado) → bloques [filaHoja, cantidad] contiguos,
 * de abajo hacia arriba, para borrar sin correr las filas que faltan. Puro.
 * @param {number[]} indices
 * @return {Array<[number, number]>}
 */
function bloquesABorrar(indices) {
  var orden = indices.slice().sort(function (a, b) {
    return b - a;
  });
  var bloques = [];
  orden.forEach(function (i) {
    var ultimo = bloques[bloques.length - 1];
    var fila = i + 2; // +1 por base 1 y +1 por el encabezado
    if (ultimo && ultimo[0] === fila + 1) {
      ultimo[0] = fila;
      ultimo[1]++;
    } else {
      bloques.push([fila, 1]);
    }
  });
  return bloques;
}

// ---------- Hojas ----------

/** Borra las filas de prueba de una hoja. Llamar bajo candado. @return {number} filas borradas. */
function borrarFilasPrueba(nombre, columna, esPrueba) {
  var t = leerTabla(nombre);
  var col = t.indice[columna];
  if (col === undefined) throw new Error('Falta la columna ' + columna + ' en ' + nombre + '. Ejecuta instalar().');
  var indices = [];
  t.filas.forEach(function (f, i) {
    if (esPrueba(leerCelda(f[col]))) indices.push(i);
  });
  if (indices.length && indices.length === t.filas.length) {
    // Sheets no deja borrar todas las filas sin congelar: si solo hay datos de prueba, se vacían.
    t.hoja.getRange(2, 1, t.filas.length, t.hoja.getLastColumn()).clearContent();
    return indices.length;
  }
  bloquesABorrar(indices).forEach(function (b) {
    t.hoja.deleteRows(b[0], b[1]);
  });
  return indices.length;
}

function borrarTodoPrueba() {
  var resumen = {
    cotizaciones: borrarFilasPrueba('Cotizaciones', 'numero', esNumeroPrueba),
    clientes: borrarFilasPrueba('Clientes', 'id', esClientePrueba)
  };
  limpiarCacheDocumentos();
  return resumen;
}

/**
 * SOLO DESARROLLO. Escribe 5 clientes y 25 cotizaciones ficticias (COT-PRUEBA-0001…0025).
 * Si ya había datos de prueba, los reemplaza. No toca ninguna otra fila.
 */
function sembrarDatosPrueba() {
  var resumen = conCandado(function () {
    var borradas = borrarTodoPrueba();
    var datos = filasPrueba(new Date());
    agregarFilas('Clientes', datos.clientes);
    agregarFilas('Cotizaciones', datos.cotizaciones);
    limpiarCacheDocumentos();
    return { reemplazadas: borradas, clientes: datos.clientes.length, cotizaciones: datos.cotizaciones.length };
  });
  Logger.log(JSON.stringify(resumen, null, 2));
  return resumen;
}

/** SOLO DESARROLLO. Borra únicamente las filas COT-PRUEBA-NNNN y los clientes prueba-cliente-NN. */
function borrarDatosPrueba() {
  var resumen = conCandado(borrarTodoPrueba);
  Logger.log(JSON.stringify(resumen, null, 2));
  return resumen;
}

if (typeof module !== 'undefined') {
  module.exports = { esNumeroPrueba, esClientePrueba, filasPrueba, bloquesABorrar, sembrarDatosPrueba, borrarDatosPrueba, CANTIDAD_PRUEBA };
}
