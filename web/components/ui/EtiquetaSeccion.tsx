import type { ReactNode } from "react";
import { cx } from "@/lib/clases";

export type EtiquetaSeccionProps = {
  children: ReactNode;
  icono?: ReactNode;
  /** Elemento semántico; por defecto h2. */
  como?: "h2" | "h3" | "p" | "span";
  id?: string;
  className?: string;
};

/** Etiqueta pequeña en mayúsculas con tracking moderado (12 px, 600, text-muted). */
export function EtiquetaSeccion({ children, icono, como: Elemento = "h2", id, className }: EtiquetaSeccionProps) {
  return (
    <Elemento
      id={id}
      className={cx("flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] text-text-muted uppercase", className)}
    >
      {icono}
      {children}
    </Elemento>
  );
}
