# Tareas: Molde de comercios

> **Para agentes:** se ejecuta con superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada
> una. Los pasos usan casillas (`- [ ]`); una casilla se tacha solo cuando se observó su resultado.

**Objetivo:** un tercer molde genérico, `comercios`, para cualquier negocio que muestra productos o servicios con precio y cierra
por WhatsApp, sobre la colección de productos que ya existe, sin una palabra de perfume y sin cambiar nada de perfumerías, decants
ni marca personal.

**Arquitectura:** el molde declara `productoSinDatosDePerfume: true` y todo lo que cambia por molde sale de una sola función,
`vocabularioDeProducto(molde)`, en `@axs/cms-client`. El CMS la usa en el panel (condiciones y rótulos según el molde del sitio del
cliente), en el servidor (lo que se exige y lo que se rechaza al guardar) y en el armado del contrato (lo que se manda y lo que
no). Las secciones de catálogo no conocen el molde: reciben en el contrato las etiquetas de los filtros y el prefijo de la ficha, y
omiten lo que llega vacío.

**Tecnología:** Payload 3.93.0 sobre PostgreSQL, Next.js (App Router), TypeScript estricto, Zod 4, Vitest. Sin dependencias nuevas.

**Spec:** `diseño.md` de esta carpeta (aprobado en D11), con `README.md` y `decisiones.md` (D1 a D11). Quien ejecute lee también
`CLAUDE.md`, `docs/anti-ia-principios.md` y `docs/convenciones.md`.

**Rama y base:** `feat/molde-comercios`, sobre `1fbd254`. Todo en una sola línea de commits; subir y abrir PR lo decide Fabricio.

## Restricciones globales

- Las de `CLAUDE.md`: el contenido visible llega del CMS (ningún componente escribe un texto ni un `aria-label`), los parámetros se
  editan en el panel, perfiles por permisos, reglas anti-IA (cero em-dash en todo texto visible, fuentes prohibidas: Inter,
  Fraunces, Instrument Serif), pnpm con versiones exactas, **ninguna dependencia nueva**, test primero.
- **Test primero:** se escribe el test, se lo ve fallar, se implementa, se lo ve pasar. Cada test nuevo se valida rompiendo a mano
  la regla que nombra. Los tests que editan o borran crean sus datos; los compartidos son de solo lectura. Los nombres de perfil
  aparecen solo en `apps/cms/tests/soporte/fabricas.ts`.
- **Postgres local para los tests del CMS:** `docker compose -f apps/cms/docker-compose.yml up -d`; los tests lo buscan en
  `postgres://axs:axsdev@localhost:5432` (se cambia con `TEST_POSTGRES_URL`).
- **Bases:** solo `axs_verif_comercios_*`, borradas al terminar. **Nunca** se escribe en `axs_cms`, `axs_cms_baseline`,
  `axs_vista_previa` ni `axs_verif_vista_decants`. Las variables de entorno van en la línea del comando; no se lee ningún `.env`.
  La carga con `NODE_ENV=production` lleva `-- --forzar`.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3105 decants, 3106 el sitio de Axs; para la base de
  comparación (tarea 9), 3121, 3122 y 3125. Nunca 3001, 3002, 4001, 4002, 4010, 4101 ni 4102: todo `next start` lleva su
  `CMS_URL` en la misma línea.
- **Migraciones** (diseño, 5.8): un valor nuevo de un enum va en `<fecha>_comercios_valores` y se usa en `<fecha>_comercios_columnas`,
  con la fecha del reloj. Cada una con su `.json`, su entrada en `apps/cms/src/migrations/index.ts`, su negativa en
  `apps/cms/src/lib/tandaDeMigraciones.ts` y `payload-types.ts` regenerado. Los `down()` siguen el patrón de D55 del proyecto 4
  (`comprobarQueNingunaFilaUsaLosValoresNuevos` con `COLUMNAS_CON_VALORES_NUEVOS`, sin borrar filas) y se niegan antes de tocar
  nada. Toda migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_comercios_*`, y
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` no da nada. Ninguna toca datos que ya existen.
- **Perfumes, decants y marca personal no cambian:** ni datos, ni panel, ni dibujo, ni reglas. Los tests que hoy los cubren no se
  editan; si alguno pide cambiar, se detiene la tarea y se informa. Las únicas excepciones previstas son los tests que afirman cuál
  es la última migración registrada (`migracion-bloques-de-axs-2.test.ts`, `migracion-tanda-de-los-moldes.test.ts` y los que
  cuenten las de la tanda) y los que enumeran los moldes (suman el caso de comercios sin cambiar los demás).
- **Los `Record<ClaveMoldeGenerico, …>`** son la lista de lugares a completar: el compilador marca cada uno.
- **Palabras prohibidas en comercios:** la expresión `PALABRAS_DE_PERFUME = /perfum|fragan|olfat|decant|#perfume\//i` (diseño, 5.3).
  Vive en `apps/cms/tests/soporte/palabrasDePerfume.ts` (tarea 2) y la importan los tests del CMS; los de `packages/cms-client` y
  `sites/genericos` la repiten con un comentario que apunta a la original, porque no dependen de `apps/cms`.
- **Tareas de diseño** (6 y 8): siguen `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`, con fotos reales, y
  terminan con capturas que Fabricio aprueba antes de fusionar, en `.superpowers/sdd/capturas/comercios/<tarea>/`.
- **Riesgo:** las tareas marcadas «riesgo alto» van en su propio commit, con su línea `Risk:` en el informe.
- Commits convencionales en español, sin firmas, sin co-autoría y sin atribución a ninguna herramienta. Se commitea por ruta:
  `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`. Sin `git push`. Sin documentos `odd/`.
- Comandos de un archivo de test: `pnpm --filter @axs/cms exec vitest run <ruta>`, `pnpm --filter @axs/cms-client exec vitest run
  <ruta>`, `pnpm --filter @axs/secciones exec vitest run <ruta>`, `pnpm --filter @axs/genericos exec vitest run <ruta>`,
  `pnpm --filter @axs/sitio-axs exec vitest run <ruta>`. Suite: `pnpm test`; además `pnpm typecheck` y `pnpm lint`.

## Foco de revisión

1. **Axs carga un producto de un comercio desde su propio espacio:** el panel no sabe el molde (no hay espacio de cliente), así que
   muestra el producto como hoy. Se espera que guardar sin marca y sin datos de perfume funcione, que un dato de perfume no vacío se
   rechace con el mensaje del campo y que nada se descarte en silencio. Test en la tarea 2.
2. **Un producto que vino de perfumes, editado en un sitio de comercios:** el pedido trae otra vez las notas, el género y las fotos
   guardadas. Se espera que se guarde sin quejas (son iguales a lo guardado) y que cambiar solo el precio no pida nada; cambiar una
   nota sí se rechaza. Test en la tarea 2.
3. **Comercios a decants con productos sin marca:** decants pide la marca igual que perfumes. Se espera que el cambio de molde se
   frene con el mensaje de la marca, no solo el paso a perfumes. Test en la tarea 2.
4. **La lista de precios (`catalogo.lista`) agrupa por marca:** con productos sin marca se espera un grupo sin título y sin línea
   vacía, al final, y que una sola opción sin nombre en promoción muestre el precio y la promoción sin paréntesis vacíos ni rótulo
   vacío, también en `promociones.precios` y `promociones.vitrina`. Tests en la tarea 3.
5. **Un contenido en caché de antes del cambio** (sin `etiquetasDeLosFiltros`, `prefijoDeLaFicha`, `categoria` ni `esUnCasoDe`): se
   espera que todo sitio lo lea sin error y dibuje lo de siempre (perfumes y decants idénticos). Tests en las tareas 3 y 7.

## Decisiones del plan

Se anotan en `decisiones.md` como D12 en adelante al ejecutar la tarea que las usa.

- **DP1. La bandera:** `Molde.productoSinDatosDePerfume?: true` en `packages/cms-client/src/catalogo/moldes.ts`, y
  `elMoldeTieneDatosDePerfume(clave: unknown): boolean` en el mismo archivo: `false` solo si la clave es la de un molde de `MOLDES`
  que declara la bandera. Un molde desconocido, `undefined` o un cliente sin sitio dan `true` (lo más estricto, lo de hoy).
- **DP2. El vocabulario:** `vocabularioDeProducto(clave: unknown): VocabularioDeProducto` en
  `packages/cms-client/src/catalogo/productos.ts`, que lee `elMoldeTieneDatosDePerfume`:

  ```ts
  interface VocabularioDeProducto {
    prefijoDeLaFicha: "#perfume/" | "#producto/";
    reservaDelAncla: "perfume" | "producto";
    etiquetasDeLosFiltros: Readonly<Partial<Record<GrupoDeFiltro, string>>>;
    gruposDeFiltrosQueSeOfrecen: readonly GrupoDeFiltro[];
    gruposDeFiltrosDePartida: readonly GrupoDeFiltro[];
    textosDePartidaDelCatalogo: Readonly<Record<keyof typeof TEXTOS_DE_PARTIDA_DEL_CATALOGO, string>>;
  }
  ```

  | Campo | Con datos de perfume | Sin datos de perfume (comercios) |
  |---|---|---|
  | `prefijoDeLaFicha` | `#perfume/` | `#producto/` |
  | `reservaDelAncla` | `perfume` | `producto` |
  | `etiquetasDeLosFiltros` | `ETIQUETAS_DE_LOS_FILTROS` entero | `{ categoria: "Categoría", casa: "Marca" }` |
  | `gruposDeFiltrosQueSeOfrecen` | `genero`, `familia`, `casa`, `momento`, `estacion` | `categoria`, `casa` |
  | `gruposDeFiltrosDePartida` | `genero`, `familia` (`GRUPOS_DE_FILTROS_DE_PARTIDA`) | `categoria`, `casa` |
  | `textosDePartidaDelCatalogo` | `TEXTOS_DE_PARTIDA_DEL_CATALOGO` | los mismos con `contador: "Se ven {n} productos"`, `contadorDeUno: "Se ve 1 producto"`, `presentacion: "Opción"`, y vacíos los de `TEXTOS_DE_DATOS_DE_PERFUME` |

- **DP3. Los textos que solo usan datos de perfume:** `TEXTOS_DE_DATOS_DE_PERFUME` en `packages/cms-client/src/catalogo/productos.ts`
  (tarea 1; `apps/cms/src/secciones/bloques/deProductos.ts` lo reexporta con `satisfies readonly TextoDeProductos[]` en la tarea 3):
  `salida`, `corazon`, `fondo`, `paraCuando`, `botella`, `prueba`, `piramide`, `botellaEnUso`, `salidaCuando`, `corazonCuando`,
  `fondoCuando`, `fuenteDeLaPiramide`, `botellaAyuda`, `etiquetaLeyenda`. En comercios el panel no los muestra y el contrato los
  manda vacíos (nada los dibuja sin datos de perfume). En perfumes y decants no cambian.
- **DP4. El molde en el panel del producto:** un campo virtual `moldeDelCliente` (`type: "text"`, `virtual: true`,
  `admin.hidden: true`) en `Productos`. Lo llena un `afterRead` con el molde del sitio del cliente del producto, leído de la base y
  recordado por petición y cliente (un `WeakMap<PayloadRequest, Map<number, Promise<string | null>>>`, como
  `CLIENTAS_POR_PETICION`), y al crear, su `defaultValue` es `moldeDelSitioDelEspacio(req)`. Las condiciones del panel lo leen; el
  servidor nunca: el molde de las reglas sale siempre de la base.
- **DP5. Rótulos según el molde:** un componente de cliente, `apps/cms/src/panel/campos/TextoSegunElMolde.tsx`, que lee con
  `useFormFields` el campo del molde (`molde` en `sitios`, `moldeDelCliente` en `productos`) y escribe uno de dos textos. Se arma con
  `textoSegunElMolde(opciones: OpcionesDelTexto)` de `apps/cms/src/panel/textoSegunElMolde.ts`, que devuelve el
  `admin.components.Label`, `Description` o `RowLabel` con sus `clientProps`, y la función pura
  `elegirTexto(opciones: OpcionesDelTexto, molde: unknown): string`, que usan el componente y los tests:

  ```ts
  interface OpcionesDelTexto {
    campoDelMolde: "molde" | "moldeDelCliente";
    como: "rotulo" | "descripcion" | "fila";
    conDatosDePerfume: string;
    sinDatosDePerfume: string;
    /** Marca de obligatorio solo con datos de perfume (la marca y la etiqueta de la presentación). */
    obligatorioConDatosDePerfume?: true;
  }
  ```

  Así el panel de perfumes y decants dice exactamente lo de hoy, asterisco incluido.
- **DP6. El molde del espacio:** `moldeDelSitioDelEspacio(req: PayloadRequest): Promise<ClaveMolde | undefined>` en
  `apps/cms/src/panel/filtroDelEspacio.ts`, sobre `clientaDelEspacio`. Es presentación: alimenta valores por defecto, nunca una regla.
- **DP7. La tipografía de comercios** (diseño, 5.6) [a confirmar por Fabricio]: `Archivo` (con el eje `wdth`) para los títulos y
  `Libre_Franklin` para el texto, de `next/font/google`, `preload: false` como las demás. Ninguna está en la lista prohibida del
  proyecto ni en la de reflejos de `.claude/skills/impeccable/reference/brand.md`, y no se repiten con otro molde.
- **DP8. El negocio de muestra** [a confirmar por Fabricio]: **Tienda Costanera**, ropa y calzado en Formosa, slug
  `tienda-costanera`. La plantilla trae seis productos de ejemplo **sin foto**, como perfumes (la regla de la foto y la de los
  productos de ejemplo dependen de eso); las fotos reales de licencia libre son de los diez productos de demostración del sitio de
  muestra, que tienen otros nombres (un producto con nombre de ejemplo no se publica). Ver «Ambigüedades resueltas».
- **DP9. Orden de los rubros:** `CLAVES_DE_MOLDE_GENERICO` suma `comercios` **al final** (el orden de los enums de la base); el orden
  en que el alta los muestra es `ORDEN_DE_LOS_RUBROS = ["marcaPersonal", "comercios", "perfumes"]` de
  `packages/cms-client/src/alta/claves.ts` (D7: «Marca personal, Comercio y Perfumería»).

### Mensajes

| Caso | `path` | Mensaje |
|---|---|---|
| Perfumes o decants, marca vacía | `casa` | `Escribí la casa del perfume.` |
| Perfumes o decants, presentación sin etiqueta | `presentaciones.<i>.etiqueta` | `Escribí la etiqueta de la presentación.` |
| Comercios, más de una opción y alguna sin nombre | `presentaciones.<i>.etiqueta` | `Con más de una opción, cada una lleva su nombre.` |
| Comercios, dato de perfume no vacío y distinto de lo guardado | el campo | `Este dato no se usa en el molde de este sitio. Dejalo vacío.` |
| Cambio a un molde que pide la marca | `molde` | `Este molde pide la casa de cada perfume, y {quienes} la casa. Escribila en cada uno antes de cambiar el molde.` |
| Cambio a un molde que pide la etiqueta | `molde` | `Este molde pide la etiqueta de cada presentación, y {quienes} una sin etiqueta. Escribila en cada uno antes de cambiar el molde.` |
| Rubro caso de sí mismo | `…rubros.<i>.esUnCasoDe` | `Un rubro no puede ser un caso de sí mismo.` |
| Rubro caso de otro caso | `…rubros.<i>.esUnCasoDe` | `Ese rubro ya es un caso de otro. Elegí uno que no lo sea.` |
| Rubro con casos que pasa a ser caso | `…rubros.<i>.esUnCasoDe` | `Este rubro tiene casos: no puede ser un caso de otro.` |
| Caso de un rubro que no está en la sección | `…rubros.<i>.esUnCasoDe` | `Ese rubro no está en esta sección.` |

`{quienes}` es `1 producto del cliente no tiene` o `<n> productos del cliente no tienen`, como el mensaje de género y familia.

### Ambigüedades resueltas

- **Fotos de los productos de ejemplo** (diseño, 5.4): los de la plantilla nacen sin foto, como en perfumes; las fotos reales van a
  `sites/genericos/public/muestrario/comercios/<slug>.webp`, de los productos del sitio de muestra (DP8).
- **Textos del panel en perfumes** (diseño, 5.3, «pasan a depender del molde o a decir productos»): dependen del molde (DP5), así el
  panel de perfumes y decants no cambia (antiobjetivo 3).
- **Rótulos de filtros en el contrato** (diseño, 5.2): se mandan solo los de los grupos de la sección, porque «Familia olfativa» en el
  contenido de un comercio rompería el antiobjetivo 2.
- **Textos de perfume en el contrato de comercios:** vacíos (DP3), por la misma razón.
- **Categoría fuera de comercios:** el panel no la muestra y el contrato la manda nula; no se agrega una regla de rechazo, porque el
  diseño no la pide y cambiaría las reglas de perfumes.

---

### Task 1: Las claves, el molde, las migraciones y las reglas de marca y etiqueta · **riesgo alto** (migraciones; contrato; guardas)

**Juicio:** integración. Va junta porque la clave en `CLAVES_DE_MOLDE_GENERICO` obliga a cada `Record` y al molde, la migración de
usos saca el `NOT NULL` de la marca y de la etiqueta, y esa regla no puede quedar sin su reemplazo en el servidor en ningún commit.

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`CLAVES_DE_MOLDE` y `CLAVES_DE_MOLDE_GENERICO` suman `comercios` al final),
  `catalogo/moldes.ts` (DP1, `MOLDES.comercios`), `catalogo/productos.ts` (`GRUPOS_DE_FILTROS` suma `categoria` al final;
  `ETIQUETAS_DE_LOS_FILTROS.categoria = "Categoría"`; DP2 y DP3), `catalogo/producto.ts` (`categoria: z.string().nullable().default(null)`),
  `catalogo/index.ts`, `alta/claves.ts` (`PALETAS_DEL_ALTA.comercios = ["lapacho", "banado", "laguna", "noche"]`, DP9)
- Create: `packages/cms-client/src/catalogo/comercios/molde.ts`
- Create: `packages/cms-client/src/fixtures/comercios.ts` (solo `contenidoDeCostanera` con sus ajustes definitivos y sin secciones;
  la tarea 5 la completa) y su reexportación en `fixtures/index.ts`
- Modify: `packages/secciones/src/catalogo/catalogo/partes.tsx` (`case "categoria"`: la categoría sin espacios a los lados, con la
  clave de `claveDeComparacion`; vacía no es un valor, como la casa)
- Modify: `apps/cms/src/collections/Productos.ts` (campo `categoria`, `type: "text"`, `maxLength: 30`, `label: "Categoría"`,
  descripción `Por ejemplo, «Remeras», «Calzado» o «Cortes». Sirve para filtrar el catálogo.`, `admin.hidden: true` hasta la tarea 2;
  `casa` y `presentaciones[].etiqueta` sin `required`; hooks `marcaSegunElMolde` y `etiquetaSegunElMolde`, después de
  `generoYFamiliaSegunElMolde`, con el patrón de ese hook: el molde sale del sitio del cliente leído de la base)
- Modify: `apps/cms/src/secciones/bloques/catalogo.ts` (`gruposDeFiltros` con `filterOptions` que deja solo
  `vocabularioDeProducto(data.molde).gruposDeFiltrosQueSeOfrecen`: en perfumes la lista sigue siendo la de hoy)
- Modify: `apps/cms/src/secciones/bloques/axs/rubros.ts` (`ETIQUETAS_DE_RUBRO.comercios = "Comercio"`; campo `esUnCasoDe`, `select`
  opcional con `CLAVES_DE_MOLDE_GENERICO`, `label: "Es un caso de"`, `admin.hidden: true` hasta la tarea 7)
- Modify (un lugar por `Record`): `apps/cms/src/globals/Parametros.ts` (`LUGARES_INICIALES.comercios = 6`,
  `NOMBRES_PARA_LOS_LUGARES.comercios = "comercio"`, `NOMBRES_DE_LOS_RUBROS.comercios = "Comercio"`), `collections/Altas.ts`
  (`ETIQUETAS_DE_RUBRO.comercios = "Comercio"`), `collections/Sitios.ts` (`ETIQUETAS_DE_MOLDE.comercios = "Comercio"`),
  `altas/dominio/generacion.ts` (`comercios` como `perfumes`: el nombre del sitio es la marca), `panel/textos.ts`
  (`rubros.comercios = "Comercio"`), `app/api/altas/opciones/route.ts` (los rubros en `ORDEN_DE_LOS_RUBROS`),
  `secciones/lugaresDelArmado.ts`, `secciones/contrato/comunes.ts`, `seed/muestra.ts` y `seed/index.ts` si el compilador los marca
- Modify: `sites/genericos/lib/tipografias.ts` (DP7), `lib/metadatos.ts` (`TIPO_DE_DATOS_ESTRUCTURADOS.comercios = "Store"`),
  `lib/muestrario.ts` (`comercios` con `contenidoDeCostanera`, contenidos vacíos hasta la tarea 5), y los dos tests que simulan
  `next/font/google` (`tests/muestrario.test.tsx`, `tests/sitio.test.tsx`) con `Archivo` y `Libre_Franklin`
- Modify: `sites/axs/lib/rubros.ts` (`RUTA_DE_RUBRO.comercios = "comercios"`), `lib/paginas.ts` (`porRubro.comercios`),
  `lib/textos.ts` (ayuda `Para quien muestra productos o servicios con precio: una tienda de ropa, una zapatería, una barbería.`;
  ejemplo de marca `Calzados del Puerto`)
- Create: `apps/cms/src/migrations/<fecha>_comercios_valores.ts` y `.json`, `<fecha>_comercios_columnas.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/lib/tandaDeMigraciones.ts`, `apps/cms/src/payload-types.ts`
- Create: `apps/cms/tests/integracion/migracion-comercios-valores.test.ts`, `migracion-comercios-valores-sin-la-tanda.test.ts`,
  `migracion-comercios-columnas.test.ts`, `apps/cms/tests/integracion/marca-y-etiqueta-segun-el-molde.test.ts`,
  `apps/cms/tests/integracion/rubro-comercios-en-el-alta.test.ts`
- Modify (tests que enumeran moldes o migraciones): `packages/cms-client/tests/catalogo.test.ts`, `alta-claves.test.ts`,
  `apps/cms/tests/integracion/lugares.test.ts`, `apps/cms/tests/unitarios/altas/generacion.test.ts`,
  `apps/cms/tests/integracion/migracion-bloques-de-axs-2.test.ts`, `migracion-tanda-de-los-moldes.test.ts`,
  `packages/secciones/tests/paletas.test.ts`, `paletasDelAlta.test.ts`, `filtrosPorGrupo.test.tsx`, `sites/axs/tests/rubros.test.ts`

**Interfaces:**
- Produces: `MOLDE_COMERCIOS` = `MOLDE_PERFUMES` con `clave: "comercios"`, `paletas: ["lapacho", "banado", "laguna", "noche"]`,
  `generoYFamiliaOpcionales: true` y `productoSinDatosDePerfume: true`; mismos `tipos`, `estilos`, `obligatorias`, `alPrincipio` y
  `minimoDeVisibles` (3).
- Produces: `elMoldeTieneDatosDePerfume(clave: unknown): boolean` (DP1), `vocabularioDeProducto(clave: unknown):
  VocabularioDeProducto` (DP2), `TEXTOS_DE_DATOS_DE_PERFUME` (DP3), `ORDEN_DE_LOS_RUBROS` (DP9), `Producto.categoria: string | null`
  en el contrato.
- Produces: en `Productos`, `marcaSegunElMolde: CollectionBeforeChangeHook` y `etiquetaSegunElMolde: CollectionBeforeChangeHook`
  con los mensajes de la tabla; la columna `productos.categoria` (varchar, nula).
- Produces: `lugaresPorMolde.comercios` (entero, nace en 6, topes del molde: 3 y 14).
- **`<fecha>_comercios_valores`:** `ADD VALUE 'comercios'` en `enum_sitios_molde`, `enum__sitios_v_version_molde`, `enum_altas_rubro`,
  `enum_parametros_altas_rubros_abiertos`, `enum_sitios_blocks_axs_rubros_rubros_rubro`,
  `enum__sitios_v_blocks_axs_rubros_rubros_rubro`, y `ADD VALUE 'categoria'` en `enum_sitios_blocks_catalogo_grupos_de_filtros` y
  `enum__sitios_v_blocks_catalogo_grupos_de_filtros`. `COLUMNAS_CON_VALORES_NUEVOS` con la tabla y la columna de cada uno (se
  confirman en la base). `down()` rearma cada tipo con todos los valores anteriores (los de decants y Axs incluidos).
- **`<fecha>_comercios_columnas`:** `parametros.lugares_por_molde_comercios numeric DEFAULT 6 NOT NULL`; `productos.categoria
  varchar`; `DROP NOT NULL` en `productos.casa` y `productos_presentaciones.etiqueta`; el tipo
  `enum_sitios_blocks_axs_rubros_rubros_es_un_caso_de` (y su `_v`) con los tres rubros y la columna `es_un_caso_de` en las dos tablas
  de rubros. `down()` se niega, sin cambiar nada, si algún producto tiene `casa` o una etiqueta nula, alguna `categoria` no vacía,
  algún rubro tiene `es_un_caso_de`, o el parámetro de comercios no es 6. Negativa exportada:
  `comprobarQueNadaUsaLasColumnasDeComercios(db)`.

- [x] **Step 1: Tests de la tarea, en rojo.** En `packages/cms-client/tests/catalogo.test.ts`: `el molde de comercios tiene las
  secciones, el orden y las obligatorias del de perfumes`, `el molde de comercios ofrece Lapacho, Bañado, Laguna y Noche, y Noche es
  la oscura`, `solo comercios no tiene datos de perfume` (`elMoldeTieneDatosDePerfume("comercios") === false`; `"perfumes"`,
  `"decants"`, `"marcaPersonal"`, `undefined` y `"casaBenitez"` dan `true`), `el vocabulario de comercios dice Marca y producto`
  (los valores de la tabla de DP2, exactos), `ningún texto de partida de comercios dice perfume` (la expresión de las Restricciones
  globales sobre
  `Object.values(vocabularioDeProducto("comercios").textosDePartidaDelCatalogo)`), `un producto sin categoría se lee con la
  categoría nula`. En `alta-claves.test.ts`: `las paletas del alta de comercios son las de su molde` y `el alta ordena Marca
  personal, Comercio y Perfumería`. En `apps/cms/tests/unitarios/altas/generacion.test.ts`: `en comercios el sitio se llama como la
  marca` (`{ nombre: "Lucía Benítez", marca: "Calzados del Puerto" }` da `nombreDelSitio: "Calzados del Puerto"`). En
  `lugares.test.ts`: `el parámetro de comercios nace en 6 y sus topes salen del molde`. En `packages/secciones/tests/filtrosPorGrupo.test.tsx`:
  `la categoría filtra como la casa` (` Remeras ` y `remeras` son un valor; vacía no cuenta).
- [x] **Step 2: `marca-y-etiqueta-segun-el-molde.test.ts`, en rojo:** con `crearClienta`, `crearSitio` y `crearProducto`:
  `en perfumes un producto sin casa se rechaza con «Escribí la casa del perfume.»`, `en decants también`, `un cliente sin sitio
  también`, `en perfumes una presentación sin etiqueta se rechaza con «Escribí la etiqueta de la presentación.» en
  presentaciones.0.etiqueta`, `en comercios un producto sin marca se guarda y se lee con la casa vacía`, `en comercios una sola opción
  sin nombre se guarda`, `en comercios dos opciones y una sin nombre se rechaza con «Con más de una opción, cada una lleva su
  nombre.»`, `con el actor de sistema y overrideAccess la regla vale igual`. Y el de hoy sin cambios: `en perfumes un producto
  con casa y etiquetas se guarda como siempre`. En `rubro-comercios-en-el-alta.test.ts`: `con los rubros abiertos ya guardados,
  comercios nace cerrado y un alta de comercios se rechaza con rubroCerrado`, `sin nada guardado, los tres rubros nacen abiertos`,
  `las opciones del alta dicen Marca personal, Comercio y Perfumería, en ese orden`, `un alta de comercios abierta crea un sitio de
  molde comercios que se llama como la marca`.
- [x] **Step 3: Tests de migraciones, en rojo,** con la forma de `migracion-molde-axs-valores.test.ts` y su `-sin-la-tanda`:
  `va después de la de los rubros, los planes y los legales de Axs`, `la comprobación mira cada columna que usa un valor nuevo`
  (compara `COLUMNAS_CON_VALORES_NUEVOS` con las columnas de la base), `sin filas que los usen, baja y vuelve a subir con el mismo
  esquema`, `revertir con un sitio de molde comercios se niega sin cambiar nada`, `revertir con un catálogo que filtra por categoría
  se niega sin cambiar nada`; en `migracion-comercios-columnas.test.ts`: `revertir con un producto sin casa se niega sin cambiar
  nada`, `revertir con un rubro que es un caso de otro se niega`, `revertir con el parámetro de comercios en 7 se niega`, `sin nada
  que lo frene, baja y vuelve a subir igual`. Actualizar las afirmaciones de «la última registrada» en
  `migracion-bloques-de-axs-2.test.ts` y `migracion-tanda-de-los-moldes.test.ts` (excepción prevista).
- [x] **Step 4: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts
  tests/alta-claves.test.ts` y `pnpm --filter @axs/cms exec vitest run tests/integracion/marca-y-etiqueta-segun-el-molde.test.ts
  tests/integracion/migracion-comercios-valores.test.ts tests/integracion/rubro-comercios-en-el-alta.test.ts`. Expected: FAIL (no existe `comercios`, ni las funciones, ni las migraciones).
- [x] **Step 5: Implementar** el código de «Files». Las dos migraciones: `NODE_ENV=production DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_comercios_t1 PAYLOAD_SECRET=verificacion pnpm --filter @axs/cms migrate:create comercios`,
  partida a mano en las dos (valores y columnas) con el `.json` de cada una; aplicar, revertir y aplicar sobre esa base; el `grep`
  de nombres largos sin resultados; las negativas en `comprobarQueLaTandaPuedeBajar` (primero la de columnas, después la de valores);
  `pnpm --filter @axs/cms exec payload generate:types`.
- [x] **Step 6: Verde.** Los mismos comandos del paso 4: PASS. Después `pnpm test`, `pnpm typecheck`, `pnpm lint`, y
  `pnpm --filter @axs/genericos build` (baja las fuentes de Google; sin red se anota y alcanza con `pnpm typecheck`).
- [x] **Step 7: Validar rompiendo** (uno por uno, sobre el código, y deshacer): `productoSinDatosDePerfume` en `MOLDE_PERFUMES` (falla
  la marca en perfumes); `marcaSegunElMolde` fuera de la lista de hooks; el `down()` de valores sin su comprobación; `comercios` en
  el medio de `CLAVES_DE_MOLDE_GENERICO` (falla el orden del alta o el de la migración).
- [x] **Step 8: Commit.**
  `feat(comercios): molde de comercios, sus valores en la base y la marca y la etiqueta según el molde`

---

### Task 2: El producto de comercios en el CMS · **riesgo alto** (guardas; lo que entrega el contrato)

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/panel/textoSegunElMolde.ts`, `apps/cms/src/panel/campos/TextoSegunElMolde.tsx` (DP5)
- Modify: `apps/cms/src/panel/filtroDelEspacio.ts` (DP6)
- Create: `apps/cms/src/secciones/datosDePerfume.ts` (`CAMPOS_DE_PERFUME` y `datosDePerfumeNuevos(producto, guardado): string[]`)
- Modify: `apps/cms/src/collections/Productos.ts` (DP4; condiciones; rótulos; hook `datosDePerfumeSegunElMolde`, primero de los
  que miran el molde), `apps/cms/src/collections/Sitios.ts` (hook nuevo `productosSinMarcaNiEtiquetaSegunElMolde`,
  después de `productosSinGeneroSegunElMolde`, que no cambia; mismo patrón: solo al cambiar el molde, a uno con datos de perfume), `apps/cms/src/secciones/contrato/productos.ts` (`aProducto` según el
  molde), `apps/cms/src/secciones/productosDelSitio.ts` (`anclasDelSitio` con la reserva del molde),
  `packages/cms-client/src/catalogo/producto.ts` (`anclaDeProducto(casa, nombre, reserva = "perfume")` y
  `anclasDeProductos(productos, reserva = "perfume")`)
- Create: `apps/cms/tests/soporte/panelSegunElMolde.ts`, `apps/cms/tests/soporte/palabrasDePerfume.ts`
- Create: `apps/cms/tests/integracion/productos-de-comercios.test.ts`, `apps/cms/tests/unitarios/panel/panel-del-producto.test.ts`
- Modify: `apps/cms/tests/integracion/producto-extendido-en-el-contrato.test.ts` (suma el caso de comercios, sin tocar los demás)

**Interfaces:**
- Consumes: `elMoldeTieneDatosDePerfume`, `vocabularioDeProducto` (tarea 1).
- Produces: `CAMPOS_DE_PERFUME = ["notasSimples", "notas", "paraCuando", "imagenDelDecant", "imagenDePrueba", "numeroDeBotella",
  "genero", "familia"]`. `datosDePerfumeNuevos` devuelve los campos con un valor no vacío distinto del guardado; vacío es
  `undefined`, `null`, `""`, `[]`, y un grupo cuyos valores son todos vacíos. Las relaciones se comparan por id.
- Produces: `textosDelPanel(campos: Field[], datos: Record<string, unknown>): string[]` en `tests/soporte/panelSegunElMolde.ts`: recorre
  grupos, listas y bloques; salta lo que tiene `admin.hidden` o una condición que da `false` con esos datos; junta cada `label`,
  `labels`, `description`, rótulo de opción (después de `filterOptions`) y lo que elige `elegirTexto` con el molde de los datos.
  La tarea 4 lo usa para las secciones.
- Produces: `PALABRAS_DE_PERFUME` (Restricciones globales).
- Panel del producto en comercios (`moldeDelCliente` sin datos de perfume): no se ven `notasSimples`, `notas`, `paraCuando`,
  `imagenDelDecant`, `imagenDePrueba`, `genero`, `familia` (`numeroDeBotella` ya está oculto); se ve `categoria`; `casa` dice
  «Marca», sin asterisco y con la descripción `La marca del producto. Puede quedar vacía.`; `presentaciones` dice «Opciones», sus
  filas «Opción 01», «Opción 02», y su etiqueta, «Nombre», con la descripción `Por ejemplo, «Talle M» o «Corte y barba». Con una sola
  opción puede quedar vacío.`. Sin molde, o con datos de perfume, todo como hoy.
- Contrato en comercios: `genero` y `familia` nulos, `notasSimples` vacío, `notas` y `paraCuando` vacíos, `numeroDeBotella`,
  `imagenDePrueba` e `imagenDelDecant` nulos, `imagenDelDecantIlustrativa` en `false`, `categoria` la guardada sin espacios a los
  lados o nula, `casa` la guardada o `""`, y el ancla con la reserva `producto`. En otro molde, `categoria` nula y todo lo demás
  como hoy.

- [x] **Step 1: Test de caracterización, verde antes de tocar nada:** en `panel-del-producto.test.ts`, `el panel de un producto de
  perfumes dice lo de siempre`: `textosDelPanel(Productos.fields, { moldeDelCliente: "perfumes" })` es igual a la lista escrita en el
  test, sacada del código de `1fbd254` (los rótulos y descripciones de hoy, en orden). Lo mismo con `"decants"` y con `undefined`.
  Correrlo: PASS. Va en el commit de la tarea y tiene que seguir en verde al terminarla.
- [x] **Step 2: Tests en rojo.** En `panel-del-producto.test.ts`: `el panel de un producto de comercios no dice ninguna palabra de
  perfume` (`PALABRAS_DE_PERFUME` sobre cada texto), `en comercios la casa se llama Marca y las presentaciones, Opciones`, `la
  categoría solo se ve en comercios`. En `productos-de-comercios.test.ts`: `en comercios un producto con notas nuevas se rechaza con
  «Este dato no se usa en el molde de este sitio. Dejalo vacío.» en notas`, uno igual por `genero`, `paraCuando.momentos` e
  `imagenDePrueba`; `los vacíos que manda el panel por los campos ocultos no cuentan` (`notasSimples: []`, `notas: { salida: "" }`,
  `genero: null`); `un producto que vino de perfumes se edita en comercios sin perder sus datos` (crear en un sitio de perfumes con
  notas y género, pasar el sitio a comercios, cambiar el precio con el mismo pedido completo: se guarda, y las notas siguen en la
  base); `cambiarle una nota en comercios se rechaza`; `Axs crea desde su espacio el producto de un comercio sin marca y sin datos de
  perfume` (Foco 1); `al volver a perfumes los datos reaparecen en el contrato`; `pasar de comercios a perfumes con un producto sin
  marca se frena con el mensaje de la casa`; `con una opción sin nombre se frena con el de la etiqueta`; `sin género se frena con el de
  hoy`; `pasar de comercios a decants con un producto sin marca se frena` (Foco 3); `pasar de perfumes a comercios no pide nada`. En
  `producto-extendido-en-el-contrato.test.ts`: `en comercios el contrato no manda datos de perfume`, `en comercios manda la categoría`,
  `en perfumes la categoría llega nula`, `un producto de comercios sin nombre que deje ancla se ancla como producto`.
- [x] **Step 3: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run tests/unitarios/panel/panel-del-producto.test.ts
  tests/integracion/productos-de-comercios.test.ts tests/integracion/producto-extendido-en-el-contrato.test.ts`. Expected: FAIL en
  los nuevos; PASS en la caracterización.
- [x] **Step 4: Implementar.** Condiciones del panel con `elMoldeTieneDatosDePerfume(data.moldeDelCliente)`; la marca y la etiqueta
  con `textoSegunElMolde` (`obligatorioConDatosDePerfume`), porque ya no son `required` (tarea 1); `categoria` pasa de `admin.hidden`
  a la condición. El servidor juzga sobre el producto resultante contra `originalDoc`, en cada guardado y para todos. El mensaje del
  cambio de molde por la marca y por la etiqueta, con su `count` sobre `productos` (la etiqueta con `"presentaciones.etiqueta"`
  `exists: false` o `equals: ""`), después del de género y familia.
- [x] **Step 5: Verde.** El comando del paso 3: PASS. `pnpm test`, `pnpm typecheck`, `pnpm lint`.
- [x] **Step 6: Validar rompiendo:** la condición de `notas` siempre visible (falla el de las palabras); `datosDePerfumeSegunElMolde`
  sin comparar con lo guardado (falla el de editar); el cambio de molde que mira solo `perfumes` (falla el de decants); `aProducto`
  sin vaciar `genero` en comercios.
- [x] **Step 7: Commit.** `feat(comercios): el producto de un comercio sin datos de perfume, en el panel, al guardar y en el contrato`

---

### Task 3: El contrato de las secciones y las secciones que dibujan la marca · **riesgo alto** (contrato que leen todos los sitios)

**Juicio:** integración.

**Files:**
- Modify: `packages/cms-client/src/contrato.ts` (`SeccionDeCatalogoSchema` suma `etiquetasDeLosFiltros:
  z.partialRecord(z.enum(GRUPOS_DE_FILTROS), z.string()).default(ETIQUETAS_DE_LOS_FILTROS)` y `prefijoDeLaFicha:
  z.enum(["#perfume/", "#producto/"]).default("#perfume/")`)
- Modify: `apps/cms/src/secciones/bloques/catalogo.ts` (el mapeador manda las etiquetas de los grupos de la sección y el prefijo, de
  `vocabularioDeProducto(contexto.molde)`), `bloques/deProductos.ts` (`TEXTOS_DE_DATOS_DE_PERFUME`, DP3; `aTextos` los manda vacíos
  sin datos de perfume), `bloques/destacados.ts`, `bloques/promociones.ts`
- Modify: `packages/secciones/src/enlaces.ts` (`mensajeDeConsultaPara`: `{marca}` como `{casa}`; con la presentación vacía saca
  ` ({presentacion})` y después ` {presentacion}`), `catalogo/catalogo/Filtros.tsx`, `catalogo/vitrina/Vitrina.tsx` (las etiquetas
  de la sección), `catalogo/vitrina/direccion.ts`, `TarjetaDeVitrina.tsx`, `Vitrina.tsx` (el prefijo de la sección; `Giros.tsx` sigue
  con `#perfume/`: la pasarela es de lujo y solo de decants), y las que dibujan la marca o la opción: `catalogo/catalogo/TarjetaDeProducto.tsx`,
  `FichaDeProducto.tsx`, `DatosDelProducto.tsx`, `Lista.tsx`, `destacados/Protagonista.tsx`, `promociones/Precios.tsx`,
  `promociones/Vitrina.tsx`, `vitrina/TarjetaDeVitrina.tsx`, `vitrina/FichaDeVitrina.tsx`
- Modify: `packages/cms-client/src/fixtures/perfumes.ts` y `fixtures/decants.ts` solo si el tipo lo pide (con los valores por defecto)
- Test: `packages/cms-client/tests/contrato.test.ts`, `packages/secciones/tests/catalogoDeProductos.test.tsx`,
  `destacadosYPromociones.test.tsx`, `vitrina.test.tsx`, `acciones.test.ts`, `filtrosPorGrupo.test.tsx`,
  `apps/cms/tests/unitarios/secciones/armarContenido.test.ts`

**Interfaces:**
- Consumes: `vocabularioDeProducto` (tarea 1), `ContextoDeArmado.molde` (ya existe).
- Produces: `SeccionDeCatalogo.etiquetasDeLosFiltros`, `SeccionDeCatalogo.prefijoDeLaFicha`; en `direccion.ts`, las funciones que hoy
  leen `PREFIJO_DE_LA_FICHA` reciben `prefijo: string` como último parámetro (la constante queda para `Giros.tsx`).
- Regla de dibujo: una marca que sin espacios queda vacía no dibuja su elemento (ni el `<p>` ni el espacio); una opción sin nombre
  no dibuja su rótulo y deja solo el precio; en `Lista.tsx` los productos sin marca van en un grupo sin título, al final.

- [x] **Step 1: Tests en rojo.** `contrato.test.ts`: `un catálogo sin etiquetas ni prefijo se lee con los de perfumes` (Foco 5), `un
  catálogo de comercios con Categoría y Marca se lee igual`. `acciones.test.ts`: `«Hola, quiero consultar por {producto}
  ({presentacion}).» con la opción vacía da «Hola, quiero consultar por Remera Siesta Larga.»`, `{marca} se cambia por la marca`,
  `con presentación da lo de siempre`. `catalogoDeProductos.test.tsx`: `la tarjeta de un producto sin marca no dibuja la línea de la
  marca` (ni un elemento vacío), `la ficha tampoco`, `una sola opción sin nombre muestra solo el precio`, `la lista pone los
  productos sin marca en un grupo sin título` (Foco 4), `los filtros se llaman como dice la sección` (`Marca`, `Categoría`).
  `destacadosYPromociones.test.tsx`: `protagonista, precios y vitrina sin marca no dejan línea en blanco`, `una opción sin nombre en
  promoción muestra el precio y la promoción sin paréntesis vacíos` (Foco 4). `vitrina.test.tsx`: `con el prefijo #producto/ la
  tarjeta lleva a #producto/<ancla> y la ficha se abre con esa dirección`, `sin prefijo, #perfume/ como siempre`.
  `armarContenido.test.ts`: `el catálogo de comercios manda Categoría y Marca y el prefijo #producto/`, `en comercios los textos de
  perfume llegan vacíos`, `el catálogo de perfumes manda lo de hoy`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/secciones exec vitest run tests/catalogoDeProductos.test.tsx
  tests/destacadosYPromociones.test.tsx tests/vitrina.test.tsx tests/acciones.test.ts` y
  `pnpm --filter @axs/cms-client exec vitest run tests/contrato.test.ts`. Expected: FAIL.
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde.** Los comandos del paso 2 y `pnpm --filter @axs/cms exec vitest run tests/unitarios/secciones/armarContenido.test.ts`:
  PASS. `pnpm test`, `pnpm typecheck`, `pnpm lint`, y el build de los sitios que leen el contrato: `pnpm --filter @axs/genericos build`,
  `pnpm --filter @axs/decants build`, `pnpm --filter @axs/sitio-axs build`.
- [x] **Step 5: Validar rompiendo:** la tarjeta que dibuja la marca siempre; `mensajeDeConsultaPara` sin sacar los paréntesis; el
  `default` del prefijo quitado (falla Foco 5).
- [x] **Step 6: Commit.** `feat(secciones): las etiquetas de los filtros y la ficha por molde, y la marca y la opción que pueden faltar`

---

### Task 4: Los textos del panel y los de partida según el molde

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/deProductos.ts` (las condiciones de `TEXTOS_DE_DATOS_DE_PERFUME` con
  `elMoldeTieneDatosDePerfume(moldeDelDocumento(datos))`; los rótulos y descripciones que dicen perfume con `textoSegunElMolde`
  `campoDelMolde: "molde"`; los textos de partida con `defaultValue` desde `vocabularioDeProducto(await moldeDelSitioDelEspacio(req))`;
  la descripción del mensaje de consulta), `bloques/catalogo.ts` (la descripción de `presentacionesSinPrecio`; el `defaultValue` de
  `gruposDeFiltros` con `gruposDeFiltrosDePartida`), `MENSAJE_DEL_MARCADOR_DEL_CONTADOR` (según el molde: lo elige la validación,
  que conoce el documento)
- Create: `apps/cms/tests/unitarios/panel/panel-de-un-sitio-de-comercios.test.ts`

**Interfaces:**
- Consumes: `textoSegunElMolde`, `elegirTexto`, `moldeDelSitioDelEspacio`, `textosDelPanel`, `PALABRAS_DE_PERFUME` (tarea 2);
  `TEXTOS_DE_DATOS_DE_PERFUME` (tarea 3).
- Textos de comercios, exactos: `contador` «Contador de productos» con la descripción `Va junto a los filtros y dice cuántos
  productos se ven. {n} se cambia por la cantidad. Ej: Se ven {n} productos`; `contadorDeUno` «Contador con un solo producto» (`Ej:
  Se ve 1 producto`); `indice` «Nombre del índice de productos»; mensaje de consulta: `El mensaje que abre el chat de cada producto.
  {producto}, {marca} y {presentacion} se cambian por el nombre, la marca y la opción.`; `presentacionesSinPrecio`: `Si no la
  mostrás, un producto que no tiene ninguna opción con precio tampoco se ve.`; el marcador: `Tiene que incluir {n}, el lugar donde va
  la cantidad de productos. Por ejemplo: Se ven {n} productos`. En perfumes y decants, los de hoy.

- [x] **Step 1: Caracterización, verde antes de tocar nada:** `el panel de un sitio de perfumes dice lo de siempre` y el de decants:
  `textosDelPanel` sobre los bloques de su molde con `{ molde }` es igual a la lista escrita en el test, sacada de `1fbd254`. PASS.
- [x] **Step 2: Tests en rojo:** `el panel de un sitio de comercios no dice ninguna palabra de perfume` (todos los bloques del molde,
  los ajustes y el producto, con `PALABRAS_DE_PERFUME`), `en comercios los filtros que se ofrecen son Categoría y Marca`, `un catálogo
  nuevo de comercios arranca con Categoría y Marca`, `un catálogo nuevo de perfumes arranca con Género y Familia olfativa`, `un
  catálogo nuevo de comercios arranca con «Se ven {n} productos»`, `en comercios «Para cuándo» y la prueba no se ven`.
- [x] **Step 3: Correrlo y verlo fallar.** Run: `pnpm --filter @axs/cms exec vitest run tests/unitarios/panel/panel-de-un-sitio-de-comercios.test.ts`.
  Expected: FAIL en los nuevos.
- [x] **Step 4: Implementar.**
- [x] **Step 5: Verde,** el mismo comando; `pnpm test`, `pnpm typecheck`, `pnpm lint`. Mirar el panel en el navegador (CMS en 3101,
  base `axs_verif_comercios_t4`): un sitio de comercios y uno de perfumes, el bloque de catálogo y un producto de cada uno. Capturas
  en `.superpowers/sdd/capturas/comercios/4/`.
- [x] **Step 6: Validar rompiendo:** quitar la condición de `piramide`; el `defaultValue` de los grupos fijo en Género y Familia.
- [x] **Step 7: Commit.** `feat(comercios): los textos del panel y los de partida según el molde`

---

### Task 5: La plantilla de comercios, sus productos de ejemplo y los fixtures

**Juicio:** diseño (los textos) e integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/comercios/plantilla.ts`, `catalogo/comercios/productosDeEjemplo.ts`
- Modify: `packages/cms-client/src/catalogo/perfumes/productosDeEjemplo.ts` (`ProductoDeEjemplo`: `genero`, `familia` y `notas`
  opcionales; `categoria?: string`), `catalogo/plantillas.ts` (`PLANTILLAS.comercios`; `textosDeLosEjemplos` con `notas ?? {}`),
  `apps/cms/src/secciones/plantilla.ts` (`ponerLosProductosDeEjemplo` pasa la categoría y lo que falte como nulo)
- Modify: `packages/cms-client/src/fixtures/comercios.ts` (completo), `fixtures/index.ts`
- Create: `sites/genericos/public/muestrario/comercios/<slug>.webp` (diez fotos), y su fuente y licencia en `decisiones.md`
- Modify: `sites/genericos/proxy.ts` (el `matcher` excluye `muestrario/comercios/`, como `muestrario/perfumes/`)
- Create: `packages/cms-client/tests/plantilla-de-comercios.test.ts` (con la forma de `plantilla-de-perfumes.test.ts`),
  `apps/cms/tests/integracion/plantilla-de-comercios.test.ts` (con la de `plantilla-de-perfumes.test.ts` del CMS)
- Modify: `packages/cms-client/tests/plantilla.test.ts`, `apps/cms/tests/unitarios/secciones/topes-de-los-fixtures.test.ts`

**Interfaces:**
- Produces: `PLANTILLA_COMERCIOS`: las 14 secciones de perfumes con textos de tienda; visibles, en este orden, portada
  (`fotoCompleta`), destacados (`protagonista`), catálogo (`grilla`, `gruposDeFiltros: ["categoria", "casa"]`), promociones
  (`precios`), local (`fotoYDatos`) y contacto; el resto oculto. Mensaje de consulta `Hola, quiero consultar por {producto}
  ({presentacion}).`; los textos del catálogo, los de `vocabularioDeProducto("comercios").textosDePartidaDelCatalogo`; ningún
  botón dice «perfume» (`Hola, vi el sitio y quiero hacer una consulta.`).
- Produces: `PRODUCTOS_DE_EJEMPLO_COMERCIOS` (seis, sin foto; los tres primeros nacen destacados; dos con promoción sin fecha):

  | Nombre | Marca | Categoría | Opciones |
  |---|---|---|---|
  | Remera Siesta Larga | Taller Guaicurú | Remeras | S, M, L a $18.700 |
  | Camisa Lino del Puerto | Taller Guaicurú | Camisas | M, L a $41.300; XL a $42.800 |
  | Zapatilla Tierra Colorada | Paso Formoseño | Calzado | 39, 40, 41 a $64.900, en promoción a $57.200 |
  | Bermuda Estero Bellaco | Algodonera Clorinda | Pantalones | 40, 42 a $32.600; 44 a $33.900 |
  | Gorra Mediodía | (vacía) | Accesorios | una sola, sin nombre, a $12.400, en promoción a $10.900 |
  | Mochila Riacho Negro | Paso Formoseño | Accesorios | Negra, Verde oliva a $48.700 |

  Antes de escribirlos se buscan en la web, como D71 de perfumerías: si alguno es un producto o una marca que existe, se cambia y se
  anota.
- Produces: en `fixtures/comercios.ts`, `PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS` (diez, cada uno con `slug`, nombres distintos de
  los de ejemplo: tres remeras, dos pantalones, tres de calzado, dos accesorios; dos sin marca, uno con una sola opción sin nombre,
  dos en promoción), `seccionesDeMuestraDeComercios`, `seccionesMinimasDeComercios`, `seccionesMaximasDeComercios`,
  `seccionesSinFotosDeComercios` y `contenidoDeCostanera` (la muestra, con molde `comercios` y paleta `lapacho`), con la forma de los
  de perfumes.
- Fotos: reales, de licencia libre para uso comercial, WebP de 1200 px de lado mayor y hasta 150 KB, una por producto de
  demostración; sin personas reconocibles.

- [x] **Step 1: Tests en rojo.** `plantilla-de-comercios.test.ts` (cms-client): `la plantilla de comercios cumple su molde`, `muestra
  portada, destacados, catálogo, promociones, local y contacto, en ese orden`, `trae seis productos de ejemplo con categoría y
  opciones`, `ningún texto de la plantilla ni de sus productos dice perfume` (`PALABRAS_DE_PERFUME` sobre `JSON.stringify`), `ningún
  nombre de ejemplo de comercios es el de otra plantilla`, `sin em-dash`. `plantilla.test.ts`: `un producto sin marca no cuenta como
  texto de ejemplo`. CMS `plantilla-de-comercios.test.ts`: `crear un sitio de comercios lo llena con su plantilla y sus seis
  productos de ejemplo`, `la vista previa de un comercio recién creado no dice ninguna palabra de perfume` (el contenido armado, con
  `PALABRAS_DE_PERFUME`), `un producto de ejemplo de comercios con foto y nombre propio deja de ser de ejemplo`. `topes-de-los-fixtures`:
  los de comercios en su tope.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms-client exec vitest run tests/plantilla-de-comercios.test.ts
  tests/plantilla.test.ts` y `pnpm --filter @axs/cms exec vitest run tests/integracion/plantilla-de-comercios.test.ts`. Expected: FAIL.
- [x] **Step 3: Implementar,** incluidas las fotos (anotar en `decisiones.md` la dirección, el autor y la licencia de cada una).
- [x] **Step 4: Verde,** los comandos del paso 2; `pnpm test`, `pnpm typecheck`, `pnpm lint`.
- [x] **Step 5: Validar rompiendo:** un texto de la plantilla con «perfume»; un producto de ejemplo con el nombre de uno de perfumes;
  `textosDeLosEjemplos` sin `?? {}` (cae con un ejemplo sin notas).
- [x] **Step 6: Commit.** `feat(comercios): plantilla de comercios, sus productos de ejemplo y los fixtures de Tienda Costanera`

---

### Task 6: El sitio de comercios en la aplicación genérica y el sitio de muestra

**Juicio:** diseño. Va después de la 5.

**Files:**
- Modify: `sites/genericos/lib/muestrario.ts` (los cuatro contenidos de comercios)
- Modify: `apps/cms/src/seed/muestra.ts` (`cargarElSitioDeCostanera`, como `cargarElSitioDeAcosta`: primero los productos con
  `fotoDeProducto(slug, respaldo, carpeta)` sobre `muestrario/comercios/`, después el sitio publicado con su `generacion`),
  `apps/cms/src/seed/index.ts`
- Test: `sites/genericos/tests/sitio.test.tsx`, `muestrario.test.tsx`, `metadatos.test.ts`, `tipografias.test.ts`,
  `apps/cms/tests/unitarios/seed/fotosDeLaMuestra.test.ts` (suma Costanera)

**Interfaces:**
- Consumes: `contenidoDeCostanera` y los cuatro contenidos (tarea 5), `TIPOGRAFIAS.comercios` y `TIPO_DE_DATOS_ESTRUCTURADOS.comercios`
  (tarea 1).
- Produces: el sitio publicado `tienda-costanera` en la carga, visible en `http://tienda-costanera.localhost:3102/`.

- [x] **Step 1: Tests en rojo:** `sitio.test.tsx`: `el sitio de comercios de muestra no dice ninguna palabra de perfume` (el HTML
  dibujado y `JSON.stringify(contenidoDeCostanera)`, con la expresión de las Restricciones globales), `el sitio de comercios usa
  Archivo y Libre Franklin`; `metadatos.test.ts`: `un comercio se describe como Store`; `muestrario.test.tsx`: `el muestrario de
  comercios dibuja cada tipo con cada paleta`; el de la carga: `la carga publica Tienda Costanera con sus diez productos y sus fotos`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/genericos exec vitest run tests/sitio.test.tsx
  tests/muestrario.test.tsx tests/metadatos.test.ts`. Expected: FAIL.
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde;** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @axs/genericos build`.
- [x] **Step 5: Mirar el sitio** con la carga en `axs_verif_comercios_t6` (`NODE_ENV=production pnpm --filter @axs/cms cms:seed --
  --forzar` con `DATABASE_URI` en la línea), el CMS en 3101 y la aplicación en 3102 con `CMS_URL=http://localhost:3101`: el filtro de
  categoría aparece (diez productos), la marca falta sin dejar hueco, la opción sin nombre muestra solo el precio y el WhatsApp abre
  con el mensaje sin paréntesis. Capturas del sitio y del muestrario a 1440 y a 390, en las cuatro paletas, en
  `.superpowers/sdd/capturas/comercios/6/`. Revisión con `.claude/skills/impeccable/SKILL.md` (la pareja tipográfica incluida).
- [x] **Step 6: Validar rompiendo:** un texto de los fixtures con «fragancia» (falla el del sitio); `Store` cambiado por `Person`.
- [x] **Step 7: Commit.** `feat(genericos): el sitio de comercios de muestra, su muestrario y sus capturas`

---

### Task 7: «Es un caso de» en el CMS, el contrato y el sitio de Axs

**Juicio:** integración. Toca el contrato del sitio de Axs con un campo opcional y una regla de cada guardado.

**Files:**
- Modify: `packages/cms-client/src/catalogo/axs/esquemas.ts` (`RubroDeAxsSchema.esUnCasoDe:
  z.enum(CLAVES_DE_MOLDE_GENERICO).nullable().default(null)`)
- Modify: `apps/cms/src/secciones/bloques/axs/rubros.ts` (el campo deja `admin.hidden`; descripción `Si es un caso de otro rubro, se
  muestra dentro de su página y no en el inicio. Vacío, es un rubro más.`; el mapeador lo manda), `apps/cms/src/secciones/reglas/axs.ts`
  (`incumplimientosDeLosCasos(rubros: ReadonlyArray<{ rubro?: unknown; esUnCasoDe?: unknown }>): Array<{ indice: number; mensaje:
  string }>` con los cuatro mensajes de la tabla, en cada guardado)
- Modify: `sites/axs/lib/rubros.ts` (`rubrosDelInicio` y `casosDelRubro`), `app/(vidriera)/rubros/[rubro]/page.tsx` (pasa
  `rubros: [rubro, ...casosDelRubro(...)]`), `components/vidriera/AxsRubrosResumen.tsx` (usa `rubrosDelInicio` en lugar de
  `rubrosQueSeOfrecen`), `components/vidriera/AxsRubroDetalle.tsx` (dibuja los rubros de la lista que no son caso de otro de la
  lista, y debajo de cada uno, el bloque de sus casos). `lib/paginas.ts` y `app/sitemap.ts` siguen con `rubrosQueSeOfrecen`: un caso
  conserva su página
- Test: `packages/cms-client/tests/axs.test.ts`, `apps/cms/tests/unitarios/secciones/reglas-de-axs.test.ts`,
  `apps/cms/tests/integracion/bloques-de-axs.test.ts`, `sites/axs/tests/rubros.test.ts`, `sites/axs/tests/rubros.test.tsx`

**Interfaces:**
- Produces: `rubrosDelInicio(contenido, opciones): Array<{ rubro: RubroDeAxs; conPagina: boolean }>`: los de `rubrosQueSeOfrecen`
  menos los casos cuyo rubro elegido también se ofrece con página. `casosDelRubro(contenido, opciones, rubro: ClaveMoldeGenerico):
  RubroDeAxs[]`: los ofrecidos con página cuyo `esUnCasoDe` es ese rubro, en el orden del documento. `rubrosQueSeOfrecen` no cambia:
  un caso conserva su página y su alta.
- Bloque de casos en la página del rubro: debajo de los ejemplos, el `nombre` y la `frase` de cada caso con un `EnlaceConFlecha` de su
  `textoDelEnlace` a `rutaDelRubro(caso.rubro)`; sin textos nuevos. Respeta la grilla simétrica (D120 del sitio de Axs) y el sistema
  de `components/vidriera/clases.ts`.

- [x] **Step 1: Tests en rojo.** `axs.test.ts`: `un rubro sin «Es un caso de» se lee con el campo nulo` (Foco 5). `reglas-de-axs.test.ts`:
  uno por mensaje de la tabla. `bloques-de-axs.test.ts`: `el contrato manda esUnCasoDe`. `rubros.test.ts` (sitio de Axs): `un caso se
  muestra en la página de su rubro si ese rubro se ofrece`, `si su rubro no se ofrece, el caso vuelve al inicio`, `si el caso no se
  ofrece, no se muestra en ningún lado`, `un caso conserva su página`, `sin opciones del alta, el caso va en la página de su rubro`.
  `rubros.test.tsx`: `el inicio muestra Marca personal y Comercios`, `la página de Comercios lleva el bloque de Perfumerías con su
  enlace a /rubros/perfumerias`, `la página de Perfumerías sigue igual`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs exec vitest run tests/rubros.test.ts tests/rubros.test.tsx`
  y `pnpm --filter @axs/cms exec vitest run tests/unitarios/secciones/reglas-de-axs.test.ts`. Expected: FAIL.
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde;** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @axs/sitio-axs build`.
- [x] **Step 5: Validar rompiendo:** la regla del caso de un caso quitada; `rubrosDelInicio` que no mira si el rubro elegido se ofrece.
- [x] **Step 6: Commit.** `feat(sitio-de-axs): un rubro puede ser un caso de otro, y perfumerías se muestra dentro de comercios`

---

### Task 8: Comercios en la plantilla del sitio de Axs, su muestra y sus capturas

**Juicio:** diseño (los textos y las capturas).

**Files:**
- Modify: `packages/cms-client/src/catalogo/axs/plantilla.ts`: el título `Axs · Sitios para marcas y comercios de Formosa`, la
  descripción `Sitios para marcas personales y comercios de Formosa.`, el texto de la portada `Sitios para marcas personales y
  comercios de Formosa. Lo cambiás vos desde el celular y pagás por mes.`, el de los rubros `Cada molde trae las secciones que ese
  negocio necesita, ya diseñadas, y sus paletas. Hoy hay dos rubros: marca personal y comercios.`; el rubro `comercios` antes de
  `perfumes` (nombre `Comercios`, frase `Para quien muestra productos o servicios con precio: una tienda de ropa, una zapatería, una
  barbería.`, lo que trae: `Catálogo con categorías y filtros`, `Precios por talle, color u opción`, `Pedidos por WhatsApp con el
  producto elegido`; sus cuatro muestras; el ejemplo `Tienda Costanera` con la aclaración `Sitio de muestra. Tienda Costanera es un
  negocio inventado.`; el SEO `Sitio para comercios · Axs` y `Un sitio para quien vende productos o servicios: catálogo con
  categorías, precios por opción, promociones y pedidos por WhatsApp.`), y `perfumes` con `esUnCasoDe: "comercios"`. La leyenda de la
  portada (Rocío y Acosta) no cambia mientras sus capturas no cambien.
- Modify: `apps/cms/src/seed/capturasDelSitioDeAxs.ts` (`MUESTRAS_DE_LOS_RUBROS` suma comercios con sus cuatro paletas y la
  descripción `El catálogo de Tienda Costanera con la paleta {etiqueta}`), `sites/axs/pruebas/capturas/ejemplos.mjs` (`MUESTRAS`
  suma `{ molde: "comercios", tipo: "catalogo", variante: "grilla", paletas: lapacho, banado, laguna, noche }`)
- Test: `packages/cms-client/tests/plantilla-de-axs.test.ts`, `axs-secciones.test.ts`, `apps/cms/tests/integracion/carga-del-sitio-de-axs.test.ts`,
  `sites/axs/tests/capturas.test.tsx`, `sites/axs/tests/alta/` (el paso de la marca)

- [x] **Step 1: Tests en rojo:** `plantilla-de-axs.test.ts`: `el inicio de la plantilla nombra marcas y comercios, no perfumerías`
  (los cuatro textos de arriba, exactos), `perfumerías es un caso de comercios`, `las muestras de comercios son sus cuatro paletas`;
  `carga-del-sitio-de-axs.test.ts`: `la carga sube las capturas de comercios`; en el alta del sitio de Axs: `en comercios el paso de
  la marca no ofrece «Uso mi nombre»` y `el alta ofrece Marca personal, Comercio y Perfumería, en ese orden`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms-client exec vitest run tests/plantilla-de-axs.test.ts`.
  Expected: FAIL.
- [x] **Step 3: Implementar** y producir las capturas con `ejemplos.mjs` contra la aplicación genérica (3102) con la carga de la
  tarea 6; revisarlas contra la maqueta del sitio de Axs.
- [x] **Step 4: Verde;** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @axs/sitio-axs build`.
- [x] **Step 5: Mirar el sitio de Axs** (3106 con el CMS en 3101, base `axs_verif_comercios_t8`): el inicio con dos rubros, la página
  `/rubros/comercios` con sus muestras, lo que trae, el ejemplo, el bloque de Perfumerías y su SEO; `/rubros/perfumerias` igual que
  antes; el alta con los tres rubros. Capturas a 1440 y a 390 en `.superpowers/sdd/capturas/comercios/8/`.
- [x] **Step 6: Commit.** `feat(sitio-de-axs): comercios como rubro del inicio, con su página, sus muestras y sus capturas`

---

### Task 9: Verificación de punta a punta y documentos

**Juicio:** integración.

**Files:**
- Modify: `docs/arquitectura/overview.md` (el molde de comercios, la bandera `productoSinDatosDePerfume`, `vocabularioDeProducto`,
  las columnas nuevas, «Es un caso de», y el proyecto 9 en el roadmap), `docs/auditoria/cambios/2027-01-feat-molde-comercios/README.md`
  (`## Cierre`), `decisiones.md` (DP1 a DP9 y lo que la ejecución cambió), `CLAUDE.md` solo si la estructura cambia (no se espera)

- [x] **Step 1: Comparación de perfumes y decants antes y después** (diseño, 5.9), en una copia fuera del repo: `BASE=$(mktemp -d)` y
  `git worktree add "$BASE/base" 1fbd254`, con su `pnpm install --frozen-lockfile --offline`. Dos bases,
  `axs_verif_comercios_antes` y `axs_verif_comercios_despues`, cargadas con `cms:seed -- --forzar`; CMS de la base en 3121 y de la
  rama en 3101; aplicación genérica en 3122 y 3102; decants en 3125 y 3105. Comparar:
  - el contenido publicado de Perfumería Acosta y de decants (el endpoint del contrato): igual con `jq -S`, después de quitar solo
    `prefijoDeLaFicha`, `etiquetasDeLosFiltros`, `categoria` y `esUnCasoDe`, y esos cuatro con los valores de hoy (`#perfume/`, las
    etiquetas de siempre, `null`);
  - el HTML de la portada de Acosta y de la de decants: igual, salvo los nombres de los archivos del build;
  - capturas a 1440 y a 390 de las dos con `sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs --veredicto`: «Pasa»;
  - el panel: el producto y el sitio de Acosta y de decants, lado a lado, sin diferencias (los tests de caracterización de las
    tareas 2 y 4 ya lo cubren; esto es la mirada a mano).
  Anotar los resultados en `decisiones.md`.
- [x] **Step 2: Romper las reglas a propósito** sobre una copia (`git worktree add "$BASE/rota" HEAD`), una por una, y ver que la
  suite lo note: la marca obligatoria en perfumes, la etiqueta obligatoria en decants, los datos de perfume rechazados en comercios,
  los vacíos del panel que no cuentan, el cambio de molde por la marca, el contrato sin vaciar los datos de perfume, las palabras de
  perfume en el sitio de comercios y en su panel, el `down()` de cada migración sin su comprobación, la regla del caso de un caso.
  Anotar la tabla en `decisiones.md`.
- [x] **Step 3: Documentos** sin em-dash: overview, `decisiones.md`. Commit: `docs(comercios): overview y decisiones del molde de
  comercios`.
- [x] **Step 4: Desmontar** procesos, bases `axs_verif_comercios_*` y worktrees; comprobar que el entorno quedó como estaba.

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia (tarea 9).
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda. *Sin tachar: la tanda está hecha (D25); falta la segunda
  revisión, limitada a ella.*
- [ ] Fabricio aprueba las capturas de las tareas 4, 6 y 8, la pareja tipográfica (DP7), el negocio de muestra (DP8) y los
  productos de ejemplo antes de fusionar. *Sin tachar: es de Fabricio (README, «A confirmar por Fabricio»).*
- [x] `decisiones.md` con DP1 a DP9, las fuentes y licencias de las fotos, la comparación de la tarea 9 y lo que la ejecución cambió.
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido (carrito, pedidos, pago, stock, variantes,
  descuentos y turnos: proyectos 10 a 13), y los pasos para el entorno local (migraciones, la carga con `-- --forzar` si corre con
  `NODE_ENV=production`, y que el CMS sale antes que los sitios).
- [x] En el mismo `## Cierre`, **los pasos antes de publicar, a mano en el sitio de Axs cargado en el CMS** (contenido, no migración;
  diseño, 5.7), en este orden: 1) abrir comercios en «Rubros abiertos» del alta (nace cerrado en la base que ya existe); 2) cargar el
  rubro Comercios en la sección de rubros, con sus muestras, lo que trae, el ejemplo y el SEO, y cambiar los textos que nombran
  perfumerías como rubro principal (los de la tarea 8); 3) recién después, marcar Perfumerías como caso de Comercios.
- [x] `docs/arquitectura/overview.md` puesto al día (tarea 9): el cambio toca el modelo de datos y el roadmap.
