# Product

> Contexto de diseño del sitio de Axs: la página de la empresa que vende los sitios. Sale de `docs/modelo-de-negocio.md`, del diseño
> del alta con vista previa (`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`, sección 14) y de
> `docs/anti-ia-principios.md`. Lo que no dicen esos documentos está marcado como **(inferido)**. Los encabezados quedan en inglés
> porque los lee la herramienta de diseño.

## Register

brand

## Users

- **Quien arma su sitio:** una persona o un negocio de Formosa que todavía no es cliente. Llega desde un enlace o una búsqueda, arma
  su sitio con cuatro preguntas, lo ve con siluetas y lo paga ahí mismo (diseño del alta, sección 1). No tiene cuenta y no sabe qué es
  un CMS **(inferido)**.
- **Quien la atiende:** Axs, que dio de alta a un cliente con el mismo mecanismo o contesta la consulta de un sitio a medida.
- Mira sobre todo desde el celular **(inferido** del pedido mobile-first que vale para todos los sitios).

## Product Purpose

La cara pública de Axs. Este proyecto (el 6) deja solo el marco común: tipografía, paleta, una cabecera y un pie mínimos y el 404.
El recorrido del alta vive en `/alta/**` y las demás páginas son del proyecto 7. El marco lleva siempre el botón de arrepentimiento,
en la cabecera y en el pie (Resolución 424/2020).

Éxito: que quien paga sepa en cada pantalla dónde está, cuánto paga y cómo arrepentirse.

## Brand Personality

- **Clara, directa, de oficio.** Habla como una persona que sabe del tema y no necesita adornarlo: voseo, frases cortas, sin verbos
  de relleno **(inferido** del modelo de negocio y de la voz de los otros sitios).
- Distinta de los sitios que vende: ninguna fuente, paleta ni radio de un molde ni de Sabrina, para no parecerse a ninguno de ellos.

## Brand Calibration

### Axs

- **Diales.** Variación baja (una sola familia tipográfica y una sola paleta; el interés viene de la jerarquía y del aire, no de
  recursos), motion bajo (solo el cambio de paso del alta: opacidad y 8 px, 180 ms, ease-out, apagado con `prefers-reduced-motion`) y
  densidad baja. Regla base: cuando haya duda, quitar.
- **Paleta (D30).** Azul cobalto (`#2346B8`) sobre gris frío (`#F4F5F7`), superficie blanca y texto casi negro (`#151A22`): un solo
  acento, lejos del crema con bronce. Los valores viven en `lib/paleta.ts`, armados con `armarPaletaDelCatalogo` (los tokens del
  catálogo, así el proyecto 7 puede usar secciones de la biblioteca), y un test fija el AA de la matriz. Valores de partida que la
  tarea de diseño ajusta con capturas.
- **La trampa de esta paleta.** Un azul con gris frío se desliza solo hacia el tablero de empresa de software: degradés azul y
  violeta, brillos, tarjetas flotantes. Nada de eso. El azul va en el enlace, el botón y el foco, y en nada más.
- **Tipografía: Bricolage Grotesque (D30).** Una sola familia variable en todos sus pesos, para títulos y texto
  (`lib/fuentes.ts`, por `--fuente-titulos` y `--fuente-texto`). Los títulos van en peso 600 a 700 con el tracking cerrado; el
  texto, en 400 y 500. Una familia sola es una decisión, no una falta: la jerarquía sale del peso y del tamaño.
- **Radios y cabecera.** `--radio-sm` 6px, `--radio-lg` 14px y `--radio-pill`, y la cabecera en el flujo de la página, no fija:
  arriba no tapa nada, y el botón de arrepentimiento queda en la primera pantalla sin ocupar un lugar fijo.

## Anti-references

- La web «cálida» genérica de IA: fondo crema, acentos bronce u ocre, texto espresso.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- El sitio de una empresa de software: degradés, brillos, un héroe con tres tarjetas iguales debajo.
- Eyebrows en mayúsculas espaciadas; numeritos de sección; cues de scroll; tiras de hora o clima.
- Un banner de cookies, un chat flotante o cualquier rastreador de terceros: el sitio no tiene ninguno.
- Em-dash en cualquier texto visible.

## Design Principles

1. **Quien paga ve siempre lo que necesita:** el botón de arrepentimiento y las condiciones están en el marco, no en una página
   que alguien tiene que encontrar.
2. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
3. **Cada animación se justifica en una frase** (anti-IA, sección 5).
4. **Ningún texto en un `.tsx`:** todo sale de `lib/textos.ts` o del CMS; un test lo exige.
5. **Una sola voz visual por página:** un acento, un sistema de radios, una tipografía.

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio (`app/globals.css`).
- La paleta pasa AA (4,5:1) en todo texto sobre todo fondo, y en el texto sobre el acento (un test lo mide).
- Controles táctiles de 44px como mínimo, también el botón de arrepentimiento y los enlaces del pie.
- Foco visible en todo enlace; un enlace para saltar la cabecera.
- Largo de línea del texto entre 65 y 75 caracteres (anti-IA, sección 2).
