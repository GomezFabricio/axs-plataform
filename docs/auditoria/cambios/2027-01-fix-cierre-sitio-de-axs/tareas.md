# Cierre del sitio de Axs: tareas

> Plan de la rama `feat/cierre-sitio-de-axs`. Una casilla se tacha solo cuando se observó su resultado. Cada tarea va en su propio commit
> con Conventional Commits y sin ninguna firma de herramienta.

**Objetivo:** cerrar los diferidos del sitio de Axs que no dependen de nadie de afuera (`README.md`, `decisiones.md` D1 a D3).

**Spec:** `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/` (README `## Cierre`, «Diferido»; `decisiones.md` D87, D92, D110, D114,
D115) y `.superpowers/sdd/tareas-2027-01-feat-sitio-de-axs/review-final.md` (M1 a M6).

## Global Constraints

- **Nada en pantalla.** Fabricio corre un script que hace clics: prohibido abrir navegadores con ventana, Preview, `open`, el MCP de
  Playwright o el de Chrome. Las capturas se sacan solo con Chromium headless desde un script de Node.
- Test primero: se ve fallar el test, se escribe el código, se corre verde. `pnpm typecheck` y `pnpm lint` limpios antes del commit.
- Los tests del CMS necesitan el Postgres de `localhost:5432` (ya levantado). Nunca escribir en las bases `axs_cms`, `axs_cms_baseline`,
  `axs_vista_previa`, `axs_verif_vista_decants` ni en `apps/cms/media`. Una base de prueba propia se llama `axs_verif_cierre_<algo>` y se
  borra al terminar.
- No tocar los procesos de los puertos 3001, 3002, 3106, 3110, 3111, 3121, 4001, 4002 ni 4301. Para servir algo, usar 3122 a 3129.
- pnpm, versiones exactas, ninguna dependencia nueva.
- Contenido visible: cero em-dash, español neutro con voseo rioplatense como el resto del sitio, tildes y ñ. Identificadores en español
  sin tildes, como `docs/convenciones.md`.
- `git add` por ruta; nunca `.atl/`, `sites/axs/next-env.d.ts` ni nada de `.superpowers/`.

## Review Focus

- Una vidriera ya cargada, sin los campos nuevos: el inicio, `/planes` y `/a-medida` se dibujan igual que hoy, sin huecos ni textos vacíos.
- La garantía con el CMS sin `diasDeArrepentimiento`: dice «al menos 10 días corridos», nunca un número inventado ni la marca sin reemplazar.
- La migración baja limpia (`down()`) y entra en la tanda con su negativa.
- El `frame-ancestors 'none'` nuevo no pisa el de `/alta` ni el de `/vista-previa` (que dejan enmarcar al panel).
- Volver a cargar la semilla sobre una vidriera publicada no cambia nada de lo publicado.

---

### Task 1: el marco y el registro de desarrollo (M1, M2)

**Files:** `sites/axs/next.config.ts`, `sites/axs/tests/configuracion.test.ts`. **Risk:** item 2 (una guarda de seguridad).

- [x] Test: toda ruta que no sea `/alta…` ni `/vista-previa…` responde `Content-Security-Policy: frame-ancestors 'none'` (una regla de
  `headers()` con `source: "/((?!alta|vista-previa).*)"`); `/alta` y `/vista-previa` siguen con la que pone `proxy.ts`. Verlo fallar. (Commit `4938fd1`. La ola final la pasó a negación por tramo, `(?!(?:alta|vista-previa)(?:/|$))`, commit `3588b35`: `/altair` también lleva la cabecera, D10.)
- [x] Test: `logging.incomingRequests.ignore` también calla `/vista-previa?token=` y `/vista-previa/en-vivo?token=` (la expresión
  `/^\/vista-previa(\/en-vivo)?\?/`). Verlo fallar. (`4938fd1`.)
- [x] Implementar y comprobar con `next build` + `next start` en 3122 y `curl -sI`: la cabecera en `/`, `/planes` y
  `/legales/arrepentimiento`, y ninguna duplicada en `/alta` ni en `/vista-previa`. (`next start` en 3122 comprobado en la tarea 5, una sola política por ruta; la regla por tramo, con `next dev` en 3106, D10.)
- [x] Verde, typecheck, lint, commit `fix(sitio-de-axs): ninguna página de la vidriera se deja enmarcar y el token no sale en el registro`. (`4938fd1`.)

### Task 2: el muestrario sin capturas ocultas para el lector de pantalla (M4)

**Files:** `sites/axs/components/vidriera/MuestrarioDePaletas.tsx`, la hoja de estilos de la vidriera, su test.

- [x] Test: las capturas no elegidas quedan con `visibility: hidden` (la transición de `visibility` retrasada lo que dure el fundido, así el
  fundido se sigue viendo) y la elegida visible; con `prefers-reduced-motion` el cambio es inmediato. Verlo fallar. (Ya estaba hecho desde
  D114 e, commit c4a4752; el test nuevo fija lo que faltaba: el cambio inmediato con menos movimiento. Ver D4.)
- [x] Implementar, verde, typecheck, lint, commit `test(sitio-de-axs): el muestrario cambia de captura sin demora con menos movimiento`.

### Task 3: la semilla no pisa una vidriera publicada (M6)

**Files:** `apps/cms/src/seed/sitioDeAxs.ts`, `apps/cms/src/seed/index.ts`, un test de integración en `apps/cms/tests/`. **Risk:** item 1.

- [x] Test: con una vidriera que ya tiene una versión publicada, `cargarSitioDeAxs` no cambia sus secciones ni su borrador y lo dice en el
  registro; sin versión publicada sigue cargando la plantilla como hoy. Verlo fallar. (`1406251`.)
- [x] Implementar, decirlo en el JSDoc de `cargarSitioDeAxs` y en `seed/index.ts`, verde, typecheck, lint, commit
  `fix(cms): volver a cargar la semilla no pisa la vidriera de Axs ya publicada`. (`1406251`.)

### Task 4: los textos de la maqueta que no tenían campo (D3)

**Files:** `apps/cms/src/secciones/bloques/axs/planes.ts` y `aMedida.ts`, su mapeo al contrato, una migración nueva en
`apps/cms/src/migrations/` (registrada en `index.ts` y en la tanda de `lib/tandaDeMigraciones.ts` con su negativa, como
`20261231_060620_comercios_columnas.ts`), `apps/cms/src/payload-types.ts`, `packages/cms-client/src/catalogo/axs/esquemas.ts`,
`plantilla.ts`, `claves.ts` (`MARCAS_DE_AXS`: la garantía admite solo `{plazo}`), los componentes `AxsPlanesResumen.tsx`,
`AxsPlanesCompletos.tsx` y `AxsAMedidaCompleta.tsx`, y sus tests. **Risk:** items 1 y 3 (migración y contrato de los DTO).

Textos de la plantilla, tal cual la maqueta aprobada (`.superpowers/sdd/rediseno/maquetas/axs/index.html`, líneas 220, 362 a 366, 387 a
393 y 503 a 509):

- garantía: «Tenés {plazo} desde tu primer pago para arrepentirte, sin explicar nada.»; su enlace: «Cómo arrepentirte».
- nota de cada extra: «una sola vez».
- cierre de `/planes`: «Miralo antes de pagar.» / «El alta te muestra tu sitio con tu nombre y el precio final, con el descuento si elegís
  el año.» / botón «Armá tu sitio» (a `/alta?plan=generico`) / secundario «Prefiero hablar con alguien» (a `/contacto`).
- cierre de `/a-medida`: «Contanos qué vendés.» / «Te respondemos con una propuesta y el precio del diseño para tu caso.» / botón «Pedí tu
  sitio a medida» (a `/alta?plan=aMedida`) / secundario «Escribinos primero» (a `/contacto`).

- [x] Tests (verlos fallar): los esquemas aceptan los campos nuevos y también su ausencia; la regla de guardado rechaza en la garantía una
  marca que no sea `{plazo}`; el inicio dibuja la garantía con el plazo del CMS y, sin el dato, con «al menos 10 días corridos», y no la
  dibuja si está vacía (invertir `inicio.test.tsx:513-518`); `/planes` dibuja «una sola vez» en cada extra y su cierre; `/a-medida` dibuja
  su cierre; sin los campos, las tres páginas quedan como hoy; la migración sube y baja; `sinPreciosEscritos` y `textos.test.ts` siguen
  verdes. (`2a0f61a`.)
- [x] Implementar con la marca y el estilo de la maqueta (la garantía como una línea chica con el enlace; el cierre con la misma
  composición que el cierre del inicio). (`2a0f61a`.)
- [x] Verde (`pnpm test` de los cuatro paquetes tocados), typecheck, lint, commit
  `feat(sitio-de-axs): la garantía, la nota de los extras y los cierres de planes y a medida llegan del CMS`. (`2a0f61a`; D5.)

### Task 5: el `Dockerfile` sin copiar la lista de capturas

**Files:** `sites/axs/tsconfig.build.json` (nuevo), `sites/axs/next.config.ts` (`typescript.tsconfigPath`), `sites/axs/Dockerfile`,
`sites/axs/tests/dockerfile.test.ts`. **Risk:** item 5 (el build de la imagen).

- [x] Test: el `Dockerfile` ya no copia `apps/cms/src/seed/capturasDelSitioDeAxs.ts` y `next.config.ts` apunta a un tsconfig que excluye
  `tests/` y `pruebas/`; el test que pedía un `COPY` por cada import de afuera pasa a pedirlo solo para los archivos que no son de tests.
  Verlo fallar. (`71eab40`.)
- [x] Implementar y comprobar que `pnpm --filter @axs/sitio-axs build` pasa y que `pnpm typecheck` sigue revisando `tests/`. Si Docker
  está disponible, `docker build` de la imagen del sitio con la etiqueta `axs-sitio-cierre:prueba` y borrarla al terminar. (`71eab40`: `build` y `docker build` pasan, imagen borrada.)
- [x] Verde, lint, commit `build(sitio-de-axs): la imagen no copia archivos de la semilla para compilar`. (`71eab40`.)

### Task 6: la foto de «Vení a probártelo» y las capturas de las muestras

**Files:** `packages/cms-client/src/fixtures/comercios.ts`, una foto nueva en `sites/genericos/public/muestrario/comercios/secciones/`, un
test como `apps/cms/tests/unitarios/seed/portadaDeCostanera.test.ts`, y una entrada nueva en
`docs/auditoria/cambios/2027-01-feat-molde-comercios/decisiones.md`.

- [x] Buscar en Wikimedia Commons una foto CC0 o de dominio público de un probador o del interior de una tienda de ropa, sin personas,
  sin marcas ni carteles legibles, con el mismo método que D27 de comercios (User-Agent `axs-muestrario/1.0 (sample site images)`, lotes
  chicos, respetar el `Retry-After`). Convertirla a WebP de 2000 px con el sharp del repositorio. La descarga va a su propia carpeta nueva
  en el scratchpad.
- [x] Test primero (la sección `local` de Costanera ya no usa `foto(n)` de degradé y su archivo existe), implementar, verde, typecheck,
  lint, commit `feat(comercios): «Vení a probártelo» de Tienda Costanera lleva una foto real`, y la decisión en el expediente de comercios
  con la fuente y la licencia.
- [x] Sacar de nuevo las capturas de las muestras con `sites/axs/pruebas/capturas/ejemplos.mjs` (headless) contra `sites/genericos` con
  `next start` y `MUESTRARIO=1` en 3123, a una carpeta nueva `.superpowers/sdd/capturas/cierre/muestras/` (fuera de git). Comprobar con
  sharp o leyendo las imágenes, nunca abriéndolas en pantalla, que las de comercios muestran la portada y el local nuevos. Anotar la
  carpeta en el `## Cierre` de este expediente: la carga de la semilla la toma con `CARPETA_DE_CAPTURAS_DE_AXS`.

### Task 6b: las fotos descargadas de Rocío Villalba y Perfumería Acosta en la muestra (D7)

**Files:** `packages/cms-client/src/fixtures/marcaPersonal.ts` y `perfumes.ts`, las fotos en `sites/genericos/public/muestrario/`
(carpetas nuevas por sitio, y la de productos de perfumes si el catálogo la usa), un archivo `FUENTES.md` en esa carpeta con autor,
página y licencia de cada una, tests como `apps/cms/tests/unitarios/seed/portadaDeCostanera.test.ts`.

- [x] Test primero: ningún medio de los datos de partida de Rocío ni de Acosta apunta a `/muestrario/foto-N.png`, y cada archivo existe.
  Verlo fallar (8 de 8 en rojo).
- [x] Conectar cada foto a su lugar según `.superpowers/sdd/rediseno/fotos/slots.json`, con el texto alternativo que describe la foto real.
  Volver a codificar a WebP de 1200 px de ancho con el sharp del repositorio para no sumar peso de más. Las de Acosta no corresponden a
  los nombres de los productos (se repartieron por color y forma): el texto alternativo describe la foto, no el producto.
- [x] Verde, typecheck, lint, commit `0ade40c` `feat(muestras): Rocío Villalba y Perfumería Acosta llevan fotos reales de licencia libre`.
- [x] Sacar de nuevo las capturas con `ejemplos.mjs` a `.superpowers/sdd/capturas/cierre/muestras/` como en la tarea 6 y comprobar,
  leyendo las imágenes sin abrirlas en pantalla, que ninguna muestra un degradé (D7: 22 JPEG y 2 PNG, ninguna con degradé).

### Task 7: el `method="post"` del contacto en los otros sitios (M3)

**Files:** ninguno de código, salvo que la comprobación encuentre un error; una entrada en `decisiones.md` de este expediente.

- [x] Con `next build` + `next start` (puertos 3124 a 3126) de Sabrina, decants y `sites/genericos`, mandar con `curl` un POST
  `application/x-www-form-urlencoded` a la página que tiene el formulario de contacto del catálogo, como lo haría el navegador sin
  JavaScript, y anotar qué responde cada uno (código, a dónde lleva, si Next lo toma como acción de servidor). Sin servicios reales: el
  CMS que haga falta es uno de prueba sobre una base `axs_verif_cierre_*`, o un CMS de mentira.
- [x] Si alguno falla, el arreglo va con su test en su propio commit. Anotar el resultado como decisión nueva.
  Resultado en D8: los tres responden bien, sin arreglo ni commit de código.

### Cierre

- [x] `pnpm test` desde la raíz, verde. Revisión final de toda la rama. `## Cierre` del README con lo verificado y lo diferido, y la
  casilla correspondiente del expediente del sitio de Axs marcada con el commit que la cierra.
  Hecho en la ola final: suite completa verde (exit 0, sin «Errors» ni «Unhandled»), `## Cierre` del README y los punteros en el expediente del sitio
  de Axs (commit de este cierre).
