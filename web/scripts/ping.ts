// Prueba de punta a punta contra la Web App de Apps Script.
// Uso: npm run ping [-- --alterar | --repetir]
// Lee APPS_SCRIPT_URL y APPS_SCRIPT_HMAC_SECRETO de .env.local. Nunca los imprime.

import { enviarSobre, prepararSobre } from "../lib/cliente-apps-script.ts";
import type { Sobre } from "../lib/firma.ts";

const url = process.env.APPS_SCRIPT_URL ?? "";
const secreto = process.env.APPS_SCRIPT_HMAC_SECRETO ?? "";

if (!url || !secreto) {
  console.error("Faltan APPS_SCRIPT_URL o APPS_SCRIPT_HMAC_SECRETO en web/.env.local.");
  process.exit(1);
}

const args = new Set(process.argv.slice(2));
const alterar = args.has("--alterar");
const repetir = args.has("--repetir");

async function enviar(etiqueta: string, sobre: Sobre): Promise<boolean> {
  const inicio = performance.now();
  const respuesta = await enviarSobre(url, sobre);
  const ms = Math.round(performance.now() - inicio);
  console.log(`${etiqueta} (${ms} ms):`, JSON.stringify(respuesta, null, 2));
  return respuesta.ok;
}

const sobre = await prepararSobre(secreto, "ping", {});

if (alterar) {
  // Cambia el último carácter hex para invalidar la firma.
  const ultimo = sobre.firma.at(-1) === "0" ? "1" : "0";
  sobre.firma = sobre.firma.slice(0, -1) + ultimo;
  console.log("Enviando ping con firma alterada…");
}

const ok = await enviar(repetir ? "Primer envío" : "Respuesta", sobre);
if (repetir) await enviar("Segundo envío (mismo sobre)", sobre);

process.exitCode = ok || alterar ? 0 : 1;
