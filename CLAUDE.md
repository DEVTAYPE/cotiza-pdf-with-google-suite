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
    DATOS.md             esquema de hojas y formatos
    casos-calculo.json   15 casos de cálculo (los leen las pruebas de gas y de web)
    referencias/         imágenes de referencia + ANALISIS.md
  web/                   Next.js 16 (App Router, Tailwind 4, Turbopack)
    AGENTS.md            convenciones de Next.js 16 — LEER antes de tocar web/
    .env.example         nombres de variables (sin valores)
    app/globals.css      tokens de diseño en @theme (ÚNICO archivo con hex)
    app/layout.tsx       IBM Plex Sans vía next/font, lang es-PE
    app/page.tsx         redirige a /cotizaciones/nueva
    app/login/           página de login + FormularioLogin (cliente)
    app/cotizaciones/layout.tsx   EncabezadoApp + ProveedorToast
    app/cotizaciones/page.tsx     historial: Historial (búsqueda con voz y 300 ms, filtros y página en la URL,
                         tarjetas < 768 / tabla, un DialogoConfirmacion para enviar/reenviar/anular),
                         AccionesCotizacion (según estado)
    app/cotizaciones/nueva/       page.tsx, FormularioCotizacion (fases editar → vista → enviada; carga,
                         borrador, totales, generar con idempotencia), SeccionCliente, SeccionItems,
                         VistaPrevia (iframe + enviar/corregir/descartar), CotizacionEnviada,
                         borrador.ts (localStorage con try/catch)
    app/api/login|logout|ping|config|catalogo|clientes/route.ts   Route Handlers (docs/API.md, "Rutas de Next.js")
    app/api/cotizaciones/route.ts (GET listar, POST generar) y [numero]/enviar|reenviar|anular/route.ts  (maxDuration 60)
    proxy.ts             exige la cookie cot_sesion salvo /login, /api/login y estáticos
    app/design-preview/  página de validación del sistema (404 en producción)
    components/Logo.tsx  wordmark + símbolo (variantes encabezado y login)
    components/EncabezadoApp.tsx  NavegacionApp.tsx (Nueva cotización · Historial, aria-current)  BotonCerrarSesion.tsx
    components/ui/       Boton, Campo, CampoDinero, CampoConVoz, CampoNumeroConVoz, BotonMicrofono,
                         useCampoVoz (micrófono + ayuda + aria-live), Selector, Autocompletar,
                         TablaItems, BloqueTotales, Badge, Tarjeta, Aviso, Toast, Dialogo, Skeleton,
                         EstadoVacio, EtiquetaSeccion, MenuAcciones; Boton exporta claseBoton() para enlaces
    hooks/useDictado.ts  dictado por voz (Web Speech API, es-PE)
    hooks/useRecurso.ts  carga una ruta GET propia (cargando / listo / error + reintentar, recargando, mutar)
    lib/firma.ts                 firmar(), armarSobre(), tipos del contrato
    lib/cliente-apps-script.ts   llamar(), prepararSobre(), enviarSobre() (opción tiempoMaximoMs)
    lib/formato.ts       formatearMoneda(), formatearFecha(), formatearFechaHora(), parsearMonto()
    lib/calculos.ts      calcularImporte(), calcularTotales() (copia de gas/src/Calculos.js)
    lib/validacion.ts    validarCliente/Items/Notas/TextoBusqueda/Generar/NumeroCotizacion/Listado/Confirmacion
                         (mismas reglas que gas)
    lib/historial.ts     leerFiltros()/armarConsulta() (URL), accionesDisponibles(), actualizarFila(),
                         leerPaginaHistorial() (forma de la respuesta), mensajeErrorAccion(), debeRecargar()
    lib/numeros.ts       interpretarNumeroDictado(), interpretarMontoDictado() (céntimos)
    lib/formulario.ts    estado del formulario, analizarFormulario() (errores, importes, totales,
                         pendientes, datos listos), normalizarFormulario() (borrador)
    lib/pedir.ts         pedirApi()/enviarJson(): fetch del navegador a /api/* (401 → /login; nunca lanza)
    lib/errores.ts       mensajeError() por código, debeCambiarClave(), nuevaClaveIdempotencia()
    lib/tipos.ts         tipos de las respuestas de /api/*
    lib/sesion.ts        crearToken(), verificarToken() (Web Crypto; cookie de 7 días)
    lib/clases.ts        cx()
    lib/servidor/        SOLO servidor (nunca desde un componente de cliente):
      entorno.ts         variable(): lee process.env y deja en el log qué falta ("server-only")
      apps-script.ts     llamarAppsScript(): puente firmado, espera máx. 60 s ("server-only")
      acceso.ts          sesionActiva(), opcionesCookie() ("server-only")
      api.ts             prepararPost() (Origin + JSON ≤ 100 KB), responderExito/Error() (puro)
      rutas.ts           tieneSesion(), responderDeAppsScript() ("server-only")
      contrasena.ts      crearHash(), verificarContrasena() con scrypt (node:crypto, puro)
    scripts/llamar.ts    CLI de desarrollo: llama cualquier acción firmada
    scripts/hash-password.ts  pide la contraseña oculta e imprime el hash scrypt
    test/                firma, formato, cliente, sesion, contrasena, api, calculos, validacion,
                         numeros, formulario, pedir, errores, historial
  gas/                   Apps Script (JavaScript V8, sin transpilar)
    .clasp.json (rootDir: src)  .claspignore  package.json
    src/appsscript.json  src/Main.js (acciones)  src/Firma.js  src/Respuesta.js
    src/Hojas.js         ESQUEMA, instalar(), leerTabla(), filasComoObjetos()
    src/Config.js        obtenerConfig() (caché 60 s), configPublica() (lista blanca)
    src/Catalogo.js  src/Clientes.js  src/Correlativo.js  src/Log.js
    src/Validacion.js  src/Calculos.js  src/Seguridad.js  src/Formato.js  src/Estados.js   (puros)
    src/Plantilla.js     marcadores, nombre del PDF, llenarDocumento()
    src/Cotizaciones.js  generar, enviar, reenviar, anular (candado + estados)
    src/Correo.js        armarCorreo() (puro) y envío con MailApp
    src/Historial.js     cotizaciones.listar: validarListar(), filtrarCotizaciones() (puras), caché de documentos
    src/Prueba.js        SOLO DESARROLLO: sembrarDatosPrueba() / borrarDatosPrueba() (COT-PRUEBA-NNNN)
    src/CrearPlantilla.js  crearPlantilla(): arma el Doc de DESIGN.md §7 y guarda su ID en Config
    test/*.test.js       firma, procesar, validacion, calculos, correlativo, seguridad, datos,
                         formato, plantilla, cotizaciones, estados, correo, historial, prueba
```

## Comandos
| Dónde | Comando | Qué hace |
|---|---|---|
| web/ | `npm run dev` | Servidor de desarrollo |
| web/ | `npm run lint` | ESLint |
| web/ | `npm run build` | Build de producción |
| web/ | `npm test` (= `node --test`) | Pruebas de `lib/` (Node ejecuta TS nativo) |
| web/ | `npm run llamar -- <accion> ['<json>' \| @archivo.json]` | Llama una acción real firmada. En PowerShell 5.1 usa `@archivo.json` (pierde las comillas del JSON) |
| web/ | `npm run hash-password` | Pide la contraseña (≥ 20 caracteres, oculta) e imprime el hash para `APP_PASSWORD_HASH`. Correrlo en una terminal propia, no con `!` |
| web/ | `npm run ping` | Atajo de `llamar ping`; `-- --alterar` (firma inválida), `-- --repetir` (mismo sobre 2 veces) |
| gas/ | `npm test` (= `node --test`) | Pruebas con dobles de Utilities/CacheService |
| gas/ | `npm run push` (= `clasp push`) | Sube `src/` al proyecto de Apps Script |
| gas/ | `clasp update-deployment <ID_DESPLIEGUE> -d "<desc>"` | Publica una versión nueva **sin cambiar la URL /exec** |

| editor GAS | `autorizar()` | Pide los permisos (Sheets, Docs, Drive, correo). Ejecutar tras cambiar `oauthScopes` |
| editor GAS | `crearPlantilla()` | Crea la plantilla del PDF y escribe `PLANTILLA_DOC_ID`; no duplica si ya existe |
| editor GAS | `sembrarDatosPrueba()` | **Solo desarrollo.** Escribe 25 cotizaciones `COT-PRUEBA-0001…0025` y 5 clientes `prueba-cliente-01…05` (OTRO, `PRUEBA-01…05`, correos `@example.com`). Reemplaza las de prueba que ya hubiera |
| editor GAS | `borrarDatosPrueba()` | **Solo desarrollo.** Borra únicamente las filas `COT-PRUEBA-NNNN` y los clientes `prueba-cliente-NN`. Ejecutarlo antes de usar la app en serio |

Después de cada `clasp push`, el despliegue web sigue en la versión anterior hasta que corres `clasp update-deployment`. Usa `clasp push --force` cuando cambia `appsscript.json` (si no, pregunta y se queda esperando).
Si el código nuevo usa un servicio de Google que todavía no está autorizado, la Web App responde HTML (el cliente lo ve como `ERROR_INTERNO`) hasta que el dueño ejecute una función en el editor y acepte los permisos.

## Despliegue de Apps Script
- ID del script: `1YTgHNDjy6QJCMmcmMK69Mqnt03ICuW_GhczAmIpeCjTuIHEk99djYUMa`
- ID del despliegue web (`<ID_DESPLIEGUE>`): el tramo entre `/s/` y `/exec` de `APPS_SCRIPT_URL` en `web/.env.local` (o `clasp deployments` en gas/: el que no es @HEAD). **No se escribe en el repo** (es público): con él cualquiera arma la URL `/exec`.
- Acceso: `executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`; la seguridad la da la firma HMAC.
- Secreto: propiedad del script `HMAC_SECRETO`.
- Permisos (`oauthScopes` en `appsscript.json`): `spreadsheets.currentonly` (solo la hoja vinculada), `documents` (editar la copia de la plantilla), `drive` (completo: la plantilla y la carpeta son del dueño, no del script; `drive.file` no las ve), `script.send_mail` (solo enviar, sin leer la bandeja).

## Reglas
- **Secretos** solo en `web/.env.local`, en las variables de Vercel y en las Propiedades del script. Nunca en el repo, en el cliente, en logs ni en resúmenes. No imprimas valores de `.env.local`.
- **Validación doble**: toda entrada se valida en Next.js y otra vez en Apps Script.
- **Sin dependencias nuevas**; si una es imprescindible, se justifica.
- **Texto visible en español (es-PE)**, profesional y cercano, frases cortas, sin tecnicismos.
- **Moneda** PEN, símbolo `S/`, 2 decimales. Montos en céntimos (enteros) en código y API.
- **Zona horaria** `America/Lima`.
- **web/lib/ es puro**: sin JSX, sin `enum`, imports relativos con extensión `.ts`, sin leer `process.env`. Así se prueba con `node --test` sin dependencias. `tsconfig` tiene `allowImportingTsExtensions` y `erasableSyntaxOnly`.
- **web/lib/servidor/** es la excepción: solo ahí se lee `process.env` (vía `entorno.ts`). Los módulos que tocan variables llevan `import "server-only"` (el build falla si un componente de cliente los importa; verificado). `api.ts` y `contrasena.ts` no lo llevan para poder probarlos con `node --test`.
- **`$` en `.env.local`**: Next.js los expande incluso entre comillas; en `APP_PASSWORD_HASH` cada `$` se escribe `\$` (en Vercel, tal cual).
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
**Fase 6: historial** (2026-12-05).
- Hecho: acción `cotizaciones.listar` (despliegue versión 11) con búsqueda sin tildes ni mayúsculas en número, cliente y documento; filtro por estado; 20 por página; la más reciente primero. Página `/cotizaciones` (tarjetas < 768, tabla desde 768, búsqueda con dictado y 300 ms, chips Todas/Generadas/Enviadas/Anuladas, paginación, vacíos y error) con Abrir PDF, Enviar, Reenviar y Anular según estado, y la fila se actualiza sin recargar. Rutas `GET /api/cotizaciones` y `POST /api/cotizaciones/[numero]/reenviar`. Encabezado con "Nueva cotización", "Historial" y "Cerrar sesión"; la pantalla de éxito enlaza "Ver historial". `sembrarDatosPrueba()` / `borrarDatosPrueba()` (solo desarrollo).
- Verificado en vivo (`next start` local contra Apps Script real, con los 25 datos de prueba sembrados): `q=COT-PRUEBA` → página 1 = 20 y página 2 = 5; "garcia" → las 5 de "José García Pérez"; número exacto → 1; `estado=ENVIADA` → solo ENVIADA; `estado=X`, `pagina=0`, `q` de 101 → 400 en ~5 ms sin llamar a Apps Script; reenviar sin `confirmar: true` → 400, con número de prueba → 400, Origin ajeno → 403, con `confirmar: true` sobre COT-2026-0004 → `reenvios` 0 → 1 (correo al cliente de prueba); anular una ENVIADA → 409 `ESTADO_INVALIDO`; `/cotizaciones` sin sesión → 307 a `/login`. Tiempos de `GET /api/cotizaciones`: 1,5–2,4 s.
- **No verificado en navegador** (sin herramienta de navegador en la sesión): 360 px sin desplazamiento (encabezado incluido), menú de acciones, diálogos, dictado en la búsqueda, botón Atrás con filtros y la llegada del correo reenviado. Anular desde el historial no se probó contra una GENERADA nueva (la ruta es la de la Fase 5, ya verificada).
- Pruebas: web 96, gas 162.
- Decisiones: parámetro `por_pagina` (snake_case, como el resto del contrato); los datos `COT-PRUEBA-NNNN` son de solo lectura (no cumplen el formato del número: sin acciones y el correlativo los ignora); `leerTabla` usa `getDataRange()` (una llamada); sin búsqueda no se lee Clientes y con búsqueda el mapa de documentos va 5 min a CacheService (lo borra `guardarCliente`); filtros y página con `router.push`, búsqueda con `router.replace`; valores inválidos en la URL de la página vuelven al valor por defecto (la API, en cambio, responde 400); sin chip "Con error" (la API acepta `ERROR`); enviar también pide confirmación en el historial; tras `ESTADO_INVALIDO`, `YA_ENVIADA` o sin respuesta de Google, la lista se recarga.
- **Datos de prueba:** ejecutar `borrarDatosPrueba()` antes de usar la app en serio. COT-2026-0004 quedó con 1 reenvío.
- Pendiente para fases siguientes: detalle de una cotización y catálogo en pantalla.

**Fase 5: crear una cotización de punta a punta** (2026-12-05).
- Hecho: pantalla `/cotizaciones/nueva` (`/` redirige ahí) con cliente (buscar, elegir, editar, crear y guardar), ítems del catálogo o libres, notas, dictado en todos los campos de texto y números, totales en vivo con `lib/calculos.ts` y borrador en localStorage; generar con vista previa (iframe de Drive), enviar con confirmación, corregir (anula y vuelve con los mismos datos) y descartar (anula y vacía), y pantalla de éxito. Rutas `GET /api/config`, `/api/catalogo`, `/api/clientes?q=`, `POST /api/clientes`, `/api/cotizaciones`, `/api/cotizaciones/[numero]/enviar|anular`.
- Verificado en vivo (build de producción local contra Apps Script real): 3 ítems (uno del catálogo con cantidad 2.5) → totales de la web = los de `generar` (14632 / 2634 / 17266); generar en ~11–12 s; la misma clave devuelve el mismo número; corregir deja la anterior en ANULADA y genera un número nuevo; dos "enviar" simultáneos → uno ENVIADA y otro `YA_ENVIADA` (un solo correo); anular una ENVIADA → `ESTADO_INVALIDO`; número mal formado → 400 sin llamar a Apps Script.
- **No verificado en navegador** (sin herramienta de navegador en la sesión): ancho de 360 px sin desplazamiento, dictado real, iframe de la vista previa, consola sin errores y la llegada del correo. Revisarlo a mano.
- Pruebas: web 80, gas 144. Los 15 casos de `docs/casos-calculo.json` pasan en las dos.
- Decisiones: los ítems del formulario son tarjetas en todos los anchos (la tabla no deja sitio a los micrófonos); los errores se muestran al salir del campo y el botón Generar explica qué falta; el formulario se bloquea mientras se genera; la clave de idempotencia se conserva si no hubo respuesta de Google y cambia si respondió con error o si cambian los datos (ver docs/API.md); `lib/cliente-apps-script.ts` marca los fallos de transporte con `falla` y las rutas los devuelven como `TIEMPO_AGOTADO` (504) o `SIN_RESPUESTA` (502); `generar` espera 55 s a Apps Script y la ruta tiene `maxDuration = 60`; corregir y descartar piden confirmación porque anulan el número; si se recarga la página en la vista previa, la cotización queda GENERADA en la hoja (se verá en el historial).
- Datos de prueba nuevos: COT-2026-0003 (ANULADA) y COT-2026-0004 (ENVIADA), del cliente "Cliente de Prueba Fase Tres". Bórralos junto con los de la Fase 3 antes de usar la app en serio.
- Pendiente para fases siguientes: historial y reenvío (hechos en la Fase 6) y catálogo en pantalla.

**Fase 4: acceso, puente y deploy** (2026-12-05).
- **URL de producción: https://cotiza-pdf-with-google-suite.vercel.app** (repo público `DEVTAYPE/cotiza-pdf-with-google-suite`).
- Hecho: login con contraseña (scrypt) y cookie firmada de 7 días; `proxy.ts`; `/api/login`, `/api/logout`, `/api/ping`; portada provisional; cabeceras de seguridad (CSP con `frame-ancestors 'none'` y `frame-src https://drive.google.com`) en `next.config.ts`.
- Verificado en local (`next start` con el `.env.local` real) y en Vercel: sin sesión `/` → `/login` y `/api/ping` → 401; contraseña errónea → 401 genérico tras ≥ 800 ms; con sesión → "Sesión iniciada" y ping real con hora de Lima (~1,5 s desde Vercel); logout → `Max-Age=0` y `Secure`; Origin ajeno → 403; cabeceras también en 307 y 401; ni `.next/static` ni el JS servido contienen nombres o valores de secretos; en Vercel el 6.º login en un minuto → 429.
- Variables del servidor (sin valores; en Vercel → Settings → Environment Variables, marcadas Sensitive): `APPS_SCRIPT_URL`, `APPS_SCRIPT_HMAC_SECRETO`, `APP_PASSWORD_HASH` (en Vercel tal cual, sin `\`), `SESSION_SECRETO` (≥ 32 caracteres). Cambiar una variable exige redesplegar (Deployments → Redeploy). Cambiar `SESSION_SECRETO` cierra todas las sesiones.
- Firewall de Vercel (Security → Firewall → regla de rate limit): `Request Path = /api/login` y `Method = POST`; ventana fija de 60 s; 5 peticiones por IP; acción 429. La UI muestra "Demasiados intentos. Espera un minuto.".
- **Cómo desplegar:** `git push` a `main` → Vercel compila y publica solo (Root Directory `web`, preset Next.js). Un push a otra rama genera una vista previa. Antes de subir: `npm run lint`, `npm test` y `npm run build` en web/.
- Dependencia nueva: `server-only` (marca de Next.js para que importar `lib/servidor/` desde el cliente rompa el build). Pruebas web: 24.
- Decisiones: la sesión es un token sin estado (logout borra la cookie del navegador; el token vence a los 7 días); el CSRF se frena con Origin = Host, `Content-Type: application/json` y `SameSite=Strict`; el límite de intentos lo pone el firewall de Vercel (no hay estado en el servidor).
- Pendiente para fases siguientes: formulario de cotización (hecho en la Fase 5), historial y catálogo en pantalla.

**Fase 3: PDF y envío por correo** (2026-11-30).
- Hecho: `cotizacion.generar`, `.enviar`, `.reenviar` y `.anular` (despliegue versión 8); plantilla creada con `crearPlantilla()` y su ID ya en Config; `oauthScopes` explícitos y `autorizar()`.
- Verificado en vivo: PDF con 3 ítems y totales iguales a `calcularTotales`, sin marcadores visibles; copia de Docs en la papelera; Cotizaciones e Items correctos; la misma idempotencia devuelve el mismo número; enviar → ENVIADA, otra vez → `YA_ENVIADA`; reenviar sin `confirmar: true` → `DATOS_INVALIDOS`, con él → `reenvios` = 1; anular una ENVIADA → `ESTADO_INVALIDO`; anular una GENERADA → ANULADA.
- Pruebas: gas 144, web 12.
- Decisiones: `replaceText` inserta el valor literal (verificado: `$1` y `\` salen tal cual), así que solo se escapa el patrón; las notas van en una línea (`limpiarTexto`); una idempotencia repetida devuelve la fila tal cual (si está en ERROR → `ERROR_INTERNO`, y la web debe usar otra); el correo se envía dentro del candado y toma fecha, total y nota de IGV de la fila guardada; los PDF son privados del dueño (la vista previa solo funciona con su sesión).
- Datos de prueba en la hoja: COT-2026-0001 (ENVIADA, 1 reenvío) y COT-2026-0002 (ANULADA), cliente "Cliente de Prueba Fase Tres". Bórralos antes de usar la app en serio (el correlativo sigue desde el mayor número que quede).
- Pendiente para fases siguientes: login y pantallas (Fase 4+); la ruta de Next.js que genera debe pasar `tiempoMaximoMs` ≥ 30 s; el cálculo en `web/lib/` (Fase 5) debe pasar `docs/casos-calculo.json`; `cotizaciones.listar`.

**Fase 2: datos y reglas de negocio** (2026-11-30).
- Hecho: 6 hojas con `instalar()` (idempotente, ejecutada por el dueño); Config, Catalogo, Clientes, Validacion, Calculos, Correlativo, Seguridad y Log en `gas/src/`; acciones `config.obtener`, `catalogo.listar`, `clientes.buscar` y `clientes.guardar` desplegadas (versión 3); `scripts/llamar.ts` en web.
- Verificado en vivo: catálogo solo con activos y en céntimos; DNI de 7 dígitos → `DATOS_INVALIDOS` con `campos.num_doc`; `=HYPERLINK(...)` guardado como texto; `config.obtener` sin IDs; guardar el mismo documento actualiza sin duplicar.
- Pruebas: gas 82, web 10.
- Decisiones: API en snake_case; importe calculado en milésimas enteras (0.145 × 100 = 15); tope de S/ 10,000,000,000.00 por línea; `siguienteNumero(anio, alReservar)` ejecuta `alReservar` dentro del candado (la Fase 5 escribe ahí la fila GENERANDO); la hoja Log solo recibe `ERROR` y `WARN` de peticiones con firma válida.
- Pendiente para fases siguientes: plantilla de Docs y `PLANTILLA_DOC_ID` real; acciones de cotización (Fase 5), que usarán `validarItems`, `calcularTotales` y `siguienteNumero`. El cálculo en `web/lib/` (Fase 5) debe pasar los mismos `docs/casos-calculo.json`.

**Fase 1: dirección visual y sistema de diseño** (2026-11-30).
- Hecho: `DESIGN.md` + `docs/referencias/ANALISIS.md`; tokens y fuente en `globals.css`/`layout.tsx`; 17 componentes UI, Logo, `useDictado`, `lib/formato.ts`; `/design-preview` con todos los estados y maqueta A4.
- Dependencia nueva: `@phosphor-icons/react` (iconos). Pruebas web: 10.
- Pendiente para fases siguientes: login (Fase 4), formulario de cotización, vista previa e historial reales (Fases 4–6), cálculo oficial de totales en `lib/` (Fase 2; `TablaItems` hoy calcula el importe solo para mostrar).

**Fase 0: cimientos y ping firmado.**
- Funciona (verificado 2026-11-30): estructura del monorepo, contrato en `docs/API.md`, firma HMAC en ambos lados, acción `ping` desplegada (versión 2 del despliegue `AKfycbz-sS0L…`), pruebas en web (5) y gas (13).
- Ping real: `ok:true` con hora de Lima en ~1,5–1,9 s; `--alterar` → `FIRMA_INVALIDA`; `--repetir` → `PETICION_REPETIDA`.
- Configurado fuera del repo: `HMAC_SECRETO` en Propiedades del script y `web/.env.local`. Las variables de Vercel se cargaron en la Fase 4.
- Siguiente (Fase 1+): login con contraseña (`proxy.ts`), pantallas, hojas de cálculo (Fase 2), PDF, correo.
- Nota: existe otro despliegue `AKfycbyDU0X…` @HEAD (el de prueba que crea Apps Script por defecto); no se usa.
