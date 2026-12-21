# Tareas: Molde de marca personal

**Rama y base:** `feat/molde-marca-personal`, que sale de `feat/biblioteca-de-secciones` en `e0a53ed` (el cierre del proyecto 3, sin fusionar todavía a `develop`). Plan puesto al día con ese commit el 2026-12-18 (D29).

**Cambio:** `2027-01-feat-molde-marca-personal`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, y el
> expediente del proyecto 3 (`2026-12-feat-biblioteca-de-secciones`), cuyo plan este continúa: sobre
> todo su `## Cierre` del `README.md` y las decisiones D85 a D113.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.
> Numeración: D1 a D52 son decisiones de este expediente; D53 en adelante, del proyecto 3 (su
> `decisiones.md`).

**Objetivo:** un sitio de marca personal se crea con el molde `marcaPersonal`, nace con la plantilla
y siluetas, se dibuja en la aplicación genérica por su subdominio, y se publica solo cuando no le
queda nada de ejemplo y no se pasa de sus lugares; cada sección del molde se ve bien con cada paleta.

**Arquitectura:** sobre la biblioteca del proyecto 3, sin rediseñarla. Las claves, el molde, el
contrato y la plantilla van en `packages/cms-client/src/`; los bloques y las reglas nuevas en
`apps/cms/src/secciones/`; las secciones, la silueta, las paletas y la cabecera y el pie genéricos
en `packages/secciones`; la aplicación genérica en `sites/genericos/`, que reescribe cada pedido según
el host a una ruta interna por slug. El molde lista una sección recién cuando su componente existe
(el mismo criterio que DP2 del proyecto 3).

**Stack:** el del cierre del proyecto 3, sin cambios: Payload 3.93.0, Next 16.4.6, React 19.2.7, Framer
Motion 12.40.0, Lenis 1.3.23, Zod 4.6.7, Vitest 5.1.0, `@phosphor-icons/web` 2.1.2, `happy-dom` 21.0.4
(solo tests, D89 del proyecto 3), Node 26.

**Diseño:** `diseño.md` de esta carpeta (gana sobre este plan cuando no coinciden) y `decisiones.md`.

## Fases

- **Fase 0, tarea 0: lo que el proyecto 3 dejó para antes del molde.** Separar los tokens del
  catálogo de los de Sabrina, endurecer `armarMolde` y ampliar las guardias. Sin esto, la tarea 1 no
  puede escribir la primera paleta del molde sin inventar los colores de las exclusivas de Sabrina.
- **Fase 1, tareas 1 y 4 a 7: el molde en el CMS.** Claves, contrato y bloques (la tarea 1, una sola
  unidad que junta las que eran 1, 2 y 3, D48), lugares, reglas, plantilla y direcciones. Al terminar la 7, el CMS crea, valida y publica sitios de marca personal con las 7
  secciones de catálogo que ya existen.
- **Fase 2, tareas 8, 9 y 9b: la aplicación genérica.** Dibuja los sitios del molde por su subdominio,
  muestra la vista previa en una pestaña (9) y la vista al costado del editor (9b). Trae el muestrario
  para las capturas de diseño.
- **Fase 3, tareas 10 a 16: el diseño.** Paletas, silueta, las seis secciones nuevas, Sabrina y la
  verificación de punta a punta. Cada tarea de sección suma su sección al molde, a la plantilla y al
  sitio de muestra.

Son 16 tareas: 0, 1, 4 a 16 y la 9b. Los números 2 y 3 no se usan: esas tareas se unieron a la 1 (D48)
y las demás conservan su número. Cada tarea dice cuánto juicio pide: **mecánico**, **integración** o
**diseño** (como en el plan del proyecto 3).

## Lo que dejó el proyecto 3 (comprobado en `e0a53ed`)

Este plan corre sobre el código de `e0a53ed`. Los nombres de abajo se comprobaron en ese commit el
2026-12-18; si al ejecutar una tarea alguno ya no coincide, se usa el nuevo y se anota en
`decisiones.md`; si una pieza falta, la tarea se detiene y lo informa.

**`packages/cms-client`:**
- Claves (`src/catalogo/claves.ts`, también por la ruta liviana `@axs/cms-client/claves`, sin Zod):
  `TIPOS_DE_CATALOGO` (7), `TIPOS_DE_SECCION`, `VARIANTES`, `FAMILIAS`, `Familia`, `CLAVES_DE_PALETA`,
  `CLAVES_DE_ESTILO`, `CLAVES_DE_MOLDE`, `ICONOS` (49 nombres de Phosphor web en kebab: `instagram-logo`,
  no `InstagramLogo`), `ETIQUETAS_DE_TIPO`, `ETIQUETAS_DE_PALETA`, `ETIQUETAS_DE_ESTILO`, `anclaDe`,
  `esVarianteDe`. Las de Sabrina, en `src/catalogo/sabrina/claves.ts`.
- Moldes (`src/catalogo/moldes.ts`, también por `@axs/cms-client/moldes`): `Molde`, `armarMolde`,
  `MOLDES`. El de Sabrina, en `src/catalogo/sabrina/molde.ts` (`MOLDE_SABRINA`).
- Esquemas: `MedioSchema` y los de elementos (`TestimonioSchema`, `ItemFaqSchema`, ...) en
  `src/esquemas.ts`; los enum, `UrlHttpsSchema`, las acciones (`AccionSchema`, `AccionEnlaceSchema`,
  ...), `BotonSchema` y `EnlaceSchema` en `src/catalogo/esquemas.ts`; **las secciones de catálogo,
  `SeccionSchema`, `AjustesSchema` y `ContenidoDeSitioSchema` en `src/contrato.ts`**; los tipos en
  `src/tipos.ts` (`SeccionDe<T>`, `Medio`, `Ajustes`).
- Cliente: `obtenerSitio`, `armarVistaEnVivo`, `ErrorCms`, `CABECERA_DE_VISTA_PREVIA`,
  `TOPE_DEL_CUERPO_EN_VIVO`, `leerCuerpoConTope`. Fixture: `contenidoDeSabrina`
  (`src/fixtures/contenidoDeSabrina.ts`).

**`packages/secciones`:**
- Paletas (`src/paletas/`, ruta `@axs/secciones/paletas`): `TOKENS_DE_PALETA` (76 tokens),
  `Paleta`, `armarPaleta(base)` con `BaseDePaleta` (40 tokens y `tinteDeSombra`),
  `DERIVACIONES_DE_PALETA`, `PALETAS`, `variablesDePaleta`, `PALETA_SABRINA_ROSA`,
  `PALETA_SABRINA_ALTERNATIVA` («Frambuesa»).
- **El texto sobre el acento ya existe: `textoSobreAcento`, la variable `--texto-sobre-acento`.** Los
  botones llenos de `BotonDeAccion` (`principal`) y la `Bandera` van sobre `--acento-texto` con
  `--texto-sobre-acento` (D94 y D99 del proyecto 3); el botón del formulario de contacto, sobre
  `--acento`.
- `TOKENS_QUE_PONE_EL_SITIO` (`--fuente-titulos`, `--fuente-texto`, `--radio-sm`, `--radio-lg`,
  `--radio-pill`, `--alto-de-cabecera`), `RESPALDO_DE_LOS_RADIOS`, `RESPALDO_DEL_ALTO_DE_CABECERA`
  (`src/tokensDelSitio.ts`; `README.md` del paquete dice qué pone un sitio).
- `Registro`, `combinarRegistros`, `Renderizador`, `REGISTRO_DE_CATALOGO` (`src/catalogo/registro.ts`).
- Rutas livianas: `@axs/secciones/basicos` (`Icono` con pesos `light`, `regular` y `fill`, `Reveal`,
  `Bandera`, `BotonDeAccion`, `AvisosDeVistaPrevia`, `ProveedorDeMovimiento`, `useSeMueve`),
  `@axs/secciones/acciones` (`enlaceDeAccion`, `atributosDeAccion`, `iconoDeAccion`, ...),
  `@axs/secciones/vista-previa` (`VistaEnVivo`, `avisarQueEstaLista`, `datosDelMensaje`). Las de
  tests: `@axs/secciones/guardias` (`archivosDe`, `COLOR_ESCRITO`, `coloresEscritosEn`, `textosDe`, ...)
  y `@axs/secciones/dispositivo`.

**`apps/cms`:**
- Reglas: `incumplimientosDeCadaGuardado`, `moldeDe`, `etiquetaDe`, `reglaDelMolde`, `Incumplimiento`
  (`secciones/reglas/cadaGuardado.ts`); **`incumplimientosDePublicacion(datos, molde)`, con dos
  parámetros**, `LISTAS_CON_MINIMO` (un campo por tipo, mínimo 1) y `LISTAS_SIN_MINIMO`
  (`reglas/publicacion.ts`; un test exige que toda lista esté en una de las dos); el hook
  `reglasDePublicacion` (síncrono, `reglas/hooks.ts`); `recorrerCampos` y `camposDeArriba`
  (`reglas/recorrer.ts`); `efectoDeLaOperacion` (`secciones/publicacion.ts`).
- Bloques: `BLOQUES`, `SLUGS_DE_BLOQUE`, `MAPEADORES` (`secciones/bloques/index.ts`); `bloqueDe`,
  `campoVariante`, `campoVisible`, `campoIcono`, `campoImagen(nombre, obligatorio)`, `campoEnlace`,
  `campoAccion`, `campoBoton`, `campoTexto`, `listaDeTextos` (`bloques/comunes.ts`).
- Contrato: `armarContenidoDeSitio`, `bloquesQueSeMuestran`, `urlDelSitioDe(dominio)` (solo
  `https://`), `direccionPublicaDelSitio` (`secciones/contrato/armarContenido.ts`); `ContextoDeArmado`
  (`{ ahora, vistaPrevia, clientaId }`), `aMedioDto` (un archivo ausente sale con `url` vacía, D74) y
  `aMedioOpcional` (`contrato/comunes.ts`); `banderaVigente` (`contrato/bandera.ts`: la función de
  vencimiento de la bandera, DP16 del proyecto 3).
- Ajustes: `CAMPOS_DE_AJUSTES` (`secciones/ajustes.ts`). El editor en pestañas ya existe (tarea 17c del
  proyecto 3): `CAMPOS_DE_CADA_PARTE` en `collections/Sitios.ts` ubica cada ajuste y el arranque falla
  si uno queda sin lugar.
- Vista previa (`secciones/vistaPrevia/`): `firmarTokenDeVistaPrevia`, `leerTokenDeVistaPrevia`
  (`token.ts`); `baseDeLaVistaPrevia(dominio)`, `direccionDeLaVistaPrevia` (`admin.preview`, que **no
  lleva token**: apunta a `/api/sitios/<slug>/abrir-vista-previa`, D90), `direccionDeLaVistaEnVivo`
  (`livePreview.url`) y `VARIABLE_DE_LA_URL_BASE` (`direccion.ts`); `abrirVistaPrevia` (`abrir.ts`);
  `sitioDeLaVistaPrevia`, `leerContenidoDeVistaPrevia`, `armarContenidoEnVivo` (`leerBorrador.ts`);
  `avisosDeVistaPrevia(datos, molde, campos, bloques)` (`avisos.ts`); `datosParaLaVistaEnVivo`,
  `CAMPOS_QUE_LLEGAN_EN_VIVO`, `aplicarLaOfertaDelMolde` (`enVivo.ts`).
- Colecciones y globals: `Sitios` (con `ETIQUETAS_DE_MOLDE`, `soloAxsCambiaMoldeYClienta`,
  `conservarDuenoAlRestaurar`, el `POST /versions/:id` propio de D97), `Clientas` (con
  `maximoDePersonas`, el modelo de `lugaresAdicionales`), el global `Parametros` (con
  `horasDeClaveProvisoria`, el modelo de `lugaresPorMolde`). Textos del panel: `TEXTOS_DEL_PANEL`
  (`panel/textos.ts`; `axs.elegir.nombresDeIconos` es un `Record<Icono, string>`: un ícono sin nombre no
  compila).
- Carga inicial: `seed/index.ts`, `seedSabrina`, `cargarContenidoDeSabrina`, `motivoParaNoSembrar`.
- Fábricas (`tests/soporte/fabricas.ts`): `crearClienta`, `crearSitio`, `contenidoMinimoDeSitio`,
  `ultimaVersionDe`, `publicadoDe`, `crearDuena` (una persona con el perfil «Titular»), `crearEditora`,
  `crearAdministradorAxs`, `subirMedio`, `peticionDe`, `peticionDeSistema`. Moldes de prueba:
  `conOtroMolde`, `conElTipoFueraDelMolde`, `conElEstiloFueraDelMolde`, `conLaPaletaFueraDelMolde`
  (`tests/soporte/moldeSinTipo.ts`). Los nombres de perfil aparecen solo en `fabricas.ts`.

**El sitio de Sabrina, el modelo de la aplicación genérica:** `proxy.ts` (Next 16 llama así al
`middleware`, confirmado en D91; exporta `proxy` y `config.matcher`); dos grupos de rutas con su layout
raíz, `app/(sitio)/` y `app/(vista-previa)/` (D108); `lib/contenido.ts` (`contenidoParaMostrar`),
`lib/vistaPrevia.ts`, `lib/panel.ts` (`origenDelPanel`, `URL_DEL_PANEL`), `lib/vistaEnVivo.ts`,
`lib/textosDeLaVistaPrevia.ts`, `lib/fuentes.ts`, `lib/metadatos.ts` (`datosEstructuradosParaElScript`,
que escapa lo que cerraría el script, D109); `components/VistaDelBorrador.tsx`,
`PaginaConAvisos.tsx`, `VistaEnVivoDeSabrina.tsx`, `LenisProvider.tsx`; `Dockerfile` y
`tests/dockerfile.test.ts` (D107); `pruebas/capturas/capturar.mjs` y `compararCapturas.mjs` (D80, D82).

**Lo que ya no existe o cambió de forma:** el global `sitio-sabrina`, la ruta vieja
`/api/sitios/sabrina` (hoy es la API de Payload, 403 sin sesión), `sitios:copiar`, `clientas.theme` y
`obtenerSitioSabrina` se quitaron (D102). GraphQL está apagado (D111): no hay camino por GraphQL que
probar. `cms:seed` se niega con `NODE_ENV=production` salvo con `-- --forzar` (D112). Restaurar una
versión en borrador la restaura siempre como borrador, por el `POST /api/sitios/versions/<id>` propio
(D97). En los textos visibles se dice «cliente» (no «clienta») y el perfil de la persona dueña se llama
«Titular» (antes «Dueña»); los identificadores (`clienta`, `clientas.editar`) no cambian.

## Restricciones globales

Valen todas las del plan del proyecto 3 (`tareas.md`, "Restricciones globales"), con estos cambios:

- **Ninguna dependencia nueva.** La aplicación genérica usa las mismas versiones exactas que el
  `package.json` del sitio de Sabrina, de producción y de desarrollo (`@phosphor-icons/web`,
  `framer-motion`, `lenis`, `next`, `react`, `react-dom`, `@tailwindcss/postcss`, `@types/*`, `eslint`,
  `eslint-config-next`, `happy-dom`, `tailwindcss`, `typescript`, `vitest`) y los paquetes del
  workspace. El lockfile solo suma el importador nuevo (`pnpm install --offline`), y después
  `pnpm install --frozen-lockfile` pasa. `next/font/google` viene con Next. Si algo pide otra
  dependencia, se detiene y se informa.
- **Ningún componente escribe un color, un texto visible ni el orden de las secciones**, también en
  la aplicación genérica. Los pocos textos que la aplicación escribe porque no hay CMS del cual
  leerlos (el 404, la página de la vista previa que venció) viven en
  `sites/genericos/lib/textosDeLaAplicacion.ts` (DP13), como hace Sabrina con
  `lib/textosDeLaVistaPrevia.ts`; los `.tsx` no tienen ninguna excepción.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 el sitio de Sabrina de la
  rama y 3103 el de su punto de partida. Los sitios genéricos se abren como
  `http://<slug>.localhost:3102/`. Nunca 3001, 3002, 4001, 4002 ni 4010 (son de Fabricio), tampoco por
  omisión: todo `next start` lleva `CMS_URL=http://localhost:3101` en la misma línea (D99).
- **Bases:** solo `axs_verif_*`, borradas al terminar. Nunca `axs_cms`, `axs_cms_baseline` ni
  `axs_vista_previa`. Las variables de entorno van en la línea del comando; no se lee ningún `.env`.
  La carga inicial con `NODE_ENV=production` lleva `-- --forzar`:
  `NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar` (D112).
- **Valores nuevos de tipos enumerados:** se agregan en una migración y se usan en otra (Postgres).
  Toda migración generada se revisa con `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados, y se
  aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`. `migrate:down` revierte la tanda
  entera (D102): se mira `payload migrate:status` antes.
- **Toda tarea de diseño** sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`,
  y termina con capturas del muestrario que Fabricio aprueba antes de fusionar la rama: se guardan en
  `.superpowers/sdd/capturas/marca-personal/<tarea>/` y se listan en el informe, no se esperan para
  seguir.
- **Sabrina no cambia:** toda tarea que toque `packages/secciones`, `packages/cms-client` o el sitio de
  Sabrina corre al final la comparación del proyecto 3 (D80, D82): base `axs_verif_*` con la carga
  inicial; el punto de partida `e0a53ed` en un `git worktree` fuera del repo (su
  `pnpm install --frozen-lockfile --offline` y su `next build`) servido en 3103, la rama en 3100, el CMS
  de la rama en 3101; dos capturas del punto de partida y dos de la rama en la misma tanda con
  `capturar.mjs`; `node sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs --veredicto
  --bases <b1> <b2> --ramas <r1> <r2>` a 1440 y a 390 tiene que salir con 0 («Pasa»). Antes de creerle a
  una diferencia: borrar `.next` del sitio y comparar los `.woff2` de `.next/static/media` de los dos
  builds (D91, D99).
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/`.

## Cómo se capturan los sitios genéricos

**El muestrario** (lo arma la tarea 8) es una ruta de la aplicación genérica,
`/muestrario?tipo=<tipo>&variante=<variante>&paleta=<paleta>&contenido=<muestra|minimo|maximo|sinFotos>&estilo=<estilo>`,
que dibuja una sola sección con los fixtures de `packages/cms-client/src/fixtures/marcaPersonal.ts`,
sin pedir nada al CMS. Responde 404 salvo que la aplicación corra con `MUESTRARIO=1`, y solo en el host
sin slug (`localhost:3102`).

1. `MUESTRARIO=1 pnpm --filter @axs/genericos build`, después
   `CMS_URL=http://localhost:3101 DOMINIO_DE_SITIOS=localhost MUESTRARIO=1 pnpm --filter @axs/genericos exec next start --port 3102`
   en segundo plano (el muestrario no le pide nada al CMS, pero todo `next start` lleva `CMS_URL`, y el
   proxy lee `DOMINIO_DE_SITIOS` al arrancar; sin esa variable ningún host resuelve un slug y solo responde
   `/muestrario`, D49).
2. Por cada combinación pedida, con el script del proyecto 3 (no la herramienta de navegador del
   asistente, que renderiza al 90 %, D82):
   `PLAYWRIGHT_CORE=<carpeta de playwright-core 1.59.1> node sites/influencers/sabrina/pruebas/capturas/capturar.mjs --url "http://localhost:3102/muestrario?<parámetros>" --salida .superpowers/sdd/capturas/marca-personal/<tarea>/<tipo>-<variante>-<paleta>-<contenido>`.
   El script baja la página de a un alto de ventana, espera las fuentes y las fotos, emula menos
   movimiento y escribe `1440.png`, `390.png` y `marcador.txt` en la carpeta. Con movimiento: la misma
   línea con `--movimiento` y la carpeta terminada en `-con-movimiento`.
3. Cortar el proceso por su PID.

**Los sitios enteros** (tareas 8, 9, 9b y 16) siguen el procedimiento del proyecto 3 con la base
`axs_verif_capturas_genericos`, el CMS en 3101 y la aplicación en 3102, con `--url
http://<slug>.localhost:3102/`.

## Foco de revisión

1. **Un host nunca ve otro sitio:** `beto.localhost:3102/` muestra a `beto`; `beto.localhost:3102/s/ana`
   da 404 (el proxy rechaza toda ruta pedida que empiece con `/s/`); `sabrina.localhost:3102` da 404
   (molde a medida); `www.localhost:3102` y `localhost:3102` dan 404. Tareas 8 y 9.
2. **El token de vista previa de un sitio usado en otro host:** el CMS responde 401, la aplicación no
   enciende el modo borrador, borra la cookie y lleva a `/vista-previa/no-disponible` del host: nunca
   muestra el borrador de otro, y tampoco lo publicado en silencio (D90). La cookie no tiene `Domain`.
   Una redirección nunca lleva a una ruta `/s/...`. Tarea 9.
3. **Contenido de ejemplo por los caminos que no parecen publicar:** crear el sitio publicando
   (`POST /api/sitios` sin `draft=true`), guardar con `_status: "published"` y un `PATCH` sin
   `draft=true`: los tres se rechazan con los mensajes de texto de ejemplo. Restaurar una versión en
   borrador con textos de ejemplo (`POST /api/sitios/versions/<id>`) la deja como borrador y no toca lo
   publicado (D97). Una sección oculta con texto de ejemplo no impide publicar. Tarea 6.
4. **Lugares:** una persona del cliente (perfil Titular) no cambia `lugaresAdicionales`: por REST, 403 y
   el valor no cambia; con la API local, `overrideAccess: false` y su usuario, tampoco. Bajar el
   parámetro no despublica; la siguiente publicación se rechaza. Tarea 4.
5. **El endpoint público nunca devuelve una foto nula** en una sección de catálogo: lo publicado arma
   cada foto con `aMedioDto` (DP11); solo la vista previa admite `null`. Publicar sin la foto se
   rechaza. Tareas 1 y 5.
6. **La vista al costado de un sitio genérico solo la enmarca el panel** (`frame-ancestors` con
   `URL_DEL_PANEL`), ignora mensajes de otro origen y lee el slug del host, no del mensaje. Tarea 9b.

## Decisiones del plan

Se anotan en `decisiones.md` al ejecutar la tarea que las usa.

- **DP1. Nombres de variantes:** `portada`: `retratoAlCostado`, `fotoCompleta`; `galeria`: `mosaico`,
  `tira`; `enlaces`: `lista`, `columnas`; `cifras`: `franja`, `destacada`; `propuestas`:
  `destacadaYLista`, `filas`; `contenidos`: `tira`, `cuadricula`.
- **DP2. Familias:** `portada.*` portada; `galeria.mosaico` galeria; `galeria.tira` tira;
  `contenidos.tira` tira; `contenidos.cuadricula` galeria; `enlaces.*` enlaces; `cifras.*` cifras;
  `propuestas.*` ofertas. `portada` y `galeria` ya existen en `Familia` (las usan `sabrinaHero` y
  `sabrinaExperiencias`); se suman `tira`, `enlaces`, `cifras` y `ofertas`.
- **DP3. Claves desde el principio, molde de a poco.** Todas las claves (tipos, variantes, familias,
  paletas, íconos, molde) y los bloques nacen juntos en la tarea 1, así los enumerados de la base se
  migran una vez. `MOLDE_MARCA_PERSONAL` nace con los 7 tipos de catálogo que ya existen y la
  paleta `lapacho`; cada tarea de diseño le suma lo suyo. La portada entra como obligatoria y primera
  en la tarea 12.
- **DP4. Contexto de las reglas de publicación.** `incumplimientosDePublicacion` recibe un tercer
  parámetro, `contexto: ContextoDePublicacion`, y `avisosDeVistaPrevia` un quinto, el mismo. Lo arma
  `armarContextoDePublicacion` (`apps/cms/src/secciones/reglas/contexto.ts`, asíncrona: lee el
  parámetro y el cliente), que llaman el hook `reglasDePublicacion` (pasa a ser asíncrono) y
  `leerBorrador.ts`. Las dos funciones de reglas siguen siendo puras y sin Payload.
- **DP5. Ruta interna por slug.** `sites/genericos/proxy.ts` (el nombre de Next 16, como el de Sabrina)
  reescribe todo pedido a `/s/<slug><ruta>` con el slug del host, y da 404 a toda ruta pedida que ya
  empiece con `/s/`. Así cada sitio se cachea por slug y nadie pide un sitio por la ruta. El `matcher`
  deja afuera `/_next/` y `/muestrario/foto-*` (lo único de `public/`), y deja pasar `/robots.txt` y
  `/sitemap.xml`, que se reescriben como cualquier otra ruta (una exclusión por extensión los dejaría en
  404, D49). Sin `DOMINIO_DE_SITIOS`, ningún host resuelve un slug.
- **DP6. `SLUGS_RESERVADOS`** vive en `packages/cms-client/src/catalogo/reservados.ts` y lo reexporta
  `claves.ts`, así la aplicación lo importa de `@axs/cms-client/claves` sin traer Zod al proxy. Lo usan
  `clientas` (para rechazar) y la aplicación (para no resolver).
- **DP7. La plantilla marca los textos a reemplazar con `reemplazar("...")`,** que produce un valor
  marcado; `aplicarPlantilla` lo convierte en texto y `rutasAReemplazar` lista sus rutas, las de las
  secciones y las de los ajustes.
- **DP8. Fotos del muestrario y del sitio de muestra:** seis PNG de degradés sólidos en tonos neutros,
  generados una vez con `node:zlib` por un script del repo (`sites/genericos/pruebas/fotos.mjs`), de
  menos de 20 KB cada uno, en `sites/genericos/public/muestrario/foto-1.png` a `foto-6.png`. Nunca se
  publican. (Decía JPG: `node:zlib` sirve para PNG, no para JPEG.)
- **DP9. `generacion`** es un grupo de `sitios` con `nombre` y `marca`, `admin.hidden: true`, que va al
  final de los campos (después de las pestañas, así `INDICE_DE_LAS_PESTANAS` no cambia), con acceso de
  campo `create: reglaDeCampo("clientas.crear")` y `update: reglaDeCampo("clientas.editar")`. Lo escribe
  el hook de la plantilla en `beforeChange` (después del acceso de campo, que corre antes).
- **DP10. Tokens del catálogo.** `TOKENS_DEL_CATALOGO` son los 32 tokens que piden las secciones de
  catálogo y los básicos, más `acentoSuave` (las muestras del selector de paletas y la silueta) y
  `sombraCard`: `fondo`, `fondoAlterno`, `superficie`, `acento`, `acentoSuave`, `acentoTexto`, `texto`,
  `textoSecundario`, `textoTenue`, `borde`, `bordeTenue`, `sombraCard`, `sombraFigura`, `sombraAcento`,
  `textoSobreAcento`, `textoDeTarjeta`, `fondoTenido`, `fondoTenidoIntenso`, `fondoProposito`,
  `botonSecundarioBorde`, `botonSecundarioFondo`, `marcoFotoFin`, `aroSobreMi`, `sombraFotoSobreMi`,
  `destacadoInicio`, `destacadoFin`, `sombraDestacado`, `sombraTestimonio`, `franjaBorde`, `campoFondo`,
  `campoBorde`, `sombraFormulario`. De esos, 9 se derivan (`sombraCard`, `sombraFigura`,
  `sombraAcento`, `aroSobreMi`, `sombraFotoSobreMi`, `sombraDestacado`, `sombraTestimonio`,
  `sombraFormulario`, `botonSecundarioFondo`) y 23 más `tinteDeSombra` son la base. Una paleta de un
  molde genérico escribe solo esos 24 valores. Si al ejecutar la tarea 0 el detector encuentra otro
  token en uso, se suma y se anota.
- **DP11. La foto nula es solo de la vista previa.** `aMedioOSilueta(imagen, contexto)`
  (`contrato/comunes.ts`): con `contexto.vistaPrevia`, `aMedioOpcional`; sin, `aMedioDto` (lo de hoy).
  Toda foto de una sección de catálogo se arma con ella.
- **DP12. La base de la vista previa de los genéricos** es `URL_BASE_DE_VISTA_PREVIA_GENERICOS`, que
  tiene que llevar `{slug}` (en desarrollo, `http://{slug}.localhost:3102`); sin ella, la dirección del
  sitio (`https://<slug>.<DOMINIO_DE_SITIOS>`). `URL_BASE_DE_VISTA_PREVIA` sigue siendo solo de los
  sitios a medida, como hoy. El `{slug}` se reemplaza antes de validar; para `http://` valen
  `localhost`, `127.0.0.1` y `<algo>.localhost`.
- **DP13. Los textos escritos de la aplicación** viven en `sites/genericos/lib/textosDeLaAplicacion.ts`:
  `noEncontrado: "No encontramos este sitio."`, y los dos de la vista previa que venció, iguales a los
  de Sabrina (`TEXTOS_DE_LA_VISTA_PREVIA`). Un test exige que el archivo tenga solo esas tres claves y
  ningún em-dash.
- **DP14. Rutas de la aplicación** (a confirmar en la documentación de Next 16.4.6 con Context7 en la
  tarea 8): un layout raíz por grupo, como Sabrina (D108): `app/(sitio)/s/[slug]/layout.tsx` (pide el
  sitio), `app/(vista-previa)/s/[slug]/vista-previa/layout.tsx` (no le pide nada al CMS; todas las rutas
  de la vista previa, también las que no son páginas, viven debajo de él, como en Sabrina) y
  `app/(muestrario)/muestrario/layout.tsx`; el 404 en `app/global-not-found.tsx` con
  `experimental.globalNotFound` (sin layout común, `not-found.tsx` no alcanza, D108); `robots.txt` y
  `sitemap.xml` como rutas (`app/(sitio)/s/[slug]/robots.txt/route.ts` y `sitemap.xml/route.ts`): el
  `robots.ts` de metadatos solo vive en la raíz de `app/` y no sabría el slug.
- **DP15. Lo que comparten los dos sitios pasa al paquete**, sin cambiar lo que dibuja Sabrina:
  el escape de los datos estructurados (`jsonParaUnScript`, de `lib/metadatos.ts` de Sabrina, D109) a
  `packages/secciones/src/jsonParaUnScript.ts` (tarea 8) y `origenDelPanel` (de `lib/panel.ts`) a
  `packages/secciones/src/vistaPrevia/panel.ts` (tarea 9b), que se exporta por una entrada liviana
  propia, `@axs/secciones/panel`, y no por el barril `@axs/secciones/vista-previa` (que reexporta
  `VistaEnVivo`, de cliente): así los dos `proxy.ts` la importan sin traer nada más (D49). Cada una se muda
  con sus tests.
- **DP16. Lo que se copia de Sabrina a la aplicación genérica, a sabiendas** (D50): `LenisProvider`,
  `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts` y los handlers de `/vista-previa`, `/vista-previa/cerrar` y
  `/vista-previa/en-vivo/contenido`. Son de cada sitio (dependen del slug o de sus rutas) y el diseño (11)
  solo pide compartir las dos funciones de DP15. Cada copia lleva sus tests, iguales a los de Sabrina, y
  un comentario arriba que dice de dónde se copió.
- **DP17. El slug de un cliente es una etiqueta DNS** (D52, a confirmar por Fabricio): minúsculas sin
  tildes, dígitos y guion, de 1 a 63 caracteres, sin guion al principio ni al final
  (`^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$`). Lo valida `clientas.slug` en la tarea 7, la que lo vuelve
  subdominio.

### Mensajes

| Regla | `path` | Mensaje |
|---|---|---|
| Lugares | `secciones` | `Tu plan incluye <n> lugares y el sitio muestra <m> secciones. Ocultá <m - n> para publicar.` |
| Foto faltante | ruta de la foto | `Falta la foto en «<etiqueta>».` |
| Texto de ejemplo, en una sección | ruta del texto | `«<etiqueta de la sección>» todavía tiene el texto de ejemplo en «<campo>».` |
| Texto de ejemplo, en los ajustes | ruta del texto | `«<nombre de la parte del editor>» todavía tiene el texto de ejemplo en «<campo>».` |
| Lista con mínimo | ruta de la lista | `Esta lista necesita al menos <n> elementos.` (con 1, el de hoy: `Esta lista necesita al menos un elemento.`) |
| Destacado | ruta de la lista | `Solo una propuesta puede ir destacada.` / `Solo un enlace puede ir destacado.` |
| Slug reservado | `slug` | `Ese nombre está reservado. Elegí otro.` |
| Slug que no sirve de subdominio | `slug` | `Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del sitio.` |
| Molde con exclusiva | n/a (`Error` al cargar) | `Molde «<clave>»: un molde genérico no puede usar la sección exclusiva «<tipo>».` |
| Molde con un tipo sin variantes | n/a | `Molde «<clave>»: el tipo «<tipo>» no tiene variantes.` |
| Molde con una obligatoria repetida | n/a | `Molde «<clave>»: la obligatoria «<tipo>» está repetida.` |
| Molde con `alPrincipio` repetido | n/a | `Molde «<clave>»: el tipo de alPrincipio «<tipo>» está repetido.` |
| Molde con un mínimo imposible | n/a | `Molde «<clave>»: el mínimo de visibles (<n>) es mayor que la cantidad de tipos (<m>).` |
| Molde con el plan equivocado | n/a | `Molde «<clave>»: el plan no coincide con CLAVES_DE_MOLDE_GENERICO.` |
| Parámetro de lugares | `lugaresPorMolde.<molde>` | `Un sitio de este molde necesita entre <min> y <max> lugares.` |
| Lugares adicionales | `lugaresAdicionales` | `Tiene que ser un número entero, desde 0.` |

Los mensajes de `armarMolde` llevan el prefijo `Molde «<clave>»: ` que ya pone su función `fallo`.

---

## Fase 0: lo que el proyecto 3 dejó para antes del molde

### Task 0: Tokens del catálogo, `armarMolde` más estricto y guardias más finas

**Juicio:** integración. Lo publicado de Sabrina no cambia (las paletas de Sabrina siguen byte a byte).

Es lo que el cierre del proyecto 3 pide antes de armar los moldes 4 y 4b («Lo diferido») y el menor
M6 de su revisión final: hoy `BaseDePaleta` exige unos veinte colores que solo pintan exclusivas de
Sabrina (`bandaInicio`, `packFotoInicio`, `fondoReels`, `portadaBrillo`, `pie*`, ...).

**Files:**
- Modify: `packages/secciones/src/paletas/tipos.ts`, `paletas/armarPaleta.ts`, `paletas/index.ts`
- Modify: `packages/secciones/tests/paletas.test.ts` (se reescriben los dos tests que recorren
  `TOKENS_DE_PALETA` en toda paleta definida: «cada paleta tiene todos los tokens» y «los valores son
  colores válidos»; las de Sabrina con los 76, las genéricas con `TOKENS_DEL_CATALOGO`),
  `armarPaleta.test.ts`, `tokensDelSitio.test.ts`, `sinColoresEscritos.test.ts`, `clienteLiviano.test.ts`,
  `bandera.test.tsx` (indexa `paleta[texto]` con `TokenDePaleta`: pasa a `TokenDelCatalogo`, que es lo
  que pide la franja), `tests/soporte/guardias.ts`
- Modify: `sites/influencers/sabrina/lib/metadatos.ts` (`paletaDe` lee `PALETAS_DE_SABRINA`: con una clave
  que no es de Sabrina lanza `La paleta <clave> no es de este sitio.`, como hoy lanza con una sin valores)
  y todo lugar del sitio que necesite la paleta entera; `apps/cms/src/panel/campos/opcionesVisuales.ts` solo si el
  tipo nuevo de `PALETAS` lo pide
- Modify: `packages/cms-client/src/catalogo/moldes.ts`, `packages/cms-client/tests/catalogo.test.ts`
- Modify: `packages/secciones/README.md` (punto 3: qué paleta pone un sitio de un molde genérico)

**Interfaces:**
- Produces, en `tipos.ts` (`TOKENS_DE_PALETA` no cambia de contenido ni de orden):
  ```ts
  export const TOKENS_DEL_CATALOGO = [/* los 32 de DP10, en el orden de TOKENS_DE_PALETA */] as const satisfies readonly TokenDePaleta[];
  export type TokenDelCatalogo = (typeof TOKENS_DEL_CATALOGO)[number];
  export type PaletaDelCatalogo = Readonly<Record<TokenDelCatalogo, string>>;
  ```
- Produces, en `armarPaleta.ts` (`armarPaleta` y `BaseDePaleta` no cambian):
  ```ts
  export type TokenBaseDelCatalogo = Exclude<TokenDelCatalogo, TokenDerivado>; // los 23 de DP10
  export type BaseDelCatalogo = Readonly<Record<TokenBaseDelCatalogo | "tinteDeSombra", string>>;
  export function armarPaletaDelCatalogo(base: BaseDelCatalogo): PaletaDelCatalogo; // las mismas derivaciones
  ```
- Produces, en `index.ts`: `PALETAS: Readonly<Partial<Record<ClavePaleta, PaletaDelCatalogo>>>` (las de
  Sabrina entran tal cual: tienen todo); `PALETAS_DE_SABRINA: Readonly<Record<"sabrinaRosa" |
  "sabrinaAlternativa", Paleta>>`; `variablesDePaleta(paleta: PaletaDelCatalogo)` escribe las variables
  de los tokens que la paleta tiene, en el orden de `TOKENS_DE_PALETA` (para una de Sabrina, la salida
  es la de hoy carácter por carácter).
- Modifies `armarMolde` (D32): falla si un tipo tiene la lista de variantes vacía, si una obligatoria o un
  tipo de `alPrincipio` está repetido, o si `minimoDeVisibles` es mayor que la cantidad de tipos; con los
  mensajes de la tabla. `MOLDE_SABRINA` pasa.
- Modifies `COLOR_ESCRITO` (menor M2 del proyecto 3): suma `oklch(`, `oklab(`, `lab(`, `lch(`, `hwb(` y
  `color(` escritos, y los nombres `white` y `black` como valor entero de una cadena o dentro de un
  `color-mix(`. `color-mix(in srgb, var(--acento-suave) 40%, var(--superficie))` no es un color escrito.

- [x] **Step 1: Tests, en rojo:**
  - `TOKENS_DEL_CATALOGO es la lista de DP10 y cada uno está en TOKENS_DE_PALETA`.
  - `las secciones de catálogo y los básicos solo piden tokens del catálogo o del sitio`
    (`tokensDelSitio.test.ts`: todo `var(--x)` de `src/catalogo/` y `src/basicos/` está en
    `TOKENS_DEL_CATALOGO` o en `TOKENS_QUE_PONE_EL_SITIO`; hoy dice «de la paleta»).
  - `una paleta del catálogo se arma con su base`: `armarPaletaDelCatalogo` con los 24 valores de la
    base de la Rosa da exactamente los 32 tokens del catálogo de `PALETA_SABRINA_ROSA`.
  - `variablesDePaleta de una paleta de Sabrina no cambia` (el test byte a byte que ya existe sigue en
    verde sin tocarlo).
  - `cada paleta de cada molde tiene los tokens del catálogo` (reemplaza a «cada paleta tiene todos los
    tokens» para los moldes genéricos; los de Sabrina siguen exigiendo los 76).
  - En `catalogo.test.ts`: `un molde con un tipo sin variantes no se arma`, `con una obligatoria
    repetida tampoco`, `con alPrincipio repetido tampoco`, `con un mínimo mayor que sus tipos tampoco`,
    cada uno con su mensaje.
  - `el detector ve oklch, hsl, color-mix con un color y los nombres white y black`, y `no ve un
    color-mix de variables` (`sinColoresEscritos.test.ts`, con fragmentos de prueba).
  - `ningún archivo de src importa las guardias ni el dispositivo` (`clienteLiviano.test.ts`: ni
    `@axs/secciones/guardias`, ni `@axs/secciones/dispositivo`, ni una ruta a `tests/`; menor de la línea
    130 del registro del proyecto 3).
- [x] **Step 2: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/secciones exec vitest run` y `pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts`. Expected: FAIL.
- [x] **Step 3: Implementar.** Si el detector ampliado encuentra un color escrito en `src/` hoy, se
  detiene y se informa (no se toca lo que ve el público sin decidirlo).
- [x] **Step 4: Verde y suite completa.** Run: `pnpm test`.
- [x] **Step 5: Validar rompiendo:** un `var(--banda-inicio)` metido en `Franja.tsx` (falla el de tokens
  del catálogo), una derivación cambiada en `armarPaletaDelCatalogo`, `armarMolde` sin la comprobación
  del mínimo, un `oklch(0.7 0.1 20)` en una sección, un import de `@axs/secciones/guardias` en
  `src/basicos/Icono.tsx`.
- [x] **Step 6: Comparación de Sabrina** (Restricciones globales): «Pasa».
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(secciones): tokens del catálogo aparte de los de Sabrina y moldes más estrictos`

---

## Fase 1: el molde en el CMS

### Task 1: Claves, contrato y bloques del molde (una sola unidad)

**Juicio:** integración. Junta las que eran las tareas 1, 2 y 3 (D48): al pasar `TIPOS_DE_SECCION` a 13
tipos dejan de compilar `BLOQUE_POR_TIPO`, `MAPEADORES` e `ICONOS_DE_TIPO` (son `Record<TipoDeSeccion>`)
y fallan los tests que recorren los tipos, hasta que existen los esquemas y los bloques. Por eso es una
sola unidad, con la suite, el tipado y el lint al final y **un solo commit**. Los números 2 y 3 no se
usan; las tareas que siguen conservan su número. Se hace en tres partes, en este orden, sin commit entre
ellas: A (claves y molde), B (contrato) y C (bloques, ajustes y migraciones).

**Files, parte A (claves y molde):**
- Modify: `packages/cms-client/src/catalogo/claves.ts`, `catalogo/moldes.ts`, `catalogo/index.ts`,
  `catalogo/sabrina/molde.ts`
- Create: `packages/cms-client/src/catalogo/marcaPersonal/molde.ts`, `catalogo/reservados.ts`
- Modify: `packages/secciones/src/paletas/index.ts`; Create: `packages/secciones/src/paletas/marcaPersonal.ts`
- Modify: `apps/cms/src/collections/Sitios.ts` (`ETIQUETAS_DE_MOLDE`), `apps/cms/src/panel/textos.ts`
  (`axs.elegir.nombresDeIconos` de los íconos nuevos), `apps/cms/src/panel/editorDelSitio.ts`
  (`ICONOS_DE_TIPO` de los tipos nuevos)
- Modify: `packages/cms-client/tests/catalogo.test.ts` (la lista literal de `TIPOS_DE_CATALOGO` pasa a
  los 13; los dos tests del molde de Sabrina que exigen que liste todo `TIPOS_DE_SECCION`, el de sus tipos
  y el de su orden, pasan a comparar con la lista explícita de sus 12 tipos de hoy, porque Sabrina no
  ofrece `portada` ni `propuestas`, diseño 12)

**Files, parte B (contrato):**
- Modify: `packages/cms-client/src/contrato.ts` (las secciones nuevas, `sobreMi.imagen`,
  `AjustesSchema.molde`, `cabecera.logo`, `textosDePrecios`), `src/catalogo/esquemas.ts` (`PrecioSchema`,
  `RedSchema`, `ClaveMoldeSchema`), `src/esquemas.ts` (`MedioOSiluetaSchema`), `src/tipos.ts`
- Create: `packages/cms-client/src/fixtures/marcaPersonal.ts`
- Modify: `packages/cms-client/src/fixtures/index.ts`, `src/fixtures/contenidoDeSabrina.ts` (`ajustes.molde`,
  `cabecera.logo: null`, `textosDePrecios` vacíos)
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`aMedioOSilueta`, DP11),
  `contrato/armarContenido.ts` (`molde`, `cabecera.logo`, `textosDePrecios` en los ajustes),
  `bloques/sobreMi.ts` (su foto con `aMedioOSilueta`), `vistaPrevia/leerBorrador.ts` (`REEMPLAZOS` de los
  tres ajustes nuevos, D48)
- Modify: `packages/secciones/src/catalogo/sobreMi/FotoAlCostado.tsx` (con foto nula no dibuja la figura)
- Modify: `packages/cms-client/tests/contrato.test.ts`; `packages/secciones/tests/catalogo.test.tsx` (recorre
  los tipos de catálogo que tienen componente en `REGISTRO_DE_CATALOGO`, no todo `TIPOS_DE_CATALOGO`;
  `TEXTOS_A_LA_VISTA` pasa a parcial y el de `sobreMi` acepta `imagen: null`);
  `sites/influencers/sabrina/tests/paginaDelSitio.test.tsx` (el literal de `cabecera` suma `logo: null`);
  `apps/cms/tests/integracion/vista-previa.test.ts` y los tests del endpoint

**Files, parte C (bloques, ajustes y migraciones):**
- Create: `apps/cms/src/secciones/bloques/portada.ts`, `galeria.ts`, `enlaces.ts`, `cifras.ts`,
  `propuestas.ts`, `contenidos.ts`, y en `bloques/comunes.ts` la función `campoPrecio`
- Modify: `apps/cms/src/secciones/bloques/index.ts` (`BLOQUE_POR_TIPO`, `MAPEADORES`),
  `apps/cms/src/secciones/ajustes.ts` (`cabecera.logo`, `textosDePrecios`),
  `apps/cms/src/secciones/reglas/publicacion.ts` (`LISTAS_CON_MINIMO` con las listas nuevas),
  `apps/cms/src/collections/Sitios.ts` (`generacion`, DP9; `textosDePrecios` en
  `CAMPOS_DE_CADA_PARTE.secciones`)
- Create: dos migraciones: `<fecha>_marca_personal_valores` (valores nuevos de los enumerados
  existentes: molde, paleta, íconos) y `<fecha>_marca_personal_bloques` (tablas de los bloques, sus
  enumerados propios, `generacion`, `cabecera_logo`, `textos_de_precios`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, el mapa de importaciones
  si cambia
- Modify: `apps/cms/tests/unitarios/panel/editor-del-sitio.test.ts` (la pestaña «Secciones» suma
  `textosDePrecios`; fuera de las pestañas quedan `clienta`, `molde`, `nombre` y `generacion`),
  `apps/cms/tests/integracion/vista-en-vivo.test.ts` (la lista `identidad` del test «cada campo de sitios
  es un campo que llega o parte de la identidad» suma `generacion`),
  `apps/cms/tests/unitarios/secciones/bloques.test.ts` (sin cambios de texto: pasa cuando están los 13
  bloques)
- Create: `apps/cms/tests/integracion/bloques-de-marca-personal.test.ts`,
  `apps/cms/tests/unitarios/secciones/topes-de-los-fixtures.test.ts`

**Interfaces, parte A:**
- Produces, en `claves.ts`:
  - `TIPOS_DE_CATALOGO` suma, después de los 7 de hoy y en este orden, `portada`, `galeria`, `enlaces`,
    `cifras`, `propuestas`, `contenidos`.
  - Sus variantes (DP1) y familias (DP2); `Familia` suma `"tira" | "enlaces" | "cifras" | "ofertas"`.
  - `ETIQUETAS_DE_TIPO`: `portada: "Portada"`, `galeria: "Galería"`, `enlaces: "Enlaces"`,
    `cifras: "Cifras"`, `propuestas: "Propuestas"`, `contenidos: "Contenidos"`.
  - `CLAVES_DE_PALETA` suma `lapacho`, `banado`, `laguna`, `noche`; `ETIQUETAS_DE_PALETA`: «Lapacho»,
    «Bañado», «Laguna», «Noche».
  - `CLAVES_DE_MOLDE` suma `marcaPersonal`; `CLAVES_DE_MOLDE_GENERICO = ["marcaPersonal"] as const` y
    `ClaveMoldeGenerico`.
  - `ICONOS` suma, en orden alfabético, `calendar-blank`, `chart-line-up`, `eye`, `play`,
    `shopping-bag` (los demás que eligen las secciones nuevas ya están: `instagram-logo`, `tiktok-logo`,
    `youtube-logo`, `spotify-logo`, `facebook-logo`, `link`, `storefront`, `microphone`, `camera`,
    `map-pin`, `envelope-simple`, `image`). Nombres en el panel: «Calendario», «Gráfico que sube», «Ojo»,
    «Reproducir», «Bolsa de compras». `play` es elegible (las cifras) y además lo usa la silueta, como
    `image`. Los íconos que solo dibujan los componentes y la persona no elige (`user`, `caret-left`,
    `caret-right`, `arrow-up-right`) no van en `ICONOS`, como `warning-circle` hoy (D49, corrige D46).
    Todos existen en Phosphor web 2.1.2 (comprobado).
  - `REDES = ["instagram", "tiktok", "youtube", "otra"] as const`.
  - Reexporta `SLUGS_RESERVADOS` y `esSlugReservado` de `reservados.ts` (DP6).
- Produces, en `moldes.ts`:
  ```ts
  export type PlanDelMolde = "generico" | "aMedida";
  // Molde suma: plan: PlanDelMolde
  export function esTipoExclusivo(tipo: TipoDeSeccion): boolean; // no está en TIPOS_DE_CATALOGO
  export function esMoldeGenerico(clave: unknown): clave is ClaveMoldeGenerico;
  ```
  `armarMolde` suma dos comprobaciones: un molde `generico` que lista un tipo exclusivo lanza, y el
  `plan` tiene que coincidir con `CLAVES_DE_MOLDE_GENERICO` (los dos mensajes de la tabla).
  `MOLDE_SABRINA.plan = "aMedida"`. `MOLDES` suma `marcaPersonal: armarMolde(MOLDE_MARCA_PERSONAL)`.
- Produces: `MOLDE_MARCA_PERSONAL` (DP3): `plan: "generico"`, los 7 tipos de catálogo de hoy con sus
  variantes (`faq: ["acordeon", "abierta"]`), `paletas: ["lapacho"]`, `estilos: ["suave",
  "sin-animacion"]`, `obligatorias: []`, `alPrincipio: []`, `minimoDeVisibles: 3`.
- Produces, en `reservados.ts`: `SLUGS_RESERVADOS = ["www", "api", "cms", "panel", "admin", "app",
  "axs", "mail", "static", "vista-previa", "s", "muestrario"]` y `esSlugReservado(slug: string):
  boolean` (sin distinguir mayúsculas). `s` y `muestrario` se suman a la lista del diseño porque son
  rutas de la aplicación.
- Produces: `ETIQUETAS_DE_MOLDE.marcaPersonal = "Marca personal"` en `Sitios.ts`, e `ICONOS_DE_TIPO` en
  `editorDelSitio.ts`: `portada: "identification-card"`, `galeria: "images"`, `enlaces: "link"`,
  `cifras: "chart-bar"`, `propuestas: "tag"`, `contenidos: "play-circle"` (existen en Phosphor 2.1.2).
- Produces: `PALETAS.lapacho = armarPaletaDelCatalogo(BASE_LAPACHO)` con estos valores de partida (la
  tarea 10 los cierra; los pares del test de contraste pasan AA con ellos):

  | Token | Valor | Token | Valor |
  |---|---|---|---|
  | `fondo` | `#FBF6F8` | `fondoTenido` | `#F8EEF2` |
  | `fondoAlterno` | `#F5ECF0` | `fondoTenidoIntenso` | `#F3E1E9` |
  | `superficie` | `#FFFFFF` | `fondoProposito` | `#F8EEF2` |
  | `acento` | `#B0306A` | `botonSecundarioBorde` | `#D9C2CD` |
  | `acentoSuave` | `#F6DCE7` | `marcoFotoFin` | `#F6DCE7` |
  | `acentoTexto` | `#9A2A5C` | `destacadoInicio` | `#FFFFFF` |
  | `texto` | `#2A1E26` | `destacadoFin` | `#FBF1F5` |
  | `textoSecundario` | `#5A4652` | `franjaBorde` | `#EADBE2` |
  | `textoTenue` | `#6E5A66` | `campoFondo` | `#FFFFFF` |
  | `borde` | `#E6D6DE` | `campoBorde` | `#E0CCD6` |
  | `bordeTenue` | `#F0E4EA` | `tinteDeSombra` | `#5A2A40` |
  | `textoSobreAcento` | `#FFFFFF` | `textoDeTarjeta` | `#2A1E26` |

**Interfaces, parte B:**
- Produces, en `src/esquemas.ts`: `MedioOSiluetaSchema = MedioSchema.nullable()`.
- Produces, en `src/catalogo/esquemas.ts`:
  ```ts
  export const ClaveMoldeSchema = z.enum(CLAVES_DE_MOLDE);
  export const RedSchema = z.enum(REDES);
  export const PrecioSchema = z.object({ monto: z.number().int().positive().nullable(), desde: z.boolean() });
  ```
- Produces, en `src/contrato.ts`, junto a las de catálogo de hoy y en `SeccionSchema` en el orden de
  `TIPOS_DE_SECCION` (cada campo con su tipo; sin tipo escrito, `z.string()`):
  ```ts
  export const SeccionDePortadaSchema;    // copete: string | null; titulo: string; bajada: string; botonPrincipal: BotonSchema; botonSecundario: BotonSchema | null; imagen: MedioOSiluetaSchema
  export const SeccionDeGaleriaSchema;    // titulo: string | null; fotos: { imagen: MedioOSiluetaSchema; leyenda: string | null }[]
  export const SeccionDeEnlacesSchema;    // titulo: string | null; bajada: string | null; enlaces: { texto: string; icono: IconoSchema; accion: AccionSchema; destacado: boolean }[]
  export const SeccionDeCifrasSchema;     // titulo: string | null; cifras: { valor: string; etiqueta: string; icono: IconoSchema | null }[]; nota: string | null
  export const SeccionDePropuestasSchema; // titulo: string; bajada: string | null; propuestas: { nombre: string; descripcion: string; incluye: string[]; precio: PrecioSchema | null; destacada: boolean; boton: BotonSchema | null }[]
  export const SeccionDeContenidosSchema; // titulo: string; bajada: string | null; piezas: { portada: MedioOSiluetaSchema; titulo: string; red: RedSchema; accion: AccionEnlaceSchema }[]
  ```
  `SeccionDeSobreMiSchema.imagen` pasa a `MedioOSiluetaSchema` (es la única foto de las de catálogo de
  hoy). Las exclusivas de Sabrina no cambian.
- Modifies `AjustesSchema`: suma `molde: ClaveMoldeSchema`; `cabecera: z.object({ boton: BotonSchema, logo:
  MedioSchema.nullable() })`; `textosDePrecios: z.object({ desde: z.string(), aConsultar: z.string() })`.
  `armarAjustes` arma `molde` con el del sitio, `logo` con `aMedioOpcional` y los textos con `?? ""`.
- Modifies, en `leerBorrador.ts`: `REEMPLAZOS` (un `{ [G in keyof Ajustes]: ... }`, que no compila sin los
  grupos nuevos) suma `molde: (_armado, sitio) => sitio.molde` (el del sitio, nunca uno inventado),
  `textosDePrecios: () => ({ desde: "", aConsultar: "" })`, y `cabecera` suma `logo: null`.
- Produces, en `contrato/comunes.ts` (DP11): `aMedioOSilueta(imagen: unknown, contexto: ContextoDeArmado):
  Medio | null`.
- Produces, en `fixtures/marcaPersonal.ts`: por cada tipo del molde, `seccionesDeMuestra`,
  `seccionesMinimas` (el mínimo de cada lista, sin opcionales), `seccionesMaximas` (cada lista y cada
  texto en su tope) y `seccionesSinFotos`; y `contenidoDeRocio: ContenidoDeSitio` (el sitio de
  muestra, sección 13 del diseño), que crece con cada tarea de diseño. Las fotos son las de DP8 por
  dirección relativa (`/muestrario/foto-<n>.png`; `MedioSchema.url` es `z.string()` y la acepta); las
  crea la tarea 8.

**Interfaces, parte C:**
- Produces: `BLOQUE_PORTADA`, `BLOQUE_GALERIA`, `BLOQUE_ENLACES`, `BLOQUE_CIFRAS`, `BLOQUE_PROPUESTAS`,
  `BLOQUE_CONTENIDOS` con `bloqueDe`, los campos y topes de la sección 8 del diseño (`maxLength` en cada
  texto, `maxRows` en cada lista; los mínimos los pone la regla de la tarea 5, no `minRows`, para que un
  borrador pueda quedar a medias; los campos que el contrato da como `string | null` no son `required`,
  `enlaces.titulo` incluido), y su mapeador `aContrato<Tipo>`, que arma cada foto con `aMedioOSilueta`.
- Produces, en `comunes.ts`: `campoPrecio(nombre = "precio"): GroupField` (`monto` número entero
  positivo opcional, `desde` casilla).
- `BLOQUES` suma los 6 en el orden de `TIPOS_DE_SECCION`.
- Produces, en `ajustes.ts`: `cabecera.logo` (`campoImagen("logo", false)`, con
  `admin.condition` que lo muestra solo si el molde del sitio es genérico, D40) y el grupo
  `textosDePrecios` con `desde` («Desde») y `aConsultar` («A consultar»), `campoTexto` de 20, `required`, y
  `admin.condition` que los muestra y los pide solo si el molde ofrece `propuestas` (Payload no valida un
  campo cuya condición no se cumple: Sabrina publica sin ellos; un test lo ata). `CAMPOS_DE_CADA_PARTE.secciones`
  pasa a `["secciones", "textosDePrecios"]`.
- `LISTAS_CON_MINIMO` suma `galeria: "fotos"`, `enlaces: "enlaces"`, `cifras: "cifras"`,
  `propuestas: "propuestas"` y `contenidos: "piezas"` (`portada` no tiene listas). `propuestas[].incluye`
  no se declara en `LISTAS_SIN_MINIMO`: está dentro de otra lista, el test de listas mira solo el primer
  nivel y una entrada ahí lo haría fallar (D48). La tarea 5 les pone su mínimo.

- [x] **Step 1: Tests de la parte A, en rojo** (`packages/cms-client/tests/catalogo.test.ts`):
  - `las variantes y familias nuevas son las de DP1 y DP2`.
  - `un molde genérico no puede listar una exclusiva`: `armarMolde` con `sabrinaPilares` y
    `plan: "generico"` lanza con el mensaje de la tabla; con `plan: "aMedida"`, no.
  - `el plan del molde coincide con la lista de moldes genéricos`.
  - `el molde de Sabrina es a medida` y `el de marca personal es genérico`.
  - `el molde de marca personal nace con los siete de catálogo, lapacho y mínimo 3`.
  - `los slugs reservados se reconocen sin importar mayúsculas`: `WWW`, `Panel`, `vista-previa`, `S`.
  - `ninguna etiqueta nueva tiene em-dash`.
  - En `packages/secciones`: `cada paleta de cada molde tiene los tokens del catálogo` (de la tarea 0)
    cubre `lapacho`; el test de contraste existente también.
  - En `apps/cms`: el test de que cada ícono de `ICONOS` existe en Phosphor
    (`tests/unitarios/panel/opciones-visuales.test.ts`) cubre los nuevos sin cambios.
- [x] **Step 2: Tests de la parte B, en rojo:**
  - `cada sección nueva cumple su esquema con muestra, mínimo, máximo y sin fotos`.
  - `una sección de catálogo acepta una foto nula y una exclusiva no`: `sobreMi` con `imagen: null`
    pasa; `sabrinaPack` con `imagen: null` falla.
  - `una acción de contenidos solo puede ser un enlace https`.
  - `un precio sin monto es a consultar`: `{ monto: null, desde: false }` pasa; `monto: 0` y
    `monto: 1.5` fallan.
  - `los enlaces pueden ir sin título` (`titulo: null` pasa).
  - `los ajustes dicen el molde`: `contenidoDeSabrina.ajustes.molde` es `sabrina`.
  - `los fixtures no tienen em-dash`.
  - En el CMS: `lo publicado nunca trae una foto nula` (un sitio publicado cuyo archivo cambió de
    dueño, D74, sale con la `url` vacía como hoy, no con `null`), `la vista previa de un sobre mí sin
    foto trae null` (antes quedaba afuera como incompleta), y en `vista-previa.test.ts` `un borrador con
    la cabecera a medias sigue dando el molde del sitio, el logo nulo y los textos de precios vacíos`.
  - En el paquete: `sobre mí sin foto se dibuja sin la figura y sin lanzar`.
- [x] **Step 3: Tests de la parte C, en rojo** (cada uno con su propio sitio, molde `marcaPersonal`):
  - `un borrador guarda cada bloque nuevo con su contenido de muestra` (`PATCH ?draft=true` y
    `ultimaVersionDe` lo trae igual).
  - `un bloque fuera del molde no se guarda`: con `conElTipoFueraDelMolde`
    (`tests/soporte/moldeSinTipo.ts`) sobre `galeria`, el borrador da 400 con el mensaje de la regla 1 del
    proyecto 3 (no depende de que `galeria` todavía no esté en el molde, que deja de ser cierto en la 12).
  - `los topes de cada texto nuevo valen en borrador` (un carácter de más da 400).
  - `los fixtures máximos están en los topes de los bloques` (`topes-de-los-fixtures.test.ts`: recorre
    `seccionesMaximas` y compara cada texto con el `maxLength` y cada lista con el `maxRows` de su campo
    en el bloque: ni uno menos ni uno más).
  - `generacion no la escribe una persona del cliente`: `PATCH` de la Titular con `generacion` da 200 sin
    cambiarla.
  - `el logo y los textos de precios no se piden en un sitio de Sabrina` (se publica sin ellos) y `el
    contrato trae el logo nulo y los textos vacíos`.
- [x] **Step 4: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms-client exec vitest run`, `pnpm --filter @axs/secciones exec vitest run` y
  los archivos nuevos del CMS. Expected: FAIL.
- [x] **Step 5: Implementar las partes A, B y C, en ese orden.**
- [x] **Step 6: Migraciones** con `payload migrate:create` contra una base `axs_verif_marca_personal`
  propia con todas las anteriores aplicadas. Si Payload genera una sola migración que agrega un valor
  a un enumerado existente y lo usa (por ejemplo, como valor por defecto), separarla en dos. Aplicar,
  revertir y volver a aplicar. Después `migrate:create` dice «No schema changes detected». Regenerar
  `payload-types.ts` (`payload generate:types`) y el mapa de importaciones si hace falta.
- [x] **Step 7: Verde, suite completa y tipado.** Run: `pnpm test` y `pnpm typecheck`. El sitio de Sabrina
  compila: `FotoAlCostado` recibe ahora `Medio | null`; hasta la tarea 11, con `null` omite la figura (no
  lanza: lanzar dejaría muerta la vista al costado, D92), con un comentario que remite a la tarea 11.
- [x] **Step 8: Validar rompiendo:** quitar la comprobación de exclusivas de `armarMolde`; dejar
  `MOLDE_SABRINA` sin `plan`; quitar un slug de la lista; dejar `sobreMi.imagen` no nula; aceptar
  `http://` en contenidos; armar lo publicado con `aMedioOpcional`; quitar `molde` de `REEMPLAZOS`; quitar
  un `maxLength`; quitar el acceso de campo de `generacion`; quitar la condición de `textosDePrecios`.
- [x] **Step 9: Comparación de Sabrina:** «Pasa».
- [x] **Step 10: `pnpm lint` y un solo commit.**
  `feat(marca-personal): claves, contrato y bloques del molde de marca personal`

---

### Task 4: Lugares

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (grupo `lugaresPorMolde`)
- Modify: `apps/cms/src/collections/Clientas.ts` (`lugaresAdicionales`)
- Create: `apps/cms/src/secciones/lugares.ts`, `apps/cms/src/secciones/reglas/contexto.ts` (DP4)
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts`, `reglas/hooks.ts` (el hook pasa a ser
  asíncrono), `vistaPrevia/avisos.ts` y `vistaPrevia/leerBorrador.ts` (los avisos con el contexto: la
  función que arma los avisos de la vista previa pasa de síncrona a asíncrona, porque arma el contexto)
- Create: migración `<fecha>_lugares` (columnas nuevas)
- Create: `apps/cms/tests/unitarios/secciones/lugares.test.ts`, `apps/cms/tests/integracion/lugares.test.ts`
- Modify: el unitario de las reglas de publicación del proyecto 3 (las llamadas suman el contexto) y
  `apps/cms/tests/unitarios/secciones/avisos.test.ts` (las llamadas suman el quinto parámetro)

**Interfaces:**
- Produces, en `Parametros.ts`: `LUGARES_INICIALES: Readonly<Record<ClaveMoldeGenerico, number>> = {
  marcaPersonal: 5 }`; un campo por molde genérico dentro del grupo `lugaresPorMolde`, entero,
  `required`, `defaultValue` el inicial, `min` el `minimoDeVisibles` del molde y `max` la cantidad de
  tipos del molde, calculados de `MOLDES` al cargar la configuración (hoy 3 y 7; 3 y 13 cuando la tarea
  14 complete el molde), con la validación en español antes que la de Payload (como
  `validarCantidadDeHoras`); y `lugaresDeMolde(payload: Payload, molde: ClaveMoldeGenerico, req?:
  PayloadRequest): Promise<number>` (lee el global como sistema, con `overrideAccess: true` y la `req`
  si la hay, como `horasDeClaveProvisoria`).
- Produces, en `lugares.ts`:
  ```ts
  export async function lugaresDelSitio(payload: Payload, sitio: { molde: unknown; clienta: unknown }, req?: PayloadRequest): Promise<number | null>; // null si el molde no es genérico
  export function contarLugaresUsados(secciones: ReadonlyArray<{ visible?: boolean | null }>): number;
  ```
- Produces, en `reglas/contexto.ts`: `ContextoDePublicacion = { lugares: number | null; plantilla: null;
  generacion: null }` y `armarContextoDePublicacion(payload, datos, req?): Promise<ContextoDePublicacion>`.
  El tipo `Plantilla` nace en la tarea 6: hasta entonces `plantilla` y `generacion` se declaran `null`, y
  la 6 los amplía a `Plantilla | null` y `{ nombre: string; marca: string } | null` (D49).
- Modifies: `incumplimientosDePublicacion(datos, molde, contexto)` suma la regla de lugares;
  `avisosDeVistaPrevia(datos, molde, campos, bloques, contexto)`.
- `lugaresAdicionales` en `clientas`: número entero, `defaultValue: 0`, `min: 0`, `validate` con el
  mensaje de la tabla, etiqueta «Secciones adicionales del plan», descripción «Lugares que suma este
  cliente a los de su molde. Lo edita Axs.», acceso de campo `create: reglaDeCampo("clientas.crear")` y
  `update: reglaDeCampo("clientas.editar")`, como `maximoDePersonas`.

- [x] **Step 1: Tests unitarios, en rojo:** `una sección oculta no ocupa lugar`, `la portada ocupa
  lugar`, `con 5 lugares, 6 visibles es un incumplimiento con el mensaje de la tabla`, `con lugares
  null no hay límite`.
- [x] **Step 2: Tests de integración, en rojo:**
  - `un borrador con más visibles que lugares se guarda` y `no se publica` (400 con el mensaje).
  - `los lugares adicionales suman`: con `lugaresAdicionales: 1`, 6 visibles se publican.
  - Foco 4: `una persona del cliente no cambia sus lugares adicionales` (REST: 403 y sin cambio; API
    local con `overrideAccess: false` y su usuario: sin cambio) y `Axs sí`. La segunda barrera (el acceso
    de campo) tiene su test aislado, con la forma del de `maximoDePersonas` si existe.
  - Foco 4: `bajar el parámetro no despublica`: publicado con 5, parámetro a 4, `publicadoDe` igual;
    publicar de nuevo da 400.
  - `el parámetro rechaza menos que el mínimo del molde y más que sus tipos`, con el mensaje; los topes
    se leen de `MOLDES.marcaPersonal` (cantidad de tipos y `minimoDeVisibles`), no de un número escrito,
    porque crecen en las tareas 12 a 14.
  - `Sabrina no tiene límite de lugares`: un sitio de molde `sabrina` publica con sus 12 visibles.
  - `la vista previa avisa los lugares` (el aviso con el mismo mensaje).
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Migración contra una base `axs_verif_*`, aplicar, revertir, aplicar.
- [x] **Step 5: Verde y suite completa.**
- [x] **Step 6: Validar rompiendo:** contar las ocultas, no sumar los adicionales, quitar el acceso de
  campo, correr la regla también en borrador (falla el de borrador).
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): lugares por molde y lugares adicionales por cliente`

---

### Task 5: Reglas extendidas y slugs reservados

**Juicio:** integración.

Foto faltante, listas con mínimo, destacados de propuestas y enlaces, y los slugs reservados.

**Files:**
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts`, `apps/cms/src/collections/Clientas.ts`
- Create: `apps/cms/tests/integracion/reglas-de-marca-personal.test.ts`; Modify:
  `apps/cms/tests/unitarios/secciones/reglasDePublicacion.test.ts` (los `it.each(Object.entries(LISTAS_CON_MINIMO))`
  y las rutas `${tipo}.${campo}` pasan a la forma nueva sin cambiar lo que afirman)

**Interfaces:**
- `LISTAS_CON_MINIMO` pasa a `Readonly<Partial<Record<TipoDeSeccion, { campo: string; minimo: number }>>>`:
  las de hoy con `minimo: 1`; `galeria` 3, `enlaces` 1, `cifras` 2, `propuestas` 1, `contenidos` 2
  (diseño, sección 8). El mensaje con 1 es el de hoy.
- La regla de foto faltante recorre con `recorrerCampos` los campos `upload` a `medios` con `required:
  true` de las secciones visibles **de catálogo** (`TIPOS_DE_CATALOGO`; las exclusivas siguen con lo que
  pide Payload) y nombra la sección con `etiquetaDe`.
- La regla 6 suma `propuestas.propuestas[].destacada` y `enlaces.enlaces[].destacado`.
- `clientas.slug`: `validarSlug` (en `Clientas.ts`), un `validate` que rechaza `esSlugReservado` con el
  mensaje de la tabla. La tarea 7 le suma la forma de etiqueta DNS.

- [x] **Step 1: Tests, en rojo:**
  - `una galería con 2 fotos no se publica`, `con 3 sí`; `cifras con 1 no`, `con 2 sí`.
  - `dos propuestas destacadas no se publican`, `dos enlaces destacados tampoco`.
  - `una sección visible sin foto no se publica` con el mensaje; `oculta, sí` (la regla no la juzga; Payload sí pide la foto, D57).
  - Foco 5: `el endpoint público nunca devuelve una foto nula`: publicar sin foto falla con `Falta la
    foto en «...»`; lo publicado sigue con su foto; un archivo que cambió de dueño sale con la `url`
    vacía (D74), nunca `null`.
  - `un cliente no puede llamarse www ni panel` (400 con el mensaje).
  - Una barrera, un test: `al publicar, Payload también exige la foto` con el hook quitado por
    `vi.spyOn`, como en el proyecto 3.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.** Los tests de la regla 10 del proyecto 3 siguen afirmando lo mismo
  (solo cambia cómo leen `LISTAS_CON_MINIMO`).
- [x] **Step 5: Validar rompiendo:** ignorar el mínimo de una lista, mirar fotos de secciones ocultas,
  quitar `vista-previa` de los reservados.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): reglas de fotos, mínimos, destacados y nombres reservados`

---

### Task 6: La plantilla y nada de ejemplo al público

**Juicio:** integración, con una parte de diseño (el texto de la plantilla sigue las reglas anti-IA,
sección 6).

**Files:**
- Create: `packages/cms-client/src/catalogo/plantillas.ts`, `catalogo/marcaPersonal/plantilla.ts`
- Create: `apps/cms/src/secciones/plantilla.ts` (hook)
- Modify: `apps/cms/src/collections/Sitios.ts` (el hook en `beforeChange`),
  `apps/cms/src/secciones/reglas/publicacion.ts` (la regla `reglaDelTextoDeEjemplo`, que arma los
  mensajes), `reglas/contexto.ts` (amplía `plantilla` y `generacion`)
- Modify: `packages/cms-client/src/catalogo/index.ts` (exporta `PLANTILLAS`, `PLANTILLA_MARCA_PERSONAL`,
  `aplicarPlantilla`, `reemplazar`, `rutasAReemplazar`, `textosQueSiguenDeEjemplo` y sus tipos; `src/index.ts`
  ya reexporta el catálogo)
- Create: `packages/cms-client/tests/plantilla.test.ts`, `apps/cms/tests/integracion/plantilla.test.ts`,
  `apps/cms/tests/unitarios/secciones/textoDeEjemplo.test.ts`

**Interfaces:**
- Produces, en `plantillas.ts`:
  ```ts
  export function reemplazar(texto: string): TextoAReemplazar;      // DP7
  export interface Plantilla { molde: ClaveMolde; ajustes: PlantillaDeAjustes; secciones: readonly PlantillaDeSeccion[] }
  export function aplicarPlantilla(plantilla: Plantilla, datos: { nombre: string; marca: string }): DatosDeSitioNuevo; // reemplaza {nombre} y {marca}, quita las marcas
  export function rutasAReemplazar(plantilla: Plantilla): readonly string[]; // "secciones[portada].titulo", "secciones[testimonios].testimonios[].cita", "seo.descripcion"
  export function textosQueSiguenDeEjemplo(datos: Record<string, unknown>, plantilla: Plantilla, generacion: { nombre: string; marca: string }): ReadonlyArray<{ ruta: string; campo: string }>; // secciones visibles y ajustes; ruta en la forma de Payload ("secciones.2.titulo", "seo.titulo")
  export const PLANTILLAS: Readonly<Partial<Record<ClaveMolde, Plantilla>>>;
  ```
  Es pura y no conoce `Incumplimiento` ni los nombres del panel, que son del CMS (D49). La regla
  `reglaDelTextoDeEjemplo(datos, contexto): Incumplimiento[]` vive en `apps/cms/src/secciones/reglas/publicacion.ts`:
  llama a `textosQueSiguenDeEjemplo` y arma cada mensaje con `etiquetaDe` (una sección) o con
  `ETIQUETAS_DE_LAS_PARTES` (`panel/editorDelSitio.ts`, un ajuste), y la etiqueta del campo. Sin
  `contexto.plantilla` o sin `contexto.generacion`, no da nada.
- Produces: `PLANTILLA_MARCA_PERSONAL` con las secciones que el molde tiene en ese momento (D15: las
  visibles de la plantilla son, al completarse el molde, portada, sobre mí, propuestas, testimonios y
  contacto; hasta la tarea 12, las 7 de hoy con 3 visibles: sobre mí, testimonios y contacto) y sus
  ajustes: la primera paleta del molde, `suave`, y los textos de SEO, pie, cabecera, botón flotante y
  datos de contacto. Son `aReemplazar` los que hablan del cliente (D39): `seo.titulo`,
  `seo.descripcion`, `pie.descripcion`, `datosDeContacto.whatsapp`, `datosDeContacto.ubicacion`,
  `datosDeContacto.localidad`; `aceptable`, los rótulos (`cabecera.boton.texto` «Escribime»,
  `textosDePrecios`, los rótulos del formulario de contacto, los mensajes de WhatsApp de los botones).
  `pie.enlaces` nace vacío (`[]`): una red inventada en el pie se publicaría como del cliente, y
  `LISTAS_SIN_MINIMO` ya deja publicar el pie sin enlaces (D51).
- Produces, en `apps/cms/src/secciones/plantilla.ts`: `llenarConLaPlantilla: CollectionBeforeChangeHook`
  (en `create`, si `secciones` viene vacía o ausente y el molde tiene plantilla, aplica la plantilla con
  `nombre` del sitio y `marca` de `data.generacion?.marca ?? data.nombre` y guarda `generacion`). Va en
  `beforeChange` después de `soloAxsCambiaMoldeYClienta` y antes de `reglasDeCadaGuardado`, así las
  reglas de cada guardado juzgan el sitio ya lleno. **No toca `_status`** (D38): Axs crea el sitio con
  «Guardar borrador» (`POST /api/sitios?draft=true`); crearlo publicando lo rechazan las reglas de
  publicación con los mensajes de texto de ejemplo y de foto faltante.
- `ContextoDePublicacion` pasa a `{ lugares: number | null; plantilla: Plantilla | null; generacion: {
  nombre: string; marca: string } | null }`, y `armarContextoDePublicacion` llena `plantilla`
  (`PLANTILLAS[molde]`) y `generacion` (la del documento).

- [x] **Step 1: Tests de la plantilla, en rojo** (`packages/cms-client/tests/plantilla.test.ts`, la
  comparación; `apps/cms/tests/unitarios/secciones/textoDeEjemplo.test.ts`, los mensajes):
  - `la plantilla tiene una sección por tipo del molde y cumple el contrato después de aplicarla`.
  - `el pie de la plantilla nace sin enlaces`.
  - `aplicar reemplaza nombre y marca` y `no deja marcas`.
  - `ningún texto de la plantilla tiene em-dash ni verbos de relleno` (lista: elevá, potenciá,
    revolucioná, impulsá, transformá).
  - `los testimonios, cifras y propuestas son a reemplazar` (recorre sus rutas).
  - `un texto cambiado deja de ser de ejemplo`, `un testimonio sin tocar es un incumplimiento`,
    `una sección oculta no se revisa`, `los rótulos aceptables no son incumplimientos`, `un texto de
    ejemplo en los ajustes es un incumplimiento con el nombre de su parte` («Buscadores»).
- [x] **Step 2: Tests de integración, en rojo:**
  - `crear un sitio sin secciones lo llena con la plantilla` (con `?draft=true`): el borrador tiene las
    secciones, el nombre puesto y `generacion` guardada; `publicadoDe` es `null`.
  - `crear un sitio con secciones no usa la plantilla`.
  - `la plantilla pasa las reglas de cada guardado` (molde, largos, archivos).
  - `un sitio recién creado no se publica` con los mensajes de texto de ejemplo y de foto faltante.
  - Foco 3: `con texto de ejemplo no se publica por ningún camino`: crear publicando, `_status:
    "published"`, `PATCH` sin `draft=true`; y `restaurar una versión en borrador con texto de ejemplo
    la deja como borrador` (`POST /api/sitios/versions/<id>`, D97).
  - `cambiando los textos y poniendo las fotos se publica`.
  - `un sitio sin generacion no revisa textos de ejemplo` (Sabrina).
  - `la vista previa avisa los textos de ejemplo y las fotos que faltan`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Escribir la plantilla e implementar.** Anotar en `decisiones.md` qué campos quedaron
  `aceptable` y por qué.
- [x] **Step 5: Verde y suite completa.**
- [x] **Step 6: Validar rompiendo:** revisar las ocultas, comparar sin reemplazar los marcadores, que
  el hook corra también en `update`, no mirar los ajustes.
- [x] **Step 7: Comparación de Sabrina** (la tarea toca `packages/cms-client`): «Pasa».
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): un sitio nace de la plantilla de su molde y no se publica con texto de ejemplo`

---

### Task 7: La dirección de cada sitio genérico

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/contrato/armarContenido.ts` (`urlDelSitio` de los genéricos),
  `apps/cms/src/secciones/vistaPrevia/direccion.ts` (DP12), `vistaPrevia/abrir.ts` (llama a la base
  con el cliente y el molde)
- Modify: `apps/cms/src/panel/datos/menu.ts` y `apps/cms/src/panel/vistas/ResumenDeLaClienta.tsx` (el
  enlace al sitio de un genérico sin dominio), si tienen a mano el molde del sitio
- Modify: `apps/cms/src/collections/Clientas.ts` (`validarSlug` suma la etiqueta DNS, DP17)
- Modify: los tests del endpoint, de `admin.preview`, de `abrir-vista-previa` y de la vista al costado;
  Create: `apps/cms/tests/integracion/slug-del-cliente.test.ts`

**Interfaces:**
- `urlDelSitioDeLaClienta(clienta: Pick<Clienta, "dominio" | "slug">, molde: ClaveMolde): string | null`:
  el dominio propio si lo hay (`urlDelSitioDe`); si no, y el molde es genérico y `DOMINIO_DE_SITIOS` es
  un nombre de host (letras, números, puntos y guiones, sin protocolo), `https://<slug>.<DOMINIO_DE_SITIOS>`;
  si no, `null` (como hoy). `armarAjustes` la usa.
- `baseDeLaVistaPrevia(clienta, molde)`: para un molde genérico, `URL_BASE_DE_VISTA_PREVIA_GENERICOS`
  con `{slug}` reemplazado si la variable sirve (DP12); si no, `urlDelSitioDeLaClienta`. Para un molde a
  medida, lo de hoy (`URL_BASE_DE_VISTA_PREVIA` y, si no, el dominio). Lo usan `direccionDeLaVistaPrevia`,
  `abrirVistaPrevia` y `direccionDeLaVistaEnVivo`. **El molde sale siempre del sitio leído de la base**
  (`select: { molde: true }` junto a lo que ya leen), nunca de `doc["molde"]`, que en la vista al costado
  es lo que manda el navegador (D49); `abrirVistaPrevia` ya tiene el sitio leído.
- `validarSlug` (DP17, D52, a confirmar por Fabricio): además de los reservados, rechaza todo slug que no
  cumpla `^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$` (minúsculas sin tildes, dígitos y guion, de 1 a 63
  caracteres, sin guion al principio ni al final), con el mensaje de la tabla («Slug que no sirve de
  subdominio»). Va antes que el reservado: un slug con mayúsculas se rechaza por su forma.
- Si `menu.ts` o el resumen no tienen el molde del sitio a mano, se dejan como están y se anota en
  `decisiones.md` (el enlace al sitio de un genérico sin dominio no aparece hasta el proyecto 8).

- [x] **Step 1: Tests, en rojo:** `un sitio genérico sin dominio usa su subdominio`, `con dominio
  propio usa el dominio`, `Sabrina sin dominio sigue sin dirección`, `la base de vista previa de un
  genérico reemplaza {slug}`, `una base de genéricos sin {slug} se ignora`, `http:// de un
  subdominio de localhost vale y el de otro host no`, `la variable de genéricos no cambia la vista
  previa de Sabrina`, `sin las variables de entorno, sin dirección`, `la vista al costado usa el molde
  guardado aunque el navegador mande otro`. En `slug-del-cliente.test.ts`: `un slug con mayúsculas, tildes,
  espacios, guion bajo o punto no se guarda` (`Ana`, `josé`, `ana gauna`, `ana_gauna`, `ana.gauna`),
  `un guion al principio o al final tampoco` (`-ana`, `ana-`), `uno de 64 caracteres tampoco` (y uno de 63
  sí), `ana-gauna y r2d2 sí`, cada rechazo con el mensaje de la tabla.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Las variables se pasan en la línea de comando de los tests; no se lee
  ningún `.env`. Si algún test existente crea un cliente con un slug que la regla rechaza, se cambia el
  slug del test, no la regla.
- [x] **Step 4: Los slugs que ya existen cumplen.** Sobre una base `axs_verif_slugs` hecha con
  `pg_dump` de `axs_cms` (solo lectura sobre `axs_cms`, como la tarea 21 del proyecto 3) y otra
  `axs_verif_slugs_carga` con la carga inicial: `SELECT slug FROM clientas WHERE slug !~
  '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$';` da 0 filas en las dos. Si da alguna, se detiene y se informa
  (no se cambia ningún dato). Borrar las dos bases al terminar.
- [x] **Step 5: Validar rompiendo:** aceptar un guion al final; aceptar mayúsculas; tomar el molde de
  `doc`.
- [x] **Step 6: Verde, suite completa, `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): dirección y vista previa de los sitios genéricos por subdominio`

---

## Fase 2: la aplicación genérica

### Task 8: La aplicación genérica y el muestrario

**Juicio:** integración.

**Files:**
- Create: `sites/genericos/` con `package.json` (`@axs/genericos`, scripts y versiones iguales a las de
  Sabrina, Restricciones globales), `next.config.ts` (`transpilePackages`: `@axs/secciones`,
  `@axs/cms-client`; `experimental.globalNotFound`, DP14), `tsconfig.json`, `vitest.config.ts`,
  `postcss.config.mjs`, `eslint.config.mjs`, `Dockerfile` (copia del de Sabrina ajustada: copia
  `packages/cms-client` y `packages/secciones`, D107), `PRODUCT.md` (la calibración del molde, como pide
  `docs/anti-ia-principios.md`)
- Create: `sites/genericos/proxy.ts` (DP5), `lib/host.ts`, `lib/tipografias.ts`, `lib/registro.ts`,
  `lib/metadatos.ts`, `lib/contenido.ts`, `lib/textosDeLaAplicacion.ts` (DP13), `app/globals.css`,
  `app/global-not-found.tsx`, `app/(sitio)/s/[slug]/layout.tsx`, `app/(sitio)/s/[slug]/page.tsx`,
  `app/(sitio)/s/[slug]/robots.txt/route.ts`, `app/(sitio)/s/[slug]/sitemap.xml/route.ts`,
  `app/(muestrario)/muestrario/layout.tsx`, `app/(muestrario)/muestrario/page.tsx`,
  `components/PaginaGenerica.tsx`, `components/LenisProvider.tsx` (copia del de Sabrina, DP16) y
  `tests/lenis.test.tsx` (copia del de Sabrina)
- Create: `sites/genericos/pruebas/fotos.mjs` y `public/muestrario/foto-1.png` a `foto-6.png` (DP8)
- Create: `packages/secciones/src/basicos/CabeceraGenerica.tsx`, `PieGenerico.tsx`, `BotonFlotante.tsx`;
  `packages/secciones/src/jsonParaUnScript.ts` (DP15); Modify: `sites/influencers/sabrina/lib/metadatos.ts`
  (usa `jsonParaUnScript`; su salida no cambia)
- Create: `apps/cms/src/seed/muestra.ts` (`cargarSitiosDeMuestra`: el sitio de Rocío, publicado, como
  actor de sistema, y un sitio «en blanco» del molde, recién nacido de la plantilla, para capturar la
  vista previa del alta); Modify: `apps/cms/src/seed/index.ts` (la carga inicial lo suma después de
  Sabrina) y `apps/cms/src/seed/contenidoDeSabrina.ts` (exporta `asegurarMedio`, `esFoto` y
  `enFormaDePayload`, que hoy son privadas, parametrizadas por la carpeta de las fotos, para que
  `muestra.ts` las reuse sin copiarlas; la carga de Sabrina sigue igual y su test,
  `tests/integracion/carga-inicial.test.ts`, lo comprueba, D49)
- Create: `sites/genericos/tests/host.test.ts`, `proxy.test.ts`, `sinTextosEscritos.test.ts`, `sinColoresEscritos.test.ts`, `textosDeLaAplicacion.test.ts`,
  `tokensDelPaquete.test.ts`, `clienteLiviano.test.ts`, `dockerfile.test.ts`, `metadatos.test.ts`,
  `muestrario.test.ts`, `iconos.test.ts`

**Interfaces:**
- Produces, en `lib/host.ts`:
  ```ts
  export function resolverSlug(host: string | null, dominioDeSitios: string): string | null;
  // "ana.localhost:3102" con "localhost" -> "ana"; "Ana.Ejemplo.com.ar" con "ejemplo.com.ar" -> "ana";
  // "localhost", "x.y.ejemplo.com.ar", otro dominio, slug reservado (esSlugReservado) o vacío -> null
  // sin dominioDeSitios (variable ausente o vacía), ningún host -> null
  ```
  Importa `esSlugReservado` de `@axs/cms-client/claves` (sin Zod); el layout importa `esMoldeGenerico` de
  `@axs/cms-client/moldes`.
- `proxy.ts` (DP5): con slug, reescribe a `/s/<slug><ruta>`; sin slug, `/muestrario` solo si
  `MUESTRARIO=1`; todo lo demás, a una ruta que no existe, así responde el 404 de `global-not-found.tsx`;
  una ruta pedida que empieza con `/s/` da 404. Lee `DOMINIO_DE_SITIOS` al arrancar. El `matcher` deja
  afuera `/_next/` y `/muestrario/foto-*` (lo único de `public/`) y deja pasar `/robots.txt` y
  `/sitemap.xml`, que se reescriben a `/s/<slug>/robots.txt` y `/s/<slug>/sitemap.xml` (DP5).
- `lib/tipografias.ts`: `TIPOGRAFIAS: Readonly<Record<ClaveMoldeGenerico, { clases: string }>>` con
  `next/font/google` (Newsreader y Schibsted Grotesk para `marcaPersonal`, con `variable:
  "--fuente-titulos"` y `"--fuente-texto"`). `app/globals.css` define en `:root` lo que pone el sitio
  (`TOKENS_QUE_PONE_EL_SITIO`, D41, valores de partida que la tarea 10 puede ajustar): `--radio-sm: 6px`,
  `--radio-lg: 14px`, `--radio-pill: 999px`, `--alto-de-cabecera: 2rem` (la cabecera genérica va en el
  flujo, no fija), `:where(section[id]) { scroll-margin-top: 1.5rem; }`, e importa las hojas de
  `@phosphor-icons/web` de los pesos `light`, `regular` y `fill`. El par de `prefers-reduced-motion` y
  `[data-movimiento="sin-animacion"]` con el selector de D93, como el de Sabrina.
- `app/(sitio)/s/[slug]/layout.tsx` (layout raíz): `contenidoParaMostrar(slug)` (en la tarea 8 solo lo
  publicado: `obtenerSitio(slug)`; la 9 suma el borrador); si lanza `ErrorCms` 404 o
  `esMoldeGenerico(ajustes.molde)` es falso, `notFound()`. Si `PALETAS[ajustes.paleta]` no tiene valores
  (puede pasar hasta la tarea 10), lanza `La paleta <clave> todavía no tiene valores.`, como `paletaDe` de
  Sabrina. `<html lang="es">` con la paleta (`variablesDePaleta(PALETAS[ajustes.paleta])`) y las clases de `TIPOGRAFIAS[ajustes.molde]`,
  `ProveedorDeMovimiento` con el estilo, `LenisProvider` adentro. `generateMetadata` y
  `generateViewport` como Sabrina (título, descripción, Open Graph, `canonical` desde `urlDelSitio`,
  `themeColor` de la paleta).
- `app/(sitio)/s/[slug]/page.tsx`: `PaginaGenerica` (`Bandera` si hay, `CabeceraGenerica`, `Renderizador`
  con `REGISTRO_GENERICO`, `PieGenerico`, `BotonFlotante`) y JSON-LD de persona (`Person`, con el nombre,
  la descripción del pie y las redes) escrito con `jsonParaUnScript` (D109).
- `lib/registro.ts`: `REGISTRO_GENERICO = REGISTRO_DE_CATALOGO` (las secciones nuevas se suman al
  registro de catálogo del paquete, no acá).
- `packages/secciones/src/jsonParaUnScript.ts`: `jsonParaUnScript(valor: unknown): string`, el
  `JSON.stringify` con `<`, `>`, `&`, U+2028 y U+2029 escapados; `datosEstructuradosParaElScript` de
  Sabrina pasa a usarla (su test de D109 sigue igual).
- `app/(muestrario)/muestrario/page.tsx`: lee los parámetros («Cómo se capturan»), arma un
  `ContenidoDeSitio` con el fixture pedido y lo dibuja con `PaginaGenerica` y el mismo `<html>` que el
  layout del sitio. Responde 404 si `MUESTRARIO` no es `1`.
- `CabeceraGenerica`: logo si `cabecera.logo`, si no el nombre en `--fuente-titulos`; el botón de la
  cabecera con `BotonDeAccion`; una sola línea, hasta 80 px de alto, en el flujo de la página. Solo
  tokens del catálogo (DP10). `PieGenerico` y `BotonFlotante`, también.
- `lib/textosDeLaAplicacion.ts` (DP13) y `app/global-not-found.tsx`, que dibuja `noEncontrado` con la
  paleta `lapacho` y las fuentes del molde.

**Confirmar en la documentación de Next 16.4.6 antes de implementar** (Context7): que un layout raíz
puede vivir en `app/(sitio)/s/[slug]/layout.tsx` sin layout más arriba; que `global-not-found.tsx` con
`experimental.globalNotFound` es la forma de dar un 404 propio sin layout común; que una carpeta
`robots.txt` con `route.ts` sirve `/robots.txt` reescrito por el proxy; cómo se reescribe por host en
`proxy.ts`; y que una página con parámetro `[slug]` y datos con `revalidate: 60` queda cacheada por slug.
Si algo no es así, se elige la alternativa más chica que cumpla DP14 y se anota en `decisiones.md`.

- [x] **Step 1: Tests, en rojo:**
  - `host.test.ts`: los casos del comentario de `resolverSlug`, más `con puerto`, `en mayúsculas`,
    `www` y `s` (reservados) y `un host vacío`.
  - Foco 1 (`proxy.test.ts`, el proxy llamado directo con un `NextRequest` de prueba): `una ruta que
    empieza con /s/ no se sirve`, `la ruta pedida no cambia el sitio`, `un host sin slug no llega a
    ningún sitio`, `el muestrario solo con MUESTRARIO=1 y sin slug`, `sin DOMINIO_DE_SITIOS ningún host
    llega a un sitio`, `/robots.txt y /sitemap.xml se reescriben al slug del host` y `una foto del
    muestrario no pasa por el proxy`. (Que cada tipo de cada molde tenga componente ya lo prueba el
    paquete, `catalogo.test.tsx`: no se repite acá.)
  - `sinTextosEscritos.test.ts` y `sinColoresEscritos.test.ts`: como los de Sabrina, con las guardias
    del paquete, sobre `components/` y `app/` de `sites/genericos`, sin excepciones;
    `textosDeLaAplicacion.test.ts` (DP13).
  - `tokensDelPaquete.test.ts`: como el de Sabrina; cada token de `TOKENS_QUE_PONE_EL_SITIO` está
    definido por `next/font` o en `:root` de `globals.css`.
  - `clienteLiviano.test.ts`: como el de Sabrina.
  - `dockerfile.test.ts`: como el de Sabrina (D107).
  - `metadatos.test.ts`: `una descripción con </script> no cierra el script` (D109) y el de Sabrina
    sigue igual con `jsonParaUnScript`.
  - `iconos.test.ts`: los íconos que dibujan los componentes del paquete y de la aplicación
    (`user`, `caret-left`, `caret-right`, `arrow-up-right`, `warning-circle`, `image` y `play`) existen en
    las hojas `light`, `regular` y `fill` de `@phosphor-icons/web` 2.1.2.
  - `muestrario.test.ts`: `sin MUESTRARIO el muestrario da 404`.
  - En el CMS: `la carga inicial deja publicado el sitio de muestra` (molde `marcaPersonal`, pasa
    todas las reglas, también la de lugares), `el cliente de muestra tiene los lugares que su sitio
    muestra` (`lugaresAdicionales` es la cantidad de secciones visibles de `contenidoDeRocio` menos
    `LUGARES_INICIALES.marcaPersonal`, y nunca menos de 0), `deja en borrador el sitio en blanco`,
    `repetirla no duplica nada` y `la carga de Sabrina no cambió` (el test de hoy, sin tocarlo).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El sitio de muestra arranca con las 7 secciones de catálogo de hoy y
  sus fotos de DP8 subidas a `medios` como su cliente (`rocio-villalba`). El sitio en blanco es del
  cliente `muestra-en-blanco` («Lucía Benítez»). La carga es idempotente como la de Sabrina: crea o
  vuelve a publicar con el contenido de referencia. Como actor de sistema le pone al cliente
  `rocio-villalba` los `lugaresAdicionales` que su sitio necesita, calculados como dice el test: el sitio
  de muestra muestra todas sus secciones y crece en las tareas 12 a 14 sin tocar este cálculo (D51).
- [x] **Step 4: Verde y suite completa.** Además `pnpm --filter @axs/genericos build`.
- [x] **Step 5: Probar a mano:** con la base de capturas (base `axs_verif_capturas_genericos`, carga
  inicial con `-- --forzar` si corre con `NODE_ENV=production`), el CMS en 3101 y la aplicación en 3102
  con `CMS_URL=http://localhost:3101 DOMINIO_DE_SITIOS=localhost` en la línea, abrir
  `http://rocio-villalba.localhost:3102/`, `http://sabrina.localhost:3102/` (404),
  `http://localhost:3102/` (404) y `http://rocio-villalba.localhost:3102/s/sabrina` (404). Capturas con
  `capturar.mjs` en `.superpowers/sdd/capturas/marca-personal/tarea-8/`.
- [x] **Step 6: Comparación de Sabrina:** «Pasa» (`jsonParaUnScript` no cambia su HTML).
- [x] **Step 7: Validar rompiendo:** que `resolverSlug` acepte un reservado, que el proxy deje pasar
  `/s/`, el muestrario sin la variable, un molde a medida servido, el `Dockerfile` sin
  `packages/secciones`, el JSON-LD sin escapar.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(genericos): aplicación de sitios genéricos por subdominio`

---

### Task 9: La vista previa en una pestaña

**Juicio:** integración, de riesgo alto (aislamiento).

**Files:**
- Create, en `sites/genericos/app/(vista-previa)/s/[slug]/vista-previa/`: `layout.tsx`, `route.ts`,
  `cerrar/route.ts`, `no-disponible/page.tsx`; y `sites/genericos/lib/vistaPrevia.ts`,
  `components/PaginaConAvisos.tsx`
- Modify: `sites/genericos/lib/contenido.ts` (`contenidoParaMostrar(slug)` con el borrador),
  `app/(sitio)/s/[slug]/page.tsx`
- Create: `sites/genericos/tests/vistaPrevia.test.ts`, `tests/layoutDeLaVistaPrevia.test.tsx`

**Interfaces:**
- Copias a sabiendas (DP16, D50): `lib/vistaPrevia.ts` y los handlers de `/vista-previa` y
  `/vista-previa/cerrar` se copian de Sabrina, con sus tests, y un comentario arriba de cada uno que dice
  de dónde se copió.
- Igual que las de Sabrina (`lib/contenido.ts`, `lib/vistaPrevia.ts` y las rutas de
  `app/(vista-previa)/vista-previa/` de su sitio, D88, D90, D108), con el slug de la ruta interna en lugar
  de `SLUG_DEL_SITIO`: `GET /vista-previa?token=` le pregunta al CMS con el token y solo si responde
  enciende `draftMode()`, guarda la cookie `vista-previa` (sin `Domain`, `httpOnly`, `sameSite: "lax"`,
  `secure` en producción, `path: "/"`, vida tomada del token con tope de 24 horas) y redirige a `/`; un
  token vacío, enorme, rechazado o un CMS que no responde apaga todo y redirige a
  `/vista-previa/no-disponible`. En modo borrador, `contenidoParaMostrar` sin cookie o con un 401 lleva a
  `/vista-previa/cerrar`; otro error no se disfraza. **Toda redirección lleva a una dirección pública
  (`/`, `/vista-previa/cerrar`, `/vista-previa/no-disponible`), nunca a `/s/<slug>/...`**, que el proxy
  rechaza.
- `PaginaConAvisos`: `AvisosDeVistaPrevia` arriba si hay avisos. La cabecera genérica no es fija: sin el
  `paddingTop` que Sabrina necesita (su menor M2).
- El layout de la vista previa no le pide nada al CMS ni mira el modo borrador ni las cookies (D108):
  las fuentes de `marcaPersonal` y la paleta `lapacho`. `no-disponible` dibuja los textos de DP13, con
  `noindex`.

- [x] **Step 1: Tests, en rojo** (handlers llamados directo, `obtenerSitio` reemplazado):
  - `un token aceptado enciende el modo borrador para ese slug`.
  - Foco 2: `un token de otro sitio no enciende nada` (el CMS responde 401) y `lleva a la página de la
    vista previa que no está, no a lo publicado`.
  - `la cookie no tiene Domain` y `ninguna redirección lleva a /s/`.
  - `en modo borrador sin cookie lleva a cerrar`.
  - `el layout de la vista previa no importa lib/contenido, @axs/cms-client ni next/headers` (como el
    de Sabrina, D108).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Probar a mano** con la base de capturas, el CMS con `PAYLOAD_SERVER_URL=http://localhost:3101
  URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102 DOMINIO_DE_SITIOS=localhost` en la
  línea: crear un sitio nuevo de marca personal desde el panel con «Guardar borrador» (nace de la
  plantilla), abrir su vista previa con el botón y capturar la página con siluetas y avisos a 1440 y 390.
- [x] **Step 6: Validar rompiendo:** la cookie con `Domain=localhost`, pedir el borrador sin token, una
  redirección a `/s/<slug>/`, un 401 que cae a lo publicado.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(genericos): vista previa del borrador por subdominio`

---

### Task 9b: La vista al costado del editor

**Juicio:** integración, de riesgo alto (aislamiento y otro origen).

El editor del sitio abre la vista al costado por defecto (`livePreview.openByDefault`, D97 del proyecto
3): sin esta tarea, el marco de un sitio genérico daría 404 en el panel.

**Files:**
- Create: `sites/genericos/app/(vista-previa)/s/[slug]/vista-previa/en-vivo/page.tsx`,
  `app/(vista-previa)/s/[slug]/vista-previa/en-vivo/contenido/route.ts`, `lib/vistaEnVivo.ts`,
  `components/VistaDelBorrador.tsx`, `components/VistaEnVivoGenerica.tsx`
- Modify: `sites/genericos/proxy.ts` (la cabecera `frame-ancestors` para `/vista-previa/en-vivo`)
- Create: `packages/secciones/src/vistaPrevia/panel.ts` (`origenDelPanel` y `VARIABLE_DEL_PANEL`, DP15),
  exportado por una entrada liviana propia: `"./panel": "./src/vistaPrevia/panel.ts"` en `exports` de
  `packages/secciones/package.json`; **no** se reexporta desde `src/vistaPrevia/index.ts`, que trae
  `VistaEnVivo` (de cliente), así `proxy.ts` no la arrastra (D49). Modify:
  `packages/secciones/tests/clienteLiviano.test.ts` (la ruta nueva va en `ENTRADAS_LIVIANAS`),
  `sites/influencers/sabrina/lib/panel.ts` (importa de `@axs/secciones/panel` y reexporta; lo que hace no
  cambia) y sus tests, que se mudan al paquete
- Create: `sites/genericos/tests/vistaEnVivo.test.tsx`

**Interfaces:**
- Igual que las de Sabrina (D91, D92, D108), con el slug de la ruta interna: `/vista-previa/en-vivo?token=`
  da `notFound()` sin `URL_DEL_PANEL` que valga, sin token, con uno de más de 1024 caracteres o
  repetido, o con un 401; `POST /vista-previa/en-vivo/contenido` (`{ token, datos }`) corta lo que pasa
  de `TOPE_DEL_CUERPO_EN_VIVO` y le pasa lo demás al CMS con `armarVistaEnVivo(slug, ...)`; 401, 413 y
  429 con su estado y `Retry-After`, el resto 502 sin detalles; sin cookies y sin caché.
- El proxy pone, solo en `/vista-previa/en-vivo` (la ruta pública, antes de reescribir),
  `Content-Security-Policy: frame-ancestors <origenDelPanel() ?? 'none'>`, `Cache-Control: private,
  no-store` y `Referrer-Policy: no-referrer`.
- Copias a sabiendas (DP16, D50): `lib/vistaEnVivo.ts` y el handler de `/vista-previa/en-vivo/contenido`,
  con sus tests y el comentario de dónde se copiaron. `proxy.ts` importa `origenDelPanel` de
  `@axs/secciones/panel`.
- `VistaDelBorrador`: el contenedor con `variablesDePaleta(PALETAS[ajustes.paleta])`, las clases de
  `TIPOGRAFIAS[ajustes.molde]`, `ProveedorDeMovimiento` con el estilo del borrador y `LenisProvider`
  adentro (D108).
- `clienteLiviano.test.ts` de la aplicación suma la excepción acotada de Sabrina: solo
  `VistaEnVivoGenerica` trae el renderizador y el registro; ni el layout, ni la página, ni
  `no-disponible` la importan.

- [x] **Step 1: Tests, en rojo:**
  - Foco 6: `la vista al costado solo la enmarca el panel` (la cabecera con `URL_DEL_PANEL` y `'none'`
    sin ella), `un mensaje de otro origen no cambia la vista`, `el slug sale del host y no del mensaje`.
  - `el contenido en vivo no pasa del tope` y `un 401 del CMS da 401`.
  - `el contenedor lleva la paleta, las fuentes y el estilo del borrador`.
  - `origenDelPanel` con sus casos de hoy, ya en el paquete, y `@axs/secciones/panel` no alcanza
    `VistaEnVivo` ni React (`clienteLiviano.test.ts`).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Probar a mano** (CMS en 3101 con las variables de la tarea 9, la aplicación con
  `URL_DEL_PANEL=http://localhost:3101`): abrir el editor del sitio de Rocío como Axs, escribir el
  nombre sin guardar y ver la cabecera del marco cambiar; elegir «Sin animación»; el marco a 390. Capturas.
- [x] **Step 6: Comparación de Sabrina:** «Pasa» (`origenDelPanel` no cambia lo que hace).
- [x] **Step 7: Validar rompiendo:** `frame-ancestors *`, aceptar mensajes de cualquier origen, tomar
  el slug del cuerpo del pedido, sin tope del cuerpo.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(genericos): la vista al costado del editor por subdominio`

**Cierre de la tarea 9b** (commits `da857e9` y `e35da82`; D74 a D81): lo que se probó a mano fue el editor de Rocío y el de Perfumería
Acosta en el panel (3101) con la aplicación en 3102, en una base `axs_verif_*` ya borrada; la vista cambia al escribir sin guardar, el
estilo «Sin animación» llega al marco, y las capturas a 1280 y a 390 están en `.superpowers/sdd/capturas/marca-personal/tarea-9b/`. De la
prueba a mano salió el defecto de D81. La comparación de Sabrina dio «Pasa» a 1440 y a 390 contra `e0a53ed`.

---

## Fase 3: el diseño

Cada tarea de esta fase, salvo la 15 y la 16, termina igual: suma lo suyo al molde
(`MOLDE_MARCA_PERSONAL`), a la plantilla y al sitio de muestra; captura en el muestrario cada
variante con cada paleta del molde y con `muestra`, `minimo`, `maximo` y `sinFotos`, a 1440 y 390,
con y sin menos movimiento («Cómo se capturan»); corre la comparación de Sabrina («Pasa»); y deja las
capturas para que Fabricio las apruebe.

### Task 10: Las paletas y la tipografía del molde

**Juicio:** diseño.

**Files:**
- Modify: `packages/secciones/src/paletas/marcaPersonal.ts` (las cuatro bases, con
  `armarPaletaDelCatalogo`), `paletas/index.ts`
- Modify: `packages/cms-client/src/catalogo/marcaPersonal/molde.ts` (`paletas`: las cuatro)
- Modify: `sites/genericos/lib/tipografias.ts`, `sites/genericos/app/globals.css` (si cambian los
  radios); `packages/secciones/tests/paletas.test.ts`

- [x] **Step 1: Tests, en rojo:** `el molde de marca personal ofrece exactamente lapacho, banado,
  laguna y noche, y las cuatro tienen valores` (falla hasta sumar las tres nuevas; que cada paleta tenga
  los tokens del catálogo ya lo prueba la tarea 0 y no se repite), `el contraste pasa AA en cada paleta de un molde genérico` (`acentoTexto`, `textoSecundario` y
  `textoTenue` sobre `fondo` y `superficie`; `texto` sobre `fondoAlterno`; `textoSobreAcento` sobre
  `acento` (el botón del formulario) y sobre `acentoTexto` (`BotonDeAccion` y la bandera), D31), `ninguna
  paleta clara usa un fondo de la familia prohibida` (`#F5F1EA`, `#FAF7F1`, `#EFEAE0` y vecinos:
  diferencia de tono y saturación medida, con el umbral anotado en el test). Las paletas de Sabrina no
  entran al test de los genéricos (la Rosa da 2,58:1 en sus botones, D95: es un seguimiento aparte).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar** dentro de la dirección del diseño (sección 5), con las 7 secciones de
  catálogo del muestrario. En `noche`, `textoSobreAcento` es oscuro (el acento es claro). Ninguna
  paleta de Sabrina cambia.
- [x] **Step 4: Verde, suite completa, capturas** (todas las secciones del molde con las cuatro
  paletas) **y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** un token que falta, un acento sin contraste, `textoSobreAcento`
  claro en `noche`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): paletas Lapacho, Bañado, Laguna y Noche`

---

### Task 11: La silueta en toda sección de catálogo

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/basicos/Silueta.tsx`, `basicos/ImagenOSilueta.tsx`
- Modify: cada componente de `packages/secciones/src/catalogo/` que dibuja una foto (hoy,
  `sobreMi/FotoAlCostado.tsx`: quitar la omisión provisoria de la tarea 1)
- Create: `packages/secciones/tests/silueta.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export type FormaDeFoto = "retrato" | "vertical" | "cuadrada" | "paisaje" | "panoramica";
  export type MotivoDeSilueta = "persona" | "foto" | "video";
  export function Silueta(props: { forma: FormaDeFoto; motivo: MotivoDeSilueta }): ReactNode; // aria-hidden
  export function ImagenOSilueta(props: { medio: Medio | null; forma: FormaDeFoto; motivo: MotivoDeSilueta; prioridad?: boolean; tamanos?: string }): ReactNode;
  ```
  Ícono por motivo, con `Icono` y `peso="light"` (el más fino que carga el sitio): `user`, `image`, `play`.

- [x] **Step 1: Tests, en rojo:** `con foto dibuja la foto con su texto alternativo`, `sin foto dibuja
  la silueta con la forma pedida y aria-hidden`, `la silueta no tiene animación` (los colores escritos ya
  los vigila `sinColoresEscritos.test.ts` del paquete, y los tokens del catálogo `tokensDelSitio.test.ts`:
  no se repiten), `cada sección de catálogo se dibuja con el
  fixture sinFotos sin lanzar`, `solo basicos/ dibuja una silueta`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, sección 6).
- [x] **Step 4: Verde, suite completa, capturas** con `sinFotos` en las cuatro paletas, **y
  comparación de Sabrina** (lo publicado siempre trae foto: no cambia). (Hoy el molde solo tiene `lapacho`: la oscura se
  miró simulada, ver D66; la tarea 10 vuelve a mirar las cuatro. Sabrina: «Pasa» a 1440 y a 390.)
- [x] **Step 5: Validar rompiendo:** una sección que dibuja su propia silueta (falla el test que busca
  `Silueta` solo en `basicos/`), la silueta sin `aria-hidden`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): silueta en lugar de la foto que falta`

---

### Task 12: Portada y galería

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/portada/RetratoAlCostado.tsx`, `portada/FotoCompleta.tsx`,
  `catalogo/galeria/Mosaico.tsx`, `galeria/Tira.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts`, `MOLDE_MARCA_PERSONAL` (suma `portada` como
  obligatoria y primera, y `galeria`), `PLANTILLA_MARCA_PERSONAL`, `contenidoDeRocio`,
  `apps/cms/src/seed/muestra.ts`. (El `max` del parámetro de lugares sale solo de los tipos del molde,
  tarea 4.)
- Modify: `packages/secciones/tests/catalogo.test.tsx`; `sites/influencers/sabrina/tests/registro.test.ts`
  (D48: desde esta tarea `REGISTRO_DE_SABRINA`, que combina el de catálogo, trae `portada` y `galeria`, y
  `portada` nunca va a estar en el molde de Sabrina, diseño 12. El test «el registro no dibuja nada que el
  molde no ofrezca» pasa a «el registro no trae ningún componente de una exclusiva de otro molde»: el
  registro puede tener más que el molde, que ofrece una sección recién cuando está en el registro. El otro
  sentido, «todo lo que el molde ofrece tiene componente», queda igual.)

**Interfaces:**
- Hasta la tarea 14, `propuestas` no está en el molde: el botón secundario de la portada, en la plantilla
  y en `contenidoDeRocio`, lleva a `sobreMi` (una sección visible en los dos), para que la regla de las
  acciones hacia secciones deje publicar. La tarea 14 lo pasa a `propuestas` (diseño 8.1, D51).

- [x] **Step 1: Tests, en rojo:**
  - `la portada tiene a lo sumo cuatro elementos de texto` (copete, título, bajada y el grupo de los
    botones, que cuenta como uno aunque traiga dos; ningún otro texto en el HTML).
  - `el botón secundario de la portada de ejemplo lleva a una sección visible`.
  - `la portada sin botón secundario dibuja solo el principal`.
  - `la galería en mosaico tiene un arreglo para 3, 4 y 5 o más fotos` (las clases de la grilla
    cambian con la cantidad y no hay celdas vacías).
  - `la tira no escucha el scroll` (el código del componente no tiene `addEventListener("scroll"`) y
    sus botones usan `caret-left` y `caret-right`.
  - `las leyendas van fuera de la foto` (en el HTML, la leyenda es hermana de la foto, no hija de su
    contenedor posicionado).
  - En el CMS: `el sitio de muestra se publica con portada y galería`, `un sitio de marca personal no
    publica sin portada` (regla de obligatorias).
  - En Sabrina: `el registro no trae ningún componente de una exclusiva de otro molde` (en rojo: hoy falla
    por `portada` con el test viejo).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, 8.1 y 8.2).
- [x] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** una celda vacía con 4 fotos, la leyenda encima de la foto.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): portada y galería del catálogo`

---

### Task 13: Enlaces y cifras

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/enlaces/Lista.tsx`, `enlaces/Columnas.tsx`,
  `catalogo/cifras/Franja.tsx`, `cifras/Destacada.tsx`
- Modify: registro, molde, plantilla, `contenidoDeRocio`, `muestra.ts`, tests del catálogo

- [x] **Step 1: Tests, en rojo:** `el enlace destacado va sobre --acento-texto con --texto-sobre-acento`
  (como `BotonDeAccion`, D31), `cada enlace abre según su acción` (con `atributosDeAccion`), `la flecha
  de cada enlace es arrow-up-right`, `las cifras no tienen contador animado` (el HTML con `suave`
  muestra el valor final; el componente no anima números), `con dos cifras la franja las centra`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, 8.3 y 8.4).
- [x] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** un número animado, el destacado sobre `--acento` con un texto claro.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): enlaces y cifras del catálogo`

---

### Task 14: Propuestas y contenidos

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/propuestas/DestacadaYLista.tsx`, `propuestas/Filas.tsx`,
  `catalogo/contenidos/Tira.tsx`, `contenidos/Cuadricula.tsx` (`packages/secciones/src/basicos/Precio.tsx`
  ya existe: lo crea la tarea 3 del molde de perfumerías, D31 de ese expediente, con sus dos tests)
- Modify: registro, molde (queda completo: 13 tipos), plantilla (queda completa, con las 5 visibles
  de D15; el botón secundario de la portada pasa a `propuestas`), `contenidoDeRocio` (lo mismo),
  `muestra.ts`, `packages/secciones/tests/catalogo.test.tsx` (suma la comprobación de que todo tipo de
  `TIPOS_DE_CATALOGO` tiene componente, que la tarea 1 relajó a los que lo tienen)
- Modify: `apps/cms/src/panel/editorDelSitio.ts` (`primeraFotoEn` también toma un campo `portada`, el de
  `contenidos.piezas[]`, para que la fila del editor y la tarjeta del resumen tengan miniatura) y
  `apps/cms/tests/unitarios/panel/editor-del-sitio.test.ts`

**Interfaces:**
- Consumes: `Precio` de `packages/secciones/src/basicos/Precio.tsx`, que crea la tarea 3 del molde de
  perfumerías (D31 de ese expediente) con el formato `es-AR` sin decimales, "Desde" y "A consultar"
  del sitio y el precio promocional. Esta tarea no lo crea ni lo cambia.
- `ICONO_DE_RED` (en `catalogo/contenidos/`): `instagram` `instagram-logo`, `tiktok` `tiktok-logo`,
  `youtube` `youtube-logo`, `otra` `link`.

- [x] **Step 1: Tests, en rojo:** `sin destacada todas las propuestas son filas`, `una propuesta sola
  es un panel centrado`, `el ícono de la red va debajo de la portada, no encima`, `la plantilla
  completa nace con portada, sobre mí, propuestas, testimonios y contacto visibles y pasa la regla de
  familias`, `el parámetro de lugares admite hasta 13`, `todo tipo de catálogo tiene componente`, `la
  portada de una pieza de contenidos da la miniatura de la fila` (`primeraFotoEn`), `el botón secundario
  de la portada de ejemplo lleva a propuestas`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, 8.5 y 8.6).
- [x] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** "A consultar" escrito en el componente (falla el test de textos
  escritos), el ícono encima de la portada.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): propuestas y contenidos del catálogo`

---

### Task 15: Sabrina suma secciones del catálogo de su rubro

**Juicio:** diseño. El público de Sabrina no ve ningún cambio.

**Files:**
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`galeria`, `contenidos`, `cifras`,
  `enlaces`, con todas sus variantes)
- Modify: los tests del molde de Sabrina en `packages/cms-client/tests/catalogo.test.ts` (la lista
  explícita de sus tipos, que fijó la tarea 1, suma los cuatro); `sites/influencers/sabrina/tests/registro.test.ts`
  (el test relajado en la tarea 12 sigue igual)

- [x] **Step 1: Tests, en rojo:** `el molde de Sabrina ofrece galería, contenidos, cifras y enlaces`,
  `cada una tiene componente en el registro de Sabrina` (`REGISTRO_DE_SABRINA` combina el de catálogo),
  `cada una se arma con las dos paletas de Sabrina` (Rosa y Frambuesa).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar y mirar.** En la base de capturas, sumar cada sección (oculta y después
  visible) a un sitio de prueba del molde `sabrina` y capturar con sus dos paletas y su tipografía.
  La que no se vea bien con su diseño no se suma; se anota por qué en `decisiones.md`.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** (su contenido publicado no se tocó:
  «Pasa»).
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(sabrina): el molde suma secciones del catálogo de marca personal`

---

### Task 15b: Una paleta oscura para Sabrina, y la regla para todos los sitios

**Juicio:** diseño. Lo pidió Fabricio el 2026-12-20: «todos los sitios deberian tenerlo» (D86). El
público de Sabrina no ve ningún cambio: su paleta publicada sigue siendo la misma.

**Files:**
- Modify: `packages/secciones/src/paletas/sabrina.ts` (una tercera paleta, oscura)
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (el molde la ofrece)
- Modify: lo que la tarea 17 del proyecto 3 dejó para elegir paletas en el panel (la muestra de color),
  si la lista de paletas de Sabrina está escrita a mano en algún lado
- Test: donde viven hoy los tests de la matriz de contraste de las paletas, y el de la regla nueva

- [x] **Step 1: Tests, en rojo:**
  - `cada molde ofrece al menos una paleta oscura`: recorre todos los moldes del catálogo (genéricos y a
    medida, incluidos los que se sumen después sin tocar el test) y exige al menos una paleta cuyo fondo
    tenga luminancia relativa menor que 0,05.
  - `la paleta oscura de Sabrina pasa la matriz de contraste completa` (D83): todos los textos sobre todos
    los fondos, AA.
- [x] **Step 2: Correrlos y verlos fallar** (hoy solo Sabrina no tiene una oscura).
- [x] **Step 3: Diseñar e implementar.** Fondo marrón muy oscuro de su propia familia y el acento en su
  rosa llevado a claro, para que siga siendo su marca. Sombras desde el tinte del fondo, nunca del acento
  (sin resplandor). Nombre en el idioma de sus otras paletas. Capturar su portada y cada sección de su
  molde con la paleta nueva, a 1440 y 390, y anotar el nombre y los colores en `decisiones.md` como
  «a confirmar por Fabricio».
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** contra la base de D83 («Pasa»: su
  contenido publicado no cambió de paleta).
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(sabrina): una paleta oscura, y todo molde ofrece al menos una`

Lo que el plan no listaba (D89): la paleta es un valor nuevo de la paleta en la base y pide una migración
(`20261221_161718_paleta_oscura_de_sabrina`, que pasa a ser la última y se niega a bajar con productos o con la paleta en uso), y
los enlaces del pie de Sabrina pasan al acento de las bandas para que el pie oscuro se lea (su Rosa y Frambuesa no cambian).

---

### Task 16: Documentos y verificación de punta a punta

**Juicio:** integración.

**Files:**
- Modify: `docs/arquitectura/overview.md` (aplicación genérica, molde, parámetro, tokens del catálogo,
  proyecto 4 cerrado en el roadmap), `docs/anti-ia-principios.md` (las familias nuevas, la regla de las
  cifras y que una paleta de un molde genérico solo escribe los tokens del catálogo),
  `packages/secciones/README.md` (lo que pone un sitio genérico), `CLAUDE.md` (la estructura del
  monorepo suma `sites/genericos/`)
- Sin otros archivos del repo, salvo arreglos que la verificación destape (cada uno con su test y su
  commit).

- [x] **Step 1: Documentos.** Sin em-dash. Commit: `docs: molde de marca personal en el overview y
  las reglas anti-IA`.
- [x] **Step 2: El camino completo, sobre la base de capturas:** como Axs, crear el cliente
  `ana-gauna` y su sitio de marca personal desde el panel con «Guardar borrador»; abrir la vista previa
  en una pestaña (siluetas y avisos) y la vista al costado; como una persona del cliente con el perfil
  Titular, intentar publicar (rechazado con los mensajes de ejemplo, fotos y, si corresponde, lugares);
  cambiar textos, subir fotos, mostrar una sexta sección (rechazado por lugares), ocultar otra,
  publicar; abrir `http://ana-gauna.localhost:3102/`. Capturas y consola sin errores nuevos (el #418 del
  panel es previo, D106).
- [x] **Step 3: La tanda de capturas** del muestrario, completa: 13 tipos, cada variante, cada
  paleta, los cuatro contenidos, a 1440 y 390. Cada campo en su tope (`maximo`): si algo se rompe, se
  baja el tope con su test. En `.superpowers/sdd/capturas/marca-personal/tarea-16/`.
- [x] **Step 4: Romper las reglas a propósito sobre una copia del código** (un `git worktree`
  temporal fuera del repo), una por una: lugares, foto faltante, texto de ejemplo (secciones y
  ajustes), mínimos, destacados, slugs reservados, exclusivas en un molde genérico, `armarMolde`
  estricto, tokens del catálogo, el slug como etiqueta DNS, `resolverSlug`, el proxy con `/s/` y con
  `robots.txt`, la cookie con `Domain`, el molde tomado del navegador en la vista al costado,
  `frame-ancestors`, la foto nula en lo publicado, el JSON-LD sin escapar. La suite nota cada una.
  Anotar la tabla.
- [x] **Step 5: Desmontar** bases `axs_verif_*`, worktrees y procesos, y comprobar que el entorno
  quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 8 a 15 antes de fusionar, y revisa las decisiones
  marcadas en `decisiones.md` (o las de `.superpowers/sdd/preguntas-4-y-4b.md`).
- [ ] `decisiones.md` con las decisiones del plan usadas (DP1 a DP17) y lo que la ejecución haya
  cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, y los
  pasos para el entorno local (migraciones, el parámetro nace en 5, el sitio de muestra en la carga
  inicial, `DOMINIO_DE_SITIOS=localhost`, `URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102`
  y `URL_DEL_PANEL` en la aplicación, y el puerto de la aplicación genérica).
