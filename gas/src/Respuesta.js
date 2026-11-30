// Formato de respuesta del contrato (ver docs/API.md). Siempre HTTP 200 con JSON.

var MENSAJES = {
  FIRMA_INVALIDA: 'No pudimos verificar la solicitud. Vuelve a intentarlo.',
  PETICION_VENCIDA: 'La solicitud venció. Vuelve a intentarlo.',
  PETICION_REPETIDA: 'Esta solicitud ya se recibió antes.',
  ACCION_DESCONOCIDA: 'No reconocemos esa operación.',
  DATOS_INVALIDOS: 'Revisa los datos marcados.',
  NO_ENCONTRADO: 'No encontramos lo que buscas.',
  YA_ENVIADA: 'Esta cotización ya se envió.',
  ESTADO_INVALIDO: 'Esta operación no se puede hacer en el estado actual.',
  CUOTA_AGOTADA: 'Llegamos al límite diario de Google. Inténtalo mañana.',
  ERROR_INTERNO: 'Algo salió mal de nuestro lado. Inténtalo de nuevo en unos minutos.'
};

/** @param {Object} datos */
function respuestaExito(datos) {
  return { ok: true, datos: datos || {} };
}

/**
 * @param {string} codigo Uno de los códigos de MENSAJES.
 * @param {string=} mensaje Texto para el usuario; por defecto, el de MENSAJES.
 * @param {Object<string,string>=} campos Solo con DATOS_INVALIDOS.
 */
function respuestaError(codigo, mensaje, campos) {
  var cuerpo = { codigo: codigo, mensaje: mensaje || MENSAJES[codigo] || MENSAJES.ERROR_INTERNO };
  if (codigo === 'DATOS_INVALIDOS' && campos) cuerpo.campos = campos;
  return { ok: false, error: cuerpo };
}

/** Convierte un objeto de respuesta en salida JSON de la Web App. */
function aSalida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

if (typeof module !== 'undefined') module.exports = { MENSAJES, respuestaExito, respuestaError, aSalida };
