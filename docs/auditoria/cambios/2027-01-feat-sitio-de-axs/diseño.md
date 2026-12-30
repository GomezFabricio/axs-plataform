# Diseño: sitio de Axs

**Estado:** diseño escrito el 2026-12-20, corregido el mismo día con la revisión del diseño
(`.superpowers/sdd/revision-diseno-sitio-axs.md`, D32 a D53) y puesto al día el 2026-12-29 contra el código de `5dc332c`,
con los proyectos 4 a 6 construidos (D54 a D59), sin implementar. La dirección visual de la sección 5 es la propuesta de
partida de una maqueta que Fabricio aprueba antes del código de las páginas (D58).
**Proyecto:** 7 del orden de `docs/modelo-de-negocio.md` (sección 9): «Vidriera con planes y embudo».
**Parte de:** el diseño de la biblioteca de secciones (`docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/`,
«el proyecto 3»), el del molde de marca personal (`2027-01-feat-molde-marca-personal/`, «el proyecto 4»), el del molde de
perfumerías (`2027-01-feat-molde-perfumerias/`, «el 4b»), el de suscripciones y cobros (`2027-01-feat-suscripciones-y-cobros/`,
«el proyecto 5») y el del alta con vista previa (`2027-01-feat-alta-con-vista-previa/`, «el proyecto 6»), los cuatro ya
construidos, y la parte del rediseño de los sitios (`2027-01-feat-rediseno-de-sitios/`) que ya está en la cadena (D55).
Este documento no los repite: los nombra. Las D sin expediente son de este.

Marcas:
- **[Decidido]**: lo decidió Fabricio (en el modelo de negocio o en otro expediente).
- **[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**: decisión de producto de este diseño; su razón y su costo
  si está mal están en `decisiones.md`.
- **[Propuesta]**: decisión técnica de este diseño.

Vocabulario: **la vidriera** son las páginas de `sites/axs/` que hace este proyecto; **el alta** es `/alta` y lo que
sigue, del proyecto 6. **Cliente** es quien contrata un sitio, como dicen los textos del panel.

---

## 1. Qué se construye y por qué

El modelo pide un sitio que «presenta los servicios, muestra los planes con sus precios, usa técnicas de marketing
(embudo) y permite contratar ahí mismo», hecho «con la misma biblioteca de secciones: es vidriera y prueba del sistema»
(sección 6.1). [Decidido]

**Qué significa «logrado»:**

- Una dueña de una perfumería de Formosa llega desde Instagram al inicio, entiende en la primera pantalla qué vende Axs,
  ve un sitio de su rubro en varias paletas, encuentra el precio sin buscarlo y toca «Armá tu sitio» con su rubro ya
  elegido.
- Cada precio que ve es el de la lista vigente del proyecto 5; ninguno está escrito en el código.
- Fabricio cambia un texto, una captura o el orden del inicio desde el panel, lo mira en la vista previa y lo publica,
  sin tocar el código.
- La página principal pinta su elemento más grande en 2,5 segundos o menos en un celular con conexión lenta y pasa AA.
- Quien quiere arrepentirse encuentra el botón en la primera pantalla de cualquier página, lo usa sin entrar al panel y
  recibe su código de trámite (D55 del 5), aunque el CMS no entregue el contenido de la vidriera.

**Qué sería un fracaso aunque funcione:** que la vidriera parezca hecha con IA (es la vidriera de quien vende diseño);
que un ejemplo inventado pase por un negocio real; que un precio de la página no sea el que se cobra; que la página
cargue rastreadores; que una clienta no encuentre cómo arrepentirse.

## 2. El límite con el proyecto 6

Fijado antes de este diseño:

- El 6 crea la aplicación `sites/axs/` (Next App Router, TypeScript estricto, Tailwind) con el alta en `/alta` y una
  base mínima: fuentes, tokens de paleta, cabecera y pie mínimos.
- El 7 suma todas las otras páginas y llena esa base. Todo botón de contratar lleva a `/alta?plan=…&rubro=…`, con claves
  del catálogo.
- El 7 no diseña el alta.

**Lo que dejó la base del 6.** Se alineó el 2026-12-20 con el borrador del 6
(`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`, sección 14, y sus D29 a D31 y D39) y se comprobó
el 2026-12-29 contra el 6 construido (`5dc332c`): las diferencias están en D56, y la tabla ya las tiene.

| Pieza | Lo que puso el 6 | Lo que hace el 7 con eso |
|---|---|---|
| Aplicación | `sites/axs/`, paquete `@axs/sitio-axs`, puerto 3106, las versiones de la aplicación genérica; Lenis y Framer Motion están en `package.json` pero nada los monta (D56) | suma sus layouts raíz `(vidriera)` y `(vista-previa)` y lo de la vidriera; no monta Lenis |
| Layouts | un layout raíz por grupo, sin `app/layout.tsx` común: `app/(marco)/layout.tsx` con `PALETA_DE_AXS`, `CabeceraDeAxs` y `PieDeAxs`, donde viven `/alta/**` y `/legales/arrepentimiento`; 404 en `app/global-not-found.tsx` (su D61, pedido por este proyecto, D34) | `(vidriera)/layout.tsx` raíz con la paleta del panel en `<html>`, el salto al contenido primero, `CabeceraDeAxs` y `PieDeAxs` con sus huecos llenos; `(vista-previa)/layout.tsx` raíz sin marco; el formulario de arrepentimiento en el grupo `(marco)` |
| Fuentes | Bricolage Grotesque en varios pesos, `--fuente-titulos` y `--fuente-texto` (su D30) | la usa (sección 5) |
| Paleta | `PALETA_DE_AXS = armarPaletaDelCatalogo(BASE_DE_AXS)` en `lib/paleta.ts` (fondo `#F4F5F7`, superficie `#FFFFFF`, texto `#151A22`, acento `#2346B8`, acento como texto `#1C3AA0`, y los otros valores de la base) | sube `BASE_DE_AXS` entera al paquete como base de `axsDia` y suma `axsNoche` (sección 7); `lib/paleta.ts` la reexporta y el alta no cambia (D56) |
| Cabecera y pie | `CabeceraDeAxs` con el hueco `children` para la navegación y el enlace fijo al botón de arrepentimiento (su D61); `PieDeAxs` con el hueco y los enlaces fijos a `/alta/condiciones` y al botón de arrepentimiento (sus D31 y D56) | llena los huecos con el menú, el botón al alta, contacto y privacidad; no repite ni el enlace de arrepentimiento ni el de las condiciones (D47) |
| Textos de la aplicación | `lib/textos.ts`, ya con «Saltar al contenido», y el test de que ningún `.tsx` escribe texto (su D29) | suma ahí los pocos textos propios de la vidriera que no vienen del CMS (las etiquetas de la navegación y los del arrepentimiento, D48); todo lo demás viene del CMS |
| Dirección del alta | `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? })` en `@axs/cms-client/claves`, reexportada desde `sites/axs/lib/alta/direccion.ts`; el rubro vale solo con el genérico; el cupón, de 6 a 20 caracteres (su D59) | la usa en todo botón de contratar, sin cupón (sección 9) |
| Ruta del arrepentimiento | `RUTA_DEL_ARREPENTIMIENTO` por `@axs/cms-client/claves` (D64 del 5), en la cabecera y el pie del marco | la página que la sirve es de este proyecto (sección 15) |
| Rubros abiertos y precios | `leerLasOpcionesDelAlta()` (60 s en la memoria del servidor) y `leerLosPrecios()` (300 s) en `lib/alta/`, sobre `obtenerOpcionesDelAlta()` y `obtenerPrecios()` | las envuelve con `cache` de React y un `null` ante un error; ofrece solo los rubros abiertos (D21, D56) |
| Condiciones | `/alta/condiciones`, del parámetro `altas.condiciones`, aceptadas al pagar | son las condiciones de contratación de la vidriera: no hay otra página de términos (D14) |
| Lo que deja para el 7 | las páginas salvo `/alta/**` y el 404, la navegación, los enlaces del pie, `robots.txt`, `sitemap.xml`, `/legales/arrepentimiento`, los layouts `(vidriera)` y `(vista-previa)` (su README, «Diferido») y el `Dockerfile` si va antes que el 8 (su D40) | tareas 7 a 13 y 12b |
| `/alta/**` | sin indexar, `Referrer-Policy: no-referrer` (`next.config.ts`) y `frame-ancestors 'none'` con el `frame-src` de la vista previa, puesto en cada pedido por `proxy.ts` (`matcher: "/alta/:path*"`, su D59 y D61) | `robots.ts` no lo bloquea, para que los buscadores lean ese `noindex` (D44); la tarea 13 suma la vista previa a ese mismo `proxy.ts` sin cambiar la rama de `/alta` (D46, D56) |
| Imágenes | `images: { unoptimized: true }` en `next.config.ts`: el 6 no usa `next/image` | la tarea 7 lo cambia por `remotePatterns` hacia el CMS (D42) |
| `PRODUCT.md` | lo crea el 6 (su tarea 13) | la tarea 14 le suma la calibración de la vidriera: una sola para el alta y la vidriera |

Las páginas de la vidriera van en su grupo `app/(vidriera)/`, con su propio layout raíz: un layout anidado no podría llenar
el hueco de una cabecera que dibuja el raíz, ni poner la paleta del panel en `<html>`. El alta y la página de
arrepentimiento viven en el grupo `(marco)` del 6, que no lee el contenido de la vidriera: si el CMS no lo entrega, el
alta y el botón de arrepentimiento siguen andando. Pasar de un grupo a otro es una navegación completa, que acá no se
nota porque cambia de tarea (de mirar a contratar). [Propuesta] (D34)

## 3. Enfoques

**Dónde vive el contenido.**

- **A. Axs es un cliente más en `sitios`, con un molde a medida `axs`.** **Elegido.** [Decidido por Axs el 2026-12-20, a
  confirmar por Fabricio] (D2) Reusa todo: el editor en pestañas, la vista al costado, borrador, publicación, versiones,
  las reglas de cada guardado y de publicación, la biblioteca de fotos y videos, el aislamiento. Es lo que pide el modelo
  («vidriera y prueba del sistema»). Costo: Axs aparece como un cliente en las listas del panel y necesita una cortesía
  del proyecto 5 para no caer en la página neutra.
- **B. Un global propio (`sitio-de-axs`).** Descartado. Repite borrador, vista previa y reglas, y el proyecto 3 sacó los
  globals de sitio (ADR-005).
- **C. Textos en archivos del sitio (MDX).** Descartado. Viola el principio rector: lo editaría solo quien toca el código.

**Cómo tiene varias páginas un sitio de un solo documento.** Un sitio es un documento con una lista de secciones y cada
tipo va una sola vez (regla 2 del proyecto 3).

- **P1. Una sola página larga con anclas.** Descartado: la página de cada rubro y la de planes son destinos propios para
  los buscadores y para los enlaces de Instagram.
- **P2. Las páginas se arman en el código a partir de las secciones del documento.** **Elegido.** [Propuesta] (D4) Cada
  sección exclusiva sabe en qué página va; el inicio dibuja, en el orden del documento, las que van al inicio. Ocultar
  una sección quita su página y su entrada del menú. No cambia nada del modelo de `sitios` ni de sus reglas.
- **P3. Un campo «página» en cada bloque.** Descartado: cambia los campos comunes de todos los bloques y las reglas de
  orden y familias de todos los sitios para un solo sitio.

**Cómo lleva un botón al alta.** La acción compartida (WhatsApp o enlace `https://`) no puede apuntar a `/alta`.

- **Extender la acción compartida con un destino «alta».** Descartado: cambia el contrato y la regla 8 de todos los
  sitios.
- **Botones propios de las exclusivas, con plan y rubro de listas cerradas.** **Elegido.** [Propuesta] (D6) La dirección
  la arma el código (sección 9); el CMS guarda solo el texto del botón.

## 4. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Claves del molde | tipos `axs*`, variantes, familias, etiquetas | `packages/cms-client/src/catalogo/axs/claves.ts` |
| Esquemas | las ocho exclusivas | `packages/cms-client/src/catalogo/axs/esquemas.ts`, en `SeccionSchema` |
| Molde `axs` y plantilla | molde a medida y su contenido inicial | `packages/cms-client/src/catalogo/axs/molde.ts` y `plantilla.ts` |
| Paletas | `axsDia` y `axsNoche` | `packages/secciones/src/paletas/axs.ts` |
| Bloques y mapeadores | las ocho exclusivas en Payload | `apps/cms/src/secciones/bloques/axs/` |
| Lugares en el armado | `ContextoDeArmado.lugaresPorMolde` | `apps/cms/src/secciones/contrato/comunes.ts` y las dos entradas del armado (D57) |
| Reglas | marcas, únicos, legales, aclaraciones | `apps/cms/src/secciones/reglas/` |
| Cliente y sitio | `sitio-de-axs` con cortesía | `apps/cms/src/seed/sitioDeAxs.ts` |
| Capturas de ejemplos | un script que las saca de los sitios de muestra | `sites/axs/pruebas/capturas/ejemplos.mjs`, salida fuera de git |
| Páginas | inicio, planes, rubros, a medida, contacto, privacidad | `sites/axs/app/(vidriera)/`, con su layout raíz |
| Arrepentimiento | el formulario sin sesión y su página | `sites/axs/app/(marco)/legales/arrepentimiento/page.tsx` y `components/vidriera/AxsFormularioDeArrepentimiento.tsx` |
| Componentes | las exclusivas y la cabecera y el pie de la vidriera | `sites/axs/components/vidriera/` |
| Lo que decide qué va dónde | páginas, menú, rutas de rubros, alta, marcas | `sites/axs/lib/` |
| Calibración | diales, voz, anti-referencias | `sites/axs/PRODUCT.md` |
| Maqueta | la dirección visual aprobada por Fabricio antes del código (D58) | `.superpowers/sdd/rediseno/maquetas/axs/`, fuera de git; su aprobación, en `decisiones.md` |

## 5. Dirección de diseño

[Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D16). Con `.claude/skills/impeccable/reference/brand.md`:
registro de marca, la página es el producto.

**La maqueta quedó aprobada el 2026-12-29** (D63): esta sección era su propuesta de partida (D58) y ya dice lo que la
maqueta fijó. La referencia visual de las tareas 7 a 14 es la versión aprobada, en `.superpowers/sdd/rediseno/maquetas/axs/`
(fuera de git, con sus capturas en `capturas/`; D63 da sus huellas). Lo que la maqueta dibuja y no se construye igual está
en D63, con su razón.

**Tres palabras:** concreto, de mostrador, a la vista. **El objeto físico:** el muestrario de colores de una pinturería
del centro, el abanico de tarjetas que se abre sobre el mostrador para elegir. Es exactamente lo que vende Axs: la
clienta elige entre opciones ya diseñadas (modelo, sección 1).

**Lo que hace distinta a esta vidriera:** el producto está a la vista. La portada no tiene un dibujo ni un bloque de
color: tiene **sitios de muestra en varias paletas, abiertos en abanico** (cinco tiras de celular, capturas reales de
Rocío Villalba en Lapacho, Laguna y Noche y de Perfumería Acosta en Azahar y Oud, cada una con su rótulo debajo: el nombre
del sitio, la paleta y dos muestras de color; compuestas en una sola imagen quieta; en el celular, la tira de Rocío en
Lapacho, derecha y con su rótulo, D36, D63). Cada rubro muestra su sitio en varias de sus paletas, y la persona las cambia
con las muestras de color: es la frase del producto hecha interacción (D63). El panel se muestra con capturas del panel.
Nada se finge con `<div>`.

**La frase del competidor** (prueba inversa de `brand.md`): «Creá tu web profesional en minutos con plantillas
modernas». Si una pantalla se puede describir así, se rehace. La de Axs: «Elegís cómo se ve tu sitio entre opciones ya
diseñadas, y lo cambiás vos desde el celular».

**Carril:** producto a la vista, utilitario y cálido por la gente y las fotos, no por el fondo. No editorial (sin serif
itálica, sin columnas con filetes, sin etiquetas en mono). El azul del 6 corre el riesgo del SaaS azul: lo que lo aleja es
que nunca va en gradiente ni con brillo, que va en superficies grandes y que la página la llevan las capturas.

**Color.** La paleta del 6 (su D30), con un solo acento saturado y comprometido: el botón lleno, los enlaces, el
subrayado del precio y el foco. Ninguna sección pinta su fondo con el acento (anti-IA §3, «no invertir secciones a media
página»): el cierre va sobre `--superficie` (D38). La paleta la elige Axs en el panel y vale para toda la vidriera;
el grupo `(marco)` sigue en `axsDia` (D35).

| Paleta | Fondo | Superficie | Texto | Acento | Texto sobre el acento | Acento como texto |
|---|---|---|---|---|---|---|
| `axsDia` (clara, `BASE_DE_AXS` del 6) | `#F4F5F7` gris frío | `#FFFFFF` | `#151A22` | `#2346B8` azul cobalto | `#FFFFFF` | `#1C3AA0` |
| `axsNoche` (oscura, nueva) | `#111318` | `#1A1D24` | `#ECEEF2` | `#8FA6FF` cobalto claro | `#111318` | `#8FA6FF` |

- `axsDia` es `BASE_DE_AXS` entera (`sites/axs/lib/paleta.ts:10-35`, 24 valores), no solo las columnas de la tabla
  (D56). La maqueta aprobada la usa sin cambiar un valor (D63). El botón lleno pinta con el acento como texto,
  `#1C3AA0`, el de `BotonDeAccion` (la maqueta lo pinta con `--acento`; se construye con `BotonAlAlta`, que usa los
  estilos que `BotonDeAccion` exporta, sección 9, D63 y D64).
- `axsNoche` es de partida: la maqueta aprobada dibuja solo `axsDia`, así que la fijan el test de contraste de la tarea 2
  (AA en los pares del proyecto 4) y las capturas de la tarea 14 (D63). Es la
  paleta oscura que pide la regla de que todo sitio tenga una (D59). Ningún crema ni ocre (reglas anti-IA, sección 1).
- El cobalto se distingue de las paletas de las clientas que la vidriera muestra (rosa, fucsia, verdes, azul petróleo,
  piedra) y no compite con ellas en las capturas.
- **La alternativa de D16** (un amarillo de señal `#F5C21B` con tinta `#15171C`) queda descartada: la maqueta aprobada
  sigue con el cobalto (D63).

**Tipografía:** Bricolage Grotesque, la del 6, como una sola familia en varios pesos: títulos en 700 u 800 con
interletra apretada, texto en 400 y 500. No está en la lista prohibida ni la usa otro sitio (Sabrina: Cormorant Garamond y
Mulish; marca personal: Newsreader y Schibsted Grotesk; perfumes: Bodoni Moda y Jost; decants: DM Serif Display y Hanken
Grotesk en esta cadena, Piazzolla y Archivo con el rediseño). La alternativa que nombraba D16, Archivo, ya no vale: es la
de decants con el rediseño (D59). La maqueta aprobada la confirma (D63): títulos en 700 a 750 con interletra de -0,025
a -0,035em, la marca «Axs» en 800, texto en 400 y 500, y el título de la portada con un tope de 4,4rem, que entra en dos
líneas a 1440 y a 390. `sites/axs/lib/fuentes.ts` no cambia, ni la del alta.

**Composición por página** (la de la maqueta aprobada, D63):

- **Inicio:** portada a sangre con el abanico de capturas a la derecha (abajo en el celular) y su leyenda debajo, que dice
  que son sitios de muestra; título de dos líneas como máximo, subtexto de 20 palabras o menos, el botón y un enlace
  secundario (cuatro elementos, sin etiqueta arriba). Después la frase grande, los tres pasos, los rubros en filas
  alternadas de 7 y 4 columnas (la captura con el muestrario de paletas, y el texto), el panel con una captura grande y dos
  chicas que empiezan y terminan a su altura (D97), los dos planes en la misma caja y con la misma altura (el genérico se
  destaca por su precio y su botón lleno, D99), el a medida en una fila de imagen y texto, y el cierre sobre la superficie,
  con el botón lleno de siempre. Todo va sobre una grilla de 12 columnas, con la columna angosta de la derecha en la misma
  línea en todas las secciones, y dos secciones seguidas sobre el fondo de la página quedan a un solo aire (D102). La frase,
  los pasos y las preguntas son secciones del catálogo que la vidriera dibuja con componentes propios, como la maqueta: la
  frase en dos columnas (la primera oración destacada y el resto al costado, con el ícono del CMS chico), los pasos con su
  número chico y su copete en una línea discreta, en columnas parejas según la cantidad (D96, D103, D104). Los testimonios y el
  contacto también son de Axs (D106). La captura del paso del medio no se construye.
- **Planes:** los dos planes con todo lo que incluyen, los dos precios (mensual y anual) a la vista, la lista de extras
  como una lista de precios con filetes finos (no tarjetas), las preguntas frecuentes.
- **Rubro:** la captura del sitio del rubro grande, con su muestrario de paletas, lo que trae, cuántas secciones, los
  ejemplos y el botón con el rubro elegido. El de perfumerías muestra el catálogo, que es lo que define el rubro.
- **A medida:** los ejemplos (decants y Sabrina, D63), cómo es el encargo, el precio con el pago del diseño, el plazo, y las
  secciones de lujo: el giro de un producto de decants, que arranca con un botón, y la sección quieta en el sitio de
  decants, con su leyenda.

**Imágenes:** capturas reales (sección 14) y fotos del panel en un celular real o capturas del panel. Ninguna imagen
generada con IA en la vidriera: Axs vende sitios y lo que muestra tiene que ser lo que se obtiene. **Una excepción** (D63):
el material de decants, hecho con Higgsfield, se muestra porque es el trabajo entregado de un sitio, tal como se ve en él;
nada más de la vidriera puede ser generado. Las del panel muestran solo sitios de muestra, nunca datos de un cliente real,
salvo el de Sabrina con su permiso escrito (D63). Las capturas de los sitios de muestra se sacan con sus fotos reales,
nunca con los degradés de prueba (D58, D59).

**Movimiento:** bajo. El estilo `suave` del paquete (entradas con `whileInView`, ease-out, solo `transform` y
`opacity`) y `sin-animacion` como alternativa. En la maqueta, los bloques de abajo suben 14 px y aparecen una vez, en 520
ms; se construyen con `Reveal` del paquete y sus valores, con el contenido visible sin JavaScript. El cambio de paleta de un
rubro es un fundido de opacidad de 260 ms, y la flecha de los enlaces se corre 3 px al pasar el puntero; con
`prefers-reduced-motion`, nada se mueve (D63). **La portada no se mueve al entrar:** su imagen y su título están en el
HTML y se ven sin JavaScript (D69 del proyecto 4), sin `Reveal` ni opacidad inicial 0, porque cualquier entrada atrasaría
el LCP (D36). La base del 6 tiene Lenis entre sus dependencias pero no lo monta, y la vidriera tampoco
(D22, D56).

**Anti-referencias:** el constructor de sitios con «en minutos»; tres tarjetas iguales de planes con «Más popular» en una
pastilla; la cuadrícula de íconos redondeados sobre cada título; el gradiente violeta; la maqueta de una laptop hecha con
`<div>`; los numeritos 01, 02, 03 en los pasos como decoración (los pasos del catálogo se dibujan como los diseñó el
proyecto 3).

## 6. Las páginas y el embudo

[Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D5, D28)

| Ruta | Qué dibuja | Etapa del embudo |
|---|---|---|
| `/` | en el orden del documento, las secciones que van al inicio: `axsPortada`, `proposito`, `comoTrabajo`, `axsRubros` (resumen), `axsPanel`, `axsPlanes` (resumen), `axsAMedida` (resumen), `testimonios`, `axsCierre` | atención e interés |
| `/planes` | `axsPlanes` completa y `faq` | decisión |
| `/rubros/marca-personal`, `/rubros/perfumerias` | el ítem de ese rubro de `axsRubros` | interés y decisión |
| `/a-medida` | `axsAMedida` completa y `axsLujo` | interés y decisión del plan caro |
| `/contacto` | `contacto` | quien prefiere hablar |
| `/legales/privacidad` | el documento de `axsLegales` | confianza |
| `/legales/arrepentimiento` | el formulario sin sesión y, debajo, el documento de `axsLegales` si llega; en el grupo `(marco)` del 6 (sección 15) | confianza y obligación legal |

Las condiciones de contratación no son una página de la vidriera: son `/alta/condiciones`, del 6, y el pie enlaza ahí.

- **Una sección oculta o ausente quita su página** (404) y su entrada del menú. Un rubro sin ítem no tiene página.
- **El menú** sale de las secciones: «Rubros» (a `/#<ancla>` desde cualquier página, con el ancla de `anclaDe`, nunca
  escrita), «Planes» y «A medida», cada uno con la `etiquetaDelMenu` de su sección. Sin ningún rubro abierto, «Rubros» no
  está (D45). Contacto y legales van en el pie, con el título de su sección o documento.
- **Los botones de contratar** (sección 9): el principal de la portada, de la cabecera y del cierre lleva al plan
  genérico sin rubro (el alta lo pregunta); el de cada rubro, al genérico con ese rubro; el del a medida, a
  `plan=aMedida` sin rubro (el alta del 6 usa el rubro solo con el genérico). [Decidido por Axs el 2026-12-20, a
  confirmar por Fabricio] (D29)
- **Con el alta sola cerrada** (`altaSolaAbierta` falso, o ningún rubro abierto), los botones del genérico siguen yendo a
  `/alta` (el 6 muestra la consulta, su D27) pero dicen `axsPortada.textoDelBotonSinAlta` («Escribinos y lo armamos»), no
  «Armá tu sitio». Si las opciones no llegan, se toma el alta como abierta. [Decidido por Axs el 2026-12-20, a confirmar
  por Fabricio] (D37)
- **Las preguntas frecuentes van en `/planes`**, junto al precio, donde aparecen las dudas. [Decidido por Axs el
  2026-12-20, a confirmar por Fabricio] (D18)
- **Las razones del embudo, sin trucos:** sin contadores de tiempo, sin «últimos lugares», sin precios tachados
  inventados. Lo que empuja son las pruebas (capturas reales), el precio a la vista, «sin permanencia» y el plazo de
  arrepentimiento (proyecto 5, D14), dichos en los textos.

`sites/axs/lib/paginas.ts` es la única fuente de qué va dónde:

```ts
export const RUTAS = { inicio: "/", planes: "/planes", aMedida: "/a-medida", contacto: "/contacto" } as const;
// VAN_AL_INICIO vive en packages/cms-client/src/catalogo/axs/claves.ts: lo lee también la regla del CMS (D40)
export function seccionesDelInicio(secciones: readonly Seccion[]): Seccion[];
export function seccionDe<T extends TipoDeSeccion>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | null;
export function menuDe(contenido: ContenidoDeSitio): Array<{ etiqueta: string; ruta: string }>;
```

Las rutas de los rubros viven en `sites/axs/lib/rubros.ts`: `RUTA_DE_RUBRO = { marcaPersonal: "marca-personal",
perfumes: "perfumerias" }` con un test que exige una ruta por cada clave de `CLAVES_DE_MOLDE_GENERICO` (un molde
genérico nuevo sin ruta no compila el test).

## 7. El molde `axs`

| Campo | Valor |
|---|---|
| `clave` | `axs` (en `CLAVES_DE_MOLDE`, no en `CLAVES_DE_MOLDE_GENERICO`) |
| `plan` | `aMedida` |
| `tipos` | `axsPortada`, `proposito`, `comoTrabajo`, `axsRubros`, `axsPanel`, `axsPlanes`, `axsAMedida`, `testimonios`, `axsCierre`, `faq`, `axsLujo`, `contacto`, `axsLegales` |
| `paletas` | `axsDia`, `axsNoche` (la oscura que exige la regla del 2026-12-20, modelo sección 3) |
| `estilos` | `suave`, `sin-animacion` |
| `obligatorias` | `axsPortada`, `axsRubros`, `axsPlanes`, `axsLegales` |
| `alPrincipio` | `axsPortada` |
| `minimoDeVisibles` | 6 |

- **El cliente:** slug `sitio-de-axs`, nombre «Axs». `axs` está en `SLUGS_RESERVADOS` (es un subdominio del sistema) y la
  vidriera no vive en un subdominio: vive en el dominio propio de Axs (`clientas.dominio`, proyecto 8). [Decidido por Axs
  el 2026-12-20, a confirmar por Fabricio] (D3)
- **Cortesía:** la carga inicial le da la suscripción de cortesía del proyecto 5 (sección 8.6 de su diseño), con el
  motivo «Sitio propio de Axs». Sin ella, el endpoint respondería `{ estado: "noDisponible" }` (200, D61 del 5) y la
  vidriera dibujaría la página neutra con `noindex`.
- **Cómo nace** (la plantilla): visibles, en este orden, `axsPortada`, `proposito`, `comoTrabajo`, `axsRubros`,
  `axsPanel`, `axsPlanes`, `axsAMedida`, `axsCierre`, `faq`, `contacto`, `axsLegales`; ocultas `testimonios` y `axsLujo`.
  Las familias seguidas quedan `portada`, `frase`, `pasos`, `imagenYTexto`, `imagenYTexto`, `ofertas`, `imagenYTexto`,
  `frase`, `preguntas`, `formulario`, `documento`: ninguna tres veces. Como el inicio dibuja solo una parte, una regla
  propia corre la de las familias sobre lo que dibuja el inicio (sección 13, D40).
- **Testimonios nace oculta** y no se muestra hasta tener opiniones reales con permiso. [Decidido por Axs el 2026-12-20, a
  confirmar por Fabricio] (D15)
- **El registro:** `crearRegistroDeLaVidriera(precios)` combina `REGISTRO_DE_CATALOGO` con las exclusivas
  (`combinarRegistros`), atando los precios a los componentes que los muestran, como `crearRegistroDeLujo(MANIFIESTO)` ata
  el material (sección 10).

## 8. Las secciones exclusivas

Valen las reglas de las secciones del 4b y de decants: tokens del catálogo, íconos de Phosphor, leyendas debajo de la
foto, una columna a 390 px, lo que busca el visitante se ve sin JavaScript, ningún texto escrito en el componente (tampoco
un `aria-label`), botones llenos con el aspecto de `BotonDeAccion` `principal` (`BotonAlAlta`, sección 9, D64). Toda foto
o video obligatorio de una exclusiva que se puede ocultar se pide solo si la sección se ve (`SOLO_SI_LA_SECCION_SE_VE`, el
patrón de `campoFotoDeCatalogo`, D64): así `axsLujo`, `axsAMedida` y `axsPanel` nacen ocultas sin su material. Las de
`axsPortada`, que no se puede ocultar, se piden siempre. Cada exclusiva tiene una sola variante, diseñada para
este sitio (modelo, sección 2.2). [Propuesta]

Campo `seo` de una sección dueña de página: `{ titulo (60), descripcion (160), imagen (foto, opcional) }`.

### 8.1 `axsPortada`, variante `muestrario` (familia `portada`)

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | dos líneas como máximo a 390 px |
| `texto` | texto | 140 | 20 palabras o menos |
| `imagen` | foto | | obligatoria: el abanico de capturas, desde 768 px (sección 14) |
| `imagenCelular` | foto | | obligatoria: una sola captura, hasta 767 px (`<picture>` con dirección de arte, D36) |
| `leyenda`, `leyendaCelular` | texto | 120 cada una | obligatorias: van debajo de la imagen (`<figcaption>`), la primera desde 768 px y la segunda hasta 767, y dicen que los sitios son de muestra (D63); no cuentan entre los cuatro elementos de la portada |
| `textoDelBoton` | texto | 30 | lleva a `direccionDelAlta({ plan: "generico" })`; la cabecera repite este botón (D20) |
| `textoDelBotonSinAlta` | texto | 30 | el de todo botón del genérico con el alta sola cerrada (D37) |
| `enlaceSecundario` | `{ texto (40), destino: "planes" \| "aMedida" }` | | destino de una lista cerrada |

Textos de partida (plantilla): título «Elegís cómo se ve. Ya está diseñado.»; texto «Sitios para marcas personales y
perfumerías de Formosa. Lo cambiás vos desde el celular y pagás por mes.»; botón «Armá tu sitio»; secundario «Ver planes
y precios»; leyendas «Rocío Villalba y Perfumería Acosta, en cinco de sus paletas. Son sitios de muestra: las dos son
inventadas.» y «El sitio de Rocío Villalba con la paleta Lapacho. Es un sitio de muestra: Rocío es inventada.» (las de la
maqueta, D63). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D19)

### 8.2 `axsRubros`, variante `filas` (familia `imagenYTexto`)

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo`, `texto`, `etiquetaDelMenu` | texto | 60, 200, 20 | |
| `textoDeLasPaletas` | texto | 20 | el nombre del grupo de muestras de color («Paletas», el `<legend>`, D63) |
| `rubros` | lista, de 1 a la cantidad de `CLAVES_DE_MOLDE_GENERICO` | | uno por rubro |
| `rubros.rubro` | lista cerrada | | `CLAVES_DE_MOLDE_GENERICO`, sin repetir |
| `rubros.nombre`, `rubros.frase` | texto | 40, 140 | |
| `rubros.muestras` | lista, de 1 a 4 | | el muestrario (D63): cada una `{ paleta, imagen (foto, 1440), imagenCelular (foto, 390) }`; `paleta` es una de las paletas del molde del rubro, sin repetir; la primera es la que se ve al entrar |
| `rubros.textoDeLugares` | texto | 80 | con `{lugares}`, por ejemplo «Hasta {lugares} secciones a la vez, y sumás más cuando quieras.» |
| `rubros.loQueTrae` | lista de textos | de 3 a 8, 80 cada uno | |
| `rubros.ejemplos` | lista | de 1 a 3 | sección 14 |
| `rubros.textoDelBoton`, `rubros.textoDelBotonAMedida` | texto | 30, 40 | el genérico con el rubro y el a medida |
| `rubros.textoDelEnlace` | texto | 30 | el enlace del resumen a la página del rubro |
| `rubros.seo` | grupo `seo` | | la página del rubro |

El contrato suma, en cada rubro, `lugares: number`, que pone el armado (sección 11), y `ruta` no viaja: la arma el sitio.

**El muestrario** (D63): las capturas de un rubro se apilan en un mismo marco y la persona elige la paleta con botones de
opción nativos, uno por muestra, que funcionan sin JavaScript (`:has`) y con el teclado; el cambio es un fundido de
opacidad. Cada botón dice la etiqueta de la paleta (`ETIQUETAS_DE_PALETA`) y lleva dos muestras de color, el acento y el
fondo de esa paleta, de `PALETAS` de `packages/secciones`: ningún color escrito. Los botones van debajo de la captura, nunca
encima. Con una sola muestra no hay botones.

### 8.3 `axsPanel`, variante `celulares` (familia `imagenYTexto`)

`titulo` (60), `texto` (200), `capturas`: de 2 a 3 (D116), cada una `{ imagen (foto), titulo (60), texto (160) }`. No van
como celulares iguales en fila: la primera grande y las otras más chicas, con la misma proporción y alineadas arriba y
abajo con la grande; con una sola chica, la grande guarda su proporción y la chica llena el alto (D97). El máximo son tres
capturas en total, una grande y dos chicas (D116): la combinación de cuatro no cerraba simétrica y se sacó, para no caer en
«tres tarjetas iguales» (anti-IA §4). Las capturas pueden ser de computadora recortadas, como en la maqueta (D63); la clave de la
variante sigue siendo `celulares`. Lo que la
clienta hace sola (modelo, sección 3): cambiar un texto o una foto, elegir la paleta, reordenar, publicar.

### 8.4 `axsPlanes`, variante `dosPlanes` (familia `ofertas`)

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo`, `texto`, `etiquetaDelMenu`, `seo` | | 60, 200, 20 | |
| `planes` | lista, exactamente 2 | | uno por clave de `CLAVES_DE_PLAN` |
| `planes.plan` | lista cerrada | | `generico`, `aMedida`, sin repetir |
| `planes.incluye` | lista de textos | de 3 a 6, 80 cada uno | |
| `planes.textoDelBoton` | texto | 30 | |
| `extras` | `{ titulo (60), texto (200) }` | | la lista de extras sale de los precios |
| `textos.porMes`, `textos.porAno`, `textos.desde` | texto | 20 | «por mes», «por año», «Desde»; `textos` es la fuente de los textos de precio de toda la vidriera (sección 10, D39) |
| `textos.ahorroAnual` | texto | 80 | con `{porcentaje}` |
| `textos.conPagoInicial` | texto | 120 | con `{monto}` y `{cuotas}`; se usa con dos cuotas o más |
| `textos.pagoInicialDeContado` | texto | 120 | con `{monto}`; se usa si las cuotas del diseño son 1 |
| `textos.sinPagoInicial` | texto | 60 | |
| `textos.cambioDePrecios` | texto | 120 | con `{fecha}`; se ve solo si viene `proximaLista` |
| `textos.sinPrecios` | texto | 160 | lo que se ve si los precios no llegan |
| `textoDelEnlace` | texto | 40 | del resumen del inicio a `/planes` |

El nombre y la descripción de cada plan y de cada extra no están acá: vienen de la lista de precios (proyecto 5,
sección 19). [Decidido, por el diseño del 5]

### 8.5 `axsAMedida`, variante `encargo` (familia `imagenYTexto`)

`titulo` (60), `texto` (200), `etiquetaDelMenu` (20), `seo`, `imagen` (foto), `puntos` (de 3 a 5, `{ titulo (60), texto
(200) }`), `ejemplos` (de 1 a 2, sección 14), `plazo` (120, texto: «Lo entregamos en 15 días desde que nos mandás tu
material.»), `textoDelBoton` (30, a `plan=aMedida`), `textoDelEnlace` (40, del resumen a `/a-medida`). El pago inicial y
sus cuotas se muestran desde los precios con los textos de `axsPlanes`.

### 8.6 `axsLujo`, variante `grabacion` (familia `video`)

`titulo` (60), `texto` (240), `video` (de la biblioteca de videos, obligatorio si la sección se ve), `poster` (foto,
obligatoria si la sección se ve, D64),
`textoDelPrecio` (120, con `{monto}`: el extra «Producto nuevo en una sección de lujo»), `enlaceALaDemo` (`{ texto (40),
url https }`), `nota` (120: «Se cotizan aparte del diseño.», modelo 2.4), `textoDelBoton` (30: «Ver la grabación»),
`detalleDelVideo` (40: «10 s, sin sonido») y `captura` (opcional: `{ imagen (foto), leyenda (160) }`, la sección quieta en
el sitio de decants, debajo del texto, D63).

- **El botón sobre el póster** (D63): el `<video>` del HTML tiene `controls`, el póster y `preload="none"`, y se mira sin
  JavaScript. Con JavaScript, un botón con `textoDelBoton` y `detalleDelVideo` tapa el póster y, al tocarlo, reproduce el
  video con los controles del navegador. El círculo del botón lleva el acento (es un botón, no una sección, D38).

- **Una grabación, no la sección de lujo en vivo:** el video es el giro de un producto de decants, de su material (en la
  maqueta, el bucle de `afnan-9pm`, de 10 segundos y sin sonido), y la sección quieta en el sitio va en `captura` (D63). El
  enlace lleva al sitio de decants cuando tenga dominio; hasta entonces, la carga pone la dirección provisoria de la
  maqueta, `https://decants.example` (D63). Se reproduce cuando la persona lo toca (`preload="none"`, con controles y el
  póster); nunca solo. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D11, D54, D63)
- **Nace oculta.** Se muestra cuando las secciones de lujo de decants tengan material y el enlace tenga la dirección real
  (proyecto 8, D63): con el rediseño juntado los giros ya están en la cadena (D62), y el material vive fuera de git
  (ADR-007). El modelo deja abierto si el lujo entra en el lanzamiento (sección 2.4).

### 8.7 `axsCierre`, variante `llamado` (familia `frase`)

`titulo` (80), `texto` (160), `textoDelBoton` (30, genérico), `textoDelSecundario` (40, a `plan=aMedida`). Se dibuja sobre
`--superficie`, con el botón lleno de siempre (D38).

### 8.8 `axsLegales`, variante `documento` (familia `documento`, nueva)

`documentos`: exactamente 2 (uno por clave), cada uno `{ documento: "privacidad" | "arrepentimiento", titulo (80),
actualizadoEl (fecha), apartados: de 1 a 30 { titulo (80, opcional), texto (3000) } }`. Texto plano: cada línea en blanco
separa un párrafo; ningún HTML. Se dibuja solo en `/legales/<documento>`, con la fecha de actualización arriba. El de
`arrepentimiento` va debajo del formulario y es opcional para la página: si no llega, el formulario se dibuja igual
(sección 15).

## 9. Los botones al alta

La dirección la arma `direccionDelAlta` del proyecto 6 (por `@axs/cms-client/claves`, pura, con ida y vuelta probada
contra su `leerParametrosDelAlta`). La vidriera la usa con dos formas:

```ts
direccionDelAlta({ plan: "generico" })                    // "/alta?plan=generico"
direccionDelAlta({ plan: "generico", rubro: "perfumes" }) // "/alta?plan=generico&rubro=perfumes"
direccionDelAlta({ plan: "aMedida" })                     // "/alta?plan=aMedida"
```

La vidriera no pasa `periodicidad` ni `cupon`: el alta los pregunta. Si el 6 terminado no exporta la función, la tarea 1
la escribe en `sites/axs/lib/alta/direccion.ts` (la ruta del 6, no `lib/alta.ts`, que haría sombra a esa carpeta) con
esa firma y el mismo orden de parámetros.

`BotonAlAlta` (`sites/axs/components/vidriera/BotonAlAlta.tsx`) es un `Link` de Next con el aspecto de `BotonDeAccion`
`principal` o secundario, que recibe `texto` y `pedido`. El aspecto no se copia: `BotonDeAccion` exporta sus estilos y la
clase de su foco, sin cambiar lo que dibuja, y `BotonAlAlta` los usa (D64). Ningún archivo de la vidriera escribe `/alta`: un test lo busca.
[Propuesta]

## 10. Precios

- **Fuente única:** `obtenerPrecios()` de `@axs/cms-client` (proyecto 5), leída con `leerLosPrecios(opcionesDelCms())`
  del 6 (`sites/axs/lib/alta/precios.ts`, 300 segundos en la memoria del servidor, la misma lectura que usa el alta).
  `sites/axs/lib/precios.ts` la envuelve en `leerPrecios(): Promise<PreciosPublicos | null>` con `cache` de React: un
  error del CMS o una forma inválida da `null` y queda en el registro del servidor. [Propuesta] (D56)
- **Los componentes que muestran precios** (`axsPlanes`, `axsAMedida`, `axsLujo`) los reciben por propiedad con los textos
  de precio: `crearRegistroDeLaVidriera({ precios, textosDePrecio, opciones })` arma el registro con los tres atados.
  `textosDePrecio` es `axsPlanes.textos` (obligatoria, así que siempre está), así `/a-medida` y el lujo usan «Desde»,
  `sinPrecios` y los del pago inicial aunque `axsPlanes` no se dibuje en esa página (D39). `opciones` son las del alta del 6
  (D37). Un plan de `axsPlanes` que la lista no trae se dibuja con `sinPrecios`. Son componentes síncronos,
  así la vista al costado (que dibuja en el navegador) usa los mismos (sección 20).
- **Formato:** `enPesos(monto)` de `sites/axs/lib/alta/formato.ts`, del 6 (el mismo `Intl` que `EN_PESOS` de
  `packages/secciones/src/basicos/Precio.tsx`): los componentes que muestran precios viven en `sites/axs/`, así que no hace
  falta exportar nada del paquete y `Precio` no se toca (D56).
- **Marcas en los textos:** `{monto}`, `{cuotas}`, `{porcentaje}`, `{fecha}` y `{lugares}`, cada una solo en los campos de
  las tablas de la sección 8. `completarMarcas(texto, valores)` las reemplaza; una marca que no se puede llenar (sin
  precios) no se dibuja: el componente muestra `textos.sinPrecios` en lugar del bloque de precios.
- **Sin precios, ningún monto:** ni uno de respaldo, ni uno viejo escrito. Los botones al alta siguen (el alta cotiza con
  la lista vigente). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D7)
- **Mensual y anual a la vista,** sin un interruptor: el mensual grande, el anual debajo con su ahorro. Funciona sin
  JavaScript y se lee igual con un lector de pantalla. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D8)
- **El plan a medida** muestra la suscripción mensual y, aparte, el pago del diseño con «en hasta {cuotas} cuotas»
  (modelo, sección 5: el precio publicado es el de contado).
- **Cambio de precios anunciado:** con `proximaLista`, `textos.cambioDePrecios` con la fecha en formato largo de
  Argentina («1 de abril de 2027»). `vigenteDesde` es un día (`AAAA-MM-DD`), no un instante: se formatea como fecha de
  calendario, así el servidor en UTC no lo corre al 31 de marzo.
- **Con descuento anual en 0** no se dibuja la línea del ahorro (nunca «0 % menos»).
- **Datos estructurados** en `/planes`: un `Service` con un `Offer` por plan (`priceCurrency: "ARS"`, el mensual como
  `price`, `priceSpecification` como `UnitPriceSpecification` con `unitCode: "MON"`), armado desde los precios; sin
  precios, el `Service` sin ofertas. Google no muestra fichas de `Service`: es para que el dato sea legible, no para un
  resultado visible.

## 11. Lugares por rubro en el armado

El texto de cada rubro dice cuántas secciones trae, y eso es el parámetro `lugaresPorMolde` (proyecto 4). Escribirlo en
el CMS lo dejaría viejo cuando Axs cambie el parámetro. [Propuesta] (D9)

- `ContextoDeArmado` (que ya tiene `molde` y `ocultarSinPrecio`) suma `lugaresPorMolde?: Readonly<Record<ClaveMoldeGenerico,
  number>>`.
- Las dos entradas del armado lo leen con `lugaresDeMolde` **solo si** una sección visible es `axsRubros`, como hoy buscan
  los productos solo si una sección los muestra: lo publicado (`contenidoPublicado.ts`) y `armarVistaPrevia`
  (`vistaPrevia/leerBorrador.ts`), que arma la pestaña, la vista al costado y la vista previa del alta (D57). Ningún otro
  sitio lee el global de más.
- El mapeador de `axsRubros` pone `lugares` en cada rubro. Sin el dato, el mapeador lanza: es un error del llamador, no
  del contenido.
- El contenido publicado de Sabrina, Acosta, Rocío Villalba y decants no cambia (test de antes y después).

## 12. El contrato

`packages/cms-client/src/catalogo/axs/esquemas.ts`, como los de Sabrina y decants: `SeccionDeAxsPortadaSchema`,
`SeccionDeAxsRubrosSchema`, `SeccionDeAxsPanelSchema`, `SeccionDeAxsPlanesSchema`, `SeccionDeAxsAMedidaSchema`,
`SeccionDeAxsLujoSchema`, `SeccionDeAxsCierreSchema` y `SeccionDeAxsLegalesSchema`, con los campos de la sección 8 (fotos
como `MedioSchema`, el video como el de los reels, el ejemplo como `EjemploSchema`). Entran en `SeccionSchema` en el orden
de `TIPOS_DE_SECCION`: catálogo, exclusivas de Sabrina, las de decants si ya están, las de Axs, lujo. `AjustesSchema` no
cambia. [Propuesta]

## 13. Reglas nuevas

| Regla | Cuándo | Mensaje |
|---|---|---|
| Solo las marcas de cada campo | cada guardado de `sitios` | `La marca {<marca>} no existe en este texto. Se puede usar <lista>.` |
| Un rubro una vez | cada guardado | `Ese rubro ya está en la lista.` |
| Un plan una vez | cada guardado | `Cada plan va una sola vez.` |
| Un documento legal una vez | cada guardado | `Ese documento ya está en la lista.` |
| Los dos planes | al publicar | `Faltan planes: tienen que estar el genérico y el a medida.` |
| Los dos documentos legales | al publicar | `Faltan documentos legales: <lista de títulos de partida>.` |
| Un ejemplo inventado lleva su aclaración | al publicar | `Un ejemplo inventado necesita su aclaración.` |
| Las familias del inicio | al publicar: la regla 5 corrida sobre las visibles que van al inicio (`VAN_AL_INICIO`), sin las de otras páginas (D40) | `En el inicio no pueden ir más de dos secciones seguidas con el mismo diseño: <a>, <b> y <c>.` |
| El lujo con su página (D122) | al publicar: `axsLujo` visible pide `axsAMedida` visible, porque solo `/a-medida` lo dibuja | `El lujo se muestra en la página del a medida: mostrá también «A medida» u ocultá el lujo.` |
| El enlace a la demo no es el de ejemplo (D122) | al publicar: la dirección de `axsLujo.enlaceALaDemo` no es de un dominio `.example` (el de la plantilla es `https://decants.example`) | `El enlace a la demo todavía es el de ejemplo (<dominio>): poné la dirección real de la sección o ocultá el lujo.` |
| Textos de ejemplo | al publicar (la regla de siempre, `textosQueSiguenDeEjemplo`) | la de siempre |
| Paleta de cada muestra de un rubro (del molde del rubro, sin repetir) | cada guardado y al publicar (D79) | `La paleta «<nombre>» no es de este rubro. Las de este rubro son <lista>.` y `Cada paleta va una sola vez en las muestras de un rubro.` |
| Enlaces `https://` | cada guardado (regla 8) | la de siempre |

Las reglas nuevas viven en archivos de `apps/cms/src/secciones/reglas/` y solo miran secciones `axs*`: no cambian lo que
se publica en otro molde.

## 14. Ejemplos y capturas

**Un ejemplo** (`EjemploSchema`): `{ nombre (60), imagen (foto), inventado (sí o no), aclaracion (120, obligatoria si es
inventado: «Sitio de muestra. Rocío Villalba es una persona inventada.»), enlace: { texto (30), url https } | null }`. La
aclaración va debajo de la captura, nunca encima (sin pastillas sobre fotos). [Decidido por Axs el 2026-12-20, a confirmar
por Fabricio] (D10)

**Qué se muestra:**

| Rubro o plan | Ejemplos de partida |
|---|---|
| Marca personal | Rocío Villalba (sitio de muestra del proyecto 4) |
| Perfumerías | Perfumería Acosta (muestra del 4b) |
| A medida | decants, con su nombre provisorio «Decants» y sus datos de prueba, como ejemplo inventado; Sabrina, real (D63) |

- **Decants** aparece con su nombre provisorio y sus datos de prueba, con la aclaración «Sitio a medida en preparación.
  Los perfumes y los textos son de prueba.». El nombre real del negocio y sus fotos propias, como cliente real, solo con el
  permiso escrito de sus dueños. La maqueta lo dibuja sin la aclaración; se construye con ella, porque el esquema la pide
  a todo ejemplo inventado (D63). [Decidido por Axs el 2026-12-29, a confirmar por Fabricio] (D54)
- **Sabrina** es una clienta real: aparece como segundo ejemplo del a medida, como en la maqueta aprobada: la carga la
  pone real (`inventado: false`, sin aclaración), con su captura de celular y el texto «Sabrina Báez, creadora de
  contenido. Su diseño, sus tipografías.». Su permiso escrito, que pide Fabricio, sigue siendo condición para publicar la
  vidriera (proyecto 8); sin él, su ejemplo se quita desde el panel antes de publicar. [Decidido por Axs el 2026-12-29, a
  confirmar por Fabricio] (D10, D54, D63)
- **Las capturas del panel** son de sitios de muestra o de prueba. La maqueta usa tres recortes de 1440: la paleta de
  Sabrina con la vista al costado (dice «Sabrina Báez» en el campo Cliente), la lista de secciones de Perfumería Yolanda y
  la vista al costado de Ana Gauna. La de Sabrina sigue la misma condición que su ejemplo; si no hay permiso, se reemplaza
  desde el panel por la de un sitio de muestra (D63).
- **El enlace a un sitio de muestra** necesita que ese sitio esté publicado con su dirección (proyecto 8). Hasta entonces el
  ejemplo va sin enlace, salvo decants si ya tiene dominio.

**Las capturas** las saca `sites/axs/pruebas/capturas/ejemplos.mjs`, con el mismo `playwright-core` fuera de las
dependencias que usa `capturar.mjs` de Sabrina (versión fijada, Chromium instalado aparte): a 1440 y a 390, con menos
movimiento, la primera pantalla, en JPEG de calidad 82. Para el muestrario de cada rubro (sección 8.2, D63), una captura
por paleta a 1440 y a 390: la portada de Rocío Villalba en Lapacho, Bañado, Laguna y Noche, y el catálogo de Perfumería
Acosta en Azahar, Iris y Oud. El abanico de la portada lo arma el mismo script (D63): cinco tiras, la portada a 390 de
Rocío Villalba en Lapacho, Laguna y Noche y la de Perfumería Acosta en Azahar y Oud, cada una con su rótulo debajo (el
nombre del sitio, la paleta y dos muestras de color, de `PALETAS`), y la tira de Rocío en Lapacho sola, derecha, para el
celular; las dos en PNG con fondo transparente, que el JPEG no tiene (`next/image` las sirve en WebP, el único formato que da sin
`images.formats`, D118). Las capturas
salen del muestrario de la aplicación genérica (`MUESTRARIO=1`,
el host sin slug, `/muestrario?molde=<m>&tipo=<t>&variante=<v>&paleta=<p>&contenido=muestra`, con `tipo=portada` o, para
el catálogo de Acosta, el tipo del catálogo; `tipo` y `variante` son obligatorios y sin `molde` va el de marca personal, así
que Acosta pide `molde=perfumes`, `sites/genericos/lib/muestrario.ts`); si el muestrario no dibuja el catálogo con sus
productos, esa captura sale del sitio de Acosta en la aplicación genérica (3102). Las tiras del abanico se componen con
`page.setContent` sobre un lienzo y se capturan como una sola imagen. La salida va a `sites/axs/pruebas/capturas/salida/`,
fuera de git (`.gitignore`); la carga inicial las sube a la biblioteca de fotos del cliente `sitio-de-axs` con su texto
alternativo. Se regeneran cuando cambia un sitio de muestra. Sin la carpeta (un entorno nuevo), la carga usa las fotos de
prueba de la aplicación genérica (`sites/genericos/pruebas/fotos.mjs`) en su lugar, así la vidriera arranca; las reales se
suben desde el panel antes de publicar, y es lo que hace el proyecto 8 en producción. [Propuesta] (D26, D47)

**Cuándo se sacan** (D59): cuando el rediseño de los sitios (PR #11) esté juntado con esta cadena, y las de Rocío Villalba
y Perfumería Acosta cuando sus fotos reales estén cargadas (hoy los dos dibujan los degradés de prueba en las dos ramas).
Los degradés no se le muestran a Fabricio ni se publican (D58). [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## 15. Legales y obligaciones hacia el consumidor

El modelo dice que la contratación online de una suscripción «tiene obligaciones hacia el consumidor (poder darse de baja
online y arrepentirse de la compra dentro de un plazo)» y que la facturación y las obligaciones legales se confirman «con
un contador antes de publicar» (sección 5). El proyecto 5 pone la baja y el arrepentimiento en el panel (su sección 14).

- **Dos páginas propias:** política de privacidad (Ley 25.326 de protección de datos personales: qué datos pide el alta,
  para qué y cómo pedir que se borren) y arrepentimiento (cómo se arrepiente y cómo se da de baja, con el plazo de
  `diasDeArrepentimiento`). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D14)
- **Las condiciones de contratación son las del alta** (`/alta/condiciones`, parámetro `altas.condiciones` del 6, con su
  versión aceptada al pagar). La vidriera no tiene otra página de términos: dos textos de condiciones podrían decir cosas
  distintas. El pie enlaza a la del 6.
- **Nacen con texto de ejemplo** (`reemplazar(...)` de la plantilla): la regla de siempre no deja publicar el sitio hasta
  que se carguen los textos revisados por un abogado. Ningún texto legal de este diseño se publica como definitivo.
- **El botón de arrepentimiento sin sesión ya está decidido** (D55 del 5): el 5 hace la ruta, el pedido, el correo con el
  código de trámite y la confirmación; este proyecto dibuja el formulario que la llama (tarea 12b, D32).
- **Dónde está el enlace:** en la cabecera y en el pie de todas las páginas, los dos fijos en `CabeceraDeAxs` y `PieDeAxs`
  del 6 (sus D56 y D61) con `RUTA_DEL_ARREPENTIMIENTO`. La cabecera es la primera pantalla. La vidriera no lo repite en sus
  huecos. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D33)
- **La página `/legales/arrepentimiento`** vive en el grupo `(marco)` del 6, no en `(vidriera)`: no lee el contenido de la
  vidriera para dibujarse. Arriba, el formulario `AxsFormularioDeArrepentimiento`: un `<form method="post">` común hacia
  `POST /api/cobros/arrepentimiento` del CMS (la dirección pública del CMS, `NEXT_PUBLIC_URL_DEL_CMS`, de una función propia
de la página: `opcionesDelCms()` de `lib/cms.ts` del 6 da en el servidor `URL_DEL_CMS`, que puede ser interna, D64), con dos campos
  (`correo`, `sitio`: el nombre o la dirección del sitio). **Sin JavaScript anda igual:** el CMS recibe el formulario y
  responde una página HTML con el mensaje y un enlace de vuelta (D65 del 5), sin CORS y con el límite por persona. **Con
  JavaScript**, el mismo formulario se mejora: llama `pedirArrepentimiento` desde el navegador (CORS, D64 del 5) y muestra
  el `mensaje` en una región `aria-live="polite"` sin salir de la página; los errores de cada campo, unidos con
  `aria-describedby`. En un `<noscript>`, además, el correo y el WhatsApp de Axs. Sus textos (título, etiquetas, ayuda,
  botón, error de red, el correo y el WhatsApp de Axs para el `<noscript>`) van en
  `TEXTOS_DEL_SITIO.formularioDeArrepentimiento` de `lib/textos.ts`, no en el CMS (`TEXTOS_DEL_SITIO.arrepentimiento` ya
  es el texto del enlace de la cabecera y el pie del 6 y queda como está, D64). Debajo, si llega, el documento `arrepentimiento` de
  `axsLegales`; si el CMS falla, si el documento falta o si el sitio está `noDisponible`, la página queda con el formulario.
- **El navegador llama al CMS directo,** con el formulario común o con `fetch`, así el límite de 5 por hora ve a la
  persona. No es una acción de servidor: desde el servidor del sitio, el límite vería una sola dirección para todo el mundo
  y cualquiera podría dejar el botón sin servicio (D32, D48). El panel no es el camino sin JavaScript: pide iniciar
  sesión, y la norma pide el botón sin registrarse.
- **A confirmar con un abogado:** que la cabecera cuente como primera pantalla y que pedir la confirmación por correo
  cumpla la norma (D55 del 5, D58 del 6). Queda en los riesgos.

## 16. Buscadores y redes

- **Metadatos por página** con `generateMetadata`: título y descripción del `seo` de la sección dueña de la página (el
  inicio usa `ajustes.seo`; contacto, el título de su sección y la descripción de `ajustes.seo`; legales, el título del
  documento). `metadataBase` y la dirección canónica de cada página salen de `URL_DEL_SITIO_DE_AXS`, la misma variable de
  entorno que usan el 5 y el 6 para los correos, CORS y las vueltas del pago (D44); sin ella no hay canónica.
  **Indexar es una señal aparte** (D50): `INDEXAR_SITIO_DE_AXS=1` solo en producción, apagada por omisión. Sin ella, cada
  página dice `noindex`, `robots` no deja indexar nada y el `sitemap` está vacío, aunque `URL_DEL_SITIO_DE_AXS` exista (en
  desarrollo y en la copia de prueba también existe). **Con el sitio `noDisponible`**, el `generateMetadata` de cada página
  devuelve `noindex` (un layout no puede cambiar los metadatos de una página, D51). Decants lo resuelve con dos funciones
  (`metadatosDe` pone `index: true` con dominio y `metadatosSinServicio` pone `noindex`,
  `sites/perfumerias/decants/lib/metadatos.ts:60` y `72`); la vidriera usa una sola, `metadatosDe`, con el estado de
  `leerVidriera`.
  `ajustes.urlDelSitio` no se usa en la vidriera: lo ve solo el panel («Ver sitio»), y la lista de despliegue pide que el
  dominio del cliente `sitio-de-axs` sea el de la variable. El título de cada página es su `seo.titulo` tal cual, que ya lleva la marca (sin `title.template`, D89). `lang="es-AR"`, `locale: "es_AR"`.
- **Open Graph y la tarjeta grande de X:** la imagen del `seo` de la página o, sin ella, la de `ajustes.seo.imagen`, de
  1200 por 630 (la descripción del campo en el panel lo dice), como dirección `https://` absoluta del CMS con su ancho y su
  alto; una dirección relativa no se publica en `og:image` (se resolvería contra el dominio de la vidriera). No se generan
  imágenes por código. [Propuesta] (D27, D42)
- **`sitemap.ts`:** el inicio, `/planes`, `/a-medida` y `/contacto` si sus secciones están, una entrada por rubro
  abierto, las dos legales y `/alta` (la puerta del alta; sus páginas internas no), todas con `URL_DEL_SITIO_DE_AXS`.
  Sin `INDEXAR_SITIO_DE_AXS` o sin la dirección, vacío.
- **`robots.ts`:** sin `INDEXAR_SITIO_DE_AXS` o sin la dirección, no indexar nada (como decants); con las dos, todo menos la vista previa, con el
  mapa del sitio. `/alta/**` no se bloquea: un `Disallow` impediría que los buscadores lean el `noindex` del 6 y
  `/alta/condiciones`, enlazada desde todas las páginas, podría quedar indexada sin contenido. [Propuesta] (D30, D44)
- **Datos estructurados:** en el inicio, una `Organization` con el nombre, el área (`datosDeContacto.localidad`) y las
  redes del pie; en `/planes`, el `Service` de la sección 10. Escapados con `jsonParaUnScript`.
- **Rutas estáticas con revalidación:** las páginas se generan en el build y se revalidan como `obtenerSitio` (60
  segundos) y los precios (300); `obtenerOpcionesDelAlta`, que es pública con 60 por minuto por dirección, se lee con
  `leerLasOpcionesDelAlta` del 6 (60 segundos en la memoria del servidor) para que no se gaste el límite (la dirección del
  servidor es una sola); `obtenerOpcionesDelAlta` no acepta `next: { revalidate }` (D56).
  `generateStaticParams` en rubros y legales, con `dynamicParams` para que un rubro nuevo aparezca sin compilar. **El build
  necesita el CMS** (como decants, su `Dockerfile`): lo dice el `Dockerfile` de la tarea 12 y queda para el proyecto 8.

## 17. Rendimiento

Presupuestos, medidos en `next start` contra el CMS local con la carga inicial: [Propuesta] (D24)

| Medida | Presupuesto | Cómo se mide |
|---|---|---|
| LCP del inicio, `/planes` y un rubro | 2,5 s o menos, celular de 390 px, red lenta simulada (1,6 Mbps, 150 ms) y CPU 4 veces más lenta | `sites/axs/pruebas/medirLcp.mjs` (nuevo, `playwright-core` con CDP y un `PerformanceObserver` de `largest-contentful-paint`), la mediana de cinco cargas |
| CLS | 0,1 o menos | el mismo script (`layout-shift`) |
| JavaScript de la primera carga del inicio | el de la base más 15 KB comprimidos o menos, sin Zod. La base se mide en una página de la vidriera sin secciones, con el layout de la vidriera y `Reveal` cargado, armada solo en una copia de prueba: ni el 404 ni `/alta` cargan Framer Motion (D41, D49, D56). La cifra se anota | `pesoDeLaPagina.mjs` de Sabrina, adaptado a cada ruta |
| Imagen de la portada | 150 KB o menos a 390 px | `getImageProps` de `next/image` para las dos fuentes del `<picture>` (la del celular y la del abanico, las dos en WebP: el sitio no pide `images.formats`, así que no sirve AVIF, D118; `sizes` correctos) y `fetchPriority="high"` en la `<img>`; sin `preload`, que Next desaconseja cuando la imagen del LCP cambia con el ancho (D52) |

- Las páginas son componentes de servidor; solo son de cliente la entrada con movimiento (`Reveal` del paquete, nunca en la
  portada), el video y el formulario de arrepentimiento.
- Una sola imagen por página con `fetchPriority="high"`, la principal de la primera pantalla: la de la portada en el inicio y la
  primera captura del muestrario en la página de un rubro (D94 c). El resto, diferidas con su tamaño reservado; las otras capturas de
  ese muestrario, que están en la primera pantalla aunque no se vean, con `fetchPriority="low"` (D95).
- **`next/image` hacia el CMS** (D42): las fotos llegan con la dirección de `serverURL` de Payload, de otro origen.
  `next.config.ts` suma `images.remotePatterns` con el origen del CMS de producción y el de desarrollo, leídos al construir.
  La tarea 7 comprueba en la documentación de Next 16 si en desarrollo bloquea las direcciones locales y, si es así,
  suma el permiso solo en desarrollo. Las secciones de catálogo siguen con su `<img>`.
- El video del lujo con `preload="none"`: no pesa hasta que se toca.
- Las fuentes con `next/font` (servidas desde el sitio, con `display: swap`, solo latín).
- Nada de terceros (sección 19).

## 18. Accesibilidad (AA)

- Contraste: el test de la matriz del proyecto 4 recorre `axsDia` y `axsNoche` (texto, texto secundario y tenue sobre
  fondo y superficie; texto sobre el acento).
- Un enlace «Saltar al contenido», **lo primero que se puede enfocar** (antes de la cabecera, en el layout raíz de la
  vidriera), y `<main>`, `<nav>`, `<header>`, `<footer>`. Su texto vive en `lib/textos.ts` del 6, como el del 404 (D24 del
  proyecto 4, D29 del 6): es parte de la página, no de una sección, y se tiene que dibujar aunque el CMS no responda.
  [Propuesta]
- **Ningún botón sobre el acento:** como ninguna sección pinta su fondo con el acento (D38), el botón lleno y su anillo de
  foco siempre quedan sobre `--fondo` o `--superficie`, con 3:1 o más contra ellos (un test lo mide en las dos paletas).
- Un solo `h1` por página (el título de la sección dueña) y niveles sin saltos.
- Foco visible con el anillo de la paleta en todo control; objetivos de toque de 44 px.
- Los precios se leen enteros («$ 29.900 por mes») porque el número y su unidad están en el mismo párrafo.
- El video tiene controles, póster y no suena solo; la grabación lleva un texto que dice qué muestra.
- Sin movimiento con `prefers-reduced-motion` y con el estilo `sin-animacion`.
- Comprobación: tests de estructura con `happy-dom` (landmarks, un `h1`, textos alternativos) y una pasada a mano con la
  auditoría de accesibilidad de Lighthouse en Chrome y con el teclado solo, anotada en el cierre.

## 19. Privacidad y terceros

- **Sin rastreadores ni analítica en el lanzamiento.** Ningún script, fuente, píxel ni iframe de otro origen. Las únicas
  peticiones de la página van al propio sitio y a las fotos del CMS. Un test lo comprueba sobre el HTML del build.
  [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D13)
- **La conversión se mira en las altas:** el proyecto 6 guarda el plan y el rubro de cada alta, y eso dice qué rubro y qué
  plan convierten. Medir visitas queda para el proyecto 8, con una herramienta propia sin cookies y una decisión
  registrada.
- **Sin cookies** en la vidriera (la vista previa usa las suyas, solo en el grupo de la vista previa). El formulario de
  arrepentimiento llama al CMS con `credentials: "omit"`.

## 20. La edición desde el panel y la vista previa

- Axs edita su sitio en el espacio del cliente «Axs», con las pestañas de siempre. Las ocho exclusivas aparecen con su
  etiqueta («Portada», «Rubros», «El panel», «Planes», «A medida», «Lujo», «Cierre», «Legales»). No hace falta ningún
  permiso nuevo: el Dueño de Axs tiene todos.
- **Vista previa en una pestaña y vista al costado,** como decants: el grupo `(vista-previa)`, con su propio layout raíz
  sin cabecera ni pie (D34), y los handlers que hoy copian todos los sitios a medida (D36 del 4b). El `proxy.ts` del 6
  (hoy solo `matcher: "/alta/:path*"`) suma la vista previa: un solo `proxy` que decide por la ruta, con `matcher:
  ["/alta/:path*", "/vista-previa/:path*"]`; `/vista-previa/en-vivo` lleva `frame-ancestors` del panel y el resto de la
  vista previa `frame-ancestors 'none'`, como decants, y la rama de `/alta/**` no cambia (D46, D56). La mudanza de esas
  piezas al paquete está a medias: `VistaEnVivo` y sus mensajes salen de `@axs/secciones/vista-previa` y `origenDelPanel`
  de `@axs/secciones/panel`; lo demás se copia de decants con el comentario de dónde sale. [Propuesta] (D23, D57)
- **La pestaña tiene su página:** `app/(vista-previa)/vista-previa/borrador/page.tsx` dibuja el borrador, y el `route.ts`
  copiado redirige ahí, no a `/` como el de decants. Las páginas de `(vidriera)` no leen el modo borrador y siguen
  estáticas; el proxy no corre en ellas (D64).
- **La vista previa dibuja todas las secciones visibles** en el orden del documento, cada una con su componente de página
  (la de planes completa, los rubros con su detalle, los legales), una debajo de otra: quien edita ve lo que cambia
  aunque viva en otra página. Los enlaces internos no navegan en la vista al costado.
- **Los precios en la vista previa** los lee la página de la vista previa en el servidor y los pasa al componente del
  navegador. Sin precios, `textos.sinPrecios`.
- **El botón de la cabecera** de los ajustes (`ajustes.cabecera.boton`, una acción) no se dibuja en la vidriera: la
  cabecera repite el botón de la portada, que va al alta. El campo queda en el panel sin efecto para este sitio; ocultarlo
  por molde es un cambio aparte. [Propuesta] (D20)

## 21. Parámetros y permisos

- **Parámetros:** ninguno nuevo (D25). Precios, descuento anual y cuotas del proyecto 5; lugares del 4. El plazo de entrega
  del plan a medida es texto del CMS: ninguna conducta depende de él todavía. Cuando una dependa (por ejemplo, un aviso de
  atraso), pasa a parámetro y el texto suma `{dias}`.
- **Permisos:** ninguno nuevo.

## 22. Tests

Con test primero (CLAUDE.md, `docs/auditoria/config.yaml`). Cada test nuevo se valida rompiendo a mano la regla que nombra.

- **cms-client:** `armarMolde` acepta el molde `axs`; la regla de la paleta oscura lo incluye; los esquemas rechazan una
  variante desconocida y aceptan el contenido de referencia del sitio de Axs.
- **secciones:** el contraste de `axsDia` y `axsNoche`; `axsDia` tiene los mismos valores que `BASE_DE_AXS` del 6, y
  `axsNoche` tiene el fondo oscuro (D57).
- **CMS:** los bloques guardan y leen por REST y API local; cada regla de la sección 13 con su mensaje; el armado pone
  `lugares` igual al parámetro, y cambia cuando cambia el parámetro, en lo publicado y en las dos vistas previas; ningún
  otro sitio lee el global (un espía en `findGlobal`); el contenido publicado de los sitios de hoy es igual antes y
  después; las migraciones suben, bajan y vuelven a subir, y revertir con una fila real se niega sin cambiar nada (D43);
  la regla de las familias del inicio (D40); la carga inicial deja al cliente con cortesía y un sitio que no
  se publica por los textos legales de ejemplo, y que se publica al reemplazarlos.
- **sites/axs:** cada botón de contratar con su `direccionDelAlta`; ningún `/alta` escrito en la vidriera; `seccionesDelInicio` y
  `menuDe` con secciones ocultas y ausentes; una ruta de rubro por cada molde genérico; `completarMarcas`; cada componente
  con y sin precios; ningún monto escrito en el código del sitio (busca `/\$\s?\d/`, `29.900`, `29900`, `49.900`,
  `300.000` y cualquier número de cinco o más cifras en `.ts` y `.tsx` fuera de los tests; no `$` a secas, que encuentra
  cada `${` de una plantilla); ningún color, texto ni fuente escritos
  (los detectores de siempre, copiados de decants); metadatos, `sitemap` y `robots` con y sin dominio; datos
  estructurados escapados; el 404 de un rubro oculto y de un documento que no existe; ningún origen de terceros en el
  HTML del build; el formulario de arrepentimiento con el CMS caído; `og:image` absoluta; `/alta/x` con `frame-ancestors
  'none'` después del proxy; la portada sin `Reveal`; cero rubros abiertos y el alta cerrada.

## 23. Riesgos

1. **La base del 6 no es la que este diseño supone.** Detecta: la tarea 1 compara la base con la tabla de la sección 2.
   Mitiga: todo lo que se espera tiene un «si no está» y queda anotado.
2. **Un precio de la vidriera distinto del que cobra el alta** en los 5 minutos que la vidriera guarda la lista, el día que
   empieza una nueva. Mitiga: la lista nueva se anuncia con 30 días (D2 del 5) y el texto de cambio de precios lo dice;
   el alta cotiza siempre con la vigente.
3. **El dato de lugares rompe el armado de otro sitio.** Detecta: el test de antes y después y el espía del global.
4. **Las capturas quedan viejas** cuando cambia un sitio de muestra. Mitiga: el script las regenera; la lista de chequeo
   antes de publicar las mira.
5. **El abogado no acepta la cabecera como primera pantalla o la confirmación por correo.** Mitiga: el enlace es una pieza
   del marco del 6 y se mueve en un solo lugar; la confirmación es una línea del servicio del 5 (su D55).
6. **El cobalto se lee como el SaaS azul de siempre.** Detecta: la prueba de la frase del competidor sobre las capturas.
   Mitiga: sin gradiente ni brillo, las capturas como protagonistas; la alternativa de D16 (amarillo y tinta).
7. **El campo del botón de la cabecera confunde a quien edita** (D20). Mitiga: su descripción en el panel lo dice.
8. **El CMS no responde y alguien quiere arrepentirse.** La página está en el grupo `(marco)` y sus textos en el código: el
   formulario se dibuja igual; si la ruta del 5 tampoco responde, muestra el error de red con el aviso del panel.

## 24. Fuera de alcance

El alta y su vista previa; el formulario del plan a medida; el dominio y el despliegue; los textos legales definitivos;
la medición de visitas; un blog o novedades; testimonios y cifras inventados; una página por sección de lujo; traducciones.

## 25. Lo que queda para quien construye

- **Comparar la base del 6** con la sección 2: hecho el 2026-12-29 (D56 y D57); la tarea 1 solo mira si algo cambió desde
  `5dc332c`.
- **La maqueta aprobada** por Fabricio antes de las páginas (tarea 6b, D58), y con ella los valores finales de las paletas
  y la tipografía.
- **Juntar el rediseño de los sitios** (PR #11) antes de la tarea 2 si está listo (D59), y cargar las fotos reales de Rocío
  Villalba y Perfumería Acosta antes de sacar las capturas.
- **Los textos de partida** de la plantilla, con las reglas del copy: voseo, nombres de Formosa, sin raya, sin verbos de
  relleno, números orgánicos.
- **El `PRODUCT.md` de `sites/axs`**: diales (variación media, motion bajo, densidad baja), voz, anti-referencias y la
  regla de las capturas reales.
- **Pedir a Sabrina su permiso escrito** si Fabricio quiere su sitio como ejemplo.
- **La revisión legal** de las dos páginas antes de publicar, junto con las condiciones del alta del 6.
