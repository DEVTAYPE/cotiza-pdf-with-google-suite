// Tipos de los datos que devuelven las rutas /api/* (docs/API.md). Módulo puro, solo tipos.
// Montos en céntimos enteros.

export type ConfigPublica = {
  empresa: { nombre: string; ruc: string; direccion: string; telefono: string; correo: string };
  moneda: string;
  simbolo: string;
  igv_porcentaje: number;
  precios_incluyen_igv: boolean;
  validez_dias: number;
  condiciones: string;
  forma_pago: string;
};

export type ProductoCatalogo = { codigo: string; descripcion: string; unidad: string; precio_unitario: number };

export type ClienteGuardado = {
  id: string;
  tipo_doc: string;
  num_doc: string;
  nombre: string;
  correo: string;
  telefono: string;
};

/** Cuerpo de las respuestas de /api/*: el mismo formato del contrato con Apps Script. */
export type RespuestaApi<T> =
  | { ok: true; datos: T }
  | { ok: false; error: { codigo: string; mensaje: string; campos?: Record<string, string> } };
