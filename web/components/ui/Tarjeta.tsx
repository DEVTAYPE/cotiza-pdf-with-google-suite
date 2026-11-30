import { useId } from "react";
import type { ReactNode } from "react";
import { EtiquetaSeccion } from "./EtiquetaSeccion";
import { cx } from "@/lib/clases";

export type TarjetaProps = {
  children: ReactNode;
  /** Etiqueta de sección arriba a la izquierda. */
  etiqueta?: ReactNode;
  icono?: ReactNode;
  /** Acciones arriba a la derecha. */
  acciones?: ReactNode;
  como?: "section" | "div" | "article";
  className?: string;
};

export function Tarjeta({ children, etiqueta, icono, acciones, como: Elemento = "section", className }: TarjetaProps) {
  const id = useId();
  return (
    <Elemento
      aria-labelledby={etiqueta ? id : undefined}
      className={cx("rounded-lg border border-border bg-surface-elevated p-4 md:p-6", className)}
    >
      {(etiqueta || acciones) && (
        <div className="mb-4 flex min-h-6 items-center justify-between gap-3">
          {etiqueta && (
            <EtiquetaSeccion id={id} icono={icono}>
              {etiqueta}
            </EtiquetaSeccion>
          )}
          {acciones && <div className="flex items-center gap-2">{acciones}</div>}
        </div>
      )}
      {children}
    </Elemento>
  );
}

export function Divisor({ className }: { className?: string }) {
  return <hr className={cx("my-6 border-0 border-t border-border", className)} />;
}
