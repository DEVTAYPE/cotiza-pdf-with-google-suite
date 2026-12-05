// Genera el hash de la contraseña del dueño para APP_PASSWORD_HASH.
// Uso: npm run hash-password   (en una terminal propia; la contraseña no se ve al escribir)
// Imprime en stdout solo el hash. La contraseña nunca se guarda ni se registra.

import {
  crearHash,
  LARGO_MAXIMO_CONTRASENA,
  LARGO_MINIMO_CONTRASENA,
} from "../lib/servidor/contrasena.ts";

const entrada = process.stdin;

/** Lee una línea sin mostrarla en pantalla. Los mensajes van a stderr para que stdout tenga solo el hash. */
function leerOculto(pregunta: string): Promise<string> {
  process.stderr.write(pregunta);

  if (!entrada.isTTY) {
    // Entrada por tubería: se toma la primera línea.
    return new Promise((resolve) => {
      let texto = "";
      entrada.setEncoding("utf8");
      entrada.on("data", (trozo: string) => (texto += trozo));
      entrada.on("end", () => {
        process.stderr.write("\n");
        resolve(texto.split(/\r?\n/)[0] ?? "");
      });
    });
  }

  return new Promise((resolve) => {
    let texto = "";
    const terminar = () => {
      entrada.off("data", alRecibir);
      entrada.setRawMode(false);
      entrada.pause();
      process.stderr.write("\n");
    };
    const alRecibir = (trozo: string) => {
      for (const c of trozo) {
        if (c === "\r" || c === "\n") {
          terminar();
          resolve(texto);
          return;
        }
        if (c === "\u0003") {
          // Ctrl+C
          terminar();
          process.exit(130);
        }
        if (c === "\u007f" || c === "\b") {
          texto = Array.from(texto).slice(0, -1).join("");
          continue;
        }
        if (c >= " ") texto += c;
      }
    };
    entrada.setEncoding("utf8");
    entrada.setRawMode(true);
    entrada.resume();
    entrada.on("data", alRecibir);
  });
}

const contrasena = await leerOculto(`Escribe la contraseña (de ${LARGO_MINIMO_CONTRASENA} a ${LARGO_MAXIMO_CONTRASENA} caracteres): `);

if (contrasena.length < LARGO_MINIMO_CONTRASENA) {
  console.error(`Debe tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres. No se generó nada.`);
  process.exit(1);
}
if (contrasena.length > LARGO_MAXIMO_CONTRASENA) {
  console.error(`Debe tener como máximo ${LARGO_MAXIMO_CONTRASENA} caracteres. No se generó nada.`);
  process.exit(1);
}

if (entrada.isTTY) {
  const repetida = await leerOculto("Repítela: ");
  if (repetida !== contrasena) {
    console.error("Las contraseñas no coinciden. No se generó nada.");
    process.exit(1);
  }
}

const hash = await crearHash(contrasena);
process.stdout.write(`${hash}\n`);
process.stderr.write(
  [
    "",
    "Vercel: pega el hash de arriba tal cual en APP_PASSWORD_HASH.",
    "web/.env.local: Next.js expande los \"$\", así que ahí va con cada \"$\" escrito como \"\\$\":",
    `APP_PASSWORD_HASH=${hash.replace(/\$/g, "\\$")}`,
    "",
  ].join("\n"),
);
