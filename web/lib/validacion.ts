// Validación de entradas. Módulo puro: mismas reglas que gas/src/Validacion.js y validarGenerar
// (gas/src/Cotizaciones.js). La web valida para guiar al usuario y en el Route Handler;
// Apps Script vuelve a validar siempre. Cada validador devuelve { ok, campos, valor }:
// campos = { campo: mensaje } y valor = datos normalizados (solo si ok).

export const TIPOS_DOC = ["DNI", "RUC", "CE", "OTRO"] as const;
export type TipoDoc = (typeof TIPOS_DOC)[number];

export const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MAX_ITEMS = 50;
export const MAX_CANTIDAD = 100000;
export const MAX_PRECIO_CENTIMOS = 100000000; // S/ 1,000,000.00
/** Tope por línea para que todo el cálculo quede en enteros exactos de JS (S/ 10,000,000,000.00). */
export const MAX_IMPORTE_LINEA_CENTIMOS = 1000000000000;
export const MAX_NOTAS = 500;

export type Campos = Record<string, string>;
export type Resultado<T> = { ok: true; campos: Campos; valor: T } | { ok: false; campos: Campos; valor: null };

export type Cliente = { tipo_doc: TipoDoc; num_doc: string; nombre: string; correo: string; telefono: string };
export type Item = { codigo: string; descripcion: string; unidad: string; cantidad: number; precio_unitario: number };

/** Recorta y colapsa espacios (también saltos de línea). Devuelve null si no es texto. */
export function limpiarTexto(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  return valor.replace(/\s+/g, " ").trim();
}

function largoEntre(texto: string | null, min: number, max: number): texto is string {
  return texto !== null && texto.length >= min && texto.length <= max;
}

function resultado<T>(campos: Campos, valor: T): Resultado<T> {
  return Object.keys(campos).length === 0 ? { ok: true, campos, valor } : fallo(campos);
}

const fallo = (campos: Campos): { ok: false; campos: Campos; valor: null } => ({ ok: false, campos, valor: null });

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function validarCliente(c: unknown): Resultado<Cliente> {
  if (!esObjeto(c)) return fallo({ cliente: "Faltan los datos del cliente." });
  const campos: Campos = {};

  const tipoLimpio = limpiarTexto(c.tipo_doc);
  const tipo = tipoLimpio === null ? null : tipoLimpio.toUpperCase();
  const tipoValido = (TIPOS_DOC as readonly string[]).includes(tipo ?? "");
  if (!tipoValido) campos.tipo_doc = "Elige el tipo de documento.";

  let numDoc = limpiarTexto(c.num_doc);
  if (numDoc === null || numDoc === "") {
    campos.num_doc = "Escribe el número de documento.";
  } else if (tipo === "OTRO") {
    if (!largoEntre(numDoc, 1, 20)) campos.num_doc = "El documento debe tener de 1 a 20 caracteres.";
  } else if (tipoValido) {
    numDoc = numDoc.replace(/\s/g, "").toUpperCase();
    if (tipo === "DNI" && !/^\d{8}$/.test(numDoc)) {
      campos.num_doc = "El DNI debe tener 8 dígitos.";
    } else if (tipo === "RUC" && !/^(10|15|16|17|20)\d{9}$/.test(numDoc)) {
      campos.num_doc = "El RUC debe tener 11 dígitos y empezar con 10, 15, 16, 17 o 20.";
    } else if (tipo === "CE" && !/^[A-Z0-9]{9,12}$/.test(numDoc)) {
      campos.num_doc = "El carné de extranjería debe tener de 9 a 12 letras o números.";
    }
  }

  const nombre = limpiarTexto(c.nombre);
  if (!largoEntre(nombre, 2, 150)) campos.nombre = "El nombre debe tener de 2 a 150 caracteres.";

  let correo = limpiarTexto(c.correo);
  if (correo === null || correo === "") {
    campos.correo = "Escribe el correo del cliente.";
  } else {
    correo = correo.toLowerCase();
    if (correo.length > 254 || !RE_CORREO.test(correo)) {
      campos.correo = "Escribe un correo válido, por ejemplo nombre@correo.com.";
    }
  }

  let telefono: string | null = "";
  if (c.telefono !== undefined && c.telefono !== null && c.telefono !== "") {
    telefono = typeof c.telefono === "string" ? c.telefono.replace(/[\s\-().]/g, "") : null;
    if (telefono === null || !/^\+?\d{6,15}$/.test(telefono)) {
      campos.telefono = "El teléfono debe tener de 6 a 15 dígitos.";
    }
  }

  return resultado(campos, {
    tipo_doc: tipo as TipoDoc,
    num_doc: numDoc ?? "",
    nombre: nombre ?? "",
    correo: correo ?? "",
    telefono: telefono ?? "",
  });
}

/** true si n tiene como máximo 3 decimales. */
function tieneHasta3Decimales(n: number): boolean {
  return Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6;
}

export function validarItems(items: unknown): Resultado<Item[]> {
  if (!Array.isArray(items) || items.length === 0) return fallo({ items: "Agrega al menos un ítem." });
  if (items.length > MAX_ITEMS) return fallo({ items: `Puedes agregar hasta ${MAX_ITEMS} ítems.` });

  const campos: Campos = {};
  const valor: Item[] = [];
  items.forEach((it: unknown, i) => {
    const p = `items[${i}].`;
    if (!esObjeto(it)) {
      campos[`items[${i}]`] = "Faltan los datos de este ítem.";
      return;
    }

    let codigo: string | null = "";
    if (it.codigo !== undefined && it.codigo !== null && it.codigo !== "") {
      codigo = limpiarTexto(it.codigo);
      if (!largoEntre(codigo, 0, 30)) campos[`${p}codigo`] = "El código debe tener hasta 30 caracteres.";
    }

    const descripcion = limpiarTexto(it.descripcion);
    if (!largoEntre(descripcion, 1, 300)) {
      campos[`${p}descripcion`] =
        descripcion ? "La descripción puede tener hasta 300 caracteres." : "Escribe la descripción.";
    }

    const unidad = limpiarTexto(it.unidad);
    if (!largoEntre(unidad, 1, 20)) {
      campos[`${p}unidad`] = unidad ? "La unidad puede tener hasta 20 caracteres." : "Escribe la unidad, por ejemplo und.";
    }

    const cantidad = it.cantidad;
    if (typeof cantidad !== "number" || !Number.isFinite(cantidad) || cantidad <= 0) {
      campos[`${p}cantidad`] = "La cantidad debe ser mayor que cero.";
    } else if (cantidad > MAX_CANTIDAD) {
      campos[`${p}cantidad`] = "La cantidad máxima es 100,000.";
    } else if (!tieneHasta3Decimales(cantidad)) {
      campos[`${p}cantidad`] = "Usa hasta 3 decimales en la cantidad.";
    }

    const precio = it.precio_unitario;
    if (typeof precio !== "number" || !Number.isInteger(precio) || precio < 0 || precio > MAX_PRECIO_CENTIMOS) {
      campos[`${p}precio_unitario`] = "El precio debe estar entre S/ 0.00 y S/ 1,000,000.00.";
    }

    if (
      !campos[`${p}cantidad`] &&
      !campos[`${p}precio_unitario`] &&
      Math.round((cantidad as number) * 1000) * (precio as number) > MAX_IMPORTE_LINEA_CENTIMOS * 1000
    ) {
      campos[`${p}cantidad`] = "El importe de esta línea es demasiado alto.";
    }

    valor.push({
      codigo: codigo ?? "",
      descripcion: descripcion ?? "",
      unidad: unidad ?? "",
      cantidad: cantidad as number,
      precio_unitario: precio as number,
    });
  });
  return resultado(campos, valor);
}

/** Notas opcionales: hasta 500 caracteres tras recortar (quedan en una sola línea, como en Apps Script). */
export function validarNotas(notas: unknown): Resultado<string> {
  if (notas === undefined || notas === null || notas === "") return resultado({}, "");
  const limpio = limpiarTexto(notas);
  if (limpio === null) return fallo({ notas: "Las notas deben ser texto." });
  if (limpio.length > MAX_NOTAS) return fallo({ notas: `Las notas pueden tener hasta ${MAX_NOTAS} caracteres.` });
  return resultado({}, limpio);
}

/** Texto para buscar clientes: de 2 a 100 caracteres tras recortar. */
export function validarTextoBusqueda(texto: unknown): Resultado<string> {
  const t = limpiarTexto(texto);
  if (!largoEntre(t, 2, 100)) return fallo({ texto: "Escribe al menos 2 caracteres para buscar." });
  return resultado({}, t);
}

// --- Cotizaciones (mismas reglas que validarGenerar y validarNumero en gas/src/Cotizaciones.js) ---

export const RE_UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const RE_NUMERO_COTIZACION = /^COT-\d{4}-\d{4}$/;

export type DatosGenerar = { cliente: Cliente; items: Item[]; notas: string; idempotencia: string };

/**
 * Datos de cotizacion.generar. Campos con error como en Apps Script: "cliente.num_doc", "items[0].cantidad",
 * "notas", "idempotencia". Los totales que lleguen se ignoran (Apps Script recalcula).
 */
export function validarGenerar(datos: unknown): Resultado<DatosGenerar> {
  const d = esObjeto(datos) ? datos : {};
  const campos: Campos = {};

  const rc = validarCliente(d.cliente);
  for (const [k, m] of Object.entries(rc.campos)) campos[k === "cliente" ? k : `cliente.${k}`] = m;

  const ri = validarItems(d.items);
  Object.assign(campos, ri.campos);

  const rn = validarNotas(d.notas);
  Object.assign(campos, rn.campos);

  const idem = d.idempotencia;
  const idemOk = typeof idem === "string" && RE_UUID_V4.test(idem);
  if (!idemOk) campos.idempotencia = "Falta el identificador de la solicitud.";

  if (!rc.ok || !ri.ok || !rn.ok || !idemOk) return fallo(campos);
  return resultado(campos, { cliente: rc.valor, items: ri.valor, notas: rn.valor, idempotencia: idem.toLowerCase() });
}

/** Número con formato COT-AAAA-NNNN (se acepta en minúsculas y con espacios alrededor). */
export function validarNumeroCotizacion(numero: unknown): Resultado<string> {
  const n = typeof numero === "string" ? numero.trim().toUpperCase() : "";
  if (!RE_NUMERO_COTIZACION.test(n)) return fallo({ numero: "El número debe tener el formato COT-2026-0001." });
  return resultado({}, n);
}

// --- Historial (mismas reglas que validarListar en gas/src/Historial.js) ---

export const ESTADOS_FILTRO = ["GENERADA", "ENVIADA", "ANULADA", "ERROR"] as const;
export type EstadoFiltro = (typeof ESTADOS_FILTRO)[number];
export const MAX_TEXTO_HISTORIAL = 100;
const RE_PAGINA = /^\d{1,5}$/;

export type FiltrosListado = { q: string; estado: EstadoFiltro | ""; pagina: number };

/**
 * Parámetros de GET /api/cotizaciones (texto de la URL). Vacíos → sin filtro y página 1.
 * Campos con error: q (más de 100 caracteres), estado (fuera de la lista), pagina (entero de 1 a 99999).
 */
export function validarListado(p: { q?: string | null; estado?: string | null; pagina?: string | null }): Resultado<FiltrosListado> {
  const campos: Campos = {};

  const q = limpiarTexto(p.q ?? "") ?? "";
  if (q.length > MAX_TEXTO_HISTORIAL) campos.q = `La búsqueda puede tener hasta ${MAX_TEXTO_HISTORIAL} caracteres.`;

  const estado = (p.estado ?? "").trim().toUpperCase();
  const estadoOk = estado === "" || (ESTADOS_FILTRO as readonly string[]).includes(estado);
  if (!estadoOk) campos.estado = "Elige GENERADA, ENVIADA, ANULADA o ERROR.";

  const textoPagina = (p.pagina ?? "").trim();
  const pagina = textoPagina === "" ? 1 : RE_PAGINA.test(textoPagina) ? Number(textoPagina) : 0;
  if (pagina < 1) campos.pagina = "La página debe ser un número entero desde 1.";

  return resultado(campos, { q, estado: estado as EstadoFiltro | "", pagina });
}

/** Cuerpo de reenviar: `confirmar` debe ser exactamente true (como en Apps Script). */
export function validarConfirmacion(cuerpo: unknown): Resultado<true> {
  if (esObjeto(cuerpo) && cuerpo.confirmar === true) return resultado({}, true as const);
  return fallo({ confirmar: "Confirma que quieres reenviar la cotización." });
}
