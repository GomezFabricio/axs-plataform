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
> Numeración: D1 a D53 son decisiones de este expediente (D32 a D53, de las dos lecturas de la revisión del 2026-12-20; la tarea 1
> suma las suyas desde la siguiente libre); DP1 a DP9, del plan (abajo).

**Objetivo:** que una persona llegue a la vidriera de Axs, vea los planes con los precios vigentes y ejemplos reales de su
rubro, y entre al alta con su plan y su rubro elegidos; y que Axs edite todo eso desde su panel.

**Arquitectura:** el contenido es el documento de `sitios` del cliente `sitio-de-axs`, con un molde a medida `axs` de
ocho exclusivas y cinco secciones de catálogo; las páginas se arman en `sites/axs/app/(vidriera)/` a partir de ese
documento (`lib/paginas.ts`); los precios llegan de `obtenerPrecios()` y se atan al registro de componentes.

**Tecnología:** Payload 3.93.0, Next 16.4, React 19.2, Zod 4, Tailwind 4, Framer Motion 12. Ninguna dependencia nueva.

**Diseño:** `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/diseño.md`.

## Orden con los otros proyectos

- **La fase 1 (tareas 2 a 6, el CMS) no espera al 6:** necesita del proyecto 5 su tarea 7 (cortesía y
  `servicioDisponible`) y su tarea 13 (`obtenerPrecios`, `PreciosPublicosSchema`, `CLAVES_DE_PLAN`).
- **La fase 2 (desde la tarea 1) va después del proyecto 6 entero:** la aplicación `sites/axs/`, su marco y `/alta`
  tienen que existir; y del 5, su tarea 21b con D64 (`pedirArrepentimiento` con CORS y `RUTA_DEL_ARREPENTIMIENTO`) para la
  12b.
- **De los proyectos 4 y 4b:** los sitios de muestra Rocío Villalba y Perfumería Acosta y el sitio de decants, cargados
  (las capturas de la tarea 6 salen de ellos; decants con su carpeta provisoria, `CARPETA_PROVISORIA_DE_DECANTS`); el lujo de
  decants (la portada con giro y la pasarela de giros, con su material traído con `lujo:traer`) para la grabación de la tarea 11.
- **Del sitio de decants:** nada; si sus exclusivas ya están en `TIPOS_DE_SECCION`, las de Axs van después.

## Fases

- **Fase 1, tareas 2 a 6: el CMS.** Al terminar la 6, el cliente `sitio-de-axs` existe con su molde, su contenido de
  partida, sus capturas y su cortesía, y el endpoint lo entrega con los lugares de cada rubro.
- **Fase 2, tareas 1, 7 a 12, 12b y 13: el sitio.** La tarea 1 va primera: compara el 6 terminado. Al terminar la 13, todas
  las páginas se ven con el contenido del CMS y los precios del 5, el formulario de arrepentimiento anda con el CMS caído y
  la vista previa del panel anda.
- **Fase 3, tareas 14 a 16: diseño, medición y cierre.**

Son 17 tareas, ninguna hecha. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de
riesgo alto**.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 17 a 25,5 horas. Lo realista está cerca del techo: la 4 (el
armado compartido), la 7 (la base de las páginas y los layouts), la 12b (una obligación legal) y la 13 (la vista previa)
valen cerca de dos cada una. Unas 24 horas.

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
- `apps/cms/src/seed/decants.ts` (carga idempotente de un sitio a medida con fotos de una carpeta; pone `generacion`
  en el sitio, línea 471) y `muestra.ts`; `packages/cms-client/src/catalogo/plantillas.ts` (`PLANTILLAS`: sin la plantilla
  del molde, `reglaDelTextoDeEjemplo` no pide nada, `publicacion.ts:362`).
- `apps/cms/src/secciones/vistaPrevia/leerBorrador.ts`: los dos llamadores del armado de la vista previa (líneas 110 y
  127); `reglas/publicacion.ts:400`: `reglaDeLaMismaFamilia(visibles)`.
- `sites/genericos/lib/muestrario.ts`: `/muestrario` pide `MUESTRARIO=1`, el host sin slug, y `tipo` y `variante`.
- `packages/secciones/src/basicos/BotonDeAccion.tsx`: el `principal` pinta su fondo y su contorno de foco con
  `--acento-texto` (líneas 11 y 37).
- `sites/perfumerias/decants/`: `lib/{sitio,metadatos,textosDelSitio,vistaPrevia,vistaEnVivo,registro}.ts`, `app/
  {robots,sitemap}.ts`, los grupos `(sitio)` y `(vista-previa)`, y sus tests (`sinTextosEscritos`, `sinColoresEscritos`,
  `metadatos`, `vistaPrevia`, `vistaEnVivo`, `noEncontrado`).
- `sites/influencers/sabrina/pruebas/capturas/{capturar,pesoDeLaPagina}.mjs` y su `playwright-core` 1.59.1 fuera de las
  dependencias.

## Lo que este plan supone de los proyectos 5 y 6 (sin construir al escribirlo)

- **Del 5** (su diseño, sección 19): `CLAVES_DE_PLAN = ["generico", "aMedida"]`, `CLAVES_DE_EXTRA`, `PreciosPublicosSchema`,
  `PreciosPublicos`, `obtenerPrecios(opciones?)` desde `@axs/cms-client`; las claves también por `@axs/cms-client/claves`;
  el servicio de cortesía en `apps/cms/src/cobros/servicios/cortesia.ts` y la cortesía que la carga inicial da a cada
  cliente que crea; `pedirArrepentimiento({ correo, sitio }, opciones?)` con CORS para el origen de
  `URL_DEL_SITIO_DE_AXS` y `RUTA_DEL_ARREPENTIMIENTO` por `@axs/cms-client/claves` (sus D55 y D64, tarea 21b);
  `obtenerSitio` lanza `SitioNoDisponible` cuando el endpoint responde `{ estado: "noDisponible" }` con 200 (su D61), y cada
  sitio dibuja `SitioNoDisponible` del paquete con `noindex`.
- **Del 6** (su diseño en `25d4a7a`, sección 14, D29 a D31, D39, D40, D56, D59 y D61; la tabla de la sección 2 del diseño
  de este expediente): la aplicación `sites/axs/`, paquete `@axs/sitio-axs`, puerto 3106; **sin `app/layout.tsx`
  común**: `app/(marco)/layout.tsx` raíz con Bricolage Grotesque (`lib/fuentes.ts`), `PALETA_DE_AXS` (`lib/paleta.ts`),
  `CabeceraDeAxs` y `PieDeAxs`, y `app/global-not-found.tsx`; `CabeceraDeAxs` y `PieDeAxs` con sus huecos y los enlaces
  fijos al botón de arrepentimiento (los dos) y a `/alta/condiciones` (el pie); `lib/textos.ts` (`TEXTOS_DEL_SITIO`) y su
  test de que ningún `.tsx` escribe texto; `lib/cms.ts`; `PRODUCT.md`; `next.config.ts` con `frame-ancestors 'none'` en
  `/alta/**`; `vitest` con `happy-dom`; `/alta/**` en `app/(marco)/alta/**`; en `@axs/cms-client`, `direccionDelAlta`,
  `leerParametrosDelAlta(consulta, rubrosAbiertos): { parametros, habiaInvalidos }` y `obtenerOpcionesDelAlta()` (con
  `altaSolaAbierta` y `rubros`), y `direccionDelAlta` reexportada desde `sites/axs/lib/alta/direccion.ts`. Si el 6 terminado
  se llama distinto, se usa su nombre en cada comando y se anota.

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
- **Ninguna sección pinta su fondo con el acento** (D38): el acento va en el botón, los enlaces, el subrayado del precio y
  el foco.
- **Migraciones** (D39 del 4b): un valor nuevo de un enumerado se agrega en una migración y se usa en otra; todo `down()`
  que quita valores sigue el patrón de D55 del 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`, sin borrar filas); todo
  `down()` que borra una tabla lanza, con su mensaje en castellano, si alguna tiene filas que no puso la migración (D55 del
  6, D52 del 5, D43), con el test «revertir con una fila real se niega sin cambiar nada»; toda
  migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`, y se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados (`dbName` corto donde un nombre pase de 63 caracteres).
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms` ni `axs_cms_baseline`. Puertos: 3101 el CMS, 3102
  genéricos, 3105 decants, 3106 la vidriera.
- **Lo compartido no cambia para los sitios de hoy:** el contenido publicado de Sabrina, Acosta, Rocío Villalba y
  decants es igual antes y después de cada tarea de la fase 1.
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
   exactamente lo de antes. Tarea 4.
6. **Arrepentirse con el CMS caído:** el endpoint de contenido responde 500, `noDisponible`, o el sitio no tiene el
   documento `arrepentimiento`. Se espera: `/legales/arrepentimiento` dibuja el formulario igual, con sus textos del
   código, y lo manda; sin red, el error de red. Tarea 12b.
7. **Tres iguales en el inicio por secciones de otra página:** el orden `axsRubros`, `faq`, `axsPanel`, `contacto`,
   `axsAMedida` pasa la regla 5 del documento pero dibuja tres «imagen y texto» seguidas. Se espera: no se publica, con el
   mensaje de las familias del inicio. Tarea 5.
8. **Ningún rubro abierto o el alta sola cerrada:** `obtenerOpcionesDelAlta` da `rubros: []` o `altaSolaAbierta: false`.
   Se espera: los rubros se muestran sin su botón ni su página, «Rubros» sale del menú, y los botones del genérico dicen
   el texto del alta cerrada. Si las opciones no llegan, todo como abierto. Tareas 7, 8 y 10.
9. **Un `/alta/x` enmarcado por el proxy de la vista previa:** con el `proxy.ts` sumado, `/alta/x` sigue con
   `frame-ancestors 'none'`. Tarea 13.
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
- **DP4. Paletas:** claves `axsDia` y `axsNoche`, etiquetas «Día» y «Noche». `axsDia` tiene los valores de
  `PALETA_DE_AXS` del 6; `axsNoche`, los de partida de la sección 5 del diseño.
- **DP5. Marcas permitidas por campo:** `axsRubros.rubros.textoDeLugares`: `{lugares}`; `axsPlanes.textos.ahorroAnual`:
  `{porcentaje}`; `conPagoInicial`: `{monto}`, `{cuotas}`; `pagoInicialDeContado`: `{monto}`; `cambioDePrecios`: `{fecha}`;
  `axsLujo.textoDelPrecio`: `{monto}`. Viven en `MARCAS_DE_AXS` de `catalogo/axs/claves.ts` (sin Zod, también las lee el
  panel).
- **DP6. El sitio:** `SLUG_DEL_SITIO = "sitio-de-axs"` en `sites/axs/lib/sitio.ts`; `RUTAS` en `lib/paginas.ts`;
  `VAN_AL_INICIO` en `packages/cms-client/src/catalogo/axs/claves.ts` (D40); `RUTA_DE_RUBRO` en `lib/rubros.ts`;
  `RUTA_DE_DOCUMENTO` (solo `privacidad`) en `lib/legales.ts`; el arrepentimiento usa `RUTA_DEL_ARREPENTIMIENTO` del 5.
- **DP7. Revalidación:** cada página de `(vidriera)` exporta `revalidate = 60`; `obtenerPrecios` guarda 300 por su cuenta;
  `obtenerOpcionesDelAlta` se pide desde el servidor con `next: { revalidate: 60 }`.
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
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`Familia`, `CLAVES_DE_PALETA`, `CLAVES_DE_MOLDE`), `moldes.ts`
  (`MOLDES.axs`)
- Create: `packages/secciones/src/paletas/axs.ts`; Modify: `paletas/index.ts`
- Modify: `packages/secciones/src/basicos/Precio.tsx` (exporta `formatearPesos`)
- Create: migración `<fecha>_molde_axs_valores` (los valores nuevos de los enumerados de molde y de paleta)
- Test: `packages/cms-client/tests/catalogo.test.ts`, `packages/secciones/tests/paletas.test.ts` (o el de contraste de
  hoy), `packages/secciones/tests/precio.test.tsx`, el test de migraciones del CMS que cubre los enumerados

**Interfaces:**
- Produces: `TIPOS_DE_AXS`, `VARIANTES_DE_AXS`, `FAMILIAS_DE_AXS`, `ETIQUETAS_DE_AXS`, `MARCAS_DE_AXS` (DP2, DP3, DP5), todavía
  fuera de `TIPOS_DE_SECCION`; `MOLDE_AXS` con solo sus cinco tipos de catálogo (`proposito`, `comoTrabajo`, `testimonios`,
  `faq`, `contacto`), sin obligatorias y con `minimoDeVisibles: 3`; `PALETA_AXS_DIA` (los valores de `PALETA_DE_AXS` del
  6, copiados de su diseño), `PALETA_AXS_NOCHE` (`PaletaDelCatalogo`); `formatearPesos(monto: number): string`.

- [ ] **Step 1: Tests, en rojo:** `armarMolde acepta el molde axs`; `el molde axs es a medida y no está entre los
  genéricos`; `axs ofrece una paleta oscura` (el test de la regla del 2026-12-20 lo recorre solo); `cada paleta de axs
  pasa AA en los pares del proyecto 4`; `formatearPesos(29900) es "$ 29.900"` (el espacio duro de `Intl`, D47) y
  `Precio dibuja igual que antes` (el test de hoy sin cambios); `las marcas de MARCAS_DE_AXS son de la lista de DP5`; `la
  migración sube, baja y vuelve a subir` y `revertirla con un sitio que usa axs, axsDia o axsNoche se niega sin cambiar
  nada` (D43).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Las exclusivas entran en `TIPOS_DE_SECCION` (después de las que existan, antes del lujo)
  recién con su bloque, en las tareas 3 y 4, que también las suman al molde. `lib/paleta.ts` del 6 pasa a reexportar
  `PALETA_AXS_DIA` en la tarea 7, cuando el 6 ya existe.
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
- Create: migración `<fecha>_bloques_de_axs_1` (generada con `payload migrate:create`; su `down()` se niega con filas, D43)
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `packages/cms-client/tests/contrato.test.ts`

**Interfaces:**
- Consumes: las claves de la tarea 2.
- Produces: `SeccionDeAxsPortada` (con `imagen`, `imagenCelular` y `textoDelBotonSinAlta`, D36 y D37), `SeccionDeAxsPanel`,
  `SeccionDeAxsAMedida`, `SeccionDeAxsLujo`, `SeccionDeAxsCierre`, `Ejemplo` (tipos del contrato con los campos de las
  secciones 8 y 14 del diseño); en el CMS, `campoSeo` y `campoEjemplos` de `bloques/axs/comunes.ts`.

- [ ] **Step 1: Tests, en rojo:** `cada bloque guarda y se lee por REST y por la API local`; `los topes de la sección 8 se
  rechazan con el mensaje de Payload en castellano`; `el destino del enlace secundario de la portada solo acepta planes o
  aMedida`; `la portada no se publica sin imagenCelular`; `un enlace de ejemplo sin https se rechaza` (regla 8); `el video
  del lujo es de la biblioteca de videos del mismo cliente`; `el mapeador arma cada sección como su esquema y una foto de
  otro cliente sale ausente`; `la migración sube, baja y vuelve a subir`; `revertirla con una fila real en una tabla de
  axs se niega sin cambiar nada` (D43).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Los bloques siguen el patrón de `bloques/sabrina/`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar `http://` en el enlace de un ejemplo; mapear el video sin mirar su cliente;
  dejar que el `down()` borre las tablas con filas.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): portada, panel, a medida, lujo y cierre del sitio de Axs`

---

### Task 4: Planes, rubros y legales, y los lugares en el armado

**Juicio:** integración, de riesgo alto (toca el armado de todo sitio).

**Files:**
- Modify: `packages/cms-client/src/catalogo/axs/esquemas.ts` (los tres esquemas), `contrato.ts`, `catalogo/claves.ts` (los
  tres tipos), `catalogo/axs/claves.ts` (`VAN_AL_INICIO`, D40), `catalogo/axs/molde.ts` (queda como la sección 7 del
  diseño: los trece tipos, sus cuatro obligatorias y `minimoDeVisibles: 6`)
- Create: `apps/cms/src/secciones/bloques/axs/{planes,rubros,legales}.ts`; Modify: `bloques/index.ts`
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`ContextoDeArmado.lugaresPorMolde`),
  `contrato/contenidoPublicado.ts`, y los dos llamadores de la vista previa en `secciones/vistaPrevia/leerBorrador.ts`
  (líneas 110 y 127)
- Create: `apps/cms/src/secciones/lugaresDelArmado.ts`
- Create: migración `<fecha>_bloques_de_axs_2` (su `down()` se niega con filas, D43)
- Test: `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `apps/cms/tests/integracion/lugares-en-el-armado.test.ts`,
  `apps/cms/tests/integracion/contenido-publicado-filtra.test.ts` (los sitios de hoy, antes y después)

**Interfaces:**
- Consumes: `lugaresDeMolde(payload, molde, req?)`.
- Produces: `SeccionDeAxsPlanes`, `SeccionDeAxsRubros` (cada rubro con `lugares: number`), `SeccionDeAxsLegales` (dos
  documentos, `privacidad` y `arrepentimiento`); `VAN_AL_INICIO: readonly TipoDeSeccion[]` (`axsPortada`, `proposito`,
  `comoTrabajo`, `axsRubros`, `axsPanel`, `axsPlanes`, `axsAMedida`, `testimonios`, `axsCierre`);
  `lugaresParaLasSecciones(payload: Payload, bloques: readonly { blockType: string }[], req?: PayloadRequest):
  Promise<Readonly<Record<ClaveMoldeGenerico, number>> | undefined>` (indefinido si ninguna sección es `axsRubros`).

- [ ] **Step 1: Tests, en rojo:**
  - `planes tiene exactamente dos, uno por clave`, `rubros acepta solo claves de CLAVES_DE_MOLDE_GENERICO`, `legales tiene
    los dos documentos` (topes de Payload); `el molde axs queda igual a la tabla de la sección 7 del diseño`; `un apartado
    legal pasa de 3000 y se rechaza`.
  - `el contenido publicado del sitio de Axs trae en cada rubro los lugares del parámetro` y `después de cambiar el
    parámetro a 7, trae 7` (en lo publicado y en los dos llamadores de `leerBorrador.ts`).
  - `un sitio sin axsRubros no lee el global de parámetros` (espía en `payload.findGlobal` con el slug `parametros`, en
    Sabrina, Acosta y decants).
  - `el contenido publicado de Sabrina, Acosta, Rocío Villalba y decants es igual antes y después` (el JSON entero).
  - `el mapeador de rubros sin lugares lanza`.
  - `la migración sube, baja y vuelve a subir`; `revertirla con una fila real se niega sin cambiar nada` (D43).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** `lugaresParaLasSecciones` mira las secciones visibles, como `productosParaLasSecciones`; los
  tres llamadores lo pasan en el contexto.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** leer el global siempre (falla el espía); poner `lugares` fijo en 5 (falla el de 7);
  omitir el dato en uno de los llamadores de la vista previa.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): planes, rubros y legales del sitio de Axs, con los lugares del parámetro`

---

### Task 5: Reglas del sitio de Axs

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/secciones/reglas/axs.ts`
- Modify: el hook de cada guardado de `sitios` y `reglas/publicacion.ts` (las llaman, y exporta `reglaDeLaMismaFamilia`)
- Test: `apps/cms/tests/unitarios/secciones/reglas-de-axs.test.ts`, `apps/cms/tests/integracion/publicar-sitio-de-axs.test.ts`

**Interfaces:**
- Consumes: `MARCAS_DE_AXS`, `VAN_AL_INICIO` (tareas 2 y 4); `reglaDeLaMismaFamilia` (`publicacion.ts:400`), reusada
  sobre la subsecuencia del inicio, no copiada. Hoy no se exporta: esta tarea la exporta de `publicacion.ts` sin cambiar
  su cuerpo (D53).
- Produces: `reglasDeAxsAlGuardar(datos): Incumplimiento[]`, `reglasDeAxsAlPublicar(visibles): Incumplimiento[]`, con
  los mensajes de la sección 13 del diseño, palabra por palabra.

- [ ] **Step 1: Tests, en rojo:** uno por fila de la sección 13: `una marca de otro campo se rechaza` (`{monto}` en
  `textoDeLugares`: `La marca {monto} no existe en este texto. Se puede usar {lugares}.`); `una marca inventada se
  rechaza`; `un texto sin marcas pasa`; `un rubro repetido`, `un plan repetido`, `un documento repetido`; al publicar,
  `faltan planes`, `faltan documentos legales`, `un ejemplo inventado sin aclaración`, `uno real sin aclaración pasa`;
  `el orden axsRubros, faq, axsPanel, contacto, axsAMedida no se publica: En el inicio no pueden ir más de dos secciones
  seguidas con el mismo diseño: «Rubros», «El panel» y «A medida».` (Foco 7, D40) y `con proposito entre axsPanel y
  axsAMedida, se publica`; `las reglas no miran secciones de otro molde` (un sitio de Sabrina con un texto que dice
  `{monto}` publica igual). Por la API: `PATCH` con una marca inválida da 400 con el mensaje; la vista al costado lo avisa.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar cualquier `{palabra}`; exigir aclaración también a un ejemplo real; correr la
  regla de las familias sobre todas las visibles en lugar de las del inicio.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): reglas del sitio de Axs`

---

### Task 6: Plantilla y carga inicial del cliente `sitio-de-axs`

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/axs/plantilla.ts` (los textos de partida y los legales con `reemplazar(...)`);
  Modify: `packages/cms-client/src/catalogo/plantillas.ts` (`PLANTILLAS.axs`, D47)
- Create: `apps/cms/src/seed/sitioDeAxs.ts`; Modify: `apps/cms/src/seed/index.ts`
- Test: `apps/cms/tests/integracion/carga-del-sitio-de-axs.test.ts` (con JPEG de prueba escritos en una carpeta de
  `mktemp -d`, nunca la salida del script)

**Interfaces:**
- Consumes: la cortesía del proyecto 5; las fotos de prueba de `sites/genericos/pruebas/fotos.mjs` como respaldo.
- Produces: `cargarSitioDeAxs(payload, opciones: { capturas?: string }): Promise<void>`, idempotente; pone `generacion`
  en el sitio, como `decants.ts:471` (sin ella, la regla del texto de ejemplo no pide nada).

- [ ] **Step 1: Escribir la plantilla** con los textos de partida (diseño, secciones 8.1 y 25), con las reglas del copy y
  sin raya. Los dos documentos legales con `reemplazar(...)`.
- [ ] **Step 2: Tests, en rojo:** `la carga crea el cliente sitio-de-axs con nombre Axs, su cortesía y su sitio con el
  molde axs y su generacion`; `repetirla no duplica nada`; `el sitio nace con las visibles y ocultas de la sección 7, en
  ese orden`; `publicarlo se rechaza por los textos legales de ejemplo` y `al reemplazarlos, se publica`; `con capturas,
  quedan en la biblioteca del cliente con su texto alternativo`; `sin capturas, usa las fotos de prueba de la aplicación
  genérica y el sitio se lee igual` (D47); `ningún texto de partida tiene raya`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** con el patrón de `decants.ts`.
- [ ] **Step 5: Verde, suite completa, `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): carga inicial del sitio de Axs`

---

## Fase 2: el sitio

### Task 1: Comparar la base del 6 y fijar los botones al alta

**Juicio:** mecánico.

**Files:**
- Create: `sites/axs/tests/botonesAlAlta.test.ts`
- Create (solo si el 6 terminado no exporta `direccionDelAlta`): `sites/axs/lib/alta/direccion.ts` con esa firma (la ruta
  del 6; no `lib/alta.ts`, que haría sombra a esa carpeta)
- Modify: `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/decisiones.md` (una entrada por cada diferencia, desde la
  siguiente D libre)

**Interfaces:**
- Consumes: `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? }): string` y `leerParametrosDelAlta(consulta:
  URLSearchParams, rubrosAbiertos): { parametros; habiaInvalidos }` del 6 (diseño, sección 9).
- Produces: `PEDIDOS_DE_LA_VIDRIERA` en `sites/axs/lib/paginas.ts`: los pedidos que usa la vidriera (`{ plan:
  "generico" }`, `{ plan: "generico", rubro }` por cada clave de `CLAVES_DE_MOLDE_GENERICO`, `{ plan: "aMedida" }`).

- [ ] **Step 1: Recorrer la tabla de la sección 2 del diseño** contra `sites/axs/` y anotar en `decisiones.md` cada
  diferencia con el 6 en `25d4a7a`, en especial los layouts por grupo (D61 del 6). Si falta la aplicación, el grupo
  `(marco)` o `/alta`, detenerse e informarlo.
- [ ] **Step 2: Tests, en rojo:** `cada pedido de la vidriera vuelve igual con leerParametrosDelAlta` (compara
  `.parametros` con el pedido y exige `habiaInvalidos === false`, con todos los rubros abiertos); `el genérico sin rubro
  es /alta?plan=generico`; `el genérico con perfumes es /alta?plan=generico&rubro=perfumes`; `el a medida no lleva rubro`.
- [ ] **Step 3: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs test -- tests/botonesAlAlta.test.ts`
- [ ] **Step 4: Implementar** `PEDIDOS_DE_LA_VIDRIERA`.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): los botones de la vidriera al alta`

---

### Task 7: Los layouts y la base de las páginas

**Juicio:** diseño, de riesgo alto (lo que ve el público y la frontera con el alta).

**Files:**
- Create: `sites/axs/lib/{sitio,contenido,precios,paginas,rubros,legales,marcas,registro,metadatos}.ts`
- Modify: `sites/axs/lib/textos.ts` del 6 («Saltar al contenido»), `sites/axs/lib/paleta.ts` del 6 (`PALETA_DE_AXS`
  reexporta `PALETA_AXS_DIA`), `sites/axs/next.config.ts` (`images.remotePatterns`, D42)
- Create: `sites/axs/app/(vidriera)/layout.tsx` (layout raíz: `<html>` con las fuentes y la paleta del panel, el salto
  al contenido primero, `CabeceraDeAxs` y `PieDeAxs` con sus huecos llenos), `sites/axs/app/(vidriera)/not-found.tsx` si el
  `global-not-found` del 6 no alcanza para una ruta del grupo
- Create: `sites/axs/components/vidriera/{MenuDeLaVidriera,EnlacesDelPie,BotonAlAlta}.tsx`
- Test: `sites/axs/tests/{paginas,rubros,marcas,precios,layoutDeLaVidriera,cabeceraYPie,metadatos,sinTextosEscritos,sinColoresEscritos,sinPreciosEscritos,sinAltaEscrita,sinFondoDeAcento}.test.ts(x)`

**Interfaces:**
- Consumes: `direccionDelAlta`, `obtenerOpcionesDelAlta`, `CabeceraDeAxs`, `PieDeAxs`, `FUENTES_DE_AXS` (6);
  `PEDIDOS_DE_LA_VIDRIERA` (tarea 1); `obtenerSitio`, `obtenerPrecios`, `SitioNoDisponible` (5); `formatearPesos`,
  `PALETA_AXS_DIA`, `PALETA_AXS_NOCHE` (tarea 2); `VAN_AL_INICIO` (tarea 4).
- Produces:
  - `leerVidriera(): Promise<LecturaDeLaVidriera>`, con `cache` de React: `{ estado: "encontrado"; contenido } | {
    estado: "noDisponible"; mensaje }`; `SitioNoDisponible` se atrapa y el layout dibuja `SitioNoDisponible` del paquete
    con `noindex` (D61 del 5, D47).
  - `leerPrecios(): Promise<PreciosPublicos | null>` (con `cache`; un error da `null` y un `console.error` sin detalle).
  - `leerOpcionesDelAlta(): Promise<{ altaSolaAbierta: boolean; rubros: readonly ClaveMoldeGenerico[] } | null>` (de
    `obtenerOpcionesDelAlta` con `next: { revalidate: 60 }` y `cache`; un error da `null`, que vale como abierta con los
    rubros del contenido, D21 y D37).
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
    opciones: OpcionesDelAlta | null }, pagina: "inicio" | "completa"): Registro` (D39; las exclusivas entran en las
    tareas 8 a 12; esta tarea deja el registro con el catálogo).
  - `direccionDelSitio(): URL | null` (DP9); `metadatosDe(ajustes, pagina: { titulo; descripcion; imagen; ruta }):
    Metadata` (canónica y `og:image` solo con `direccionDelSitio()`; la imagen solo si es `https://` absoluta con ancho
    y alto, D42), `viewportDe(ajustes)`, `paletaDe(ajustes)` (el patrón de decants, con `axsDia` y `axsNoche`).

- [ ] **Step 1: Tests, en rojo:**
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
  - `next.config.ts tiene remotePatterns con el origen del CMS de producción y el de desarrollo`.
  - Los detectores: ningún texto ni color escritos en `components/` y `app/` (copiados de decants); `ningún monto
    escrito` (`/\$\s?\d/` y los números de los precios, no `$` a secas, D47); `ningún /alta escrito en la vidriera` (todo
    sale de `direccionDelAlta`); `ninguna sección pinta su fondo con --acento ni --acento-texto` (D38).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Comprobar en la documentación de Next 16 si `next/image` bloquea en desarrollo las
  direcciones locales del CMS y, si es así, sumar el permiso solo en desarrollo; anotarlo. Cada página de las tareas 8 a
  12 exporta `generateMetadata` con `metadatosDe` y el `seo` de su sección (diseño, sección 16), con su test de título,
  descripción, imagen para compartir y canónica con y sin la variable, **y su test de que con el sitio `noDisponible` su
  `generateMetadata` devuelve `noindex`** (Foco 12, D51): inicio, planes, rubro, a medida, contacto y privacidad, uno por
  página.
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): layouts y base de las páginas de la vidriera`

---

### Task 8: El inicio

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsPortada,AxsRubrosResumen,AxsPanel,AxsPlanesResumen,AxsAMedidaResumen,AxsCierre}.tsx`
- Create: `sites/axs/app/(vidriera)/page.tsx`
- Create: `sites/axs/pruebas/capturas/ejemplos.mjs`; Modify: `sites/axs/.gitignore` (o el de la raíz) con
  `pruebas/capturas/salida/`
- Modify: `sites/axs/lib/registro.ts`, `lib/metadatos.ts` (la `Organization`)
- Test: `sites/axs/tests/inicio.test.tsx`, `sites/axs/tests/metadatos.test.ts`, `sites/axs/tests/ejemplos.test.ts` (los
  argumentos, las direcciones del muestrario y los nombres de salida del script, sin navegador)

**Interfaces:**
- Consumes: todo lo de la tarea 7; `Reveal` y `useSeMueve` del paquete (nunca en la portada).
- Produces: `datosEstructuradosDelInicio(ajustes): object` y su versión para el script con `jsonParaUnScript`; el script
  escribe `salida/portada-abanico.jpg` (1440), `salida/portada-celular.jpg` (390), `salida/<rubro>.jpg` y
  `salida/decants.jpg`, con las direcciones del muestrario de la sección 14 del diseño (`MUESTRARIO=1`, el host sin
  slug, `tipo=portada&variante=<v>&paleta=<p>`).

- [ ] **Step 1: Tests, en rojo:** `el inicio dibuja las secciones del inicio en el orden del documento`; `la portada tiene
  un h1, el texto, el botón al alta del genérico y el enlace secundario a /planes` y `no tiene más de cuatro elementos de
  texto`; `la portada no usa Reveal ni opacidad inicial 0, y su imagen y su título están en el HTML del servidor` (D36);
  `la portada es un <picture> con la imagen del celular hasta 767 px y el abanico desde 768, las dos fuentes salidas de
  getImageProps`; `la <img> de la portada es la única con fetchPriority="high" y no hay preload de imagen` (D52); `con el alta sola cerrada, los botones del genérico dicen textoDelBotonSinAlta` (Foco 8); `el
  resumen de planes muestra el mensual de cada plan con formatearPesos` y `sin precios muestra textos.sinPrecios y ningún
  número`; `el resumen de rubros enlaza a /rubros/marca-personal y /rubros/perfumerias` y `sin rubros abiertos los
  muestra sin botón ni enlace` (D45); `el cierre va sobre --superficie, lleva al genérico y su secundario a aMedida`
  (D38); `las capturas del panel no tienen el mismo tamaño` (D47); `la Organization escapa un </script> del pie`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar** con la dirección de la sección 5 del diseño (impeccable, `reference/brand.md`); el script con
  el patrón de `capturar.mjs` (viewport exacto, `deviceScaleFactor` 1, menos movimiento, se detiene si el ancho no es el
  pedido).
- [ ] **Step 4: Correr el script** contra la aplicación genérica (3102) y decants (3105), volver a correr la carga con
  `--capturas`, y mirar el inicio en `next start` (3106) con el CMS (3101) a 1440 y 390. **Captura del inicio para
  Fabricio** antes de seguir: es el lenguaje que repiten las tareas 9 a 12 (D47). Su respuesta va a `decisiones.md`.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): el inicio`

---

### Task 9: Planes y precios

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/AxsPlanesCompletos.tsx`; `sites/axs/app/(vidriera)/planes/page.tsx`
- Modify: `sites/axs/lib/registro.ts`, `lib/precios.ts`, `lib/metadatos.ts` (el `Service`)
- Test: `sites/axs/tests/planes.test.tsx`

**Interfaces:**
- Produces: `textosDePrecioDelPlan(plan: PreciosPublicos["planes"][number], textos, descuentoAnual): { mensual: string;
  anual: string | null; pagoInicial: string }` (en `lib/precios.ts`, la usan también las tareas 10 y 11);
  `datosEstructuradosDePlanes(precios | null)`.

- [ ] **Step 1: Tests, en rojo** (Foco 1 y 2):
  - `cada plan muestra nombre y descripción de la lista, lo que incluye del CMS, el mensual, el anual y su ahorro`.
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
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** La lista de extras con filetes finos, no tarjetas; el precio destacado con el subrayado del
  acento, no con una franja de color (D38).
- [ ] **Step 4: Validar rompiendo:** formatear `vigenteDesde` con `new Date(dia)` (falla con TZ=UTC); dibujar `0 %`.
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): planes y precios`

---

### Task 10: Las páginas de los rubros

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsRubroDetalle,Ejemplos}.tsx`; `sites/axs/app/(vidriera)/rubros/[rubro]/page.tsx`
- Test: `sites/axs/tests/rubros.test.tsx`

**Interfaces:**
- Consumes: `rubroDeLaRuta`, `RUTA_DE_RUBRO`, `seccionDe`, `rubrosQueSeOfrecen`, `leerOpcionesDelAlta` (tarea 7).
- Produces: `generateStaticParams()` (uno por rubro del contenido publicado que se ofrece con página),
  `generateMetadata` con el `seo` del rubro.

- [ ] **Step 1: Tests, en rojo** (Foco 3, 4 y 8): `la página del rubro muestra su captura, lo que trae, el texto de
  lugares con el número del contrato y sus ejemplos`; `el botón lleva al genérico con ese rubro y el secundario al a
  medida, sin rubro`; `un ejemplo inventado muestra su aclaración debajo de la captura, fuera de la imagen`; `un ejemplo
  sin enlace no dibuja un enlace vacío`; `/rubros/perfumes, /rubros/Perfumerias, /rubros/%2e%2e y un rubro quitado del
  documento dan 404`; `los parámetros estáticos son los rubros del contenido`; `un rubro cerrado en las opciones del alta
  no tiene página` y `si las opciones no llegan, valen los del contenido` (D21); `con ningún rubro abierto, ninguna página
  de rubro` (D45).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): páginas de los rubros`

---

### Task 11: El plan a medida y el lujo

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/components/vidriera/{AxsAMedidaCompleta,AxsLujo}.tsx`; `sites/axs/app/(vidriera)/a-medida/page.tsx`
- Test: `sites/axs/tests/aMedida.test.tsx`

**Interfaces:**
- Consumes: `textosDePrecioDelPlan` (tarea 9) y los `textosDePrecio` del registro (tarea 7, D39).

- [ ] **Step 1: Grabar el video del lujo** de decants (3105, con el material de los giros traído con `lujo:traer`) a 1280 px, menos de 10 MB en MP4, con su póster, y
  subirlos desde el panel al cliente `sitio-de-axs` (no va a git). Si la prueba del material del 4b no salió todavía, se
  graba la versión estática y `axsLujo` sigue oculta.
- [ ] **Step 2: Tests, en rojo** (Foco 3 y 4): `la página muestra los puntos, el plazo, los ejemplos y el pago del diseño
  desde los precios`; `sin precios muestra el sinPrecios de axsPlanes, aunque axsPlanes no se dibuje en la página` y `con
  cuotas 1, el pagoInicialDeContado de axsPlanes` (D39); `el botón lleva a /alta?plan=aMedida`; `el video tiene controles,
  póster y preload none, y no tiene autoplay`; `el precio del lujo usa el extra productoDeLujo con el «Desde» de
  axsPlanes.textos`; `sin axsLujo visible la página no la dibuja`; `con axsAMedida oculta, /a-medida da 404 y el inicio no
  la resume`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): plan a medida y lujo`

---

### Task 12: Contacto, privacidad, mapa del sitio y robots

**Juicio:** integración.

**Files:**
- Create: `sites/axs/components/vidriera/AxsDocumentoLegal.tsx` (también lo usa la 12b); `sites/axs/app/(vidriera)/contacto/page.tsx`,
  `sites/axs/app/(vidriera)/legales/[documento]/page.tsx` (solo `privacidad`)
- Create: `sites/axs/app/sitemap.ts`, `sites/axs/app/robots.ts` (los deja al 7 el 6, su sección 14)
- Create (si el 6 no lo dejó y el 8 no empezó): `sites/axs/Dockerfile`, copiado de decants, con su `dockerfile.test.ts`;
  su comentario dice que el build necesita el CMS (D47)
- Test: `sites/axs/tests/{contacto,legales,sitemap,robots}.test.ts(x)`

- [ ] **Step 1: Tests, en rojo:** `contacto dibuja la sección del catálogo`; `el documento de privacidad tiene su título,
  la fecha de actualización y un párrafo por bloque de texto, sin HTML` (un `<script>` en el texto sale como texto);
  `/legales/otro y /legales/terminos dan 404`; `el mapa del sitio, con URL_DEL_SITIO_DE_AXS, tiene el inicio, planes, a
  medida, contacto, un rubro por cada uno con página, privacidad, arrepentimiento y /alta, con direcciones completas`
  (con `INDEXAR_SITIO_DE_AXS=1`) y `sin la señal o sin la dirección está vacío`; `robots sin INDEXAR_SITIO_DE_AXS no deja
  indexar nada aunque URL_DEL_SITIO_DE_AXS exista` (Foco 11, D50) y `con las dos no bloquea /alta/ y bloquea solo la vista
  previa, con el mapa` (D44).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): contacto, privacidad, mapa del sitio y robots`

---

### Task 12b: El formulario de arrepentimiento

**Juicio:** integración, de riesgo alto (una obligación legal: sin él no se vende nada, D55 del 5).

**Files:**
- Create: `sites/axs/app/(marco)/legales/arrepentimiento/page.tsx` (en el grupo del 6, que no lee la vidriera),
  `sites/axs/components/vidriera/AxsFormularioDeArrepentimiento.tsx` (de cliente)
- Modify: `sites/axs/lib/textos.ts` del 6 (`TEXTOS_DEL_SITIO.arrepentimiento`: título, descripción para los buscadores,
  etiquetas, ayuda del campo `sitio`, botón, enviando, error de red, y el correo y el WhatsApp de Axs del `<noscript>`;
  van en el código porque la página se tiene que dibujar sin el CMS, D48)
- Test: `sites/axs/tests/arrepentimiento.test.tsx`

**Interfaces:**
- Consumes: `POST /api/cobros/arrepentimiento` como formulario común (5, D65), `pedirArrepentimiento({ correo, sitio },
  opciones)` y `RUTA_DEL_ARREPENTIMIENTO` (5, D64); `opcionesDelCms()` del 6 (con `credentials: "omit"`, y la dirección
  del CMS en el navegador para el `action` del formulario); `leerVidriera` y `AxsDocumentoLegal` (tareas 7 y 12) solo para el
  documento opcional de abajo.
- Produces: la página en `RUTA_DEL_ARREPENTIMIENTO`, con `metadata` de `TEXTOS_DEL_SITIO.arrepentimiento` (no del CMS).

- [ ] **Step 1: Tests, en rojo** (Foco 6, D32):
  - `la ruta de la página es RUTA_DEL_ARREPENTIMIENTO`.
  - `el formulario se dibuja con el CMS caído` (`obtenerSitio` lanza), `con el sitio noDisponible` y `con axsLegales sin
    el documento arrepentimiento`, y en los tres casos `no hay texto que venga del CMS`.
  - `con el documento, se dibuja debajo del formulario`.
  - `el HTML del servidor tiene un <form method="post"> con action en POST /api/cobros/arrepentimiento del CMS y los
    campos correo y sitio con esos name`, sin depender de JavaScript (Foco 13, D48).
  - Con JavaScript: `enviar llama pedirArrepentimiento con el correo y el sitio tal como se escribieron, sin mandar el
    formulario` y `muestra el mensaje que devuelve el CMS en una región aria-live`; `si pedirArrepentimiento lanza,
    muestra el error de red de TEXTOS_DEL_SITIO`.
  - `cada campo tiene su etiqueta y su error unido por aria-describedby`; `un correo vacío o sin @ no se manda`.
  - `el <noscript> muestra el correo y el WhatsApp de Axs de TEXTOS_DEL_SITIO` y `no manda al panel como camino sin
    JavaScript` (D48).
  - `ningún texto escrito en el .tsx` (el detector del 6).
  - `la página está en el grupo (marco): tiene la cabecera y el pie del 6 con su enlace fijo`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** El formulario manda desde el navegador, nunca con una acción de servidor (D32): sin
  JavaScript, el `<form>` común; con JavaScript, `pedirArrepentimiento` (D48).
- [ ] **Step 4: Probar a mano** con el CMS en 3101 y la vidriera en 3106: mandar un pedido que coincide con una
  suscripción de prueba y ver el correo del 5 en la consola, una vez con JavaScript y otra con JavaScript apagado (la
  página HTML del CMS con el mensaje y el enlace de vuelta); apagar el CMS y ver que la página sigue con el formulario.
- [ ] **Step 5: Validar rompiendo:** leer el título del CMS (falla el test del CMS caído); llamar la ruta desde una acción
  de servidor (falla el test de la llamada desde el navegador); quitar `method="post"` o el `action` (falla el test sin
  JavaScript).
- [ ] **Step 6: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): formulario de arrepentimiento sin sesión`

---

### Task 13: La vista previa del panel

**Juicio:** integración, de riesgo alto (token y origen de la vista al costado).

**Files:**
- Create (copiados de decants, o desde el paquete si la mudanza ya se hizo, D23): `sites/axs/lib/{vistaPrevia,vistaEnVivo,textosDeLaVistaPrevia}.ts`,
  `sites/axs/app/(vista-previa)/` (con su layout raíz, sin cabecera ni pie, D34),
  `sites/axs/components/{VistaDelBorrador,VistaEnVivoDeLaVidriera}.tsx`
- Create: `sites/axs/proxy.ts` (el 6 no lo crea), con `matcher: "/vista-previa/en-vivo"` y `frame-ancestors` del panel (D46)
- Test: `sites/axs/tests/{vistaPrevia,vistaEnVivo,layoutDeLaVistaPrevia,proxy}.test.ts(x)` (copiados y adaptados)

- [ ] **Step 1: Tests, en rojo:** los de decants con el slug del sitio; además `la vista previa dibuja todas las
  secciones visibles una debajo de otra con su componente completo`; `no tiene la cabecera ni el pie del marco`; `los
  enlaces internos no navegan en la vista al costado`; `los precios llegan del servidor y sin ellos se ve
  textos.sinPrecios`; `la vista previa no indexa`; `el proxy solo corre en /vista-previa/en-vivo` y `una respuesta de
  /alta/x sigue con frame-ancestors 'none' después de sumar el proxy` (Foco 9).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Probar a mano** desde el panel (`URL_BASE_DE_VISTA_PREVIA=http://localhost:3106` en la línea del comando):
  la pestaña y la vista al costado, cambiando un título, una marca inválida (el aviso) y el orden del inicio (el aviso de
  las familias del inicio).
- [ ] **Step 5: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-de-axs): vista previa del panel`

---

## Fase 3: diseño, medición y cierre

### Task 14: Diseño con capturas y `PRODUCT.md`

**Juicio:** diseño.

**Files:**
- Modify: `sites/axs/PRODUCT.md` (lo crea el 6: se le suma la calibración de la vidriera, una sola para el alta y la
  vidriera, D47)
- Modify: `packages/secciones/src/paletas/axs.ts` (valores finales), los componentes de `components/vidriera/` y los
  textos de partida de `catalogo/axs/plantilla.ts` si la pasada lo pide
- Test: si cambia `axsDia`, el test de la tarea 7 que fija `PALETA_DE_AXS` valor por valor se actualiza a propósito, con
  una D nueva, porque también cambia el alta (D47); `el botón lleno y su foco dan 3:1 o más contra --fondo y --superficie
  en axsDia y axsNoche` (D38)

- [ ] **Step 1: Sumar a `PRODUCT.md`** lo de la vidriera: usuarios, propósito, personalidad (las tres palabras y el
  objeto de la sección 5 del diseño), calibración (variación media, motion bajo, densidad baja), anti-referencias y la
  regla de las capturas reales.
- [ ] **Step 2: Pasada de diseño** con la skill impeccable (`SKILL.md` y `reference/brand.md`, sin sus scripts de
  navegador): la prueba de la IA, la frase del competidor, eyebrows, tarjetas iguales, raya, largos de línea; a 390 px,
  si la captura del celular de la portada se lee.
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
  h1, main, nav, header, footer y el enlace «Saltar al contenido» como primer enfocable`; `toda imagen tiene texto
  alternativo`.
- [ ] **Step 2: Correrlos y verlos fallar** (sin build, el test de terceros se salta con un aviso, como el de peso de
  Sabrina).
- [ ] **Step 3: Implementar `medirLcp.mjs`:** `playwright-core` 1.59.1 de fuera de las dependencias, 390 px, CDP con red de
  1,6 Mbps y 150 ms y CPU por 4, cinco cargas por ruta, la mediana de LCP y CLS; sale con 0 si las rutas pasan los
  presupuestos de la sección 17 del diseño y con 1 si alguna no, diciendo cuál y por cuánto.
- [ ] **Step 4: Medir la base:** `pesoDeLaPagina.mjs` sobre `/alta` (no sobre el 404: `global-not-found` no carga Framer
  Motion ni Lenis) y comprobar en su lista de archivos que los dos están; si no, armar en una copia de prueba (`mktemp -d`,
  nunca en el repositorio) una página de la vidriera sin secciones y medir esa. Anotar la cifra y de qué página salió en
  `decisiones.md`; el presupuesto del inicio es esa cifra más 15 KB comprimidos (D41, D49).
- [ ] **Step 5: Medir** `/`, `/planes`, `/rubros/perfumerias` y `/legales/arrepentimiento` en `next start` con el CMS y la
  carga inicial; correr `pesoDeLaPagina.mjs`. Corregir lo que sea de la vidriera hasta que pasen; si lo que no entra es
  la base del 6 (Lenis, Framer Motion), se anota y no se toca. Los números van al `## Cierre` del README.
- [ ] **Step 6: Accesibilidad a mano:** la auditoría de Lighthouse de Chrome en las mismas rutas y un recorrido solo con
  el teclado (foco visible, orden, el video, el formulario de arrepentimiento). Anotar el resultado.
- [ ] **Step 7: Verde, `pnpm typecheck`, `pnpm lint` y commit.** `test(sitio-de-axs): rendimiento, accesibilidad y sin terceros`

---

### Task 16: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (estructura del monorepo con `sites/axs` y sus layouts por grupo, el molde `axs`,
  el dato de lugares en el armado, el roadmap con el proyecto 7), `docs/auditoria/cambios/2027-01-feat-sitio-de-axs/README.md`
  (estado y `## Cierre`), `tareas.md` (casillas)

- [ ] **Step 1: Romper a propósito** sobre una copia las reglas que tocan lo que ve el público (CLAUDE.md, «Tests»): la
  aclaración de un ejemplo inventado, los textos legales de ejemplo, la marca de otro campo, la regla de las familias del
  inicio, el `null` de los precios, la lectura del global solo con `axsRubros` y el formulario de arrepentimiento con el
  CMS caído. Ver que la suite lo nota y anotar cada caso.
- [ ] **Step 2: Escribir el `## Cierre`:** lo verificado (tests, mediciones, capturas, vista previa, arrepentimiento), lo
  diferido (textos legales revisados, ubicación del enlace confirmada por el abogado, permiso de Sabrina, dominio y
  despliegue, medición de visitas) y las decisiones que siguen «a confirmar».
- [ ] **Step 3: Actualizar el overview.**
- [ ] **Step 4: `pnpm test`, `pnpm typecheck`, `pnpm lint` y commit.** `docs(sitio-de-axs): cierre`
