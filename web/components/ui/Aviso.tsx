import type { ReactNode } from "react";
import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type TonoAviso = "info" | "exito" | "advertencia" | "error";

const config: Record<TonoAviso, { clases: string; Icono: typeof InfoIcon }> = {
  info: { clases: "bg-info-soft border-info/30 text-info", Icono: InfoIcon },
  exito: { clases: "bg-success-soft border-success/30 text-success", Icono: CheckCircleIcon },
  advertencia: { clases: "bg-warning-soft border-warning/30 text-warning", Icono: WarningIcon },
  error: { clases: "bg-error-soft border-error/30 text-error", Icono: WarningCircleIcon },
};

export type AvisoProps = {
  tono?: TonoAviso;
  titulo?: ReactNode;
  children: ReactNode;
  /** Botón o enlace opcional (p. ej. "Reintentar"). */
  accion?: ReactNode;
  className?: string;
};

/** Aviso en línea. Solo los errores usan role="alert"; el resto, role="status". */
export function Aviso({ tono = "info", titulo, children, accion, className }: AvisoProps) {
  const { clases, Icono } = config[tono];
  return (
    <div role={tono === "error" ? "alert" : "status"} className={cx("flex gap-3 rounded-lg border p-3 md:p-4", clases, className)}>
      <Icono size={20} weight="light" aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 text-sm">
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div className={titulo ? "mt-0.5" : undefined}>{children}</div>
        {accion && <div className="mt-2">{accion}</div>}
      </div>
    </div>
  );
}
