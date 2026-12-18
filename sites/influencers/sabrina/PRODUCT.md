# Product

> Contexto de diseño del sitio de Sabrina. Sale de `docs/PRD-DEFINITIVO-sabrina.md` y de
> `docs/anti-ia-principios.md` (las reglas que valen para todos los sitios); lo que no dicen esos
> documentos está marcado como **(inferido)**. La calibración propia de esta marca (diales, paleta
> y tipografía) vive acá, en «Brand Calibration»: se separó de `docs/anti-ia-principios.md` para que
> ese documento valga para cualquier sitio. Los encabezados quedan en inglés porque los lee la
> herramienta de diseño.

## Register

brand

## Users

- **Quien visita el sitio:** marcas que buscan a Sabrina por lo que ofrece ("Servicios para
  marcas (Pack)" en la estructura del PRD, sección 6). Llegan a ver qué hace y qué ofrece, y la
  contactan (WhatsApp fijo y contacto en esa misma estructura). Que sean también emprendedoras
  de Formosa que buscan capacitaciones y encuentros es **(inferido** de la descripción del sitio
  (`seo.descripcion`, que sale del CMS y se arma en `lib/metadatos.ts` para el `generateMetadata` de
  `app/(sitio)/layout.tsx`), no de los dos documentos).
- **Quien edita el contenido:** Sabrina, desde el panel del CMS. Cambia textos, precios y fotos;
  la estructura y el diseño son trabajo de Axs (PRD, secciones 4 y 13).
- El público mira el sitio sobre todo en el celular **(inferido** del pedido "mobile-first" del
  PRD, sección 6).

## Product Purpose

El sitio personal de Sabrina, creadora de contenido en Formosa (Formosa: anti-IA, sección 6;
"creadora de contenido": README del cambio de reels). Muestra quién es,
lo que hace (sus pilares), lo que ofrece a las marcas (el pack), cómo trabaja, sus experiencias y
eventos, testimonios, marcas con las que trabajó y preguntas frecuentes, y cierra con el
contacto (PRD, sección 6, "Estructura").

Es además el primer sitio a medida de la plataforma Axs: todo el contenido llega del CMS y la
clienta lo edita sola, sin tocar código (PRD, secciones 1 y 13).

Éxito: que una marca entienda lo que Sabrina hace y la contacte **(inferido** de la estructura,
que termina en contacto y WhatsApp fijo); Lighthouse alto, mobile-first y sin "tells" de IA
(PRD, sección 13).

## Brand Personality

- **Elegante, femenina, aireada** (PRD, sección 6, "Diseño"; Brand Calibration, más abajo).
- Paleta rosa y marrón, propia e intencional, con un solo acento para toda la página (Brand
  Calibration; anti-IA, secciones 1 y 3).
- Fotos grandes y reales como protagonistas (PRD, sección 6; anti-IA, sección 4).
- Motion sutil y motivado, nunca cinematográfico ni recargado (Brand Calibration; anti-IA, sección 5).
- Densidad muy baja: mucho espacio en blanco, secciones que respiran (Brand Calibration).
- Copy humano y local: nombres de Formosa, números orgánicos, sin verbos de relleno (anti-IA,
  sección 6).
- Emoción buscada: cercanía y confianza **(inferido** del tono "crecer desde un lugar auténtico"
  de la descripción del sitio, `seo.descripcion`, que llega por `app/(sitio)/layout.tsx`).

## Brand Calibration

Lo que antes estaba en `docs/anti-ia-principios.md` como si fuera de todos los sitios y es solo de
esta marca. Las reglas generales (un acento, tells prohibidos, layout, motion, copy) siguen en ese
documento.

- **Diales.** Variación baja a media (layouts limpios y respirados, no caóticos), motion bajo
  (sutil y motivado, nunca cinematográfico recargado) y densidad muy baja (mucho espacio en blanco,
  secciones que respiran, paddings generosos). Regla base: cuando haya duda, quitar.
- **Paleta rosa y marrón.** Dos paletas del molde `sabrina`, las dos con un solo acento: **Rosa**
  (la de hoy: acento rosa `#D98BA0`, marrón `#6E4B3A` para el texto secundario y las sombras
  tintadas, y el texto principal en un marrón casi negro) y **Frambuesa** (el rosa pasa a ser el
  color de la página, acento frambuesa profundo `#AE3E65` y marrones de cacao que tiran al rosa).
  Los valores viven en `packages/secciones/src/paletas/sabrina.ts`.
- **La trampa de esta paleta.** Si el rosa y el marrón se deslizan hacia fondo crema o beige casi
  blanco con acentos bronce, arcilla u ocre y texto espresso (`#f5f1ea`, `#faf7f1`, `#b08947`,
  `#b6553a`), la marca se vuelve invisible: es la paleta de todas las webs "cálidas" de IA. Los
  rosas y los marrones son específicos e intencionales, con saturación real, y la calidez la cargan
  el acento, la tipografía y las fotos, no un fondo crema.
- **Tipografía: Cormorant Garamond y Mulish.** Un serif delicado para los títulos, justificado por
  el carácter elegante y femenino de la marca, y un sans para el texto. Se cargan con `next/font` y
  entran a las secciones por `--fuente-titulos` y `--fuente-texto`. Para enfatizar una palabra de un
  título, itálica de la misma fuente.
- **Radios y tema.** Un solo sistema de bordes suaves (`--radio-sm` 12px, `--radio-md` 16px,
  `--radio-lg` 20px y `--radio-pill`) y un solo tema, claro, en toda la página.

## Anti-references

Lo que el sitio no tiene que parecer (anti-IA, secciones 1, 4 y 7):

- La web "cálida" genérica de IA: fondo crema o beige casi blanco, acentos bronce u ocre y texto
  espresso.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- Eyebrows en mayúsculas espaciadas arriba de cada sección; numeritos de sección (01 / 02 / 03).
- Tres tarjetas iguales en fila; tarjeta dentro de tarjeta.
- La misma familia de layout repetida en secciones seguidas (máximo dos "imagen + texto"
  seguidas).
- Pills o etiquetas encima de las fotos: la leyenda va debajo, fuera de la imagen.
- Cues de scroll, tiras de ciudad, hora o clima, puntitos de estado decorativos, labels de
  versión, falsos screenshots hechos con `<div>`, SVG dibujados a mano, líneas de grilla
  decorativas.
- Gradiente en el texto, glow violeta o azul, sombras negras o duras.
- Em-dash en cualquier texto visible.

## Design Principles

1. **Cuando dudes, quitá, no agregues** (Brand Calibration; anti-IA, sección 0).
2. **Cada animación se justifica en una frase:** comunica jerarquía, secuencia o respuesta. Si no,
   va afuera (anti-IA, sección 5).
3. **Lo real es protagonista:** sus fotos y su material, en grande (PRD, sección 6; anti-IA,
   sección 4).
4. **El contenido es de ella, el diseño es de Axs:** nada visible se escribe en el código; todo
   llega del CMS (PRD, secciones 4 y 12).
5. **Una sola voz visual en toda la página:** un acento, un sistema de radios, un tema claro
   (anti-IA, sección 3).

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio: todo el movimiento colapsa a estático (anti-IA, sección
  5; PRD, sección 13 para el hero).
- Largo de línea del texto entre 65 y 75 caracteres (anti-IA, sección 2).
- Nivel de conformidad: WCAG 2.1 AA **(inferido;** los documentos no fijan un nivel. El código ya
  calibra el rosa de texto chico a 5.4:1 sobre el fondo para pasar AA).
- Controles táctiles de 44px como mínimo **(inferido** de los controles existentes del hero).
