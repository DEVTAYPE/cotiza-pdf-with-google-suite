import type { ReactNode } from "react";
import { CloudSlashIcon, FileTextIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type EstadoVacioProps = {
  titulo: ReactNode;
  descripcion?: ReactNode;
  /** Botón opcional (p. ej. "Nueva cotización" o "Reintentar"). */
  accion?: ReactNode;
  /** Icono de 24 px; por defecto FileText (vacío) o CloudSlash (error). */
  icono?: ReactNode;
  variante?: "vacio" | "error";
  className?: string;
};

export function EstadoVacio({ titulo, descripcion, accion, icono, variante = "vacio", className }: EstadoVacioProps) {
  const esError = variante === "error";
  return (
    <div role={esError ? "alert" : undefined} className={cx("flex flex-col items-center px-4 py-10 text-center", className)}>
      <span
        className={cx(
          "flex size-12 items-center justify-center rounded-full",
          esError ? "bg-error-soft text-error" : "bg-surface text-text-muted",
        )}
        aria-hidden
      >
        {icono ?? (esError ? <CloudSlashIcon size={24} weight="light" /> : <FileTextIcon size={24} weight="light" />)}
      </span>
      <p className="mt-4 text-base font-semibold text-text">{titulo}</p>
      {descripcion && <p className="mt-1 max-w-xs text-sm text-text-muted">{descripcion}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}
