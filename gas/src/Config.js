// Configuración desde la hoja Config. Se guarda en caché 60 s.

var CONFIG_CACHE_CLAVE = 'config:v1';
var CONFIG_CACHE_TTL_S = 60;

/** Error de configuración: queda en el Log; al cliente le llega ERROR_INTERNO. */
function errorConfig(clave) {
  return new Error('Config inválida: ' + clave);
}

/**
 * Convierte filas [clave, valor] en un objeto tipado. Puro.
 * Valores vacíos toman el valor por defecto de CONFIG_POR_DEFECTO.
 * @param {Array[]} filas
 * @return {Object} Claves en MAYÚSCULAS, como en la hoja.
 */
function interpretarConfig(filas) {
  var crudo = {};
  CONFIG_POR_DEFECTO.forEach(function (par) {
    crudo[par[0]] = par[1];
  });
  filas.forEach(function (f) {
    var clave = String(f[0] === undefined || f[0] === null ? '' : f[0]).trim();
    if (clave === '') return;
    var valor = f[1] === undefined || f[1] === null ? '' : String(f[1]).trim();
    if (valor !== '' || !(clave in crudo)) crudo[clave] = valor;
  });

  var cfg = {};
  Object.keys(crudo).forEach(function (k) {
    cfg[k] = crudo[k];
  });

  var igv = Number(String(crudo.IGV_PORCENTAJE).replace(',', '.').replace('%', '').trim());
  if (!isFinite(igv) || igv < 0 || igv > 100 || String(crudo.IGV_PORCENTAJE).trim() === '') {
    throw errorConfig('IGV_PORCENTAJE');
  }
  cfg.IGV_PORCENTAJE = igv;

  var incluye = String(crudo.PRECIOS_INCLUYEN_IGV).trim().toUpperCase();
  if (incluye === 'SÍ') incluye = 'SI';
  if (incluye !== 'SI' && incluye !== 'NO') throw errorConfig('PRECIOS_INCLUYEN_IGV');
  cfg.PRECIOS_INCLUYEN_IGV = incluye === 'SI';

  var validez = Number(crudo.VALIDEZ_DIAS);
  if (!Number.isInteger(validez) || validez < 1 || validez > 365) throw errorConfig('VALIDEZ_DIAS');
  cfg.VALIDEZ_DIAS = validez;

  return cfg;
}

/**
 * Lo que puede ver la web: datos de empresa, moneda, IGV, validez, condiciones y forma de pago.
 * Lista blanca: nunca incluye IDs de plantilla ni de carpetas. Puro.
 */
function configPublica(cfg) {
  return {
    empresa: {
      nombre: cfg.EMPRESA_NOMBRE,
      ruc: cfg.EMPRESA_RUC,
      direccion: cfg.EMPRESA_DIRECCION,
      telefono: cfg.EMPRESA_TELEFONO,
      correo: cfg.EMPRESA_CORREO
    },
    moneda: cfg.MONEDA,
    simbolo: cfg.SIMBOLO,
    igv_porcentaje: cfg.IGV_PORCENTAJE,
    precios_incluyen_igv: cfg.PRECIOS_INCLUYEN_IGV,
    validez_dias: cfg.VALIDEZ_DIAS,
    condiciones: cfg.CONDICIONES,
    forma_pago: cfg.FORMA_PAGO
  };
}

/** Configuración completa (uso interno del servidor). Usa CacheService 60 s. */
function obtenerConfig() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get(CONFIG_CACHE_CLAVE);
  if (guardado) return JSON.parse(guardado);

  var t = leerTabla('Config');
  var iClave = t.indice.clave;
  var iValor = t.indice.valor;
  if (iClave === undefined || iValor === undefined) throw new Error('Faltan encabezados en Config. Ejecuta instalar().');
  var filas = t.filas.map(function (f) {
    return [f[iClave], leerCelda(f[iValor])];
  });
  var cfg = interpretarConfig(filas);
  cache.put(CONFIG_CACHE_CLAVE, JSON.stringify(cfg), CONFIG_CACHE_TTL_S);
  return cfg;
}

/** Borra la caché; útil desde el editor después de cambiar Config. */
function limpiarCacheConfig() {
  CacheService.getScriptCache().remove(CONFIG_CACHE_CLAVE);
}

if (typeof module !== 'undefined') module.exports = { interpretarConfig, configPublica };
