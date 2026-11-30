# Cotizador PDF

## Propósito
Cotizador personal para una sola persona (el dueño), en español de Perú.
Arma cotizaciones en soles (S/, IGV 18 % configurable) con correlativo COT-AAAA-NNNN, que se reinicia cada año.
Genera el PDF desde una plantilla de Google Docs, lo guarda en Drive y lo envía por Gmail.

## Arquitectura
```
Navegador ──(contraseña, voz, UI)──▶ Next.js 16 en Vercel (web/)
                                      │ Route Handlers (solo servidor)
                                      │ POST firmado HMAC-SHA256 (docs/API.md)
                                      ▼
                              Apps Script Web App (gas/) — corre como el dueño
                                      ├─ Google Sheets (datos, docs/DATOS.md)
                                      ├─ Google Docs (plantilla) → PDF en Drive
                                      └─ Gmail (envío)
```
- El navegador **nunca** habla con Apps Script. La URL `/exec` y el secreto viven solo en el servidor.
- Apps Script valida: firma → ventana de 5 min → nonce (CacheService, 600 s) → acción → datos.
- Respuesta siempre HTTP 200 con `{ ok, datos }` o `{ ok:false, error:{ codigo, mensaje, campos? } }`.

## Estructura
```
cotizador-pdf/
  CLAUDE.md  README.md  DESIGN.md (fuente de verdad visual)  .gitignore
  docs/
    API.md               contrato completo (fuente de verdad)
    DATOS.md             esquema de hojas (Fase 2)
    casos-calculo.json   casos de cálculo (se llena en Fase 2)
    referencias/         imágenes de referencia + ANALISIS.md
  web/                   Next.js 16 (App Router, Tailwind 4, Turbopack)
    AGENTS.md            convenciones de Next.js 16 — LEER antes de tocar web/
    .env.example         nombres de variables (sin valores)
    app/globals.css      tokens de diseño en @theme (ÚNICO archivo con hex)
    app/layout.tsx       IBM Plex Sans vía next/font, lang es-PE
    app/design-preview/  página de validación del sistema (404 en producción)
    components/Logo.tsx  wordmark + símbolo (variantes encabezado y login)
    components/ui/       Boton, Campo, CampoDinero, CampoConVoz, BotonMicrofono, Selector,
                         Autocompletar, TablaItems, BloqueTotales, Badge, Tarjeta, Aviso,
                         Toast, Dialogo, Skeleton, EstadoVacio, EtiquetaSeccion
    hooks/useDictado.ts  dictado por voz (Web Speech API, es-PE)
    lib/firma.ts                 firmar(), armarSobre(), tipos del contrato
    lib/cliente-apps-script.ts   llamar(), prepararSobre(), enviarSobre()
    lib/formato.ts       formatearMoneda(), formatearFecha(), parsearMonto()
    lib/clases.ts        cx()
    scripts/ping.ts      CLI de prueba de punta a punta
    test/firma.test.ts  test/formato.test.ts
  gas/                   Apps Script (JavaScript V8, sin transpilar)
    .clasp.json (rootDir: src)  .claspignore  package.json
    src/appsscript.json  src/Main.js  src/Firma.js  src/Respuesta.js
    test/firma.test.js   test/procesar.test.js
```

## Comandos
| Dónde | Comando | Qué hace |
|---|---|---|
| web/ | `npm run dev` | Servidor de desarrollo |
| web/ | `npm run lint` | ESLint |
| web/ | `npm run build` | Build de producción |
| web/ | `npm test` (= `node --test`) | Pruebas de `lib/` (Node ejecuta TS nativo) |
| web/ | `npm run ping` | Ping firmado real; `-- --alterar` (firma inválida), `-- --repetir` (mismo sobre 2 veces) |
| gas/ | `npm test` (= `node --test`) | Pruebas con dobles de Utilities/CacheService |
| gas/ | `npm run push` (= `clasp push`) | Sube `src/` al proyecto de Apps Script |
| gas/ | `clasp update-deployment <ID_DESPLIEGUE> -d "<desc>"` | Publica una versión nueva **sin cambiar la URL /exec** |

Después de cada `clasp push`, el despliegue web sigue en la versión anterior hasta que corres `clasp update-deployment`.

## Despliegue de Apps Script
- ID del script: `1YTgHNDjy6QJCMmcmMK69Mqnt03ICuW_GhczAmIpeCjTuIHEk99djYUMa`
- ID del despliegue web (el que usa `APPS_SCRIPT_URL`): `<ID_DESPLIEGUE>`
- Acceso: `executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`; la seguridad la da la firma HMAC.
- Secreto: propiedad del script `HMAC_SECRETO`.

## Reglas
- **Secretos** solo en `web/.env.local`, en las variables de Vercel y en las Propiedades del script. Nunca en el repo, en el cliente, en logs ni en resúmenes. No imprimas valores de `.env.local`.
- **Validación doble**: toda entrada se valida en Next.js y otra vez en Apps Script.
- **Sin dependencias nuevas**; si una es imprescindible, se justifica.
- **Texto visible en español (es-PE)**, profesional y cercano, frases cortas, sin tecnicismos.
- **Moneda** PEN, símbolo `S/`, 2 decimales. Montos en céntimos (enteros) en código y API.
- **Zona horaria** `America/Lima`.
- **web/lib/ es puro**: sin JSX, sin `enum`, imports relativos con extensión `.ts`, sin leer `process.env`. Así se prueba con `node --test` sin dependencias. `tsconfig` tiene `allowImportingTsExtensions` y `erasableSyntaxOnly`.
- **Next.js 16**: lee `web/AGENTS.md` y las guías en `web/node_modules/next/dist/docs/` antes de escribir código. Se usa `proxy.ts`, no `middleware.ts`. Cache Components está desactivado (app privada y 100 % dinámica).
- **gas/**: JavaScript simple (clasp 3 no transpila TS). Todos los archivos comparten el ámbito global. Cada archivo con funciones puras termina con `if (typeof module !== 'undefined') module.exports = { ... };`. Las pruebas sustituyen `Utilities`, `CacheService`, etc. con dobles.
- **Errores**: nunca devolver trazas al cliente; el detalle va a `console.error` (Stackdriver), sin datos personales.

## Diseño
- **`DESIGN.md` es la fuente de verdad visual.** TODA pantalla futura, el correo HTML y la plantilla de Google Docs del PDF deben respetarlo. Si algo no está ahí, se agrega primero a DESIGN.md.
- Usa los componentes de `web/components/ui/` antes de crear estilos nuevos. Valida en `http://localhost:3000/design-preview` (`npm run dev`).
- Colores solo con tokens (`bg-accent`, `text-text-muted`…): la paleta de Tailwind está desactivada y no se permiten hex fuera de `app/globals.css` (excepciones: correo y guía de Docs, documentadas en DESIGN.md).
- Iconos: `@phosphor-icons/react/ssr`, nombres `XxxIcon`, `weight="light"`, 16/20/24 px. Sin emojis.
- Nunca usar "factura", "boleta", "comprobante" ni "garantizado"; mostrar siempre si los precios incluyen IGV.

## Estado actual
**Fase 1: dirección visual y sistema de diseño** (2026-11-30).
- Hecho: `DESIGN.md` + `docs/referencias/ANALISIS.md`; tokens y fuente en `globals.css`/`layout.tsx`; 17 componentes UI, Logo, `useDictado`, `lib/formato.ts`; `/design-preview` con todos los estados y maqueta A4.
- Dependencia nueva: `@phosphor-icons/react` (iconos). Pruebas web: 10.
- Pendiente para fases siguientes: login (Fase 4), formulario de cotización, vista previa e historial reales (Fases 4–6), cálculo oficial de totales en `lib/` (Fase 2; `TablaItems` hoy calcula el importe solo para mostrar).

**Fase 0: cimientos y ping firmado.**
- Funciona (verificado 2026-11-30): estructura del monorepo, contrato en `docs/API.md`, firma HMAC en ambos lados, acción `ping` desplegada (versión 2 del despliegue `AKfycbz-sS0L…`), pruebas en web (5) y gas (13).
- Ping real: `ok:true` con hora de Lima en ~1,5–1,9 s; `--alterar` → `FIRMA_INVALIDA`; `--repetir` → `PETICION_REPETIDA`.
- Configurado fuera del repo: `HMAC_SECRETO` en Propiedades del script y `web/.env.local`. Falta cargar las variables en Vercel cuando se despliegue web/.
- Siguiente (Fase 1+): login con contraseña (`proxy.ts`), pantallas, hojas de cálculo (Fase 2), PDF, correo.
- Nota: existe otro despliegue `AKfycbyDU0X…` @HEAD (el de prueba que crea Apps Script por defecto); no se usa.
