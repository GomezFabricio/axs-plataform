# Tareas: Biblioteca de secciones

**Cambio:** `2026-12-feat-biblioteca-de-secciones`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, y `CLAUDE.md`.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.
>
> **Puesto al día el 2026-12-17** (D52 a D58 de `decisiones.md`): escrito el 13, antes de que
> cerraran perfiles y permisos y la parte 1 del panel por espacios. Esta versión usa los nombres
> reales del código, suma las tareas 0, 11b, 16b, 17b, 17c y 18b (la parte 2 del panel, los pedidos
> de Fabricio del 15 y del 17) y corrige lo que el código de hoy contradecía. El preflight de esta
> versión está en `.superpowers/sdd/tareas-2026-12-feat-biblioteca-de-secciones/preflight.md`
> (fuera de git): sus resoluciones ya están escritas acá; ahí quedan las preguntas para Fabricio.

**Rama:** `feat/biblioteca-de-secciones`, creada desde la punta de `feat/panel-espacios` (`4fc7b4e`).
Es el PR 7 de una cadena: los PR 1 a 6 están abiertos y con el CI en verde, ninguno fusionado. El PR
de esta rama se abre contra `feat/panel-espacios`; subirlo, abrirlo y fusionarlo lo decide Fabricio.
Si un PR anterior de la cadena cambia antes de fusionarse, esta rama se rebasa sobre él.

**Objetivo:** el contenido de cada sitio pasa a ser un documento de la colección `sitios`, con
una lista ordenada de secciones con variante, paleta, estilo de animación, bandera, SEO, borrador,
vista previa, publicación y versiones; el sitio de Sabrina se arma con esa lista sobre un paquete
de secciones compartido, y el público ve exactamente el mismo sitio. En el panel, la clienta edita
su sitio en pestañas, con el sitio al costado que cambia mientras escribe, y elige paletas e íconos
viéndolos (parte 2 del panel por espacios).

**Arquitectura:** las claves (tipos, variantes, familias, paletas, estilos, íconos, moldes) viven
en `packages/cms-client/src/catalogo/`, junto al contrato Zod nuevo. El CMS define un bloque por
tipo en `apps/cms/src/secciones/`, la colección `sitios` con drafts, y dos hooks que hacen cumplir
el molde: uno en cada guardado y otro solo cuando el resultado queda publicado. Los componentes
de catálogo, el renderizador, las paletas como variables CSS y la función de movimiento viven en
`packages/secciones`; el sitio de Sabrina le suma sus exclusivas. El contenido se muda en cuatro
pasos (sumar, copiar, comprobar, quitar) y la suite queda en verde después de cada tarea.

**Stack:** Payload 3.93.0 sobre PostgreSQL, Next 16.4.6, React 19.2.7, Framer Motion 12.40.0,
Lenis 1.3.23, Zod 4.6.7, Vitest 5.1.0, Node 26.

**Diseño:** `diseño.md` de esta carpeta (la especificación; gana sobre este plan cuando no
coinciden) y `decisiones.md`.

## Fases

- **Fase 1, tareas 0 a 12 (con la 11b): el modelo nuevo junto al viejo.** Al terminar la 12, la
  contraseña de 10 caracteres vale por todos los caminos, el CMS tiene la colección `sitios` con
  todas sus reglas, el permiso `sitio.publicar`, el endpoint nuevo y la copia; el endpoint viejo
  `/api/sitios/sabrina` se arma desde `sitios` con un adaptador; el global queda oculto y de solo
  lectura; el menú, el resumen y la biblioteca del panel encuentran el sitio en `sitios` (la
  clienta lo edita con el formulario de Payload, todavía sin pestañas); el sitio de Sabrina no
  cambió de código salvo sus colores, que ya son variables. Es un sistema que funciona y se puede
  fusionar así.
- **Fase 2, tareas 13 a 21 (con la 16b, 17b, 17c y 18b): el sitio sobre la biblioteca y la parte 2
  del panel.** El sitio pasa al contrato nuevo, se extrae `packages/secciones`, entran los estilos
  de animación, la vista previa en una pestaña y al costado del editor, el diseño nuevo (segunda
  variante de preguntas, paleta alternativa, bandera), el editor en pestañas con paletas e íconos
  que se eligen viéndolos, las miniaturas de los videos, y se quita lo viejo.

Cada tarea dice cuánto juicio pide: **mecánico** (seguir el plan y los patrones existentes),
**integración** (unir piezas de Payload, Next y el motor de permisos, con decisiones finas) o
**diseño** (requiere el criterio visual del skill de diseño del proyecto).

| Tarea | Título | Juicio | Fase |
|---|---|---|---|
| 0 | La contraseña de 10 caracteres también en el formulario de Payload | integración | 1 |
| 1 | El catálogo de claves y los moldes | integración | 1 |
| 2 | Las paletas como variables | diseño | 1 |
| 3 | El contrato nuevo | integración | 1 |
| 4 | La colección `sitios`, el acceso y el aislamiento | integración | 1 |
| 5 | La guardia de archivos en uso mira los sitios | integración | 1 |
| 6 | Las reglas de cada guardado | integración | 1 |
| 7 | Las reglas de publicación y el efecto de cada operación | integración | 1 |
| 8 | Publicar y despublicar: `sitio.publicar` | integración | 1 |
| 9 | El endpoint nuevo | integración | 1 |
| 10 | La copia del global a `sitios` | integración | 1 |
| 11 | El endpoint viejo sale de `sitios` | integración | 1 |
| 11b | El panel encuentra el sitio en `sitios` | integración | 1 |
| 12 | Cierre de la fase 1 | integración | 1 |
| 13 | El sitio de Sabrina lee el contrato nuevo | integración | 2 |
| 14 | `packages/secciones`: el catálogo compartido | mecánico | 2 |
| 15 | Los estilos de animación | integración | 2 |
| 16 | La vista previa en una pestaña | integración | 2 |
| 16b | La vista del sitio al costado, mientras se escribe | integración | 2 |
| 17 | La segunda variante de preguntas y la paleta alternativa | diseño | 2 |
| 17b | Paletas e íconos que se eligen viéndolos | diseño | 2 |
| 17c | El editor del sitio en pestañas y los atajos del resumen | diseño | 2 |
| 18 | La bandera de descuento y el botón del pack | diseño | 2 |
| 18b | Miniaturas de los videos | integración | 2 |
| 19 | Quitar lo viejo | integración | 2 |
| 20 | ADR, overview y las reglas anti-IA separadas | mecánico | 2 |
| 21 | Verificación de punta a punta | integración | 2 |

## Lo que el plan usa de los proyectos anteriores

Perfiles y permisos (`2026-12-feat-perfiles-y-permisos`) y la parte 1 del panel por espacios
(`2026-12-feat-panel-espacios`) ya están en la rama. Estos nombres se confirmaron en el código el
2026-12-17; una tarea que encuentre otra cosa se detiene y lo informa.

- **`apps/cms/src/permisos/acceso.ts`:** `regla(permiso, opciones?)` con `OpcionesDeRegla =
  { campoClienta?, incluirPropio?, campoTipo?, sinProtegidos? }`. `campoClienta` se usa tal cual como
  clave del `Where` (`{ [campoClienta]: { in: [...ids] } }`), así que un camino anidado como
  `"version.clienta"` funciona sin cambiar nada. Además `reglaDeCampo(permiso)`,
  `reglaDeGlobal(permiso, idClienta)`, `ocultarSinPermiso(permiso)`, `exigir(req, permiso)` (lanza
  `PermisoDenegado` con `Hace falta el permiso "<clave>".`), `puedeElegirClienta`,
  `clientasDelAlcance`, `eligeClienta`.
- **`permisos/motor.ts`:** `puede(persona, permiso)`, `filtroDeClientas(persona)` (da
  `{ todas: true }` o `{ todas: false, ids }`), `estaActiva`, `permisosEfectivos`,
  `completarPermisos`. **`permisos/persona.ts`:** `resolverPersona(req)`, `personaDe(req, usuario)`,
  `personaDesdeUsuarioPoblado(usuario)`, `debeCambiarSuClave(req)`, `idDeRelacion`,
  `idsDeRelaciones`. Con la marca de la contraseña provisoria, `resolverPersona` da `null` y toda
  regla niega (D8 del panel).
- **`permisos/actorDeSistema.ts`:** `ACTOR_DE_SISTEMA`, `esActorDeSistema(usuario)` y
  `peticionDelSistema(req)`: una petición derivada que comparte la transacción y deja intacto el
  `user` de la petición. Es el ayudante para escribir como el sistema dentro de una petición.
- **`permisos/errores.ts`:** `PermisoDenegado` (403) y `ReglaIncumplida` (400).
- **`permisos/catalogo.ts`:** `ClavePermiso`, `CATALOGO`, `armarCatalogo`; cada módulo en
  `permisos/modulos/<modulo>.ts` (`PERMISOS_SITIO` en `sitio.ts`, con `sitio.ver` y `sitio.editar`).
  Hoy son **26 claves: 17 de nivel clienta y 9 de plataforma** (la parte 1 del panel sumó
  `parametros.ver` y `parametros.editar`). **`permisos/perfilesDuenos.ts`:** `CLAVE_DUENO_AXS`
  (`"duenoAxs"`) y `CLAVE_DUENA_CLIENTA` (`"duenaClienta"`).
- **`apps/cms/src/collections/archivosDeClienta.ts`:** `accesoArchivosDeClienta(recurso: "fotos" |
  "videos")`, `asignarClientaDelArchivo`, `rechazarClientaFueraDelAlcance`,
  `campoClientaDelArchivo(descripcion)`, `seccionesQueUsan(sitio, campo, idArchivo)` (la usa también
  el panel) e `impedirBorrarArchivoEnUso(campo: string, mensaje: string)`, que busca por el nombre
  del campo (`"imagen"` desde `Medios.ts`, `"video"` desde `Videos.ts`) y lee el global
  `sitio-sabrina` con `findGlobal`.
- **Fábricas (`apps/cms/tests/soporte/fabricas.ts`)**, todas como `ACTOR_DE_SISTEMA` con
  `overrideAccess: true`: `crearClienta(datos?)`, `crearPersona({ tipo, alcance?, clientas?:
  Clienta[], perfiles?: Perfil[] })`, `crearDuena(clienta)` (la persona con el perfil protegido de
  clave `duenaClienta`, que hoy se llama «Titular»), `crearEditora(clienta?)`,
  `crearAdministradorAxs()`, `crearPerfil({ tipo, permisos, nombre? })`, `perfilDuena()`,
  `perfilEditora()`, `perfilDuenoDeAxs()`, `PERFILES_INICIALES_ESPERADOS` (Editora con 11 permisos),
  `NOMBRE_DE_LA_TITULAR`, `subirMedio(clienta, texto?)`, `subirVideo(clienta, nombre?)`,
  `peticionDe(usuario)`, `obtenerPayloadDeTest()`. **`tests/soporte/http.ts`:** `pedir(metodo, ruta,
  { como, json })`, `iniciarSesion`, `elegirEspacioDe(usuario, valor)`. **`tests/soporte/migraciones.ts`:**
  `migracionesEntre(desde, hasta)`, `migracionDelTramo`, `argumentosDeMigracion`.
- **El arnés de `permisos-por-clave.test.ts`:** `interface CasoDePermiso { tipo; usaSitio?;
  maximoDePersonas?; intentar(persona, clienta): Promise<boolean> }` y `resultadoDe(accion, estado,
  exito, seHizo)`. Los casos van por módulo (`CASOS_DEL_SITIO`, ...) y se juntan en `CASOS`
  (`as Record<ClavePermiso, CasoDePermiso>`); un permiso sin caso hace fallar la suite.
- **`migracion-de-perfiles.test.ts`** baja y sube un tramo fijo
  (`migracionesEntre("_perfiles_y_alcance", "_sin_bloqueo_de_documentos")`): las migraciones de este
  cambio no entran y ese test no se toca.
- **`adoptarPermisos(payload, correo)`** (`apps/cms/src/scripts/adoptarPermisos.ts`) siembra la
  Editora con su lista de permisos y el nombre «Titular».
- **Del panel por espacios:** `panel/filtroDelEspacio.ts` (`filtroDelEspacio(campo)`,
  `whereDelEspacio`, `clientaDelEspacio`); `panel/sitio.ts` (`globalDelSitio`, `etiquetaDeSeccion`,
  `usosEnElSitio`, `primeraFotoDelSitio`, `direccionPublicaDelSitio(dominio)`); `panel/datos/inicio.ts`
  (`resumenDeLaClienta`, que lee el global para la tarjeta del sitio); `panel/datos/menu.ts` y
  `panel/menu.ts` (el ítem «Mi sitio» o «Sitio» apunta a `/globals/sitio-<slug>`; «Ver el sitio», al
  dominio); `panel/tablaDePermisos.ts` (las columnas Ver, Crear, Editar, Borrar y Asignar; una acción
  sin columna no aparece y un test lo ata); `panel/textos.ts` (`TEXTOS_DEL_PANEL`: todo texto
  visible del panel va ahí); `panel/vistas/exigirVista.ts`; `panel/estilos/panel.css`; el global
  `parametros` (`globals/Parametros.ts`); y `claves/` (`LARGO_MINIMO_DE_CLAVE = 10` en
  `claveProvisoria.ts`; hoy solo lo exige el endpoint `elegirClaveNueva` de `endpoints.ts`).
- **Convenciones que dejó el panel y que valen para lo nuevo:** toda colección con datos de una
  clienta va en `CON_DATOS_DE_CLIENTA` de `tests/integracion/reglas-de-aislamiento.test.ts` (una
  colección sin clasificar hace fallar la suite) y lleva `admin.baseFilter:
  filtroDelEspacio("clienta")`, `disableBulkEdit: true` y `disableBulkDelete: true` (Payload responde
  403 a todo lote sin `overrideAccess`); toda colección y todo global lleva `lockDocuments: false`;
  todo array declara `labels` (lo exige `tests/unitarios/panel/etiquetas-de-arrays.test.ts`, que
  recorre una lista de configuraciones escrita a mano); un componente del panel registrado por ruta
  pide regenerar `src/app/(payload)/admin/importMap.js` con `payload generate:importmap`; un
  componente de cliente no importa `payload`, `persona.ts` ni `actorDeSistema.ts`
  (`importaciones-del-cliente.test.ts`).

Lo que queda por confirmar son detalles de Payload, Next y Vitest; cada tarea los nombra en
"Confirmar en las fuentes antes de implementar".

## Restricciones globales

- pnpm, nunca npm. **Ninguna dependencia nueva.** Las únicas que se suman a un `package.json` son
  versiones que ya están en el lockfile, con la misma versión exacta: `vitest` 5.1.0, `react` y
  `react-dom` 19.2.7, `@types/react` 19.2.17, `@types/react-dom` 19.2.3, `framer-motion` 12.40.0,
  `@types/node` 26.0.0, `typescript` 6.0.3, `zod` 4.6.7 y los paquetes del workspace. La razón es
  D25: el paquete y el sitio necesitan su suite. Si algo pide otra (por ejemplo
  `@vitejs/plugin-react`, `jsdom`, `@playwright/test`), se detiene y se informa. Después de cada
  `pnpm install`, `pnpm audit` sin avisos nuevos.
- TypeScript estricto. Identificadores en español sin tildes ni ñ: `camelCase` para variables,
  funciones y campos de Payload, `PascalCase` para tipos y componentes, `UPPER_SNAKE_CASE` para
  constantes. Propiedades del contrato en camelCase español.
- CERO em-dash en todo texto visible: mensajes de error, etiquetas del panel, contenido de los
  fixtures, textos del sitio. Mensajes de error en español.
- **«Cliente» en todo lo que lee una persona** (D17 del panel): etiquetas y opciones de campos,
  menú, `textos.ts`, descripciones de permisos y mensajes de error de la API y del panel dicen
  «cliente» o «clientes», con concordancia («del cliente», «ese cliente»). Los identificadores, los
  slugs, las columnas y el valor guardado `tipo: "clienta"` siguen siendo `clienta`, y la colección
  sigue generando el tipo `Clienta`. El perfil protegido de cada cliente se llama **«Titular»**
  (clave interna `duenaClienta`, fábrica `crearDuena`); «Dueño de Axs» no cambia. El contenido del
  sitio de Sabrina (sus textos) no entra en esta regla.
- Los textos visibles del panel nuevos van en `TEXTOS_DEL_PANEL` (`apps/cms/src/panel/textos.ts`),
  como los de la parte 1, nunca escritos en el componente.
- **Ningún componente escribe un color, un texto visible ni el orden de las secciones.** Las
  etiquetas de accesibilidad que describen un control (`aria-label="Escena siguiente"`) quedan en
  el componente (D36). Una sección de catálogo nunca nombra una fuente: usa `var(--fuente-titulos)`
  y `var(--fuente-texto)`.
- **Toda decisión de acceso pasa por `permisos/acceso.ts`** o, en los hooks, por
  `resolverPersona`/`personaDe` y las funciones del motor. Ninguna regla pregunta por un rol ni por
  el nombre de un perfil. Los nombres de perfil aparecen solo en `apps/cms/tests/soporte/fabricas.ts`
  y en las migraciones.
- **Las reglas de datos no tienen exentos:** las de cada guardado y las de publicación valen
  también para `ACTOR_DE_SISTEMA` y con `overrideAccess: true`. Las reglas de permiso (quién
  publica, quién cambia molde o clienta) exceptúan solo a `ACTOR_DE_SISTEMA`, reconocido por
  referencia, y corren también con `overrideAccess: true`.
- **Una barrera, un test:** donde una regla tiene dos barreras (una regla de acceso y un hook, un
  hook y la validación de Payload, un hook y `filterOptions`), hay un test que aísla cada una (por
  su mensaje, por el camino que solo una de las dos ve, o llamando la función directo).
- **Riesgos que encontraron las revisiones del proyecto de permisos** (valen acá):
  - Nunca pasar `user` junto con un `req` compartido a la API local: `createLocalReq` le pone ese
    `user` al `req` y el resto de la petición corre como él. Para escribir como el sistema dentro
    de una petición, `peticionDelSistema(req)` de `permisos/actorDeSistema.ts` (la usa
    `restablecerClave`, D9 del panel).
  - "Es la misma persona" nunca se decide desde el `data` de un cambio: el id sale de
    `originalDoc` o del `id` de la operación.
  - El aislamiento es opcional por regla: toda regla sobre `sitios` o sus versiones pasa
    `campoClienta`, y un test falla si se olvida.
  - `puede` ya rechaza a la persona inactiva; donde no se llama a `puede`, la regla la rechaza ella.
  - Ningún hook de lectura de `perfiles` resuelve la persona.
  - Un `Where` de acceso nunca lleva un valor mal formado: una lista vacía es `false`, nunca
    `{ in: [] }`.
- Test primero en todo. Cada test nuevo se ve fallar antes del código. Cada regla se valida además
  rompiéndola a mano, viendo fallar al menos un test que la nombra y restaurando: una regla por
  ciclo. Los tests que editan o borran crean sus propios datos; los compartidos son de solo lectura.
- La suite se corre con `pnpm test` desde la raíz (recorre todos los paquetes con script `test`).
  Necesita `cms-postgres-1` levantado. La salida de Vitest se filtra con `grep -a`. Un archivo del
  CMS: `pnpm --filter @axs/cms exec vitest run tests/<ruta>`; del paquete:
  `pnpm --filter @axs/secciones exec vitest run tests/<ruta>`; del sitio:
  `pnpm --filter @axs/sabrina exec vitest run tests/<ruta>`; del contrato:
  `pnpm --filter @axs/cms-client exec vitest run tests/<ruta>`.
- **Después de cada tarea:** la suite está en verde y `endpoint-sitio.test.ts` pasa. Hasta la
  tarea 10 pasa sin cambiar ninguna comprobación; la 11 cambia las que nombra, con su porqué; la 19
  lo reemplaza. Una tarea que deje cualquiera de las dos cosas rota es un defecto del plan: se
  detiene y se informa.
- No se lee ningún archivo `.env` (`.env`, `.env.*`, `.env.example`) ni se imprimen variables de
  entorno. Lo que un comando necesita va en su línea de comando.
- No se escribe en las bases `axs_cms` ni `axs_cms_baseline`, ni en `apps/cms/media`. **La base del
  desarrollador no se migra nunca**: la maneja `push`. Toda base de verificación se llama
  `axs_verif_*` y se borra al terminar. No se tocan los contenedores `cms-postgres-1` (solo se usa),
  `axs-local-cms-1` ni `axs-local-sabrina-1`, ni sus puertos (3000 y 3001): las verificaciones usan
  3100 (sitio) y 3101 (CMS). Todo comando de Payload que corra `onInit` fuera de los tests lleva
  `MEDIA_DIR` apuntando a un directorio temporal de `mktemp -d`.
- Las migraciones de esquema se generan con `payload migrate:create <nombre>` contra una base
  `axs_verif_*` propia. Arreglos a mano conocidos: la importación de tipos pasa a `import type`; en
  una migración que crea tablas, `down()` suelta primero las columnas y restricciones que apuntan a
  ellas. Cada migración se registra en `apps/cms/src/migrations/index.ts`, su cabecera dice qué se
  arregló a mano, y se regenera `apps/cms/src/payload-types.ts` con `payload generate:types`. Se
  prueba aplicando, revirtiendo y volviendo a aplicar. **Postgres no deja usar un valor nuevo de un
  tipo enumerado en la misma transacción que lo agrega:** el valor se agrega en una migración y se
  usa en otra (Payload corre cada migración en su propia transacción,
  `@payloadcms/drizzle/dist/migrate.js:61-87`).
- **Identificadores de la base de hasta 63 caracteres.** Las versiones duplican las tablas
  (`_sitios_v_blocks_...`) y Postgres trunca en silencio los nombres de restricciones e índices
  largos, lo que puede hacer chocar dos. Toda migración generada se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados; si hay, `dbName` corto en el bloque o el
  campo.
- Toda tarea que cambie lo que ve el público de Sabrina termina con la **comparación de capturas**
  de la sección siguiente. Toda tarea de diseño sigue además `.claude/skills/impeccable/SKILL.md` y
  `docs/anti-ia-principios.md`, y termina con capturas que Fabricio aprueba antes de fusionar la
  rama (D41): se guardan y se listan en el informe, no se esperan para seguir.
- Las reglas de `.superpowers/sdd/tareas-permisos/reglas-para-implementadores.md` (27
  comportamientos de Payload 3.93 que ya costaron rondas de revisión) siguen valiendo, con este
  diseño en lugar del de permisos como especificación. El contrato del implementador de la parte 1
  del panel (`.superpowers/sdd/tareas/contrato-implementador.md`) vale también, cambiando su
  especificación por la de esta carpeta.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos
  `odd/`. No se commitean `.atl/` ni los PNG de capturas.
- Parámetros de este cambio: ninguno (diseño, sección 16). El tope de 8 reels sigue como constante.
  Las vidas de los tokens de vista previa (DP14, DP26) y el tamaño de la miniatura de un video
  (DP27) son constantes técnicas, no decisiones de negocio.

## Cómo se comparan las capturas

Es el mismo procedimiento en cada tarea que lo pide. Lo arma la tarea 2.

**Qué se compara.** La página entera de `http://localhost:3100/` a 1440x900 y a 390x844, con
movimiento reducido emulado, contra las capturas de referencia que la tarea 2 toma con el código
del punto de partida de la rama, antes de cambiar nada. Siempre contra la referencia, nunca contra
la tarea anterior. Con movimiento reducido la portada cae a `HeroEstatico` (D46).

**Cómo se arma.**
1. Base vacía: `docker exec cms-postgres-1 psql -U axs -d postgres -c 'CREATE DATABASE axs_verif_capturas'`.
2. Contenido de referencia, en un `MEDIA_DIR` de `mktemp -d` (la carga inicial crea el esquema con
   `push` porque `NODE_ENV` no es `production`):
   `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_capturas PAYLOAD_SECRET=capturas PAYLOAD_SERVER_URL=http://localhost:3101 MEDIA_DIR=<tmp> pnpm --filter @axs/cms cms:seed`.
   Si la base se armó con `payload migrate` y el comando corre con `NODE_ENV=production` (como en las tareas 19 a 21), se niega salvo con
   `-- --forzar` al final (`pnpm --filter @axs/cms cms:seed -- --forzar`; el `--` hace falta para que `payload run` le pase la opción, D112).
3. CMS en segundo plano con las mismas variables: `pnpm --filter @axs/cms exec next dev --port 3101`.
4. Sitio: `CMS_URL=http://localhost:3101 pnpm --filter @axs/sabrina build`, después
   `pnpm --filter @axs/sabrina exec next start --port 3100` en segundo plano.
5. Con `sites/influencers/sabrina/pruebas/capturas/capturar.mjs` (D82 y D84: la herramienta de navegador del
   asistente renderiza al 90 % y no puede cumplir el paso 0), por cada captura:
   `PLAYWRIGHT_CORE=<carpeta de playwright-core 1.59.1> node sites/influencers/sabrina/pruebas/capturas/capturar.mjs --salida .superpowers/sdd/capturas/tarea-<N>/<nombre> --url http://localhost:3102/`.
   Por cada ancho (1440 y 390) abre un contexto con el viewport exacto, `deviceScaleFactor` 1 y movimiento reducido,
   se detiene si `innerWidth` no es el ancho pedido, corre el script de preparación (bajar la página de a un alto de
   ventana con pausas de 150 ms hasta el final, volver arriba, esperar `document.fonts.ready` y `decode()` de cada
   `img`) y captura la página entera. Escribe `<ancho>.png` y `marcador.txt` (cuántas secciones con `id` tiene la
   página y una huella de sus archivos de JavaScript: dice qué build se capturó). Se captura el punto de partida al
   menos dos veces (`.../base-a`, `.../base-b`) y la rama al menos una (`.../rama-1`), en la misma tanda; las carpetas
   `.superpowers/sdd/capturas/` no se versionan.
6. Comparar:
   `node sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs --veredicto --bases <base-a>/1440.png <base-b>/1440.png --ramas <rama-1>/1440.png`
   (criterio de D80), y lo mismo con 390. Los `marcador.txt` de las bases y de la rama tienen que diferir (otro
   build) y los de las dos bases coincidir.
7. Desmontar: cortar los dos procesos por su PID, borrar `axs_verif_capturas` y el `MEDIA_DIR`.

**Qué cuenta como diferencia.** Una diferencia es un tamaño de imagen distinto (otro alto de
página) o cualquier píxel con algún canal RGBA distinto, sin tolerancia, fuera de las máscaras. Las
máscaras salen solo de la tarea 2: zonas que ya difieren entre dos capturas del mismo código de
referencia (ruido), cada una con su porqué. Ninguna tarea de este plan cambia a propósito un píxel
del sitio publicado de Sabrina: una diferencia detiene la tarea hasta arreglarla, salvo que quien
implementa muestre que es ruido (aparece también entre dos capturas de la referencia), y entonces
se suma a las máscaras con su porqué y lo dice el informe.

**Con movimiento.** Además, sin emular movimiento reducido, por cada ancho cinco cuadros de la
portada (desplazamiento 0, 25 %, 50 %, 75 % y 100 % de su alto, con `window.scrollTo` y una espera
de 1,5 s), comparados a ojo con los mismos cuadros de la referencia, que la tarea 2 también toma.
La persona que recorre el sitio animado es Fabricio, en el cierre.

## Foco de revisión

Entradas que el diseño implica y que más daño harían si fallan; cada una tiene su test en la tarea
que se nombra.

1. **Una persona de otra clienta pide borradores o versiones por un camino lateral:**
   `GET /api/sitios/versions`, `GET /api/sitios/versions/<id>`, `GET /api/sitios/<id>?draft=true`,
   `POST /api/sitios/versions/<id>` (restaurar), y el endpoint con un token de vista previa de otro
   sitio. Recibe 403 o 404 y nada del contenido. Tareas 4, 16 y 16b.
2. **Los caminos de publicar que no se ven como publicar:** un `PATCH` con `draft=true` y
   `_status: "published"` publica (`utilities/update.js:41`); restaurar sin `draft=true` una versión
   guardada como borrador escribe la tabla principal como borrador y despublica
   (`restoreVersion.js:240-247`). Los dos piden su permiso. Tareas 7 y 8.
3. **Un global con lo opcional vacío al copiar y al adaptar:** sin reels (la sección se copia
   oculta y la página sigue sin dibujarla), un reel sin descripción ni enlace, un pilar sin nota,
   un título de reels vacío. La copia no se detiene y el endpoint viejo responde igual. Tareas 10
   y 11.
4. **La bandera alrededor de la medianoche de Argentina con el servidor en UTC:** vence el día D,
   se ve el D a las 23:59 de Argentina y no se ve el D+1 a las 00:00 de Argentina. Tarea 9.
5. **Un botón que lleva a una sección oculta o quitada, y la página con secciones ocultas:** no se
   publica; la página publicada no dibuja las ocultas ni sus anclas, y los anclas de hoy
   (`#pilares`, `#contacto`, `#reels`) siguen iguales. Tareas 7 y 13.
6. **La vista al costado como camino lateral:** con un token válido de su propio sitio, alguien
   manda en los datos sin guardar el id de una foto o un video de otro cliente, o cambia `clienta`
   o `molde`, o manda un cuerpo enorme. La respuesta nunca trae un archivo de otro cliente (queda
   afuera y se nombra en `avisos`), `clienta` y `molde` salen de lo guardado, y un cuerpo de más de
   `TOPE_DEL_CUERPO_EN_VIVO` responde 413. Tarea 16b.
7. **La contraseña corta por un camino lateral:** la cuenta propia, la ficha de otra persona, el
   alta, el primer registro y `reset-password` rechazan una contraseña de menos de 10 caracteres
   (contados como caracteres, no como unidades de texto) y no cambian nada. Tarea 0.

## Decisiones del plan

Lo que el diseño dejó a quien construye y el plan resolvió con la opción más chica. Se anotan en
`decisiones.md` al ejecutar la tarea que las usa.

- **DP1. Nombres de variantes.** `faq`: `acordeon` (la de hoy) y `abierta`; `testimonios`:
  `destacadoYLista`; `sobreMi`: `fotoAlCostado`; `contacto`: `formulario`; `marcas`: `franja`;
  `comoTrabajo`: `pasos`; `proposito`: `frase`; `sabrinaHero`: `escenas`; `sabrinaPilares`:
  `mosaico`; `sabrinaExperiencias`: `galeria`; `sabrinaPack`: `destacado`; `sabrinaReels`:
  `pasarela`.
- **DP2. Claves reservadas desde el principio.** `abierta` y la paleta `sabrinaAlternativa` existen
  en el catálogo desde la tarea 1, así los tipos enumerados de la base se migran una sola vez (tarea
  4). El molde `sabrina` las lista recién cuando están diseñadas (tarea 17), igual que el estilo
  `sin-animacion` (tarea 15). Ningún molde ofrece algo que no se ve bien.
- **DP3. Nombres del contrato.** El tipo del contrato es `ContenidoDeSitio` (no `Sitio`, que es el
  tipo de Payload de la colección), y cada sección es `SeccionDe<Tipo>` (`SeccionDeFaq`,
  `SeccionDeSabrinaHero`), para no chocar con los `Seccion*` del contrato viejo mientras conviven.
  Los esquemas de los elementos que no cambian se reusan: `MedioSchema`, `VideoSchema`,
  `ItemFaqSchema`, `TestimonioSchema`, `PasoTrabajoSchema`, `ExperienciaSchema`,
  `EtiquetaConIconoSchema`, `EscenaHeroSchema`. `RedSocialSchema` queda solo para el contrato
  viejo: el pie nuevo usa `EnlaceSchema` (DP25).
- **DP4. Dos campos de hoy cambian de nombre.** `pilares[].variante` pasa a `lugar` (no se confunde
  con la variante de la sección). `reels[].enlace` pasa a `accion`, una acción `enlace` o nula
  (hoy, texto vacío).
- **DP5. El formulario de contacto no lleva campo de acción:** siempre abre el WhatsApp del sitio.
  El mensaje se arma con lo escrito, sin palabras fijas: nombre, contacto y mensaje separados por
  saltos de línea. Sus etiquetas, el texto del botón y la confirmación pasan al CMS.
- **DP6. El botón flotante solo admite una acción `whatsapp`** (con mensaje opcional): el diseño
  dice que el sitio nunca pierde la forma de contacto.
- **DP7. El pack lleva un `boton` opcional, vacío al copiar** (hoy no tiene). Su aspecto se diseña
  en la tarea 18; hasta entonces un pack con botón no se puede publicar (regla en la tarea 7, se
  quita en la 18).
- **DP8. Qué es publicar y qué es despublicar.** Una operación sobre `sitios` **publica** si deja la
  tabla principal con `_status: "published"`, y **despublica** si la deja con `_status: "draft"`
  cuando estaba publicada. Se decide en un hook `beforeOperation`, que ve `args.draft` en
  `create`, `update` y `restoreVersion` y corre también con `overrideAccess`. Editar varios sitios
  de una vez (`update` con `where`) se rechaza para toda persona, porque cada uno tendría su efecto:
  "Los sitios se editan de a uno.". Son dos barreras: `disableBulkEdit` y `disableBulkDelete` de la
  colección (la convención del panel, D14 del panel: Payload responde 403 a todo lote sin
  `overrideAccess`) y el hook, que cubre la API local con `overrideAccess: true`.
- **DP9. Dos barreras para publicar.** La regla `update` pide `sitio.publicar` cuando el `data`
  trae `_status: "published"` (guardar como publicado y restaurar una versión publicada: en 3.93
  `restoreVersion` le pasa a `update` el estado que escribe, `restoreVersion.js:63-83`). El hook de
  DP8 lo pide en todos los caminos, incluido el `PATCH` sin `draft=true`, que la regla de acceso no
  distingue de un borrador (`updateByID.js:95-99` corre antes de que Payload decida,
  `utilities/update.js:41-43`). Despublicar pide `clientas.editar`, solo en el hook.
- **DP10. Las reglas de publicación miran el efecto de la operación, no el `data`.** Restaurar como
  borrador una versión publicada le pasa al `beforeChange` de la colección el `_status` de la
  versión (`restoreVersion.js:198-208`) aunque escriba un borrador. El hook de DP8 guarda el efecto
  en un `WeakMap<PayloadRequest, EfectoSobreLoPublicado>` privado de `secciones/publicacion.ts`; el
  `beforeChange` lo lee. Sin efecto anotado, corre las reglas de publicación (falla cerrado).
- **DP11. Errores.** Un dato que no puede quedar así: `ValidationError` de Payload (400) con `path`
  y uno de los mensajes de la tabla "Mensajes". Quien no puede: `PermisoDenegado` (403).
- **DP12. Los valores de las paletas viven en `packages/secciones/src/paletas/`**, que no importa
  React, y se exportan como `@axs/secciones/paletas`. El CMS los usa para la copia (comparar el
  acento) y para el adaptador (el acento del contrato viejo). Los tests de "ningún color escrito"
  excluyen esa carpeta y nada más.
- **DP13. Los textos que hoy escribe el sitio** ("Charlemos", "También organizo", las etiquetas y la
  confirmación del formulario, el SEO, la localidad y el país del JSON-LD) los escribe la copia
  desde una constante `TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO`, y la tarea 13 los quita del sitio.
- **DP14. Token de vista previa:** `base64url(JSON {sitio, persona, vence})` + `.` + HMAC-SHA256 con
  una clave derivada de `PAYLOAD_SECRET` y la etiqueta `"vista-previa"`, con `node:crypto` y
  `timingSafeEqual`. Vida: `VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS = 10` para abrir la vista
  previa en una pestaña, y `VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS = 120` para la vista al costado
  (DP26), que viaja dentro del panel. Viaja en la cabecera `X-Vista-Previa`. Cualquier falla
  (firma, vencido, otro sitio, la persona ya no puede) responde 401 con el mismo cuerpo
  `{ error: "Vista previa no válida" }`.
- **DP15. `urlDelSitio`** es `direccionPublicaDelSitio(clienta.dominio)` de `panel/sitio.ts` (ya
  existe y la usa «Ver el sitio» del menú): `https://<dominio>`, el dominio tal cual si ya trae el
  protocolo, o `null` si `dominio` está vacío. Se mueve a `apps/cms/src/secciones/contrato/` en la
  tarea 9 y el panel la importa de ahí, así el sitio y el menú no pueden diferir.
  La dirección base de la vista previa sale de `URL_BASE_DE_VISTA_PREVIA` si está definida, si no
  de `urlDelSitio`; si no hay ninguna, `admin.preview` devuelve `null` y el panel no muestra el
  botón.
- **DP16. La bandera vence** al terminar el día `venceEl` en `America/Argentina/Buenos_Aires`
  (UTC-3 fijo, sin horario de verano). La función recibe `ahora` para poder probarla.
- **DP17. La guardia de archivos busca por la configuración:** recorre los campos `upload` de la
  colección (dentro de grupos, listas y de cada bloque de `config.blocks`) que apuntan a la
  biblioteca, no por el nombre del campo.
- **DP18. `sitio.publicar` le llega también a lo que crea perfiles:** la migración lo suma a todo
  perfil con `sitio.editar`; Editora de `adoptarPermisos` y `PERFILES_INICIALES_ESPERADOS` lo
  suman; la Titular lo tiene por su clave (`duenaClienta`, tiene todo lo de nivel clienta). Nadie
  termina pudiendo menos que hoy. En la tabla de casillas de un perfil entra una columna nueva,
  «Publicar» (la acción `publicar` no tiene columna y no aparecería).
- **DP19. El endpoint viejo sin sitio publicado responde 404** `{ error: "Sitio no encontrado" }`
  (la rama que ya tiene para un global ausente), en lugar del 422 de hoy con el global vacío.
- **DP20. Desde la tarea 11 el global queda oculto en el panel y de solo lectura** para toda
  persona: lo publicado ya sale de `sitios`, y una edición del global se perdería sin aviso.
- **DP21. Vista previa de un borrador incompleto:** el endpoint valida cada sección con su esquema;
  la que no lo cumple queda afuera de `secciones` y se nombra en `avisos`, junto con lo que
  impediría publicar (las reglas de publicación y los campos obligatorios vacíos).
- **DP22. Largos máximos:** cada campo de texto lleva `maxLength`; el valor inicial es el doble del
  largo del texto más largo de Sabrina en ese campo, redondeado a la decena, con un tope que quien
  implementa justifica leyendo el CSS del componente. La tarea 21 los prueba en capturas con cada
  campo lleno hasta su máximo y los corrige si algo se rompe.
- **DP23. Reels sin elementos:** una sección de reels visible necesita al menos un reel (regla 10);
  la copia de un global sin reels la deja oculta. La página sigue sin dibujarla.
- **DP24. El sitio conoce su slug** por una constante `SLUG_DEL_SITIO = "sabrina"` en
  `sites/influencers/sabrina/lib/sitio.ts`: es un identificador, no un texto visible.

Decisiones que suma la puesta al día del 2026-12-17 (D52 a D58):

- **DP25. Los enlaces libres del pie** (pedido de Fabricio del 2026-12-15). El grupo `pie` lleva
  `enlaces` en lugar de `redes`: una lista de `{ texto, icono, url }` donde la clienta suma sus
  redes y cualquier otro enlace, con texto libre, un ícono de `ICONOS` que elige viéndolo (tarea
  17b) y una dirección `https://` (regla 8). En el contrato, `pie.enlaces: EnlaceSchema[]` con
  `EnlaceSchema = z.object({ texto: z.string(), icono: IconoSchema, url: <el mismo refine https que
  AccionEnlaceSchema> })`. En el panel: etiqueta «Enlaces», `labels: { singular: "Enlace", plural:
  "Enlaces" }`, y los campos «Texto», «Ícono» y «Dirección». Vive en el pie y no como una sección
  de la página porque el pie no ocupa lugar (diseño, sección 4). `ICONOS` suma íconos genéricos para
  enlaces (`link`, `globe`, `envelope-simple`) y los logos de las redes más usadas. El JSON-LD del
  sitio (`sameAs`) toma la `url` de cada enlace. El copiado (tarea 10) pasa `redes.redes[]` a
  `pie.enlaces[]` con `etiqueta` a `texto`; el adaptador (tarea 11) hace lo inverso.
- **DP26. La vista al costado usa la vista en vivo de Payload, sin su paquete** (parte 2 del panel
  y pedido del 2026-12-15: "que se actualice con lo que se escribe antes de guardar"). Reemplaza en
  parte a D17 del diseño. `Sitios` declara `admin.livePreview` con dos tamaños («Celular» 390x844 y
  «Computadora» 1440x900) y una `url` que firma un token de vida `VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS`
  para la persona y el sitio. Payload 3.93.0 dibuja el formulario y el sitio al costado y, en cada
  cambio del formulario, le manda al marco un mensaje `{ type: "payload-live-preview", data, ... }`
  con los datos sin guardar (`@payloadcms/ui/dist/elements/LivePreview/Window/index.js:46-72`); el
  marco tiene que avisar antes que está listo con `{ type: "payload-live-preview", ready: true }` al
  origen del CMS (`providers/LivePreview/index.js:154-170`). El paquete `@payloadcms/live-preview`
  que hace ese apretón de manos no está en el lockfile y no se suma: el sitio lo hace con su propio
  componente. Con los datos sin guardar, el sitio le pide al CMS el contrato armado
  (`POST /api/sitios/<slug>/vista-previa`, tarea 16b) y lo dibuja en el navegador con el mismo
  `Renderizador`. Nada de lo que se escribe se guarda hasta que la clienta guarda.
- **DP27. Miniaturas de video: un cuadro que toma el navegador** (pedido del 2026-12-15 y D17 del
  panel). Payload no genera una imagen de un MP4, y en el servidor haría falta `ffmpeg`, que no se
  suma. `videos` gana un campo `miniatura`: un JPEG de un cuadro del video, de hasta 320 px de ancho,
  guardado como texto `data:image/jpeg;base64,...` de hasta `LARGO_MAXIMO_DE_LA_MINIATURA = 60000`
  caracteres. Lo genera el navegador al elegir el archivo (el formulario de un video y la subida en
  lote) o, para un video ya subido sin miniatura, al abrir su ficha. El servidor solo acepta ese
  prefijo y ese largo. Sin miniatura, la ficha neutra de hoy. Es una propuesta que espera el visto
  bueno de Fabricio; la alternativa es pedir una foto de portada al subir el video.
- **DP28. El editor del sitio en pestañas.** Las pestañas son un campo `tabs` de Payload sin
  `name` (no cambia la forma del dato): «Secciones» (la lista ordenada: arrastrar, mostrar u ocultar,
  variante y contenido de cada una, cada fila con la etiqueta de su tipo y su primera foto), «Contacto
  y enlaces» (`datosDeContacto`, `cabecera`, `pie`, `botonFlotante`), «Colores y movimiento»
  (`paleta`, `estiloDeAnimacion`), «Bandera» y «Buscadores» (`seo`). La maqueta aprobada tiene una
  pestaña por parte del sitio porque se dibujó sobre el global de orden fijo; con orden y visibilidad
  editables, las secciones son una lista. Es una propuesta: si Fabricio prefiere una pestaña por
  sección, cambia solo la tarea 17c.
- **DP29. El mínimo de la contraseña vale por todos los caminos** (D18 del panel, respuesta de
  Fabricio del 2026-12-17). Un `beforeOperation` de `usuarios`, `exigirLargoMinimoDeClave`, mira
  `args.data.password` en `create`, `update` y `resetPassword`, para toda persona y también para el
  actor de sistema (la provisoria más corta tiene 12 caracteres: `rio-0000-mar`). Usa la misma
  regla que `elegirClaveNueva`, `claveDemasiadoCorta(clave)` en `claves/claveProvisoria.ts`, y el
  mismo mensaje: `La contraseña nueva tiene que tener al menos 10 caracteres.`.
- **DP30. Cómo se edita una sección exclusiva de un sitio a medida** (pedido del 2026-12-15). No
  pide trabajo aparte: es el diseño de los moldes. Una exclusiva es un tipo con el prefijo del
  sitio (`sabrinaPilares`) que vive en cuatro lugares: su clave en el catálogo del molde
  (`packages/cms-client/src/catalogo/sabrina/claves.ts`, tarea 1), su esquema del contrato
  (`catalogo/sabrina/esquemas.ts`, tarea 3), su bloque de Payload
  (`apps/cms/src/secciones/bloques/sabrina/`, tarea 4) y su componente en el sitio, registrado solo
  en el registro de ese sitio (`REGISTRO_DE_SABRINA`, tareas 13 y 14). Todos los bloques están en
  `config.blocks`, pero el panel le ofrece a cada sitio solo los tipos de su molde (`filterOptions`
  del campo `secciones`, tarea 4) y el servidor rechaza los demás (regla 1, tarea 6). El formulario
  de edición es el que Payload arma con los campos del bloque: no hace falta un componente de
  edición propio. La tarea 20 lo deja escrito en el ADR-005 como el camino para la próxima clienta a
  medida.

### Mensajes

Los que piden los tests, exactos. `<etiqueta>` es la etiqueta singular del bloque en el panel
(`ETIQUETAS_DE_TIPO`), entre comillas angulares.

| Regla | `path` | Mensaje |
|---|---|---|
| 1, tipo | `secciones.<i>` | `«<etiqueta>» no se puede usar en este sitio.` |
| 1, variante | `secciones.<i>.variante` | `Esa variante no está disponible para «<etiqueta>».` |
| 1, paleta | `paleta` | `Esa paleta no está disponible para este sitio.` |
| 1, estilo | `estiloDeAnimacion` | `Ese estilo de animación no está disponible para este sitio.` |
| 2 | `secciones.<i>` (la segunda) | `«<etiqueta>» ya está en el sitio: cada sección va una sola vez.` |
| 3, obligatoria | `secciones` | `«<etiqueta>» no se puede quitar ni ocultar.` |
| 3, mínimo | `secciones` | `El sitio tiene que mostrar al menos <n> secciones.` |
| 4 | `secciones.<i>` | `«<etiqueta>» tiene que ir al principio.` |
| 5 | `secciones.<i>` (la tercera) | `No pueden ir más de dos secciones seguidas con el mismo diseño: «<a>», «<b>» y «<c>».` |
| 6, testimonios | `secciones.<i>.testimonios` | `Solo un testimonio puede ir destacado.` |
| 6, pilares | `secciones.<i>.pilares` | `Solo un pilar puede ocupar el lugar grande.` / `Solo un pilar puede ocupar la banda.` |
| 7 | ruta del campo | `Ese ícono no está en la lista.` |
| 8 | ruta del campo | `El enlace tiene que empezar con https://` (el de hoy, `MENSAJE_ENLACE_INVALIDO`) |
| 9 | ruta del campo | `Este texto admite hasta <n> caracteres.` |
| 10 | ruta de la lista | `Esta lista necesita al menos un elemento.` |
| Acción `seccion` | ruta de la acción | `El botón lleva a «<etiqueta>», que no está visible en el sitio.` |
| Archivos | ruta del campo | `Ese archivo no es del cliente de este sitio.` |
| Pack con botón (DP7) | `secciones.<i>.boton` | `El botón del pack todavía no está disponible.` |
| Molde o clienta | n/a (403) | `Solo Axs cambia el molde o el cliente de un sitio.` |
| Varios a la vez | n/a (403) | `Los sitios se editan de a uno.` |
| Contraseña corta (DP29) | n/a (400) | `La contraseña nueva tiene que tener al menos 10 caracteres.` (el de hoy de `elegirClaveNueva`) |
| Miniatura (DP27) | `miniatura` | `La miniatura del video no es válida.` |
| Vista al costado, cuerpo (DP26) | n/a (413) | `Los datos de la vista previa son demasiado grandes.` |

Los mensajes que nombran al cliente siguen la regla de «cliente» de las restricciones globales.

---

## Fase 1: el modelo nuevo junto al viejo

### Task 0: La contraseña de 10 caracteres también en el formulario de Payload

**Juicio:** integración. Es chica, pero toca el ingreso: test primero y rotura de cada camino.

Respuesta de Fabricio del 2026-12-17 (D18 del panel): el mínimo de 10 caracteres vale también al
cambiar la contraseña desde el formulario propio de Payload (la cuenta y la ficha de la persona),
no solo al elegir la nueva después de una provisoria. Hoy lo exige solo `elegirClaveNueva`
(`apps/cms/src/claves/endpoints.ts:137`). DP29.

**Files:**
- Modify: `apps/cms/src/claves/claveProvisoria.ts` (junto a `LARGO_MINIMO_DE_CLAVE`),
  `apps/cms/src/claves/endpoints.ts` (`elegirClaveNueva` usa la regla compartida; su respuesta no
  cambia), `apps/cms/src/claves/reglasDeClaves.ts`, `apps/cms/src/collections/Usuarios.ts`
- Create: `apps/cms/tests/unitarios/claves/largoDeLaClave.test.ts`,
  `apps/cms/tests/integracion/largo-de-la-clave.test.ts`

**Interfaces:**
- Produces, en `claves/claveProvisoria.ts`:
  ```ts
  export const MENSAJE_CLAVE_CORTA: string; // `La contraseña nueva tiene que tener al menos ${LARGO_MINIMO_DE_CLAVE} caracteres.`, el de hoy
  export function claveDemasiadoCorta(clave: string): boolean; // Array.from(clave).length < LARGO_MINIMO_DE_CLAVE
  ```
- Produces, en `claves/reglasDeClaves.ts`:
  `export const exigirLargoMinimoDeClave: CollectionBeforeOperationHook`: en `create`, `update` y
  `resetPassword`, si `args.data.password` es un texto no vacío y `claveDemasiadoCorta`, lanza
  `ReglaIncumplida(MENSAJE_CLAVE_CORTA)` (400). Vale para toda persona y para el actor de sistema
  (la provisoria más corta, `rio-0000-mar`, tiene 12). Va en `beforeOperation` de `usuarios` justo
  después de `soloElegirLaClaveNueva`; `reconocerPedidoDeRecuperarLaClave` sigue última.
- El formulario de Payload no cambia: muestra el mensaje del servidor.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** que `resetPassword` corre los
`beforeOperation` con la contraseña en `args.data` (`auth/operations/resetPassword.js:27`), que el
primer registro pasa por el `create` de la colección (`auth/operations/registerFirstUser.js:37`) y
que la cuenta (`/admin/account`) y «Cambiar contraseña» de la ficha guardan con un `update` que trae
`password` en el dato.

- [x] **Step 1: Tests unitarios, en rojo** (`largoDeLaClave.test.ts`): `nueve caracteres es corta`,
  `diez no`, `cuenta caracteres y no unidades de texto` (nueve emojis es corta aunque su `length`
  sea 18; diez emojis no), `los espacios cuentan`.
- [x] **Step 2: Tests de integración, en rojo** (`largo-de-la-clave.test.ts`). Cada rechazo responde
  400 con `MENSAJE_CLAVE_CORTA` y comprueba que nada cambió: se sigue entrando con la contraseña
  anterior y no con la corta.
  - `nadie cambia su propia contraseña por una de 9 caracteres desde su cuenta` (`PATCH
    /api/usuarios/<su id>`) y `con 10 sí` (200 y entra con la nueva).
  - `la Titular no le pone una de 9 caracteres a su Editora desde la ficha`, y la marca de la
    provisoria de esa Editora, si la tenía, sigue (el hook de D12 del panel no llegó a correr).
  - `el alta de una persona con una contraseña corta se rechaza` (`POST /api/usuarios` como el
    Dueño de Axs): no se crea nadie.
  - `el primer registro con una contraseña corta se rechaza`, sobre una base vacía propia, con el
    patrón de `primer-registro.test.ts`.
  - `restablecer por token con una contraseña corta se rechaza`: el token sale de
    `payload.forgotPassword({ collection: "usuarios", data: { email }, disableEmail: true })`;
    `POST /api/usuarios/reset-password` da 400.
  - `el sistema tampoco escribe una contraseña corta`: la API local con `user: ACTOR_DE_SISTEMA` y
    `overrideAccess: true` lanza `ReglaIncumplida`.
  - Una barrera, un test: `exigirLargoMinimoDeClave` llamado directo con `operation:
    "resetPassword"` lanza (aísla el hook de la validación del campo de Payload).
  - Los tests de hoy de `clave-nueva.test.ts` pasan sin cambios (mismo mensaje).
- [x] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms exec vitest run tests/integracion/largo-de-la-clave.test.ts tests/unitarios/claves/largoDeLaClave.test.ts`.
- [x] **Step 4: Implementar** con las firmas de arriba; `elegirClaveNueva` pasa a usar
  `claveDemasiadoCorta` y `MENSAJE_CLAVE_CORTA`.
- [x] **Step 5: Verde y suite completa.** Run: `pnpm test`.
- [x] **Step 6: Validar rompiendo:** cada operación de la lista del hook (sacar `update`, `create`,
  `resetPassword`, una por vez), contar con `.length`, eximir al actor de sistema, mover el hook
  después de `reconocerPedidoDeRecuperarLaClave`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): la contraseña de 10 caracteres vale también en la cuenta, la ficha y el alta`

---

### Task 1: El catálogo de claves y los moldes

**Juicio:** integración, con una parte de diseño: las familias se asignan mirando cada componente.

**Files:**
- Create: `packages/cms-client/src/catalogo/claves.ts`, `moldes.ts`, `index.ts`
- Create: `packages/cms-client/src/catalogo/sabrina/claves.ts`, `sabrina/molde.ts`
- Create: `packages/cms-client/vitest.config.ts`, `packages/cms-client/tests/catalogo.test.ts`
- Modify: `packages/cms-client/src/index.ts` (exporta el catálogo), `packages/cms-client/package.json`
  (script `test`, `vitest` 5.1.0 en desarrollo), `packages/cms-client/tsconfig.json` (incluye
  `tests`), `pnpm-lock.yaml`

**Interfaces:**
- Produces, en `catalogo/claves.ts` y `catalogo/sabrina/claves.ts`:
  ```ts
  export const TIPOS_DE_CATALOGO = ["faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito"] as const;
  export const TIPOS_DE_SABRINA = ["sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels"] as const; // sabrina/claves.ts
  export const TIPOS_DE_SECCION: readonly TipoDeSeccion[]; // catálogo y después exclusivas, en ese orden
  export type TipoDeSeccion = (typeof TIPOS_DE_CATALOGO)[number] | (typeof TIPOS_DE_SABRINA)[number];
  export const VARIANTES: { readonly [T in TipoDeSeccion]: readonly string[] }; // DP1, con `as const`
  export type VarianteDe<T extends TipoDeSeccion> = (typeof VARIANTES)[T][number];
  export type Familia = "portada" | "imagenYTexto" | "frase" | "mosaico" | "video" | "pasos" | "galeria" | "citas" | "franja" | "preguntas" | "formulario";
  export const FAMILIAS: { readonly [T in TipoDeSeccion]: { readonly [V in VarianteDe<T>]: Familia } };
  export const CLAVES_DE_PALETA = ["sabrinaRosa", "sabrinaAlternativa"] as const; export type ClavePaleta;
  export const CLAVES_DE_ESTILO = ["suave", "sin-animacion"] as const; export type ClaveEstilo;
  export const ICONOS: readonly string[]; export type Icono; // nombres de Phosphor, `as const`
  export const ETIQUETAS_DE_TIPO: Readonly<Record<TipoDeSeccion, string>>; // "Preguntas frecuentes", "Portada"...
  export const ETIQUETAS_DE_PALETA: Readonly<Record<ClavePaleta, string>>;
  export const ETIQUETAS_DE_ESTILO: Readonly<Record<ClaveEstilo, string>>;
  export function anclaDe(tipo: TipoDeSeccion): string;          // sabrinaPilares -> "pilares"; faq -> "faq"
  export function esVarianteDe(tipo: TipoDeSeccion, variante: string): boolean;
  ```
- Produces, en `catalogo/moldes.ts` y `catalogo/sabrina/molde.ts`:
  ```ts
  export const CLAVES_DE_MOLDE = ["sabrina"] as const; export type ClaveMolde;
  export interface Molde {
    clave: ClaveMolde;
    tipos: { readonly [T in TipoDeSeccion]?: readonly VarianteDe<T>[] };
    paletas: readonly ClavePaleta[];
    estilos: readonly ClaveEstilo[];
    obligatorias: readonly TipoDeSeccion[];   // no se quitan ni se ocultan
    alPrincipio: readonly TipoDeSeccion[];    // si están, van primeras, en este orden
    minimoDeVisibles: number;                 // contando las obligatorias
  }
  export function armarMolde(molde: Molde): Molde; // valida; lanza Error
  export const MOLDE_SABRINA: Molde;               // sabrina/molde.ts
  export const MOLDES: Readonly<Record<ClaveMolde, Molde>>;
  ```
- `MOLDE_SABRINA`: los 12 tipos, cada uno con su primera variante de DP1 (`faq` solo con
  `acordeon`, DP2); `paletas: ["sabrinaRosa"]`; `estilos: ["suave"]`; `obligatorias` y `alPrincipio`:
  `["sabrinaHero"]`; `minimoDeVisibles: 4`.
- `anclaDe`: si el tipo empieza con una clave de molde seguida de mayúscula, la quita y pasa la
  primera letra a minúscula; si no, devuelve el tipo.
- `FAMILIAS`, propuesta inicial que quien implementa revisa mirando cada componente de
  `sites/influencers/sabrina/components/` (cambia la que no corresponda y lo anota en
  `decisiones.md` con su porqué): `sabrinaHero.escenas` portada, `sobreMi.fotoAlCostado`
  imagenYTexto, `proposito.frase` frase, `sabrinaPilares.mosaico` mosaico, `sabrinaReels.pasarela`
  video, `sabrinaPack.destacado` imagenYTexto, `comoTrabajo.pasos` pasos,
  `sabrinaExperiencias.galeria` galeria, `testimonios.destacadoYLista` citas, `marcas.franja`
  franja, `faq.acordeon` y `faq.abierta` preguntas, `contacto.formulario` formulario. Las familias
  se asignan por cómo se ve cada diseño, nunca para que pase el orden de Sabrina (diseño, sección 6,
  regla 5).
- `ICONOS`: todos los `icono` de `packages/cms-client/src/fixtures/sabrina.ts` y de las redes, más
  los genéricos de enlaces de DP25 (`link`, `globe`, `envelope-simple`) y los logos de las redes más
  usadas (`instagram-logo`, `tiktok-logo`, `facebook-logo`, `youtube-logo`, `whatsapp-logo`,
  `linkedin-logo`, `x-logo`, `spotify-logo`, `pinterest-logo`), más los que quien implementa
  considere razonables para una marca personal, en orden alfabético. Son nombres de
  `@phosphor-icons/web` 2.1.2 (la versión del CMS y del sitio); que cada uno exista en esa versión
  lo comprueba un test del CMS en la tarea 17b, porque `cms-client` no depende de Phosphor.

- [x] **Step 1: Vitest en el contrato.** `vitest.config.ts` con `environment: "node"` e
  `include: ["tests/**/*.test.ts"]`; script `"test": "vitest run"`; `pnpm install` y `pnpm audit`.

- [x] **Step 2: Tests, en rojo** (`tests/catalogo.test.ts`).
  - `cada tipo tiene variantes, familia por variante y etiqueta`.
  - `las variantes son las de DP1`: igualdad con la lista.
  - `anclaDe quita el prefijo del molde`: `sabrinaPilares` da `pilares`, `sabrinaReels` da `reels`,
    `contacto` da `contacto`, `faq` da `faq`.
  - `los anclas de hoy no cambian`: `anclaDe` de `sabrinaPilares`, `contacto` y `sabrinaReels` dan
    `pilares`, `contacto` y `reels`.
  - `todo ícono que usa hoy el contenido de Sabrina está en la lista`: recorre el fixture viejo.
  - `armarMolde falla con una obligatoria que no está entre sus tipos`, `con un tipo de alPrincipio
    que no está entre sus tipos`, `con una variante que el catálogo no tiene`, `con un mínimo menor
    que la cantidad de obligatorias`, `sin paletas` y `sin estilos`, cada uno con su mensaje.
  - `el molde de Sabrina es el del diseño`: portada única obligatoria y primera, mínimo 4, paleta
    `sabrinaRosa`, estilo `suave`, una variante por tipo.
  - `ninguna etiqueta tiene em-dash` y `ninguna etiqueta dice «clienta»` (las etiquetas se ven en
    el panel: regla de «cliente»).
- [x] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts`. Expected: FAIL, los
  módulos no existen.
- [x] **Step 4: Implementar** con las firmas de arriba. El catálogo no importa nada fuera de
  `cms-client` ni de React.
- [x] **Step 5: El orden de hoy de Sabrina contra la regla de familias.** Con las familias
  revisadas, contar si en el orden fijo de `sites/influencers/sabrina/app/page.tsx` hay tres
  secciones seguidas de la misma familia. Si las hay, **detenerse con BLOCKED**: la copia de la
  tarea 10 se negaría (diseño, sección 14) y todo lo que sigue depende de ella; lo decide Fabricio.
  No se cambia una familia para que pase.
- [x] **Step 6: Verde y suite completa.** Run: `pnpm test`.
- [x] **Step 7: Validar rompiendo:** cada condición de `armarMolde`, `anclaDe` con y sin prefijo,
  la lista de íconos (quitar uno que usa el fixture).
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): catálogo de secciones y molde de Sabrina`

---

### Task 2: Las paletas como variables: los colores del sitio pasan a tokens

**Juicio:** diseño. Sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`.
Cambiar un color por otro "casi igual" es un cambio visible y no se permite en esta tarea.

Crea `packages/secciones` con solo las paletas, arma la comparación de capturas y deja el sitio de
Sabrina sin colores escritos: cerca de cien literales (93 según el relevamiento) pasan a variables
con nombres por función, y la paleta de hoy se inyecta desde el paquete.

**Files:**
- Create: `packages/secciones/package.json` (`@axs/secciones`, `exports`: `"."` a
  `./src/index.ts` y `"./paletas"` a `./src/paletas/index.ts`), `tsconfig.json`, `vitest.config.ts`,
  `src/index.ts`, `src/paletas/tipos.ts`, `src/paletas/sabrina.ts`, `src/paletas/index.ts`
- Create: `packages/secciones/tests/paletas.test.ts`
- Create: `sites/influencers/sabrina/vitest.config.ts`, `sites/influencers/sabrina/tests/lib/reels.test.ts`,
  `sites/influencers/sabrina/tests/sinColoresEscritos.test.ts`
- Create: `sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs`,
  `sites/influencers/sabrina/tests/compararCapturas.test.ts`
- Modify: `sites/influencers/sabrina/components/*.tsx` (los que tienen colores),
  `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `next.config.ts` (`transpilePackages` suma
  `@axs/secciones`), `package.json` (script `test`, `vitest`, `@axs/secciones`), `tsconfig.json` si
  hace falta incluir `tests`, `pnpm-lock.yaml`

**Interfaces:**
- Consumes: `ClavePaleta`, `CLAVES_DE_PALETA` (tarea 1).
- Produces, en `packages/secciones/src/paletas/`:
  ```ts
  export const TOKENS_DE_PALETA: readonly string[]; // los del diseño (sección 7) más los que haga falta, todos por función
  export type TokenDePaleta = (typeof TOKENS_DE_PALETA)[number];
  export type Paleta = Readonly<Record<TokenDePaleta, string>>;
  export const PALETAS: Readonly<Partial<Record<ClavePaleta, Paleta>>>; // por ahora solo sabrinaRosa
  export function variablesDePaleta(paleta: Paleta): Readonly<Record<`--${string}`, string>>; // textoSecundario -> --texto-secundario
  ```
  `TOKENS_DE_PALETA` incluye al menos `fondo`, `fondoAlterno`, `superficie`, `acento`,
  `acentoSuave`, `acentoTexto`, `texto`, `textoSecundario`, `textoTenue`, `borde`, `bordeTenue` y
  las sombras tintadas (`sombraCard`, `sombraFigura`, `sombraAcento`). Quien implementa suma los
  tokens que hagan falta para que la página quede idéntica (los degradados del destacado y del
  contacto, el pie oscuro, los fondos de los campos del formulario), siempre por función
  (`pieFondo`, `campoFondo`), nunca por color. `--marron`, `--marron-claro` y `--marron-tenue`
  desaparecen. Los valores de `sabrinaRosa` se escriben en hexadecimal en mayúsculas (`#D98BA0`,
  `#F3D9DD`), así el acento coincide con el del global sin depender de mayúsculas.
- Produces: `compararCapturas.mjs` sin dependencias (decodifica PNG con `node:zlib`: RGB y RGBA de 8
  bits sin entrelazar, que es lo que entrega Chromium). Uso:
  `node compararCapturas.mjs <antes.png> <despues.png> [--mascaras <json>] [--diferencias <salida.png>]`.
  Imprime si las dimensiones coinciden, la cantidad de píxeles distintos fuera de las máscaras y
  los rectángulos que los encierran; escribe la imagen de diferencias si se pide; sale con 0 si no
  hay diferencias y con 1 si las hay. Máscaras: `[{ "x", "y", "ancho", "alto", "porque" }]`.
- Produces: `.superpowers/sdd/capturas/referencia/` (1440.png, 390.png y los cinco cuadros con
  movimiento por ancho) y `.superpowers/sdd/capturas/mascaras.json`. No se versionan.

- [x] **Step 1: Capturas de referencia, antes de tocar nada.** Con el código tal como está, seguir
  "Cómo se comparan las capturas" pasos 1 a 5 y 7, guardando en `referencia/`. Repetir la captura
  una segunda vez (desmontar y volver a armar) en `referencia-2/`.
- [x] **Step 2: Test de la comparación, en rojo** (`tests/compararCapturas.test.ts`, en el sitio):
  arma en memoria dos PNG de 2x2 con `node:zlib` y comprueba `dos imágenes iguales dan 0 píxeles
  distintos`, `un píxel distinto da 1 y su rectángulo`, `otro alto cuenta como diferencia` y `una
  máscara deja afuera la zona`.
- [x] **Step 3: Implementar `compararCapturas.mjs`** y verlo en verde. Comparar `referencia/` con
  `referencia-2/`: cada zona que difiera es ruido; se describe en `mascaras.json` con su porqué
  (por ejemplo, el primer cuadro de un video). Sin ruido, `mascaras.json` es `[]`.
- [x] **Step 4: Tests del sitio y del paquete, en rojo.**
  - `tests/lib/reels.test.ts` (el primer test del sitio, sobre lo que ya existe):
    `indiceCircular vuelve al primero después del último`, `antes del primero va al último`,
    `sin reels da 0`, `esEnlaceSeguro acepta https:// y rechaza javascript:`.
  - `tests/sinColoresEscritos.test.ts`: `ningún archivo del sitio tiene un color escrito`: recorre
    `components/`, `app/` y `lib/` (`.ts`, `.tsx`, `.css`) buscando `#` seguido de 3, 4, 6 u 8
    dígitos hexadecimales, `rgb(`, `rgba(`, `hsl(` y `hsla(`, y lista archivo y línea de cada uno.
    Hoy falla con los cerca de cien literales.
  - `packages/secciones/tests/paletas.test.ts`: `cada paleta tiene todos los tokens`, `los valores
    son colores válidos`, `variablesDePaleta pasa los nombres a variables CSS`, `cada paleta de cada
    molde tiene valores` (recorre `MOLDES`).
- [x] **Step 5: Correrlos y verlos fallar.**
- [x] **Step 6: Implementar.** Vitest en el paquete y en el sitio con `environment: "node"`; el del
  sitio con el alias `@` a la carpeta del sitio. Reemplazar cada literal por su variable; quitar los
  colores de `:root` en `globals.css` (quedan radios, anchos y curvas, que no son color); el `layout`
  pone en `<html>` el `style` de `variablesDePaleta(PALETAS.sabrinaRosa)`, así `body` y
  `::selection` las ven; `page.tsx` deja de inyectar `--acento` y `--acento-suave` desde `config`
  (la paleta las trae con el mismo valor). `themeColor` sale de `PALETAS.sabrinaRosa.fondo`. Las
  reglas `@theme inline` de Tailwind apuntan a las variables nuevas. El paquete no importa React en
  `src/paletas/`.
- [x] **Step 7: Verde y suite completa.** Run: `pnpm test` (corre también el sitio y el paquete).
- [x] **Step 8: Comparar capturas** con el procedimiento del encabezado (carpeta `tarea-2/`). Cero
  píxeles distintos a 1440 y a 390, y los cinco cuadros con movimiento iguales a ojo.
- [x] **Step 9: Validar rompiendo:** un color escrito de vuelta en un componente (falla
  `sinColoresEscritos`), un token que falta en la paleta, un valor inválido.
- [x] **Step 10: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(sabrina): los colores del sitio pasan a variables de la paleta`

---

### Task 3: El contrato nuevo

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/esquemas.ts`, `packages/cms-client/src/catalogo/sabrina/esquemas.ts`
- Create: `packages/cms-client/src/contrato.ts`
- Create: `packages/cms-client/src/fixtures/contenidoDeSabrina.ts`
- Modify: `packages/cms-client/src/cliente.ts`, `src/index.ts`, `src/tipos.ts`,
  `package.json` (`"./fixtures"` exporta también el contenido nuevo: un `src/fixtures/index.ts`
  que reexporta los dos)
- Test: `packages/cms-client/tests/contrato.test.ts`, `packages/cms-client/tests/cliente.test.ts`

**Interfaces:**
- Consumes: el catálogo (tarea 1); `MedioSchema`, `VideoSchema`, `ItemFaqSchema`,
  `TestimonioSchema`, `PasoTrabajoSchema`, `ExperienciaSchema`, `EtiquetaConIconoSchema`,
  `EscenaHeroSchema` de `esquemas.ts` (DP3).
- Produces, en `catalogo/esquemas.ts`:
  ```ts
  export const TipoDeSeccionSchema: z.ZodEnum; IconoSchema: z.ZodEnum; ClavePaletaSchema; ClaveEstiloSchema;
  export const AccionWhatsappSchema = z.object({ tipo: z.literal("whatsapp"), mensaje: z.string().nullable() });
  export const AccionEnlaceSchema = z.object({ tipo: z.literal("enlace"), url: z.string() }); // refine: empieza con https:// y URL.canParse
  export const AccionSeccionSchema = z.object({ tipo: z.literal("seccion"), destino: TipoDeSeccionSchema });
  export const AccionSchema = z.discriminatedUnion("tipo", [AccionWhatsappSchema, AccionEnlaceSchema, AccionSeccionSchema]);
  export const BotonSchema = z.object({ texto: z.string(), accion: AccionSchema });
  export const EnlaceSchema = z.object({ texto: z.string(), icono: IconoSchema, url: z.string() }); // url con el mismo refine que AccionEnlaceSchema (DP25)
  ```
  Cada sección es `{ id: string, tipo: <literal>, variante: <enum de sus variantes>, ...campos }`:
  - `SeccionDeFaqSchema`: `titulo`, `items: ItemFaqSchema[]`.
  - `SeccionDeTestimoniosSchema`: `titulo`, `testimonios: TestimonioSchema[]`.
  - `SeccionDeSobreMiSchema`: `copete`, `titulo`, `parrafos: string[]`, `imagen: MedioSchema`.
  - `SeccionDeContactoSchema`: `titulo`, `descripcion`, `formulario: { etiquetaNombre,
    etiquetaContacto, etiquetaMensaje, textoDelBoton }`, `confirmacion: { titulo, texto,
    textoDelEnlace }` (DP5).
  - `SeccionDeMarcasSchema`: `copete`, `marcas: string[]`.
  - `SeccionDeComoTrabajoSchema`: `copete`, `titulo`, `pasos: PasoTrabajoSchema[]`.
  - `SeccionDePropositoSchema`: `icono: IconoSchema`, `texto`.
- Produces, en `catalogo/sabrina/esquemas.ts`:
  - `SeccionDeSabrinaHeroSchema`: `botonPrincipal: BotonSchema`, `botonSecundario: BotonSchema`,
    `escenas: EscenaHeroSchema[]` (mínimo 1).
  - `PilarDeSabrinaSchema`: `icono: IconoSchema`, `titulo`, `descripcion`, `nota: string | null`,
    `lugar: "grande" | "compacto" | "banda"` (DP4); `SeccionDeSabrinaPilaresSchema`: `titulo`,
    `copete`, `pilares`.
  - `SeccionDeSabrinaExperienciasSchema`: `titulo`, `copete`, `experiencias: ExperienciaSchema[]`,
    `tituloTambienOrganizo`, `tambienOrganizo: { icono: IconoSchema, texto }[]`.
  - `SeccionDeSabrinaPackSchema`: `etiqueta`, `titulo`, `descripcion`, `incluye: string[]`, `cita`,
    `imagen: MedioSchema`, `boton: BotonSchema | null` (DP7).
  - `ReelDeSabrinaSchema`: `titulo`, `descripcion`, `video: VideoSchema`, `imagen: MedioSchema`,
    `accion: AccionEnlaceSchema | null` (DP4); `SeccionDeSabrinaReelsSchema`: `titulo`, `copete`,
    `reels`.
- Produces, en `contrato.ts`:
  ```ts
  export const SeccionSchema = z.discriminatedUnion("tipo", [/* las 12 */]);
  export const AjustesSchema = z.object({
    nombre: z.string(), paleta: ClavePaletaSchema, estiloDeAnimacion: ClaveEstiloSchema,
    urlDelSitio: z.string().nullable(),                                         // DP15
    datosDeContacto: z.object({ whatsapp, ubicacion, localidad, codigoDePais }), // strings
    seo: z.object({ titulo, descripcion, descripcionAlCompartir: z.string().nullable(), imagen: MedioSchema.nullable() }),
    bandera: z.object({ texto: z.string(), accion: AccionSchema.nullable() }).nullable(),
    cabecera: z.object({ boton: BotonSchema }),
    pie: z.object({ nombre, descripcion, enlaces: z.array(EnlaceSchema), nota }),  // DP25
    botonFlotante: z.object({ accion: AccionWhatsappSchema }),                  // DP6
  });
  export const ContenidoDeSitioSchema = z.object({ slug: z.string(), ajustes: AjustesSchema, secciones: z.array(SeccionSchema), avisos: z.array(z.string()).optional() });
  ```
  Y en `tipos.ts`, inferidos: `ContenidoDeSitio`, `Ajustes`, `Seccion`, `Accion`, `Boton`, un tipo
  por sección (`SeccionDeFaq`...), y `SeccionDe<T extends TipoDeSeccion>` (la sección cuyo `tipo` es
  `T`). Todo objeto del contrato es estricto en la salida del CMS: el endpoint no manda campos de
  más (lo prueba la tarea 9).
- Produces, en `cliente.ts` (lo viejo sigue igual):
  ```ts
  export const CABECERA_DE_VISTA_PREVIA = "X-Vista-Previa";
  export interface OpcionesDeObtenerSitio extends OpcionesCliente { tokenDeVistaPrevia?: string }
  export async function obtenerSitio(slug: string, opciones?: OpcionesDeObtenerSitio): Promise<ContenidoDeSitio>;
  ```
  Pide `${baseUrl}/api/sitios/${encodeURIComponent(slug)}/contenido`; sin token,
  `{ next: { revalidate: 60 } }`; con token, la cabecera y `cache: "no-store"`. Si no es `ok`,
  `ErrorCms(estado, "No se pudo obtener el sitio")`. Valida con `ContenidoDeSitioSchema`.
- Produces: `contenidoDeSabrina: ContenidoDeSitio` en `fixtures/contenidoDeSabrina.ts`: el
  contenido de hoy de Sabrina en la forma nueva, con el `slug` `sabrina`, las 12 secciones en el
  orden de `page.tsx`, todas visibles (solo las visibles viajan), `id` de cada sección igual a su
  `tipo`, `paleta: "sabrinaRosa"`, `estiloDeAnimacion: "suave"`, `bandera: null`,
  `urlDelSitio: "https://sabrinabaez.com.ar"`, los botones de la portada con la acción que tienen
  hoy (principal `whatsapp` sin mensaje, secundario `seccion` a `sabrinaPilares`), la cabecera con
  `"Charlemos"` y acción `whatsapp`, `pie.enlaces` con las dos redes de hoy (`etiqueta` pasa a
  `texto`, DP25), y los textos que hoy escribe el sitio (DP13) copiados letra por
  letra de `app/layout.tsx`, `app/page.tsx`, `components/Header.tsx`, `components/Experiencias.tsx`
  y `components/Contacto.tsx`. Es a la vez la entrada de la carga inicial (tarea 9) y la salida
  esperada del endpoint nuevo.

- [x] **Step 1: Tests, en rojo** (`tests/contrato.test.ts`).
  - `el contenido de referencia cumple el contrato`.
  - `una variante desconocida falla en el borde`: `faq` con `variante: "carrusel"` lanza.
  - `un tipo desconocido falla en el borde`.
  - `un ícono fuera de la lista falla en el borde`.
  - `una acción de enlace que no es https:// falla`: `javascript:alert(1)` y `http://x` lanzan.
  - `un enlace del pie que no es https:// falla` y `un enlace del pie con un ícono fuera de la lista
    falla` (DP25).
  - `el botón flotante solo admite WhatsApp`.
  - `la portada necesita al menos una escena`.
  - `los textos de referencia no tienen em-dash`: recorre todos los textos del fixture.
  - `el contenido de referencia tiene los mismos textos que el viejo`: cada texto del fixture viejo
    aparece en el nuevo (salvo `config.instagram` y `config.tiktok`, que se descartan, D36).
- [x] **Step 2: Tests del cliente, en rojo** (`tests/cliente.test.ts`, con `fetch` reemplazado por
  `vi.stubGlobal`): `sin token pide con revalidate 60`, `con token manda la cabecera y no usa caché`,
  `una respuesta que no es ok lanza ErrorCms con su estado`, `valida la respuesta contra el
  contrato`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Ningún export viejo cambia; `SitioSabrinaSchema` y
  `obtenerSitioSabrina` siguen como están hasta la tarea 19.
- [x] **Step 5: Verde y suite completa.** El CMS (que importa `cms-client`) pasa sin cambios.
- [x] **Step 6: Validar rompiendo:** quitar el `refine` de https, aceptar cualquier variante,
  quitar el `no-store` del token.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): contrato de sitios con secciones, acciones y ajustes`

---

### Task 4: La colección `sitios` con sus bloques, el acceso y el aislamiento

**Juicio:** integración. Mucho de la tarea es mecánico (un bloque por tipo, espejo del contrato);
lo fino es el acceso a borradores y versiones.

Paso 1 de la mudanza (diseño, sección 14). El global no cambia. Hasta la tarea 8, publicar lo
permite `sitio.editar`, como hoy en el global.

Confirmado en el código (2026-12-17): `regla` usa `campoClienta` tal cual como clave del `Where`,
así que `"version.clienta"` funciona; `crearPersona` y `crearDuena` existen con las firmas de "Lo que
el plan usa de los proyectos anteriores"; las fábricas crean como `ACTOR_DE_SISTEMA`.

**Files:**
- Create: `apps/cms/src/secciones/bloques/comunes.ts`, un archivo por tipo en
  `apps/cms/src/secciones/bloques/` (`faq.ts`, `testimonios.ts`, `sobreMi.ts`, `contacto.ts`,
  `marcas.ts`, `comoTrabajo.ts`, `proposito.ts`) y en `apps/cms/src/secciones/bloques/sabrina/`
  (`hero.ts`, `pilares.ts`, `experiencias.ts`, `pack.ts`, `reels.ts`), `bloques/index.ts`
- Create: `apps/cms/src/secciones/ajustes.ts`, `apps/cms/src/collections/Sitios.ts`
- Modify: `apps/cms/payload.config.ts` (`collections` suma `Sitios`; `blocks: BLOQUES`)
- Create: `apps/cms/src/migrations/<fecha>_sitios.ts` y `.json` (generada)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Modify: `apps/cms/tests/integracion/reglas-de-aislamiento.test.ts` (`sitios` entra en
  `CON_DATOS_DE_CLIENTA`), `apps/cms/tests/unitarios/panel/etiquetas-de-arrays.test.ts` (suma
  `Sitios` y cada bloque de `BLOQUES` a su lista de configuraciones)
- Create: `apps/cms/tests/integracion/sitios.test.ts`,
  `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`

**Interfaces:**
- Consumes: el catálogo (tarea 1), `regla`, `reglaDeCampo`, `ocultarSinPermiso`,
  `resolverPersona`, `esActorDeSistema`, `exigir`, `PermisoDenegado`.
- Produces, en `bloques/comunes.ts`:
  ```ts
  export function campoVariante<T extends TipoDeSeccion>(tipo: T): SelectField;  // opciones: VARIANTES[tipo]; obligatorio; por defecto la primera
  export const campoVisible: CheckboxField;                                         // "visible", por defecto true
  export function campoIcono(nombre?: string): SelectField;                         // opciones: ICONOS
  export function campoImagen(nombre?: string, obligatorio?: boolean): UploadField; // medios; filterOptions: clienta del documento (data.clienta)
  export function campoVideo(nombre?: string): UploadField;                         // videos; mismo filterOptions
  export function campoEnlace(nombre: string): TextField;                           // validate: validarEnlace; custom: { esEnlace: true }
  export function campoAccion(nombre: string, tipos?: Array<Accion["tipo"]>): GroupField; // tipo (select) + mensaje / url (campoEnlace) / destino (select de TIPOS_DE_SECCION), con admin.condition
  export function campoBoton(nombre: string, opcional?: boolean): GroupField;       // texto + accion
  export const validarEnlace: (valor: unknown) => true | string;                    // la de SitioSabrina.ts, movida acá; el global la importa
  ```
- Produces, en cada archivo de bloque: `export const BLOQUE_<TIPO>: Block` (por ejemplo
  `BLOQUE_FAQ`, `BLOQUE_SABRINA_HERO`) con `slug` igual al tipo, `labels.singular` igual a
  `ETIQUETAS_DE_TIPO[tipo]`, `campoVariante(tipo)`, `campoVisible` y los campos del contrato de la
  tarea 3 con los mismos nombres. Listas como `array`; listas de textos como `array` de un campo
  `texto`. Todo `array` declara `labels` en español (y `label` donde el nombre no alcanza), como los
  12 de `SitioSabrina.ts` (D17 del panel: si no, Payload escribe «Añadir Rede»). El `boton` del pack
  es opcional (DP7); la `accion` de cada reel es opcional y solo `enlace`; el máximo de 8 reels sigue
  (`MAXIMO_DE_REELS`, hoy una constante privada de `SitioSabrina.ts`, se exporta desde
  `bloques/sabrina/reels.ts` y el global la importa de ahí).
- Produces, en `bloques/index.ts`: `export const BLOQUES: Block[]` (los 12, en el orden de
  `TIPOS_DE_SECCION`) y `export const SLUGS_DE_BLOQUE: readonly TipoDeSeccion[]`.
- Produces, en `ajustes.ts`: los campos de nivel superior del sitio salvo `clienta`, `molde` y
  `secciones`: `nombre` (texto, obligatorio, `useAsTitle`), `paleta` (select, opciones
  `CLAVES_DE_PALETA`, obligatorio), `estiloDeAnimacion` (select, `CLAVES_DE_ESTILO`, obligatorio,
  por defecto `suave`), `bandera` (grupo: `texto`, `accion` con `campoAccion`, `venceEl` fecha de
  solo día), `seo` (grupo: `titulo`, `descripcion`, `descripcionAlCompartir`, `imagen` con
  `campoImagen(..., false)`), `cabecera` (grupo: `boton`), `pie` (grupo: `nombre`, `descripcion`,
  `enlaces` con `texto`, `icono` por `campoIcono` y `url` por `campoEnlace`, DP25, `nota`), `datosDeContacto` (grupo:
  `whatsapp`, `ubicacion`, `localidad`, `codigoDePais`), `botonFlotante` (grupo: `accion` solo
  `whatsapp`). Las pestañas del editor (DP28) las arma la tarea 17c con `tabs` sin `name`, que no
  cambia la forma del dato: esta tarea no las pone.
- Produces, en `collections/Sitios.ts`: `slug: "sitios"`, `labels: { singular: "Sitio", plural:
  "Sitios" }`, `admin.useAsTitle: "nombre"`, `versions: { drafts: { autosave: false } }` (máximo por
  documento, el de Payload: 100), y las convenciones del panel: `lockDocuments: false`,
  `disableBulkEdit: true`, `disableBulkDelete: true`, `admin.baseFilter: filtroDelEspacio("clienta")`.
  Campos: `clienta` (relación a `clientas`, obligatoria, única, etiqueta «Cliente»),
  `molde` (select `CLAVES_DE_MOLDE`, obligatorio), los de `ajustes.ts`, y `secciones` (`blocks`,
  `blocks: []`, `blockReferences: SLUGS_DE_BLOQUE`, `filterOptions` con los tipos del molde de
  `data.molde`). Acceso:
  ```ts
  read: regla("sitio.ver", { campoClienta: "clienta" }),
  readVersions: regla("sitio.ver", { campoClienta: "version.clienta" }),
  create: regla("clientas.crear"),
  update: regla("sitio.editar", { campoClienta: "clienta" }), // la tarea 8 le suma sitio.publicar
  delete: regla("clientas.borrar"),
  admin.hidden: ocultarSinPermiso("sitio.ver"),
  ```
  Campos `clienta` y `molde`: acceso de campo `create: reglaDeCampo("clientas.crear")`,
  `update: reglaDeCampo("clientas.editar")`. Hook `beforeChange` `soloAxsCambiaMoldeYClienta`, en
  `Sitios.ts`: en `update`, si cambió `clienta` o `molde` respecto de `originalDoc`, exige
  `clientas.editar` con `puede(await resolverPersona(req), "clientas.editar")` y, si no, lanza
  `PermisoDenegado` con el mensaje de la tabla "Mensajes" (no `exigir`, cuyo mensaje es el genérico
  `Hace falta el permiso "<clave>".`), salvo `ACTOR_DE_SISTEMA`; corre también con `overrideAccess`.
- Produces, en `fabricas.ts`:
  ```ts
  export async function contenidoMinimoDeSitio(clienta: Clienta): Promise<Record<string, unknown>>; // molde sabrina; portada con una escena y una foto de la clienta, y proposito, marcas y faq visibles: pasa todas las reglas
  export async function crearSitio(clienta: Clienta, opciones?: { publicado?: boolean; datos?: Record<string, unknown> }): Promise<Sitio>; // como ACTOR_DE_SISTEMA; por defecto publicado, con contenidoMinimoDeSitio
  export async function ultimaVersionDe(sitio: Pick<Sitio, "id">): Promise<Sitio>; // find draft: true
  export async function publicadoDe(sitio: Pick<Sitio, "id">): Promise<Sitio | null>; // la fila de la tabla principal, o null si está en borrador
  ```

- [x] **Step 1: El test de una base con contenido, primero** (`mudanza-de-contenido.test.ts`,
  D23 de `2026-11-test-cms-suite`). `beforeAll`: corre la carga inicial (`seedSabrina`), guarda el
  cuerpo de `GET /api/sitios/sabrina` y las filas del global, corre el `down()` de la migración de
  esta tarea y después su `up()`, con los ayudantes de `tests/soporte/migraciones.ts`
  (`migracionesEntre`, `migracionDelTramo`, `argumentosDeMigracion`), como
  `migracion-de-perfiles.test.ts`.
  - `sumar la colección de sitios a una base con contenido no cambia el endpoint`: el cuerpo es
    igual al de antes.
  - `sumar la colección de sitios no toca el global`: las filas son iguales.
  - `revertir y volver a aplicar deja la base lista`: después, `crearSitio` funciona.
- [x] **Step 2: Tests del acceso, en rojo** (`sitios.test.ts`). Cada rechazo comprueba que nada
  cambió.
  - `una persona con sitio.ver lee el sitio de su clienta y no el de otra`, por REST (lista y por
    id) y con la API local con `overrideAccess: false`.
  - `nadie sin sesión lee un sitio por la API de Payload`: `GET /api/sitios` da 403.
  - Foco 1: `una persona de otra clienta no lee las versiones de un sitio`: `GET
    /api/sitios/versions` no trae ninguna del sitio ajeno; `GET /api/sitios/versions/<id>` da 403 o
    404; `GET /api/sitios/<id>?draft=true` da 403 o 404; con la API local `findVersions` con
    `overrideAccess: false` y ella como `user`, nada. El test fija los códigos que responde de
    verdad Payload 3.93.0.
  - `la regla de leer versiones filtra por la clienta del sitio`: `Sitios.access.readVersions`
    llamado directo da `{ "version.clienta": { in: [<sus clientas>] } }` para la Titular
    (`crearDuena`) y `true` para el Dueño de Axs (aísla `campoClienta` en versiones; sin él, falla).
  - `sitios es una colección con datos de un cliente`: en `reglas-de-aislamiento.test.ts`, con sus
    pruebas generadas de `read`, `update` y `delete`, el `baseFilter` y el lote apagado.
  - `una persona de otra clienta no restaura una versión de un sitio ajeno`: `POST
    /api/sitios/versions/<id>` da 403 o 404 y el sitio sigue igual.
  - `con sitio.editar se guarda un borrador del sitio propio`: `PATCH /api/sitios/<id>?draft=true`
    da 200; `ultimaVersionDe` tiene el cambio; `publicadoDe` no.
  - `solo Axs crea y borra un sitio`: la Titular recibe 403 en `POST` y `DELETE`; el Dueño de Axs,
    201 y 200.
  - `la Titular no cambia el molde ni el cliente de su sitio`: por REST, `PATCH` con `clienta` de
    otra da 200 con la clienta sin cambiar (acceso de campo); con la API local con
    `overrideAccess: true` y ella como `user`, `PermisoDenegado` con el mensaje de la tabla (aísla el
    hook). El Dueño de Axs sí lo cambia.
  - `todo array de los bloques y de los ajustes tiene etiquetas`: `etiquetas-de-arrays.test.ts`
    con `Sitios` y `BLOQUES` en su lista.
  - `un sitio por clienta`: crear un segundo sitio para la misma clienta da 400.
  - `el menú oculta Sitios a quien no tiene sitio.ver`: `admin.hidden` llamado directo.
  - `las fotos que se ofrecen en un bloque son las de la clienta del sitio`: el `filterOptions` de
    `campoImagen` llamado directo con `data: { clienta: 7 }` da `{ clienta: { equals: 7 } }`, aunque
    quien edita sea el Dueño de Axs.
  - `el panel solo ofrece los tipos del molde`: el `filterOptions` del campo `secciones` llamado
    directo con `data: { molde: "sabrina" }` da los 12 tipos.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar** bloques, ajustes y colección con las interfaces de arriba.
- [x] **Step 5: Migración** (`payload migrate:create sitios`) contra una base `axs_verif_sitios`
  propia, con los arreglos de las restricciones globales. Revisar los identificadores de más de 63
  caracteres (restricciones globales) y anotar en la cabecera de la migración los `dbName` usados.
  Confirmar en la migración generada cómo nombra Payload las tablas de los bloques con
  `blockReferences` y anotarlo en `decisiones.md`. Regenerar `payload-types.ts`.
- [x] **Step 6: Fábricas** con las interfaces de arriba.
- [x] **Step 7: Verde y suite completa.** `arnes.test.ts` ve la migración nueva;
  `endpoint-sitio.test.ts` pasa sin cambios.
- [x] **Step 8: Validar rompiendo:** cada regla de acceso de `Sitios` (y quitar `campoClienta` de
  `read` y de `readVersions`, una por vez), el acceso de campo de `clienta` y de `molde`, el hook
  `soloAxsCambiaMoldeYClienta` (y su excepción del actor de sistema), `unique` de `clienta`,
  `admin.hidden`, cada `filterOptions`, el `baseFilter` y `disableBulkEdit` (falla
  `reglas-de-aislamiento.test.ts`), un array sin `labels`.
- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): colección de sitios con secciones en bloques, junto al global`

---

### Task 5: La guardia de archivos en uso mira los sitios

**Juicio:** integración.

Confirmado en el código (2026-12-17): hoy es `impedirBorrarArchivoEnUso(campo: string, mensaje:
string)` en `archivosDeClienta.ts`; `Medios.ts` la llama en `beforeDelete` con `"imagen"` y
`Videos.ts` con `"video"`, y lee el global con `findGlobal({ slug: "sitio-sabrina", depth: 0, req })`.
`seccionesQueUsan` la usa también el panel (`usosEnElSitio` de `panel/sitio.ts`, la línea «en uso
en ...» de Fotos y videos) y `tests/unitarios/panel/donde-se-usa.test.ts`: esta tarea no la toca; el
panel se muda a `sitios` en la 11b y `seccionesQueUsan` se va en la 19 si nadie más la usa.

**Files:**
- Modify: `apps/cms/src/collections/archivosDeClienta.ts`, `Medios.ts`, `Videos.ts`
- Create: `apps/cms/src/secciones/archivosEnUso.ts`
- Create: `apps/cms/tests/unitarios/secciones/archivosEnUso.test.ts`,
  `apps/cms/tests/integracion/archivos-en-uso.test.ts`

**Interfaces:**
- Consumes: `BLOQUES` y `Sitios` (tarea 4).
- Produces, en `secciones/archivosEnUso.ts` (sin Payload salvo tipos):
  ```ts
  export type Biblioteca = "medios" | "videos";
  export function rutasDeArchivo(campos: Field[], bloques: Block[], biblioteca: Biblioteca): string[]; // por ejemplo "seo.imagen", "secciones[sabrinaHero].escenas[].imagen"
  export function sitioUsaArchivo(datos: unknown, campos: Field[], bloques: Block[], biblioteca: Biblioteca, idArchivo: number): boolean; // datos con depth 0
  ```
  (`sitioUsaArchivo` y no `usaArchivo`: `archivosDeClienta.ts` ya tiene una función privada con ese
  nombre, la que usa `seccionesQueUsan`.)
- Modifies: `impedirBorrarArchivoEnUso(biblioteca: Biblioteca, mensaje: string): CollectionBeforeDeleteHook`
  (antes `campo: string`); `Medios.ts` pasa `"medios"` y `Videos.ts` `"videos"`.
  Mira, con `overrideAccess: true`, `depth: 0` y el `req` de la operación: el global
  `sitio-sabrina` (lo publicado, como hoy, hasta la tarea 19), y de cada sitio lo publicado
  (`find` sin `draft`) y el último borrador (`find` con `draft: true`). Las versiones viejas no
  cuentan (diseño, sección 15). Los mensajes de hoy no cambian.

- [x] **Step 1: Tests, en rojo.**
  - Unitarios: `encuentra la imagen del SEO`, `encuentra las imágenes dentro de cada bloque y de
    sus listas`, `encuentra los videos de los reels`, `no confunde una red social con una imagen`.
  - Integración (cada uno con su clienta, su sitio y su archivo):
    `no se borra una foto que usa lo publicado de un sitio` (400 con el mensaje de hoy; la foto y su
    archivo siguen); `no se borra una foto que usa solo el último borrador`; `no se borra la imagen
    del SEO de un sitio`; `no se borra un video de un reel de un sitio`; `se borra una foto que solo
    usaba una versión vieja`; `el global sigue protegiendo sus fotos` (los tests de hoy de
    `medios.test.ts` y `videos.test.ts` pasan sin cambios).
  - Riesgo 8 del diseño: `restaurar una versión cuya foto se borró deja el campo vacío y publicarla
    falla por obligatorio`: restaurar como borrador (`POST /api/sitios/versions/<id>?draft=true`)
    da 200 con la foto vacía; publicar después da 400 con el error de obligatorio de Payload en la
    ruta de la foto. El test fija el mensaje que da Payload 3.93.0.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** no mirar el borrador, no mirar lo publicado, buscar por el
  nombre `imagen` en vez de por la configuración (falla el del SEO), no mirar el global.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): un archivo que usa un sitio, publicado o en borrador, no se borra`

---

### Task 6: Las reglas de cada guardado

**Juicio:** integración.

Reglas 1, 7, 8 y 9 de la sección 6 del diseño, y una que el diseño no lista entre las de cada
guardado pero que protege el aislamiento: **los archivos de un sitio son de su clienta**. El
`filterOptions` de las fotos y los videos es validación de Payload, que no corre en un borrador
(`fields/hooks/beforeChange/promise.js:121`): sin esta regla, un borrador podría apuntar a la foto
de otra clienta.

**Files:**
- Create: `apps/cms/src/secciones/reglas/cadaGuardado.ts`, `apps/cms/src/secciones/reglas/hooks.ts`,
  `apps/cms/src/secciones/reglas/recorrer.ts`
- Modify: `apps/cms/src/collections/Sitios.ts`, los archivos de `bloques/` (cada campo de texto con
  `maxLength`, DP22)
- Create: `apps/cms/tests/unitarios/secciones/reglasDeCadaGuardado.test.ts`,
  `apps/cms/tests/integracion/reglas-de-cada-guardado.test.ts`

**Interfaces:**
- Consumes: `MOLDES`, `esVarianteDe`, `ETIQUETAS_DE_TIPO` (tarea 1), `BLOQUES`, `Sitios` (tarea 4).
- Produces, en `reglas/recorrer.ts` (sin Payload salvo tipos):
  ```ts
  export interface CampoEncontrado { ruta: string; campo: Field; valor: unknown } // ruta como la del path de Payload: "secciones.2.items.0.pregunta"
  export function recorrerCampos(campos: Field[], bloques: Block[], datos: unknown): CampoEncontrado[];
  ```
- Produces, en `reglas/cadaGuardado.ts` (sin Payload salvo tipos):
  ```ts
  export interface Incumplimiento { ruta: string; mensaje: string }
  export function incumplimientosDeCadaGuardado(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Incumplimiento[];
  ```
  `datos` es el documento entero (`{ ...originalDoc, ...data }`). Cubre: regla 1 (cada tipo de
  `secciones` y su `variante`, `paleta` y `estiloDeAnimacion` contra `MOLDES[datos.molde]`); regla 7
  (todo campo `select` de íconos, por sus opciones); regla 8 (todo campo con `custom.esEnlace`:
  vacío o `validarEnlace`); regla 9 (todo texto con `maxLength`). Con los mensajes de la tabla.
- Produces, en `reglas/hooks.ts`:
  ```ts
  export const reglasDeCadaGuardado: CollectionBeforeChangeHook;     // lanza ValidationError con todos los incumplimientos
  export const archivosDeLaClientaDelSitio: CollectionBeforeChangeHook; // busca los ids de recorrerCampos en medios y videos con overrideAccess y el req; uno que no existe o es de otra clienta: ValidationError
  ```
  Los dos corren en `create` y `update`, borradores incluidos, para todos (también el actor de
  sistema y con `overrideAccess`), en `beforeChange` de `Sitios`, antes de
  `soloAxsCambiaMoldeYClienta`.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** qué `data` recibe el
`beforeChange` de la colección en un `PATCH` parcial (`collections/operations/utilities/update.js`)
y en `restoreVersion` (`restoreVersion.js:198-208`); la regla se evalúa siempre sobre
`{ ...originalDoc, ...data }`.

- [x] **Step 1: Tests unitarios, en rojo:** uno por regla y por caso: tipo fuera del molde,
  variante fuera del molde (`faq` con `abierta`, que el molde de Sabrina todavía no ofrece, DP2),
  paleta y estilo fuera del molde (`sabrinaAlternativa`, `sin-animacion`), ícono fuera de la
  lista, enlace `javascript:` en el pie y en un reel y en una acción, texto de un carácter más que
  su máximo, `recorrerCampos` dentro de listas de bloques; y `un documento válido no tiene
  incumplimientos`.
- [x] **Step 2: Tests de integración, en rojo.** Cada uno guarda **un borrador por REST**
  (`PATCH /api/sitios/<id>?draft=true` como la Titular del cliente del sitio), espera 400 con la
  ruta y el mensaje de la tabla, y comprueba que `ultimaVersionDe` no cambió:
  - `un borrador no puede usar una sección que el molde no tiene`, `una variante que el molde no
    ofrece`, `una paleta que el molde no ofrece`, `un estilo que el molde no ofrece`.
  - `un borrador no puede usar un ícono fuera de la lista`.
  - `un borrador no puede guardar un enlace que no es https://` (pie, reel y acción).
  - `un borrador no puede pasar el largo máximo de un texto`.
  - `un borrador no puede usar una foto de otra clienta`, `ni un video de otra clienta`, `ni un
    archivo que no existe`.
  - `las reglas de cada guardado valen también para el sistema`: la API local con
    `user: ACTOR_DE_SISTEMA` y un tipo fuera del molde lanza `ValidationError`.
  - Una barrera, un test: `al publicar, Payload también rechaza un ícono fuera de la lista` y `un
    texto más largo que su máximo`, con el hook quitado por `vi.spyOn` sobre el arreglo de hooks
    (aísla la validación de Payload, con su mensaje); los de borrador de arriba aíslan el hook
    (Payload no valida borradores). Para la regla 1 la segunda barrera es el `filterOptions` del
    campo `secciones`, que la tarea 4 ya prueba directo.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar** y poner los `maxLength` de DP22 en cada campo de texto. Anotar en
  `decisiones.md` la tabla de largos con su porqué.
- [x] **Step 5: Verde y suite completa.** `contenidoMinimoDeSitio` y `contenidoDeSabrina` pasan
  todas las reglas.
- [x] **Step 6: Validar rompiendo:** cada rama de `incumplimientosDeCadaGuardado`,
  `archivosDeLaClientaDelSitio` (el de otra clienta y el inexistente), que el hook mire solo `data`
  y no el documento entero (falla un `PATCH` parcial), y una exención para el actor de sistema.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): las reglas que protegen el dato corren en cada guardado, también en borrador`

---

### Task 7: Las reglas de publicación y el efecto de cada operación

**Juicio:** integración.

Reglas 2, 3 (obligatorias y mínimo), 4, 5, 6, 10, la validez de las acciones `seccion`, y el
botón del pack todavía no disponible (DP7). Corren solo cuando la operación publica (DP8, DP10).

**Files:**
- Create: `apps/cms/src/secciones/publicacion.ts`, `apps/cms/src/secciones/reglas/publicacion.ts`
- Modify: `apps/cms/src/secciones/reglas/hooks.ts`, `apps/cms/src/collections/Sitios.ts`
- Create: `apps/cms/tests/unitarios/secciones/reglasDePublicacion.test.ts`,
  `apps/cms/tests/integracion/reglas-de-publicacion.test.ts`,
  `apps/cms/tests/integracion/efecto-de-publicar.test.ts`

**Interfaces:**
- Consumes: `MOLDES`, `FAMILIAS`, `ETIQUETAS_DE_TIPO`, `Incumplimiento` (tarea 6).
- Produces, en `secciones/publicacion.ts`:
  ```ts
  export type EfectoSobreLoPublicado = "ninguno" | "publica" | "despublica";
  export const anotarEfecto: CollectionBeforeOperationHook;   // calcula el efecto y lo guarda por req (WeakMap privado)
  export function efectoDeLaOperacion(req: PayloadRequest): EfectoSobreLoPublicado | undefined;
  export function calcularEfecto(entrada: {
    operacion: "create" | "update" | "restoreVersion";
    draft: boolean;
    estadoPedido: "draft" | "published" | undefined;   // args.data._status, o el _status de la versión al restaurar
    estadoDeLaUltimaVersion: "draft" | "published" | undefined;
    estadoPublicado: "draft" | "published" | undefined; // el de la tabla principal antes de la operación
  }): EfectoSobreLoPublicado;
  ```
  `anotarEfecto` lee lo que necesita con `overrideAccess: true`, `depth: 0` y el `req`
  (`findByID` sin `draft` para la tabla principal; `findVersionByID` al restaurar). Un `update` con
  `where` (varios sitios) lanza `PermisoDenegado("Los sitios se editan de a uno.")` para toda
  persona, salvo `ACTOR_DE_SISTEMA` (DP8).
- Produces, en `reglas/publicacion.ts` (sin Payload salvo tipos):
  ```ts
  export function incumplimientosDePublicacion(datos: Record<string, unknown>, molde: Molde): Incumplimiento[];
  ```
  Solo mira las secciones visibles para las reglas 3, 4, 5 y la acción `seccion`. La regla 10 vale
  para `faq.items`, `testimonios.testimonios`, `sobreMi.parrafos`, `marcas.marcas`,
  `comoTrabajo.pasos`, `sabrinaPilares.pilares`, `sabrinaExperiencias.experiencias`,
  `sabrinaPack.incluye`, `sabrinaReels.reels` (DP23) y `pie.enlaces` (DP25); quien implementa revisa en cada
  componente si tiene versión vacía y anota en `decisiones.md` la lista final.
- Produces, en `reglas/hooks.ts`: `reglasDePublicacion: CollectionBeforeChangeHook`: si
  `efectoDeLaOperacion(req)` es `"publica"` o no hay efecto anotado (DP10), lanza `ValidationError`
  con los incumplimientos de `{ ...originalDoc, ...data }`. Sin exentos.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar**, y fijar cada caso con un test
de `efecto-de-publicar.test.ts`: (a) un `PATCH` sin `draft` y sin `_status` sobre un sitio
publicado sin borrador posterior (publica); (b) el mismo `PATCH` cuando hay un borrador más nuevo
que lo publicado: qué `_status` queda en la tabla principal (`utilities/update.js:41-43`, `190-235`);
si queda en borrador, el efecto es `despublica`; (c) `draft=true` con `_status: "published"`
(publica, `update.js:41`); (d) restaurar sin `draft` una versión publicada (publica) y una en
borrador (despublica si estaba publicada, `restoreVersion.js:240-247`); (e) restaurar con
`draft=true` (ninguno); (f) la API local `restoreVersion` no tiene `draft` en 3.93
(`collections/operations/local/restoreVersion.js`): restaura con el estado de la versión.

- [x] **Step 1: Tests unitarios, en rojo:** `calcularEfecto` para cada combinación de arriba y para
  `create` (con y sin `_status: "published"`); `incumplimientosDePublicacion` para cada regla con un
  molde de prueba armado con `armarMolde` (tres secciones seguidas de la misma familia, ocultas que
  cortan la seguidilla, obligatoria oculta, obligatoria ausente, mínimo de visibles contando las
  obligatorias, al principio fuera de lugar, tipo repetido, dos testimonios destacados, dos pilares
  grandes, dos bandas, lista vacía, acción a una sección oculta y a una quitada, pack con botón); y
  `el contenido de referencia de Sabrina no tiene incumplimientos`.
- [x] **Step 2: Tests de integración, en rojo** (`reglas-de-publicacion.test.ts`). Por cada regla,
  dos tests con su propio sitio: `un borrador que <incumple> se guarda` (200 con `draft=true`) y
  `publicarlo se rechaza` (400 con la ruta y el mensaje de la tabla; `publicadoDe` sin cambiar). La
  regla 5 se prueba en integración solo si el molde `sabrina` tiene tres tipos de la misma familia;
  si no, alcanza con la unitaria y se anota (un tipo de molde de prueba no cabe en el `select` de
  `molde`). Además:
  - Foco 5: `no se publica un botón que lleva a una sección oculta` (la portada con su botón
    secundario a `sabrinaPilares` y los pilares ocultos) `ni a una quitada`.
  - `publicar exige los obligatorios`: un borrador con la portada sin título se guarda; publicarlo da
    400 con el error de Payload.
  - `las reglas de publicación valen también para el sistema`.
- [x] **Step 3: Tests del efecto, en rojo** (`efecto-de-publicar.test.ts`): los casos (a) a (f) de
  arriba por REST, cada uno con el efecto que anota `anotarEfecto` (leído con
  `efectoDeLaOperacion` desde un `afterOperation` de prueba o comprobando el estado resultante con
  `publicadoDe`), y Foco 2: `restaurar como borrador una versión publicada no corre las reglas de
  publicación`: con una regla de prueba que rechaza todo al publicar (`vi.spyOn`), la restauración
  con `draft=true` pasa y la que no lo lleva se rechaza. `editar varios sitios de una vez se
  rechaza`: `PATCH /api/sitios?where[id][in]=<a>,<b>` como el Dueño de Axs da 403 (lo frena `disableBulkEdit`); con la API local, `update` con `where`,
  `overrideAccess: true` y el Dueño de Axs como `user` lanza `PermisoDenegado("Los sitios se editan
  de a uno.")` (aísla el hook, DP8).
- [x] **Step 4: Correrlos y verlos fallar.**
- [x] **Step 5: Implementar.** `anotarEfecto` es el primer `beforeOperation` de `Sitios`;
  `reglasDePublicacion` va en `beforeChange` después de `reglasDeCadaGuardado`.
- [x] **Step 6: Verde y suite completa.**
- [x] **Step 7: Validar rompiendo:** cada regla de publicación; decidir desde `data._status` en vez
  del efecto (falla el de restaurar como borrador); no fallar cerrado sin efecto anotado; contar las
  ocultas en el mínimo; dejar pasar el `update` con `where`.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): reglas de publicación del molde, que corren solo cuando el sitio queda publicado`

---

### Task 8: Publicar y despublicar: el permiso `sitio.publicar`

**Juicio:** integración, de riesgo alto (riesgo 3 del diseño).

Confirmado en el código (2026-12-17): `migracion-de-perfiles.test.ts` baja y sube un tramo fijo
(`migracionesEntre("_perfiles_y_alcance", "_sin_bloqueo_de_documentos")`), así que las dos
migraciones de esta tarea no entran y ese test no cambia; la Editora de `adoptarPermisos.ts` tiene
11 permisos (los de `PERFILES_INICIALES_ESPERADOS`); `CASOS` junta objetos por módulo y el caso
nuevo va en `CASOS_DEL_SITIO`, con `resultadoDe`. La tabla de casillas de un perfil
(`panel/tablaDePermisos.ts`) solo dibuja las acciones de `COLUMNA_DE_LA_ACCION`, y un test lo ata:
`publicar` necesita su columna.

**Files:**
- Modify: `apps/cms/src/permisos/modulos/sitio.ts`
- Modify: `apps/cms/src/secciones/publicacion.ts`, `apps/cms/src/collections/Sitios.ts`
- Create: `apps/cms/src/migrations/<fecha>_permiso_sitio_publicar.ts` y `.json` (generada: suma el
  valor al tipo enumerado de los permisos del perfil, DP3 de permisos)
- Create: `apps/cms/src/migrations/<fecha>_datos_sitio_publicar.ts` (en blanco con
  `payload migrate:create datos_sitio_publicar`, cuerpo en SQL a mano)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/src/scripts/adoptarPermisos.ts` (Editora suma `sitio.publicar`, DP18)
- Modify: `apps/cms/tests/soporte/fabricas.ts` (`PERFILES_INICIALES_ESPERADOS`)
- Modify: `apps/cms/src/panel/tablaDePermisos.ts` (columna «Publicar», DP18)
- Modify: `apps/cms/tests/unitarios/permisos/catalogo.test.ts`, `motor.test.ts`,
  `apps/cms/tests/integracion/permisos-por-clave.test.ts`, `adoptar-permisos.test.ts`,
  `apps/cms/tests/unitarios/panel/tabla-de-permisos.test.ts` (y `tabla-de-casillas.test.ts` si
  cuenta columnas)
- Create: `apps/cms/tests/integracion/publicar.test.ts`,
  `apps/cms/tests/integracion/migracion-sitio-publicar.test.ts`

**Interfaces:**
- Produces: en `PERMISOS_SITIO`, `{ clave: "sitio.publicar", etiqueta: "Publicar el sitio",
  descripcion: <a elección, sin em-dash>, nivel: "clienta", requiere: ["sitio.editar"], reservado:
  false }`. La descripción se lee en el panel: dice «cliente», no «clienta». El catálogo pasa a
  **27 claves: 18 de nivel clienta y 9 de plataforma**.
- Produces, en `panel/tablaDePermisos.ts`: `ColumnaDePermiso` suma `"publicar"`; `COLUMNAS` suma
  `{ columna: "publicar", etiqueta: "Publicar" }` entre «Editar» y «Borrar»;
  `COLUMNA_DE_LA_ACCION` suma `publicar: "publicar"`. La celda solo existe en la fila «Contenido
  del sitio».
- Produces, en `publicacion.ts`: `exigirPermisoDePublicar: CollectionBeforeOperationHook`, después
  de `anotarEfecto`: con efecto `publica`, `exigir(req, "sitio.publicar")`; con `despublica`,
  `exigir(req, "clientas.editar")`; salvo `ACTOR_DE_SISTEMA`; sin persona, `PermisoDenegado`. Corre
  también con `overrideAccess` y en `create`. El filtro por clienta de esos permisos ya lo pone la
  regla de acceso (no se repite acá).
- Produces, en `Sitios.ts`: `update` pasa a ser una regla que combina `regla("sitio.editar", {
  campoClienta: "clienta" })` con `regla("sitio.publicar", { campoClienta: "clienta" })` cuando
  `data?._status === "published"` (DP9): si alguna da `false`, `false`; si las dos dan un `Where`,
  los dos unidos con `and`. La combinación vive en `permisos/acceso.ts` como
  `reglaConPermisoExtra(base: ClavePermiso, extra: ClavePermiso, cuando: (args: AccessArgs) => boolean, opciones?: OpcionesDeRegla): Access`.
- Produces: la migración de datos (`up`) inserta una fila `sitio.publicar` en los permisos de cada
  perfil que tiene `sitio.editar` y no la tiene; `down` borra todas las filas `sitio.publicar`. La
  cabecera dice por qué va aparte de la de esquema (restricciones globales).
- Produces, en `CASOS_DEL_SITIO`: `sitio.publicar` (`tipo: "clienta"`): `intentar(persona,
  clienta)` crea con `crearSitio` un sitio publicado de esa clienta y hace `PATCH /api/sitios/<id>`
  sin `draft` cambiando `nombre`; devuelve `resultadoDe("PATCH /api/sitios/<id>", estado, 200,
  <la tabla principal cambió>)`.

**Tests existentes que cambian, y por qué:**
- `catalogo.test.ts`: `tiene exactamente las 26 claves del diseño` pasa a 27 con `sitio.publicar`;
  el nivel y el `requiere` de la tabla suman la fila; los reservados no cambian.
- `motor.test.ts`: `el perfil dueña tiene los 17 de nivel clienta y ninguno de plataforma` pasa a
  18; `el perfil dueño de Axs tiene los 26 permisos` pasa a 27.
- `tabla-de-permisos.test.ts`: la columna nueva, y que la acción `publicar` aparece en la fila del
  sitio. Lo que fija que una acción sin columna no aparece sigue.
- `PERFILES_INICIALES_ESPERADOS`: Editora suma `sitio.publicar` (12 permisos), porque así queda
  después de todas las migraciones; `adoptar-permisos.test.ts` lo compara campo por campo y pasa
  sin cambiar su comprobación.

- [x] **Step 1: Tests de la migración, en rojo** (`migracion-sitio-publicar.test.ts`): baja las dos
  migraciones de esta tarea, crea por SQL un perfil de clienta con `sitio.editar` y otro sin él,
  las sube: `todo perfil con sitio.editar recibe sitio.publicar` (Editora incluida), `un perfil sin
  sitio.editar no lo recibe`, `los perfiles dueños no guardan permisos y la Titular lo tiene por
  su clave` (por el motor), `revertir y volver a aplicar deja lo mismo`.
- [x] **Step 2: Tests de los caminos, en rojo** (`publicar.test.ts`), cada uno con su sitio
  publicado y una persona con `sitio.editar` y sin `sitio.publicar` (un perfil de la fábrica). Cada
  rechazo comprueba con `publicadoDe` que lo publicado no cambió:
  - `sin sitio.publicar se guarda un borrador`: 200, lo publicado igual.
  - Camino 1, `sin sitio.publicar no se publica guardando como publicado`: `PATCH ?draft=true` con
    `_status: "published"` da 403. Aísla la regla de acceso: `Sitios.access.update` llamado directo
    con `data: { _status: "published" }` da `false`. Aísla el hook: la API local con
    `overrideAccess: true`, `draft: true`, `_status: "published"` y la persona como `user` lanza
    `PermisoDenegado` con `Hace falta el permiso "sitio.publicar".`.
  - Camino 2, `sin sitio.publicar no se publica guardando sin modo borrador`: `PATCH` sin `draft`
    da 403 (solo lo ve el hook: la regla de acceso no lo distingue, DP9); con la API local y
    `overrideAccess: true`, `PermisoDenegado`.
  - Camino 3, `sin sitio.publicar no se restaura una versión publicada`: `POST
    /api/sitios/versions/<id>` sin `draft` da 403; la regla de acceso lo frena con el `data` que le
    pasa Payload (ver camino 1); con la API local `restoreVersion` y `overrideAccess: true`,
    `PermisoDenegado`.
  - `restaurar como borrador no pide sitio.publicar`: con `?draft=true`, 200 y lo publicado igual.
  - `con sitio.publicar se publica por los tres caminos`: 200 cada uno y lo publicado cambia.
  - Despublicar (D43): `con sitio.publicar no se despublica`: `PATCH` sin `draft` con
    `_status: "draft"` da 403 y sigue publicado; `restaurar sin modo borrador una versión en
    borrador tampoco` (Foco 2); con la API local y `overrideAccess: true`, `PermisoDenegado` con
    `Hace falta el permiso "clientas.editar".`. `el Dueño de Axs despublica`: 200 y `publicadoDe`
    da `null`.
  - `una persona de otra clienta con sitio.publicar no publica el sitio ajeno`: 403 o 404.
  - `sin persona no se publica, ni con la API local sin reglas`: `PermisoDenegado`.
  - `el sistema publica sin permiso`: `ACTOR_DE_SISTEMA` con la API local, 200.
- [x] **Step 3: Caso por permiso** `sitio.publicar` en `CASOS`, con la forma de arriba.
- [x] **Step 4: Correrlos y verlos fallar.**
- [x] **Step 5: Implementar** el permiso, `reglaConPermisoExtra`, el hook, las dos migraciones
  (`payload migrate:create permiso_sitio_publicar` contra una base `axs_verif_*`, y la de datos a
  mano), `adoptarPermisos` y las fábricas. Regenerar `payload-types.ts`.
- [x] **Step 6: Suite completa.** El test de control del arnés ve las 27 claves con su caso.
- [x] **Step 7: Validar rompiendo:** cada camino por separado en el hook (publica por estado
  pedido, por `draft` ausente, por restaurar, despublica por `PATCH` y por restaurar), la
  condición de la regla de acceso, el filtro por clienta del permiso extra, la excepción del actor
  de sistema, la fila de la migración de datos, Editora sin `sitio.publicar` en `adoptarPermisos`, y
  la columna «Publicar» sin su acción en `COLUMNA_DE_LA_ACCION`.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): permiso sitio.publicar en los tres caminos, y despublicar solo para Axs`

**Resultado (2026-12-17, D70):** además de lo de arriba, despublicar solo se hace pidiéndolo (`_status: "draft"` sin el
modo borrador, y con `clientas.editar`): lo que bajaría el sitio sin decirlo se rechaza con un 400 para toda persona, el
sistema incluido, y restaurar una versión en borrador sin `draft` ya no es un despublicar permitido.

---

### Task 9: El endpoint nuevo

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/secciones/contrato/armarContenido.ts`, `apps/cms/src/secciones/contrato/bandera.ts`
- Modify: `apps/cms/src/panel/sitio.ts` (`direccionPublicaDelSitio` se muda a
  `secciones/contrato/armarContenido.ts` y el panel la importa de ahí, DP15; sus tests siguen)
- Modify: cada archivo de `apps/cms/src/secciones/bloques/` (exporta su mapeador)
- Create: `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts`
- Create: `apps/cms/src/seed/contenidoDeSabrina.ts`
- Modify: `apps/cms/tests/soporte/http.ts` (enruta `/api/sitios/<slug>/contenido` a su handler con
  `params`)
- Create: `apps/cms/tests/unitarios/secciones/bandera.test.ts`,
  `apps/cms/tests/integracion/endpoint-contenido.test.ts`

**Interfaces:**
- Consumes: el contrato (tarea 3), `consultarRateLimit` (`apps/cms/src/lib/rateLimit.ts`),
  `asegurarMedio`, `asegurarVideo` (`seed/sabrina.ts`), `ACTOR_DE_SISTEMA`.
- Produces, en cada bloque: `export function aContrato<Tipo>(bloque: <bloque de payload-types>, contexto: ContextoDeArmado): SeccionDe<Tipo>`,
  y en `bloques/index.ts` `MAPEADORES: { [T in TipoDeSeccion]: (bloque: unknown, contexto: ContextoDeArmado) => SeccionDe<T> }`.
  Fotos a `{ url, textoAlternativo, ancho?, alto? }` y videos a `{ url }`, como hoy (`aMedioDto` y
  `aVideoDto` de la ruta vieja, movidas a `contrato/armarContenido.ts`).
- Produces, en `contrato/bandera.ts`:
  `export function banderaVigente(bandera: Sitio["bandera"], ahora: Date): Ajustes["bandera"]`
  (DP16; `null` sin texto o vencida).
- Produces, en `contrato/armarContenido.ts`:
  ```ts
  export interface ContextoDeArmado { ahora: Date; vistaPrevia: boolean }
  export function armarContenidoDeSitio(sitio: Sitio, clienta: Clienta, contexto: ContextoDeArmado): ContenidoDeSitio; // solo visibles, en orden
  export function direccionPublicaDelSitio(dominio: string | null): string | null; // la de panel/sitio.ts, mudada sin cambios (DP15)
  ```
- Produces: `GET /api/sitios/[slug]/contenido`: límite de peticiones como la ruta vieja (respuesta
  429 igual); busca la clienta por `slug` y su sitio publicado (`_status: "published"`, sin `draft`,
  `overrideAccess: true`, profundidad que pueble los archivos); sin clienta o sin publicado, 404 con
  `{ error: "Sitio no encontrado" }`, sin detalles internos. Esta tarea no lee la cabecera de vista
  previa (la tarea 16).
- Produces, en `seed/contenidoDeSabrina.ts`:
  `export async function cargarContenidoDeSabrina(payload: Payload): Promise<Sitio>`: sube las
  fotos y los videos de `contenidoDeSabrina` con `asegurarMedio`/`asegurarVideo`, y crea o
  actualiza el sitio de la clienta `sabrina` publicado, como `ACTOR_DE_SISTEMA`. Le pone
  `dominio: "sabrinabaez.com.ar"` a la clienta si está vacío. La usan los tests desde esta tarea y
  la carga inicial desde la tarea 19.

- [x] **Step 1: Tests de la bandera, en rojo** (Foco 4): con `venceEl` el 14 de diciembre,
  `se ve el 14 a las 23:59 de Argentina` (`2026-12-15T02:59:00Z`), `no se ve el 15 a las 00:00 de
  Argentina` (`2026-12-15T03:00:00Z`), `sin vencimiento se ve siempre`, `sin texto no hay bandera`.
  Quien implementa confirma cómo guarda Payload una fecha de solo día y lo anota.
- [x] **Step 2: Tests del endpoint, en rojo** (`endpoint-contenido.test.ts`; `beforeAll` corre
  `cargarContenidoDeSabrina`):
  - `devuelve el contenido de referencia`: sin `id` de secciones y sin los datos del archivo (el
    `sinDatosDelArchivo` de `endpoint-sitio.test.ts`, movido a `tests/soporte/contrato.ts`), igual
    a `contenidoDeSabrina`.
  - `no devuelve ningún campo fuera del contrato`: el cuerpo es igual a
    `ContenidoDeSitioSchema.parse(cuerpo)`.
  - `solo trae las secciones visibles, en el orden guardado` (con un sitio propio).
  - `un sitio sin versión publicada responde 404` y `un slug que no existe responde 404`, con el
    cuerpo de arriba y sin detalles internos (las mismas comprobaciones de `endpoint-sitio.test.ts`).
  - `sirve lo publicado aunque haya un borrador más nuevo`.
  - `una bandera vencida no llega`.
  - `la URL del sitio sale del dominio de la clienta` y `sin dominio, la URL es nula`.
  - `cada imagen apunta al CMS y sirve el archivo` y `cada video se entrega como video/mp4`.
  - `respeta el límite de peticiones por IP`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** La ruta nueva no choca con `/api/sitios/sabrina` (otra
  profundidad) ni con el `[...slug]` de Payload (un segmento dinámico le gana a uno de captura). Se
  comprueba con un test: `la API de Payload de sitios sigue respondiendo`: `GET /api/sitios/<id>`
  como el Dueño de Axs da 200.
- [x] **Step 5: Verde y suite completa.** `endpoint-sitio.test.ts` pasa sin cambios.
- [x] **Step 6: Validar rompiendo:** dejar pasar las ocultas, servir el borrador, el filtro por
  `_status`, el corte de la bandera (un minuto antes y después), el 404 sin publicado.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): endpoint del contenido de un sitio por su slug`

**Resultado (2026-12-17, D71):** además de lo de arriba, `urlDelSitio` se valida donde se arma (una `https://` legible o `null`; el contrato no
se endureció), el contenido que sale es lo que acepta `ContenidoDeSitioSchema` (nada privado puede llegar), lo oculto se descarta antes de
armar nada, y se sumaron tests de contrato para `urlDelSitio: null`, la variante `abierta` y «también organizo» con un ícono libre. Los
ayudantes de forma viven en `contrato/comunes.ts` (un ciclo de importaciones lo obligó). La ruta se probó también en un servidor real: no choca con
`/api/sitios/sabrina` ni con la API de Payload.

---

### Task 10: La copia del global a `sitios`

**Juicio:** integración.

Paso 2 de la mudanza. Un script de `payload run`, no una migración (D34).

**Files:**
- Create: `apps/cms/src/scripts/copiarSitioDeSabrina.ts` (la función), `apps/cms/src/scripts/copiar.ts`
  (el punto de entrada)
- Modify: `apps/cms/package.json` (script `"sitios:copiar": "payload run src/scripts/copiar.ts"`, y
  `"@axs/secciones": "workspace:*"` en `dependencies`, como `@axs/cms-client`: es la primera tarea
  en que el CMS importa `@axs/secciones/paletas`), `pnpm-lock.yaml`
- Modify: `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`
- Create: `apps/cms/tests/unitarios/secciones/datosDesdeElGlobal.test.ts`

**Interfaces:**
- Consumes: `PALETAS` de `@axs/secciones/paletas` (DP12, tarea 2), `MOLDES`, `ACTOR_DE_SISTEMA`,
  `armarContenidoDeSitio` (tarea 9).
- Produces, en `copiarSitioDeSabrina.ts`:
  ```ts
  export const TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO: { seo: { titulo: string; descripcion: string; descripcionAlCompartir: string }; botonDeLaCabecera: string; tituloTambienOrganizo: string; formulario: { etiquetaNombre: string; etiquetaContacto: string; etiquetaMensaje: string; textoDelBoton: string }; confirmacion: { titulo: string; texto: string; textoDelEnlace: string }; localidad: string; codigoDePais: string }; // DP13, letra por letra del sitio de hoy
  export function paletaDelAcento(acento: string, molde: Molde): ClavePaleta | undefined; // sin distinguir mayúsculas
  export function datosDelSitioDesdeElGlobal(global: SitioSabrinaGlobal, idClienta: number, paleta: ClavePaleta): Record<string, unknown>; // pura
  // SitioSabrinaGlobal: el tipo que genera payload-types.ts para el global, importado con ese alias (choca de nombre con el SitioSabrina del contrato viejo)
  export type ResultadoDeCopia =
    | { estado: "copiado"; idDelSitio: number }
    | { estado: "yaExistia"; idDelSitio: number }
    | { estado: "detenido"; motivos: string[] };
  export async function copiarSitioDeSabrina(payload: Payload): Promise<ResultadoDeCopia>;
  ```
  En este orden: (1) si la clienta `sabrina` ya tiene sitio, `yaExistia` y no escribe nada; (2) lee
  el global con `depth: 0` y `overrideAccess: true`; (3) si `paletaDelAcento` no encuentra paleta,
  `detenido` con `El acento guardado es <valor> y no coincide con ninguna paleta del molde sabrina: <clave> (<valor>), ...`;
  (4) crea el sitio publicado con `user: ACTOR_DE_SISTEMA` y los datos de
  `datosDelSitioDesdeElGlobal`; un `ValidationError` (un obligatorio vacío, una regla de
  publicación, entre ellas la 5) se devuelve como `detenido` con cada ruta y mensaje, y como la
  creación falló, no queda nada escrito.
  `datosDelSitioDesdeElGlobal`: molde `sabrina`, estilo `suave`, bandera vacía, secciones en el
  orden de `page.tsx` todas visibles salvo los reels sin elementos (DP23), los botones de la portada
  con su acción de hoy, cada reel con `accion` `enlace` si tiene enlace y nula si no (DP4), cada
  pilar con `lugar` y `nota` nula si no tiene (DP4), `pie` desde `redes` (`redes.redes[]` a `pie.enlaces[]`, con `etiqueta` a `texto`, DP25), `datosDeContacto` desde
  `config.whatsapp`, `redes.ubicacion` y los textos de hoy, y los textos de DP13.
- Produces: `copiar.ts`, como `adoptar.ts`: llama a `copiarSitioDeSabrina` con `getPayload`, imprime
  el resultado (con `detenido`, "No se copió nada." y los motivos) y sale con 0 si copió o ya
  existía, y con 1 si se detuvo o falló. Espera a `main()` con `await`. La cabecera deja la línea
  exacta que se escribe, por ejemplo
  `DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=<tmp> pnpm --filter @axs/cms sitios:copiar`.
  No lo importa ningún archivo de `src/app` ni `payload.config.ts`.

- [x] **Step 1: Tests, en rojo**, en `mudanza-de-contenido.test.ts` (sigue el D23: base hasta el
  paso 1, global cargado, copia, comparación). Un `describe` nuevo que carga el global con
  `seedSabrina` y corre la copia:
  - `copiar el global de Sabrina crea su sitio publicado` y `el endpoint nuevo devuelve el contenido
    de referencia`: con el dominio de la clienta cargado antes (como el paso 4 del desarrollador,
    la copia no lo toca), sin ids ni datos del archivo, igual a `contenidoDeSabrina`.
  - `copiar el global no lo cambia`.
  - `copiar dos veces no cambia nada`: el segundo resultado es `yaExistia` y la cantidad de
    versiones no cambia.
  - `si el acento no coincide con ninguna paleta, no escribe nada y lo dice`: el global con
    `#123456` (escrito con `ACTOR_DE_SISTEMA`, por el riesgo de `filterOptions` en globales que
    explica `seed/sabrina.ts`); `detenido` con el valor y las opciones; ningún sitio.
  - `el acento se compara sin mayúsculas`: `#d98ba0` copia.
  - `si falta algo obligatorio, no escribe nada y dice qué`: la portada sin escenas; `detenido`
    con la ruta.
  - Foco 3: `un global sin reels copia la sección oculta y la página sigue sin dibujarla`, `un reel
    sin enlace copia la acción vacía`, `un reel sin descripción copia el texto vacío`, `un pilar sin
    nota copia la nota vacía`, cada uno con el endpoint nuevo cumpliendo el contrato.
- [x] **Step 2: Tests unitarios, en rojo** (`datosDesdeElGlobal.test.ts`): `paletaDelAcento` con
  y sin coincidencia y sin mayúsculas; `cada campo del global tiene su lugar en los datos del sitio
  o está entre los descartados` (recorre los campos de `SitioSabrina` y exige que cada hoja la lea
  `datosDelSitioDesdeElGlobal` o figure en `["config.acento", "config.acentoSuave",
  "config.instagram", "config.tiktok"]`: los dos primeros los reemplaza la paleta, los otros dos no
  se muestran, D36).
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar** la función, el punto de entrada y el script. Quien implementa
  comprueba en las fuentes de Payload 3.93.0 cómo `payload run` pasa los argumentos y si `payload
  run` resuelve `@axs/secciones/paletas` como resuelve `@axs/cms-client/fixtures` en la carga
  inicial.
- [x] **Step 5: Verde y suite completa.**
- [x] **Step 6: Validar rompiendo:** que escriba algo antes de detenerse, que compare con
  mayúsculas, que copie dos veces, que deje visibles los reels vacíos, cada mapeo de DP4.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): comando sitios:copiar que pasa el contenido de Sabrina a la colección de sitios`

---

### Task 11: El endpoint viejo sale de `sitios`

**Juicio:** integración. Toca lo que ve el público: termina con capturas.

Paso 3 de la mudanza: el endpoint viejo pasa al adaptador; el sitio todavía no cambia de código.

**Files:**
- Create: `apps/cms/src/globals/contratoDelGlobal.ts` (el armado de hoy, sacado de la ruta)
- Create: `apps/cms/src/secciones/contrato/adaptadorViejo.ts`
- Modify: `apps/cms/src/app/api/sitios/sabrina/route.ts`
- Modify: `apps/cms/src/globals/SitioSabrina.ts` (oculto y de solo lectura, DP20)
- Modify: `apps/cms/src/seed/sabrina.ts` (al final corre `copiarSitioDeSabrina`)
- Modify: `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`,
  `apps/cms/tests/integracion/endpoint-sitio.test.ts`, `permisos-por-clave.test.ts`,
  `aislamiento.test.ts`, `archivos-por-clienta.test.ts`, `carga-inicial.test.ts` (si cuenta
  documentos)

**Interfaces:**
- Consumes: `armarContenidoDeSitio` (tarea 9), `copiarSitioDeSabrina` (tarea 10), `PALETAS`.
- Produces, en `contratoDelGlobal.ts`:
  `export function armarContratoDesdeElGlobal(global: SitioSabrinaGlobal): SitioSabrina | { error: string; estado: number }`
  (el cuerpo de hoy de la ruta, sin cambiar una línea de lo que arma).
- Produces, en `adaptadorViejo.ts`:
  ```ts
  export const DESCARTADOS_DEL_CONTRATO_VIEJO = ["config.instagram", "config.tiktok"] as const;
  export function armarContratoViejo(contenido: ContenidoDeSitio): SitioSabrina; // pura: config.acento y acentoSuave desde PALETAS[ajustes.paleta]; pilares lugar -> variante; nota nula -> sin nota; reel accion -> enlace ("" si nula); redes desde pie y datosDeContacto (pie.enlaces[].texto -> redes.redes[].etiqueta, DP25)
  ```
- Produces: `GET /api/sitios/sabrina` busca el sitio publicado de la clienta `sabrina`, arma
  `armarContratoViejo(armarContenidoDeSitio(...))`; sin sitio publicado, 404 (DP19). El límite de
  peticiones no cambia.
- Produces: el global con `admin.hidden: true` y `update: () => false` (la carga inicial escribe con
  `overrideAccess`, que no mira la regla). Desde esta tarea, `cms:seed` sobre una base donde Sabrina
  ya tiene sitio no lo reescribe (la copia responde `yaExistia`); volver al contenido de referencia
  pide borrar antes ese sitio, y la tarea 19 lo resuelve al cargar con `cargarContenidoDeSabrina`,
  que crea o actualiza. Lo dice el cierre, en los pasos del entorno local. El menú propio del panel no usa la navegación de Payload:
  hasta la tarea 11b, «Mi sitio» sigue apuntando a `/globals/sitio-sabrina` (oculto y de solo
  lectura). Las dos tareas van en la fase 1, así que nunca se fusiona una sin la otra.

**Tests existentes que cambian, y por qué:**
- `endpoint-sitio.test.ts`, `no filtra detalles internos cuando el contenido todavía no se cargó`:
  sin sitio publicado el endpoint responde 404 `{ error: "Sitio no encontrado" }` (DP19), no 422;
  las comprobaciones de que no filtra detalles siguen.
- `endpoint-sitio.test.ts`, `devuelve el mismo contenido que el fixture de referencia`: la
  referencia pasa a ser el fixture viejo sin `DESCARTADOS_DEL_CONTRATO_VIEJO`.
- `endpoint-sitio.test.ts`, `un reel guardado sin descripción llega como texto vacío...` y `un sitio
  sin reels cargados entrega la sección vacía`: editan el sitio (con la API local como
  `ACTOR_DE_SISTEMA`, publicado) en lugar del global, porque el endpoint ya no lo lee.
- `permisos-por-clave.test.ts`, casos `sitio.ver` y `sitio.editar`: pasan a `sitios` (`GET
  /api/sitios` incluye el sitio del caso; `PATCH /api/sitios/<id>?draft=true` guarda el borrador),
  cada caso con su sitio de `crearSitio`; `usaSitio` se quita de los casos que lo tenían.
- `aislamiento.test.ts`, el bloque del global (`la editora de la clienta del sitio puede editar el
  contenido`, `la administradora de Axs puede editar el contenido`, las cuatro de `no se puede poner
  en una sección una foto de otra clienta` y sus pares, y el `describe("bloque de reels")`): las
  lecturas siguen igual (el global se sigue leyendo con `reglaDeGlobal`); las ediciones que hoy
  pasan pasan a esperar el rechazo de `update: () => false`, y lo que cada una protegía (el
  aislamiento al editar, las fotos de otro cliente, los reels) ya lo cubren `sitios.test.ts`
  (tarea 4) y `reglas-de-cada-guardado.test.ts` (tarea 6), cada una nombrada en el informe con su
  reemplazo.
- `archivos-por-clienta.test.ts`, el bloque que lee y edita el global como persona (líneas 740 a
  810 hoy: `quien tiene el permiso y es de la clienta del sitio lo lee y lo edita` y sus tres
  pares): la lectura sigue; la edición pasa a `sitios` (`PATCH /api/sitios/<id>?draft=true`), con
  la misma intención: de la clienta del sitio sí, de otra no, de las dos sí, de todas sí.

- [x] **Step 1: El test de contrato, en rojo** (`mudanza-de-contenido.test.ts`; con la carga
  inicial, que desde esta tarea también copia):
  - `la salida armada desde el global es igual a la del adaptador sobre la copia, salvo los
    descartados`: `sinDatosDelArchivo(armarContratoDesdeElGlobal(global))` sin los descartados es
    igual a `sinDatosDelArchivo(armarContratoViejo(...))`.
  - `lo único que el modelo nuevo no guarda es la lista exacta de descartados`: las rutas de hojas
    que tiene la salida del global y no tiene la del adaptador son exactamente
    `DESCARTADOS_DEL_CONTRATO_VIEJO`, ni una más ni una menos.
  - Foco 3: los cuatro casos de la tarea 10 (sin reels, reel sin enlace, reel sin descripción, pilar
    sin nota) dan la misma salida por los dos caminos.
- [x] **Step 2: Tests del global, en rojo:** `el global queda oculto` (`admin.hidden` es `true`);
  `nadie edita el global por la API`: `POST /api/globals/sitio-sabrina` como el Dueño de Axs da 403
  y no cambia.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar** y cambiar los tests de la lista.
- [x] **Step 5: Verde y suite completa.**
- [x] **Step 6: Comparar capturas** con el procedimiento del encabezado (`tarea-11/`): el sitio,
  sin cambiar su código, lee el endpoint viejo armado desde `sitios`. Cero diferencias. (Cero contra la captura
  del código de antes en la misma sesión; contra la referencia guardada hay ruido de render que también tiene el
  código de antes: D75.)
- [x] **Step 7: Validar rompiendo:** cada mapeo del adaptador (sobre todo `nota` y `enlace`), un
  descartado de más o de menos en la lista, la ruta leyendo el global, el global editable.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): el endpoint de Sabrina se arma desde la colección de sitios`

---

### Task 11b: El panel encuentra el sitio en `sitios`

**Juicio:** integración.

Desde la tarea 11 lo publicado sale de `sitios` y el global es de solo lectura, pero el panel de
la parte 1 todavía busca el sitio de una clienta en el global (`globalDelSitio`: el ítem «Mi sitio»
o «Sitio» del menú, la tarjeta del sitio del resumen y la línea «en uso en ...» de Fotos y videos).
Esta tarea los muda a `sitios`. No cambia cómo se ve nada: la clienta edita su sitio con el
formulario que Payload arma para el documento, sin pestañas ni vista al costado (llegan en la 16b y
la 17c).

**Files:**
- Modify: `apps/cms/src/panel/sitio.ts`, `apps/cms/src/panel/datos/menu.ts`,
  `apps/cms/src/panel/datos/inicio.ts`, `apps/cms/src/panel/datos/archivosDelEspacio.ts`
- Modify: `apps/cms/tests/integracion/sitio-del-panel.test.ts`, `inicio.test.ts`,
  `menu-del-panel.test.ts`, `biblioteca.test.ts`; `apps/cms/tests/unitarios/panel/menu.test.ts`,
  `menu-lateral.test.ts` y `buscador.test.ts` (solo la ruta de ejemplo del sitio)

**Interfaces:**
- Consumes: `rutasDeArchivo`, `sitioUsaArchivo` (tarea 5), `BLOQUES`, `Sitios` (tarea 4),
  `ETIQUETAS_DE_TIPO` (tarea 1), `crearSitio` (fábrica de la tarea 4).
- Produces, en `panel/sitio.ts`:
  ```ts
  export interface SitioDelPanel { id: number; actualizado: string | null }
  export async function sitioDeLaClienta(req: PayloadRequest, idClienta: number): Promise<SitioDelPanel | null>; // find en sitios con overrideAccess: false y el req; null sin sitio, sin permiso (Forbidden) o de otro cliente
  export function rutaDelEditorDelSitio(rutaDelAdmin: string, sitio: Pick<SitioDelPanel, "id">): string; // formatAdminURL(.../collections/sitios/<id>)
  export async function usosEnElSitio(req: PayloadRequest, idClienta: number | null): Promise<UsosEnElSitio>; // misma firma de resultado; lee lo publicado y el último borrador, como la guardia (tarea 5)
  export function primeraFotoDelSitio(sitio: unknown): number | null; // la primera foto de la primera sección visible, en el orden de `secciones`; si no hay, la de `seo.imagen`
  ```
  `UsosEnElSitio` sigue siendo `(campo, idArchivo) => string[]`, pero el primer argumento pasa a ser
  la biblioteca (`"medios"` o `"videos"`) y cada uso se nombra con `ETIQUETAS_DE_TIPO` de su sección
  o con la etiqueta del grupo de ajustes que lo usa («Buscadores» para `seo.imagen`). Una persona sin
  `sitio.ver` recibe usos vacíos, como hoy.
- `globalDelSitio` y `etiquetaDeSeccion` quedan sin uso en el panel; se borran en la tarea 19 con
  el global (sus tests de `sitio-del-panel.test.ts` siguen hasta entonces).
- El ítem del menú y la tarjeta del resumen apuntan a `rutaDelEditorDelSitio`; «Ver el sitio» no
  cambia.

- [x] **Step 1: Tests, en rojo.**
  - `sitio-del-panel.test.ts`: `sitioDeLaClienta da el sitio de la clienta`, `sin sitio da null`,
    `quien no tiene sitio.ver recibe null y no un error`, `de otra clienta da null`;
    `primeraFotoDelSitio toma la foto de la primera sección visible` (con la portada oculta, la de
    la siguiente) y `una sección oculta no cuenta`.
  - `menu-del-panel.test.ts`: `el ítem del sitio lleva al documento de sitios de la clienta del
    espacio` (`/admin/collections/sitios/<id>`) y `una clienta sin sitio no tiene el ítem`.
  - `inicio.test.ts`: la tarjeta del sitio del resumen lleva a ese documento, con su última edición
    y su primera foto; los tests de hoy que esperan `/admin/globals/sitio-sabrina` pasan a esperar
    esa ruta.
  - `biblioteca.test.ts`: `una foto que usa el último borrador dice en uso en <sección>`, `la imagen
    de los buscadores dice en uso en Buscadores`, `un video de un reel dice en uso en Reels`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** leer con `overrideAccess: true` (una persona sin `sitio.ver`
  vería usos), mirar solo lo publicado, contar una sección oculta en la primera foto, la ruta al
  global.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): el menú, el resumen y la biblioteca del panel leen el sitio de la colección`

---

### Task 12: Cierre de la fase 1

**Juicio:** integración. No cambia código salvo los arreglos que destape, cada uno con su test y su
commit.

**Files:** ninguno del repo, salvo arreglos.

- [x] **Step 1: Los pasos del desarrollador sobre una copia, camino `push`.** Copiar `axs_cms` a
  `axs_verif_secciones_push` con `pg_dump`/`pg_restore` (sin escribir en el origen y sin pasarla a
  migraciones). Con el código de esta rama y `DATABASE_URI` en la línea de comando, repetir los
  pasos 2 a 5 de la sección 14 del diseño: levantar el CMS en desarrollo en el puerto 3101 para que
  `push` cree las tablas (anotar si `push` pregunta algo y qué), correr `sitios:copiar` con la línea
  de su cabecera, cargar el dominio de Sabrina si está vacío, mirar
  `/api/sitios/sabrina/contenido` y `/api/sitios/sabrina`. Si la copia se detiene, anotar por qué
  y no seguir: es un hallazgo para Fabricio. Anotar si hay perfiles con `sitio.editar` sin
  `sitio.publicar` (`push` no corre la migración de datos, DP18).
- [x] **Step 2: Capturas** del sitio de esta rama contra esa copia, comparadas con la referencia.
  Una diferencia que venga de contenido que el desarrollador editó (distinto del fixture) no es un
  defecto: se explica mostrando el dato.
- [x] **Step 3: Romper reglas sobre una copia del código** (un `git worktree` en un directorio
  temporal fuera del repo), una por una: cada regla de las tareas 0 y 4 a 11b. La suite nota cada
  una. Anotar la tabla de reglas rotas y tests que fallaron.
- [x] **Step 3b: El panel en el navegador** contra esa copia, como la Titular de Sabrina: «Mi sitio»
  abre el documento de `sitios`, guarda un borrador, el resumen y Fotos y videos dicen dónde se usa
  cada archivo, y la cuenta rechaza una contraseña de 9 caracteres. Capturas y consola.
- [x] **Step 4: Anotar** en `decisiones.md` el SHA del último commit de la fase 1 (lo usa la tarea
  21 como "código del paso 1").
- [x] **Step 5: Desmontar** las bases `axs_verif_*`, el worktree y lo levantado, y comprobar que el
  entorno quedó como estaba.

---

## Fase 2: el sitio sobre la biblioteca

### Task 13: El sitio de Sabrina lee el contrato nuevo

**Juicio:** integración. Toca lo que ve el público: termina con capturas.

El sitio cambia de contrato en un solo commit (diseño, sección 13). Los componentes siguen en el
sitio; los de catálogo se mudan en la tarea 14.

**Files:**
- Create: `packages/secciones/src/acciones.ts`, `packages/secciones/src/renderizador/Renderizador.tsx`,
  `packages/secciones/src/renderizador/registro.ts`
- Create: `packages/secciones/tests/acciones.test.ts`, `packages/secciones/tests/renderizador.test.tsx`
- Modify: `packages/secciones/package.json` (React y Framer Motion como dependencias de par y de
  desarrollo, misma versión), `packages/secciones/src/index.ts`
- Create: `sites/influencers/sabrina/lib/registro.ts`
- Modify: `sites/influencers/sabrina/app/page.tsx`, `app/layout.tsx`, `app/robots.ts`,
  `app/sitemap.ts`, `lib/sitio.ts`, y cada componente de `components/`
- Create: `sites/influencers/sabrina/tests/registro.test.ts`,
  `sites/influencers/sabrina/tests/sinTextosEscritos.test.ts`

**Interfaces:**
- Consumes: el contrato (tarea 3), `PALETAS`, `variablesDePaleta` (tarea 2), `obtenerSitio`.
- Produces, en `packages/secciones/src/acciones.ts`:
  ```ts
  export interface EnlaceDeAccion { href: string; abreEnOtraPestana: boolean }
  export function enlaceDeAccion(accion: Accion, ajustes: Pick<Ajustes, "datosDeContacto">): EnlaceDeAccion;
  // whatsapp: https://wa.me/<solo dígitos>[?text=<mensaje codificado>], otra pestaña; enlace: la url, otra pestaña; seccion: #<anclaDe(destino)>, misma pestaña
  ```
- Produces, en `packages/secciones/src/renderizador/`:
  ```ts
  export interface PropiedadesDeSeccion<S extends Seccion> { seccion: S; ajustes: Ajustes }
  export type ComponenteDeSeccion<S extends Seccion> = (props: PropiedadesDeSeccion<S>) => ReactNode;
  export type Registro = { readonly [T in TipoDeSeccion]?: { readonly [V in VarianteDe<T>]?: ComponenteDeSeccion<SeccionDe<T>> } };
  export function combinarRegistros(...registros: Registro[]): Registro; // lanza Error si dos registran el mismo tipo y variante
  export function Renderizador(props: { secciones: readonly Seccion[]; ajustes: Ajustes; registro: Registro }): ReactNode;
  // lanza Error(`Sin componente para ${tipo}.${variante}`) si falta
  ```
  Cada componente pone `id={anclaDe(seccion.tipo)}` en su elemento de sección.
- Produces, en `sites/influencers/sabrina/lib/`: `SLUG_DEL_SITIO = "sabrina"` (DP24) en `sitio.ts`
  (`enlaceWhatsapp` se va: lo reemplaza `enlaceDeAccion`), y `REGISTRO_DE_SABRINA: Registro` en
  `registro.ts` con los 12 componentes.
- El `layout` arma `generateMetadata` y `generateViewport` desde `obtenerSitio(SLUG_DEL_SITIO)`:
  título, plantilla `"%s · <nombre>"`, descripción, Open Graph y Twitter (`descripcionAlCompartir`),
  `metadataBase` y `canonical` desde `urlDelSitio` (si es nula, sin ellos), `themeColor` desde la
  paleta del sitio. Sin `keywords` (D36). La paleta en `<html>` pasa a ser la de `ajustes.paleta`.
  `robots` y `sitemap` usan `urlDelSitio`. La página arma el JSON-LD desde `ajustes` (`nombre`,
  `pie.descripcion`, `datosDeContacto.ubicacion`, `localidad`, `codigoDePais`, las URL de
  `pie.enlaces`, DP25), la cabecera, el pie y el botón flotante desde sus ajustes, y las secciones con
  `Renderizador`. El formulario de contacto abre WhatsApp con lo escrito (DP5) y después muestra la
  confirmación de hoy con sus textos del CMS.

- [x] **Step 1: Tests, en rojo.**
  - Paquete (`acciones.test.ts`): `WhatsApp arma el enlace con solo dígitos`, `con mensaje lo
    codifica`, `una sección lleva a su ancla sin prefijo`, `un enlace se abre en otra pestaña`.
  - Paquete (`renderizador.test.tsx`, con `renderToStaticMarkup` de `react-dom/server`): `dibuja
    las secciones en el orden recibido`, `falla con un tipo sin componente`, `combinar dos registros
    que repiten un tipo falla`.
  - Sitio (`registro.test.ts`): `cada tipo y variante del molde de Sabrina tiene componente`.
  - Sitio (`sinTextosEscritos.test.ts`): `ningún componente escribe un texto visible`: busca en
    `components/` y `app/` texto entre `>` y `<` con letras, y los atributos `placeholder`, `title`
    y `alt` con texto literal. Las etiquetas `aria-label` quedan permitidas (D36). Hoy falla con
    "Charlemos", "También organizo" y el formulario.
- [x] **Step 2: Correrlos y verlos fallar.** Quien implementa confirma en la documentación de
  Vitest 5.1.0 y Vite 8.3.8 cómo se activa el JSX automático de React sin `@vitejs/plugin-react`
  (no se suma).
- [x] **Step 3: Implementar.** Cada componente recibe su `SeccionDe<Tipo>` y `ajustes`. Pilares
  lee `lugar`; los reels, su `accion`; la portada, sus botones; Experiencias,
  `tituloTambienOrganizo`; el pie, `pie.enlaces` con su `texto` (DP25).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Comparar capturas** (`tarea-13/`): cero diferencias. Además, con un sitio propio
  en la base de capturas con los pilares ocultos (Foco 5), comprobar en el HTML que no hay
  `id="pilares"` ni un enlace a `#pilares`.
- [x] **Step 6: Validar rompiendo:** un texto escrito de vuelta en un componente, una variante del
  molde sin componente, el ancla con prefijo.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(sabrina): el sitio se arma con la lista de secciones del contrato nuevo`

---

### Task 14: `packages/secciones`: el catálogo compartido

**Juicio:** mecánico. Es una mudanza: ningún cambio de comportamiento.

**Files:**
- Create: `packages/secciones/src/basicos/Icono.tsx`, `Reveal.tsx`
- Create: `packages/secciones/src/catalogo/` con un archivo por tipo y variante (`faq/Acordeon.tsx`,
  `testimonios/DestacadoYLista.tsx`, `sobreMi/FotoAlCostado.tsx`, `contacto/Formulario.tsx`,
  `marcas/Franja.tsx`, `comoTrabajo/Pasos.tsx`, `proposito/Frase.tsx`) y `catalogo/registro.ts`
- Create: `packages/secciones/tests/catalogo.test.tsx`, `packages/secciones/tests/sinColoresEscritos.test.ts`
- Delete: `sites/influencers/sabrina/components/Faq.tsx`, `Testimonios.tsx`, `SobreMi.tsx`,
  `Contacto.tsx`, `Marcas.tsx`, `ComoTrabajo.tsx`, `Proposito.tsx`, `Icono.tsx`, `Reveal.tsx`
- Modify: `sites/influencers/sabrina/lib/registro.ts`, los componentes exclusivos que importaban
  `Icono` o `Reveal`, `app/layout.tsx` y `app/globals.css` (variables de fuente)

**Interfaces:**
- Produces: `REGISTRO_DE_CATALOGO: Registro` (los 7 tipos con su primera variante), `Icono`,
  `Reveal`, exportados desde `@axs/secciones`. `REGISTRO_DE_SABRINA` pasa a ser
  `combinarRegistros(REGISTRO_DE_CATALOGO, <las 5 exclusivas>)`.
- Las secciones de catálogo usan `var(--fuente-titulos)` y `var(--fuente-texto)` y ninguna clase del
  sitio; el sitio define esas variables con Cormorant Garamond y Mulish (`--fuente-serif` y
  `--fuente-sans` cambian de nombre). Las exclusivas de Sabrina pueden seguir usando sus clases.

- [x] **Step 1: Tests, en rojo** (en el paquete):
  - `cada tipo y variante de cada molde tiene componente` (recorre `MOLDES` contra
    `REGISTRO_DE_CATALOGO` más el registro de cada sitio a medida que se le pase; acá, solo los de
    catálogo).
  - `cada sección de catálogo se arma con el contenido de referencia` (`renderToStaticMarkup` de la
    sección de `contenidoDeSabrina`) `y muestra sus textos`.
  - `ningún archivo del paquete tiene un color escrito`, salvo `src/paletas/` (DP12).
  - `ninguna sección de catálogo nombra una fuente`: sin `font-family` con nombre ni las variables
    de fuente del sitio.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Mudar** los archivos sin cambiar lo que dibujan. `transpilePackages` del sitio ya
  incluye `@axs/secciones` (tarea 2).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Comparar capturas** (`tarea-14/`): cero diferencias.
- [x] **Step 6: Validar rompiendo:** un color escrito en el paquete, una fuente nombrada, una
  variante sin componente.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(secciones): las secciones de catálogo pasan al paquete compartido`

---

### Task 15: Los estilos de animación

**Juicio:** integración.

`suave` es el movimiento de hoy; `sin-animacion` se comporta como quien pidió menos movimiento:
todo estático y Lenis apagado (diseño, sección 7).

**Files:**
- Create: `packages/secciones/src/movimiento/ProveedorDeMovimiento.tsx`, `movimiento/seMueve.ts`
- Create: `packages/secciones/tests/movimiento.test.tsx`
- Modify: `packages/secciones/src/basicos/Reveal.tsx`, `catalogo/faq/Acordeon.tsx` y todo componente
  que hoy llama a `useReducedMotion`
- Modify: `sites/influencers/sabrina/components/Hero.tsx`, `PasarelaReels.tsx`, `LenisProvider.tsx`,
  `app/layout.tsx`, `app/globals.css`
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`estilos: ["suave", "sin-animacion"]`)
- Create: `sites/influencers/sabrina/tests/movimiento.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function ProveedorDeMovimiento(props: { estilo: ClaveEstilo; children: ReactNode }): ReactNode; // pone data-movimiento en un contenedor
  export function useSeMueve(): boolean; // false si el estilo es sin-animacion o si el dispositivo pide menos movimiento (useReducedMotion)
  ```
  Es la única función que pregunta si se mueve. Toda regla CSS bajo
  `@media (prefers-reduced-motion: reduce)` vale también bajo `[data-movimiento="sin-animacion"]`
  (los `@keyframes` de `globals.css` incluidos). `LenisProvider` no monta Lenis si `useSeMueve()`
  es falso.

- [x] **Step 1: Tests, en rojo.**
  - Paquete: `con sin-animacion no hay estados iniciales ocultos` (el HTML de `Reveal` y del
    acordeón no lleva `opacity:0` ni `transform`), `con suave sí`, `useSeMueve es falso con
    sin-animacion aunque el dispositivo no pida menos movimiento`.
  - Paquete y sitio: `nadie más pregunta al dispositivo`: `useReducedMotion` y
    `prefers-reduced-motion` en JavaScript aparecen solo en `movimiento/seMueve.ts`.
  - Sitio: `cada regla de menos movimiento vale también para sin-animacion`: cada selector dentro de
    `@media (prefers-reduced-motion: reduce)` de `globals.css` tiene su par con
    `[data-movimiento="sin-animacion"]`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El molde de Sabrina suma `sin-animacion` recién cuando todo lo
  anterior pasa (DP2). El unitario de la tarea 6 que usaba `sin-animacion` como estilo fuera del
  molde pasa a usar una clave de un molde de prueba armado con `armarMolde`.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Comparar capturas** (`tarea-15/`): con `suave`, cero diferencias. Además, con el
  sitio de la base de capturas en `sin-animacion` y **sin** emular menos movimiento, la página
  entera tiene que ser idéntica a la referencia con menos movimiento (es lo que el estilo promete).
- [x] **Step 6: Validar rompiendo:** un componente que vuelva a llamar `useReducedMotion`, Lenis
  montado con `sin-animacion`, una regla CSS sin su par.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): estilos de animación suave y sin animación`

---

### Task 16: La vista previa en una pestaña

**Juicio:** integración, de riesgo alto (riesgo 1 del diseño). Tiene un paso de diseño chico: la
lista de avisos arriba de la página.

**Files:**
- Create: `apps/cms/src/secciones/vistaPrevia/token.ts`, `apps/cms/src/secciones/vistaPrevia/avisos.ts`
- Modify: `apps/cms/src/collections/Sitios.ts` (`admin.preview`),
  `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts`
- Create: `apps/cms/tests/unitarios/secciones/token.test.ts`,
  `apps/cms/tests/integracion/vista-previa.test.ts`
- Create: `sites/influencers/sabrina/app/vista-previa/route.ts`
- Create: `packages/secciones/src/basicos/AvisosDeVistaPrevia.tsx`
- Modify: `sites/influencers/sabrina/app/page.tsx`, `app/layout.tsx`
- Create: `sites/influencers/sabrina/tests/vistaPrevia.test.ts`

**Interfaces:**
- Consumes: `puede`, `filtroDeClientas`, `personaDe` (motor y puerta de permisos),
  `incumplimientosDePublicacion`, `recorrerCampos`, `armarContenidoDeSitio`,
  `CABECERA_DE_VISTA_PREVIA`.
- Produces, en `vistaPrevia/token.ts` (DP14):
  ```ts
  export const VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS = 10;
  export interface DatosDelToken { sitio: number; persona: number; vence: number } // vence en milisegundos
  export const VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS = 120; // la usa la tarea 16b (DP26)
  export function firmarTokenDeVistaPrevia(datos: { sitio: number; persona: number }, secreto: string, ahora: Date, vidaEnMinutos?: number): string; // por defecto, VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS
  export function leerTokenDeVistaPrevia(token: string, secreto: string, ahora: Date): DatosDelToken | null; // null si está mal formado, la firma no coincide o venció
  ```
- Produces, en `vistaPrevia/avisos.ts`:
  `export function avisosDeVistaPrevia(datos: Record<string, unknown>, molde: Molde, campos: Field[], bloques: Block[]): string[]`
  (los mensajes de `incumplimientosDePublicacion` y uno por campo obligatorio vacío, DP21).
- Produces: `admin.preview(doc, { req })` en `Sitios`: si la persona puede `sitio.ver` sobre la
  clienta del documento, `<base>/vista-previa?token=<token>` con la base de DP15; si no, o sin base,
  `null`. Nunca usa el `token` de sesión que Payload le pasa.
- Produces: el endpoint, con la cabecera `X-Vista-Previa`: valida el token (firma, vencimiento, que
  `sitio` sea el del slug, que la persona exista, no tenga la marca de la contraseña provisoria (D8
  del panel: con la marca, el servidor solo deja elegir la nueva) y siga pudiendo `sitio.ver` sobre
  esa clienta);
  cualquier falla, 401 `{ error: "Vista previa no válida" }`. Si vale, lee el último borrador
  (`draft: true`), sin caché, deja afuera las secciones ocultas y las que no cumplen su esquema
  (nombrándolas en `avisos`, DP21) y suma `avisos`. Sin cabecera, lo de la tarea 9.
- Produces: `GET /vista-previa?token=` en el sitio: `obtenerSitio(SLUG_DEL_SITIO, {
  tokenDeVistaPrevia })`; si responde, enciende `draftMode()`, guarda el token en la cookie
  `vista-previa` (`httpOnly`, `sameSite: "lax"`, `secure` en producción, vida del token) y redirige a
  `/`; si no, redirige a `/` sin encender nada (sin texto escrito en el sitio). La página, con
  `draftMode` encendido, pide con el token de la cookie y dibuja `AvisosDeVistaPrevia` arriba si
  hay avisos; si el CMS responde 401, dibuja lo publicado. El `layout` pide igual que la página (una
  sola función del sitio, `contenidoParaMostrar()`, que en modo borrador usa el token), así la
  paleta de `<html>`, el estilo de animación y los metadatos de la vista previa son los del
  borrador y no los de lo publicado.

**Confirmar en la documentación de Next 16.4.6 antes de implementar** (Context7): que leer
`draftMode()` no vuelve dinámica la página para el público y que `cookies()` se lee solo con
`draftMode` encendido, así lo publicado sigue armándose como hoy.

- [x] **Step 1: Tests del token, en rojo:** `un token recién firmado se lee`, `vencido da null`,
  `con la firma cambiada da null`, `con los datos cambiados y la firma vieja da null`, `mal formado
  da null`, `con otro secreto da null`.
- [x] **Step 2: Tests de la vista previa, en rojo** (`vista-previa.test.ts`; cada rechazo
  comprueba que el cuerpo no trae contenido):
  - `con un token válido el endpoint devuelve el último borrador, sin las ocultas`.
  - `sin token devuelve lo publicado aunque haya borrador`.
  - Riesgo 1 y Foco 1: `un token vencido se rechaza`, `un token de otro sitio se rechaza`, `el token
    de una persona sin sitio.ver se rechaza`, `el token de una persona que perdió el permiso después
    de firmarlo se rechaza`, `el token de una persona de otra clienta se rechaza`, `un token
    alterado se rechaza`, `el token de una persona a la que le restablecieron la contraseña se
    rechaza` (con la marca puesta): todos 401 con el mismo cuerpo.
  - `la vista previa lista lo que impediría publicar`: un borrador con dos testimonios destacados
    trae ese mensaje en `avisos`; `una sección que no cumple su esquema queda afuera y se nombra`.
  - `admin.preview no da dirección a quien no puede ver el sitio` y `nunca lleva el token de
    sesión`: llamado directo, con y sin el permiso, y con `URL_BASE_DE_VISTA_PREVIA` y sin ella.
- [x] **Step 3: Tests del sitio, en rojo** (`vistaPrevia.test.ts`, llamando al handler de la ruta
  con `obtenerSitio` reemplazado): `un token que el CMS acepta enciende el modo borrador y guarda la
  cookie`, `uno que rechaza redirige sin encender nada`, `en modo borrador contenidoParaMostrar pide
  con el token y sin él no` (lo usan el layout y la página).
- [x] **Step 4: Correrlos y verlos fallar.**
- [x] **Step 5: Implementar.** `AvisosDeVistaPrevia` sigue el skill de diseño: una franja sobria
  arriba, con los colores de la paleta, sin tapar la página.
- [x] **Step 6: Verde y suite completa.**
- [x] **Step 7: Comparar capturas** (`tarea-16/`): lo publicado, cero diferencias. Aparte, capturas
  de la vista previa con avisos a 1440 y 390, para que Fabricio apruebe la franja.
- [x] **Step 8: Validar rompiendo:** cada comprobación del endpoint con token (firma, vencimiento,
  sitio, persona, permiso), `admin.preview` con el token de sesión, servir ocultas en la vista
  previa, la cookie sin `httpOnly`.
- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat: vista previa del borrador con un token propio de vida corta`

---

### Task 16b: La vista del sitio al costado, mientras se escribe

**Juicio:** integración, de riesgo alto (riesgo 1 del diseño y Foco 6: un token que deja leer un
borrador, y un camino que arma contenido con datos que manda el navegador). Tiene un paso de diseño
chico: cómo se ve el marco mientras carga.

Parte 2 del panel, unida a la tarea 16 (DP26): mismo token, mismo armado, mismos avisos. La
pestaña de la 16 muestra lo guardado; esta muestra, al costado del formulario, lo que la clienta
está escribiendo, sin guardarlo. El pedido de Fabricio del 2026-12-15 manda sobre el pie de la
maqueta ("Se actualiza al guardar"): se actualiza mientras escribe.

**Files:**
- Modify: `apps/cms/src/collections/Sitios.ts` (`admin.livePreview`)
- Create: `apps/cms/src/secciones/vistaPrevia/enVivo.ts`,
  `apps/cms/src/app/api/sitios/[slug]/vista-previa/route.ts`
- Modify: `apps/cms/src/secciones/vistaPrevia/token.ts` (la lectura del token y la comprobación de
  la persona, que la tarea 16 dejó en la ruta de contenido, pasan a una función compartida),
  `apps/cms/tests/soporte/http.ts` (enruta `/api/sitios/<slug>/vista-previa`)
- Create: `apps/cms/tests/unitarios/secciones/enVivo.test.ts`,
  `apps/cms/tests/integracion/vista-en-vivo.test.ts`
- Modify: `packages/cms-client/src/cliente.ts`, `packages/cms-client/tests/cliente.test.ts`
- Create: `packages/secciones/src/vistaPrevia/mensajes.ts`,
  `packages/secciones/src/vistaPrevia/VistaEnVivo.tsx`, `packages/secciones/tests/vistaEnVivo.test.tsx`
- Create: `sites/influencers/sabrina/components/PaginaDelSitio.tsx` (lo que hoy arma `app/page.tsx`
  con un contenido: cabecera, secciones, pie y botón flotante; la bandera se suma en la tarea 18),
  `sites/influencers/sabrina/components/VistaEnVivoDeSabrina.tsx` (de cliente),
  `sites/influencers/sabrina/app/vista-previa/en-vivo/page.tsx`,
  `sites/influencers/sabrina/app/vista-previa/en-vivo/contenido/route.ts`,
  `sites/influencers/sabrina/tests/vistaEnVivo.test.ts`
- Modify: `sites/influencers/sabrina/app/page.tsx` (usa `PaginaDelSitio`, sin cambiar lo que dibuja)

**Interfaces:**
- Produces, en `Sitios.ts`:
  ```ts
  admin.livePreview = {
    url: ({ data, req }) => string | null, // `<base>/vista-previa/en-vivo?token=<token>`: base de DP15, token de VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS para la persona y data.id; null si la persona no puede sitio.ver sobre la clienta del documento, si el documento todavía no existe o si no hay base
    breakpoints: [
      { label: "Celular", name: "celular", width: 390, height: 844 },
      { label: "Computadora", name: "computadora", width: 1440, height: 900 },
    ],
  }
  ```
- Produces, en `secciones/vistaPrevia/enVivo.ts` (sin Payload salvo tipos y el `req`):
  ```ts
  export const TOPE_DEL_CUERPO_EN_VIVO = 512 * 1024; // bytes
  export function datosParaLaVistaEnVivo(guardado: Sitio, enviados: unknown): Record<string, unknown>; // los campos de Sitios que trae `enviados` sobre lo guardado; `id`, `clienta` y `molde` siempre de lo guardado
  export async function poblarArchivosDeLaClienta(datos: Record<string, unknown>, idClienta: number, req: PayloadRequest): Promise<{ datos: Sitio; afuera: string[] }>; // los ids de recorrerCampos (tarea 6) se buscan en medios y videos con where clienta = idClienta, overrideAccess: true y el req; uno que no existe o es de otro cliente queda en null y su ruta va a `afuera`
  ```
- Produces: `POST /api/sitios/[slug]/vista-previa`, con la cabecera `X-Vista-Previa` comprobada como
  en la tarea 16 (cualquier falla, 401 con el mismo cuerpo). Cuerpo `{ datos }`: más de
  `TOPE_DEL_CUERPO_EN_VIVO` bytes, 413 con el mensaje de la tabla; un cuerpo que no es JSON o sin
  `datos`, 400. Límite de peticiones con `consultarRateLimit("vista-en-vivo:<persona>")`, no por IP
  (todos los pedidos llegan desde el servidor del sitio). Responde el contrato armado con
  `armarContenidoDeSitio(..., { vistaPrevia: true })`, las secciones que no cumplen su esquema
  afuera, y `avisos` con los de `avisosDeVistaPrevia` (tarea 16) más uno por archivo de `afuera`:
  `Un archivo de «<etiqueta de la sección>» no es de este cliente y no se muestra.`. Siempre
  `Cache-Control: no-store`. No escribe nada.
- Produces, en `cms-client`:
  ```ts
  export async function armarVistaEnVivo(slug: string, datos: unknown, opciones: OpcionesCliente & { tokenDeVistaPrevia: string }): Promise<ContenidoDeSitio | null>; // POST con la cabecera, cache: "no-store"; 401 da null; otro no ok, ErrorCms(estado, "No se pudo armar la vista previa"); valida con ContenidoDeSitioSchema
  ```
- Produces, en `packages/secciones/src/vistaPrevia/` (lo reusa la aplicación genérica):
  ```ts
  export const TIPO_DE_MENSAJE_DE_PAYLOAD = "payload-live-preview";
  export const DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS = 300;
  export function avisarQueEstaLista(origenDelPanel: string, destino?: Pick<Window, "postMessage">): void; // { type, ready: true } al window.parent, solo a ese origen
  export function datosDelMensaje(evento: Pick<MessageEvent, "origin" | "data">, origenDelPanel: string): unknown | undefined; // solo si el origen coincide, data.type es el de Payload y trae `data`
  export function VistaEnVivo(props: { inicial: ContenidoDeSitio; origenDelPanel: string; pedirContenido: (datos: unknown) => Promise<ContenidoDeSitio | null>; dibujar: (contenido: ContenidoDeSitio) => ReactNode }): ReactNode; // "use client"
  ```
  `VistaEnVivo` avisa que está lista al montarse, escucha `message`, espera
  `DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS` sin cambios antes de pedir, dibuja solo la respuesta del último
  pedido (descarta las viejas) y, si `pedirContenido` da `null` (token vencido), deja lo último
  dibujado. No escribe ningún texto: los avisos llegan del CMS.
- Produces, en el sitio: `/vista-previa/en-vivo?token=` lee el token, pide lo inicial con
  `obtenerSitio(SLUG_DEL_SITIO, { tokenDeVistaPrevia })` (si el CMS lo rechaza, `notFound()`) y
  dibuja `VistaEnVivoDeSabrina` con `inicial`, el token y `origenDelPanel` (de la variable
  `URL_DEL_PANEL`; sin ella, `notFound()`). Responde con
  `Content-Security-Policy: frame-ancestors <URL_DEL_PANEL>`: solo el panel lo enmarca.
  `POST /vista-previa/en-vivo/contenido` recibe `{ token, datos }` y llama a `armarVistaEnVivo` desde
  el servidor (el navegador no habla con el CMS: sin CORS y sin cookies de terceros, que Safari
  bloquea dentro de un marco). `PaginaDelSitio` es lo que dibujan la página pública y la vista en
  vivo: no pueden diferir. `VistaEnVivoDeSabrina` envuelve `PaginaDelSitio` en un contenedor con el
  `style` de `variablesDePaleta(PALETAS[ajustes.paleta])` y en `ProveedorDeMovimiento` con
  `ajustes.estiloDeAnimacion`: el `<html>` de esa página tiene la paleta guardada, y elegir otra
  paleta o estilo en el editor tiene que verse al costado sin guardar.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** el mensaje y el apretón de
manos de DP26 (`elements/LivePreview/Window/index.js`, `providers/LivePreview/index.js`), si la `url`
se vuelve a calcular al guardar (así el token se renueva; si no, se anota que la vista se detiene a
los 120 minutos hasta recargar el editor) y si la vista en vivo se abre sola o con su botón. Y en el
sitio: que ningún componente de `REGISTRO_DE_SABRINA` ni de `PaginaDelSitio` es `async` ni importa
algo solo de servidor (se dibujan en el navegador).

- [x] **Step 1: Tests del CMS, en rojo.**
  - Unitarios (`enVivo.test.ts`): `datosParaLaVistaEnVivo` deja `id`, `clienta` y `molde` de lo
    guardado aunque vengan otros, `toma los campos enviados`, `ignora claves que no son campos de
    sitios`; `firmarTokenDeVistaPrevia` con la vida en vivo vence a los 120 minutos y no antes.
  - Integración (`vista-en-vivo.test.ts`), cada rechazo sin contenido en el cuerpo:
    - `con un token válido arma lo enviado sin guardarlo`: el título enviado llega en la respuesta;
      `ultimaVersionDe` y `publicadoDe` no cambian.
    - Foco 6: `una foto de otro cliente en los datos enviados no llega y se nombra en avisos`, `un
      video de otro cliente tampoco`, `un id que no existe tampoco`; `mandar otra clienta u otro
      molde no cambia nada` (la respuesta sale del sitio del token); `un cuerpo de más de 512 KB da
      413`; `sin token, con un token vencido, de otro sitio o de una persona sin sitio.ver, 401`
      con el mismo cuerpo.
    - `una sección que no cumple su esquema queda afuera y se nombra` y `lo que impediría publicar
      llega en avisos` (reusa la 16).
    - `admin.livePreview.url da la dirección con un token de esta persona y este sitio`, `null sin
      sitio.ver` y `null para un documento sin guardar`, llamado directo.
- [x] **Step 2: Tests del contrato, del paquete y del sitio, en rojo.**
  - `cliente.test.ts`: `armarVistaEnVivo manda la cabecera y no usa caché`, `un 401 da null`, `otro
    error lanza ErrorCms`.
  - `vistaEnVivo.test.tsx`: `datosDelMensaje ignora otro origen`, `ignora un mensaje que no es de
    Payload`, `devuelve los datos del de Payload`; `avisarQueEstaLista manda ready solo al origen
    del panel`; `VistaEnVivo dibuja lo inicial` (con `renderToStaticMarkup`).
  - Sitio (`vistaEnVivo.test.ts`, llamando a los handlers con `cms-client` reemplazado): `sin
    URL_DEL_PANEL la página no existe`, `con un token que el CMS rechaza la página no existe`, `la
    respuesta solo deja enmarcarla al panel`, `la ruta de contenido pasa el token y los datos al CMS`,
    `la vista en vivo pone en su contenedor las variables de la paleta del contenido que recibe` (el
    `style` es el de `variablesDePaleta(PALETAS[ajustes.paleta])` y `data-movimiento` el de su
    estilo). Hasta la tarea 17 hay una sola paleta; la 17 suma el caso con `sabrinaAlternativa`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Lo que la tarea 16 dejó en la ruta de contenido para comprobar el
  token se mueve a `token.ts` y las dos rutas lo usan.
- [x] **Step 5: Verde y suite completa.**
- [x] **Step 6: Comparar capturas** (`tarea-16b/`): lo publicado, cero diferencias (la página
  pública pasa a `PaginaDelSitio`).
- [x] **Step 7: En el navegador**, con el CMS en 3101 y el sitio en 3100 (`URL_DEL_PANEL` y
  `URL_BASE_DE_VISTA_PREVIA` en la línea de comando): como la Titular de Sabrina, abrir su sitio,
  abrir la vista en vivo, escribir en un título y verlo cambiar al costado sin guardar; cambiar de
  celular a computadora; recargar sin guardar y ver lo guardado. Capturas a 1440 y 390 en
  `.superpowers/sdd/capturas/aprobar-tarea-16b/`, consola sin errores.
- [x] **Step 8: Validar rompiendo:** aceptar mensajes de cualquier origen, poblar sin filtrar por
  la clienta, tomar `clienta` de lo enviado, el tope del cuerpo, el límite por persona, dibujar una
  respuesta vieja, el `frame-ancestors`.
- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat: vista del sitio al costado del editor, que cambia mientras se escribe`

---

### Task 17: La segunda variante de preguntas y la paleta alternativa

**Juicio:** diseño. Sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`
(sección 1: nada de crema genérico con bronce). Las propone quien construye; Fabricio las aprueba
con capturas antes de fusionar la rama (D41). El sitio publicado de Sabrina sigue con la paleta y
la variante de hoy.

**Files:**
- Create: `packages/secciones/src/catalogo/faq/Abierta.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts`, `packages/secciones/src/paletas/sabrina.ts`
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`faq: ["acordeon", "abierta"]`,
  `paletas: ["sabrinaRosa", "sabrinaAlternativa"]`), `ETIQUETAS_DE_PALETA`
- Modify: `packages/secciones/tests/catalogo.test.tsx`, `paletas.test.ts`,
  `sites/influencers/sabrina/tests/vistaEnVivo.test.ts`

**Interfaces:**
- Produces: `abierta`, con todas las respuestas a la vista, familia `preguntas`. `sabrinaAlternativa`
  con todos los `TOKENS_DE_PALETA`, dentro de la marca de Sabrina, con contraste AA del texto chico
  sobre su fondo (como hoy `acentoTexto`). Su etiqueta del panel la elige quien la diseña.

- [x] **Step 1: Tests, en rojo:** `la vista en vivo con sabrinaAlternativa lleva sus variables` (el
  caso que dejó la tarea 16b), `la variante abierta muestra todas las respuestas`, `cada sección
  de cada molde se arma con cada paleta de su molde` (cada componente del registro de catálogo y de
  Sabrina, con `contenidoDeSabrina`, bajo cada paleta), `el contraste del texto chico pasa AA en
  cada paleta` (`acentoTexto` y `textoSecundario` sobre `fondo` y `superficie`, 4,5:1).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar.**
- [x] **Step 4: Verde y suite completa.** Las reglas de la tarea 6 ya aceptan `abierta` y la paleta
  nueva para el molde de Sabrina (lo comprueba el unitario de la tarea 6, que se ajusta: deja de
  usarlas como ejemplo de "fuera del molde" y usa una clave inventada en un molde de prueba).
- [x] **Step 5: Comparar capturas** (`tarea-17/`): lo publicado, cero diferencias.
- [x] **Step 6: Capturas para aprobar:** en la base de capturas, el sitio con cada combinación de
  paleta y variante de preguntas, la página entera a 1440 y 390, con y sin menos movimiento.
  Guardarlas en `.superpowers/sdd/capturas/aprobar-tarea-17/` y listarlas en el informe.
- [x] **Step 7: Validar rompiendo:** un token que falta en la paleta nueva, la variante sin
  registrar.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): preguntas abiertas y paleta alternativa para Sabrina`

---

### Task 17b: Paletas e íconos que se eligen viéndolos

**Juicio:** diseño. Sigue `.claude/skills/impeccable/SKILL.md`, `docs/anti-ia-principios.md` y el
aspecto del panel de la parte 1 (`panel.css`, verde y Onest provisorios). La referencia es la
maqueta aprobada: la pestaña «Colores» (una tarjeta por paleta con sus muestras, su nombre y una
marca en la elegida) y el selector de íconos de «Sobre mí» (una grilla de botones de 52 px con el
ícono, el elegido con borde del acento).

Parte 2 del panel. Hoy `paleta` y cada `icono` son un `select` de texto: la clienta elige un nombre
sin ver lo que elige.

**Files:**
- Create: `apps/cms/src/panel/campos/ElegirPaleta.tsx`, `apps/cms/src/panel/campos/ElegirIcono.tsx`
  (componentes de cliente, con `useField` de `@payloadcms/ui`),
  `apps/cms/src/panel/campos/opcionesVisuales.ts` (puro, sin React)
- Modify: `apps/cms/src/secciones/ajustes.ts` (`paleta` con `admin.components.Field`),
  `apps/cms/src/secciones/bloques/comunes.ts` (`campoIcono` con `admin.components.Field`; vale para
  todo ícono, también los de `pie.enlaces`), `apps/cms/src/panel/estilos/panel.css`,
  `apps/cms/src/panel/textos.ts`, `apps/cms/src/app/(payload)/admin/importMap.js` (regenerado)
- Create: `apps/cms/tests/unitarios/panel/opciones-visuales.test.ts`
- Modify: `apps/cms/tests/unitarios/panel/importaciones-del-cliente.test.ts` (suma los dos componentes)

**Interfaces:**
- Produces, en `panel/campos/opcionesVisuales.ts`:
  ```ts
  export interface OpcionDePaleta { clave: ClavePaleta; etiqueta: string; muestras: readonly string[] } // acento, acentoSuave y fondo de PALETAS[clave], en ese orden
  export function paletasParaElegir(molde: ClaveMolde | null | undefined): OpcionDePaleta[]; // las del molde, en su orden; sin molde, ninguna
  export function iconosParaElegir(): readonly { nombre: Icono; clase: string }[]; // ICONOS con su clase de @phosphor-icons/web: "ph ph-<nombre>"
  ```
- `ElegirPaleta` lee `molde` del formulario y dibuja un grupo de radios accesible (`fieldset` con
  su `legend`, cada opción con su nombre, las muestras como decoración): el valor guardado sigue
  siendo la clave. `ElegirIcono` dibuja una grilla de radios con el ícono y su nombre como nombre
  accesible, y un buscador por nombre si la lista pasa de 24. Los textos («Elegí la paleta de tu
  sitio», la ayuda, «Buscar un ícono») van en `TEXTOS_DEL_PANEL`.
- Los dos son solo presentación: la regla 1 (paleta del molde) y la 7 (ícono de la lista) siguen
  en el servidor (tarea 6).

- [x] **Step 1: Tests, en rojo** (`opciones-visuales.test.ts`):
  - `ofrece solo las paletas del molde del sitio, en su orden`, `sin molde no ofrece ninguna`.
  - `cada paleta ofrecida tiene sus tres muestras y su etiqueta`.
  - `cada ícono de la lista existe en @phosphor-icons/web 2.1.2`: lee
    `node_modules/@phosphor-icons/web/src/regular/style.css` del CMS y busca `.ph-<nombre>:before`
    (es el test que la tarea 1 dejó para acá).
  - `importaciones-del-cliente.test.ts`: los dos componentes no llegan a `payload`, `persona.ts` ni
    `actorDeSistema.ts`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar.** Regenerar el mapa de importaciones con
  `payload generate:importmap` (con `MEDIA_DIR` de `mktemp -d` y una base `axs_verif_*`).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas para aprobar:** con el CMS en 3101, la pestaña o el grupo de la paleta y un
  ícono de los pilares y de los enlaces, a 1280 y a 390, con teclado (Tab y flechas) y con
  movimiento reducido. En `.superpowers/sdd/capturas/aprobar-tarea-17b/`.
- [x] **Step 6: Validar rompiendo:** ofrecer una paleta de otro molde, un ícono que no está en
  Phosphor, un componente de cliente que importa `payload`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): paletas e íconos que se eligen viéndolos`

---

### Task 17c: El editor del sitio en pestañas y los atajos del resumen

**Juicio:** diseño. Sigue el skill de diseño, las reglas anti-IA y la maqueta aprobada (encabezado
«Mi sitio» o «Sitio de <cliente>» con «Elegí una parte, cambiá lo que quieras y guardá.», las
pestañas, la vista al costado, la barra de guardar).

Parte 2 del panel (DP28). Junta lo de las tareas 16b y 17b en el editor que vio Fabricio.

**Files:**
- Modify: `apps/cms/src/collections/Sitios.ts` (los campos de nivel superior dentro de un `tabs` sin
  `name`, DP28), cada bloque de `apps/cms/src/secciones/bloques/` (la etiqueta de su fila)
- Create: `apps/cms/src/panel/campos/FilaDeSeccion.tsx`, `apps/cms/src/panel/campos/AbrirLaParte.tsx`
  (de cliente), `apps/cms/src/panel/campos/AvisoDelEspacioDelSitio.tsx` (de servidor),
  `apps/cms/src/panel/editorDelSitio.ts` (puro)
- Modify: `apps/cms/src/panel/datos/inicio.ts`, `apps/cms/src/panel/vistas/ResumenDeLaClienta.tsx`,
  `apps/cms/src/panel/buscador.ts`, `apps/cms/src/panel/textos.ts`, `apps/cms/src/panel/estilos/panel.css`,
  `apps/cms/src/app/(payload)/admin/importMap.js` (regenerado)
- Create: `apps/cms/tests/unitarios/panel/editor-del-sitio.test.ts`
- Modify: `apps/cms/tests/integracion/inicio.test.ts`, `apps/cms/tests/unitarios/panel/buscador.test.ts`

**Interfaces:**
- Produces, en `panel/editorDelSitio.ts`:
  ```ts
  export const PARTES_DEL_EDITOR = ["secciones", "contacto", "colores", "bandera", "buscadores"] as const;
  export type ParteDelEditor = (typeof PARTES_DEL_EDITOR)[number];
  export const ETIQUETAS_DE_LAS_PARTES: Readonly<Record<ParteDelEditor, string>>; // «Secciones», «Contacto y enlaces», «Colores y movimiento», «Bandera», «Buscadores»
  export function textoDeLaFila(bloque: { blockType: string; visible?: boolean | null }): string; // ETIQUETAS_DE_TIPO del tipo, y « (oculta)» si no está visible
  export function rutaDeLaParte(rutaDelEditor: string, parte: ParteDelEditor): string; // <ruta>?parte=<parte>
  export interface Atajo { etiqueta: string; descripcion: string; icono: string; ruta: string }
  export function atajosDelSitio(rutaDelEditor: string, rutaDeLaBiblioteca: string, puedeSubir: boolean): Atajo[]; // «Cambiar la portada», «Ordenar las secciones», «Actualizar WhatsApp y enlaces», «Cambiar los colores» y, con fotos.subir o videos.subir, «Subir fotos»
  export function hayQueAvisarDelEspacio(espacio: Espacio | null, idClienta: number): boolean; // Espacio de panel/eleccionDelEspacio.ts (lo da espacioDeLaPeticion); true si el sitio es de un cliente que no es el del espacio, también desde el espacio Axs
  ```
- Las pestañas, en este orden: «Secciones» (el campo `secciones`), «Contacto y enlaces»
  (`datosDeContacto`, `cabecera`, `pie`, `botonFlotante`), «Colores y movimiento» (`paleta`,
  `estiloDeAnimacion`), «Bandera», «Buscadores» (`seo`). `clienta`, `molde` y `nombre` quedan
  arriba, fuera de las pestañas (quien no tiene `clientas.editar` ve los dos primeros de solo
  lectura, por el acceso de campo de la tarea 4).
  **La forma del dato no cambia:** `payload-types.ts` sale igual y `payload migrate:create` no
  encuentra cambios.
- Cada fila de `secciones` dice `textoDeLaFila` y muestra la primera foto de la sección, si tiene
  (`FilaDeSeccion`, como `admin.components.Label` del bloque).
- `AbrirLaParte` es un campo `ui` arriba del formulario: con `?parte=<parte>` elige esa pestaña.
- `AvisoDelEspacioDelSitio`, campo `ui` arriba del formulario: si `hayQueAvisarDelEspacio`, el aviso
  del espacio de la parte 1 («Estás editando el sitio de <cliente> desde otro espacio.») con el
  botón para pasar a su espacio, porque el cajón de elegir fotos filtra por el espacio y saldría
  vacío (Diferidos del panel, «Espacio y filtro»).
- El resumen de la clienta suma la sección «¿Qué querés hacer?» con `atajosDelSitio`; el buscador
  ofrece los mismos atajos como acciones, cada una solo con su permiso (`sitio.editar`, o
  `fotos.subir`/`videos.subir` para subir).

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** cómo se elige una pestaña desde
el código (`tabs` guarda la elegida en las preferencias del documento; mirar
`@payloadcms/ui/dist/fields/Tabs/`): si no hay una forma que no toque el DOM de Payload,
`AbrirLaParte` no se hace, los atajos abren el editor en su primera pestaña y se anota en
`decisiones.md`. Y si el cajón de elegir una foto aplica el `baseFilter` de `medios`: si no lo
aplica, el aviso del espacio no hace falta y no se hace.

- [x] **Step 1: Tests, en rojo** (`editor-del-sitio.test.ts`):
  - `las pestañas son las de DP28, en ese orden, con esos campos`, leyendo la configuración sin
    sanear de `Sitios`; `ningún campo de nivel superior quedó afuera de una pestaña salvo clienta,
    molde y nombre`.
  - `la fila dice la etiqueta de su tipo` y `una sección oculta lo dice`.
  - `los atajos llevan a su parte`, `sin permiso de subir no hay «Subir fotos»`.
  - `hay que avisar cuando el sitio es de otro cliente que el del espacio`, `también desde el
    espacio Axs` (el cajón filtra por el espacio) y `no en el espacio de su cliente`.
  - `inicio.test.ts`: `el resumen ofrece los atajos de quien puede editar el sitio` y `a quien solo
    ve el sitio no le ofrece editar`.
  - `buscador.test.ts`: los atajos nuevos, cada uno con su permiso.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar.** Regenerar el mapa de importaciones y comprobar con una base
  `axs_verif_*` que `payload migrate:create` no encuentra cambios de esquema.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas para aprobar:** el editor de Sabrina en cada pestaña, con la vista al
  costado abierta, a 1280 y a 390, como la Titular y como el Dueño de Axs desde otro espacio
  (con el aviso); el resumen con sus atajos. En `.superpowers/sdd/capturas/aprobar-tarea-17c/`,
  consola sin errores.
- [x] **Step 6: Validar rompiendo:** un campo fuera de su pestaña, un atajo sin su permiso, el aviso
  del espacio invertido.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): el editor del sitio en pestañas, con atajos desde el resumen`

---

### Task 18: La bandera de descuento y el botón del pack

**Juicio:** diseño. Sigue el skill de diseño y las reglas anti-IA. Fabricio aprueba con capturas.

La bandera es una franja en el flujo de la página, arriba de todo y nunca encima de las fotos; la
cabecera fija se corre solo mientras la franja se ve; sin bandera el público no ve nada distinto
(diseño, sección 5). El pack recibe el aspecto de su botón (DP7).

**Files:**
- Create: `packages/secciones/src/basicos/Bandera.tsx`, `packages/secciones/src/basicos/BotonDeAccion.tsx`
- Modify: `sites/influencers/sabrina/components/PaginaDelSitio.tsx` (tarea 16b: así la bandera se ve
  también en la vista al costado), `components/Header.tsx`, `components/Pack.tsx`
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (se quita la regla del pack de DP7) y sus
  tests
- Create: `packages/secciones/tests/bandera.test.tsx`

**Interfaces:**
- Produces: `Bandera(props: { bandera: NonNullable<Ajustes["bandera"]>; ajustes: Ajustes }): ReactNode`
  y `BotonDeAccion(props: { boton: Boton; ajustes: Ajustes; variante: "principal" | "secundario" }): ReactNode`.
  El corrimiento de la cabecera no usa `addEventListener('scroll')`: CSS o `IntersectionObserver`.

- [x] **Step 1: Tests, en rojo:** `sin bandera no se dibuja nada` (el HTML de la página es el
  mismo), `la bandera muestra su texto y su acción`, `una bandera sin acción no es un enlace`, `el
  pack con botón lo dibuja y sin botón no`; en el CMS, `un pack con botón se publica`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Diseñar e implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Comparar capturas** (`tarea-18/`): sin bandera y sin botón del pack, cero
  diferencias.
- [x] **Step 6: Capturas para aprobar:** con bandera (con y sin acción, texto largo hasta su
  máximo) y con botón del pack, a 1440 y 390, arriba de todo y después de bajar, con cada paleta.
  En `.superpowers/sdd/capturas/aprobar-tarea-18/`.
- [x] **Step 7: Validar rompiendo:** dibujar la bandera vencida (la filtra el CMS: falla el test de
  la tarea 9 si se quita), la cabecera corrida sin bandera.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): bandera de descuento y botón del pack`

---

### Task 18b: Miniaturas de los videos

**Juicio:** integración. Tiene un paso de diseño chico: la miniatura en la grilla y en la lista.

Pedido de Fabricio del 2026-12-15 (D17 del panel): al elegir un video ya subido, la lista tiene que
mostrar una miniatura, como las fotos. Payload no genera una imagen de un MP4 (`thumbnailURL` no
existe para un video). Propuesta DP27: el navegador toma un cuadro y se guarda junto al video.

**Files:**
- Modify: `apps/cms/src/collections/Videos.ts` (campo `miniatura`; `admin.defaultColumns` con
  `miniatura` primero)
- Create: `apps/cms/src/panel/miniaturas.ts` (puro), `apps/cms/src/panel/campos/MiniaturaDelVideo.tsx`
  (campo, de cliente), `apps/cms/src/panel/campos/CeldaDeMiniatura.tsx` (celda de la lista)
- Modify: `apps/cms/src/panel/datos/archivosDelEspacio.ts`, `apps/cms/src/panel/vistas/Biblioteca.tsx`,
  `apps/cms/src/panel/estilos/panel.css`, `apps/cms/src/panel/textos.ts`,
  `apps/cms/src/app/(payload)/admin/importMap.js` (regenerado)
- Create: `apps/cms/src/migrations/<fecha>_miniatura_de_videos.ts` y `.json` (generada)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Create: `apps/cms/tests/unitarios/panel/miniaturas.test.ts`,
  `apps/cms/tests/integracion/miniaturas-de-videos.test.ts`
- Modify: `apps/cms/tests/unitarios/panel/miniaturas-de-archivos.test.ts` (hoy fija que los videos no
  llevan miniatura: pasa a fijar que la llevan)

**Interfaces:**
- Produces, en `panel/miniaturas.ts`:
  ```ts
  export const ANCHO_DE_LA_MINIATURA = 320;
  export const LARGO_MAXIMO_DE_LA_MINIATURA = 60000;
  export const PREFIJO_DE_LA_MINIATURA = "data:image/jpeg;base64,";
  export function esMiniaturaValida(valor: unknown): boolean; // null o vacío valen (sin miniatura); si no, el prefijo, solo caracteres de base64 después, y hasta el largo máximo
  export function medidaDeLaMiniatura(ancho: number, alto: number): { ancho: number; alto: number }; // a ANCHO_DE_LA_MINIATURA de ancho, sin agrandar, con la proporción del video
  ```
- `miniatura`: campo de texto opcional de `videos`, `validate` con `esMiniaturaValida` y el mensaje
  de la tabla, `admin.components.Field` con `MiniaturaDelVideo` y `admin.components.Cell` con
  `CeldaDeMiniatura`. Se lee con el acceso del video (es del mismo cliente).
- `MiniaturaDelVideo`: al elegir el archivo (la ficha del video y cada archivo de la subida en lote),
  lo carga en un `<video muted playsInline>` desde la URL local del archivo, va a 0,1 s, dibuja ese
  cuadro en un `canvas` de `medidaDeLaMiniatura` y guarda `canvas.toDataURL("image/jpeg", 0.7)`; si
  el resultado no es válido, prueba con calidad 0,5 y, si tampoco, no guarda nada. En la ficha de un
  video ya subido sin miniatura, la toma del archivo servido (mismo origen) y la deja lista para
  guardar. Muestra la miniatura que va a guardar.
- La biblioteca (`archivosDelEspacio`) da `miniatura` en cada video; la grilla la dibuja en lugar de
  la ficha neutra, que queda para un video sin miniatura.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** cómo un campo propio lee el
archivo elegido en el formulario de un upload y en cada archivo de la subida en lote (el estado del
formulario del archivo), y que `admin.components.Cell` de un campo se usa en la lista del cajón de
«elegir existente».

- [x] **Step 1: Tests, en rojo.**
  - Unitarios (`miniaturas.test.ts`): `un JPEG en base64 vale`, `vacío vale`, `un SVG no vale`
    (`data:image/svg+xml`), `una dirección http no vale`, `uno de más de 60000 caracteres no
    vale`, `un carácter fuera de base64 no vale`; `la medida baja a 320 de ancho con su
    proporción` y `un video más chico no se agranda`.
  - Integración (`miniaturas-de-videos.test.ts`): `un video guarda su miniatura`, `una miniatura
    inválida se rechaza y el video no cambia` (con el mensaje de la tabla), `la biblioteca da la
    miniatura de cada video`, `quien no ve los videos de ese cliente no ve su miniatura`, `la
    migración sube, baja y vuelve a subir`.
  - `miniaturas-de-archivos.test.ts`: `el listado de videos muestra la miniatura en la primera
    columna`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración con `payload migrate:create miniatura_de_videos` contra una
  base `axs_verif_*`, con los arreglos de las restricciones globales; regenerar tipos y mapa de
  importaciones.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: En el navegador**, con el CMS en 3101, en Chromium y, si se puede, en Safari: subir
  un MP4 desde Fotos y videos, ver la miniatura en la grilla, en la lista de elegir un video desde
  los reels y en la ficha; abrir un video subido antes y guardar su miniatura. Capturas en
  `.superpowers/sdd/capturas/aprobar-tarea-18b/`. Si Safari no se pudo probar, se anota (como en el
  cierre de la parte 1).
- [x] **Step 6: Validar rompiendo:** aceptar cualquier `data:`, el tope de largo, la columna que no
  va primero.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): miniatura de cada video, tomada por el navegador`

---

### Task 19: Quitar lo viejo

**Juicio:** integración, de riesgo alto (riesgo 2 del diseño).

Paso 4 de la mudanza: se van el global, su endpoint, `SitioSabrinaSchema`, `obtenerSitioSabrina`,
el fixture viejo, el adaptador, la copia y `clientas.theme`.

**Files:**
- Delete: `apps/cms/src/globals/SitioSabrina.ts`, `apps/cms/src/globals/contratoDelGlobal.ts`,
  `apps/cms/src/app/api/sitios/sabrina/route.ts`, `apps/cms/src/secciones/contrato/adaptadorViejo.ts`,
  `apps/cms/src/scripts/copiarSitioDeSabrina.ts`, `apps/cms/src/scripts/copiar.ts`,
  `packages/cms-client/src/fixtures/sabrina.ts`, `apps/cms/tests/integracion/endpoint-sitio.test.ts`
- Modify: `apps/cms/payload.config.ts` (`globals` queda solo con `Parametros`, el global de la parte 1
  del panel), `apps/cms/src/collections/Clientas.ts` (sin
  `theme`), `apps/cms/src/collections/archivosDeClienta.ts` (la guardia deja de mirar el global),
  `apps/cms/src/seed/sabrina.ts` (carga con `cargarContenidoDeSabrina`), `apps/cms/package.json` (sin
  `sitios:copiar`), `apps/cms/tests/soporte/http.ts`
- Modify: `packages/cms-client/src/esquemas.ts`, `tipos.ts`, `cliente.ts`, `index.ts`,
  `fixtures/index.ts`, `package.json`
- Modify: `apps/cms/src/permisos/acceso.ts` (sin `reglaDeGlobal`: hoy solo la usa `SitioSabrina.ts`;
  `Parametros` no; se van también sus tests de `persona.test.ts`)
- Modify: `apps/cms/src/panel/sitio.ts` (se van `globalDelSitio` y `etiquetaDeSeccion`, sin uso desde
  la tarea 11b) y `apps/cms/src/collections/archivosDeClienta.ts` (se va `seccionesQueUsan` si ya
  nadie la usa, con `tests/unitarios/panel/donde-se-usa.test.ts`)
- Create: `apps/cms/src/migrations/<fecha>_quitar_sitio_sabrina.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`, `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`,
  `carga-inicial.test.ts`, y todo test que lea o escriba `sitio-sabrina`. Hoy son (2026-12-17):
  `aislamiento.test.ts` (el bloque del global), `archivos-por-clienta.test.ts`, `biblioteca.test.ts`,
  `clave-obligatoria.test.ts` (línea 149: con la marca, el global da 403; pasa a `sitios`),
  `etiquetas-del-panel.test.ts` (las etiquetas de las secciones del global),
  `medios.test.ts`, `videos.test.ts`, `sitio-del-panel.test.ts`, `permisos-por-clave.test.ts`, y
  `tests/unitarios/panel/etiquetas-de-arrays.test.ts` (sale `SitioSabrina` de su lista)

**Interfaces:**
- Produces, en `fabricas.ts`: `cargarGlobalConElEsquemaAnterior(datos: { nombre: string }): Promise<void>`
  (SQL crudo: una fila del global con `config_nombre`; el único lugar de los tests que escribe las
  tablas viejas).
- Produces: la migración generada suelta las tablas del global y la columna `theme`; antes, a mano,
  si el global tiene contenido (`config_nombre` no nulo) y la clienta `sabrina` no tiene fila en
  `sitios`, `RAISE EXCEPTION` con
  `El contenido del sitio de Sabrina no se copió a la colección de sitios. Correr sitios:copiar con el código anterior antes de esta migración.`
  `down()` rearma las tablas vacías (el contenido no vuelve: lo dice la cabecera).
- Produces: en `cms-client` quedan los esquemas de elementos de DP3 y `ErrorCms`; se van
  `ConfigSitioSchema`, `SeccionHeroSchema` y los demás `Seccion*Schema`, `PilarSchema`,
  `ReelSchema`, `SitioSabrinaSchema`, sus tipos y `obtenerSitioSabrina`.

**Tests existentes que cambian, y por qué:** `endpoint-sitio.test.ts` se borra (su endpoint ya no
existe; lo cubre `endpoint-contenido.test.ts`, que suma `no filtra detalles internos` si le
faltaba). `carga-inicial.test.ts` compara el sitio en lugar del global. Los tests de la guardia que
usaban el global usan un sitio. Quien implementa nombra en su informe cada test tocado y por qué.

- [x] **Step 1: El test que reemplaza al de D23, en rojo** (`mudanza-de-contenido.test.ts`, que
  pierde lo de la copia y el adaptador): baja la migración nueva, carga el global por SQL,
  `la migración que quita el global se niega si Sabrina no tiene sitio` (lanza con el mensaje de
  arriba y las tablas siguen), `pasa si Sabrina ya tiene sitio`, `pasa en una base sin contenido en
  el global` (una instalación nueva).
- [x] **Step 2: Correrlo y verlo fallar.**
- [x] **Step 3: Implementar.** Generar la migración con `payload migrate:create
  quitar_sitio_sabrina` contra una base `axs_verif_*` y escribir la negativa a mano; regenerar los
  tipos y seguir `pnpm typecheck` hasta que no quede referencia.
- [x] **Step 4: Suite completa.**
- [x] **Step 5: Comprobaciones** (comillas simples para que zsh no expanda):
  - `grep -rnE 'sitio-sabrina|sitio_sabrina|SitioSabrina|obtenerSitioSabrina' apps packages sites --include='*.ts' --include='*.tsx'`:
    solo en `apps/cms/src/migrations/` y en `cargarGlobalConElEsquemaAnterior`.
  - `grep -rn 'theme' apps/cms/src/collections`: sin resultados.
  - `grep -rn 'reglaDeGlobal' apps/cms/src apps/cms/tests`: sin resultados, o la razón de que siga.
- [x] **Step 6: Comparar capturas** (`tarea-19/`): con la carga inicial nueva, cero diferencias.
- [x] **Step 7: Validar rompiendo:** la negativa de la migración (sin ella, falla su test), la
  guardia mirando todavía el global.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor: quitar el global de Sabrina, su endpoint y el contrato viejo`

---

### Task 20: ADR, overview y las reglas anti-IA separadas

**Juicio:** mecánico.

**Files:**
- Create: `docs/arquitectura/decisions/005-sitios-con-secciones-en-bloques.md`
- Modify: `docs/arquitectura/decisions/002-colecciones-tipadas-vs-modelo-generico.md` (estado:
  reemplazado por el ADR-005), `docs/arquitectura/overview.md`, `docs/anti-ia-principios.md`,
  `sites/influencers/sabrina/PRODUCT.md`

> **Nota de la tarea 19 (D102):** el global `sitio-sabrina`, la ruta `/api/sitios/sabrina`, `SitioSabrinaSchema` y
> `obtenerSitioSabrina` ya no existen en el código. Todavía los nombran el ADR-001 (entero: la ruta vieja), el ADR-002
> (el global) y `overview.md` (el árbol de carpetas, el flujo del pedido, la tabla de colecciones, el contrato y el
> roadmap). `stack.md`, `config/modulos-transversales.yaml` y `docs/esquema.sql` (la columna `theme`) ya se pusieron
> al día en la tarea 19.

- [ ] **Step 1: El ADR-005**, con la forma del 001 y el 002: colección `sitios` con bloques
  tipados guardados en tablas y no el modelo genérico de `docs/esquema.sql`; catálogo y moldes en
  código; los sitios genéricos son una sola aplicación que resuelve el sitio por el host (proyecto
  4); los a medida, una aplicación cada uno que importa `packages/secciones`; cómo se suma y se
  edita una sección exclusiva de un sitio a medida (DP30); la vista en vivo sin el paquete de
  Payload (DP26); los enfoques considerados de la sección 19 del diseño; y qué tiene que poner un
  sitio que use `packages/secciones` (las dos variables de fuente, los tres radios, la hoja de
  `@phosphor-icons/web` de cada peso, React 19, el margen de los saltos de ancla), con el camino de
  `packages/secciones/README.md` y el test que lo vigila (D86).
- [ ] **Step 2: Las reglas anti-IA separadas** (modelo de negocio, sección 10; D39):
  `docs/anti-ia-principios.md` queda con las reglas que valen para todos los sitios y dice cuáles
  hace cumplir el panel (un acento por paleta, familias seguidas, íconos de la lista, largos,
  movimiento); la calibración de Sabrina (diales, paleta rosa y marrón, Cormorant Garamond y
  Mulish) pasa a `PRODUCT.md` de su sitio. La regla de layout se escribe como "no más de dos
  secciones visibles seguidas de la misma familia" (diseño, sección 21). Sin em-dash.
- [ ] **Step 3: `overview.md` al día:** la colección `sitios`, `packages/secciones`, el contrato y
  los endpoints nuevos (contenido y vista previa), el permiso `sitio.publicar` (27 claves), el
  editor del sitio en pestañas con la vista al costado (la parte 2 del panel), la miniatura de los
  videos, el proyecto 3 y la parte 2 del panel cerrados en el roadmap. En
  `docs/auditoria/cambios/2026-12-feat-panel-espacios/README.md` no se reescribe nada: la parte 2
  queda cerrada en el cierre de este cambio, que lo dice.
- [ ] **Step 4: Commit.** `docs: ADR-005, overview y reglas anti-IA para todos los sitios`

---

### Task 21: Verificación de punta a punta

**Juicio:** integración.

**Files:** ninguno del repo, salvo arreglos que la verificación destape (cada uno con su test y su
commit).

- [x] **Step 1: Los pasos del desarrollador, camino `push`, sobre una copia** (diseño, sección 14).
  Copiar `axs_cms` a `axs_verif_secciones_push` sin pasarla a migraciones. Con el código del SHA que
  anotó la tarea 12 (un `git worktree` fuera del repo), los pasos 1 a 5: respaldo, `push` crea las
  tablas, `sitios:copiar`, el dominio, mirar el endpoint y el sitio. Si hay perfiles con
  `sitio.editar` sin `sitio.publicar`, sumárselo desde el panel y anotarlo como paso para el
  desarrollador (DP18). Después, con el código final, el paso 6: `push` pregunta antes de borrar las
  tablas del global; aceptar, y comprobar que el endpoint y el sitio siguen iguales.
- [x] **Step 2: El camino de las migraciones, sobre otra copia.** Copiar `axs_cms` a
  `axs_verif_secciones_migraciones`, pasarla a historial de migraciones con la receta del cierre de
  `2026-11-chore-actualizar-dependencias`, y aplicar las migraciones de este cambio hasta antes de
  quitar el global: `migrate` de la que quita se niega. Correr `sitios:copiar` con el código del SHA
  de la tarea 12, y `migrate` pasa. Revertir y volver a aplicar la última: la negativa vuelve a
  funcionar.
- [x] **Step 3: La tanda de capturas** (diseño, sección 13), en la base de capturas, a 1440 y 390:
  lo publicado de Sabrina contra la referencia (cero diferencias); cada sección de catálogo con
  cada paleta del molde; las dos variantes de preguntas; `sin-animacion`; la bandera; y cada campo
  lleno hasta su largo máximo (DP22): si algo se rompe, se baja el máximo con su test. Guardar en
  `.superpowers/sdd/capturas/tarea-21/` y listar.
- [x] **Step 4: El panel en el navegador**, con el CMS contra la copia del paso 1, a 1280 y a 390:
  como una persona de Sabrina con un perfil sin `sitio.publicar`, abrir «Mi sitio» desde el menú y
  desde un atajo del resumen, recorrer las pestañas, escribir y ver el cambio al costado sin
  guardar, elegir una paleta y un ícono viéndolos, sumar un enlace al pie, elegir un video viendo su
  miniatura, guardar un borrador, ver la vista previa en una pestaña con sus avisos, no poder
  publicar; con `sitio.publicar`, publicar y volver a una versión anterior; como Dueño de Axs,
  despublicar y volver a publicar, y editar el sitio desde otro espacio (con el aviso). La cuenta
  rechaza una contraseña de 9 caracteres. Capturas y consola sin errores.
  Hecho con una salvedad (D106): la consola tiene el error de hidratación de React #418, que ya estaba en el
  punto de partida (`4fc7b4e`) con el mismo recorrido; el 404 de `favicon.ico` y los 500 de las fotos son del entorno.
- [x] **Step 5: Romper las reglas a propósito sobre una copia del código** (un `git worktree`
  temporal fuera del repo), una por una: cada regla de las tareas 0 y 4 a 19 (con la 11b, 16b y
  18b). La suite nota cada una.
  Anotar la tabla de reglas rotas y tests que fallaron.
  Hecho con 1 excepción (D106): 17c.4 (`espacio.tipo === "axs"` del aviso del espacio) no la nota Vitest; la
  nota `pnpm typecheck` (job `verificacion`), porque es la misma comprobación vista por el tipo `Espacio`.
- [x] **Step 6: Desmontar** las bases `axs_verif_*`, los worktrees y lo levantado, y comprobar que
  el entorno quedó como estaba.

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia (D22
  de `2026-11-test-cms-suite`): dos revisores sobre mitades disjuntas y 139 roturas en la tarea 21.
- [x] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda (D107 a D112; 6 de 6 resueltos).
- [ ] Fabricio recorre el sitio animado a 1440 y 390 (diseño, sección 13) y aprueba las capturas
  de las tareas 16, 16b, 17, 17b, 17c, 18 y 18b antes de fusionar, junto con las propuestas DP27
  (miniaturas) y DP28 (pestañas) si no las respondió antes.
- [x] `decisiones.md` con las decisiones del plan que se usaron (DP1 a DP30) y lo que la ejecución
  haya cambiado (D113 resume dónde se resolvió cada una).
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, lo que no
  se pudo construir como estaba escrito, y los pasos para el entorno local probados en la tarea 21:
  respaldo de `axs_cms`; con el código del SHA de la tarea 12, dejar que `push` cree las tablas,
  correr `sitios:copiar`, cargar el dominio de Sabrina si está vacío, sumar `sitio.publicar` a todo
  perfil que tenga `sitio.editar` y no lo tenga, mirar el endpoint y el sitio; con el código final,
  aceptar en `push` el borrado de las tablas del global solo después de mirar.
