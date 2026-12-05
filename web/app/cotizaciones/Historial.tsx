"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CaretLeftIcon, CaretRightIcon, EnvelopeIcon, MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { BadgeEstado } from "@/components/ui/Badge";
import { Boton, claseBoton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { DialogoConfirmacion } from "@/components/ui/Dialogo";
import { EstadoVacio } from "@/components/ui/EstadoVacio";
import { CargandoLista } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useCampoVoz } from "@/components/ui/useCampoVoz";
import { useRecurso } from "@/hooks/useRecurso";
import { cx } from "@/lib/clases";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import { actualizarFila, armarConsulta, debeRecargar, hayFiltros, leerFiltros, mensajeErrorAccion } from "@/lib/historial";
import { enviarJson } from "@/lib/pedir";
import type { AnulacionCotizacion, EnvioCotizacion, ItemHistorial, PaginaHistorial, ReenvioCotizacion } from "@/lib/tipos";
import { limpiarTexto, MAX_TEXTO_HISTORIAL } from "@/lib/validacion";
import type { EstadoFiltro, FiltrosListado } from "@/lib/validacion";
import { AccionesCotizacion } from "./AccionesCotizacion";
import type { AccionHistorial } from "./AccionesCotizacion";

const ESPERA_BUSQUEDA_MS = 300;

const FILTROS: Array<[EstadoFiltro | "", string]> = [
  ["", "Todas"],
  ["GENERADA", "Generadas"],
  ["ENVIADA", "Enviadas"],
  ["ANULADA", "Anuladas"],
];

const textoReenvios = (n: number) => (n === 1 ? "1 reenvío" : `${n} reenvíos`);
const textoTotal = (n: number) => (n === 1 ? "1 cotización" : `${n} cotizaciones`);

type Pendiente = { accion: AccionHistorial; cotizacion: ItemHistorial };

/**
 * Historial de cotizaciones (DESIGN.md §5). La búsqueda, el filtro y la página viven en la URL
 * (?q=&estado=&pagina=): así el botón Atrás vuelve al estado anterior.
 */
export function Historial() {
  const params = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const toast = useToast();
  const filtros = useMemo(() => leerFiltros(params), [params]);
  const { estado, reintentar, mutar, recargando } = useRecurso<PaginaHistorial>(`/api/cotizaciones${armarConsulta(filtros)}`);

  // Búsqueda: el texto vive aquí y pasa a la URL 300 ms después de dejar de escribir.
  const [texto, setTexto] = useState(filtros.q);
  // Última búsqueda que llevamos nosotros a la URL: si la URL cambia por otra razón (Atrás, Quitar filtros),
  // el campo toma su valor; si es la nuestra, no se toca (el usuario pudo seguir escribiendo).
  const [qPropia, setQPropia] = useState<string | null>(null);
  const [qVista, setQVista] = useState(filtros.q);
  if (filtros.q !== qVista) {
    setQVista(filtros.q);
    if (filtros.q !== qPropia) setTexto(filtros.q);
  }

  // push: el filtro y la página dejan una entrada en el historial del navegador (Atrás vuelve).
  const irA = (f: FiltrosListado) => {
    setQPropia(f.q);
    router.push(`${ruta}${armarConsulta(f)}`);
  };
  const textoBuscado = () => (limpiarTexto(texto) ?? "").slice(0, MAX_TEXTO_HISTORIAL);

  useEffect(() => {
    const q = (limpiarTexto(texto) ?? "").slice(0, MAX_TEXTO_HISTORIAL);
    if (q === filtros.q) return;
    const espera = setTimeout(() => {
      setQPropia(q);
      // replace: escribir no llena el historial del navegador con cada palabra.
      router.replace(`${ruta}${armarConsulta({ ...filtros, q, pagina: 1 })}`, { scroll: false });
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(espera);
  }, [texto, filtros, ruta, router]);

  const voz = useCampoVoz({ etiqueta: "Buscar", alDictar: (dictado) => setTexto(dictado) });

  // Acciones: un solo diálogo para toda la página.
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [enCurso, setEnCurso] = useState(false);

  async function confirmar() {
    if (!pendiente || enCurso) return;
    const { accion, cotizacion: c } = pendiente;
    const base = `/api/cotizaciones/${encodeURIComponent(c.numero)}`;
    setEnCurso(true);
    try {
      if (accion === "enviar") {
        const r = await enviarJson<EnvioCotizacion>(`${base}/enviar`, {});
        if (r.ok) {
          mutar((p) => actualizarFila(p, c.numero, { estado: "ENVIADA", enviada_en: r.datos.enviada_en }));
          toast({ tono: "exito", mensaje: `Listo. Enviamos la cotización ${c.numero} a ${r.datos.correo}.` });
        } else return fallo(r.error.codigo, r.error.mensaje);
      } else if (accion === "reenviar") {
        const r = await enviarJson<ReenvioCotizacion>(`${base}/reenviar`, { confirmar: true });
        if (r.ok) {
          mutar((p) => actualizarFila(p, c.numero, { reenvios: r.datos.reenvios }));
          toast({ tono: "exito", mensaje: `Reenviamos la cotización ${c.numero} a ${r.datos.correo}.` });
        } else return fallo(r.error.codigo, r.error.mensaje);
      } else {
        const r = await enviarJson<AnulacionCotizacion>(`${base}/anular`, {});
        if (r.ok) {
          mutar((p) => actualizarFila(p, c.numero, { estado: "ANULADA" }));
          toast({ tono: "info", mensaje: `Anulamos la cotización ${c.numero}.` });
        } else return fallo(r.error.codigo, r.error.mensaje);
      }
      setPendiente(null);
    } finally {
      setEnCurso(false);
    }
  }

  function fallo(codigo: string, mensaje: string) {
    setPendiente(null);
    if (codigo === "NO_AUTORIZADO") return;
    const advertencia = codigo === "CUOTA_AGOTADA" || codigo === "YA_ENVIADA";
    toast({ tono: advertencia ? "advertencia" : "error", mensaje: mensajeErrorAccion(codigo, mensaje) });
    if (debeRecargar(codigo)) reintentar();
  }

  const quitarFiltros = () => {
    setTexto("");
    irA({ q: "", estado: "", pagina: 1 });
  };

  let contenido: ReactNode;
  if (estado.tipo === "cargando") {
    contenido = <CargandoLista filas={5} />;
  } else if (estado.tipo === "error") {
    contenido = (
      <Marco>
        <EstadoVacio
          variante="error"
          titulo="No pudimos cargar el historial."
          descripcion={estado.mensaje}
          accion={
            <Boton variante="secundario" onClick={reintentar}>
              Reintentar
            </Boton>
          }
        />
      </Marco>
    );
  } else {
    const d = estado.datos;
    if (d.items.length === 0) {
      contenido = (
        <Marco>
          {d.total > 0 ? (
            <EstadoVacio
              titulo="Esta página ya no tiene cotizaciones."
              accion={
                <Boton variante="secundario" onClick={() => irA({ ...filtros, pagina: 1 })}>
                  Ir a la página 1
                </Boton>
              }
            />
          ) : hayFiltros(filtros) ? (
            <EstadoVacio
              icono={<MagnifyingGlassIcon size={24} weight="light" />}
              titulo="No encontramos cotizaciones con esa búsqueda."
              descripcion="Prueba con otro nombre, documento o número, o quita los filtros."
              accion={
                <Boton variante="secundario" onClick={quitarFiltros}>
                  Quitar filtros
                </Boton>
              }
            />
          ) : (
            <EstadoVacio
              titulo="Aún no hay cotizaciones"
              descripcion="Crea la primera en menos de un minuto."
              accion={
                <Link href="/cotizaciones/nueva" className={cx(claseBoton(), "gap-2")}>
                  <PlusIcon size={20} weight="light" aria-hidden />
                  Nueva cotización
                </Link>
              }
            />
          )}
        </Marco>
      );
    } else {
      contenido = (
        <div className="flex flex-col gap-4">
          <ListaCotizaciones items={d.items} onPedir={(accion, cotizacion) => setPendiente({ accion, cotizacion })} />
          {d.paginas > 1 && (
            <nav aria-label="Paginación" className="flex items-center justify-between gap-2">
              <Boton
                variante="secundario"
                disabled={d.pagina <= 1 || recargando}
                onClick={() => irA({ ...filtros, q: textoBuscado(), pagina: d.pagina - 1 })}
                icono={<CaretLeftIcon size={20} weight="light" aria-hidden />}
                className="max-sm:px-3"
              >
                Anterior
              </Boton>
              <span className="text-sm text-text-muted tabular-nums">
                Página {d.pagina} de {d.paginas}
              </span>
              <Boton
                variante="secundario"
                disabled={d.pagina >= d.paginas || recargando}
                onClick={() => irA({ ...filtros, q: textoBuscado(), pagina: d.pagina + 1 })}
                className="max-sm:px-3"
              >
                Siguiente
                <CaretRightIcon size={20} weight="light" aria-hidden />
              </Boton>
            </nav>
          )}
        </div>
      );
    }
  }

  const correoPendiente = pendiente?.cotizacion.cliente_correo ?? "";
  const numeroPendiente = pendiente?.cotizacion.numero ?? "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <Campo
          etiqueta="Buscar"
          tipo="search"
          placeholder="Cliente, documento o número"
          prefijo={<MagnifyingGlassIcon size={20} weight="light" />}
          value={texto}
          maxLength={MAX_TEXTO_HISTORIAL}
          autoComplete="off"
          onChange={(e) => setTexto(e.target.value)}
          sufijo={voz.sufijo}
          ayuda={voz.ayuda}
          debajo={voz.debajo}
          claseContenedor="md:w-96"
        />
        <div role="group" aria-label="Filtrar por estado" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:mt-7">
          {FILTROS.map(([valor, nombre]) => (
            <button
              key={nombre}
              type="button"
              aria-pressed={filtros.estado === valor}
              onClick={() => irA({ q: textoBuscado(), estado: valor, pagina: 1 })}
              className={cx(
                "inline-flex h-11 shrink-0 items-center rounded-md border px-3 text-sm font-medium transition-colors duration-150",
                filtros.estado === valor
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-elevated text-text-muted hover:bg-surface hover:text-text",
              )}
            >
              {nombre}
            </button>
          ))}
        </div>
      </div>

      <p role="status" className="text-sm text-text-muted tabular-nums">
        {estado.tipo === "listo" && !recargando ? textoTotal(estado.datos.total) : recargando ? "Buscando…" : ""}
      </p>

      <div aria-busy={recargando || undefined} className={cx("transition-opacity duration-150", recargando && "opacity-60")}>
        {contenido}
      </div>

      <DialogoConfirmacion
        abierto={pendiente !== null}
        onCerrar={() => {
          if (!enCurso) setPendiente(null);
        }}
        cargando={enCurso}
        peligro={pendiente?.accion === "anular"}
        titulo={
          pendiente?.accion === "anular"
            ? `¿Anular la cotización ${numeroPendiente}?`
            : pendiente?.accion === "reenviar"
              ? "¿Reenviar la cotización?"
              : "¿Enviar la cotización?"
        }
        descripcion={
          pendiente?.accion === "anular" ? (
            "Seguirá en tu historial, pero ya no podrás enviarla."
          ) : (
            <>
              {pendiente?.accion === "reenviar" ? "Enviaremos otra vez" : "Enviaremos"} la cotización{" "}
              <span className="tabular-nums">{numeroPendiente}</span> con el PDF adjunto a:
              <span className="mt-2 flex items-center gap-2 font-semibold break-all text-text">
                <EnvelopeIcon size={20} weight="light" aria-hidden className="shrink-0" />
                {correoPendiente}
              </span>
              {pendiente?.accion === "reenviar" && pendiente.cotizacion.reenvios > 0 && (
                <span className="mt-2 block text-sm">Ya la reenviaste {pendiente.cotizacion.reenvios === 1 ? "1 vez" : `${pendiente.cotizacion.reenvios} veces`}.</span>
              )}
            </>
          )
        }
        textoConfirmar={pendiente?.accion === "anular" ? "Anular cotización" : pendiente?.accion === "reenviar" ? "Reenviar" : "Enviar"}
        onConfirmar={confirmar}
      />
    </div>
  );
}

function Marco({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-border bg-surface-elevated">{children}</div>;
}

function ListaCotizaciones({ items, onPedir }: { items: ItemHistorial[]; onPedir: (accion: AccionHistorial, c: ItemHistorial) => void }) {
  return (
    <>
      {/* Móvil: tarjetas */}
      <ul className="flex flex-col gap-3 md:hidden">
        {items.map((c) => (
          <li key={c.numero} className="relative rounded-lg border border-border bg-surface-elevated p-4 pr-14">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold tabular-nums">{c.numero}</span>
              <BadgeEstado estado={c.estado} />
            </div>
            <p className="mt-1 truncate text-base text-text">{c.cliente_nombre}</p>
            <div className="mt-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="text-text-muted tabular-nums">
                {formatearFecha(c.fecha)}
                {c.reenvios > 0 && ` · ${textoReenvios(c.reenvios)}`}
              </span>
              <span className="font-semibold tabular-nums">{formatearMoneda(c.total)}</span>
            </div>
            <div className="absolute top-2 right-2">
              <AccionesCotizacion cotizacion={c} vista="tarjeta" onPedir={onPedir} />
            </div>
          </li>
        ))}
      </ul>

      {/* Desde 768: tabla densa. Sin overflow-hidden para que el menú de acciones no se corte. */}
      <div className="hidden rounded-lg border border-border bg-surface-elevated md:block">
        <table className="w-full border-separate border-spacing-0 text-sm [&_tbody_tr:last-child>td:first-child]:rounded-bl-lg [&_tbody_tr:last-child>td:last-child]:rounded-br-lg">
          <caption className="sr-only">Historial de cotizaciones</caption>
          <thead className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
            <tr className="bg-surface">
              <th scope="col" className="rounded-tl-lg px-4 py-3 text-left">N.º</th>
              <th scope="col" className="px-4 py-3 text-left">Fecha</th>
              <th scope="col" className="px-4 py-3 text-left">Cliente</th>
              <th scope="col" className="px-4 py-3 text-right">Total</th>
              <th scope="col" className="px-4 py-3 text-left">Estado</th>
              <th scope="col" className="rounded-tr-lg px-4 py-3 text-right">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.numero} className="transition-colors duration-150 hover:bg-surface [&>td]:border-t [&>td]:border-border">
                <td className="px-4 py-1 font-semibold whitespace-nowrap tabular-nums">{c.numero}</td>
                <td className="px-4 py-1 whitespace-nowrap text-text-muted tabular-nums">{formatearFecha(c.fecha)}</td>
                <td className="max-w-64 truncate px-4 py-1 lg:max-w-96">{c.cliente_nombre}</td>
                <td className="px-4 py-1 text-right font-semibold whitespace-nowrap tabular-nums">{formatearMoneda(c.total)}</td>
                <td className="px-4 py-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <BadgeEstado estado={c.estado} />
                    {c.reenvios > 0 && <span className="text-xs whitespace-nowrap text-text-muted">{textoReenvios(c.reenvios)}</span>}
                  </span>
                </td>
                <td className="px-2 py-1">
                  <AccionesCotizacion cotizacion={c} vista="tabla" onPedir={onPedir} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
