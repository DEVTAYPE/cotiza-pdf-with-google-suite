import type { ReactNode } from "react";
import {
  FilePdfIcon,
  HourglassMediumIcon,
  PaperPlaneTiltIcon,
  ProhibitIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type TonoBadge = "neutro" | "info" | "exito" | "advertencia" | "error";

const tonos: Record<TonoBadge, string> = {
  neutro: "bg-surface text-text-muted border-border",
  info: "bg-info-soft text-info border-info/25",
  exito: "bg-success-soft text-success border-success/25",
  advertencia: "bg-warning-soft text-warning border-warning/25",
  error: "bg-error-soft text-error border-error/25",
};

export type BadgeProps = { tono?: TonoBadge; icono: ReactNode; children: ReactNode; className?: string };

/** Siempre icono + texto: el estado nunca depende solo del color. */
export function Badge({ tono = "neutro", icono, children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-xs font-semibold whitespace-nowrap",
        tonos[tono],
        className,
      )}
    >
      {icono}
      {children}
    </span>
  );
}

export type EstadoCotizacion = "GENERANDO" | "GENERADA" | "ENVIADA" | "ANULADA" | "ERROR";

const estados: Record<EstadoCotizacion, { texto: string; tono: TonoBadge; Icono: typeof FilePdfIcon }> = {
  GENERANDO: { texto: "Generando", tono: "neutro", Icono: HourglassMediumIcon },
  GENERADA: { texto: "Generada", tono: "info", Icono: FilePdfIcon },
  ENVIADA: { texto: "Enviada", tono: "exito", Icono: PaperPlaneTiltIcon },
  ANULADA: { texto: "Anulada", tono: "neutro", Icono: ProhibitIcon },
  ERROR: { texto: "Error", tono: "error", Icono: WarningCircleIcon },
};

export function BadgeEstado({ estado, className }: { estado: EstadoCotizacion; className?: string }) {
  const { texto, tono, Icono } = estados[estado];
  return (
    <Badge tono={tono} icono={<Icono size={16} weight="light" aria-hidden />} className={className}>
      {texto}
    </Badge>
  );
}
