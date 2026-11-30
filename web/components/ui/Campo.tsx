import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type EstadoCampo = "normal" | "error" | "exito";

/** Clases del control (input, textarea, select). Reutilizadas por Selector y Autocompletar. */
export function claseControl(estado: EstadoCampo = "normal") {
  return cx(
    "block w-full rounded-md border bg-surface-elevated text-base text-text",
    "transition-[border-color,box-shadow] duration-150 ease-out",
    "focus:outline-none focus-visible:outline-none focus:ring-1 focus:ring-accent",
    "disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-text-muted",
    estado === "error" && "border-error focus:border-error focus:ring-error",
    estado === "exito" && "border-success focus:border-accent",
    estado === "normal" && "border-border-strong focus:border-accent",
  );
}

export function EtiquetaCampo({ htmlFor, id, children, opcional }: { htmlFor?: string; id?: string; children: ReactNode; opcional?: boolean }) {
  return (
    <label htmlFor={htmlFor} id={id} className="block text-sm font-medium text-text">
      {children}
      {opcional && <span className="font-normal text-text-muted"> (opcional)</span>}
    </label>
  );
}

/** Ayuda, error o éxito debajo del campo. El error reemplaza a la ayuda. */
export function MensajeCampo({ id, ayuda, error, exito }: { id: string; ayuda?: ReactNode; error?: ReactNode; exito?: ReactNode }) {
  if (error) {
    return (
      <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-error">
        <WarningCircleIcon size={16} weight="light" aria-hidden className="mt-0.5 shrink-0" />
        <span>{error}</span>
      </p>
    );
  }
  if (exito) {
    return (
      <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm text-success">
        <CheckCircleIcon size={16} weight="light" aria-hidden className="mt-0.5 shrink-0" />
        <span>{exito}</span>
      </p>
    );
  }
  if (ayuda) {
    return (
      <p id={id} className="mt-1.5 text-sm text-text-muted">
        {ayuda}
      </p>
    );
  }
  return null;
}

type Comunes = {
  etiqueta: ReactNode;
  ayuda?: ReactNode;
  error?: ReactNode;
  exito?: ReactNode;
  opcional?: boolean;
  /** Contenido fijo a la izquierda dentro del campo (p. ej. "S/"). */
  prefijo?: ReactNode;
  /** Contenido a la derecha dentro del campo (p. ej. el botón de micrófono). */
  sufijo?: ReactNode;
  /** Contenido extra debajo del mensaje (p. ej. texto dictado parcial). */
  debajo?: ReactNode;
  alinear?: "izquierda" | "derecha";
  claseContenedor?: string;
};

export type CampoInputProps = Comunes & {
  tipo?: "text" | "number" | "email" | "tel" | "password" | "search";
} & Omit<ComponentProps<"input">, "type" | "prefix">;

export type CampoAreaProps = Comunes & { tipo: "textarea" } & Omit<ComponentProps<"textarea">, "prefix">;

export type CampoProps = CampoInputProps | CampoAreaProps;

const atributosPorTipo = {
  text: { type: "text" },
  number: { type: "text", inputMode: "decimal" },
  email: { type: "email", inputMode: "email", autoComplete: "email" },
  tel: { type: "tel", inputMode: "tel", autoComplete: "tel" },
  password: { type: "password" },
  search: { type: "search", enterKeyHint: "search" },
} as const;

export function Campo(props: CampoProps) {
  const {
    etiqueta,
    ayuda,
    error,
    exito,
    opcional,
    prefijo,
    sufijo,
    debajo,
    alinear,
    claseContenedor,
    tipo = "text",
    id: idExterno,
    className,
    ...resto
  } = props;
  const idGenerado = useId();
  const id = idExterno ?? idGenerado;
  const idMensaje = `${id}-mensaje`;
  const estado: EstadoCampo = error ? "error" : exito ? "exito" : "normal";
  const tieneMensaje = Boolean(error || exito || ayuda);
  const describedBy = cx(tieneMensaje && idMensaje, resto["aria-describedby"]) || undefined;
  const derecha = alinear === "derecha" || tipo === "number";

  const clases = cx(
    claseControl(estado),
    tipo === "textarea" ? "min-h-24 resize-y py-2.5" : "h-11",
    prefijo ? "pl-10" : "pl-3",
    sufijo ? "pr-14" : "pr-3",
    derecha && "text-right tabular-nums",
    className,
  );

  return (
    <div className={claseContenedor}>
      <EtiquetaCampo htmlFor={id} opcional={opcional}>
        {etiqueta}
      </EtiquetaCampo>
      <div className="relative mt-2">
        {prefijo && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-text-muted" aria-hidden>
            {prefijo}
          </span>
        )}
        {tipo === "textarea" ? (
          <textarea
            {...(resto as ComponentProps<"textarea">)}
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={clases}
          />
        ) : (
          <input
            {...atributosPorTipo[tipo]}
            {...(resto as ComponentProps<"input">)}
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={clases}
          />
        )}
        {sufijo && (
          <div className={cx("absolute right-0.5", tipo === "textarea" ? "top-0.5" : "inset-y-0 flex items-center")}>{sufijo}</div>
        )}
      </div>
      <MensajeCampo id={idMensaje} ayuda={ayuda} error={error} exito={exito} />
      {debajo}
    </div>
  );
}
