# Tareas: Perfiles y permisos

**Cambio:** `2026-12-feat-perfiles-y-permisos`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, y `CLAUDE.md`.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development o
> superpowers:executing-plans, tarea por tarea.

**Objetivo:** los dos roles fijos del CMS (`super_admin`, `tenant_editor`) se reemplazan por un
motor de permisos: catálogo en el código, perfiles en la base, alcance por clientas en cada
persona, y una sola puerta por la que pasa toda comprobación.

**Arquitectura:** un motor puro en `apps/cms/src/permisos/` (catálogo y decisiones, sin Payload),
una fábrica de reglas de acceso (`permisos/acceso.ts`) que combina `puede` con el filtro por
clientas, y la persona resuelta una vez por petición. Se hace en tres movimientos: expandir
(modelo nuevo junto al viejo, con su migración de datos), cambiar cada comprobación al motor y
contraer (se van `rol` y `clienta`). La suite queda en verde después de cada tarea.

**Stack:** Payload 3.93.0 sobre PostgreSQL, Next 16, Node 26, Vitest contra un Postgres real.

**Diseño:** `diseño.md` de esta carpeta (la especificación) y `decisiones.md`.

## Restricciones globales

- pnpm, nunca npm. **No se suma ninguna dependencia.**
- TypeScript estricto. Identificadores en español sin tildes ni ñ: `camelCase` para variables y
  funciones, `PascalCase` para tipos y clases, `UPPER_SNAKE_CASE` para constantes. Campos de
  Payload en camelCase.
- CERO em-dash en todo texto visible: mensajes de error, etiquetas, descripciones del catálogo.
  Los mensajes de error van en español.
- **Ninguna regla de acceso pregunta por un rol ni por el nombre de un perfil.** Las únicas
  referencias a perfiles concretos son las de los dueños (quién reparte reservados, regla 3; que
  no queden sin nadie, regla 4; el primer usuario, regla 11; y `permisos:adoptar`, DP18), siempre
  por `CLAVE_DUENO_AXS` y `CLAVE_DUENA_CLIENTA`.
- **Permisos normales y reservados (DP16).** Cada permiso del catálogo lleva `reservado` en el
  código. Los normales los pone en un perfil y los asigna cualquiera que pueda gestionar perfiles o
  asignarlos, aunque no los tenga. Los reservados los reparte solo un dueño (`puedeRepartir`). Ya
  no existe la regla "nadie otorga lo que no tiene" para permisos; sigue para alcance y clientas.
- **Toda decisión de acceso pasa por `permisos/acceso.ts`** (colecciones, campos, global,
  `admin.hidden`) o, en los hooks, por `resolverPersona`/`personaDe` más las funciones del motor.
  Ningún archivo compara `req.user.rol` ni un id fijo.
- **El motor no importa Payload:** `permisos/tipos.ts`, `catalogo.ts`, `motor.ts`,
  `perfilesDuenos.ts` y `permisos/modulos/` no importan nada de `payload` ni de `@payloadcms/*`.
- **Los hooks de las reglas que comparan el antes y el después corren para todos**, también con
  `overrideAccess: true`. El único exento es `ACTOR_DE_SISTEMA`, reconocido **por referencia**,
  nunca por id ni por forma. El alta del primer usuario (DP11) también se reconoce por referencia:
  un `WeakSet` de peticiones privado de `reglasDePersonas.ts`, nunca por `req.context`.
- En los tests, los nombres de perfil (y los de rol mientras existan), y todo valor esperado que
  nombre un perfil o un rol viejo, aparecen solo en `apps/cms/tests/soporte/fabricas.ts`, igual que
  quien lee o escribe el esquema anterior. En `src`, solo en las migraciones y en
  `src/scripts/adoptarPermisos.ts` (DP18).
- Toda vista propia del panel que se sume después comprueba su permiso ella misma (Payload no lo
  hace). Este cambio no suma vistas propias.
- Test primero en todo. Cada test nuevo se ve fallar antes del código. Cada regla se valida
  además rompiéndola a mano, viendo fallar al menos un test que la nombra y restaurando: una regla
  por ciclo. Los tests que editan o borran crean sus propios datos. **Una barrera, un test:**
  donde una regla tiene dos barreras (una regla de acceso y un hook, un hook y `filterOptions`), hay
  un test que aísla cada una (por su mensaje, o llamando la función directo), de modo que romper
  cualquiera de las dos pone un test en rojo.
- La suite se corre con `pnpm test` desde la raíz, con el Postgres local levantado. La salida de
  Vitest se filtra con `grep -a`. Un archivo suelto:
  `pnpm --filter @axs/cms exec vitest run tests/<ruta>`.
- No se lee ningún archivo `.env`. Las variables que haga falta pasar van en la línea de comando.
- No se escribe en las bases `axs_cms` ni `axs_cms_baseline`, ni en `apps/cms/media`. **La base
  del desarrollador no se migra nunca** (la maneja `push`) ni se pasa a migraciones, y en este
  cambio no se le corre `permisos:adoptar`: eso lo hace el desarrollador con los pasos del cierre,
  y la tarea 10 lo prueba sobre una copia `axs_verif_*`. No se tocan los contenedores
  `cms-postgres-1` (solo se usa), `axs-local-cms-1` ni `axs-local-sabrina-1`.
- Toda base de verificación se llama `axs_verif_*` y se borra al terminar.
- Las migraciones de esquema se generan con `payload migrate:create <nombre>` contra una base
  `axs_verif_*` propia. Arreglos a mano conocidos: la importación de tipos pasa a `import type`;
  en una migración que crea una colección, `down()` suelta primero las columnas y restricciones
  que apuntan a la tabla y después la tabla (el CLI lo genera al revés y falla con "does not
  exist"). Cada migración se registra en `apps/cms/src/migrations/index.ts`, su cabecera dice qué
  se arregló a mano, y se regenera `apps/cms/src/payload-types.ts` con `payload generate:types`.
  Se prueba aplicando, revirtiendo y volviendo a aplicar.
- Parámetro de este cambio: `maximoDePersonas` en cada clienta, valor inicial 1, lo edita Axs.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos
  `odd/`.

## Foco de revisión

Entradas que el diseño implica y que más daño harían si fallan:

1. **Una escalada por una llamada interna que saltea el acceso.** Con la API local,
   `overrideAccess: true` y una persona sin permisos como `user`, nadie cambia perfiles, alcance,
   clientas, correo ni clave de otra persona: se rechaza con `Forbidden`. Y el flujo interno que sí
   escribe sin persona (pedir recuperar la clave) sigue funcionando. Tareas 5, 6 y 7.
2. **Una persona sin perfiles, o con perfiles y sin clientas** (por ejemplo, después de borrar su
   clienta). Inicia sesión y no puede nada más: ni listar, ni leerse ni editarse por la colección.
   Tareas 3 y 5.
3. **Un perfil con una clave que el código ya no tiene, o con un permiso de un nivel que no le
   corresponde.** La clave se ignora al comprobar, nada falla y no da nada. Tareas 1 y 3.
4. **Una petición con los perfiles como ids sueltos** (la API local con `depth: 0`; GraphQL caería
   en el mismo caso). Decide exactamente lo mismo que con los perfiles poblados, con una sola
   consulta por petición. Tarea 3.
5. **Perder al último dueño.** No se borra a la última persona con el perfil dueño de Axs, ni se
   le quita el perfil, ni se le baja el alcance; lo mismo con la última dueña de una clienta (su
   perfil o esa clienta), también con la API local sin reglas y en un borrado o una edición
   masiva. Tareas 5 y 7.
6. **Un permiso reservado que llega por un camino que no es el de un dueño:** crear o editar un
   perfil, asignar un perfil al crear o al editar una persona, por HTTP y con la API local con
   `overrideAccess: true` y esa persona como `user`. Y las dos trabas: nadie se cambia sus propios
   perfiles, alcance, clientas ni tipo, y nadie edita ni borra un perfil que tiene. Tareas 1, 5, 6
   y 7.

## Decisiones del plan

Lo que el diseño dejó abierto y el plan resolvió con la opción más chica. Se anotan en
`decisiones.md` al ejecutar la tarea que las usa.

- **DP1.** `personas.asignarPerfiles` requiere `personas.editar` y `perfiles.ver`. El registro de
  permisos además falla al cargar si un permiso de nivel `clienta` requiere uno de `plataforma`.
- **DP2.** Las claves internas de los perfiles protegidos son `duenoAxs` y `duenaClienta`.
- **DP3.** `permisos` del perfil es un `select` con `hasMany` (el panel elige del catálogo). En
  Postgres eso es un tipo enumerado: una clave que se quita del código no puede quedar guardada,
  así que la migración que la quite borra antes sus filas. El motor igual ignora claves
  desconocidas (llegan, por ejemplo, en un usuario armado a mano para la API local). Ver "Lo que no
  se puede construir como está escrito" en el `README.md` al cerrar.
- **DP4.** Una persona está **activa** si tiene al menos un perfil y al menos una clienta (o
  alcance `todas`). Una persona inactiva no puede nada, ni leerse a sí misma por la colección.
  `/api/usuarios/me` de Payload lee con las reglas de acceso activas, así que tampoco le responde
  200 con sus datos: la tarea 5 fija lo que responde de verdad Payload 3.93.0 y comprueba que no
  lleva datos de la persona. Una regla con la lista de clientas vacía devuelve `false`, nunca
  `{ in: [] }`.
- **DP5.** Sin `personas.ver`/`personas.editar`, una persona activa se ve y se edita solo a sí
  misma (regla 8). Una persona de tipo `clienta` ve solo personas y perfiles de tipo `clienta`, y
  no crea ni administra a nadie de tipo `axs` (regla 7 aplicada también al alta).
- **DP6.** Tres clases de error: `PermisoDenegado` (403, hereda de `Forbidden`) cuando quien opera
  no puede; `ValidationError` de Payload (400, con `path`) cuando el dato no puede quedar así;
  `ReglaIncumplida` (400, `APIError` público) al borrar al último dueño.
- **DP7.** El `tipo` de una persona y el de un perfil no cambian después del alta.
- **DP8.** Archivos: la entrega (`/api/<coleccion>/file/<archivo>`) es pública aun con sesión
  (`isReadingStaticFile`). La clienta de un archivo la elige o la cambia solo quien tiene más de
  una clienta o alcance `todas`, y siempre dentro de su alcance.
- **DP9.** `ACTOR_DE_SISTEMA` conserva `id: 0` y lleva `collection: "usuarios"`: sin `collection`,
  `createLocalReq` de Payload copia el objeto y la comparación por referencia deja de servir.
- **DP10.** El resolvedor usa los perfiles poblados si llegan completos (`tipo` y `permisos`); si
  no, los carga en una consulta. Caché por petición en un `WeakMap`. No hay ruta GraphQL en el CMS
  (`apps/cms/src/app/(payload)/api/` solo tiene `[...slug]`): el caso de ids se prueba con la API
  local.
- **DP11.** En `usuarios`, un cambio sin persona (sin `user` y sin actor de sistema) se rechaza,
  toque lo que toque. La única excepción es el pedido de recuperar la clave, reconocido por
  referencia, que solo escribe el token de recuperación y su vencimiento (enmendada tras la revisión
  de la tarea 5; ver `decisiones.md`). El alta sin persona en una base vacía nace dueño de Axs aunque pida otra
  cosa, y queda exenta de las reglas 3 y 10. Esa alta se reconoce **por referencia**: el código
  que comprobó que `usuarios` está vacía suma el `req` a `ALTAS_DEL_PRIMER_USUARIO`, un
  `WeakSet<PayloadRequest>` privado de `reglasDePersonas.ts` que no se exporta y que solo se
  consulta en `create`; nunca por `req.context` ni por la forma del dato. Si el perfil de
  `CLAVE_DUENO_AXS` no existe (una base armada por `push`), la persona nace `axs` con alcance
  `todas` y **sin perfiles**: no se da nada implícito, y se arregla con `permisos:adoptar` (DP18).
- **DP12.** La migración de datos es aparte de la de esquema, en SQL a mano. El `down()` de la
  contracción rearma `rol` y `clienta` desde el modelo nuevo (dueño de Axs pasa a `super_admin`;
  la primera clienta asignada pasa a `clienta`), para que volver atrás no deje a nadie afuera.
- **DP13.** El registro de cambios guarda `accion` (`perfilCreado`, `perfilEditado`,
  `perfilBorrado`, `perfilesDePersona`, `alcanceDePersona`), `autor`, `porSistema`, `perfil`,
  `persona`, `antes` y `despues`; el cuándo es `createdAt`. Guarda además, como texto, el correo
  del autor (`correoDelAutor`), el de la persona (`correoDeLaPersona`) y el nombre del perfil
  (`nombreDelPerfil`), porque las relaciones quedan vacías cuando se borra el documento.
- **DP14.** Tests por permiso: "sin el permiso" es un perfil con todas las claves del tipo salvo
  esa y las que la requieren; "con el permiso" es un perfil con solo esa clave.
- **DP15.** Una clienta con dos usuarias queda con dos dueñas (lo aprobado en D5), y cada una puede
  editar y borrar a la otra. El diseño dice a la vez que nadie termina pudiendo más que antes. El
  plan sigue D5, lo fija con un test (tarea 7) y lo deja para que decida Fabricio.
- **DP16.** Permisos reservados (D8, D9). `Permiso` lleva `reservado: boolean` en el código, no en
  la base. La `etiqueta` de un reservado termina en ` (reservado)`, y así lo ve el panel en la
  lista de permisos del perfil. Quién es dueño, por clave: `esDuenoDeAxs` (tipo `axs`, alcance
  `todas` y un perfil de tipo `axs` con `CLAVE_DUENO_AXS`) y `esDuenaDeClienta` (tipo `clienta` y
  un perfil de tipo `clienta` con `CLAVE_DUENA_CLIENTA`). Un perfil "tiene reservados" si es un
  perfil dueño (cuentan siempre, aunque el catálogo cambie) o si alguna clave que aporta es
  reservada. `puedeRepartir(actor, perfil, clientasDeLaPersona)`: un perfil sin reservados lo
  reparte cualquiera; uno con reservados, el dueño de Axs, o una dueña si el perfil es de tipo
  `clienta` y la persona tiene al menos una clienta y todas entre las de ella (decisión delegada,
  a revisar por Fabricio). Crear, editar o borrar un perfil con reservados, antes o después del
  cambio, solo lo hace el dueño de Axs.
- **DP17.** La regla 7 se parte en dos funciones del motor. `cubrePersona(actor, objetivo)`: el
  tipo (alguien de clienta no toca a alguien de Axs) y que las clientas del objetivo estén en el
  alcance propio. `puedeAdministrar`: `cubrePersona` y además que los permisos del objetivo estén
  entre los propios. El alta (desde la tarea 7) y un cambio que solo toca `perfiles`, `alcance` o
  `clientas` de otra persona usan `cubrePersona`; cambiar el correo o la clave de otra, borrarla y
  desbloquearla usan `puedeAdministrar`. Las dos trabas, para todos salvo el actor de sistema:
  nadie cambia sus propios `tipo`, `perfiles`, `alcance` ni `clientas` (tarea 5), y nadie edita ni
  borra un perfil que tiene (tarea 6).
- **DP18.** `permisos:adoptar --dueno <correo>` (tarea 9): comando de servidor que se corre con
  `payload run`, opera como `ACTOR_DE_SISTEMA` y no tiene ruta HTTP. Asegura los perfiles
  iniciales (los dos protegidos siempre; Editora solo si no hay ningún perfil sin proteger), le da
  a la persona de ese correo "Dueño de Axs" con tipo `axs` y alcance `todas`, e informa a las
  personas que quedan sin perfiles. Es cómo la base del desarrollador (la maneja `push`, que nunca
  corre la migración de datos) recupera a su dueño después de la contracción, y la herramienta
  para cuando alguien se queda afuera. Sin los perfiles dueños las reglas no dan nada.

## Catálogo inicial (el de `diseño.md`, sección 3)

| Clave | Nivel | Requiere | Reservado |
|---|---|---|---|
| `clientas.ver` | clienta | | no |
| `clientas.crear`, `clientas.editar` | plataforma | `clientas.ver` | no |
| `clientas.borrar` | plataforma | `clientas.ver` | **sí** |
| `personas.ver` | clienta | | no |
| `personas.crear`, `personas.editar` | clienta | `personas.ver`, `clientas.ver` | no |
| `personas.borrar` | clienta | `personas.ver` | no |
| `personas.asignarPerfiles` | clienta | `personas.editar`, `perfiles.ver` (DP1) | **sí** |
| `perfiles.ver` | clienta | | no |
| `perfiles.crear`, `perfiles.editar`, `perfiles.borrar` | plataforma | `perfiles.ver` | **sí** |
| `fotos.ver` | clienta | | no |
| `fotos.subir`, `fotos.editar` | clienta | `fotos.ver`, `clientas.ver` | no |
| `fotos.borrar` | clienta | `fotos.ver` | no |
| `videos.ver` | clienta | | no |
| `videos.subir`, `videos.editar` | clienta | `videos.ver`, `clientas.ver` | no |
| `videos.borrar` | clienta | `videos.ver` | no |
| `sitio.ver` | clienta | | no |
| `sitio.editar` | clienta | `sitio.ver`, `fotos.ver`, `videos.ver` | no |
| `registro.ver` | plataforma | | no |

24 claves: 17 de nivel clienta y 7 de plataforma. 5 reservadas: `clientas.borrar`,
`perfiles.crear`, `perfiles.editar`, `perfiles.borrar` (plataforma) y `personas.asignarPerfiles`
(clienta). Lo de plata entra como reservado con el proyecto de cobros.

**Perfiles iniciales:**

| `nombre` | `tipo` | `permisos` guardados | `protegido` | `clave` |
|---|---|---|---|---|
| Dueño de Axs | `axs` | ninguno (tiene los 24) | sí | `duenoAxs` |
| Dueña | `clienta` | ninguno (tiene los 17 de nivel clienta) | sí | `duenaClienta` |
| Editora | `clienta` | `clientas.ver`, `fotos.borrar`, `fotos.editar`, `fotos.subir`, `fotos.ver`, `sitio.editar`, `sitio.ver`, `videos.borrar`, `videos.editar`, `videos.subir`, `videos.ver` | no | ninguna |

---

### Task 1: El motor puro: catálogo y decisiones

**Files:**
- Create: `apps/cms/src/permisos/tipos.ts`, `catalogo.ts`, `perfilesDuenos.ts`, `motor.ts`
- Create: `apps/cms/src/permisos/modulos/clientas.ts`, `personas.ts`, `perfiles.ts`, `fotos.ts`,
  `videos.ts`, `sitio.ts`, `registro.ts`
- Test: `apps/cms/tests/unitarios/permisos/catalogo.test.ts`, `motor.test.ts`

**Interfaces:**
- Produces, en `tipos.ts`:
  ```ts
  export type TipoDePersona = "axs" | "clienta";
  export type Alcance = "todas" | "asignadas";
  export type Nivel = "clienta" | "plataforma";
  export interface Permiso { clave: string; etiqueta: string; descripcion: string; nivel: Nivel; requiere: readonly string[]; reservado: boolean }
  export interface PerfilDePersona { id: number | null; tipo: TipoDePersona; clave: string | null; permisos: readonly string[] } // id null: perfil armado en código (actor de sistema, tests del motor)
  export interface Persona { id: number; tipo: TipoDePersona; alcance: Alcance; clientas: readonly number[]; perfiles: readonly PerfilDePersona[] }
  export type FiltroDeClientas = { todas: true } | { todas: false; ids: readonly number[] };
  ```
- Produces: cada módulo exporta su lista `as const satisfies readonly Permiso[]`:
  `PERMISOS_CLIENTAS`, `PERMISOS_PERSONAS`, `PERMISOS_PERFILES`, `PERMISOS_FOTOS`,
  `PERMISOS_VIDEOS`, `PERMISOS_SITIO`, `PERMISOS_REGISTRO`.
- Produces, en `catalogo.ts`:
  ```ts
  export type ClavePermiso = (typeof PERMISOS_CLIENTAS)[number]["clave"] | /* ... un término por módulo */;
  export interface Catalogo { readonly permisos: ReadonlyMap<string, Permiso>; claves(): string[]; delNivel(nivel: Nivel): string[]; reservados(): string[] }
  export function armarCatalogo(modulos: ReadonlyArray<ReadonlyArray<Permiso>>): Catalogo; // lanza Error
  export const CATALOGO: Catalogo;
  ```
- Produces, en `perfilesDuenos.ts`: `CLAVE_DUENO_AXS = "duenoAxs"`, `CLAVE_DUENA_CLIENTA =
  "duenaClienta"` y `TIPO_DEL_DUENO: Readonly<Record<string, TipoDePersona>>` (`duenoAxs` → `axs`,
  `duenaClienta` → `clienta`).
- Produces, en `motor.ts` (el parámetro `catalogo` es opcional y por defecto `CATALOGO`):
  ```ts
  export function permisosEfectivos(persona: Persona, catalogo?: Catalogo): ReadonlySet<ClavePermiso>;
  export function puede(persona: Persona | null, permiso: ClavePermiso, catalogo?: Catalogo): boolean;
  export function filtroDeClientas(persona: Persona): FiltroDeClientas;
  export function estaActiva(persona: Persona): boolean;
  export function completarPermisos(claves: readonly string[], catalogo?: Catalogo): ClavePermiso[]; // ordenadas
  export function permisosQueSobran(actor: Persona, claves: Iterable<string>): ClavePermiso[];   // ordenadas; solo la usa puedeAdministrar
  export function cubreClientas(actor: Persona, alcance: Alcance, clientas: readonly number[]): boolean;
  export function cubrePersona(actor: Persona, objetivo: Persona): boolean;                       // DP17
  export function puedeAdministrar(actor: Persona, objetivo: Persona): boolean;
  export function esDuenoDeAxs(persona: Persona): boolean;                                        // DP16
  export function esDuenaDeClienta(persona: Persona): boolean;                                    // DP16
  export function reservadosDelPerfil(perfil: PerfilDePersona, catalogo?: Catalogo): ClavePermiso[]; // ordenadas
  export function tieneReservados(perfil: PerfilDePersona, catalogo?: Catalogo): boolean;
  export function puedeRepartir(actor: Persona, perfil: PerfilDePersona, clientasDeLaPersona: readonly number[], catalogo?: Catalogo): boolean;
  ```

Reglas que fija esta tarea (los tests las nombran una por una):
- `permisosEfectivos`: (a) se ignora todo perfil cuyo `tipo` no es el de la persona; (b) un perfil
  cuya `clave` está en `TIPO_DEL_DUENO` y coincide con su `tipo` aporta todas las claves de su
  tipo (`axs`: las 24; `clienta`: las de nivel clienta); (c) cualquier otro aporta sus `permisos`
  que existen en el catálogo, y uno de tipo `clienta` solo los de nivel clienta; (d) se suma el
  cierre de `requiere`; (e) si el alcance no es `todas`, se quitan los de plataforma.
- `filtroDeClientas`: `{ todas: true }` solo para tipo `axs` con alcance `todas`; si no, la lista.
  Nunca mira los perfiles.
- `estaActiva`: al menos un perfil y (`todas` o al menos una clienta). DP4.
- `cubreClientas`: un actor con `todas` cubre todo; si no, el alcance pedido tiene que ser
  `asignadas` y la lista estar dentro de la suya.
- `cubrePersona`: falso si el actor es de tipo `clienta` y el objetivo de tipo `axs`; si no,
  `cubreClientas(actor, objetivo.alcance, objetivo.clientas)`. No mira permisos.
- `puedeAdministrar`: `cubrePersona(actor, objetivo)` y `permisosQueSobran(actor,
  permisosEfectivos(objetivo))` vacío. Ninguna de las dos mira si el actor tiene el permiso de la
  acción.
- `esDuenoDeAxs`: tipo `axs`, alcance `todas` y un perfil de tipo `axs` con clave
  `CLAVE_DUENO_AXS`. `esDuenaDeClienta`: tipo `clienta` y un perfil de tipo `clienta` con clave
  `CLAVE_DUENA_CLIENTA`.
- `reservadosDelPerfil`: de las claves que el perfil aporta por sí solo (reglas (b), (c) y (d) de
  `permisosEfectivos`, sin mirar a la persona), las que el catálogo marca `reservado`.
  `tieneReservados`: verdadero si el perfil es un perfil dueño (su `clave` está en
  `TIPO_DEL_DUENO` y coincide con su `tipo`), aunque el catálogo no tenga reservados de su tipo; si
  no, `reservadosDelPerfil` no vacío.
- `puedeRepartir`, en este orden: sin reservados, verdadero; `esDuenoDeAxs(actor)`, verdadero;
  `esDuenaDeClienta(actor)`, perfil de tipo `clienta`, `clientasDeLaPersona` no vacía y todas entre
  las del actor, verdadero; si no, falso. No mira si el actor tiene los permisos del perfil.

- [x] **Step 1: Tests del catálogo, en rojo** (`catalogo.test.ts`).
  - `tiene exactamente las 24 claves del diseño`: `CATALOGO.claves().sort()` igual a la tabla.
  - `cada clave tiene el nivel del diseño`: `delNivel("plataforma")` es `clientas.crear`,
    `clientas.editar`, `clientas.borrar`, `perfiles.crear`, `perfiles.editar`, `perfiles.borrar`,
    `registro.ver`; las otras 17 son de nivel clienta.
  - `cada permiso requiere lo que dice la tabla`: igualdad con la tabla de arriba.
  - `los permisos reservados son los del diseño`: `CATALOGO.reservados()` es `clientas.borrar`,
    `perfiles.borrar`, `perfiles.crear`, `perfiles.editar`, `personas.asignarPerfiles`; los otros
    19 tienen `reservado: false`.
  - `cada permiso reservado lo dice en su etiqueta`: la `etiqueta` termina en ` (reservado)` si y
    solo si `reservado` es verdadero.
  - `falla al armarse con dos permisos de la misma clave`: `armarCatalogo` con `fotos.subir` dos
    veces lanza `/Permiso duplicado: fotos.subir/`.
  - `falla al armarse con un requiere que no existe`: lanza
    `/fotos.subir requiere fotos.verr, que no existe/`.
  - `falla si un permiso de nivel clienta requiere uno de plataforma` (DP1).
  - `cada permiso tiene etiqueta y descripción, sin em-dash`.

- [x] **Step 2: Tests del motor, en rojo** (`motor.test.ts`, con un ayudante local que arma una
  `Persona`).
  - `sin perfiles no puede nada` y `sin persona no puede nada`: `puede` falso para las 24.
  - `los permisos de varios perfiles se suman`.
  - `subir una foto suma verlas`: perfil `[fotos.subir]` puede `fotos.ver`.
  - `editar el sitio suma ver el sitio, las fotos y los videos`.
  - `un permiso de plataforma exige alcance todas`: `axs` con `asignadas: [1]` y perfil
    `[clientas.crear]` no puede; con `todas`, sí.
  - `un perfil de otro tipo que la persona se ignora`.
  - `un perfil de tipo clienta solo aporta permisos de nivel clienta`: perfil clienta con
    `[clientas.crear, fotos.ver]` da `{fotos.ver}`.
  - `una clave que el código no tiene se ignora sin fallar`: `["tienda.vender", "fotos.ver"]` da
    `{fotos.ver}`.
  - `el perfil dueño de Axs tiene los 24 permisos` y `el perfil dueña tiene los 17 de nivel
    clienta y ninguno de plataforma` (por `clave`, con `permisos: []`).
  - `un permiso nuevo llega solo a los dueños`: con `armarCatalogo` más un módulo con
    `tienda.vender` (clienta), la dueña lo tiene y un perfil con lista no.
  - `la clave de dueño en un perfil del otro tipo no da nada extra`.
  - `filtroDeClientas`: `todas` sin filtro; `asignadas` da `{ todas: false, ids: [3, 5] }`; una
    persona de tipo clienta con `alcance: "todas"` en el dato da la lista; con o sin perfiles
    dueños, el mismo resultado.
  - `estaActiva`: falso sin perfiles; falso con perfiles y lista vacía; verdadero con `todas`.
  - `completarPermisos(["sitio.editar", "tienda.vender"])` da
    `["fotos.ver", "sitio.editar", "sitio.ver", "videos.ver"]`, sin repetidos.
  - `permisosQueSobran` de una persona con los permisos de Editora sobre `["personas.borrar",
    "fotos.ver"]` da `["personas.borrar", "personas.ver"]`.
  - `cubreClientas`: con `todas` cubre todo; con `[1, 2]` cubre `[1]`, no `[1, 3]` ni `todas`.
  - `puedeAdministrar`: la dueña administra a una editora de su clienta; no administra a quien
    también trabaja para otra clienta; una persona de clienta no administra a alguien de Axs
    aunque tenga menos permisos; quien tiene los permisos de Editora no administra a una dueña;
    solo un actor con `todas` administra a alguien con `todas`; el dueño de Axs administra a todos.
  - `cubrePersona`: un actor de clienta con solo `[personas.editar]` cubre a una dueña de su
    clienta (aunque no la administra); no cubre a quien también trabaja para otra clienta; una
    persona de clienta no cubre a alguien de Axs.
  - `esDuenoDeAxs`: verdadero para `axs`, `todas` y el perfil dueño de Axs; falso con ese perfil y
    alcance `asignadas`; falso para una persona de clienta con un perfil de clave `duenoAxs`.
    `esDuenaDeClienta`: verdadero para la dueña; falso para una editora; falso para una persona de
    Axs con un perfil de clave `duenaClienta`.
  - `reservadosDelPerfil`: un perfil de clienta con `[perfiles.crear, personas.asignarPerfiles,
    fotos.ver]` da `[personas.asignarPerfiles]` (el de plataforma no lo aporta); uno de Axs con
    `[clientas.borrar]` da `[clientas.borrar]`; uno con `[fotos.subir]` da `[]`.
  - `tieneReservados`: los dos perfiles dueños, siempre, también con un catálogo de
    `armarCatalogo` sin ningún reservado; Editora no; un perfil con `[personas.asignarPerfiles]` sí.
  - `puedeRepartir`: un perfil sin reservados lo reparte cualquiera, también quien no tiene ningún
    permiso; uno con reservados lo reparte el dueño de Axs; una dueña de la clienta 1 reparte un
    perfil de clienta con `[personas.asignarPerfiles]` a una persona con `[1]`, no a una con `[1,
    2]` ni a una con `[]`, y no reparte un perfil de tipo `axs` con reservados; quien tiene
    `personas.asignarPerfiles` sin ser dueño no reparte uno con reservados.

- [x] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms exec vitest run tests/unitarios/permisos`
  Expected: FAIL, los módulos no existen.

- [x] **Step 4: Implementar** los archivos de la lista con las firmas de arriba. Etiquetas y
  descripciones en español, claras para quien lee el panel, a elección de quien implementa.
  `armarCatalogo` arma el mapa y valida al cargar; el cierre de `requiere` tolera ciclos. La
  `etiqueta` de cada permiso reservado termina en ` (reservado)` (sin em-dash).

- [x] **Step 5: Verde y suite completa.** Run: `pnpm test`. Expected: todo en verde.

- [x] **Step 6: El motor no importa Payload.**
  Run: `grep -rnE "from \"(payload|@payloadcms)" apps/cms/src/permisos/tipos.ts apps/cms/src/permisos/catalogo.ts apps/cms/src/permisos/motor.ts apps/cms/src/permisos/perfilesDuenos.ts apps/cms/src/permisos/modulos`
  Expected: sin resultados.

- [x] **Step 7: Validar cada regla rompiéndola**, un ciclo por regla: duplicado, requiere
  inexistente, nivel del requiere, (a), (b), (c), (d) y (e) de `permisosEfectivos`, la persona de
  clienta en `filtroDeClientas`, `estaActiva`, `cubreClientas`, cada condición de `cubrePersona`
  y de `puedeAdministrar`, la lista de reservados y su etiqueta, cada condición de `esDuenoDeAxs`
  y `esDuenaDeClienta`, la regla de los perfiles dueños en `tieneReservados`, y cada paso de
  `puedeRepartir`.

- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): motor de permisos con el catálogo inicial`

---

### Task 2: Expandir: el modelo nuevo junto al viejo, con la migración de datos

**Files:**
- Create: `apps/cms/src/collections/Perfiles.ts`, `apps/cms/src/collections/CambiosDeAcceso.ts`
- Modify: `apps/cms/src/collections/Usuarios.ts`, `Clientas.ts`, `apps/cms/payload.config.ts`
- Create: `apps/cms/src/migrations/<fecha>_perfiles_y_alcance.ts` y `.json` (generada)
- Create: `apps/cms/src/migrations/<fecha>_datos_de_perfiles.ts` (en blanco con
  `payload migrate:create datos_de_perfiles`, cuerpo en SQL a mano, DP12)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Test: `apps/cms/tests/integracion/migracion-de-perfiles.test.ts` (nuevo)

**Interfaces:**
- Consumes: `CATALOGO`, `CLAVE_DUENO_AXS`, `CLAVE_DUENA_CLIENTA` y los tipos de la tarea 1.
- Produces: colección `perfiles` (tipo `Perfil`, `labels: { singular: "Perfil", plural:
  "Perfiles" }`, `useAsTitle: "nombre"`): `nombre` (texto, obligatorio, único), `descripcion`
  (texto largo), `tipo` (select `axs` | `clienta`, obligatorio), `permisos` (select `hasMany`,
  opciones `CATALOGO` con `value: clave` y `label: etiqueta`; DP3; la etiqueta de un reservado ya
  dice ` (reservado)`, DP16), `protegido` (checkbox, por
  defecto `false`), `clave` (texto, único, opcional). Acceso: todo `() => false` y
  `admin.hidden: true` hasta la tarea 6.
- Produces: colección `cambios-de-acceso` (tipo `CambiosDeAcceso`, `labels: { singular: "Cambio
  de acceso", plural: "Registro de cambios" }`) con los campos de DP13: `accion` (select,
  obligatorio), `autor` (relación a `usuarios`), `porSistema` (checkbox), `perfil` (relación a
  `perfiles`), `persona` (relación a `usuarios`), `antes` y `despues` (json), y como texto
  `correoDelAutor`, `correoDeLaPersona` y `nombreDelPerfil` (opcionales; quedan aunque se borre
  el documento al que apunta la relación). Acceso todo `() => false` y `admin.hidden: true` hasta
  la tarea 8.
- Produces: en `usuarios`, junto a `rol` y `clienta` (que siguen mandando): `tipo` (select `axs` |
  `clienta`, obligatorio, por defecto `clienta`), `perfiles` (relación `hasMany` a `perfiles`),
  `alcance` (select `todas` | `asignadas`, obligatorio, por defecto `asignadas`), `clientas`
  (relación `hasMany` a `clientas`). Acceso de campo `create` y `update`: `() => false` (solo las
  escribe código con `overrideAccess`).
- Produces: en `clientas`, `maximoDePersonas` (número, obligatorio, por defecto 1, mínimo 1,
  etiqueta "Personas incluidas en el plan"). Acceso de campo `create`/`update`: `() => false`
  hasta la tarea 3.
- Produces, en `fabricas.ts`:
  ```ts
  export async function perfilDuenoDeAxs(): Promise<Perfil>; // por CLAVE_DUENO_AXS
  export async function perfilDuena(): Promise<Perfil>;      // por CLAVE_DUENA_CLIENTA
  export async function perfilEditora(): Promise<Perfil>;    // por nombre "Editora"
  export async function crearPerfil(opciones: { tipo: TipoDePersona; permisos: ClavePermiso[]; nombre?: string }): Promise<Perfil>; // opera como crearUsuario
  export const PERFILES_INICIALES_ESPERADOS: ReadonlyArray<{ nombre: string; tipo: TipoDePersona; permisos: ClavePermiso[]; protegido: boolean; clave: string | null }>; // la tabla "Perfiles iniciales"
  export async function crearPersona(opciones: { tipo: TipoDePersona; alcance?: Alcance; clientas?: Clienta[]; perfiles?: Perfil[] }): Promise<UsuarioDeTest>;
  export async function crearDuena(clienta: Clienta): Promise<UsuarioDeTest>;
  export function comoUsuarioDeTest(usuario: Usuario): UsuarioDeTest; // le suma la clave de test
  export function clientasDe(usuario: Pick<Usuario, "clientas">): number[];
  export function accesoDe(usuario: Usuario): { tipo: TipoDePersona; alcance: Alcance; perfiles: number[]; clientas: number[] };
  export async function cargarUsuariosConElEsquemaAnterior(filas: Array<{ email: string; administra: boolean; clienta: number | null }>, credencial: { hash: string; salt: string }): Promise<void>; // SQL crudo
  ```
  `crearEditora(clienta)` escribe además `tipo: "clienta"`, `alcance: "asignadas"`,
  `clientas: [clienta]` y `perfiles: [Editora]`; sin clienta, `clientas: []` y `perfiles: []`
  (como la migración). `crearAdministradorAxs()` escribe `tipo: "axs"`, `alcance: "todas"`,
  `perfiles: [Dueño de Axs]`. `crearPersona` deja `rol: "tenant_editor"` y `clienta` en la
  primera de la lista. `crearPerfil` y `crearPersona` escriben con `overrideAccess: true` y el
  mismo `user` que `crearUsuario` (`ADMINISTRADOR_DEL_SISTEMA` hasta la tarea 5, que lo cambia por
  `ACTOR_DE_SISTEMA` en todas las fábricas a la vez): así los hooks de las tareas 5 a 7 las
  reconocen como actor de sistema. `cargarUsuariosConElEsquemaAnterior` (y en la tarea 9 su
  lector) es el único lugar de los tests que escribe `super_admin` y `tenant_editor` en SQL.

La migración de datos (`up`), en este orden:
1. Inserta los tres perfiles de la tabla "Perfiles iniciales", con las 11 filas de permisos de
   Editora.
2. `rol = super_admin` pasa a `tipo = axs`, `alcance = todas` y el perfil Dueño de Axs.
3. `rol = tenant_editor` con `clienta_id` pasa a `tipo = clienta`, `alcance = asignadas`, esa
   clienta en `clientas` y el perfil Dueña. Varias usuarias de una misma clienta quedan todas
   como Dueña.
4. `tenant_editor` sin clienta queda `tipo = clienta`, `alcance = asignadas`, sin perfiles ni
   clientas.
5. Una clienta sin usuarias no recibe nada. Toda clienta queda con `maximo_de_personas = 1` (lo
   pone el valor por defecto de la columna).
`down`: borra las filas de `usuarios_rels` y los tres perfiles. No escribe en el registro.

- [x] **Step 1: Test de la migración, en rojo** (`migracion-de-perfiles.test.ts`). Un `beforeAll`:
  crea una persona con la fábrica para copiar su `hash` y `salt`; corre el `down()` de cada
  migración de este cambio en orden inverso (las de `migrations` desde `<fecha>_perfiles_y_alcance`
  en adelante: la lista crece en la tarea 9) con `{ db: payload.db.drizzle, payload, req }`; borra
  las personas por SQL; arma tres clientas por SQL (C1, C2, C3); carga con
  `cargarUsuariosConElEsquemaAnterior` a: quien administra, la editora de C1, la editora sin
  clienta y dos editoras de C2; corre los `up()` en orden. Los tests:
  - `quien era super_admin queda de Axs, con el perfil dueño y alcance todas`: `accesoDe` igual a
    `{ tipo: "axs", alcance: "todas", perfiles: [duenoDeAxs.id], clientas: [] }`.
  - `quien era editora de una clienta queda de esa clienta, con el perfil dueña`:
    `{ tipo: "clienta", alcance: "asignadas", perfiles: [duena.id], clientas: [C1] }`.
  - `quien era editora sin clienta queda sin perfiles y sin clientas`.
  - `las dos editoras de una misma clienta quedan las dos como dueñas`.
  - `una clienta sin usuarias queda sin dueña, sin error`: nadie tiene C3.
  - `cada clienta queda con un máximo de 1 persona`.
  - `los tres perfiles iniciales quedan como dice el diseño`: campo por campo igual a
    `PERFILES_INICIALES_ESPERADOS` de `fabricas.ts` (el test no escribe ningún nombre de perfil).
  - `la migración no escribe en el registro de cambios`: 0 filas en `cambios_de_acceso`.
  - `revertir y volver a aplicar deja lo mismo`: último del archivo; repite el `down`/`up` del
    cambio y compara `accesoDe` de todas las personas antes y después.

- [x] **Step 2: Correrlo y verlo fallar.**
  Run: `pnpm --filter @axs/cms exec vitest run tests/integracion/migracion-de-perfiles.test.ts`

- [x] **Step 3: Colecciones y campos** con las interfaces de arriba. `payload.config.ts` registra
  `Perfiles` y `CambiosDeAcceso`.

- [x] **Step 4: Migración de esquema** (`payload migrate:create perfiles_y_alcance`), con los
  arreglos de las restricciones globales. Crea `perfiles`, `perfiles_permisos`, `cambios_de_acceso`,
  `usuarios_rels`, las columnas nuevas y las de `payload_locked_documents_rels`.

- [x] **Step 5: Migración de datos** con el contenido de arriba, y su cabecera.

- [x] **Step 6: Fábricas** con las interfaces de arriba. Ningún test existente cambia.

- [x] **Step 7: Verde y suite completa.** Run: `pnpm test`. Todos los tests de antes siguen
  pasando sin cambiar ninguna comprobación; `arnes.test.ts` ve las dos migraciones nuevas.

- [x] **Step 8: Validar cada regla rompiéndola**, un ciclo por regla: cada uno de los cinco
  puntos de la migración de datos, la lista de Editora y el valor por defecto de
  `maximoDePersonas`.

- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): perfiles, alcance y registro de cambios junto a los roles`

---

### Task 3: La puerta: actor de sistema, la persona de cada petición y la fábrica de reglas

Primera colección que pasa por el motor: `clientas`.

**Files:**
- Create: `apps/cms/src/permisos/actorDeSistema.ts`, `persona.ts`, `errores.ts`, `acceso.ts`
- Modify: `apps/cms/src/collections/Clientas.ts`
- Create: `apps/cms/tests/integracion/persona.test.ts`,
  `apps/cms/tests/integracion/permisos-por-clave.test.ts`
- Modify: `apps/cms/tests/integracion/migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: el motor (tarea 1) y las fábricas (tarea 2).
- Produces:
  ```ts
  // actorDeSistema.ts (DP9)
  export const ACTOR_DE_SISTEMA: Readonly<{ id: 0; collection: "usuarios"; email: string }>; // Object.freeze
  export function esActorDeSistema(usuario: unknown): boolean; // usuario === ACTOR_DE_SISTEMA
  // persona.ts (DP10)
  export const PERSONA_DE_SISTEMA: Persona; // id: ACTOR_DE_SISTEMA.id (sin el literal 0); tipo axs, alcance todas, un perfil { id: null, tipo: "axs", clave: CLAVE_DUENO_AXS, permisos: [] }
  export function personaDe(req: PayloadRequest, usuario: unknown): Promise<Persona | null>; // sin caché
  export function resolverPersona(req: PayloadRequest): Promise<Persona | null>;           // personaDe(req, req.user), con caché
  export function personaDesdeUsuarioPoblado(usuario: unknown): Persona | null;              // síncrona; null si algún perfil no viene poblado
  // errores.ts (DP6)
  export class PermisoDenegado extends Forbidden { constructor(mensaje: string) }
  export class ReglaIncumplida extends APIError { constructor(mensaje: string) } // 400, público
  // acceso.ts
  export interface OpcionesDeRegla { campoClienta?: string; incluirPropio?: boolean; campoTipo?: string; sinProtegidos?: boolean }
  export function regla(permiso: ClavePermiso, opciones?: OpcionesDeRegla): Access;
  export function reglaDeCampo(permiso: ClavePermiso): FieldAccess;
  export function reglaDeGlobal(permiso: ClavePermiso, idClienta: (req: PayloadRequest) => Promise<number | undefined>): Access;
  export function eligeClienta(): FieldAccess; // todas, o más de una clienta (DP8)
  export function ocultarSinPermiso(permiso: ClavePermiso): (args: { user: unknown }) => boolean;
  export function exigir(req: PayloadRequest, permiso: ClavePermiso): Promise<Persona>; // lanza PermisoDenegado
  ```

`personaDe`: el actor de sistema da `PERSONA_DE_SISTEMA`; sin usuario, con una `collection` que no
es `"usuarios"`, o sin `tipo` o `alcance`, da `null`. Un documento sin `collection` (el
`originalDoc` de un hook, el `data` de un alta, un documento leído de `usuarios`) se toma como
persona: Payload pone `collection` solo en `req.user`. Las clientas se leen como ids vengan
pobladas o no; cada perfil lleva su `id`; los perfiles se usan si todos traen `tipo` y `permisos`,
y si no se cargan con un solo
`payload.find({ collection: "perfiles", where: { id: { in } }, depth: 0, pagination: false,
overrideAccess: true, req })`. `resolverPersona` guarda la promesa en un `WeakMap` por `req` y la
recalcula si `req.user` cambió de objeto.

`regla(permiso, opciones)`, en este orden. Devuelve `true` solo cuando no aplica ninguna
restricción; `campoTipo` y `sinProtegidos` valen en toda rama que permite, haya o no
`campoClienta`:
1. Sin persona o persona inactiva (`estaActiva`): `false`.
2. Sin el permiso: con `incluirPropio`, `{ id: { equals: persona.id } }`; si no, `false`.
3. Con el permiso, junta las restricciones que aplican: con `campoClienta` y un filtro que no es
   `todas`, `{ [campoClienta]: { in: ids } }`; con `campoTipo` y una persona de tipo clienta,
   `{ [campoTipo]: { equals: "clienta" } }` (DP5); con `sinProtegidos`,
   `{ protegido: { not_equals: true } }`.
4. Ninguna: `true`. Una: esa. Varias: `{ and: [...] }`. Con `incluirPropio`, lo que resulte se une
   con `or` a `{ id: { equals: persona.id } }` (si resultó `true`, queda `true`).

- [x] **Step 1: Tests de la persona, en rojo** (`persona.test.ts`).
  - `por REST, una editora lista solo su clienta`: `pedir("GET", "/api/clientas", { como })` da
    200 y solo su clienta.
  - `con los perfiles como ids decide lo mismo que con los perfiles poblados`: la misma editora
    por la API local con `perfiles` como ids lista lo mismo y no puede crear una clienta.
  - `con los perfiles como ids, la persona de una petición se resuelve una sola vez`:
    `vi.spyOn(payload, "find")`; `resolverPersona(req)` dos veces con el mismo `req` (usuario con
    perfiles como ids) hace una sola llamada con `collection: "perfiles"` y devuelve la misma
    promesa; si `req.user` pasa a ser otro objeto, la recalcula (segunda llamada). Sin la caché,
    falla.
  - `personaDe de un documento de usuarios sin collection da su persona`: un usuario leído con
    `payload.findByID({ collection: "usuarios", depth: 0 })` (sin `collection`) da su `id`, `tipo`,
    `alcance`, clientas y perfiles; con `collection: "medios"` da `null`.
  - `una copia del actor de sistema no es el actor de sistema`: `esActorDeSistema({
    ...ACTOR_DE_SISTEMA })` es falso, y un `find` de `clientas` con esa copia y `overrideAccess:
    false` lanza `Forbidden`.
  - `una persona guardada con el id del actor de sistema no es el actor de sistema`: se inserta
    por SQL una fila de `usuarios` con `id = 0` (tipo `clienta`, alcance `asignadas`, sin perfiles
    ni clientas; `hash` y `salt` copiados de una persona de la fábrica) y se borra al terminar; con
    un token firmado para ella (`jwtSign` de `payload`, el secreto de la instancia y `{ id: 0,
    collection: "usuarios", email }` en `fieldsToSign`), `GET /api/clientas` da 403. Si el código
    comparara por id, la trataría como actor de sistema y daría 200.
  - `la fábrica de reglas devuelve true solo sin restricciones` (llamando `regla(...)` directo con
    `{ req: { user: { ...usuario, collection: "usuarios" }, payload } }`): para una persona de
    clienta, `regla("clientas.ver", { campoTipo: "tipo" })` da `{ tipo: { equals: "clienta" } }`;
    para el dueño de Axs, la misma da `true`; `regla("clientas.ver", { sinProtegidos: true })` da
    `{ protegido: { not_equals: true } }` también para el dueño de Axs; con `campoClienta`,
    `campoTipo` y `sinProtegidos` juntos, una persona de clienta recibe un `and` con las tres;
    `incluirPropio` sin el permiso da solo `{ id: { equals } }`.
  - `una persona con perfiles y sin clientas no puede listar clientas`: `Forbidden`.
  - `borrar una clienta deja a sus personas sin acceso`: el dueño borra la clienta de una editora;
    esa editora, recargada, recibe `Forbidden` al listar clientas.
  - `un perfil con una clave que el código no tiene no da nada`: un usuario para la API local con
    un perfil poblado `{ tipo: "clienta", clave: null, permisos: ["tienda.vender"] }` recibe
    `Forbidden`; con `["tienda.vender", "clientas.ver"]` lista su clienta.
  - `una persona de Axs con clientas asignadas ve solo esas` y `no puede crear una clienta aunque
    su perfil lo permita`: perfil `axs` con `[clientas.crear]` y alcance `asignadas`; `POST
    /api/clientas` da 403 y no crea nada.
  - `solo Axs cambia el máximo de personas de una clienta`: la editora no puede (`Forbidden`) y el
    dueño sí. Esto lo frena la regla de la colección.
  - `el acceso de campo del máximo de personas solo deja a quien edita clientas`: aísla la segunda
    barrera llamando directo `access.update` y `access.create` del campo `maximoDePersonas` de
    `Clientas`: falso para una persona de Axs con `[clientas.ver]` y alcance `todas`, verdadero con
    `[clientas.editar]` (al editar) y con `[clientas.crear]` (al crear).
  - `el menú oculta Clientas a quien no tiene clientas.ver`: `Clientas.admin.hidden({ user })`
    llamado directo con un usuario de perfiles poblados es verdadero sin el permiso y falso con él;
    sin usuario, verdadero.

- [x] **Step 2: El arnés de tests por permiso, en rojo** (`permisos-por-clave.test.ts`, DP14).
  ```ts
  interface CasoDePermiso {
    tipo: TipoDePersona;   // axs con alcance todas; clienta con alcance asignadas
    usaSitio?: true;       // la clienta del caso es la del sitio (Sabrina)
    /** Intenta la acción sobre datos propios del caso. true: se hizo; false: se rechazó. Lanza si la respuesta y el efecto no coinciden. */
    intentar(persona: UsuarioDeTest, clienta: Clienta): Promise<boolean>;
  }
  const CASOS: Partial<Record<ClavePermiso, CasoDePermiso>>;
  const PENDIENTES: ClavePermiso[]; // se vacía en la tarea 8
  ```
  - `cada permiso del catálogo tiene su par de tests o está pendiente`: claves de `CASOS` más
    `PENDIENTES`, ordenadas, igual a `CATALOGO.claves()`, sin claves repetidas entre las dos.
  - Por cada clave con caso, `<clave>: sin el permiso se rechaza` (espera `false`) y `<clave>: con
    el permiso se permite` (espera `true`), cada uno con su clienta y su persona.
  - Casos de esta tarea: `clientas.ver` (clienta; `GET /api/clientas` incluye la suya),
    `clientas.crear` (axs; `POST` da 201 y la clienta existe), `clientas.editar` (axs; `PATCH` del
    `nombre`), `clientas.borrar` (axs; `DELETE`). Las otras 20 claves, en `PENDIENTES`.

- [x] **Step 3: Tests de la migración, en rojo**, en `migracion-de-perfiles.test.ts`:
  `el dueño migrado crea una clienta`, `la dueña migrada lista solo su clienta y no puede crear
  otra`, `quien era editora sin clienta no puede listar clientas`.

- [x] **Step 4: Correrlos y verlos fallar.**

- [x] **Step 5: Implementar** `actorDeSistema.ts`, `errores.ts`, `persona.ts` y `acceso.ts`. En
  `Clientas.ts`: `read: regla("clientas.ver", { campoClienta: "id" })`, `create`, `update` y
  `delete` con `clientas.crear`, `clientas.editar` y `clientas.borrar`; `maximoDePersonas` con
  `reglaDeCampo("clientas.crear")` al crear y `reglaDeCampo("clientas.editar")` al editar;
  `admin.hidden: ocultarSinPermiso("clientas.ver")`.

- [x] **Step 6: Suite completa.** Run: `pnpm test`. Los tests de `aislamiento.test.ts` sobre
  clientas pasan sin cambios.

- [x] **Step 7: Validar cada regla rompiéndola**, un ciclo por regla: la referencia del actor (se
  compara por id), el ids sueltos del resolvedor, la caché (y su recálculo con otro `req.user`),
  `personaDe` con un documento sin `collection`, cada paso de `regla` (cada restricción por
  separado, y devolver `true` con una restricción pendiente), la persona inactiva, el filtro por
  `id` de `clientas`, la exigencia de `todas`, el acceso de campo de `maximoDePersonas` y
  `ocultarSinPermiso`.

- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): la puerta de permisos y las clientas pasan por el motor`

---

### Task 4: Fotos, videos y contenido del sitio por el motor

**Files:**
- Modify: `apps/cms/src/collections/archivosDeClienta.ts`, `Medios.ts`, `Videos.ts`
- Modify: `apps/cms/src/globals/SitioSabrina.ts`, `apps/cms/src/seed/sabrina.ts`
- Create: `apps/cms/tests/integracion/archivos-por-clienta.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`

**Interfaces:**
- Consumes: `regla`, `reglaDeGlobal`, `eligeClienta`, `ocultarSinPermiso`, `resolverPersona`,
  `ACTOR_DE_SISTEMA`, `esActorDeSistema` (tarea 3), `filtroDeClientas` (tarea 1).
- Produces: en `archivosDeClienta.ts`,
  `accesoArchivosDeClienta(recurso: "fotos" | "videos"): NonNullable<CollectionConfig["access"]>`
  (reemplaza a la constante): `read` da `true` si `isReadingStaticFile` o sin usuario, y si no
  `regla("<recurso>.ver", { campoClienta: "clienta" })`; `create` con `<recurso>.subir`; `update`
  y `delete` con `<recurso>.editar` y `<recurso>.borrar` y `campoClienta: "clienta"`. `Medios`
  usa `"fotos"` y `Videos` usa `"videos"`.
- Produces: `asignarClientaDelArchivo: CollectionBeforeChangeHook` (reemplaza a
  `asignarClientaDeLaEditora`, regla 12): al crear, sin persona o con el actor de sistema deja la
  clienta que viene; con una sola clienta la fija a esa, pida lo que pida; con `todas` o varias,
  sin clienta lanza `ValidationError` en `clienta` "Hay que elegir de qué clienta es este
  archivo." y fuera del alcance "Esa clienta no está entre las asignadas.". Solo mira el alta:
  al crear, Payload escribe el archivo después de `beforeChange`.
- Produces: `rechazarClientaFueraDelAlcance: CollectionBeforeOperationHook` (regla 12 al editar):
  con `operation: "update"`, una persona que puede elegir clienta (`todas` o más de una), y
  `args.data.clienta` presente y fuera de su alcance, lanza el mismo `ValidationError` "Esa
  clienta no está entre las asignadas."; sin persona, con el actor de sistema o con una sola
  clienta no mira (el acceso de campo descarta el valor). Va en `beforeOperation` porque al editar
  Payload borra el archivo anterior antes de `beforeChange` (`Videos.ts` ya lo hace así para el
  tipo de archivo): un rechazo de una edición que trae archivo tiene que llegar antes. Primero en
  `beforeOperation` de `Medios` y de `Videos`; `Videos` conserva
  `rechazarReemplazoConTipoNoPermitido` y `crearCarpetaDeVideos`.
- Produces: `campoClientaDelArchivo` con `create` y `update` `eligeClienta()` y `filterOptions`
  con el alcance de la persona.
- Produces: el global con `read: reglaDeGlobal("sitio.ver", idClientaSabrina)` y
  `update: reglaDeGlobal("sitio.editar", idClientaSabrina)`; el vínculo por slug `sabrina` se
  mantiene hasta el proyecto 3.
- Produces: `admin.hidden` con `ocultarSinPermiso` de `fotos.ver`, `videos.ver` y `sitio.ver`.

- [x] **Step 1: Tests de la regla 12 y de la entrega, en rojo** (`archivos-por-clienta.test.ts`).
  Cada rechazo comprueba que no quedó registro.
  - `quien trabaja para dos clientas elige de cuál es la foto que sube`: persona de tipo clienta
    con dos clientas y perfil Editora; `POST /api/medios` con `clienta: B` da 201 y queda en B.
  - `quien trabaja para dos clientas no puede subir una foto sin decir de cuál es`: 400.
  - `quien trabaja para dos clientas no puede subir una foto a una tercera`: 400 con el mensaje
    del hook, "Esa clienta no está entre las asignadas." (aísla a `asignarClientaDelArchivo`).
  - `quien administra todas las clientas tiene que decir de cuál es el video`: 400 sin clienta y
    201 con clienta.
  - `quien trabaja para dos clientas no puede pasar una foto a una clienta que no tiene`: `PATCH`
    da 400 con el mensaje del hook y la clienta no cambia (aísla a
    `rechazarClientaFueraDelAlcance`).
  - `reemplazar el archivo de una foto y pasarla a una clienta que no se tiene se rechaza sin
    perder el archivo publicado`: `PATCH` multipart con un archivo nuevo y `clienta: C` fuera del
    alcance da 400; la foto sigue igual y `GET /api/medios/file/<archivo de antes>` da 200. Lo
    mismo para un video.
  - `las opciones de clienta de un archivo son las del alcance`: `filterOptions` del campo
    `clienta` llamado directo da `{ id: { in: [A, B] } }` para quien tiene A y B, y `true` para
    quien tiene `todas` (aísla la segunda barrera).
  - `el archivo de una foto se entrega aunque quien lo pide tenga sesión de otra clienta` (DP8):
    `GET /api/medios/file/<archivo>` como la editora de otra clienta da 200.
  - `el menú oculta Fotos, Videos y el contenido del sitio a quien no tiene su permiso de ver`:
    `admin.hidden` de `Medios`, `Videos` y `SitioSabrina` llamado directo, sin y con `fotos.ver`,
    `videos.ver` y `sitio.ver`.
- [x] **Step 2: Casos por permiso, en rojo:** `fotos.ver` (`GET /api/medios` incluye la foto del
  caso), `fotos.subir`, `fotos.editar` (`textoAlternativo`), `fotos.borrar` (una foto que el sitio
  no usa), lo mismo para `videos.*`, `sitio.ver` (`GET /api/globals/sitio-sabrina` da 200) y
  `sitio.editar` (`POST /api/globals/sitio-sabrina` con `config.nombre` lo cambia), estos dos con
  `usaSitio: true`. El archivo corre la carga inicial en su `beforeAll` (tope de 120 segundos,
  como en `aislamiento.test.ts`). Salen de `PENDIENTES`.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** `seed/sabrina.ts` usa `ACTOR_DE_SISTEMA` en vez de
  `ACTOR_SISTEMA_CARGA_INICIAL`; su comentario conserva el porqué (la validación de
  `filterOptions` con acceso activo desde Payload 3.90) y deja de hablar de un rol. El comentario de
  cabecera del global deja de nombrar roles.
- [x] **Step 5: Suite completa.** `medios.test.ts`, `videos.test.ts`, `aislamiento.test.ts`,
  `carga-inicial.test.ts` y `endpoint-sitio.test.ts` pasan sin cambiar ninguna comprobación.
- [x] **Step 6: Validar cada regla rompiéndola:** `isReadingStaticFile`, la lectura pública sin
  sesión, el filtro por clienta al leer, editar y borrar en cada colección, cada rama de
  `asignarClientaDelArchivo` y de `rechazarClientaFueraDelAlcance` (y moverlo a `beforeChange`:
  falla el test del archivo publicado), `filterOptions`, `eligeClienta`, cada `admin.hidden`, el
  chequeo del global sobre la clienta del sitio y el actor de la carga inicial.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): fotos, videos y contenido del sitio pasan por el motor`

---

### Task 5: Personas por el motor: acceso, la propia cuenta, el alta y el desbloqueo

Reglas 7, 8, 9, 11 y 13. Cierra dos de los problemas del `README.md`: una editora le cambiaba la
clave a otra usuaria de su clienta, y cualquiera con sesión desbloqueaba cuentas. Fija a
conciencia lo que D15 y D23 de `2026-11-test-cms-suite` pedían decidir: una editora ya no lee ni
edita a otras personas de su clienta.

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`
- Create: `apps/cms/src/collections/reglasDePersonas.ts`
- Delete: `apps/cms/src/access/porTenant.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Create: `apps/cms/tests/integracion/personas.test.ts`, `apps/cms/tests/integracion/primer-registro.test.ts`,
  `apps/cms/tests/integracion/primer-registro-sin-perfiles.test.ts`
- Modify: `apps/cms/tests/integracion/usuarios.test.ts`, `aislamiento.test.ts`,
  `permisos-por-clave.test.ts`, `migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: `regla`, `reglaDeCampo`, `exigir`, `personaDe`, `resolverPersona`,
  `esActorDeSistema`, `PermisoDenegado`, `puedeAdministrar`, `cubreClientas`, `CLAVE_DUENO_AXS`.
- Produces, en `reglasDePersonas.ts` (se completan en las tareas 7 y 8):
  ```ts
  export const defenderElAlta: CollectionBeforeChangeHook;                // create
  export const administrarSoloAQuienCabe: CollectionBeforeChangeHook;     // update, reglas 7 y 8
  export const borrarSoloAQuienCabe: CollectionBeforeDeleteHook;          // regla 7
  export const desbloquearSoloAQuienCabe: CollectionBeforeOperationHook;  // operation "unlock", regla 9
  export const CAMPOS_PROTEGIDOS = ["email", "password", "tipo", "perfiles", "alcance", "clientas"] as const;
  export const CAMPOS_DE_ACCESO = ["tipo", "perfiles", "alcance", "clientas"] as const; // nadie se los cambia a sí mismo (DP17)
  // privado del módulo, no se exporta (DP11):
  const ALTAS_DEL_PRIMER_USUARIO: WeakSet<PayloadRequest>;
  ```
  - `defenderElAlta`: actor de sistema pasa. Sin persona: si `usuarios` está vacía (regla 11)
    fuerza `tipo: "axs"`, `alcance: "todas"`, `clientas: []` y `perfiles: [Dueño de Axs]` si ese
    perfil existe (lo busca por `CLAVE_DUENO_AXS`; si no existe, `perfiles: []`: no se da nada
    implícito), y suma `req` a `ALTAS_DEL_PRIMER_USUARIO` (DP11); nadie más llena ese conjunto y
    nunca se lee `req.context`. Si `usuarios` no está vacía, `PermisoDenegado("Sin sesión no se
    crea a nadie.")`. Con persona: `exigir(req, "personas.crear")`; `puedeAdministrar(actor,
    nueva)` (la tarea 7 lo cambia por `cubrePersona`), si no `PermisoDenegado("No se puede crear
    a una persona con más acceso.")`; y si el actor tiene alcance `asignadas`, la nueva tiene al
    menos una clienta, si no `ValidationError` en `clientas` "Hay que asignarle al menos una
    clienta." (que sean de las suyas ya lo pide `puedeAdministrar`, y desde la tarea 7
    `cubrePersona`). Con el tope en 1 (tarea 7), una dueña no suma a nadie: ni en su clienta ni
    sin clientas.
  - `administrarSoloAQuienCabe`: compara `originalDoc` con `data` (que ya trae el valor guardado
    en los campos que la persona no puede escribir). Actor de sistema pasa. Sin persona:
    `PermisoDenegado`, salvo el pedido de recuperar la clave reconocido por referencia que solo
    escribe el token y su vencimiento (DP11, enmendada). Sobre sí misma: si
    cambió alguno de `CAMPOS_DE_ACCESO`, `PermisoDenegado("Nadie puede cambiar sus propios
    perfiles, alcance, clientas ni tipo.")`; si no, pasa. Sobre otra: `personas.editar` y
    `puedeAdministrar(actor, await personaDe(req, originalDoc))`, si no `PermisoDenegado("No se
    puede modificar a una persona con más acceso.")` (la tarea 7 parte este caso, DP17).
  - `borrarSoloAQuienCabe`: actor de sistema pasa; sin persona, `PermisoDenegado`; con persona,
    `personas.borrar` y (sí misma o `puedeAdministrar`).
  - `desbloquearSoloAQuienCabe`: busca a la persona por el correo pedido (`overrideAccess`,
    `req`); sin persona, `PermisoDenegado`; si la encuentra, `personas.editar` y
    `puedeAdministrar`.
- Produces: acceso de `usuarios`:
  `read: regla("personas.ver", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" })`,
  `create: regla("personas.crear")`,
  `update: regla("personas.editar", { campoClienta: "clientas", incluirPropio: true, campoTipo: "tipo" })`,
  `delete: regla("personas.borrar", { campoClienta: "clientas", campoTipo: "tipo" })`,
  `unlock: regla("personas.editar", { campoClienta: "clientas", campoTipo: "tipo" })`,
  `admin.hidden: ocultarSinPermiso("personas.ver")`.
- Produces: campos. `rol` y `clienta`: acceso de campo `() => false` y `admin.hidden: true`.
  `tipo`: crear con `reglaDeCampo("personas.crear")`, editar `() => false` (DP7). `alcance` y
  `clientas`: crear con `reglaDeCampo("personas.crear")`, editar `() => false` hasta la tarea 7.
  `perfiles`: `() => false` hasta la tarea 7.
- Produces, en `fabricas.ts`: `ACTOR_DE_SISTEMA` reemplaza a `ADMINISTRADOR_DEL_SISTEMA`;
  `datosDeAccesoTotal(): Promise<Pick<Usuario, "tipo" | "alcance" | "perfiles" | "clientas">>`
  da `{ tipo: "axs", alcance: "todas", perfiles: [Dueño de Axs], clientas: [] }`;
  `bloquearCuenta(usuario): Promise<void>` (`payload.db.updateOne` con `loginAttempts: 5` y
  `lockUntil` una hora adelante) y `estaBloqueada(usuario): Promise<boolean>`.

**Tests existentes que cambian, y por qué:**
- `usuarios.test.ts`, `permite el alta a la administradora de Axs con 201 y deja el usuario
  creado`: el cuerpo pasa a `{ email, password, tipo: "clienta", alcance: "asignadas", clientas:
  [clientaNueva.id] }` con una clienta propia del test, y comprueba `clientasDe(creados[0]!)`.
  `clienta` ya no se escribe, y la clienta nueva evita depender del tope de la tarea 7.
- `usuarios.test.ts`, `el hook rechaza el alta aun sin reglas de acceso y sin usuario`: empieza
  creando una persona, porque con la regla 11 el alta sin usuario en una base vacía es el primer
  registro. La comprobación (403 y nadie creado) no cambia.
- `usuarios.test.ts`, los tres de `regla access.create de la colección`: el argumento pasa a
  `{ req: { user: { ...usuario, collection: "usuarios" }, payload } }`, porque la regla puede
  cargar perfiles. Lo que comprueban no cambia.
- `usuarios.test.ts`, `el token que entrega el login sirve en GET /api/usuarios/me` y `GET
  /api/usuarios/me devuelve a cada editora su propia clienta`: `idDe(user?.clienta)` pasa a
  `clientasDe(user!)` igual a `[clienta.id]`. Las clientas de una persona viven en `clientas`.
- `aislamiento.test.ts`, `al listar usuarios ve solo los de su clienta`: la última comprobación
  pasa a `clientasDe(d)` igual a `[clientaA.id]`.
- `aislamiento.test.ts`, `no puede cambiar su clienta al editarse a sí misma`: manda `{ clientas:
  [clientaB.id] }` y comprueba `clientasDe`.
- `aislamiento.test.ts`, `PATCH /api/usuarios/:id con clave y acceso nuevos se rechaza con 403 y
  la cuenta queda igual`: usa `...(await datosDeAccesoTotal())` y compara `accesoDe(actual)` con
  `accesoDe(usuaria)` en vez de `rol` y `clienta`.

- [x] **Step 1: Tests nuevos, en rojo** (`personas.test.ts`). Cada rechazo comprueba el efecto:
  el dato sigue igual y la clave de antes sigue sirviendo.
  - Propia cuenta: `una editora cambia su propio correo y su clave` (200, inicia sesión con los
    nuevos); `una editora no ve a otra persona de su misma clienta` (lista solo a sí misma; por id
    `NotFound`); `una editora no puede cambiarle la clave a otra persona de su misma clienta`
    (403); `una persona sin perfiles inicia sesión pero no puede leerse ni editarse` (login 200;
    `GET /api/usuarios/me` no responde 200 con sus datos: el test fija el código que responde de
    verdad Payload 3.93.0, que lee con las reglas activas (puede ser 403 o 200 con `user: null`),
    y comprueba que el cuerpo no trae su `id` ni su `email`; `GET /api/usuarios` y `PATCH` de sí
    misma 403).
  - Las trabas sobre sí mismo (DP17): `con la API local sin reglas, nadie cambia sus propios
    perfiles, alcance, clientas ni tipo` (una dueña, `overrideAccess: true` y ella como `user`,
    intenta cada uno de los cuatro por separado: `Forbidden` cada vez y la cuenta sigue igual);
    `con la API local sin reglas, el dueño de Axs tampoco se cambia sus perfiles` (`Forbidden`);
    `cambiar el propio correo con la API local sí se puede` (la traba no toca `email` ni
    `password`).
  - Regla 7: `una dueña cambia la clave de una editora de su clienta` (200); `una dueña no puede
    tocar a alguien de Axs asignado a su clienta` (`PATCH` y `DELETE` 403); `una dueña no puede
    tocar a quien también trabaja para otra clienta` (403); `quien puede editar personas no puede
    modificar a quien tiene permisos que ella no tiene` (actor con `[personas.editar]` sobre una
    editora: 403).
  - Llamadas internas (Foco 1): `con la API local sin reglas, una editora no puede cambiarle la
    clave a otra persona` (`Forbidden`); `sin persona y sin reglas no se cambia el correo de
    nadie` (`Forbidden`); `pedir recuperar la clave sigue funcionando sin sesión` (`POST
    /api/usuarios/forgot-password` da 200 y queda un `resetPasswordToken`).
  - Alta: `el hook rechaza el alta de una editora aun sin reglas de acceso` (`overrideAccess:
    true`, `user` editora: 403 y nadie creado); `una dueña no puede crear a alguien de Axs`;
    `una dueña no puede crear a una persona en otra clienta`; `nadie sin alcance todas crea a
    alguien con alcance todas`; `una dueña crea a una persona de su clienta` (201; la clienta del
    test con `maximoDePersonas: 5`, puesto por el actor de sistema); `una dueña no puede crear a
    una persona sin clientas` (R1: 400 en `clientas`, "Hay que asignarle al menos una clienta.", y
    nadie creado; misma clienta con tope 5); `pasar context no convierte un alta en el primer
    registro` (R2: con la base no vacía, `payload.create` sin `user`, `overrideAccess: true` y
    `context: { primerUsuario: true }`: `Forbidden` y nadie creado).
  - Borrado: `una dueña borra a una editora de su clienta`; `sin persona no se borra a nadie, ni
    con la API local sin reglas` (`Forbidden`).
  - Desbloqueo (regla 9, con `bloquearCuenta`): `sin sesión no se desbloquea ninguna cuenta`
    (`POST /api/usuarios/unlock`: 403 y sigue bloqueada); `una editora no puede desbloquear a otra
    persona de su clienta`; `una dueña no puede desbloquear a alguien de Axs`; `una dueña
    desbloquea a una persona de su clienta` (200 y desbloqueada).
- [x] **Step 2: Primer registro, en rojo** (`primer-registro.test.ts`, que no crea a nadie
  antes). `en una base vacía, el primer registro nace dueño de Axs con alcance todas`: `POST
  /api/usuarios/first-register` con `{ email, password, tipo: "clienta", alcance: "asignadas" }`
  da 200; `accesoDe` es `{ tipo: "axs", alcance: "todas", perfiles: [Dueño de Axs], clientas: []
  }`; con su token, `POST /api/clientas` da 201. Aparte, `primer-registro-sin-perfiles.test.ts`
  (tampoco crea a nadie antes): borra todos los perfiles por SQL, como queda una base armada por
  `push`; `sin el perfil dueño, el primer registro no recibe nada implícito`: `first-register` da
  200, `accesoDe` es `{ tipo: "axs", alcance: "todas", perfiles: [], clientas: [] }` y con su
  token `GET /api/clientas` da 403.
- [x] **Step 3: Casos por permiso:** `personas.ver` (una compañera de su clienta aparece en `GET
  /api/usuarios`), `personas.crear` (`POST` en una clienta con `maximoDePersonas: 5`),
  `personas.editar` (`PATCH` del correo de la compañera), `personas.borrar` (`DELETE` de la
  compañera). En `migracion-de-perfiles.test.ts`: `la dueña migrada no puede tocar al dueño
  migrado` y `quien era editora sin clienta no puede listar personas`.
- [x] **Step 4: Correrlos y verlos fallar.**
- [x] **Step 5: Implementar.** Cambiar los tests existentes de la lista. La cabecera de
  `Usuarios.ts` se reescribe sin roles y corrige lo que D18 dejó pendiente: el primer registro sí
  corre `beforeChange`. Borrar `porTenant.ts`.
- [x] **Step 6: Suite completa.**
- [x] **Step 7: Validar cada regla rompiéndola:** cada regla de acceso de `usuarios`,
  `incluirPropio`, `campoTipo`, cada rama de los cuatro hooks (cada campo de `CAMPOS_DE_ACCESO` en
  la traba sobre sí misma, R1, y reconocer el primer registro por `req.context`), la excepción de
  pedir recuperar la clave (con el hook estricto, falla ese test), el primer registro y el primer
  registro sin el perfil dueño (darle algo implícito). Repetir el ciclo de D18:
  `access.create` abierto y, aparte, el hook quitado; cada vez falla su test.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): las personas pasan por el motor, con la propia cuenta y el desbloqueo`

---

### Task 6: Perfiles en el panel

Reglas 3 y 4 sobre los perfiles: un perfil con permisos reservados solo lo crea, edita o borra el
dueño de Axs; nadie edita ni borra un perfil que tiene; y los protegidos no se editan ni se
borran. Los permisos normales los pone en un perfil cualquiera que pueda crear o editar perfiles,
aunque no los tenga (DP16, DP17).

**Files:**
- Modify: `apps/cms/src/collections/Perfiles.ts`
- Create: `apps/cms/src/collections/reglasDePerfiles.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts` (`crearGestorDePerfiles`; comprobar que
  `crearPerfil` opera como `ACTOR_DE_SISTEMA`, como dejó la tarea 5)
- Create: `apps/cms/tests/integracion/perfiles.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`

**Interfaces:**
- Consumes: `regla` (con `campoTipo` y `sinProtegidos` valiendo sin `campoClienta`, tarea 3),
  `resolverPersona`, `esActorDeSistema`, `exigir`, `completarPermisos`, `reservadosDelPerfil`,
  `tieneReservados`, `esDuenoDeAxs`, `PermisoDenegado`.
- Produces: acceso de `perfiles`: `read: regla("perfiles.ver", { campoTipo: "tipo" })`,
  `create: regla("perfiles.crear")`, `update: regla("perfiles.editar", { sinProtegidos: true })`,
  `delete: regla("perfiles.borrar", { sinProtegidos: true })`,
  `admin.hidden: ocultarSinPermiso("perfiles.ver")`. Campos `protegido` y `clave`: crear y editar
  `() => false`. `tipo`: editar `() => false` (DP7).
- Produces, en `reglasDePerfiles.ts`:
  ```ts
  export const completarPermisosDelPerfil: CollectionBeforeValidateHook; // antes de que se valide el select
  export const soloPermisosDelTipo: CollectionBeforeChangeHook;
  export const protegerPerfilesDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook };
  export const quienCambiaPerfiles: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook }; // regla 3 y la traba de DP17
  ```
  `completarPermisosDelPerfil` pone `completarPermisos(data.permisos)`; en un protegido deja
  `[]`. `soloPermisosDelTipo`: un perfil `clienta` con claves de plataforma da `ValidationError`
  en `permisos` "Un perfil de tipo clienta solo puede tener permisos de nivel clienta: <claves>.".
  `protegerPerfilesDuenos`: con el perfil guardado `protegido`, `PermisoDenegado("Este perfil
  está protegido: no se puede editar ni borrar.")`, aun con `overrideAccess`, salvo el actor de
  sistema. `quienCambiaPerfiles`, en este orden: actor de sistema pasa; sin persona,
  `PermisoDenegado("Sin sesión no se cambian perfiles.")`; `exigir` de `perfiles.crear`,
  `perfiles.editar` o `perfiles.borrar` según la operación (así vale también con
  `overrideAccess`); al editar o borrar un perfil que está entre los de quien opera (por `id`),
  `PermisoDenegado("Nadie puede editar ni borrar un perfil que tiene.")`; si el perfil tiene
  reservados antes o después del cambio (`tieneReservados` sobre el guardado y sobre el nuevo,
  como `PerfilDePersona` con `id`, `tipo`, `clave` y los `permisos` ya completados) y quien opera
  no es `esDuenoDeAxs`, `PermisoDenegado("Solo el dueño de Axs crea, edita o borra un perfil con
  permisos reservados: <claves>.")` con las claves de `reservadosDelPerfil` de los dos, ordenadas
  y sin repetir. Al borrar, `beforeDelete` no recibe el documento: los dos hooks de borrado lo
  cargan por `id` (`overrideAccess: true`, mismo `req`). Orden en `beforeChange`:
  `soloPermisosDelTipo`, `protegerPerfilesDuenos.cambio`, `quienCambiaPerfiles.cambio`; en
  `beforeDelete`: `protegerPerfilesDuenos.borrado`, `quienCambiaPerfiles.borrado`.
- Produces, en `fabricas.ts`:
  ```ts
  /** Persona axs, alcance todas, con un perfil axs reservado [perfiles.crear, perfiles.editar, perfiles.borrar, personas.asignarPerfiles] y uno normal [clientas.ver]. No tiene fotos.* ni videos.*. */
  export async function crearGestorDePerfiles(): Promise<{ gestor: UsuarioDeTest; perfilReservado: Perfil; perfilNormal: Perfil }>;
  ```

- [x] **Step 1: Tests, en rojo** (`perfiles.test.ts`). Cada rechazo comprueba que el perfil sigue
  igual o que no se creó.
  - `al guardar un perfil se suman solos los permisos que requiere`: `[sitio.editar]` queda
    `[fotos.ver, sitio.editar, sitio.ver, videos.ver]`.
  - `un perfil de tipo clienta no acepta permisos de plataforma`: 400.
  - Permisos normales y reservados, con `crearGestorDePerfiles()`:
    - `quien gestiona perfiles crea uno con permisos normales que no tiene`: el gestor, sin
      `fotos.*`, hace `POST /api/perfiles` de tipo `axs` con `[fotos.subir]`: 201, guardado
      `[clientas.ver, fotos.subir, fotos.ver]`.
    - `nadie salvo el dueño de Axs le suma un permiso reservado a un perfil`: el gestor hace
      `PATCH` del perfil anterior sumando `clientas.borrar`: 403 y el perfil sigue igual; un
      `POST` con `[personas.asignarPerfiles]`: 403 y no se crea.
    - `nadie salvo el dueño de Axs edita un perfil que ya tiene un permiso reservado`: un perfil
      `[clientas.borrar]` armado por la fábrica; el gestor le cambia solo el `nombre`: 403.
    - `nadie salvo el dueño de Axs borra un perfil con un permiso reservado`: 403 y sigue.
    - `el dueño de Axs crea, edita y borra perfiles con permisos reservados`: 201, 200, 200.
    - `nadie edita ni borra un perfil que tiene`: el gestor hace `PATCH` y `DELETE` de su
      `perfilNormal` (sin reservados, para aislar esta traba): 403 y sigue igual.
    - `con la API local sin reglas valen las mismas negativas`: `overrideAccess: true` y el
      gestor como `user`: sumar un reservado, editar el perfil `[clientas.borrar]` y editar su
      `perfilNormal` lanzan `Forbidden`; crear uno con `[fotos.subir]` funciona.
    - `con la API local sin reglas, sin perfiles.crear no se crea un perfil`: una editora como
      `user`, `overrideAccess: true`, `[fotos.ver]`: `Forbidden`.
  - `los perfiles protegidos no se editan ni se borran, ni por la API ni con la API local sin
    reglas`: sobre `perfilDuenoDeAxs()` y `perfilDuena()`, como dueño de Axs (con la API local,
    aísla a `protegerPerfilesDuenos`).
  - `la regla de acceso de editar y borrar perfiles deja afuera los protegidos`: `access.update` y
    `access.delete` de `Perfiles` llamados directo como el dueño de Axs dan `{ protegido: {
    not_equals: true } }`, no `true` (aísla a `sinProtegidos`).
  - `el menú oculta Perfiles a quien no tiene perfiles.ver`: `admin.hidden` llamado directo.
  - `protegido y clave no se fijan desde la API`: `POST` con `protegido: true, clave: "x"` crea
    un perfil con `protegido: false` y sin clave.
  - `una persona de clienta ve solo los perfiles de tipo clienta`: una dueña lista Editora y
    Dueña, no el de Axs.
  - `el tipo de un perfil no cambia al editarlo`.
  - `borrar un perfil se lo quita a quienes lo tenían`.
- [x] **Step 2: Casos por permiso:** `perfiles.ver` (clienta; `GET /api/perfiles` lista Editora),
  `perfiles.crear` (axs; crea uno de tipo clienta con `[perfiles.ver]`), `perfiles.editar` (axs;
  `nombre` de un perfil del caso), `perfiles.borrar` (axs; un perfil del caso). El perfil del
  caso que se edita o se borra es normal y no está entre los de la persona del caso; la persona
  puede tener reservados (los tiene, el perfil "sin el permiso" de DP14 los incluye): tenerlos no
  es repartirlos.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.**
- [x] **Step 5: Suite completa.**
- [x] **Step 6: Validar cada regla rompiéndola:** cada regla de acceso, `campoTipo`,
  `sinProtegidos`, los accesos de campo, `admin.hidden`, y cada hook: en `quienCambiaPerfiles`,
  cada paso por separado (sin persona, `exigir`, la traba del perfil propio, reservados antes,
  reservados después, y quitar la excepción del dueño de Axs).
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): perfiles editables desde el panel, con los dueños protegidos`

---

### Task 7: Asignar perfiles, alcance y clientas: los reservados, el tope y los dueños

Reglas 3, 4 y 10 sobre las personas, y las combinaciones válidas de la sección 5. Regla 3 para
personas (DP16, DP17): un perfil normal lo asigna o lo quita cualquiera con
`personas.asignarPerfiles` que cubra a la persona, aunque no tenga sus permisos; uno con
reservados, solo un dueño (`puedeRepartir`); nadie da un alcance ni clientas fuera de los suyos.

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`, `apps/cms/src/collections/reglasDePersonas.ts`
- Create: `apps/cms/tests/integracion/asignaciones.test.ts`,
  `apps/cms/tests/integracion/ultimo-dueno.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`, `migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: los hooks de la tarea 5 y `ALTAS_DEL_PRIMER_USUARIO` (mismo archivo), `cubrePersona`,
  `cubreClientas`, `puedeRepartir`, `personaDe`, `exigir`, `CLAVE_DUENO_AXS`,
  `CLAVE_DUENA_CLIENTA`, `ReglaIncumplida`, `crearGestorDePerfiles` (tarea 6).
- Modifies, en `reglasDePersonas.ts` (DP17): `defenderElAlta` usa `cubrePersona(actor, nueva)` en
  vez de `puedeAdministrar` (conserva R1: con alcance `asignadas`, al menos una clienta, y las
  suyas). `administrarSoloAQuienCabe`, sobre otra persona: `personas.editar` y, si todo lo que
  cambia está en `CAMPOS_DE_ASIGNACION` (y cambia algo), `cubrePersona(actor, objetivo)`; si cambia
  cualquier otro campo, o ninguno, `puedeAdministrar(actor, objetivo)`. La traba sobre sí misma no
  cambia.
  ```ts
  export const CAMPOS_DE_ASIGNACION = ["perfiles", "alcance", "clientas"] as const;
  ```
- Produces: campos. `perfiles`: crear y editar con `reglaDeCampo("personas.asignarPerfiles")`,
  `filterOptions` por el `tipo` de la persona. `alcance` y `clientas`: editar con
  `reglaDeCampo("personas.editar")`; `clientas` con `filterOptions` por el alcance de quien edita
  y `admin.condition` solo con `alcance: "asignadas"`.
- Produces, en `reglasDePersonas.ts` (corren en create y update después de los de la tarea 5; en
  un `create` cuyo `req` está en `ALTAS_DEL_PRIMER_USUARIO` no corren las reglas 3 y 10; nunca se
  mira `req.context`):
  ```ts
  export const validarCombinacion: CollectionBeforeChangeHook; // ValidationError
  export const repartirSoloLoQueCabe: CollectionBeforeChangeHook; // regla 3, PermisoDenegado
  export const respetarElTope: CollectionBeforeChangeHook; // regla 10, ValidationError en "clientas"
  export const noDejarSinDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook }; // regla 4, antes
  export const comprobarDuenosDespues: { cambio: CollectionAfterChangeHook; borrado: CollectionAfterDeleteHook }; // regla 4, después (R9)
  ```
  - `validarCombinacion`: un perfil de otro tipo que la persona, en `perfiles`; una persona de
    clienta con `alcance: "todas"`, en `alcance`; tener el perfil de clave `CLAVE_DUENO_AXS` sin
    `alcance: "todas"`, en `alcance`.
  - `repartirSoloLoQueCabe`, solo si cambió `perfiles`, `alcance` o `clientas` (al crear, contra
    nada). Actor de sistema exento; sin persona, `PermisoDenegado`. Si cambió `perfiles`:
    `exigir(req, "personas.asignarPerfiles")` (así vale también con `overrideAccess`), y por cada
    perfil que se suma o se quita, `puedeRepartir(actor, perfil, clientas)` con `clientas` = las de
    la persona antes y después del cambio, juntas; si no, `PermisoDenegado("Solo un dueño puede
    dar o quitar un perfil con permisos reservados: «<nombre del perfil>».")`. Alcance `todas`
    nuevo solo si el actor tiene `todas`; las clientas que se suman, dentro de `cubreClientas`; si
    no, `PermisoDenegado`. No compara los permisos del perfil con los del actor.
  - `respetarElTope`: por cada clienta C que se suma a una persona de tipo clienta, las personas
    de tipo clienta con C (sin contar a esta) más uno no pasan `maximoDePersonas`; si no, con
    `maximoDePersonas` = 1, "La clienta <nombre> ya tiene la persona que incluye su plan.", y con
    n mayor que 1, "La clienta <nombre> ya tiene las <n> personas que incluye su plan.". Vale
    también para Axs; el actor de sistema queda exento.
  - `noDejarSinDuenos`: si la persona tenía el perfil de `CLAVE_DUENO_AXS` y deja de tenerlo (o
    se la borra), tiene que quedar otra con él. Por cada clienta C en la que era Dueña (perfil de
    `CLAVE_DUENA_CLIENTA` y C asignada) y deja de serlo (pierde el perfil o la clienta, o se la
    borra), tiene que quedar otra persona de tipo clienta Dueña con C. Al editar,
    `ValidationError` ("Tiene que quedar al menos una persona con el perfil «<nombre>»." y "La
    clienta <nombre> no puede quedarse sin una persona con el perfil «<nombre>»."); al borrar,
    `ReglaIncumplida` con el mismo texto. El nombre del perfil se lee de la base. Borrar una
    clienta no pasa por acá: las filas de `usuarios_rels` se van solas.
  - `comprobarDuenosDespues` (R9): después del cambio o del borrado, dentro de la misma
    transacción, vuelve a contar con `req`: tiene que quedar al menos una persona con el perfil de
    `CLAVE_DUENO_AXS`, y cada clienta que tenía Dueña antes de la operación tiene que seguir con al
    menos una; si no, lanza `ReglaIncumplida` con los textos de `noDejarSinDuenos`, para que la
    transacción se revierta. Así un borrado o una edición masiva (Payload corre los hooks de todos
    los documentos antes de borrar) no se lleva juntos a los últimos dueños. El implementador
    comprueba en las fuentes de Payload 3.93.0 que un error en `afterChange`/`afterDelete` de una
    operación masiva revierte la operación entera; si un error por documento no la revierte, lo
    anota en `decisiones.md` y hace que la operación falle entera, y los dos tests masivos de
    abajo lo prueban. Actor de sistema exento. **Límite conocido:** dos peticiones separadas y
    simultáneas pueden dejar sin dueños; se recupera con `permisos:adoptar` (tarea 9).

- [x] **Step 1: Tests, en rojo** (`asignaciones.test.ts`, cada uno con sus clientas). Cada rechazo
  comprueba que la persona quedó igual o que no se creó. "El gestor" es `crearGestorDePerfiles()`.
  - Regla 3, permisos: `quien asigna perfiles da un perfil normal aunque no tenga sus permisos`
    (el gestor, sin `fotos.*`, le da Editora a una persona de una clienta: 200);
    `solo un dueño da un perfil con un permiso reservado` (el gestor le da a esa persona un
    perfil de clienta con `[personas.asignarPerfiles]`: 403; quitarle uno así, también 403);
    `nadie se cambia sus propios perfiles` (el gestor, por HTTP, se suma un perfil normal a sí
    mismo: 403; en la tarea 5 esta traba solo se alcanzaba con la API local);
    `una dueña da un perfil con personas.asignarPerfiles a una persona de su clienta` (200;
    clienta con tope 5) `y no a una persona que tiene una clienta fuera de las suyas` (403; esa
    persona la frena también `cubrePersona`, y `puedeRepartir` queda aislado en el test del motor);
    `el dueño de Axs da el perfil dueña y el perfil dueño de Axs` (200);
    `sin personas.asignarPerfiles no se cambian perfiles, ni con la API local sin reglas` (una
    persona con `personas.editar` y sin `personas.asignarPerfiles`, `overrideAccess: true`:
    `Forbidden`; aísla el `exigir` del hook, porque por HTTP lo frena antes el acceso de campo);
    `con la API local sin reglas, el gestor no da un perfil con reservados` (`Forbidden`, Foco 1);
    `con la API local sin reglas, una editora no puede darle el perfil dueña ni alcance todas a
    otra persona` (`Forbidden`, Foco 1).
  - Regla 3, alcance y clientas: `nadie da un alcance mayor que el suyo`; `nadie da una clienta
    que no tiene`; `quitarle perfiles normales o clientas a quien se administra está permitido`.
  - Combinaciones: `un perfil de tipo axs no se asigna a una persona de clienta`; `una persona de
    clienta no puede tener alcance todas`; `el perfil protegido de Axs exige alcance todas`. Todos
    400, cada uno con el mensaje de `validarCombinacion` (aísla al hook). Aparte, `filterOptions`
    de `perfiles` y de `clientas` llamados directo dan el filtro por tipo y por alcance (aísla la
    segunda barrera).
  - Regla 10: `con el tope en 1, la dueña no puede sumar a nadie a su clienta, ni sin clientas`
    (400 con "La clienta <nombre> ya tiene la persona que incluye su plan."; sin clientas, 400 por
    R1; nadie creado); `con el tope en 1, Axs tampoco suma una segunda persona`; `al subir el tope
    a 2, la dueña suma a una persona y no a una tercera` (201 y después 400 con "ya tiene las 2
    personas"); `la gente de Axs no cuenta para el tope`; `pasar a una persona a una clienta llena
    también se rechaza`.
  - Regla 4 por clienta: `una clienta con dueña no se queda sin ninguna: no se borra a la
    última` (400), `ni se le quita el perfil`, `ni se le quita esa clienta`, también `con la API
    local sin reglas` (como dueño de Axs); `con dos dueñas, se puede quitar a una`; `una clienta
    recién creada todavía no tiene dueña y recibe la primera`; `borrar una clienta deja a sus
    personas sin clientas, como antes`; `un borrado masivo no se lleva a las dos últimas dueñas de
    una clienta` (`DELETE /api/usuarios?where[id][in]=<a>,<b>` como dueño de Axs: las dos siguen);
    `una edición masiva no les quita el perfil a las dos últimas dueñas` (`PATCH` masivo con
    `perfiles: []`: las dos siguen siendo Dueña). Los dos masivos aíslan a
    `comprobarDuenosDespues`.
- [x] **Step 2: El último dueño, en rojo** (`ultimo-dueno.test.ts`, un archivo aparte para que
  haya un solo dueño). Empieza comprobando que hay exactamente una persona con el perfil de
  `CLAVE_DUENO_AXS`. Con las dos trabas y los reservados, el único camino que llega a la regla 4
  sin el actor de sistema es borrarse a sí mismo o un dueño que no está en la base:
  - `no se puede borrar a la última persona con el perfil protegido de Axs`: el dueño se borra a
    sí mismo por HTTP (400) y con la API local sin reglas (`ReglaIncumplida`).
  - `ni quitarle el perfil`: con la API local sin reglas y como `user` un dueño de Axs armado a
    mano (perfiles poblados, un `id` que no existe en la base): `ValidationError` con el texto de
    la regla 4 (aísla a `noDejarSinDuenos`). Por HTTP, el dueño quitándose su propio perfil da 403
    por la traba sobre sí mismo.
  - `ni bajarle el alcance`: lo frena `validarCombinacion` (400 en `alcance`), no la regla 4.
  - el último test suma un segundo dueño (el primero se lo da por HTTP) y entonces el segundo sí
    le quita el perfil al primero.
- [x] **Step 3: Nadie termina pudiendo más que antes** (en `migracion-de-perfiles.test.ts`): `la
  dueña migrada no puede crear a nadie en su clienta ni sin clientas` (400 por el tope; 400 por
  R1); `la dueña migrada no puede borrarse a sí misma` (400 por la regla 4); `las dos dueñas
  migradas de una misma clienta pueden borrarse entre sí` (fija lo que produce D5; DP15: si
  Fabricio decide otra cosa, cambia este test).
- [x] **Step 4: Caso por permiso:** `personas.asignarPerfiles` (clienta; `PATCH` de la compañera
  con un perfil normal del caso con `[personas.ver]`; sin el permiso el campo se descarta y los
  perfiles no cambian). Para este caso, 200 con los perfiles sin cambiar cuenta como rechazo
  (`intentar` devuelve `false` y no lanza): es lo que hace Payload con un campo sin acceso.
- [x] **Step 5: Correrlos y verlos fallar.**
- [x] **Step 6: Implementar.**
- [x] **Step 7: Suite completa.**
- [x] **Step 8: Validar cada regla rompiéndola:** cada combinación, cada condición de
  `repartirSoloLoQueCabe` (el `exigir`, `puedeRepartir` al sumar y al quitar, el alcance, las
  clientas), el reparto partido de `administrarSoloAQuienCabe` (`cubrePersona` en vez de
  `puedeAdministrar` para un cambio de correo: falla un test de la tarea 5), `cubrePersona` en
  `defenderElAlta`, el tope (al crear y al editar, el no contar a Axs y el singular del mensaje),
  cada caso de la regla 4 (borrar, quitar perfil, quitar clienta), `comprobarDuenosDespues` (con
  el masivo), la exención del primer usuario y la del actor de sistema.
- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): asignar perfiles y alcance, con el tope de personas y los dueños protegidos`

---

### Task 8: Registro de cambios

**Files:**
- Modify: `apps/cms/src/collections/CambiosDeAcceso.ts`, `Perfiles.ts`, `Usuarios.ts`
- Create: `apps/cms/src/collections/registroDeCambios.ts`
- Create: `apps/cms/tests/integracion/registro-de-cambios.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`

**Interfaces:**
- Consumes: `regla`, `ocultarSinPermiso`, `esActorDeSistema`, `PermisoDenegado`.
- Produces, en `registroDeCambios.ts`:
  `anotarCambio(req: PayloadRequest, entrada: { accion: AccionDeRegistro; perfil?: number; persona?: number; antes: unknown; despues: unknown }): Promise<void>`
  (API local, `overrideAccess`, mismo `req`; `autor` es la persona que opera, o vacío y
  `porSistema: true` con el actor de sistema). Además copia como texto (DP13, R10)
  `correoDelAutor` (el de quien opera; con el actor de sistema, `ACTOR_DE_SISTEMA.email`),
  `correoDeLaPersona` (si hay `persona`) y `nombreDelPerfil` (si hay `perfil`), leídos en el
  momento del cambio, porque las relaciones quedan vacías cuando se borra el documento. En
  `perfilBorrado`, `perfil` queda vacío (la fila ya no existe en la transacción) y
  `nombreDelPerfil` lo nombra. `AccionDeRegistro` es la unión de los cinco valores de `accion`
  (DP13), exportada desde el mismo archivo.
- Produces: acceso de `cambios-de-acceso`: `read: regla("registro.ver")`, `create`, `update` y
  `delete` `() => false`, `admin.hidden: ocultarSinPermiso("registro.ver")`. Hooks: al editar y
  al borrar, `PermisoDenegado("El registro de cambios no se edita ni se borra.")` siempre, sin
  exentos.
- Produces: `afterChange`/`afterDelete` de `perfiles` anotan `perfilCreado`, `perfilEditado` y
  `perfilBorrado` (`nombre`, `tipo`, `permisos` antes y después). `afterChange` de `usuarios`
  anota `perfilesDePersona` si cambiaron los perfiles (al crear, si tiene alguno) y
  `alcanceDePersona` si cambiaron `alcance` o `clientas`.

- [x] **Step 1: Tests, en rojo** (`registro-de-cambios.test.ts`).
  - `crear un perfil deja quién, cuándo y qué`: `autor` es quien lo creó, `createdAt` es de ese
    momento, `despues.permisos` son los guardados.
  - `editar un perfil deja su entrada` y `borrar un perfil deja su entrada`.
  - `cambiar los perfiles de una persona deja su entrada`, con los ids de antes y de después.
  - `cambiar el alcance o las clientas de una persona deja su entrada`.
  - `cambiar solo el correo no deja entrada`.
  - `lo que hace el actor de sistema queda anotado como del sistema`.
  - `la entrada sigue diciendo quién y a quién después de borrarlos`: el dueño le cambia los
    perfiles a una persona; se borra a la persona y después al autor (con un segundo dueño para
    la regla 4); la entrada conserva `correoDelAutor` y `correoDeLaPersona` aunque `autor` y
    `persona` queden vacíos.
  - `borrar un perfil deja su nombre en la entrada`: `perfilBorrado` con `nombreDelPerfil` y
    `perfil` vacío.
  - `el menú oculta el Registro a quien no tiene registro.ver`: `admin.hidden` llamado directo.
  - `un cambio rechazado no deja entrada`.
  - `nadie edita ni borra una entrada, ni por la API ni con la API local sin reglas`: `PATCH` y
    `DELETE` como dueño dan 403; `payload.update`/`delete` con `overrideAccess: true` lanzan
    `Forbidden`; la entrada sigue igual.
  - `nadie crea entradas por la API`: `POST` da 403.
- [x] **Step 2: Caso por permiso:** `registro.ver` (axs; `GET /api/cambios-de-acceso` da 200).
  Con eso `PENDIENTES` queda vacía: se borra, `CASOS` pasa a `Record<ClavePermiso,
  CasoDePermiso>` y el test de control pasa a llamarse `cada permiso del catálogo tiene su par de
  tests` (claves de `CASOS` igual a `CATALOGO.claves()`).
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.**
- [x] **Step 5: Suite completa.** Comprobar además que sumar una clave falsa al catálogo hace
  fallar el test de control, y quitarla.
- [x] **Step 6: Validar cada regla rompiéndola:** cada una de las cinco anotaciones, el autor, los
  tres textos copiados, el rechazo al editar y al borrar, el acceso de lectura y `admin.hidden`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): registro de cambios de acceso`

---

### Task 9: Contraer: se van `rol` y `clienta`

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`, `apps/cms/src/seed/sabrina.ts` (si queda algún
  rastro)
- Create: `apps/cms/src/migrations/<fecha>_quitar_rol_y_clienta.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Modify: `apps/cms/tests/integracion/migracion-de-perfiles.test.ts`
- Create: `apps/cms/src/scripts/adoptarPermisos.ts` (la función), `apps/cms/src/scripts/adoptar.ts`
  (el punto de entrada de `payload run`)
- Modify: `apps/cms/package.json` (script `permisos:adoptar`)
- Create: `apps/cms/tests/integracion/adoptar-permisos.test.ts`

**Interfaces:**
- Consumes: todo lo anterior. Ningún test existente cambia en esta tarea.
- Produces: `usuarios` sin `rol` ni `clienta`; `Usuario` en `payload-types.ts` sin esos campos. El
  `down()` de la migración rearma las columnas y sus datos (DP12).
- Produces, en `fabricas.ts` (R6):
  ```ts
  export async function leerUsuariosConElEsquemaAnterior(): Promise<Array<{ email: string; administra: boolean; clienta: number | null }>>; // SQL crudo; traduce rol a administra
  ```
- Produces (DP18), en `src/scripts/adoptarPermisos.ts`:
  ```ts
  export interface ResultadoDeAdopcion { perfilesCreados: string[]; dueno: string; sinPerfiles: string[] } // nombres creados, correo del dueño, correos sin perfiles
  export async function adoptarPermisos(payload: Payload, correo: string): Promise<ResultadoDeAdopcion>; // lanza Error
  ```
  Todo con la API local, `overrideAccess: true` y `user: ACTOR_DE_SISTEMA` (exento de los hooks),
  en este orden: (1) si no existe el perfil de `CLAVE_DUENO_AXS` o el de `CLAVE_DUENA_CLIENTA`,
  lo crea con su `nombre`, `tipo`, `protegido: true`, `clave` y `permisos: []`; (2) si no existe
  ningún perfil sin proteger, crea Editora con sus 11 permisos (los de la tabla "Perfiles
  iniciales"); (3) busca a la persona por `correo`: si no está, `Error("No hay ninguna persona con
  el correo <correo>.")`; le deja `tipo: "axs"`, `alcance: "todas"`, sus perfiles de tipo `axs`
  más el dueño de Axs (los de tipo `clienta` se van, porque no caben en una persona de Axs) y sus
  clientas como estaban; (4) devuelve los correos de las personas que quedan sin ningún perfil.
  Correrla dos veces deja lo mismo. Es el único archivo de `src`, fuera de las migraciones, que
  escribe los nombres de los perfiles iniciales.
- Produces: `src/scripts/adoptar.ts` lee `--dueno <correo>` de los argumentos, llama a
  `adoptarPermisos` con `getPayload`, imprime el resultado (los perfiles creados, el dueño y la
  lista de personas sin perfiles) y sale con 0; sin `--dueno`, "Falta --dueno <correo>." y sale
  con 1; si `adoptarPermisos` lanza, imprime el mensaje y sale con 1. Como `seed/index.ts`, espera
  a `main()` con `await` (si no, `payload run` termina antes). En `package.json`:
  `"permisos:adoptar": "payload run src/scripts/adoptar.ts"`. El implementador comprueba en las
  fuentes de Payload 3.93.0 cómo `payload run` le pasa los argumentos al script, y deja en la
  cabecera de `adoptar.ts` la línea exacta que se escribe, por ejemplo
  `DATABASE_URI=... PAYLOAD_SECRET=... pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`.
  No lo importa ningún archivo de `src/app` ni `payload.config.ts`: no tiene ruta HTTP.

- [x] **Step 1: Tests, en rojo**, en `migracion-de-perfiles.test.ts`: `la base ya no tiene rol
  ni clienta en las personas` (`information_schema.columns` de `usuarios` sin `rol` ni
  `clienta_id`, y sin el tipo `enum_usuarios_rol`) y `revertir la contracción rearma rol y clienta
  desde el modelo nuevo` (tras el `down()` de esta migración, `leerUsuariosConElEsquemaAnterior()`
  da al dueño con `administra: true` y a la editora de C1 con `administra: false` y `clienta` C1;
  el test no escribe ningún nombre de rol; después vuelve a aplicarla).
- [x] **Step 2: Tests de la adopción, en rojo** (`adoptar-permisos.test.ts`; la base es del
  archivo, así que puede borrar perfiles):
  - `le da el perfil dueño de Axs con alcance todas a la persona del correo`: una persona de
    clienta sin perfiles, con una clienta; después `accesoDe` es `{ tipo: "axs", alcance:
    "todas", perfiles: [dueño de Axs], clientas: [la suya] }` y con su token `POST /api/clientas`
    da 201.
  - `informa a las personas que quedan sin perfiles`: dos personas sin perfiles; `sinPerfiles`
    trae sus dos correos y no el del dueño.
  - `sin perfiles en la base, vuelve a crear los iniciales`: borra todos los perfiles por SQL;
    `perfilesCreados` y los perfiles guardados son, campo por campo, `PERFILES_INICIALES_ESPERADOS`.
  - `si ya hay un perfil sin proteger, no crea Editora`.
  - `correrla dos veces deja lo mismo`: el segundo resultado no crea nada y los datos no cambian.
  - `un correo que no existe falla con su mensaje`, sin cambiar nada.
  - `sin los perfiles dueños, nadie recibe permisos de más`: borrado el perfil dueño de Axs por
    SQL, quien lo tenía recibe 403 en `GET /api/clientas` hasta correr la adopción.
- [x] **Step 3: Correrlos y verlos fallar.**
- [x] **Step 4: Implementar.** Quitar los campos, generar la migración con `payload migrate:create
  quitar_rol_y_clienta`, escribir a mano el relleno del `down()`, regenerar los tipos y seguir los
  errores de `pnpm typecheck` hasta las fábricas (que dejan de escribir `rol` y `clienta`).
  Escribir `adoptarPermisos.ts`, `adoptar.ts` y el script de `package.json`.
- [x] **Step 5: Suite completa.** El test de migración baja y sube ahora las tres migraciones del
  cambio.
- [x] **Step 6: Comprobaciones de la regla de oro** (comillas simples alrededor de los patrones y
  de `--include`, para que zsh no los expanda):
  - `grep -rnE 'super_admin|tenant_editor' apps/cms/src apps/cms/tests`: solo en
    `apps/cms/src/migrations/` y en `cargarUsuariosConElEsquemaAnterior` y
    `leerUsuariosConElEsquemaAnterior` de `fabricas.ts`.
  - `grep -rnw 'rol' apps/cms/src --include='*.ts'`: fuera de `src/migrations/`, solo el `rol` de
    los testimonios (el cargo de quien da el testimonio, no un permiso): el campo en
    `globals/SitioSabrina.ts`, su carga en `seed/sabrina.ts`, el DTO en
    `app/api/sitios/sabrina/route.ts` y sus tipos en `payload-types.ts`. Ninguno en `usuarios` ni
    en una regla de acceso.
  - `grep -rnE 'Dueño de Axs|"Dueña"|"Editora"' apps/cms/src apps/cms/tests`: solo
    migraciones, `scripts/adoptarPermisos.ts` y `fabricas.ts`.
  - `grep -rnE 'id === 0|id: 0' apps/cms/src`: solo `permisos/actorDeSistema.ts` y las
    migraciones viejas (`PERSONA_DE_SISTEMA` usa `ACTOR_DE_SISTEMA.id`).
  - `grep -rn 'scripts/' apps/cms/src/app apps/cms/payload.config.ts`: sin resultados.
- [x] **Step 7: Validar rompiendo:** el relleno del `down()` (sin él, falla su test), y en
  `adoptarPermisos` cada paso: crear los protegidos, la condición de Editora, el tipo y el alcance
  del dueño, quitar los perfiles de tipo clienta, la lista de personas sin perfiles.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(cms): quitar rol y clienta de las personas, con el comando permisos:adoptar`

---

### Task 10: Verificación de punta a punta

**Files:** ninguno del repo, salvo arreglos que la verificación destape (cada uno con su test y
su commit).

- [x] **Step 1: Migraciones sobre una copia de la base del desarrollador.** Copiar `axs_cms` a
  `axs_verif_perfiles` con `pg_dump` (sin escribir en el origen), pasarla a historial de
  migraciones con la receta del cierre de `2026-11-chore-actualizar-dependencias`, y aplicar las
  tres migraciones nuevas. Persona por persona, anotar `tipo`, `alcance`, `perfiles` y `clientas`
  y comprobar con peticiones qué puede y qué no, con los mismos casos del test de migración.
  Revertir y volver a aplicar: queda igual.
- [x] **Step 2: El panel en el navegador**, con el CMS en modo producción contra la copia
  (`DATABASE_URI` en la línea de comando):
  - como dueño de Axs: crear un perfil (los requeridos se suman solos), asignarlo, subir el tope de
    una clienta, ver el registro de cambios;
  - como una persona con el perfil Editora: el menú no muestra Personas, Perfiles ni Registro;
    cambia su correo y su clave; no ve a nadie más;
  - como Dueña con el tope en 2: crea a una persona, le asigna Editora, la desbloquea; no puede
    sumar una tercera;
  - en la lista de permisos de un perfil, los cinco reservados se leen como reservados;
  - como alguien de Axs con un perfil de gestión (con `perfiles.crear`, `perfiles.editar` y
    `personas.asignarPerfiles`, sin `fotos.*`): crea un perfil con `fotos.*` y lo asigna; no
    puede sumarle un reservado, ni editar un perfil que tiene, ni cambiarse sus perfiles;
  - capturas y consola sin errores.
- [x] **Step 3: Primer registro** en una base `axs_verif_vacia` armada con las migraciones: la
  pantalla de crear el primer usuario deja a esa persona como dueña de Axs y con el panel completo.
- [x] **Step 3b: La base del desarrollador con `push` y `permisos:adoptar`** (R3, DP18). Copiar
  `axs_cms` a `axs_verif_push` con `pg_dump` (sin escribir en el origen y sin pasarla a
  migraciones). Levantar el CMS en modo desarrollo contra la copia (`DATABASE_URI` en la línea de
  comando) para que `push` aplique el esquema nuevo, como le va a pasar a la base real; anotar si
  `push` pide confirmar algo y qué. Comprobar que las personas quedan sin perfiles y que el dueño
  no puede nada (403 en `GET /api/clientas`). Correr `permisos:adoptar --dueno <correo del dueño>`
  con la línea de la cabecera de `adoptar.ts`: el dueño entra con el panel completo, los perfiles
  iniciales existen y la salida lista a las personas sin perfiles. Correrlo otra vez: no cambia
  nada. Esos pasos, probados, son "los pasos para el entorno local" del cierre. La base real
  `axs_cms` no se toca.
- [x] **Step 4: Romper las reglas a propósito sobre una copia** del código (un `git worktree` en
  un directorio temporal fuera del repo), una por una: cada regla de las tareas 3 a 9. La suite
  tiene que notar cada una. Anotar la tabla de reglas rotas y tests que fallaron.
  Hecho en la revisión final (2026-12-14): 524 reglas rotas, la suite notó 429 y 95 sobrevivieron.
  Las 33 reglas reales sin test tienen ahora el suyo; las otras 62 (20 cubiertas por otra barrera, 42
  redundantes o inalcanzables) quedan sin test por decisión (ver `README.md`, Cierre). La tabla está en
  el informe de la rotura de reglas, fuera de git.
- [x] **Step 5: Desmontar** las bases `axs_verif_*` (también `axs_verif_push`), el worktree y lo que se haya levantado, y
  comprobar que el entorno quedó como estaba.

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia
  (D22 de `2026-11-test-cms-suite`).
- [x] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [x] `decisiones.md` con las Decisiones del plan que se usaron (DP1 a DP18) y lo que la ejecución
  haya cambiado.
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido (DP15
  para que decida Fabricio; la lectura delegada de DP16 sobre la Dueña, a revisar por Fabricio; y
  la carrera entre dos peticiones separadas y simultáneas a los últimos dueños, que este cambio no
  bloquea y se recupera con `permisos:adoptar`), lo que no se pudo construir como estaba escrito y
  los pasos para el entorno local (los del paso 3b de la tarea 10: dejar que `push` aplique el
  esquema y correr `permisos:adoptar --dueno <correo>`). Esos pasos cambiaron en la ejecución: los
  vigentes son los de la cabecera de `apps/cms/src/scripts/quitar.ts`, y el README los remite ahí.
- [x] `docs/arquitectura/overview.md` al día: el motor de permisos, las colecciones `perfiles` y
  `cambios-de-acceso`, los campos nuevos de `usuarios` y `clientas`, y el proyecto 2 cerrado en el
  roadmap.
