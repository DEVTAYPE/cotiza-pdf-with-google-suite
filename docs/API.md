# Contrato de API: Next.js ↔ Apps Script

Solo los Route Handlers de Next.js (servidor) hablan con Apps Script. El navegador nunca llama a la URL `/exec`.

## Petición

`POST <URL /exec>` con cuerpo JSON:

```json
{ "payload": "<string JSON>", "firma": "<hex>" }
```

- `payload` = `JSON.stringify({ accion, datos, ts, nonce })`
  - `accion`: string. Ver [Acciones](#acciones).
  - `datos`: objeto (puede ser `{}`).
  - `ts`: milisegundos desde epoch al momento de firmar.
  - `nonce`: UUID v4.
- `firma` = `HMAC-SHA256(HMAC_SECRETO, payload)` en hex minúscula (64 caracteres).
  Se firma **el string exacto** de `payload`, no un objeto re-serializado.

Implementación: `web/lib/firma.ts` y `web/lib/cliente-apps-script.ts` (Next.js), `gas/src/Firma.js` y `gas/src/Main.js` (Apps Script).

## Validación en Apps Script (en este orden)

| # | Verificación | Si falla |
|---|---|---|
| 1 | El cuerpo es `{payload: string, firma: hex64}` y la firma coincide (comparación de tiempo constante) | `FIRMA_INVALIDA` |
| – | El `payload` firmado es un objeto JSON | `DATOS_INVALIDOS` (`campos.payload`) |
| 2 | `ts` es número y `|ahora − ts| ≤ 300000 ms` | `PETICION_VENCIDA` |
| 3 | `nonce` es UUID v4 y no se usó (CacheService del script, 600 s) | `PETICION_REPETIDA` |
| 4 | `accion` está registrada | `ACCION_DESCONOCIDA` |
| 5 | `datos` es un objeto, y luego la validación propia de cada acción | `DATOS_INVALIDOS` |

Si falta la propiedad del script `HMAC_SECRETO`, la respuesta es `ERROR_INTERNO` y se registra en los logs.
El nonce se marca como usado en el paso 3, antes de ejecutar la acción. Reintentar un sobre ya enviado siempre da `PETICION_REPETIDA`: para reintentar, se arma un sobre nuevo.

## Respuesta

Siempre HTTP 200 con JSON.

Éxito:

```json
{ "ok": true, "datos": { } }
```

Error:

```json
{
  "ok": false,
  "error": {
    "codigo": "<CODIGO>",
    "mensaje": "<texto en español para el usuario>",
    "campos": { "<campo>": "<motivo>" }
  }
}
```

`campos` solo aparece con `DATOS_INVALIDOS`. Nunca se devuelven trazas de error.

### Códigos

| Código | Cuándo |
|---|---|
| `FIRMA_INVALIDA` | Cuerpo mal formado o firma que no coincide |
| `PETICION_VENCIDA` | `ts` fuera de la ventana de ±5 min |
| `PETICION_REPETIDA` | `nonce` ya usado o inválido |
| `ACCION_DESCONOCIDA` | Acción no registrada (también un GET a `/exec`) |
| `DATOS_INVALIDOS` | Datos que no cumplen las reglas de la acción |
| `NO_ENCONTRADO` | El recurso pedido no existe |
| `YA_ENVIADA` | La cotización ya se envió |
| `ESTADO_INVALIDO` | La operación no aplica al estado actual |
| `CUOTA_AGOTADA` | Se agotó una cuota diaria de Google (p. ej. Gmail) |
| `ERROR_INTERNO` | Cualquier otro fallo; el detalle queda solo en los logs |

En Next.js, `web/lib/cliente-apps-script.ts` también devuelve `ERROR_INTERNO` cuando hay un fallo de red, cuando pasan 10 s sin respuesta o cuando la respuesta no es JSON válido.

## Acciones

| Acción | Estado |
|---|---|
| `ping` | **Implementada** (Fase 0) |
| `config.obtener` | **Implementada** (Fase 2) |
| `catalogo.listar` | **Implementada** (Fase 2) |
| `clientes.buscar` | **Implementada** (Fase 2) |
| `clientes.guardar` | **Implementada** (Fase 2) |
| `cotizacion.generar` | **Implementada** (Fase 3) |
| `cotizacion.enviar` | **Implementada** (Fase 3) |
| `cotizacion.reenviar` | **Implementada** (Fase 3) |
| `cotizacion.anular` | **Implementada** (Fase 3) |
| `cotizaciones.listar` | **Implementada** (Fase 6) |

### `ping`

- `datos`: `{}`
- Respuesta: `{ "pong": true, "hora": "<ISO 8601 en America/Lima>" }`, p. ej. `"2026-11-30T07:30:00.123-05:00"`.

### Reglas comunes (Fase 2 en adelante)

- Los campos de la API usan **snake_case**, igual que las columnas de `docs/DATOS.md`.
- Montos en **céntimos enteros**.
- Si una validación falla: `DATOS_INVALIDOS` con `campos` (`{ campo: motivo }`). El Log guarda solo los nombres de los campos, nunca los valores.
- Cualquier excepción (falta una hoja, Config inválida, candado ocupado más de 10 s…): `ERROR_INTERNO` con mensaje genérico. El detalle queda en la hoja Log y en Stackdriver.
- Errores de negocio (`NO_ENCONTRADO`, `YA_ENVIADA`, `ESTADO_INVALIDO`, `CUOTA_AGOTADA`) pueden traer un `mensaje` más preciso que el de la tabla, con el número de cotización. Se registran como `WARN`.

### `config.obtener`

- `datos`: `{}`
- Respuesta:
  ```json
  {
    "empresa": { "nombre": "", "ruc": "", "direccion": "", "telefono": "", "correo": "" },
    "moneda": "PEN", "simbolo": "S/",
    "igv_porcentaje": 18, "precios_incluyen_igv": false, "validez_dias": 15,
    "condiciones": "", "forma_pago": ""
  }
  ```
- Usa una lista blanca: **nunca** incluye `PLANTILLA_DOC_ID`, `CARPETA_PDF_ID`, `CARPETA_RESPALDO_ID`, `CORREO_COPIA` ni `TEXTO_PRIVACIDAD`.
- La configuración se guarda 60 s en caché (CacheService). Para ver un cambio de la hoja al instante, ejecuta `limpiarCacheConfig()` en el editor.
- Errores: `ERROR_INTERNO` si `IGV_PORCENTAJE` no es un número de 0 a 100, si `PRECIOS_INCLUYEN_IGV` no es `SI`/`NO` o si `VALIDEZ_DIAS` no es un entero de 1 a 365. Una celda vacía toma el valor por defecto.

### `catalogo.listar`

- `datos`: `{}`
- Respuesta: `{ "items": [ { "codigo": "P-001", "descripcion": "…", "unidad": "und", "precio_unitario": 700 } ] }`
- Solo filas con `activo` = `SI` (sin distinguir mayúsculas ni espacios). `precio_unitario` en céntimos.
- Se omiten las filas activas sin descripción o con un precio vacío, negativo o que no es número (aviso en la consola con el código).

### `clientes.buscar`

- `datos`: `{ "texto": "<de 2 a 100 caracteres>" }`
- Respuesta: `{ "clientes": [ { "id", "tipo_doc", "num_doc", "nombre", "correo", "telefono" } ] }`
- Busca en `nombre` y `num_doc` sin distinguir mayúsculas ni tildes. Devuelve como máximo 10, primero los que empiezan con el texto.
- Errores: `DATOS_INVALIDOS` con `campos.texto` si hay menos de 2 o más de 100 caracteres.

### `clientes.guardar`

- `datos`: `{ "cliente": { "tipo_doc", "num_doc", "nombre", "correo", "telefono"? } }`
- Crea o actualiza según `tipo_doc` + `num_doc`, bajo el candado del script. Al actualizar se conservan `id` y `creado_en`.
- Respuesta: `{ "cliente": { "id", "tipo_doc", "num_doc", "nombre", "correo", "telefono", "creado_en", "actualizado_en" }, "creado": true }`. Fechas en ISO 8601, hora de Lima.
- Normalización: se recortan y colapsan espacios; `tipo_doc` y `num_doc` en mayúsculas (`num_doc` sin espacios, salvo `OTRO`); `correo` en minúsculas; `telefono` sin espacios, guiones ni paréntesis.
- Reglas (`DATOS_INVALIDOS` con el campo):

  | Campo | Regla |
  |---|---|
  | `cliente` | Debe ser un objeto |
  | `tipo_doc` | `DNI`, `RUC`, `CE` u `OTRO` |
  | `num_doc` | Texto (no número). DNI: 8 dígitos. RUC: 11 dígitos que empiezan con 10, 15, 16, 17 o 20. CE: de 9 a 12 letras o números. OTRO: de 1 a 20 caracteres |
  | `nombre` | De 2 a 150 caracteres |
  | `correo` | Obligatorio, válido, hasta 254 caracteres |
  | `telefono` | Opcional; de 6 a 15 dígitos con `+` opcional |

- Todo texto se escribe saneado: si empieza con `= + - @`, una tabulación o un salto de línea, se antepone `'` y Sheets lo guarda como texto, sin ejecutarlo.

### Validación de ítems (ya disponible para la Fase 5)

`validarItems` (`gas/src/Validacion.js`) se usará en `cotizacion.generar`. Reglas: de 1 a 50 ítems; `codigo` opcional de hasta 30 caracteres; `descripcion` de 1 a 300; `unidad` de 1 a 20; `cantidad` número mayor que 0, hasta 3 decimales, máximo 100000; `precio_unitario` entero en céntimos de 0 a 100000000. Además, el importe de cada línea no puede pasar de 10¹² céntimos (S/ 10,000,000,000.00), para que el cálculo quede exacto. Los campos con error se nombran `items[2].cantidad`.

Cálculo (`gas/src/Calculos.js`, casos en `docs/casos-calculo.json`): `importe = Math.round(cantidad × precio)`, calculado en milésimas enteras para evitar errores de coma flotante. Sin IGV incluido: `igv = Math.round(subtotal × igv% / 100)`. Con IGV incluido: `subtotal = Math.round(total × 100 / (100 + igv%))`, `igv = total − subtotal`.

### Estados de una cotización

```
GENERANDO ──▶ GENERADA ──enviar──▶ ENVIADA ──reenviar──▶ ENVIADA (reenvios + 1)
    │            └──anular──▶ ANULADA
    └──(falla)──▶ ERROR
```

| Acción | Estado requerido | Si no |
|---|---|---|
| `enviar` | `GENERADA` | `ENVIADA` → `YA_ENVIADA`; otro → `ESTADO_INVALIDO` |
| `reenviar` | `ENVIADA` | `ESTADO_INVALIDO` |
| `anular` | `GENERADA` | `ESTADO_INVALIDO` (una enviada ya no se anula) |

Reglas puras en `gas/src/Estados.js`. Enviar, reenviar y anular releen el estado bajo el candado del script, así dos clics no mandan dos correos.

**Tiempos:** `generar` tarda entre 10 y 15 s (copia, Docs, PDF); `enviar` y `reenviar`, entre 3 y 9 s. Quien llame debe esperar más que los 10 s por defecto: `enviarSobre(url, sobre, { tiempoMaximoMs })` (`scripts/llamar.ts` usa 90 s para `cotizacion.*`).

### `cotizacion.generar`

- `datos`:
  ```json
  {
    "cliente": { "tipo_doc": "DNI", "num_doc": "12345678", "nombre": "…", "correo": "…", "telefono": "…" },
    "items": [ { "codigo": "P-001", "descripcion": "…", "unidad": "und", "cantidad": 2.5, "precio_unitario": 4590 } ],
    "notas": "hasta 500 caracteres (opcional)",
    "idempotencia": "<UUID v4>"
  }
  ```
- Los totales que mande el cliente se ignoran: Apps Script recalcula con `calcularTotales` y la Config actual (IGV y si los precios lo incluyen).
- Respuesta:
  ```json
  {
    "numero": "COT-2026-0001", "estado": "GENERADA",
    "subtotal": 47325, "igv": 8519, "total": 55844,
    "pdf_id": "…", "pdf_url": "https://drive.google.com/file/d/…/view?usp=drivesdk",
    "pdf_vista_previa_url": "https://drive.google.com/file/d/…/preview"
  }
  ```
- **Idempotencia:** si ya existe una cotización con esa `idempotencia`, devuelve esa misma tal como está (puede venir `GENERANDO`, sin PDF todavía) sin crear otra. Si esa quedó en `ERROR`, responde `ERROR_INTERNO`: hay que generar con una idempotencia nueva.
- Flujo: valida → guarda o actualiza el cliente → bajo candado revisa la idempotencia, reserva el número y escribe la fila `GENERANDO` → copia la plantilla en `CARPETA_PDF_ID` → reemplaza los marcadores (cuerpo, encabezados y pies) → una fila de tabla por ítem → PDF `COT-2026-0001 - Nombre.pdf` (sin `\/:*?"<>|`, máx. 120 caracteres) → la copia de Docs va a la papelera (siempre) → escribe Items → `GENERADA` con `pdf_id` y `pdf_url`.
- Si algo falla después de reservar el número: la fila queda en `ERROR`, el PDF (si llegó a crearse) va a la papelera, se registra en Log y responde `ERROR_INTERNO` con el mensaje "No pudimos generar el PDF de la cotización COT-…. Inténtalo de nuevo."
- Errores de validación (`DATOS_INVALIDOS`): `cliente.<campo>` (mismas reglas que `clientes.guardar`), `items[i].<campo>`, `notas`, `idempotencia`.
- Plantilla: marcadores en DESIGN.md §7. `replaceText` recibe el patrón con las llaves escapadas; el valor se inserta literal (verificado: `$1` y `\` salen tal cual). Los marcadores sin valor quedan vacíos y se quitan los separadores ` · ` sueltos.

### `cotizacion.enviar`

- `datos`: `{ "numero": "COT-2026-0001" }` (`DATOS_INVALIDOS` con `campos.numero` si no tiene ese formato).
- Envía con MailApp al correo del cliente, con el PDF adjunto. Asunto `Cotización COT-2026-0001 · <EMPRESA_NOMBRE>`; cuerpo en texto y HTML (DESIGN.md §6); `name` = `EMPRESA_NOMBRE`, `replyTo` = `EMPRESA_CORREO`, `CORREO_COPIA` en copia oculta si existe (acepta varios separados por coma). Fecha, total y nota de IGV salen de la fila guardada.
- Respuesta: `{ "numero", "estado": "ENVIADA", "enviada_en": "<ISO Lima>", "correo": "<destinatario>" }`.
- Errores: `NO_ENCONTRADO`, `YA_ENVIADA`, `ESTADO_INVALIDO`, `CUOTA_AGOTADA` (si `MailApp.getRemainingDailyQuota()` es menor que los destinatarios, o Google rechaza por límite; el estado no cambia).

### `cotizacion.reenviar`

- `datos`: `{ "numero": "COT-2026-0001", "confirmar": true }`. `confirmar` debe ser exactamente `true` (ni `"true"` ni `1`); si no, `DATOS_INVALIDOS` con `campos.confirmar`.
- Solo `ENVIADA`. Reenvía el mismo correo, suma 1 a `reenvios` y guarda `ultimo_reenvio_en`.
- Respuesta: `{ "numero", "estado": "ENVIADA", "reenvios": 1, "ultimo_reenvio_en": "<ISO Lima>", "correo" }`.
- Errores: `NO_ENCONTRADO`, `ESTADO_INVALIDO`, `CUOTA_AGOTADA`.

### `cotizacion.anular`

- `datos`: `{ "numero": "COT-2026-0001" }`.
- Solo `GENERADA` → `ANULADA`. El PDF se conserva en Drive.
- Respuesta: `{ "numero", "estado": "ANULADA" }`. Errores: `NO_ENCONTRADO`, `ESTADO_INVALIDO`.

### `cotizaciones.listar`

- `datos`: `{ "q"?: "<hasta 100 caracteres>", "estado"?: "GENERADA" | "ENVIADA" | "ANULADA" | "ERROR", "pagina"?: 1, "por_pagina"?: 20 }`. Vacíos o ausentes: sin búsqueda, todos los estados, página 1 y 20 por página (máximo 50). `estado` se acepta en minúsculas.
- Busca `q` como texto contenido, sin distinguir mayúsculas ni tildes, en `numero`, `cliente_nombre` y el `num_doc` del cliente (hoja Clientes, por `cliente_id`). "garcia" encuentra "García"; un número exacto devuelve solo esa cotización.
- Orden: la más reciente primero (`fecha`); con la misma fecha, la que está más abajo en la hoja.
- Respuesta:
  ```json
  {
    "items": [
      { "numero": "COT-2026-0004", "fecha": "<ISO Lima>", "cliente_nombre": "…", "cliente_correo": "…", "total": 17266,
        "estado": "ENVIADA", "pdf_url": "https://drive.google.com/…", "enviada_en": "<ISO Lima o vacío>", "reenvios": 1 }
    ],
    "total": 29, "pagina": 1, "paginas": 2
  }
  ```
  `paginas` es al menos 1. Una página mayor que `paginas` devuelve `items: []` (no se recorta).
- Solo lee (sin candado). Sin `q` no lee la hoja Clientes; con `q`, el mapa `cliente_id → num_doc` se guarda 5 min en CacheService y `guardarCliente()` lo borra (un cambio hecho a mano en Sheets tarda hasta 5 min en verse en la búsqueda).
- Errores: `DATOS_INVALIDOS` con `campos.q`, `campos.estado`, `campos.pagina` (entero ≥ 1) o `campos.por_pagina` (entero de 1 a 50).
- Funciones puras en `gas/src/Historial.js` (`validarListar`, `filtrarCotizaciones`, `itemHistorial`). Tiempo medido: 1,5–2,7 s de punta a punta con 29 filas.
- **Datos de prueba (solo desarrollo):** `sembrarDatosPrueba()` y `borrarDatosPrueba()` en `gas/src/Prueba.js` (ver CLAUDE.md). Sus números `COT-PRUEBA-NNNN` no tienen el formato oficial: el correlativo los ignora y enviar, reenviar y anular los rechazan con `DATOS_INVALIDOS`.

## Rutas de Next.js (navegador → servidor)

Mismo formato de respuesta (`{ ok, datos }` / `{ ok:false, error }`), pero con estados HTTP reales y siempre `Cache-Control: no-store`.

| Ruta | Sesión | Qué hace |
|---|---|---|
| `POST /api/login` | No | `{ contrasena }` (1 a 200 caracteres). Correcta → 200 y cookie `cot_sesion` (HttpOnly, SameSite=Strict, Path=/, 7 días, Secure en producción). Incorrecta → espera 800 ms y 401 `NO_AUTORIZADO`. El firewall de Vercel corta con 429 desde el sexto intento por minuto. |
| `POST /api/logout` | Sí | Borra la cookie (Max-Age=0). |
| `GET /api/ping` | Sí | Llama a `ping` → `{ hora }`. |
| `GET /api/config` | Sí | `config.obtener`. Verifica que `igv_porcentaje` sea un número de 0 a 100 y `precios_incluyen_igv` un booleano (si no, 502). |
| `GET /api/catalogo` | Sí | `catalogo.listar` → `{ items }`; descarta filas con forma inválida. |
| `GET /api/clientes?q=` | Sí | `q` de 2 a 100 caracteres (si no, 400 con `campos.texto`) → `clientes.buscar` → `{ clientes }`. |
| `POST /api/cotizaciones` | Sí | `{ cliente, items, notas?, idempotencia }` validado igual que `validarGenerar` (400 con `campos` `cliente.*`, `items[i].*`, `notas`, `idempotencia`) → `cotizacion.generar` (espera hasta 55 s; `maxDuration` 60) → `{ numero, estado, subtotal, igv, total, pdf_url, pdf_vista_previa_url }`. Las URL deben ser de `https://drive.google.com/`. |
| `POST /api/cotizaciones/[numero]/enviar` | Sí | Cuerpo `{}`. `numero` con formato `COT-AAAA-NNNN` (si no, 400 sin llamar a Apps Script) → `cotizacion.enviar` → `{ numero, estado, enviada_en, correo }`. |
| `POST /api/cotizaciones/[numero]/anular` | Sí | Igual que enviar → `cotizacion.anular` → `{ numero, estado: "ANULADA" }`. |
| `POST /api/cotizaciones/[numero]/reenviar` | Sí | Cuerpo `{ "confirmar": true }` (exactamente `true`; si no, 400 con `campos.confirmar` sin llamar a Apps Script). Número como en enviar → `cotizacion.reenviar` → `{ numero, estado: "ENVIADA", reenvios, ultimo_reenvio_en, correo }`. |
| `GET /api/cotizaciones?q=&estado=&pagina=` | Sí | `q` de hasta 100 caracteres, `estado` vacío o `GENERADA`/`ENVIADA`/`ANULADA`/`ERROR`, `pagina` entero de 1 a 99999 (si no, 400 con `campos` sin llamar a Apps Script; `lib/validacion.ts` → `validarListado`) → `cotizaciones.listar` con `por_pagina: 20` (espera hasta 20 s) → `{ items, total, pagina, paginas }`. Descarta filas con forma inválida y exige `pdf_url` vacío o de `https://drive.google.com/` (`lib/historial.ts` → `leerPaginaHistorial`). |
| `POST /api/clientes` | Sí | `{ cliente }` validado con `lib/validacion.ts` (400 con `campos` sin prefijo, como `clientes.guardar`) → `clientes.guardar` → `{ cliente, creado }`. |

- `proxy.ts` exige la sesión en todo salvo `/login`, `/api/login` y los estáticos: sin ella, las páginas redirigen a `/login` y `/api/*` responde 401. Cada Route Handler vuelve a verificarla.
- Todo POST exige `Origin` del mismo host (si no, 403 `ORIGEN_INVALIDO`) y cuerpo `application/json` de hasta 100 KB (si no, 400 `DATOS_INVALIDOS` o 413 `CUERPO_DEMASIADO_GRANDE`).
- Errores de Apps Script → 400 (`DATOS_INVALIDOS`), 404, 409 (`YA_ENVIADA`, `ESTADO_INVALIDO`), 429 (`CUOTA_AGOTADA`) o 502 (el resto). Espera máxima a Apps Script: 60 s (`lib/servidor/apps-script.ts`).
- Si Apps Script **no respondió** (la acción pudo ejecutarse igual): 504 `TIEMPO_AGOTADO` ("Google tardó demasiado. Revisa la hoja antes de reintentar.") o 502 `SIN_RESPUESTA` (red o cuerpo que no es JSON). Lo marca `falla` en `lib/cliente-apps-script.ts`.
- **Idempotencia en la web** (`FormularioCotizacion`, `lib/errores.ts`): una clave UUID v4 por formulario; se reutiliza mientras los datos no cambien. Tras `TIEMPO_AGOTADO`, `SIN_RESPUESTA` o sin conexión se conserva (reintentar devuelve la misma cotización); si Apps Script respondió con un error, se cambia (no quedó ninguna GENERADA con esa clave, y una en `ERROR` exige otra). Si la respuesta llega `GENERANDO`, la web vuelve a pedir cada 4 s, hasta 90 s. Corregir y Descartar usan una clave nueva.

## Notas

- La URL `/exec` responde **302** hacia `script.googleusercontent.com`. `doPost` ya se ejecutó en el POST; la redirección se sigue con un **GET** para leer el resultado. `fetch` lo hace por defecto (`redirect: "follow"`). Con curl usa `curl -L -d '…'` **sin** `-X POST`: si fuerzas POST en la redirección, Google responde 411.
- Nunca pongas el secreto en la URL ni en cabeceras.
- `e.postData.contents` trae el cuerpo crudo. Apps Script no da acceso a las cabeceras HTTP, por eso la firma viaja dentro del cuerpo.
- `Utilities.computeHmacSha256Signature` devuelve bytes con signo (-128..127); se pasan a hex con `(b & 0xff)`.
- Montos: enteros en céntimos en el código y en la API (ver `docs/DATOS.md`).
