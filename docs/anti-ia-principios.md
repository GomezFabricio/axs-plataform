# Reglas anti-IA para todos los sitios

*Destilado de las skills Impeccable, taste-skill y Emil Kowalski, filtrado para los sitios que arma Axs. Este documento tiene solo las reglas que valen para todo sitio, de cualquier clienta y de cualquier molde. La calibración de cada marca (diales, paleta, tipografía) vive en el `PRODUCT.md` de su sitio: la de Sabrina está en `sites/influencers/sabrina/PRODUCT.md`.*

---

## Qué hace cumplir el panel y qué no

El panel y el servidor hacen cumplir algunas de estas reglas por construcción: la clienta elige entre opciones ya diseñadas, y lo que no se puede mostrar bien no se puede guardar, tampoco por la API (`docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/diseño.md`, sección 6). El resto lo cumple quien diseña el molde, la sección o el sitio, y lo vigilan los tests de cada paquete.

| Regla | Quién la hace cumplir |
|---|---|
| Un solo acento de color, igual en toda la página | La paleta. Cada paleta define un acento y sus neutros; la clienta elige una paleta del molde y nunca un color. Un test mide el contraste del texto chico de cada paleta (4,5:1); los botones de la paleta rosa de hoy dan 2,58:1 y su seguimiento está pendiente (D95 del cambio origen). |
| Sombras tintadas, nunca negras | La paleta (`tinteDeSombra`). |
| Una paleta de un molde genérico pinta solo lo que piden las secciones | La paleta escribe solo los tokens del catálogo (`TOKENS_DEL_CATALOGO`, que salen de una base de 24 valores con `armarPaletaDelCatalogo`), nunca los de las exclusivas de un sitio a medida. Un test de `packages/secciones` falla si una sección de catálogo o un básico pide otro token. |
| Todo sitio ofrece al menos una paleta oscura | El molde (o el sitio a medida) la lista entre sus paletas; un test falla si un molde no tiene ninguna (`docs/modelo-de-negocio.md`). |
| No más de dos secciones visibles seguidas de la misma familia de diseño | El servidor, al publicar (regla 5). Cada variante declara su familia por cómo se ve. |
| Íconos de una librería, no dibujados a mano | El servidor: el ícono es de una lista cerrada de Phosphor (regla 7). |
| Largos de título y de texto que el diseño soporta | El servidor, en cada guardado (regla 9). |
| Motion sutil, un estilo para todo el sitio, `prefers-reduced-motion` obligatorio | El estilo de animación del sitio (`suave` o `sin-animacion`) y `useSeMueve`, la única función que pregunta si algo se mueve. |
| Todo enlace es `https://` o una acción | El servidor (regla 8). |
| Frame-sequence, canvas y video por tramos solo en las secciones de lujo del plan a medida | `armarMolde` rechaza el lujo en un molde genérico, la regla 1 no deja sumarlo a un sitio genérico y las secciones salen por su propia entrada (`@axs/secciones/lujo`), que la aplicación genérica no puede importar (un test lo vigila). |
| Un precio en promoción no lleva porcentaje | La sección: el contrato trae el precio y la promoción vigente, nunca un porcentaje, y `Precio` dibuja el tachado. |
| Una sección de catálogo no nombra una fuente, un color ni un texto visible | Los tests de `packages/secciones` y de cada sitio. |

Lo que no hace cumplir ningún panel (copy, fotos, hero, eyebrows, tells) depende de quien arma el sitio y del criterio del skill de diseño.

---

## 0. Calibración

Cada sitio fija sus diales en su `PRODUCT.md`: variación, motion y densidad. No usar la configuración agresiva por defecto de las skills de diseño. Sin una calibración propia, partir de variación baja a media, motion bajo y densidad baja.

Regla base: cuando haya duda, quitar, no agregar.

---

## 1. La trampa del color "cálido"

El cliché de IA de 2026 para marcas cálidas, femeninas o artesanales es **fondo crema o beige casi blanco, acentos bronce, arcilla u ocre y texto espresso**. Familias de color prohibidas como default: fondos tipo `#f5f1ea`, `#faf7f1`, `#efeae0`; acentos tipo `#b08947`, `#b6553a`, `#9c6e2a`. Si la paleta de un sitio se desliza hacia ahí, la marca se vuelve invisible: todas las webs "cálidas" de IA usan esa paleta.

Cómo evitarlo: que los colores de cada paleta sean **específicos e intencionales** (tonos elegidos con saturación real, no un crema casi blanco genérico). La calidez la cargan el acento, la tipografía y las fotos, no un fondo crema por defecto. Elegir los colores propios de la marca y bloquearlos para toda la página. Toda paleta nueva de un molde pasa por esta regla antes de ofrecerse.

---

## 2. Tipografía

- **Prohibido Inter** como fuente de texto (es el tell número uno de IA).
- **Cuidado con el serif "creativo":** el reflejo "marca elegante = serif" es de los tells más detectados. Si se usa serif, que sea uno **específico y no cliché**; prohibidos `Fraunces` e `Instrument Serif` (los dos serifs favoritos de la IA). Un serif delicado para títulos puede funcionar, pero hay que justificarlo; si no, un sans display.
- Emparejar fuentes **por contraste** (serif y sans, o una sola familia en varios pesos). Nunca dos sans parecidas.
- Para enfatizar una palabra en un título: itálica o bold de **la misma** fuente, no un serif suelto en un título sans.
- Largo de línea de texto: 65 a 75 caracteres como máximo.
- La tipografía la fija el sitio con dos variables (`--fuente-titulos` y `--fuente-texto`); la clienta no la elige y una sección de catálogo nunca nombra una fuente.

---

## 3. Color

- **Un solo acento**, usado igual en toda la página (lock). Nada de un CTA de un color en una sección y un badge de otro en otra.
- Nada de **gradiente en el texto** ni de glow violeta o azul de IA.
- Sombras **tintadas al tono del fondo**, muy difusas y suaves. Nunca negro puro (`#000`) ni sombras duras.
- Un solo sistema de bordes redondeados para toda la página (todo suave, con un radio coherente).
- Una sola modalidad de tema por página: no invertir secciones a media página. Una paleta oscura oscurece la página entera, nunca una sección suelta. Cada molde genérico y cada sitio a medida ofrecen al menos una paleta oscura, y con ella ninguna sección asume un fondo claro: sombras, bordes y siluetas salen de los tokens.

---

## 4. Layout

- **Hero disciplinado:** entra completo en pantalla. Máximo 4 elementos de texto (etiqueta opcional, título de 2 líneas o menos, subtexto corto de 20 palabras o menos, CTA). Nada de mini-tagline bajo el CTA ni tira de "usado por" dentro del hero.
- **Eyebrow con moderación:** la etiqueta en mayúsculas espaciadas arriba de CADA sección es un tell clásico. Máximo una cada tres secciones. En general, alcanza con el título.
- **Nada de numeritos de sección** (01 / 02 / 03) como decoración.
- **Nada de tres tarjetas iguales** en fila. Las cards, con moderación: agrupar con espacio en blanco o líneas finas, nunca tarjeta dentro de tarjeta.
- **No más de dos secciones visibles seguidas de la misma familia de layout.** Cada variante de sección declara su familia por cómo se ve (`imagenYTexto`, `citas`, `pasos`, `frase`, `portada`, ...). El molde de marca personal suma cuatro: `tira` (una fila de fotos o de contenidos que se desliza), `enlaces`, `cifras` y `ofertas` (las propuestas); la grilla de contenidos es de la familia `galeria`, como el mosaico de fotos. El molde de perfumes suma tres: `productos` (la grilla del catálogo), `listaDePrecios` (la lista del catálogo y los precios de las promociones) y `datos` (el local sin foto); las secciones de lujo son de la familia `escenario`. Dos "imagen y texto" seguidas se permiten; la tercera no. Con el orden de las secciones en manos de la clienta, esta regla la comprueba el servidor al publicar.
- **Productos sin marco de tarjeta.** En una grilla de productos, la foto va sobre `--superficie` y el texto debajo, agrupados por espacio: sin borde ni sombra por producto, así la grilla no cae en "tres tarjetas iguales en fila". Lo mismo en los destacados y las promociones.
- **Promociones sin porcentaje.** El precio anterior tachado en `--texto-tenue` y el de promoción en `--acento-texto`, debajo de la foto, con la fecha en que vence. Nada de "-20 %" en un círculo ni de etiqueta sobre la foto: es la pill que prohíbe la sección 7, y el tachado ya dice lo mismo.
- **Fotos grandes y reales** como protagonistas. El hero necesita una imagen real, no un bloque de color con texto.
- Contener el ancho (máximo de unos 1400px) y centrar. Nav en una sola línea y baja (80px o menos).

---

## 5. Motion

- Sutil y **motivado**: cada animación tiene que comunicar algo (jerarquía, secuencia, feedback). Si no se puede justificar en una frase, va afuera.
- **Regla de Emil:** si el usuario ve un elemento 100 veces por día, no se anima.
- Curvas **ease-out** (exponenciales), nada de rebote, elástico ni `linear`.
- Las entradas al hacer scroll, con `IntersectionObserver` o `whileInView`. **Nunca** `window.addEventListener('scroll')` (mata el rendimiento en mobile).
- `prefers-reduced-motion` obligatorio: todo el movimiento colapsa a estático. El estilo de animación `sin-animacion` hace lo mismo para quien lo elige en el panel.
- Animar solo `transform` y `opacity`.
- La clienta elige un estilo general para todo el sitio, no una animación por sección: así toda combinación respeta estas reglas.
- Frame-sequence, canvas scrubbing y video por tramos son solo de las secciones de lujo del plan a medida, que arma Axs. Nunca de los moldes genéricos.
- **El escenario es material, no decoración.** El video o la secuencia de una sección de lujo lleva el fondo del estudio horneado y se trata como una foto de borde a borde: el texto va siempre afuera, nunca encima del material, y no hay transparencias. Todo el material de una sección sale del mismo estudio (fondo, luz y movimiento), porque los productos van uno detrás del otro.
- **Lo que arranca solo dura poco.** El movimiento que empieza sin que nadie lo pida dura 5 segundos o menos y se queda quieto en el póster; lo que dispara la persona (siguiente, anterior, el scroll del producto estrella) no tiene ese límite. Con menos movimiento, `sin-animacion`, ahorro de datos, conexión lenta o sin material, la sección de lujo se dibuja en su versión estática con las fotos de los productos.

---

## 6. Copy y contenido ficticio

- Nombres **realistas y locales** del lugar de la clienta (Formosa, para los primeros sitios), nunca "Juan Pérez" ni marcas tipo "Acme" o "Nexus". Inventar marcas creíbles del rubro.
- Testimonios: máximo 3 líneas, con **nombre y rol** (nunca solo el nombre). Que suenen humanos.
- Números **orgánicos**, no perfectos (no "50%" ni "10.000"; sí "esa semana sumó 1.200 visitas").
- **Las cifras** (seguidores, alcance, reproducciones) se escriben como texto, tal como las dice la persona ("12,8 mil"), no como un número que el sitio redondea. Se muestran quietas: **nada de contador animado** que sube de 0 al valor, que es un tell y no comunica nada.
- **Sin verbos de relleno** ("Elevá", "Potenciá", "Revolucioná", "Sin fricción").
- **CERO em-dash (la raya larga) en toda la página.** Es el tell más violado. Usar punto, coma, paréntesis o dos puntos. Ni en títulos, ni en textos, ni en testimonios.

---

## 7. Lista rápida de "tells" prohibidos

- Cues de scroll ("Deslizá", flechita de mouse animada): el usuario ya sabe scrollear.
- Tiras de ciudad, hora o clima ("Formosa 14:23 · 24°C").
- Contadores que suben de 0 a la cifra al entrar en pantalla.
- Puntitos de estado de color decorativos en cada ítem o nav.
- Pills o etiquetas encima de las fotos (la leyenda va debajo, fuera de la imagen). Tampoco el porcentaje de descuento sobre un producto. La **leyenda de una foto ilustrativa** («Imagen ilustrativa») es un texto tenue **debajo de la foto, fuera de su caja**, nunca encima de la imagen ni dentro de una pastilla; solo la ficha de un producto suma, en una segunda línea, el detalle de por qué la foto es ilustrativa.
- Labels de versión (V0.6, BETA) fuera de un lanzamiento real.
- Falsos screenshots hechos con `<div>`.
- SVG decorativos dibujados a mano (usar íconos de librería: Phosphor).
- Líneas de "grilla" o crosshairs solo para "verse diseñado".

---

*Nota de uso: estas reglas van en el `CLAUDE.md` del proyecto y aplican al construir el sitio de cualquier clienta en Claude Code. Reforzarlas con la skill de gusto (Impeccable o taste-skill) para que se apliquen también sobre el código real. La paleta, la tipografía y los diales de cada marca son específicos de su sitio y viven en su `PRODUCT.md`.*
