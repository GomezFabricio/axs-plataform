# Tareas: Molde de perfumerías

**Rama y base:** `feat/molde-perfumerias`, que sale de `feat/molde-marca-personal` después de la tarea 12 del proyecto 4
(no de `develop`). Plan puesto al día el 2026-12-18 con el código de `41ccb53` (tareas 0 y 1 del proyecto 4 hechas) y con
el plan del proyecto 4 tal como quedó ese día (D28).

**Cambio:** `2027-01-feat-molde-perfumerias`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`,
> `docs/anti-ia-principios.md`, y los expedientes `2026-12-feat-biblioteca-de-secciones` (proyecto 3:
> su `README.md`, `## Cierre`, y sus decisiones D85 a D113) y `2027-01-feat-molde-marca-personal`
> (proyecto 4: su `tareas.md` y sus decisiones D29 a D54), cuyos planes este continúa.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.
> Numeración: D1 a D37 son decisiones de este expediente. Las de otro expediente se citan con su
> carpeta o con el número del proyecto («D31 del proyecto 4»).

## Orden con el proyecto 4

**La meta:** llegar cuanto antes a un sitio de perfumería de demostración visible, armado con el molde
`perfumes` en la aplicación genérica: el sitio de muestra Perfumería Acosta (diseño, sección 7; D34) en
`http://perfumeria-acosta.localhost:3102/`. Casa Benítez, la demo a medida, depende del lujo y llega
al final.

Al proyecto 4 le faltan las tareas 4 a 16 y la 9b. El camino corto necesita seis: **4, 5, 6, 8, 11 y
12**. No necesita la 7 (la dirección por subdominio en el CMS: el sitio se ve igual, sin canónico), ni
la 9 y la 9b (las vistas previas: el sitio de muestra está publicado), ni la 10 (sus paletas: el molde
de perfumes nace con `azahar` completa), ni la 13 y la 14 (sus secciones; el `Precio` que creaba la 14
nace acá, D31), ni la 15 (Sabrina suma secciones) ni la 16. Esas van después (D35).

**Orden de ejecución, en una sola línea de commits** (D35):

1. Proyecto 4: tareas 4, 5, 6, 8, 11 y 12.
2. Proyecto 4b: tareas 1, 2, 3, 4 y 8. **Hito 1:** el sitio de muestra se ve con portada,
   presentación, catálogo de 18 productos y contacto.
3. Proyecto 4b: tareas 9 y 10. **Hito 2:** el sitio de muestra con las seis secciones de D10 (portada,
   destacados, catálogo, promociones, local y contacto).
4. Proyecto 4: tareas 7, 9, 9b, 10, 13, 14, 15 y 16, y su cierre.
5. Proyecto 4b: tareas 7, 5, 6, 11, 12, 13, 14 y 15, y el cierre.

**Cada tarea de este plan, con la tarea del 4 que tiene que estar hecha antes:**

- **Tarea 1:** después de la tarea 12 del 4. `LUGARES_INICIALES` (tarea 4) y `TIPOGRAFIAS` (tarea 8)
  son `Record<ClaveMoldeGenerico>` y la clave `perfumes` no compila sin su entrada en los dos; la
  portada (12) es la obligatoria y primera del molde; los mensajes con «Sobre mí» que cambia D11 ya
  existen desde la 6.
- **Tarea 2:** después de la tarea 1 del 4, que ya está (`campoPrecio`). En el orden va después de la
  1 de este plan, que le da `GENEROS` y `FAMILIAS_OLFATIVAS`. No espera nada más del 4.
- **Tarea 3:** después de la tarea 1 del 4 (`campoPrecio`, `PrecioSchema`, `textosDePrecios`) y antes
  de la 14 del 4: crea `Precio.tsx`, que la 14 iba a crear y ahora usa (D31).
- **Tarea 4:** después de las tareas 5 y 8 del 4: `LISTAS_CON_MINIMO` con su forma `{ campo, minimo }`
  y la regla de foto faltante (5); los fixtures por molde y el muestrario (8).
- **Tarea 8:** después de las tareas 8, 11 y 12 del 4: `muestra.ts`, la aplicación y el muestrario
  (8), `ImagenOSilueta` y `Silueta` (11), la portada del sitio de muestra (12). Da el hito 1.
- **Tarea 9:** después de la tarea 11 del 4 (la silueta); en el orden, después de la 8 de este plan.
- **Tarea 10:** después de la tarea 11 del 4; en el orden, después de la 9 de este plan. Da el hito 2.
- **Tarea 7:** después de las tareas 10 y 13 del 4: el test de contraste de los moldes genéricos con
  los pares de D31 del 4 (10) y `enlaces` (13), con la que el molde llega a sus 14 tipos.
- **Tarea 5:** después de la tarea 6 del 4 (`PLANTILLAS`, `llenarConLaPlantilla`,
  `reglaDelTextoDeEjemplo`); en el orden, después de la 7 de este plan, con el molde completo, y de la
  9 del 4, así la plantilla se mira en su vista previa.
- **Tarea 6:** después de la tarea 1 del 4 (`plan`, `esTipoExclusivo`). Va después de los hitos porque
  el sitio genérico no la necesita.
- **Tarea 11:** después de la tarea 11 del 4 (sin póster, la versión estática usa la foto del producto
  con `ImagenOSilueta`) y de la 6 de este plan.
- **Tarea 12:** como la 11.
- **Tarea 13:** después de las tareas 8 y 9b del 4: la cabecera y el pie genéricos (8) y
  `@axs/secciones/panel` (9b), que la demo usa en lugar de copiarlos.
- **Tarea 14:** no depende de ninguna del 4: es producción de Axs. Las fotos fijas de los 13 productos
  que no van al lujo (D23) se pueden adelantar y reemplazar las de prueba del sitio de muestra.
- **Tarea 15:** después de la tarea 16 del 4: sus documentos se escriben sobre los del 4, y el camino
  del genérico usa la dirección por subdominio (7), la vista previa (9) y la vista al costado (9b).

**Ramas y PR.** Todo va en una sola línea de commits: la rama de este plan sale de la del 4 en su tarea
12, y las tareas que le quedan al 4 se hacen encima, después del hito 2. Así ninguna tarea se rebasa ni
crea dos veces el mismo archivo. Al entregar, los PR se cortan en tramos encadenados (skill
`chained-pr`): el 4 hasta la 12, este plan hasta el hito 2, el resto del 4 y el resto de este plan.
Subir y abrir PR lo decide Fabricio (D35).

**Tiempo hasta el sitio de muestra visible** (de 1 a 1,5 horas por tarea, con su revisión): hito 1, 11
tareas, de 11 a 16,5 horas; hito 2, 13 tareas, de 13 a 19,5 horas. Lo realista está más cerca del
techo: la tarea 8 del 4 (la aplicación genérica entera) y la 4 de este plan (contrato, bloques y
endpoint, de riesgo alto) valen cerca de dos tareas cada una. Hito 1 en unas 15 horas, hito 2 en unas
18. Las capturas que Fabricio aprueba no frenan el avance.

## Fases

- **Fase 1, tareas 1 a 4 y 6: productos y molde en el CMS.** Al terminar la 4, el CMS guarda productos
  con promociones y arma las secciones de perfumes en el contrato; la 6 acepta secciones de lujo solo
  en moldes a medida.
- **Fase 2, tareas 5 y 7 a 10: el diseño del molde y el sitio de muestra.** Las cuatro secciones nuevas
  en la aplicación genérica y su muestrario, el sitio de muestra (hitos 1 y 2), las paletas y la
  plantilla.
- **Fase 3, tareas 11 a 15: el lujo y la demo.** Las dos secciones de lujo, el sitio de Casa Benítez,
  la producción y la prueba del material, documentos y verificación.

Son 15 tareas. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**. La tarea
14 es además **producción**: la hace Axs con la herramienta de IA, no un agente de código.

## Lo que este plan supone de los proyectos 3 y 4

Los nombres de abajo se comprobaron el 2026-12-18 en `41ccb53` los que ya existen, y en el plan del
proyecto 4 los que van a nacer en sus tareas 4 a 12. Si al ejecutar una tarea alguno ya no coincide, se
usa el nuevo y se anota en `decisiones.md`; si una pieza falta, la tarea se detiene y lo informa.

**Ya existen (proyecto 3 y tareas 0 y 1 del 4):**

- `packages/cms-client`: en `src/catalogo/claves.ts`, `TIPOS_DE_CATALOGO` (13), `TIPOS_DE_SECCION`
  (catálogo y exclusivas de Sabrina), `VARIANTES`, `FAMILIAS`, `Familia`, `CLAVES_DE_PALETA`,
  `CLAVES_DE_MOLDE`, `CLAVES_DE_MOLDE_GENERICO`, `ICONOS` (kebab), `REDES`, `ETIQUETAS_DE_TIPO`,
  `ETIQUETAS_DE_PALETA`, `SLUGS_RESERVADOS` (de `reservados.ts`); en `catalogo/moldes.ts`, `Molde` (con
  `plan`), `PlanDelMolde`, `armarMolde`, `esTipoExclusivo`, `esMoldeGenerico`, `MOLDES`; en
  `catalogo/esquemas.ts`, `PrecioSchema` (`{ monto, desde }`), `AccionSchema`, `BotonSchema`,
  `IconoSchema`; en `src/esquemas.ts`, `MedioSchema` y `MedioOSiluetaSchema`; **las secciones,
  `SeccionSchema` y `AjustesSchema` (con `molde`, `cabecera.logo` y `textosDePrecios`) en
  `src/contrato.ts`**; los fixtures `contenidoDeSabrina` y `fixtures/marcaPersonal.ts` (con el tipo
  `SeccionesDelMolde`, que recorre todo `TipoDeCatalogo`).
- `packages/secciones`: `TOKENS_DEL_CATALOGO`, `PaletaDelCatalogo`, `BaseDelCatalogo`,
  `armarPaletaDelCatalogo` (lanza si falta un token base), `PALETAS` parcial, `PALETAS_DE_SABRINA`,
  `variablesDePaleta`, `BASE_LAPACHO` (`src/paletas/`); `BotonDeAccion` (`principal` sobre
  `--acento-texto` con `--texto-sobre-acento`), `Bandera`, `Icono`, `Reveal`, `AvisosDeVistaPrevia`,
  `useSeMueve` (`@axs/secciones/basicos`); `enlaceDeAccion` y `atributosDeAccion` en `src/enlaces.ts`,
  que reexporta `@axs/secciones/acciones`; `REGISTRO_DE_CATALOGO`, `combinarRegistros`, `Renderizador`.
  **No existe `--sobre-acento`:** el texto sobre el acento es `--texto-sobre-acento`.
- `apps/cms`: el motor de permisos (`regla`, `reglaDeCampo`, `ocultarSinPermiso`, `exigir` en
  `permisos/acceso.ts`; `PermisoDenegado` en `permisos/errores.ts`; `ACTOR_DE_SISTEMA` en
  `permisos/actorDeSistema.ts`; un módulo por archivo en `permisos/modulos/`, como `PERMISOS_FOTOS`; el
  catálogo en `permisos/catalogo.ts`); los archivos por cliente en `collections/archivosDeClienta.ts`
  (`asignarClientaDelArchivo`, `campoClientaDelArchivo`, `rechazarClientaFueraDelAlcance`,
  `impedirBorrarArchivoEnUso`, que pregunta a `secciones/archivosEnUso.ts`); `archivosDeLaClientaDelSitio`
  (en el hook de `secciones/reglas/hooks.ts`); `campoPrecio` (`secciones/bloques/comunes.ts`);
  `BLOQUE_POR_TIPO` y `MAPEADORES` (`Record<TipoDeSeccion>`, en `secciones/bloques/index.ts`);
  `ICONOS_DE_TIPO` (`Record<TipoDeSeccion>`, en `panel/editorDelSitio.ts`); `ETIQUETAS_DE_MOLDE`
  (`Record<ClaveMolde>`, en `collections/Sitios.ts`); `armarContenidoDeSitio` (síncrona),
  `ContextoDeArmado`, `aMedioOSilueta`, `aPrecio` (`secciones/contrato/`); `banderaVigente` y su
  `finDelDia` privada (`contrato/bandera.ts`); `REEMPLAZOS` de `vistaPrevia/leerBorrador.ts`; el menú
  del panel en `panel/menu.ts`; el arnés `CasoDePermiso` de
  `tests/integracion/permisos-por-clave.test.ts`; las fábricas (`crearClienta`, `crearSitio`,
  `crearDuena` para una persona con el perfil «Titular», `crearEditora`, `crearAdministradorAxs`,
  `subirMedio`) y los moldes de prueba (`conElTipoFueraDelMolde`, `conLosTiposEnElMolde`) en
  `tests/soporte/`.
- Payload 3.93.0 trae `orderable` en la configuración de una colección (comprobado en sus tipos).
- En `@phosphor-icons/web` 2.1.2 existen `drop`, `storefront`, `arrow-left`, `arrow-right`, y para el
  panel `squares-four`, `sparkle`, `seal-percent`, `film-strip` y `star-four` (comprobado en sus hojas).

**Nacen en el proyecto 4 antes de este plan** (su `tareas.md`): `LUGARES_INICIALES`, el grupo
`lugaresPorMolde` de `Parametros.ts`, `lugaresDeMolde`, `ContextoDePublicacion` y
`armarContextoDePublicacion` (`secciones/reglas/contexto.ts`) en la tarea 4; `LISTAS_CON_MINIMO` como
`{ campo, minimo }` y la regla de foto faltante en la 5; `PLANTILLAS`, `reemplazar`, `aplicarPlantilla`,
`rutasAReemplazar`, `textosQueSiguenDeEjemplo` (en `cms-client`) y `reglaDelTextoDeEjemplo` (en el CMS),
`llenarConLaPlantilla` (`secciones/plantilla.ts`) en la 6; `sites/genericos/` con `TIPOGRAFIAS`,
`resolverSlug`, `REGISTRO_GENERICO`, el muestrario, `CabeceraGenerica`, `PieGenerico`, `BotonFlotante`,
`jsonParaUnScript`, `apps/cms/src/seed/muestra.ts` y las ayudas de carga exportadas de
`seed/contenidoDeSabrina.ts` en la 8; `Silueta`, `ImagenOSilueta`, `FormaDeFoto` y `MotivoDeSilueta`
en la 11; la portada y la galería en la 12. Y, después del hito 2, la 9b deja `@axs/secciones/panel`.

## Restricciones globales

Valen las del plan del proyecto 3 y las del proyecto 4 («Restricciones globales» de su `tareas.md`), con
estos cambios:

- **Ninguna dependencia nueva**, tampoco para video o canvas: `<video>`, `<canvas>` y
  `requestAnimationFrame` son del navegador. El sitio de la demo usa las mismas versiones exactas
  que el de Sabrina. `ffmpeg` y `cwebp` son herramientas de la computadora de Axs para producir el
  material (tarea 14), no dependencias del repo, y ningún test ni build las pide.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 el sitio de Sabrina de la
  rama, 3103 el de su punto de partida y **3104 Casa Benítez** (D36). Nunca 3001, 3002, 4001, 4002 ni
  4010, tampoco por omisión: todo `next start` lleva `CMS_URL=http://localhost:3101` en la misma línea.
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms`, `axs_cms_baseline` ni
  `axs_vista_previa`. Las variables de entorno van en la línea del comando; no se lee ningún `.env`. La
  carga inicial con `NODE_ENV=production` lleva `-- --forzar`:
  `NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar` (D112 del proyecto 3).
- **Valores nuevos de tipos enumerados** (molde, paletas, destinos de una acción, íconos): se agregan en
  una migración y se usan en otra. Toda migración generada se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados y se aplica, revierte y vuelve a aplicar sobre
  una base `axs_verif_*`.
- **El material de lujo no se commitea:** `sites/perfumerias/casa-benitez/public/lujo/` va en
  `.gitignore`. Se commitean el manifiesto y las sumas.
- **Aislamiento:** toda regla de acceso de `productos` pasa `campoClienta`, y un test falla si se
  olvida. Toda búsqueda de productos para un sitio filtra por el cliente del sitio leído de la base,
  nunca solo por un id que venga en un bloque ni por lo que mande el navegador.
- **Los botones llenos** de las secciones nuevas son `BotonDeAccion` `principal` (`--acento-texto` con
  `--texto-sobre-acento`); ninguno va sobre `--acento` con un texto claro (D29).
- **Tareas de diseño:** siguen `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`, y
  terminan con capturas del muestrario o de la demo con `capturar.mjs` (el procedimiento «Cómo se
  capturan los sitios genéricos» del plan del proyecto 4, con `molde=perfumes`), que Fabricio aprueba
  antes de fusionar, en `.superpowers/sdd/capturas/perfumerias/<tarea>/`.
- **Sabrina no cambia:** toda tarea que toque `packages/secciones`, `packages/cms-client` o el sitio de
  Sabrina corre al final la comparación del proyecto 3 tal como la describe el plan del proyecto 4:
  `compararCapturas.mjs --veredicto` contra `e0a53ed`, a 1440 y a 390, tiene que dar «Pasa» (D80 y D82
  del proyecto 3).
- **Textos:** en lo visible se dice «cliente» y el perfil de la persona dueña es «Titular»; los tests
  nombran la conducta y los nombres de perfil solo aparecen en `tests/soporte/fabricas.ts`.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/`.

## Foco de revisión

1. **Productos entre clientes:** `GET /api/productos` no trae los de otro cliente;
   `GET /api/productos/<id>` de otro da 403 o 404; `PATCH` y `DELETE` de otro, 403 o 404 sin cambio;
   `POST` con `clienta` de otro queda asignado a la propia; `PATCH` de `clienta` no la cambia. Lo
   mismo con la API local y `overrideAccess: false`. Tarea 2.
2. **Un bloque que nombra un producto ajeno** (guardado con la API local saltando el hook, para
   simular un dato corrupto): el endpoint no lo entrega, y la vista al costado tampoco aunque el
   navegador lo mande. Tarea 4.
3. **La promoción alrededor de la medianoche de Argentina** con el servidor en UTC: vence el día D,
   se ve el D a las 23:59 de Argentina, no el D+1 a las 00:00. Tarea 3.
4. **Productos de ejemplo:** un sitio publicado por el actor de sistema saltando la regla igual no
   los entrega en lo público. Tarea 5.
5. **Lujo:** una persona del cliente con el perfil Titular oculta y mueve la pasarela (200), no cambia
   sus diapositivas (sin cambio) ni la quita (403); un sitio genérico no la suma (regla 1). Tarea 6.

## Decisiones del plan

- **DP1. Variantes:** `catalogo`: `grilla`, `lista`; `destacados`: `protagonista`, `tira`;
  `promociones`: `precios`, `vitrina`; `local`: `fotoYDatos`, `datos`; `pasarelaDeProductos`:
  `escenario`; `productoEstrella`: `secuencia`.
- **DP2. Familias:** `catalogo.grilla` productos; `catalogo.lista` listaDePrecios;
  `destacados.protagonista` imagenYTexto; `destacados.tira` tira; `promociones.precios`
  listaDePrecios; `promociones.vitrina` galeria; `local.fotoYDatos` imagenYTexto; `local.datos`
  datos; las dos de lujo, escenario. `tira`, `galeria` e `imagenYTexto` ya existen; se suman
  `productos`, `listaDePrecios` y `datos` (tarea 4) y `escenario` (tarea 6).
- **DP3. Las claves de cada tipo nacen con su contrato y su bloque** (D30, como D48 del proyecto 4):
  los cuatro tipos de perfumes en la tarea 4 y los dos de lujo en la 6, porque `BLOQUE_POR_TIPO`,
  `MAPEADORES`, `ICONOS_DE_TIPO` y `SeccionesDelMolde` no compilan con un tipo sin su bloque y su
  esquema. La clave del molde nace con sus lugares y su tipografía (tarea 1). `MOLDE_PERFUMES` nace con
  la portada y las secciones de catálogo que ya tienen componente y le sirven, y la paleta `azahar`;
  cada tarea de diseño suma lo suyo.
- **DP4. Vocabulario de producto** en `catalogo/productos.ts`: `GENEROS`, `FAMILIAS_OLFATIVAS`,
  `ETIQUETAS_DE_GENERO`, `ETIQUETAS_DE_FAMILIA_OLFATIVA`.
- **DP5. Mensaje de consulta:** `mensajeDeConsultaPara(plantilla: string, producto: string,
  presentacion: string): string` en `packages/secciones/src/enlaces.ts` (sale por
  `@axs/secciones/acciones`), y la acción de WhatsApp con ese mensaje por `enlaceDeAccion`.
- **DP6. Versión estática:** `debeSerEstatica(entrada: { seMueve: boolean; ahorroDeDatos: boolean;
  tipoDeConexion: string | null; hayMaterial: boolean }): boolean` en
  `packages/secciones/src/lujo/estatica.ts`, pura y probada; el componente le suma el tiempo de
  espera de 4 segundos.
- **DP7. Manifiesto:** `ManifiestoDeLujo = Readonly<Record<string, MaterialDePasarela | MaterialDeSecuencia>>`
  en `packages/secciones/src/lujo/tipos.ts`, con rutas relativas a `/lujo/`. El registro de lujo se
  arma con `crearRegistroDeLujo(manifiesto)`.
- **DP8. Productos en la base:** colección `productos`, ordenable (`orderable: true`), con `dbName`
  corto donde la tabla de presentaciones pase de 63 caracteres.
- **DP9. Productos en el armado** (D33): `productosDelSitio(req, sitio, opciones)` en
  `apps/cms/src/secciones/productosDelSitio.ts`. La llaman, antes de armar, el endpoint de lo publicado
  (`contrato/contenidoPublicado.ts`), la vista previa (`vistaPrevia/leerBorrador.ts`) y la vista al
  costado (`vistaPrevia/enVivo.ts`), con el sitio leído de la base; el resultado viaja en
  `ContextoDeArmado.productos` y los mapeadores siguen síncronos.
- **DP10. Fixtures de perfumes** en `packages/cms-client/src/fixtures/perfumes.ts`: por cada tipo del
  molde, `seccionesDeMuestra`, `seccionesMinimas`, `seccionesMaximas` y `seccionesSinFotos` (como los
  de marca personal), `PRODUCTOS_DE_DEMOSTRACION` (los 18 de la sección 11 del diseño, que usan el
  sitio de muestra y Casa Benítez) y `contenidoDeAcosta` (el sitio de muestra, que crece con cada tarea
  de diseño). `SeccionesDelMolde` de marca personal pasa a `SeccionesDe<T extends TipoDeCatalogo>`.
- **DP11. Textos de los precios** (D32): `TIPOS_CON_PRECIO` en `apps/cms/src/secciones/ajustes.ts`
  decide cuándo se ven y se piden `textosDePrecios` (`propuestas` en la tarea 3; los tres de productos
  en la 4; los dos de lujo en la 6).

### Mensajes

Los de la sección 10 del diseño, exactos. Además:

| Caso | `path` | Mensaje |
|---|---|---|
| Producto fuera del molde (lista de destacados con un id que no existe) | ruta del campo | `Ese producto no existe.` |
| Parámetro de máximo | `maximoDeProductos` | `El máximo de productos va de 1 a 2000.` |
| Parámetro de lugares | `lugaresPorMolde.perfumes` | `Un sitio de este molde necesita entre <min> y <max> lugares.` (el del proyecto 4) |

---

## Fase 1: productos y molde en el CMS

### Task 1: El molde de perfumes, sus lugares, su tipografía y el vocabulario de producto

**Juicio:** integración.

Solo lo que compila solo: el molde con las secciones que ya existen, la clave con todo lo que la
exige, y las listas de producto. Las claves de los cuatro tipos nuevos van con su contrato en la tarea
4, y las de lujo en la 6 (DP3).

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`CLAVES_DE_MOLDE` y `CLAVES_DE_MOLDE_GENERICO`
  suman `perfumes`; `CLAVES_DE_PALETA` suma `azahar`, `iris`, `oud` y `ETIQUETAS_DE_PALETA` «Azahar»,
  «Iris», «Oud»; `ETIQUETAS_DE_TIPO.sobreMi = "Presentación"`, D11), `catalogo/moldes.ts`
  (`MOLDES.perfumes`), `catalogo/index.ts`
- Create: `packages/cms-client/src/catalogo/productos.ts` (DP4), `catalogo/perfumes/molde.ts`
- Modify: `packages/secciones/src/paletas/index.ts`; Create: `packages/secciones/src/paletas/perfumes.ts`
  (`BASE_AZAHAR`, `PALETA_AZAHAR = armarPaletaDelCatalogo(BASE_AZAHAR)`)
- Modify: `apps/cms/src/collections/Sitios.ts` (`ETIQUETAS_DE_MOLDE.perfumes = "Perfumería"`),
  `apps/cms/src/globals/Parametros.ts` (`LUGARES_INICIALES.perfumes = 6` y su campo en `lugaresPorMolde`),
  `sites/genericos/lib/tipografias.ts` (`TIPOGRAFIAS.perfumes`: Bodoni Moda y Jost con
  `next/font/google`, `--fuente-titulos` y `--fuente-texto`)
- Create: migraciones `<fecha>_perfumes_valores` (los valores nuevos de los enumerados: el molde y las
  tres paletas) y `<fecha>_perfumes_lugares` (la columna del parámetro)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `packages/cms-client/tests/catalogo.test.ts`, el test de lugares del proyecto 4
  (`apps/cms/tests/integracion/lugares.test.ts`) y los tests que nombran «Sobre mí» (cada uno en el
  informe)

**Interfaces:**
- `MOLDE_PERFUMES`: `plan: "generico"`; `tipos`: `portada`, `sobreMi`, `galeria`, `testimonios`,
  `comoTrabajo`, `marcas`, `proposito`, `faq` y `contacto` con sus variantes del catálogo (los nueve
  que sirven a una perfumería y ya tienen componente, D10; `enlaces` entra en la tarea 7, después de
  la 13 del 4); `paletas: ["azahar"]`; `estilos: ["suave", "sin-animacion"]`; `obligatorias` y
  `alPrincipio`: `["portada"]`; `minimoDeVisibles: 3`.
- `BASE_AZAHAR`, con estos 24 valores (medidos: pasan AA en los pares de D29; la tarea 7 los cierra):

  | Token | Valor | Token | Valor |
  |---|---|---|---|
  | `fondo` | `#F5F7F2` | `fondoTenido` | `#EEF3E9` |
  | `fondoAlterno` | `#EDF1E8` | `fondoTenidoIntenso` | `#E3EBDA` |
  | `superficie` | `#FFFFFF` | `fondoProposito` | `#EEF3E9` |
  | `acento` | `#3E5B2E` | `botonSecundarioBorde` | `#C9D4BF` |
  | `acentoSuave` | `#E1EAD8` | `marcoFotoFin` | `#E1EAD8` |
  | `acentoTexto` | `#3A5630` | `destacadoInicio` | `#FFFFFF` |
  | `texto` | `#1E241B` | `destacadoFin` | `#F3F7EE` |
  | `textoSecundario` | `#4A5444` | `franjaBorde` | `#DDE5D5` |
  | `textoTenue` | `#5E6858` | `campoFondo` | `#FFFFFF` |
  | `borde` | `#D9E0D2` | `campoBorde` | `#D3DCCB` |
  | `bordeTenue` | `#E8EDE3` | `tinteDeSombra` | `#2E3F24` |
  | `textoSobreAcento` | `#FFFFFF` | `textoDeTarjeta` | `#1E241B` |

- `lugaresPorMolde.perfumes`: entero, `required`, nace en 6; `min` y `max` salen de `MOLDES.perfumes`
  al cargar la configuración (hoy 3 y 9; 14 al completarse el molde), con el mensaje de la tabla.
- DP4: `GENEROS = ["femenino", "masculino", "unisex"]`; `FAMILIAS_OLFATIVAS` con las nueve de la
  sección 3 del diseño; sus etiquetas («Femenino», «Cítrica», ...).

- [ ] **Step 1: Confirmar los nombres** de «Lo que este plan supone» contra el código.
- [ ] **Step 2: Tests, en rojo:** `el molde de perfumes nace con nueve tipos, azahar, portada primera
  y mínimo 3`, `el molde de perfumes es genérico`, `cada género y familia tiene etiqueta sin em-dash`,
  `la etiqueta de sobreMi es Presentación`, `el parámetro de perfumes nace en 6 y sus topes salen del
  molde`. `cada paleta de cada molde tiene los tokens del catálogo` (de la tarea 0 del 4) cubre `azahar`
  sin cambios; los pares de D29 los cubre el test de la tarea 10 del 4 cuando llegue.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.** Migraciones contra una base `axs_verif_*`: aplicar, revertir, aplicar.
- [ ] **Step 5: Verde, suite completa y `pnpm --filter @axs/genericos build`.** Run: `pnpm test`.
- [ ] **Step 6: Validar rompiendo:** quitar `perfumes` de `CLAVES_DE_MOLDE_GENERICO` (falla el plan del
  molde); una familia sin etiqueta; el tope del parámetro escrito como número.
- [ ] **Step 7: Comparación de Sabrina:** «Pasa».
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(perfumes): molde de perfumes con sus lugares, su tipografía y la paleta Azahar`

---

### Task 2: La colección `productos`

**Juicio:** integración, de riesgo alto (aislamiento).

**Files:**
- Create: `apps/cms/src/collections/Productos.ts`, `apps/cms/src/permisos/modulos/productos.ts`
- Modify: `apps/cms/src/permisos/catalogo.ts`, `apps/cms/payload.config.ts`,
  `apps/cms/src/collections/archivosDeClienta.ts` y `apps/cms/src/secciones/archivosEnUso.ts` (la
  guardia mira `productos`), `apps/cms/src/globals/Parametros.ts` (`maximoDeProductos`),
  `apps/cms/src/panel/menu.ts` (la colección aparece en el espacio del cliente, junto a «Sitio»; lo que
  más pida el panel por espacios se confirma en el código)
- Create: migraciones `<fecha>_productos_permisos` (valores nuevos del enumerado de permisos y su
  alta en los perfiles con `sitio.editar`) y `<fecha>_productos` (tablas)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`,
  `apps/cms/tests/soporte/fabricas.ts`, el arnés de `permisos-por-clave.test.ts` (un `CasoDePermiso`
  por permiso nuevo)
- Create: `apps/cms/tests/integracion/productos.test.ts`

**Interfaces:**
- Produces: `PERMISOS_PRODUCTOS` (`productos.ver`, `productos.editar` con `requiere: ["productos.ver",
  "fotos.ver"]`, nivel `clienta`, no reservados), con la forma de `PERMISOS_FOTOS`.
- Produces: `Productos` con los campos de la sección 3 del diseño (`presentaciones[].precio` con
  `campoPrecio`), `orderable: true` (DP8), acceso:
  ```ts
  read: regla("productos.ver", { campoClienta: "clienta" }),
  create: regla("productos.editar"), // el cliente lo asigna el hook, como en las fotos
  update: regla("productos.editar", { campoClienta: "clienta" }),
  delete: regla("productos.editar", { campoClienta: "clienta" }),
  admin.hidden: ocultarSinPermiso("productos.ver"),
  ```
  Hooks: la asignación del cliente con el patrón de `asignarClientaDelArchivo` y
  `rechazarClientaFueraDelAlcance` (el campo con `campoClientaDelArchivo`); la foto es del cliente del
  producto (también en cada guardado); `Un producto visible necesita foto...` salvo `deEjemplo`; el
  máximo (`maximoDeProductos`) al crear. `deEjemplo` tiene un acceso de campo que no deja escribirlo a
  nadie: lo escriben la carga (con `overrideAccess`) y el hook de la tarea 5.
- Produces, en `fabricas.ts`: `crearProducto(clienta: Clienta, datos?: Partial<Producto>): Promise<Producto>`.

**Confirmar en el código:** cómo se borran hoy las fotos al borrar un cliente, para seguir el mismo
criterio con sus productos.

- [ ] **Step 1: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - Foco 1, entero, por REST y por API local.
  - `nadie sin sesión lee productos por la API de Payload` (403).
  - `un producto no usa una foto de otro cliente`.
  - `un producto activo sin foto no se guarda`, `inactivo sí`, `de ejemplo sí`.
  - `una persona del cliente no marca un producto como de ejemplo`.
  - `al llegar al máximo no se crea otro` (con el parámetro en 2 para el test).
  - `una foto de un producto no se borra` (la guardia).
  - `los productos se ordenan como en el panel`.
  - En el arnés: el par de cada permiso nuevo; `la migración suma productos.ver y productos.editar a
    todo perfil con sitio.editar`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migraciones contra una base `axs_verif_productos`; aplicar, revertir,
  aplicar; nombres de hasta 63 caracteres.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar `campoClienta` de cada regla (una por vez), aceptar una
  foto ajena, dejar que una persona del cliente marque `deEjemplo`, la guardia sin `productos`, la
  migración sin sumar los permisos.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): colección de productos por cliente con sus permisos`

---

### Task 3: El precio promocional y el componente `Precio`

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/comunes.ts` (`campoPrecio` suma `promocional` y
  `promocionHasta`), `apps/cms/src/secciones/reglas/cadaGuardado.ts` (las dos reglas de promoción),
  `apps/cms/src/collections/Productos.ts` (las mismas reglas en sus presentaciones)
- Modify: `apps/cms/src/secciones/contrato/bandera.ts` (exporta `finDelDia`), `contrato/comunes.ts`
  (`aPrecio` con la vigencia), `contrato/armarContenido.ts` (`textosDePrecios.promocionHasta`),
  `apps/cms/src/secciones/ajustes.ts` (`textosDePrecios.promocionHasta` y `TIPOS_CON_PRECIO`, DP11),
  `vistaPrevia/leerBorrador.ts` (`REEMPLAZOS.textosDePrecios` suma `promocionHasta: ""`),
  `vistaPrevia/avisos.ts` (si la condición de los textos se comparte)
- Modify: `packages/cms-client/src/catalogo/esquemas.ts` (`PrecioSchema`), `src/contrato.ts`
  (`AjustesSchema.textosDePrecios`), `src/fixtures/contenidoDeSabrina.ts` y `fixtures/marcaPersonal.ts`
  (los textos de precios con `promocionHasta`)
- Create: `apps/cms/src/secciones/contrato/promocion.ts` (`promocionVigente`)
- Create: `packages/secciones/src/basicos/Precio.tsx` (D31); Modify: `basicos/index.ts`
- Create: migración `<fecha>_precio_promocional` (columnas en las tablas que tienen precio y
  `textos_de_precios_promocion_hasta`)
- Create: `apps/cms/tests/unitarios/secciones/promocion.test.ts`,
  `apps/cms/tests/integracion/precio-promocional.test.ts`, `packages/secciones/tests/precio.test.tsx`

**Interfaces:**
- `campoPrecio` suma `promocional` (entero positivo opcional) y `promocionHasta` (fecha de solo día).
- Produces: `promocionVigente(precio: { promocional: number | null; promocionHasta: string | null }, ahora: Date): boolean`,
  con `finDelDia` de la bandera.
- `PrecioSchema` suma `promocional: number | null` (solo si vigente) y `promocionHasta: string | null`;
  `textosDePrecios` suma `promocionHasta` («Hasta el {fecha}»).
- `TIPOS_CON_PRECIO = ["propuestas"]` por ahora (DP11): `textosDePrecios` se ve y se pide con
  `admin.condition` si el molde del sitio ofrece alguno; Sabrina, no (D32).
- Produces (D31): `Precio(props: { precio: Precio | null; textos: Ajustes["textosDePrecios"] }): ReactNode`:
  pesos sin decimales (`Intl.NumberFormat("es-AR")`), «Desde» y «A consultar» del sitio, y con
  promoción el precio anterior tachado en `--texto-tenue`, el de promoción en `--acento-texto` y la
  fecha debajo (`Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })`). La
  tarea 14 del 4 lo usa para las propuestas en lugar de crearlo.

- [ ] **Step 1: Tests, en rojo:** Foco 3 (tres horas: 23:59 del día D, 00:00 del D+1 y sin fecha);
  `la promoción tiene que ser menor que el precio` y `necesita un precio` en un producto y en una
  propuesta, en borrador; `el contrato no trae una promoción vencida`; `los textos de precios se piden
  en un molde que ofrece propuestas y no en uno de Sabrina`; en el paquete, los que traía la tarea 14
  del 4: `el precio se escribe en pesos sin decimales` y `sin monto dice el texto de a consultar del
  sitio`, y `Precio tacha el anterior, pone la fecha debajo y no pone porcentajes`. El molde de marca
  personal suma `propuestas` recién en la tarea 14 del 4: los tests que guardan una propuesta usan
  `conLosTiposEnElMolde`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración contra una base `axs_verif_*`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»).
- [ ] **Step 5: Validar rompiendo:** vencer en UTC; mandar la promoción vencida en el contrato;
  «A consultar» escrito en el componente (falla el test de textos escritos).
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat: precio promocional con vencimiento en hora de Argentina`

---

### Task 4: Claves, contrato, bloques y endpoint de las secciones de perfumes

**Juicio:** integración, de riesgo alto (el endpoint arma productos de una colección por cliente). Es
una sola unidad, como la tarea 1 del 4: las claves de los cuatro tipos no compilan sin sus esquemas y
sus bloques (DP3). Un solo commit.

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`catalogo`, `destacados`, `promociones` y
  `local` en `TIPOS_DE_CATALOGO`, después de los 13; sus variantes DP1 y familias DP2; `Familia` suma
  `productos`, `listaDePrecios` y `datos`; `ETIQUETAS_DE_TIPO`: «Catálogo», «Destacados», «Promociones»,
  «Local»)
- Modify: `packages/cms-client/src/contrato.ts` (`ProductoSchema` y las cuatro secciones en
  `SeccionSchema`), `src/tipos.ts` (`Producto`)
- Create: `packages/cms-client/src/fixtures/perfumes.ts` (DP10: los cuatro contenidos de los tipos de
  la tarea y `PRODUCTOS_DE_DEMOSTRACION`); Modify: `fixtures/marcaPersonal.ts` (`SeccionesDe<T>`),
  `fixtures/index.ts`
- Create: `apps/cms/src/secciones/bloques/catalogo.ts`, `destacados.ts`, `promociones.ts`, `local.ts`;
  Modify: `bloques/index.ts` (`BLOQUES`, `BLOQUE_POR_TIPO`, `MAPEADORES`)
- Modify: `apps/cms/src/panel/editorDelSitio.ts` (`ICONOS_DE_TIPO`: `catalogo: "squares-four"`,
  `destacados: "sparkle"`, `promociones: "seal-percent"`, `local: "storefront"`)
- Create: `apps/cms/src/secciones/productosDelSitio.ts` (DP9)
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`ContextoDeArmado.productos`),
  `contrato/contenidoPublicado.ts`, `vistaPrevia/leerBorrador.ts`, `vistaPrevia/enVivo.ts` (buscan los
  productos antes de armar, DP9)
- Modify: las reglas: `reglas/hooks.ts` (`productosDeLaClientaDelSitio` junto a
  `archivosDeLaClientaDelSitio`), `reglas/publicacion.ts` (catálogo con productos; `LISTAS_CON_MINIMO`
  suma `destacados: { campo: "productos", minimo: 1 }` y `local: { campo: "horarios", minimo: 1 }`; la
  foto del local solo en `fotoYDatos`, D37), `reglas/contexto.ts` (`ContextoDePublicacion` suma
  `productosActivos: number | null`), `secciones/ajustes.ts` (`TIPOS_CON_PRECIO` suma `catalogo`,
  `destacados` y `promociones`)
- Create: migraciones `<fecha>_perfumes_secciones_valores` (los destinos nuevos de una acción hacia una
  sección) y `<fecha>_perfumes_secciones_bloques` (las tablas de los bloques)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `packages/cms-client/tests/catalogo.test.ts` (la lista literal de `TIPOS_DE_CATALOGO` pasa a
  17), `tests/contrato.test.ts`, `apps/cms/tests/unitarios/secciones/topes-de-los-fixtures.test.ts`
  (recorre también los fixtures de perfumes), `bloques.test.ts`, `reglasDePublicacion.test.ts`,
  `tests/unitarios/panel/editor-del-sitio.test.ts` si cuenta los íconos, `tests/integracion/endpoint-contenido.test.ts`,
  `vista-previa.test.ts`, `vista-en-vivo.test.ts`
- Create: `apps/cms/tests/integracion/secciones-de-perfumes.test.ts`

**Interfaces:**
- Produces, en `productosDelSitio.ts`:
  ```ts
  export async function productosDelSitio(req: PayloadRequest, sitio: { clienta: number }, opciones: { publico: boolean; ids?: readonly number[] }): Promise<Producto[]>;
  // siempre where clienta = sitio.clienta (el del sitio leído de la base) y activo; con publico, además sin deEjemplo y con imagen; con ids, solo esos y en ese orden
  ```
- Las secciones del contrato: `SeccionDeCatalogoSchema`, `SeccionDeDestacadosSchema`,
  `SeccionDePromocionesSchema`, `SeccionDeLocalSchema` (diseño, sección 6), cada una con sus
  `productos` armados (promociones: los que tienen alguna presentación con promoción vigente, hasta 8).
  Cada foto con `aMedioOSilueta`.
- La regla de relaciones: todo producto que nombra un bloque es del cliente del sitio, en cada
  guardado (borradores incluidos).
- `MOLDE_PERFUMES` no lista todavía los tipos nuevos (no tienen componente): los tests de integración
  los guardan con `conLosTiposEnElMolde`.

- [ ] **Step 1: Tests, en rojo:**
  - `el catálogo trae solo los productos activos de su cliente, en orden`.
  - Foco 2: `un bloque que nombra un producto ajeno no lo entrega`, en lo publicado, en la vista previa
    y en la vista al costado (con el id ajeno en lo que manda el navegador).
  - `los destacados traen los elegidos en su orden y saltean uno desactivado`.
  - `las promociones traen solo las vigentes, hasta 8`.
  - `un borrador no puede destacar un producto de otro cliente` (400 con el mensaje).
  - `un catálogo visible sin productos activos no se publica`.
  - `una sección de promociones sin vigentes se publica y no trae productos`.
  - `un local en fotoYDatos sin foto no se publica` y `en datos, sí`.
  - `cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos` (en `cms-client`).
  - `los fixtures máximos están en los topes de los bloques` (el test del 4, con los de perfumes).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migraciones, aplicar, revertir, aplicar. Después `migrate:create` dice
  «No schema changes detected».
- [ ] **Step 4: Verde, suite completa y tipado.**
- [ ] **Step 5: Validar rompiendo:** buscar productos por id sin filtrar por cliente, tomar el cliente
  de lo que manda el navegador en la vista al costado, entregar inactivos, quitar la regla de
  relaciones, pedir la foto del local en `datos`.
- [ ] **Step 6: Comparación de Sabrina:** «Pasa».
- [ ] **Step 7: `pnpm lint` y un solo commit.**
  `feat(cms): catálogo, destacados, promociones y local en el contrato`

---

### Task 6: Las secciones de lujo en el CMS

**Juicio:** integración. Va después de los hitos (ver «Orden con el proyecto 4»). Una sola unidad: las
claves de lujo no compilan sin sus esquemas y sus bloques (DP3).

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`TIPOS_DE_LUJO = ["pasarelaDeProductos",
  "productoEstrella"] as const` en `TIPOS_DE_SECCION`, no en `TIPOS_DE_CATALOGO`; sus variantes (DP1),
  la familia `escenario`, sus etiquetas; `CLAVES_DE_MOLDE` suma `casaBenitez`; `CLAVES_DE_PALETA` suma
  `casaBenitezPiedra` y `casaBenitezNoche`, sin valores hasta la tarea 13), `catalogo/moldes.ts`
  (`esTipoDeLujo`, `Molde.material`, la comprobación de lujo de `armarMolde`, `MOLDES.casaBenitez`)
- Modify: `packages/cms-client/src/contrato.ts` (las dos secciones de lujo)
- Create: `packages/cms-client/src/catalogo/casaBenitez/molde.ts`, `casaBenitez/material.ts`
  (`MATERIAL_DE_LUJO_CASA_BENITEZ`: las claves de la pasarela y la del producto estrella)
- Create: `apps/cms/src/secciones/bloques/lujo/pasarelaDeProductos.ts`, `lujo/productoEstrella.ts`
- Modify: `bloques/index.ts`, `apps/cms/src/panel/editorDelSitio.ts` (`ICONOS_DE_TIPO`:
  `pasarelaDeProductos: "film-strip"`, `productoEstrella: "star-four"`), `collections/Sitios.ts`
  (`ETIQUETAS_DE_MOLDE.casaBenitez = "Casa Benítez"`), las reglas de cada guardado (lujo solo de Axs,
  material del sitio), `reglas/publicacion.ts` (`LISTAS_CON_MINIMO` suma `pasarelaDeProductos:
  { campo: "diapositivas", minimo: 2 }`), `secciones/ajustes.ts` (`TIPOS_CON_PRECIO` suma los dos)
- Create: migraciones `<fecha>_lujo_valores` y `<fecha>_lujo_bloques`;
  `apps/cms/tests/integracion/secciones-de-lujo.test.ts`
- Modify: `packages/cms-client/tests/catalogo.test.ts`, `tests/contrato.test.ts`

**Interfaces:**
- `esTipoDeLujo(tipo): boolean`. `armarMolde` mira el lujo antes que las exclusivas: un molde genérico
  con un tipo de lujo lanza `Molde «<clave>»: un molde genérico no puede usar la sección de lujo
  «<tipo>».`; y un molde que lista una sección de lujo sin `material` lanza.
- `MOLDE_CASA_BENITEZ` (`plan: "aMedida"`): los tipos de la sección 11 del diseño, sus dos paletas,
  `suave` y `sin-animacion`, y `material`.
- Bloques: `diapositivas` (pasarela) y `producto` y `material` (estrella) con acceso de campo
  `create`/`update`: `reglaDeCampo("clientas.editar")`; el resto, del cliente.
- Regla `soloAxsSumaOQuitaElLujo` en `beforeChange`: compara los tipos de lujo de `originalDoc` y del
  resultado; si cambian y la persona no tiene `clientas.editar`, `PermisoDenegado` con el mensaje;
  exceptúa a `ACTOR_DE_SISTEMA`; corre también con `overrideAccess`.

**Confirmar en las fuentes de Payload 3.93.0:** que el acceso de campo vale dentro de un bloque y de
una lista de un bloque, y qué hace un `PATCH` de una persona del cliente que reordena `diapositivas`
(tiene que quedar sin cambio).

- [ ] **Step 1: Tests, en rojo:** Foco 5 entero; `un molde genérico no puede usar una sección de lujo`
  (con el mensaje) y `uno a medida sí`; `un material de otro sitio no se guarda`; `una pasarela con una
  diapositiva no se publica`; `Axs arma las diapositivas`; `la regla corre con overrideAccess` (API
  local con una persona del cliente como `user`).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migraciones, aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar cada acceso de campo, quitar la regla, aceptar cualquier
  material, quitar el rechazo del lujo en `armarMolde`.
- [ ] **Step 6: Comparación de Sabrina:** «Pasa».
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): secciones de lujo que arma Axs y muestra el cliente`

---

## Fase 2: el diseño del molde y el sitio de muestra

Cada tarea de diseño de esta fase termina como las de la fase 3 del proyecto 4: suma lo suyo al
molde, a la plantilla (si ya existe, tarea 5), a los fixtures y al sitio de muestra; captura en el
muestrario (`molde=perfumes`) cada variante con cada paleta del molde y con `muestra`, `minimo`,
`maximo` y `sinFotos`, a 1440 y 390, con y sin menos movimiento; corre la comparación de Sabrina; y
deja las capturas para que Fabricio las apruebe.

**Cómo se mira el sitio de muestra** (tareas 8 a 10): base `axs_verif_capturas_perfumes` con las
migraciones y la carga inicial (`NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar`), el
CMS en 3101, y la aplicación con
`CMS_URL=http://localhost:3101 DOMINIO_DE_SITIOS=localhost pnpm --filter @axs/genericos exec next start --port 3102`
después de su `build`. Se abre `http://perfumeria-acosta.localhost:3102/` y se captura con
`capturar.mjs --url http://perfumeria-acosta.localhost:3102/`. Los procesos se cortan por su PID.

### Task 8: El catálogo y el sitio de muestra (hito 1)

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/catalogo/Grilla.tsx`, `catalogo/Lista.tsx`,
  `catalogo/FichaDeProducto.tsx`, `catalogo/Filtros.tsx`
- Modify: `packages/secciones/src/enlaces.ts` (DP5), `basicos/Silueta.tsx` (motivo `producto` con
  `drop`), `catalogo/registro.ts`, `MOLDE_PERFUMES` (suma `catalogo`), `fixtures/perfumes.ts`
  (`contenidoDeAcosta`), tests del catálogo del paquete
- Modify: `sites/genericos/app/(muestrario)/muestrario/page.tsx` (parámetro `molde`, por omisión
  `marcaPersonal`: las líneas de captura del 4 siguen valiendo) y `sites/genericos/tests/muestrario.test.ts`;
  `sites/genericos/tests/iconos.test.ts` (suma `drop`)
- Modify: `apps/cms/src/seed/muestra.ts` (el sitio de muestra de perfumes, D34) y el test de la carga
  del sitio de muestra que dejó la tarea 8 del 4

**Interfaces:**
- El sitio de muestra: cliente `perfumeria-acosta` («Perfumería Acosta»), su sitio publicado como actor
  de sistema con molde `perfumes` y paleta `azahar`: portada, presentación, catálogo y contacto
  visibles; los 18 productos de `PRODUCTOS_DE_DEMOSTRACION`, activos, cada uno con una de las fotos de
  DP8 del proyecto 4 subida a `medios` como su cliente; las fechas de promoción calculadas desde el día
  de la carga; el pie dice que es una muestra (diseño, sección 7). Reusa las ayudas de carga que exportó
  la tarea 8 del 4. Idempotente: repetirla vuelve al contenido de referencia sin duplicar productos.

- [ ] **Step 1: Buscar en la web** cada casa y producto de la sección 11 del diseño; cambiar el que
  exista y anotarlo en `decisiones.md` (antes estaba en la tarea 13).
- [ ] **Step 2: Tests, en rojo:**
  - `el servidor dibuja los primeros 12 y Ver más suma de a 12`.
  - `los filtros aparecen con 9 productos o más y dos valores distintos`, `no con menos`.
  - `filtrar por género deja solo ese género y Todos los vuelve a mostrar`.
  - `la ficha se abre en un dialog, se cierra con Escape y devuelve el foco`.
  - `el botón de consulta abre WhatsApp con el producto y la presentación` (DP5) y `va sobre
    --acento-texto con --texto-sobre-acento`.
  - `con 4 productos o menos es una fila sin filtros`.
  - `los productos no tienen borde ni sombra de tarjeta`.
  - `la lista agrupa por casa`.
  - `sin foto, el producto dibuja la silueta cuadrada con drop`.
  - En el CMS: `la carga inicial deja publicado el sitio de muestra de perfumes` (pasa todas las
    reglas, también la de lugares sin adicionales), `repetirla no duplica productos`, `la carga de
    Sabrina y la de Rocío no cambiaron` (sus tests de hoy, sin tocarlos).
- [ ] **Step 3: Verlos fallar. Step 4: Diseñar e implementar** (diseño, 6.1).
- [ ] **Step 5: Verde, suite, capturas** (además: 300 productos en el muestrario, para ver el peso:
  el HTML inicial y el JSON de los productos, anotados) **y comparación de Sabrina.**
- [ ] **Step 6: Mirar el sitio de muestra** («Cómo se mira el sitio de muestra»): la página entera a
  1440 y 390, con y sin menos movimiento, y la consola sin errores. **Hito 1.**
- [ ] **Step 7: Validar rompiendo:** el dialog sin devolver el foco, el mensaje sin la presentación, el
  botón de consulta sobre `--acento`.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): catálogo de productos y sitio de muestra de perfumes`

---

### Task 9: Destacados y promociones

**Juicio:** diseño.

**Files:** `packages/secciones/src/catalogo/destacados/Protagonista.tsx`, `destacados/Tira.tsx`,
`catalogo/promociones/Precios.tsx`, `promociones/Vitrina.tsx`; registro, molde, fixtures,
`contenidoDeAcosta` y `muestra.ts` (destacados y promociones visibles), tests;
`apps/cms/src/secciones/vistaPrevia/avisos.ts` (el aviso de promociones vacías, que dibuja
`AvisosDeVistaPrevia`)

- [ ] **Step 1: Tests, en rojo:** `el protagonista es el primero y los demás van en una fila`, `uno
  solo es el protagonista sin fila`, `promociones sin productos no dibuja nada`, `la vista previa
  avisa que promociones no muestra nada`, `ninguna promoción pone un porcentaje ni va encima de la
  foto`, `el sitio de muestra se publica con destacados y promociones`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.2 y 6.3).
- [ ] **Step 4: Verde, suite, capturas, el sitio de muestra mirado y comparación de Sabrina.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): destacados y promociones`

---

### Task 10: El local (hito 2)

**Juicio:** diseño.

**Files:** `packages/secciones/src/catalogo/local/FotoYDatos.tsx`, `local/Datos.tsx`,
`basicos/Silueta.tsx` (motivo `lugar` con `storefront`); registro, molde (13 tipos), fixtures,
`contenidoDeAcosta` y `muestra.ts` (local visible y presentación oculta: quedan las seis de D10), tests

- [ ] **Step 1: Tests, en rojo:** `el botón abre el mapa en otra pestaña`, `sin referencia no deja un
  hueco`, `los horarios van en una tabla con encabezados accesibles`, `no hay ningún iframe`, `el
  sitio de muestra muestra las seis secciones de D10 y no necesita lugares adicionales`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.4).
- [ ] **Step 4: Verde, suite, capturas, el sitio de muestra mirado y comparación de Sabrina.**
  **Hito 2.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): local con dirección y horarios`

---

### Task 7: Paletas Iris y Oud, y el molde completo

**Juicio:** diseño. Va después de las tareas 10 y 13 del 4.

**Files:** `packages/secciones/src/paletas/perfumes.ts` (`BASE_IRIS`, `BASE_OUD`, y `BASE_AZAHAR`
cerrada), `paletas/index.ts`, `MOLDE_PERFUMES` (`paletas`: las tres; suma `enlaces`: 14 tipos),
`sites/genericos/lib/tipografias.ts` y `app/globals.css` (si la tipografía o los radios del molde
cambian con capturas), `packages/secciones/tests/paletas.test.ts`

- [ ] **Step 1: Tests, en rojo:** `el molde de perfumes ofrece exactamente azahar, iris y oud, y las
  tres tienen valores`, `ningún acento es dorado sobre un fondo crema` (tono y saturación medidos,
  umbral anotado), `el molde de perfumes queda con 14 tipos y el parámetro admite hasta 14`. El
  contraste de cada paleta lo prueba el test de los moldes genéricos de la tarea 10 del 4 (los pares de
  D29), que ahora también recorre `iris` y `oud`: no se repite.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar** con las secciones del molde en el muestrario. En
  `oud`, `textoSobreAcento` es oscuro.
- [ ] **Step 4: Verde, suite, capturas** (todas las secciones con las tres paletas) **y comparación de
  Sabrina.**
- [ ] **Step 5: Validar rompiendo:** un token que falta, `textoSobreAcento` claro en `oud`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): paletas Azahar, Iris y Oud`

---

### Task 5: Plantilla y productos de ejemplo del molde

**Juicio:** integración, con una parte de diseño (el texto de la plantilla). Va después de la 7.

**Files:**
- Create: `packages/cms-client/src/catalogo/perfumes/plantilla.ts`, `perfumes/productosDeEjemplo.ts`
- Modify: `packages/cms-client/src/catalogo/plantillas.ts` (`PLANTILLAS.perfumes`), `catalogo/index.ts`
- Modify: `apps/cms/src/secciones/plantilla.ts` (crea los productos de ejemplo al crear un sitio de
  perfumes), `apps/cms/src/collections/Sitios.ts` (el hook en `afterChange`),
  `apps/cms/src/collections/Productos.ts` (el hook que saca un producto de ejemplo),
  `reglas/publicacion.ts` (la regla de productos de ejemplo), `reglas/contexto.ts`
  (`ContextoDePublicacion` suma `productosDeEjemplo: readonly string[]`)
- Create: `packages/cms-client/tests/plantilla-de-perfumes.test.ts`,
  `apps/cms/tests/integracion/plantilla-de-perfumes.test.ts`

**Interfaces:**
- `PLANTILLA_PERFUMES` con el mecanismo del proyecto 4 (`reemplazar`, `aplicarPlantilla`): las 14
  secciones del molde con las seis de D10 visibles; ajustes con `azahar`, `suave`, el pie sin enlaces y
  los textos que hablan del cliente como `aReemplazar` (D39 y D51 del proyecto 4).
- `PRODUCTOS_DE_EJEMPLO_PERFUMES`: seis productos (dos con promoción sin fecha), sin foto.
- Se crean en `afterChange` del sitio, en `create`, con la misma `req` (la misma transacción), solo si
  el cliente no tiene productos.
- Un producto deja de ser de ejemplo cuando tiene foto y un nombre distinto del de ejemplo (hook de
  `productos`, como actor de sistema).

- [ ] **Step 1: Tests, en rojo:** `crear un sitio de perfumes crea seis productos de ejemplo del
  cliente` (con `?draft=true`, D38 del proyecto 4); `un cliente que ya tiene productos no recibe los
  de ejemplo`; `no se publica con productos de ejemplo activos` (mensaje con el nombre); `cambiando
  nombre y foto, el producto deja de ser de ejemplo`; Foco 4; `la vista previa sí muestra los de
  ejemplo`; `la plantilla de perfumes cumple el contrato, nace con seis visibles y pasa la regla de
  familias`; `un sitio recién creado no se publica` con los mensajes de texto de ejemplo, foto faltante
  y productos de ejemplo.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Escribir la plantilla y los productos de ejemplo** con las reglas anti-IA (sección
  6) e implementar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Probar a mano:** crear un sitio de perfumes desde el panel con «Guardar borrador» y
  abrir su vista previa (tarea 9 del 4) con las siluetas.
- [ ] **Step 6: Validar rompiendo:** entregar ejemplos en lo público, que cambiar solo el nombre los
  saque de ejemplo, crear los productos fuera de la transacción.
- [ ] **Step 7: Comparación de Sabrina:** «Pasa».
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): plantilla y productos de ejemplo del molde de perfumes`

---

## Fase 3: el lujo y la demo

### Task 11: La pasarela de productos

**Juicio:** diseño e integración. Es la pieza más delicada del proyecto.

**Files:**
- Create: `packages/secciones/src/lujo/tipos.ts` (DP7), `lujo/estatica.ts` (DP6),
  `lujo/registro.ts` (`crearRegistroDeLujo`), `lujo/pasarela/Escenario.tsx`,
  `lujo/pasarela/PasarelaEstatica.tsx`, `lujo/pasarela/usarTramos.ts`
- Create: `packages/secciones/tests/lujo/estatica.test.ts`, `tests/lujo/pasarela.test.tsx`
- Create: `packages/secciones/pruebas/lujo/` con un material de prueba chico (tres clips de 1 s
  generados con `<canvas>` y `MediaRecorder` en el navegador de Playwright, o videos de un color
  hechos con `ffmpeg` por quien implementa, de menos de 50 KB cada uno, fuera de git si pasan de ese
  peso)

**Interfaces:**
- `usarTramos(diapositivas, manifiesto)`: el estado de la pasarela (`entrando`, `girando`,
  `saliendo`), el índice, `siguiente()`, `anterior()`, y qué precargar.
- `Escenario` usa `<video muted playsInline>`; pausa fuera de pantalla con `IntersectionObserver`.
- Los controles usan `arrow-left` y `arrow-right` (fijos, fuera de `ICONOS`); el botón de consulta es
  `BotonDeAccion` `principal`; sin póster, la versión estática usa la foto del producto con
  `ImagenOSilueta`.

- [ ] **Step 1: Tests, en rojo:**
  - `debeSerEstatica`: con menos movimiento, con ahorro de datos, con `2g` y `3g`, sin material: sí;
    con `4g` y movimiento: no.
  - `la pasarela sin material dibuja la versión estática con las fotos del CMS`.
  - `siguiente no hace nada mientras corre una transición`.
  - `el texto nunca va dentro del contenedor del video`.
  - `los controles tienen aria-label y responden a las flechas`.
  - `el componente no escucha el evento de scroll`.
- [ ] **Step 2: Verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, 8.1).
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [ ] **Step 5: Probar a mano** con el material de prueba en una página de prueba del paquete o en la
  demo, en Chrome de escritorio con la red limitada a "Fast 4G" y a "Slow 3G" (esta última tiene que
  caer a la estática): encadenar diez "siguiente" seguidos sin trabas. **Safari de macOS y un iPhone
  real los prueba Fabricio** (la máquina de verificación solo tiene el Chromium de Playwright, cierre
  del proyecto 3): se dejan anotados como pendientes en el informe, con lo que hay que mirar.
- [ ] **Step 6: Validar rompiendo:** que `debeSerEstatica` ignore el ahorro de datos; quitar el
  bloqueo de transición.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): pasarela de productos`

---

### Task 12: El producto estrella

**Juicio:** diseño e integración.

**Files:**
- Create: `packages/secciones/src/lujo/estrella/Secuencia.tsx`, `estrella/SecuenciaEstatica.tsx`,
  `estrella/cargarCuadros.ts`, `estrella/dibujarCuadro.ts`
- Create: `packages/secciones/tests/lujo/estrella.test.tsx`, `tests/lujo/cargarCuadros.test.ts`

**Interfaces:**
- `ordenDeCarga(cantidad: number): number[]`: el 0, después uno de cada ocho, después el resto.
- `cuadroMasCercano(pedido: number, cargados: ReadonlySet<number>): number | null`.
- `cuadroParaAvance(avance: number, cantidad: number): number` (0 a 1 da 0 a `cantidad - 1`).
- `dibujarCuadro(contexto, imagen, caja, densidad)`: cubre la caja, densidad hasta 2.

- [ ] **Step 1: Tests, en rojo:** las tres funciones puras con sus bordes (avance 0, 1 y fuera de
  rango; sin cuadros cargados); `en pantallas de menos de 768 px pide los cuadros de celular`; `la
  versión estática muestra el póster y los momentos en lista`; `no hay aviso de bajar`; `el avance se
  lee con useScroll, no con el evento de scroll`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 8.2), con una secuencia de
  prueba de 24 cuadros de un color generados en la prueba.
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [ ] **Step 5: Probar a mano** en Chrome: scroll con rueda y con Lenis, sin saltos visibles con los
  cuadros cargados de a poco. El dedo en un iPhone, Fabricio (como en la tarea 11).
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): producto estrella`

---

### Task 13: El sitio de demostración Casa Benítez

**Juicio:** integración y diseño.

**Files:**
- Create: `sites/perfumerias/casa-benitez/` (`@axs/casa-benitez`), una aplicación a medida con la
  estructura que el proyecto 3 dejó en el sitio de Sabrina (diseño, sección 11; D36):
  - `proxy.ts` (`frame-ancestors` para `/vista-previa/en-vivo`, con `origenDelPanel` de
    `@axs/secciones/panel`);
  - `app/(sitio)/layout.tsx`, `app/(sitio)/page.tsx`, `app/robots.ts`, `app/sitemap.ts`,
    `app/globals.css`;
  - `app/(vista-previa)/layout.tsx` (no le pide nada al CMS, D108 del proyecto 3) y, debajo,
    `vista-previa/route.ts`, `vista-previa/cerrar/route.ts`, `vista-previa/no-disponible/page.tsx`,
    `vista-previa/en-vivo/page.tsx`, `vista-previa/en-vivo/contenido/route.ts`;
  - `lib/sitio.ts` (`SLUG_DEL_SITIO = "casa-benitez"`), `lib/contenido.ts`, `lib/vistaPrevia.ts`,
    `lib/vistaEnVivo.ts`, `lib/textosDeLaVistaPrevia.ts`, `lib/fuentes.ts` (Libre Caslon Display y
    Hanken Grotesk), `lib/metadatos.ts` (con `jsonParaUnScript`), `lib/registro.ts`
    (`combinarRegistros(REGISTRO_DE_CATALOGO, crearRegistroDeLujo(MANIFIESTO))`), `lib/lujo/manifiesto.ts`
    vacío hasta la tarea 14;
  - `components/PaginaDelSitio.tsx` (con `CabeceraGenerica`, `PieGenerico` y `BotonFlotante` del
    paquete), `PaginaConAvisos.tsx`, `VistaDelBorrador.tsx`, `VistaEnVivoDeCasaBenitez.tsx`,
    `LenisProvider.tsx` (las copias, con el comentario de dónde salieron, D36);
  - `Dockerfile`, `.gitignore` con `public/lujo/`, `package.json` (versiones iguales a las de Sabrina,
    con el script `lujo:traer`), `next.config.ts`, `tsconfig.json`, `vitest.config.ts`,
    `postcss.config.mjs`, `eslint.config.mjs`, `PRODUCT.md`
- Create: `sites/perfumerias/casa-benitez/pruebas/lujo/armarManifiesto.mjs`, `pruebas/lujo/traer.mjs`
- Create: `packages/secciones/src/paletas/casaBenitez.ts` (`casaBenitezPiedra`, `casaBenitezNoche`,
  con `armarPaletaDelCatalogo`); Modify: `paletas/index.ts`
- Create: `apps/cms/src/seed/casaBenitez.ts` (el cliente, su sitio publicado con el molde
  `casaBenitez` y los 18 productos de `PRODUCTOS_DE_DEMOSTRACION` con las fotos de prueba hasta tener
  las reales, y las fechas de promoción calculadas desde el día de la carga; reusa las ayudas de carga
  del proyecto 4); Modify: `apps/cms/src/seed/index.ts`
- Create: `sites/perfumerias/casa-benitez/tests/`: `manifiesto.test.ts`, `traer.test.ts` y los que
  tiene Sabrina para lo que se copió (`sinTextosEscritos`, `sinColoresEscritos`, `tokensDelPaquete`,
  `clienteLiviano`, `dockerfile`, `metadatos`, `vistaPrevia`, `layoutDeLaVistaPrevia`, `vistaEnVivo`,
  `registro`, `lenis`)
- Modify: `CLAUDE.md` del repo solo en la tarea 15

**Interfaces:**
- `armarManifiesto.mjs <carpeta>`: comprueba nombres, cuadros, tamaños y presupuestos (diseño,
  sección 12), escribe `lib/lujo/manifiesto.ts` y `lib/lujo/material.sha256`; sale con 1 y la lista
  de faltas si algo no cumple.
- `traer.mjs <carpeta>`: copia a `public/lujo/` y verifica cada suma; sale con 1 si una no coincide.
- Para la vista previa en desarrollo, el CMS corre con `URL_BASE_DE_VISTA_PREVIA=http://localhost:3104`
  y el sitio con `URL_DEL_PANEL=http://localhost:3101` (una sola base para los a medida, D36).

- [ ] **Step 1: Tests, en rojo:** `cada clave de material del molde tiene entrada en el manifiesto o
  el sitio cae a la estática` (con el manifiesto vacío, todas caen); `traer rechaza un archivo con
  otra suma`; `armarManifiesto rechaza un cuadro de más peso que el presupuesto`; `cada tipo y
  variante del molde casaBenitez tiene componente`; `ningún texto ni color escrito`; `el pie dice
  que es una demo` (en el contenido cargado); los de las copias, iguales a los de Sabrina.
- [ ] **Step 2: Verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, sección 11): paletas, tipografía y contenido.
- [ ] **Step 4: Verde, suite completa, `pnpm --filter @axs/casa-benitez build` y comparación de
  Sabrina.**
- [ ] **Step 5: Capturas** de la página entera con
  `CMS_URL=http://localhost:3101 pnpm --filter @axs/casa-benitez exec next start --port 3104` y
  `capturar.mjs --url http://localhost:3104/`, con las dos paletas, a 1440 y 390, con y sin menos
  movimiento (sin material: todo en su versión estática). La vista previa y la vista al costado
  abiertas desde el panel.
- [ ] **Step 6: Validar rompiendo:** `frame-ancestors *`, la cookie de la vista previa con `Domain`, un
  texto escrito en un componente.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(casa-benitez): sitio de demostración de una perfumería`

---

### Task 14: Producción y prueba del material de lujo

**Juicio:** producción. La hace Axs (Fabricio o quien él designe) con Higgsfield y las herramientas
de su computadora; un agente de código solo prepara el manifiesto y revisa los resultados. Si la
herramienta no está disponible o la prueba falla, se anota y el proyecto cierra igual con la versión
estática. No depende del proyecto 4: el paso 0 se puede adelantar.

**Files:** `sites/perfumerias/casa-benitez/lib/lujo/manifiesto.ts`, `lib/lujo/material.sha256`,
`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/decisiones.md` (la tabla de resultados). El
material, fuera de git.

- [ ] **Step 0 (se puede adelantar): Fotos fijas** de los 13 productos que no van al lujo, en el mismo
  estudio (D23); reemplazan las de prueba del sitio de muestra y de la demo en la carga inicial.
- [ ] **Step 1: Los frascos:** cinco frascos de vidrio con líquido de color, tapa y etiqueta impresa
  de cada casa (diseño, "Los frascos"). Fotos de partida (seis por frasco).
- [ ] **Step 2: La prueba privada con un producto real** (diseño, "La prueba antes de prometerlo"):
  etiqueta, dorso con una y con seis fotos, y anotar el resultado.
- [ ] **Step 3: Generar** entrada, giro y salida de los cinco productos de la pasarela y el giro del
  producto estrella, con el mismo estudio. Anotar intentos y créditos por producto.
- [ ] **Step 4: Editar y codificar** con los formatos, tamaños y presupuestos de la sección 12.
- [ ] **Step 5: Clips parejos:** una captura con el primer cuadro del giro de los cinco lado a lado;
  duraciones dentro de medio segundo.
- [ ] **Step 6: Manifiesto y sumas:** `armarManifiesto.mjs` sin faltas; `lujo:traer` en una copia
  limpia del repo.
- [ ] **Step 7: Mirar la demo con el material** en los dispositivos de las tareas 11 y 12, y capturas
  de la pasarela (cada producto) y del producto estrella (cinco avances).
- [ ] **Step 8: La tabla en `decisiones.md`:** qué pasó con cada una de las tres comprobaciones,
  intentos, créditos, costo por producto y recomendación sobre el precio del extra "Producto nuevo
  en una sección de lujo" (hoy "Desde $40.000"). Commit:
  `chore(casa-benitez): manifiesto del material de lujo`

---

### Task 15: Documentos y verificación de punta a punta

**Juicio:** integración. Va después de la tarea 16 del 4.

**Files:**
- Create: `docs/arquitectura/decisions/006-productos-como-coleccion.md`,
  `007-material-de-lujo-fuera-del-cms.md` (con la forma de los ADR existentes, 001 a 005)
- Modify: `docs/arquitectura/overview.md` (productos, permisos, molde, lujo, sitio de muestra, demo;
  proyecto 4b en el roadmap), `docs/anti-ia-principios.md` (productos sin tarjeta, promociones sin
  porcentaje, el escenario como material), `CLAUDE.md` (la estructura suma `sites/perfumerias/`),
  `packages/secciones/README.md` (las secciones de lujo y su registro)

- [ ] **Step 1: Documentos.** Sin em-dash. Commit: `docs: ADR de productos y de material de lujo, y
  overview`.
- [ ] **Step 2: El camino del genérico,** sobre una base de capturas, con el CMS con
  `PAYLOAD_SERVER_URL=http://localhost:3101 URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102 DOMINIO_DE_SITIOS=localhost`
  y la aplicación con `URL_DEL_PANEL=http://localhost:3101`: como Axs, crear el cliente
  `perfumeria-yolanda` y su sitio de perfumes con «Guardar borrador»; ver la vista previa en una
  pestaña y al costado, con productos de ejemplo y siluetas; como una persona del cliente con el perfil
  Titular, intentar publicar (rechazado), cargar tres productos propios con fotos y una promoción,
  borrar los de ejemplo, publicar; abrir `http://perfumeria-yolanda.localhost:3102/`; cambiar un precio
  y verlo en el sitio en menos de un minuto sin publicar. Capturas y consola sin errores nuevos (el
  #418 del panel es previo).
- [ ] **Step 3: Aislamiento a mano:** con una segunda perfumería, comprobar en el panel que ninguna ve
  los productos de la otra.
- [ ] **Step 4: Peso:** Lighthouse en modo celular sobre la demo con material y sobre el genérico con
  100 productos; anotar LCP, peso total y lo transferido por la pasarela antes de tocar "siguiente".
- [ ] **Step 5: La tanda de capturas** del muestrario completa de perfumes (14 tipos, cada variante,
  cada paleta, los cuatro contenidos, 1440 y 390), cada campo en su tope.
- [ ] **Step 6: Romper las reglas a propósito** sobre una copia del código (un `git worktree` temporal
  fuera del repo), una por una: cada regla de acceso de `productos`, la regla de relaciones, el filtro
  del endpoint (también el de la vista al costado), las de promoción, la de productos de ejemplo, el
  lujo solo de Axs, el material del sitio, el lujo en un molde genérico, la foto del local por variante,
  `debeSerEstatica`. La suite nota cada una. Anotar la tabla.
- [ ] **Step 7: Desmontar** bases, worktrees y procesos, y comprobar que el entorno quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 7 a 13 y mira la demo con material (si la tarea 14
  lo produjo) antes de fusionar; prueba la pasarela y el producto estrella en Safari y en un iPhone;
  revisa las decisiones marcadas.
- [ ] `decisiones.md` con las decisiones del plan usadas (DP1 a DP11), la tabla de la tarea 14 y lo
  que la ejecución haya cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, si las
  secciones de lujo quedan para el lanzamiento según la prueba, y los pasos para el entorno local
  (migraciones, permisos nuevos en los perfiles, la carga del sitio de muestra y de Casa Benítez con
  `-- --forzar` si corre con `NODE_ENV=production`, `lujo:traer`, el puerto 3104).
