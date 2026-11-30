"use client";

import { useId, useState } from "react";
import {
  ArrowsClockwiseIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DotsThreeVerticalIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  PaperPlaneTiltIcon,
  ProhibitIcon,
} from "@phosphor-icons/react/ssr";
import { BadgeEstado } from "@/components/ui/Badge";
import type { EstadoCotizacion } from "@/components/ui/Badge";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { DialogoConfirmacion } from "@/components/ui/Dialogo";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { useToast } from "@/components/ui/Toast";
import { cx } from "@/lib/clases";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import { HISTORIAL } from "./datos";
import type { CotizacionFicticia } from "./datos";

const FILTROS: Array<[EstadoCotizacion | "TODAS", string]> = [
  ["TODAS", "Todas"],
  ["GENERADA", "Generadas"],
  ["ENVIADA", "Enviadas"],
  ["ANULADA", "Anuladas"],
  ["ERROR", "Con error"],
];

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function DemoHistorial() {
  const toast = useToast();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<EstadoCotizacion | "TODAS">("TODAS");
  const [porAnular, setPorAnular] = useState<CotizacionFicticia | null>(null);

  const q = normalizar(busqueda.trim());
  const filas = HISTORIAL.filter(
    (c) => (filtro === "TODAS" || c.estado === filtro) && (!q || normalizar(`${c.numero} ${c.cliente}`).includes(q)),
  );

  const acciones = {
    ver: (c: CotizacionFicticia) => toast({ mensaje: `Abriríamos el PDF de ${c.numero}.` }),
    enviar: (c: CotizacionFicticia) => toast({ tono: "exito", mensaje: `Listo. Enviamos la cotización ${c.numero}.` }),
    reenviar: (c: CotizacionFicticia) => toast({ tono: "exito", mensaje: `Reenviamos la cotización ${c.numero}.` }),
    anular: (c: CotizacionFicticia) => setPorAnular(c),
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <Campo
          etiqueta="Buscar"
          placeholder="Cliente o número"
          prefijo={<MagnifyingGlassIcon size={20} weight="light" />}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          claseContenedor="md:w-80"
          tipo="search"
        />
        <div role="group" aria-label="Filtrar por estado" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTROS.map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
              className={cx(
                "inline-flex h-11 shrink-0 items-center rounded-md border px-3 text-sm font-medium transition-colors duration-150",
                filtro === valor
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-elevated text-text-muted hover:bg-surface hover:text-text",
              )}
            >
              {texto}
            </button>
          ))}
        </div>
      </div>

      {filas.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface-elevated">
          <EstadoVacio
            icono={<MagnifyingGlassIcon size={24} weight="light" />}
            titulo="No encontramos cotizaciones con esa búsqueda."
            descripcion="Prueba con otro nombre o número, o quita los filtros."
            accion={
              <Boton variante="secundario" onClick={() => { setBusqueda(""); setFiltro("TODAS"); }}>
                Quitar filtros
              </Boton>
            }
          />
        </div>
      ) : (
        <>
          {/* Móvil: tarjetas */}
          <ul className="flex flex-col gap-3 md:hidden">
            {filas.map((c) => (
              <li key={c.numero} className="relative rounded-lg border border-border bg-surface-elevated p-4 pr-14">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold tabular-nums">{c.numero}</span>
                  <BadgeEstado estado={c.estado} />
                </div>
                <p className="mt-1 truncate text-base text-text">{c.cliente}</p>
                <div className="mt-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-text-muted tabular-nums">{formatearFecha(c.fecha)}</span>
                  <span className="font-semibold tabular-nums">{formatearMoneda(c.total)}</span>
                </div>
                <div className="absolute top-2 right-2">
                  <MenuAcciones cotizacion={c} acciones={acciones} todas />
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla densa */}
          <div className="hidden overflow-hidden rounded-lg border border-border md:block">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Historial de cotizaciones</caption>
              <thead className="bg-surface text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left">N.º</th>
                  <th scope="col" className="px-4 py-3 text-left">Fecha</th>
                  <th scope="col" className="px-4 py-3 text-left">Cliente</th>
                  <th scope="col" className="px-4 py-3 text-right">Total</th>
                  <th scope="col" className="px-4 py-3 text-left">Estado</th>
                  <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {filas.map((c) => (
                  <tr key={c.numero} className="border-t border-border bg-surface-elevated transition-colors duration-150 hover:bg-surface">
                    <td className="px-4 py-1 font-semibold tabular-nums">{c.numero}</td>
                    <td className="px-4 py-1 text-text-muted tabular-nums">{formatearFecha(c.fecha)}</td>
                    <td className="max-w-64 truncate px-4 py-1">{c.cliente}</td>
                    <td className="px-4 py-1 text-right font-semibold tabular-nums">{formatearMoneda(c.total)}</td>
                    <td className="px-4 py-1"><BadgeEstado estado={c.estado} /></td>
                    <td className="px-2 py-1">
                      <div className="flex items-center justify-end">
                        <Boton tamano="icono" variante="fantasma" aria-label={`Ver PDF de ${c.numero}`} onClick={() => acciones.ver(c)}>
                          <EyeIcon size={20} weight="light" aria-hidden />
                        </Boton>
                        {c.estado === "GENERADA" && (
                          <Boton tamano="icono" variante="fantasma" aria-label={`Enviar ${c.numero}`} onClick={() => acciones.enviar(c)}>
                            <PaperPlaneTiltIcon size={20} weight="light" aria-hidden />
                          </Boton>
                        )}
                        <MenuAcciones cotizacion={c} acciones={acciones} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <nav aria-label="Paginación" className="flex items-center justify-between gap-2">
        <Boton variante="secundario" disabled icono={<CaretLeftIcon size={20} weight="light" aria-hidden />}>
          Anterior
        </Boton>
        <span className="text-sm text-text-muted tabular-nums">Página 1 de 1</span>
        <Boton variante="secundario" disabled>
          Siguiente
          <CaretRightIcon size={20} weight="light" aria-hidden />
        </Boton>
      </nav>

      <DialogoConfirmacion
        abierto={porAnular !== null}
        onCerrar={() => setPorAnular(null)}
        titulo={`¿Anular la cotización ${porAnular?.numero ?? ""}?`}
        descripcion="Seguirá en tu historial, pero ya no podrás enviarla."
        textoConfirmar="Anular cotización"
        peligro
        onConfirmar={() => {
          toast({ mensaje: `Anulamos la cotización ${porAnular?.numero}.` });
          setPorAnular(null);
        }}
      />
    </div>
  );
}

type Acciones = Record<"ver" | "enviar" | "reenviar" | "anular", (c: CotizacionFicticia) => void>;

/** Menú de acciones por fila (patrón disclosure: botón + lista de botones). */
function MenuAcciones({ cotizacion: c, acciones, todas = false }: { cotizacion: CotizacionFicticia; acciones: Acciones; todas?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();

  const opciones = [
    todas && { texto: "Ver PDF", Icono: EyeIcon, accion: acciones.ver },
    todas && c.estado === "GENERADA" && { texto: "Enviar", Icono: PaperPlaneTiltIcon, accion: acciones.enviar },
    c.estado === "ENVIADA" && { texto: "Reenviar", Icono: ArrowsClockwiseIcon, accion: acciones.reenviar },
    (c.estado === "GENERADA" || c.estado === "ENVIADA" || c.estado === "ERROR") && {
      texto: "Anular",
      Icono: ProhibitIcon,
      accion: acciones.anular,
      peligro: true,
    },
  ].filter(Boolean) as Array<{ texto: string; Icono: typeof EyeIcon; accion: (c: CotizacionFicticia) => void; peligro?: boolean }>;

  if (opciones.length === 0) return <span className="inline-block size-11" aria-hidden />;

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAbierto(false);
      }}
    >
      <Boton
        tamano="icono"
        variante="fantasma"
        aria-label={`Más acciones para ${c.numero}`}
        aria-expanded={abierto}
        aria-controls={id}
        onClick={() => setAbierto((a) => !a)}
      >
        <DotsThreeVerticalIcon size={20} weight="light" aria-hidden />
      </Boton>
      <ul
        id={id}
        className={cx(
          "absolute top-full right-0 z-20 mt-1 min-w-44 rounded-lg border border-border bg-surface-elevated py-1 shadow-menu",
          !abierto && "hidden",
        )}
      >
        {opciones.map(({ texto, Icono, accion, peligro }) => (
          <li key={texto}>
            <button
              type="button"
              onClick={() => {
                setAbierto(false);
                accion(c);
              }}
              className={cx(
                "flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm",
                peligro ? "text-error hover:bg-error-soft" : "text-text hover:bg-surface",
              )}
            >
              <Icono size={20} weight="light" aria-hidden />
              {texto}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
