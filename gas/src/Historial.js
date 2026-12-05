// Historial: acción cotizaciones.listar (buscar, filtrar y paginar). Contrato en docs/API.md.
// Depende de Validacion.js (limpiarTexto), Clientes.js (normalizarBusqueda, fechaAIso),
// Cotizaciones.js (filaACotizacion) y Hojas.js (leerTabla, filasComoObjetos).

var ESTADOS_FILTRO = ['GENERADA', 'ENVIADA', 'ANULADA', 'ERROR'];
var MAX_TEXTO_HISTORIAL = 100;
var POR_PAGINA_DEFECTO = 20;
var MAX_POR_PAGINA = 50;

// ---------- Funciones puras ----------

/** true si v está vacío (no llegó). */
function sinValor(v) {
  return v === undefined || v === null || v === '';
}

/**
 * Valida los datos de cotizaciones.listar.
 * @param {Object} datos { q?, estado?, pagina?, por_pagina? }
 * @return {{ok: boolean, campos: Object<string,string>, valor: ?{q: string, estado: string, pagina: number, por_pagina: number}}}
 */
function validarListar(datos) {
  var campos = {};

  var q = '';
  if (!sinValor(datos.q)) {
    q = limpiarTexto(datos.q);
    if (q === null) campos.q = 'La búsqueda debe ser texto.';
    else if (q.length > MAX_TEXTO_HISTORIAL) campos.q = 'La búsqueda puede tener hasta ' + MAX_TEXTO_HISTORIAL + ' caracteres.';
  }

  var estado = '';
  if (!sinValor(datos.estado)) {
    estado = typeof datos.estado === 'string' ? datos.estado.trim().toUpperCase() : null;
    if (ESTADOS_FILTRO.indexOf(estado) < 0) campos.estado = 'Elige GENERADA, ENVIADA, ANULADA o ERROR.';
  }

  var pagina = sinValor(datos.pagina) ? 1 : datos.pagina;
  if (typeof pagina !== 'number' || !Number.isInteger(pagina) || pagina < 1) {
    campos.pagina = 'La página debe ser un número entero desde 1.';
  }

  var porPagina = sinValor(datos.por_pagina) ? POR_PAGINA_DEFECTO : datos.por_pagina;
  if (typeof porPagina !== 'number' || !Number.isInteger(porPagina) || porPagina < 1 || porPagina > MAX_POR_PAGINA) {
    campos.por_pagina = 'Se muestran de 1 a ' + MAX_POR_PAGINA + ' cotizaciones por página.';
  }

  var ok = Object.keys(campos).length === 0;
  return { ok: ok, campos: campos, valor: ok ? { q: q, estado: estado, pagina: pagina, por_pagina: porPagina } : null };
}

/** Milisegundos de una fecha de la hoja (0 si no es fecha), para ordenar. */
function tiempoDe(valor) {
  if (valor instanceof Date && !isNaN(valor.getTime())) return valor.getTime();
  var t = valor ? Date.parse(String(valor)) : NaN;
  return isNaN(t) ? 0 : t;
}

/**
 * Filtra, ordena (más reciente primero) y pagina. Puro.
 * Busca sin distinguir mayúsculas ni tildes en numero, cliente_nombre y el num_doc del cliente.
 * @param {Object[]} cotizaciones De filaACotizacion, en el orden de la hoja.
 * @param {Object<string,string>} docPorCliente { cliente_id: num_doc }
 * @param {{q: string, estado: string, pagina: number, por_pagina: number}} filtro Ya validado.
 * @return {{items: Object[], total: number, pagina: number, paginas: number}} items sin transformar.
 */
function filtrarCotizaciones(cotizaciones, docPorCliente, filtro) {
  var buscado = normalizarBusqueda(filtro.q);
  var filas = [];
  cotizaciones.forEach(function (c, posicion) {
    if (filtro.estado && c.estado !== filtro.estado) return;
    if (buscado) {
      var doc = docPorCliente[String(c.cliente_id)] || '';
      var texto = [c.numero, c.cliente_nombre, doc].map(normalizarBusqueda).join('\n');
      if (texto.indexOf(buscado) < 0) return;
    }
    filas.push({ c: c, t: tiempoDe(c.fecha), posicion: posicion });
  });
  filas.sort(function (a, b) {
    return b.t - a.t || b.posicion - a.posicion;
  });
  var total = filas.length;
  var paginas = Math.max(1, Math.ceil(total / filtro.por_pagina));
  var desde = (filtro.pagina - 1) * filtro.por_pagina;
  return {
    items: filas.slice(desde, desde + filtro.por_pagina).map(function (f) {
      return f.c;
    }),
    total: total,
    pagina: filtro.pagina,
    paginas: paginas
  };
}

/** Cotización → ítem del historial (montos en céntimos, fechas ISO de Lima). */
function itemHistorial(c) {
  return {
    numero: String(c.numero),
    fecha: fechaAIso(c.fecha),
    cliente_nombre: String(c.cliente_nombre === undefined || c.cliente_nombre === null ? '' : c.cliente_nombre),
    cliente_correo: String(c.cliente_correo === undefined || c.cliente_correo === null ? '' : c.cliente_correo),
    total: c.total,
    estado: String(c.estado),
    pdf_url: c.pdf_url ? String(c.pdf_url) : '',
    enviada_en: fechaAIso(c.enviada_en),
    reenvios: Number(c.reenvios) || 0
  };
}

// ---------- Hojas ----------

var DOCS_CACHE_CLAVE = 'historial:docs_clientes';
var DOCS_CACHE_S = 300;

/**
 * { cliente_id: num_doc } de la hoja Clientes. Se guarda 5 min en CacheService (leer otra hoja suma ~0,8 s);
 * guardarCliente() y los datos de prueba lo borran. Un cambio hecho a mano en Sheets se ve en 5 min como máximo.
 */
function documentosPorCliente() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get(DOCS_CACHE_CLAVE);
  if (guardado) {
    try {
      return JSON.parse(guardado);
    } catch (e) {
      // Caché dañada: se vuelve a leer la hoja.
    }
  }
  var mapa = {};
  filasComoObjetos('Clientes').forEach(function (cl) {
    var id = String(cl.id).trim();
    if (id) mapa[id] = String(cl.num_doc);
  });
  try {
    cache.put(DOCS_CACHE_CLAVE, JSON.stringify(mapa), DOCS_CACHE_S);
  } catch (e) {
    console.warn('No se pudo guardar en caché los documentos de clientes: ' + (e && e.message ? e.message : e));
  }
  return mapa;
}

/** Olvida el mapa de documentos (tras crear o editar clientes). */
function limpiarCacheDocumentos() {
  CacheService.getScriptCache().remove(DOCS_CACHE_CLAVE);
}

/**
 * Acción cotizaciones.listar. Solo lee (sin candado).
 * @param {Object} v Datos ya validados con validarListar.
 */
function listarCotizaciones(v) {
  var t = leerTabla('Cotizaciones');
  if (t.indice.numero === undefined) throw new Error('Falta la columna numero en Cotizaciones. Ejecuta instalar().');
  var cotizaciones = [];
  t.filas.forEach(function (fila) {
    var c = filaACotizacion(t.indice, fila);
    if (c.numero !== '') cotizaciones.push(c);
  });

  // El documento del cliente solo hace falta para buscar: sin texto no se lee la hoja Clientes.
  var r = filtrarCotizaciones(cotizaciones, v.q ? documentosPorCliente() : {}, v);
  return { items: r.items.map(itemHistorial), total: r.total, pagina: r.pagina, paginas: r.paginas };
}

if (typeof module !== 'undefined') {
  module.exports = {
    validarListar, filtrarCotizaciones, itemHistorial, tiempoDe, listarCotizaciones, documentosPorCliente, limpiarCacheDocumentos,
    ESTADOS_FILTRO, MAX_POR_PAGINA, POR_PAGINA_DEFECTO
  };
}
