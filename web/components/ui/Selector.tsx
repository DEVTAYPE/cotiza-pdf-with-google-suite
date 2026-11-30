import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";
import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { EtiquetaCampo, MensajeCampo, claseControl } from "./Campo";
import { cx } from "@/lib/clases";

export type OpcionSelector = { valor: string; texto: string };

export type SelectorProps = Omit<ComponentProps<"select">, "children"> & {
  etiqueta: ReactNode;
  opciones: OpcionSelector[];
  ayuda?: ReactNode;
  error?: ReactNode;
  opcional?: boolean;
  /** Opción vacía inicial, p. ej. "Elige un tipo". */
  textoVacio?: string;
  claseContenedor?: string;
};

/** Select nativo con el estilo de los campos (mejor teclado y lector de pantalla en móvil). */
export function Selector({
  etiqueta,
  opciones,
  ayuda,
  error,
  opcional,
  textoVacio,
  claseContenedor,
  id: idExterno,
  className,
  ...resto
}: SelectorProps) {
  const idGenerado = useId();
  const id = idExterno ?? idGenerado;
  const idMensaje = `${id}-mensaje`;

  return (
    <div className={claseContenedor}>
      <EtiquetaCampo htmlFor={id} opcional={opcional}>
        {etiqueta}
      </EtiquetaCampo>
      <div className="relative mt-2">
        <select
          {...resto}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          className={cx(claseControl(error ? "error" : "normal"), "h-11 appearance-none pr-10 pl-3", className)}
        >
          {textoVacio !== undefined && <option value="">{textoVacio}</option>}
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
        <CaretDownIcon
          size={20}
          weight="light"
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-text-muted"
        />
      </div>
      <MensajeCampo id={idMensaje} ayuda={ayuda} error={error} />
    </div>
  );
}
