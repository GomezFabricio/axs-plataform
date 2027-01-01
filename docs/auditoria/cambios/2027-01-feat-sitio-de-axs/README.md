# Sitio de Axs

**Tipo:** feat
**Estado:** construido y revisado (2026-12-30), con la ola de arreglos de la revisión final hecha (D121 a D125), en la rama
`feat/sitio-de-axs`, sin subir. Las 18 tareas están hechas; queda abierto lo que depende de material, permisos o servicios reales (el `## Cierre`, «Diferido» y «A confirmar por Fabricio»). Diseño y plan escritos el
2026-12-20, corregidos con la revisión del mismo día (D32 a D53) y puestos al día el 2026-12-29 contra el código de los proyectos 4 a 6
(D54 a D59)
**Nivel de ceremonia:** Completo
**Estructural:** true (suma un molde a medida con ocho secciones exclusivas, dos paletas, un cliente en la carga
inicial, un dato nuevo en el armado del contenido, tres reglas de cada guardado y cinco de publicación, y llena con
páginas la aplicación `sites/axs/` que creó el proyecto 6)
**Rama:** `feat/sitio-de-axs`, nacida de `feat/alta-con-vista-previa` en `5dc332c`; va como PR #14 sobre el #13 (D55,
`tareas.md`, «Orden con los otros proyectos»)
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (molde `axs`, sus claves y esquemas, su plantilla),
`packages/cms-client/src/contrato.ts`, `packages/secciones/src/paletas/` (las dos paletas), `apps/cms/src/secciones/`
(bloques, mapeadores, reglas, contexto del armado), `apps/cms/src/seed/` (el cliente `sitio-de-axs`),
`apps/cms/src/migrations/`, `apps/cms/tests/`, `sites/axs/` (las páginas de la vidriera, `next.config.ts` y el
`proxy.ts` del 6, sin tocar `/alta`), `docs/arquitectura/overview.md`

**Autoridad:** Fabricio delegó las decisiones de producto el 2026-12-20 («Tienes libertad de desicion, luego corregimos si
es necesario»). Cada decisión tomada así lleva la marca **[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**,
con su razón y lo que cuesta si está mal (`decisiones.md`).

---

## Qué

El proyecto 7 de `docs/modelo-de-negocio.md` (sección 9): «Vidriera con planes y embudo». El modelo lo describe en la
sección 6.1: el sitio propio de Axs «presenta los servicios, muestra los planes con sus precios, usa técnicas de
marketing (embudo) y permite contratar ahí mismo», y «se construye con la misma biblioteca de secciones: es vidriera y
prueba del sistema».

- **Las páginas de la vidriera** en `sites/axs/`: el inicio, planes y precios, una página por rubro con sus ejemplos, el
  plan a medida con las secciones de lujo, contacto, privacidad y arrepentimiento (las condiciones de contratación son
  las del alta, `/alta/condiciones`, del proyecto 6). Todo botón de contratar lleva a `/alta?plan=…&rubro=…`, armado con
  `direccionDelAlta()` del proyecto 6.
- **El contenido vive en el CMS**, como el de cualquier sitio: Axs es un cliente más (`sitio-de-axs`) con un molde a
  medida (`axs`) y lo edita desde su panel, con borrador, vista previa y publicación.
- **Los precios nunca se escriben:** llegan de `obtenerPrecios()` (proyecto 5). Si no llegan, la página no muestra
  ningún monto.
- **Los ejemplos son reales:** capturas de los sitios de muestra (Rocío Villalba, Perfumería Acosta) y del sitio a
  medida de decants, con su nombre provisorio y sus datos de prueba, cada una con su aclaración (D54). Sabrina es el
  segundo ejemplo a medida, solo con su permiso escrito.
- **Una maqueta aprobada antes del código** de las páginas: la vidriera es un sitio a medida y sigue la regla de Fabricio
  para esos sitios (D58).
- **El botón de arrepentimiento sin sesión** (Resolución 424/2020): el formulario de `/legales/arrepentimiento` que
  llama `pedirArrepentimiento` del proyecto 5 y se dibuja aunque el CMS no entregue el contenido de la vidriera (D32).
- **Sin rastreadores.** Ningún servicio de terceros carga en la página.

## Por qué

Es el embudo por el que llega una clienta sola (modelo, sección 6.2: «La clienta sola»). Sin él, el alta del proyecto 6
no tiene puerta de entrada y el plan genérico no se puede vender sin trabajo manual. Y es la prueba pública de que la
biblioteca de secciones sirve para algo más que los sitios de las clientas.

## Alcance

**Entra:** el molde `axs` con sus claves, esquemas, bloques, mapeadores, reglas y plantilla; las dos paletas; el dato de
lugares por rubro en el armado; el cliente `sitio-de-axs` en la carga inicial, con cortesía; las capturas de los
ejemplos; las páginas y lo que llena la cabecera y el pie de la vidriera; el formulario de arrepentimiento; metadatos, Open Graph, mapa del sitio, `robots` y datos
estructurados; la vista previa del panel para la vidriera; las mediciones de rendimiento y accesibilidad; tests y
documentos.

**No entra:** el alta (`/alta`, su formulario, su vista previa, el pago y los accesos: proyecto 6), el formulario breve
del plan a medida (proyecto 6, modelo 6.3), el dominio de Axs y el despliegue (proyecto 8), la redacción final de los
textos legales (la revisa un abogado), medir visitas (decisión D13), un blog, testimonios inventados, la tienda.

## Lo que dejó el proyecto 6

El 6 creó la aplicación y su base; este proyecto la llena. Detalle en `diseño.md`, sección 2, en `tareas.md`, «Lo que
este plan usa del código», y en `sites/axs/README.md` («Qué es del proyecto 6 y qué del 7»). Comprobado en `5dc332c`;
las diferencias con lo que suponía este plan están en D56 y D57. Lo esencial:

1. `sites/axs/` (paquete `@axs/sitio-axs`, puerto 3106) con `lang="es-AR"`, Bricolage Grotesque como `--fuente-titulos`
   y `--fuente-texto` (`lib/fuentes.ts`), y `PALETA_DE_AXS = armarPaletaDelCatalogo(BASE_DE_AXS)` (azul cobalto sobre gris
   frío, `lib/paleta.ts`).
2. **Un layout raíz por grupo** (D61 del 6, pedido por este proyecto en D34): `app/(marco)/layout.tsx` con `/alta/**`, que
   también recibe la página de arrepentimiento del 7; el 7 hace sus layouts raíz `(vidriera)` y `(vista-previa)`; el 404
   en `app/global-not-found.tsx`.
3. `CabeceraDeAxs` y `PieDeAxs` con el hueco `children` para la navegación y los enlaces del 7, y los dos con el enlace fijo
   al botón de arrepentimiento (D56 y D61 del 6); el pie, también el de `/alta/condiciones`. El 7 no los repite. Y
   `lib/textos.ts` (ya con «Saltar al contenido») con el test de que ningún `.tsx` escribe texto.
4. `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? })` desde `@axs/cms-client/claves`, reexportada en
   `lib/alta/direccion.ts`; las opciones y los precios con su memoria del servidor, `leerLasOpcionesDelAlta` (60 s) y
   `leerLosPrecios` (300 s) en `lib/alta/`. `/alta` acepta el rubro solo con el plan genérico.
5. `/alta/condiciones` con las condiciones de contratación (parámetro del 6) y `/alta/**` con `noindex` y
   `frame-ancestors 'none'`, este último puesto por `proxy.ts` (que el 7 amplía a la vista previa, D56).
6. Del proyecto 5: `pedirArrepentimiento` con CORS para el origen de `URL_DEL_SITIO_DE_AXS`, `RUTA_DEL_ARREPENTIMIENTO`
   y `POST /api/cobros/arrepentimiento` también con un formulario común (sus D64 y D65, pedidos por este proyecto en D32 y
   D48).

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: D1 a D125 (D32 a D53, de las dos lecturas de la revisión del diseño del 2026-12-20; D54 a D59, de la
  puesta al día del 2026-12-29; D60 a D117, de la junta del rediseño, la maqueta y las tareas 2 a 15; D118 y D119, del cierre;
  D120, de la simetría de las filas; D121 a D125, de la ola de arreglos de la revisión final).
- `tareas.md`: el plan de implementación, 18 tareas en tres fases (la 6b es la maqueta; la 12b, el formulario de
  arrepentimiento), con sus casillas tachadas donde se observó el resultado y anotadas donde quedan abiertas.

## Parámetros

Ninguno nuevo (D25). Usa los de otros proyectos: los precios, el descuento anual y las cuotas de `listas-de-precios`
(proyecto 5) y `lugaresPorMolde` (proyecto 4). El plazo de entrega del plan a medida es un texto del CMS mientras ninguna
conducta del sistema dependa de él.

## Riesgos

- **Un precio distinto del que se cobra:** la vidriera y el alta leen la misma lista; la vidriera la guarda 5 minutos.
  Un test busca montos escritos en el código del sitio.
- **Un ejemplo que parece un negocio real:** cada ejemplo inventado lleva su aclaración, y una regla no deja publicar
  sin ella. Sabrina aparece solo con su permiso escrito.
- **Textos legales sin revisar al público:** nacen como texto de ejemplo y la regla de siempre no deja publicar hasta
  reemplazarlos.
- **Lo compartido:** el dato de lugares toca el armado del contenido de todo sitio (sus dos entradas, que sirven a lo publicado y a las tres vistas previas, D57). Se cubre con el
  test de contenido publicado de los sitios de hoy, igual antes y después.
- **Peso de la página:** capturas grandes y un video. Presupuestos medidos con los scripts del repo (sección 17 del
  diseño): el JavaScript, como la base del 6 más 15 KB (D41).
- **El botón de arrepentimiento:** sin él no se vende nada (D55 del 5). Vive fuera del layout que lee el CMS y sus
  textos están en el código; un test lo dibuja con el CMS caído.
- **El PR #11 (`feat/rediseno-de-sitios`) queda reemplazado por esta cadena** (D125): el rediseño ya está juntado en esta rama
  (D62), con sus cinco migraciones re-fechadas (`20261229_063105_...` y las cuatro que siguen, D60 a D62). El #11 las trae con los
  nombres viejos (`20261228_053105_rediseno_productos` y las otras cuatro): si se fusionan los dos, en cualquier orden, `develop`
  queda con dos copias de las mismas cinco migraciones con nombres distintos y Payload intenta sumar dos veces las mismas
  columnas. El #11 se cierra sin fusionar (o se fusiona solo re-fechado igual, lo que lo vuelve vacío); cerrarlo es decisión de
  Fabricio y tiene que estar dicho antes de abrir el #14. Una base que ya corrió las migraciones con los nombres viejos necesita
  el `UPDATE payload_migrations` de D30 (f) del rediseño antes de migrar (así se hizo con `axs_verif_vista_decants`).
- **La maqueta** (D58): aprobada en D63; las páginas siguen la maqueta aprobada y sus diferencias están anotadas (D87, D88, D120,
  D121).

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D16 y D58:** la dirección de diseño, «el muestrario»: el producto a la vista, con la portada como un abanico quieto de
   capturas reales de dos sitios de muestra en varias paletas (D36). Usa la paleta y la tipografía que fijó el 6 (azul
   cobalto sobre gris frío, Bricolage Grotesque). Desde D58 es la propuesta de partida de la maqueta que Fabricio aprueba
   antes del código; la alternativa de Archivo ya no vale, porque es la de decants en el rediseño (D59).
2. **D5 y D18:** las páginas (inicio, planes, una por rubro, a medida, contacto, legales) y las preguntas frecuentes en
   la página de planes, no en el inicio.
3. **D11 y D54:** el lujo se muestra con una grabación de las secciones de lujo de decants que se reproduce al tocarla,
   y la sección nace oculta hasta que haya material filmado o los giros del rediseño. Decants es el ejemplo a medida, con
   su nombre provisorio y la aclaración de que sus datos son de prueba.
4. **D13:** sin medición de visitas en el lanzamiento; la conversión se mira en las altas.
5. **D33 y D32:** el enlace al botón de arrepentimiento en la cabecera (la primera pantalla) y en el pie de todas las
   páginas, y el formulario sin sesión de `/legales/arrepentimiento`. El abogado confirma la ubicación y que la
   confirmación por correo del 5 cumpla la norma.

Las otras cuatro que se decidieron sin Fabricio con la revisión: D35 (la paleta la elige Axs en el panel; el alta sigue
clara), D36 (la portada quieta), D37 (con el alta sola cerrada, los botones dicen «Escribinos y lo armamos») y D38 (el
cierre sobre la superficie, sin secciones pintadas con el acento). Y de la puesta al día del 2026-12-29, D59: las capturas
de los ejemplos esperan la junta del rediseño y las fotos reales de los sitios de muestra, y `axsNoche` alcanza como la
paleta oscura del molde.

## Cierre

### Rendimiento y accesibilidad (tarea 15)

Medido el 2026-12-30 en el servidor de producción (`output: "standalone"`), contra un CMS de mentira que sirve el contenido de partida
con las fotos de la maqueta aprobada (la carga inicial deja el sitio en borrador y no se puede publicar sin los textos legales
revisados; el porqué y el sesgo, en D117 c). LCP y CLS con `sites/axs/pruebas/medirLcp.mjs`: 390 px, red de 1,6 Mbps y 150 ms, CPU
cuatro veces más lenta, mediana de cinco cargas. JavaScript con `sites/axs/pruebas/pesoDeLaPagina.mjs`.

| Ruta | LCP (presupuesto 2,5 s) | CLS (0,1) | JavaScript comprimido (inicio: 235,8 KB, sin Zod) | Bajó en la carga |
|---|---|---|---|---|
| `/` | 1,18 s (la imagen de la portada) | 0 | 230,8 KB, sin Zod | 484 KB |
| `/planes` | 0,76 s (un párrafo) | 0 | 230,8 KB, sin Zod | 444 KB |
| `/rubros/perfumerias` | 1,02 s (la captura del muestrario) | 0 | 230,8 KB, sin Zod | 544 KB |
| `/legales/arrepentimiento` | 0,66 s (sin presupuesto de LCP) | 0 | 224,3 KB, con Zod (el formulario, D111 e) | 246 KB |

- **La base del JavaScript:** 220,8 KB comprimidos, de una página de la vidriera sin secciones con su layout y `Reveal`, armada en una
  copia de prueba; trae Framer Motion. El presupuesto del inicio es esa cifra más 15 KB (D117 a).
- **Corregido:** el inicio pesaba 252,9 KB (17,1 KB sobre el presupuesto) porque el registro de la vidriera combinaba el del catálogo y cada página
  llevaba sus componentes de cliente sin dibujarlos; sin él, 230,8 KB (D117 b). El video del lujo, con el foco, muestra el anillo de la
  paleta en su marco (D117 e). El registro sin el catálogo ahorró **22,1 KB** (de 252,9 a 230,8 KB).
- **La imagen de la portada a 390 px:** 31,8 KB en WebP (150 KB de presupuesto).
- **Sin terceros:** el HTML de cada página del build y sus hojas de estilos piden solo al propio sitio y al CMS
  (`tests/sinTerceros.test.ts`, sobre el build de la tarea 15 y, en la ola final, sobre un build fresco con `EXIGIR_BUILD_DE_AXS=1`, D123).
  `pnpm test` no construye el sitio: ahí se salta con un aviso «NO SE MIRÓ», y se corre a mano (`sites/axs/README.md`).
- **Accesibilidad, Lighthouse 13.7 (Chromium 147):** 100 en `/`, `/planes`, `/rubros/perfumerias` y `/legales/arrepentimiento`, en el
  celular (390 px) y en el escritorio, en `axsDia`; 100 también en `axsNoche` en las tres primeras, y en `/a-medida`, `/contacto`,
  `/legales/privacidad` y `/rubros/marca-personal` en el escritorio. **El escritorio de Lighthouse mide a 1350 px de ancho** (su preajuste), no
  a 1440 px: los 1440 px son del recorrido con el teclado y de las capturas.
- **Con el teclado solo** (1440 y 390 px, las cuatro rutas y `/a-medida` con el lujo a la vista): «Saltar al contenido» es lo primero, se
  ve al enfocarlo y lleva al contenido; todo control tiene el anillo de la paleta (los puntos del muestrario lo dibujan en su etiqueta); el
  orden sigue la página; el botón del lujo arranca el video sin sonido, con controles, y el foco pasa al video; en el formulario de
  arrepentimiento, mandar vacío marca los dos campos (`aria-invalid` y su error en `aria-describedby`) y lleva el foco al primero, y una
  respuesta lleva el foco al mensaje (`aria-live="polite"`). El envío se contestó en el navegador de la prueba, sin ningún servicio real.
- **Sin JavaScript, con menos movimiento y con `sin-animacion`:** ninguna entrada queda oculta en ninguna página (con JavaScript y
  `suave`, las entradas aparecen al bajar).
- **Una inversión de foco a 1440 px en `/`:** «Armá el tuyo» (el botón del muestrario) se enfoca antes que el punto del muestrario que está
  unos 26 px más arriba, en el mismo renglón. El orden del documento es el lógico y no se tocó; lo dice el recorrido, que lo había llamado
  «el orden sigue la página».
- **Anotado y no tocado** (es del marco del 6, D117 f): la marca de la cabecera (42 por 32 px) y el salto (40 px de alto) miden menos de
  44 px; a 390 px el tabulador baja al menú y vuelve arriba al botón de arrepentimiento.

### Lo demás que se verificó

- **Tests** (tarea 16, sobre el árbol que cierra la rama, con los documentos ya escritos y antes de su commit): `pnpm test` desde la raíz, verde: 499 archivos y 8.484 tests pasan, más 1 omitido, sin «Errors» ni «Unhandled» (cliente del CMS 465 tests,
  secciones 956, CMS 5.601, sitio de Axs 755, genéricos 247, Sabrina 177 y decants 283). El omitido es el de `sinTerceros`, que necesita un build; corrió en la tarea 15 sobre el build de producción. Las cifras de la ola final están en «La ola final de la revisión», abajo. `pnpm typecheck` y `pnpm lint`: verdes en los siete paquetes.
- **Capturas** (tarea 14, D114 l): cada página (inicio, `/planes`, los dos rubros, `/a-medida` con el lujo a la vista, `/contacto`, la
  privacidad y el arrepentimiento) a 1440 y 390 px, en `axsDia` y `axsNoche`, con `suave` y `sin-animacion`: 64 capturas, comparadas una por
  una con la maqueta aprobada en una página `index.html` (en la carpeta de trabajo, fuera del repositorio). **Con las imágenes de la maqueta
  aprobada servidas por un CMS de mentira, no con las fotos reales** de los sitios de muestra (ver «Diferido»).
- **Vista previa del panel** (tarea 13, D113): la pestaña, la vista al costado y la vista en vivo, con sus tests (el token, el
  `frame-ancestors`, el `noindex`, el `proxy.ts` sin cambiar la rama de `/alta`) y probadas a mano con un panel emulado. **No se probó con el
  panel y el CMS reales** (ver «Diferido»).
- **Botón de arrepentimiento** (tarea 12b, D111 y D112): el formulario se dibuja con el CMS caído, con un 500, con el sitio `noDisponible` y
  sin el documento `arrepentimiento` (la tarea 16 lo volvió a romper a propósito, abajo); sin JavaScript se manda como un `<form method="post">`
  al endpoint del CMS y nunca con los datos en la dirección; probado a mano con y sin JavaScript contra un CMS de mentira. Con la señal de
  indexar, el build no pasa si el correo y el WhatsApp de Axs son los de ejemplo (D112).
- **Contenido de los otros sitios sin cambios:** el contenido publicado de Sabrina, Acosta, Rocío Villalba y decants es el mismo antes y
  después (la tarea 4 lo comparó), y el endpoint de esos sitios no lee el global de parámetros (abajo, casos 6).

### Reglas rotas a propósito (tarea 16)

CLAUDE.md pide, antes de cerrar un cambio que toque el contenido que ve el público, romper a propósito las reglas afectadas sobre una copia y
comprobar que la suite lo nota. Se hizo en un `git worktree` descartable sobre `d8a026c`, fuera del repositorio, con las dependencias
instaladas con `pnpm install --frozen-lockfile --offline`; cada rotura se aplicó, se corrió el test que nombra la regla y se deshizo; la copia
se borró al terminar. Las 21 roturas hicieron fallar al menos un test (los tests que fallan, entre paréntesis).

| Regla | Rotura | Lo que falló |
|---|---|---|
| Aclaración de un ejemplo inventado | 1a. la regla no exige nada | 4: `publicar-sitio-de-axs`, `reglas-de-axs` |
| | 1b. un ejemplo sin el dato `inventado` cuenta como real | 1: `reglas-de-axs` («uno que no dice si es inventado cuenta como inventado») |
| | 1c. una aclaración en blanco vale | 3: `publicar-sitio-de-axs`, `reglas-de-axs` |
| Textos legales de ejemplo | 2a. la regla del texto de ejemplo (`reglaDelTextoDeEjemplo`) no corre | 12: `carga-del-sitio-de-axs`, `plantilla`, `textoDeEjemplo` |
| | 2b. un apartado de la privacidad deja de marcarse a reemplazar en la plantilla | 1: `carga-del-sitio-de-axs` («publicarlo se rechaza por los textos legales de ejemplo y el WhatsApp») |
| Marca de otro campo | 3a. un campo admite cualquier marca | 8: `publicar-sitio-de-axs`, `reglas-de-axs` |
| | 3b. un apartado legal admite cualquier marca (la privacidad con `{plazo}`) | 2: `reglas-de-axs` |
| | 3c. la regla de las marcas se saca de cada guardado | 8: `publicar-sitio-de-axs`, `reglas-de-axs` |
| Familias del inicio | 4a. la regla no corre | 2: `publicar-sitio-de-axs`, `reglas-de-axs` |
| | 4b. se miran todas las secciones visibles, no solo las del inicio | 2: los mismos dos |
| El `null` de los precios | 5a. un error del CMS ya no da `null` y se propaga | 8: `precios`, `planes`, `inicio`, `aMedida` |
| | 5b. sin precios, `/planes` no dice nada | 1: `planes` |
| | 5c. el descuento anual en 0 dibuja «0 % menos» | 3: `planes`, `inicio` |
| | 5d. un monto escrito en un componente | 2: `planes`, `sinPreciosEscritos` |
| Lectura del global solo con `axsRubros` | 6a. se lee siempre | 6: `lugares-en-el-armado` |
| | 6b. la guarda mira otro tipo de sección | 5: `lugares-en-el-armado` |
| | 6c. nunca se lee (no llegan los lugares) | 7: `lugares-en-el-armado` |
| Arrepentimiento con el CMS caído | 7a. el `catch` de la lectura deja de atrapar | 6: `arrepentimiento` |
| | 7b. la página exige el documento del CMS | 8: `arrepentimiento` (CMS caído, `noDisponible`, sin el documento, 500) |
| | 7c. los metadatos le piden contenido al CMS | 1: `arrepentimiento` |
| | 7d. el formulario se manda por GET | 2: `arrepentimiento` |

Dos intentos no dieron rojo, y no son huecos de la suite: hacer que lance el caso `noDisponible` o la falta del documento **dentro** del `try` de
la lectura del documento no cambia lo que ve la persona, porque el `catch` devuelve `null` igual (D119 b). Lo que sí importa, que la página
exija el documento fuera del `try`, lo notan 8 tests.

### A confirmar por Fabricio

Decisiones tomadas sin él (con su costo si están mal, en `decisiones.md`). Las cinco de más peso están en «Para Fabricio», arriba. **Siguen
abiertas todas las decisiones que llevan la marca «a confirmar» en `decisiones.md`, también las de D1 a D53** (unas 25, delegadas el
2026-12-20), aunque no se repitan una por una en esta lista.

1. **Los ejemplos y el nombre de decants (D54, D60, D63):** decants con su nombre provisorio y la aclaración de datos de prueba; Sabrina como
   segundo ejemplo a medida, real; el material hecho con IA de decants vale en la vidriera como excepción (D63, duda 2).
2. **La paleta oscura y el marco (D59 c):** `axsNoche` alcanza como la paleta oscura del molde; `/alta` y el arrepentimiento siguen en `axsDia`.
3. **Las siete dudas de la maqueta (D63):** el proceso del encargo, «tu sitio en una dirección de Axs o en tu dominio con el extra», las
   preguntas frecuentes (la baja desde el panel y el aviso antes de un aumento), la frase del WhatsApp y el enlace provisorio a decants.
4. **Los textos de partida de la plantilla (D83):** los textos de la maqueta que cambian en la carga, y «10 días corridos» y los montos
   escritos como texto, que quedan viejos si el parámetro cambia.
5. **Lo que no tiene campo en el CMS:** el cierre de la página del a medida, «Contanos qué vendés.» (D87 a); el cierre «Miralo antes de
   pagar» de `/planes` (D92 g); la línea del plazo de arrepentimiento debajo de los planes del inicio (D114 k, D115 b); la frase de
   «Actualizado el» y el « · » de los documentos, escritos en el código (D109); un título propio para la columna «Qué trae» de un rubro
   (D101). Cada uno pide un campo con su migración y su bloque.
6. **La pasada de diseño tras su pedido de simetría (D96 a D106):** los componentes propios de Axs para el propósito, los pasos y las
   preguntas; el panel alineado arriba y abajo; el par del a medida a la misma altura; los dos planes en la misma caja y altura; el botón
   rectangular de 6 px en todo el sitio, sin la sombra azul; la grilla de 12 columnas y el aire entre secciones; el propósito y los pasos con
   todos sus campos; el panel y los pasos según la cantidad; el ejemplo de partida de cada rubro; los testimonios y el contacto propios.
7. **El orden de la cabecera, distinto de la maqueta aprobada (D88 e)** y los detalles de la pasada final (D114 a a j, D115).
8. **El máximo de tres capturas del panel (D116):** el esquema lo pide y ningún sitio publicado usa cuatro.
9. **La imagen principal de `/a-medida` y el ejemplo de decants (D107, D108):** Fabricio dijo «si, dejalo así» a la portada de Sabrina como
   imagen principal; falta confirmar la negrita del precio del lujo («$ 40.000» sin «desde») y que el cierre de la página siga sin dibujar.
   Con la carga de partida, decants aparece tres veces seguidas en la página (el ejemplo grande, la grabación del lujo y su captura).
10. **El correo y el WhatsApp de Axs para el `<noscript>` del arrepentimiento (D111 f)** y el título de la página, «Arrepentimiento de la
    contratación» (D111 d).
11. **La lógica del token de la vista previa, copiada por tercera vez (D113, D23, D57):** el plan mandaba copiar; extraerla a un paquete es un
    refactor aparte que toca los otros sitios. Y la regla `sin-animacion`, también en su tercera copia (D114 j).
12. **La cabecera compartida con `/alta`:** la marca (42 por 32 px), el salto al contenido (40 px de alto) y el orden del tabulador a 390 px
    no los tiene asignados nadie (D117 f); mirarlos juntos con `/alta`.
13. **Las mediciones contra un CMS de mentira y no contra el real (D117 c)**, y la decisión de dejar el sitio en WebP sin AVIF (D117 f, D119 d).
14. **El texto de partida de la privacidad dice que se guardan los datos del formulario, pero el formulario solo abre WhatsApp** (D109): un
    texto legal que revisa el abogado.
15. **La ola final de la simetría (D121):** los dos botones «Pedí tu sitio a medida» de `/a-medida` en la angosta y contra el borde
    derecho (el del llamado arrancaba en la columna 1); los extras y las preguntas de `/planes` de la columna 1 a la 8 (872 px a 1440,
    en lugar de los 980 y 860 de la maqueta); los ejemplos del a medida del inicio en 6 y 2 columnas, separados por el hueco del sitio.

### Diferido

**Antes de publicar la vidriera (los textos legales y los permisos):**

- **Los textos legales revisados por un abogado y la ubicación de los enlaces** (el botón de arrepentimiento en la cabecera y en el pie, D33).
  Nacen como texto de ejemplo y las reglas no dejan publicar sin reemplazarlos (D84). El abogado confirma también que la confirmación por
  correo del proyecto 5 cumpla la norma.
- **El permiso escrito de Sabrina** para mostrar su sitio y sus fotos, y **sus fotos reales**: su sitio todavía tiene fotos de prueba, y el
  ejemplo y la captura de su panel dependen de eso. Sin permiso o sin fotos, se cambia el ejemplo desde el panel a la portada de decants, sin
  código.
- **El permiso de los dueños de decants** para el nombre real del negocio y sus fotos propias (hoy, nombre provisorio y datos de prueba).
- **Las fotos reales de Rocío Villalba y de Perfumería Acosta** (D59 a): las capturas de los dos rubros y el abanico de la portada se sacan
  de nuevo con ellas, con `sites/axs/pruebas/capturas/ejemplos.mjs`, y la tarea 8 (paso 4) y la 14 (paso 3) se cierran.
  **Cerrado para las muestras** por la rama `feat/cierre-sitio-de-axs`: fotos de licencia libre en lugar de los degradés (commit `0ade40c`, D7, D9), con las capturas sacadas de nuevo; ver `docs/auditoria/cambios/2027-01-fix-cierre-sitio-de-axs/`. Siguen pendientes las fotos propias de cada clienta.
- **El material real del lujo subido al CMS** (el MP4, el póster y la captura de la sección, desde el panel; ya no WebM, D107) y **la
  dirección real de decants** para el enlace «Ver la sección en Decants»: `axsLujo` nace oculta hasta entonces (D63, duda 7).
- **El correo y el WhatsApp reales de Axs** en `lib/textos.ts` (`formularioDeArrepentimiento.correoDeAxs` y `whatsappDeAxs`, hoy los de
  ejemplo): una guarda del build impide publicar con los de ejemplo (D112). Lo mismo el WhatsApp del CMS (D84).
- **Los campos del CMS pendientes para los textos de la maqueta** (D87 a, D92 g, D114 k): cada uno pide un campo, su bloque y su migración.
  **Cerrado** por `feat/cierre-sitio-de-axs` (commit `2a0f61a`, D3, D5 y D10 del expediente `2027-01-fix-cierre-sitio-de-axs`): la garantía, la nota de los extras y los cierres de `/planes` y `/a-medida` llegan del CMS, con su migración.

**El proyecto 8 (dominio y despliegue):**

- **Volver a medir contra el sitio real publicado:** LCP y peso (`medirLcp.mjs`, `pesoDeLaPagina.mjs --hasta 235.8`), la imagen de la
  portada y los terceros (`tests/sinTerceros.test.ts` sobre el build de producción), porque las mediciones de hoy son contra un CMS de
  mentira con el contenido de partida (D117 c).
- **La vista previa desde el panel real:** el `ready` de Payload, el token real con su `Max-Age`, los avisos de las reglas reales,
  `URL_DEL_PANEL` como el origen exacto del admin, Safari dentro del marco, `URL_BASE_DE_VISTA_PREVIA` vacía en producción y el dominio
  `https` del cliente `sitio-de-axs` (tarea 13, paso 4).
- **El paso 4 de la 12b contra el CMS real** sobre una base `axs_verif_*` y el CORS con el origen real de `URL_DEL_SITIO_DE_AXS`.
- **Probar en Linux** la ruta del rubro en mayúsculas y si el ISR guarda el 404 de los parámetros inventados (tarea 10).
- **Un `tsconfig.build.json` que excluya `tests/`** en lugar de copiar `capturasDelSitioDeAxs.ts` en el `Dockerfile` (tarea 12).
  **Cerrado** por `feat/cierre-sitio-de-axs` (commit `71eab40`, expediente `2027-01-fix-cierre-sitio-de-axs`, tarea 5): la imagen compila sin ese `COPY`.
- **Nada impide publicar la vidriera con las fotos de respaldo**, y las capturas viejas con el mismo nombre no se actualizan en una base
  que dura (D86): es parte de la lista de publicación.
- **La medición de visitas** (D13): sin medir en el lanzamiento; la conversión se mira en las altas.

**Lo que la revisión final dejó para después** (la ola de D121 a D125 arregló el resto, abajo):

- **Correr `sinTerceros` y el peso del inicio contra un build en cada publicación:** hoy se corren a mano con `EXIGIR_BUILD_DE_AXS=1`
  (D123); un job del CI o un paso antes de publicar en el proyecto 8 que haga `next build` contra el CMS de mentira y los corra con la
  variable.
- **Los Minor de la revisión final** (M1 a M6): la vidriera y `/legales/arrepentimiento` se pueden enmarcar (`frame-ancestors 'none'` fuera
  de `/alta` y `/vista-previa`); `next dev` escribe el token de la vista previa en la terminal; el `method="post"` del contacto del catálogo
  sin probar en Sabrina, decants y los genéricos; las capturas no elegidas del muestrario en el árbol de accesibilidad; un parámetro
  inventado de `/rubros/[rubro]` y `/legales/[documento]` guardado como 404 de ISR; volver a correr `cms:seed` pisa el borrador de la
  vidriera.
  **Cerrados** por `feat/cierre-sitio-de-axs` (expediente `2027-01-fix-cierre-sitio-de-axs`): M1 (`4938fd1` y, por tramo, `3588b35`), M2 (`4938fd1`), M3 (comprobado, `e479601`, D8), M4 (ya resuelto en D114 e; `35f0ddf`, D4) y M6 (`1406251`). M5 no se toca (D2 de ese expediente: pasa al proyecto 8).
- **Los Minor que cada revisión de tarea dejó anotados**, uno por uno en `task-N-review.md` y en el «Triage del ledger» de `review-final.md`
  (por ejemplo, el `sizes` por defecto de `Ejemplos`, los títulos de test desactualizados de la tarea 5 y la cabecera de la migración de la
  tarea 3). Esos archivos están en `.superpowers/sdd/tareas-2027-01-feat-sitio-de-axs/`, **una carpeta local que git ignora**: no viajan con
  la rama y solo los tiene la copia de trabajo de Fabricio.

### La ola final de la revisión (D121 a D125)

- **El lujo con su página (D122):** un `axsLujo` visible sin `axsAMedida` visible ya no se publica (regla `lujoSinAMedida`, paso
  «Secciones» de «Primeros pasos», y aviso de la vista al costado); y el enlace a la demo con un dominio `.example`, como el
  `https://decants.example` de la plantilla, tampoco (regla `demoDeEjemplo`, con el mensaje en el campo de la dirección).
- **El build que miran `sinTerceros` y el peso del inicio (D123):** sin build, o con uno más viejo que el código del sitio o de los
  paquetes, se saltan con un aviso «NO SE MIRÓ»; con `EXIGIR_BUILD_DE_AXS=1` fallan. El test del peso cuida los 235,8 KB del inicio con la
  misma función que `pesoDeLaPagina.mjs`.
- **El WhatsApp que se lee (D124):** la guarda del contacto de ejemplo también mira que las cifras de `whatsappDeAxs.texto` sean las de su
  número.
- **La simetría (D121):** los dos botones al alta de `/a-medida` en el mismo lugar; los extras y las preguntas de `/planes` sobre la grilla
  de 12; los ejemplos del a medida del inicio sobre sus columnas. `pruebas/simetriaDeLasFilas.mjs` mide también los filetes, las fotos de
  una grilla de adentro y los pares que se repiten.
- **Los documentos (D125):** estos «Riesgos», la nota de que todas las marcas «a confirmar» siguen abiertas, decants tres veces en el
  punto 9, las casillas de `tareas.md` (D119 f), el overview y la frase de los tests de la tarea 16.

Verificado el 2026-12-30 sobre los commits de la ola (en un `git worktree` descartable, con un CMS de mentira y el contenido de partida
con el lujo a la vista):

- `pnpm test` desde la raíz, verde: 502 archivos y 8.534 tests pasan, 5 saltados, sin «Errors» ni «Unhandled» (cliente del CMS 465,
  secciones 956, CMS 5.611, sitio de Axs 795, genéricos 247, Sabrina 177 y decants 283). Los 5 saltados son los de `sinTerceros` y del peso
  del inicio, porque la copia de trabajo tenía un build viejo: la salida lo dice con «NO SE MIRÓ». `pnpm typecheck` y `pnpm lint`: verdes.
- `next build` del sitio: verde. Sobre ese build, con `EXIGIR_BUILD_DE_AXS=1`, `sinTerceros` y el peso del inicio pasan (6 tests, ninguno
  saltado): el inicio pesa 230,8 KB comprimidos, sin Zod. Con un presupuesto de 200 KB el test falla, y con un archivo de `lib/` más nuevo
  que el build, los dos fallan nombrándolo.
- `pruebas/simetriaDeLasFilas.mjs` en las ocho páginas a 1440, 1600 y 390 px: contra la base (b061ca4) fallaban 8 medidas (los dos botones
  de `/a-medida`, los extras y las preguntas de `/planes` y los ejemplos del inicio, a 1440 y 1600); con la ola, ninguna.
- Cada regla nueva se rompió a mano y su test falló (22 roturas: las dos reglas del lujo, la guarda del WhatsApp, el estado del build, la
  medición del peso, las clases de la simetría y las tres medidas nuevas de la prueba).
