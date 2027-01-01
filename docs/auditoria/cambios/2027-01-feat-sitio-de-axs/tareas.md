# Tareas: Sitio de Axs

**Rama y base:** `feat/sitio-de-axs`, nacida de `feat/alta-con-vista-previa` en `5dc332c`, con los proyectos 4, 4b, 5 y 6
ya construidos; va como PR #14 sobre el #13 (D55). Si al empezar una tarea un nombre de «Lo que este plan usa del código»
ya no coincide, se usa el nuevo y se anota en `decisiones.md`; si falta una pieza, la tarea se detiene y lo informa.

**Cambio:** `2027-01-feat-sitio-de-axs`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes
> `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 5 y
> 6.1), `docs/anti-ia-principios.md`, la sección 19 del diseño del proyecto 5 y el diseño del proyecto 6.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada
> una.
> Numeración: D1 a D64 son decisiones de este expediente (D32 a D53, de las dos lecturas de la revisión del 2026-12-20; D54
> a D59, de la puesta al día del 2026-12-29; D60 a D62, de la junta del rediseño; D63, de la maqueta aprobada; D64, de las
> correcciones del escaneo previo; la tarea 1 suma las suyas desde la siguiente libre, hoy D65); DP1 a DP9, del plan
> (abajo).

**Objetivo:** que una persona llegue a la vidriera de Axs, vea los planes con los precios vigentes y ejemplos reales de su
rubro, y entre al alta con su plan y su rubro elegidos; y que Axs edite todo eso desde su panel.

**Arquitectura:** el contenido es el documento de `sitios` del cliente `sitio-de-axs`, con un molde a medida `axs` de
ocho exclusivas y cinco secciones de catálogo; las páginas se arman en `sites/axs/app/(vidriera)/` a partir de ese
documento (`lib/paginas.ts`); los precios llegan de `obtenerPrecios()` y se atan al registro de componentes.

**Tecnología:** Payload 3.93.0, Next 16.4.6, React 19.2, Zod 4, Tailwind 4, Framer Motion 12. Ninguna dependencia nueva.

**Diseño:** `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/diseño.md`.

## Orden con los otros proyectos

Estado al 2026-12-29 (D55):

- **Los proyectos 4, 4b, 5 y 6 están construidos** en la cadena de esta rama: marca personal, perfumerías, decants, cobros
  (`feat/suscripciones-y-cobros`) y el alta (`feat/alta-con-vista-previa`, PR #13). Ninguna tarea espera a otro proyecto.
- **El rediseño de los sitios** (`feat/rediseno-de-sitios`, PR #11) está juntado entero en esta rama antes de la tarea 2,
  como pedía D59 (b): hasta su D6 desde cobros (`fe0c752`) y el resto en la junta del 2026-12-29 (D61 y D62), con sus
  cinco migraciones fechadas después de las del alta. Las migraciones del molde `axs` se crean con la fecha del reloj y
  quedan después de esas cinco sin renombrar nada.
- **La fase 1 (tareas 2 a 6, el CMS)** puede empezar ya.
- **La tarea 6b (la maqueta)** la hace otra persona en paralelo con la fase 1; **las tareas 7 a 13 esperan su aprobación**
  (D58). La tarea 1 no la espera.
- **Las capturas de los ejemplos** (tareas 8 y 14) esperan la junta del #11 y las fotos reales de Rocío Villalba y
  Perfumería Acosta (D59, a). La grabación del lujo (tarea 11) sale de decants y sigue la regla de D11 (D54).
- **El proyecto 8** (dominio y despliegue) va después; si empieza antes de la tarea 12, el `Dockerfile` es suyo.

## Fases

- **Fase 1, tareas 2 a 6: el CMS.** Al terminar la 6, el cliente `sitio-de-axs` existe con su molde, su contenido de
  partida, sus capturas (o las de respaldo) y su cortesía, y el endpoint lo entrega con los lugares de cada rubro.
- **Fase 2, tareas 6b, 1, 7 a 12, 12b y 13: el sitio.** La 6b registra la maqueta aprobada y la 1 fija los botones al alta;
  las dos van primero. Al terminar la 13, todas las páginas se ven con el contenido del CMS y los precios del 5, el
  formulario de arrepentimiento anda con el CMS caído y la vista previa del panel anda.
- **Fase 3, tareas 14 a 16: diseño, medición y cierre.**

Son 18 tareas, todas hechas al 2026-12-30. Las casillas de las tareas 2 a 15 se tacharon en la 16 a partir del informe y la revisión de cada tarea (D119 f, corregido en D125); las que quedan sin tachar dependen de material, permisos o servicios reales (ver el `## Cierre` del `README.md`, «Diferido»). Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de
riesgo alto**.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión; la 6b, media hora de trabajo propio): de 17,5 a 26 horas. Lo
realista está cerca del techo: la 4 (el armado compartido), la 7 (la base de las páginas y los layouts), la 12b (una
obligación legal) y la 13 (la vista previa) valen cerca de dos cada una. Unas 24 horas, más la espera de la aprobación de
la maqueta.

## Lo que este plan usa del código (comprobado en `5dc332c`; las líneas, al día en `ef2f5c7`, D64)

Las diferencias con lo que el plan suponía al escribirse están en D56 (el sitio de Axs) y D57 (el CMS y los paquetes); las
líneas que corrió la junta del rediseño, en D64.

**Catálogo y contrato (`packages/cms-client`):**
- `src/catalogo/claves.ts`: `TIPOS_DE_CATALOGO`, `TIPOS_DE_SECCION` (catálogo, Sabrina, decants y lujo, línea 68),
  `VARIANTES`, `FAMILIAS` y el tipo `Familia`, `CLAVES_DE_PALETA` (con dos valores del sitio de demostración quitado que
  quedaron en la base sin uso, D54), `CLAVES_DE_ESTILO`, `CLAVES_DE_MOLDE` y `CLAVES_DE_MOLDE_QUITADAS` (línea 194),
  `ClaveMoldeVigente`, `CLAVES_DE_MOLDE_GENERICO`, `ETIQUETAS_DE_TIPO`, `ETIQUETAS_DE_PALETA`, `anclaDe`, `esVarianteDe`;
  `reservados.ts` con `SLUGS_RESERVADOS` (incluye `axs`).
- `src/catalogo/decants/{claves,esquemas,molde,material,plantilla}.ts`: el patrón más nuevo de las exclusivas de un molde
  (las de Sabrina, en `sabrina/`, son el primero).
- `src/catalogo/moldes.ts`: `Molde`, `armarMolde`, `MOLDES: Record<ClaveMoldeVigente, Molde>`; `plantillas.ts`:
  `PLANTILLAS` (línea 215, con marca personal, perfumes y decants).
- `src/contrato.ts`: `SeccionSchema` (línea 373, en el orden de `TIPOS_DE_SECCION`), `AjustesSchema`, `ContenidoDeSitioSchema`;
  `cliente.ts`: `OpcionesCliente` (solo `baseUrl`, líneas 12 a 15), `obtenerSitio` (`revalidate: 60`) y `SitioNoDisponible`
  (línea 125).
- `src/cobros/claves.ts`: `CLAVES_DE_PLAN` (línea 8), `CLAVES_DE_EXTRA` (con `productoDeLujo`, línea 12),
  `RUTA_DEL_ARREPENTIMIENTO = "/legales/arrepentimiento"` (línea 20), también por `@axs/cms-client/claves`;
  `cobros/index.ts`: `PreciosPublicosSchema` (línea 13), `obtenerPrecios` (línea 75), `pedirArrepentimiento` (línea 145,
  con `credentials: "omit"`).
- `src/alta/claves.ts`: `leerParametrosDelAlta(consulta, rubrosAbiertos)` (línea 184), `direccionDelAlta(parametros)`
  (línea 224), `esPaletaOscura` (línea 136, solo para paletas del alta); `alta/index.ts`: `OpcionesDelAlta` (sus `rubros` son
  `{ clave, etiqueta }`, línea 87) y `obtenerOpcionesDelAlta(opciones)` (línea 176).

**Secciones (`packages/secciones`):** `renderizador/registro.ts`: `combinarRegistros`; `catalogo/registro.ts`:
`REGISTRO_DE_CATALOGO`; `lujo/registro.ts`: `crearRegistroDeLujo(manifiesto)` (el patrón de un registro que ata un dato);
`basicos/BotonDeAccion.tsx` (el `principal` pinta su fondo y su foco con `--acento-texto`, líneas 11 y 37), `Reveal.tsx`,
`SitioNoDisponible.tsx`; `movimiento/seMueve.ts`: `useSeMueve`; `jsonParaUnScript.ts`; `paletas/index.ts`:
`armarPaletaDelCatalogo`, `estiloDeLaRaiz`, `PALETAS`; `@axs/secciones/vista-previa` (`VistaEnVivo` y sus mensajes) y
`@axs/secciones/panel` (`origenDelPanel`).

**CMS (`apps/cms/src`):**
- `secciones/contrato/comunes.ts`: `ContextoDeArmado { ahora; vistaPrevia; clientaId; productos?; molde?;
  ocultarSinPrecio? }` (líneas 21 a 36); `armarContenido.ts`: `armarContenidoDeSitio`, `bloquesQueSeMuestran`;
  `contenidoPublicado.ts`: lo publicado (líneas 64 a 66); `secciones/productosDelSitio.ts:148`: `productosParaLasSecciones(req,
  sitio, bloques, opciones)` (el patrón de buscar un dato solo si una sección visible lo pide).
- `secciones/vistaPrevia/leerBorrador.ts`: `armarVistaPrevia` (línea 276, el contexto en las 292 a 300), que usan
  `leerContenidoDeVistaPrevia` (102), `armarContenidoEnVivo` (125) y `leerVistaPreviaDelAlta` (146, del 6).
- `secciones/bloques/index.ts`: `BLOQUE_POR_TIPO`, `BLOQUES` (línea 96), `MAPEADORES` (106); `bloques/decants/` y
  `bloques/sabrina/` (las carpetas por molde).
- `secciones/reglas/publicacion.ts`: `reglaDeLaMismaFamilia` (línea 170, sin exportar), `reglaDelTextoDeEjemplo` (421),
  `incumplimientosDePublicacion` (474); `reglas/cadaGuardado.ts`: `incumplimientosDeCadaGuardado` (238); `reglas/hooks.ts`: `reglasDeCadaGuardado` (54) y `reglasDePublicacion` (71);
  `reglas/contexto.ts:112-134`: una cortesía a medida publica sin el pago del diseño.
- `globals/Parametros.ts:556`: `lugaresDeMolde(payload, molde, req?)`.
- `seed/muestra.ts`: `asegurarCliente(payload, datos, cortesia)` (líneas 69 a 87, da la cortesía), `sitioDe`,
  `OPCIONES_DEL_SISTEMA`; `seed/decants.ts`: `cargarElSitioDeDecants` (carga idempotente de un sitio a medida con fotos de
  una carpeta; pone `generacion` en el sitio en la línea 469, D61); `seed/index.ts`.
- `cobros/servicios/cortesia.ts`: `asegurarCortesia` (línea 98); `cobros/servicios/servicioDisponible.ts:19`.
- `app/api/cobros/arrepentimiento/route.ts`: JSON con CORS para `URL_DEL_SITIO_DE_AXS` y formulario común que responde HTML
  (líneas 32 a 36).
- `migrations/`: la última es `20261229_121654_rediseno_contador`, la del rediseño juntado (D62); la de cobros y el alta, `20261229_045858_coleccion_de_altas`. Toda migración nueva entra en la tanda de
  `lib/tandaDeMigraciones.ts` (su negativa, primera en `NEGATIVAS`, línea 169) y en la lista de
  `tests/integracion/migracion-tanda-de-los-moldes.test.ts` (línea 71), y lleva el par de tests de la colección de altas:
  `migracion-<tema>.test.ts` (con la tanda) y `migracion-<tema>-sin-la-tanda.test.ts` (sin ella) (D64).

**Sitios:**
- `sites/axs/` (del 6, detalle en su `README.md`): `app/(marco)/layout.tsx` (el salto al contenido, `CabeceraDeAxs`,
  `PieDeAxs`), `app/global-not-found.tsx`, `components/CabeceraDeAxs.tsx` y `PieDeAxs.tsx` (el hueco `children` y los
  enlaces fijos), `lib/textos.ts` (`TEXTOS_DEL_SITIO`, con `saltarAlContenido`), `lib/paleta.ts` (`BASE_DE_AXS`,
  `PALETA_DE_AXS`), `lib/fuentes.ts` (`FUENTES_DE_AXS`), `lib/cms.ts` (`opcionesDelCms`), `lib/alta/direccion.ts`
  (reexporta `direccionDelAlta`), `lib/alta/opciones.ts` (`leerLasOpcionesDelAlta`), `lib/alta/precios.ts`
  (`leerLosPrecios`), `lib/alta/formato.ts` (`enPesos`), `proxy.ts` (`matcher: "/alta/:path*"`), `next.config.ts`
  (`images.unoptimized`, `experimental.globalNotFound`), `tests/textos.test.ts`, `tests/paleta.test.ts`,
  `tests/marco.test.tsx`, `vitest.config.ts` (`node`; `happy-dom` por archivo), `PRODUCT.md`.
- `sites/perfumerias/decants/`: `lib/{sitio,metadatos,textosDelSitio,vistaPrevia,vistaEnVivo,cookiesDeLaVistaPrevia,registro}.ts`,
  `app/{robots,sitemap}.ts`, los grupos `(sitio)` y `(vista-previa)`, `proxy.ts`, `Dockerfile`, y sus tests
  (`sinTextosEscritos`, `sinColoresEscritos`, `metadatos`, `vistaPrevia`, `vistaEnVivo`, `noEncontrado`, `dockerfile`).
- `sites/genericos/lib/muestrario.ts`: `/muestrario` pide `MUESTRARIO=1`, el host sin slug, `tipo` y `variante`, y
  `molde=perfumes` para Acosta (líneas 22 a 25); `sites/genericos/pruebas/fotos.mjs` (los degradés de respaldo).
- `sites/influencers/sabrina/pruebas/capturas/{capturar,pesoDeLaPagina}.mjs` y su `playwright-core` 1.59.1 fuera de las
  dependencias.

**Lo que el 6 deja para el 7** (su README, «Diferido → Para el proyecto 7»), con su tarea: las páginas salvo `/alta/**` y
el 404 (8 a 12), la navegación y los enlaces del pie (7), `robots.txt` y `sitemap.xml` (12), `/legales/arrepentimiento`
(12b), el layout `(vidriera)` (7) y el `(vista-previa)` (13).

## Restricciones globales

- **Ninguna dependencia nueva.** Las mediciones usan el `playwright-core` de fuera de las dependencias (D24).
- **Ningún precio escrito:** todo monto sale de `obtenerPrecios()`. Un test lo busca (tarea 7).
- **Ningún texto, color ni fuente escritos** en un componente de `sites/axs` ni en una exclusiva: textos del CMS, colores
  de la paleta, fuentes por `--fuente-titulos` y `--fuente-texto`. Lo único que la vidriera escribe vive en `lib/textos.ts`
  del 6 (que ya tiene «Saltar al contenido»): las etiquetas de su navegación y los textos del arrepentimiento (D48).
- **Ninguna dirección del alta escrita** en la vidriera: toda sale de `direccionDelAlta`.
- **Nada de terceros:** ningún script, fuente, píxel ni iframe de otro origen (D13).
- **No tocar `/alta`** ni lo que el 6 puso para el alta. Lo del 6 que este plan sí modifica, y solo así: `proxy.ts` (suma
  la vista previa sin cambiar la rama de `/alta`, tarea 13), `next.config.ts` (las imágenes, tarea 7), `lib/paleta.ts` (pasa
  a reexportar `axsDia`, tarea 7), `lib/textos.ts` (suma textos, tareas 7 y 12b) y, solo si la maqueta aprobada lo cambia,
  `lib/fuentes.ts` (D58).
- **Copy:** sin raya (em-dash) en ningún texto visible ni de partida; voseo; nombres de Formosa; sin verbos de relleno;
  números orgánicos.
- **Ninguna sección pinta su fondo con el acento** (D38): el acento va en el botón, los enlaces, el subrayado del precio y
  el foco.
- **Migraciones** (D39 del 4b): un valor nuevo de un enumerado se agrega en una migración y se usa en otra; todo `down()`
  que quita valores sigue el patrón de D55 del 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`, sin borrar filas); todo
  `down()` que borra una tabla lanza, con su mensaje en castellano, si alguna tiene filas que no puso la migración (D55 del
  6, D52 del 5, D43), con el test «revertir con una fila real se niega sin cambiar nada»; toda
  migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`, y se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados (`dbName` corto donde un nombre pase de 63 caracteres).
- **Migraciones y el rediseño:** las de este plan se crean con la fecha del reloj y no se renombran; las del rediseño se
  fechan al juntar después de la última del árbol junto (D59, b).
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms` ni `axs_cms_baseline`. Puertos: 3101 el CMS, 3102
  genéricos, 3105 decants, 3106 la vidriera.
- **Lo compartido no cambia para los sitios de hoy:** el contenido publicado de Sabrina, Acosta, Rocío Villalba y decants
  es igual antes y después de cada tarea de la fase 1.
- **Fotos:** lo que se le muestra a Fabricio (capturas, vista previa) lleva fotos reales; los degradés de
  `sites/genericos/pruebas/fotos.mjs` son solo para tests y para arrancar (D58).
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra; los que editan crean sus datos.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/`. Se commitea por
  ruta: `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`. No se lee ningún `.env`.

## Foco de revisión

1. **Precios raros:** el endpoint responde 500, una forma que Zod rechaza, `descuentoAnual` en 0, `cuotasDelPagoInicial`
   en 1, `proximaLista` con fecha de hoy. Se espera: ningún monto inventado, ninguna línea de «0 % menos», «de contado» en
   lugar de «en hasta 1 cuotas», y la fecha bien. Tarea 9.
2. **Una fecha que se corre:** `vigenteDesde: "2027-04-01"` con el servidor en UTC se dibuja «1 de abril de 2027», no «31
   de marzo». Tarea 9.
3. **Rutas que no existen:** `/rubros/perfumes` (la clave interna), `/rubros/Perfumerias`, `/rubros/%2e%2e`,
   `/legales/otro`, `/legales/terminos` (las condiciones son del alta), y `/a-medida` con su sección oculta: 404 con la página de siempre, sin error del servidor. Tareas 10,
   11 y 12.
4. **Secciones ocultas:** con `axsAMedida` oculta, el menú no la nombra, el inicio no la dibuja, la página da 404 y el plan
   a medida de `/planes` sigue llevando al alta. Con un rubro quitado, su resumen no está y su página da 404. Tareas 7 y 10.
5. **El armado de otro sitio:** el endpoint de Sabrina, Acosta y decants no lee el global de parámetros y entrega
   exactamente lo de antes; tampoco la vista previa del alta del 6. Tarea 4.
6. **Arrepentirse con el CMS caído:** el endpoint de contenido responde 500, `noDisponible`, o el sitio no tiene el
   documento `arrepentimiento`. Se espera: `/legales/arrepentimiento` dibuja el formulario igual, con sus textos del
   código, y lo manda; sin red, el error de red. Tarea 12b.
7. **Tres iguales en el inicio por secciones de otra página:** el orden `axsRubros`, `faq`, `axsPanel`, `contacto`,
   `axsAMedida` pasa la regla 5 del documento pero dibuja tres «imagen y texto» seguidas. Se espera: no se publica, con el
   mensaje de las familias del inicio. Tarea 5.
8. **Ningún rubro abierto o el alta sola cerrada:** `obtenerOpcionesDelAlta` da `rubros: []` o `altaSolaAbierta: false`.
   Se espera: los rubros se muestran sin su botón ni su página, «Rubros» sale del menú, y los botones del genérico dicen
   el texto del alta cerrada. Si las opciones no llegan, todo como abierto. Tareas 7, 8 y 10.
9. **Un `/alta/x` enmarcado por el proxy de la vista previa:** con la vista previa sumada al `proxy.ts` del 6, `/alta/x`
   sigue con la política de `politicaDeContenidoDelAlta` (`frame-ancestors 'none'`). Tarea 13.
10. **Una imagen para compartir rota:** `seo.imagen` con dirección relativa o sin tamaño. Se espera: no sale en
    `og:image`; si sale, es `https://` absoluta del CMS con ancho y alto. Tarea 7.
11. **Una copia de prueba indexada:** `URL_DEL_SITIO_DE_AXS` está puesta en desarrollo y en la copia de prueba. Se espera:
    sin `INDEXAR_SITIO_DE_AXS=1`, `robots` no deja indexar nada, el `sitemap` está vacío y cada página dice `noindex`.
    Tareas 7 y 12.
12. **Un sitio pausado indexado:** con el sitio `noDisponible`, cada página devuelve `noindex` en su propio
    `generateMetadata`, no solo el layout. Tareas 7 a 12.
13. **Arrepentirse sin JavaScript:** con JavaScript apagado, el formulario se manda igual al CMS y la persona recibe su
    página con el mensaje; nada la manda al panel. Tarea 12b.

## Decisiones del plan

- **DP1. Carpetas:** `packages/cms-client/src/catalogo/axs/` (`claves.ts`, `esquemas.ts`, `molde.ts`, `plantilla.ts`);
  `packages/secciones/src/paletas/axs.ts`; `apps/cms/src/secciones/bloques/axs/` (un archivo por exclusiva y `comunes.ts`
  con el grupo `seo` y el ejemplo); `apps/cms/src/secciones/reglas/axs.ts`; `apps/cms/src/seed/sitioDeAxs.ts`;
  `sites/axs/app/(vidriera)/`, `sites/axs/components/vidriera/`, `sites/axs/lib/`, `sites/axs/pruebas/`.
- **DP2. Tipos y variantes:** `TIPOS_DE_AXS = ["axsPortada", "axsRubros", "axsPanel", "axsPlanes", "axsAMedida", "axsLujo",
  "axsCierre", "axsLegales"]`; variantes y familias de la sección 8 del diseño (`muestrario` portada, `filas`
  imagenYTexto, `celulares` imagenYTexto, `dosPlanes` ofertas, `encargo` imagenYTexto, `grabacion` video, `llamado` frase,
  `documento` documento). `Familia` suma `"documento"`.
- **DP3. Etiquetas del panel:** «Portada», «Rubros», «El panel», «Planes», «A medida», «Lujo», «Cierre», «Legales».
- **DP4. Paletas:** claves `axsDia` y `axsNoche`, etiquetas «Día» y «Noche». `axsDia` es `BASE_DE_AXS` del 6, entera
  (`sites/axs/lib/paleta.ts:10-35`, D56); `axsNoche`, los de partida de la sección 5 del diseño, hasta que la maqueta los
  fije (D58).
- **DP5. Marcas permitidas por campo:** `axsRubros.rubros.textoDeLugares`: `{lugares}`; `axsPlanes.textos.ahorroAnual`:
  `{porcentaje}`; `conPagoInicial`: `{monto}`, `{cuotas}`; `pagoInicialDeContado`: `{monto}`; `cambioDePrecios`: `{fecha}`;
  `axsLujo.textoDelPrecio`: `{monto}`. Viven en `MARCAS_DE_AXS` de `catalogo/axs/claves.ts` (sin Zod, también las lee el
  panel).
- **DP6. El sitio:** `SLUG_DEL_SITIO = "sitio-de-axs"` en `sites/axs/lib/sitio.ts`; `RUTAS` en `lib/paginas.ts`;
  `VAN_AL_INICIO` en `packages/cms-client/src/catalogo/axs/claves.ts` (D40); `RUTA_DE_RUBRO` en `lib/rubros.ts`;
  `RUTA_DE_DOCUMENTO` (solo `privacidad`) en `lib/legales.ts`; el arrepentimiento usa `RUTA_DEL_ARREPENTIMIENTO` del 5.
- **DP7. Revalidación:** cada página de `(vidriera)` exporta `revalidate = 60`; los precios se leen con `leerLosPrecios`
  (300 s en la memoria del servidor) y las opciones del alta con `leerLasOpcionesDelAlta` (60 s), las dos del 6 en
  `sites/axs/lib/alta/` (D56).
- **DP8. Comandos:** `pnpm --filter @axs/sitio-axs test`, `pnpm --filter @axs/cms test -- <ruta>`, `pnpm --filter
  @axs/cms-client test`, `pnpm --filter @axs/secciones test`, `pnpm test`, `pnpm typecheck`, `pnpm lint`.
- **DP9. La dirección del sitio:** `direccionDelSitio(): URL | null` en `sites/axs/lib/sitio.ts` lee `URL_DEL_SITIO_DE_AXS`
  (la de los proyectos 5 y 6; `https://`, sin camino; otra forma da `null` con un aviso en el registro). Es la única fuente
  de `metadataBase`, canónicas y del `sitemap` (D44). `sePuedeIndexar(): boolean` lee además `INDEXAR_SITIO_DE_AXS`
  (`"1"` solo en producción; apagada por omisión) y vale solo con las dos: decide `robots`, el `sitemap` y el `robots` de
  los metadatos de cada página (D50).

---

## Fase 1: el CMS

### Task 2: Claves, paletas y molde `axs`

**Juicio:** integración, de riesgo alto (migración de enumerados).

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/claves.ts`, `molde.ts`
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`Familia`, `CLAVES_DE_PALETA` y `ETIQUETAS_DE_PALETA`,
  `CLAVES_DE_MOLDE`, al final de cada lista: es el orden de los enumerados de la base), `moldes.ts` (`MOLDES.axs`)
- Create: `packages/secciones/src/paletas/axs.ts`; Modify: `paletas/index.ts`
- Create: migración `<fecha>_molde_axs_valores` (los valores nuevos de los enumerados de molde y de paleta), con la fecha
  del reloj (D59, b), y sus dos tests `apps/cms/tests/integracion/migracion-molde-axs-valores.test.ts` (con la tanda) y
  `migracion-molde-axs-valores-sin-la-tanda.test.ts` (sin ella), como la colección de altas (D64)
- Modify (la tanda, D62 y D64): `apps/cms/src/lib/tandaDeMigraciones.ts` (la negativa nueva, primera en `NEGATIVAS`),
  `apps/cms/tests/integracion/migracion-tanda-de-los-moldes.test.ts` (la lista de la línea 71 y su título suman la nueva) y
  el test de la que deja de ser la última (`migracion-rediseno-contador.test.ts`, «la última registrada»)
- Modify (no compilan o fallan sin `axs`, D64): `apps/cms/src/collections/Sitios.ts` (`ETIQUETAS_DE_MOLDE`, línea 50),
  `packages/cms-client/src/catalogo/index.ts` (exporta `MOLDE_AXS`), y `catalogo/claves.ts` reexporta lo de
  `axs/claves.ts` para `@axs/cms-client/claves` (como reexporta `TIPOS_DE_DECANTS`: el sitio y el panel leen
  `MARCAS_DE_AXS` sin Zod)
- Test: `packages/cms-client/tests/catalogo.test.ts` (sus listas exactas de tipos, paletas y moldes, líneas 155, 369, 561,
  563 y 862), `packages/secciones/tests/paletas.test.ts`

**Interfaces:**
- Produces: `TIPOS_DE_AXS`, `VARIANTES_DE_AXS`, `FAMILIAS_DE_AXS`, `ETIQUETAS_DE_AXS`, `MARCAS_DE_AXS` (DP2, DP3, DP5), todavía
  fuera de `TIPOS_DE_SECCION`; `MOLDE_AXS` con solo sus cinco tipos de catálogo (`proposito`, `comoTrabajo`, `testimonios`,
  `faq`, `contacto`), sin obligatorias y con `minimoDeVisibles: 3`; `BASE_AXS_DIA` (los 24 valores de `BASE_DE_AXS` de
  `sites/axs/lib/paleta.ts:10-35`, movidos al paquete, D56) y `PALETA_AXS_DIA = armarPaletaDelCatalogo(BASE_AXS_DIA)`;
  `BASE_AXS_NOCHE` y `PALETA_AXS_NOCHE` (`PaletaDelCatalogo`). Sin formato de pesos: la vidriera usa `enPesos` del 6
  (D56).

- [x] **Step 1: Tests, en rojo:** `armarMolde acepta el molde axs`; `el molde axs es a medida y no está entre los
  genéricos`; en `paletas.test.ts`, `axsNoche` entra en la lista de oscuras y `axsDia` en la de claras de «cada molde
  ofrece al menos una paleta oscura» (líneas 259 a 268, que ya recorren todo molde con el criterio de D86); no se escribe
  otro test de la paleta oscura ni del AA, que cubren los bucles de las líneas 236 a 252 y 450 a 470 y se ven fallar porque
  `MOLDES.axs` lista paletas sin valores hasta el paso 3 (D64); `axsDia tiene los mismos valores que BASE_DE_AXS del alta, uno por uno`; `las
  marcas de MARCAS_DE_AXS son de la lista de DP5`; `la migración sube, baja y vuelve a subir` y `revertirla con un sitio
  que usa axs, axsDia o axsNoche se niega sin cambiar nada` (D43).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Las exclusivas entran en `TIPOS_DE_SECCION` (después de las de decants, antes del lujo)
  recién con su bloque, en las tareas 3 y 4, que también las suman al molde. `lib/paleta.ts` del 6 pasa a reexportar
  `BASE_AXS_DIA` y `PALETA_AXS_DIA` en la tarea 7, con `tests/paleta.test.ts` sin cambios. Si el rediseño (PR #11) no está
  juntado, la migración nace igual con la fecha del reloj (D59, b).
- [x] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [x] **Step 5: Validar rompiendo:** quitar `axsNoche` del molde (falla la regla de la paleta oscura); bajar el texto de
  `axsDia` a `#6B6F78` (falla el contraste).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(catalogo): claves, paletas y molde del sitio de Axs`

---

### Task 3: Portada, panel, a medida, lujo y cierre (esquemas, bloques y mapeadores)

**Juicio:** integración, de riesgo alto (migración con tablas nuevas).

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/esquemas.ts` (`EjemploSchema` y los cinco esquemas)
- Modify: `packages/cms-client/src/contrato.ts` (`SeccionSchema`), `catalogo/claves.ts` (los cinco tipos entran en
  `TIPOS_DE_SECCION`, `VARIANTES` y `FAMILIAS`), `catalogo/axs/molde.ts` (suma los cinco, `axsPortada` obligatoria y al
  principio)
- Create: `apps/cms/src/secciones/bloques/axs/{comunes,portada,panel,aMedida,lujo,cierre}.ts`
- Modify: `apps/cms/src/secciones/bloques/index.ts` (`BLOQUE_POR_TIPO`, `MAPEADORES`)
- Create: migración `<fecha>_bloques_de_axs_1` (generada con `payload migrate:create`; su `down()` se niega con filas, D43),
  con sus dos tests `migracion-bloques-de-axs-1.test.ts` y `migracion-bloques-de-axs-1-sin-la-tanda.test.ts` (D64)
- Modify (la tanda, D64): `apps/cms/src/lib/tandaDeMigraciones.ts`, `migracion-tanda-de-los-moldes.test.ts` y el test de
  `molde_axs_valores`, que deja de ser la última; `packages/cms-client/src/catalogo/index.ts` (exporta `axs/esquemas`)
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `packages/cms-client/tests/contrato.test.ts`,
  `packages/cms-client/tests/catalogo.test.ts`

**Interfaces:**
- Consumes: las claves de la tarea 2.
- Produces: `SeccionDeAxsPortada` (con `imagen`, `imagenCelular`, `leyenda`, `leyendaCelular` y `textoDelBotonSinAlta`,
  D36, D37 y D63), `SeccionDeAxsPanel`, `SeccionDeAxsAMedida`, `SeccionDeAxsLujo` (con `textoDelBoton`, `detalleDelVideo`
  y `captura` opcional, D63), `SeccionDeAxsCierre`, `Ejemplo` (tipos del contrato con los campos de las
  secciones 8 y 14 del diseño); en el CMS, `campoSeo` y `campoEjemplos` de `bloques/axs/comunes.ts`.

- [x] **Step 1: Tests, en rojo:** `cada bloque guarda y se lee por REST y por la API local`; `los topes de la sección 8 se
  rechazan con el mensaje de Payload en castellano`; `el destino del enlace secundario de la portada solo acepta planes o
  aMedida`; `la portada no se publica sin imagenCelular ni sin sus dos leyendas` (D63); `un enlace de ejemplo sin https se rechaza` (regla 8); `el video
  del lujo es de la biblioteca de videos del mismo cliente`; `el mapeador arma cada sección como su esquema y una foto de
  otro cliente sale ausente`, también en `captura.imagen` del lujo (D64); `con axsLujo oculta y sin video ni póster, el
  sitio se publica; visible y sin video, no`, y lo mismo con `axsAMedida.imagen` y `axsPanel.capturas[].imagen` (B5,
  D64); `la migración sube, baja y vuelve a subir`; `revertirla con una fila real en una tabla de
  axs se niega sin cambiar nada` (D43).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Los bloques siguen el patrón de `bloques/decants/` (el más nuevo) y `bloques/sabrina/`.
  `video` y `poster` de `axsLujo`, `axsAMedida.imagen` y `axsPanel.capturas[].imagen` son obligatorios solo si la sección
  se ve, con el patrón de `campoFotoDeCatalogo` (`bloques/comunes.ts:246-259`, `SOLO_SI_LA_SECCION_SE_VE`); las fotos de
  `axsPortada`, que no se puede ocultar, son obligatorias siempre (D64).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** aceptar `http://` en el enlace de un ejemplo; mapear el video sin mirar su cliente;
  dejar que el `down()` borre las tablas con filas.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): portada, panel, a medida, lujo y cierre del sitio de Axs`

---

### Task 4: Planes, rubros y legales, y los lugares en el armado

**Juicio:** integración, de riesgo alto (toca el armado de todo sitio).

**Files:**
- Modify: `packages/cms-client/src/catalogo/axs/esquemas.ts` (los tres esquemas), `contrato.ts`, `catalogo/claves.ts` (los
  tres tipos), `catalogo/axs/claves.ts` (`VAN_AL_INICIO`, D40), `catalogo/axs/molde.ts` (queda como la sección 7 del
  diseño: los trece tipos, sus cuatro obligatorias y `minimoDeVisibles: 6`)
- Create: `apps/cms/src/secciones/bloques/axs/{planes,rubros,legales}.ts`; Modify: `bloques/index.ts`
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`ContextoDeArmado.lugaresPorMolde`),
  `contrato/contenidoPublicado.ts` (líneas 64 a 66), y `armarVistaPrevia` en `secciones/vistaPrevia/leerBorrador.ts` (línea
  276, el contexto en las 292 a 300), que sirve a la pestaña, a la vista al costado y a la vista previa del alta (D57)
- Create: `apps/cms/src/secciones/lugaresDelArmado.ts`
- Create: migración `<fecha>_bloques_de_axs_2` (su `down()` se niega con filas, D43), con sus dos tests
  `migracion-bloques-de-axs-2.test.ts` y `migracion-bloques-de-axs-2-sin-la-tanda.test.ts` (D64)
- Modify (la tanda, D64): `apps/cms/src/lib/tandaDeMigraciones.ts`, `migracion-tanda-de-los-moldes.test.ts` y el test de
  `bloques_de_axs_1`, que deja de ser la última; `catalogo/claves.ts` reexporta `VAN_AL_INICIO` para
  `@axs/cms-client/claves`; `packages/cms-client/tests/catalogo.test.ts`
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `apps/cms/tests/integracion/lugares-en-el-armado.test.ts`,
  `apps/cms/tests/integracion/contenido-publicado-filtra.test.ts` (los sitios de hoy, antes y después)

**Interfaces:**
- Consumes: `lugaresDeMolde(payload, molde, req?)`.
- Produces: `SeccionDeAxsPlanes`, `SeccionDeAxsRubros` (con `textoDeLasPaletas`, y cada rubro con `lugares: number` y
  `muestras` en lugar de `imagen`, D63), `SeccionDeAxsLegales` (dos
  documentos, `privacidad` y `arrepentimiento`); `VAN_AL_INICIO: readonly TipoDeSeccion[]` (`axsPortada`, `proposito`,
  `comoTrabajo`, `axsRubros`, `axsPanel`, `axsPlanes`, `axsAMedida`, `testimonios`, `axsCierre`);
  `lugaresParaLasSecciones(payload: Payload, bloques: readonly { blockType: string }[], req?: PayloadRequest):
  Promise<Readonly<Record<ClaveMoldeGenerico, number>> | undefined>` (indefinido si ninguna sección es `axsRubros`).

- [x] **Step 1: Tests, en rojo:**
  - `planes tiene exactamente dos, uno por clave`, `rubros acepta solo claves de CLAVES_DE_MOLDE_GENERICO`, `una muestra con una paleta de
    otro molde o repetida se rechaza` y `un rubro sin muestras o con más de cuatro se rechaza` (D63), `una foto de otro cliente sale ausente en
    rubros.muestras.imagen y en rubros.muestras.imagenCelular` (D64), `legales tiene
    los dos documentos` (topes de Payload); `el molde axs queda igual a la tabla de la sección 7 del diseño`; `un apartado
    legal pasa de 3000 y se rechaza`.
  - `el contenido publicado del sitio de Axs trae en cada rubro los lugares del parámetro` y `después de cambiar el
    parámetro a 7, trae 7` (en lo publicado, en la pestaña de la vista previa y en la vista al costado).
  - `un sitio sin axsRubros no lee el global de parámetros` (espía en `payload.findGlobal` con el slug `parametros`, en
    Sabrina, Acosta, decants y la vista previa de un alta).
  - `el contenido publicado de Sabrina, Acosta, Rocío Villalba y decants es igual antes y después` (el JSON entero).
  - `el mapeador de rubros sin lugares lanza`.
  - `la migración sube, baja y vuelve a subir`; `revertirla con una fila real se niega sin cambiar nada` (D43).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** `lugaresParaLasSecciones` mira las secciones visibles, como `productosParaLasSecciones`; las
  dos entradas del armado lo pasan en el contexto.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** leer el global siempre (falla el espía); poner `lugares` fijo en 5 (falla el de 7);
  omitir el dato en `armarVistaPrevia`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): planes, rubros y legales del sitio de Axs, con los lugares del parámetro`

---

### Task 5: Reglas del sitio de Axs

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/secciones/reglas/axs.ts`
- Modify: `apps/cms/src/secciones/reglas/cadaGuardado.ts` (`incumplimientosDeCadaGuardado`, línea 238, y los nombres de
  regla de `ReglaDeCadaGuardado` y `REGLAS_DE_PUBLICACION`) y `reglas/publicacion.ts` (`incumplimientosDePublicacion`, línea
  474; exporta `reglaDeLaMismaFamilia`); `apps/cms/src/altas/dominio/primerosPasos.ts` (`PASO_DE_LA_REGLA`, línea 37, un
  `Record` completo que no compila sin las reglas nuevas: van al paso «Secciones», D64); los hooks de `reglas/hooks.ts` (`reglasDeCadaGuardado` y `reglasDePublicacion`) no
  cambian
- Test: `apps/cms/tests/unitarios/secciones/reglas-de-axs.test.ts`, `apps/cms/tests/integracion/publicar-sitio-de-axs.test.ts`

**Interfaces:**
- Consumes: `MARCAS_DE_AXS`, `VAN_AL_INICIO` (tareas 2 y 4); `reglaDeLaMismaFamilia` (`publicacion.ts:170`), reusada
  sobre la subsecuencia del inicio, no copiada. Hoy no se exporta: esta tarea la exporta de `publicacion.ts` sin cambiar
  su cuerpo (D53).
- Produces: `reglasDeAxsAlGuardar(datos): Incumplimiento[]`, `reglasDeAxsAlPublicar(visibles): Incumplimiento[]`, con
  los mensajes de la sección 13 del diseño, palabra por palabra.

- [x] **Step 1: Tests, en rojo:** uno por fila de la sección 13: `una marca de otro campo se rechaza` (`{monto}` en
  `textoDeLugares`: `La marca {monto} no existe en este texto. Se puede usar {lugares}.`); `una marca inventada se
  rechaza`; `un texto sin marcas pasa`; `un rubro repetido`, `un plan repetido`, `un documento repetido`; al publicar,
  `faltan planes`, `faltan documentos legales`, `un ejemplo inventado sin aclaración`, `uno real sin aclaración pasa`;
  `el orden axsRubros, faq, axsPanel, contacto, axsAMedida no se publica: En el inicio no pueden ir más de dos secciones
  seguidas con el mismo diseño: «Rubros», «El panel» y «A medida».` (Foco 7, D40) y `con proposito entre axsPanel y
  axsAMedida, se publica`; `las reglas no miran secciones de otro molde` (un sitio de Sabrina con un texto que dice
  `{monto}` publica igual). Por la API: `PATCH` con una marca inválida da 400 con el mensaje; la vista al costado lo avisa.
- [ ] **Step 2: Correrlos y verlos fallar.**
  - Sin tachar (tarea 16): en la tarea 5 el rojo de integración no se vio antes del código; se compensó rompiendo a mano las reglas (informe de la tarea 5).
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** aceptar cualquier `{palabra}`; exigir aclaración también a un ejemplo real; correr la
  regla de las familias sobre todas las visibles en lugar de las del inicio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): reglas del sitio de Axs`

---

### Task 6: Plantilla y carga inicial del cliente `sitio-de-axs`

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/plantilla.ts` (los textos de partida y los legales con `reemplazar(...)`);
  Modify: `packages/cms-client/src/catalogo/plantillas.ts` (`PLANTILLAS.axs`, D47), `packages/cms-client/src/catalogo/index.ts`
  (exporta `PLANTILLA_AXS`) y `packages/cms-client/tests/plantilla.test.ts` (línea 89, la lista de plantillas, D64)
- Create: `apps/cms/src/seed/sitioDeAxs.ts`; Modify: `apps/cms/src/seed/index.ts`
- Test: `apps/cms/tests/integracion/carga-del-sitio-de-axs.test.ts` (con JPEG de prueba escritos en una carpeta de
  `mktemp -d`, nunca la salida del script)

**Interfaces:**
- Consumes: `asegurarCliente(payload, { slug: "sitio-de-axs", nombre: "Axs", lugaresAdicionales: 0 }, { plan: "aMedida",
  motivo: "Sitio propio de Axs" })` de `apps/cms/src/seed/muestra.ts:69` (crea el cliente y le da la cortesía, D57); las
  fotos de prueba de `sites/genericos/pruebas/fotos.mjs` como respaldo, solo para los tests y para arrancar (D58).
- Produces: `cargarSitioDeAxs(payload, opciones: { capturas?: string }): Promise<void>`, idempotente; pone `generacion`
  en el sitio, como `decants.ts:469` (sin ella, la regla del texto de ejemplo no pide nada). Los ejemplos de partida son
  los de la sección 14 del diseño: Rocío Villalba, Perfumería Acosta, decants con su aclaración y Sabrina, real (D63).
  `axsLujo` nace oculta, con `enlaceALaDemo` en `https://decants.example` (D63), el video y la captura vacíos y el póster
  de respaldo: su `video` y su `poster` son obligatorios solo si la sección se ve (tarea 3, B5, D64).
- Produces: `CAPTURAS_DEL_SITIO_DE_AXS`, exportada de `apps/cms/src/seed/sitioDeAxs.ts`: los nombres que la carga busca en
  la carpeta de `capturas` y que escribe el script de la tarea 8, cada uno con el campo que llena y quién lo produce (D64).
  `<clave>` es la clave de `CLAVES_DE_MOLDE_GENERICO` (`marcaPersonal`, `perfumes`), nunca la ruta del rubro; `<paleta>` es
  una `ClavePaleta` del molde de ese rubro (`lapacho`, `azahar`).

  | Nombre | Campo | Quién lo produce |
  |---|---|---|
  | `portada-abanico.png`, `portada-celular.png` | `axsPortada.imagen`, `imagenCelular` | el script de la tarea 8 |
  | `<clave>-<paleta>-1440.jpg`, `<clave>-<paleta>-390.jpg` | `rubros.muestras[].imagen`, `imagenCelular`, una por paleta de la sección 14 del diseño; la primera a 1440 es también la imagen del ejemplo del rubro | el script de la tarea 8 |
  | `decants-catalogo.jpg`, `decants-portada.jpg` | el ejemplo de decants; `axsAMedida.imagen` | el script de la tarea 8, de decants (3105) |
  | `sabrina-390.jpg` | el ejemplo de Sabrina | el script de la tarea 8, con la dirección de Sabrina que se le pase |
  | `panel-1.jpg` a `panel-3.jpg` | `axsPanel.capturas[].imagen` | a mano en la tarea 8 (paso 4): recortes de capturas del panel a 1440 |

  El video, el póster y la captura del lujo no están en la carpeta: se suben desde el panel en la tarea 11. Lo que falta en
  la carpeta, o todo sin `capturas`, usa la foto de respaldo de la carga.

- [x] **Step 1: Escribir la plantilla** con los textos de partida (diseño, secciones 8.1 y 25), con las reglas del copy y
  sin raya. Donde la maqueta aprobada tiene un texto para un campo, el de partida es el suyo (`index.html` de la versión de
  D63): el encargo, el plazo, las preguntas frecuentes, la frase del propósito, los puntos de los planes y del a medida, el
  lujo y los cierres (D63, dudas 3 a 6). Los dos documentos legales con `reemplazar(...)`.
- [x] **Step 2: Tests, en rojo:** `la carga crea el cliente sitio-de-axs con nombre Axs, su cortesía y su sitio con el
  molde axs y su generacion`; `repetirla no duplica nada`; `el sitio nace con las visibles y ocultas de la sección 7, en
  ese orden`; `publicarlo se rechaza por los textos legales de ejemplo` y `al reemplazarlos, se publica`; `con capturas,
  quedan en la biblioteca del cliente con su texto alternativo`; `sin capturas, usa las fotos de prueba de la aplicación
  genérica y el sitio se lee igual` (D47); `ningún texto de partida tiene raya`; `con la cortesía a medida, se publica sin
  el pago del diseño` (`reglas/contexto.ts:112-134`, D57); `el ejemplo de decants es inventado y lleva su aclaración, y
  el de Sabrina es real y sin aclaración` (D54, D63); `cada rubro carga una muestra por paleta de la sección 14, la
  primera la de la maqueta` (D63); `cada nombre de CAPTURAS_DEL_SITIO_DE_AXS que está en la carpeta queda en su campo, y uno
  que falta usa el respaldo` y `axsLujo nace oculta, sin video y con el póster de respaldo, y el sitio se publica` (D64).
- [ ] **Step 3: Correrlos y verlos fallar.**
  - Sin tachar (tarea 16): la tarea 6 no vio el rojo antes del código; se compensó con 15 reglas rotas a mano (D83, informe de la tarea 6).
- [x] **Step 4: Implementar** con el patrón de `seed/decants.ts` y de `seed/muestra.ts`, y sumarla al final de `main()` en
  `seed/index.ts`.
- [x] **Step 5: Verde, suite completa, `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): carga inicial del sitio de Axs`

---

## Fase 2: el sitio

### Task 6b: Maqueta aprobada por Fabricio

**Juicio:** diseño (sin código de producto). Bloquea las tareas 7 a 13 hasta que la aprobación esté anotada (D58).

**Files:**
- Modify: `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/decisiones.md` (una D con la aprobación: la fecha, las
  palabras de Fabricio, la versión aprobada y lo que cambia), `diseño.md` (las secciones 5, 8 y 14 si la maqueta las cambia)
  y `tareas.md` (las tareas 7 a 14, si la maqueta cambia lo que construyen)
- Fuera de git, de otra persona: la maqueta en `.superpowers/sdd/rediseno/maquetas/axs/`. Esta tarea no la edita.

**Interfaces:**
- Consumes: la maqueta de la vidriera (inicio a 1440 y 390, y una página interior), hecha con las skills `impeccable` y
  `modern-web-guidance`, con fuentes que no sean las típicas de IA y fotos reales; la sección 5 del diseño como propuesta
  de partida.
- Produces: la D de aprobación, que las tareas 7 a 14 citan; los valores de `axsDia`, `axsNoche` y la tipografía, si la
  maqueta los cambia, para la tarea 7.

- [x] **Step 1: Leer la maqueta** cuando su autor la entregue, y anotar en una lista corta lo que difiere de la sección 5
  del diseño (paleta, tipografía, composición del inicio, tratamiento de las capturas, movimiento).
- [x] **Step 2: Comprobar las reglas** sobre la maqueta: anti-IA (sin raya, un solo acento, ninguna sección pintada con el
  acento, D38, salvo excepción escrita), ninguna fuente prohibida ni Archivo (D59), fotos reales y ningún degradé de
  `fotos.mjs` (D58), y que toda combinación del panel se vea bien en las dos paletas.
- [x] **Step 3: Pedirle a Fabricio la aprobación** con la maqueta abierta. Si pide cambios, vuelven a su autor y se repite
  el paso 1.
- [x] **Step 4: Anotar** la D de aprobación y corregir en el lugar el diseño y las tareas que la maqueta cambie. Si cambia
  la paleta o la tipografía, la tarea 7 suma esos archivos (con el test de `PALETA_DE_AXS` o el de las fuentes cambiado a
  propósito) y la D lo dice, porque cambia también el alta.
- [x] **Step 5: Commit** de los documentos. `docs(sitio-de-axs): maqueta aprobada`

Hecha el 2026-12-29: aprobada por Fabricio («si, aprobala así y seguí con el proyecto 7»), D63. La paleta y la tipografía
no cambian; cambian las secciones 5, 8.1, 8.2, 8.3, 8.6 y 14 del diseño y las tareas 3, 4, 6, 7, 8, 10, 11 y 14.

---

### Task 1: Fijar los botones al alta

**Juicio:** mecánico.

**Files:**
- Create: `sites/axs/tests/botonesAlAlta.test.ts`
- Create: `sites/axs/lib/paginas.ts` (solo `PEDIDOS_DE_LA_VIDRIERA`; la tarea 7 suma el resto)
- Modify (solo si algo cambió desde `5dc332c`): `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/decisiones.md`, desde D65
  (la siguiente libre, D64)

**Interfaces:**
- Consumes: `direccionDelAlta(parametros): string` de `@axs/cms-client/claves`, por `sites/axs/lib/alta/direccion.ts` (que
  la reexporta), y `leerParametrosDelAlta(consulta: URLSearchParams, rubrosAbiertos: readonly ClaveMoldeGenerico[]): {
  parametros; habiaInvalidos }` (`packages/cms-client/src/alta/claves.ts:184` y `224`, D56).
- Produces: `PEDIDOS_DE_LA_VIDRIERA` en `sites/axs/lib/paginas.ts`: los pedidos que usa la vidriera, como un registro para
  que cada botón tome el suyo sin buscar: `{ generico: { plan: "generico" }, porRubro: Record<ClaveMoldeGenerico, { plan:
  "generico"; rubro }>, aMedida: { plan: "aMedida" } }` (D64).

- [x] **Step 1: Comprobar que la base sigue como la dejó D56:** `git diff --stat 5dc332c -- sites/axs
  packages/cms-client/src/alta packages/cms-client/src/cobros`. Si algo cambió, anotarlo desde D65; si falta el grupo
  `(marco)`, `/alta` o `proxy.ts`, detenerse e informarlo.
- [x] **Step 2: Tests, en rojo:** `cada pedido de la vidriera vuelve igual con leerParametrosDelAlta` (compara
  `.parametros` con el pedido y exige `habiaInvalidos === false`, con todos los rubros abiertos); sobre
  `PEDIDOS_DE_LA_VIDRIERA`, no sobre `direccionDelAlta` del 6, que ya está probada (D64): `direccionDelAlta de
  PEDIDOS_DE_LA_VIDRIERA.generico es /alta?plan=generico`; `la de porRubro.perfumes es /alta?plan=generico&rubro=perfumes`;
  `la de aMedida es /alta?plan=aMedida, sin rubro`; `porRubro tiene una entrada por cada clave de CLAVES_DE_MOLDE_GENERICO y
  ninguna más`. Fallan porque la constante no existe.
- [x] **Step 3: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs test -- tests/botonesAlAlta.test.ts`
- [x] **Step 4: Implementar** `PEDIDOS_DE_LA_VIDRIERA`.
- [x] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): los botones de la vidriera al alta`

---

### Task 7: Los layouts y la base de las páginas

**Juicio:** diseño, de riesgo alto (lo que ve el público y la frontera con el alta). Espera la maqueta aprobada (tarea 6b,
D58).

**Files:**
- Create: `sites/axs/lib/{sitio,contenido,precios,rubros,legales,marcas,registro,metadatos}.ts`; Modify:
  `sites/axs/lib/paginas.ts` (de la tarea 1)
- Modify: `sites/axs/lib/textos.ts` del 6 (las etiquetas de la navegación de la vidriera; «Saltar al contenido» ya está,
  D56), `sites/axs/lib/paleta.ts` del 6 (`BASE_DE_AXS` y `PALETA_DE_AXS` reexportan `BASE_AXS_DIA` y `PALETA_AXS_DIA`),
  `sites/axs/next.config.ts` (quita `images.unoptimized` y suma `images.remotePatterns`, D42, D56)
- No se tocan: `sites/axs/lib/fuentes.ts` ni los tests que fijan las fuentes y `PALETA_DE_AXS`
  (`sites/axs/tests/marco.test.tsx`, `sites/axs/tests/paleta.test.ts`): la maqueta aprobada no cambia la paleta ni la
  tipografía, y el alta queda igual (D63)
- Create: `sites/axs/app/(vidriera)/layout.tsx` (layout raíz: `<html>` con las fuentes y la paleta del panel, el salto
  al contenido primero, `CabeceraDeAxs` y `PieDeAxs` con sus huecos llenos), `sites/axs/app/(vidriera)/not-found.tsx` si el
  `global-not-found` del 6 no alcanza para una ruta del grupo
- Create: `sites/axs/components/vidriera/{MenuDeLaVidriera,EnlacesDelPie,BotonAlAlta}.tsx`
- Modify: `packages/secciones/src/basicos/BotonDeAccion.tsx`: exporta, sin cambiar lo que dibuja, los estilos y la clase del
  foco del `principal` y del secundario (líneas 15 y 35), que `BotonAlAlta` usa; `BotonDeAccion` pide un `Boton` con una
  acción del contrato, que no puede ir a `/alta` (diseño, sección 9), y copiar sus estilos sería duplicarlos (D64). Su test:
  `packages/secciones/tests/` (el HTML de `BotonDeAccion` no cambia)
- Test: `sites/axs/tests/{paginas,rubros,marcas,precios,layoutDeLaVidriera,cabeceraYPie,metadatos,sinTextosEscritos,sinColoresEscritos,sinPreciosEscritos,sinAltaEscrita,sinFondoDeAcento}.test.ts(x)`

**Interfaces:**
- Consumes: `direccionDelAlta` (por `lib/alta/direccion.ts`), `leerLasOpcionesDelAlta`, `leerLosPrecios`, `opcionesDelCms`,
  `enPesos`, `CabeceraDeAxs`, `PieDeAxs`, `FUENTES_DE_AXS`, `TEXTOS_DEL_SITIO.saltarAlContenido` (6, D56);
  `PEDIDOS_DE_LA_VIDRIERA` (tarea 1); `obtenerSitio`, `SitioNoDisponible` (5); `PALETA_AXS_DIA`, `PALETA_AXS_NOCHE`
  (tarea 2); `VAN_AL_INICIO` (tarea 4); la maqueta aprobada y lo que D63 cambia de ella (tarea 6b).
- Produces:
  - `leerVidriera(): Promise<LecturaDeLaVidriera>`, con `cache` de React: `{ estado: "encontrado"; contenido } | {
    estado: "noDisponible"; mensaje }`; `SitioNoDisponible` se atrapa y el layout dibuja `SitioNoDisponible` del paquete
    con `noindex` (D61 del 5, D47).
  - `leerPrecios(): Promise<PreciosPublicos | null>` (de `leerLosPrecios(opcionesDelCms())`, con `cache`; un error da
    `null` y un `console.error` sin detalle).
  - `OpcionesDeLaVidriera = { altaSolaAbierta: boolean; rubros: readonly ClaveMoldeGenerico[] }`, un tipo propio: el que
    reciben `menuDe`, `rubrosQueSeOfrecen`, `textoDelBotonDelGenerico` y `crearRegistroDeLaVidriera`, no `OpcionesDelAlta`
    de `cms-client`, cuyos `rubros` son `{ clave, etiqueta }` (D64).
  - `leerOpcionesDelAlta(): Promise<OpcionesDeLaVidriera | null>` (de
    `leerLasOpcionesDelAlta(opcionesDelCms())`, con `cache`; pasa los `rubros` de `{ clave, etiqueta }` a sus claves; un
    error da `null`, que vale como abierta con los rubros del contenido, D21, D37 y D56).
  - `RUTAS`, `seccionesDelInicio`, `seccionDe`, `menuDe(contenido, opciones)` (diseño, sección 6; «Rubros» a
    `/#<anclaDe("axsRubros")>` y fuera del menú sin rubros abiertos, D45).
  - `rubrosQueSeOfrecen(contenido, opciones): { rubro; conPagina: boolean }[]` (sin rubros abiertos, los del contenido
    sin botón ni página, D45).
  - `RUTA_DE_RUBRO: Readonly<Record<ClaveMoldeGenerico, string>>`, `rubroDeLaRuta(ruta: string): ClaveMoldeGenerico | null`;
    `RUTA_DE_DOCUMENTO`, `documentoDeLaRuta(ruta: string)` (solo `privacidad`).
  - `completarMarcas(texto: string, valores: Readonly<Record<string, string>>): string`.
  - `fechaLarga(dia: string): string` (`"2027-04-01"` da `"1 de abril de 2027"`, como fecha de calendario).
  - `textoDelBotonDelGenerico(portada, opciones): string` (`textoDelBoton` o, con el alta sola cerrada,
    `textoDelBotonSinAlta`, D37).
  - `crearRegistroDeLaVidriera(datos: { precios: PreciosPublicos | null; textosDePrecio: SeccionDeAxsPlanes["textos"];
    opciones: OpcionesDeLaVidriera | null }, pagina: "inicio" | "completa"): Registro` (D39; las exclusivas entran en las
    tareas 8 a 12; esta tarea deja el registro con el catálogo).
  - `direccionDelSitio(): URL | null` (DP9); `metadatosDe(lectura: LecturaDeLaVidriera, pagina: { titulo; descripcion;
    imagen; ruta }): Metadata` (recibe la lectura y no los ajustes porque con `noDisponible` no hay ajustes y da `noindex`,
    D51, D64; canónica y `og:image` solo con `direccionDelSitio()`; la imagen solo si es `https://` absoluta con ancho
    y alto, D42), `viewportDe(ajustes)`, `paletaDe(ajustes)` (el patrón de `sites/perfumerias/decants/lib/metadatos.ts`,
    con `axsDia` y `axsNoche`).

- [x] **Step 1: Tests, en rojo:**
  - `seccionesDelInicio deja las de VAN_AL_INICIO en el orden del documento`.
  - `menuDe nombra rubros, planes y a medida con su etiquetaDelMenu`; `sin axsAMedida no la nombra`; `«Rubros» lleva a
    /#<ancla de anclaDe> también desde /planes`; `sin rubros abiertos, «Rubros» no está` (Foco 8).
  - `rubrosQueSeOfrecen` con todos abiertos, con uno cerrado, con ninguno (los del contenido, sin página) y con opciones
    nulas (todos los del contenido).
  - `hay una ruta por cada clave de CLAVES_DE_MOLDE_GENERICO y no se repiten`; `rubroDeLaRuta("perfumes") es null`
    (la clave interna no es una ruta); `rubroDeLaRuta("Perfumerias") es null`.
  - `completarMarcas reemplaza cada marca y deja el resto igual`.
  - `fechaLarga("2027-04-01") es «1 de abril de 2027» con TZ=UTC y con TZ=America/Argentina/Buenos_Aires`.
  - `leerPrecios da null si obtenerPrecios lanza` y `si la forma no es la del esquema`; `leerOpcionesDelAlta da null si
    falla`; `textoDelBotonDelGenerico con altaSolaAbierta falso da textoDelBotonSinAlta`.
  - `con el sitio noDisponible, la vidriera dibuja la página neutra con noindex`.
  - `el layout pone en <html> la paleta elegida en el panel, también axsNoche, y el body y la cabecera la toman` (ningún
    modo claro alrededor de un main oscuro, D35); `«Saltar al contenido» es lo primero que se enfoca, antes de la
    cabecera`; `PALETA_DE_AXS del alta es la misma que antes` (valores uno por uno).
  - `la cabecera tiene el nombre, el menú y el botón al alta con el texto de la portada`; `en la cabecera y en el pie hay
    exactamente un enlace a RUTA_DEL_ARREPENTIMIENTO cada uno, los del 6`; `el pie suma contacto y privacidad y no repite
    /alta/condiciones` (D47).
  - `metadatosDe sin URL_DEL_SITIO_DE_AXS no pone canónica`; `sePuedeIndexar es falso sin INDEXAR_SITIO_DE_AXS aunque
    URL_DEL_SITIO_DE_AXS exista, y verdadero con las dos` y `metadatosDe pone noindex en el primer caso e index en el
    segundo` (Foco 11, D50); `metadatosDe con el sitio noDisponible pone noindex aunque se pueda indexar` (D51);
    `og:image es https:// absoluta del CMS con ancho y alto`;
    `una imagen con dirección relativa no sale en og:image` (Foco 10).
  - `next.config.ts tiene remotePatterns con el origen del CMS de producción y el de desarrollo, y no tiene unoptimized`.
  - Los detectores: ningún texto ni color escritos en `components/` y `app/` (el de textos y colores del 6,
    `tests/textos.test.ts`, ya los recorre; los de decants se copian solo si cubren algo más); `ningún monto escrito`
    (`/\$\s?\d/` y los números de los precios, no `$` a secas, D47); `ningún /alta escrito en los archivos del 7`
    (`app/(vidriera)/`, `components/vidriera/` y los `lib/` que suma; no el pie del 6 ni `lib/alta/`, D56); `ninguna sección
    pinta su fondo con --acento ni --acento-texto` (D38).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar** con la maqueta aprobada como referencia (tarea 6b, la versión de D63) y lo que D63 cambia
  de ella al construir, que vale también para las tareas 8 a 14: el botón lleno tiene el aspecto de `BotonDeAccion`
  `principal` (con `--acento-texto`, no el `--acento` de la maqueta): `BotonAlAlta` es un `Link` con los estilos que
  `BotonDeAccion` exporta (D64), con los tests `BotonAlAlta lleva los estilos y el foco del principal` y `el HTML de
  BotonDeAccion no cambia`; los colores que la maqueta escribe en línea (las muestras de las
  paletas, el fondo del reproductor del lujo) salen de `PALETAS` y de los tokens; la frase y los pasos se dibujan con los
  componentes del catálogo. Comprobar en la documentación de Next
  16 si `next/image` bloquea en desarrollo las direcciones locales del CMS y, si es así, sumar el permiso solo en
  desarrollo; anotarlo. El layout de la vidriera no monta Lenis (D56). Cada página de las tareas 8 a
  12 exporta `generateMetadata` con `metadatosDe` y el `seo` de su sección (diseño, sección 16), con su test de título,
  descripción, imagen para compartir y canónica con y sin la variable, **y su test de que con el sitio `noDisponible` su
  `generateMetadata` devuelve `noindex`** (Foco 12, D51): inicio, planes, rubro, a medida, contacto y privacidad, uno por
  página.
- [x] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): layouts y base de las páginas de la vidriera`

---

### Task 8: El inicio

**Juicio:** diseño. Espera la maqueta aprobada (tarea 6b, D58).

**Files:**
- Create: `sites/axs/components/vidriera/{AxsPortada,AxsRubrosResumen,AxsPanel,AxsPlanesResumen,AxsAMedidaResumen,AxsCierre}.tsx`
- Create: `sites/axs/app/(vidriera)/page.tsx`
- Create: `sites/axs/pruebas/capturas/ejemplos.mjs`; Modify: `sites/axs/.gitignore` (o el de la raíz) con
  `pruebas/capturas/salida/`
- Modify: `sites/axs/lib/registro.ts`, `lib/metadatos.ts` (la `Organization`)
- Test: `sites/axs/tests/inicio.test.tsx`, `sites/axs/tests/metadatos.test.ts`, `sites/axs/tests/ejemplos.test.ts` (los
  argumentos, las direcciones del muestrario y los nombres de salida del script, sin navegador; los nombres se comparan con
  `CAPTURAS_DEL_SITIO_DE_AXS`. Si importar `seed/sitioDeAxs.ts` desde `sites/axs` arrastra Payload, la constante vive en
  `apps/cms/src/seed/capturasDelSitioDeAxs.ts`, sin importaciones, y `sitioDeAxs.ts` la reexporta, D64)

**Interfaces:**
- Consumes: todo lo de la tarea 7; `Reveal` y `useSeMueve` del paquete (nunca en la portada).
- Consumes: `CAPTURAS_DEL_SITIO_DE_AXS` (tarea 6): el script escribe exactamente esos nombres, con `<clave>` y `<paleta>`
  como los define la tarea 6 (D64).
- Produces: `datosEstructuradosDelInicio(ajustes): object` y su versión para el script con `jsonParaUnScript`; el script
  escribe en `salida/` los nombres de `CAPTURAS_DEL_SITIO_DE_AXS` que le tocan: `portada-abanico.png` (las cinco tiras con
  sus rótulos) y `portada-celular.png` (390), en PNG con fondo transparente, `<clave>-<paleta>-1440.jpg` y `-390.jpg` por
  cada paleta del muestrario (sección 14), `decants-catalogo.jpg` y `decants-portada.jpg` de decants (3105), y
  `sabrina-390.jpg` (la primera pantalla de Sabrina a 390, con el patrón de su `capturar.mjs` y la dirección de Sabrina que
  se le pasa; sin ella no la saca) (D63, D64), con las direcciones del muestrario de la sección 14 del diseño (`MUESTRARIO=1`, el host sin
  slug, `molde=<m>&tipo=portada&variante=<v>&paleta=<p>`, con `molde=perfumes` para Acosta, D57).

- [x] **Step 1: Tests, en rojo:** `el inicio dibuja las secciones del inicio en el orden del documento`; `la portada tiene
  un h1, el texto, el botón al alta del genérico y el enlace secundario a /planes` y `no tiene más de cuatro elementos de
  texto` (la leyenda de la imagen no cuenta); `la leyenda va en el figcaption, debajo de la imagen, leyenda desde 768 px y
  leyendaCelular hasta 767` (D63); `la portada no usa Reveal ni opacidad inicial 0, y su imagen y su título están en el HTML del servidor` (D36);
  `la portada es un <picture> con la imagen del celular hasta 767 px y el abanico desde 768, las dos fuentes salidas de
  getImageProps`; `la <img> de la portada es la única con fetchPriority="high" y no hay preload de imagen` (D52); `con el alta sola cerrada, los botones del genérico dicen textoDelBotonSinAlta` (Foco 8); `el
  resumen de planes muestra el mensual de cada plan con enPesos` y `sin precios muestra textos.sinPrecios y ningún
  número`; `el resumen de rubros enlaza a /rubros/marca-personal y /rubros/perfumerias` y `sin rubros abiertos los
  muestra sin botón ni enlace` (D45); `el muestrario de cada rubro tiene un botón de opción por muestra en un fieldset con
  textoDeLasPaletas, con la etiqueta de la paleta y sus dos colores de PALETAS, debajo de la captura`, `cambia de captura
  sin JavaScript` y `con una sola muestra no hay botones` (D63); `el cierre va sobre --superficie, lleva al genérico y su secundario a aMedida`
  (D38); `las capturas del panel no tienen el mismo tamaño` (D47); `la Organization escapa un </script> del pie`; `generateMetadata del inicio da el título, la descripción, la imagen para
  compartir y la canónica de su seo, con y sin URL_DEL_SITIO_DE_AXS, y noindex con el sitio noDisponible` (D51, D64).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar** con la maqueta aprobada (tarea 6b, D63) y la sección 5 del diseño (impeccable,
  `reference/brand.md`, y modern-web-guidance para la parte técnica); el script con el patrón de `capturar.mjs` (viewport
  exacto, `deviceScaleFactor` 1, menos movimiento, se detiene si el ancho no es el pedido).
- [ ] **Step 4: Correr el script** contra la aplicación genérica (3102) y decants (3105) cuando el rediseño esté juntado y
  Rocío Villalba y Acosta tengan sus fotos reales (D59, a), y contra Sabrina para `sabrina-390.jpg`; recortar a mano las
  capturas del panel a 1440 (`panel-1.jpg` a `panel-3.jpg`: un sitio de muestra, sin correos de prueba ni la barra
  lateral, como los de la maqueta; el de Sabrina solo con su permiso, D63) y dejarlas en `salida/` (D64); volver a correr la
  carga con `--capturas`, y mirar el inicio en
  `next start` (3106) con el CMS (3101) a 1440 y 390. **Captura del inicio para Fabricio**, al lado de la maqueta
  aprobada, antes de seguir: es el lenguaje que repiten las tareas 9 a 12 (D47). Su respuesta va a `decisiones.md`. Si las
  capturas reales todavía no se pueden sacar, las tareas 9 a 12 siguen con la maqueta como referencia, la captura para
  Fabricio se hace cuando se puedan y queda anotado; nunca se le muestra el inicio con los degradés (D58).
  - **Estado al 2026-12-30 (D90 j, D91):** el script se corrió contra la aplicación genérica (`MUESTRARIO=1`) y sacó las 14
    muestras de los rubros y los dos PNG del abanico, pero con los degradés de prueba: Rocío Villalba y Perfumería Acosta todavía
    no tienen sus fotos reales en la aplicación genérica (D59, a), así que no se dejaron en `salida/` ni se cargaron. Faltan
    `decants-catalogo.jpg` y `decants-portada.jpg` (decants en 3105), `sabrina-390.jpg` (con la dirección de Sabrina) y los tres
    recortes del panel a mano. La captura del inicio para Fabricio (`axsDia` y `axsNoche`, a 1440 y a 390) se sacó en `next start`
    con un CMS de prueba que sirve las imágenes de la maqueta aprobada, sin degradés; su respuesta está pendiente.
  - Sin tachar (tarea 16): sigue abierto hasta las fotos reales de Rocío Villalba y Acosta, las de decants y de Sabrina, y los recortes del panel; ver el `## Cierre` del `README.md`, «Diferido».
    - Cerrado para las muestras de Rocío Villalba y Acosta por `feat/cierre-sitio-de-axs` (commit `0ade40c`; expediente `2027-01-fix-cierre-sitio-de-axs`, D7): ya tienen fotos de licencia libre y sus capturas salieron de nuevo. Lo demás sigue abierto.
- [x] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): el inicio`

---

### Task 9: Planes y precios

**Juicio:** diseño. Espera la maqueta aprobada (tarea 6b).

**Files:**
- Create: `sites/axs/components/vidriera/AxsPlanesCompletos.tsx`; `sites/axs/app/(vidriera)/planes/page.tsx`
- Modify: `sites/axs/lib/registro.ts`, `lib/precios.ts`, `lib/metadatos.ts` (el `Service`)
- Test: `sites/axs/tests/planes.test.tsx`

**Interfaces:**
- Produces: `textosDePrecioDelPlan(plan: PreciosPublicos["planes"][number], textos, descuentoAnual): { mensual: string;
  anual: string | null; pagoInicial: string }` (en `lib/precios.ts`, la usan también las tareas 10 y 11);
  `datosEstructuradosDePlanes(precios | null)`.

- [x] **Step 1: Tests, en rojo** (Foco 1 y 2):
  - `cada plan muestra nombre y descripción de la lista, lo que incluye del CMS, el mensual, el anual y su ahorro`, con los
    montos de `enPesos` (`$ 29.900`, con el espacio duro de `Intl`).
  - `con descuentoAnual 0 no hay línea de ahorro`.
  - `el genérico dice sinPagoInicial; el a medida, conPagoInicial con 300000 y 3`; `con cuotas 1, pagoInicialDeContado`.
  - `los extras salen de la lista, con «Desde» si desde es verdadero`.
  - `con proximaLista dice cambioDePrecios con «1 de abril de 2027»`; `sin proximaLista no lo dice`.
  - `sin precios: ningún número en la sección, textos.sinPrecios, los botones al alta siguen`.
  - `un plan que axsPlanes lista y la lista no trae se dibuja con sinPrecios` (D47).
  - `las preguntas frecuentes van después de los planes`.
  - `el Service trae un Offer por plan con priceCurrency ARS y una UnitPriceSpecification con unitCode MON`; `sin precios,
    sin ofertas`.
  - `el botón del genérico lleva a /alta?plan=generico y el del a medida a /alta?plan=aMedida`.
  - `generateMetadata de /planes da el título, la descripción, la imagen para compartir y la canónica del seo de axsPlanes,
    con y sin URL_DEL_SITIO_DE_AXS, y noindex con el sitio noDisponible` (D51, D64).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** La lista de extras con filetes finos, no tarjetas; el precio destacado con el subrayado del
  acento, no con una franja de color (D38).
- [x] **Step 4: Validar rompiendo:** formatear `vigenteDesde` con `new Date(dia)` (falla con TZ=UTC); dibujar `0 %`.
- [x] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): planes y precios`

---

### Task 10: Las páginas de los rubros

**Juicio:** diseño. Espera la maqueta aprobada (tarea 6b).

**Files:**
- Create: `sites/axs/components/vidriera/{AxsRubroDetalle,Ejemplos}.tsx`; `sites/axs/app/(vidriera)/rubros/[rubro]/page.tsx`
- Modify: `sites/axs/lib/registro.ts` (`axsRubros` completa, que dibuja la vista previa de la tarea 13, D64)
- Test: `sites/axs/tests/rubros.test.tsx`

**Interfaces:**
- Consumes: `rubroDeLaRuta`, `RUTA_DE_RUBRO`, `seccionDe`, `rubrosQueSeOfrecen`, `leerOpcionesDelAlta` (tarea 7).
- Produces: `generateStaticParams()` (uno por rubro del contenido publicado que se ofrece con página),
  `generateMetadata` con el `seo` del rubro.

- [x] **Step 1: Tests, en rojo** (Foco 3, 4 y 8): `la página del rubro muestra su captura con el muestrario de paletas, lo
  que trae, el texto de lugares con el número del contrato y sus ejemplos` (D63); `el botón lleva al genérico con ese rubro y el secundario al a
  medida, sin rubro`; `un ejemplo inventado muestra su aclaración debajo de la captura, fuera de la imagen`; `un ejemplo
  sin enlace no dibuja un enlace vacío`; `/rubros/perfumes, /rubros/Perfumerias, /rubros/%2e%2e y un rubro quitado del
  documento dan 404`; `los parámetros estáticos son los rubros del contenido`; `un rubro cerrado en las opciones del alta
  no tiene página` y `si las opciones no llegan, valen los del contenido` (D21); `con ningún rubro abierto, ninguna página
  de rubro` (D45); `generateMetadata del rubro da el título, la descripción, la imagen para compartir y la canónica de su
  seo, con y sin URL_DEL_SITIO_DE_AXS, y noindex con el sitio noDisponible` (D51, D64).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): páginas de los rubros`

---

### Pase de diseño: la crítica de Fabricio (D96 a D102)

«No me gusta del todo el diseno del sitio, revisalo. hay cosas que no se ven simetricas, cuadros mas pequenos, otros mas
grandes en la misma fila, etc.» Una crítica de solo lectura encontró 18 problemas; se arreglan antes de las tareas 11 a 13,
así esas páginas se construyen sobre la grilla corregida. Las decisiones que pedían a Fabricio quedan «a confirmar».

- [x] La grilla de 12 columnas y un solo aire entre secciones (D102). `8948f67`
- [x] Una sola forma de botón (D100). `989f1a0`
- [x] El propósito, los pasos y las preguntas con componentes de Axs (D96). `90e4b91`
- [x] Las capturas del panel y del a medida a la misma altura (D97, D98). `ca149fe`
- [x] Los dos planes en la misma caja (D99). `33d5b0c`
- [x] La página del rubro: la columna titulada y cada aclaración una vez (D101). `187adc8`
- [x] Los botones, la portada y el muestrario en el celular (D102). `0a8c57f`
- [x] La cabecera y el pie en la columna del contenido (D102). `38783a4`
- [x] Ronda 1 de la revisión: el panel y los pasos según la cantidad (D104). `f58243e`
- [x] Ronda 1: los pasos y el propósito con todos sus campos (D103). `c55acf1`
- [x] Ronda 1: los testimonios y el contacto de Axs (D106). `64acf00`
- [x] Ronda 1: el ejemplo de partida de cada rubro, su última muestra (D105). `dc7ec89`
- [ ] Que Fabricio mire las capturas de antes y después y confirme D96 a D106.
  - Sin tachar (tarea 16): Fabricio dijo «Por el momento me gusta» el 2026-12-30; falta que confirme D96 a D106 una por una (`README.md`, `## Cierre`, «A confirmar por Fabricio»).

Las tareas 11 a 13 usan la grilla (`GRILLA` y sus columnas, `clases.ts`), declaran el fondo de cada sección en `data-fondo` y
recortan capturas con `FotoDeLaVidriera` y `recorte`.

---

### Task 11: El plan a medida y el lujo

**Juicio:** diseño. Espera la maqueta aprobada (tarea 6b).

**Files:**
- Create: `sites/axs/components/vidriera/{AxsAMedidaCompleta,AxsLujo}.tsx`; `sites/axs/app/(vidriera)/a-medida/page.tsx`
- Modify: `sites/axs/lib/registro.ts` (`axsAMedida` y `axsLujo`, D64)
- Test: `sites/axs/tests/aMedida.test.tsx`

**Interfaces:**
- Consumes: `textosDePrecioDelPlan` (tarea 9) y los `textosDePrecio` del registro (tarea 7, D39).

- [ ] **Step 1: Preparar el video del lujo** como en la maqueta aprobada (D63): el giro de un producto de decants, de su
  material (en la maqueta, `afnan-9pm/bucle-720`, en WebM con el MP4 de respaldo), de menos de 10 MB, con su póster, y la
  captura de la sección quieta en decants (3105) a 1440, y subirlos desde el panel al cliente `sitio-de-axs` (no van a
  git). El material está fuera de git (`pnpm --filter @axs/decants lujo:traer <carpeta>`, ADR-007). No están en
  `CAPTURAS_DEL_SITIO_DE_AXS`: hasta este paso la carga los deja vacíos, con el póster de respaldo (tarea 6, D64). `axsLujo` sigue oculta
  hasta que su enlace tenga la dirección real (D11, D54, D63).
  - Sin tachar (tarea 16): el MP4, el póster y la captura reales del lujo no se subieron al CMS (la tarea 11 los probó con un CMS de mentira); `axsLujo` nace oculta. Ver `README.md`, `## Cierre`, «Diferido».
- [x] **Step 2: Tests, en rojo** (Foco 3 y 4): `la página muestra los puntos, el plazo, los ejemplos (decants con su
  aclaración; Sabrina, real, sin ella) y el pago del diseño desde los precios`; `sin precios muestra el sinPrecios de axsPlanes, aunque axsPlanes no se dibuje en la página` y `con
  cuotas 1, el pagoInicialDeContado de axsPlanes` (D39); `el botón lleva a /alta?plan=aMedida`; `el video tiene controles,
  póster y preload none en el HTML del servidor, y no tiene autoplay`; `con JavaScript, el botón con textoDelBoton y
  detalleDelVideo tapa el póster y al tocarlo reproduce el video con sus controles` y `la captura de la sección va con su
  leyenda debajo, y sin captura no hay figura` (D63); `el precio del lujo usa el extra productoDeLujo con el «Desde» de
  axsPlanes.textos`; `sin axsLujo visible la página no la dibuja`; `con axsAMedida oculta, /a-medida da 404 y el inicio no
  la resume`; `generateMetadata de /a-medida da el título, la descripción, la imagen para compartir y la canónica del seo de
  axsAMedida, con y sin URL_DEL_SITIO_DE_AXS, y noindex con el sitio noDisponible` (D51, D64).
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.**
- [x] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): plan a medida y lujo`

---

### Task 12: Contacto, privacidad, mapa del sitio y robots

**Juicio:** integración. Espera la maqueta aprobada (tarea 6b).

**Files:**
- Modify: `sites/axs/lib/registro.ts` (`axsLegales` y `contacto`, D64)
- Create: `sites/axs/components/vidriera/AxsDocumentoLegal.tsx` (también lo usa la 12b); `sites/axs/app/(vidriera)/contacto/page.tsx`,
  `sites/axs/app/(vidriera)/legales/[documento]/page.tsx` (solo `privacidad`)
- Create: `sites/axs/app/sitemap.ts`, `sites/axs/app/robots.ts` (los deja al 7 el 6, su sección 14)
- Create (si el 8 no empezó; el 6 no lo dejó): `sites/axs/Dockerfile`, copiado de `sites/perfumerias/decants/Dockerfile`
  (sin lo del material de lujo), con su `tests/dockerfile.test.ts`; su comentario dice que el build necesita el CMS (D47)
- Test: `sites/axs/tests/{contacto,legales,sitemap,robots}.test.ts(x)`

- [x] **Step 1: Tests, en rojo:** `contacto dibuja la sección del catálogo`; `el documento de privacidad tiene su título,
  la fecha de actualización y un párrafo por bloque de texto, sin HTML` (un `<script>` en el texto sale como texto);
  `/legales/otro y /legales/terminos dan 404`; `el mapa del sitio, con URL_DEL_SITIO_DE_AXS, tiene el inicio, planes, a
  medida, contacto, un rubro por cada uno con página, privacidad, arrepentimiento y /alta, con direcciones completas`
  (con `INDEXAR_SITIO_DE_AXS=1`) y `sin la señal o sin la dirección está vacío`; `robots sin INDEXAR_SITIO_DE_AXS no deja
  indexar nada aunque URL_DEL_SITIO_DE_AXS exista` (Foco 11, D50) y `con las dos no bloquea /alta/ y bloquea solo la vista
  previa, con el mapa` (D44); `generateMetadata de contacto y de privacidad da el título, la descripción, la imagen para
  compartir y la canónica de su seo, con y sin URL_DEL_SITIO_DE_AXS, y noindex con el sitio noDisponible`, uno por página
  (D51, D64).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): contacto, privacidad, mapa del sitio y robots`

---

### Task 12b: El formulario de arrepentimiento

**Juicio:** integración, de riesgo alto (una obligación legal: sin él no se vende nada, D55 del 5). Espera la maqueta
aprobada (tarea 6b) solo para su aspecto: la ruta y el formulario no dependen de ella.

**Files:**
- Create: `sites/axs/app/(marco)/legales/arrepentimiento/page.tsx` (en el grupo del 6, que no lee la vidriera),
  `sites/axs/components/vidriera/AxsFormularioDeArrepentimiento.tsx` (de cliente)
- Modify: `sites/axs/lib/textos.ts` del 6 (`TEXTOS_DEL_SITIO.formularioDeArrepentimiento`, un grupo nuevo: título,
  descripción para los buscadores, etiquetas, ayuda del campo `sitio`, botón, enviando, error de red, y el correo y el
  WhatsApp de Axs del `<noscript>`; van en el código porque la página se tiene que dibujar sin el CMS, D48).
  `TEXTOS_DEL_SITIO.arrepentimiento` queda como está: es el texto del enlace de `CabeceraDeAxs` y `PieDeAxs` del 6
  (`lib/textos.ts:11`), y convertirlo en grupo rompería el marco y el alta (B1, D64)
- Create: `sites/axs/lib/arrepentimiento.ts` con `accionDelFormularioDeArrepentimiento(): string` (la dirección del
  `action`: `NEXT_PUBLIC_URL_DEL_CMS` más la ruta del 5; en desarrollo, sin la variable, el CMS local como
  `opcionesDelCms`; en producción no adivina: sin la variable, lanza con un mensaje que la nombra; `lib/cms.ts` del 6 no
  cambia, B4, D64)
- Test: `sites/axs/tests/arrepentimiento.test.tsx`

**Interfaces:**
- Consumes: `POST /api/cobros/arrepentimiento` como formulario común (5, D65), `pedirArrepentimiento({ correo, sitio },
  opciones)` y `RUTA_DEL_ARREPENTIMIENTO` (5, D64); `opcionesDelCms()` del 6 (con `credentials: "omit"`) para
  `pedirArrepentimiento` desde el navegador; el `action` del formulario no sale de ahí, porque en el servidor
  `opcionesDelCms()` da `URL_DEL_CMS`, que puede ser interna (`lib/cms.ts:5` y `:12-13`), sino de `lib/arrepentimiento.ts`
  (B4, D64); `leerVidriera` y `AxsDocumentoLegal` (tareas 7 y 12) solo para el
  documento opcional de abajo.
- Produces: la página en `RUTA_DEL_ARREPENTIMIENTO`, con `metadata` de `TEXTOS_DEL_SITIO.formularioDeArrepentimiento` (no del CMS).

- [x] **Step 1: Tests, en rojo** (Foco 6, D32):
  - `la ruta de la página es RUTA_DEL_ARREPENTIMIENTO`.
  - `el formulario se dibuja con el CMS caído` (`obtenerSitio` lanza), `con el sitio noDisponible` y `con axsLegales sin
    el documento arrepentimiento`, y en los tres casos `no hay texto que venga del CMS`.
  - `con el documento, se dibuja debajo del formulario`.
  - `el HTML del servidor tiene un <form method="post"> con action en POST /api/cobros/arrepentimiento del CMS y los
    campos correo y sitio con esos name`, sin depender de JavaScript (Foco 13, D48); `con URL_DEL_CMS interna y NEXT_PUBLIC_URL_DEL_CMS pública, el
    action es la pública` (B4, D64).
  - Con JavaScript: `enviar llama pedirArrepentimiento con el correo y el sitio tal como se escribieron, sin mandar el
    formulario` y `muestra el mensaje que devuelve el CMS en una región aria-live`; `si pedirArrepentimiento lanza,
    muestra el error de red de TEXTOS_DEL_SITIO.formularioDeArrepentimiento`.
  - `cada campo tiene su etiqueta y su error unido por aria-describedby`; `un correo vacío o sin @ no se manda`.
  - `el <noscript> muestra el correo y el WhatsApp de Axs de TEXTOS_DEL_SITIO` y `no manda al panel como camino sin
    JavaScript` (D48).
  - `ningún texto escrito en el .tsx` (el detector del 6).
  - `la página está en el grupo (marco): tiene la cabecera y el pie del 6 con su enlace fijo`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El formulario manda desde el navegador, nunca con una acción de servidor (D32): sin
  JavaScript, el `<form>` común; con JavaScript, `pedirArrepentimiento` (D48).
- [ ] **Step 4: Probar a mano** con el CMS en 3101 y la vidriera en 3106: mandar un pedido que coincide con una
  suscripción de prueba y ver el correo del 5 en la consola, una vez con JavaScript y otra con JavaScript apagado (la
  página HTML del CMS con el mensaje y el enlace de vuelta); apagar el CMS y ver que la página sigue con el formulario.
  - Sin tachar (tarea 16): se probó con tests y un CMS de mentira; contra el CMS real (una base `axs_verif_*`) y su CORS con el origen real queda para la etapa de publicación (proyecto 8).
- [x] **Step 5: Validar rompiendo:** leer el título del CMS (falla el test del CMS caído); llamar la ruta desde una acción
  de servidor (falla el test de la llamada desde el navegador); quitar `method="post"` o el `action` (falla el test sin
  JavaScript).
- [x] **Step 6: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): formulario de arrepentimiento sin sesión`
- [ ] **Pendiente de Fabricio:** el correo y el WhatsApp reales de Axs para el botón de arrepentimiento (`correoDeAxs` y
  `whatsappDeAxs` de `TEXTOS_DEL_SITIO.formularioDeArrepentimiento`, hoy los de `CONTACTO_DE_EJEMPLO`). Con la señal de indexar, el build no
  pasa hasta que se cambien (D112).
  - Sin tachar (tarea 16): el correo y el WhatsApp reales de Axs; con la señal de indexar, el build no pasa hasta cambiarlos (D112).

---

### Task 13: La vista previa del panel

**Juicio:** integración, de riesgo alto (token y origen de la vista al costado, y el proxy del alta). Espera la maqueta
aprobada (tarea 6b).

**Files:**
- Create (copiados de decants con el comentario de dónde salen, D23, D57):
  `sites/axs/lib/{vistaPrevia,vistaEnVivo,textosDeLaVistaPrevia,cookiesDeLaVistaPrevia}.ts`, `sites/axs/app/(vista-previa)/`
  (su layout raíz sin cabecera ni pie, D34, y `vista-previa/{route.ts,cerrar,en-vivo,no-disponible}`),
  `sites/axs/components/{VistaDelBorrador,VistaEnVivoDeLaVidriera}.tsx` (este sobre `VistaEnVivo` de
  `@axs/secciones/vista-previa`, como `VistaEnVivoDeDecants.tsx`)
- Create: `sites/axs/app/(vista-previa)/vista-previa/borrador/page.tsx`, la pestaña de la vista previa (B3, D64): lee la
  cookie del token, pide el borrador y dibuja `VistaDelBorrador` con `crearRegistroDeLaVidriera(..., "completa")`. El
  `route.ts` copiado de decants enciende el modo borrador y redirige a `/vista-previa/borrador`, no a `/` como el de decants
  (`decants/app/(vista-previa)/vista-previa/route.ts:79`); no se copia `lib/contenido.ts` de decants, y las páginas de
  `(vidriera)` no leen `draftMode` (siguen estáticas con `revalidate = 60`)
- Modify: `sites/axs/proxy.ts` del 6: un solo `proxy` que decide por la ruta, con `matcher: ["/alta/:path*",
  "/vista-previa/:path*"]`; `/vista-previa/en-vivo` con `frame-ancestors` del panel (`origenDelPanel` de
  `@axs/secciones/panel`), el resto de la vista previa con `frame-ancestors 'none'`, y la rama de `/alta` sin cambios (D46,
  D56)
- Test: `sites/axs/tests/{vistaPrevia,vistaEnVivo,layoutDeLaVistaPrevia,proxy}.test.ts(x)` (copiados y adaptados de decants);
  `sites/axs/tests/alta/politica.test.ts` sin cambios salvo la línea 71, que fija el `matcher` como texto y pasa, a
  propósito, de `expect(config.matcher).toBe("/alta/:path*")` a `expect(config.matcher).toEqual(["/alta/:path*",
  "/vista-previa/:path*"])`; las respuestas de `proxy()` para `/alta` que prueba (líneas 61 a 67) siguen iguales (B2, D64)

- [x] **Step 1: Tests, en rojo:** los de decants con el slug del sitio; además `la vista previa dibuja todas las
  secciones visibles una debajo de otra con su componente completo`; `no tiene la cabecera ni el pie del marco`; `los
  enlaces internos no navegan en la vista al costado`; `los precios llegan del servidor y sin ellos se ve
  textos.sinPrecios`; `la vista previa no indexa`; `el proxy pone frame-ancestors del panel solo en
  /vista-previa/en-vivo` y `una respuesta de /alta/x sigue con la política de politicaDeContenidoDelAlta después de sumar
  la vista previa` (Foco 9); `una página de la vidriera no pasa por el proxy`; `el route.ts con un token válido redirige a
  /vista-previa/borrador, nunca a /` y `la pestaña dibuja el borrador, no lo publicado` (B3, D64).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [ ] **Step 4: Probar a mano** desde el panel (`URL_BASE_DE_VISTA_PREVIA=http://localhost:3106` en la línea del comando):
  la pestaña y la vista al costado, cambiando un título, una marca inválida (el aviso) y el orden del inicio (el aviso de
  las familias del inicio).
  - Sin tachar (tarea 16): no se probó contra el panel real (prohibido tocar el CMS real); queda para la etapa de publicación (proyecto 8, `README.md`, `## Cierre`).
- [x] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): vista previa del panel`

---

## Fase 3: diseño, medición y cierre

### Task 14: Diseño contra la maqueta, con capturas, y `PRODUCT.md`

**Juicio:** diseño.

**Files:**
- Modify: `sites/axs/PRODUCT.md` (lo creó el 6: se le suma la calibración de la vidriera, una sola para el alta y la
  vidriera, D47, y la referencia a la maqueta aprobada)
- Modify: `packages/secciones/src/paletas/axs.ts` (solo si lo construido no cumple el contraste con los valores de la
  maqueta), los componentes de `components/vidriera/` y los textos de partida de `catalogo/axs/plantilla.ts` si la pasada
  lo pide
- Test: si cambia `axsDia`, el test de la tarea 7 que fija `PALETA_DE_AXS` valor por valor se actualiza a propósito, con
  una D nueva, porque también cambia el alta (D47); `el botón lleno y su foco dan 3:1 o más contra --fondo y --superficie
  en axsDia y axsNoche` (D38)

- [x] **Step 1: Sumar a `PRODUCT.md`** lo de la vidriera: usuarios, propósito, personalidad (las tres palabras y el
  objeto de la sección 5 del diseño), calibración (variación media, motion bajo, densidad baja), anti-referencias y la
  regla de las capturas reales.
- [x] **Step 2: Pasada de diseño contra la maqueta aprobada** (tarea 6b, D58; la versión de D63, y lo que D63 cambia al
  construir no cuenta como diferencia) con las skills impeccable (`SKILL.md` y
  `reference/brand.md`, sin sus scripts de navegador) y modern-web-guidance: lo que difiere de la maqueta, la prueba de la
  IA, la frase del competidor, eyebrows, tarjetas iguales, raya, largos de línea; a 390 px, si la captura del celular de la
  portada se lee. La dirección no se decide acá: la decidió la maqueta. Lo que cambió y lo que no, en D114.
- [ ] **Step 3: Capturas** con `capturar.mjs` de cada página a 1440 y 390, con `axsDia` y `axsNoche` (es la comprobación
  de las dos paletas que la maqueta no da, porque dibuja solo `axsDia`, D63), con `suave` y `sin-animacion`, en `sites/axs/pruebas/capturas/salida/`, con los ejemplos reales de D59 (a) y ninguna foto de degradé
  (D58). Las mira Fabricio al lado de la maqueta y se anota su respuesta en `decisiones.md`.
  **A medias (D114 l):** están sacadas todas (cada página a 1440 y 390, en las dos paletas y los dos estilos, con una página que
  las pone al lado de la maqueta), pero con las imágenes de la maqueta aprobada servidas por un CMS de mentira y fuera del
  repositorio, no en `salida/`: las fotos reales de los sitios de muestra todavía no existen. Queda abierto hasta sacarlas con
  las fotos reales y anotar la respuesta de Fabricio. Sacadas otra vez en la ronda 1 de la revisión, con la portada de Sabrina como
  imagen principal de `/a-medida` y esperando a que cargue cada imagen (D115 d).
- [x] **Step 4: `pnpm test`, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): diseño final de la vidriera`

---

### Task 15: Rendimiento y accesibilidad

**Juicio:** integración.

**Files:**
- Create: `sites/axs/pruebas/medirLcp.mjs`, `sites/axs/pruebas/pesoDeLaPagina.mjs` (adaptado de Sabrina a cada ruta)
- Create: `sites/axs/tests/{sinTerceros,estructura}.test.ts(x)`

- [x] **Step 1: Tests, en rojo:** `el HTML del build no pide nada de otro origen` (recorre `src`, `href` de `link` y
  `script`, e `iframe` de cada página de `.next/server/app/`, y solo acepta el propio y el del CMS); `cada página de la
  vidriera tiene un h1, main, nav, header, footer y el enlace «Saltar al contenido» como primer enfocable` (el 404 del 6
  queda fuera: no tiene salto ni `h1`, y es de la revisión final del 6, D56); `toda imagen tiene texto alternativo`.
- [x] **Step 2: Correrlos y verlos fallar** (sin build, el test de terceros se salta con un aviso, como el de peso de
  Sabrina). Sin build, el de terceros se salta con su aviso. Los de estructura pasaron de entrada (lo construido ya cumplía): el
  rojo se vio rompiendo a mano cada regla (sin salto, el salto después de la cabecera o hacia nada, sin `main`, `header`, `footer`
  o `nav`, `/planes` sin `h1`, una foto sin texto alternativo) y el de terceros, con un script, un iframe y un `@import` de otro
  origen puestos en el build.
- [x] **Step 3: Implementar `medirLcp.mjs`:** `playwright-core` 1.59.1 de fuera de las dependencias, 390 px, CDP con red de
  1,6 Mbps y 150 ms y CPU por 4, cinco cargas por ruta, la mediana de LCP y CLS; sale con 0 si las rutas pasan los
  presupuestos de la sección 17 del diseño y con 1 si alguna no, diciendo cuál y por cuánto.
- [x] **Step 4: Medir la base:** ni el 404 ni `/alta` cargan Framer Motion (D56): armar en una copia de prueba (`mktemp
  -d`, nunca en el repositorio) una página de la vidriera sin secciones, con su layout y `Reveal`, medirla con
  `pesoDeLaPagina.mjs` y comprobar en su lista de archivos que Framer Motion está. Anotar la cifra y de qué página salió en
  `decisiones.md`; el presupuesto del inicio es esa cifra más 15 KB comprimidos (D41, D49). 220,8 KB, con Framer Motion; el
  presupuesto, 235,8 KB (D117 a).
- [x] **Step 5: Medir** `/`, `/planes`, `/rubros/perfumerias` y `/legales/arrepentimiento` en `next start` con el CMS y la
  carga inicial; correr `pesoDeLaPagina.mjs`. Corregir lo que sea de la vidriera hasta que pasen; si lo que no entra es
  la base del 6, se anota y no se toca. Los números van al `## Cierre` del README. Con el servidor de producción y un CMS de
  mentira con el contenido de partida (la carga deja el sitio en borrador, D117 c). El inicio pasaba por 17,1 KB: el registro de la
  vidriera sin el del catálogo lo deja en 230,8 KB (D117 b). LCP, CLS y la imagen de la portada, dentro.
- [x] **Step 6: Accesibilidad a mano:** la auditoría de Lighthouse de Chrome en las mismas rutas y un recorrido solo con
  el teclado (foco visible, orden, el video, el formulario de arrepentimiento). Anotar el resultado. Lighthouse da 100 en todas;
  el video mostraba el anillo del navegador y ahora el de la paleta, en su marco (D117 e); lo del marco del 6, anotado (D117 f).
- [x] **Step 7: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `test(sitio-de-axs): rendimiento, accesibilidad y sin terceros`

---

### Task 16: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (estructura del monorepo con `sites/axs` y sus layouts por grupo, el molde `axs`,
  el dato de lugares en el armado, el roadmap con el proyecto 7), `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/README.md`
  (estado y `## Cierre`), `tareas.md` (casillas)

- [x] **Step 1: Romper a propósito** sobre una copia las reglas que tocan lo que ve el público (CLAUDE.md, «Tests»): la
  aclaración de un ejemplo inventado, los textos legales de ejemplo, la marca de otro campo, la regla de las familias del
  inicio, el `null` de los precios, la lectura del global solo con `axsRubros` y el formulario de arrepentimiento con el
  CMS caído. Ver que la suite lo nota y anotar cada caso.
  Hecho sobre una copia (`git worktree` fuera del repositorio): 21 roturas, todas detectadas; la tabla está en el `README.md`, `## Cierre`, «Reglas rotas a propósito» (D119 a, b).
- [x] **Step 2: Escribir el `## Cierre`:** lo verificado (tests, mediciones, capturas, vista previa, arrepentimiento), lo
  diferido (textos legales revisados, ubicación del enlace confirmada por el abogado, permiso de Sabrina y de los dueños de
  decants, la junta del rediseño si no se hizo, las fotos reales de Rocío Villalba y Acosta, la grabación del lujo con
  material, dominio y despliegue, medición de visitas) y las decisiones que siguen «a confirmar».
- [x] **Step 3: Actualizar el overview.**
- [x] **Step 4: `pnpm test`, `pnpm typecheck`, `pnpm lint` y commit.** `docs(sitio-de-axs): cierre`
