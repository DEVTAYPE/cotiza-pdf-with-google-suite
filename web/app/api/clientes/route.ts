import type { NextRequest } from "next/server";
import { noAutorizado, prepararPost, responderError } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { ClienteGuardado } from "@/lib/tipos";
import { validarCliente, validarTextoBusqueda } from "@/lib/validacion";

const esCliente = (c: unknown): c is ClienteGuardado => {
  if (typeof c !== "object" || c === null) return false;
  const o = c as Record<string, unknown>;
  return ["id", "tipo_doc", "num_doc", "nombre", "correo"].every((k) => typeof o[k] === "string");
};

const recortar = (c: ClienteGuardado): ClienteGuardado => ({
  id: c.id,
  tipo_doc: c.tipo_doc,
  num_doc: c.num_doc,
  nombre: c.nombre,
  correo: c.correo,
  telefono: typeof c.telefono === "string" ? c.telefono : "",
});

/** Busca clientes por nombre o documento: GET /api/clientes?q=<de 2 a 100 caracteres>. */
export async function GET(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();

  const v = validarTextoBusqueda(request.nextUrl.searchParams.get("q") ?? "");
  if (!v.ok) return responderError("DATOS_INVALIDOS", v.campos.texto, 400, v.campos);

  const respuesta = await llamarAppsScript<{ clientes?: unknown }>("clientes.buscar", { texto: v.valor });
  return responderDeAppsScript("clientes.buscar", respuesta, (d) =>
    Array.isArray(d.clientes) ? { clientes: d.clientes.filter(esCliente).map(recortar) } : null,
  );
}

/** Crea o actualiza un cliente: POST { cliente: { tipo_doc, num_doc, nombre, correo, telefono? } }. */
export async function POST(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();
  const lectura = await prepararPost(request);
  if (!lectura.ok) return lectura.respuesta;

  const v = validarCliente(lectura.valor.cliente);
  // Campos sin prefijo (tipo_doc, num_doc…), igual que clientes.guardar en Apps Script.
  if (!v.ok) return responderError("DATOS_INVALIDOS", "Revisa los datos del cliente.", 400, v.campos);

  const respuesta = await llamarAppsScript<{ cliente?: unknown; creado?: unknown }>("clientes.guardar", { cliente: v.valor });
  return responderDeAppsScript("clientes.guardar", respuesta, (d) =>
    esCliente(d.cliente) ? { cliente: recortar(d.cliente), creado: d.creado === true } : null,
  );
}
