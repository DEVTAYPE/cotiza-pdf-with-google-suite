import type { ComponentProps, ReactNode } from "react";
import { SpinnerGapIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type VarianteBoton = "primario" | "secundario" | "peligro" | "fantasma";
export type TamanoBoton = "md" | "lg" | "icono";

const variantes: Record<VarianteBoton, string> = {
  primario: "bg-accent text-accent-contrast hover:bg-accent-hover",
  secundario: "bg-surface-elevated text-text border border-border-strong hover:bg-surface",
  peligro: "bg-error text-accent-contrast hover:brightness-90",
  fantasma: "bg-transparent text-accent hover:bg-accent-soft",
};

const tamanos: Record<TamanoBoton, string> = {
  md: "h-11 px-4 gap-2",
  lg: "h-13 px-5 gap-2",
  icono: "size-11 justify-center",
};

/** Clases de un botón, para dar el mismo aspecto a un enlace (<Link>, <a>). */
export function claseBoton({ variante = "primario", tamano = "md", anchoCompleto = false }: { variante?: VarianteBoton; tamano?: TamanoBoton; anchoCompleto?: boolean } = {}) {
  return cx(
    "inline-flex shrink-0 items-center justify-center rounded-md text-base font-semibold whitespace-nowrap select-none",
    "transition-[background-color,color,border-color,filter] duration-150 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variantes[variante],
    tamanos[tamano],
    anchoCompleto && "w-full",
  );
}

export type BotonProps = ComponentProps<"button"> & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  /** Icono de Phosphor (20 px, weight="light") que va a la izquierda del texto. */
  icono?: ReactNode;
  cargando?: boolean;
  /** Texto mientras carga; por defecto se mantiene el texto. */
  textoCargando?: string;
  anchoCompleto?: boolean;
};

export function Boton({
  variante = "primario",
  tamano = "md",
  icono,
  cargando = false,
  textoCargando,
  anchoCompleto = false,
  disabled,
  className,
  children,
  type = "button",
  ...resto
}: BotonProps) {
  const inactivo = disabled || cargando;
  return (
    <button
      type={type}
      disabled={inactivo}
      aria-busy={cargando || undefined}
      className={cx(claseBoton({ variante, tamano, anchoCompleto }), className)}
      {...resto}
    >
      {cargando ? (
        <SpinnerGapIcon size={20} weight="light" aria-hidden className="motion-safe:animate-spin" />
      ) : (
        icono
      )}
      {cargando && textoCargando ? textoCargando : children}
    </button>
  );
}
