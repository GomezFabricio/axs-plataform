# Tareas: Sitio de Axs

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits, encima de lo que dejen los proyectos 4,
4b, 5 y 6. Si al empezar un nombre de «Lo que este plan supone» ya no coincide, se usa el nuevo y se anota en
`decisiones.md`; si falta una pieza, la tarea se detiene y lo informa.

**Cambio:** `2027-01-feat-sitio-de-axs`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes
> `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 5 y
> 6.1), `docs/anti-ia-principios.md`, la sección 19 del diseño del proyecto 5 y el diseño del proyecto 6.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada
> una.
> Numeración: D1 a D31 son decisiones de este expediente (la tarea 1 suma desde D32); DP1 a DP8, del plan (abajo).

**Objetivo:** que una persona llegue a la vidriera de Axs, vea los planes con los precios vigentes y ejemplos reales de su
rubro, y entre al alta con su plan y su rubro elegidos; y que Axs edite todo eso desde su panel.

**Arquitectura:** el contenido es el documento de `sitios` del cliente `sitio-de-axs`, con un molde a medida `axs` de
ocho exclusivas y cinco secciones de catálogo; las páginas se arman en `sites/axs/app/(vidriera)/` a partir de ese
documento (`lib/paginas.ts`); los precios llegan de `obtenerPrecios()` y se atan al registro de componentes.

**Tecnología:** Payload 3.93.0, Next 16.4, React 19.2, Zod 4, Tailwind 4, Framer Motion 12. Ninguna dependencia nueva.

**Diseño:** `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/diseño.md`.

## Orden con los otros proyectos

- **Después del proyecto 6 entero:** la aplicación `sites/axs/`, su base y `/alta` tienen que existir.
- **Del proyecto 5:** su tarea 7 (cortesía y `servicioDisponible`) y su tarea 13 (`obtenerPrecios`, `PreciosPublicosSchema`,
  `CLAVES_DE_PLAN`).
- **De los proyectos 4 y 4b:** los sitios de muestra Rocío Villalba y Perfumería Acosta y la demo Casa Benítez, cargados
  (las capturas de la tarea 6 salen de ellos); el lujo de Casa Benítez para la grabación de la tarea 11.
- **Del sitio de decants:** nada; si sus exclusivas ya están en `TIPOS_DE_SECCION`, las de Axs van después.

## Fases

- **Fase 1, tareas 1 a 6: el CMS.** Al terminar la 6, el cliente `sitio-de-axs` existe con su molde, su contenido de
  partida, sus capturas y su cortesía, y el endpoint lo entrega con los lugares de cada rubro.
- **Fase 2, tareas 7 a 13: el sitio.** Al terminar la 13, todas las páginas se ven con el contenido del CMS y los precios
  del 5, y la vista previa del panel anda.
- **Fase 3, tareas 14 a 16: diseño, medición y cierre.**

Son 16 tareas, ninguna hecha. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de
riesgo alto**.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 16 a 24 horas. Lo realista está cerca del techo: la 4 (el
armado compartido), la 7 (la base de las páginas) y la 13 (la vista previa) valen cerca de dos cada una. Unas 22 horas.

## Lo que este plan supone del código (comprobado en `11cc591`)

- `packages/cms-client/src/catalogo/claves.ts`: `TIPOS_DE_CATALOGO`, `TIPOS_DE_SECCION` (catálogo, Sabrina, lujo),
  `VARIANTES`, `FAMILIAS` y el tipo `Familia`, `CLAVES_DE_PALETA`, `CLAVES_DE_ESTILO`, `CLAVES_DE_MOLDE`,
  `CLAVES_DE_MOLDE_GENERICO`, `esVarianteDe`; `reservados.ts` con `SLUGS_RESERVADOS` (incluye `axs`).
- `packages/cms-client/src/catalogo/sabrina/{claves,esquemas,molde}.ts`: el patrón de una exclusiva («vive en cuatro
  lugares: esta clave, su esquema del contrato, su bloque de Payload y su componente en el sitio»).
- `packages/cms-client/src/catalogo/moldes.ts`: `Molde`, `armarMolde`, `MOLDES`.
- `packages/cms-client/src/contrato.ts`: `SeccionSchema` (unión discriminada en el orden de `TIPOS_DE_SECCION`),
  `AjustesSchema`, `ContenidoDeSitioSchema`, `MedioSchema`; `cliente.ts` con `obtenerSitio` (`revalidate: 60`).
- `packages/secciones/src/renderizador/registro.ts`: `combinarRegistros`; `catalogo/registro.ts`: `REGISTRO_DE_CATALOGO`;
  `lujo/registro.ts`: `crearRegistroDeLujo(manifiesto)` (el patrón de un registro que ata un dato);
  `basicos/Precio.tsx`: `EN_PESOS` (sin exportar); `basicos/BotonDeAccion.tsx`, `CabeceraGenerica.tsx`, `PieGenerico.tsx`.
- `apps/cms/src/secciones/contrato/comunes.ts`: `ContextoDeArmado { ahora; vistaPrevia; clientaId; productos? }`;
  `armarContenido.ts`: `armarContenidoDeSitio`, `bloquesQueSeMuestran`; `contenidoPublicado.ts`: `leerContenidoPublicado`;
  `productosDelSitio.ts`: `productosParaLasSecciones` (el patrón de buscar un dato solo si una sección visible lo pide).
- `apps/cms/src/secciones/bloques/index.ts`: `BLOQUE_POR_TIPO`, `BLOQUES`, `MAPEADORES`; `bloques/sabrina/` (el patrón de las
  carpetas por molde); `reglas/publicacion.ts` (reglas 2 a 10 y `ContextoDePublicacion`).
- `apps/cms/src/globals/Parametros.ts`: `lugaresDeMolde(payload, molde, req?)`.
- `apps/cms/src/seed/casaBenitez.ts` (carga idempotente de un sitio a medida con fotos de una carpeta) y `muestra.ts`.
- `sites/perfumerias/casa-benitez/`: `lib/{sitio,metadatos,textosDelSitio,vistaPrevia,vistaEnVivo,registro}.ts`, `app/
  {robots,sitemap}.ts`, los grupos `(sitio)` y `(vista-previa)`, y sus tests (`sinTextosEscritos`, `sinColoresEscritos`,
  `metadatos`, `vistaPrevia`, `vistaEnVivo`, `noEncontrado`).
- `sites/influencers/sabrina/pruebas/capturas/{capturar,pesoDeLaPagina}.mjs` y su `playwright-core` 1.59.1 fuera de las
  dependencias.

## Lo que este plan supone de los proyectos 5 y 6 (sin construir al escribirlo)

- **Del 5** (su diseño, sección 19): `CLAVES_DE_PLAN = ["generico", "aMedida"]`, `CLAVES_DE_EXTRA`, `PreciosPublicosSchema`,
  `PreciosPublicos`, `obtenerPrecios(opciones?)` desde `@axs/cms-client`; las claves también por `@axs/cms-client/claves`;
  el servicio de cortesía en `apps/cms/src/cobros/servicios/cortesia.ts` y la cortesía que la carga inicial da a cada
  cliente que crea.
- **Del 6** (su borrador del 2026-12-20, sección 14 y D29 a D31, D39 y D40; la tabla de la sección 2 del diseño de este
  expediente): la aplicación `sites/axs/`, paquete `@axs/sitio-axs`, puerto 3106; `app/layout.tsx` con Bricolage
  Grotesque y `PALETA_DE_AXS` de `lib/paleta.ts`; `CabeceraDeAxs` y `PieDeAxs` con sus huecos; `app/not-found.tsx`;
  `lib/textos.ts` y su test de que ningún `.tsx` escribe texto; `lib/cms.ts`; `vitest` con `happy-dom`; `/alta/**`; y en
  `@axs/cms-client`, `direccionDelAlta`, `leerParametrosDelAlta` y `obtenerOpcionesDelAlta`. Si el 6 terminado se llama
  distinto, se usa su nombre en cada comando y se anota.

## Restricciones globales

- **Ninguna dependencia nueva.** Las mediciones usan el `playwright-core` de fuera de las dependencias (D24).
- **Ningún precio escrito:** todo monto sale de `obtenerPrecios()`. Un test lo busca (tarea 7).
- **Ningún texto, color ni fuente escritos** en un componente de `sites/axs` ni en una exclusiva: textos del CMS, colores
  de la paleta, fuentes por `--fuente-titulos` y `--fuente-texto`. Lo único que la vidriera escribe vive en `lib/textos.ts`
  del 6 («Saltar al contenido»).
- **Ninguna dirección del alta escrita** en la vidriera: toda sale de `direccionDelAlta`.
- **Nada de terceros:** ningún script, fuente, píxel ni iframe de otro origen (D13).
- **No tocar `/alta`** ni lo que el 6 puso para el alta.
- **Copy:** sin raya (em-dash) en ningún texto visible ni de partida; voseo; nombres de Formosa; sin verbos de relleno;
  números orgánicos.
- **Migraciones** (D39 del 4b): un valor nuevo de un enumerado se agrega en una migración y se usa en otra; todo `down()`
  que quita valores sigue el patrón de D55 del 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`, sin borrar filas); toda
  migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`, y se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados (`dbName` corto donde un nombre pase de 63 caracteres).
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms` ni `axs_cms_baseline`. Puertos: 3101 el CMS, 3102
  genéricos, 3104 Casa Benítez, 3106 la vidriera.
- **Lo compartido no cambia para los sitios de hoy:** el contenido publicado de Sabrina, Acosta, Rocío Villalba y Casa
  Benítez es igual antes y después de cada tarea de la fase 1.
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
5. **El armado de otro sitio:** el endpoint de Sabrina, Acosta y Casa Benítez no lee el global de parámetros y entrega
   exactamente lo de antes. Tarea 4.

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
- **DP4. Paletas:** claves `axsDia` y `axsNoche`, etiquetas «Día» y «Noche». `axsDia` tiene los valores de
  `PALETA_DE_AXS` del 6; `axsNoche`, los de partida de la sección 5 del diseño.
- **DP5. Marcas permitidas por campo:** `axsRubros.rubros.textoDeLugares`: `{lugares}`; `axsPlanes.textos.ahorroAnual`:
  `{porcentaje}`; `conPagoInicial`: `{monto}`, `{cuotas}`; `pagoInicialDeContado`: `{monto}`; `cambioDePrecios`: `{fecha}`;
  `axsLujo.textoDelPrecio`: `{monto}`. Viven en `MARCAS_DE_AXS` de `catalogo/axs/claves.ts` (sin Zod, también las lee el
  panel).
- **DP6. El sitio:** `SLUG_DEL_SITIO = "sitio-de-axs"` en `sites/axs/lib/sitio.ts`; `RUTAS` y `VAN_AL_INICIO` en
  `lib/paginas.ts`; `RUTA_DE_RUBRO` y `RUTA_DE_DOCUMENTO` (`privacidad`, `arrepentimiento`) en `lib/rubros.ts` y
  `lib/legales.ts`.
- **DP7. Revalidación:** cada página exporta `revalidate = 60`; `obtenerPrecios` guarda 300 por su cuenta.
- **DP8. Comandos:** `pnpm --filter @axs/sitio-axs test`, `pnpm --filter @axs/cms test -- <ruta>`, `pnpm --filter
  @axs/cms-client test`, `pnpm --filter @axs/secciones test`, `pnpm test`, `pnpm typecheck`, `pnpm lint`.

---

## Fase 1: el CMS

### Task 1: Comparar la base del 6 y fijar los botones al alta

**Juicio:** mecánico.

**Files:**
- Create: `sites/axs/tests/botonesAlAlta.test.ts`
- Create (solo si el 6 terminado no exporta `direccionDelAlta`): `sites/axs/lib/alta.ts` con esa firma
- Modify: `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/decisiones.md` (una entrada por cada diferencia, desde D32)

**Interfaces:**
- Consumes: `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? }): string` y `leerParametrosDelAlta(consulta,
  rubrosAbiertos)` del 6 (diseño, sección 9).
- Produces: `PEDIDOS_DE_LA_VIDRIERA` en `sites/axs/lib/paginas.ts`: los tres pedidos que usa la vidriera (`{ plan:
  "generico" }`, `{ plan: "generico", rubro }` por cada clave de `CLAVES_DE_MOLDE_GENERICO`, `{ plan: "aMedida" }`).

- [ ] **Step 1: Recorrer la tabla de la sección 2 del diseño** contra `sites/axs/` y anotar en `decisiones.md` cada
  diferencia con el borrador del 6. Si falta la aplicación o `/alta`, detenerse e informarlo.
- [ ] **Step 2: Tests, en rojo:** `cada pedido de la vidriera vuelve igual con leerParametrosDelAlta` (ida y vuelta, con
  todos los rubros abiertos); `el genérico sin rubro es /alta?plan=generico`; `el genérico con perfumes es
  /alta?plan=generico&rubro=perfumes`; `el a medida no lleva rubro`.
- [ ] **Step 3: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs test -- tests/botonesAlAlta.test.ts`
- [ ] **Step 4: Implementar** `PEDIDOS_DE_LA_VIDRIERA`.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): los botones de la vidriera al alta`

---

### Task 2: Claves, paletas y molde `axs`

**Juicio:** integración, de riesgo alto (migración de enumerados).

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/claves.ts`, `molde.ts`
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`TIPOS_DE_SECCION`, `VARIANTES`, `FAMILIAS`, `Familia`,
  `CLAVES_DE_PALETA`, `CLAVES_DE_MOLDE`), `moldes.ts` (`MOLDES.axs`)
- Create: `packages/secciones/src/paletas/axs.ts`; Modify: `paletas/index.ts`
- Modify: `sites/axs/lib/paleta.ts` (del 6: `PALETA_DE_AXS` pasa a reexportar `PALETA_AXS_DIA`, con los mismos valores)
- Modify: `packages/secciones/src/basicos/Precio.tsx` (exporta `formatearPesos`)
- Create: migración `<fecha>_molde_axs_valores` (los valores nuevos de los enumerados de molde y de paleta)
- Test: `packages/cms-client/tests/catalogo.test.ts`, `packages/secciones/tests/paletas.test.ts` (o el de contraste de
  hoy), `packages/secciones/tests/precio.test.tsx`, el test de migraciones del CMS que cubre los enumerados, el de la paleta
  del alta del 6 (sin cambios)

**Interfaces:**
- Produces: `TIPOS_DE_AXS`, `VARIANTES_DE_AXS`, `FAMILIAS_DE_AXS`, `ETIQUETAS_DE_AXS`, `MARCAS_DE_AXS` (DP2, DP3, DP5), todavía
  fuera de `TIPOS_DE_SECCION`; `MOLDE_AXS` con solo sus cinco tipos de catálogo (`proposito`, `comoTrabajo`, `testimonios`,
  `faq`, `contacto`), sin obligatorias y con `minimoDeVisibles: 3`; `PALETA_AXS_DIA`, `PALETA_AXS_NOCHE`
  (`PaletaDelCatalogo`); `formatearPesos(monto: number): string`.

- [ ] **Step 1: Tests, en rojo:** `armarMolde acepta el molde axs`; `el molde axs es a medida y no está entre los
  genéricos`; `axs ofrece una paleta oscura` (el test de la regla del 2026-12-20 lo recorre solo); `cada paleta de axs
  pasa AA en los pares del proyecto 4`; `PALETA_DE_AXS del alta es la misma que antes` (valores comparados uno por uno);
  `formatearPesos(29900) da «$ 29.900»` y `Precio dibuja igual que antes` (el test de hoy sin cambios); `las marcas de
  MARCAS_DE_AXS son de la lista de DP5`; `la migración sube, baja y vuelve a subir`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Las exclusivas entran en `TIPOS_DE_SECCION` (después de las que existan, antes del lujo)
  recién con su bloque, en las tareas 3 y 4, que también las suman al molde.
- [ ] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [ ] **Step 5: Validar rompiendo:** quitar `axsNoche` del molde (falla la regla de la paleta oscura); bajar el texto de
  `axsDia` a `#6B6F78` (falla el contraste).
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(catalogo): claves, paletas y molde del sitio de Axs`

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
- Create: migración `<fecha>_bloques_de_axs_1` (generada con `payload migrate:create`)
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `packages/cms-client/tests/contrato.test.ts`

**Interfaces:**
- Consumes: las claves de la tarea 2.
- Produces: `SeccionDeAxsPortada`, `SeccionDeAxsPanel`, `SeccionDeAxsAMedida`, `SeccionDeAxsLujo`, `SeccionDeAxsCierre`,
  `Ejemplo` (tipos del contrato con los campos de la sección 8 y 14 del diseño); en el CMS, `campoSeo` y `campoEjemplos` de
  `bloques/axs/comunes.ts`.

- [ ] **Step 1: Tests, en rojo:** `cada bloque guarda y se lee por REST y por la API local`; `los topes de la sección 8 se
  rechazan con el mensaje de Payload en castellano`; `el destino del enlace secundario de la portada solo acepta planes o
  aMedida`; `un enlace de ejemplo sin https se rechaza` (regla 8); `el video del lujo es de la biblioteca de videos del
  mismo cliente`; `el mapeador arma cada sección como su esquema y una foto de otro cliente sale ausente`; `la migración
  sube, baja y vuelve a subir`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Los bloques siguen el patrón de `bloques/sabrina/`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar `http://` en el enlace de un ejemplo; mapear el video sin mirar su cliente.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): portada, panel, a medida, lujo y cierre del sitio de Axs`

---

### Task 4: Planes, rubros y legales, y los lugares en el armado

**Juicio:** integración, de riesgo alto (toca el armado de todo sitio).

**Files:**
- Modify: `packages/cms-client/src/catalogo/axs/esquemas.ts` (los tres esquemas), `contrato.ts`, `catalogo/claves.ts` (los
  tres tipos), `catalogo/axs/molde.ts` (queda como la sección 7 del diseño: los trece tipos, sus cuatro obligatorias y
  `minimoDeVisibles: 6`)
- Create: `apps/cms/src/secciones/bloques/axs/{planes,rubros,legales}.ts`; Modify: `bloques/index.ts`
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`ContextoDeArmado.lugaresPorMolde`),
  `contrato/contenidoPublicado.ts`, y los dos llamadores de la vista previa (`secciones/vistaPrevia/leerBorrador.ts` y la
  ruta de la vista al costado)
- Create: `apps/cms/src/secciones/lugaresDelArmado.ts`
- Create: migración `<fecha>_bloques_de_axs_2`
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `apps/cms/tests/integracion/lugares-en-el-armado.test.ts`,
  `apps/cms/tests/integracion/contenido-publicado-filtra.test.ts` (los sitios de hoy, antes y después)

**Interfaces:**
- Consumes: `lugaresDeMolde(payload, molde, req?)`.
- Produces: `SeccionDeAxsPlanes`, `SeccionDeAxsRubros` (cada rubro con `lugares: number`), `SeccionDeAxsLegales`;
  `lugaresParaLasSecciones(payload: Payload, bloques: readonly { blockType: string }[], req?: PayloadRequest):
  Promise<Readonly<Record<ClaveMoldeGenerico, number>> | undefined>` (indefinido si ninguna sección es `axsRubros`).

- [ ] **Step 1: Tests, en rojo:**
  - `planes tiene exactamente dos, uno por clave`, `rubros acepta solo claves de CLAVES_DE_MOLDE_GENERICO`, `legales tiene
    los dos documentos` (topes de Payload); `el molde axs queda igual a la tabla de la sección 7 del diseño`; `un apartado legal pasa de 3000 y se rechaza`.
  - `el contenido publicado del sitio de Axs trae en cada rubro los lugares del parámetro` y `después de cambiar el
    parámetro a 7, trae 7` (en lo publicado, en la vista previa de la pestaña y en la vista al costado).
  - `un sitio sin axsRubros no lee el global de parámetros` (espía en `payload.findGlobal` con el slug `parametros`, en
    Sabrina, Acosta y Casa Benítez).
  - `el contenido publicado de Sabrina, Acosta, Rocío Villalba y Casa Benítez es igual antes y después` (el JSON entero).
  - `el mapeador de rubros sin lugares lanza`.
  - `la migración sube, baja y vuelve a subir`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** `lugaresParaLasSecciones` mira las secciones visibles, como `productosParaLasSecciones`; los
  tres llamadores lo pasan en el contexto.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** leer el global siempre (falla el espía); poner `lugares` fijo en 5 (falla el de 7);
  omitir el dato en la vista al costado.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): planes, rubros y legales del sitio de Axs, con los lugares del parámetro`

---

### Task 5: Reglas del sitio de Axs

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/secciones/reglas/axs.ts`
- Modify: el hook de cada guardado de `sitios` y `reglas/publicacion.ts` (las llaman)
- Test: `apps/cms/tests/unitarios/secciones/reglas-de-axs.test.ts`, `apps/cms/tests/integracion/publicar-sitio-de-axs.test.ts`

**Interfaces:**
- Consumes: `MARCAS_DE_AXS` (tarea 2).
- Produces: `reglasDeAxsAlGuardar(datos): Incumplimiento[]`, `reglasDeAxsAlPublicar(visibles): Incumplimiento[]`, con
  los mensajes de la sección 13 del diseño, palabra por palabra.

- [ ] **Step 1: Tests, en rojo:** uno por fila de la sección 13: `una marca de otro campo se rechaza` (`{monto}` en
  `textoDeLugares`: `La marca {monto} no existe en este texto. Se puede usar {lugares}.`); `una marca inventada se
  rechaza`; `un texto sin marcas pasa`; `un rubro repetido`, `un plan repetido`, `un documento repetido`; al publicar,
  `faltan planes`, `faltan documentos legales`, `un ejemplo inventado sin aclaración`, `uno real sin aclaración pasa`;
  `las reglas no miran secciones de otro molde` (un sitio de Sabrina con un texto que dice `{monto}` publica igual).
  Por la API: `PATCH` con una marca inválida da 400 con el mensaje; la vista al costado lo avisa.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar cualquier `{palabra}`; exigir aclaración también a un ejemplo real.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): reglas del sitio de Axs`

---

### Task 6: Plantilla, capturas y carga inicial del cliente `sitio-de-axs`

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/plantilla.ts` (los textos de partida y los legales con `reemplazar(...)`)
- Create: `sites/axs/pruebas/capturas/ejemplos.mjs`; Modify: `sites/axs/.gitignore` (o el de la raíz) con
  `pruebas/capturas/salida/`
- Create: `apps/cms/src/seed/sitioDeAxs.ts`; Modify: `apps/cms/src/seed/index.ts`
- Test: `apps/cms/tests/integracion/carga-del-sitio-de-axs.test.ts`, `sites/axs/tests/ejemplos.test.ts` (los argumentos y
  los nombres de salida del script, sin navegador)

**Interfaces:**
- Consumes: la cortesía del proyecto 5; el muestrario de la aplicación genérica (`/muestrario`, con `paleta` por parámetro).
- Produces: `cargarSitioDeAxs(payload, opciones: { capturas: string }): Promise<void>`, idempotente; el script escribe
  `salida/portada-muestrario.jpg`, `salida/<rubro>.jpg` y `salida/casa-benitez.jpg` (1440 y 390 en dos archivos cada uno).

- [ ] **Step 1: Escribir la plantilla** con los textos de partida (diseño, secciones 8.1 y 25), con las reglas del copy y
  sin raya. Los dos documentos legales con `reemplazar(...)`.
- [ ] **Step 2: Tests, en rojo:** `la carga crea el cliente sitio-de-axs con nombre Axs, su cortesía y su sitio con el
  molde axs`; `repetirla no duplica nada`; `el sitio nace con las visibles y ocultas de la sección 7, en ese orden`;
  `publicarlo se rechaza por los textos legales de ejemplo` y `al reemplazarlos, se publica`; `las capturas quedan en la
  biblioteca del cliente con su texto alternativo`; `sin la carpeta de capturas, la carga lo dice y no crea nada a medias`;
  `ningún texto de partida tiene raya`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** la carga (con el patrón de `casaBenitez.ts`) y el script (con el de `capturar.mjs`: viewport
  exacto, `deviceScaleFactor` 1, menos movimiento, se detiene si el ancho no es el pedido).
- [ ] **Step 5: Correr el script a mano** contra la aplicación genérica (3102) y Casa Benítez (3104) con la carga inicial y
  mirar cada imagen. Anotar en `decisiones.md` si alguna no sirve.
- [ ] **Step 6: Verde, suite completa, `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): carga inicial del sitio de Axs con sus capturas`

---

## Fase 2: el sitio

### Task 7: La base de las páginas

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/lib/{sitio,contenido,precios,paginas,rubros,legales,marcas,registro,metadatos}.ts`; Modify: `lib/textos.ts` del 6 («Saltar al contenido»)
- Create: `sites/axs/app/(vidriera)/layout.tsx` (el 404 es el `app/not-found.tsx` del 6)
- Create: `sites/axs/components/vidriera/{MenuDeLaVidriera,EnlacesDelPie,BotonAlAlta}.tsx` (van en los huecos de
  `CabeceraDeAxs` y `PieDeAxs` del 6)
- Test: `sites/axs/tests/{paginas,rubros,marcas,precios,sinTextosEscritos,sinColoresEscritos,sinPreciosEscritos,sinAltaEscrita,cabeceraYPie}.test.ts(x)`

**Interfaces:**
- Consumes: `direccionDelAlta`, `obtenerOpcionesDelAlta` (6) y `PEDIDOS_DE_LA_VIDRIERA` (tarea 1); `obtenerSitio`, `obtenerPrecios`, `PreciosPublicos`; `formatearPesos` (tarea 2).
- Produces:
  - `leerVidriera(): Promise<ContenidoDeSitio>` (con `cache` de React; `SitioNoDisponible` del 5 se deja subir).
  - `leerPrecios(): Promise<PreciosPublicos | null>` (con `cache`; un error da `null` y un `console.error` sin detalle).
  - `leerRubrosAbiertos(): Promise<readonly ClaveMoldeGenerico[] | null>` (de `obtenerOpcionesDelAlta`, con `cache`; un
    error da `null`, y con `null` valen los rubros del contenido, D21).
  - `RUTAS`, `VAN_AL_INICIO`, `seccionesDelInicio`, `seccionDe`, `menuDe` (diseño, sección 6).
  - `RUTA_DE_RUBRO: Readonly<Record<ClaveMoldeGenerico, string>>`, `rubroDeLaRuta(ruta: string): ClaveMoldeGenerico | null`;
    `RUTA_DE_DOCUMENTO`, `documentoDeLaRuta(ruta: string)`.
  - `completarMarcas(texto: string, valores: Readonly<Record<string, string>>): string`.
  - `fechaLarga(dia: string): string` (`"2027-04-01"` da `"1 de abril de 2027"`, como fecha de calendario).
  - `crearRegistroDeLaVidriera(precios: PreciosPublicos | null, pagina: "inicio" | "completa"): Registro` (las
    exclusivas entran en las tareas 8 a 12; esta tarea deja el registro con el catálogo).
  - `metadatosDe(ajustes, pagina: { titulo; descripcion; imagen; ruta }): Metadata`, `viewportDe(ajustes)`, `paletaDe(ajustes)`
    (el patrón de Casa Benítez, con `axsDia` y `axsNoche`).

- [ ] **Step 1: Tests, en rojo:**
  - `seccionesDelInicio deja las del inicio en el orden del documento y saca faq, axsLujo, contacto y axsLegales`.
  - `menuDe nombra rubros, planes y a medida con su etiquetaDelMenu` y `sin axsAMedida no la nombra`.
  - `hay una ruta por cada clave de CLAVES_DE_MOLDE_GENERICO y no se repiten`; `rubroDeLaRuta("perfumes") es null`
    (la clave interna no es una ruta); `rubroDeLaRuta("Perfumerias") es null`.
  - `completarMarcas reemplaza cada marca y deja el resto igual`.
  - `fechaLarga("2027-04-01") es «1 de abril de 2027» con TZ=UTC y con TZ=America/Argentina/Buenos_Aires`.
  - `leerPrecios da null si obtenerPrecios lanza` y `si la forma no es la del esquema`.
  - `la cabecera tiene el nombre, el menú y el botón al alta con el texto de la portada`; `el pie tiene contacto, las
    legales, el enlace de arrepentimiento con el título de su documento y el de las condiciones del 6`; `el layout pone la paleta del sitio y «Saltar al
    contenido»`.
  - Los detectores: ningún texto ni color escritos en `components/` y `app/` (copiados de Casa Benítez); `ningún monto
    escrito` (sección 22 del diseño); `ningún /alta escrito en la vidriera` (todo sale de `direccionDelAlta`).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** El layout de `(vidriera)` pone el menú y el botón en el hueco de `CabeceraDeAxs` y los
  enlaces en el de `PieDeAxs`, las variables de la paleta elegida en el panel en su contenedor y el estilo de animación.
  Cada página de las tareas 8 a 12 exporta `generateMetadata` con `metadatosDe` y el `seo` de su sección (diseño,
  sección 16), con su test de título, descripción, imagen para compartir y canónica con y sin dominio.
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): base de las páginas de la vidriera`

---

### Task 8: El inicio

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsPortada,AxsRubrosResumen,AxsPanel,AxsPlanesResumen,AxsAMedidaResumen,AxsCierre}.tsx`
- Create: `sites/axs/app/(vidriera)/page.tsx`
- Modify: `sites/axs/lib/registro.ts`, `lib/metadatos.ts` (la `Organization`)
- Test: `sites/axs/tests/inicio.test.tsx`, `sites/axs/tests/metadatos.test.ts`

**Interfaces:**
- Consumes: todo lo de la tarea 7; `Reveal` y `useSeMueve` del paquete.
- Produces: `datosEstructuradosDelInicio(ajustes): object` y su versión para el script con `jsonParaUnScript`.

- [ ] **Step 1: Tests, en rojo:** `el inicio dibuja las secciones del inicio en el orden del documento`; `la portada tiene
  un h1, el texto, el botón al alta del genérico y el enlace secundario a /planes` y `no tiene más de cuatro elementos de
  texto`; `la imagen de la portada es la única con prioridad`; `el resumen de planes muestra el mensual de cada plan con
  formatearPesos` y `sin precios muestra textos.sinPrecios y ningún número`; `el resumen de rubros enlaza a
  /rubros/marca-personal y /rubros/perfumerias`; `el cierre lleva al genérico y su secundario a aMedida`; `con menos
  movimiento nada se anima` (el abanico queda abierto); `la Organization escapa un </script> del pie`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar** con la dirección de la sección 5 del diseño (impeccable, `reference/brand.md`): el abanico de
  la portada es la imagen de la carga, no una composición en CSS.
- [ ] **Step 4: Mirar el inicio** en `next start` (3106) con el CMS (3101) a 1440 y 390.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): el inicio`

---

### Task 9: Planes y precios

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/AxsPlanesCompletos.tsx`; `sites/axs/app/(vidriera)/planes/page.tsx`
- Modify: `sites/axs/lib/registro.ts`, `lib/metadatos.ts` (el `Service`)
- Test: `sites/axs/tests/planes.test.tsx`

**Interfaces:**
- Produces: `textosDePrecioDelPlan(plan: PreciosPublicos["planes"][number], textos, descuentoAnual): { mensual: string;
  anual: string | null; pagoInicial: string }` (en `lib/precios.ts`); `datosEstructuradosDePlanes(precios | null)`.

- [ ] **Step 1: Tests, en rojo** (Foco 1 y 2):
  - `cada plan muestra nombre y descripción de la lista, lo que incluye del CMS, el mensual, el anual y su ahorro`.
  - `con descuentoAnual 0 no hay línea de ahorro`.
  - `el genérico dice sinPagoInicial; el a medida, conPagoInicial con 300000 y 3`; `con cuotas 1, pagoInicialDeContado`.
  - `los extras salen de la lista, con «Desde» si desde es verdadero`.
  - `con proximaLista dice cambioDePrecios con «1 de abril de 2027»`; `sin proximaLista no lo dice`.
  - `sin precios: ningún número en la sección, textos.sinPrecios, los botones al alta siguen`.
  - `las preguntas frecuentes van después de los planes`.
  - `el Service trae un Offer por plan con priceCurrency ARS`; `sin precios, sin ofertas`.
  - `el botón del genérico lleva a /alta?plan=generico y el del a medida a /alta?plan=aMedida`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** La lista de extras con filetes finos, no tarjetas (diseño, sección 5).
- [ ] **Step 4: Validar rompiendo:** formatear `vigenteDesde` con `new Date(dia)` (falla con TZ=UTC); dibujar `0 %`.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): planes y precios`

---

### Task 10: Las páginas de los rubros

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsRubroDetalle,Ejemplos}.tsx`; `sites/axs/app/(vidriera)/rubros/[rubro]/page.tsx`
- Test: `sites/axs/tests/rubros.test.tsx`

**Interfaces:**
- Consumes: `rubroDeLaRuta`, `RUTA_DE_RUBRO`, `seccionDe`.
- Produces: `generateStaticParams()` (uno por rubro del contenido publicado), `generateMetadata` con el `seo` del rubro.

- [ ] **Step 1: Tests, en rojo** (Foco 3 y 4): `la página del rubro muestra su captura, lo que trae, el texto de lugares
  con el número del contrato y sus ejemplos`; `el botón lleva al genérico con ese rubro y el secundario al a medida, sin
  rubro`; `un ejemplo inventado muestra su aclaración debajo de la captura, fuera de la imagen`; `un ejemplo sin
  enlace no dibuja un enlace vacío`; `/rubros/perfumes, /rubros/Perfumerias, /rubros/%2e%2e y un rubro quitado del
  documento dan 404`; `los parámetros estáticos son los rubros del contenido`; `un rubro cerrado en las opciones del alta
  no tiene página ni resumen` y `si las opciones no llegan, valen los del contenido` (D21).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): páginas de los rubros`

---

### Task 11: El plan a medida y el lujo

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsAMedidaCompleta,AxsLujo}.tsx`; `sites/axs/app/(vidriera)/a-medida/page.tsx`
- Test: `sites/axs/tests/aMedida.test.tsx`

- [ ] **Step 1: Grabar el video del lujo** de Casa Benítez (3104) a 1280 px, menos de 10 MB en MP4, con su póster, y
  subirlos desde el panel al cliente `sitio-de-axs` (no va a git). Si la prueba del material del 4b no salió todavía, se
  graba la versión estática y `axsLujo` sigue oculta.
- [ ] **Step 2: Tests, en rojo** (Foco 3 y 4): `la página muestra los puntos, el plazo, los ejemplos y el pago del diseño
  desde los precios`; `el botón lleva a /alta?plan=aMedida`; `el video tiene controles, póster y preload none, y no
  tiene autoplay`; `el precio del lujo usa el extra productoDeLujo con «Desde»`; `sin axsLujo visible la página no la
  dibuja`; `con axsAMedida oculta, /a-medida da 404 y el inicio no la resume`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): plan a medida y lujo`

---

### Task 12: Contacto, legales, mapa del sitio y robots

**Juicio:** integración.

**Files:**
- Create: `sites/axs/components/vidriera/AxsDocumentoLegal.tsx`; `sites/axs/app/(vidriera)/contacto/page.tsx`,
  `legales/[documento]/page.tsx`
- Create: `sites/axs/app/sitemap.ts`, `sites/axs/app/robots.ts` (los deja al 7 el 6, su D40)
- Create (si el 6 no lo dejó y el 8 no empezó): `sites/axs/Dockerfile`, copiado de Casa Benítez, con su `dockerfile.test.ts`
- Test: `sites/axs/tests/{contacto,legales,sitemap,robots}.test.ts(x)`

- [ ] **Step 1: Tests, en rojo:** `contacto dibuja la sección del catálogo`; `cada documento legal tiene su título, la
  fecha de actualización y un párrafo por bloque de texto, sin HTML` (un `<script>` en el texto sale como texto);
  `/legales/otro y /legales/terminos dan 404`; `el mapa del sitio, con dominio, tiene el inicio, planes, a medida,
  contacto, un rubro por ítem abierto, las dos legales y /alta, con direcciones completas` y `sin dominio está vacío`;
  `robots sin dominio no deja indexar nada` y `con dominio deja todo menos /alta/ y la vista previa, con el mapa`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): contacto, legales, mapa del sitio y robots`

---

### Task 13: La vista previa del panel

**Juicio:** integración, de riesgo alto (token y origen de la vista al costado).

**Files:**
- Create (copiados de Casa Benítez, o desde el paquete si la mudanza ya se hizo, D23): `sites/axs/lib/{vistaPrevia,vistaEnVivo,textosDeLaVistaPrevia}.ts`,
  `sites/axs/app/(vista-previa)/`, `sites/axs/components/{VistaDelBorrador,VistaEnVivoDeLaVidriera}.tsx`
- Modify: `sites/axs/proxy.ts` (`frame-ancestors` del panel en la vista al costado)
- Test: `sites/axs/tests/{vistaPrevia,vistaEnVivo,layoutDeLaVistaPrevia}.test.ts(x)` (copiados y adaptados)

- [ ] **Step 1: Tests, en rojo:** los de Casa Benítez con el slug del sitio; además `la vista previa dibuja todas las
  secciones visibles una debajo de otra con su componente completo`; `los enlaces internos no navegan en la vista al
  costado`; `los precios llegan del servidor y sin ellos se ve textos.sinPrecios`; `la vista previa no indexa`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Probar a mano** desde el panel (`URL_BASE_DE_VISTA_PREVIA=http://localhost:3106` en la línea del comando):
  la pestaña y la vista al costado, cambiando un título, una marca inválida (el aviso) y el orden del inicio.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): vista previa del panel`

---

## Fase 3: diseño, medición y cierre

### Task 14: Diseño con capturas y `PRODUCT.md`

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/PRODUCT.md`
- Modify: `packages/secciones/src/paletas/axs.ts` (valores finales), los componentes de `components/vidriera/` y los
  textos de partida de `catalogo/axs/plantilla.ts` si la pasada lo pide

- [ ] **Step 1: Escribir `PRODUCT.md`** con el formato de los de Casa Benítez y la aplicación genérica: registro `brand`,
  usuarios, propósito, personalidad (las tres palabras y el objeto de la sección 5 del diseño), calibración (variación
  media, motion bajo, densidad baja), paletas, tipografía, anti-referencias y la regla de las capturas reales.
- [ ] **Step 2: Pasada de diseño** con la skill impeccable (`SKILL.md` y `reference/brand.md`, sin sus scripts de
  navegador): la prueba de la IA, la frase del competidor, eyebrows, tarjetas iguales, raya, largos de línea.
- [ ] **Step 3: Capturas** con `capturar.mjs` de cada página a 1440 y 390, con `axsDia` y `axsNoche`, con `suave` y
  `sin-animacion`, en `sites/axs/pruebas/capturas/salida/`. Las mira Fabricio y se anota su respuesta en `decisiones.md`.
- [ ] **Step 4: `pnpm test`, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): diseño final de la vidriera`

---

### Task 15: Rendimiento y accesibilidad

**Juicio:** integración.

**Files:**
- Create: `sites/axs/pruebas/medirLcp.mjs`, `sites/axs/pruebas/pesoDeLaPagina.mjs` (adaptado de Sabrina a cada ruta)
- Create: `sites/axs/tests/{sinTerceros,estructura}.test.ts(x)`

- [ ] **Step 1: Tests, en rojo:** `el HTML del build no pide nada de otro origen` (recorre `src`, `href` de `link` y
  `script`, e `iframe` de cada página de `.next/server/app/`, y solo acepta el propio y el del CMS); `cada página tiene un
  h1, main, nav, header, footer y el enlace «Saltar al contenido»`; `toda imagen tiene texto alternativo`.
- [ ] **Step 2: Correrlos y verlos fallar** (sin build, el test de terceros se salta con un aviso, como el de peso de
  Sabrina).
- [ ] **Step 3: Implementar `medirLcp.mjs`:** `playwright-core` 1.59.1 de fuera de las dependencias, 390 px, CDP con red de
  1,6 Mbps y 150 ms y CPU por 4, cinco cargas por ruta, la mediana de LCP y CLS; sale con 0 si las tres rutas pasan los
  presupuestos de la sección 17 del diseño y con 1 si alguna no, diciendo cuál y por cuánto.
- [ ] **Step 4: Medir** `/`, `/planes` y `/rubros/perfumerias` en `next start` con el CMS y la carga inicial; correr
  `pesoDeLaPagina.mjs`. Corregir hasta que pasen y anotar los números en el `## Cierre` del README.
- [ ] **Step 5: Accesibilidad a mano:** la auditoría de Lighthouse de Chrome en las mismas tres rutas y un recorrido solo
  con el teclado (foco visible, orden, el video). Anotar el resultado.
- [ ] **Step 6: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `test(sitio-de-axs): rendimiento, accesibilidad y sin terceros`

---

### Task 16: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (estructura del monorepo con `sites/axs`, el molde `axs`, el dato de lugares en
  el armado, el roadmap con el proyecto 7), `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/README.md` (estado y
  `## Cierre`), `tareas.md` (casillas)

- [ ] **Step 1: Romper a propósito** sobre una copia las reglas que tocan lo que ve el público (CLAUDE.md, «Tests»): la
  aclaración de un ejemplo inventado, los textos legales de ejemplo, la marca de otro campo, el `null` de los precios y la
  lectura del global solo con `axsRubros`. Ver que la suite lo nota y anotar cada caso.
- [ ] **Step 2: Escribir el `## Cierre`:** lo verificado (tests, mediciones, capturas, vista previa), lo diferido (textos
  legales revisados, permiso de Sabrina, dominio y despliegue, medición de visitas) y las decisiones que siguen «a
  confirmar».
- [ ] **Step 3: Actualizar el overview.**
- [ ] **Step 4: `pnpm test`, `pnpm typecheck`, `pnpm lint` y commit.** `docs(sitio-de-axs): cierre`
