// Validación de entradas. Funciones puras.
// Cada validador devuelve { ok, campos, valor }: campos = { campo: mensaje } y valor = datos normalizados (solo si ok).
// Next.js valida lo mismo antes de llamar; aquí se vuelve a validar siempre.

var TIPOS_DOC = ['DNI', 'RUC', 'CE', 'OTRO'];
var RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var MAX_ITEMS = 50;
var MAX_CANTIDAD = 100000;
var MAX_PRECIO_CENTIMOS = 100000000; // S/ 1,000,000.00
// Tope por línea para que todo el cálculo quede en enteros exactos de JS (S/ 10,000,000,000.00).
var MAX_IMPORTE_LINEA_CENTIMOS = 1000000000000;

/** Recorta y colapsa espacios. Devuelve null si no es texto. */
function limpiarTexto(valor) {
  if (typeof valor !== 'string') return null;
  return valor.replace(/\s+/g, ' ').trim();
}

function largoEntre(texto, min, max) {
  return texto !== null && texto.length >= min && texto.length <= max;
}

function resultadoValidacion(campos, valor) {
  var ok = Object.keys(campos).length === 0;
  return { ok: ok, campos: campos, valor: ok ? valor : null };
}

/**
 * @param {*} c Cliente recibido: { tipo_doc, num_doc, nombre, correo, telefono? }.
 * @return {{ok: boolean, campos: Object<string,string>, valor: ?Object}}
 */
function validarCliente(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) {
    return resultadoValidacion({ cliente: 'Faltan los datos del cliente.' }, null);
  }
  var campos = {};

  var tipo = limpiarTexto(c.tipo_doc);
  tipo = tipo === null ? null : tipo.toUpperCase();
  if (TIPOS_DOC.indexOf(tipo) < 0) campos.tipo_doc = 'Elige DNI, RUC, CE u OTRO.';

  var numDoc = limpiarTexto(c.num_doc);
  if (numDoc === null || numDoc === '') {
    campos.num_doc = 'Ingresa el número de documento.';
  } else if (tipo === 'OTRO') {
    if (!largoEntre(numDoc, 1, 20)) campos.num_doc = 'El documento debe tener de 1 a 20 caracteres.';
  } else if (!campos.tipo_doc) {
    numDoc = numDoc.replace(/\s/g, '').toUpperCase();
    if (tipo === 'DNI' && !/^\d{8}$/.test(numDoc)) {
      campos.num_doc = 'El DNI debe tener 8 dígitos.';
    } else if (tipo === 'RUC' && !/^(10|15|16|17|20)\d{9}$/.test(numDoc)) {
      campos.num_doc = 'El RUC debe tener 11 dígitos y empezar con 10, 15, 16, 17 o 20.';
    } else if (tipo === 'CE' && !/^[A-Z0-9]{9,12}$/.test(numDoc)) {
      campos.num_doc = 'El CE debe tener de 9 a 12 letras o números.';
    }
  }

  var nombre = limpiarTexto(c.nombre);
  if (!largoEntre(nombre, 2, 150)) campos.nombre = 'El nombre debe tener de 2 a 150 caracteres.';

  var correo = limpiarTexto(c.correo);
  if (correo === null || correo === '') {
    campos.correo = 'Ingresa el correo.';
  } else {
    correo = correo.toLowerCase();
    if (correo.length > 254 || !RE_CORREO.test(correo)) campos.correo = 'Revisa el correo; no parece válido.';
  }

  var telefono = '';
  if (c.telefono !== undefined && c.telefono !== null && c.telefono !== '') {
    telefono = typeof c.telefono === 'string' ? c.telefono.replace(/[\s\-().]/g, '') : null;
    if (telefono === null || !/^\+?\d{6,15}$/.test(telefono)) {
      campos.telefono = 'El teléfono debe tener de 6 a 15 dígitos.';
    }
  }

  return resultadoValidacion(campos, { tipo_doc: tipo, num_doc: numDoc, nombre: nombre, correo: correo, telefono: telefono });
}

/** true si n tiene como máximo 3 decimales. */
function tieneHasta3Decimales(n) {
  return Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6;
}

/**
 * @param {*} items Lista de { codigo?, descripcion, unidad, cantidad, precio_unitario } (precio en céntimos).
 * @return {{ok: boolean, campos: Object<string,string>, valor: ?Object[]}}
 */
function validarItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return resultadoValidacion({ items: 'Agrega al menos un ítem.' }, null);
  }
  if (items.length > MAX_ITEMS) {
    return resultadoValidacion({ items: 'Puedes agregar hasta ' + MAX_ITEMS + ' ítems.' }, null);
  }
  var campos = {};
  var valor = [];
  items.forEach(function (it, i) {
    var p = 'items[' + i + '].';
    if (!it || typeof it !== 'object' || Array.isArray(it)) {
      campos['items[' + i + ']'] = 'Faltan los datos de este ítem.';
      return;
    }

    var codigo = '';
    if (it.codigo !== undefined && it.codigo !== null && it.codigo !== '') {
      codigo = limpiarTexto(it.codigo);
      if (!largoEntre(codigo, 0, 30)) campos[p + 'codigo'] = 'El código debe tener hasta 30 caracteres.';
    }

    var descripcion = limpiarTexto(it.descripcion);
    if (!largoEntre(descripcion, 1, 300)) campos[p + 'descripcion'] = 'La descripción debe tener de 1 a 300 caracteres.';

    var unidad = limpiarTexto(it.unidad);
    if (!largoEntre(unidad, 1, 20)) campos[p + 'unidad'] = 'La unidad debe tener de 1 a 20 caracteres.';

    var cantidad = it.cantidad;
    if (typeof cantidad !== 'number' || !isFinite(cantidad) || cantidad <= 0) {
      campos[p + 'cantidad'] = 'La cantidad debe ser mayor que 0.';
    } else if (cantidad > MAX_CANTIDAD) {
      campos[p + 'cantidad'] = 'La cantidad máxima es 100,000.';
    } else if (!tieneHasta3Decimales(cantidad)) {
      campos[p + 'cantidad'] = 'Usa hasta 3 decimales en la cantidad.';
    }

    var precio = it.precio_unitario;
    if (typeof precio !== 'number' || !Number.isInteger(precio) || precio < 0 || precio > MAX_PRECIO_CENTIMOS) {
      campos[p + 'precio_unitario'] = 'El precio debe estar entre S/ 0.00 y S/ 1,000,000.00.';
    }

    if (!campos[p + 'cantidad'] && !campos[p + 'precio_unitario'] &&
        Math.round(cantidad * 1000) * precio > MAX_IMPORTE_LINEA_CENTIMOS * 1000) {
      campos[p + 'cantidad'] = 'El importe de esta línea es demasiado alto.';
    }

    valor.push({
      codigo: codigo,
      descripcion: descripcion,
      unidad: unidad,
      cantidad: cantidad,
      precio_unitario: precio
    });
  });
  return resultadoValidacion(campos, valor);
}

/**
 * Texto para buscar clientes: de 2 a 100 caracteres tras recortar.
 * @return {{ok: boolean, campos: Object<string,string>, valor: ?string}}
 */
function validarTextoBusqueda(texto) {
  var t = limpiarTexto(texto);
  if (!largoEntre(t, 2, 100)) return resultadoValidacion({ texto: 'Escribe al menos 2 caracteres para buscar.' }, null);
  return resultadoValidacion({}, t);
}

if (typeof module !== 'undefined') {
  module.exports = { validarCliente, validarItems, validarTextoBusqueda, limpiarTexto, TIPOS_DOC, RE_CORREO };
}
