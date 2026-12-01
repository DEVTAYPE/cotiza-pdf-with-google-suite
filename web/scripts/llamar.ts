// CLI de desarrollo: llama cualquier acción de la Web App de Apps Script con un sobre firmado.
// Uso:
//   npm run llamar -- <accion> ['<json de datos>' | @archivo.json] [--alterar] [--repetir]
//   npm run ping   [-- --alterar | --repetir]          (atajo de: llamar ping)
// En PowerShell 5.1 las comillas dentro del JSON se pierden: usa @archivo.json.
// Lee APPS_SCRIPT_URL y APPS_SCRIPT_HMAC_SECRETO de .env.local. Nunca los imprime.

import { readFileSync } from "node:fs";
import { enviarSobre, prepararSobre } from "../lib/cliente-apps-script.ts";
import type { Datos, Sobre } from "../lib/firma.ts";

const url = process.env.APPS_SCRIPT_URL ?? "";
const secreto = process.env.APPS_SCRIPT_HMAC_SECRETO ?? "";

if (!url || !secreto) {
  console.error("Faltan APPS_SCRIPT_URL o APPS_SCRIPT_HMAC_SECRETO en web/.env.local.");
  process.exit(1);
}

const banderas = new Set(process.argv.slice(2).filter((a) => a.startsWith("--")));
const [accion, textoDatos] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const alterar = banderas.has("--alterar");
const repetir = banderas.has("--repetir");

if (!accion) {
  console.error("Uso: npm run llamar -- <accion> ['<json de datos>' | @archivo.json] [--alterar] [--repetir]");
  process.exit(1);
}

function leerDatos(texto: string | undefined): Datos {
  if (!texto) return {};
  const json = texto.startsWith("@") ? readFileSync(texto.slice(1), "utf8") : texto;
  let valor: unknown;
  try {
    valor = JSON.parse(json);
  } catch {
    console.error("Los datos no son JSON válido. En PowerShell, guarda el JSON en un archivo y pásalo como @archivo.json.");
    process.exit(1);
  }
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    console.error("Los datos deben ser un objeto JSON, por ejemplo {\"texto\":\"ana\"}.");
    process.exit(1);
  }
  return valor as Datos;
}

// Generar el PDF o enviar el correo puede tardar más que los 10 s por defecto.
const tiempoMaximoMs = accion.startsWith("cotizacion.") ? 90_000 : undefined;

async function enviar(etiqueta: string, sobre: Sobre): Promise<boolean> {
  const inicio = performance.now();
  const respuesta = await enviarSobre(url, sobre, { tiempoMaximoMs });
  const ms = Math.round(performance.now() - inicio);
  console.log(`${etiqueta} (${ms} ms):`, JSON.stringify(respuesta, null, 2));
  return respuesta.ok;
}

const sobre = await prepararSobre(secreto, accion, leerDatos(textoDatos));

if (alterar) {
  // Cambia el último carácter hex para invalidar la firma.
  const ultimo = sobre.firma.at(-1) === "0" ? "1" : "0";
  sobre.firma = sobre.firma.slice(0, -1) + ultimo;
  console.log(`Enviando ${accion} con firma alterada…`);
}

const ok = await enviar(repetir ? "Primer envío" : "Respuesta", sobre);
if (repetir) await enviar("Segundo envío (mismo sobre)", sobre);

process.exitCode = ok || alterar ? 0 : 1;
