"use client";

import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockCounterClockwiseIcon,
  CloudSlashIcon,
  CopyIcon,
  DotsThreeVerticalIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeSlashIcon,
  FilePdfIcon,
  FileTextIcon,
  FunnelIcon,
  HourglassMediumIcon,
  IdentificationCardIcon,
  InfoIcon,
  LockIcon,
  MagnifyingGlassIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  PhoneIcon,
  PlusIcon,
  ProhibitIcon,
  SignOutIcon,
  SpinnerGapIcon,
  TrashIcon,
  UserIcon,
  WarningCircleIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react/ssr";
import { Logo } from "@/components/Logo";
import { Boton } from "@/components/ui/Boton";
import { BotonMicrofono } from "@/components/ui/BotonMicrofono";
import { Badge, BadgeEstado } from "@/components/ui/Badge";
import { EtiquetaSeccion } from "@/components/ui/EtiquetaSeccion";
import { Tarjeta, Divisor } from "@/components/ui/Tarjeta";
import { ProveedorToast } from "@/components/ui/Toast";
import { cx } from "@/lib/clases";
import { DemoFormulario } from "./DemoFormulario";
import { DemoHistorial } from "./DemoHistorial";
import { DemoAvisos } from "./DemoAvisos";
import { MaquetaA4 } from "./MaquetaA4";

const SECCIONES = [
  ["tipografia", "Tipografía"],
  ["paleta", "Paleta"],
  ["botones", "Botones"],
  ["formulario", "Formulario"],
  ["historial", "Historial"],
  ["avisos", "Avisos y diálogos"],
  ["iconos", "Iconos"],
  ["logo", "Logo y encabezado"],
  ["a4", "Maqueta A4"],
] as const;

export function Preview() {
  return (
    <ProveedorToast>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-6">
          <Logo />
          <div>
            <h1 className="text-2xl font-semibold md:text-3xl">Sistema de diseño</h1>
            <p className="mt-1 max-w-2xl text-base text-text-muted">
              Página de validación (solo desarrollo). La fuente de verdad es DESIGN.md. Todos los datos son ficticios.
            </p>
          </div>
          <nav aria-label="Secciones">
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {SECCIONES.map(([id, texto]) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline">
                    {texto}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <Seccion id="tipografia" titulo="Tipografía">
          <Tipografia />
        </Seccion>
        <Seccion id="paleta" titulo="Paleta">
          <Paleta />
        </Seccion>
        <Seccion id="botones" titulo="Botones">
          <Botones />
        </Seccion>
        <Seccion id="formulario" titulo="Formulario">
          <DemoFormulario />
        </Seccion>
        <Seccion id="historial" titulo="Historial">
          <DemoHistorial />
        </Seccion>
        <Seccion id="avisos" titulo="Avisos y diálogos">
          <DemoAvisos />
        </Seccion>
        <Seccion id="iconos" titulo="Iconos (Phosphor, light)">
          <Iconos />
        </Seccion>
        <Seccion id="logo" titulo="Logo y encabezado">
          <LogoYEncabezado />
        </Seccion>
        <Seccion id="a4" titulo="Maqueta A4 (guía de la plantilla de Docs)">
          <MaquetaA4 />
        </Seccion>
      </div>
    </ProveedorToast>
  );
}

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-4 border-b border-border py-10">
      <h2 id={`${id}-titulo`} className="mb-6 text-xl font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/* ---------- Tipografía ---------- */

function Tipografia() {
  const filas: Array<[string, string, ReactNode]> = [
    ["Total grande", "text-4xl · 600 · tabular", <span key="t" className="text-4xl font-semibold tabular-nums">S/ 12,480.50</span>],
    ["Título de pantalla", "text-2xl / md:text-3xl · 600", <span key="h" className="text-2xl font-semibold md:text-3xl">Nueva cotización</span>],
    ["Título de tarjeta", "text-lg · 600", <span key="c" className="text-lg font-semibold">Datos del cliente</span>],
    ["Cuerpo", "text-base · 400", <span key="b" className="text-base">Revisa los datos antes de generar el PDF.</span>],
    ["Label", "text-sm · 500", <span key="l" className="text-sm font-medium">Correo del cliente</span>],
    ["Secundario", "text-sm · 400 · muted", <span key="s" className="text-sm text-text-muted">Creada el 30/11/2026 · 3 ítems</span>],
    ["Etiqueta de sección", "text-xs · 600 · mayúsculas", <EtiquetaSeccion key="e" como="span">Ítems</EtiquetaSeccion>],
  ];
  return (
    <div className="flex flex-col gap-6">
      <p className="text-base text-text-muted">
        IBM Plex Sans (400, 500, 600, 700). Una sola familia; cifras tabulares en montos:
      </p>
      <div className="grid max-w-xs grid-cols-2 gap-x-6 rounded-lg bg-surface p-4 text-base">
        <span className="text-text-muted">Proporcional</span>
        <span className="text-text-muted">Tabular</span>
        <span>S/ 1,111.10<br />S/ 9,808.85</span>
        <span className="text-right tabular-nums">S/ 1,111.10<br />S/ 9,808.85</span>
      </div>
      <dl className="divide-y divide-border rounded-lg border border-border bg-surface-elevated">
        {filas.map(([rol, spec, ejemplo]) => (
          <div key={rol} className="grid gap-2 p-4 md:grid-cols-[200px_1fr] md:items-center">
            <dt>
              <span className="block text-sm font-medium">{rol}</span>
              <span className="block text-xs text-text-muted">{spec}</span>
            </dt>
            <dd>{ejemplo}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ---------- Paleta (lee los valores reales de globals.css) ---------- */

const TOKENS = [
  "background",
  "surface",
  "surface-elevated",
  "surface-muted",
  "border",
  "border-strong",
  "text",
  "text-muted",
  "accent",
  "accent-hover",
  "accent-contrast",
  "accent-soft",
  "success",
  "success-soft",
  "warning",
  "warning-soft",
  "error",
  "error-soft",
  "info",
  "info-soft",
] as const;

const leerTokens = () => {
  const estilo = getComputedStyle(document.documentElement);
  return TOKENS.map((t) => estilo.getPropertyValue(`--color-${t}`).trim()).join("|");
};
const sinSuscripcion = () => () => {};

function Paleta() {
  const valores = useSyncExternalStore(sinSuscripcion, leerTokens, () => "").split("|");
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {TOKENS.map((t, i) => (
        <li key={t} className="overflow-hidden rounded-lg border border-border bg-surface-elevated">
          <div className="h-16 border-b border-border" style={{ backgroundColor: `var(--color-${t})` }} />
          <div className="p-3">
            <p className="text-sm font-medium">{t}</p>
            <p className="text-xs text-text-muted tabular-nums uppercase">{valores[i] || "…"}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Botones ---------- */

function Botones() {
  const icono = <PaperPlaneTiltIcon size={20} weight="light" aria-hidden />;
  const variantes = [
    ["primario", "Generar PDF", "bg-accent-hover"],
    ["secundario", "Corregir", "bg-surface"],
    ["peligro", "Anular cotización", "brightness-90"],
    ["fantasma", "Ver historial", "bg-accent-soft"],
  ] as const;
  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
              <th className="py-2 pr-4">Variante</th>
              <th className="py-2 pr-4">Normal</th>
              <th className="py-2 pr-4">Hover (simulado)</th>
              <th className="py-2 pr-4">Foco (simulado)</th>
              <th className="py-2 pr-4">Deshabilitado</th>
              <th className="py-2 pr-4">Cargando</th>
            </tr>
          </thead>
          <tbody>
            {variantes.map(([v, texto, hover]) => (
              <tr key={v} className="border-t border-border">
                <th scope="row" className="py-3 pr-4 font-medium">{v}</th>
                <td className="py-3 pr-4"><Boton variante={v} icono={icono}>{texto}</Boton></td>
                <td className="py-3 pr-4"><Boton variante={v} icono={icono} className={hover}>{texto}</Boton></td>
                <td className="py-3 pr-4"><Boton variante={v} icono={icono} className="outline-2 outline-offset-2 outline-accent">{texto}</Boton></td>
                <td className="py-3 pr-4"><Boton variante={v} icono={icono} disabled>{texto}</Boton></td>
                <td className="py-3 pr-4"><Boton variante={v} cargando textoCargando="Generando…">{texto}</Boton></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Boton tamano="icono" variante="secundario" aria-label="Más acciones">
          <DotsThreeVerticalIcon size={20} weight="light" aria-hidden />
        </Boton>
        <Boton tamano="icono" variante="fantasma" aria-label="Ver PDF">
          <EyeIcon size={20} weight="light" aria-hidden />
        </Boton>
        <span className="text-sm text-text-muted">Botones-icono de 44 × 44 px con aria-label.</span>
      </div>
      <div className="max-w-sm rounded-lg border border-dashed border-border-strong p-4">
        <p className="mb-3 text-sm text-text-muted">CTA móvil (lg · 52 px · ancho completo):</p>
        <Boton tamano="lg" anchoCompleto icono={<FilePdfIcon size={20} weight="light" aria-hidden />}>
          Generar PDF
        </Boton>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm text-text-muted">Micrófono:</span>
        <span className="flex items-center gap-2 text-sm"><BotonMicrofono soportado estado="inactivo" onIniciar={() => {}} onDetener={() => {}} /> inactivo</span>
        <span className="flex items-center gap-2 text-sm"><BotonMicrofono soportado estado="escuchando" onIniciar={() => {}} onDetener={() => {}} /> escuchando</span>
        <span className="flex items-center gap-2 text-sm"><BotonMicrofono soportado estado="error-permiso" onIniciar={() => {}} onDetener={() => {}} /> sin permiso</span>
        <span className="text-sm text-text-muted">No soportado: el botón no se muestra.</span>
      </div>
    </div>
  );
}

/* ---------- Iconos ---------- */

const ICONOS: Array<[string, typeof UserIcon]> = [
  ["Microphone", MicrophoneIcon],
  ["MicrophoneSlash", MicrophoneSlashIcon],
  ["FilePdf", FilePdfIcon],
  ["PaperPlaneTilt", PaperPlaneTiltIcon],
  ["ClockCounterClockwise", ClockCounterClockwiseIcon],
  ["MagnifyingGlass", MagnifyingGlassIcon],
  ["User", UserIcon],
  ["Prohibit", ProhibitIcon],
  ["ArrowsClockwise", ArrowsClockwiseIcon],
  ["Warning", WarningIcon],
  ["WarningCircle", WarningCircleIcon],
  ["SignOut", SignOutIcon],
  ["Plus", PlusIcon],
  ["Trash", TrashIcon],
  ["PencilSimple", PencilSimpleIcon],
  ["X", XIcon],
  ["Check", CheckIcon],
  ["CheckCircle", CheckCircleIcon],
  ["Info", InfoIcon],
  ["SpinnerGap", SpinnerGapIcon],
  ["HourglassMedium", HourglassMediumIcon],
  ["Eye", EyeIcon],
  ["EyeSlash", EyeSlashIcon],
  ["Lock", LockIcon],
  ["DotsThreeVertical", DotsThreeVerticalIcon],
  ["Funnel", FunnelIcon],
  ["Envelope", EnvelopeIcon],
  ["Phone", PhoneIcon],
  ["IdentificationCard", IdentificationCardIcon],
  ["FileText", FileTextIcon],
  ["CloudSlash", CloudSlashIcon],
  ["Copy", CopyIcon],
  ["CaretDown", CaretDownIcon],
  ["CaretLeft", CaretLeftIcon],
  ["CaretRight", CaretRightIcon],
  ["ArrowLeft", ArrowLeftIcon],
];

function Iconos() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-6 text-text">
        {[16, 20, 24].map((s) => (
          <span key={s} className="flex flex-col items-center gap-1 text-xs text-text-muted">
            <FilePdfIcon size={s} weight="light" aria-hidden className="text-text" />
            {s} px
          </span>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-2 xs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
        {ICONOS.map(([nombre, Icono]) => (
          <li key={nombre} className="flex items-center gap-3 rounded-md border border-border bg-surface-elevated px-3 py-2.5">
            <Icono size={20} weight="light" aria-hidden />
            <span className="truncate text-xs text-text-muted">{nombre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Logo y encabezado ---------- */

function LogoYEncabezado() {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta etiqueta="Variante encabezado">
          <Logo />
        </Tarjeta>
        <Tarjeta etiqueta="Variante login" className="flex flex-col">
          <div className="flex justify-center py-4">
            <Logo variante="login" />
          </div>
        </Tarjeta>
      </div>

      <div>
        <EtiquetaSeccion como="p" className="mb-3">Encabezado de la app (maqueta)</EtiquetaSeccion>
        <div className="overflow-hidden rounded-lg border border-border">
          <EncabezadoMaqueta />
          <div className="bg-background px-4 py-6 text-sm text-text-muted">Contenido de la pantalla…</div>
        </div>
      </div>

      <div>
        <EtiquetaSeccion como="p" className="mb-3">Pasos del flujo</EtiquetaSeccion>
        <ol className="flex gap-2" aria-label="Progreso">
          {["Datos", "Vista previa", "Envío"].map((paso, i) => (
            <li key={paso} className="flex-1">
              <div className={cx("h-1 rounded-sm", i <= 1 ? "bg-accent" : "bg-surface-muted")} />
              <span className={cx("mt-2 flex items-center gap-1 text-xs", i === 1 ? "font-semibold text-text" : "text-text-muted")} aria-current={i === 1 ? "step" : undefined}>
                {i < 1 && <CheckIcon size={16} weight="light" aria-hidden />}
                {paso}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <Divisor className="my-0" />
      <div className="flex flex-wrap gap-2">
        <Badge icono={<InfoIcon size={16} weight="light" aria-hidden />} tono="info">Precios sin IGV</Badge>
        <BadgeEstado estado="GENERANDO" />
      </div>
    </div>
  );
}

function EncabezadoMaqueta() {
  const enlace = "inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-150";
  return (
    <header className="flex h-14 items-center justify-between gap-2 border-b border-border bg-surface-elevated px-2 sm:px-4">
      <a href="#logo" className="rounded-md px-1">
        <Logo />
      </a>
      <nav aria-label="Principal (maqueta)" className="flex items-center gap-1">
        <a href="#logo" aria-current="page" className={cx(enlace, "text-accent underline decoration-2 underline-offset-[18px]")}>
          <PlusIcon size={20} weight="light" aria-hidden />
          <span className="hidden sm:inline">Nueva</span>
          <span className="sr-only sm:hidden">Nueva cotización</span>
        </a>
        <a href="#logo" className={cx(enlace, "text-text-muted hover:bg-surface hover:text-text")}>
          <ClockCounterClockwiseIcon size={20} weight="light" aria-hidden />
          <span className="hidden sm:inline">Historial</span>
          <span className="sr-only sm:hidden">Historial</span>
        </a>
        <button type="button" className={cx(enlace, "text-text-muted hover:bg-surface hover:text-text")} aria-label="Salir">
          <SignOutIcon size={20} weight="light" aria-hidden />
          <span className="hidden md:inline">Salir</span>
        </button>
      </nav>
    </header>
  );
}
