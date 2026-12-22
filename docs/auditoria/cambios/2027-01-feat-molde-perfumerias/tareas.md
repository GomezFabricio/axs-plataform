# Tareas: Molde de perfumerías

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits con el proyecto 4 (D35). Base: `ab3346b`, con
las tareas 0, 1, 4 a 8, 11 y 12 del proyecto 4 hechas. Plan puesto al día el 2026-12-18 (D28) y corregido el 2026-12-19 con el
escaneo previo (`.superpowers/sdd/tareas-2027-01-feat-molde-perfumerias/preflight.md`, H1 a H10 y M1 a M11, D38).

**Cambio:** `2027-01-feat-molde-perfumerias`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`,
> `docs/anti-ia-principios.md`, y los expedientes `2026-12-feat-biblioteca-de-secciones` (proyecto 3:
> su `README.md`, `## Cierre`, y sus decisiones D85 a D113) y `2027-01-feat-molde-marca-personal`
> (proyecto 4: su `tareas.md` y sus decisiones D29 a D69), cuyos planes este continúa.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.
> Numeración: D1 a D50 son decisiones de este expediente. Las de otro expediente se citan con su
> carpeta o con el número del proyecto («D31 del proyecto 4»).

## Orden con el proyecto 4

**La meta:** llegar cuanto antes a un sitio de perfumería de demostración visible, armado con el molde
`perfumes` en la aplicación genérica: el sitio de muestra Perfumería Acosta (diseño, sección 7; D34) en
`http://perfumeria-acosta.localhost:3102/`. Casa Benítez, la demo a medida, depende del lujo y llega
al final.

Del proyecto 4 ya están hechas las tareas que el camino corto necesitaba (4, 5, 6, 8, 11 y 12) y además la 7. Le faltan la 9, la
9b, la 10, la 13, la 14, la 15 y la 16, que el sitio de muestra no necesita: este plan **arranca por su tarea 1**.

**Orden de ejecución, en una sola línea de commits** (D35):

1. Proyecto 4b: tareas 1, 2, 3, 4 y 8. **Hito 1:** el sitio de muestra se ve con portada,
   presentación, catálogo de 18 productos y contacto.
2. Proyecto 4b: tareas 9 y 10. **Hito 2:** el sitio de muestra con las seis secciones de D10 (portada,
   destacados, catálogo, promociones, local y contacto).
3. Proyecto 4: tareas 9, 9b, 10, 13, 14, 15 y 16, y su cierre.
4. Proyecto 4b: tareas 7, 5, 6, 11, 12, 13, 14 y 15, y el cierre.

**Cada tarea de este plan, con la tarea del 4 que tiene que estar hecha antes:**

- **Tarea 1:** después de las tareas 4, 8 y 12 del 4 (hechas). `LUGARES_INICIALES` y `NOMBRES_PARA_LOS_LUGARES` (4) y `TIPOGRAFIAS`
  (8) son `Record<ClaveMoldeGenerico>`: la clave `perfumes` no compila sin su entrada en los tres; la portada (12) es la
  obligatoria y primera del molde.
- **Tarea 2:** después de la tarea 1 del 4 (`campoPrecio`, hecha) y de la 1 de este plan, que le da `GENEROS` y
  `FAMILIAS_OLFATIVAS`.
- **Tarea 3:** después de la tarea 1 del 4 (`campoPrecio`, `PrecioSchema`, `textosDePrecios`) y antes de la 14 del 4: crea
  `Precio.tsx`, que la 14 iba a crear y ahora usa (D31).
- **Tarea 4:** después de las tareas 5 y 8 del 4 (hechas): `LISTAS_CON_MINIMO` como `{ campo, minimo }`, la foto faltante con
  `campoFotoDeCatalogo` (5 y D58 del 4) y los fixtures por molde (8).
- **Tarea 8:** después de las tareas 8, 11 y 12 del 4 (hechas): `seed/muestra.ts` con `fotoDeProducto`, el muestrario y la carpeta
  `public/muestrario/perfumes/` (8), `ImagenOSilueta` y `Silueta` (11), la portada (12). Da el hito 1.
- **Tarea 9:** después de la tarea 11 del 4; en el orden, después de la 8 de este plan.
- **Tarea 10:** después de la tarea 11 del 4; en el orden, después de la 9 de este plan. Da el hito 2.
- **Tarea 7:** después de las tareas 10 y 13 del 4: el test de contraste con los pares de D31 del 4 (10) y `enlaces` (13), con la que
  el molde llega a sus 14 tipos.
- **Tarea 5:** después de la tarea 6 del 4 (hecha); en el orden, después de la 7 de este plan, con el molde completo, y de la 9 del 4,
  así la plantilla se mira en su vista previa.
- **Tarea 6:** después de la tarea 1 del 4 (hecha). Va después de los hitos porque el sitio genérico no la necesita.
- **Tarea 11:** después de la tarea 11 del 4 y de la 6 de este plan.
- **Tarea 12:** como la 11, y después de la 11 de este plan (comparten `lujo/tipos.ts`, `estatica.ts` y `registro.ts`).
- **Tarea 13:** después de las tareas 8 y 9b del 4: la cabecera y el pie genéricos (8) y `@axs/secciones/panel` (9b).
- **Tarea 14:** no depende de ninguna del 4: es producción de Axs. Su paso 0 (fotos fijas de los productos) se puede adelantar en
  cualquier momento: la carga las toma solas (`fotoDeProducto`).
- **Tarea 15:** después de la tarea 16 del 4: sus documentos se escriben sobre los del 4 y el camino del genérico usa la vista previa
  (9) y la vista al costado (9b).

**Ramas y PR.** Todo va en la misma línea de commits, encima de `ab3346b`; lo que le queda al 4 se hace después del hito 2. Al
entregar, los PR se cortan en tramos encadenados (skill `chained-pr`): el 4 hasta su tarea 12, este plan hasta el hito 2, el resto del
4 y el resto de este plan. Subir y abrir PR lo decide Fabricio (D35).

**Tiempo hasta el sitio de muestra visible** (de 1 a 1,5 horas por tarea, con su revisión): hito 1, 5 tareas, de 5 a 7,5 horas;
hito 2, 7 tareas, de 7 a 10,5 horas. Lo realista está cerca del techo: la 2 (la colección con sus permisos y tres migraciones) y la 4
(contrato, bloques y endpoint, de riesgo alto) valen cerca de dos cada una. Hito 1 en unas 8 horas, hito 2 en unas 11. Las capturas
que Fabricio aprueba no frenan el avance.

## Fases

- **Fase 1, tareas 1 a 4 y 6: productos y molde en el CMS.** Al terminar la 4, el CMS guarda productos
  con promociones y arma las secciones de perfumes en el contrato; la 6 acepta secciones de lujo solo
  en moldes a medida.
- **Fase 2, tareas 5 y 7 a 10: el diseño del molde y el sitio de muestra.** Las cuatro secciones nuevas
  en la aplicación genérica y su muestrario, el sitio de muestra (hitos 1 y 2), las paletas y la
  plantilla.
- **Fase 3, tareas 11 a 15: el lujo y la demo.** Las dos secciones de lujo, el sitio de Casa Benítez,
  la producción y la prueba del material, documentos y verificación.

Son 15 tareas, ninguna hecha. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**. La tarea 14 es además
**producción**: la hace Axs con la herramienta de IA, no un agente de código. Ningún par de tareas tuvo que juntarse: cada una
compila y termina en verde sola con lo que lista (los mapas exhaustivos van con el tipo que los exige, DP3).

## Lo que este plan supone del código (comprobado en `ab3346b`)

Si al ejecutar una tarea un nombre ya no coincide, se usa el nuevo y se anota en `decisiones.md`; si una pieza falta, la tarea se
detiene y lo informa.

- `packages/cms-client`: en `src/catalogo/claves.ts`, `TIPOS_DE_CATALOGO` (13), `TIPOS_DE_SECCION` (catálogo y exclusivas de
  Sabrina), `VARIANTES`, `FAMILIAS`, `Familia`, `CLAVES_DE_PALETA` (ya trae `lapacho`, `banado`, `laguna`, `noche`), `CLAVES_DE_MOLDE`,
  `CLAVES_DE_MOLDE_GENERICO`, `ICONOS` (kebab; `storefront` y `arrow-right` están), `REDES`, `ETIQUETAS_DE_TIPO`, `ETIQUETAS_DE_PALETA`;
  en `catalogo/reservados.ts`, `SLUGS_RESERVADOS` y `esSlugDeSubdominio` (por `@axs/cms-client/claves`); en `catalogo/moldes.ts`,
  `Molde` (con `plan`), `armarMolde`, `esTipoExclusivo`, `esMoldeGenerico`, `MOLDES` (`Record<ClaveMolde, Molde>`); en
  `catalogo/esquemas.ts`, `PrecioSchema` (`{ monto, desde }`), `AccionSchema`, `BotonSchema`, `IconoSchema`; en `src/esquemas.ts`,
  `MedioSchema` y `MedioOSiluetaSchema`; las secciones, `SeccionSchema` y `AjustesSchema` en `src/contrato.ts`; el tipo `Precio` en
  `src/tipos.ts`; `catalogo/plantillas.ts` (`PLANTILLAS` parcial, `aplicarPlantilla`, `rutasAReemplazar`,
  `textosQueSiguenDeEjemplo`) y `catalogo/reemplazar.ts` (`reemplazar`); los fixtures `contenidoDeSabrina` y
  `fixtures/marcaPersonal.ts` (`contenidoDeRocio`, `seccionesDeMuestra`, `seccionesMinimas`, `seccionesMaximas`,
  `seccionesSinFotos`, el tipo `SeccionesDelMolde`, que recorre todo `TipoDeCatalogo`), reexportados por `fixtures/index.ts`.
- `packages/secciones`: `TOKENS_DEL_CATALOGO`, `BaseDelCatalogo`, `armarPaletaDelCatalogo` (lanza si falta un token base),
  `PALETAS` parcial («ningún molde lista una paleta hasta que tiene valores»; un test lo exige), `PALETAS_DE_SABRINA`,
  `variablesDePaleta`, `BASE_LAPACHO`; en `basicos/`, `BotonDeAccion` (`principal` sobre `--acento-texto` con
  `--texto-sobre-acento`), `Bandera`, `Icono`, `Reveal` (con `desplazamiento`, `escala`, `duracion` y `opacidadInicial`),
  `AvisosDeVistaPrevia`, `useSeMueve`, `CabeceraGenerica`, `PieGenerico`, `BotonFlotante`, `Silueta` (`FormaDeFoto`:
  `retrato`, `vertical`, `cuadrada`, `paisaje`, `panoramica`; `MotivoDeSilueta`: `persona`, `foto`, `video`; `TonoDeSilueta`) e
  `ImagenOSilueta` (`medio`, `forma`, `motivo`, `prioridad`, `carga`, `recorte`, `tono`; sin pedirlo, el `<img>` sale con `src`,
  `alt` y su ancho, D67 del 4); `enlaceDeAccion` y `atributosDeAccion` en `src/enlaces.ts`, por `@axs/secciones/acciones`;
  `REGISTRO_DE_CATALOGO`, `combinarRegistros`, `Renderizador`. Las entradas del paquete son `.`, `./paletas`, `./acciones`,
  `./basicos`, `./vista-previa`, `./json-para-un-script` y las dos de tests, y `tests/clienteLiviano.test.ts` exige clasificar toda
  entrada nueva. La portada no usa `Reveal` en el texto (D69 del 4). **No existe `--sobre-acento`.**
- `apps/cms`: el motor de permisos (`regla`, `reglaDeCampo`, `ocultarSinPermiso`, `exigir`; `PermisoDenegado`; `ACTOR_DE_SISTEMA`; un
  módulo por archivo en `permisos/modulos/`, como `PERMISOS_FOTOS`; `CATALOGO` en `permisos/catalogo.ts`); `panel/tablaDePermisos.ts`
  (`MODULOS`, la tabla del editor de perfiles); `scripts/adoptarPermisos.ts` (los perfiles que crea); `panel/menu.ts`
  (`RUTAS_ASOCIADAS`); los archivos por cliente en `collections/archivosDeClienta.ts` (`asignarClientaDelArchivo`,
  `campoClientaDelArchivo`, `rechazarClientaFueraDelAlcance`, `impedirBorrarArchivoEnUso`, que hoy solo recorre `sitios` con
  `sitioUsaArchivo` de `secciones/archivosEnUso.ts`); `archivosDeLaClientaDelSitio` (`secciones/reglas/hooks.ts`); en
  `secciones/bloques/comunes.ts`, `campoPrecio`, `campoImagen(nombre, obligatorio)` y `campoFotoDeCatalogo` (obligatoria con un
  `validate` que salta las secciones ocultas y la marca `custom.soloSiLaSeccionSeVe`, D58 del 4); `BLOQUE_POR_TIPO` y `MAPEADORES`
  (`Record<TipoDeSeccion>`, `secciones/bloques/index.ts`); `ICONOS_DE_TIPO` (`Record<TipoDeSeccion>`, `panel/editorDelSitio.ts`);
  `ETIQUETAS_DE_MOLDE` (`Record<ClaveMolde>`, `collections/Sitios.ts`); en `globals/Parametros.ts`, `LUGARES_INICIALES`,
  `NOMBRES_PARA_LOS_LUGARES` (los dos `Record<ClaveMoldeGenerico>`), el grupo `lugaresPorMolde` y `lugaresDeMolde`;
  `secciones/ajustes.ts` (`textosDePrecios` con la condición `soloSiElMoldeOfrecePropuestas`); `secciones/reglas/publicacion.ts`
  (`LISTAS_CON_MINIMO` como `{ campo, minimo }`, `reglaDeLaFotoFaltante`, `reglaDelTextoDeEjemplo`); `secciones/reglas/contexto.ts`
  (`ContextoDePublicacion`, `armarContextoDePublicacion`); `secciones/plantilla.ts` (`llenarConLaPlantilla`, asíncrona);
  `secciones/formaDePayload.ts` (`enFormaDePayload`, que sube todo objeto con `url` y `textoAlternativo` y deja el resto tal cual,
  D64 del 4); en `secciones/contrato/`, `armarContenidoDeSitio` (síncrona), `ContextoDeArmado` (`ahora`, `vistaPrevia`, `clientaId`),
  `aMedioOSilueta`, `aPrecio` (la llama `bloques/propuestas.ts`), `urlDelSitioDeLaClienta`, y `banderaVigente` con `finDelDia`
  privada (`contrato/bandera.ts`); `REEMPLAZOS` de `vistaPrevia/leerBorrador.ts`; en `seed/muestra.ts`, `cargarSitiosDeMuestra`,
  `fotoDeProducto(slug, respaldo)` (toma `/muestrario/perfumes/<slug>.webp` si existe y si el slug es una etiqueta de subdominio; si
  no, el respaldo, sin avisar) y las ayudas de `seed/contenidoDeSabrina.ts` (`subirArchivosA`, `asegurarMedio`, que busca un medio
  por nombre de archivo); el arnés `CasoDePermiso` de `tests/integracion/permisos-por-clave.test.ts`; las fábricas y los moldes de
  prueba (`conElTipoFueraDelMolde`, `conLosTiposEnElMolde`) en `tests/soporte/`.
- Los tests de migraciones del 4: `tests/integracion/mudanza-de-contenido.test.ts` (revierte `_sitios` con la lista
  `MIGRACIONES_DE_MARCA_PERSONAL` y la vuelve a aplicar) y `tests/integracion/migracion-marca-personal.test.ts` (revierte
  `_marca_personal_valores`, que rearma `enum_icono`, `enum_accion_destino`, `enum_sitios_molde` y `enum_sitios_paleta` con los valores
  de antes, y compara el esquema; `TABLAS_DE_LOS_BLOQUES` excluye las seis tablas de bloques de marca personal). Los del proyecto 3 para
  el enumerado de permisos: `migracion-del-panel.test.ts` y `migracion-sitio-publicar.test.ts`. El patrón de `down()` de D55 del 4:
  `comprobarQueNingunaFilaUsaLosValoresNuevos` con su `COLUMNAS_CON_VALORES_NUEVOS` antes de tocar nada, sin borrar filas, y un
  test que compara la lista con las columnas de la base.
- `sites/genericos`: `lib/tipografias.ts` (`TIPOGRAFIAS`), `lib/muestrario.ts` (fijo a `MOLDES.marcaPersonal` y a los fixtures de
  Rocío), `app/(muestrario)/muestrario/layout.tsx` (pone `TIPOGRAFIAS.marcaPersonal`; un layout no recibe los parámetros de la
  consulta, D64 del 4), `lib/registro.ts` (`REGISTRO_GENERICO = REGISTRO_DE_CATALOGO`), la carpeta vacía
  `public/muestrario/perfumes/` (fuera del `matcher` del proxy), y los tests `muestrario.test.tsx` y `sitio.test.tsx` (simulan
  `next/font/google` con solo `Newsreader` y `Schibsted_Grotesk`) e `iconos.test.ts` (`ICONOS_FIJOS`).
- Payload 3.93.0 trae `orderable` en la configuración de una colección. En `@phosphor-icons/web` 2.1.2 existen `drop`, `storefront`,
  `map-pin`, `arrow-left`, `arrow-right`, `squares-four`, `medal`, `seal-percent`, `film-strip` y `star-four`.
- **Nace en el proyecto 4 después de los hitos:** `@axs/secciones/panel` (9b), el test de contraste de los pares de D31 (10),
  `enlaces` en los moldes (13).

## Restricciones globales

Valen las del plan del proyecto 3 y las del proyecto 4 («Restricciones globales» de su `tareas.md`), con
estos cambios:

- **Ninguna dependencia nueva**, tampoco para video o canvas: `<video>`, `<canvas>` y
  `requestAnimationFrame` son del navegador. El sitio de la demo usa las mismas versiones exactas
  que el de Sabrina. `ffmpeg` y `cwebp` son herramientas de la computadora de Axs para producir el
  material (tarea 14), no dependencias del repo, y ningún test ni build las pide. Un importador nuevo en
  `pnpm-lock.yaml` se suma a mano si `pnpm install --offline` no resuelve sin red, como D64 del 4, y
  después `pnpm install --frozen-lockfile --offline` pasa (D50).
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 el sitio de Sabrina de la
  rama, 3103 el de su punto de partida y **3104 Casa Benítez** (D36). Nunca 3001, 3002, 4001, 4002, 4010, 4101 ni 4102, tampoco por
  omisión: todo `next start` lleva `CMS_URL=http://localhost:3101` en la misma línea.
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms`, `axs_cms_baseline`, `axs_vista_previa` ni `axs_verif_vista_mp`.
  Las variables de entorno van en la línea del comando; no se lee ningún `.env`. La carga inicial con `NODE_ENV=production` lleva
  `-- --forzar`: `NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar` (D112 del proyecto 3).
- **Migraciones** (D39): un valor nuevo de un tipo enumerado (molde, paletas, destinos de una acción, permisos) se agrega en una
  migración y se usa en otra. Toda migración que agrega valores escribe su `down()` con el patrón de D55 del 4 (no borra filas). Toda
  tarea con migración nombra los tests de migraciones que toca y los deja en verde: suma sus migraciones a la lista que revierten y
  vuelven a aplicar `mudanza-de-contenido.test.ts` (`MIGRACIONES_DE_MARCA_PERSONAL` pasa a llegar hasta la última de este plan que toca
  `sitios` o sus tipos) y `migracion-marca-personal.test.ts`, en orden inverso antes y en orden directo después, y amplía
  `TABLAS_DE_LOS_BLOQUES` con sus bloques. Toda migración generada se revisa con `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados
  y se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`.
- **El material de lujo no se commitea:** `sites/perfumerias/casa-benitez/public/lujo/` va en
  `.gitignore`. Se commitean el manifiesto y las sumas.
- **Aislamiento:** toda regla de acceso de `productos` pasa `campoClienta`, y un test falla si se
  olvida. Toda búsqueda de productos para un sitio filtra por el cliente del sitio leído de la base,
  nunca solo por un id que venga en un bloque ni por lo que mande el navegador.
- **El lujo nunca llega a un molde genérico** (CLAUDE.md, `docs/anti-ia-principios.md` sección 5): las secciones de lujo salen por
  su propia entrada, `@axs/secciones/lujo`, fuera de `src/index.ts` y de `REGISTRO_DE_CATALOGO`, y un test de `sites/genericos` falla
  si algo de la aplicación la importa (D46).
- **Los botones llenos** de las secciones nuevas son `BotonDeAccion` `principal` (`--acento-texto` con
  `--texto-sobre-acento`); ninguno va sobre `--acento` con un texto claro (D29).
- **Lo que busca el visitante se ve sin JavaScript:** los productos, sus precios y la portada no entran con `Reveal` desde opacidad 0
  (D69 del 4); `Reveal` va solo en los títulos o con `opacidadInicial` mayor que 0 (D47).
- **Tareas de diseño:** siguen `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`, y
  terminan con capturas del muestrario o de la demo con `capturar.mjs` (el procedimiento «Cómo se
  capturan los sitios genéricos» del plan del proyecto 4, con `molde=perfumes`), que Fabricio aprueba
  antes de fusionar, en `.superpowers/sdd/capturas/perfumerias/<tarea>/`.
- **Sabrina no cambia:** toda tarea que toque `packages/secciones`, `packages/cms-client` o el sitio de
  Sabrina corre al final la comparación del proyecto 3 tal como la describe el plan del proyecto 4:
  `compararCapturas.mjs --veredicto` contra `e0a53ed`, a 1440 y a 390, tiene que dar «Pasa» (D80 y D82
  del proyecto 3).
- **Textos:** en lo visible se dice «cliente» y el perfil de la persona dueña es «Titular»; los tests
  nombran la conducta y los nombres de perfil solo aparecen en `tests/soporte/fabricas.ts`. Ningún componente escribe un texto, ni
  un `aria-label`: los de los controles vienen de los `textos` de la sección (D50).
- **Despliegue:** el CMS sale antes que los sitios, porque el contrato pasa a pedir `textosDePrecios.promocionHasta` (D50).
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
   se ve el D a las 23:59 de Argentina, no el D+1 a las 00:00; y el cartel dice el día D con la fecha guardada desde el panel o desde
   la API. Tarea 3.
4. **Productos de ejemplo:** un sitio publicado por el actor de sistema saltando la regla igual no
   los entrega en lo público. Tarea 5.
5. **Lujo:** una persona del cliente con el perfil Titular oculta y mueve la pasarela (200), no cambia
   sus diapositivas (sin cambio) ni la quita (403); un sitio genérico no la suma (regla 1) ni la puede importar. Tareas 6 y 11.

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
  arma con `crearRegistroDeLujo(manifiesto)` (`lujo/registro.ts`) y todo sale por `@axs/secciones/lujo` (`src/lujo/index.ts`, D46).
- **DP8. Productos en la base:** colección `productos`, ordenable (`orderable: true`), con `typescript.interface: "Producto"` (el
  contrato también exporta un `Producto`: se importan con alias, D48) y `dbName` corto donde la tabla de presentaciones pase de 63
  caracteres.
- **DP9. Productos en el armado** (D33): `productosDelSitio(req, sitio, opciones)` en
  `apps/cms/src/secciones/productosDelSitio.ts`. La llaman, antes de armar, el endpoint de lo publicado
  (`contrato/contenidoPublicado.ts`), la vista previa (`vistaPrevia/leerBorrador.ts`) y la vista al
  costado (`vistaPrevia/enVivo.ts`), con el sitio leído de la base; el resultado viaja en
  `ContextoDeArmado.productos`, opcional y vacío por omisión, y los mapeadores siguen síncronos.
- **DP10. Fixtures de perfumes** en `packages/cms-client/src/fixtures/perfumes.ts`, con sufijo para no chocar en el barril
  (`seccionesDeMuestraDePerfumes`, `seccionesMinimasDePerfumes`, `seccionesMaximasDePerfumes`, `seccionesSinFotosDePerfumes`),
  `PRODUCTOS_DE_DEMOSTRACION` (los 18 de la sección 11 del diseño, cada uno con su `slug`) y `contenidoDeAcosta`. El tipo
  `SeccionesDelMolde` pasa a `SeccionesDe<T extends TipoDeCatalogo>`: marca personal sigue con sus 13 y los de perfumes crecen tarea a
  tarea (4: los cuatro nuevos; 8: los nueve que ya tienen componente; 7: `enlaces`), así cada tarea compila (D43).
- **DP11. Textos de los precios** (D32): `TIPOS_CON_PRECIO` en `apps/cms/src/secciones/ajustes.ts` reemplaza a
  `soloSiElMoldeOfrecePropuestas` y decide cuándo se ven y se piden `textosDePrecios` (`propuestas` en la tarea 3; los tres de
  productos en la 4; los dos de lujo en la 6).
- **DP12. Fechas de promoción** (D41): el contrato lleva `promocionHasta` como día de calendario `AAAA-MM-DD` (la fecha UTC del valor
  guardado, la misma que lee `finDelDia`), y `Precio` la escribe con `Intl.DateTimeFormat("es-AR", { timeZone: "UTC" })`.

### Mensajes

Los de la sección 10 del diseño, exactos. Además:

| Caso | `path` | Mensaje |
|---|---|---|
| Producto fuera del molde (lista de destacados con un id que no existe) | ruta del campo | `Ese producto no existe.` |
| Parámetro de máximo | `maximoDeProductos` | `El máximo de productos va de 1 a 2000.` |
| Parámetro de lugares | `lugaresPorMolde.perfumes` | `Un sitio de este molde necesita entre <min> y <max> lugares.` (el del proyecto 4) |
| Revertir con valores en uso | n/a (`Error` en `down()`) | el de D55 del 4, con el nombre de la tanda de este plan |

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
  `apps/cms/src/globals/Parametros.ts` (`LUGARES_INICIALES.perfumes = 6`, `NOMBRES_PARA_LOS_LUGARES.perfumes = "perfumería"` y su
  campo en `lugaresPorMolde`)
- Modify: `sites/genericos/lib/tipografias.ts` (`TIPOGRAFIAS.perfumes`: `Bodoni_Moda` y `Jost` con `next/font/google`,
  `--fuente-titulos` y `--fuente-texto`), y los dos tests que simulan `next/font/google`, `sites/genericos/tests/muestrario.test.tsx`
  y `sitio.test.tsx`, con las cuatro fuentes (sin eso vitest lanza «no export defined on the mock» y las dos suites caen)
- Create: migraciones `<fecha>_perfumes_valores` (los valores nuevos de `enum_sitios_molde` y `enum_sitios_paleta`; su `down()` con
  el patrón de D55 del 4: `COLUMNAS_CON_VALORES_NUEVOS` con el molde y la paleta de `sitios` y de `_sitios_v`) y
  `<fecha>_perfumes_lugares` (la columna del parámetro)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify (tests de migraciones, H2): `apps/cms/tests/integracion/mudanza-de-contenido.test.ts` y
  `migracion-marca-personal.test.ts` (revierten primero `_perfumes_valores` y la vuelven a aplicar al final); un test de que
  `COLUMNAS_CON_VALORES_NUEVOS` de la tanda coincide con las columnas de la base, como el de D55 del 4
- Modify: `packages/cms-client/tests/catalogo.test.ts`, `apps/cms/tests/integracion/lugares.test.ts` (los topes de perfumes) y
  los tests que nombran «Sobre mí» (cada uno en el informe)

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

- [x] **Step 1: Confirmar los nombres** de «Lo que este plan supone del código».
- [x] **Step 2: Tests, en rojo:** `el molde de perfumes nace con nueve tipos, azahar, portada primera
  y mínimo 3`, `el molde de perfumes es genérico`, `cada género y familia tiene etiqueta sin em-dash`,
  `la etiqueta de sobreMi es Presentación`, `el parámetro de perfumes nace en 6 y sus topes salen del
  molde`, `revertir la tanda de perfumes con un sitio de molde perfumes se niega sin cambiar nada` (D55 del 4). `cada paleta de cada
  molde tiene los tokens del catálogo` cubre `azahar` sin cambios; los pares de D29 los cubre el test de la tarea 10 del 4 cuando
  llegue.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Migraciones contra una base `axs_verif_*`: aplicar, revertir, aplicar.
- [x] **Step 5: Verde, suite completa y `pnpm --filter @axs/genericos build`.** Run: `pnpm test`. El build baja las fuentes de
  Google: sin red no corre; en ese caso se anota y alcanza con `pnpm typecheck`. Las fuentes de los dos moldes quedan declaradas
  juntas en `tipografias.ts` y todo sitio genérico precarga las cuatro: se anota para medir el LCP en la tarea 15, no se resuelve acá.
- [x] **Step 6: Validar rompiendo:** quitar `perfumes` de `CLAVES_DE_MOLDE_GENERICO` (falla el plan del
  molde); una familia sin etiqueta; el tope del parámetro escrito como número; el `down()` sin la comprobación de valores en uso.
- [x] **Step 7: Comparación de Sabrina:** «Pasa».
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(perfumes): molde de perfumes con sus lugares, su tipografía y la paleta Azahar`

Hecha el 2026-12-19 (D51): suite 182 archivos y 2986 tests en verde, el build de la aplicación genérica bajó las fuentes y pasó,
las dos migraciones aplicadas, revertidas y aplicadas en un lote propio, y la comparación de Sabrina dio «Pasa» a 1440 y a 390.

---

### Task 2: La colección `productos`

**Juicio:** integración, de riesgo alto (aislamiento).

**Files:**
- Create: `apps/cms/src/collections/Productos.ts`, `apps/cms/src/permisos/modulos/productos.ts`
- Modify: `apps/cms/src/permisos/catalogo.ts` (el módulo en `CATALOGO`), `apps/cms/payload.config.ts`,
  `apps/cms/src/collections/archivosDeClienta.ts` (`impedirBorrarArchivoEnUso` suma una consulta a `productos`, D48),
  `apps/cms/src/globals/Parametros.ts` (`maximoDeProductos`), `apps/cms/src/panel/menu.ts` (el ítem en el espacio del cliente, junto
  a «Sitio», y su entrada en `RUTAS_ASOCIADAS`), `apps/cms/src/panel/tablaDePermisos.ts` (la fila «Productos» en `MODULOS`: sin ella
  los dos permisos no aparecen en el editor de perfiles), `apps/cms/src/scripts/adoptarPermisos.ts` (el perfil que hoy recibe
  `sitio.editar` recibe también `productos.ver` y `productos.editar`, como la migración)
- Create: tres migraciones (H1): `<fecha>_productos_permisos_valores` (solo el `ADD VALUE` del enumerado de permisos; su `down()`
  como el de `20261217_060606_permiso_sitio_publicar`), `<fecha>_productos_permisos_datos` (el alta en todo perfil con
  `sitio.editar`, como `20261217_060621_datos_sitio_publicar`) y `<fecha>_productos` (las tablas, con los enumerados propios de género
  y familia, y el campo `maximoDeProductos` de `parametros`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `apps/cms/tests/soporte/fabricas.ts` (`crearProducto`)
- Modify (tests de migraciones, H1 y H2): `apps/cms/tests/integracion/migracion-del-panel.test.ts` y
  `migracion-sitio-publicar.test.ts` (suman `productos.*` a lo que reconstruyen las migraciones posteriores del enumerado de
  permisos: el `down()` de `permiso_sitio_publicar` arma el tipo con una lista fija y fallaría con filas de `productos.*`);
  `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts` se corren y, si la tabla nueva los toca, se ajustan como en la
  tarea 1
- Modify (tests que cuentan o clasifican, H3): `apps/cms/tests/unitarios/permisos/catalogo.test.ts` y `motor.test.ts` (los conteos
  27 y 18 pasan a derivarse de `CATALOGO`, como ya hace `motor.test.ts` en otro test), `apps/cms/tests/integracion/reglas-de-aislamiento.test.ts`
  (`productos` en `CON_DATOS_DE_CLIENTA`), `menu-del-panel.test.ts`, el arnés de `permisos-por-clave.test.ts` (un `CasoDePermiso` por
  permiso nuevo)
- Create: `apps/cms/tests/integracion/productos.test.ts`

**Interfaces:**
- Produces: `PERMISOS_PRODUCTOS` (`productos.ver`, `productos.editar` con `requiere: ["productos.ver",
  "fotos.ver"]`, nivel `clienta`, no reservados), con la forma de `PERMISOS_FOTOS`.
- Produces: `Productos` con los campos de la sección 3 del diseño (`presentaciones[].precio` con
  `campoPrecio`), `orderable: true` y `typescript.interface: "Producto"` (DP8), `admin.baseFilter` con `filtroDelEspacio("clienta")`,
  `disableBulkEdit` y `disableBulkDelete` en `true` (lo exige `reglas-de-aislamiento.test.ts` para toda colección con datos de un
  cliente), y acceso:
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
  nadie: lo escriben la carga (con `overrideAccess`) y los hooks de la tarea 5.
- La guardia de archivos en uso: además de `sitioUsaArchivo` sobre los sitios, `payload.count({ collection: "productos", where: {
  imagen: { equals: id } } })`; si cuenta alguno, el borrado se rechaza con el mensaje de hoy.
- Produces, en `fabricas.ts`: `crearProducto(clienta: Clienta, datos?: Partial<Producto>): Promise<Producto>`.

**Confirmar en el código:** cómo se borran hoy las fotos al borrar un cliente, para seguir el mismo
criterio con sus productos.

- [x] **Step 1: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - Foco 1, entero, por REST y por API local.
  - `nadie sin sesión lee productos por la API de Payload` (403).
  - `un producto no usa una foto de otro cliente`.
  - `un producto activo sin foto no se guarda`, `inactivo sí`, `de ejemplo sí`.
  - `una persona del cliente no marca un producto como de ejemplo`.
  - `al llegar al máximo no se crea otro` (con el parámetro en 2 para el test).
  - `una foto de un producto no se borra` (la guardia).
  - `los productos se ordenan como en el panel`.
  - `el editor de perfiles muestra la fila Productos con sus dos permisos` (`tablaDePermisos`).
  - `la colección de productos filtra por el espacio y no tiene edición ni borrado en masa`.
  - En el arnés: el par de cada permiso nuevo; `la migración suma productos.ver y productos.editar a
    todo perfil con sitio.editar`; `adoptar permisos le da productos.* al perfil que edita el sitio`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migraciones contra una base `axs_verif_productos`; aplicar, revertir,
  aplicar; nombres de hasta 63 caracteres.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** quitar `campoClienta` de cada regla (una por vez), aceptar una
  foto ajena, dejar que una persona del cliente marque `deEjemplo`, la guardia sin la consulta a `productos`, la
  migración de datos sin sumar los permisos, la fila «Productos» fuera de `MODULOS`, `baseFilter` quitado.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): colección de productos por cliente con sus permisos`

---

### Task 3: El precio promocional y el componente `Precio`

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/comunes.ts` (`campoPrecio` suma `promocional` y
  `promocionHasta`), `apps/cms/src/secciones/reglas/cadaGuardado.ts` (las dos reglas de promoción),
  `apps/cms/src/collections/Productos.ts` (las mismas reglas en sus presentaciones)
- Modify: `apps/cms/src/secciones/contrato/bandera.ts` (exporta `finDelDia`), `contrato/comunes.ts`
  (`aPrecio` con la vigencia y la fecha como `AAAA-MM-DD`, DP12; recibe `ahora`), `apps/cms/src/secciones/bloques/propuestas.ts` (su
  llamada a `aPrecio`), `contrato/armarContenido.ts` (`textosDePrecios.promocionHasta`), `apps/cms/src/secciones/ajustes.ts`
  (`textosDePrecios.promocionHasta` y `TIPOS_CON_PRECIO` en lugar de `soloSiElMoldeOfrecePropuestas`, DP11),
  `vistaPrevia/leerBorrador.ts` (`REEMPLAZOS.textosDePrecios` suma `promocionHasta: ""`), `vistaPrevia/avisos.ts` (si la condición de
  los textos se comparte)
- Modify: `packages/cms-client/src/catalogo/esquemas.ts` (`PrecioSchema`), `src/contrato.ts`
  (`AjustesSchema.textosDePrecios`), `src/fixtures/contenidoDeSabrina.ts` y `fixtures/marcaPersonal.ts` (los textos de precios con
  `promocionHasta`, y cada `precio` de las propuestas con `promocional: null` y `promocionHasta: null`)
- Create: `apps/cms/src/secciones/contrato/promocion.ts` (`promocionVigente`)
- Create: `packages/secciones/src/basicos/Precio.tsx` (D31); Modify: `basicos/index.ts`
- Create: migración `<fecha>_precio_promocional` (columnas en todas las tablas que tienen precio: las de las propuestas, sus
  versiones y `productos_presentaciones`; y `textos_de_precios_promocion_hasta` en `sitios` y `_sitios_v`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify (tests de migraciones, H2): `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts` (la migración nueva agrega
  columnas a tablas que crea `_marca_personal_bloques`: entra a la lista que se revierte primero y se vuelve a aplicar al final)
- Create: `apps/cms/tests/unitarios/secciones/promocion.test.ts`,
  `apps/cms/tests/integracion/precio-promocional.test.ts`, `packages/secciones/tests/precio.test.tsx`

**Interfaces:**
- `campoPrecio` suma `promocional` (entero positivo opcional) y `promocionHasta` (fecha de solo día).
- Produces: `promocionVigente(precio: { promocional: number | null; promocionHasta: string | null }, ahora: Date): boolean`,
  con `finDelDia` de la bandera.
- `PrecioSchema` suma `promocional: number | null` (solo si vigente) y `promocionHasta: string | null` (`AAAA-MM-DD`, DP12);
  `textosDePrecios` suma `promocionHasta` («Hasta el {fecha}»).
- `TIPOS_CON_PRECIO = ["propuestas"]` por ahora (DP11): `textosDePrecios` se ve y se pide con
  `admin.condition` si el molde del sitio ofrece alguno; Sabrina, no (D32).
- Produces (D31): `Precio(props: { precio: Precio | null; textos: Ajustes["textosDePrecios"] }): ReactNode` (el tipo se importa con
  alias, porque comparte nombre con el componente): pesos sin decimales (`Intl.NumberFormat("es-AR")`), «Desde» y «A consultar» del
  sitio, y con promoción el precio anterior tachado en `--texto-tenue`, el de promoción en `--acento-texto` y la fecha debajo con
  `Intl.DateTimeFormat("es-AR", { timeZone: "UTC" })` (DP12). La tarea 14 del 4 lo usa para las propuestas en lugar de crearlo.

- [ ] **Step 1: Tests, en rojo:** Foco 3 (tres horas: 23:59 del día D, 00:00 del D+1 y sin fecha);
  `la fecha guardada desde el panel (12:00 UTC) y desde la API (00:00 UTC) se lee el mismo día`; `la promoción tiene que ser menor
  que el precio` y `necesita un precio`, en un producto (al guardar: la colección no tiene versiones) y en una propuesta (en
  borrador); `el contrato no trae una promoción vencida`; `los textos de precios se piden en un molde que ofrece propuestas y no en
  uno de Sabrina`; en el paquete, los que traía la tarea 14 del 4: `el precio se escribe en pesos sin decimales` y `sin monto dice el
  texto de a consultar del sitio`, y `Precio tacha el anterior, pone la fecha debajo y no pone porcentajes`. El molde de marca
  personal suma `propuestas` recién en la tarea 14 del 4: los tests que guardan una propuesta usan `conLosTiposEnElMolde`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración contra una base `axs_verif_*`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»).
- [ ] **Step 5: Validar rompiendo:** vencer en UTC; mandar la promoción vencida en el contrato; formatear la fecha con la zona de
  Buenos Aires (falla el test de las dos formas guardadas); «A consultar» escrito en el componente (falla el test de textos escritos).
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
- Create: `packages/cms-client/src/fixtures/perfumes.ts` (DP10: los cuatro contenidos de los tipos de la tarea, con sufijo, y
  `PRODUCTOS_DE_DEMOSTRACION` con su `slug`); Modify: `fixtures/marcaPersonal.ts` (`SeccionesDe<T>`), `fixtures/index.ts`
- Create: `apps/cms/src/secciones/bloques/catalogo.ts`, `destacados.ts`, `promociones.ts`, `local.ts`;
  Modify: `bloques/index.ts` (`BLOQUES`, `BLOQUE_POR_TIPO`, `MAPEADORES`)
- Modify: `apps/cms/src/secciones/bloques/comunes.ts` (la marca `custom.soloEnLaVariante` para la foto del local, D44)
- Modify: `apps/cms/src/panel/editorDelSitio.ts` (`ICONOS_DE_TIPO`: `catalogo: "squares-four"`,
  `destacados: "medal"`, `promociones: "seal-percent"`, `local: "map-pin"`: ninguno repite el de otra sección del mismo molde, D48)
- Create: `apps/cms/src/secciones/productosDelSitio.ts` (DP9)
- Modify: `apps/cms/src/secciones/contrato/comunes.ts` (`ContextoDeArmado.productos`, opcional),
  `contrato/contenidoPublicado.ts`, `vistaPrevia/leerBorrador.ts`, `vistaPrevia/enVivo.ts` (buscan los
  productos antes de armar, DP9)
- Modify: las reglas: `reglas/hooks.ts` (`productosDeLaClientaDelSitio` junto a `archivosDeLaClientaDelSitio`),
  `reglas/publicacion.ts` (catálogo con productos; `LISTAS_CON_MINIMO` suma `destacados: { campo: "productos", minimo: 1 }` y
  `local: { campo: "horarios", minimo: 1 }`; `reglaDeLaFotoFaltante` sigue la marca `soloEnLaVariante`, D44),
  `reglas/contexto.ts` (`ContextoDePublicacion` suma `productosActivos`, opcional), `secciones/ajustes.ts` (`TIPOS_CON_PRECIO` suma
  `catalogo`, `destacados` y `promociones`)
- Create: migraciones `<fecha>_perfumes_secciones_valores` (los destinos nuevos de `enum_accion_destino`; su `down()` con el patrón de
  D55 del 4) y `<fecha>_perfumes_secciones_bloques` (las tablas de los bloques)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify (tests de migraciones, H2): `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts` (las dos migraciones a la
  lista; `TABLAS_DE_LOS_BLOQUES` suma `catalogo|destacados|promociones|local`: sin eso el `DROP TYPE` del `down()` del 4 choca con
  las columnas `accion_destino` nuevas y la comparación del esquema ve las tablas nuevas)
- Modify (otros tests): `packages/cms-client/tests/catalogo.test.ts` (la lista literal de `TIPOS_DE_CATALOGO` pasa a 17),
  `tests/contrato.test.ts`, `apps/cms/tests/unitarios/secciones/topes-de-los-fixtures.test.ts` (recorre también los fixtures de
  perfumes), `bloques.test.ts`, `reglasDePublicacion.test.ts` (`listasDe` reconoce una relación `hasMany` como lista, D44),
  `armarContenido.test.ts`, `avisos.test.ts` y `textoDeEjemplo.test.ts` (solo si sus literales piden los campos nuevos: son
  opcionales), `tests/unitarios/panel/editor-del-sitio.test.ts` si cuenta los íconos, `tests/integracion/endpoint-contenido.test.ts`,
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
  `productos` armados (promociones: los que tienen alguna presentación con promoción vigente, hasta 8; el contrato acepta una lista
  vacía). Cada foto con `aMedioOSilueta`. Los `textos` del catálogo y de los destacados suman `cerrar` (el de la ficha, D50).
- La foto del local: `campoImagen("imagen", false)` con `custom: { soloEnLaVariante: "fotoYDatos" }`; la regla de foto faltante la
  pide solo en esa variante y solo si la sección se ve, con el mensaje de hoy (`Falta la foto en «Local».`), y el aviso de la vista
  previa no la repite (D57 del 4).
- La regla de relaciones: todo producto que nombra un bloque es del cliente del sitio, en cada
  guardado (borradores incluidos).
- `MOLDE_PERFUMES` no lista todavía los tipos nuevos (no tienen componente): los tests de integración
  los guardan con `conLosTiposEnElMolde`.

- [x] **Step 1: Tests, en rojo:**
  - `el catálogo trae solo los productos activos de su cliente, en orden`.
  - Foco 2: `un bloque que nombra un producto ajeno no lo entrega`, en lo publicado, en la vista previa
    y en la vista al costado (con el id ajeno en lo que manda el navegador).
  - `lo publicado no entrega un producto activo sin foto ni uno de ejemplo; la vista previa sí, con silueta`.
  - `los destacados traen los elegidos en su orden y saltean uno desactivado`.
  - `las promociones traen solo las vigentes, hasta 8`.
  - `un borrador no puede destacar un producto de otro cliente` (400 con el mensaje).
  - `un catálogo visible sin productos activos no se publica`.
  - `unos destacados visibles sin productos no se publican` (la relación cuenta como lista).
  - `una sección de promociones sin vigentes se publica y no trae productos`.
  - `un local en fotoYDatos sin foto no se publica`, `oculto, sí` y `en datos, sí`.
  - `cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos` (en `cms-client`).
  - `los fixtures máximos están en los topes de los bloques` (el test del 4, con los de perfumes).
  - `revertir la tanda con una acción que lleva a «catalogo» se niega sin cambiar nada` (D55 del 4).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migraciones, aplicar, revertir, aplicar. Después `migrate:create` dice
  «No schema changes detected».
- [x] **Step 4: Verde, suite completa y tipado.**
- [x] **Step 5: Validar rompiendo:** buscar productos por id sin filtrar por cliente, tomar el cliente
  de lo que manda el navegador en la vista al costado, entregar inactivos o sin foto, quitar la regla de
  relaciones, pedir la foto del local en `datos`, que `listasDe` ignore la relación.
- [x] **Step 6: Comparación de Sabrina:** «Pasa».
- [x] **Step 7: `pnpm lint` y un solo commit.**
  `feat(cms): catálogo, destacados, promociones y local en el contrato`

---

### Task 6: Las secciones de lujo en el CMS

**Juicio:** integración. Va después de los hitos (ver «Orden con el proyecto 4»). Una sola unidad: las
claves de lujo no compilan sin sus esquemas y sus bloques (DP3).

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`TIPOS_DE_LUJO = ["pasarelaDeProductos",
  "productoEstrella"] as const` en `TIPOS_DE_SECCION`, no en `TIPOS_DE_CATALOGO`; sus variantes (DP1),
  la familia `escenario`, sus etiquetas; `CLAVES_DE_MOLDE` suma `casaBenitez`; `CLAVES_DE_PALETA` suma
  `casaBenitezPiedra` y `casaBenitezNoche` con sus etiquetas), `catalogo/moldes.ts`
  (`esTipoDeLujo`, `Molde.material`, la comprobación de lujo de `armarMolde`, `MOLDES.casaBenitez`)
- Modify: `packages/cms-client/src/contrato.ts` (las dos secciones de lujo)
- Create: `packages/cms-client/src/catalogo/casaBenitez/molde.ts`, `casaBenitez/material.ts`
  (`MATERIAL_DE_LUJO_CASA_BENITEZ`: las claves de la pasarela y la del producto estrella)
- Create: `packages/secciones/src/paletas/casaBenitez.ts` (`BASE_CASA_BENITEZ_PIEDRA` y `BASE_CASA_BENITEZ_NOCHE` con los valores de
  partida de abajo; la tarea 13 los cierra, D45); Modify: `packages/secciones/src/paletas/index.ts`
- Create: `apps/cms/src/secciones/bloques/lujo/pasarelaDeProductos.ts`, `lujo/productoEstrella.ts`
- Modify: `bloques/index.ts`, `apps/cms/src/panel/editorDelSitio.ts` (`ICONOS_DE_TIPO`:
  `pasarelaDeProductos: "film-strip"`, `productoEstrella: "star-four"`), `collections/Sitios.ts`
  (`ETIQUETAS_DE_MOLDE.casaBenitez = "Casa Benítez"`), las reglas de cada guardado (lujo solo de Axs,
  material del sitio), `reglas/publicacion.ts` (`LISTAS_CON_MINIMO` suma `pasarelaDeProductos:
  { campo: "diapositivas", minimo: 2 }` y `productoEstrella: { campo: "momentos", minimo: 2 }`), `secciones/ajustes.ts`
  (`TIPOS_CON_PRECIO` suma los dos)
- Create: migraciones `<fecha>_lujo_valores` (molde, paletas y destinos; `down()` con el patrón de D55 del 4) y `<fecha>_lujo_bloques`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify (tests de migraciones, H2): `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts` (las dos migraciones a la
  lista; `TABLAS_DE_LOS_BLOQUES` suma `pasarelaDeProductos|productoEstrella`)
- Create: `apps/cms/tests/integracion/secciones-de-lujo.test.ts`
- Modify: `packages/cms-client/tests/catalogo.test.ts`, `tests/contrato.test.ts`; `packages/secciones/tests/paletas.test.ts` solo si
  hace falta (las dos paletas tienen valores, así los tests de paletas, `catalogo.test.tsx` y `bandera.test.tsx` siguen en verde)

**Interfaces:**
- `esTipoDeLujo(tipo): boolean`. `armarMolde` mira el lujo antes que las exclusivas: un molde genérico
  con un tipo de lujo lanza `Molde «<clave>»: un molde genérico no puede usar la sección de lujo
  «<tipo>».`; y un molde que lista una sección de lujo sin `material` lanza.
- `MOLDE_CASA_BENITEZ` (`plan: "aMedida"`): los tipos de la sección 11 del diseño, sus dos paletas,
  `suave` y `sin-animacion`, y `material`.
- Valores de partida (medidos: todos los pares de D29 pasan AA; el más justo, `textoTenue` sobre `fondoAlterno`, 5,51:1 en Piedra y
  6,61:1 en Noche):

  | Token | Piedra | Noche | Token | Piedra | Noche |
  |---|---|---|---|---|---|
  | `fondo` | `#EEF0EF` | `#14181A` | `fondoTenido` | `#E6ECE9` | `#1C2423` |
  | `fondoAlterno` | `#E4E8E6` | `#1A1F21` | `fondoTenidoIntenso` | `#D9E3DE` | `#22302B` |
  | `superficie` | `#F8F9F8` | `#20262A` | `fondoProposito` | `#E6ECE9` | `#1C2423` |
  | `acento` | `#1F4D3A` | `#8FC4A8` | `botonSecundarioBorde` | `#BCC7C2` | `#3A4648` |
  | `acentoSuave` | `#D3E0D9` | `#2A3A33` | `marcoFotoFin` | `#D3E0D9` | `#2A3A33` |
  | `acentoTexto` | `#1F4D3A` | `#9ACDB2` | `destacadoInicio` | `#F8F9F8` | `#20262A` |
  | `texto` | `#1B2120` | `#E9EEEC` | `destacadoFin` | `#EBF0ED` | `#1C2624` |
  | `textoSecundario` | `#3F4846` | `#BAC4C0` | `franjaBorde` | `#D7DEDA` | `#2B3336` |
  | `textoTenue` | `#535D5A` | `#9AA6A1` | `campoFondo` | `#F8F9F8` | `#1A1F21` |
  | `borde` | `#D2D8D5` | `#2E3639` | `campoBorde` | `#CAD3CF` | `#3A4447` |
  | `bordeTenue` | `#E2E6E4` | `#252C2F` | `tinteDeSombra` | `#16302A` | `#050A08` |
  | `textoSobreAcento` | `#FFFFFF` | `#10201A` | `textoDeTarjeta` | `#1B2120` | `#E9EEEC` |

- Bloques: `diapositivas` (pasarela) y `producto` y `material` (estrella) con acceso de campo
  `create`/`update`: `reglaDeCampo("clientas.editar")`; el resto, del cliente. Los `textos` de la pasarela suman `anterior` y
  `siguiente` (los `aria-label` de sus controles, D50).
- Regla `soloAxsSumaOQuitaElLujo` en `beforeChange`: compara los tipos de lujo de `originalDoc` y del
  resultado; si cambian y la persona no tiene `clientas.editar`, `PermisoDenegado` con el mensaje;
  exceptúa a `ACTOR_DE_SISTEMA`; corre también con `overrideAccess`.

**Confirmar en las fuentes de Payload 3.93.0:** que el acceso de campo vale dentro de un bloque y de
una lista de un bloque, y qué hace un `PATCH` de una persona del cliente que reordena `diapositivas`
(tiene que quedar sin cambio).

- [x] **Step 1: Tests, en rojo:** Foco 5 entero; `un molde genérico no puede usar una sección de lujo`
  (con el mensaje) y `uno a medida sí`; `un material de otro sitio no se guarda`; `una pasarela con una
  diapositiva no se publica`; `un producto estrella con un momento no se publica`; `Axs arma las diapositivas`; `la regla corre con
  overrideAccess` (API local con una persona del cliente como `user`); `cada paleta del molde casaBenitez tiene valores`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migraciones, aplicar, revertir, aplicar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** quitar cada acceso de campo, quitar la regla, aceptar cualquier
  material, quitar el rechazo del lujo en `armarMolde`, quitar `momentos` de `LISTAS_CON_MINIMO`.
- [x] **Step 6: Comparación de Sabrina:** «Pasa».
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): secciones de lujo que arma Axs y muestra el cliente`

---

## Fase 2: el diseño del molde y el sitio de muestra

Cada tarea de diseño de esta fase termina como las de la fase 3 del proyecto 4: suma lo suyo al
molde, a la plantilla (si ya existe, tarea 5), a los fixtures y al sitio de muestra; captura en el
muestrario (`molde=perfumes`) cada variante con cada paleta del molde y con `muestra`, `minimo`,
`maximo` y `sinFotos`, a 1440 y 390, con y sin menos movimiento; corre la comparación de Sabrina; y
deja las capturas para que Fabricio las apruebe.

**Los tests del paquete que enumeran secciones** (H10): cada tarea de sección los deja en verde y los nombra en su lista de archivos:
`packages/secciones/tests/silueta.test.tsx` (la lista exacta de archivos que dibujan `<ImagenOSilueta>`, que cada sección con foto
amplía, D66 del 4; y el recorrido con el fixture `sinFotos`, que la tarea 8 cambia para que mire el fixture del molde dueño del tipo)
y `catalogo.test.tsx` (`seccionDe`, que la tarea 8 enseña a buscar también en los fixtures de perfumes, y `TEXTOS_A_LA_VISTA`, con una
entrada por tipo con componente).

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
  `drop`), `catalogo/registro.ts`, `MOLDE_PERFUMES` (suma `catalogo`)
- Modify: `packages/cms-client/src/fixtures/perfumes.ts` (`contenidoDeAcosta` y los contenidos con sufijo de los nueve tipos que ya
  tienen componente, escritos con voz de perfumería, D43), `fixtures/index.ts`
- Modify: `packages/secciones/tests/silueta.test.tsx`, `catalogo.test.tsx` (H10)
- Modify: `sites/genericos/lib/muestrario.ts` (una tabla por molde genérico, `{ molde, contenidos, ajustes }`; `molde` es un
  parámetro, por omisión `marcaPersonal`, y uno que no es genérico da 404, D43), `app/(muestrario)/muestrario/page.tsx` (envuelve el
  contenido en un `div` con `TIPOGRAFIAS[molde].clases`), `app/(muestrario)/muestrario/layout.tsx` (deja la de marca personal solo
  para el cuerpo vacío), `sites/genericos/tests/muestrario.test.tsx` (`molde=perfumes` y `un molde inexistente da 404`) e
  `iconos.test.ts` (`ICONOS_FIJOS` suma `drop`)
- Modify: `apps/cms/src/seed/muestra.ts` (`cargarElSitioDeAcosta`, D42; `cargarSitiosDeMuestra` lo suma) y el test de la carga del
  sitio de muestra que dejó la tarea 8 del 4

**Interfaces:**
- El sitio de muestra (D34, D42): cliente `perfumeria-acosta` («Perfumería Acosta») y su sitio, publicado como actor de sistema con
  molde `perfumes`, paleta `azahar` y `generacion` (`{ nombre: "Perfumería Acosta", marca: "Perfumería Acosta" }`, como Rocío en D64
  del 4: la regla del texto de ejemplo lo mira desde la tarea 5). La carga va en este orden:
  1. Crea o actualiza los 18 productos de `PRODUCTOS_DE_DEMOSTRACION` del cliente (idempotente por cliente, nombre y casa), activos,
     con las fechas de promoción calculadas desde el día de la carga. La foto de cada uno es `fotoDeProducto(slug, respaldo)`, con una
     de las seis fotos de prueba de DP8 del 4 como respaldo, subida a `medios` como su cliente con un nombre de archivo por producto
     (`<slug>.<extensión>`, así `asegurarMedio` no comparte un medio entre dos) y el texto alternativo `Frasco de {nombre}, de {casa}`.
  2. Arma las secciones de `contenidoDeAcosta` con una función propia de la carga, `seccionParaPayload`: quita `productos` de
     `catalogo` y `promociones` (los arma el endpoint) y pasa los `productos` de `destacados` a los ids creados, por nombre y casa;
     el resto pasa por `enFormaDePayload`.
  3. Publica: portada, presentación, catálogo y contacto visibles. La portada va sin `Reveal` (D69 del 4).
- Las fotos de los productos (M1, D47): cada una con `recorte`, dentro de una caja con `aspect-ratio: 1 / 1` en la grilla, y
  `carga="lazy"` fuera de los primeros 12; los productos y sus precios no entran con `Reveal` desde opacidad 0.
- La ficha (M3, D47): el componente maneja Escape (`onCancel`) y devuelve el foco al producto que la abrió de forma explícita; su
  botón de cerrar lleva el `aria-label` de `textos.cerrar`.

- [x] **Step 1: Buscar en la web** cada casa y producto de la sección 11 del diseño; cambiar el que
  exista y anotarlo en `decisiones.md` (también su `slug` y, si Fabricio ya dejó la foto, el nombre de su archivo).
- [x] **Step 2: Tests, en rojo:**
  - `el servidor dibuja los primeros 12 y Ver más suma de a 12`.
  - `los filtros aparecen con 9 productos o más y dos valores distintos`, `no con menos`, `ni con mostrarFiltros apagado`.
  - `filtrar por género deja solo ese género y Todos los vuelve a mostrar`.
  - `la ficha se cierra al recibir cancel y el foco vuelve al producto que la abrió` (despacha `cancel` y mira
    `document.activeElement`: happy-dom no traduce Escape ni devuelve el foco solo).
  - `el botón de consulta abre WhatsApp con el producto y la presentación` (DP5) y `va sobre
    --acento-texto con --texto-sobre-acento`.
  - `con 4 productos o menos es una fila sin filtros`.
  - `los productos no tienen borde ni sombra de tarjeta`.
  - `la lista agrupa por casa`.
  - `la foto de un producto llena su caja 1:1 y después del producto 12 carga tarde` (`object-fit: cover`, la proporción de la caja,
    `loading="lazy"`).
  - `sin foto, el producto dibuja la silueta cuadrada con drop`.
  - `el precio de un producto se ve sin JavaScript` (en el HTML del servidor, sin `opacity: 0`).
  - En `cms-client`: `cada producto de demostración tiene un slug único que es una etiqueta de subdominio`.
  - En el CMS: `la carga inicial deja publicado el sitio de muestra de perfumes` (pasa todas las
    reglas, también la de lugares sin adicionales), `repetirla no duplica productos`, `cada producto destacado del fixture existe en
    la colección con el cliente de la muestra`, `cada producto tiene su propio medio con su texto alternativo`, `la carga de Sabrina y
    la de Rocío no cambiaron` (sus tests de hoy, sin tocarlos).
- [x] **Step 3: Verlos fallar. Step 4: Diseñar e implementar** (diseño, 6.1).
- [x] **Step 5: Verde, suite, capturas** (además: 300 productos en el muestrario, para ver el peso:
  el HTML inicial y el JSON de los productos, anotados) **y comparación de Sabrina.**
- [x] **Step 6: Mirar el sitio de muestra** («Cómo se mira el sitio de muestra»): la página entera a
  1440 y 390, con y sin menos movimiento, y la consola sin errores. En Chromium, la ficha se cierra con Escape de verdad y el foco
  vuelve. **Hito 1.**
- [x] **Step 7: Validar rompiendo:** el dialog sin devolver el foco, el mensaje sin la presentación, el
  botón de consulta sobre `--acento`, un slug con tilde, la foto sin `recorte`.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): catálogo de productos y sitio de muestra de perfumes`

---

### Task 9: Destacados y promociones

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/destacados/Protagonista.tsx`, `destacados/Tira.tsx`,
  `catalogo/promociones/Precios.tsx`, `promociones/Vitrina.tsx`
- Modify: `catalogo/registro.ts`, `MOLDE_PERFUMES` (suma `destacados` y `promociones`), `fixtures/perfumes.ts` (`contenidoDeAcosta`
  con las dos visibles), `apps/cms/src/seed/muestra.ts` si cambia el orden de la carga
- Modify: `packages/secciones/tests/silueta.test.tsx` y `catalogo.test.tsx` (H10)
- Modify: `apps/cms/src/secciones/vistaPrevia/leerBorrador.ts` (el aviso de promociones sin vigentes, después del armado, D48) y su
  test en `apps/cms/tests/integracion/vista-previa.test.ts`

**Interfaces:**
- Las fotos con `recorte` en cajas 4:5 (destacados) y la de la vitrina; `carga="lazy"` salvo la primera visible.
- El aviso: si la sección `promociones` visible del contenido armado no trae productos, `leerBorrador.ts` suma
  `«Promociones» no muestra nada: ningún producto tiene una promoción vigente.` a los avisos. `avisosDeVistaPrevia` no cambia
  (sigue pura y sin los productos).

- [x] **Step 1: Tests, en rojo:** `el protagonista es el primero y los demás van en una fila`, `uno
  solo es el protagonista sin fila`, `promociones sin productos no dibuja nada`, `la vista previa
  avisa que promociones no muestra nada`, `ninguna promoción pone un porcentaje ni va encima de la
  foto`, `el sitio de muestra se publica con destacados y promociones`.
- [x] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.2 y 6.3).
- [x] **Step 4: Verde, suite, capturas, el sitio de muestra mirado y comparación de Sabrina.**
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): destacados y promociones`

---

### Task 10: El local (hito 2)

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/local/FotoYDatos.tsx`, `local/Datos.tsx`
- Modify: `basicos/Silueta.tsx` (motivo `lugar` con `storefront`), `catalogo/registro.ts`, `MOLDE_PERFUMES` (13 tipos),
  `fixtures/perfumes.ts` (`contenidoDeAcosta`: local visible y presentación oculta, así quedan las seis de D10)
- Modify: `packages/secciones/tests/silueta.test.tsx` y `catalogo.test.tsx` (H10), `sites/genericos/tests/iconos.test.ts`
  (`ICONOS_FIJOS` suma `storefront`)

- [x] **Step 1: Tests, en rojo:** `el botón abre el mapa en otra pestaña`, `sin referencia no deja un
  hueco`, `los horarios van en una tabla con encabezados accesibles`, `no hay ningún iframe`, `la foto de fotoYDatos llena su caja
  3:2`, `el sitio de muestra muestra las seis secciones de D10 y no necesita lugares adicionales`.
- [x] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.4).
- [x] **Step 4: Verde, suite, capturas, el sitio de muestra mirado y comparación de Sabrina.**
  **Hito 2.**
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): local con dirección y horarios`

---

### Task 7: Paletas Iris y Oud, y el molde completo

**Juicio:** diseño. Va después de las tareas 10 y 13 del 4.

**Files:** `packages/secciones/src/paletas/perfumes.ts` (`BASE_IRIS`, `BASE_OUD`, y `BASE_AZAHAR`
cerrada), `paletas/index.ts`, `MOLDE_PERFUMES` (`paletas`: las tres; suma `enlaces`: 14 tipos),
`packages/cms-client/src/fixtures/perfumes.ts` (el contenido de `enlaces`, con voz de perfumería),
`sites/genericos/lib/tipografias.ts` y `app/globals.css` (si la tipografía o los radios del molde
cambian con capturas), `packages/secciones/tests/paletas.test.ts`, `catalogo.test.tsx` (H10)

- [x] **Step 1: Tests, en rojo:** `el molde de perfumes ofrece exactamente azahar, iris y oud, y las
  tres tienen valores`, `ningún acento es dorado sobre un fondo crema` (tono y saturación medidos,
  umbral anotado), `el molde de perfumes queda con 14 tipos y el parámetro admite hasta 14`. El
  contraste de cada paleta lo prueba el test de los moldes genéricos de la tarea 10 del 4 (los pares de
  D29), que ahora también recorre `iris` y `oud`: no se repite.
- [x] **Step 2: Verlos fallar. Step 3: Diseñar** con las secciones del molde en el muestrario. En
  `oud`, `textoSobreAcento` es oscuro.
- [x] **Step 4: Verde, suite, capturas** (todas las secciones con las tres paletas) **y comparación de
  Sabrina.**
- [x] **Step 5: Validar rompiendo:** un token que falta, `textoSobreAcento` claro en `oud`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): paletas Azahar, Iris y Oud`

---

### Task 5: Plantilla y productos de ejemplo del molde

**Juicio:** integración, con una parte de diseño (el texto de la plantilla). Va después de la 7.

**Files:**
- Create: `packages/cms-client/src/catalogo/perfumes/plantilla.ts`, `perfumes/productosDeEjemplo.ts`
- Modify: `packages/cms-client/src/catalogo/plantillas.ts` (`PLANTILLAS.perfumes`), `catalogo/index.ts`
- Modify: `apps/cms/src/secciones/plantilla.ts` (`llenarConLaPlantilla` crea los productos de ejemplo de un sitio de perfumes y los
  pone en los destacados, D49), `apps/cms/src/collections/Productos.ts` (el hook que saca un producto de ejemplo),
  `reglas/publicacion.ts` (la regla de productos de ejemplo), `reglas/contexto.ts` (`ContextoDePublicacion` suma
  `productosDeEjemplo`, opcional)
- Create: `packages/cms-client/tests/plantilla-de-perfumes.test.ts`,
  `apps/cms/tests/integracion/plantilla-de-perfumes.test.ts`

**Interfaces:**
- `PLANTILLA_PERFUMES` con el mecanismo del proyecto 4 (`reemplazar`, `aplicarPlantilla`): las 14
  secciones del molde con las seis de D10 visibles; `catalogo` y `promociones` con `productos: []` (los arma el endpoint) y
  `destacados` con `productos: []` (los llena el hook); ajustes con `azahar`, `suave`, el pie sin enlaces, los textos que hablan del
  cliente como `aReemplazar` (D39 y D51 del proyecto 4) y `textosDePrecios` con `promocionHasta` como texto aceptable.
- `PRODUCTOS_DE_EJEMPLO_PERFUMES`: seis productos (dos con promoción sin fecha), sin foto.
- `llenarConLaPlantilla`, en `create` de un sitio de perfumes y solo si el cliente no tiene productos: crea los seis con la misma
  `req` (la misma transacción), `overrideAccess: true` y `user: ACTOR_DE_SISTEMA` (los hooks de `productos` ven al usuario de la
  `req`), y pone los tres primeros en `destacados.productos` antes de que corran las reglas de cada guardado. Si el cliente ya tiene
  productos, no crea nada y `destacados` nace oculta (D49).
- Un producto deja de ser de ejemplo cuando tiene foto y un nombre distinto del de ejemplo (hook de
  `productos`, como actor de sistema).

- [x] **Step 1: Tests, en rojo:** `crear un sitio de perfumes crea seis productos de ejemplo del
  cliente y destaca tres` (con `?draft=true`, D38 del proyecto 4); `un cliente que ya tiene productos no recibe los
  de ejemplo y sus destacados nacen ocultos`; `si crear el sitio falla, no queda ningún producto`; `no se publica con productos de
  ejemplo activos` (mensaje con el nombre); `cambiando nombre y foto, el producto deja de ser de ejemplo`; Foco 4; `la vista previa
  sí muestra los de ejemplo`; `la plantilla de perfumes cumple el contrato, nace con seis visibles y pasa la regla de familias`; `la
  plantilla de perfumes no repite ningún texto visible de contenidoDeAcosta` y `la carga del sitio de muestra sigue pasando con su
  generación` (D64 del 4); `un sitio recién creado no se publica` con los mensajes de texto de ejemplo, foto faltante y productos de
  ejemplo.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Escribir la plantilla y los productos de ejemplo** con las reglas anti-IA (sección
  6) e implementar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Probar a mano:** crear un sitio de perfumes desde el panel con «Guardar borrador» y
  abrir su vista previa (tarea 9 del 4) con las siluetas. Con el pedido que manda el panel (`POST /api/sitios?draft=true` como
  Axs) y el botón de la vista previa (`abrir-vista-previa`); capturas en `.superpowers/sdd/capturas/perfumerias/tarea-5/`.
- [x] **Step 6: Validar rompiendo:** entregar ejemplos en lo público, que cambiar solo el nombre los
  saque de ejemplo, crear los productos sin el actor de sistema. Las dos primeras roturas las nota la suite; la tercera no
  (con `overrideAccess`, los hooks de `productos` aceptan igual a la persona de Axs que crea el sitio: D71, a decidir).
- [x] **Step 7: Comparación de Sabrina:** «Pasa».
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): plantilla y productos de ejemplo del molde de perfumes`

---

## Fase 3: el lujo y la demo

### Task 11: La pasarela de productos

**Juicio:** diseño e integración. Es la pieza más delicada del proyecto.

**Files:**
- Create: `packages/secciones/src/lujo/index.ts` (la entrada `@axs/secciones/lujo`, D46), `lujo/tipos.ts` (DP7), `lujo/estatica.ts`
  (DP6), `lujo/registro.ts` (`crearRegistroDeLujo`), `lujo/pasarela/Escenario.tsx`, `lujo/pasarela/PasarelaEstatica.tsx`,
  `lujo/pasarela/usarTramos.ts`
- Modify: `packages/secciones/package.json` (`"./lujo": "./src/lujo/index.ts"`), `packages/secciones/tests/clienteLiviano.test.ts`
  (clasifica la entrada nueva), `tests/silueta.test.tsx` (`PasarelaEstatica` dibuja `ImagenOSilueta`)
- Create: `packages/secciones/tests/lujo/estatica.test.ts`, `tests/lujo/pasarela.test.tsx`
- Create: `sites/genericos/tests/sinLujo.test.ts` (ningún archivo de la aplicación importa `@axs/secciones/lujo` y
  `REGISTRO_GENERICO` no tiene ningún tipo de lujo); Modify: `sites/genericos/tests/iconos.test.ts` (`ICONOS_FIJOS` suma `arrow-left`)
- Create: `packages/secciones/pruebas/lujo/` con un material de prueba chico (tres clips de 1 s
  generados con `<canvas>` y `MediaRecorder` en el navegador de Playwright, o videos de un color
  hechos con `ffmpeg` por quien implementa, de menos de 50 KB cada uno, fuera de git si pasan de ese
  peso)

**Interfaces:**
- `usarTramos(diapositivas, manifiesto)`: el estado de la pasarela (`entrando`, `girando`,
  `saliendo`), el índice, `siguiente()`, `anterior()`, y qué precargar.
- `Escenario` usa `<video muted playsInline>`; pausa fuera de pantalla con `IntersectionObserver`.
- Los controles usan `arrow-left` y `arrow-right`, con los `aria-label` de `textos.anterior` y `textos.siguiente` (D50); el botón de
  consulta es `BotonDeAccion` `principal`; sin póster, la versión estática usa la foto del producto con `ImagenOSilueta` y `recorte`.

- [x] **Step 1: Tests, en rojo:**
  - `debeSerEstatica`: con menos movimiento, con ahorro de datos, con `2g` y `3g`, sin material: sí;
    con `4g` y movimiento: no.
  - `la pasarela sin material dibuja la versión estática con las fotos del CMS`.
  - `siguiente no hace nada mientras corre una transición`.
  - `el texto nunca va dentro del contenedor del video`.
  - `los controles tienen el aria-label de sus textos y responden a las flechas`.
  - `el componente no escucha el evento de scroll`.
  - En `sites/genericos`: `la aplicación genérica no importa el lujo` (`sinLujo.test.ts`).
- [x] **Step 2: Verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, 8.1).
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [x] **Step 5: Probar a mano** con el material de prueba en una página de prueba del paquete o en la
  demo, en Chrome de escritorio con la red limitada a "Fast 4G" y a "Slow 3G" (esta última tiene que
  caer a la estática): encadenar diez "siguiente" seguidos sin trabas. **Safari de macOS y un iPhone
  real los prueba Fabricio** (la máquina de verificación solo tiene el Chromium de Playwright, cierre
  del proyecto 3): se dejan anotados como pendientes en el informe, con lo que hay que mirar.
  Hecho en Chromium con la página de prueba del paquete (`pruebas/lujo/`): Fast 4G corre el video y encadena diez «siguiente»
  sin saltos; Slow 3G queda estática (D63). Safari de macOS y el iPhone, pendientes de Fabricio.
- [x] **Step 6: Validar rompiendo:** que `debeSerEstatica` ignore el ahorro de datos; quitar el
  bloqueo de transición; importar `@axs/secciones/lujo` desde `sites/genericos/lib/registro.ts`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): pasarela de productos`

---

### Task 12: El producto estrella

**Juicio:** diseño e integración.

**Files:**
- Create: `packages/secciones/src/lujo/estrella/Secuencia.tsx`, `estrella/SecuenciaEstatica.tsx`,
  `estrella/cargarCuadros.ts`, `estrella/dibujarCuadro.ts`
- Modify: `packages/secciones/src/lujo/registro.ts` (registra el producto estrella), `lujo/tipos.ts` (`MaterialDeSecuencia`),
  `lujo/index.ts`, `packages/secciones/tests/silueta.test.tsx` (`SecuenciaEstatica` dibuja `ImagenOSilueta`)
- Create: `packages/secciones/tests/lujo/estrella.test.tsx`, `tests/lujo/cargarCuadros.test.ts`

**Interfaces:**
- `ordenDeCarga(cantidad: number): number[]`: el 0, después uno de cada ocho, después el resto.
- `cuadroMasCercano(pedido: number, cargados: ReadonlySet<number>): number | null`.
- `cuadroParaAvance(avance: number, cantidad: number): number` (0 a 1 da 0 a `cantidad - 1`).
- `dibujarCuadro(contexto, imagen, caja, densidad)`: cubre la caja, densidad hasta 2.

- [x] **Step 1: Tests, en rojo:** las tres funciones puras con sus bordes (avance 0, 1 y fuera de
  rango; sin cuadros cargados); `en pantallas de menos de 768 px pide los cuadros de celular`; `la
  versión estática muestra el póster y los momentos en lista`; `no hay aviso de bajar`; `el avance se
  lee con useScroll, no con el evento de scroll`; `el registro de lujo tiene la secuencia del producto estrella`.
- [x] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 8.2), con una secuencia de
  prueba de 24 cuadros de un color generados en la prueba.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [x] **Step 5: Probar a mano** en Chrome: scroll con rueda y con Lenis, sin saltos visibles con los
  cuadros cargados de a poco. El dedo en un iPhone, Fabricio (como en la tarea 11).
  Hecho en Chromium con la página de prueba del paquete (`pruebas/lujo/?seccion=estrella`): con Fast 4G, la rueda con y sin Lenis
  sigue al scroll sin saltar más de dos cuadros entre dos cuadros de animación; con Slow 3G queda la estática (D65). El iPhone y Safari
  de macOS, pendientes de Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): producto estrella`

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
    Hanken Grotesk), `lib/metadatos.ts` (con `jsonParaUnScript` de `@axs/secciones/json-para-un-script`), `lib/registro.ts`
    (`combinarRegistros(REGISTRO_DE_CATALOGO, crearRegistroDeLujo(MANIFIESTO))`, este último de `@axs/secciones/lujo`),
    `lib/lujo/manifiesto.ts` vacío hasta la tarea 14;
  - `components/PaginaDelSitio.tsx` (con `CabeceraGenerica`, `PieGenerico` y `BotonFlotante` del
    paquete), `PaginaConAvisos.tsx`, `VistaDelBorrador.tsx`, `VistaEnVivoDeCasaBenitez.tsx`,
    `LenisProvider.tsx` (las copias, con el comentario de dónde salieron, D36);
  - `Dockerfile`, `.gitignore` con `public/lujo/`, `package.json` (versiones iguales a las de Sabrina,
    con el script `lujo:traer`), `next.config.ts`, `tsconfig.json`, `vitest.config.ts`,
    `postcss.config.mjs`, `eslint.config.mjs`, `PRODUCT.md`
- Modify: `pnpm-lock.yaml` (el importador nuevo; a mano si no hay red, D50)
- Create: `sites/perfumerias/casa-benitez/pruebas/lujo/armarManifiesto.mjs`, `pruebas/lujo/traer.mjs`
- Modify: `packages/secciones/src/paletas/casaBenitez.ts` (cierra los valores de partida de la tarea 6 con capturas)
- Create: `apps/cms/src/seed/casaBenitez.ts` (el cliente, su sitio publicado con el molde `casaBenitez` y los 18 productos de
  `PRODUCTOS_DE_DEMOSTRACION`, con la misma carga en orden que la del sitio de muestra (productos primero, después
  `seccionParaPayload`, D42), sus fotos por `fotoDeProducto` y las fechas de promoción calculadas desde el día de la carga);
  Modify: `apps/cms/src/seed/index.ts`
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

- [x] **Step 1: Tests, en rojo:** `cada clave de material del molde tiene entrada en el manifiesto o
  el sitio cae a la estática` (con el manifiesto vacío, todas caen); `traer rechaza un archivo con
  otra suma`; `armarManifiesto rechaza un cuadro de más peso que el presupuesto`; `cada tipo y
  variante del molde casaBenitez tiene componente`; `ningún texto ni color escrito`; `el pie dice
  que es una demo` (en el contenido cargado); los de las copias, iguales a los de Sabrina.
- [x] **Step 2: Verlos fallar.**
- [x] **Step 3: Diseñar e implementar** (diseño, sección 11): paletas, tipografía y contenido.
- [x] **Step 4: Verde, suite completa, `pnpm install --frozen-lockfile --offline`, `pnpm --filter @axs/casa-benitez build` y
  comparación de Sabrina.**
- [x] **Step 5: Capturas** de la página entera con
  `CMS_URL=http://localhost:3101 pnpm --filter @axs/casa-benitez exec next start --port 3104` y
  `capturar.mjs --url http://localhost:3104/`, con las dos paletas, a 1440 y 390, con y sin menos
  movimiento (sin material: todo en su versión estática). La vista previa y la vista al costado
  abiertas desde el panel. Además, cada variante de cada sección con Piedra y con Noche a 1440 y 390
  (`.superpowers/sdd/capturas/perfumerias/tarea-13/`, D67). Quedan para Fabricio: aprobarlas, y la prueba con el material real
  (tarea 14).
- [x] **Step 6: Validar rompiendo:** `frame-ancestors *`, la cookie de la vista previa con `Domain`, un
  texto escrito en un componente.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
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
  estudio (D23), con la hoja de `.superpowers/sdd/fotos-perfumeria/prompts.md`: WebP 4:5 de 1600 x 2000, de 200 KB o menos, en
  `sites/genericos/public/muestrario/perfumes/<slug>.webp` con el `slug` de `PRODUCTOS_DE_DEMOSTRACION`. La carga del sitio de
  muestra y la de la demo las toman solas (`fotoDeProducto`) la próxima vez que corren.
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
  `packages/secciones/README.md` (las secciones de lujo y su entrada propia)

- [x] **Step 1: Documentos.** Sin em-dash. Commit: `docs: ADR de productos y de material de lujo, y
  overview`.
- [x] **Step 2: El camino del genérico,** sobre una base de capturas, con el CMS con
  `PAYLOAD_SERVER_URL=http://localhost:3101 URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102 DOMINIO_DE_SITIOS=localhost`
  y la aplicación con `URL_DEL_PANEL=http://localhost:3101`: como Axs, crear el cliente
  `perfumeria-yolanda` y su sitio de perfumes con «Guardar borrador»; ver la vista previa en una
  pestaña y al costado, con productos de ejemplo y siluetas; como una persona del cliente con el perfil
  Titular, intentar publicar (rechazado), cargar tres productos propios con fotos y una promoción,
  borrar los de ejemplo, publicar; abrir `http://perfumeria-yolanda.localhost:3102/`; cambiar un precio
  y verlo en el sitio en menos de un minuto sin publicar. Capturas y consola sin errores nuevos (el
  #418 del panel es previo).
- [x] **Step 3: Aislamiento a mano:** con una segunda perfumería, comprobar en el panel que ninguna ve
  los productos de la otra.
- [x] **Step 4: Peso:** Lighthouse en modo celular sobre la demo con material y sobre el genérico con
  100 productos; anotar LCP, peso total y lo transferido por la pasarela antes de tocar "siguiente". Medido sin material (tarea 14
  pendiente), sobre la demo en su versión estática (D77). **Las fuentes** (D69, D70): todo
  sitio genérico precarga las cuatro familias de los dos moldes (nueve `.woff2`). Medir el LCP de Acosta y de Rocío en modo
  celular, tres corridas, la mediana. Si las dos dan 2,5 s o menos, se deja como está y se anotan los números. Si alguna pasa de
  2,5 s, se pone `preload: false` en las cuatro familias (`lib/tipografias.ts`: cada sitio baja solo las suyas, sin precarga) y se
  vuelve a medir; queda la opción con el LCP más bajo. Si con las dos opciones sigue arriba de 2,5 s, se separan las rutas por
  molde (el proxy reescribe a `/s/<molde>/<slug>`, cada grupo con su layout y sus fuentes) en una tarea propia.
- [x] **Step 5: La tanda de capturas** del muestrario completa de perfumes (14 tipos, cada variante,
  cada paleta, los cuatro contenidos, 1440 y 390), cada campo en su tope.
- [x] **Step 6: Romper las reglas a propósito** sobre una copia del código (un `git worktree` temporal
  fuera del repo), una por una: cada regla de acceso de `productos`, la regla de relaciones, el filtro
  del endpoint (también el de la vista al costado), las de promoción, la fecha de la promoción en otra zona, la de productos de
  ejemplo, el lujo solo de Axs, el material del sitio, el lujo en un molde genérico, la aplicación genérica importando el lujo, la
  foto del local por variante, el `down()` sin la comprobación de valores en uso, `debeSerEstatica`. La suite nota cada una. Anotar
  la tabla.
- [x] **Step 7: Desmontar** bases, worktrees y procesos, y comprobar que el entorno quedó como estaba.

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [x] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 7 a 13 y mira la demo con material (si la tarea 14
  lo produjo) antes de fusionar; prueba la pasarela y el producto estrella en Safari y en un iPhone;
  revisa las decisiones marcadas.
- [ ] `decisiones.md` con las decisiones del plan usadas (DP1 a DP12), la tabla de la tarea 14 y lo
  que la ejecución haya cambiado.
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, si las
  secciones de lujo quedan para el lanzamiento según la prueba, y los pasos para el entorno local
  (migraciones, permisos nuevos en los perfiles, la carga del sitio de muestra y de Casa Benítez con
  `-- --forzar` si corre con `NODE_ENV=production`, `lujo:traer`, el puerto 3104, y que el CMS sale antes que los sitios).
