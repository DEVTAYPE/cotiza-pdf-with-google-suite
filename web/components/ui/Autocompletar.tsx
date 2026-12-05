"use client";

import { useId, useMemo, useState } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { EtiquetaCampo, MensajeCampo, claseControl } from "./Campo";
import { cx } from "@/lib/clases";

export type AutocompletarProps<T> = {
  etiqueta: ReactNode;
  opciones: T[];
  /** Texto principal de cada opción (también se usa para filtrar). */
  obtenerTexto: (opcion: T) => string;
  /** Línea secundaria: documento del cliente, precio y unidad del catálogo… */
  obtenerSecundario?: (opcion: T) => ReactNode;
  /** Texto extra para filtrar (p. ej. número de documento o código). */
  obtenerBusqueda?: (opcion: T) => string;
  obtenerClave: (opcion: T) => string;
  onSeleccionar: (opcion: T) => void;
  /** Texto escrito (controlado). */
  texto: string;
  onCambioTexto: (texto: string) => void;
  ayuda?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  textoSinResultados?: string;
  /** Acción al pie cuando no hay resultados (p. ej. "Crear cliente nuevo"). */
  accionSinResultados?: ReactNode;
  maxOpciones?: number;
  icono?: ReactNode;
  /** Contenido a la derecha dentro del campo (p. ej. el micrófono, ver useCampoVoz). */
  sufijo?: ReactNode;
  /** Contenido extra debajo del mensaje (p. ej. texto dictado parcial). */
  debajo?: ReactNode;
  /** Deja el campo vacío al elegir (catálogo: se agrega el ítem y se puede buscar otro). */
  limpiarAlElegir?: boolean;
  /** Ref al input, p. ej. para enfocarlo después de dictar (así se abre la lista). */
  ref?: Ref<HTMLInputElement>;
};

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Combobox con lista (patrón ARIA 1.2): ↓/↑ mueven, Enter elige, Escape cierra o limpia. */
export function Autocompletar<T>({
  etiqueta,
  opciones,
  obtenerTexto,
  obtenerSecundario,
  obtenerBusqueda,
  obtenerClave,
  onSeleccionar,
  texto,
  onCambioTexto,
  ayuda,
  error,
  placeholder,
  textoSinResultados = "No encontramos coincidencias.",
  accionSinResultados,
  maxOpciones = 6,
  icono,
  sufijo,
  debajo,
  limpiarAlElegir = false,
  ref,
}: AutocompletarProps<T>) {
  const id = useId();
  const idLista = `${id}-lista`;
  const idMensaje = `${id}-mensaje`;
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);

  const filtradas = useMemo(() => {
    const q = normalizar(texto.trim());
    const lista = q
      ? opciones.filter((o) => normalizar(`${obtenerTexto(o)} ${obtenerBusqueda?.(o) ?? ""}`).includes(q))
      : opciones;
    return lista.slice(0, maxOpciones);
  }, [texto, opciones, obtenerTexto, obtenerBusqueda, maxOpciones]);

  const visible = abierto && texto.trim() !== "";

  function elegir(opcion: T) {
    onSeleccionar(opcion);
    onCambioTexto(limpiarAlElegir ? "" : obtenerTexto(opcion));
    setAbierto(false);
    setActivo(-1);
  }

  function alPresionar(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setAbierto(true);
        setActivo((i) => (filtradas.length ? (i + 1) % filtradas.length : -1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setAbierto(true);
        setActivo((i) => (filtradas.length ? (i <= 0 ? filtradas.length - 1 : i - 1) : -1));
        break;
      case "Enter":
        if (visible && activo >= 0 && filtradas[activo]) {
          e.preventDefault();
          elegir(filtradas[activo]);
        }
        break;
      case "Escape":
        if (visible) {
          e.preventDefault();
          setAbierto(false);
          setActivo(-1);
        } else if (texto) {
          e.preventDefault();
          onCambioTexto("");
        }
        break;
      case "Tab":
        setAbierto(false);
        break;
    }
  }

  const idOpcion = (i: number) => `${id}-opcion-${i}`;

  return (
    <div>
      <EtiquetaCampo htmlFor={id}>{etiqueta}</EtiquetaCampo>
      <div className="relative mt-2">
        {icono && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-text-muted" aria-hidden>
            {icono}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls={idLista}
          aria-activedescendant={visible && activo >= 0 ? idOpcion(activo) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          placeholder={placeholder}
          value={texto}
          onChange={(e) => {
            onCambioTexto(e.target.value);
            setAbierto(true);
            setActivo(-1);
          }}
          onFocus={() => setAbierto(true)}
          onBlur={() => setAbierto(false)}
          onKeyDown={alPresionar}
          className={cx(claseControl(error ? "error" : "normal"), "h-11", sufijo ? "pr-14" : "pr-3", icono ? "pl-10" : "pl-3")}
        />
        {sufijo && <div className="absolute inset-y-0 right-0.5 flex items-center">{sufijo}</div>}
        <div
          className={cx(
            "absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-menu",
            !visible && "hidden",
          )}
        >
          <ul id={idLista} role="listbox" aria-label={typeof etiqueta === "string" ? etiqueta : undefined} className="max-h-80 overflow-y-auto py-1">
            {filtradas.map((o, i) => (
              <li
                key={obtenerClave(o)}
                id={idOpcion(i)}
                role="option"
                aria-selected={i === activo}
                // mousedown evita que el input pierda el foco antes de elegir.
                onMouseDown={(e) => {
                  e.preventDefault();
                  elegir(o);
                }}
                onMouseMove={() => setActivo(i)}
                className={cx(
                  "flex min-h-13 cursor-pointer flex-col justify-center px-3 py-2",
                  i === activo ? "bg-accent-soft" : "hover:bg-surface",
                )}
              >
                <span className="text-base text-text">{obtenerTexto(o)}</span>
                {obtenerSecundario && <span className="text-sm text-text-muted">{obtenerSecundario(o)}</span>}
              </li>
            ))}
          </ul>
          {filtradas.length === 0 && (
            <div className="px-3 py-3" onMouseDown={(e) => e.preventDefault()}>
              <p className="text-sm text-text-muted">{textoSinResultados}</p>
              {accionSinResultados && <div className="mt-2">{accionSinResultados}</div>}
            </div>
          )}
        </div>
      </div>
      <MensajeCampo id={idMensaje} ayuda={ayuda} error={error} />
      {debajo}
      <p className="sr-only" aria-live="polite">
        {visible ? (filtradas.length ? `${filtradas.length} resultados. Usa las flechas para elegir.` : textoSinResultados) : ""}
      </p>
    </div>
  );
}
