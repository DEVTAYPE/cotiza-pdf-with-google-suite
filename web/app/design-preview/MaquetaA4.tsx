import type { ReactNode } from "react";
import { SimboloLogo } from "@/components/Logo";

/** Marcador de la plantilla de Docs, resaltado para que se vea dónde va. */
function M({ children }: { children: ReactNode }) {
  return <span className="rounded-sm bg-accent-soft px-0.5 text-accent">{`{{${children}}}`}</span>;
}

const etiqueta = "text-[9px] font-semibold tracking-[0.08em] text-text-muted uppercase";

/**
 * Maqueta A4 (210 × 297 mm) de la cotización. Guía visual para armar la plantilla de Google Docs
 * (DESIGN.md §7). Escala aproximada: 1 pt de Docs ≈ 1.33 px aquí.
 */
export function MaquetaA4() {
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-sm text-text-muted">
        Márgenes de 2 cm. Los marcadores resaltados se reemplazan al generar el PDF. La fila de ítems es una sola fila modelo:
        Apps Script la duplica por cada ítem.
      </p>
      <div className="overflow-x-auto rounded-lg bg-surface-muted p-4 md:p-8">
        <article
          aria-label="Maqueta de la cotización en A4"
          className="mx-auto flex aspect-[210/297] w-[640px] flex-col bg-surface-elevated px-[61px] py-[61px] text-[11px] leading-[1.45] text-text shadow-menu"
        >
          {/* 1. Empresa y número */}
          <header className="flex items-start justify-between gap-6">
            <div className="flex gap-3">
              <SimboloLogo tamano={36} />
              <div>
                <p className="text-[15px] font-semibold"><M>EMPRESA_NOMBRE</M></p>
                <p className="mt-0.5 text-[10px] text-text-muted">
                  RUC <M>EMPRESA_RUC</M>
                  <br />
                  <M>EMPRESA_DIRECCION</M>
                  <br />
                  <M>EMPRESA_TELEFONO</M> · <M>EMPRESA_CORREO</M>
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[17px] font-semibold tracking-wide text-accent">COTIZACIÓN</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular-nums"><M>NUMERO</M></p>
              <p className="mt-1 text-[10px] text-text-muted">
                Fecha: <M>FECHA</M>
                <br />
                Válida hasta: <M>VALIDO_HASTA</M>
              </p>
            </div>
          </header>

          <hr className="my-5 border-0 border-t border-border" />

          {/* 2. Cliente */}
          <section>
            <p className={etiqueta}>Cliente</p>
            <p className="mt-1 text-[12px] font-semibold"><M>CLIENTE_NOMBRE</M></p>
            <p className="text-[10px] text-text-muted">
              <M>CLIENTE_DOC</M> · <M>CLIENTE_CORREO</M> · <M>CLIENTE_TELEFONO</M>
            </p>
          </section>

          {/* 3. Ítems */}
          <table className="mt-5 w-full table-fixed border-collapse text-[10px] [overflow-wrap:anywhere]">
            <thead className="bg-surface">
              <tr className={etiqueta}>
                <th className="w-[6%] px-2 py-1.5 text-right">N.º</th>
                <th className="w-[46%] px-2 py-1.5 text-left">Descripción</th>
                <th className="w-[10%] px-2 py-1.5 text-right">Cant.</th>
                <th className="w-[10%] px-2 py-1.5 text-left">Unidad</th>
                <th className="w-[14%] px-2 py-1.5 text-right">P. unit.</th>
                <th className="w-[14%] px-2 py-1.5 text-right">Importe</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border">
                <td className="px-2 py-2 text-right"><M>ITEM_LINEA</M></td>
                <td className="px-2 py-2"><M>ITEM_DESCRIPCION</M></td>
                <td className="px-2 py-2 text-right"><M>ITEM_CANTIDAD</M></td>
                <td className="px-2 py-2"><M>ITEM_UNIDAD</M></td>
                <td className="px-2 py-2 text-right"><M>ITEM_PRECIO</M></td>
                <td className="px-2 py-2 text-right"><M>ITEM_IMPORTE</M></td>
              </tr>
              {[
                ["2", "Pintura de interiores (mano de obra)", "42.5", "m²", "S/ 12.00", "S/ 510.00"],
                ["3", "Reparación de tubería de agua", "2", "pto", "S/ 95.00", "S/ 190.00"],
              ].map((f) => (
                <tr key={f[0]} className="border-b border-border text-text-muted">
                  <td className="px-2 py-2 text-right">{f[0]}</td>
                  <td className="px-2 py-2">{f[1]}</td>
                  <td className="px-2 py-2 text-right">{f[2]}</td>
                  <td className="px-2 py-2">{f[3]}</td>
                  <td className="px-2 py-2 text-right">{f[4]}</td>
                  <td className="px-2 py-2 text-right">{f[5]}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* 4. Notas y totales */}
          <section className="mt-5 grid grid-cols-[1fr_auto] gap-8">
            <div>
              <p className={etiqueta}>Notas</p>
              <p className="mt-1"><M>NOTAS</M></p>
            </div>
            <dl className="w-[210px] text-[11px]">
              <div className="flex justify-between gap-4 py-0.5">
                <dt className="text-text-muted">Subtotal</dt>
                <dd className="tabular-nums"><M>SUBTOTAL</M></dd>
              </div>
              <div className="flex justify-between gap-4 py-0.5">
                <dt className="text-text-muted">IGV (<M>IGV_PORCENTAJE</M> %)</dt>
                <dd className="tabular-nums"><M>IGV</M></dd>
              </div>
              <div className="mt-1 flex justify-between gap-4 border-t border-border pt-1.5">
                <dt className="text-[13px] font-bold">Total</dt>
                <dd className="text-[13px] font-bold text-accent tabular-nums"><M>TOTAL</M></dd>
              </div>
              <p className="mt-1 text-right text-[9px] text-text-muted"><M>NOTA_IGV</M></p>
            </dl>
          </section>

          {/* 5. Condiciones y forma de pago */}
          <section className="mt-6 grid grid-cols-2 gap-8">
            <div>
              <p className={etiqueta}>Condiciones</p>
              <p className="mt-1"><M>CONDICIONES</M></p>
            </div>
            <div>
              <p className={etiqueta}>Forma de pago</p>
              <p className="mt-1"><M>FORMA_PAGO</M></p>
            </div>
          </section>

          {/* 6. Privacidad (pie) */}
          <footer className="mt-auto border-t border-border pt-3 text-[9px] text-text-muted">
            <M>TEXTO_PRIVACIDAD</M>
          </footer>
        </article>
      </div>
    </div>
  );
}
