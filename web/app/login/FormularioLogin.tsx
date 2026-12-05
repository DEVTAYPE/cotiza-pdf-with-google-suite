"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { EyeIcon, EyeSlashIcon, LockIcon } from "@phosphor-icons/react/ssr";
import { Aviso } from "@/components/ui/Aviso";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";

const LARGO_MAXIMO = 200;

type AvisoLogin = { tono: "advertencia" | "error"; texto: string };

export function FormularioLogin() {
  const [contrasena, setContrasena] = useState("");
  const [visible, setVisible] = useState(false);
  const [errorCampo, setErrorCampo] = useState<string>();
  const [aviso, setAviso] = useState<AvisoLogin>();
  const [enviando, setEnviando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  function enfocarCampo() {
    campo.current?.focus();
    campo.current?.select();
  }

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    setErrorCampo(undefined);
    setAviso(undefined);

    if (contrasena.length === 0) {
      setErrorCampo("Escribe tu contraseña.");
      enfocarCampo();
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contrasena }),
        cache: "no-store",
      });
      if (respuesta.ok) {
        // Recarga completa: proxy.ts ya ve la cookie nueva.
        window.location.replace("/");
        return;
      }
      if (respuesta.status === 429) {
        setAviso({ tono: "advertencia", texto: "Demasiados intentos. Espera un minuto." });
      } else if (respuesta.status === 401 || respuesta.status === 400) {
        setErrorCampo("Contraseña incorrecta. Intenta de nuevo.");
        enfocarCampo();
      } else {
        setAviso({ tono: "error", texto: "No pudimos iniciar sesión. Inténtalo de nuevo en unos minutos." });
      }
    } catch {
      setAviso({ tono: "error", texto: "No pudimos conectar. Revisa tu internet e inténtalo de nuevo." });
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={entrar} noValidate className="flex flex-col gap-4">
      <Campo
        ref={campo}
        etiqueta="Contraseña"
        tipo={visible ? "text" : "password"}
        name="contrasena"
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoFocus
        maxLength={LARGO_MAXIMO}
        value={contrasena}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setContrasena(e.target.value)}
        error={errorCampo}
        sufijo={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label="Mostrar contraseña"
            aria-pressed={visible}
            className="flex size-11 items-center justify-center rounded-md text-text-muted transition-colors duration-150 ease-out hover:bg-accent-soft hover:text-accent"
          >
            {visible ? <EyeSlashIcon size={20} weight="light" aria-hidden /> : <EyeIcon size={20} weight="light" aria-hidden />}
          </button>
        }
      />

      {aviso && <Aviso tono={aviso.tono}>{aviso.texto}</Aviso>}

      <Boton
        type="submit"
        tamano="lg"
        anchoCompleto
        icono={<LockIcon size={20} weight="light" aria-hidden />}
        cargando={enviando}
        textoCargando="Entrando…"
      >
        Entrar
      </Boton>
    </form>
  );
}
