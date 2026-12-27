# Tareas: Sitio a medida de un negocio de decants

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits con los proyectos 4 y 4b (D35 del 4b). Cambia
lo que preveía el `README.md` (una rama propia al cerrar el 4b): el trabajo sigue en la línea compartida. Plan comprobado contra el
código en `d7b5ff6`. La base de las comparaciones de Acosta y Casa Benítez es el commit anterior a la tarea 1 de este plan: quien
la empiece lo anota en `decisiones.md`.

**Cambio:** `2027-01-feat-sitio-decants`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` (D1 a D41) y `README.md` de esta carpeta, `CLAUDE.md`,
> `docs/anti-ia-principios.md`, `docs/convenciones.md`, y los planes del 4b
> (`2027-01-feat-molde-perfumerias/tareas.md`, sus «Restricciones globales» y sus DP1 a DP12) y del proyecto 4
> (`2027-01-feat-molde-marca-personal/tareas.md`, «Cómo se capturan los sitios genéricos»), que este continúa.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada una.
> Numeración: las D sin expediente son de este. Las de otro expediente se citan con su carpeta o con el número del proyecto
> («D64 del 4b», «D86 del proyecto 4»). Las DP son las decisiones de este plan.

## Orden con los proyectos 4 y 4b

**Lo que les falta:** al proyecto 4, las tareas 14, 15, 15b y 16; al 4b, la 14 (producción del material de lujo de Casa Benítez)
y la 15 (documentos y verificación). Todo va en la misma línea de commits, una tarea por vez.

**Cada tarea de este plan, con lo que tiene que estar hecho antes:**

| Tareas | Depende de algo sin terminar del 4 o del 4b | Por qué |
|---|---|---|
| 1 a 11 | **No** | Tocan lo compartido que el 4b ya cerró (productos, catálogo, contrato, endpoint) y nada que las tareas pendientes cambien. |
| 12 | **Conviene después de la 15b del 4**, no la espera | La 15b suma el test `cada molde ofrece al menos una paleta oscura` (D86 del 4). Si la 15b ya está, `decantsNoche` entra a ese test sin tocarlo; si no, la 12 sigue y la 15b recorre el molde al llegar (recorre todos, incluidos los que se sumen después). |
| 13 a 16 | **No** | Siguen a la 12 de este plan. |
| 17 | **Después de la 14 del 4b** | Copia `pruebas/lujo/armarManifiesto.mjs` y `traer.mjs` de Casa Benítez, que la 14 del 4b puede corregir en su paso 6, y la pasarela que esa tarea prueba con material real. |
| 18 | **Después de la 17**, y de datos del cliente | Es producción: el cliente elige las botellas y Axs filma (no es trabajo de un agente de código). |
| 19 | **Después de la 16 del 4 y de la 15 del 4b** | Escribe sobre los mismos documentos (`overview.md`, `CLAUDE.md`, `packages/secciones/README.md`). |

**Orden de ejecución propuesto:**

1. Este plan, tareas 1 a 11. **Hito A:** lo compartido listo, Acosta y Casa Benítez probados sin cambio, y las tres exclusivas en el
   CMS.
2. Proyecto 4, tarea 15b (si sigue pendiente). Este plan, tareas 12 a 16. **Hito B:** el sitio se ve en
   `http://localhost:3105/` con sus dos paletas, y la vista previa local con las fotos provisorias (D38).
3. Proyecto 4b, tarea 14. Este plan, tarea 17 (la 18 cuando haya video).
4. Proyecto 4, tareas 14, 15 y 16; proyecto 4b, tarea 15. Este plan, tarea 19 y el cierre.

Las tareas 14 y 15 del 4 no chocan con nada de este plan y pueden ir en cualquier punto del paso 2 o 4.

**Ramas y PR.** Al entregar, los PR se cortan en tramos encadenados (skill `chained-pr`), como el 4b: este plan hasta el hito A,
hasta el hito B, y el resto. Subir y abrir PR lo decide Fabricio.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): 18 tareas de código, de 18 a 27 horas, más la 18, que depende del cliente.
Lo realista está cerca del techo: la 1, la 2, la 4 y la 11 (colección con migración, permisos, contrato compartido, exclusivas con
endpoint) valen cerca de dos cada una. Hito A en unas 14 horas; hito B en unas 22.

## Fases

- **Fase 1, tareas 1 a 5: lo compartido en el CMS.** Campos del producto, marca de las fotos, la regla de publicación, el contrato
  del producto y el catálogo extendido.
- **Fase 2, tareas 6 a 10: lo compartido en las secciones.** La leyenda ilustrativa, los filtros, la ficha, la prueba de que Acosta
  y Casa Benítez no cambian, y la marca de sus fotos generadas.
- **Fase 3, tareas 11 a 13: el molde.** Las exclusivas, el molde con sus paletas y el logo del panel, la plantilla y la carga.
- **Fase 4, tareas 14 a 16: la aplicación.** El sitio, sus tres secciones propias y la pasada entera con capturas.
- **Fase 5, tareas 17 a 19: el lujo y el cierre.**

Cada tarea dice cuánto juicio pide: **mecánico**, **integración**, **diseño** o **producción**. Ningún par tuvo que juntarse: cada
una compila y termina en verde sola.

## Lo que este plan supone del código (comprobado en `d7b5ff6`)

Si al ejecutar una tarea un nombre ya no coincide, se usa el nuevo y se anota en `decisiones.md`; si una pieza falta, la tarea se
detiene y lo informa. Además de lo que el plan del 4b ya supone (su sección del mismo nombre):

- `packages/cms-client/src/catalogo/productos.ts`: `GENEROS`, `FAMILIAS_OLFATIVAS`, sus etiquetas y
  `ETIQUETAS_DE_LOS_FILTROS = { genero, familia }`, que importa `Filtros.tsx` por `@axs/cms-client/claves`.
- `packages/cms-client/src/catalogo/claves.ts`: `TIPOS_DE_SECCION = [...TIPOS_DE_CATALOGO, ...TIPOS_DE_SABRINA, ...TIPOS_DE_LUJO]`;
  `CLAVES_DE_MOLDE = ["sabrina", "marcaPersonal", "perfumes", "casaBenitez"]`; las familias `imagenYTexto`, `frase`, `pasos` y
  `ofertas` existen. Las exclusivas de Sabrina viven en `catalogo/sabrina/` (`claves.ts`, `esquemas.ts`, `molde.ts`), sus bloques
  en `apps/cms/src/secciones/bloques/sabrina/` y sus componentes en `sites/influencers/sabrina/components/`. El destino de una
  acción de sección es un `TipoDeSeccion` (`AccionSeccionSchema`).
- `catalogo/moldes.ts`: `Molde` con `material?: MaterialDeLujo`; `armarMolde` rechaza una sección de lujo sin material. `PLANTILLAS`
  es `Partial<Record<ClaveMolde, Plantilla>>` (marca personal y perfumes).
- `src/contrato.ts`: `ProductoSchema` (sin las claves nuevas; `genero` y `familia` con `claveConEtiqueta`, no nulos),
  `SeccionDeCatalogoSchema` (`mostrarFiltros`, `textos` con `TEXTOS_DE_LA_FICHA`), `SeccionSchema`, `AjustesSchema` (con
  `cabecera.logo` y `textosDePrecios`).
- `packages/secciones`: `catalogo/catalogo/` (`partes.tsx` con `MINIMO_PARA_FILTROS = 9`, `filtrosDe`, `filtrar`, `Filtro`;
  `Filtros.tsx`, `Grilla.tsx`, `Lista.tsx`, `TarjetaDeProducto.tsx`, `FichaDeProducto.tsx`, `DatosDelProducto.tsx`);
  `enlaces.ts` con `mensajeDeConsultaPara(plantilla, producto, presentacion)` y `accionDeConsulta`; `lujo/tipos.ts`
  (`MaterialDePasarela` con `poster`, `entrada`, `giro`, `salida`); `paletas/casaBenitez.ts` como modelo; `tests/paletas.test.ts`
  (la matriz de D83 del 4 sobre `PALETAS_DEL_CATALOGO`, que hoy suma a mano `MOLDES.casaBenitez.paletas`) y
  `tests/soporte/contraste.ts` (`luminancia`, `contraste`, `oklchDe`).
- `apps/cms`: `collections/Productos.ts` (`fotoDelClienteDelProducto`, `productoVisibleConFoto`; `genero` y `familia` con
  `required: true`), `collections/Medios.ts`, `collections/archivosDeClienta.ts` (`impedirBorrarArchivoEnUso`),
  `secciones/archivosEnUso.ts` (`rutasDeArchivo`, `rutasQueUsan`, `sitioUsaArchivo`), `secciones/vistaPrevia/avisos.ts`
  (`lugarDe`, `avisosDeVistaPrevia`), `secciones/ajustes.ts` (`soloEnUnMoldeGenerico`, `TIPOS_CON_PRECIO`, la «Imagen al
  compartir» en `campoImagen("imagen", false)`), `secciones/contrato/comunes.ts` (`ContextoDeArmado` con `ahora`, `vistaPrevia`,
  `clientaId`, `productos`; `aMedioOSilueta`), `secciones/bloques/catalogo.ts` (`BLOQUE_CATALOGO`, `aContratoCatalogo`),
  `secciones/bloques/deProductos.ts` (`camposDeLaConsulta`, `TEXTOS_DE_LA_FICHA`), `secciones/productosDelSitio.ts`,
  `secciones/reglas/` (`publicacion.ts` con `LISTAS_CON_MINIMO`; `contexto.ts` con `ContextoDePublicacion`), `permisos/motor.ts`
  (`puede(persona, permiso)`), `panel/vistas/Biblioteca.tsx`, `panel/campos/CeldaDeMiniatura.tsx`, `panel/textos.ts`
  (`TEXTOS_DEL_PANEL`), `seed/muestra.ts` (`fotoDeProducto`, `asegurarCliente`, `asegurarProductos`, `asegurarFotoConNombre`,
  `seccionParaPayload`, `OPCIONES_DEL_SISTEMA`), `seed/casaBenitez.ts` (`cargarElSitioDeCasaBenitez`), `tests/soporte/moldeSinTipo.ts`
  (`conLosTiposEnElMolde`, `conElMoldeCambiado`). Las últimas migraciones son `20261220_014226_lujo_valores` y
  `20261220_014227_lujo_bloques`, con `comprobarQueNingunaFilaUsaLosValoresNuevos` (D55 del 4).
- `sites/perfumerias/casa-benitez/`: la aplicación modelo (lista de archivos en la tarea 14).
- `.superpowers/sdd/` entera está fuera de git (`.superpowers/sdd/.gitignore` con `*`): el brief, las fotos provisorias de
  `.superpowers/sdd/decants/fotos-provisorias/` (diez WebP 4:5 de 1600 x 2000 con nombre `<casa>-<perfume>.webp`, y `fuentes.md`).

## Restricciones globales

Valen las del plan del 4b («Restricciones globales» de su `tareas.md`), con estos cambios y agregados:

- **Ninguna dependencia nueva.** DM Serif Display y Hanken Grotesk con `next/font/google`. `ffmpeg` es de la computadora de Axs.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 y 3103 Sabrina, 3104 Casa Benítez y **3105 este
  sitio** (D34). Nunca 3001, 3002, 4001, 4002, 4010, 4101, 4102 ni 4103, tampoco por omisión: todo `next start` lleva
  `CMS_URL=http://localhost:3101` en la misma línea.
- **Bases:** solo `axs_verif_*`, con `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_<nombre>` explícito en la línea, y
  borradas al terminar. El CMS de verificación siempre corre con `PAYLOAD_SERVER_URL=http://localhost:3101`, y para la vista previa
  de este sitio con `URL_BASE_DE_VISTA_PREVIA=http://localhost:3105`. Las cargas con `MEDIA_DIR=<carpeta de mktemp -d>`. Ningún
  `.env` se lee.
- **Las fotos provisorias nunca entran al repo ni se publican** (D35). Ningún test ni build las pide. Toda tarea que corre la carga
  termina con `git status --short` sin archivos de imagen nuevos, y la 13 suma un test que lo fija.
- **Migraciones** (D15, D39 del 4b): una por tabla tocada, cada una con su `down()` que se niega a perder datos y dice cuántos
  (patrón de D53 y D55 del 4b). Un valor nuevo de un enumerado se agrega en una migración y se usa en otra. Toda tarea con migración
  suma la suya a las listas de `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts` (revierten en orden inverso y
  vuelven a aplicar), amplía `TABLAS_DE_LOS_BLOQUES` con sus bloques, revisa la migración generada con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados, y la aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`.
  Después, `migrate:create` dice «No schema changes detected».
- **Lo compartido no cambia para Acosta ni Casa Benítez** (sección 3 del diseño): toda clave nueva del contrato llega siempre (nula
  o lista vacía) y sus valores por defecto son el comportamiento de hoy. La tarea 9 lo prueba; toda tarea que toque
  `packages/secciones` o `packages/cms-client` corre además la comparación de Sabrina (`compararCapturas.mjs --veredicto` contra
  `e0a53ed`, 1440 y 390): «Pasa».
- **Ninguna foto marcada como generada entra en una sección**, en la foto de prueba ni junto al número de botella (sección 16).
- **Ningún componente escribe un texto, un color ni una fuente**, tampoco un `aria-label` (los detectores `sinTextosEscritos` y
  `sinColoresEscritos` de cada paquete y del sitio). Las uniones de listas con `Intl.ListFormat("es-AR")`, como los precios con
  `Intl.NumberFormat`.
- **Permisos:** ninguno nuevo. Desmarcar una foto generada pregunta por `clientas.editar` con `puede(...)`, nunca por un rol. Los
  nombres de perfil solo en `apps/cms/tests/soporte/fabricas.ts`.
- **Lo que busca el visitante se ve sin JavaScript** (D69 del 4, D47 del 4b), y botones llenos con `BotonDeAccion` `principal`.
- **Tareas de diseño:** siguen `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`, y terminan con capturas con
  `capturar.mjs` (procedimiento del proyecto 4) en `.superpowers/sdd/capturas/decants/<tarea>/`, que Fabricio aprueba antes de
  fusionar.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra. `pnpm test` corre los paquetes de a uno
  (D76 del 4b) y necesita `docker compose -f apps/cms/docker-compose.yml up -d`. Una prueba suelta:
  `pnpm --filter <paquete> exec vitest run <archivo>`.
- **Textos:** sin raya (—) en nada visible ni en estos documentos; voseo; en lo visible se dice «cliente».
- Commits convencionales en español, sin firmas ni co-autoría, por ruta (`git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`).
  Sin `git push`. Sin documentos `odd/`.

## Foco de revisión

1. **Un catálogo con `ocultar` donde ningún producto tiene precio** (los diez cargados solo con «decant de 10 ml» sin monto): el
   endpoint no entrega ninguno, y la regla de publicación del catálogo cuenta los que el público vería con esa opción, así que el
   sitio no se publica con un catálogo vacío. Tarea 5.
2. **La casa escrita de varias formas** («Lattafa», «lattafa », «LATTAFA», «Láttafa»): un solo valor en el filtro, con la escritura
   del primero en el orden del panel, y elegirlo muestra los cuatro. «Al Haramain» y «Al-Haramain» son dos casas (sin tildes ni
   mayúsculas, no sin guiones). Tarea 7.
3. **El número de botella con otra forma:** «b 07» se guarda «B07»; «» se guarda nulo y no es error; «B007A» se rechaza con el
   mensaje; pasar de «B07» a «b07» no cuenta como cambio de botella. Tarea 1.
4. **La prueba sin número y el número sin prueba:** con foto de prueba y sin número, la leyenda dice solo «El decant junto a la
   botella de la que sale.» (nunca «Botella null» ni «Botella {numero}»); con número y sin foto, no se dibuja nada de la prueba. Tarea 8.
5. **Una foto de prueba ajena o marcada guardada saltando los hooks** (API local con `overrideAccess`, o marcada en la base): el
   endpoint, la vista previa y la vista al costado no la entregan. Tarea 4.

## Decisiones del plan

- **DP1. Claves de las exclusivas** (D16): `TIPOS_DE_DECANTS = ["decantsQueEs", "decantsComoPedir", "decantsCombos"]` en
  `packages/cms-client/src/catalogo/decants/claves.ts`, con `VARIANTES_DE_DECANTS` (`decantsQueEs`: `fotoYExplicacion`, `definicion`;
  `decantsComoPedir`: `pasos`; `decantsCombos`: `porOcasion`), `FAMILIAS_DE_DECANTS` (`fotoYExplicacion` imagenYTexto, `definicion`
  frase, `pasos` pasos, `porOcasion` ofertas) y `ETIQUETAS_DE_DECANTS` («Qué es un decant», «Cómo pedir», «Combos»), con la forma de
  `catalogo/sabrina/claves.ts`. `TIPOS_DE_SECCION` pasa a catálogo, Sabrina, decants, lujo.
- **DP2. Vocabulario de producto** en `catalogo/productos.ts` (sale por `@axs/cms-client/claves`): `MOMENTOS = ["dia", "noche"]`,
  `ESTACIONES = ["primavera", "verano", "otono", "invierno"]`, `ETIQUETAS_DE_MOMENTO`, `ETIQUETAS_DE_ESTACION`,
  `GRUPOS_DE_FILTROS = ["genero", "familia", "casa", "momento", "estacion"]` (`GrupoDeFiltro`), `ETIQUETAS_DE_LOS_FILTROS` como
  `Record<GrupoDeFiltro, string>`, `MAXIMO_DE_NOTAS_SIMPLES = 3`, `FORMATO_DE_NUMERO_DE_BOTELLA = /^[A-Z]{1,3}[0-9]{1,4}$/`,
  `MINIMO_PARA_FILTROS = 9` (se muda desde `partes.tsx`), y dos funciones puras que comparten el CMS y el paquete:
  `claveDeComparacion(texto: string): string` (sin espacios a los lados, minúscula `es-AR`, sin tildes: `normalize("NFD")` sin las
  marcas combinantes; la ñ queda) y `normalizarNumeroDeBotella(texto: string): string | null` (mayúsculas, sin ningún espacio;
  vacío da `null`). Toda comparación de notas y de casas pasa por `claveDeComparacion`; nadie la reescribe.
- **DP3. Lo que el molde decide** (D36): `Molde` suma tres campos opcionales: `ofreceLogo?: true` (sección 14),
  `generoYFamiliaOpcionales?: true` y `minimoParaFiltros?: number` (sin él, `MINIMO_PARA_FILTROS`). `armarMolde` rechaza un
  `minimoParaFiltros` que no sea entero de 2 o más. Solo `MOLDE_DECANTS` los declara (`true`, `true`, `6`).
- **DP4. Género y familia** (precisa D14 con D36): la colección los deja sin `required` y una regla de cada guardado los pide
  salvo que el molde del sitio del cliente declare `generoYFamiliaOpcionales`; un cliente sin sitio los necesita. Mensajes, con
  `path` en el campo: `Elegí el género del perfume.` y `Elegí la familia olfativa del perfume.` La descripción del panel queda
  `Sin este dato, el perfume no aparece al filtrar por género.` (y «por familia»): sin el «Opcional.» del diseño, porque para los
  moldes genéricos no lo es.
- **DP5. El mínimo de los filtros viaja en el contrato:** `ContextoDeArmado` suma `molde?: ClaveMolde` (los tres llamadores lo
  pasan; sin él, el mínimo de siempre) y `SeccionDeCatalogoSchema` suma `minimoParaFiltros: number`. El componente no conoce el
  molde. La descripción de `mostrarFiltros` en el panel pasa a `Los filtros se ven cuando el catálogo tiene productos suficientes
  para que sirvan.`
- **DP6. Mensaje de consulta:** `mensajeDeConsultaPara(plantilla: string, valores: { producto: string; casa: string; presentacion: string }): string`
  y `accionDeConsulta(accion, plantilla, valores)` reemplazan a las de hoy (todos sus llamadores en la misma tarea); un mensaje sin
  `{casa}` da el mismo texto que antes. Los combos: `mensajeDeConsultaDeCombo(plantilla: string, combo: string): string`.
- **DP7. Dónde se usa una foto:** `lugaresDondeSeUsaLaFoto(req: PayloadRequest, id: number): Promise<string[]>` en
  `apps/cms/src/secciones/archivosEnUso.ts`, con `sitioUsaArchivo`/`rutasQueUsan` y `lugarDe` (las mismas que la guardia y la
  línea «en uso en …» de la biblioteca) más la foto de prueba de los productos («<nombre>, foto de prueba»). No cuenta la foto 1 de
  un producto. La usa la regla de marcar (tarea 2); la guardia de borrar sigue con su consulta (tarea 1).
- **DP8. La foto de prueba en el armado:** `aMedioDePrueba(imagen: unknown, contexto: ContextoDeArmado): Medio | null` en
  `contrato/comunes.ts`: nulo si no está poblada, si es de otro cliente o si está marcada. Nunca silueta.
- **DP9. Textos de las fotos:** `AjustesSchema.textosDeFotos: { ilustrativa: string; ilustrativaDetalle: string }`, con el grupo
  `textosDeFotos` de `ajustes.ts` y su condición `TIPOS_CON_PRODUCTOS` (`catalogo`, `destacados`, `promociones`,
  `pasarelaDeProductos`, `productoEstrella`), como `TIPOS_CON_PRECIO` (D32 del 4b). Topes 24 y 120.
- **DP10. La leyenda:** `LeyendaIlustrativa(props: { textos: Ajustes["textosDeFotos"]; conDetalle?: boolean }): ReactNode` en
  `packages/secciones/src/basicos/LeyendaIlustrativa.tsx`, un `<p>` hermano de la caja de la foto, nunca dentro.
- **DP11. Los filtros:** en `partes.tsx`, `Filtro = Readonly<Partial<Record<GrupoDeFiltro, string>>>` (sin clave es «Todos»),
  `valoresDelProducto(producto: Producto, grupo: GrupoDeFiltro): string[]`,
  `filtrosDe(seccion): { grupo: GrupoDeFiltro; opciones: OpcionDeFiltro[] }[] | null` en el orden de `seccion.gruposDeFiltros`, y
  `filtrar(productos, filtro)`.
- **DP12. La pasarela de decants entra al molde con su material** (tarea 18): `armarMolde` rechaza la pasarela sin claves de
  material, y las claves son las botellas que el cliente todavía no eligió. Hasta entonces `MOLDE_DECANTS` no la lista; las tareas
  de código dejan todo listo para sumarla.
- **DP13. Datos de prueba:** `packages/cms-client/src/fixtures/decants.ts` con `PRODUCTOS_DE_DECANTS` (diez perfumes inventados de
  casas inventadas, D33, con notas simples, «para cuándo», algunos con número de botella, presentaciones «decant de 5 ml», «decant de
  10 ml» con y sin monto y «frasco cerrado de 100 ml»), `contenidoDeDecants` (el sitio publicado de prueba, nombre «Botella
  Abierta», que no es ninguno de los que baraja el cliente) y `seccionesDeMuestraDeDecants`, `seccionesMinimasDeDecants`,
  `seccionesMaximasDeDecants`, `seccionesSinFotosDeDecants`, reexportados por `fixtures/index.ts`.

### Mensajes

Los de la sección 21 del diseño, exactos. Además:

| Caso | `path` | Mensaje |
|---|---|---|
| Género vacío en un molde que lo pide | `genero` | `Elegí el género del perfume.` |
| Familia vacía en un molde que la pide | `familia` | `Elegí la familia olfativa del perfume.` |
| Revertir con datos | n/a (`Error` en `down()`) | `No se puede revertir «<migración>»: <n> <filas> tienen datos que se perderían (<qué>). Cambialos a mano antes de revertir: la migración no borra nada.` |
| «Combos» sin ninguno que entregar | aviso de la vista previa | `«Combos» no muestra nada: todos tienen algún perfume inactivo.` |
| Sin carpeta de fotos provisorias | consola de la carga | `Sin fotos provisorias en <carpeta>: el sitio de decants se carga con los productos de prueba.` |

---

## Fase 1: lo compartido en el CMS

### Task 1: El vocabulario y los campos nuevos de `productos`

**Juicio:** integración. Depende de: nada pendiente.

**Files:**
- Modify: `packages/cms-client/src/catalogo/productos.ts` (DP2), `catalogo/index.ts`; `packages/secciones/src/catalogo/catalogo/partes.tsx`
  (importa `MINIMO_PARA_FILTROS` de `cms-client`; sin otro cambio)
- Modify: `apps/cms/src/collections/Productos.ts` (los campos de la sección 6.1 en el orden del panel de esa sección, la descripción
  común de la foto de prueba y el número; `fotoDelClienteDelProducto` también para `imagenDePrueba`)
- Modify: `apps/cms/src/collections/archivosDeClienta.ts` (`impedirBorrarArchivoEnUso` cuenta `imagenDePrueba`)
- Create: migración `<fecha>_decants_productos` (sección 6.5, punto 1: columnas `para_cuando_frase`, `numero_de_botella`,
  `imagen_de_prueba_id` con `ON DELETE SET NULL`, las tablas `productos_notas_simples`, `productos_para_cuando_momentos`,
  `productos_para_cuando_estaciones`, y `genero` y `familia` sin `NOT NULL`; la colección los sigue pidiendo hasta la tarea 4)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `apps/cms/tests/soporte/fabricas.ts` (`crearProducto`
  acepta los campos nuevos)
- Modify (migraciones): `mudanza-de-contenido.test.ts`, `migracion-marca-personal.test.ts` si la tabla los toca
- Create: `apps/cms/tests/integracion/productos-de-decants.test.ts`, `packages/cms-client/tests/productos.test.ts` (o el archivo
  donde hoy se prueban las etiquetas de género)

**Interfaces:**
- Produces: DP2 entero. `ETIQUETAS_DE_MOMENTO = { dia: "Día", noche: "Noche" }`; `ETIQUETAS_DE_ESTACION = { primavera: "Primavera",
  verano: "Verano", otono: "Otoño", invierno: "Invierno" }`; `ETIQUETAS_DE_LOS_FILTROS` suma `casa: "Casa"`, `momento: "Momento"`,
  `estacion: "Estación"`.
- Produces, en `Productos.ts`: `notasSimples` (array, `maxRows: 3`, `nota` de 1 a 24 que se guarda con `trim` y en minúscula
  `es-AR`), `paraCuando` (grupo: `momentos` y `estaciones` como `select` `hasMany`, `frase` de hasta 60 sin raya), `numeroDeBotella`
  (texto de hasta 8, `beforeValidate` con `normalizarNumeroDeBotella`, `validate` con el formato), `imagenDePrueba` (`upload` a
  `medios`). Hooks nuevos: `notasSimplesSinRepetir` y `cambiarDeBotellaPideOtraFoto` (`beforeChange`, sobre el producto resultante:
  si `normalizarNumeroDeBotella` del nuevo difiere del original y `imagenDePrueba` sigue siendo el mismo id no nulo, rechaza).
- La guardia: además de lo de hoy, `payload.count({ collection: "productos", where: { imagenDePrueba: { equals: id } } })`.

- [x] **Step 1: Confirmar los nombres** de «Lo que este plan supone del código» y anotar el commit base en `decisiones.md`.
- [x] **Step 2: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - `los campos nuevos se guardan y se leen por REST y por la API local`.
  - Foco 3, entero: `el número de botella se guarda en mayúsculas y sin espacios`, `vacío se guarda nulo`, `con otra forma se rechaza
    con el mensaje de la etiqueta`, `pasar de B07 a b07 no cuenta como cambio de botella`.
  - `una nota repetida sin mayúsculas ni tildes se rechaza: Esa nota ya está en la lista.` («Vainilla» y «vainilla »), `las notas se
    guardan en minúscula y sin espacios a los lados`, `una cuarta nota no se guarda`.
  - `una frase con raya se rechaza`.
  - `cambiar el número con la misma foto de prueba se rechaza; con otra foto, o sin foto, pasa`.
  - `la foto de prueba de otro cliente se rechaza` (el mensaje de la foto ajena de hoy).
  - `una foto usada como prueba no se borra`.
  - `revertir la migración con un producto que tiene notas simples se niega y dice cuántos`, `con un género nulo también`, `sin datos
    nuevos revierte y vuelve a poner NOT NULL`.
  - En `cms-client`: `claveDeComparacion iguala mayúsculas, tildes y espacios pero no la ñ ni los guiones`, `cada momento y estación
    tiene etiqueta sin raya`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Migración contra `axs_verif_decants_productos`: aplicar, revertir, aplicar.
- [x] **Step 5: Verde y suite completa** (`pnpm test`).
- [x] **Step 6: Validar rompiendo:** comparar notas sin `claveDeComparacion`; no normalizar el número antes de comparar (falla «B07 a
  b07»); la guardia sin la consulta de `imagenDePrueba`; el `down()` sin la comprobación.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): los campos de decants en productos`

---

### Task 2: La marca «Generada con IA» en las fotos

> **Corrección (D42):** la casilla se llama `esIlustrativa`, con el rótulo «Foto ilustrativa (generada con IA o de
> un tercero)», y la línea bajo la miniatura dice «Ilustrativa». Donde esta tarea y las siguientes dicen `esGenerada`
> o «Generada con IA», se lee así. Lo que la regla hace no cambia.

**Juicio:** integración, de riesgo alto (una regla de permiso sobre datos de todos los clientes). Depende de: la 1 de este plan.

**Files:**
- Modify: `apps/cms/src/collections/Medios.ts` (`esGenerada`, casilla, `defaultValue: false`, rótulo «Generada con IA»; los dos
  hooks), `apps/cms/src/collections/Productos.ts` (la regla de la foto de prueba real)
- Modify: `apps/cms/src/secciones/archivosEnUso.ts` (DP7)
- Modify: `apps/cms/src/panel/vistas/Biblioteca.tsx`, `panel/campos/CeldaDeMiniatura.tsx`, `panel/textos.ts` (`TEXTOS_DEL_PANEL`
  suma «Generada con IA»): la línea debajo de la miniatura de cada foto marcada, en la biblioteca y en el selector
- Create: migración `<fecha>_decants_medios` (`es_generada boolean NOT NULL DEFAULT false`; su `down()` se niega si alguna foto
  está marcada y dice cuántas)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `apps/cms/tests/soporte/fabricas.ts` (`crearMedio`
  acepta `esGenerada`, si la fábrica de fotos existe con otro nombre se usa esa)
- Create: `apps/cms/tests/integracion/fotos-generadas.test.ts`, `apps/cms/tests/unitarios/panel/biblioteca-generadas.test.tsx` (o
  donde hoy se prueba la biblioteca)

**Interfaces:**
- Consumes: `lugaresDondeSeUsaLaFoto` (DP7, la crea esta tarea); `puede(persona, "clientas.editar")`.
- Hooks de `medios` (`beforeChange`): `soloAxsDesmarcaLaGenerada` (de `true` a `false` sin `clientas.editar`: `Solo Axs puede
  desmarcar «Generada con IA».`); `noSeMarcaUnaFotoEnUso` (de `false` a `true` con algún lugar: `Esta foto se usa en «<lugar>».
  Sacala de ahí antes de marcarla como generada.`, con el primero). En `productos`: `fotoDePruebaReal` (`La foto de prueba tiene
  que ser real. Esa está marcada como generada con IA.`).

- [x] **Step 1: Tests, en rojo:**
  - `una persona del cliente enciende la marca y no la apaga` (sin cambio en la base), `Axs la apaga`.
  - `marcar una foto que usa una sección se rechaza y nombra la sección`, `marcar una foto de prueba se rechaza y nombra el producto`,
    `marcar la foto 1 de un producto pasa`, `marcar la imagen al compartir se rechaza`.
  - `un producto no guarda como prueba una foto marcada`.
  - `toda foto de antes queda sin marcar` (después de la migración).
  - `la biblioteca y el selector dicen Generada con IA debajo de la miniatura de una foto marcada, y nada en una sin marcar`.
  - `revertir con una foto marcada se niega y dice cuántas`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración contra `axs_verif_decants_medios`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** preguntar por un rol en lugar del permiso (falla el test de Axs con un perfil propio que tenga
  `clientas.editar`); contar la foto 1 como lugar; omitir la imagen al compartir en DP7.
- [x] **Step 6: Mirar en el panel** (CMS en 3101 sobre `axs_verif_decants_medios` con la carga): la línea en la biblioteca y en el
  selector de la foto de un producto. Capturas en `.superpowers/sdd/capturas/decants/tarea-2/`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): la marca de foto generada con IA y quién la cambia`

---

### Task 3: Ninguna foto ilustrativa fuera de la foto de un producto, al publicar

**Juicio:** integración. Vale para todo molde (D9). Depende de: la 2 de este plan.

**Files:**
- Modify: `apps/cms/src/secciones/reglas/contexto.ts` (`ContextoDePublicacion` suma `fotosIlustrativas?: ReadonlySet<number>`, que
  `armarContextoDePublicacion` llena con las fotos marcadas que nombra el sitio, en una sola consulta)
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (`reglaDeLasFotosIlustrativas`, en `incumplimientosDePublicacion`)
- Modify: `apps/cms/src/secciones/vistaPrevia/avisos.ts` (el mismo texto como aviso de la vista al costado, antes de publicar)
- Modify: `apps/cms/tests/unitarios/secciones/reglasDePublicacion.test.ts`, `avisos.test.ts`
- Create: `apps/cms/tests/integracion/publicar-sin-fotos-ilustrativas.test.ts`

**Interfaces:**
- `reglaDeLasFotosIlustrativas(datos: Record<string, unknown>, contexto: ContextoDePublicacion): Incumplimiento[]`: recorre los
  campos de foto del sitio (`referenciasDe` sobre `CAMPOS_DEL_SITIO`, D45: secciones visibles y ocultas, y ajustes) y por cada id en
  `contexto.fotosIlustrativas` da `«<sección>» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.`, con
  `<sección>` de `lugarDe`. Sin el dato, ninguna (la barrera que no falla es la del endpoint para la foto de prueba).

- [x] **Step 1: Tests, en rojo:** `un sitio con una foto ilustrativa en una sección no se publica`, en un molde de marca personal, en
  uno de perfumes y en `casaBenitez` (`conLosTiposEnElMolde` donde haga falta); `con una sección oculta que la usa, tampoco`; `con
  la imagen al compartir ilustrativa, tampoco`; `la vista al costado lo avisa antes de publicar`; `un sitio sin fotos marcadas se publica
  como hoy`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** saltear las secciones ocultas; no mirar los ajustes.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): ningún sitio se publica con una foto ilustrativa en una sección`

---

### Task 4: El producto extendido en el contrato

**Juicio:** integración, de riesgo alto (cambia el contrato que consumen los sitios que ya existen). Depende de: las 1 y 2 de este
plan.

**Files:**
- Modify: `packages/cms-client/src/contrato.ts` (`ProductoSchema`, sección 11), `src/tipos.ts`, `catalogo/moldes.ts` (DP3:
  `generoYFamiliaOpcionales`; `ofreceLogo` y `minimoParaFiltros` también, para que el tipo cambie una sola vez)
- Modify: `apps/cms/src/collections/Productos.ts` (DP4: `genero` y `familia` sin `required`, la regla `generoYFamiliaSegunElMolde`
  y su descripción)
- Modify: `apps/cms/src/secciones/contrato/productos.ts` y `contrato/comunes.ts` (las claves nuevas; `imagenIlustrativa`;
  `aMedioDePrueba`, DP8), `apps/cms/src/secciones/productosDelSitio.ts` (poblar `imagenDePrueba` y `esGenerada` de las dos fotos)
- Modify: `packages/secciones/src/enlaces.ts` (DP6) y sus llamadores (`catalogo/`, `destacados/`, `promociones/`, `lujo/pasarela/`),
  `apps/cms/src/secciones/bloques/deProductos.ts` (la descripción del mensaje nombra `{casa}`)
- Modify: los componentes que leen `producto.genero` o `producto.familia` para que acepten nulo: `catalogo/catalogo/partes.tsx`
  (`filtrar`: un producto sin el dato solo pasa con «Todos»), `TarjetaDeProducto.tsx` (sin familia, nada), `lujo/pasarela/` (sin
  género ni familia, no los dibuja). El diseño de lo nuevo va en las tareas 6 a 8.
- Modify: `packages/cms-client/src/fixtures/perfumes.ts`, `fixtures/casaBenitez.ts` (cada producto con `notasSimples: []`,
  `paraCuando: { momentos: [], estaciones: [], frase: null }`, `numeroDeBotella: null`, `imagenIlustrativa: false`,
  `imagenDePrueba: null`)
- Modify: `packages/cms-client/tests/contrato.test.ts`, `packages/secciones/tests/acciones.test.ts`,
  `apps/cms/tests/integracion/endpoint-contenido.test.ts`, `vista-previa.test.ts`, `vista-en-vivo.test.ts`, `armarContenido.test.ts`
- Create: `apps/cms/tests/integracion/producto-extendido-en-el-contrato.test.ts`

**Interfaces:**
- `ProductoSchema` suma, siempre presentes: `genero` y `familia` `.nullable()`; `notasSimples: z.array(z.string()).max(3)`;
  `paraCuando: { momentos: { clave, etiqueta }[]; estaciones: { clave, etiqueta }[]; frase: string | null }` (las etiquetas de DP2, en
  el orden de `MOMENTOS` y `ESTACIONES`, no en el de carga); `numeroDeBotella: string | null`; `imagenIlustrativa: boolean` (la foto 1
  es un medio marcado); `imagenDePrueba: MedioSchema.nullable()`.
- `generoYFamiliaSegunElMolde`: busca el sitio del cliente del producto (`sitios` con `clienta` igual, `limit: 1`) y su molde en
  `MOLDES`; con `generoYFamiliaOpcionales`, deja pasar nulos.

- [x] **Step 1: Tests, en rojo:**
  - `un producto de un cliente con sitio genérico no se guarda sin género` (y sin familia), `uno de un cliente cuyo molde lo declara
    opcional, sí` (`conElMoldeCambiado("casaBenitez", { generoYFamiliaOpcionales: true }, ...)`), `uno de un cliente sin sitio, no`.
  - `el contrato trae las claves nuevas aunque el producto no tenga datos` (Acosta).
  - `imagenIlustrativa llega verdadero con la foto 1 marcada y falso con silueta`.
  - Foco 5, entero: `una foto de prueba marcada no sale aunque se haya guardado saltando el hook`, `una de otro cliente tampoco`, en lo
    publicado, la vista previa y la vista al costado.
  - `los momentos y estaciones llegan con su etiqueta y en el orden del vocabulario`.
  - En el paquete: `el mensaje con {casa} dice la casa: Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.`,
    `un mensaje sin {casa} da el mismo texto que antes`; `un producto sin género no aparece al elegir un género y sí con Todos`; `la
    tarjeta sin familia no deja un hueco`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»).
- [x] **Step 5: Validar rompiendo:** `aMedioDePrueba` sin mirar la marca; sin mirar el cliente; la regla de género sin el molde
  (pide siempre o nunca); `{casa}` reemplazado solo la primera vez.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat: el producto suma notas simples, para cuándo y la foto de prueba en el contrato`

---

### Task 5: El catálogo extendido y los textos de las fotos en el CMS

**Juicio:** integración. Depende de: la 4 de este plan.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/catalogo.ts` (`gruposDeFiltros`: `select` `hasMany` ordenado de 1 a 3 con
  `GRUPOS_DE_FILTROS`, por defecto `genero`, `familia`, sin repetir; `presentacionesSinPrecio`: `aConsultar` u `ocultar`, por defecto
  `aConsultar`; los textos `paraCuando` (24, «Para cuándo»), `botella` (24, «Botella {numero}», tiene que llevar `{numero}`) y
  `prueba` (80, «El decant junto a la botella de la que sale.»); la descripción de DP5)
- Modify: `apps/cms/src/secciones/contrato/productos.ts` (con `ocultar`, una presentación sin monto no llega y un producto sin
  ninguna con monto no llega a esta sección), `contrato/comunes.ts` (`ContextoDeArmado.molde`, DP5), los tres llamadores que arman
  (`contenidoPublicado.ts`, `vistaPrevia/leerBorrador.ts`, `vistaPrevia/enVivo.ts`)
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` y `reglas/contexto.ts` (la regla del catálogo cuenta los productos que el
  público vería con la opción del bloque), `reglas/cadaGuardado.ts` (el texto de la botella con `{numero}`: el mensaje de la sección
  21)
- Modify: `apps/cms/src/secciones/ajustes.ts` (DP9, con sus textos de partida de la sección 15), `vistaPrevia/leerBorrador.ts`
  (`REEMPLAZOS.textosDeFotos`)
- Modify: `packages/cms-client/src/contrato.ts` (`SeccionDeCatalogoSchema` suma `gruposDeFiltros` y `minimoParaFiltros`; sus
  `textos` suman `paraCuando`, `botella`, `prueba`; `AjustesSchema.textosDeFotos`), los fixtures de Sabrina, marca personal, perfumes y
  Casa Benítez (los valores de partida)
- Create: migración `<fecha>_decants_catalogo` (sección 6.5, punto 3, en `sitios` y `_sitios_v`: la tabla de `gruposDeFiltros` del
  bloque con `genero` y `familia` para cada catálogo que ya existe, en ese orden; la columna `presentaciones_sin_precio` en
  `aConsultar`; las tres columnas de textos con su texto de partida; las dos de `textos_de_fotos`. Su `down()` se niega si algún
  catálogo tiene otros grupos, `ocultar` o textos distintos de los de partida, y dice cuántos)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, los tests de migraciones
- Create: `apps/cms/tests/integracion/catalogo-extendido.test.ts`

**Interfaces:**
- `aContratoCatalogo(bloque, contexto)` suma `gruposDeFiltros` (la lista guardada), `minimoParaFiltros`
  (`MOLDES[contexto.molde]?.minimoParaFiltros ?? MINIMO_PARA_FILTROS`) y los textos.
- `presentacionesSinPrecio` no viaja.

- [x] **Step 1: Tests, en rojo:**
  - `un catálogo de antes queda con género y familia y a consultar` (después de la migración), `y su contenido no cambia salvo las
    claves nuevas`.
  - `con ocultar, la presentación sin monto no llega y el producto sin ninguna con monto tampoco`, `con a consultar llega con A
    consultar`.
  - Foco 1, entero: `un catálogo visible con ocultar y ningún producto con precio no se publica`.
  - `cuatro grupos no se guardan`, `un grupo repetido no se guarda`, `el orden guardado es el orden del contrato`.
  - `el texto de la botella sin {numero} se rechaza con su mensaje`.
  - `minimoParaFiltros llega 9 en Acosta y el del molde cuando lo declara` (`conElMoldeCambiado`).
  - `los textos de las fotos se piden en un molde con productos y no en uno de Sabrina`.
  - `revertir con un catálogo en ocultar se niega y dice cuántos`.
- [x] **Step 2: Correrlos y verlos fallar.** (RED observado solo en los tests de `cms-client`, con sus fuentes guardadas aparte: 2 en rojo; los del
  CMS se escribieron antes del código pero no se corrieron en rojo, y cada regla se validó rompiéndola, paso 5.)
- [x] **Step 3: Implementar.** Migración contra `axs_verif_decants_catalogo`, con Acosta y Casa Benítez cargados antes de migrar:
  aplicar, revertir, aplicar.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»).
- [x] **Step 5: Validar rompiendo:** aplicar `ocultar` en el sitio en lugar del endpoint (falla el test del endpoint); contar en la
  regla de publicación los productos sin precio; la migración sin los grupos de los catálogos existentes.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): el catálogo elige sus filtros y oculta lo que no tiene precio`

---

## Fase 2: lo compartido en las secciones

### Task 6: La leyenda «Imagen ilustrativa» en toda sección con productos

**Juicio:** diseño. Depende de: la 5 de este plan.

**Files:**
- Create: `packages/secciones/src/basicos/LeyendaIlustrativa.tsx` (DP10); Modify: `basicos/index.ts`
- Modify: `catalogo/catalogo/TarjetaDeProducto.tsx`, `catalogo/catalogo/Lista.tsx` si dibuja la foto, `catalogo/destacados/`,
  `catalogo/promociones/`, `lujo/pasarela/PasarelaEstatica.tsx` y la versión estática del producto estrella cuando caen a la foto del
  CMS: debajo de la foto, la leyenda corta cuando `producto.imagenIlustrativa`
- Create: `packages/secciones/tests/leyendaIlustrativa.test.tsx`; Modify: `tests/sinTextosEscritos.test.ts` si hace falta sumar el
  archivo

- [x] **Step 1: Tests, en rojo:** `una foto marcada lleva la leyenda debajo y fuera de la caja de la foto`, en cada sección de la
  lista; `una foto sin marcar no lleva nada`; `una silueta no lleva nada`; `el texto sale de los ajustes`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar:** `--texto-tenue`, tamaño de leyenda, sin pill ni fondo encima de la foto (reglas anti-IA).
- [x] **Step 4: Verde, suite completa, capturas** del muestrario de perfumes con un producto marcado (catálogo, destacados,
  promociones, 1440 y 390) **y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** la leyenda dentro de la caja de la foto; el texto escrito en el componente.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): la leyenda de foto ilustrativa`

---

### Task 7: Los filtros por grupo y la tarjeta con notas simples

**Juicio:** diseño. Depende de: la 5 de este plan.

**Files:**
- Modify: `packages/secciones/src/catalogo/catalogo/partes.tsx` (DP11; el mínimo sale de `seccion.minimoParaFiltros`),
  `Filtros.tsx` (un grupo por cada uno de `filtrosDe`, con su nombre de `ETIQUETAS_DE_LOS_FILTROS`), `Grilla.tsx`,
  `TarjetaDeProducto.tsx` (casa en `--texto-secundario`, nombre, notas simples si hay, si no la familia si hay, y el precio de la
  primera presentación con «Desde» si hay varias)
- Modify: `packages/secciones/tests/catalogoDeProductos.test.tsx`, `catalogoEnElNavegador.test.tsx`; Create:
  `tests/filtrosPorGrupo.test.tsx`

**Interfaces:**
- `valoresDelProducto`: `genero` y `familia`, su clave o nada; `casa`, `[claveDeComparacion(casa)]`; `momento` y `estacion`, sus
  claves.
- La etiqueta de una casa es la escritura (sin espacios a los lados) del primer producto con esa clave en el orden del panel.

- [x] **Step 1: Tests, en rojo:**
  - Foco 2, entero.
  - `casa, momento y estación se combinan, un valor por grupo`; `tocar el elegido lo suelta y Todos suelta todo`.
  - `un producto de día y de noche aparece con los dos`; `uno sin momento solo con Todos de ese grupo`.
  - `un grupo con un solo valor no se muestra`; `con menos productos que el mínimo no hay filtros`, con 6 y con 9.
  - `los grupos van en el orden de gruposDeFiltros`; `con mostrarFiltros apagado no hay ninguno`.
  - `una combinación sin resultados dice el texto de sin resultados y Todos la suelta`.
  - `la tarjeta muestra las notas simples; sin notas, la familia; sin las dos, nada`.
  - `los productos y los filtros se ven sin JavaScript` (el HTML del servidor).
  - Los de hoy de género y familia, sin cambio.
- [x] **Step 2: Correrlos y verlos fallar.** (RED observado en `filtrosPorGrupo.test.tsx`: 17 de 18 en rojo sin el código. Los de la tarjeta se escribieron
  después del código y se validaron rompiendo la regla a mano, como pide el paso 5.)
- [x] **Step 3: Diseñar e implementar** (sección 9): los mismos botones de texto con `aria-pressed` de hoy, un grupo detrás del otro
  en la línea con filete; a 390, cada grupo se recorre de costado.
- [x] **Step 4: Verde, suite completa, capturas** del muestrario de perfumes (los fixtures de Acosta sin cambio y uno con tres grupos,
  1440 y 390) **y comparación de Sabrina.**
- [x] **Step 5: Validar rompiendo:** agrupar casas sin `claveDeComparacion`; tomar la etiqueta del último; leer el mínimo de la
  constante.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): filtros por casa, momento y estación`

---

### Task 8: La ficha con la prueba, las notas y para cuándo

**Juicio:** diseño. Depende de: la 7 de este plan.

**Files:**
- Modify: `packages/secciones/src/catalogo/catalogo/FichaDeProducto.tsx`, `DatosDelProducto.tsx` (sección 10, en su orden), y
  `piezas.tsx` si las partes nuevas van ahí
- Create: `packages/secciones/tests/fichaExtendida.test.tsx`

**Interfaces:**
- Las notas y los momentos y estaciones se unen con `Intl.ListFormat("es-AR", { type: "conjunction" })`; el separador entre momentos
  y estaciones es un elemento con el punto medio dibujado por CSS; la mayúscula inicial, por CSS (`::first-letter`).
- «Botella {numero}» se arma con `replaceAll("{numero}", numeroDeBotella)` solo si hay foto de prueba y número.

- [x] **Step 1: Comprobar `Intl.ListFormat`** (Node 26.12 y Chromium 147 de Playwright 1.59.1: «otoño e invierno», «cacao e incienso»; la tarea sigue, D50) en Node y en el Chromium de Playwright: `["otoño", "invierno"]` da «otoño e
  invierno». Si da «otoño y invierno», se detiene la tarea y se anota: la unión pasa a una función de `cms-client` y el contrato trae
  la frase armada (sección 10).
- [x] **Step 2: Tests, en rojo:**
  - Foco 4, entero.
  - `con foto de prueba, la ficha la muestra 4:5 con su leyenda y Botella B07`; `sin foto de prueba no hay prueba ni número`.
  - `con frase, para cuándo dice la frase; sin frase, Noche · otoño e invierno; sin datos no se dibuja`.
  - `las notas simples van en una línea: Ciruela, cacao y vainilla`.
  - `la foto 1 generada lleva la leyenda y el detalle debajo, nunca encima`.
  - `las presentaciones van en el orden del panel con su precio y su consulta`.
  - `Escape cierra la ficha y devuelve el foco` (D47 del 4b), con las dos fotos.
- [x] **Step 3: Correrlos y verlos fallar.** (`16 failed | 9 passed (25)`; los 9 que pasan son los negativos)
- [x] **Step 4: Diseñar e implementar** (sección 10): en escritorio las fotos a la izquierda y el texto a la derecha; en el celular,
  de arriba abajo. El nombre en la fuente de títulos (DM Serif lo toma en este sitio).
- [x] **Step 5: Verde, suite completa, capturas** de la ficha con y sin prueba, con y sin frase, con foto marcada, 1440 y 390, **y
  comparación de Sabrina.**
- [x] **Step 6: Validar rompiendo:** dibujar el número sin foto de prueba; unir con un « y » escrito.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): la ficha con la botella de la que sale el decant`

---

### Task 9: Acosta y Casa Benítez no cambian

**Juicio:** integración. Depende de: la 8 de este plan.

**Files:**
- Create: `apps/cms/tests/soporte/clavesNuevasDeDecants.ts` (`sinLasClavesNuevas(contenido: ContenidoDeSitio): ContenidoDeSitio`:
  quita de cada producto `notasSimples`, `paraCuando`, `numeroDeBotella`, `imagenIlustrativa`, `imagenDePrueba`; del catálogo
  `gruposDeFiltros`, `minimoParaFiltros` y los textos `paraCuando`, `botella`, `prueba`; de los ajustes `textosDeFotos`)
- Create: `apps/cms/tests/integracion/acosta-y-casa-benitez-sin-cambios.test.ts`

- [x] **Step 1: Test, en rojo:** `el contenido publicado de Acosta y de Casa Benítez, sin las claves nuevas, es igual antes y
  después de revertir y volver a aplicar las migraciones de decants`, con la carga de los dos (rojo: rompiendo a mano un valor por
  defecto de la migración del catálogo). Como la tanda no baja con productos y la carga falla con ella revertida, el test suelta y vuelve a aplicar
  solo la migración del catálogo (D52).
- [x] **Step 2: Verde.**
- [x] **Step 3: Antes y después de verdad,** sobre la base `axs_verif_decants_antes`: en un `git worktree` del commit base (fuera
  del repo, en `mktemp -d`), cargar con `cms:seed` y bajar el JSON de lo publicado de Acosta y de Casa Benítez; en la rama, aplicar
  las migraciones sobre esa misma base y bajarlo otra vez; compararlos con `sinLasClavesNuevas` en un script de la carpeta temporal.
  Tienen que ser iguales. Anotar el resultado en `decisiones.md`.
- [x] **Step 4: Las capturas:** Acosta en 3102 y Casa Benítez en 3104, cada uno servido desde el worktree base y desde la rama
  sobre su base (las dos con la misma carpeta de fotos del muestrario), con `compararCapturas.mjs --veredicto`, a 1440 y 390: «Pasa».
  Comparación de Sabrina: «Pasa». Contra `5772c41` (no `e0a53ed`) y con `lineaDelPerfume` de vuelta a tres nodos (commit aparte, D52).
- [x] **Step 5: Desmontar** worktree, bases y procesos.
- [x] **Step 6: Commit.** `test(cms): Acosta y Casa Benítez no cambian con los campos de decants`

---

### Task 10: Las fotos generadas de Acosta y Casa Benítez van marcadas

**Juicio:** mecánico. Cambia a propósito lo que verán Acosta y Casa Benítez cuando lleguen sus fotos generadas (D40). Depende de:
la 9 de este plan (va después de la comparación, a propósito).

**Files:**
- Modify: `apps/cms/src/seed/muestra.ts` (`fotoDeProducto` devuelve `{ ruta: string; esGenerada: boolean }`: verdadero si sale de
  `/muestrario/perfumes/`, falso con el respaldo; `asegurarFotoConNombre` y `asegurarProductos` lo pasan a la foto),
  `apps/cms/src/seed/casaBenitez.ts`
- Modify: el test de la carga de muestra donde hoy se prueba `fotoDeProducto`

- [x] **Step 1: Tests, en rojo:** `una foto del muestrario de perfumes se carga marcada; la de respaldo, no`; `cargar dos veces no
  duplica la foto ni le cambia la marca` (con `esIlustrativa`, no `esGenerada`: M1 y D42). En Acosta y en Casa Benítez; 9 en rojo antes
  del código (`task-10-report.md`).
- [x] **Step 2: Verlos fallar. Step 3: Implementar. Step 4: Verde y suite completa.** Suite entera en verde (`pnpm test`, `pnpm typecheck`
  y `pnpm lint`), cada regla rota a mano. Capturas contra `5772c41` en `.superpowers/sdd/capturas/decants/tarea-10/`: Sabrina «Pasa» en 1440 y
  390; Acosta y Casa Benítez difieren solo en la leyenda (con la leyenda oculta en la rama, «Pasa»). D53.
- [x] **Step 5: Commit.** `feat(cms): las cargas de muestra marcan sus fotos ilustrativas`

---

## Fase 3: el molde

### Task 11: Las tres exclusivas en el contrato y en el CMS

**Juicio:** integración, de riesgo alto (el endpoint arma productos de un combo). Una sola unidad: las claves no compilan sin sus
esquemas y sus bloques (DP3 del 4b). Depende de: la 5 de este plan.

**Files:**
- Create: `packages/cms-client/src/catalogo/decants/claves.ts` (DP1), `catalogo/decants/esquemas.ts`
  (`SeccionDeDecantsQueEsSchema`, `SeccionDeDecantsComoPedirSchema`, `SeccionDeDecantsCombosSchema`, sección 8, fotos como
  `MedioOSiluetaSchema`, los productos de un combo como `ProductoSchema`)
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`TIPOS_DE_SECCION`, `VARIANTES`, `FAMILIAS`, `ETIQUETAS_DE_TIPO`), `src/contrato.ts`
  (`SeccionSchema`, en ese orden), `catalogo/index.ts`
- Create: `packages/cms-client/src/fixtures/decants.ts` (DP13, solo lo de las exclusivas y los productos; el contenido entero en la
  13); Modify: `fixtures/index.ts`
- Create: `apps/cms/src/secciones/bloques/decants/queEs.ts`, `comoPedir.ts`, `combos.ts`; Modify: `bloques/index.ts` (`BLOQUES`,
  `BLOQUE_POR_TIPO`, `MAPEADORES`), `apps/cms/src/panel/editorDelSitio.ts` (`ICONOS_DE_TIPO`: íconos de Phosphor que existan en
  `@phosphor-icons/web` 2.1.2 y no repitan otro del molde; quien implementa los comprueba y los anota)
- Modify: `apps/cms/src/secciones/reglas/hooks.ts` (`productosDeLaClientaDelSitio` cubre `combos[].productos`),
  `reglas/publicacion.ts` (`LISTAS_CON_MINIMO.decantsCombos = { campo: "combos", minimo: 1 }`; la foto de `decantsQueEs` con
  `custom.soloEnLaVariante: "fotoYExplicacion"`), `secciones/ajustes.ts` (`TIPOS_CON_PRECIO` y `TIPOS_CON_PRODUCTOS` suman
  `decantsCombos`), `vistaPrevia/avisos.ts` (el aviso de los combos)
- Modify: `packages/secciones/src/enlaces.ts` (`mensajeDeConsultaDeCombo`, DP6)
- Create: migraciones `<fecha>_decants_secciones_valores` (los tres tipos en `enum_accion_destino`; `down()` de D55 del 4) y
  `<fecha>_decants_secciones_bloques` (las tablas de los tres bloques en `sitios` y `_sitios_v`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, los tests de migraciones (`TABLAS_DE_LOS_BLOQUES` suma
  los tres)
- Modify: `packages/cms-client/tests/catalogo.test.ts`, `tests/contrato.test.ts`,
  `apps/cms/tests/unitarios/secciones/topes-de-los-fixtures.test.ts`, `bloques.test.ts`
- Create: `apps/cms/tests/integracion/secciones-de-decants.test.ts`

**Interfaces:**
- Topes y textos de partida: los de la sección 8 (8.1 a 8.3). «Cómo pedir» con `minRows` y `maxRows` 3. Cada combo: `nombre` (40),
  `ocasion` (80), `productos` (relación `hasMany` a `productos`, exactamente 3: `Un combo lleva tres perfumes.`), `precio`
  (`campoPrecio`), `imagen` (opcional).
- El armado de un combo: sus tres productos salen de `contexto.productos` (los del cliente del sitio, activos, con foto y sin los de
  ejemplo en lo público); si falta alguno, el combo no llega; sin ninguno, la lista llega vacía y la sección no se dibuja.
- Ninguna foto de las tres secciones admite una marcada: la regla de la tarea 3 ya las cubre (recorre todo bloque); un test lo fija.
- `MOLDE_DECANTS` no existe todavía: los tests guardan las exclusivas con `conLosTiposEnElMolde("casaBenitez", ...)`.

- [x] **Step 1: Tests, en rojo:**
  - `cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos` (en `cms-client`).
  - `un combo con un perfume de otro cliente no se guarda`, `con dos perfumes tampoco`.
  - `un combo con un perfume inactivo no llega; sin ninguno la sección llega vacía y la vista previa avisa`.
  - `unos combos visibles sin combos no se publican`; `ocultos, sí`.
  - `cómo pedir no guarda dos ni cuatro pasos`.
  - `qué es un decant en fotoYExplicacion sin foto no se publica; en definicion, sí`.
  - `una foto generada en cualquiera de las tres no se publica`.
  - `el mensaje de un combo dice su nombre en {combo}`.
  - `revertir la tanda con una acción que lleva a decantsComoPedir se niega sin cambiar nada`.
- [x] **Step 2: Correrlos y verlos fallar.** (RED observado solo en `cms-client`, con sus fuentes guardadas aparte: 5 en rojo; los del CMS se escribieron junto
  al código y se validaron rompiendo cada regla, ver el paso 5.)
- [x] **Step 3: Implementar.** Migraciones contra `axs_verif_decants_secciones`: aplicar, revertir, aplicar (huella del esquema igual antes y después;
  `migrate:create` dice «No schema changes detected»). D54.
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»). Contra `5772c41`, en 1440 y en 390.
- [x] **Step 5: Validar rompiendo:** armar un combo con productos buscados por id sin el cliente del sitio; entregar un combo con un
  inactivo; pedir la foto de «Qué es un decant» en `definicion`. (Hecho con 22 roturas, ver `task-11-report.md`.)
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y un solo commit.** `feat(cms): las secciones propias del sitio de decants`

---

### Task 12: El molde `decants`, sus dos paletas y el logo en el panel

**Juicio:** diseño (las paletas) e integración. Depende de: la 11 de este plan; conviene después de la 15b del 4 (ver «Orden»).

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`CLAVES_DE_MOLDE` suma `decants`; `CLAVES_DE_PALETA` suma `decantsBotella` y
  `decantsNoche`; `ETIQUETAS_DE_PALETA`: «Botella», «Noche»), `catalogo/moldes.ts` (`MOLDES.decants`; `armarMolde` valida
  `minimoParaFiltros`, DP3)
- Create: `packages/cms-client/src/catalogo/decants/molde.ts` (`MOLDE_DECANTS`, sección 7, sin `pasarelaDeProductos` por DP12,
  con `ofreceLogo: true`, `generoYFamiliaOpcionales: true`, `minimoParaFiltros: 6`)
- Create: `packages/secciones/src/paletas/decants.ts` (`BASE_DECANTS_BOTELLA`, `BASE_DECANTS_NOCHE` con los 24 valores de las
  secciones 12.1 y 12.2, y sus `PALETA_*` con `armarPaletaDelCatalogo`); Modify: `paletas/index.ts` (`PALETAS`)
- Modify: `apps/cms/src/secciones/ajustes.ts` (`soloEnUnMoldeGenerico` pasa a `siElMoldeOfreceLogo`: genérico, o a medida con
  `ofreceLogo`), `apps/cms/src/collections/Sitios.ts` (`ETIQUETAS_DE_MOLDE.decants = "Decants"`)
- Create: migración `<fecha>_decants_valores` (`decants` en `enum_sitios_molde`; las dos paletas en `enum_sitios_paleta`; `down()` de
  D55 del 4 con `COLUMNAS_CON_VALORES_NUEVOS` de `sitios` y `_sitios_v`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, los tests de migraciones
- Modify: `packages/cms-client/tests/catalogo.test.ts`, `packages/secciones/tests/paletas.test.ts` (la matriz recorre también
  `MOLDES.decants.paletas`, como hoy suma las de Casa Benítez), el test de ajustes donde se prueba el logo

- [x] **Step 1: Tests, en rojo:**
  - `el molde decants es a medida, nace con sus diez tipos menos la pasarela, portada y qué es un decant primeras y obligatorias, y
    mínimo 4`; `no lista marcas, destacados, local, producto estrella ni contacto`.
  - `armarMolde rechaza un minimoParaFiltros de 1`.
  - `la matriz de contraste pasa en decantsBotella y decantsNoche` (D83 del 4); `decantsBotella no usa un fondo de la familia
    prohibida`; `el ámbar no es un token de ninguna`.
  - Si la 15b del 4 está hecha: `cada molde ofrece al menos una paleta oscura` pasa sin tocarlo. Si no, se calcula a mano la
    luminancia del fondo de `decantsNoche` (tiene que ser menor que 0,05, D86 del 4) y se anota.
  - `el panel ofrece el logo a un molde genérico y a decants, y no a Sabrina ni a Casa Benítez`.
  - `revertir la tanda con un sitio de molde decants se niega sin cambiar nada`.
- [x] **Step 2: Correrlos y verlos fallar.** (RED observado en `cms-client`: 11 en rojo con `MOLDE_DECANTS` sin existir; en el logo: `decants` daba falso;
  en la migración: el módulo no existía. Los tests de `paletas.test.ts` se escribieron junto al archivo de las paletas y se validaron rompiendo, paso 5.)
- [x] **Step 3: Implementar.** Migración contra `axs_verif_decants_valores`: aplicar, revertir, aplicar. (Huella `pg_dump --schema-only` `6258f2b0…` aplicada, `530a8004…`
  revertida (igual que antes de aplicar) y `6258f2b0…` reaplicada; `migrate:create` dice «No schema changes detected».)
- [x] **Step 4: Verde, suite completa y comparación de Sabrina** («Pasa»). (cms-client 8/212, secciones 40/712, cms 155/3015, genéricos 24/212, Sabrina 22/166,
  Casa Benítez 20/128; Sabrina contra `5772c41`: Pasa en 1440 y en 390.)
- [x] **Step 5: Validar rompiendo:** un `textoTenue` de `decantsBotella` más claro (falla la matriz); el logo con la condición de hoy. (Y los cuatro campos del molde uno por uno,
  el `campoBorde` del diseño, un fondo crema, un ámbar como token, un fondo de Noche claro, la negativa fuera de `NEGATIVAS`, el `down()` sin la comprobación de la tanda
  y sin `sabrinaCacao`: cada rotura hizo fallar el test que nombra.)
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat: el molde de decants con sus paletas Botella y Noche`

Los valores finales de las paletas los cierra la tarea 16 con capturas.

---

### Task 13: La plantilla y la carga del sitio

**Juicio:** integración, con una parte de diseño (los textos). Depende de: la 12 de este plan.

**Files:**
- Create: `packages/cms-client/src/catalogo/decants/plantilla.ts` (`PLANTILLA_DECANTS`, sección 15 y sección 7 «Cómo nace»; los
  mensajes de WhatsApp de la sección 17; el catálogo con `casa`, `momento`, `estacion` y `ocultar`); Modify: `catalogo/plantillas.ts`
  (`PLANTILLAS.decants`)
- Modify: `packages/cms-client/src/fixtures/decants.ts` (`contenidoDeDecants`, DP13)
- Create: `apps/cms/src/seed/decants.ts`; Modify: `apps/cms/src/seed/index.ts` (después de Casa Benítez)
- Create: `apps/cms/tests/integracion/carga-de-decants.test.ts`; Modify: el test de plantillas de `cms-client` (donde viven los de
  `PLANTILLA_PERFUMES`)
- Fuera de git: `.superpowers/sdd/decants/fotos-provisorias/catalogo.json` (D38), escrito desde la tabla de la sección 8 del brief

**Interfaces:**
- `cargarElSitioDeDecants(payload: Payload, opciones?: { ahora?: Date; carpetaProvisoria?: string | null }): Promise<void>`. El
  cliente `decants` (D16), sus productos y el sitio publicado con `contenidoDeDecants` y el molde `decants`, con la misma carga en
  orden que Casa Benítez (productos primero). `carpetaProvisoria` por omisión es
  `<raíz del repo>/.superpowers/sdd/decants/fotos-provisorias`; con `null` no se mira (los tests siempre pasan `null`).
- D38 y D39: si la carpeta tiene `catalogo.json` (validado con Zod: nombre, casa, notas simples, para cuándo, activo y el monto de
  5 ml), los productos son esos diez, cada uno con `<slug>.webp` de la carpeta subida con `esGenerada: true`; si falta la foto de uno,
  el degradé del muestrario sin marcar. Sin la carpeta o sin el archivo, `PRODUCTOS_DE_DECANTS` con los degradés, y el mensaje de la
  tabla. Ninguno lleva foto de prueba ni número de botella.
- El JSON de D38: Asad Bourbon y 9pm con noche, otoño e invierno; Khamrah Waha inactivo (sección 20); Club de Nuit Intense Man con
  día y noche, primavera, verano y otoño; Asad con día y noche y sin estación; Odyssey Mandarin Sky con día y la frase «Día ·
  oficina»; Amber Oud Gold Edition sin para cuándo; el resto como dice el brief. Solo la presentación «decant de 5 ml» con su monto.

- [x] **Step 1: Tests, en rojo:** (los de la lista, más los del CMS de abajo: `plantilla-de-decants.test.ts` de `cms-client` y `plantilla-de-decants.test.ts` del CMS, `carga-de-decants.test.ts`, y el de combos de `contrato.test.ts`.)
  - `la plantilla de decants nace con portada, qué es un decant, catálogo, cómo pedir, preguntas y contacto visibles, y combos,
    promociones y opiniones ocultas`; `pasa la regla de familias`; `no se publica sin cambiar el nombre, el WhatsApp, el título y la
    descripción para buscadores`; `qué es un decant nace en definicion`; `la portada no dice decant`; `ningún texto de partida tiene
    raya ni las palabras prohibidas de la sección 15`.
  - `todo mensaje de WhatsApp de partida empieza con Hola, vi el sitio`.
  - `la carga sin carpeta provisoria crea el cliente, los productos de prueba y el sitio publicado, y repetirla no duplica nada`.
  - `con una carpeta provisoria de prueba (dos fotos y un catalogo.json en mktemp -d) carga esos productos con las fotos marcadas`.
  - `después de la carga git no ve archivos nuevos` (con `MEDIA_DIR` temporal).
- [x] **Step 2: Correrlos y verlos fallar.** (Sin la plantilla, el contenido ni la carga: `plantilla-de-decants.test.ts` no cargaba (`PLANTILLA_DECANTS` indefinida), `plantilla.test.ts` fallaba en la lista de moldes con plantilla y `carga-de-decants.test.ts` no encontraba `@/seed/decants`. Los de las reglas finas se escribieron junto al código y se validaron rompiendo, paso 5.)
- [x] **Step 3: Implementar,** y escribir `catalogo.json` en la carpeta fuera de git. (Los diez del brief, a mano desde su sección 8, en `.superpowers/sdd/decants/fotos-provisorias/catalogo.json`.)
- [x] **Step 4: Verde y suite completa.** La carga real sobre `axs_verif_decants_carga` con la carpeta: diez productos, fotos
  marcadas, `git status --short` sin imágenes nuevas. (cms-client 9/227, secciones 40/712, cms 157/3033, genéricos 24/212, Sabrina 22/166, Casa Benítez 20/128. Carga real: 10 perfumes
  (9 activos, Khamrah Waha inactivo), 10 fotos `.webp` marcadas y las dos de las secciones sin marca, ningún perfume con foto de prueba ni número, sitio publicado con el molde `decants`;
  imágenes que git ve: 0 en el repositorio y en el worktree. Sabrina contra `5772c41`: «Pasa» en 1440 y 390.)
- [x] **Step 5: Validar rompiendo:** subir las provisorias sin marcar (falla el test de la carpeta); una plantilla con «decant» en la
  portada. (Las dos fallaron lo que nombran; además, sin `ocultar` en la plantilla y en la carga, el WhatsApp aceptable, el mínimo escrito en la plantilla, un combo con «Dulce Sultán»
  y sin dejar inactivos los que sobran.)
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat: la plantilla y la carga del sitio de decants`

---

## Fase 4: la aplicación

### Task 14: La aplicación del sitio

**Juicio:** integración y diseño. Depende de: la 13 de este plan.

**Files:**
- Create: `sites/perfumerias/decants/` (`@axs/decants`), copia de `sites/perfumerias/casa-benitez/` con el comentario de dónde sale
  cada copia (D18, D36): `proxy.ts`; `app/(sitio)/layout.tsx`, `page.tsx`; `app/(vista-previa)/` entera; `app/global-not-found.tsx`,
  `app/robots.ts` («no indexar» mientras no haya dominio, sección 19), `app/sitemap.ts`, `app/globals.css` (`font-synthesis: none`);
  `app/icon.tsx` (la gota en `--acento` sobre `--fondo`, sin inicial); `lib/sitio.ts` (`SLUG_DEL_SITIO = "decants"`), `lib/contenido.ts`,
  `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts`, `lib/textosDeLaVistaPrevia.ts`, `lib/textosDelSitio.ts`, `lib/metadatos.ts`,
  `lib/fuentes.ts` (`DM_Serif_Display` 400 normal e itálica, `Hanken_Grotesk`, en `--fuente-titulos` y `--fuente-texto`),
  `lib/registro.ts` (`combinarRegistros(REGISTRO_DE_CATALOGO, REGISTRO_DE_DECANTS_EXCLUSIVAS)`; el de lujo entra en la 17),
  `components/PaginaDelSitio.tsx`, `PaginaConAvisos.tsx`, `VistaDelBorrador.tsx`, `VistaEnVivoDeDecants.tsx`, `LenisProvider.tsx`,
  `components/Cabecera.tsx` (sección 14: el comportamiento de `CabeceraGenerica`, con el logotipo dibujado o el logo cargado),
  `components/exclusivas.ts` (`REGISTRO_DE_DECANTS_EXCLUSIVAS`, vacío hasta la 15); `Dockerfile`, `.gitignore` (con `public/lujo/`),
  `package.json` (versiones iguales a las de Casa Benítez), `next.config.ts`, `tsconfig.json`, `vitest.config.ts`,
  `postcss.config.mjs`, `eslint.config.mjs`, `PRODUCT.md` (sección 25: diales, voz, palabras prohibidas, la regla de las fotos y el
  trabajo de los socios)
- Create: `sites/perfumerias/decants/tests/`: los de Casa Benítez para lo copiado (`clienteLiviano`, `configuracion`, `dockerfile`,
  `layoutDeLaVistaPrevia`, `lenis`, `metadatos`, `noEncontrado`, `paginaDelSitio`, `registro`, `sinColoresEscritos`,
  `sinTextosEscritos`, `sticky`, `tokensDelPaquete`, `vistaEnVivo`, `vistaPrevia`) y `cabecera.test.tsx`
- Modify: `pnpm-lock.yaml` (el importador nuevo; a mano si no hay red, D50 del 4b)

**Interfaces:**
- Para la vista previa en desarrollo: CMS con `URL_BASE_DE_VISTA_PREVIA=http://localhost:3105` y el sitio con
  `URL_DEL_PANEL=http://localhost:3101` (una sola base para los a medida, sección 19).
- La cabecera sin logo: `ajustes.nombre` en la fuente de títulos y `--acento-texto`, la gota final como un círculo de CSS en
  `--acento`, y debajo `pie.descripcion` en mayúsculas espaciadas y `--texto-secundario`.

- [x] **Step 1: Tests, en rojo:** `sin logo, la cabecera escribe el nombre con la gota y el descriptor del pie`; `con logo, dibuja
  la imagen`; `cambiar el nombre en los ajustes cambia el logotipo`; `robots dice no indexar`; `el ícono no usa el nombre`; `cada tipo
  del registro tiene componente` (relajado a los que lo tienen; la 15 lo cierra); los de las copias, iguales a los de Casa Benítez.
- [x] **Step 2: Verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde, suite completa, `pnpm install --frozen-lockfile --offline` y `pnpm --filter @axs/decants build`.** Sin red el
  build no baja las fuentes: se anota y alcanza con `pnpm typecheck`. En la ronda de la tarea 14 el build del plan falló (las tres
  exclusivas no tenían componente); **lo cerró la tarea 15:** `CMS_URL=http://localhost:3101 pnpm --filter @axs/decants build` con red,
  contra el CMS de verificación cargado con la carga de la tarea 13 (más dos combos de muestra), termina en 0 (Turbopack, 11 páginas
  estáticas, `/` con `revalidate` de 1 minuto). Ver D58.
- [x] **Step 5: Mirarlo:** carga sobre `axs_verif_decants_t15`, CMS en 3101 y
  `CMS_URL=http://localhost:3101 pnpm --filter @axs/decants exec next start --port 3105`; la portada, el catálogo, la ficha y la
  vista previa abierta desde el panel. **Lo cerró la tarea 15** con una persona titular del cliente `decants` y la sesión del panel:
  el botón «Vista previa» abre el sitio en 3105 con el borrador (un título distinto sin publicar se ve en la vista previa y no en lo
  público), un token inventado lleva a `/vista-previa/no-disponible`, `/vista-previa/cerrar` apaga el modo, y el panel dibuja la vista al
  costado (`/vista-previa/en-vivo` enmarcada); la pestaña de la vista previa, sin errores de consola. Con `next start` sobre `http://localhost` el navegador no
  conserva la cookie `__prerender_bypass`: ver D58.
- [x] **Step 6: Validar rompiendo:** `frame-ancestors *`; la cookie de la vista previa con `Domain`; un texto escrito en la cabecera.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): la aplicación del sitio de decants`

---

### Task 15: Las tres secciones propias

**Juicio:** diseño. Depende de: la 14 de este plan.

**Files:**
- Create: `sites/perfumerias/decants/components/QueEsUnDecant.tsx` (las dos variantes de 8.1), `ComoPedir.tsx` (8.2), `Combos.tsx`
  (8.3); Modify: `components/exclusivas.ts`
- Create: `sites/perfumerias/decants/tests/exclusivas.test.tsx`; Modify: `tests/registro.test.ts` (todo tipo y variante del molde
  tiene componente)

- [x] **Step 1: Tests, en rojo:**
  - `definicion no tiene foto y centra la explicación en una columna angosta`; `fotoYExplicacion pone la foto 4:5 a un lado y en el
    celular arriba`; `sin la línea del frasco no deja hueco`.
  - `cómo pedir dibuja los tres pasos con su número; sin medios de pago ni zona no dibuja esa fila; con uno solo, solo ese`.
  - `combos dibuja el primero grande y los demás en filas, nunca tres tarjetas iguales`; `sin foto, la ocasión en la fuente de
    títulos`; `cada combo consulta con su nombre`; `sin combos no se dibuja`.
  - `cada sección tiene el ancla de D16` (`queEs`, `comoPedir`, `combos`).
  - `todo tipo y variante del molde decants tiene componente`.
- [x] **Step 2: Verlos fallar.** (27 de 27 en rojo: el registro de exclusivas estaba vacío.)
- [x] **Step 3: Diseñar e implementar** (sección 8): sin tarjetas en los pasos, filete fino, el número en la fuente de títulos
  (contenido de la secuencia, no un numerito de sección).
- [x] **Step 4: Verde, suite completa y capturas** de cada variante con las dos paletas, con el contenido de muestra, mínimo y
  máximo, 1440 y 390. Capturas en `.superpowers/sdd/capturas/decants/tarea-15/` (`variantes/`: dos variantes de «Qué es un decant» × dos paletas × muestra, mínimo, máximo y sin fotos, a 1440 y 390; `sitio-entero/`; `vista-previa/`; `sabrina/`).
- [x] **Step 5: Validar rompiendo:** el número del paso escrito en el componente; los combos en una fila de tres iguales (y siete roturas más: la foto en `definicion`, la línea del frasco siempre, la fila de datos siempre, el mensaje sin el nombre del combo, la ocasión fuera de la fuente de títulos sin foto, el título de los combos sin combos y el ancla). Cada una hizo fallar el test que la nombra.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(decants): qué es un decant, cómo pedir y combos`

---

### Task 16: El sitio entero, sus valores finales y la vista previa local

**Juicio:** diseño. Depende de: la 15 de este plan.

**Files:** `packages/secciones/src/paletas/decants.ts` (si cambia algún valor), `sites/perfumerias/decants/app/globals.css`,
`PRODUCT.md`, y lo que las capturas pidan arreglar (cada arreglo con su test).

- [x] **Step 1: Capturas de la página entera** con las dos paletas, a 1440 y 390, con y sin menos movimiento, sobre
  `axs_verif_decants_capturas` (carga sin carpeta provisoria). Las secciones ocultas, mostradas una por vez en un borrador.
- [x] **Step 2: Lado a lado con Casa Benítez** (riesgo 4): portada, catálogo y ficha de los dos con su paleta clara. Si se parecen,
  se ajusta la composición, nunca el acento fijado por Fabricio.
- [x] **Step 3: Valores finales** de las paletas y la tipografía (DM Serif solo en 28 px o más y en el nombre de la ficha). Si cambia
  un valor, la matriz de la 12 vuelve a pasar.
- [x] **Step 4: La vista previa local** (D38): carga con la carpeta provisoria sobre `axs_verif_decants_local`, vista previa desde el
  panel y el sitio en 3105: las diez fotos con la leyenda, ninguna como prueba. Capturas en
  `.superpowers/sdd/capturas/decants/tarea-16/vista-local/`, que no se versionan. `git status --short` sin imágenes nuevas.
- [x] **Step 5: Verde, suite completa y comparación de Sabrina.**
- [x] **Step 6: Desmontar** bases y procesos. Commit si hubo cambios: `feat(decants): valores finales de paletas y tipografía`

Hecho (2026-12-27, D59): las capturas de la página entera (dos paletas, 1440, 768 y 390, con y sin movimiento reducido), las promociones y las opiniones ocultas una por vez, el lado a lado con Casa Benítez, los valores
finales (sin cambios en las paletas; el serif de cartel por la regla de los 28 px, con dos excepciones a confirmar), la vista previa local probada de punta a punta con una persona titular (receta en D59 y en `PRODUCT.md`), el
teclado, el movimiento reducido y la consola. Comparaciones: Sabrina, Casa Benítez y Acosta contra `5772c41` y Acosta y Rocío contra `5cdd713`, «Pasa» a 1440 y 390.

Quedan para Fabricio: aprobar las capturas y los valores (D27 y D37), y mirar la vista previa local con su propia base.

---

## Fase 5: el lujo y el cierre

### Task 17: La pasarela con cuadro de inicio y nota

**Juicio:** diseño e integración. Depende de: **la 14 del 4b** y la 14 de este plan.

**Files:**
- Modify: `packages/secciones/src/lujo/tipos.ts` (`MaterialDePasarela` suma `inicio?: PosterDeLujo`; el comentario del póster dice que
  en decants es el último cuadro del tramo central), `lujo/pasarela/` (antes de arrancar muestra `inicio` si está, si no el póster
  como hoy; debajo del video, la `nota` si hay)
- Modify: el bloque de la pasarela en `apps/cms/src/secciones/bloques/lujo/` (`nota`, texto opcional de 60, por defecto vacío) y su
  mapeador; `packages/cms-client/src/contrato.ts` (`SeccionDePasarelaDeProductosSchema.nota: string | null`); el fixture de Casa
  Benítez (`nota: null`)
- Create: migración `<fecha>_decants_pasarela_nota` (la columna en las tablas del bloque; `down()` se niega si alguna nota tiene texto)
- Create: `sites/perfumerias/decants/pruebas/lujo/armarManifiesto.mjs`, `material.mjs`, `traer.mjs`, `verificar.mjs` (copias de
  Casa Benítez después de la 14 del 4b; `armarManifiesto` acepta el cuadro de inicio opcional), `lib/lujo/manifiesto.ts` vacío,
  `lib/lujo/material.sha256`, `lib/lujo/cache.ts`, el script `lujo:traer` en `package.json`; Modify: `lib/registro.ts` (suma
  `crearRegistroDeLujo(MANIFIESTO)`)
- Create: `sites/perfumerias/decants/tests/manifiesto.test.ts`, `traer.test.ts`, `verificar.test.ts`, `tests/soporte/material.ts`;
  Modify: `packages/secciones/tests/lujo/pasarela.test.tsx`

- [x] **Step 1: Tests, en rojo:** con tiempo falso, como los de D64 del 4b: `con cuadro de inicio, la pasarela lo muestra antes de
  arrancar y no salta al póster`; `sin él, todo como hoy`; `lo que arranca solo sigue en 5 s o menos`; `la nota va debajo del video,
  nunca dentro`; `la versión estática muestra los pósters`; `armarManifiesto acepta el inicio y rechaza uno de más peso que el
  presupuesto`; `Casa Benítez no cambia` (su contenido sin `nota`, igual).
- [x] **Step 2: Verlos fallar.**
- [x] **Step 3: Implementar.** Migración contra `axs_verif_decants_pasarela`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde, suite completa, comparación de Sabrina y capturas de Casa Benítez** («Pasa» contra la base de la tarea 9).
- [x] **Step 5: Probar a mano** con el material de prueba del paquete y un cuadro de inicio, en Chromium con «Fast 4G» y «Slow 3G».
  Safari y un iPhone quedan para Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): la pasarela con cuadro de inicio y nota`

Hecho (2026-12-27, D60): el cuadro de inicio opcional (encima del póster, solo en la entrada; la versión estática muestra siempre el póster), la nota debajo del video, la migración `20261227_174309_decants_pasarela_nota`
(aplicada, revertida y reaplicada sobre `axs_verif_decants_pasarela`; las listas de los tests de migración incluyen la nueva), las herramientas del material de lujo de decants (con las duraciones de la sección 18) y el registro del lujo.
Comparaciones de Sabrina y de Casa Benítez contra `5772c41`, 1440 y 390: «Pasa». Probado a mano con «Fast 4G» y «Slow 3G» en Chromium.

Quedan para Fabricio: probar en Safari y en un iPhone, y confirmar lo marcado «a confirmar» en D60 (la nota editable por el cliente, las duraciones de la sección 18 en las herramientas).

---

### Task 18: El video de la apertura y la pasarela en el molde

**Juicio:** producción. La hacen Axs y los socios; un agente de código prepara el manifiesto, suma la pasarela al molde y revisa.
Depende de: la 17, y de que el cliente elija de 2 a 6 botellas (sección 18). Si no hay video, el proyecto cierra sin ella.

**Files:** `packages/cms-client/src/catalogo/decants/material.ts` (`MATERIAL_DE_LUJO_DECANTS` con las claves de las botellas
elegidas), `catalogo/decants/molde.ts` (suma `pasarelaDeProductos: ["escenario"]` y `material`), `sites/perfumerias/decants/lib/lujo/manifiesto.ts`,
`lib/lujo/material.sha256`, `decisiones.md` (resultados). El material, fuera de git en `public/lujo/`.

- [ ] **Step 1: Rodaje** con la guía de la sección 18 (cámara fija, una toma sin cortes por botella, solo manos y producto).
- [ ] **Step 2: Edición** con `ffmpeg`: entrada de 0,8 a 1 s, tramo central de hasta 3,6 s, salida de 0,6 a 1 s; póster y cuadro de
  inicio en WebP de 1440 y 720 (D41: si el fraccionado no entra, se acelera más; no se corta).
- [ ] **Step 3: Manifiesto y sumas:** `armarManifiesto.mjs` sin faltas; `lujo:traer` en una copia limpia del repo.
- [ ] **Step 4: El molde suma la pasarela** con su material; test `cada clave de material del molde tiene entrada en el manifiesto o
  cae a la estática`; la nota «Video real, acelerado.» cargada desde el panel.
- [ ] **Step 5: Mirar** en Chromium; Fabricio, en Safari y un iPhone. Capturas de cada diapositiva.
- [ ] **Step 6: Commit.** `feat(decants): la pasarela con el video de la apertura`

---

### Task 19: Documentos y verificación de punta a punta

**Juicio:** integración. Depende de: **la 16 del 4 y la 15 del 4b**, y de las 1 a 17 de este plan.

**Files:**
- Modify: `docs/arquitectura/overview.md` (modelo de datos: campos de producto y `medios.esGenerada`; estructura: `sites/perfumerias/decants`;
  roadmap), `CLAUDE.md` (la estructura del monorepo suma el sitio), `packages/secciones/README.md` (la leyenda ilustrativa, los grupos
  de filtros y el cuadro de inicio), `docs/anti-ia-principios.md` (la leyenda ilustrativa debajo de la foto, nunca encima)
- Sin otros archivos, salvo arreglos que la verificación destape (cada uno con su test y su commit).

- [x] **Step 1: Documentos.** Sin raya. Commit: `docs: el sitio de decants en el overview`.
- [x] **Step 2: El camino completo,** sobre `axs_verif_decants_punta`: como Axs, crear el cliente `decants` y su sitio desde el panel
  con «Guardar borrador»; subir una foto marcada como generada y usarla de foto 1; como una persona del cliente con el perfil
  Titular: cargar tres perfumes con notas simples, para cuándo y presentaciones (una de 10 ml sin monto), intentar desmarcar la foto
  (rechazado), intentar usarla como prueba (rechazado), subir una foto real de prueba con su número, cambiar el número sin cambiar la
  foto (rechazado), intentar publicar (rechazado por los textos de ejemplo y la foto de portada), completar y publicar; abrir
  `http://localhost:3105/`, filtrar, abrir la ficha y la consulta de WhatsApp con «vi el sitio», la casa y la presentación.
  Capturas y consola sin errores nuevos (el #418 del panel es previo).
- [x] **Step 3: Romper las reglas a propósito** sobre una copia del código (un `git worktree` temporal fuera del repo), una por una:
  el formato del número, las notas sin repetir, la foto de prueba real, el cambio de botella, solo Axs desmarca, marcar una foto en
  uso, la regla de publicación de fotos generadas, el filtro del endpoint de la foto de prueba (lo publicado, la vista previa y la vista
  al costado), `ocultar` en el endpoint, la regla del catálogo con `ocultar`, género y familia por molde, los combos con perfumes
  ajenos o inactivos, la leyenda fuera de la foto, el número sin prueba, el `down()` de cada migración. La suite nota cada una.
  Anotar la tabla.
- [x] **Step 4: Peso:** Lighthouse en modo celular sobre el sitio con los diez productos; anotar LCP y peso total.
- [x] **Step 5: Desmontar** bases `axs_verif_*`, worktrees y procesos, y comprobar que el entorno quedó como estaba.

Hecho el 2026-12-27 (D61): documentos en `56f4bfa`; el camino completo sobre `axs_verif_decants_punta`; 27 roturas a mano en un worktree
temporal, todas notadas por la suite (la tabla, en D61); Lighthouse 13.7.0 en modo celular sobre el sitio con los diez perfumes (LCP 3,3 s con
estrangulamiento real y 4,7 s simulado; 1.145 KiB); bases `axs_verif_decants_*`, worktrees y procesos desmontados. La verificación no destapó
arreglos. La tarea 18 sigue diferida por falta de material filmado: el molde no ofrece la pasarela y los documentos lo dicen.

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia. (Tres revisores por área, sus informes fuera de git; las 27 roturas de D61 y las 5 de D62.)
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda. (La tanda está hecha, D62; falta la segunda revisión.)
- [ ] Fabricio aprueba las capturas de las tareas 2, 6 a 8 y 14 a 17, mira la vista previa local con las fotos provisorias y revisa
  las decisiones marcadas (D7 a D63).
- [x] `decisiones.md` con las decisiones del plan usadas (DP1 a DP13), la tabla de la tarea 19 y lo que la ejecución haya cambiado. (D63, D61 y D62.)
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido (la pasarela si no hubo video, la mudanza
  de la vista previa de D18, la dirección propia por perfume de D24, la publicación del proyecto 8), y los pasos para el entorno local
  (migraciones, la carga con o sin la carpeta provisoria, `-- --forzar` con `NODE_ENV=production`, el puerto 3105, y que el CMS sale
  antes que los sitios).
