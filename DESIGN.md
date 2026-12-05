# DESIGN.md: sistema de diseño de Cotizador PDF

Fuente de verdad visual. Toda pantalla, el correo HTML y la plantilla de Google Docs deben respetarlo. Análisis de referencias: `docs/referencias/ANALISIS.md`. Página de validación (solo en desarrollo): `http://localhost:3000/design-preview`.

---

## 1. Dirección visual

**Herramienta de trabajo sobria, rápida y confiable.** Fondo blanco roto, superficies gris muy tenue, texto gris pizarra oscuro y un solo acento **verde azulado**. Montos grandes con cifras tabulares, botones grandes para el pulgar, bordes de 1 px y casi sin sombras.

Por qué: el dueño cotiza desde el celular, a veces con una mano, dictando y al sol. Mandan el contraste, los objetivos táctiles amplios y la lectura rápida de montos. El verde azulado se distingue del azul de "info", del verde de "éxito" y del rojo de "error": así el color de acción nunca se confunde con un estado. Una sola familia tipográfica (IBM Plex Sans) une app, correo y PDF, y sus cifras tabulares alinean los montos.

De las referencias se toma: CTA de ancho completo en la zona del pulgar; tarjetas con título fuerte y línea secundaria; encabezados de sección con icono, título y ayuda; grilla de 2 columnas que pasa a 1; cabecera del PDF en dos columnas; totales alineados a la derecha.

---

## 2. Tokens

Definidos en `web/app/globals.css` (`@theme`). Es el **único** lugar con hex en el código de la app. La paleta por defecto de Tailwind está desactivada (`--color-*: initial`): solo existen estas clases de color.

### 2.1 Color

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `background` | `#FAFAF9` | Fondo de la app | — |
| `surface` | `#F2F4F4` | Bloques secundarios, encabezado de tabla, filas alternas | — |
| `surface-elevated` | `#FFFFFF` | Tarjetas, inputs, diálogos, menús | — |
| `surface-muted` | `#E6EAEC` | Skeleton, fondo de campo deshabilitado | — |
| `border` | `#DCE1E3` | Divisores, borde de tarjetas | decorativo |
| `border-strong` | `#7D888E` | Borde de inputs y botón secundario | 3.6:1 sobre blanco (≥ 3:1 UI) |
| `text` | `#1F2A37` | Texto principal | 14.5:1 |
| `text-muted` | `#4F5B66` | Ayudas, metadatos, labels secundarios | 6.9:1 (6.3 sobre `surface`) |
| `accent` | `#0F766E` | Botón primario, enlaces, foco, selección | 5.5:1 |
| `accent-hover` | `#0B5D57` | Hover/activo del acento | 7.7:1 |
| `accent-contrast` | `#FFFFFF` | Texto sobre acento | 5.5:1 |
| `accent-soft` | `#E7F3F1` | Opción activa, fila seleccionada | texto `accent` 4.8:1 |
| `success` | `#2F7A3B` | Enviada, campo válido | 5.3:1 |
| `success-soft` | `#EAF5EC` | Fondo de aviso/badge de éxito | 4.7:1 |
| `warning` | `#93590A` | Cuota, avisos | 5.7:1 |
| `warning-soft` | `#FBF3E4` | Fondo de aviso de advertencia | 5.2:1 |
| `error` | `#B42318` | Error, anular, peligro | 6.6:1 |
| `error-soft` | `#FCEEEC` | Fondo de aviso/badge de error | 5.8:1 |
| `info` | `#2557B8` | Información neutra, "Generada" | 6.7:1 |
| `info-soft` | `#EAF0FB` | Fondo de aviso de info | 5.9:1 |

Regla: cada `*-soft` va con el texto de su color base (nunca texto gris sobre `*-soft`).

### 2.2 Tipografía

- **IBM Plex Sans** (Google Fonts, vía `next/font/google`, variable `--font-plex`). Pesos 400, 500, 600 y 700. Tiene cifras tabulares (`font-variant-numeric: tabular-nums`). Respaldo: `ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif`.
- Una sola familia. La segunda permitida no se usa: con los pesos basta para la jerarquía.

| Rol | Clase Tailwind | Tamaño / interlineado | Peso |
|---|---|---|---|
| Total grande | `text-4xl` | 36 / 40 px | 600, tabular |
| Título de pantalla | `text-2xl` (móvil) · `text-3xl` (≥ 768) | 24/32 · 30/36 | 600 |
| Título de tarjeta / diálogo | `text-lg` | 18 / 28 | 600 |
| Cuerpo / inputs | `text-base` | 16 / 24 | 400 (inputs siempre de 16 px o más: así iOS no hace zoom) |
| Label de campo | `text-sm` | 14 / 20 | 500 |
| Texto secundario, tabla densa | `text-sm` | 14 / 20 | 400 |
| Ayuda, metadatos | `text-xs`–`text-sm` | 12/16 · 14/20 | 400 |
| Etiqueta de sección | `text-xs uppercase tracking-[0.08em]` | 12 / 16 | 600, `text-muted` |

Todo monto, cantidad, número de cotización y fecha usa `tabular-nums` y se alinea a la derecha en columnas.

### 2.3 Radios, bordes y sombras

| Token | Valor | Uso |
|---|---|---|
| `rounded-sm` | 4 px | Badges, chips pequeños |
| `rounded-md` | 8 px | Botones, inputs, selector |
| `rounded-lg` | 12 px | Tarjetas, diálogos, menús, toasts |
| `rounded-full` | — | Solo el botón de micrófono (circular) y puntos de estado |

- Bordes siempre de 1 px (`border-border` o `border-border-strong`). El foco usa `outline` de 2 px con el acento y 2 px de separación.
- Sombras: solo `shadow-menu` (menús, autocompletar, toasts) y `shadow-dialog` (diálogos). El resto de sombras de Tailwind está desactivado.

### 2.4 Espaciado y layout

- Múltiplos de 4 px (escala de Tailwind: `1` = 4 px). Uso típico: 8 px entre label y campo, 16 px entre campos, 24 px entre bloques, 32 px entre secciones.
- Márgenes de página: 16 px (móvil) · 24 px (≥ 768) · 32 px (≥ 1024).
- Anchos máximos: formulario `max-w-2xl` (672 px) · historial `max-w-6xl` (1152 px) · login `max-w-sm` (384 px) · diálogo `max-w-md` (448 px).
- Breakpoints: `xs` 360 · `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.
- Objetivos táctiles: 44 × 44 px o más. Botón principal en móvil: 52 px de alto.

---

## 3. Componentes (`web/components/ui/`)

| Componente | Regla |
|---|---|
| **Boton** `primario` | Fondo `accent`, texto `accent-contrast`, hover `accent-hover`. Una sola acción primaria por vista. |
| **Boton** `secundario` | Fondo `surface-elevated`, borde `border-strong`, texto `text`; hover `surface`. |
| **Boton** `peligro` | Fondo `error`, texto blanco. Solo para anular o descartar, y siempre con diálogo de confirmación. |
| **Boton** `fantasma` | Sin fondo ni borde, texto `accent`; hover `accent-soft`. Para acciones terciarias. |
| Tamaños | `md` 44 px (por defecto) · `lg` 52 px (CTA en móvil, ancho completo) · `icono` 44 × 44. Radio de 8 px, texto 16 px en peso 600, icono de 20 px a la izquierda. |
| Estados | Hover (color), foco (anillo del acento), deshabilitado (opacidad 50 % + `cursor-not-allowed`), cargando (spinner en lugar del icono, texto "Generando…", `aria-busy`, no clicable). |
| **EtiquetaSeccion** | 12 px, mayúsculas, tracking de 0.08em, peso 600, `text-muted`. Icono opcional de 16 px. Va encima del contenido que nombra. |
| **Tarjeta** | `surface-elevated`, borde de 1 px `border`, radio de 12 px y padding de 16 px (24 px desde 768). Sin sombra. Encabezado opcional con EtiquetaSeccion y acciones a la derecha. |
| Divisor | `<hr>` con borde superior `border`, 24 px de margen vertical. |
| Encabezado de app | `EncabezadoApp` + `NavegacionApp`. Alto de 56 px, fondo `surface-elevated`, borde inferior y contenido de `max-w-6xl`. Logo a la izquierda. A la derecha, enlaces de 44 px: **Nueva cotización**, **Historial** (texto `text-muted`, hover `surface`) y **Cerrar sesión** (`accent`, hover `accent-soft`). Página actual con `aria-current="page"`, texto `accent` y subrayado de 2 px que llega al borde inferior. Bajo 640 px: el logo queda solo con el símbolo (el nombre, para lectores de pantalla), cada enlace lleva icono de 20 px + texto corto de 14 px ("Nueva", "Historial", "Salir") y 8 px de relleno lateral, así todo entra en 360 px. Desde 640 px: solo texto de 16 px. Sin menú hamburguesa (solo hay 2 destinos). |
| **Dialogo** | `<dialog>` nativo con `showModal()`. `max-w-md`, radio de 12 px, `shadow-dialog`, fondo `rgb(31 42 55 / .4)`. Título 18 px semibold, descripción en `text-muted`. Acciones a la derecha (escritorio) o apiladas a ancho completo (móvil), con la acción confirmatoria al final. Escape y "Cancelar" cierran. Si la acción es destructiva, el botón es `peligro` y nombra la acción ("Anular cotización"). |
| **Toast** | Abajo al centro en móvil (sobre el CTA, 16 px de margen) y abajo a la derecha en escritorio. `surface-elevated`, borde, `shadow-menu`, icono del tono, texto de 14 px y botón cerrar de 44 px. Dura 5 s (los de error se quedan hasta cerrarlos). Región `aria-live="polite"` (error: `assertive`). Máximo 3. |
| **Aviso** | En línea: fondo `*-soft`, borde de 1 px del tono al 30 %, icono de 20 px, título opcional en semibold y texto. `role="alert"` solo para errores; el resto, `role="status"`. |
| **Skeleton** | Bloques `surface-muted` con radio de 4 a 8 px; pulsa suave (desactivado con reduced-motion). El contenedor lleva `aria-busy="true"` y un texto oculto "Cargando…". |
| **EstadoVacio** | Centrado, icono de 24 px en un círculo `surface` de 48 px, título de 16 px semibold, una línea `text-muted` y una acción opcional. Variante `error`: icono `CloudSlash` en color `error` + botón "Reintentar". |
| **Badge** | Alto de 24 px, radio de 4 px, fondo `*-soft`, texto del tono, icono de 16 px **y** texto (nunca solo color). |
| **MenuAcciones** | Botón fantasma de 44 px con `DotsThreeVertical` (`aria-label`, `aria-expanded`) y una lista debajo, alineada a la derecha: `surface-elevated`, borde, radio de 12 px, `shadow-menu`, ancho mínimo de 192 px, opciones de 44 px con icono de 20 px y texto de 14 px (hover `surface`; la peligrosa en `error`, hover `error-soft`). Escape cierra y devuelve el foco al botón; salir con Tab también cierra. Una opción puede ser un enlace que abre en otra pestaña (Abrir PDF). |

---

## 4. Formularios

**Campo base** (`Campo`)
- Label siempre visible encima (14 px, peso 500), asociado con `htmlFor`/`id`. Nunca solo placeholder.
- Input de 44 px de alto (área de texto: 96 px mínimo, crece), fondo `surface-elevated`, borde de 1 px `border-strong`, radio de 8 px, texto de 16 px y padding horizontal de 12 px.
- Ayuda debajo (14 px, `text-muted`), enlazada con `aria-describedby`.
- **Foco:** borde `accent` + anillo de 2 px del acento.
- **Error:** borde `error`, `aria-invalid="true"`, mensaje debajo en `error` con icono `WarningCircle`, enlazado por `aria-describedby`. El mensaje reemplaza a la ayuda. Se valida al salir del campo y al enviar, no en cada tecla.
- **Éxito** (solo cuando aporta, p. ej. correo verificado): borde `success` + icono `CheckCircle` y texto corto.
- **Deshabilitado:** fondo `surface-muted`, texto `text-muted`, sin borde fuerte.
- Tipos: texto (`text`), número (`inputMode="decimal"`, alineado a la derecha, tabular), correo (`type="email"`, `autoComplete="email"`), teléfono (`type="tel"`, `inputMode="tel"`), área de texto.
- Indicar lo **opcional** con "(opcional)" en el label, no lo obligatorio con asteriscos.

**Campo de dinero** (`CampoDinero`)
- Prefijo fijo "S/" en `text-muted`, dentro del campo a la izquierda. El importe se alinea **a la derecha** con cifras tabulares, igual que en tablas y totales.
- Acepta "1250", "1250.5", "1,250.50" y "12,5". Al salir del campo se muestra con 2 decimales ("1,250.50"). Internamente siempre son **céntimos enteros**.

**Autocompletar** (`Autocompletar`: cliente y catálogo)
- Patrón combobox ARIA 1.2: input `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant` y lista `role="listbox"` con opciones `role="option"`.
- Teclado: ↓/↑ mueven, Enter elige, Escape cierra (segundo Escape limpia), Tab cierra sin elegir.
- Menú: `surface-elevated`, borde, `shadow-menu`, radio de 12 px, hasta 6 opciones visibles de 52 px de alto (título + línea secundaria: documento del cliente o precio y unidad del catálogo). Opción activa en `accent-soft`. Coincidencia sin distinguir tildes ni mayúsculas.
- Sin resultados: "No encontramos coincidencias" + acción opcional ("Crear cliente nuevo").
- **Con dictado:** el micrófono va dentro del campo a la derecha (`sufijo`, igual que en CampoConVoz). Al terminar de dictar, el texto reemplaza la búsqueda y el campo recibe el foco para abrir la lista.
- **Clientes** (búsqueda en el servidor): consulta 300 ms después de dejar de escribir, desde 2 caracteres. Mientras espera, la lista dice "Buscando…"; con menos de 2, "Escribe al menos 2 letras o cifras." Línea secundaria: documento · correo. Debajo, el botón secundario **Nuevo cliente**.
- **Catálogo:** al elegir, se agrega el ítem, el campo queda vacío (`limpiarAlElegir`) y un toast confirma "Agregamos “…”."

**Botón de micrófono** (`BotonMicrofono`) y **CampoConVoz**
- Circular de 44 px, dentro del campo a la derecha.
- Estados:
  - **inactivo:** icono `Microphone` en `text-muted`, sin borde (ya está dentro del campo); hover `accent-soft`. `aria-label="Dictar <campo>"`.
  - **escuchando:** fondo `accent`, icono blanco, anillo que pulsa, `aria-pressed="true"`, `aria-label="Detener dictado"`.
  - **error de permiso:** icono `MicrophoneSlash` en `error`, con ayuda debajo: "Activa el permiso del micrófono en tu navegador."
  - **no soportado:** el botón **no se muestra** y la ayuda dice "Usa el micrófono de tu teclado para dictar".
- Región `aria-live="polite"` oculta que anuncia "Escuchando…", "Texto agregado" o el error.
- Mientras escucha, el texto parcial se ve debajo en itálica `text-muted`. Al terminar, se agrega al valor con un espacio (o lo reemplaza si el campo estaba vacío).

**Campo numérico con voz** (`CampoNumeroConVoz`: cantidad y precio)
- Igual que el campo número (derecha, tabular) más el micrófono. Lo dictado se interpreta con `lib/numeros.ts` ("2,5", "80 soles", "S/ 80.50"); si no se entiende, el valor no cambia y el error dice "No entendimos el número. Dilo otra vez o escríbelo." El precio lleva el prefijo "S/" y, al salir, se muestra con 2 decimales.

**Editor de ítems del formulario** (`app/cotizaciones/nueva/SeccionItems.tsx`)
- Cada ítem es una tarjeta (`<fieldset>` con borde `border`, radio de 12 px, padding de 16 px y leyenda oculta "Ítem N") en todos los anchos: la tabla no deja espacio para los micrófonos en 672 px. Arriba: "ÍTEM N · código" (etiqueta de sección) y "Quitar" (44 px) a la derecha.
- Campos: Descripción (con voz, ancho completo); bajo 640 px, Cantidad + Unidad en una fila y P. unitario a ancho completo; desde 640 px, las tres en una fila. Al pie, Importe a la derecha (18 px semibold, tabular; "—" si falta un número válido).
- Arriba de la lista, el Autocompletar del catálogo con dictado; al pie, **Agregar línea libre** (secundario, `Plus`, ancho completo en móvil), que enfoca la descripción nueva. Máximo 50 ítems.
- `TablaItems` queda para mostrar ítems en solo lectura (vista previa e historial).

**Cliente en el formulario**
- Tres estados: buscar (Autocompletar), elegido (bloque `surface` con nombre en semibold y documento, correo y teléfono con iconos de 16 px; botones **Editar datos** y **Cambiar cliente**) y nuevo (Tipo de documento, Número, Nombre o razón social con voz, Correo y Teléfono opcional; **Guardar cliente** y **Buscar otro cliente**).

**Errores y botón Generar**
- Los errores se calculan siempre, pero se muestran al salir del campo. **Generar PDF** (primario, 52 px, ancho completo en móvil y a la derecha en escritorio) se desactiva mientras haya errores; debajo, en `text-muted`: "Para generar, falta: elegir un cliente · revisar el ítem 2." y el botón fantasma **Mostrar qué falta**, que muestra todos los errores.

**Borrador**
- Se guarda en el navegador 500 ms después de cada cambio. Al volver, Aviso `info` arriba del formulario: "Tienes un borrador sin terminar" + "Guardado el dd/mm/aaaa, hh:mm." con **Recuperar borrador** (primario) y **Descartar** (secundario). Mientras no se elija, no se guarda encima.

**Vista previa** (`app/cotizaciones/nueva/VistaPrevia.tsx`)
- Tarjeta de resumen: número (18 px semibold, tabular) + badge de estado, cliente y correo, y `BloqueTotales` con los totales que devolvió Apps Script. Si no coinciden con los del formulario, Aviso de advertencia.
- PDF: etiqueta de sección "PDF" con el enlace **Abrir PDF en Drive** (fantasma, `FilePdf`, pestaña nueva) y un iframe de ancho completo, alto `70vh` con mínimo de 480 px, borde `border` y radio de 12 px.
- Acciones: **Enviar a {correo}** (primario, 52 px; el correo se corta con "…" si no entra), **Corregir** (secundario) y **Descartar** (fantasma). En móvil, apiladas a ancho completo con Enviar arriba; en escritorio, Enviar a la derecha y Descartar a la izquierda. Las tres piden confirmación (Corregir y Descartar con botón `peligro`, porque anulan el número).
- Mientras una acción está en curso, todas quedan desactivadas y la del diálogo muestra el spinner.

**Tabla de ítems** (`TablaItems`)
- Desde 640 px: tabla con columnas N.º | Descripción | Cant. | Unidad | P. unit. | Importe | (quitar). Encabezado `surface`, 12 px en mayúsculas. Números a la derecha con cifras tabulares. Filas de 52 px con divisores.
- Bajo 640 px: cada ítem es una tarjeta con descripción arriba, Cant. + Unidad + P. unit. en una fila e importe destacado a la derecha. Botón "Quitar" de 44 px.
- "Agregar ítem" (secundario, icono `Plus`) al pie. Los inputs de la tabla tienen `aria-label` con el número de línea ("Cantidad, ítem 2").

**Bloque de totales** (`BloqueTotales`)
- Alineado a la derecha (escritorio) o a ancho completo (móvil), en `surface`.
- Filas: Subtotal y IGV (18 %) en 16 px `text-muted`; divisor; **Total** en 36 px semibold `text`, tabular.
- Con montos muy grandes, el total baja de línea (alineado a la derecha) en vez de desbordar.
- La **nota de IGV siempre visible** debajo: "Los precios no incluyen IGV; se suma el 18 %." o "Los precios ya incluyen IGV (18 %).", según la configuración.

---

## 5. Historial

Página `/cotizaciones` (`app/cotizaciones/Historial.tsx`), contenido de `max-w-6xl`. Título "Historial" y la línea "Busca tus cotizaciones, ábrelas, envíalas o anúlalas.".

- **Móvil (< 768):** lista de tarjetas (`surface-elevated`, borde, radio de 12 px, padding de 16 px). Línea 1: número (tabular, semibold) + badge a la derecha. Línea 2: cliente (una línea, con "…"). Línea 3: fecha (y " · 2 reenvíos" si los hay) a la izquierda y total a la derecha (tabular, semibold). Arriba a la derecha, el **MenuAcciones** con todas las acciones. Por ahora no hay pantalla de detalle: la tarjeta no es un enlace.
- **Desde 768:** tabla densa de texto de 14 px: N.º | Fecha | Cliente | Total (derecha) | Estado | Acciones. Encabezado `surface` en mayúsculas de 12 px, filas con divisor superior y hover `surface`. En Estado, debajo o al lado del badge, "1 reenvío" en 12 px `text-muted`. La tabla no usa `overflow-hidden` (el menú no debe cortarse): las esquinas redondeadas van en las celdas de los extremos.
- **Búsqueda:** `Campo` con label visible "Buscar", icono `MagnifyingGlass` a la izquierda, placeholder "Cliente, documento o número", micrófono a la derecha (lo dictado **reemplaza** el texto) y hasta 100 caracteres. Filtra 300 ms después de dejar de escribir y vuelve a la página 1.
- **Filtros por estado:** chips de 44 px: Todas · Generadas · Enviadas · Anuladas, con `aria-pressed`. Activo en `accent-soft` + borde `accent`. (La API acepta también `ERROR`, pero no tiene chip: esas filas se ven en Todas.)
- **Estado en la URL:** `?q=&estado=&pagina=`. Filtros y páginas agregan una entrada al historial del navegador (Atrás vuelve al anterior); la búsqueda la reemplaza, para no llenar el historial con cada palabra. Un valor inválido escrito a mano en la URL vuelve a su valor por defecto.
- **Contador:** debajo de los filtros, "29 cotizaciones" en 14 px `text-muted` (región `role="status"`; mientras carga, "Buscando…").
- **Paginación:** solo si hay más de una página. "Anterior / Siguiente" (botones secundarios con caret) + "Página 2 de 5" en el centro. 20 por página.
- **Cargando:** la primera vez, `CargandoLista` (5 tarjetas skeleton). Al cambiar la búsqueda o la página, la lista anterior queda visible al 60 % de opacidad con `aria-busy`.
- **Vacíos:** sin cotizaciones → "Aún no hay cotizaciones" + "Crea la primera en menos de un minuto." + **Nueva cotización**. Sin resultados → icono `MagnifyingGlass`, "No encontramos cotizaciones con esa búsqueda." + "Prueba con otro nombre, documento o número, o quita los filtros." + **Quitar filtros**. Página fuera de rango → "Esta página ya no tiene cotizaciones." + **Ir a la página 1**. Error → `EstadoVacio` variante error, "No pudimos cargar el historial." + **Reintentar**.
- **Badges de estado** (texto + icono, nunca solo color):

| Estado | Texto | Icono | Tono |
|---|---|---|---|
| GENERANDO | Generando | `HourglassMedium` | neutro (`surface` / `text-muted`) |
| GENERADA | Generada | `FilePdf` | info |
| ENVIADA | Enviada | `PaperPlaneTilt` | success |
| ANULADA | Anulada | `Prohibit` | neutro (`surface` / `text-muted`), sin tachado |
| ERROR | Error | `WarningCircle` | error |

- **Acciones por fila** (`AccionesCotizacion`, reglas en `lib/historial.ts` → `accionesDisponibles`): **Abrir PDF** (`Eye`, enlace a Drive en otra pestaña, si hay PDF) · **Enviar** (`PaperPlaneTilt`, solo GENERADA) · **Reenviar** (`ArrowsClockwise`, solo ENVIADA) · **Anular** (`Prohibit`, peligro, solo GENERADA; nunca en una ENVIADA). En escritorio, Abrir PDF y Enviar son botones-icono con `aria-label` y `title`, y Reenviar y Anular van en el menú; los huecos vacíos mantienen alineadas las filas. En móvil, todo va en el menú. Un número sin el formato COT-AAAA-NNNN (datos de prueba) solo permite Abrir PDF.
- Enviar, Reenviar y Anular piden confirmación con **un solo** `DialogoConfirmacion` para toda la página (textos en §10); Enviar y Reenviar muestran el correo destino en semibold con icono `Envelope`. Mientras la acción corre, el botón del diálogo muestra el spinner y no se puede cerrar. Al terminar, se actualiza **solo esa fila** (badge, reenvíos) y un toast confirma; la fila sigue visible aunque ya no coincida con el filtro hasta la siguiente carga. Si el estado cambió en otra parte (`ESTADO_INVALIDO`, `YA_ENVIADA`) o Google no respondió, el toast lo explica y la lista se vuelve a cargar.

---

## 6. Correo HTML (Apps Script, `MailApp`)

Excepción a la regla de "sin hex sueltos": los clientes de correo no entienden variables CSS.

- Layout en `<table role="presentation">` anidadas, **estilos en línea**, ancho máximo de 600 px centrado, padding de 24 px. Sin imágenes de fondo ni CSS externo. Logo como texto (wordmark) o PNG alojado en Drive, con `alt`.
- Fuentes: `font-family: 'IBM Plex Sans', Arial, Helvetica, sans-serif;`. Texto de 16 px, interlineado de 24 px. Total en 24 px y peso 600.
- Estructura: wordmark → saludo ("Hola, {{CLIENTE_NOMBRE}}:") → una frase ("Te enviamos la cotización COT-2026-0012.") → caja de resumen (número, fecha, válido hasta, total + nota de IGV) → "El PDF va adjunto." → datos de contacto de la empresa → pie con texto de privacidad en 12 px.
- Sin botón "Pagar" ni enlaces de pago. El PDF va **adjunto** (no solo enlazado).
- Hex a usar:

| Uso | Hex |
|---|---|
| Fondo exterior | `#FAFAF9` |
| Caja de contenido | `#FFFFFF` |
| Caja de resumen | `#F2F4F4` |
| Borde | `#DCE1E3` |
| Texto | `#1F2A37` |
| Texto secundario | `#4F5B66` |
| Acento (wordmark, enlaces, total) | `#0F766E` |

---

## 7. Plantilla de Google Docs (PDF)

Segunda excepción a la regla de hex.

- **Página:** A4 vertical, márgenes de 2 cm (arriba/abajo) y 2 cm (izq./der.).
- **Fuentes:** IBM Plex Sans (Docs → Fuente → "Más fuentes" → buscar "IBM Plex Sans"). Si no está, Arial. Cuerpo de 10 pt; títulos de 16 pt semibold; total de 14 pt en negrita.
- **Colores:** texto `#1F2A37`, texto secundario `#4F5B66`, acento `#0F766E` (solo el título "COTIZACIÓN" y el total), encabezado de tabla `#F2F4F4`, líneas `#DCE1E3`. Debe leerse bien impreso en blanco y negro.
- **Orden de bloques y marcadores:**

1. **Empresa y logo** (tabla de 2 columnas sin bordes):
   - Izquierda: logo (imagen) + `{{EMPRESA_NOMBRE}}` en 14 pt semibold, y debajo, en 9 pt secundario: `RUC {{EMPRESA_RUC}}` · `{{EMPRESA_DIRECCION}}` · `{{EMPRESA_TELEFONO}}` · `{{EMPRESA_CORREO}}`.
   - Derecha (alineada a la derecha): "COTIZACIÓN" en 16 pt con acento, `{{NUMERO}}` en 12 pt semibold, `Fecha: {{FECHA}}` y `Válida hasta: {{VALIDO_HASTA}}`.
2. Línea de 1 pt `#DCE1E3`.
3. **Cliente:** etiqueta "CLIENTE" (8 pt, mayúsculas, secundario), `{{CLIENTE_NOMBRE}}` (11 pt semibold), `{{CLIENTE_DOC}}` · `{{CLIENTE_CORREO}}` · `{{CLIENTE_TELEFONO}}`.
4. **Tabla de ítems** (ancho completo; encabezado con fondo `#F2F4F4`, texto de 8 pt en mayúsculas; filas separadas por líneas `#DCE1E3` de 0.5 pt, sin bordes verticales):
   `N.º | Descripción | Cant. | Unidad | P. unit. | Importe`.
   Fila modelo (la única; Apps Script la duplica por ítem): `{{ITEM_LINEA}} | {{ITEM_DESCRIPCION}} | {{ITEM_CANTIDAD}} | {{ITEM_UNIDAD}} | {{ITEM_PRECIO}} | {{ITEM_IMPORTE}}`. Números alineados a la derecha. Anchos aprox.: 6 % · 46 % · 10 % · 10 % · 14 % · 14 %.
5. **Notas y totales** (tabla de 2 columnas sin bordes):
   - Izquierda: "NOTAS" + `{{NOTAS}}`.
   - Derecha, alineada a la derecha: `Subtotal {{SUBTOTAL}}`, `IGV ({{IGV_PORCENTAJE}} %) {{IGV}}`, línea, `Total {{TOTAL}}` en 14 pt negrita con acento, y debajo `{{NOTA_IGV}}` en 8 pt secundario.
6. **Condiciones:** "CONDICIONES" + `{{CONDICIONES}}`.
7. **Forma de pago:** "FORMA DE PAGO" + `{{FORMA_PAGO}}`.
8. **Privacidad** (pie, 8 pt secundario): `{{TEXTO_PRIVACIDAD}}`.

- Nunca usar las palabras "factura", "boleta" ni "comprobante". El documento se titula **COTIZACIÓN**.
- Los montos llegan ya formateados ("S/ 1,250.00").
- **Creación:** `crearPlantilla()` (`gas/src/CrearPlantilla.js`) arma este Doc y guarda su ID en Config. Por límites de DocumentApp: la seminegrita se reemplaza por negrita; la tabla de ítems tiene bordes de 0.5 pt `#DCE1E3` en todos los lados (los verticales se pueden quitar a mano en Docs); la línea divisoria es la regla horizontal de Docs; el logo se agrega a mano.
- **Datos vacíos:** al generar, se quitan los separadores ` · ` sueltos y la línea `RUC` sin número. Ningún marcador queda visible.
- La maqueta visual está en `/design-preview`, sección "Maqueta A4".

---

## 8. Iconografía

- **Phosphor** (`@phosphor-icons/react`), siempre `weight="light"`, en tamaños de **16, 20 o 24 px** (16 en badges y texto pequeño, 20 en botones e inputs, 24 en estados vacíos y encabezados).
- Importar desde `@phosphor-icons/react/ssr` con los nombres `XxxIcon` (p. ej. `MicrophoneIcon`). Esa entrada no usa contexto de React: sirve en Server y Client Components.
- El icono hereda `currentColor`. Si acompaña texto, va con `aria-hidden`; si va solo en un botón, el botón lleva `aria-label`.
- Prohibido usar emojis o iconos genéricos. Esta app **no usa fotografías**.
- Se verificó que todos existen en Phosphor, así que no hay iconos propios (`web/components/icons/` no existe). Si algún día falta uno: SVG de línea, viewBox de 256 y trazo de 12 (equivale a `light`), en esa carpeta.

| Concepto | Icono |
|---|---|
| Dictar / sin permiso | `MicrophoneIcon` / `MicrophoneSlashIcon` |
| PDF, generada | `FilePdfIcon` |
| Enviar, enviada | `PaperPlaneTiltIcon` |
| Historial | `ClockCounterClockwiseIcon` |
| Buscar | `MagnifyingGlassIcon` |
| Cliente | `UserIcon` |
| Anular, anulada | `ProhibitIcon` |
| Reenviar | `ArrowsClockwiseIcon` |
| Alerta / error | `WarningIcon` / `WarningCircleIcon` |
| Cerrar sesión | `SignOutIcon` |
| Agregar / quitar / corregir | `PlusIcon` / `TrashIcon` / `PencilSimpleIcon` |
| Ítems / notas (etiquetas de sección) | `ListBulletsIcon` / `NotePencilIcon` |
| Cerrar / listo / éxito / info | `XIcon` / `CheckIcon` / `CheckCircleIcon` / `InfoIcon` |
| Cargando / generando | `SpinnerGapIcon` / `HourglassMediumIcon` |
| Ver / ocultar contraseña | `EyeIcon` / `EyeSlashIcon` |
| Login | `LockIcon` |
| Conexión con Google | `CloudCheckIcon` |
| Más acciones / filtros | `DotsThreeVerticalIcon` / `FunnelIcon` |
| Correo / teléfono / documento | `EnvelopeIcon` / `PhoneIcon` / `IdentificationCardIcon` |
| Vacío / sin conexión | `FileTextIcon` / `CloudSlashIcon` |
| Navegación | `CaretDownIcon` `CaretLeftIcon` `CaretRightIcon` `ArrowLeftIcon` |

---

## 9. Animación

- Solo transiciones cortas, de **150 a 200 ms** `ease-out`: color, borde, opacidad y aparición de menús, toasts y diálogos (opacidad + 4 px de desplazamiento).
- El estado **escuchando** del micrófono puede pulsar (anillo, 1.4 s en bucle).
- Los spinners giran (`animate-spin`) y el skeleton pulsa.
- Todo respeta `prefers-reduced-motion: reduce`: se anulan animaciones y transiciones (regla global en `globals.css`; en componentes se usa `motion-safe:`).

---

## 10. Microcopia (es-PE, profesional y cercano)

| Contexto | Texto |
|---|---|
| Botón principal del formulario | **Generar PDF** |
| Generando | Botón en estado cargando "Generando el PDF…" + debajo "Generando el PDF… puede tardar unos segundos." (el formulario queda bloqueado) |
| Vista previa | Título "Revisa y envía" · **Enviar a {correo}** · **Corregir** · **Descartar** · "Abrir PDF en Drive" · "Si no ves el PDF, ábrelo en Drive. La vista previa necesita tu sesión de Google en este navegador." |
| Confirmar enviar | "¿Enviar la cotización?" + "Enviaremos la cotización COT-2026-0012 con el PDF adjunto a {correo}." → **Enviar** / **Cancelar** |
| Confirmar corregir | "¿Corregir la cotización?" + "Anularemos la cotización COT-2026-0012 (seguirá en tu historial) y volverás al formulario con los mismos datos. Al generar de nuevo tendrá otro número." → **Anular y corregir** (peligro) / **Cancelar** |
| Éxito al enviar | Título "Cotización enviada" · "Listo. Enviamos la cotización COT-2026-0012 a cliente@correo.com." · "El PDF también quedó guardado en tu Drive." → **Nueva cotización** · "Abrir PDF en Drive" · "Ver historial" |
| Confirmar reenviar (historial) | "¿Reenviar la cotización?" + "Enviaremos otra vez la cotización COT-2026-0012 con el PDF adjunto a: {correo}" (+ "Ya la reenviaste 2 veces." si aplica) → **Reenviar** / **Cancelar** |
| Toasts del historial | "Listo. Enviamos la cotización COT-2026-0012 a {correo}." · "Reenviamos la cotización COT-2026-0012 a {correo}." · "Anulamos la cotización COT-2026-0012." |
| Errores de cotización (`lib/errores.ts`) | Ya enviada: "Esta cotización ya fue enviada." · Tiempo agotado: "Google tardó demasiado. Revisa la hoja antes de reintentar." · Genérico: "Algo salió mal. Inténtalo de nuevo en unos minutos." |
| Confirmar anular | "¿Anular la cotización COT-2026-0012? Seguirá en tu historial, pero ya no podrás enviarla." → **Anular cotización** / **Cancelar** |
| Confirmar descartar | "¿Descartar esta cotización? Se perderán los cambios." → **Descartar** / **Seguir editando** |
| Error de campo | "Escribe un correo válido, por ejemplo nombre@correo.com." |
| Error de cantidad | "La cantidad debe ser mayor que cero." |
| Historial vacío | "Aún no hay cotizaciones" + "Crea la primera en menos de un minuto." → **Nueva cotización** |
| Sin resultados | "No encontramos cotizaciones con esa búsqueda." |
| Error de conexión | "No pudimos conectar. Revisa tu internet e inténtalo de nuevo." → **Reintentar** |
| Cuota de correo | "Llegaste al límite diario de correos de Gmail. La cotización quedó guardada; envíala mañana." |
| Dictado | "Escuchando… habla con normalidad." · "No escuchamos nada. Toca el micrófono e inténtalo otra vez." · "Activa el permiso del micrófono en tu navegador." · "Usa el micrófono de tu teclado para dictar." |
| Login | Título "Ingresa tu contraseña" · ayuda "Este cotizador es privado." · botón **Entrar** ("Entrando…") · "Escribe tu contraseña." · "Contraseña incorrecta. Intenta de nuevo." · demasiados intentos (429): "Demasiados intentos. Espera un minuto." |
| Portada | `/` lleva directo a "Nueva cotización" (la portada provisional de la Fase 4 ya no existe). Encabezado: **Nueva cotización** · **Historial** · **Cerrar sesión** |
| Formulario | Título "Nueva cotización" · "Elige el cliente, agrega los ítems y genera el PDF." · "Aún no agregaste ítems. Búscalos en el catálogo o agrega una línea libre." · "Escribe un número, por ejemplo 2.5." · "Para generar, falta: …" · **Mostrar qué falta** · "Guardamos a {nombre} en tus clientes." · "Recuperamos tu borrador." |

Reglas: tratar de "tú"; frases cortas; verbos concretos en los botones; sin tecnicismos ("no pudimos conectar", no "error 500"). Nunca "factura", "comprobante" ni "garantizado".

---

## 11. No hacer

- No usar emojis como iconos ni iconos que no sean de Phosphor (salvo los propios justificados en la sección 8).
- No usar gradientes, sombras pesadas ni sombras fuera de menús, toasts y diálogos.
- No usar más de 2 familias tipográficas (hoy se usa 1).
- No poner hex sueltos en componentes: solo tokens. Excepciones: el correo HTML y la guía de Docs.
- No usar texto gris claro que falle AA, ni placeholders como única etiqueta.
- No usar botones píldora, salvo el micrófono circular.
- No señalar un estado solo con color.
- No hacer objetivos táctiles de menos de 44 px.
- No agregar modo oscuro, landing pública, roles, pagos ni métricas.
- No usar las palabras "factura", "boleta", "comprobante" ni "garantizado". No ocultar si los precios incluyen IGV.
