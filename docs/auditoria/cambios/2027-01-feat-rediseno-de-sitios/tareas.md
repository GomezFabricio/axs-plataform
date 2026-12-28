# Tareas: el sitio de decants con el diseño aprobado (v4 de la dirección A)

**Rama y base:** `feat/rediseno-de-sitios`. Plan comprobado contra el código en `74c61d2`. La base de las comparaciones de Sabrina y
de Perfumería Acosta es el commit que suma este plan: quien empiece la tarea 1 anota su SHA en `decisiones.md`.

**Cambio:** `2027-01-feat-rediseno-de-sitios`

**Estado (2026-12-28):** las tareas 1 a 17 están hechas y revisadas (con la tarea 0 de D9, que este archivo no lista); la 18 la cubre la revisión de la rama completa (`review-final.md`). Qué
se verificó, qué no y qué se difirió está en el `## Cierre` del `README.md`.

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes `README.md` y
> `decisiones.md` de esta carpeta (D1 a D7; D5 y D7 son las aprobadas para decants), la maqueta aprobada y sus notas
> (`.superpowers/sdd/rediseno/maquetas/decants/direccion-a-v4.html` y `direcciones.md`, secciones v1 a v4, fuera de git, en la
> copia principal del repositorio), el expediente del sitio de decants (`2027-01-feat-sitio-decants/`: `diseño.md`, `decisiones.md`
> D1 a D63 y su `tareas.md`, que este continúa), ADR-007, `CLAUDE.md`, `docs/anti-ia-principios.md`, `docs/convenciones.md` y
> `sites/perfumerias/decants/PRODUCT.md`.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada una.
> Numeración: las D sin carpeta son de este expediente; las de otro se citan con su carpeta o su proyecto («D64 del 4b», «D51 del
> sitio de decants»). Las DP son las decisiones de este plan: al ejecutarlas pasan a `decisiones.md` como D8 en adelante.

**Alcance:** este plan cubre decants (puntos 2 a 4 del `README.md` para ese sitio). Rocío y Perfumería Acosta suman sus tareas a
este archivo cuando se aprueben sus maquetas. Sabrina no cambia.

## Orden con cobros

La rama de cobros (`feat/suscripciones-y-cobros`) ya juntó una vez el rediseño (`fe0c752`) y lo vuelve a juntar al terminar este
plan (D6). Desde `7b0448e` cobros tocó archivos que este plan también toca. Cada uno se resuelve en esa juntura, no antes:

| Archivo | Cobros | Este plan | Cómo se junta |
|---|---|---|---|
| `apps/cms/src/lib/tandaDeMigraciones.ts` | 5 negativas arriba de `NEGATIVAS` | 4 negativas (tareas 1 a 4) | Las de este plan van primero: sus migraciones son más nuevas. |
| `apps/cms/src/migrations/index.ts`, sus `.json` | 5 migraciones `20261227_231500` a `20261228_061500` | 4 migraciones | Las de este plan llevan fecha provisoria (DP17) y en la juntura se renombran después de la última migración de cobros en el árbol junto (hoy `20261228_201500_pedidos_de_arrepentimiento`). En la juntura se regenera el `.json` de la más nueva sobre el árbol junto y `migrate:create` dice «No schema changes detected». |
| `apps/cms/src/payload-types.ts` | colecciones de cobros | productos y bloques | Se regenera en la juntura (`payload generate:types`). |
| `apps/cms/tests/soporte/fabricas.ts` | fábricas de cobros | `crearProducto` con la foto del decant | Se suman las dos. |
| Tests de migraciones (`migracion-tanda-de-los-moldes`, `migracion-decants-*`, `migracion-productos`, `mudanza-de-contenido`, `migracion-marca-personal`) | listas con las de cobros | listas con las de este plan | Las dos listas, en orden de fecha. |
| `apps/cms/src/secciones/reglas/publicacion.ts`, `reglas/contexto.ts` | sitio no disponible | regla de la vitrina y de «Qué es» (tarea 4) | Se suman. |
| `apps/cms/src/seed/decants.ts`, `seed/muestra.ts` | cortesía (D6) | carga con el material (tarea 16) | Se suman; la cortesía de Casa Benítez sigue afuera. |
| `packages/cms-client/src/catalogo/claves.ts`, `moldes.ts`, `contrato.ts`, `index.ts`, `tests/contrato.test.ts` | claves y contrato de cobros | variantes, molde y contrato (tareas 2 a 5) | Se suman. |
| `packages/secciones/src/paletas/index.ts`, `basicos/index.ts` | paleta neutra, `SitioNoDisponible` | estudio (tarea 6) | Se suman. |
| `sites/perfumerias/decants/app/(sitio)/layout.tsx`, `page.tsx`, `app/icon.tsx`, `lib/metadatos.ts`, `components/PaginaConAvisos.tsx`, `tests/icono.test.tsx` | página neutra | fuentes y cabecera (tarea 14) | Se suman; el ícono lo decide D12 de cobros. |

## Fases

- **Fase 1, tareas 1 a 5: el CMS y el contrato.** La foto del decant, las variantes nuevas, la portada con giro, los campos de las
  secciones y el molde de decants.
- **Fase 2, tareas 6 a 12: lo compartido en `packages/secciones`.** Las paletas con estudio, el giro en bucle, la portada con giro,
  la pasarela de giros, el catálogo «vitrina» y su ficha, y los enlaces con foto.
- **Fase 3, tareas 13 a 18: el sitio.** Las herramientas del material, la base del sitio, sus exclusivas, la carga con el material
  de Higgsfield, la pasada entera y los documentos.

Cada tarea dice cuánto juicio pide (**mecánico**, **integración**, **diseño**) y si es de **riesgo alto**: esas van en su propio
commit y reciben un verificador independiente. Cada una compila y termina en verde sola.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): 18 tareas, de 18 a 27 horas. Las 3, 4, 9 y 11 valen cerca de dos cada una.

**Ramas y PR.** Al entregar, los PR se cortan en tramos encadenados (skill `chained-pr`): fase 1, fase 2, fase 3. Subir y abrir PR
lo decide Fabricio.

## Lo que este plan supone del código (comprobado en `74c61d2`)

Si al ejecutar una tarea un nombre ya no coincide, se usa el nuevo y se anota en `decisiones.md`; si una pieza falta, la tarea se
detiene y lo informa.

- `apps/cms/src/collections/Productos.ts`: `notasSimples`, el grupo `notas` con `salida`, `corazon` y `fondo` (texto de hasta 80,
  `LARGO.nota`), `paraCuando`, `presentaciones`, `imagen` y `imagenDePrueba` (`campoImagen`), `numeroDeBotella`; hooks
  `fotoDelClienteDelProducto`, `fotoDePruebaReal`, `cambiarDeBotellaPideOtraFoto`. `archivosDeClienta.ts` con
  `impedirBorrarArchivoEnUso`.
- `packages/cms-client/src/catalogo/producto.ts`: `ProductoSchema` con `notas`, `numeroDeBotella`, `imagen`, `imagenIlustrativa`,
  `imagenDePrueba`, sin `slug`. `catalogo/claves.ts`: `VARIANTES`, las familias por variante, las etiquetas por tipo y `anclaDe`.
  `catalogo/moldes.ts`: `Molde` (con `material?`, `ofreceLogo`, `minimoParaFiltros`), `armarMolde`, `MaterialDeLujo`.
  `catalogo/reemplazar.ts`. `catalogo/decants/`: `molde.ts` (`MOLDE_DECANTS`), `material.ts` (`MATERIAL_DE_LUJO_DECANTS`, claves
  provisorias `zahir-noir`...), `plantilla.ts`, `claves.ts`, `esquemas.ts`. `fixtures/decants.ts` (`PRODUCTOS_DE_DECANTS`,
  `contenidoDeDecants` con el nombre «Botella Abierta», las cuatro tandas de secciones).
- `apps/cms/src/secciones/bloques/`: `portada.ts`, `catalogo.ts` (`TEXTOS = ["todos", "verMas", "sinResultados",
  ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_DECANTS]`), `deProductos.ts` (`TEXTOS_DE_LA_FICHA`, `TEXTOS_DE_DECANTS`, `camposDeLaConsulta`,
  `campoTextos`, `aTextos`), `enlaces.ts`, `decants/queEs.ts`, `lujo/pasarelaDeProductos.ts` (`MAXIMO_DE_DIAPOSITIVAS = 6`, tabla
  `sitios_pasarela`, `titulo`, `nota`, textos `consultar`, `anterior`, `siguiente`), `lujo/comunes.ts` (`ACCESO_DE_AXS`,
  `campoProductoDeLujo`, `campoMaterial`). `secciones/reglas/lujo.ts` (`soloAxsSumaOQuitaElLujo`, `conservarElLujoAlRestaurar`),
  `reglas/publicacion.ts` (la regla de las fotos ilustrativas, «Las ilustrativas van solo como foto de un producto.»).
- `apps/cms/src/lib/tandaDeMigraciones.ts` (`NEGATIVAS`, `comprobarQueLaTandaPuedeBajar`, `existeLaTabla`, `existeLaColumna`); la
  última migración es `20261227_174309_decants_pasarela_nota`, con su test `migracion-decants-pasarela-nota.test.ts`.
  `tests/integracion/acosta-sin-cambios.test.ts`.
- `apps/cms/src/seed/decants.ts`: `CARPETA_PROVISORIA_POR_OMISION` (`.superpowers/sdd/decants/fotos-provisorias`), el `catalogo.json`
  validado con `PerfumeDelArchivoSchema` (`.strict()`), `cargarElSitioDeDecants(payload, { ahora, carpetaProvisoria })`.
- `packages/secciones/src/lujo/`: `tipos.ts` (`ManifiestoDeLujo`, `MaterialDePasarela`, `MaterialDeSecuencia`, `rutaDelMaterial`),
  `estatica.ts` (`debeSerEstatica`, `ESPERA_DEL_PRIMER_VIDEO = 4000`, `LIMITE_DEL_MOVIMIENTO_SOLO = 5000`), `navegador.ts`
  (`useNavegador`, `useEnPantalla`), `registro.ts` (`crearRegistroDeLujo`), `pasarela/Escenario.tsx` y `PasarelaEstatica.tsx`.
- `packages/secciones/src/catalogo/catalogo/`: `partes.tsx` (`useCatalogo`, `useFicha`, `filtrosDe`, `filtrar`, `PieDelCatalogo`),
  `piezas.tsx` (`Encabezado`, `EnlaceDeConsulta`), `DatosDelProducto.tsx` (`NotasSimplesDelProducto`, `ParaCuandoDelProducto`),
  `TarjetaDeProducto.tsx`, `FichaDeProducto.tsx`. `basicos/`: `Precio`, `LeyendaIlustrativa` (`hayLeyendaIlustrativa`), `Icono`,
  `BotonDeAccion`, `BotonFlotante`, `PieGenerico`. `enlaces.ts` (`mensajeDeConsultaPara`, `accionDeConsulta`). `movimiento/`
  (`useSeMueve`, `ProveedorDeMovimiento`). `paletas/` (`armarPaletaDelCatalogo`, `estiloDeLaRaiz`, `decants.ts` con
  `BASE_DECANTS_BOTELLA` y `BASE_DECANTS_NOCHE` en hexadecimal). `tests/soporte/contraste.ts` (`contraste`, `oklchDe`).
- `sites/perfumerias/decants/`: `lib/fuentes.ts` (DM Serif Display y Hanken Grotesk), `app/globals.css`, `components/Cabecera.tsx`,
  `QueEsUnDecant.tsx`, `ComoPedir.tsx`, `exclusivas.ts`, `lib/registro.ts`, `lib/lujo/manifiesto.ts` y `material.sha256` (vacíos),
  `lib/lujo/cache.ts` (`reglasDeLaCacheDelMaterial`), `pruebas/lujo/material.mjs` (lee WebP y MP4 a mano, `PRESUPUESTO_DEL_VIDEO`,
  `PRESUPUESTO_DEL_POSTER`), `armarManifiesto.mjs`, `traer.mjs`, `verificar.mjs`; `package.json` con `lujo:traer`.
- `sites/influencers/sabrina/pruebas/capturas/capturar.mjs` y `compararCapturas.mjs` (con `--veredicto`). `.superpowers/sdd/` entera
  está fuera de git.

## Restricciones globales

- **Ninguna dependencia nueva.** Piazzolla y Archivo salen de `next/font/google`, que las baja en el build y las sirve desde el
  dominio del sitio (son OFL). `ffmpeg` y `cwebp` son de la computadora de Axs. `playwright-core@1.59.1` y `lighthouse@13.7.0` corren
  desde la caché de `npx`, fuera del repositorio.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 y 3103 Sabrina, **3105 decants**. Nunca 3001, 3002,
  4001, 4002, 4010, 4101, 4102 ni 4103: todo `next start` lleva `CMS_URL=http://localhost:3101` en la misma línea.
- **Bases:** solo `axs_verif_*`, con `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_<nombre>` y
  `PAYLOAD_SECRET=verificacion-local` explícitos en la línea, creadas con
  `docker compose -f apps/cms/docker-compose.yml exec -T postgres createdb -U axs axs_verif_<nombre>` y borradas al terminar. El CMS
  de verificación corre con `PAYLOAD_SERVER_URL=http://localhost:3101` y `URL_BASE_DE_VISTA_PREVIA=http://localhost:3105`; las
  cargas, con `MEDIA_DIR=<carpeta de mktemp -d>`. Ningún `.env` se lee.
- **El material de Higgsfield y las fotos provisorias nunca entran a git** (D35 del sitio de decants, ADR-007). Toda tarea que corre
  la carga o copia material termina con `git status --short` sin archivos `.webp`, `.png`, `.mp4` ni `.webm` nuevos.
- **Migraciones:** cada una con su `down()` que se niega a perder datos y dice cuántos (patrón de D53 y D55 del 4b), y que empieza con
  `comprobarQueLaTandaPuedeBajar`; su negativa entra primera en `NEGATIVAS`. Un valor nuevo de un enumerado se agrega en una migración
  y se usa en otra. Toda tarea con migración la suma a las listas de `mudanza-de-contenido.test.ts`,
  `migracion-marca-personal.test.ts` y `migracion-tanda-de-los-moldes.test.ts` (revierten en orden inverso y vuelven a aplicar),
  revisa la migración con `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados, la aplica, la revierte y la vuelve a aplicar sobre
  una base `axs_verif_*`, y termina con `migrate:create` diciendo «No schema changes detected». Las fechas son provisorias
  (DP17): en la juntura se fijan después de la última migración de cobros en el árbol junto (hoy `20261228_201500_pedidos_de_arrepentimiento`).
- **Lo compartido no cambia para Sabrina, Rocío ni Acosta:** toda clave nueva del contrato llega siempre (nula o vacía) y sus valores
  por defecto son el comportamiento de hoy; `acosta-sin-cambios.test.ts` suma cada clave nueva. Toda tarea que toque `packages/secciones`
  o `packages/cms-client` corre la comparación de Sabrina (`compararCapturas.mjs --veredicto` contra la base, 1440 y 390): «Pasa».
- **Ningún componente escribe un texto, un color ni una fuente**, tampoco un `aria-label` ni un `alt` (los detectores
  `sinTextosEscritos` y `sinColoresEscritos` de cada paquete y del sitio). Los textos de la maqueta llegan del CMS: las tablas de
  DP13 dicen dónde vive cada uno.
- **El lujo sale solo por `@axs/secciones/lujo`** (punto 5 de ADR-007): la portada con giro y la pasarela de giros también.
- **Permisos:** ninguno nuevo. El material y el producto del giro de la portada los cambia solo Axs, con `ACCESO_DE_AXS` y
  `puede(persona, "clientas.editar")`, nunca un rol. Los nombres de perfil, solo en `apps/cms/tests/soporte/fabricas.ts`.
- **Movimiento:** solo `translate`, `scale` y `opacity`, con las curvas de la maqueta (`cubic-bezier(.22,1,.36,1)` y
  `cubic-bezier(.16,1,.3,1)`); lo que entra a la pantalla lo dice un `IntersectionObserver` o una línea de tiempo de CSS, nunca
  `addEventListener("scroll")`; el pedido de menos movimiento y el estilo `sin-animacion` se comportan igual. Lo que se mueve solo más
  de 5 segundos tiene un control para pausarlo (WCAG 2.2.2, D7).
- **Reglas anti-IA:** la única excepción es la banda de estudio de D7. Cero raya larga en lo visible y en estos documentos.
- **Lo que busca el visitante se ve sin JavaScript** (D69 del 4, D47 del 4b): los perfumes, sus notas y sus precios, y la ficha
  (DP9).
- **Tareas de diseño** (6, 8 a 12, 14, 15): siguen `.claude/skills/impeccable/SKILL.md`, la guía `modern-web-guidance` (las guías
  que cita `direcciones.md`, versión 2026_11_10-47b4c80e: `scrollytelling`, `scroll-entry-exit-effects`, `lazy-load-video-and-audio`,
  `efficient-background-processing`, `animate-to-from-top-layer`, `visually-stable-font-fallbacks`, `optimize-image-priority`, `motion`)
  y `docs/anti-ia-principios.md`, y terminan con capturas en `.superpowers/sdd/capturas/decants/rediseno/<tarea>/`.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra. `pnpm test` corre los paquetes de a uno y
  necesita `docker compose -f apps/cms/docker-compose.yml up -d`. Una prueba suelta: `pnpm --filter <paquete> exec vitest run <archivo>`.
  Las de navegador (`*EnElNavegador.test.tsx`) usan el arreglo de `packages/secciones/tests/movimientoEnElNavegador.test.tsx`.
- **Textos:** voseo; en lo visible se dice «cliente». Commits convencionales en español, sin firmas ni co-autoría, por ruta
  (`git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`). Sin `git push`. Sin documentos `odd/`.

## Foco de revisión

1. **Notas de la pirámide escritas a mano con otra forma:** «Manzana,, canela ,», «manzana, Manzana», una capa vacía y las tres
   vacías. Se ven «Manzana» y «canela» una vez cada una, la capa vacía no se dibuja y, sin ninguna, no se dibujan ni el rótulo ni
   «Pirámide según Fragrantica.». Tarea 11.
2. **Una dirección `#perfume/<ancla>` que no es de ningún perfume visible** (Khamrah Waha, inactivo; un ancla inventada; un perfume
   que el filtro esconde): la primera y la segunda no abren nada, no lanzan y limpian la dirección; la tercera abre la ficha aunque
   la tarjeta no se vea. Tarea 11.
3. **Un perfume de la pasarela que se desactiva después de armarla:** con cuatro de cinco, la pista mide cuatro tramos y el índice
   tiene cuatro botones; con uno solo, la sección no se dibuja. Tarea 9.
4. **Material que falta para una clave:** si el manifiesto no tiene el giro de uno de los cinco, la pasarela entera queda en su fila
   quieta con las fotos del CMS; si falta el de la portada, la portada se dibuja como `retratoAlCostado` con su foto. Ninguna pide
   un video. Tareas 8 y 9.
5. **La pausa a través de las secciones:** con «Pausar el giro» apretado, ni el siguiente tramo de la pasarela ni la portada al volver
   a la pantalla arrancan solos, hasta «Seguir el giro»; con menos movimiento, «Ver el giro» pone en bucle solo ese. Tareas 7 y 9.

Cada línea tiene su test en la tarea que la nombra.

## Decisiones del plan

- **DP1. Variantes nuevas** (en `VARIANTES` de `catalogo/claves.ts`, con su familia y su etiqueta del panel): `portada.giro`
  (familia `portada`, «Con giro»), `catalogo.vitrina` (familia `productos`, «Vitrina»), `pasarelaDeProductos.giros` (familia
  `escenario`, «Giros») y `enlaces.conFoto` (familia `enlaces`, «Con foto»). Las tres primeras sirven a cualquier perfumería a medida
  y la cuarta a cualquier sitio: viven en `packages/secciones`. Exclusivo de decants queda lo que ya lo era: «Qué es un decant»,
  «Cómo pedir», «Combos» y la cabecera. `VARIANTES_DE_LUJO = { portada: ["giro"] }` en `catalogo/moldes.ts`: `armarMolde` rechaza
  un molde genérico que la liste y un molde que la liste sin `material.portada`.
- **DP2. Lo que el molde decide:** `MaterialDeLujo` suma `portada?: readonly string[]`. `Molde` suma
  `menuDeLaCabecera?: readonly TipoDeSeccion[]` (las secciones a las que lleva el menú de la cabecera, en ese orden; el texto de
  cada enlace es el título de la sección, así no hay texto nuevo). `MOLDE_DECANTS` declara `["catalogo", "decantsComoPedir", "faq"]`.
- **DP3. La pirámide usa los campos que ya existen** (`notas.salida`, `notas.corazon`, `notas.fondo`, de hasta 80): no hay campos
  nuevos ni migración para ella. Se aparta de lo que suponía el pedido: los tres campos ya guardan la pirámide, Acosta ya los dibuja
  como texto, y pasarlos a listas sería una migración que transforma datos guardados (riesgo alto) para ganar lo mismo que separar por
  comas al dibujar. La nota más larga de Fragrantica en los diez (fondo de Khamrah Waha) son 53 caracteres. Se cambia solo la
  descripción del panel: `Separalas con comas, por ejemplo «Manzana, Canela, Bergamota». La ficha las muestra una por una.`
  `notasDeLaCapa(texto: string | null): string[]` en `packages/secciones/src/catalogo/vitrina/piramide.ts`: parte por comas, quita
  los espacios de los lados y las vacías, y saca las repetidas con `claveDeComparacion` (se queda la primera escritura).
- **DP4. Íconos de las notas:** `iconoDeLaNota(nota: string): NombreDeIcono | null` en `vitrina/iconosDeLasNotas.ts`, con la tabla
  de la v3 de `direcciones.md` (cítricos `orange-slice`; flores `flower`; hierbas y hojas `leaf`; maderas `tree`; cedro, abeto y
  enebro `tree-evergreen`; vetiver y musgo `plant`; lo gourmand y el caramelo `cookie`; café `coffee`; sal marina `waves`), buscada por
  `claveDeComparacion` de la nota entera y de su primera palabra. Una nota que no está va sin ícono. El ícono es `aria-hidden`.
- **DP5. La segunda foto:** `imagenDelDecant` en productos (`campoImagen("imagenDelDecant", false)`, rótulo «Foto del decant»,
  descripción `El decant solo o junto al frasco. Se ve en la ficha, al lado de la foto 1, y al pasar el puntero por la tarjeta.`).
  Puede ser ilustrativa (es foto de un producto, como la 1). Del mismo cliente (`fotoDelClienteDelProducto`), no se borra en uso
  (`impedirBorrarArchivoEnUso`) y no es nunca silueta. Contrato: `imagenDelDecant: Medio | null` e
  `imagenDelDecantIlustrativa: boolean`. La foto de prueba (`imagenDePrueba`) sigue igual; la v4 no la usa.
- **DP6. El giro de cada perfume es material de lujo** (ADR-007), no un campo de foto: son cuatro videos y cuatro cuadros por perfume,
  los produce Axs y el cliente no los cambia, y el tope de 10 MB y la lista de formatos del CMS no se tocan. En el manifiesto, un tipo
  nuevo: `MaterialDeGiro = { tipo: "giro"; inicio: CuadroDeGiro; final: CuadroDeGiro; bucle: { grande: FuentesDelGiro; chico: FuentesDelGiro } }`,
  con `CuadroDeGiro = { grande: string; chico: string }` (1080 y 720 de ancho, 3:4) y `FuentesDelGiro = { mp4: string; webm: string }`.
  En la carpeta del material, una subcarpeta por clave con `bucle-1080.mp4`, `bucle-1080.webm`, `bucle-720.mp4`, `bucle-720.webm`,
  `inicio-1080.webp`, `inicio-720.webp`, `final-1080.webp` y `final-720.webp`. Medidas: 1080×1440 y 720×960; duración de 9,5 a 10,5 s;
  sin audio; MP4 H.264 con `+faststart`; presupuestos por segundo los de hoy (`PRESUPUESTO_DEL_VIDEO`), y los cuadros como un póster.
  El WebM se comprueba por su firma EBML y su peso (el script no lee sus medidas). Las claves son el `slug` de cada perfume (DP18).
- **DP7. Los giros no se detienen** (D7): corren en bucle de ida y vuelta mientras se ven, con un control que los pausa a todos a la
  vez, y `LIMITE_DEL_MOVIMIENTO_SOLO` no se les aplica. D64 del 4b sigue para `escenario`. La pausa vive en un almacén del módulo
  (`lujo/giro/pausa.ts`: `pausarLosGiros()`, `seguirLosGiros()`, `useGirosEnPausa(): boolean`, con `useSyncExternalStore`), porque la
  portada y la pasarela son secciones separadas; no se guarda entre visitas. Solo anda el giro que se ve y, en la pasarela, el del
  tramo activo; el que sale se pausa. El video recibe su fuente recién a una pantalla de distancia (`IntersectionObserver` con
  `rootMargin: "100% 0px"`): WebM si `canPlayType('video/webm; codecs="vp9"')`, si no MP4; 720 debajo de 900 px de ancho, 1080 desde
  ahí (`fuenteDelGiro(material, { ancho, puedeWebm }): string`, pura). Si no puede reproducirse en `ESPERA_DEL_PRIMER_VIDEO` o falla,
  queda en el cuadro y no lo intenta más.
- **DP8. La portada con giro:** el bloque de la portada suma `enfasis` (texto de hasta 24 que tiene que aparecer tal cual en el
  título: `El énfasis tiene que ser una parte del título, escrita igual.`; se dibuja en itálica), `material` y `producto`
  (`campoMaterial` y `campoProductoDeLujo` con `ACCESO_DE_AXS`, visibles solo en la variante `giro`) y `textos` (DP13). La foto de
  la portada sigue obligatoria: sin material para la clave, la variante se dibuja como `retratoAlCostado` con esa foto. La leyenda
  arma `leyendaDelGiro` con `{producto}` y `{casa}` del producto elegido (`reemplazar.ts`). El cliente puede elegir la variante; el
  material y el producto, solo Axs (la regla `soloAxsSumaOQuitaElLujo` suma esos dos campos).
- **DP9. La ficha tiene dirección y se ve sin JavaScript:** `anclasDeProductos(productos: readonly Producto[]): ReadonlyMap<number, string>`
  en `packages/cms-client/src/catalogo/producto.ts` (la suma la tarea 4; la usan la vitrina y la pasarela): `anclaDe` de «<casa> <nombre>», y a una repetida se le suma `-<id>`. La tarjeta es un
  `<a href="#perfume/<ancla>">` estirado sobre ella (un solo elemento enfocable por perfume). Sin JavaScript, cada ficha está en la
  página como `<article id="perfume/<ancla>" hidden>` al final de la sección, y `:target` la muestra encima con un enlace de cerrar a
  `#<ancla de la sección>`. Con JavaScript la sección marca `data-con-js`, la regla de `:target` deja de valer, el clic abre el
  `<dialog>` con esa ficha, escribe la dirección con `history.replaceState`, la ficha se abre al entrar por la dirección o al cambiar
  `hashchange`, y al cerrar se limpia. Una dirección sin perfume no abre nada y se limpia.
- **DP10. La banda de estudio** (D7): `TOKENS_DEL_ESTUDIO = ["estudio", "estudioLuz", "textoSobreEstudio", "textoSobreEstudioSecundario",
  "textoSobreEstudioTenue", "bordeSobreEstudio"]` en `packages/secciones/src/paletas/estudio.ts`, con `PaletaDeEstudio`,
  `PALETAS_DE_ESTUDIO: Partial<Record<ClavePaleta, PaletaDeEstudio>>` y `variablesDelEstudio(paleta)`, que devuelve las variables CSS
  (`--estudio`, `--estudio-luz`, `--texto-sobre-estudio`, `--texto-sobre-estudio-secundario`, `--texto-sobre-estudio-tenue`,
  `--borde-sobre-estudio`), que `estiloDeLaRaiz` suma solo si la paleta tiene estudio. Valores de `direcciones.md` (v2), iguales en
  las dos paletas de decants, porque el estudio viene horneado en el video: `oklch(0.225 0.036 172)`, `oklch(0.30 0.048 170)`,
  `oklch(0.985 0.005 165)`, `oklch(0.86 0.022 168)`, `oklch(0.78 0.026 168)` y `oklch(0.86 0.022 168 / .22)`, pasados al formato de la
  paleta. La sección que va sobre la banda lleva `data-estudio`. `armarMolde` (o el test de paletas) exige estudio en toda paleta de
  un molde que ofrece `portada.giro` o `pasarelaDeProductos.giros`.
- **DP11. Cifras de etiqueta:** los componentes compartidos marcan con `data-cifra` toda cifra (precio, «5 ml», el número de botella,
  el número de paso) y el sitio decide cómo se ve (`font-stretch: 66%; font-weight: 760; font-variant-numeric: tabular-nums` en decants).
  Las fuentes: Piazzolla (ejes `opsz` y `wght`, con itálica) en `--fuente-titulos` y Archivo (ejes `wdth` y `wght`) en `--fuente-texto`,
  con `next/font/google`, `display: "swap"`, precarga solo de Piazzolla.
- **DP12. La pasarela de giros es una lista con dos modos:** el servidor dibuja la fila quieta (`data-modo="fila"`: cinco columnas
  en escritorio, carrusel con `scroll-snap` en el celular, el cuadro final de cada giro y «Ver el giro»). Al hidratar pasa a
  `data-modo="pista"` si se mueve (`useSeMueve`) y hay material para todas: una pista de `calc(var(--pasos) * 105svh)` con el escenario
  pegado (`position: sticky`), un centinela por tramo que marca el activo con `IntersectionObserver`, la cortina de la v2 (el marco sube
  y su contenido baja lo mismo, `translate`), el nombre desde una máscara y el resto en escalera de 70 ms, el índice con un botón por
  perfume (lleva al centinela con `scrollIntoView`) y el riel con `view-timeline: --giros` y `animation-range: contain 0% contain 100%`
  dentro de `@supports ((animation-timeline: view()) and (animation-range: entry))` (sin soporte, avanza por tramos). Con conexión
  lenta o ahorro de datos la pista funciona con los cuadros quietos y sin video. Sin material para alguna, la fila con las fotos del CMS.
- **DP13. Los textos nuevos**, en el CMS con estos valores por defecto en la plantilla de decants (los de la maqueta):

  | Sección | Clave | Valor | Tope |
  |---|---|---|---|
  | portada (`textos`) | `pausar` / `seguir` / `verElGiro` | `Pausar el giro` / `Seguir el giro` / `Ver el giro` | 24 |
  | portada (`textos`) | `leyendaDelGiro` | `Imagen ilustrativa: {producto}, de {casa}.` | 80 |
  | pasarela (`textos`) | `pausar` / `seguir` / `verElGiro` / `verLaFicha` | como arriba / `Ver la ficha` | 24 |
  | pasarela (`textos`) | `indice` (nombre del índice para el lector) | `Perfumes de esta sección` | 40 |
  | pasarela | `bajada` (campo) | `Cinco del catálogo, con sus notas a la vista. Todos se piden en decant de 5 ml.` | 140 |
  | catálogo (`textos`) | `verLaFicha` / `presentacion` | `Ver la ficha` / `Presentación` | 24 |
  | catálogo (`textos`) | `piramide` / `botellaEnUso` | `Pirámide olfativa` / `Botella en uso` | 24 |
  | catálogo (`textos`) | `salidaCuando` / `corazonCuando` / `fondoCuando` | `lo primero que olés` / `cuando se asienta` / `lo que queda en la piel` | 40 |
  | catálogo (`textos`) | `fuenteDeLaPiramide` (vacía no se ve) | `Pirámide según Fragrantica.` | 60 |
  | catálogo (`textos`) | `botellaAyuda` | `Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.` | 120 |
  | catálogo (`textos`) | `mensajeQueSeAbre` | `Se abre WhatsApp con este mensaje:` | 60 |
  | catálogo (`textos`) | `etiquetaLeyenda` (vacía, sin etiqueta) | `Así va el número en la etiqueta de tu decant.` | 80 |
  | catálogo (`textos`) | `salida` / `corazon` / `fondo` (ya existen) | `Salida` / `Corazón` / `Fondo` | los de hoy |
  | catálogo | `ayuda` (grupo opcional: `titulo`, `texto`, `boton`) | `¿No sabés por cuál empezar?` / `Contanos para cuándo lo querés y qué perfumes te gustaron antes. Te pasamos dos o tres para probar.` / `Escribinos` (WhatsApp) | 60 / 160 / 28 |
  | qué es | `medidas` (lista de hasta 3: `cifra` de hasta 8, `rotulo` de hasta 40) | `5 ml` Decant; `10 ml` Decant; `100 ml` Frasco cerrado, cuando hay | |
  | enlaces | `imagen` (solo en `conFoto`, obligatoria ahí) | | |

  El contador («Se ven 9 perfumes») y el estado vacío usan los textos de los filtros que ya existen.
- **Corrección por D8 (2026-12-28), manda sobre DP14 y sobre todo paso de este plan que nombre la leyenda:** decants no muestra «Imagen ilustrativa» ni avisos parecidos en ninguna sección. La leyenda solo se dibuja cuando el sitio tiene cargado su texto (`textosDeFotos.ilustrativa`); decants lo deja vacío y el campo pasa a opcional, con un test de que sin texto no hay leyenda. Las fotos ilustrativas se aceptan en todas las secciones de decants (la regla de publicación se acota por molde, patrón DP3), y la marca `esIlustrativa` se conserva sin mostrarse. Los tests que esperaban la leyenda en decants pasan a esperar que no esté; Acosta no cambia.
- **DP14. La foto de «Qué es un decant» puede ser ilustrativa** (D5: la de la maqueta es generada): la regla de las fotos ilustrativas
  suma `decantsQueEs` a los lugares donde se aceptan, siempre con la leyenda de `textosDeFotos.ilustrativa` debajo (fuera de la foto).
  El mensaje para los demás lugares pasa a `«<lugar>» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto o en «Qué es un decant».`
  Se aparta de la maqueta, que no la marca. **A confirmar por Fabricio.**
- **DP15. «Ver la ficha» de la pasarela abre la ficha del catálogo** (`#perfume/<ancla>`). Una regla de publicación pide, con una
  pasarela `giros` visible, un catálogo `vitrina` visible: `La pasarela de giros abre las fichas del catálogo: mostrá el catálogo en la variante «Vitrina» para publicar.`
  Los perfumes de la pasarela salen de los mismos disponibles que el catálogo, así que todos tienen ficha.
- **DP16. Las carpetas fuera de git:** `.superpowers/sdd/rediseno/decants-provisorio/` reemplaza a la de D38 como
  `CARPETA_PROVISORIA_POR_OMISION`, con `catalogo.json` (el de hoy, con `numeroDeBotella` opcional), `piramides.json` (el
  `notas-fragrantica.json` tal cual), `<slug>.webp` (el frasco de Higgsfield, `img/<slug>-frasco-960.webp` de la maqueta),
  `<slug>-decant.webp` (`img/<slug>-decant-960.webp`), `que-es.webp` (`img/que-es-v3-1400.webp`) y `contacto.webp`
  (`fotos/decants/manos-con-viales.webp`, de Unsplash, D2). El material va en `.superpowers/sdd/rediseno/material-decants/<clave>/`
  con los nombres de DP6, copiado de `maquetas/decants/video/<slug>-{bucle-720,bucle-1080}.{mp4,webm}` y `<slug>-{inicio,final}-{720,1080}.webp`.
  La pirámide se guarda unida con `, ` en los tres campos de texto, sin los nombres originales entre paréntesis (como la v3).
- **DP17. Las cuatro migraciones:** `rediseno_productos` (tarea 1), `rediseno_valores` (tarea 2), `rediseno_portada` (tarea 3) y
  `rediseno_secciones` (tarea 4), generadas con `migrate:create` en el día en que se hacen (todas posteriores a la última de cobros de
  entonces, `20261228_061500`; la fecha definitiva se fija en la juntura, después de la última de cobros en el árbol junto). Su `.json` es el de esta rama; en la juntura con cobros se regenera el de la más nueva (tabla de arriba).
- **DP18. Las claves del material:** `MATERIAL_DE_LUJO_DECANTS = { portada: ["al-haramain-amber-oud-gold-edition"],
  pasarelaDeProductos: ["afnan-9pm", "rasasi-hawas-ice", "armaf-club-de-nuit-intense-man", "lattafa-asad-bourbon", "al-haramain-amber-oud-gold-edition"],
  productoEstrella: ["zahir-noir-secuencia"] }`. Son identificadores, no contenido (D33 del sitio de decants pide que el catálogo real
  no esté en el repo; las claves no tienen precios ni textos). La pasarela de decants ofrece solo `giros`: `escenario` sale de su molde
  (sigue en el paquete para otras perfumerías).

### Mensajes

| Caso | `path` | Mensaje |
|---|---|---|
| Énfasis que no está en el título | `enfasis` | `El énfasis tiene que ser una parte del título, escrita igual.` |
| Material de la portada que no está en el molde | `material` | `Ese material no existe para este sitio.` (el de hoy) |
| Pasarela de giros visible sin catálogo vitrina visible | regla de publicación | DP15 |
| Foto ilustrativa fuera de un producto o de «Qué es» | regla de publicación | DP14 |
| Revertir con datos | n/a (`Error` en `down()`) | `No se puede revertir «<migración>»: <n> <filas> tienen datos que se perderían (<qué>). Cambialos a mano antes de revertir: la migración no borra nada.` |
| Material de giro que no cumple | consola de `armarManifiesto.mjs` | `<clave>/<archivo>: <qué falla>` (una línea por falta, como hoy) |

---

## Fase 1: el CMS y el contrato

### Task 1: La foto del decant en productos

**Juicio:** integración, de **riesgo alto** (migración sobre `productos`). Depende de: nada.

**Files:**
- Modify: `apps/cms/src/collections/Productos.ts` (`imagenDelDecant` después de `imagen`, DP5; la descripción de las tres notas, DP3;
  `fotoDelClienteDelProducto` también para `imagenDelDecant`), `apps/cms/src/collections/archivosDeClienta.ts` (la guardia cuenta
  `imagenDelDecant`), `apps/cms/src/secciones/archivosEnUso.ts` (`lugaresDondeSeUsaLaFoto` nombra `<nombre>, foto del decant`)
- Modify: `packages/cms-client/src/catalogo/producto.ts`, `apps/cms/src/secciones/contrato/productos.ts` (nula si falta,
  si no está poblada o si es de otro cliente; nunca silueta), `packages/cms-client/src/fixtures/decants.ts` y `fixtures/perfumes.ts` (la clave
  nueva, nula)
- Create: migración `<fecha>_rediseno_productos` (`imagen_del_decant_id` con `ON DELETE SET NULL`, en `productos` y en su tabla de
  versiones si la tiene; `down()` se niega si algún producto la tiene y dice cuántos; exporta
  `comprobarQueNingunProductoTengaFotoDelDecant`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/lib/tandaDeMigraciones.ts`, `apps/cms/src/payload-types.ts`,
  `apps/cms/tests/soporte/fabricas.ts` (`crearProducto` acepta `imagenDelDecant`), las tres listas de migraciones,
  `apps/cms/tests/integracion/acosta-sin-cambios.test.ts`
- Create: `apps/cms/tests/integracion/productos-foto-del-decant.test.ts`, `apps/cms/tests/integracion/migracion-rediseno-productos.test.ts`

**Interfaces:**
- Produces: `Producto.imagenDelDecant: Medio | null`, `Producto.imagenDelDecantIlustrativa: boolean` (DP5).

- [x] **Step 1: Confirmar los nombres** de «Lo que este plan supone del código» y anotar en `decisiones.md` el SHA base.
- [x] **Step 2: Tests, en rojo:**
  - `la foto del decant se guarda y llega al contrato con su marca de ilustrativa`.
  - `una foto del decant de otro cliente se rechaza con el mensaje de la foto ajena`, sin cambio en la base.
  - `una foto usada como foto del decant no se borra`.
  - `una foto del decant ilustrativa se guarda` (no es la de prueba).
  - `un producto sin foto del decant llega con imagenDelDecant nula y sin silueta`.
  - En `acosta-sin-cambios`: `los productos de Acosta llegan con imagenDelDecant nula y lo demás igual`.
  - `revertir con un producto que tiene foto del decant se niega y dice cuántos`; `sin datos revierte y vuelve a aplicar`.
- [x] **Step 3: Correrlos y verlos fallar:** `pnpm --filter @axs/cms exec vitest run tests/integracion/productos-foto-del-decant.test.ts tests/integracion/migracion-rediseno-productos.test.ts tests/integracion/acosta-sin-cambios.test.ts`.
- [x] **Step 4: Implementar.** Migración con `migrate:create rediseno_productos` contra `axs_verif_rediseno_productos`: aplicar,
  revertir, aplicar; `migrate:create` dice «No schema changes detected».
- [x] **Step 5: Verde, suite completa (`pnpm test`) y comparación de Sabrina** («Pasa»). (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 6: Validar rompiendo:** la guardia sin `imagenDelDecant`; el contrato sin mirar el cliente de la foto; el `down()` sin
  la comprobación. La suite lo nota.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): la foto del decant en productos`

---

### Task 2: Las variantes nuevas y lo que el molde decide

**Juicio:** integración, de **riesgo alto** (valores de enumerados y contrato compartido). Depende de: la 1.

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (DP1: las cuatro variantes, sus familias y etiquetas),
  `packages/cms-client/src/catalogo/moldes.ts` (DP1 y DP2: `VARIANTES_DE_LUJO`, `MaterialDeLujo.portada`, `menuDeLaCabecera`, las
  reglas de `armarMolde`)
- Create: migración `<fecha>_rediseno_valores` (los `ADD VALUE` de las variantes en los enumerados de `variante` de la portada, el
  catálogo, los enlaces y la pasarela, y sus versiones; exporta `comprobarQueNingunaFilaUsaLosValoresNuevos`, patrón de
  `20261226_185037_decants_secciones_valores`)
- Modify: `apps/cms/src/migrations/index.ts`, `tandaDeMigraciones.ts`, `payload-types.ts`, las tres listas de migraciones
- Modify: `packages/cms-client/tests/catalogo.test.ts`; Create: `apps/cms/tests/integracion/migracion-rediseno-valores.test.ts`

**Interfaces:**
- Produces: `VARIANTES.portada` con `"giro"`, `VARIANTES.catalogo` con `"vitrina"`, `VARIANTES.enlaces` con `"conFoto"`,
  `VARIANTES.pasarelaDeProductos` con `"giros"`; `VARIANTES_DE_LUJO`; `Molde.menuDeLaCabecera?: readonly TipoDeSeccion[]`;
  `MaterialDeLujo.portada?: readonly string[]`.
- Ningún molde lista todavía las variantes nuevas (la tarea 5): los genéricos no las ven.

- [x] **Step 1: Tests, en rojo:**
  - `armarMolde rechaza un molde genérico con portada giro`; `rechaza un molde a medida con portada giro sin material de portada`;
    `rechaza un menuDeLaCabecera con un tipo que el molde no ofrece`.
  - `cada variante nueva tiene familia y etiqueta sin raya`.
  - `ningún molde de hoy cambia sus variantes` (los cuatro moldes vigentes, comparados con su lista anterior).
  - `revertir con una sección en una variante nueva se niega sin cambiar nada` (fila puesta a mano, como en la migración del lujo).
- [x] **Step 2: Correrlos y verlos fallar** (`pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts` y el de la migración).
- [x] **Step 3: Implementar.** Migración contra `axs_verif_rediseno_valores`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Validar rompiendo:** quitar la regla del molde genérico; quitar un valor de la comprobación del `down()`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(catalogo): las variantes del rediseño de decants`

---

### Task 3: La portada con giro en el CMS

**Juicio:** integración, de **riesgo alto** (campos que solo cambia Axs). Depende de: la 2.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/portada.ts` (DP8: `enfasis` con su validación, `material` y `producto` con `ACCESO_DE_AXS`
  y `admin.condition` por variante, `textos` de DP13), `apps/cms/src/secciones/reglas/lujo.ts` (`soloAxsSumaOQuitaElLujo` y
  `conservarElLujoAlRestaurar` miran el material y el producto de la portada), `apps/cms/src/secciones/bloques/lujo/comunes.ts` si
  `campoMaterial` tiene que saber el tipo `portada`
- Modify: `packages/cms-client/src/contrato.ts` (`SeccionDePortadaSchema` suma `enfasis: string | null`,
  `giro: { producto: Producto; material: string } | null` y `textos: { pausar; seguir; verElGiro; leyendaDelGiro }`; `giro` es nulo
  fuera de la variante `giro` o si su producto no está disponible), los fixtures de portada de los cuatro moldes (claves nuevas en nulo)
- Create: migración `<fecha>_rediseno_portada` (columnas en `sitios_blocks_portada` y su versión; `down()` se niega si alguna portada
  tiene énfasis, material, producto o un texto distinto del de la migración; exporta `comprobarQueNingunaPortadaTengaDatosDelGiro`)
- Modify: `migrations/index.ts`, `tandaDeMigraciones.ts`, `payload-types.ts`, las tres listas, `acosta-sin-cambios.test.ts`
- Create: `apps/cms/tests/integracion/portada-con-giro.test.ts`, `apps/cms/tests/integracion/migracion-rediseno-portada.test.ts`

**Interfaces:**
- Consumes: `VARIANTES_DE_LUJO`, `MaterialDeLujo.portada` (tarea 2), `productoElegido` y `productosDisponibles` de `contrato/productos.ts`.
- Produces: `SeccionDePortada["giro"]`, `["enfasis"]`, `["textos"]`, para la tarea 8.

- [x] **Step 1: Tests, en rojo:**
  - `una persona del cliente cambia el título y la variante de la portada, pero no su material ni su producto` (200 y quedan como
    estaban); `con un perfil propio con clientas.editar sí` (por permiso, no por rol).
  - `un material que no está en el molde se rechaza: Ese material no existe para este sitio.`
  - `un énfasis que no está en el título se rechaza con su mensaje`; `uno que está, sí`; `vacío se guarda nulo`.
  - `la portada giro con su producto inactivo llega con giro nulo`; `en retratoAlCostado llega con giro nulo aunque tenga material`.
  - `restaurar una versión no borra el material que armó Axs`.
  - `revertir con una portada con énfasis se niega y dice cuántas`; `sin datos revierte y vuelve a aplicar`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración contra `axs_verif_rediseno_portada`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Validar rompiendo:** preguntar por un rol en vez del permiso; sacar el material de `soloAxsSumaOQuitaElLujo`; no
  filtrar el producto por disponibles; el `down()` sin la comprobación.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): la portada con giro y sus campos de Axs`

---

### Task 4: Los campos nuevos del catálogo, la pasarela, «Qué es» y los enlaces, con sus reglas

**Juicio:** integración, de **riesgo alto** (migración y reglas de publicación). Depende de: la 3.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/deProductos.ts` (los textos del catálogo de DP13 en una lista `TEXTOS_DE_LA_VITRINA`, con
  sus topes), `bloques/catalogo.ts` (`TEXTOS` suma `TEXTOS_DE_LA_VITRINA`; el grupo `ayuda` con `admin.condition` en `vitrina`),
  `bloques/lujo/pasarelaDeProductos.ts` (`bajada`; textos `pausar`, `seguir`, `verElGiro`, `verLaFicha`, `indice`),
  `bloques/decants/queEs.ts` (`medidas`, `maxRows: 3`), `bloques/enlaces.ts` (`imagen`, obligatoria en `conFoto`)
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (DP14 y DP15), `reglas/contexto.ts` si la regla de DP15 necesita la lista de
  secciones visibles
- Modify: `packages/cms-client/src/contrato.ts` (`SeccionDeCatalogoSchema.textos` y `ayuda: { titulo; texto; boton } | null`;
  `SeccionDePasarelaDeProductosSchema.bajada` y sus textos; `medidas` de «Qué es» en `catalogo/decants/esquemas.ts`;
  `SeccionDeEnlacesSchema.imagen: MedioOSilueta | null`, nula salvo en `conFoto`), `packages/cms-client/src/catalogo/producto.ts`
  (`anclasDeProductos`), los fixtures de las cuatro tandas
- Create: migración `<fecha>_rediseno_secciones` (las columnas de textos y de `ayuda` en el catálogo, `bajada` y los textos en
  `sitios_pasarela`, la tabla de `medidas`, `imagen_id` en los enlaces; todas con su versión; `down()` se niega si hay datos y dice
  cuántos y en qué tabla; exporta `comprobarQueNingunaSeccionTengaDatosDelRediseno`)
- Modify: `migrations/index.ts`, `tandaDeMigraciones.ts`, `payload-types.ts`, las tres listas (y `TABLAS_DE_LOS_BLOQUES` con la tabla de
  medidas), `acosta-sin-cambios.test.ts`
- Create: `apps/cms/tests/integracion/secciones-del-rediseno.test.ts`, `apps/cms/tests/integracion/migracion-rediseno-secciones.test.ts`

**Interfaces:**
- Produces: `anclasDeProductos` (DP9, con su test en `packages/cms-client/tests/catalogo.test.ts`: dos perfumes con la misma casa y
  el mismo nombre dan dos anclas distintas); `SeccionDeCatalogo["textos"]` con las claves de DP13 y `["ayuda"]`; `SeccionDePasarelaDeProductos["bajada"]` y sus textos;
  `medidas: { cifra: string; rotulo: string }[]` en «Qué es»; `SeccionDeEnlaces["imagen"]`.

- [x] **Step 1: Tests, en rojo:**
  - `cada sección nueva cumple su esquema con muestra, mínimo, máximo y sin fotos` (en `cms-client`).
  - `un catálogo grilla llega con ayuda nula y los textos nuevos con su valor por defecto`, y `Acosta llega igual` (en
    `acosta-sin-cambios`).
  - `una pasarela giros visible sin catálogo vitrina visible no se publica: <DP15>`; `con el catálogo oculto tampoco`; `con la pasarela
    oculta, sí`; `una pasarela escenario no la pide`.
  - `una foto ilustrativa en Qué es un decant se publica`; `en la portada, en los enlaces y en los combos no: <DP14>`.
  - `Qué es no guarda cuatro medidas`; `enlaces conFoto sin foto no se publica; lista sin foto, sí`.
  - `revertir con una medida guardada se niega y dice cuántas y en qué tabla`; `sin datos revierte y vuelve a aplicar`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración contra `axs_verif_rediseno_secciones`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** la regla de DP15 contando un catálogo oculto; la de DP14 aceptando cualquier sección; un texto
  nuevo sin valor por defecto (falla `acosta-sin-cambios`).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): textos de la vitrina, bajada de la pasarela, medidas y enlaces con foto`

---

### Task 5: El molde, la plantilla y los datos de prueba de decants

**Juicio:** integración. Depende de: la 4.

**Files:**
- Modify: `packages/cms-client/src/catalogo/decants/molde.ts` (`portada: ["retratoAlCostado", "fotoCompleta", "giro"]`,
  `catalogo: ["vitrina", "grilla", "lista"]`, `pasarelaDeProductos: ["giros"]`, `enlaces: ["lista", "columnas", "conFoto"]`,
  `menuDeLaCabecera` de DP2), `decants/material.ts` (DP18), `decants/plantilla.ts` (catálogo en `vitrina` con los textos de DP13 y la
  ayuda, «Qué es» con sus tres medidas), `fixtures/decants.ts` (las cuatro tandas con las variantes nuevas; `contenidoDeDecants` con el
  nombre «Decants» de D5 y los textos de la maqueta para portada, «Qué es», catálogo, «Cómo pedir», preguntas, contacto y pie; los
  productos siguen inventados, D33)
- Modify: `packages/cms-client/tests/plantilla-de-decants.test.ts`, `tests/contrato.test.ts`; los tests del sitio y del CMS que
  nombran «Botella Abierta»

**Interfaces:**
- Consumes: todo lo de las tareas 2 a 4.
- Produces: `MOLDE_DECANTS` con las variantes nuevas; `contenidoDeDecants` en el orden de la maqueta: portada, «Qué es», catálogo,
  «Cómo pedir», preguntas y enlaces `conFoto` (la pasarela y la portada con giro las suma la carga con el material, tarea 16).

- [x] **Step 1: Tests, en rojo:** `el molde de decants ofrece la portada con giro, la vitrina, los giros y los enlaces con foto`;
  `la plantilla arma el catálogo en vitrina con los textos de la maqueta`; `ninguna sección de la plantilla usa material` (la suma
  Axs); `el menú de la cabecera lleva a tres secciones del molde`; `ningún texto de los fixtures tiene raya`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): el molde y la plantilla del rediseño`

---

## Fase 2: lo compartido en `packages/secciones`

### Task 6: Las paletas de decants con la banda de estudio

**Juicio:** diseño. Depende de: nada (puede ir antes de la 1).

**Files:**
- Create: `packages/secciones/src/paletas/estudio.ts` (DP10)
- Modify: `packages/secciones/src/paletas/decants.ts` (`BASE_DECANTS_BOTELLA` con los valores de la dirección A: fondo
  `oklch(0.985 0.005 165)` (#F7FBF9), el pozo de las fotos `oklch(0.958 0.009 165)` en `fondoAlterno`, texto `oklch(0.22 0.02 170)`,
  secundario `oklch(0.40 0.022 170)`, tenue `oklch(0.49 0.02 170)`, acento `#1E3B34`, borde `oklch(0.86 0.012 168)`, borde tenue
  `oklch(0.92 0.01 168)`, tinte de sombra `oklch(0.33 0.04 176)`; los demás derivados como hoy; `decantsNoche` no cambia),
  `paletas/index.ts` (`estiloDeLaRaiz` suma `variablesDelEstudio`), `packages/secciones/tests/paletas.test.ts`

**Interfaces:**
- Produces: `TOKENS_DEL_ESTUDIO`, `PaletaDeEstudio`, `PALETAS_DE_ESTUDIO`, `variablesDelEstudio`, las seis variables de DP10.

- [x] **Step 1: Tests, en rojo:** `la paleta Botella mide los contrastes de la maqueta` (texto 16,44 y secundario 8,69 sobre el
  fondo, tenue al menos 5,5 sobre el pozo, acento 11,63; tolerancia 0,05); `el estudio mide 16,22, 11,17 y 8,55 para los tres textos y
  al menos 6,7 sobre la luz`; `las paletas sin estudio no ponen variables de estudio` (Sabrina, Rocío, Acosta: el estilo de la raíz es
  el de antes, clave por clave); `toda paleta de un molde que ofrece giros tiene estudio`.
- [x] **Step 2: Correrlos y verlos fallar:** `pnpm --filter @axs/secciones exec vitest run tests/paletas.test.ts`.
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(paletas): la paleta de decants de la v4 y la banda de estudio`

---

### Task 7: El material de giro y el giro en bucle

**Juicio:** diseño e integración. Depende de: nada.

**Files:**
- Modify: `packages/secciones/src/lujo/tipos.ts` (DP6: `MaterialDeGiro`, `CuadroDeGiro`, `FuentesDelGiro`,
  `materialDeGiro(manifiesto, clave): MaterialDeGiro | null`, `srcSetDelCuadroDeGiro(cuadro): string` con `720w` y `1080w`),
  `lujo/index.ts` (las exporta)
- Create: `packages/secciones/src/lujo/giro/pausa.ts`, `giro/fuente.ts`, `giro/VideoDelGiro.tsx`, `giro/ControlDelGiro.tsx`
- Create: `packages/secciones/tests/lujo/giro.test.tsx`, `tests/lujo/giroEnElNavegador.test.tsx`

**Interfaces:**
- Produces: `fuenteDelGiro(material: MaterialDeGiro, opciones: { ancho: number; puedeWebm: boolean }): string`;
  `pausarLosGiros(): void`, `seguirLosGiros(): void`, `useGirosEnPausa(): boolean`;
  `VideoDelGiro(props: { material: MaterialDeGiro; activo: boolean; quieto: "inicio" | "final"; alt: string; prioridad?: boolean; alFallar: () => void }): ReactNode`
  (un `<picture>` con el cuadro y, encima, un `<video muted loop playsinline preload="none" aria-hidden tabindex={-1}>` con `width` y
  `height`, que recibe su fuente cerca de la pantalla y anda solo si `activo`, se ve y no está en pausa);
  `ControlDelGiro(props: { textos: { pausar: string; seguir: string; verElGiro: string }; modo: "pausa" | "pedido"; alPedir?: () => void }): ReactNode`.

- [x] **Step 1: Tests, en rojo:**
  - `fuenteDelGiro elige 720 debajo de 900 y 1080 desde 900, WebM si se puede y MP4 si no`.
  - `materialDeGiro devuelve nulo para una clave de pasarela o de secuencia`.
  - `pausar pausa todos los giros montados y seguir los vuelve a andar` (foco 5, primera mitad).
  - `un video que no puede reproducirse en 4 segundos llama a alFallar y queda en el cuadro`.
  - En el navegador: `un giro fuera de la pantalla no tiene fuente`; `con menos movimiento ningún video tiene fuente`; `el control dice
    Pausar el giro y Seguir el giro según el estado, con los íconos pause y play`.
- [x] **Step 2: Correrlos y verlos fallar:** `pnpm --filter @axs/secciones exec vitest run tests/lujo/giro.test.tsx tests/lujo/giroEnElNavegador.test.tsx`.
- [x] **Step 3: Implementar.** Reusar `useNavegador`, `useEnPantalla`, `useSeMueve` y `ESPERA_DEL_PRIMER_VIDEO`; nada escucha el scroll.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Validar rompiendo:** dejar andar un giro fuera de la pantalla; poner la fuente con menos movimiento.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(lujo): el giro en bucle con su pausa`

---

### Task 8: La portada con giro

**Juicio:** diseño. Depende de: la 3, la 6 y la 7.

**Files:**
- Create: `packages/secciones/src/lujo/portada/PortadaConGiro.tsx`
- Modify: `packages/secciones/src/lujo/registro.ts` (`crearRegistroDeLujo` suma `portada: { giro: ... }` con el manifiesto)
- Create: `packages/secciones/tests/lujo/portadaConGiro.test.tsx`

**Interfaces:**
- Consumes: `SeccionDePortada` (tarea 3), `VideoDelGiro`, `ControlDelGiro`, `materialDeGiro` (tarea 7), `RetratoAlCostado` del
  catálogo para el caso sin material.
- Produces: la sección con `data-estudio`, el `<h1>` con el énfasis en `<em>`, la bajada, los dos botones (`BotonDeAccion`, invertidos
  sobre el estudio), la leyenda y el control.

Lo que dibuja: el giro a sangre en la mitad derecha (46 %) y el texto a la izquierda; en el celular el giro arriba (52 % del alto) y el
texto abajo; el texto nunca sobre el material. El cuadro de inicio es una `<img fetchpriority="high">` con su `srcset`; un `<source
media="(prefers-reduced-motion: reduce)">` pone el final; con el estilo `sin-animacion` el servidor pone el final. La carga orquestada
de la v2: título, bajada y botones suben 18 px con la curva `cubic-bezier(.22,1,.36,1)` y el giro se asienta de 1,05 a 1. La portada
se pausa al salir de la pantalla y vuelve al entrar si no está en pausa.

- [x] **Step 1: Tests, en rojo:**
  - `sin material para la clave se dibuja como retratoAlCostado con la foto del CMS y sin pedir video` (foco 4, la portada).
  - `con material dibuja el cuadro de inicio con fetchpriority high y el final para menos movimiento`; `con sin-animacion, el final`.
  - `el énfasis va en em y el título se lee entero`; `sin énfasis no hay em`.
  - `la leyenda dice Imagen ilustrativa: Amber Oud Gold Edition, de Al Haramain.` con el producto de prueba equivalente; `sin producto
    no hay leyenda`.
  - `la sección lleva data-estudio y el control de pausa`; `al volver a la pantalla en pausa no arranca` (foco 5, la portada).
  - `el registro de lujo trae portada giro y el de catálogo no` (punto 5 de ADR-007).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Capturas** de la portada a 1440 y 390 con el muestrario o con el sitio (tarea 14 si ya está), con movimiento y reducido,
  junto a `direccion-a-v2-1440-portada-1.png` y `direccion-a-390-portada.png` de la maqueta.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(lujo): la portada con giro`

---

### Task 9: La pasarela de giros

**Juicio:** diseño, cerca de dos horas. Depende de: la 4, la 6 y la 7.

**Files:**
- Create: `packages/secciones/src/lujo/pasarela/Giros.tsx`, `pasarela/usarTramoActivo.ts`, `pasarela/giros.css.ts` (la hoja de la
  sección como texto, como `ESTILO_DEL_CATALOGO`)
- Modify: `packages/secciones/src/lujo/registro.ts` (`pasarelaDeProductos.giros`)
- Create: `packages/secciones/tests/lujo/giros.test.tsx`, `tests/lujo/girosEnElNavegador.test.tsx`

**Interfaces:**
- Consumes: `SeccionDePasarelaDeProductos` (bajada y textos, tarea 4), `VideoDelGiro`, `ControlDelGiro`, `useGirosEnPausa`,
  `materialDeGiro`, `anclasDeProductos` (tarea 4),
  `Precio`, `LeyendaIlustrativa`.
- Produces: `usarTramoActivo(centinelas: RefObject<HTMLElement[]>): number`.

Lo que dibuja cada tramo (DP12): el giro a sangre a la izquierda; a la derecha la casa, el nombre grande, las notas simples en renglones
con filete, para cuándo, la primera presentación con su precio (`data-cifra`), «Ver la ficha» (`href="#perfume/<ancla>"`, DP15), el
control y «Imagen ilustrativa». En el celular, giro arriba y la ficha corta abajo. En notebooks bajas (ancho de 900 o más y alto de 780
o menos) el texto se aprieta, como la v4, sin pisar el índice.

- [x] **Step 1: Tests, en rojo:**
  - `el servidor dibuja la fila quieta con el cuadro final de cada uno y Ver el giro`.
  - `al hidratar con movimiento y material pasa a la pista con un tramo por perfume` y `--pasos` vale la cantidad (foco 3: con cuatro
    disponibles, cuatro tramos y cuatro botones; con uno, la sección no se dibuja).
  - `sin material para uno, la fila con las fotos del CMS y ningún video` (foco 4).
  - `solo anda el giro del tramo activo; al cambiar de tramo el anterior se pausa`; `en pausa, el tramo nuevo no arranca` (foco 5).
  - `con menos movimiento, Ver el giro pone en bucle solo ese y pasa a Pausar el giro` (foco 5).
  - `con conexión 3g o ahorro de datos, la pista sin video`.
  - `Ver la ficha lleva a #perfume/<ancla> del producto`; `el índice tiene el nombre de la sección para el lector y un botón por perfume`.
  - En el navegador: `el tramo activo cambia al bajar, sin escuchar el scroll` (centinelas con `IntersectionObserver`); `con menos
    movimiento, cero videos con fuente al recorrer la sección`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Validar rompiendo:** dos giros andando a la vez; un video con fuente en la fila quieta.
- [x] **Step 6: Capturas** de los cinco tramos y de la fila reducida a 1440 y 390, junto a `direccion-a-v4-*-lujo-9pm` y
  `direccion-a-v4-1440-lujo-reducido` de la maqueta, y a 1280×720 y 900×700 (el roce que dejó la v4).
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(lujo): la pasarela de giros por tramos de scroll`

---

### Task 10: El catálogo «vitrina»: la grilla, la tarjeta, la etiqueta y la ayuda

**Juicio:** diseño. Depende de: la 1, la 4 y la 6.

**Files:**
- Create: `packages/secciones/src/catalogo/vitrina/Vitrina.tsx`, `vitrina/TarjetaDeVitrina.tsx`, `vitrina/EtiquetaDelDecant.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts` (`catalogo.vitrina`)
- Create: `packages/secciones/tests/vitrina.test.tsx`

**Interfaces:**
- Consumes: `useCatalogo`, `filtrosDe`, `filtrar`, `PieDelCatalogo`, `Encabezado`, `Precio`, `LeyendaIlustrativa`, `unirLista`.
- Consumes también: `anclasDeProductos` (tarea 4).
- Produces: `Vitrina` que monta la ficha de la tarea 11 a través de `useFicha` (si la 11 no está, la tarjeta
  ya es el enlace a `#perfume/<ancla>`).

Lo que dibuja: el encabezado con título y bajada y, si algún perfume visible tiene número de botella y `etiquetaLeyenda` no está vacía,
la etiqueta dibujada (el número, el nombre, «<casa> · <primera presentación>», el nombre del sitio con su gota y la leyenda debajo),
apenas girada y que se endereza al pasar el puntero; los filtros como fichas con «Todos», un grupo por fila con su nombre, y el
contador; la grilla con la tarjeta (la foto 1 en su pozo, «Imagen ilustrativa» debajo y fuera, la casa, el nombre, las notas simples
unidas con `Intl.ListFormat("es-AR")`, el precio como en `TarjetaDeProducto` y «Ver la ficha» con la flecha); al pasar el puntero, la
foto se acerca a 1,05 y aparece la foto del decant, que se baja recién la primera vez; al tocar, la tarjeta baja a 0,975; las tarjetas
suben al entrar con `view()` dentro de `prefers-reduced-motion: no-preference`. Al final de la grilla, la celda de ayuda si `ayuda`
no es nula.

- [x] **Step 1: Tests, en rojo:** `cada tarjeta es un solo enlace a la ficha de su perfume`; `la foto del decant no está en el HTML
  hasta el primer puntero`; `una foto 1 ilustrativa lleva la leyenda fuera de la foto`; `sin números de botella no hay etiqueta`; `con
  la leyenda vacía tampoco`; `los filtros filtran y Todos suelta todo; sin resultados se ve el estado vacío`; `sin ayuda no hay celda`;
  `la vitrina se ve entera sin JavaScript` (render del servidor: nombres, notas y precios).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Capturas** a 1440 (con el puntero sobre una tarjeta) y 390, junto a `direccion-a-v4-*-catalogo`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(catalogo): la variante vitrina con su tarjeta y su etiqueta`

---

### Task 11: La ficha de la vitrina, con la pirámide

**Juicio:** diseño, cerca de dos horas. Depende de: la 10.

**Files:**
- Create: `packages/secciones/src/catalogo/vitrina/FichaDeVitrina.tsx`, `vitrina/PiramideOlfativa.tsx`, `vitrina/piramide.ts` (DP3),
  `vitrina/iconosDeLasNotas.ts` (DP4)
- Modify: `vitrina/Vitrina.tsx` (el `<dialog>`, las fichas sin JavaScript y las direcciones de DP9)
- Create: `vitrina/direccion.ts` (`usarFichaPorDireccion(anclas): { abierta: number | null; abrir(id): void; cerrar(): void }`)
- Create: `packages/secciones/tests/fichaDeVitrina.test.tsx`, `tests/piramide.test.ts`, `tests/vitrinaEnElNavegador.test.tsx`

**Interfaces:**
- Consumes: `NotasSimplesDelProducto`, `ParaCuandoDelProducto`, `mensajeDeConsultaPara`, `accionDeConsulta`, `Icono`, `BotonDeAccion`.
- Produces: `notasDeLaCapa(texto: string | null): string[]`; `iconoDeLaNota(nota: string): NombreDeIcono | null`.

Lo que dibuja: las dos fotos (la 1 y la del decant, cada una con su leyenda si es ilustrativa, y el detalle «Todavía no tenemos la foto
de esta botella…» de `textosDeFotos` debajo de las dos; pegadas arriba en pantalla ancha mientras se lee); la casa, el nombre, las
notas simples, la pirámide (rótulo, tres franjas que se ensanchan hacia abajo con su nombre y su cuándo, cada una con un verde un poco
más hondo, que entran de arriba abajo con 90 ms entre franjas, y `fuenteDeLaPiramide` debajo), para cuándo, «Botella en uso» con el
número (`data-cifra`) y su ayuda si hay número, las presentaciones como un grupo de opciones con su precio, un solo «Consultar por
WhatsApp» con la presentación elegida y debajo `mensajeQueSeAbre` con el mensaje entre comillas latinas. Entrada de la v2: el panel
sube 48 px desde 0,97, las fotos con la cortina en escalera de 100 ms y el texto en escalera de 40 ms; sale en 220 ms marcando
`data-cerrando` y esperando `getAnimations()` con un tope; Escape pasa por el mismo camino; con menos movimiento, un fundido corto. El
foco vuelve a la tarjeta que la abrió; la rueda mueve la ficha (`data-lenis-prevent`).

- [x] **Step 1: Tests, en rojo:**
  - Foco 1 entero en `piramide.test.ts`: `notasDeLaCapa("Manzana,, canela ,")` da `["Manzana", "canela"]`; `"manzana, Manzana"` da
    `["manzana"]`; `null` y `""` dan `[]`. En la ficha: `una capa vacía no se dibuja`; `sin ninguna no hay rótulo ni fuente`.
  - `iconoDeLaNota da orange-slice para Bergamota y Limón italiano, flower para Azahar, nada para Ciruela`.
  - `sin número de botella no hay Botella en uso`; `con número, el número y la ayuda`.
  - `elegir 10 ml cambia el botón y el mensaje: Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.` (con el
    producto de prueba equivalente y la plantilla de hoy).
  - `con foto del decant ilustrativa, dos leyendas y un solo detalle`.
  - Foco 2: `#perfume/<ancla> de un inactivo o inventada no abre nada, no lanza y limpia la dirección`; `la de uno escondido por el
    filtro abre su ficha`.
  - `abrir escribe la dirección sin sumar al historial y cerrar la limpia`; `el foco vuelve a la tarjeta`.
  - `sin JavaScript cada ficha está en la página y se ve con :target`.
  - En el navegador: `Escape cierra después de la salida`; `entrar por la dirección abre la ficha`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Confirmar que los íconos de DP4 existen en `@phosphor-icons/web` 2.1.2; uno que falte se anota y se
  queda sin ícono.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Validar rompiendo:** `notasDeLaCapa` sin sacar repetidas; abrir con una dirección sin perfume; sumar al historial.
- [x] **Step 6: Capturas** de las fichas del 9pm, Amber Oud y Hawas Ice a 1440 y 390 (con la de 390 bajada hasta las notas y la botella),
  junto a `direccion-a-v4-*-ficha-9pm`, `-1440-ficha-9pm-abajo` y `-390-ficha-9pm-botella`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(catalogo): la ficha de la vitrina con la pirámide olfativa`

---

### Task 12: Los enlaces con foto

**Juicio:** diseño, chica. Depende de: la 4.

**Files:**
- Create: `packages/secciones/src/catalogo/enlaces/ConFoto.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts` (`enlaces.conFoto`), `packages/secciones/tests/enlacesYCifras.test.tsx`

Lo que dibuja: el título (`Escribinos.`) y la bajada a la izquierda con los enlaces como botones (`BotonDeAccion`, el primero lleno), y
la foto a la derecha (debajo en el celular), que se acerca al entrar con `view()`. Reusa `partes.tsx` de enlaces.

- [x] **Step 1: Tests, en rojo:** `dibuja título, bajada, enlaces y la foto`; `el primer enlace es el lleno`; `una foto ilustrativa lleva
  la leyenda` (la regla no la deja publicar, pero el componente no la esconde).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(enlaces): la variante con foto`

---

## Fase 3: el sitio

### Task 13: Las herramientas del material de giro

**Juicio:** integración. Depende de: la 7.

**Files:**
- Modify: `sites/perfumerias/decants/pruebas/lujo/material.mjs` (reconoce una subcarpeta de giro por sus nombres, DP6; comprueba medidas,
  duración, audio, `+faststart`, firma EBML y presupuestos; una subcarpeta con nombres de pasarela sigue como hoy),
  `armarManifiesto.mjs` (escribe `tipo: "giro"`), `lib/lujo/cache.ts` (las reglas de caché recorren también `MaterialDeGiro`)
- Modify: `sites/perfumerias/decants/tests/manifiesto.test.ts` (una clave del manifiesto tiene que estar en la lista del molde de su tipo:
  `portada` o `pasarelaDeProductos`), `tests/verificar.test.ts`, `tests/traer.test.ts`, `tests/soporte/material.ts` (arma una carpeta de
  giro de prueba con archivos mínimos)

- [x] **Step 1: Tests, en rojo:** `una carpeta de giro que cumple da un MaterialDeGiro con las ocho rutas versionadas`; `un MP4 de 9 s se
  rechaza con su duración`; `uno con audio se rechaza`; `un WebM sin firma se rechaza`; `un cuadro de 1080×1080 se rechaza con sus
  medidas`; `uno que pasa el presupuesto se rechaza con su peso`; `cada archivo del giro tiene su regla de caché de un año`; `traer no
  copia nada si una suma no coincide`.
- [x] **Step 2: Correrlos y verlos fallar:** `pnpm --filter @axs/decants exec vitest run tests/manifiesto.test.ts tests/verificar.test.ts tests/traer.test.ts`.
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): el material de giro en el manifiesto`

---

### Task 14: La base del sitio: fuentes, hoja, cabecera y registro

**Juicio:** diseño. Depende de: la 5, la 6 y las 8 a 12.

**Files:**
- Modify: `sites/perfumerias/decants/lib/fuentes.ts` (DP11; confirmar en la documentación de Next 16.4.6 con Context7 los `axes` de
  `next/font/google` para `opsz` y `wdth`), `app/globals.css` (los radios y la escala de la maqueta como tokens, `[data-cifra]`, la banda
  de estudio, el foco claro dentro de `data-estudio`, el botón flotante invertido sobre el estudio, sin las correcciones que pedía DM
  Serif Display de un solo peso), `components/Cabecera.tsx` (el nombre con su gota y el descriptor, el menú de `menuDeLaCabecera` con
  el título de cada sección visible, el botón; pegada arriba; toma el color del estudio cuando pasa sobre una sección con
  `data-estudio`, con un `IntersectionObserver` con margen de -1 px, y lo marca en `<html>` con `data-sobre-estudio`), `lib/registro.ts`
  (si hace falta para las variantes nuevas), `PRODUCT.md` (fuentes, paleta con la excepción de D7, diales de movimiento con los giros y
  su pausa, las fotos de Higgsfield)
- Modify: `sites/perfumerias/decants/tests/cabecera.test.tsx`, `hojaDelSitio.test.tsx`, `sticky.test.tsx`, `registro.test.ts`,
  `sinColoresEscritos.test.ts`, `sinTextosEscritos.test.ts`

- [x] **Step 1: Tests, en rojo:** `el menú lleva a catálogo, cómo pedir y preguntas con el título de cada una`; `una sección oculta no
  está en el menú`; `sobre una sección con data-estudio la cabecera marca data-sobre-estudio`; `el registro dibuja cada variante del
  molde` (las nuevas incluidas); `ningún ancestro de la pista tiene overflow` (`sticky.test.tsx`, con la pasarela de giros).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.** (No se corrió en esta tarea: la comparación de Sabrina se hizo al cerrar las tareas 4 y 12 y en la tarea 17, D13 y D22.)
- [x] **Step 5: Capturas** del sitio entero con `contenidoDeDecants` (sin la carpeta) en `decantsBotella` y `decantsNoche`, a 1440 y
  390, con `seccionesMaximasDeDecants` además: toda combinación del molde con las fuentes nuevas.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): fuentes, hoja y cabecera de la v4`

---

### Task 15: «Qué es un decant» y «Cómo pedir» de la v4

**Juicio:** diseño. Depende de: la 4 y la 14.

**Files:**
- Modify: `sites/perfumerias/decants/components/QueEsUnDecant.tsx` (la foto 4:5 que se acerca al entrar, con su leyenda ilustrativa
  debajo si está marcada, DP14; el título, la explicación, las medidas como lista de definiciones con la cifra en `data-cifra`, la del
  frasco aparte, el texto del frasco y el botón con borde), `components/ComoPedir.tsx` (tres pasos con el número en `data-cifra` y el
  botón lleno)
- Modify: `sites/perfumerias/decants/tests/exclusivas.test.tsx`

- [x] **Step 1: Tests, en rojo:** `las medidas se dibujan en su orden y sin medidas no hay lista`; `una foto ilustrativa lleva su leyenda
  fuera de la foto`; `definicion sigue sin foto`; `cómo pedir dibuja los tres pasos numerados`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas** a 1440 y 390 junto a `direccion-a-v3-*-que-es`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): qué es un decant y cómo pedir de la v4`

---

### Task 16: La carga con el material de Higgsfield

**Juicio:** integración. Depende de: la 5, la 13 y la 15.

**Files:**
- Modify: `apps/cms/src/seed/decants.ts` (DP16: la carpeta nueva por omisión; `PerfumeDelArchivoSchema` suma `numeroDeBotella`
  opcional; lee `piramides.json` con su esquema y une cada capa con `, `; sube `<slug>-decant.webp` como `imagenDelDecant` ilustrativa;
  con la carpeta, la portada pasa a `giro` con Amber Oud y su clave, la pasarela `giros` con los cinco de DP18 en ese orden va después de
  «Qué es», «Qué es» usa `que-es.webp` ilustrativa y los enlaces `contacto.webp`; sin la carpeta, lo de la tarea 5)
- Modify: `sites/perfumerias/decants/lib/lujo/manifiesto.ts` y `material.sha256` (los escribe `armarManifiesto.mjs`)
- Modify: `apps/cms/tests/integracion/carga-de-muestra.test.ts` (o el de la carga de decants), con una carpeta de prueba armada por el test

- [x] **Step 1: Armar las dos carpetas fuera de git** con los `cp` de DP16 desde la maqueta. Comprobar con `ls` las 10 fotos, los 10
  decants, `que-es.webp`, `contacto.webp`, `piramides.json` y, en el material, cinco subcarpetas con ocho archivos cada una.
- [x] **Step 2: Tests, en rojo:** `con la carpeta, cada perfume tiene su pirámide unida con comas y su foto del decant ilustrativa`;
  `la portada queda en giro con su producto y la pasarela con los cinco en orden`; `un piramides.json que no cumple frena la carga y dice
  por qué`; `un perfume sin pirámide en el archivo queda con las notas vacías`; `sin la carpeta, el sitio de la tarea 5 y ningún
  material`; `la carga no deja archivos de imagen ni de video en git` (el test de D35, con `.mp4` y `.webm`).
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Después: `node sites/perfumerias/decants/pruebas/lujo/armarManifiesto.mjs .superpowers/sdd/rediseno/material-decants`
  (dice «Manifiesto escrito: …» con las cinco claves y 40 archivos) y `pnpm --filter @axs/decants lujo:traer .superpowers/sdd/rediseno/material-decants`.
- [x] **Step 5: Verde y suite completa.** `git status --short` sin imágenes ni videos.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit** de la carga, el manifiesto y las sumas. `feat(decants): la carga con el material de Higgsfield`

---

### Task 17: La pasada entera

**Juicio:** verificación. Depende de: todas las anteriores.

- [x] **Step 1: Levantar** el CMS en 3101 sobre `axs_verif_rediseno_punta` con la carga y la carpeta, y el sitio en 3105
  (`pnpm --filter @axs/decants build` y `CMS_URL=http://localhost:3101 pnpm --filter @axs/decants exec next start --port 3105`).
- [x] **Step 2: Capturas contra la maqueta** con `capturar.mjs --url http://localhost:3105/` (reducido y `--movimiento`) en
  `.superpowers/sdd/capturas/decants/rediseno/tarea-17/`, más los estados de la v4 con una sesión de `playwright-core` (portada a los 2,4 s,
  cada tramo del lujo, catálogo con el puntero sobre el 9pm, fichas del 9pm, Amber Oud y Hawas Ice, la del 9pm bajada hasta la botella),
  a 1440×900 y 390×844. Una tabla en `decisiones.md` con cada estado, su par de la maqueta y cada diferencia (aceptada con su porqué o
  arreglada). Además: ningún desborde horizontal, detector de impeccable `[]`, ninguna raya larga, consola sin errores. (Solo en Chromium: Safari no se pudo probar, ver el `## Cierre` del `README.md`.)
- [x] **Step 3: Sabrina y Acosta:** `compararCapturas.mjs --veredicto` de Sabrina contra la base a 1440 y 390 («Pasa»), y lo mismo con
  Acosta en `http://acosta.localhost:3102/`; `acosta-sin-cambios.test.ts` en verde.
- [x] **Step 4: Lighthouse en modo celular** de la portada con su video: `npx -y lighthouse@13.7.0 http://localhost:3105/ --only-categories=performance,accessibility --output=json --output-path=<mktemp -d>/lh.json`.
  Pasa si el elemento del LCP es el cuadro de inicio (no el video), CLS menor a 0,1, un solo video pedido en la primera pantalla y el LCP
  no peor que el de D61 del sitio de decants (3,3 s con estrangulamiento real, 4,7 s simulado). Anotar LCP, TBT, CLS y peso.
- [x] **Step 5: Comportamientos:** con menos movimiento, cero pedidos de `.mp4` y `.webm` al recorrer la página entera; con
  `sin-animacion`, lo mismo; con 3g emulado o ahorro de datos, la pista sin video; sin JavaScript, la fila quieta, la vitrina y una ficha por
  `#perfume/<ancla>`; pausar en la portada y bajar al lujo: no arranca; la portada se pausa al salir; en la pasarela solo anda el tramo
  activo; Escape cierra la ficha y limpia la dirección; el WhatsApp de la ficha dice «vi el sitio», el perfume, la casa y la presentación.
- [x] **Step 6: Romper las reglas a propósito** sobre una copia (`git worktree` temporal fuera del repo): las de las tareas 1 a 4 (foto
  ajena, guardia de borrar, material y producto de Axs, énfasis, DP14, DP15, cada `down()`), la pausa compartida, el giro fuera de la
  pantalla, la fuente con menos movimiento, la dirección sin perfume. La suite nota cada una; anotar la tabla.
- [x] **Step 7: Desmontar** bases `axs_verif_*`, worktrees y procesos, y comprobar que el entorno quedó como estaba.

---

### Task 18: Los documentos

**Juicio:** mecánico. Depende de: la 17.

**Files:**
- Modify: `docs/auditoria/cambios/2027-01-feat-rediseno-de-sitios/README.md` (la sección `## Cierre`: lo verificado, lo no verificado
  (Safari y Firefox si no se probaron), lo diferido, y los pasos para el entorno local: las dos carpetas, `lujo:traer`, la carga, el puerto
  3105), `decisiones.md` (DP1 a DP18 como D8 en adelante, las tablas de la 17 y lo que la ejecución cambió)
- Modify: `docs/arquitectura/overview.md` (las variantes nuevas, la banda de estudio, la foto del decant, las cuatro migraciones),
  `docs/arquitectura/decisions/007-material-de-lujo-fuera-del-cms.md` (una nota: el tipo `giro`, la portada con giro y que D7 deja a los
  giros andar en bucle con pausa), `packages/secciones/README.md` (las variantes nuevas y los tokens del estudio), `CLAUDE.md` (la línea
  de decants en la estructura: su lujo ya está en el molde, con los giros; y las fuentes de decants si se nombran),
  `sites/perfumerias/decants/PRODUCT.md` si la 14 dejó algo

- [x] **Step 1: Escribirlos.** Ninguna raya larga (`grep -nP '\x{2014}'` sin resultados en los archivos tocados).
- [x] **Step 2: Commit.** `docs(rediseno): cierre del sitio de decants con la v4`

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 8 a 12, 14, 15 y 17, y confirma DP14.
- [ ] La juntura con cobros, cuando cobros termine su tarea en curso (tabla «Orden con cobros»).
