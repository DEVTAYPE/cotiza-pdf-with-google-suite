"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { Boton } from "./Boton";
import { cx } from "@/lib/clases";

export type DialogoProps = {
  abierto: boolean;
  onCerrar: () => void;
  titulo: ReactNode;
  descripcion?: ReactNode;
  children?: ReactNode;
  /** Botones al pie; la acción confirmatoria va al final. */
  acciones?: ReactNode;
  className?: string;
};

/** Diálogo modal con el elemento <dialog> nativo (foco atrapado, Escape y fondo los da el navegador). */
export function Dialogo({ abierto, onCerrar, titulo, descripcion, children, acciones, className }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      aria-describedby={descripcion ? idDescripcion : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClose={() => {
        if (abierto) onCerrar();
      }}
      className={cx(
        "m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-border bg-surface-elevated p-0 text-text shadow-dialog",
        "open:motion-safe:animate-aparecer",
        className,
      )}
    >
      <div className="p-5 md:p-6">
        <h2 id={idTitulo} className="text-lg font-semibold text-text">
          {titulo}
        </h2>
        {descripcion && (
          <p id={idDescripcion} className="mt-2 text-base text-text-muted">
            {descripcion}
          </p>
        )}
        {children && <div className="mt-4">{children}</div>}
        {acciones && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{acciones}</div>}
      </div>
    </dialog>
  );
}

export type DialogoConfirmacionProps = Omit<DialogoProps, "acciones" | "children"> & {
  textoConfirmar: string;
  textoCancelar?: string;
  onConfirmar: () => void;
  peligro?: boolean;
  cargando?: boolean;
};

export function DialogoConfirmacion({
  textoConfirmar,
  textoCancelar = "Cancelar",
  onConfirmar,
  peligro = false,
  cargando = false,
  ...resto
}: DialogoConfirmacionProps) {
  return (
    <Dialogo
      {...resto}
      acciones={
        <>
          <Boton variante="secundario" onClick={resto.onCerrar} disabled={cargando} className="w-full sm:w-auto" autoFocus>
            {textoCancelar}
          </Boton>
          <Boton variante={peligro ? "peligro" : "primario"} onClick={onConfirmar} cargando={cargando} className="w-full sm:w-auto">
            {textoConfirmar}
          </Boton>
        </>
      }
    />
  );
}
