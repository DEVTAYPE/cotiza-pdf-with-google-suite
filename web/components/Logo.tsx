import { cx } from "@/lib/clases";

/** Símbolo: hoja con esquina doblada y líneas de ítems, sobre un cuadrado con el acento. */
export function SimboloLogo({ tamano = 24, className }: { tamano?: number; className?: string }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className={cx("shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <g className="stroke-accent-contrast" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 7.5h8.5l4 4V24a.5.5 0 0 1-.5.5H10a.5.5 0 0 1-.5-.5V8a.5.5 0 0 1 .5-.5Z" />
        <path d="M18.5 7.5v4h4" />
        <path d="M12.75 15.5h6.5M12.75 18.75h6.5M16 21.75h3.25" />
      </g>
    </svg>
  );
}

export type LogoProps = {
  /** encabezado: horizontal y compacto. login: grande y apilado. */
  variante?: "encabezado" | "login";
  /** Solo encabezado: bajo 640 px muestra solo el símbolo (el nombre queda para lectores de pantalla). */
  compacto?: boolean;
  className?: string;
};

/** Wordmark "Cotizador PDF". Sustituible por el logo del negocio. */
export function Logo({ variante = "encabezado", compacto = false, className }: LogoProps) {
  if (variante === "login") {
    return (
      <span className={cx("inline-flex flex-col items-center gap-3", className)}>
        <SimboloLogo tamano={48} />
        <span className="text-2xl font-semibold tracking-tight text-text">
          Cotizador <span className="font-medium text-accent">PDF</span>
        </span>
      </span>
    );
  }
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <SimboloLogo tamano={28} />
      <span className={cx("text-base font-semibold tracking-tight text-text", compacto && "max-sm:sr-only")}>
        Cotizador <span className="font-medium text-accent">PDF</span>
      </span>
    </span>
  );
}
