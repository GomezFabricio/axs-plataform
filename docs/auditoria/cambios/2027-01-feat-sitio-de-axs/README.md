# Sitio de Axs

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20), corregidos con la revisión del diseño del mismo día (D32 a D53) y puestos
al día el 2026-12-29 contra el código de los proyectos 4 a 6 ya construidos (D54 a D59), sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma un molde a medida con ocho secciones exclusivas, dos paletas, un cliente en la carga
inicial, un dato nuevo en el armado del contenido, tres reglas de cada guardado y tres de publicación, y llena con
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
- `decisiones.md`: D1 a D59 (D32 a D53, de las dos lecturas de la revisión del diseño del 2026-12-20; D54 a D59, de la
  puesta al día del 2026-12-29).
- `tareas.md`: el plan de implementación, 18 tareas en tres fases (la 6b es la maqueta; la 12b, el formulario de
  arrepentimiento). De 17,5 a 26 horas de trabajo propio; unas 24 realistas, más la espera de la aprobación de la maqueta.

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
- **El rediseño sin juntar** (PR #11, D55 y D59): sus migraciones, sus variantes y el diseño nuevo de decants no están en
  esta cadena. Juntarlo antes de la tarea 2 evita renombrar migraciones; las capturas de los ejemplos esperan esa junta y
  las fotos reales de Rocío Villalba y Perfumería Acosta.
- **La maqueta** (D58): sin su aprobación no empiezan las páginas.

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
- **Corregido:** el inicio pesaba 252,9 KB (17,1 KB de más) porque el registro de la vidriera combinaba el del catálogo y cada página
  llevaba sus componentes de cliente sin dibujarlos; sin él, 230,8 KB (D117 b). El video del lujo, con el foco, muestra el anillo de la
  paleta en su marco (D117 e).
- **La imagen de la portada a 390 px:** 31,8 KB en WebP (150 KB de presupuesto).
- **Sin terceros:** el HTML de cada página del build y sus hojas de estilos piden solo al propio sitio y al CMS
  (`tests/sinTerceros.test.ts`).
- **Accesibilidad, Lighthouse 13.7 (Chromium 147):** 100 en `/`, `/planes`, `/rubros/perfumerias` y `/legales/arrepentimiento`, a 390 y a
  1440 px, en `axsDia`; 100 también en `axsNoche` en las tres primeras, y en `/a-medida`, `/contacto`, `/legales/privacidad` y
  `/rubros/marca-personal` a 1440.
- **Con el teclado solo** (1440 y 390 px, las cuatro rutas y `/a-medida` con el lujo a la vista): «Saltar al contenido» es lo primero, se
  ve al enfocarlo y lleva al contenido; todo control tiene el anillo de la paleta (los puntos del muestrario lo dibujan en su etiqueta); el
  orden sigue la página; el botón del lujo arranca el video sin sonido, con controles, y el foco pasa al video; en el formulario de
  arrepentimiento, mandar vacío marca los dos campos (`aria-invalid` y su error en `aria-describedby`) y lleva el foco al primero, y una
  respuesta lleva el foco al mensaje (`aria-live="polite"`). El envío se contestó en el navegador de la prueba, sin ningún servicio real.
- **Sin JavaScript, con menos movimiento y con `sin-animacion`:** ninguna entrada queda oculta en ninguna página (con JavaScript y
  `suave`, las entradas aparecen al bajar).
- **Anotado y no tocado** (es del marco del 6, D117 f): la marca de la cabecera (42 por 32 px) y el salto (40 px de alto) miden menos de
  44 px; a 390 px el tabulador baja al menú y vuelve arriba al botón de arrepentimiento.
