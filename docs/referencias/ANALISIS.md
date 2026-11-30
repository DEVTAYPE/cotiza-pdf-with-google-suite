# Análisis de referencias

Tres imágenes en `docs/referencias/`; no hay `urls.md`. Solo se toman estructura, jerarquía, patrones e interacción. Colores, marcas, ilustraciones y textos **no** se copian. Los hex son estimaciones, como dato.

---

## 1. `example-mobile-elements-compact.jpg`: onboarding móvil de un asistente (3 pantallas)

**Estructura**
- Una columna, márgenes laterales de ~20 px. Orden: barra superior (botón atrás circular + indicador de pasos segmentado) → ilustración → título → subtítulo → contenido → CTA fija abajo.
- El CTA ocupa todo el ancho y queda en la zona del pulgar, separado ~24 px del borde inferior.
- Grilla de opciones de 2 columnas con tarjetas cuadradas, gap de ~8 px.

**Tipografía**
- Sans geométrica. Título de 28–32 px en peso medio, con la segunda línea resaltada en color. Subtítulo de 13–14 px en gris medio.
- En las tarjetas, dos líneas: la primera en semibold oscura y la segunda en regular gris.
- No muestra números relevantes.

**Color (estimado)**
- Fondo con degradado lavanda/azul muy claro (#EEF1FA → #F7F3EF). Tarjetas #F2F4F8. Texto #1A1F2B. Acento azul #3B6FD8. CTA casi negro #14161C.

**Componentes**
- CTA tipo píldora oscura con flecha en un círculo a la derecha.
- Tarjetas-opción con icono pequeño de color arriba a la izquierda, sin borde, fondo tenue y radio de ~12 px.
- Barra de progreso fina con texto "un momento…" debajo.
- Indicador de pasos en segmentos (activo más largo y oscuro). Botón atrás circular de 32 px.
- No se ven inputs, errores, toasts ni diálogos.

**Espaciado y densidad**
- Baja densidad, mucho aire vertical. Bloques separados por 24–32 px.

**Detalles que vale la pena adaptar**
- CTA principal de ancho completo, anclado abajo en móvil (zona del pulgar).
- Tarjeta con título fuerte + línea secundaria gris: sirve para las tarjetas del historial y las opciones de autocompletar.
- Estado de espera con barra y una frase corta (al generar el PDF).
- Indicador de pasos segmentado: sirve para el flujo cotización → vista previa → envío.

---

## 2. `example-pdf-generated.jpg`: plantilla de cotización (documento A4)

**Estructura**
- Hoja vertical con márgenes de ~2 cm. Orden: título centrado con logo → bloque de dos columnas (destinatario a la izquierda; número y fecha a la derecha, con etiquetas alineadas a la derecha) → "preparado por" → tabla de ítems → abajo, condiciones a la izquierda y totales a la derecha → línea de firma → agradecimiento centrado → contacto alineado a la derecha.
- La tabla ocupa todo el ancho: descripción ancha a la izquierda; cantidad, precio unitario e importe en columnas angostas.

**Tipografía**
- Serif (tipo Cambria) en todo el documento. Título de ~20 pt en color. Cuerpo de ~10 pt.
- Etiquetas ("To:", "Quote No.:", "Total") en color de acento y semibold. Valores en negro regular.
- Números alineados al centro en las columnas, sin cifras tabulares (se desalinean).

**Color (estimado)**
- Blanco #FFFFFF. Acento rojo #D9262B (título, encabezado de tabla, etiquetas). Texto #1A1A1A. Líneas en rojo claro #F0A6A6.

**Componentes**
- Encabezado de tabla con banda de color sólido y texto blanco. Filas sin bordes y con aire.
- Totales con líneas finas arriba y abajo. El último total (a pagar) en color.
- Lista numerada de términos. Línea de firma.

**Espaciado y densidad**
- Media: filas de ~22 pt; bloques separados por ~24 pt.

**Detalles que vale la pena adaptar**
- Cabecera en dos columnas: datos del cliente a la izquierda, número y fechas a la derecha.
- Encabezado de tabla sombreado (en nuestro caso, gris muy tenue con texto oscuro, no una banda saturada).
- Totales alineados a la derecha, con el total final destacado.
- Condiciones a la izquierda, al lado de los totales, para aprovechar el ancho.
- **Evitar:** el documento menciona "invoice" y usa "tax" sin aclarar si los precios lo incluyen. Nosotros nunca decimos factura ni comprobante, y siempre mostramos la nota de IGV.

---

## 3. `example-web-ui.jpg`: formulario web de solicitud en escritorio

**Estructura**
- Contenedor centrado (~1100 px) con barra superior: logo a la izquierda, enlaces al centro, CTA a la derecha.
- Tres columnas: pasos (~180 px) | formulario (~520 px) | panel decorativo (~180 px).
- El formulario va en una tarjeta con secciones. Cada sección tiene icono + título + subtítulo gris, campos en una grilla de 2 columnas (a veces 4: país, ciudad, estado, código) y un divisor entre secciones.

**Tipografía**
- Sans geométrica. Títulos de sección de ~15 px, con una palabra en regular y otra en semibold. Labels de 12–13 px en semibold oscuro, encima del campo. Placeholder gris claro.
- Números (teléfono, código postal) en la misma fuente, sin tabular.

**Color (estimado)**
- Fondo #FFFFFF, tarjeta con borde #ECECEC. Inputs con relleno gris #F3F3F4 sin borde. Texto #111111. Acento violeta #9B30D9. Paso completado en verde #22C55E. Aviso con fondo ámbar #FFF8E6 y borde #F2D58A. CTA negro #0B0B0B.

**Componentes**
- Inputs con relleno, sin borde, radio de ~6 px y altura de ~32 px. No se ven estados de foco ni de error.
- Pasos verticales con estado completado (borde verde), actual y pendiente (atenuado).
- Aviso en línea de una sola frase, con fondo tenue y borde del mismo tono.
- Botón de envío de ancho completo al final del formulario.

**Espaciado y densidad**
- Media: gap de ~16 px entre campos y de ~32 px entre secciones. Etiqueta a 6 px del campo.

**Detalles que vale la pena adaptar**
- Encabezado de sección con icono + título + ayuda corta.
- Grilla de 2 columnas en escritorio que pasa a 1 en móvil. Campos cortos (número de documento, teléfono) agrupados.
- Aviso en línea para mensajes de confianza o privacidad.
- Pasos con tres estados claramente distintos.
- **Evitar:** inputs sin borde y placeholder gris claro (fallan contraste y no se distinguen sobre gris), y altura de 32 px (menos de los 44 px táctiles).

---

## Contradicciones y decisión

| Tema | Referencias | Decisión |
|---|---|---|
| Forma del CTA | Píldora (1), rectángulo redondeado (3) | **Radio de 8 px en controles**, sin píldoras. Lo piden las variables de diseño. |
| Color del CTA | Casi negro (1, 3) | **Acento verde azulado** (`accent`). Un solo color de acción, con contraste AA. |
| Inputs | Relleno gris sin borde (3) | **Fondo blanco con borde de 1 px de 3:1 o más.** Accesibilidad (WCAG 1.4.11) y legibilidad al sol. |
| Fondo | Degradado (1) | **Blanco roto plano.** Sin degradados. |
| Tipografía | Geométrica (1, 3), serif (2) | **Una sans humanista con cifras tabulares** en app, PDF y correo. Los montos deben alinearse. |
| Encabezado de tabla del PDF | Banda saturada (2) | **Gris muy tenue con texto oscuro.** Sobrio, imprime bien en blanco y negro. |

Justificación: es una herramienta de trabajo que se usa con una mano y a veces al sol. Mandan la legibilidad, el contraste y la velocidad. Por eso se toman de las referencias el orden y la jerarquía, no su estética decorativa.
