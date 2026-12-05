import { formatearMoneda } from "@/lib/formato";
import { cx } from "@/lib/clases";

export type BloqueTotalesProps = {
  /** Céntimos. */
  subtotal: number;
  igv: number;
  total: number;
  igvPorcentaje: number;
  preciosIncluyenIgv: boolean;
  className?: string;
};

/** Texto de la nota de IGV; también lo usan el PDF ({{NOTA_IGV}}) y el correo. */
export function notaIgv(preciosIncluyenIgv: boolean, porcentaje: number) {
  return preciosIncluyenIgv
    ? `Los precios ya incluyen IGV (${porcentaje} %).`
    : `Los precios no incluyen IGV; se suma el ${porcentaje} %.`;
}

export function BloqueTotales({ subtotal, igv, total, igvPorcentaje, preciosIncluyenIgv, className }: BloqueTotalesProps) {
  return (
    <section aria-label="Totales" className={cx("rounded-lg bg-surface p-4 sm:ml-auto sm:max-w-sm md:p-5", className)}>
      <dl className="flex flex-col gap-2 text-base">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-text-muted">Subtotal</dt>
          <dd className="text-text tabular-nums">{formatearMoneda(subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-text-muted">IGV ({igvPorcentaje}&nbsp;%)</dt>
          <dd className="text-text tabular-nums">{formatearMoneda(igv)}</dd>
        </div>
        {/* flex-wrap: con montos muy grandes, el total baja de línea en vez de desbordar a 360 px. */}
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-border pt-3">
          <dt className="text-lg font-semibold text-text">Total</dt>
          <dd className="ml-auto text-3xl font-semibold text-text tabular-nums sm:text-4xl" data-monto>
            {formatearMoneda(total)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-text-muted">{notaIgv(preciosIncluyenIgv, igvPorcentaje)}</p>
    </section>
  );
}
