// Modelo del formulario de cotización. Módulo puro (sin JSX, sin navegador).
// El estado guarda texto tal como se escribe o dicta: así se valida y se restaura el borrador sin pérdidas.
// Las claves de error usan el id del ítem (estable al quitar líneas): "items.<id>.cantidad".

import { calcularTotales } from "./calculos.ts";
import type { ItemCalculo, Totales } from "./calculos.ts";
import { interpretarMontoDictado, interpretarNumeroDictado } from "./numeros.ts";
import { MAX_ITEMS, validarCliente, validarItems, validarNotas } from "./validacion.ts";
import type { Cliente, Item } from "./validacion.ts";

export type ModoCliente = "buscar" | "elegido" | "nuevo";

export type ClienteFormulario = { tipo_doc: string; num_doc: string; nombre: string; correo: string; telefono: string };

export type ItemFormulario = {
  id: string;
  codigo: string;
  descripcion: string;
  unidad: string;
  /** Texto de la cantidad ("2,5"). */
  cantidad: string;
  /** Texto del precio unitario ("1,250.50"). */
  precio: string;
};

export type EstadoFormulario = {
  modoCliente: ModoCliente;
  /** Datos del cliente elegido o del que se está creando. */
  cliente: ClienteFormulario;
  items: ItemFormulario[];
  notas: string;
};

export type DatosCotizacion = { cliente: Cliente; items: Item[]; notas: string };

export type Analisis = {
  /** Clave → mensaje. Claves: "cliente", "cliente.<campo>", "items", "items.<id>.<campo>", "notas". */
  errores: Record<string, string>;
  /** Importe por id de ítem (null si la cantidad o el precio todavía no son válidos). */
  importes: Record<string, number | null>;
  /** Totales de las líneas con cantidad y precio válidos. */
  totales: Totales;
  /** Resumen corto de lo que falta, para mostrar junto al botón Generar. */
  pendientes: string[];
  /** Datos listos para enviar (normalizados), solo si no hay errores. */
  datos: DatosCotizacion | null;
};

export const clienteVacio = (): ClienteFormulario => ({ tipo_doc: "DNI", num_doc: "", nombre: "", correo: "", telefono: "" });

export const formularioVacio = (): EstadoFormulario => ({ modoCliente: "buscar", cliente: clienteVacio(), items: [], notas: "" });

let contador = 0;
/** Id local de un ítem (no viaja a Apps Script). */
export function nuevoIdItem(): string {
  contador += 1;
  return `i${Date.now().toString(36)}${contador.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const CAMPOS_CLIENTE = ["tipo_doc", "num_doc", "nombre", "correo", "telefono"] as const;
export const CAMPOS_ITEM = ["descripcion", "cantidad", "unidad", "precio"] as const;

/** true si no hay nada que valga la pena guardar como borrador. */
export function estaVacio(f: EstadoFormulario): boolean {
  const c = f.cliente;
  const clienteVacio = f.modoCliente === "buscar" || (f.modoCliente === "nuevo" && !c.num_doc.trim() && !c.nombre.trim() && !c.correo.trim() && !c.telefono.trim());
  return clienteVacio && f.items.length === 0 && f.notas.trim() === "";
}

/** Cantidad: "" → falta; texto que no se entiende → null. */
const leerCantidad = (t: string) => (t.trim() === "" ? undefined : interpretarNumeroDictado(t));
const leerPrecio = (t: string) => (t.trim() === "" ? undefined : interpretarMontoDictado(t));

export function analizarFormulario(f: EstadoFormulario, igvPorcentaje: number, preciosIncluyenIgv: boolean): Analisis {
  const errores: Record<string, string> = {};
  const pendientes: string[] = [];

  // Cliente
  let cliente: Cliente | null = null;
  if (f.modoCliente === "buscar") {
    errores.cliente = "Elige un cliente o crea uno nuevo.";
    pendientes.push("elegir un cliente");
  } else {
    const rc = validarCliente(f.cliente);
    if (rc.ok) cliente = rc.valor;
    else {
      for (const [campo, mensaje] of Object.entries(rc.campos)) errores[`cliente.${campo}`] = mensaje;
      pendientes.push("revisar los datos del cliente");
    }
  }

  // Ítems
  const importes: Record<string, number | null> = {};
  const lineasValidas: ItemCalculo[] = [];
  let items: Item[] | null = null;
  if (f.items.length === 0) {
    errores.items = "Agrega al menos un ítem.";
    pendientes.push("agregar al menos un ítem");
  } else {
    const leidos = f.items.map((it) => ({ cantidad: leerCantidad(it.cantidad), precio: leerPrecio(it.precio) }));
    const ri = validarItems(
      f.items.map((it, i) => ({
        codigo: it.codigo,
        descripcion: it.descripcion,
        unidad: it.unidad,
        cantidad: leidos[i].cantidad ?? Number.NaN,
        precio_unitario: leidos[i].precio ?? Number.NaN,
      })),
    );
    if (ri.ok) items = ri.valor;
    else if (ri.campos.items) errores.items = ri.campos.items;

    const conError: number[] = [];
    f.items.forEach((it, i) => {
      const clave = (campo: string) => `items.${it.id}.${campo}`;
      const { cantidad, precio } = leidos[i];
      const deLib = (campo: string) => ri.campos[`items[${i}].${campo}`];

      if (deLib("descripcion")) errores[clave("descripcion")] = deLib("descripcion");
      if (deLib("unidad")) errores[clave("unidad")] = deLib("unidad");
      if (deLib("codigo")) errores[clave("descripcion")] ??= deLib("codigo");

      if (cantidad === undefined) errores[clave("cantidad")] = "Escribe la cantidad.";
      else if (cantidad === null) errores[clave("cantidad")] = "Escribe un número, por ejemplo 2.5.";
      else if (deLib("cantidad")) errores[clave("cantidad")] = deLib("cantidad");

      if (precio === undefined) errores[clave("precio")] = "Escribe el precio.";
      else if (precio === null) errores[clave("precio")] = "Escribe un precio válido, por ejemplo 80.50.";
      else if (deLib("precio_unitario")) errores[clave("precio")] = deLib("precio_unitario");

      const numerosOk = !errores[clave("cantidad")] && !errores[clave("precio")];
      if (numerosOk) {
        const linea = { cantidad: cantidad as number, precio_unitario: precio as number };
        lineasValidas.push(linea);
        importes[it.id] = calcularTotales([linea], 0, false).importes[0];
      } else {
        importes[it.id] = null;
      }
      if (CAMPOS_ITEM.some((c) => errores[clave(c)])) conError.push(i + 1);
    });
    if (errores.items) pendientes.push(errores.items.replace(/\.$/, "").toLowerCase());
    if (conError.length === 1) pendientes.push(`revisar el ítem ${conError[0]}`);
    else if (conError.length > 1) pendientes.push(`revisar los ítems ${conError.join(", ")}`);
  }

  // Notas
  const rn = validarNotas(f.notas);
  if (!rn.ok) {
    errores.notas = rn.campos.notas;
    pendientes.push("acortar las notas");
  }

  const totales = calcularTotales(lineasValidas, igvPorcentaje, preciosIncluyenIgv);
  const datos = cliente && items && rn.ok && Object.keys(errores).length === 0 ? { cliente, items, notas: rn.valor } : null;
  return { errores, importes, totales, pendientes, datos };
}

/** Todas las claves que pueden tener error (para mostrarlas juntas con "Mostrar qué falta"). */
export function clavesDelFormulario(f: EstadoFormulario): string[] {
  return [
    "cliente",
    ...CAMPOS_CLIENTE.map((c) => `cliente.${c}`),
    "items",
    ...f.items.flatMap((it) => CAMPOS_ITEM.map((c) => `items.${it.id}.${c}`)),
    "notas",
  ];
}

// --- Borrador ---------------------------------------------------------------

const texto = (v: unknown, max = 2000): string => (typeof v === "string" ? v.slice(0, max) : "");

/** Revisa lo leído del almacenamiento y lo convierte en un estado válido; null si no sirve. */
export function normalizarFormulario(v: unknown): EstadoFormulario | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  const modo: ModoCliente = o.modoCliente === "elegido" || o.modoCliente === "nuevo" ? o.modoCliente : "buscar";
  const c = (typeof o.cliente === "object" && o.cliente !== null ? o.cliente : {}) as Record<string, unknown>;
  const cliente: ClienteFormulario = {
    tipo_doc: texto(c.tipo_doc, 10) || "DNI",
    num_doc: texto(c.num_doc, 40),
    nombre: texto(c.nombre, 300),
    correo: texto(c.correo, 300),
    telefono: texto(c.telefono, 40),
  };
  const items: ItemFormulario[] = (Array.isArray(o.items) ? o.items : [])
    .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
    .slice(0, MAX_ITEMS)
    .map((it) => ({
      id: texto(it.id, 40) || nuevoIdItem(),
      codigo: texto(it.codigo, 60),
      descripcion: texto(it.descripcion, 600),
      unidad: texto(it.unidad, 40),
      cantidad: texto(it.cantidad, 40),
      precio: texto(it.precio, 40),
    }));
  // Ids repetidos romperían las claves de error: se regeneran.
  const vistos = new Set<string>();
  for (const it of items) {
    if (vistos.has(it.id)) it.id = nuevoIdItem();
    vistos.add(it.id);
  }
  return { modoCliente: modo, cliente, items, notas: texto(o.notas, 2000) };
}
