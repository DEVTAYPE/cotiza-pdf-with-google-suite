"use client";

import { useEffect, useRef, useState } from "react";
import {
  EnvelopeIcon,
  IdentificationCardIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PhoneIcon,
  PlusIcon,
  UserIcon,
} from "@phosphor-icons/react/ssr";
import { Autocompletar } from "@/components/ui/Autocompletar";
import { Aviso } from "@/components/ui/Aviso";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoConVoz } from "@/components/ui/CampoConVoz";
import { Selector } from "@/components/ui/Selector";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { useToast } from "@/components/ui/Toast";
import { useCampoVoz } from "@/components/ui/useCampoVoz";
import { clienteVacio } from "@/lib/formulario";
import type { ClienteFormulario, EstadoFormulario } from "@/lib/formulario";
import { enviarJson, pedirApi } from "@/lib/pedir";
import type { ClienteGuardado } from "@/lib/tipos";
import { validarCliente } from "@/lib/validacion";

const OPCIONES_DOC = [
  { valor: "DNI", texto: "DNI" },
  { valor: "RUC", texto: "RUC" },
  { valor: "CE", texto: "Carné de extranjería" },
  { valor: "OTRO", texto: "Otro" },
];

const NOMBRE_DOC: Record<string, string> = { DNI: "DNI", RUC: "RUC", CE: "CE", OTRO: "Doc." };

const ESPERA_BUSQUEDA_MS = 300;

type Busqueda = { q: string; estado: "listo" | "error"; clientes: ClienteGuardado[] };

export type SeccionClienteProps = {
  formulario: EstadoFormulario;
  actualizar: (cambio: (f: EstadoFormulario) => EstadoFormulario) => void;
  /** Error visible de una clave ("cliente", "cliente.nombre"…), o undefined. */
  error: (clave: string) => string | undefined;
  tocar: (...claves: string[]) => void;
};

const aCliente = (c: ClienteGuardado): ClienteFormulario => ({
  tipo_doc: c.tipo_doc,
  num_doc: c.num_doc,
  nombre: c.nombre,
  correo: c.correo,
  telefono: c.telefono,
});

/** El dictado de un documento suele llegar con espacios ("12 34 56 78"). */
const limpiarDictado = (t: string) => (/^[\d\s]+$/.test(t) ? t.replace(/\s/g, "") : t);

/** Al crear un cliente desde la búsqueda, lo escrito pasa al número (si son cifras) o al nombre. */
function clienteDesdeBusqueda(texto: string): ClienteFormulario {
  const t = texto.trim();
  if (/^\d+$/.test(t)) return { ...clienteVacio(), tipo_doc: t.length === 11 ? "RUC" : "DNI", num_doc: t };
  return { ...clienteVacio(), nombre: t };
}

export function SeccionCliente({ formulario, actualizar, error, tocar }: SeccionClienteProps) {
  const { modoCliente: modo, cliente } = formulario;
  const toast = useToast();
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string>();
  const entrada = useRef<HTMLInputElement>(null);

  const q = texto.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const control = new AbortController();
    const espera = setTimeout(() => {
      pedirApi<{ clientes: ClienteGuardado[] }>(`/api/clientes?q=${encodeURIComponent(q)}`, { signal: control.signal }).then((r) => {
        if (control.signal.aborted || (!r.ok && r.error.codigo === "CANCELADA")) return;
        setBusqueda(r.ok ? { q, estado: "listo", clientes: r.datos.clientes } : { q, estado: "error", clientes: [] });
      });
    }, ESPERA_BUSQUEDA_MS);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [q]);

  const voz = useCampoVoz({
    etiqueta: "Buscar cliente",
    ayuda: "Escribe o dicta el nombre o el número de documento.",
    alDictar: (dicho) => {
      setTexto(limpiarDictado(dicho));
      entrada.current?.focus();
    },
  });

  const vigente = busqueda?.q === q ? busqueda : null;
  const opciones = vigente?.estado === "listo" ? vigente.clientes : [];
  const buscando = q.length >= 2 && !vigente;
  const textoSinResultados =
    q.length < 2
      ? "Escribe al menos 2 letras o cifras."
      : buscando
        ? "Buscando…"
        : vigente?.estado === "error"
          ? "No pudimos buscar. Revisa tu internet e inténtalo de nuevo."
          : "No encontramos clientes con ese nombre o documento.";

  function elegir(c: ClienteGuardado) {
    actualizar((f) => ({ ...f, modoCliente: "elegido", cliente: aCliente(c) }));
    setTexto("");
  }

  function crearNuevo(desdeBusqueda = false) {
    actualizar((f) => ({ ...f, modoCliente: "nuevo", cliente: desdeBusqueda ? clienteDesdeBusqueda(texto) : clienteVacio() }));
    setTexto("");
    setErrorGuardar(undefined);
  }

  function volverABuscar() {
    actualizar((f) => ({ ...f, modoCliente: "buscar", cliente: clienteVacio() }));
    setErrorGuardar(undefined);
  }

  function cambiarCampo(campo: keyof ClienteFormulario, valor: string) {
    actualizar((f) => ({ ...f, cliente: { ...f.cliente, [campo]: valor } }));
  }

  async function guardar() {
    setErrorGuardar(undefined);
    const v = validarCliente(cliente);
    if (!v.ok) {
      tocar(...Object.keys(v.campos).map((c) => `cliente.${c}`));
      return;
    }
    setGuardando(true);
    const r = await enviarJson<{ cliente: ClienteGuardado; creado: boolean }>("/api/clientes", { cliente: v.valor });
    setGuardando(false);
    if (r.ok) {
      actualizar((f) => ({ ...f, modoCliente: "elegido", cliente: aCliente(r.datos.cliente) }));
      toast({
        tono: "exito",
        mensaje: r.datos.creado ? `Guardamos a ${r.datos.cliente.nombre} en tus clientes.` : `Actualizamos los datos de ${r.datos.cliente.nombre}.`,
      });
    } else if (r.error.codigo !== "NO_AUTORIZADO") {
      if (r.error.campos) tocar(...Object.keys(r.error.campos).map((c) => `cliente.${c}`));
      setErrorGuardar(r.error.mensaje);
    }
  }

  const iconoTarjeta = <UserIcon size={16} weight="light" aria-hidden />;

  if (modo === "elegido") {
    return (
      <Tarjeta etiqueta="Cliente" icono={iconoTarjeta}>
        <div className="rounded-lg bg-surface p-4">
          <p className="text-base font-semibold break-words text-text">{cliente.nombre}</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-text-muted">
            <li className="flex items-center gap-2">
              <IdentificationCardIcon size={16} weight="light" aria-hidden className="shrink-0" />
              <span className="tabular-nums">
                {NOMBRE_DOC[cliente.tipo_doc] ?? cliente.tipo_doc} {cliente.num_doc}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <EnvelopeIcon size={16} weight="light" aria-hidden className="shrink-0" />
              <span className="min-w-0 break-all">{cliente.correo}</span>
            </li>
            {cliente.telefono && (
              <li className="flex items-center gap-2">
                <PhoneIcon size={16} weight="light" aria-hidden className="shrink-0" />
                <span className="tabular-nums">{cliente.telefono}</span>
              </li>
            )}
          </ul>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Boton
            variante="secundario"
            icono={<PencilSimpleIcon size={20} weight="light" aria-hidden />}
            onClick={() => actualizar((f) => ({ ...f, modoCliente: "nuevo" }))}
          >
            Editar datos
          </Boton>
          <Boton variante="fantasma" icono={<MagnifyingGlassIcon size={20} weight="light" aria-hidden />} onClick={volverABuscar}>
            Cambiar cliente
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (modo === "nuevo") {
    const esNumerico = cliente.tipo_doc === "DNI" || cliente.tipo_doc === "RUC";
    return (
      <Tarjeta etiqueta="Cliente" icono={iconoTarjeta}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Selector
            etiqueta="Tipo de documento"
            opciones={OPCIONES_DOC}
            value={cliente.tipo_doc}
            onChange={(e) => cambiarCampo("tipo_doc", e.target.value)}
            onBlur={() => tocar("cliente.tipo_doc")}
            error={error("cliente.tipo_doc")}
          />
          <Campo
            etiqueta="Número de documento"
            inputMode={esNumerico ? "numeric" : "text"}
            autoComplete="off"
            value={cliente.num_doc}
            onChange={(e) => cambiarCampo("num_doc", e.target.value)}
            onBlur={() => tocar("cliente.num_doc")}
            error={error("cliente.num_doc")}
          />
          <CampoConVoz
            etiqueta="Nombre o razón social"
            valor={cliente.nombre}
            onCambio={(v) => cambiarCampo("nombre", v)}
            onSalir={() => tocar("cliente.nombre")}
            error={error("cliente.nombre")}
            claseContenedor="sm:col-span-2"
          />
          <Campo
            etiqueta="Correo"
            tipo="email"
            value={cliente.correo}
            onChange={(e) => cambiarCampo("correo", e.target.value)}
            onBlur={() => tocar("cliente.correo")}
            error={error("cliente.correo")}
            ayuda="Aquí le enviaremos la cotización."
          />
          <Campo
            etiqueta="Teléfono"
            tipo="tel"
            opcional
            value={cliente.telefono}
            onChange={(e) => cambiarCampo("telefono", e.target.value)}
            onBlur={() => tocar("cliente.telefono")}
            error={error("cliente.telefono")}
          />
        </div>
        {errorGuardar && (
          <Aviso tono="error" className="mt-4">
            {errorGuardar}
          </Aviso>
        )}
        <p className="mt-4 text-sm text-text-muted">Al generar la cotización guardamos al cliente. También puedes guardarlo ahora.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Boton variante="secundario" icono={<UserIcon size={20} weight="light" aria-hidden />} onClick={guardar} cargando={guardando}>
            Guardar cliente
          </Boton>
          <Boton variante="fantasma" icono={<MagnifyingGlassIcon size={20} weight="light" aria-hidden />} onClick={volverABuscar} disabled={guardando}>
            Buscar otro cliente
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta etiqueta="Cliente" icono={iconoTarjeta}>
      <Autocompletar
        ref={entrada}
        etiqueta="Buscar cliente"
        placeholder="Nombre o número de documento"
        icono={<MagnifyingGlassIcon size={20} weight="light" />}
        opciones={opciones}
        maxOpciones={10}
        obtenerClave={(c) => c.id}
        obtenerTexto={(c) => c.nombre}
        obtenerBusqueda={(c) => c.num_doc}
        obtenerSecundario={(c) => `${NOMBRE_DOC[c.tipo_doc] ?? c.tipo_doc} ${c.num_doc} · ${c.correo}`}
        texto={texto}
        onCambioTexto={setTexto}
        onSeleccionar={elegir}
        textoSinResultados={textoSinResultados}
        accionSinResultados={
          q.length >= 2 && !buscando ? (
            <Boton variante="fantasma" icono={<PlusIcon size={20} weight="light" aria-hidden />} onClick={() => crearNuevo(true)}>
              Crear cliente nuevo
            </Boton>
          ) : undefined
        }
        error={error("cliente")}
        ayuda={voz.ayuda}
        sufijo={voz.sufijo}
        debajo={voz.debajo}
      />
      <Boton
        variante="secundario"
        icono={<PlusIcon size={20} weight="light" aria-hidden />}
        onClick={() => crearNuevo(false)}
        className="mt-4 w-full sm:w-auto"
      >
        Nuevo cliente
      </Boton>
    </Tarjeta>
  );
}
