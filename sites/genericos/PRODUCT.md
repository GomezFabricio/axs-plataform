# Product

> Contexto de diseño de la aplicación genérica: los sitios del plan genérico, molde por molde. Sale de
> `docs/modelo-de-negocio.md`, del diseño del molde de marca personal
> (`docs/auditoria/cambios/2027-01-feat-molde-marca-personal/diseño.md`) y de `docs/anti-ia-principios.md` (las reglas que
> valen para todos los sitios). Lo que no dicen esos documentos está marcado como **(inferido)**. La calibración de cada
> molde vive acá, en «Brand Calibration». Los encabezados quedan en inglés porque los lee la herramienta de diseño.

## Register

brand

## Users

- **Quien visita un sitio:** el público de cada cliente. En el molde de marca personal, marcas y negocios que buscan a un
  creador de contenido, una profesional o un emprendedor para trabajar con él (diseño, sección 1). Llegan a ver quién es, qué
  hizo y cómo contactarlo.
- **Quien edita:** el cliente, desde el panel del CMS. Escribe sus textos, sube sus fotos y elige entre opciones ya diseñadas
  (variante de cada sección, orden, paleta, estilo de animación); nunca diseña (CLAUDE.md, «Principio rector»).
- El público mira el sitio sobre todo en el celular **(inferido** del pedido mobile-first que vale para todos los sitios).

## Product Purpose

Una sola aplicación para todos los sitios del plan genérico (diseño, sección 10): cada uno por su subdominio, con la
biblioteca de secciones de catálogo. Toda combinación que el panel permita tiene que verse bien, porque el cliente la elige
solo y nadie de Axs la revisa antes de publicar.

Éxito: que un sitio armado por el cliente se vea hecho a propósito para él y no como una plantilla, y que quien lo visita
lo contacte **(inferido** del cierre de cada sitio, que es el contacto y el botón de WhatsApp).

## Brand Personality

- **Marca personal:** cercana, clara, con oficio. La persona es la protagonista: su foto y su voz, no la decoración.
- Copy humano y local: nombres de Formosa, números orgánicos, voseo, sin verbos de relleno (anti-IA, sección 6).
- Distinta del plan a medida: ninguna paleta, tipografía ni radio de Sabrina, para que el plan a medida siga siendo único
  (diseño, sección 5).

## Brand Calibration

### Marca personal (`marcaPersonal`)

- **Diales.** Variación media (las variantes de cada sección cambian de verdad el armado), motion bajo (sutil y motivado,
  el estilo `suave` o `sin-animacion` que elige el cliente) y densidad baja. Regla base: cuando haya duda, quitar.
- **Paletas.** Cuatro, con nombres de paisajes de Formosa y un solo acento cada una (diseño, sección 5): `lapacho` (fucsia
  profundo sobre un blanco rosado frío), `banado` (verde de bañado sobre gris verdoso), `laguna` (azul petróleo sobre gris
  azulado) y `noche` (rosa claro sobre azul tinta, la única oscura). Las cuatro tienen valores desde la tarea 10 (D82). En las
  cuatro, los cinco colores de texto pasan 4,5:1 sobre cada fondo de la paleta, y un test lo fija (D83); los nombres de la
  franja de marcas van en `--texto-secundario`, porque en el celular miden 22 px y son texto normal. Los valores viven en `packages/secciones/src/paletas/marcaPersonal.ts` y la aplicación los pone en `<html>`.
- **La trampa de estas paletas.** Ninguna puede deslizarse hacia el fondo crema con acento bronce, ocre o arcilla: es la
  paleta de todas las webs «cálidas» de IA (anti-IA, sección 1). La oscura obliga a que nada asuma un fondo claro.
- **Tipografía: Newsreader y Schibsted Grotesk.** Una serif de texto con cortes ópticos e itálica real para los títulos y una
  grotesca para el texto (`lib/tipografias.ts`, por `--fuente-titulos` y `--fuente-texto`). Para enfatizar una palabra de un
  título, itálica de la misma fuente. Newsreader está en la lista de reflejos de la skill de diseño: para comparar, el
  muestrario dibuja una pareja alternativa con `&tipografia=alternativa` (Bricolage Grotesque y Literata,
  `lib/tipografiaAlternativa.ts`). Cuál queda lo decide Fabricio (D83).
- **Radios y cabecera.** `--radio-sm` 6px, `--radio-lg` 14px y `--radio-pill` (más contenidos que los de Sabrina), y la
  cabecera en el flujo de la página, no fija: son de tres a seis secciones y sin menú (D41). Valores de partida que la tarea de
  diseño ajusta con capturas.

## Anti-references

Lo que un sitio genérico no tiene que parecer (anti-IA, secciones 1, 4 y 7):

- Una plantilla: la misma página para todos con otro nombre arriba.
- La web «cálida» genérica de IA: fondo crema, acentos bronce u ocre, texto espresso.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- Eyebrows en mayúsculas espaciadas arriba de cada sección; numeritos de sección.
- Tres tarjetas iguales en fila; tarjeta dentro de tarjeta.
- Pills o etiquetas encima de las fotos; cues de scroll; tiras de hora o clima; SVG dibujados a mano.
- Gradiente en el texto, glow violeta o azul, sombras negras o duras.
- Em-dash en cualquier texto visible.

## Design Principles

1. **Toda combinación del panel se ve bien:** cada sección con cada variante, cada paleta, el contenido mínimo, el máximo y
   sin fotos (el muestrario existe para comprobarlo).
2. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
3. **Cada animación se justifica en una frase** (anti-IA, sección 5).
4. **El contenido es del cliente, el diseño es de Axs:** nada visible se escribe en el código; todo llega del CMS. Los únicos
   textos de la aplicación (el 404 y la vista previa que venció) viven en `lib/textosDeLaAplicacion.ts`.
5. **Una sola voz visual por página:** un acento, un sistema de radios, una modalidad (clara u oscura).

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio, y el estilo `sin-animacion` hace lo mismo (`app/globals.css`).
- Cada paleta pasa AA (4,5:1) en el texto chico y en el texto sobre el acento (diseño, sección 5; un test lo mide).
- Largo de línea del texto entre 65 y 75 caracteres (anti-IA, sección 2).
- Controles táctiles de 44px como mínimo **(inferido** de los botones del paquete).
