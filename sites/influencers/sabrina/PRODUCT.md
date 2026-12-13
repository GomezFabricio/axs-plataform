# Product

> Contexto de diseño del sitio de Sabrina. Sale de `docs/PRD-DEFINITIVO-sabrina.md` y de
> `docs/anti-ia-principios.md`; lo que no dicen esos documentos está marcado como **(inferido)**.
> Los encabezados quedan en inglés porque los lee la herramienta de diseño.

## Register

brand

## Users

- **Quien visita el sitio:** marcas que buscan a Sabrina por lo que ofrece ("Servicios para
  marcas (Pack)" en la estructura del PRD, sección 6). Llegan a ver qué hace y qué ofrece, y la
  contactan (WhatsApp fijo y contacto en esa misma estructura). Que sean también emprendedoras
  de Formosa que buscan capacitaciones y encuentros es **(inferido** de la descripción del sitio
  en `app/layout.tsx`, no de los dos documentos).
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

- **Elegante, femenina, aireada** (PRD, sección 6, "Diseño"; anti-IA, encabezado).
- Paleta rosa y marrón, propia e intencional, con un solo acento para toda la página (anti-IA,
  secciones 1 y 3).
- Fotos grandes y reales como protagonistas (PRD, sección 6; anti-IA, sección 4).
- Motion sutil y motivado, nunca cinematográfico ni recargado (anti-IA, secciones 0 y 5).
- Densidad muy baja: mucho espacio en blanco, secciones que respiran (anti-IA, sección 0).
- Copy humano y local: nombres de Formosa, números orgánicos, sin verbos de relleno (anti-IA,
  sección 6).
- Emoción buscada: cercanía y confianza **(inferido** del tono "crecer desde un lugar auténtico"
  de la descripción del sitio en `app/layout.tsx`).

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

1. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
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
