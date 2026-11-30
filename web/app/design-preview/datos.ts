// Datos ficticios para /design-preview (servicios generales). No son clientes reales.
import type { ItemCotizacion } from "@/components/ui/TablaItems";
import type { EstadoCotizacion } from "@/components/ui/Badge";

export type ClienteFicticio = { id: string; nombre: string; tipoDoc: string; numDoc: string; correo: string };
export type ProductoFicticio = { codigo: string; descripcion: string; unidad: string; precio: number };
export type CotizacionFicticia = {
  numero: string;
  fecha: string;
  cliente: string;
  total: number;
  estado: EstadoCotizacion;
};

export const CLIENTES: ClienteFicticio[] = [
  { id: "c1", nombre: "Ferretería San Martín S.A.C.", tipoDoc: "RUC", numDoc: "20601234567", correo: "compras@ejemplo.pe" },
  { id: "c2", nombre: "María Quispe Huamán", tipoDoc: "DNI", numDoc: "45678912", correo: "maria.q@ejemplo.pe" },
  { id: "c3", nombre: "Inversiones Los Andes E.I.R.L.", tipoDoc: "RUC", numDoc: "20587654321", correo: "admin@ejemplo.pe" },
  { id: "c4", nombre: "Jorge Ramírez Castillo", tipoDoc: "DNI", numDoc: "70123456", correo: "jorge.rc@ejemplo.pe" },
  { id: "c5", nombre: "Colegio Santa Rosa", tipoDoc: "RUC", numDoc: "20498765432", correo: "logistica@ejemplo.pe" },
];

export const CATALOGO: ProductoFicticio[] = [
  { codigo: "SG-001", descripcion: "Visita técnica de diagnóstico", unidad: "und", precio: 8000 },
  { codigo: "SG-002", descripcion: "Mantenimiento preventivo de aire acondicionado", unidad: "und", precio: 18000 },
  { codigo: "SG-003", descripcion: "Pintura de interiores (mano de obra)", unidad: "m²", precio: 1200 },
  { codigo: "SG-004", descripcion: "Reparación de tubería de agua", unidad: "pto", precio: 9500 },
  { codigo: "SG-005", descripcion: "Limpieza de tanque elevado", unidad: "und", precio: 25000 },
  { codigo: "SG-006", descripcion: "Instalación de cerradura", unidad: "und", precio: 6000 },
  { codigo: "SG-007", descripcion: "Hora de mano de obra general", unidad: "h", precio: 3500 },
];

export const ITEMS_INICIALES: ItemCotizacion[] = [
  { id: "i1", codigo: "SG-001", descripcion: "Visita técnica de diagnóstico", unidad: "und", cantidad: 1, precioUnitario: 8000 },
  { id: "i2", codigo: "SG-003", descripcion: "Pintura de interiores (mano de obra)", unidad: "m²", cantidad: 42.5, precioUnitario: 1200 },
  { id: "i3", codigo: "SG-004", descripcion: "Reparación de tubería de agua", unidad: "pto", cantidad: 2, precioUnitario: 9500 },
];

export const HISTORIAL: CotizacionFicticia[] = [
  { numero: "COT-2026-0012", fecha: "2026-11-30T10:15:00-05:00", cliente: "Ferretería San Martín S.A.C.", total: 112100, estado: "ENVIADA" },
  { numero: "COT-2026-0011", fecha: "2026-11-28T16:40:00-05:00", cliente: "María Quispe Huamán", total: 21240, estado: "GENERADA" },
  { numero: "COT-2026-0010", fecha: "2026-11-25T09:05:00-05:00", cliente: "Inversiones Los Andes E.I.R.L.", total: 354000, estado: "ANULADA" },
  { numero: "COT-2026-0009", fecha: "2026-11-24T18:22:00-05:00", cliente: "Jorge Ramírez Castillo", total: 9440, estado: "ERROR" },
];
