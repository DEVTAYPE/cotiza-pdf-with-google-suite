"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Ref } from "react";
import { FilePdfIcon, ListBulletsIcon, NotePencilIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { BloqueTotales } from "@/components/ui/BloqueTotales";
import { Boton } from "@/components/ui/Boton";
import { CampoConVoz } from "@/components/ui/CampoConVoz";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { useToast } from "@/components/ui/Toast";
import { useRecurso } from "@/hooks/useRecurso";
import { debeCambiarClave, mensajeError, MENSAJES_ERROR, nuevaClaveIdempotencia } from "@/lib/errores";
import { formatearFechaHora } from "@/lib/formato";
import { analizarFormulario, clavesDelFormulario, formularioVacio } from "@/lib/formulario";
import type { DatosCotizacion, EstadoFormulario } from "@/lib/formulario";
import { enviarJson } from "@/lib/pedir";
import type { ConfigPublica, CotizacionGenerada, ProductoCatalogo, RespuestaApi } from "@/lib/tipos";
import { MAX_NOTAS } from "@/lib/validacion";
import { borrarBorrador, guardarBorrador, leerBorrador } from "./borrador";
import type { Borrador } from "./borrador";
import { CotizacionEnviada } from "./CotizacionEnviada";
import { SeccionCliente } from "./SeccionCliente";
import { SeccionItems } from "./SeccionItems";
import { VistaPrevia } from "./VistaPrevia";

const ESPERA_BORRADOR_MS = 500;
/** Si Apps Script devuelve la cotización aún GENERANDO (otro intento con la misma clave sigue en curso). */
const ESPERA_ENTRE_CONSULTAS_MS = 4000;
const TIEMPO_MAXIMO_GENERAR_MS = 90_000;

const suscribirNada = () => () => {};
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Fase =
  | { tipo: "editando" }
  | { tipo: "vista"; cotizacion: CotizacionGenerada; cliente: { nombre: string; correo: string }; totalDistinto: boolean }
  | { tipo: "enviada"; numero: string; correo: string; pdfUrl: string };

const TITULOS: Record<Fase["tipo"], string> = {
  editando: "Nueva cotización",
  vista: "Revisa y envía",
  enviada: "Cotización enviada",
};

/**
 * El formulario se monta solo en el navegador: lee el borrador de localStorage al iniciar
 * sin desajustes de hidratación. En el servidor se ve un esqueleto.
 */
export function FormularioCotizacion() {
  const enNavegador = useSyncExternalStore(
    suscribirNada,
    () => true,
    () => false,
  );
  return enNavegador ? <Formulario /> : <EsqueletoFormulario />;
}

function Titulo({ texto, ayuda, refTitulo }: { texto: string; ayuda?: string; refTitulo?: Ref<HTMLHeadingElement> }) {
  return (
    <div className="mb-6">
      <h1 ref={refTitulo} tabIndex={-1} className="text-2xl font-semibold text-text outline-none md:text-3xl">
        {texto}
      </h1>
      {ayuda && <p className="mt-1 text-base text-text-muted">{ayuda}</p>}
    </div>
  );
}

function EsqueletoFormulario() {
  return (
    <>
      <Titulo texto={TITULOS.editando} ayuda="Elige el cliente, agrega los ítems y genera el PDF." />
      <div aria-busy="true" className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Cargando…
        </span>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </>
  );
}

function Formulario() {
  const toast = useToast();
  const [borradorPendiente, setBorradorPendiente] = useState<Borrador | null>(leerBorrador);
  const [formulario, setFormulario] = useState<EstadoFormulario>(formularioVacio);
  const [tocados, setTocados] = useState<ReadonlySet<string>>(() => new Set());
  const [fase, setFase] = useState<Fase>({ tipo: "editando" });
  const [generando, setGenerando] = useState(false);
  const [errorGenerar, setErrorGenerar] = useState<string>();
  const config = useRecurso<ConfigPublica>("/api/config");
  const catalogo = useRecurso<{ items: ProductoCatalogo[] }>("/api/catalogo");
  const titulo = useRef<HTMLHeadingElement>(null);

  // Idempotencia: una clave por formulario abierto, la misma en cada reintento con los mismos datos.
  const clave = useRef<{ valor: string; usadaCon: string | null } | null>(null);
  const enCurso = useRef(false);

  // Borrador: se guarda 500 ms después del último cambio, solo mientras se edita.
  // Si hay uno sin decidir, no se pisa.
  useEffect(() => {
    if (borradorPendiente || fase.tipo !== "editando") return;
    const espera = setTimeout(() => guardarBorrador(formulario), ESPERA_BORRADOR_MS);
    return () => clearTimeout(espera);
  }, [formulario, borradorPendiente, fase.tipo]);

  const igv = config.estado.tipo === "listo" ? config.estado.datos : null;
  const analisis = useMemo(
    () => analizarFormulario(formulario, igv?.igv_porcentaje ?? 0, igv?.precios_incluyen_igv ?? false),
    [formulario, igv],
  );

  const tocar = useCallback((...claves: string[]) => {
    setTocados((previos) => {
      if (claves.every((c) => previos.has(c))) return previos;
      const siguiente = new Set(previos);
      for (const c of claves) siguiente.add(c);
      return siguiente;
    });
  }, []);

  /** Un error se muestra cuando el campo ya se visitó (DESIGN.md §4: al salir del campo, no en cada tecla). */
  const error = (c: string) => (tocados.has(c) ? analisis.errores[c] : undefined);

  function irAFase(siguiente: Fase) {
    setFase(siguiente);
    // El título se conserva entre fases: llevar el foco ahí anuncia el cambio y sube la pantalla.
    titulo.current?.focus();
  }

  function recuperar() {
    if (!borradorPendiente) return;
    setFormulario(borradorPendiente.formulario);
    setBorradorPendiente(null);
    toast({ tono: "exito", mensaje: "Recuperamos tu borrador." });
  }

  function descartarBorrador() {
    borrarBorrador();
    setBorradorPendiente(null);
  }

  function mostrarQueFalta() {
    tocar(...clavesDelFormulario(formulario));
  }

  /** Misma clave si los datos no cambiaron desde el último intento; si cambiaron, es otra cotización. */
  function claveParaDatos(datos: DatosCotizacion): string {
    const firma = JSON.stringify(datos);
    if (!clave.current || (clave.current.usadaCon !== null && clave.current.usadaCon !== firma)) {
      clave.current = { valor: nuevaClaveIdempotencia(), usadaCon: null };
    }
    clave.current.usadaCon = firma;
    return clave.current.valor;
  }

  async function generar() {
    mostrarQueFalta();
    const datos = analisis.datos;
    if (!datos || !igv || enCurso.current) return;
    enCurso.current = true;
    setGenerando(true);
    setErrorGenerar(undefined);

    const cuerpo = { ...datos, idempotencia: claveParaDatos(datos) };
    const inicio = Date.now();
    let r: RespuestaApi<CotizacionGenerada>;
    for (;;) {
      r = await enviarJson<CotizacionGenerada>("/api/cotizaciones", cuerpo);
      if (!r.ok || r.datos.estado !== "GENERANDO" || Date.now() - inicio > TIEMPO_MAXIMO_GENERAR_MS) break;
      await esperar(ESPERA_ENTRE_CONSULTAS_MS);
    }

    enCurso.current = false;
    setGenerando(false);

    if (r.ok && r.datos.estado === "GENERADA" && r.datos.pdf_vista_previa_url) {
      borrarBorrador();
      clave.current = null;
      irAFase({
        tipo: "vista",
        cotizacion: r.datos,
        cliente: { nombre: datos.cliente.nombre, correo: datos.cliente.correo },
        totalDistinto: r.datos.total !== analisis.totales.total,
      });
      return;
    }
    if (r.ok) {
      // Sigue GENERANDO tras 90 s, o volvió en otro estado: no se reutiliza la clave salvo que siga en curso.
      if (r.datos.estado !== "GENERANDO") clave.current = null;
      setErrorGenerar(r.datos.estado === "GENERANDO" ? MENSAJES_ERROR.TIEMPO_AGOTADO : MENSAJES_ERROR.GENERICO);
      return;
    }
    if (r.error.codigo === "NO_AUTORIZADO") return;
    if (debeCambiarClave(r.error.codigo)) clave.current = null;
    setErrorGenerar(mensajeError(r.error.codigo));
  }

  /** Formulario vacío para una cotización nueva (otra clave de idempotencia). */
  function empezarDeNuevo() {
    borrarBorrador();
    setFormulario(formularioVacio());
    setTocados(new Set());
    setErrorGenerar(undefined);
    clave.current = null;
    irAFase({ tipo: "editando" });
  }

  function alAnular(numero: string, motivo: "corregir" | "descartar") {
    if (motivo === "descartar") {
      empezarDeNuevo();
      toast({ tono: "info", mensaje: `Descartamos la cotización ${numero}.` });
      return;
    }
    // Corregir: mismos datos y clave nueva (el número anulado no se reutiliza).
    clave.current = null;
    setErrorGenerar(undefined);
    irAFase({ tipo: "editando" });
    toast({ tono: "info", mensaje: `Anulamos la cotización ${numero}. Corrige los datos y genera de nuevo.` });
  }

  if (fase.tipo === "vista") {
    const { cotizacion } = fase;
    return (
      <>
        <Titulo refTitulo={titulo} texto={TITULOS.vista} ayuda="Revisa el PDF. Si todo está bien, envíalo al cliente." />
        <VistaPrevia
          cotizacion={cotizacion}
          cliente={fase.cliente}
          igvPorcentaje={igv?.igv_porcentaje ?? 0}
          preciosIncluyenIgv={igv?.precios_incluyen_igv ?? false}
          totalDistinto={fase.totalDistinto}
          onEnviada={(correo) => irAFase({ tipo: "enviada", numero: cotizacion.numero, correo, pdfUrl: cotizacion.pdf_url })}
          onAnulada={(motivo) => alAnular(cotizacion.numero, motivo)}
          onNueva={empezarDeNuevo}
        />
      </>
    );
  }

  if (fase.tipo === "enviada") {
    return (
      <>
        <Titulo refTitulo={titulo} texto={TITULOS.enviada} />
        <CotizacionEnviada numero={fase.numero} correo={fase.correo} pdfUrl={fase.pdfUrl} onNueva={empezarDeNuevo} />
      </>
    );
  }

  const puedeGenerar = analisis.datos !== null && igv !== null;
  const largoNotas = formulario.notas.length;

  return (
    <>
      <Titulo refTitulo={titulo} texto={TITULOS.editando} ayuda="Elige el cliente, agrega los ítems y genera el PDF." />
      <div className="flex flex-col gap-6">
        {borradorPendiente && (
          <Aviso
            tono="info"
            titulo="Tienes un borrador sin terminar"
            accion={
              <div className="flex flex-wrap gap-2">
                <Boton variante="primario" onClick={recuperar}>
                  Recuperar borrador
                </Boton>
                <Boton variante="secundario" onClick={descartarBorrador}>
                  Descartar
                </Boton>
              </div>
            }
          >
            {borradorPendiente.guardadoEn ? `Guardado el ${formatearFechaHora(borradorPendiente.guardadoEn)}. ` : ""}
            Mientras no elijas, no guardamos los cambios nuevos.
          </Aviso>
        )}

        {/* Mientras se genera, el formulario queda bloqueado: el PDF sale con los datos enviados. */}
        <fieldset disabled={generando} className="flex min-w-0 flex-col gap-6">
          <legend className="sr-only">Datos de la cotización</legend>
          <SeccionCliente formulario={formulario} actualizar={setFormulario} error={error} tocar={tocar} />

          <Tarjeta etiqueta="Ítems" icono={<ListBulletsIcon size={16} weight="light" aria-hidden />}>
            <SeccionItems
              formulario={formulario}
              actualizar={setFormulario}
              catalogo={catalogo.estado}
              reintentarCatalogo={catalogo.reintentar}
              importes={analisis.importes}
              error={error}
              tocar={tocar}
            />
            <div className="mt-6">
              {config.estado.tipo === "listo" ? (
                <BloqueTotales
                  subtotal={analisis.totales.subtotal}
                  igv={analisis.totales.igv}
                  total={analisis.totales.total}
                  igvPorcentaje={config.estado.datos.igv_porcentaje}
                  preciosIncluyenIgv={config.estado.datos.precios_incluyen_igv}
                />
              ) : config.estado.tipo === "error" ? (
                <Aviso
                  tono="error"
                  titulo="No pudimos cargar la configuración"
                  accion={
                    <Boton variante="secundario" onClick={config.reintentar}>
                      Reintentar
                    </Boton>
                  }
                >
                  {config.estado.mensaje} Sin ella no sabemos el IGV, así que aún no puedes generar.
                </Aviso>
              ) : (
                <div aria-busy="true" className="rounded-lg bg-surface p-4 sm:ml-auto sm:max-w-sm">
                  <span className="sr-only" role="status">
                    Cargando los totales…
                  </span>
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="mt-2 h-5 w-full" />
                  <Skeleton className="mt-4 h-9 w-2/3 sm:ml-auto" />
                </div>
              )}
            </div>
          </Tarjeta>

          <Tarjeta etiqueta="Notas" icono={<NotePencilIcon size={16} weight="light" aria-hidden />}>
            <CampoConVoz
              etiqueta="Notas para el cliente"
              multilinea
              opcional
              valor={formulario.notas}
              onCambio={(notas) => setFormulario((f) => ({ ...f, notas }))}
              onSalir={() => tocar("notas")}
              placeholder="Ej.: Incluye materiales básicos."
              error={largoNotas > MAX_NOTAS ? analisis.errores.notas : error("notas")}
              ayuda={`${largoNotas}/${MAX_NOTAS} caracteres. En el PDF van en una sola línea.`}
            />
          </Tarjeta>
        </fieldset>

        {errorGenerar && <Aviso tono="error">{errorGenerar}</Aviso>}

        <div className="flex flex-col gap-3 sm:items-end">
          <Boton
            tamano="lg"
            icono={<FilePdfIcon size={20} weight="light" aria-hidden />}
            onClick={generar}
            disabled={!puedeGenerar}
            cargando={generando}
            textoCargando="Generando el PDF…"
            className="w-full sm:w-auto"
          >
            Generar PDF
          </Boton>
          <div className="flex flex-col gap-1 text-sm text-text-muted sm:items-end sm:text-right" aria-live="polite">
            {generando ? (
              <p>Generando el PDF… puede tardar unos segundos.</p>
            ) : puedeGenerar ? null : analisis.pendientes.length > 0 ? (
              <>
                <p>Para generar, falta: {analisis.pendientes.join(" · ")}.</p>
                <Boton variante="fantasma" onClick={mostrarQueFalta} className="-ml-4 self-start sm:-mr-4 sm:ml-0 sm:self-end">
                  Mostrar qué falta
                </Boton>
              </>
            ) : (
              <p>{config.estado.tipo === "error" ? "Falta cargar la configuración." : "Cargando la configuración…"}</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
