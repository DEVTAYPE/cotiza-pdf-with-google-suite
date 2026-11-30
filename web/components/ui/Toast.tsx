"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon, XIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type TonoToast = "info" | "exito" | "advertencia" | "error";
export type DatosToast = { tono?: TonoToast; mensaje: string };
type ToastActivo = { tono: TonoToast; mensaje: string; id: number };

const iconos: Record<TonoToast, { Icono: typeof InfoIcon; color: string }> = {
  info: { Icono: InfoIcon, color: "text-info" },
  exito: { Icono: CheckCircleIcon, color: "text-success" },
  advertencia: { Icono: WarningIcon, color: "text-warning" },
  error: { Icono: WarningCircleIcon, color: "text-error" },
};

const DURACION_MS = 5000;
const MAXIMO = 3;

const ContextoToast = createContext<((t: DatosToast) => void) | null>(null);

/** Muestra avisos breves. Los errores se quedan hasta cerrarlos. */
export function useToast() {
  const mostrar = useContext(ContextoToast);
  if (!mostrar) throw new Error("useToast debe usarse dentro de <ProveedorToast>.");
  return mostrar;
}

export function ProveedorToast({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastActivo[]>([]);
  const siguiente = useRef(1);

  const cerrar = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const mostrar = useCallback((t: DatosToast) => {
    const id = siguiente.current++;
    setToasts((lista) => [...lista, { tono: t.tono ?? "info", mensaje: t.mensaje, id }].slice(-MAXIMO));
  }, []);

  const region = "flex w-full flex-col items-center gap-2 sm:items-end";

  return (
    <ContextoToast.Provider value={mostrar}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96">
        {/* Regiones vivas fijas (existen antes que los avisos); los errores se anuncian de inmediato. */}
        <div aria-live="assertive" className={region}>
          {toasts
            .filter((t) => t.tono === "error")
            .map((t) => (
              <Toast key={t.id} {...t} onCerrar={cerrar} />
            ))}
        </div>
        <div aria-live="polite" className={region}>
          {toasts
            .filter((t) => t.tono !== "error")
            .map((t) => (
              <Toast key={t.id} {...t} onCerrar={cerrar} />
            ))}
        </div>
      </div>
    </ContextoToast.Provider>
  );
}

export function Toast({ id, tono, mensaje, onCerrar }: ToastActivo & { onCerrar: (id: number) => void }) {
  const { Icono, color } = iconos[tono];

  useEffect(() => {
    if (tono === "error") return;
    const t = setTimeout(() => onCerrar(id), DURACION_MS);
    return () => clearTimeout(t);
  }, [id, tono, onCerrar]);

  return (
    <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg border border-border bg-surface-elevated py-1 pr-1 pl-4 shadow-menu motion-safe:animate-aparecer">
      <Icono size={20} weight="light" aria-hidden className={cx("shrink-0", color)} />
      <p className="flex-1 py-2.5 text-sm text-text">{mensaje}</p>
      <button
        type="button"
        onClick={() => onCerrar(id)}
        aria-label="Cerrar aviso"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-150 hover:bg-surface hover:text-text"
      >
        <XIcon size={20} weight="light" aria-hidden />
      </button>
    </div>
  );
}
