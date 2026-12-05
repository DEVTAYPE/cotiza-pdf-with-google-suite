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

export type EstadoCotizacion = "GENERANDO" | "GENERADA" | "ENVIADA" | "ANULADA" | "ERROR";

/** POST /api/cotizaciones. Mientras está GENERANDO, las URL vienen vacías. */
export type CotizacionGenerada = {
  numero: string;
  estado: EstadoCotizacion;
  subtotal: number;
  igv: number;
  total: number;
  pdf_url: string;
  pdf_vista_previa_url: string;
};

/** POST /api/cotizaciones/[numero]/enviar */
export type EnvioCotizacion = { numero: string; estado: "ENVIADA"; enviada_en: string; correo: string };

/** POST /api/cotizaciones/[numero]/anular */
export type AnulacionCotizacion = { numero: string; estado: "ANULADA" };

/** POST /api/cotizaciones/[numero]/reenviar */
export type ReenvioCotizacion = { numero: string; estado: "ENVIADA"; reenvios: number; ultimo_reenvio_en: string; correo: string };

/** Una fila de GET /api/cotizaciones. Fechas en ISO 8601 (hora de Lima); `enviada_en` y `pdf_url` pueden venir vacíos. */
export type ItemHistorial = {
  numero: string;
  fecha: string;
  cliente_nombre: string;
  cliente_correo: string;
  total: number;
  estado: EstadoCotizacion;
  pdf_url: string;
  enviada_en: string;
  reenvios: number;
};

/** GET /api/cotizaciones?q=&estado=&pagina= */
export type PaginaHistorial = { items: ItemHistorial[]; total: number; pagina: number; paginas: number };
