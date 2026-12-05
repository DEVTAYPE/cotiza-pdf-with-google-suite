import Link from "next/link";
import { CheckCircleIcon, ClockCounterClockwiseIcon, FilePdfIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { Boton, claseBoton } from "@/components/ui/Boton";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { cx } from "@/lib/clases";

export type CotizacionEnviadaProps = { numero: string; correo: string; pdfUrl: string; onNueva: () => void };

/** Pantalla de éxito tras enviar (DESIGN.md §10). */
export function CotizacionEnviada({ numero, correo, pdfUrl, onNueva }: CotizacionEnviadaProps) {
  return (
    <Tarjeta como="div">
      <div role="status" className="flex flex-col items-center py-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success" aria-hidden>
          <CheckCircleIcon size={24} weight="light" />
        </span>
        <p className="mt-4 text-base text-text">
          Listo. Enviamos la cotización <span className="font-semibold tabular-nums">{numero}</span> a{" "}
          <span className="font-semibold break-all">{correo}</span>.
        </p>
        <p className="mt-1 text-sm text-text-muted">El PDF también quedó guardado en tu Drive.</p>
        <div className="mt-6 flex w-full flex-col items-center gap-2 sm:w-auto">
          <Boton tamano="lg" icono={<PlusIcon size={20} weight="light" aria-hidden />} onClick={onNueva} className="w-full sm:w-auto">
            Nueva cotización
          </Boton>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-md px-3 text-base font-semibold text-accent transition-colors duration-150 hover:bg-accent-soft"
            >
              <FilePdfIcon size={20} weight="light" aria-hidden />
              Abrir PDF en Drive
            </a>
          )}
          <Link href="/cotizaciones" className={cx(claseBoton({ variante: "fantasma" }), "gap-2 px-3")}>
            <ClockCounterClockwiseIcon size={20} weight="light" aria-hidden />
            Ver historial
          </Link>
        </div>
      </div>
    </Tarjeta>
  );
}
