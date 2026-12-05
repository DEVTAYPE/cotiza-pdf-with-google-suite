"use client";

import { useState } from "react";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react/ssr";
import { Boton } from "./Boton";
import { claseControl } from "./Campo";
import { cx } from "@/lib/clases";
import { calcularImporte } from "@/lib/calculos";
import { formatearMoneda, formatearMontoEditable, parsearMonto } from "@/lib/formato";

export type ItemCotizacion = {
  id: string;
  codigo?: string;
  descripcion: string;
  unidad: string;
  /** Cantidad con hasta 2 decimales (p. ej. 2.5 m). */
  cantidad: number;
  /** Céntimos. */
  precioUnitario: number;
};

export type TablaItemsProps = {
  items: ItemCotizacion[];
  onCambiar?: (id: string, cambios: Partial<ItemCotizacion>) => void;
  onQuitar?: (id: string) => void;
  onAgregar?: () => void;
  soloLectura?: boolean;
};

/** Importe con la misma regla que Apps Script (lib/calculos.ts). */
const importe = (i: ItemCotizacion) => calcularImporte(i.cantidad, i.precioUnitario);

const formatearCantidad = (n: number) =>
  new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 }).format(n);

/** Entrada numérica compacta (sin label visible: usa aria-label). Guarda texto mientras se edita. */
function EntradaNumero({
  valor,
  onCambio,
  etiqueta,
  dinero,
  className,
}: {
  valor: number;
  onCambio: (n: number) => void;
  etiqueta: string;
  dinero?: boolean;
  className?: string;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const formateado = dinero ? formatearMontoEditable(valor) : formatearCantidad(valor);
  const centesimas = texto === null ? null : parsearMonto(texto);
  const invalido = texto !== null && texto.trim() !== "" && centesimas === null;

  return (
    <div className={cx("relative", className)}>
      {dinero && (
        <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-sm text-text-muted" aria-hidden>
          S/
        </span>
      )}
      <input
        type="text"
        inputMode="decimal"
        aria-label={etiqueta}
        aria-invalid={invalido || undefined}
        value={texto ?? formateado}
        onFocus={() => setTexto(formateado)}
        onChange={(e) => {
          setTexto(e.target.value);
          const c = parsearMonto(e.target.value);
          if (c !== null) onCambio(dinero ? c : c / 100);
        }}
        onBlur={() => setTexto(null)}
        className={cx(claseControl(invalido ? "error" : "normal"), "h-11 pr-2.5 text-right tabular-nums", dinero ? "pl-8" : "pl-2.5")}
      />
    </div>
  );
}

function EntradaTexto({ valor, onCambio, etiqueta, className }: { valor: string; onCambio: (v: string) => void; etiqueta: string; className?: string }) {
  return (
    <input
      type="text"
      aria-label={etiqueta}
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      className={cx(claseControl(), "h-11 px-2.5", className)}
    />
  );
}

export function BotonQuitar({ onClick, linea }: { onClick: () => void; linea: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Quitar ítem ${linea}`}
      className="inline-flex size-11 items-center justify-center rounded-md text-text-muted transition-colors duration-150 hover:bg-error-soft hover:text-error"
    >
      <TrashIcon size={20} weight="light" aria-hidden />
    </button>
  );
}

const etiquetaTarjeta = "flex flex-col gap-1 text-sm font-medium text-text";

const th = "px-3 py-2 text-xs font-semibold tracking-[0.08em] text-text-muted uppercase";

export function TablaItems({ items, onCambiar, onQuitar, onAgregar, soloLectura = false }: TablaItemsProps) {
  const editable = !soloLectura && Boolean(onCambiar);
  const cambiar = (id: string, c: Partial<ItemCotizacion>) => onCambiar?.(id, c);

  return (
    <div>
      {/* Escritorio y tablet: tabla (≥ 640 px) */}
      <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Ítems de la cotización</caption>
          <thead className="bg-surface">
            <tr>
              <th scope="col" className={cx(th, "w-12 text-right")}>N.º</th>
              <th scope="col" className={cx(th, "text-left")}>Descripción</th>
              <th scope="col" className={cx(th, "w-24 text-right")}>Cant.</th>
              <th scope="col" className={cx(th, "w-24 text-left")}>Unidad</th>
              <th scope="col" className={cx(th, "w-36 text-right")}>P. unit.</th>
              <th scope="col" className={cx(th, "w-32 text-right")}>Importe</th>
              {editable && onQuitar && (
                <th scope="col" className="w-14">
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => {
              const n = i + 1;
              return (
                <tr key={item.id} className="border-t border-border bg-surface-elevated">
                  <td className="px-3 py-1.5 text-right text-text-muted">{n}</td>
                  <td className="px-3 py-1.5">
                    {editable ? (
                      <EntradaTexto valor={item.descripcion} onCambio={(v) => cambiar(item.id, { descripcion: v })} etiqueta={`Descripción, ítem ${n}`} className="w-full" />
                    ) : (
                      <span className="text-base text-text">{item.descripcion}</span>
                    )}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {editable ? (
                      <EntradaNumero valor={item.cantidad} onCambio={(v) => cambiar(item.id, { cantidad: v })} etiqueta={`Cantidad, ítem ${n}`} />
                    ) : (
                      formatearCantidad(item.cantidad)
                    )}
                  </td>
                  <td className="px-3 py-1.5">
                    {editable ? (
                      <EntradaTexto valor={item.unidad} onCambio={(v) => cambiar(item.id, { unidad: v })} etiqueta={`Unidad, ítem ${n}`} className="w-full" />
                    ) : (
                      item.unidad
                    )}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {editable ? (
                      <EntradaNumero dinero valor={item.precioUnitario} onCambio={(v) => cambiar(item.id, { precioUnitario: v })} etiqueta={`Precio unitario, ítem ${n}`} />
                    ) : (
                      formatearMoneda(item.precioUnitario)
                    )}
                  </td>
                  <td className="px-3 py-1.5 text-right font-semibold text-text">{formatearMoneda(importe(item))}</td>
                  {editable && onQuitar && (
                    <td className="px-1 py-1.5">
                      <BotonQuitar onClick={() => onQuitar(item.id)} linea={n} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Móvil: tarjetas (< 640 px) */}
      <ul className="flex flex-col gap-3 sm:hidden" aria-label="Ítems de la cotización">
        {items.map((item, i) => {
          const n = i + 1;
          return (
            <li key={item.id} className="rounded-lg border border-border bg-surface-elevated p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">Ítem {n}</span>
                {editable && onQuitar && <BotonQuitar onClick={() => onQuitar(item.id)} linea={n} />}
              </div>
              {editable ? (
                <div className="mt-1 flex flex-col gap-3">
                  <label className={etiquetaTarjeta}>
                    Descripción
                    <EntradaTexto valor={item.descripcion} onCambio={(v) => cambiar(item.id, { descripcion: v })} etiqueta={`Descripción, ítem ${n}`} className="w-full" />
                  </label>
                  <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-2">
                    <label className={etiquetaTarjeta}>
                      Cantidad
                      <EntradaNumero valor={item.cantidad} onCambio={(v) => cambiar(item.id, { cantidad: v })} etiqueta={`Cantidad, ítem ${n}`} />
                    </label>
                    <label className={etiquetaTarjeta}>
                      Unidad
                      <EntradaTexto valor={item.unidad} onCambio={(v) => cambiar(item.id, { unidad: v })} etiqueta={`Unidad, ítem ${n}`} />
                    </label>
                    <label className={etiquetaTarjeta}>
                      P. unitario
                      <EntradaNumero dinero valor={item.precioUnitario} onCambio={(v) => cambiar(item.id, { precioUnitario: v })} etiqueta={`P. unitario, ítem ${n}`} />
                    </label>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mt-1 text-base text-text">{item.descripcion}</p>
                  <p className="mt-1 text-sm text-text-muted tabular-nums">
                    {formatearCantidad(item.cantidad)} {item.unidad} × {formatearMoneda(item.precioUnitario)}
                  </p>
                </>
              )}
              <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
                <span className="text-sm text-text-muted">Importe</span>
                <span className="text-lg font-semibold text-text tabular-nums">{formatearMoneda(importe(item))}</span>
              </div>
            </li>
          );
        })}
      </ul>

      {editable && onAgregar && (
        <Boton variante="secundario" icono={<PlusIcon size={20} weight="light" aria-hidden />} onClick={onAgregar} className="mt-3 w-full sm:w-auto">
          Agregar ítem
        </Boton>
      )}
    </div>
  );
}
