"use client";

import { useRef, useState } from "react";
import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { Autocompletar } from "@/components/ui/Autocompletar";
import { Aviso } from "@/components/ui/Aviso";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoConVoz } from "@/components/ui/CampoConVoz";
import { CampoNumeroConVoz } from "@/components/ui/CampoNumeroConVoz";
import { BotonQuitar } from "@/components/ui/TablaItems";
import { useToast } from "@/components/ui/Toast";
import { useCampoVoz } from "@/components/ui/useCampoVoz";
import type { EstadoRecurso } from "@/hooks/useRecurso";
import { formatearMoneda, formatearMontoEditable } from "@/lib/formato";
import { nuevoIdItem } from "@/lib/formulario";
import type { EstadoFormulario, ItemFormulario } from "@/lib/formulario";
import { interpretarMontoDictado, interpretarNumeroDictado } from "@/lib/numeros";
import type { ProductoCatalogo } from "@/lib/tipos";
import { MAX_ITEMS } from "@/lib/validacion";

export type SeccionItemsProps = {
  formulario: EstadoFormulario;
  actualizar: (cambio: (f: EstadoFormulario) => EstadoFormulario) => void;
  catalogo: EstadoRecurso<{ items: ProductoCatalogo[] }>;
  reintentarCatalogo: () => void;
  importes: Record<string, number | null>;
  error: (clave: string) => string | undefined;
  tocar: (...claves: string[]) => void;
};

const formatearCantidad = (n: number) => String(n);

export function SeccionItems({ formulario, actualizar, catalogo, reintentarCatalogo, importes, error, tocar }: SeccionItemsProps) {
  const toast = useToast();
  const [texto, setTexto] = useState("");
  const [idParaEnfocar, setIdParaEnfocar] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const { items } = formulario;
  const lleno = items.length >= MAX_ITEMS;

  const voz = useCampoVoz({
    etiqueta: "Buscar en el catálogo",
    ayuda: lleno ? `Llegaste al máximo de ${MAX_ITEMS} ítems.` : "Rellena descripción, unidad y precio. Luego puedes cambiarlos.",
    disabled: lleno,
    alDictar: (dicho) => {
      setTexto(dicho);
      entrada.current?.focus();
    },
  });

  function agregar(item: Omit<ItemFormulario, "id">, enfocar: boolean) {
    if (lleno) return;
    const id = nuevoIdItem();
    actualizar((f) => (f.items.length >= MAX_ITEMS ? f : { ...f, items: [...f.items, { id, ...item }] }));
    setIdParaEnfocar(enfocar ? id : null);
  }

  function agregarDelCatalogo(p: ProductoCatalogo) {
    agregar(
      { codigo: p.codigo, descripcion: p.descripcion, unidad: p.unidad || "und", cantidad: "1", precio: formatearMontoEditable(p.precio_unitario) },
      false,
    );
    toast({ tono: "exito", mensaje: `Agregamos “${p.descripcion}”.` });
  }

  function cambiar(id: string, cambios: Partial<ItemFormulario>) {
    actualizar((f) => ({ ...f, items: f.items.map((it) => (it.id === id ? { ...it, ...cambios } : it)) }));
  }

  /** Al salir del precio se muestra con 2 decimales, como el campo de dinero. Lee el estado vigente. */
  function reformatearPrecio(id: string) {
    actualizar((f) => ({
      ...f,
      items: f.items.map((it) => {
        if (it.id !== id) return it;
        const c = interpretarMontoDictado(it.precio);
        return c === null ? it : { ...it, precio: formatearMontoEditable(c) };
      }),
    }));
  }

  function quitar(id: string, linea: number) {
    actualizar((f) => ({ ...f, items: f.items.filter((it) => it.id !== id) }));
    toast({ tono: "info", mensaje: `Quitamos el ítem ${linea}.` });
  }

  const productos = catalogo.tipo === "listo" ? catalogo.datos.items : [];

  return (
    <div className="flex flex-col gap-4">
      {catalogo.tipo === "error" ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el catálogo"
          accion={
            <Boton variante="secundario" onClick={reintentarCatalogo}>
              Reintentar
            </Boton>
          }
        >
          {catalogo.mensaje} Mientras tanto, puedes agregar líneas libres.
        </Aviso>
      ) : (
        <Autocompletar
          ref={entrada}
          etiqueta="Agregar desde el catálogo"
          placeholder="Busca por nombre o código"
          icono={<MagnifyingGlassIcon size={20} weight="light" />}
          opciones={productos}
          obtenerClave={(p) => p.codigo || p.descripcion}
          obtenerTexto={(p) => p.descripcion}
          obtenerBusqueda={(p) => p.codigo}
          obtenerSecundario={(p) => `${p.codigo ? `${p.codigo} · ` : ""}${formatearMoneda(p.precio_unitario)} por ${p.unidad}`}
          texto={texto}
          onCambioTexto={setTexto}
          onSeleccionar={agregarDelCatalogo}
          limpiarAlElegir
          textoSinResultados={
            catalogo.tipo === "cargando"
              ? "Cargando el catálogo…"
              : productos.length === 0
                ? "Tu catálogo está vacío. Agrega una línea libre."
                : "No encontramos ese producto. Agrégalo como línea libre."
          }
          ayuda={voz.ayuda}
          sufijo={voz.sufijo}
          debajo={voz.debajo}
        />
      )}

      {items.length === 0 ? (
        <p className={error("items") ? "text-sm text-error" : "text-sm text-text-muted"} role={error("items") ? "alert" : undefined}>
          {error("items") ?? "Aún no agregaste ítems. Búscalos en el catálogo o agrega una línea libre."}
        </p>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Ítems de la cotización">
          {items.map((it, i) => {
            const n = i + 1;
            const clave = (campo: string) => `items.${it.id}.${campo}`;
            const importe = importes[it.id];
            return (
              <li key={it.id}>
                <fieldset className="min-w-0 rounded-lg border border-border p-4">
                  <legend className="sr-only">Ítem {n}</legend>
                  <div className="-mt-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase" aria-hidden>
                      Ítem {n}
                      {it.codigo && <span className="font-normal normal-case tracking-normal"> · {it.codigo}</span>}
                    </span>
                    <BotonQuitar linea={n} onClick={() => quitar(it.id, n)} />
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <CampoConVoz
                      etiqueta="Descripción"
                      valor={it.descripcion}
                      onCambio={(v) => cambiar(it.id, { descripcion: v })}
                      onSalir={() => tocar(clave("descripcion"))}
                      error={error(clave("descripcion"))}
                      autoFocus={it.id === idParaEnfocar}
                      claseContenedor="col-span-2 sm:col-span-3"
                    />
                    <CampoNumeroConVoz
                      etiqueta="Cantidad"
                      valor={it.cantidad}
                      onCambio={(v) => cambiar(it.id, { cantidad: v })}
                      interpretar={interpretarNumeroDictado}
                      formatear={formatearCantidad}
                      onSalir={() => tocar(clave("cantidad"))}
                      error={error(clave("cantidad"))}
                    />
                    <Campo
                      etiqueta="Unidad"
                      autoComplete="off"
                      value={it.unidad}
                      onChange={(e) => cambiar(it.id, { unidad: e.target.value })}
                      onBlur={() => tocar(clave("unidad"))}
                      error={error(clave("unidad"))}
                    />
                    <CampoNumeroConVoz
                      etiqueta="Precio unitario"
                      prefijo="S/"
                      valor={it.precio}
                      onCambio={(v) => cambiar(it.id, { precio: v })}
                      interpretar={interpretarMontoDictado}
                      formatear={formatearMontoEditable}
                      onSalir={() => {
                        reformatearPrecio(it.id);
                        tocar(clave("precio"));
                      }}
                      error={error(clave("precio"))}
                      claseContenedor="col-span-2 sm:col-span-1"
                    />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-border pt-3">
                    <span className="text-sm text-text-muted">Importe</span>
                    <span className="text-lg font-semibold text-text tabular-nums">
                      {importe === null || importe === undefined ? "—" : formatearMoneda(importe)}
                    </span>
                  </div>
                </fieldset>
              </li>
            );
          })}
        </ol>
      )}

      <Boton
        variante="secundario"
        icono={<PlusIcon size={20} weight="light" aria-hidden />}
        onClick={() => agregar({ codigo: "", descripcion: "", unidad: "und", cantidad: "1", precio: "" }, true)}
        disabled={lleno}
        className="w-full sm:w-auto sm:self-start"
      >
        Agregar línea libre
      </Boton>
    </div>
  );
}
