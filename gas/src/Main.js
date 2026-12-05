// Punto de entrada de la Web App. Contrato completo en docs/API.md.
// Depende de Firma.js (calcularFirma, compararSeguro), Respuesta.js (respuestaExito, respuestaError, aSalida),
// Validacion.js, Config.js, Catalogo.js, Clientes.js, Cotizaciones.js, Historial.js y Log.js (registrar).

var VENTANA_MS = 300000; // |ahora - ts| máximo: 5 minutos
var NONCE_TTL_S = 600; // el nonce se recuerda 10 minutos
var ZONA_HORARIA = 'America/Lima';
var RE_UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var RE_FIRMA = /^[0-9a-f]{64}$/;

/**
 * Error de validación: procesar() lo convierte en DATOS_INVALIDOS con campos.
 * @param {Object<string,string>} campos
 */
function errorDatos(campos) {
  var e = new Error('DATOS_INVALIDOS');
  e.codigo = 'DATOS_INVALIDOS';
  e.campos = campos;
  return e;
}

/**
 * Error de negocio con un código del contrato (YA_ENVIADA, ESTADO_INVALIDO, CUOTA_AGOTADA, NO_ENCONTRADO,
 * ERROR_INTERNO…). procesar() responde ese código con `mensaje` (o el mensaje por defecto).
 * @param {string} codigo
 * @param {string=} mensaje Texto para el usuario, sin datos personales.
 * @param {boolean=} registrado true si ya se escribió en el Log (no se registra dos veces).
 */
function errorNegocio(codigo, mensaje, registrado) {
  var e = new Error(mensaje || codigo);
  e.codigo = codigo;
  e.mensaje = mensaje || null;
  e.registrado = registrado === true;
  return e;
}

/** Devuelve el valor normalizado o lanza DATOS_INVALIDOS. */
function exigir(validacion) {
  if (!validacion.ok) throw errorDatos(validacion.campos);
  return validacion.valor;
}

/**
 * Acciones conocidas: nombre → function(datos) que devuelve el objeto de datos.
 * Cada acción valida su entrada y lanza errorDatos(campos) si no cumple.
 */
var ACCIONES = {
  ping: function () {
    return { pong: true, hora: Utilities.formatDate(new Date(), ZONA_HORARIA, "yyyy-MM-dd'T'HH:mm:ss.SSSXXX") };
  },
  'config.obtener': function () {
    return configPublica(obtenerConfig());
  },
  'catalogo.listar': function () {
    return listarCatalogo();
  },
  'clientes.buscar': function (datos) {
    return buscarClientes(exigir(validarTextoBusqueda(datos.texto)));
  },
  'clientes.guardar': function (datos) {
    return guardarCliente(exigir(validarCliente(datos.cliente)));
  },
  'cotizacion.generar': function (datos) {
    return generarCotizacion(exigir(validarGenerar(datos)));
  },
  'cotizacion.enviar': function (datos) {
    return enviarCotizacion(exigir(validarNumero(datos.numero)));
  },
  'cotizacion.reenviar': function (datos) {
    return reenviarCotizacion(exigir(validarReenviar(datos)));
  },
  'cotizacion.anular': function (datos) {
    return anularCotizacion(exigir(validarNumero(datos.numero)));
  },
  'cotizaciones.listar': function (datos) {
    return listarCotizaciones(exigir(validarListar(datos)));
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
    ahora: Date.now(),
    registrar: registrar
  };
}

/**
 * Valida en orden: firma → ventana de tiempo → nonce → acción → datos. Luego ejecuta.
 * @param {string} contenido Cuerpo crudo del POST.
 * @param {{secreto: ?string, cache: Object, ahora: number, registrar: Function}} entorno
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

  return ejecutar(p.accion, p.datos, entorno);
}

/**
 * Ejecuta la acción. Validación → DATOS_INVALIDOS (se registra solo el nombre de los campos).
 * Cualquier otra excepción → ERROR_INTERNO genérico; el detalle va al Log y a la consola.
 */
function ejecutar(accion, datos, entorno) {
  var inicio = Date.now();
  try {
    return respuestaExito(ACCIONES[accion](datos));
  } catch (err) {
    var ms = Date.now() - inicio;
    if (err && err.codigo === 'DATOS_INVALIDOS') {
      entorno.registrar('WARN', accion, 'DATOS_INVALIDOS', ms, 'Campos: ' + Object.keys(err.campos || {}).join(', '));
      return respuestaError('DATOS_INVALIDOS', null, err.campos);
    }
    if (err && err.codigo && Object.prototype.hasOwnProperty.call(MENSAJES, err.codigo)) {
      if (!err.registrado) {
        var nivel = err.codigo === 'ERROR_INTERNO' ? 'ERROR' : 'WARN';
        entorno.registrar(nivel, accion, err.codigo, ms, err.mensaje || '');
      }
      return respuestaError(err.codigo, err.mensaje);
    }
    var detalle = err && err.message ? (err.name || 'Error') + ': ' + err.message : String(err);
    entorno.registrar('ERROR', accion, 'ERROR_INTERNO', ms, detalle);
    return respuestaError('ERROR_INTERNO');
  }
}

/**
 * Ejecútala una vez desde el editor de Apps Script (después de cada cambio de permisos) para aceptar
 * los permisos de Sheets, Docs, Drive y envío de correo. No envía correos ni modifica archivos.
 */
function autorizar() {
  var cfg = obtenerConfig();
  var resumen = {
    hoja: SpreadsheetApp.getActiveSpreadsheet().getName() !== '',
    plantilla: cfg.PLANTILLA_DOC_ID ? DocumentApp.openById(cfg.PLANTILLA_DOC_ID).getName() !== '' : 'falta PLANTILLA_DOC_ID',
    carpeta: cfg.CARPETA_PDF_ID ? DriveApp.getFolderById(cfg.CARPETA_PDF_ID).getName() !== '' : 'falta CARPETA_PDF_ID',
    correos_disponibles_hoy: MailApp.getRemainingDailyQuota()
  };
  Logger.log(JSON.stringify(resumen, null, 2));
  return resumen;
}

function leerJson(texto) {
  if (typeof texto !== 'string' || texto === '') return null;
  try {
    return JSON.parse(texto);
  } catch (e) {
    return null;
  }
}

if (typeof module !== 'undefined') module.exports = { procesar, ACCIONES, VENTANA_MS, RE_UUID_V4, errorDatos, errorNegocio };
