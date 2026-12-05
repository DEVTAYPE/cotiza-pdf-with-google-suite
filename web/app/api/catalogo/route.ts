import type { NextRequest } from "next/server";
import { noAutorizado } from "@/lib/servidor/api";
import { llamarAppsScript } from "@/lib/servidor/apps-script";
import { responderDeAppsScript, tieneSesion } from "@/lib/servidor/rutas";
import type { ProductoCatalogo } from "@/lib/tipos";

const esProducto = (p: unknown): p is ProductoCatalogo => {
  if (typeof p !== "object" || p === null) return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.codigo === "string" &&
    typeof o.descripcion === "string" &&
    o.descripcion !== "" &&
    typeof o.unidad === "string" &&
    Number.isInteger(o.precio_unitario) &&
    (o.precio_unitario as number) >= 0
  );
};

/** Productos activos del catálogo (catalogo.listar). Precios en céntimos. */
export async function GET(request: NextRequest) {
  if (!(await tieneSesion(request))) return noAutorizado();

  const respuesta = await llamarAppsScript<{ items?: unknown }>("catalogo.listar");
  return responderDeAppsScript("catalogo.listar", respuesta, (d) => {
    if (!Array.isArray(d.items)) return null;
    const items = d.items.filter(esProducto).map(({ codigo, descripcion, unidad, precio_unitario }) => ({
      codigo,
      descripcion,
      unidad,
      precio_unitario,
    }));
    return { items };
  });
}
