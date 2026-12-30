# Product

> Contexto de diseño del sitio de Axs: la página de la empresa que vende los sitios, con la vidriera (proyecto 7) y el alta
> (proyecto 6). Sale de `docs/modelo-de-negocio.md`, del diseño del alta con vista previa
> (`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`, sección 14), del diseño de la vidriera
> (`docs/auditoria/cambios/2027-01-feat-sitio-de-axs/diseño.md`, sección 5) y de `docs/anti-ia-principios.md`. Lo que no dicen esos
> documentos está marcado como **(inferido)**. Los encabezados quedan en inglés porque los lee la herramienta de diseño.
>
> **La referencia visual es la maqueta aprobada** por Fabricio el 2026-12-29 (D63 del proyecto 7): `.superpowers/sdd/rediseno/maquetas/axs/`
> (fuera de git, `index.html`, `estilos.css` y sus capturas en `capturas/`; D63 da sus huellas). Lo que se construyó distinto de la maqueta
> está en D63 y D96 a D114, cada cosa con su razón.

## Register

brand

## Users

- **Quien mira la vidriera:** una persona o un negocio chico de Formosa, una marca personal (una nutricionista, una fotógrafa, una
  profe de pilates) o una perfumería, que quiere un sitio y no sabe cuánto cuesta ni qué le toca hacer. Llega por un enlace o una
  búsqueda, casi siempre desde el celular, y se va de la vidriera al alta con su plan y su rubro elegidos (diseño de la vidriera, sección 1).
- **Quien arma su sitio:** una persona o un negocio de Formosa que todavía no es cliente. Llega desde un enlace o una búsqueda, arma
  su sitio con cuatro preguntas, lo ve con siluetas y lo paga ahí mismo (diseño del alta, sección 1). No tiene cuenta y no sabe qué es
  un CMS **(inferido)**.
- **Quien la atiende:** Axs, que dio de alta a un cliente con el mismo mecanismo o contesta la consulta de un sitio a medida.
- Mira sobre todo desde el celular **(inferido** del pedido mobile-first que vale para todos los sitios).

## Product Purpose

La cara pública de Axs. El proyecto 6 dejó el marco común (tipografía, paleta, una cabecera y un pie mínimos, el 404) y el recorrido del
alta en `/alta/**`; el proyecto 7 suma la vidriera: el inicio, `/planes`, una página por rubro, `/a-medida`, `/contacto`, la privacidad y
el botón de arrepentimiento. Todo su contenido lo edita Axs desde su panel (el documento del cliente `sitio-de-axs`) y los precios salen de
la lista vigente. El marco lleva siempre el botón de arrepentimiento, en la cabecera y en el pie (Resolución 424/2020).

Éxito: que una persona entienda qué compra mirando los sitios de muestra, vea los planes con los precios vigentes y ejemplos de su rubro,
y entre al alta con su plan y su rubro elegidos; y que quien paga sepa en cada pantalla dónde está, cuánto paga y cómo arrepentirse.

## Brand Personality

- **Tres palabras: concreto, de mostrador, a la vista** (diseño de la vidriera, sección 5). **El objeto físico:** el muestrario de colores
  de una pinturería del centro, el abanico de tarjetas que se abre sobre el mostrador para elegir. Es lo que vende Axs: la clienta elige
  entre opciones ya diseñadas. La vidriera lo hace literal: el producto está a la vista (sitios de muestra en varias paletas, abiertos en
  abanico; cada rubro con su muestrario de paletas que la persona cambia), nunca un dibujo ni un bloque de color.
- **La frase del competidor** (prueba inversa de `brand.md`): «Creá tu web profesional en minutos con plantillas modernas». Si una pantalla
  se puede describir así, se rehace. La de Axs: «Elegís cómo se ve tu sitio entre opciones ya diseñadas, y lo cambiás vos desde el
  celular».
- **Clara, directa, de oficio.** Habla como una persona que sabe del tema y no necesita adornarlo: voseo, frases cortas, sin verbos
  de relleno **(inferido** del modelo de negocio y de la voz de los otros sitios).
- Distinta de los sitios que vende: ninguna fuente, paleta ni radio de un molde ni de Sabrina, para no parecerse a ninguno de ellos.

## Brand Calibration

### Axs

- **Diales, una sola calibración para el alta y la vidriera (D47 del proyecto 7).** Variación media: una sola familia tipográfica y un
  solo acento, pero la página la llevan las capturas de los sitios que vende, cada uno con su paleta; el interés viene de esas capturas, de
  la jerarquía y del aire, no de recursos. Motion bajo: el cambio de paso del alta (opacidad y 8 px, 180 ms); en la vidriera, los bloques
  suben 14 px una vez en 520 ms al entrar, el muestrario cambia de paleta con un fundido de 260 ms y la flecha de los enlaces se corre 3
  px; la portada no se mueve; todo apagado con `prefers-reduced-motion` y con el estilo `sin-animacion` que Axs elige en el panel.
  Densidad baja: una idea por sección, con aire. Regla base: cuando haya duda, quitar.
- **Carril:** producto a la vista, utilitario y cálido por la gente y las fotos, no por el fondo. No editorial (sin serif itálica, sin
  etiquetas en mono). El azul corre el riesgo del SaaS azul: lo aleja que nunca va en gradiente ni con brillo, que no va en superficies
  grandes y que la página la llevan las capturas.
- **Composición (la maqueta aprobada, D63, y la pasada de simetría, D96 a D106).** Una grilla de 12 columnas con un solo hueco; la
  columna angosta de la derecha arranca en la misma línea en todas las secciones; en una misma fila, las capturas empiezan y terminan a la
  misma altura y las leyendas quedan en una línea; dos secciones seguidas sobre el fondo de la página se juntan en un solo aire; todo botón
  es el rectángulo de 6 px, sin la sombra del acento. Ninguna sección pinta su fondo con el acento (D38).
- **Paleta (D30).** Azul cobalto (`#2346B8`) sobre gris frío (`#F4F5F7`), superficie blanca y texto casi negro (`#151A22`): un solo
  acento, lejos del crema con bronce. Es `axsDia`; los valores viven en `packages/secciones/src/paletas/axs.ts` (`lib/paleta.ts` los
  reexporta) y un test fija el AA de la matriz. La vidriera suma `axsNoche` (fondo `#111318`, cobalto claro `#8FA6FF`), la paleta oscura
  que todo sitio ofrece; la elige Axs en el panel y vale para toda la vidriera, y el marco del alta sigue en `axsDia`. La maqueta dibuja
  solo `axsDia`: las capturas de la tarea 14 son la comprobación de `axsNoche`, y ninguna de las dos cambió (D114).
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
- En la vidriera: el constructor de sitios «en minutos»; tres tarjetas iguales de planes con «Más popular» en una pastilla; la
  cuadrícula de íconos redondeados sobre cada título; el gradiente violeta; la maqueta de una laptop hecha con `<div>`; los numeritos 01,
  02, 03 grandes en el acento como decoración (los pasos llevan su número chico, en el texto tenue, porque son una secuencia de verdad).

## Captures

- **Capturas reales, siempre.** Lo que la vidriera muestra son capturas de los sitios de muestra (Rocío Villalba, Perfumería Acosta) y
  de los sitios a medida (decants, Sabrina) con sus fotos reales, y capturas del panel. Nada se finge con `<div>`, y los degradés de
  prueba de `sites/genericos/pruebas/fotos.mjs` nunca se le muestran a Fabricio ni se publican (D58, D59): son para los tests y para
  arrancar un entorno nuevo.
- **Ninguna imagen generada con IA**, con una sola excepción: el material de decants hecho con Higgsfield, porque es el trabajo entregado
  de un sitio tal como se ve en él (D63).
- Un ejemplo inventado lleva su aclaración debajo de la captura, nunca encima. Las capturas del panel muestran solo sitios de muestra, salvo
  el de Sabrina con su permiso escrito (D63).
- Las capturas las saca `pruebas/capturas/ejemplos.mjs` a 1440 y 390 y van a la biblioteca del cliente `sitio-de-axs`; se regeneran cuando
  cambia un sitio de muestra.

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
