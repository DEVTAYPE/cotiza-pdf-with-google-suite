import { MicrophoneIcon, MicrophoneSlashIcon } from "@phosphor-icons/react/ssr";
import { cx } from "@/lib/clases";

export type EstadoMicrofono = "inactivo" | "escuchando" | "error-permiso";

export type BotonMicrofonoProps = {
  estado: EstadoMicrofono;
  onIniciar: () => void;
  onDetener: () => void;
  /** Si el navegador no soporta dictado, el botón no se muestra. */
  soportado: boolean;
  /** Nombre del campo, para el aria-label ("Dictar descripción"). */
  campo?: string;
  disabled?: boolean;
  className?: string;
};

export function BotonMicrofono({ estado, onIniciar, onDetener, soportado, campo, disabled, className }: BotonMicrofonoProps) {
  if (!soportado) return null;
  const escuchando = estado === "escuchando";
  const sufijo = campo ? ` ${campo}` : "";

  return (
    <button
      type="button"
      onClick={escuchando ? onDetener : onIniciar}
      disabled={disabled}
      aria-pressed={escuchando}
      aria-label={escuchando ? `Detener dictado${sufijo}` : `Dictar${sufijo}`}
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border",
        "transition-[background-color,color,border-color] duration-150 ease-out",
        "disabled:cursor-not-allowed disabled:opacity-50",
        escuchando && "border-accent bg-accent text-accent-contrast motion-safe:animate-escuchando",
        estado === "inactivo" && "border-transparent bg-transparent text-text-muted hover:bg-accent-soft hover:text-accent",
        estado === "error-permiso" && "border-transparent bg-error-soft text-error",
        className,
      )}
    >
      {estado === "error-permiso" ? (
        <MicrophoneSlashIcon size={20} weight="light" aria-hidden />
      ) : (
        <MicrophoneIcon size={20} weight="light" aria-hidden />
      )}
    </button>
  );
}
