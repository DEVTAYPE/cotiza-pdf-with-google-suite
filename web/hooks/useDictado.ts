"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Tipos mínimos de Web Speech API (no vienen en lib.dom de TypeScript).
type ResultadoVoz = { isFinal: boolean; 0: { transcript: string } };
type EventoResultado = { resultIndex: number; results: ArrayLike<ResultadoVoz> };
type EventoError = { error: string };
type Reconocedor = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: EventoResultado) => void) | null;
  onerror: ((e: EventoError) => void) | null;
  onend: (() => void) | null;
};
type ConstructorReconocedor = new () => Reconocedor;

export type EstadoDictado = "inactivo" | "escuchando" | "error";
export type ErrorDictado = "permiso" | "sin-voz" | "red" | "otro";

function obtenerConstructor(): ConstructorReconocedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: ConstructorReconocedor;
    webkitSpeechRecognition?: ConstructorReconocedor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const suscribirNada = () => () => {};

/**
 * Dictado por voz en es-PE. Una frase por vez (continuous: false) con resultados parciales.
 * `alTerminar` recibe el texto final reconocido.
 */
export function useDictado(alTerminar: (texto: string) => void) {
  // Sin soporte en el servidor; en el cliente se detecta sin romper la hidratación.
  const soportado = useSyncExternalStore(
    suscribirNada,
    () => obtenerConstructor() !== null,
    () => false,
  );
  const [estado, setEstado] = useState<EstadoDictado>("inactivo");
  const [error, setError] = useState<ErrorDictado | null>(null);
  const [parcial, setParcial] = useState("");
  const reconocedor = useRef<Reconocedor | null>(null);
  const alTerminarRef = useRef(alTerminar);

  useEffect(() => {
    alTerminarRef.current = alTerminar;
  }, [alTerminar]);

  useEffect(() => () => reconocedor.current?.abort(), []);

  const iniciar = useCallback(() => {
    const Constructor = obtenerConstructor();
    if (!Constructor) return;
    reconocedor.current?.abort();

    const r = new Constructor();
    r.lang = "es-PE";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;

    let final = "";
    r.onresult = (e) => {
      let provisional = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) final += res[0].transcript;
        else provisional += res[0].transcript;
      }
      setParcial((final + provisional).trim());
    };
    r.onerror = (e) => {
      const tipo: ErrorDictado =
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "permiso"
          : e.error === "no-speech"
            ? "sin-voz"
            : e.error === "network"
              ? "red"
              : "otro";
      if (e.error === "aborted") return;
      setError(tipo);
      setEstado("error");
    };
    r.onend = () => {
      reconocedor.current = null;
      setParcial("");
      const texto = final.trim();
      if (texto) alTerminarRef.current(texto);
      setEstado((actual) => (actual === "error" ? "error" : "inactivo"));
    };

    reconocedor.current = r;
    setError(null);
    setParcial("");
    setEstado("escuchando");
    try {
      r.start();
    } catch {
      setError("otro");
      setEstado("error");
    }
  }, []);

  const detener = useCallback(() => {
    reconocedor.current?.stop();
  }, []);

  return { soportado, estado, error, parcial, iniciar, detener };
}

/** Agrega el texto dictado al valor actual (o lo reemplaza si está vacío). */
export function agregarDictado(valorActual: string, dictado: string): string {
  const actual = valorActual.trimEnd();
  return actual ? `${actual} ${dictado}` : dictado;
}
