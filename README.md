# Cotizador PDF

Cotizador personal en español (Perú): armas una cotización en soles con IGV, se genera el PDF desde una plantilla de Google Docs, se guarda en tu Drive y se envía por Gmail. Desde el celular, con dictado por voz, y con historial para buscar, reenviar o anular.

Pensado para **una sola persona**: tú. Entras con una contraseña y todo queda en **tu** cuenta de Google.

```
Navegador ──(contraseña, voz)──▶ Next.js en Vercel (web/)
                                   │ solo el servidor; petición firmada (HMAC-SHA256)
                                   ▼
                           Apps Script (gas/), corre con tu cuenta de Google
                                   ├─ Google Sheets: clientes, catálogo, cotizaciones
                                   ├─ Google Docs: plantilla → PDF en tu Drive
                                   └─ Gmail: envío con el PDF adjunto
```

El navegador nunca habla directo con Google. La URL de Apps Script y el secreto solo viven en el servidor.

---

## Contenido

1. [Qué necesitas](#1-qué-necesitas)
2. [Prepara Google (hoja, Apps Script y Drive)](#2-prepara-google-hoja-apps-script-y-drive)
3. [Arranca la web en tu computadora](#3-arranca-la-web-en-tu-computadora)
4. [Publícala en tu Vercel](#4-publícala-en-tu-vercel)
5. [Cómo actualizar después](#5-cómo-actualizar-después)
6. [Problemas comunes](#6-problemas-comunes)
7. [Seguridad](#7-seguridad)

---

## 1. Qué necesitas

| Qué | Para qué |
|---|---|
| Una cuenta de Google (Gmail) | Sheets, Docs, Drive y el envío de correos. Las cotizaciones salen desde esta cuenta |
| [Node.js](https://nodejs.org) **22.18 o más nuevo** (recomendado 24 LTS) | Correr la web y las pruebas. Las pruebas y los scripts usan TypeScript directo con Node, sin compilar |
| [Git](https://git-scm.com) y una cuenta de [GitHub](https://github.com) | Tener tu copia del código y conectarla con Vercel |
| Una cuenta de [Vercel](https://vercel.com) (el plan gratis alcanza) | Publicar la web |
| [clasp](https://github.com/google/clasp) 3 | Subir el código a Apps Script: `npm install -g @google/clasp` |

Comprueba las versiones:

```bash
node --version    # v22.18.0 o más
clasp --version   # 3.x
```

---

## 2. Prepara Google (hoja, Apps Script y Drive)

### 2.1 Copia el repositorio

Haz un **fork** de este repositorio en tu GitHub (o crea uno vacío y sube el código) y clónalo:

```bash
git clone https://github.com/<tu-usuario>/<tu-repo>.git
cd <tu-repo>
```

### 2.2 Crea la hoja de cálculo y su proyecto de Apps Script

El script tiene que estar **dentro de la hoja**: solo tiene permiso para usar la hoja a la que pertenece.

1. Crea una hoja nueva en [sheets.new](https://sheets.new). Ponle un nombre, por ejemplo "Cotizador".
2. En la hoja: **Extensiones → Apps Script**. Se abre el editor con un proyecto vacío.
3. En el editor: **Configuración del proyecto** (engranaje) → copia el **ID de la secuencia de comandos** (Script ID).
4. Abre `gas/.clasp.json` y reemplaza el valor de `scriptId` por el tuyo:

   ```json
   { "scriptId": "<TU_SCRIPT_ID>", "rootDir": "src", ... }
   ```

   El que viene en el repositorio es el del autor: sin cambiarlo, `clasp push` falla por falta de permisos.

### 2.3 Conecta clasp y sube el código

1. Activa la **API de Apps Script** en [script.google.com/home/usersettings](https://script.google.com/home/usersettings).
2. Inicia sesión y sube el código:

   ```bash
   clasp login                # abre el navegador; usa la misma cuenta de Google
   cd gas
   npm test                   # opcional: corre las pruebas (no necesita npm install)
   clasp push --force         # --force: acepta el manifiesto sin preguntar
   ```

   En el editor de Apps Script (recarga la página) deberías ver `Main.js`, `Hojas.js`, `Cotizaciones.js` y el resto.

### 2.4 Crea las hojas

En el editor, elige la función **`instalar`** en la lista de arriba y pulsa **Ejecutar**.

- La primera vez Google pide permisos. Si aparece "Google no verificó esta app": **Configuración avanzada → Ir a … (no seguro) → Permitir**. Es tu propio script corriendo con tu cuenta.
- Crea las hojas `Config`, `Catalogo`, `Clientes`, `Cotizaciones`, `Items` y `Log`, con sus encabezados, y fija la zona horaria en `America/Lima`.
- Puedes ejecutarla varias veces: no borra datos.

Detalle de cada hoja en [`docs/DATOS.md`](docs/DATOS.md).

### 2.5 Carpeta de Drive y datos de tu negocio

1. Crea una carpeta en Drive para los PDF, por ejemplo "Cotizaciones". Ábrela y copia su ID de la URL:
   `https://drive.google.com/drive/folders/`**`ESTE_ES_EL_ID`**
2. En la hoja **Config**, llena la columna `valor`:

| Clave | Qué poner |
|---|---|
| `EMPRESA_NOMBRE`, `EMPRESA_RUC`, `EMPRESA_DIRECCION`, `EMPRESA_TELEFONO`, `EMPRESA_CORREO` | Los datos de tu negocio. Salen en el PDF y en el correo; `EMPRESA_CORREO` recibe las respuestas de tus clientes |
| `CARPETA_PDF_ID` | **Obligatorio.** El ID de la carpeta del paso anterior |
| `IGV_PORCENTAJE` | `18` por defecto |
| `PRECIOS_INCLUYEN_IGV` | `NO` (el IGV se suma) o `SI` (el precio ya lo incluye) |
| `VALIDEZ_DIAS` | Días de validez de la cotización (`15` por defecto) |
| `CONDICIONES`, `FORMA_PAGO`, `TEXTO_PRIVACIDAD` | Textos que van en el PDF (opcionales) |
| `CORREO_COPIA` | Opcional. Correo(s) que reciben copia oculta de cada envío, separados por coma |
| `PLANTILLA_DOC_ID` | Déjalo vacío: lo llena el paso siguiente |
| `MONEDA`, `SIMBOLO`, `CARPETA_RESPALDO_ID` | Deja `PEN`, `S/` y vacío |

### 2.6 Crea la plantilla del PDF

En el editor, ejecuta **`crearPlantilla`**. Crea el documento "Plantilla de cotización" junto a tu carpeta de PDF y guarda su ID en `Config`. Si quieres, ábrelo y agrégale tu logo a la izquierda del nombre de la empresa. No borres los textos entre `{{ }}`: son los espacios que se llenan en cada cotización.

Después ejecuta **`autorizar`**. Revisa que puede abrir la hoja, la plantilla y la carpeta, y muestra en el registro cuántos correos te quedan hoy.

### 2.7 Crea el secreto compartido

La web y Apps Script firman cada petición con un secreto que solo ellos conocen. Genera uno (43 caracteres aleatorios):

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Guárdalo en un lugar seguro. En el editor: **Configuración del proyecto → Propiedades de la secuencia de comandos → Agregar propiedad**:

- Propiedad: `HMAC_SECRETO`
- Valor: el secreto que generaste

### 2.8 Publica la Web App

1. En el editor: **Implementar → Nueva implementación**.
2. Tipo (engranaje): **Aplicación web**.
3. **Ejecutar como:** Yo (tu correo). **Quién tiene acceso:** Cualquier persona (*Anyone*).
   La seguridad la pone la firma: una petición sin la firma correcta se rechaza.
4. **Implementar** y copia la **URL de la aplicación web**. Termina en `/exec`:
   `https://script.google.com/macros/s/`**`ID_DEL_DESPLIEGUE`**`/exec`

Guarda esa URL: la vas a usar en la web. El tramo entre `/s/` y `/exec` es el **ID del despliegue**; lo necesitas para publicar actualizaciones sin cambiar la URL ([sección 5](#5-cómo-actualizar-después)). **No lo subas a un repositorio público.**

### 2.9 Carga tu catálogo (opcional)

En la hoja **Catalogo**, una fila por producto o servicio:

| codigo | descripcion | unidad | precio_unitario | activo |
|---|---|---|---|---|
| P-001 | Instalación de punto de red | und | 150.50 | SI |

`precio_unitario` en soles. Solo aparecen en la app las filas con `activo` = `SI`. Los clientes se crean desde la app.

---

## 3. Arranca la web en tu computadora

### 3.1 Instala

```bash
cd web
npm install
```

### 3.2 Crea la contraseña y el secreto de sesión

1. **Contraseña** para entrar a la app (20 caracteres o más). En **una terminal propia** (no la pegues en un chat ni en un historial compartido):

   ```bash
   npm run hash-password
   ```

   La contraseña no se ve al escribir. Imprime un hash que empieza con `scrypt$`. Ese hash es lo que se guarda, nunca la contraseña.

2. **Secreto de sesión** (firma la cookie de 7 días). Genera otro distinto al del paso 2.7:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

### 3.3 Llena `web/.env.local`

Copia el ejemplo y completa los cuatro valores:

```bash
cp .env.example .env.local
```

| Variable | Valor |
|---|---|
| `APPS_SCRIPT_URL` | La URL `/exec` del paso 2.8 |
| `APPS_SCRIPT_HMAC_SECRETO` | El mismo secreto que pusiste en `HMAC_SECRETO` (paso 2.7). Mínimo 32 caracteres |
| `APP_PASSWORD_HASH` | El hash del paso 3.2. **En este archivo, cada `$` se escribe `\$`**: Next.js expande los `$` incluso entre comillas |
| `SESSION_SECRETO` | El secreto de sesión del paso 3.2. Mínimo 32 caracteres |

Ejemplo de la línea del hash (valores inventados):

```
APP_PASSWORD_HASH=scrypt\$131072\$8\$1\$c2FsdA\$aGFzaA
```

`.env.local` está en `.gitignore`: nunca se sube al repositorio.

### 3.4 Prueba la conexión con Google

```bash
npm run ping
```

Debe responder `ok: true` con la hora de Lima en uno o dos segundos. Si no, mira [Problemas comunes](#6-problemas-comunes).

### 3.5 Abre la app

```bash
npm run dev
```

Entra a [http://localhost:3000](http://localhost:3000), escribe tu contraseña y crea tu primera cotización. La página [http://localhost:3000/design-preview](http://localhost:3000/design-preview) muestra todos los componentes (solo en desarrollo).

Antes de publicar, comprueba que todo pasa:

```bash
npm run lint && npm test && npm run build
```

---

## 4. Publícala en tu Vercel

### 4.1 Importa el proyecto

1. Sube tus cambios (por ejemplo, tu `gas/.clasp.json`) a tu repositorio de GitHub.
2. En Vercel: **Add New… → Project → Import** tu repositorio.
3. **Root Directory:** pulsa *Edit* y elige **`web`**. El preset se detecta solo: **Next.js**. No cambies los comandos de build.

### 4.2 Variables de entorno

Antes de *Deploy*, abre **Environment Variables** y agrega las mismas cuatro de `.env.local`, marcadas como **Sensitive**:

| Variable | Ojo con |
|---|---|
| `APPS_SCRIPT_URL` | |
| `APPS_SCRIPT_HMAC_SECRETO` | |
| `APP_PASSWORD_HASH` | Aquí va **tal cual**, con `$` y **sin** las `\` de `.env.local` |
| `SESSION_SECRETO` | Puedes usar otro distinto al de tu computadora |

Pulsa **Deploy**. En uno o dos minutos tendrás tu URL (`https://<tu-proyecto>.vercel.app`).

Si cambias una variable después, tiene que volver a desplegarse: **Deployments → … → Redeploy**. Cambiar `SESSION_SECRETO` cierra todas las sesiones abiertas.

### 4.3 Comprueba

- Abrir la URL sin sesión te lleva a `/login`.
- Con tu contraseña entras a "Nueva cotización".
- En "Historial" ves tus cotizaciones (al inicio, "Aún no hay cotizaciones").

### 4.4 Limita los intentos de contraseña (recomendado)

La app no guarda estado en el servidor: el límite de intentos lo pone el firewall de Vercel. Si tu plan lo permite, en el proyecto: **Firewall → Configure → New Rule**:

- **If:** `Request Path` *equals* `/api/login` **and** `Method` *equals* `POST`
- **Then:** *Rate Limit*, ventana fija de **60 s**, **5** peticiones por IP, acción **429**

La app ya muestra "Demasiados intentos. Espera un minuto." cuando recibe ese 429.

### 4.5 Cada `git push` publica

Desde ahora, un `git push` a `main` vuelve a compilar y publicar. Un push a otra rama crea una vista previa con su propia URL.

---

## 5. Cómo actualizar después

**La web** (`web/`): `npm run lint && npm test && npm run build` y luego `git push`.

**Apps Script** (`gas/`): subir el código **no basta**. La URL `/exec` sigue sirviendo la versión anterior hasta que actualizas el despliegue:

```bash
cd gas
npm test
clasp push                     # usa --force si cambiaste appsscript.json
clasp update-deployment <ID_DEL_DESPLIEGUE> -d "qué cambió"
```

`update-deployment` publica una versión nueva **con la misma URL**: no tienes que tocar Vercel. Si pierdes el ID, `clasp deployments` lo muestra (es el que no dice `@HEAD`).

Si el código nuevo usa un servicio de Google que todavía no autorizaste, ejecuta `autorizar` en el editor y acepta los permisos.

### Datos de prueba (solo desarrollo)

Para probar el historial con muchas filas, en el editor:

- `sembrarDatosPrueba()` escribe 25 cotizaciones ficticias `COT-PRUEBA-0001…0025` y 5 clientes de prueba (correos `@example.com`, sin PDF).
- `borrarDatosPrueba()` borra **solo** esas filas.

No afectan tu correlativo real y no se pueden enviar. Bórralas antes de usar la app en serio.

---

## 6. Problemas comunes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `clasp push`: "User has not enabled the Apps Script API" | La API está apagada | Actívala en [script.google.com/home/usersettings](https://script.google.com/home/usersettings) y espera un minuto |
| `clasp push`: permiso denegado o "not found" | `gas/.clasp.json` tiene el Script ID de otra persona | Pon el tuyo ([paso 2.2](#22-crea-la-hoja-de-cálculo-y-su-proyecto-de-apps-script)) |
| `npm run ping` → `FIRMA_INVALIDA` | El secreto de `.env.local` no es igual a `HMAC_SECRETO` | Cópialo otra vez en los dos lados, sin espacios |
| `npm run ping` → `PETICION_VENCIDA` | La hora de tu computadora está desfasada más de 5 minutos | Sincroniza el reloj del sistema |
| `ERROR_INTERNO` justo después de publicar | Falta autorizar permisos, falta `HMAC_SECRETO` o la Web App responde una página de Google en vez de JSON | Ejecuta `autorizar` en el editor; revisa las propiedades del script |
| `ACCION_DESCONOCIDA` con una función nueva | Hiciste `clasp push` pero no `update-deployment` | Corre `clasp update-deployment <ID>` |
| La contraseña nunca entra en local | En `.env.local` los `$` del hash no llevan `\` | Escribe cada `$` como `\$` y reinicia `npm run dev` |
| La contraseña nunca entra en Vercel | Pusiste `\` en Vercel, o cambiaste la variable sin redesplegar | Hash tal cual y **Redeploy** |
| "El servicio no está bien configurado" | Falta una variable o es muy corta (los secretos piden 32 caracteres) | Revisa **Vercel → Logs**: la línea `[configuración]` dice cuál (nunca muestra el valor) |
| Generar falla con "No pudimos generar el PDF…" | Falta `CARPETA_PDF_ID` o `PLANTILLA_DOC_ID`, o la plantilla se borró | Revisa `Config` y la hoja `Log`; vuelve a ejecutar `crearPlantilla` |
| "Falta la hoja … Ejecuta instalar()" | Se borró o renombró una hoja | Ejecuta `instalar` otra vez (no borra datos) |
| La vista previa del PDF sale en blanco | El PDF es privado de tu Drive y el navegador no tiene tu sesión de Google | Usa "Abrir PDF en Drive" o entra a Google en ese navegador |
| "Llegaste al límite diario de correos de Gmail" | Cuota diaria de Google (en cuentas gratuitas, unos 100 destinatarios al día) | La cotización queda guardada; envíala al día siguiente desde el historial |

**Dónde mirar los errores:** en Apps Script, **Ejecuciones** (menú de la izquierda) y la hoja `Log`. En Vercel, **Logs** del proyecto. Ninguno guarda nombres, correos ni documentos de tus clientes.

---

## 7. Seguridad

- Los secretos viven solo en `web/.env.local`, en las variables de Vercel y en las propiedades del script. Nunca en el código, en el navegador ni en los logs.
- Si tu repositorio es público, **no subas** `.env.local` (ya está en `.gitignore`) ni el **ID del despliegue** de Apps Script. El Script ID de `.clasp.json` sí se puede subir: sin tu cuenta de Google no sirve de nada.
- Para cambiar el secreto compartido: genera uno nuevo y cámbialo **a la vez** en `HMAC_SECRETO` (Apps Script) y en `APPS_SCRIPT_HMAC_SECRETO` (Vercel y `.env.local`), y vuelve a desplegar en Vercel.
- Para cambiar la contraseña: `npm run hash-password`, actualiza `APP_PASSWORD_HASH` y vuelve a desplegar.
- Apps Script solo pide los permisos que necesita: la hoja a la que pertenece, editar documentos (la copia de la plantilla), Drive (tu plantilla y tu carpeta) y **enviar** correos (no puede leer tu bandeja).

---

## Comandos

| Dónde | Comando | Qué hace |
|---|---|---|
| `web/` | `npm run dev` | Servidor de desarrollo en `localhost:3000` |
| `web/` | `npm run lint` · `npm test` · `npm run build` | Revisión, pruebas y build de producción |
| `web/` | `npm run ping` | Prueba la conexión firmada con Apps Script |
| `web/` | `npm run llamar -- <accion> '<json>'` | Llama cualquier acción real (en PowerShell 5.1 usa `@archivo.json`) |
| `web/` | `npm run hash-password` | Crea el hash de la contraseña |
| `gas/` | `npm test` | Pruebas de Apps Script |
| `gas/` | `clasp push` | Sube el código a Apps Script |
| `gas/` | `clasp update-deployment <ID> -d "…"` | Publica la versión nueva con la misma URL |
| Editor de Apps Script | `instalar` · `crearPlantilla` · `autorizar` | Hojas, plantilla del PDF y permisos |
| Editor de Apps Script | `sembrarDatosPrueba` · `borrarDatosPrueba` | Datos ficticios para desarrollo |

## Más documentación

- [`docs/API.md`](docs/API.md): contrato entre la web y Apps Script (acciones, firma, errores y rutas de Next.js).
- [`docs/DATOS.md`](docs/DATOS.md): esquema de las hojas.
- [`DESIGN.md`](DESIGN.md): sistema de diseño (pantallas, correo y PDF).
- [`CLAUDE.md`](CLAUDE.md): estructura del código, reglas del proyecto y estado de cada fase.
