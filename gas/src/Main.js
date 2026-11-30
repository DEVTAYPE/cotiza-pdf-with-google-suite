// Punto de entrada de la Web App. Contrato completo en docs/API.md.
// Depende de Firma.js (calcularFirma, compararSeguro) y Respuesta.js (respuestaExito, respuestaError, aSalida).

var VENTANA_MS = 300000; // |ahora - ts| máximo: 5 minutos
var NONCE_TTL_S = 600; // el nonce se recuerda 10 minutos
var ZONA_HORARIA = 'America/Lima';
var RE_UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var RE_FIRMA = /^[0-9a-f]{64}$/;

/** Acciones conocidas: nombre → function(datos) que devuelve el objeto de datos. */
var ACCIONES = {
  ping: function () {
    return { pong: true, hora: Utilities.formatDate(new Date(), ZONA_HORARIA, "yyyy-MM-dd'T'HH:mm:ss.SSSXXX") };
  }
};

function doPost(e) {
  var inicio = Date.now();
  var resultado;
  try {
    resultado = procesar(e && e.postData ? e.postData.contents : '', entornoReal());
  } catch (err) {
    // Solo al registro del servidor; al cliente nunca le llegan trazas.
    console.error('ERROR_INTERNO en doPost: ' + (err && err.message ? err.message : err));
    resultado = respuestaError('ERROR_INTERNO');
  }
  if (!resultado.ok) {
    console.warn('Petición rechazada: ' + resultado.error.codigo + ' (' + (Date.now() - inicio) + ' ms)');
  }
  return aSalida(resultado);
}

function doGet() {
  return aSalida(respuestaError('ACCION_DESCONOCIDA'));
}

/** Servicios reales de Apps Script; las pruebas pasan dobles. */
function entornoReal() {
  return {
    secreto: PropertiesService.getScriptProperties().getProperty('HMAC_SECRETO'),
    cache: CacheService.getScriptCache(),
    ahora: Date.now()
  };
}

/**
 * Valida en orden: firma → ventana de tiempo → nonce → acción → datos. Luego ejecuta.
 * @param {string} contenido Cuerpo crudo del POST.
 * @param {{secreto: ?string, cache: Object, ahora: number}} entorno
 * @return {Object} Respuesta del contrato.
 */
function procesar(contenido, entorno) {
  if (!entorno.secreto) {
    console.error('Falta la propiedad del script HMAC_SECRETO.');
    return respuestaError('ERROR_INTERNO');
  }

  // 1. Firma
  var sobre = leerJson(contenido);
  if (!sobre || typeof sobre.payload !== 'string' || typeof sobre.firma !== 'string' || !RE_FIRMA.test(sobre.firma)) {
    return respuestaError('FIRMA_INVALIDA');
  }
  if (!compararSeguro(calcularFirma(entorno.secreto, sobre.payload), sobre.firma)) {
    return respuestaError('FIRMA_INVALIDA');
  }

  var p = leerJson(sobre.payload);
  if (!p || typeof p !== 'object' || Array.isArray(p)) {
    return respuestaError('DATOS_INVALIDOS', null, { payload: 'No es un objeto JSON.' });
  }

  // 2. Ventana de tiempo
  if (typeof p.ts !== 'number' || !isFinite(p.ts) || Math.abs(entorno.ahora - p.ts) > VENTANA_MS) {
    return respuestaError('PETICION_VENCIDA');
  }

  // 3. Nonce no usado
  if (typeof p.nonce !== 'string' || !RE_UUID_V4.test(p.nonce)) {
    return respuestaError('PETICION_REPETIDA');
  }
  var claveNonce = 'nonce:' + p.nonce.toLowerCase();
  if (entorno.cache.get(claveNonce) !== null) {
    return respuestaError('PETICION_REPETIDA');
  }
  entorno.cache.put(claveNonce, '1', NONCE_TTL_S);

  // 4. Acción conocida
  if (typeof p.accion !== 'string' || !Object.prototype.hasOwnProperty.call(ACCIONES, p.accion)) {
    return respuestaError('ACCION_DESCONOCIDA');
  }

  // 5. Datos
  if (!p.datos || typeof p.datos !== 'object' || Array.isArray(p.datos)) {
    return respuestaError('DATOS_INVALIDOS', null, { datos: 'Debe ser un objeto.' });
  }

  return respuestaExito(ACCIONES[p.accion](p.datos));
}

function leerJson(texto) {
  if (typeof texto !== 'string' || texto === '') return null;
  try {
    return JSON.parse(texto);
  } catch (e) {
    return null;
  }
}

if (typeof module !== 'undefined') module.exports = { procesar, ACCIONES, VENTANA_MS };
