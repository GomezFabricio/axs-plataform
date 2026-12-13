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
- **Ninguna regla de acceso pregunta por un rol ni por el nombre de un perfil.** Las dos únicas
  referencias a perfiles concretos son las reglas de los dueños, por `CLAVE_DUENO_AXS` y
  `CLAVE_DUENA_CLIENTA`.
- **Toda decisión de acceso pasa por `permisos/acceso.ts`** (colecciones, campos, global,
  `admin.hidden`) o, en los hooks, por `resolverPersona`/`personaDe` más las funciones del motor.
  Ningún archivo compara `req.user.rol` ni un id fijo.
- **El motor no importa Payload:** `permisos/tipos.ts`, `catalogo.ts`, `motor.ts`,
  `perfilesDuenos.ts` y `permisos/modulos/` no importan nada de `payload` ni de `@payloadcms/*`.
- **Los hooks de las reglas que comparan el antes y el después corren para todos**, también con
  `overrideAccess: true`. El único exento es `ACTOR_DE_SISTEMA`, reconocido **por referencia**,
  nunca por id ni por forma.
- En los tests, los nombres de perfil (y los de rol mientras existan) aparecen solo en
  `apps/cms/tests/soporte/fabricas.ts`. En `src`, solo en las migraciones.
- Toda vista propia del panel que se sume después comprueba su permiso ella misma (Payload no lo
  hace). Este cambio no suma vistas propias.
- Test primero en todo. Cada test nuevo se ve fallar antes del código. Cada regla se valida
  además rompiéndola a mano, viendo fallar al menos un test que la nombra y restaurando: una regla
  por ciclo. Los tests que editan o borran crean sus propios datos.
- La suite se corre con `pnpm test` desde la raíz, con el Postgres local levantado. La salida de
  Vitest se filtra con `grep -a`. Un archivo suelto:
  `pnpm --filter @axs/cms exec vitest run tests/<ruta>`.
- No se lee ningún archivo `.env`. Las variables que haga falta pasar van en la línea de comando.
- No se escribe en las bases `axs_cms` ni `axs_cms_baseline`, ni en `apps/cms/media`. **La base
  del desarrollador no se migra nunca** (la maneja `push`). No se tocan los contenedores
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
   perfil o esa clienta), también con la API local sin reglas. Tareas 5 y 7.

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
  alcance `todas`). Una persona inactiva no puede nada, ni leerse a sí misma por la colección (el
  `/api/usuarios/me` de Payload sigue respondiendo). Una regla con la lista de clientas vacía
  devuelve `false`, nunca `{ in: [] }`.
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
- **DP11.** En `usuarios`, un cambio sin persona (sin `user` y sin actor de sistema) pasa solo si
  no toca `email`, `password`, `tipo`, `perfiles`, `alcance` ni `clientas` (así funciona pedir
  recuperar la clave). El alta sin persona en una base vacía nace dueño de Axs aunque pida otra
  cosa, y queda exenta de las reglas 3 y 10.
- **DP12.** La migración de datos es aparte de la de esquema, en SQL a mano. El `down()` de la
  contracción rearma `rol` y `clienta` desde el modelo nuevo (dueño de Axs pasa a `super_admin`;
  la primera clienta asignada pasa a `clienta`), para que volver atrás no deje a nadie afuera.
- **DP13.** El registro de cambios guarda `accion` (`perfilCreado`, `perfilEditado`,
  `perfilBorrado`, `perfilesDePersona`, `alcanceDePersona`), `autor`, `porSistema`, `perfil`,
  `persona`, `antes` y `despues`; el cuándo es `createdAt`.
- **DP14.** Tests por permiso: "sin el permiso" es un perfil con todas las claves del tipo salvo
  esa y las que la requieren; "con el permiso" es un perfil con solo esa clave.
- **DP15.** Una clienta con dos usuarias queda con dos dueñas (lo aprobado en D5), y cada una puede
  editar y borrar a la otra. El diseño dice a la vez que nadie termina pudiendo más que antes. El
  plan sigue D5, lo fija con un test (tarea 7) y lo deja para que decida Fabricio.

## Catálogo inicial (el de `diseño.md`, sección 3)

| Clave | Nivel | Requiere |
|---|---|---|
| `clientas.ver` | clienta | |
| `clientas.crear`, `clientas.editar`, `clientas.borrar` | plataforma | `clientas.ver` |
| `personas.ver` | clienta | |
| `personas.crear`, `personas.editar`, `personas.borrar` | clienta | `personas.ver` |
| `personas.asignarPerfiles` | clienta | `personas.editar`, `perfiles.ver` (DP1) |
| `perfiles.ver` | clienta | |
| `perfiles.crear`, `perfiles.editar`, `perfiles.borrar` | plataforma | `perfiles.ver` |
| `fotos.ver` | clienta | |
| `fotos.subir`, `fotos.editar`, `fotos.borrar` | clienta | `fotos.ver` |
| `videos.ver` | clienta | |
| `videos.subir`, `videos.editar`, `videos.borrar` | clienta | `videos.ver` |
| `sitio.ver` | clienta | |
| `sitio.editar` | clienta | `sitio.ver`, `fotos.ver`, `videos.ver` |
| `registro.ver` | plataforma | |

24 claves: 17 de nivel clienta y 7 de plataforma.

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
  export interface Permiso { clave: string; etiqueta: string; descripcion: string; nivel: Nivel; requiere: readonly string[] }
  export interface PerfilDePersona { tipo: TipoDePersona; clave: string | null; permisos: readonly string[] }
  export interface Persona { id: number; tipo: TipoDePersona; alcance: Alcance; clientas: readonly number[]; perfiles: readonly PerfilDePersona[] }
  export type FiltroDeClientas = { todas: true } | { todas: false; ids: readonly number[] };
  ```
- Produces: cada módulo exporta su lista `as const satisfies readonly Permiso[]`:
  `PERMISOS_CLIENTAS`, `PERMISOS_PERSONAS`, `PERMISOS_PERFILES`, `PERMISOS_FOTOS`,
  `PERMISOS_VIDEOS`, `PERMISOS_SITIO`, `PERMISOS_REGISTRO`.
- Produces, en `catalogo.ts`:
  ```ts
  export type ClavePermiso = (typeof PERMISOS_CLIENTAS)[number]["clave"] | /* ... un término por módulo */;
  export interface Catalogo { readonly permisos: ReadonlyMap<string, Permiso>; claves(): string[]; delNivel(nivel: Nivel): string[] }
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
  export function permisosQueSobran(actor: Persona, claves: Iterable<string>): ClavePermiso[];   // ordenadas
  export function cubreClientas(actor: Persona, alcance: Alcance, clientas: readonly number[]): boolean;
  export function puedeAdministrar(actor: Persona, objetivo: Persona): boolean;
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
- `puedeAdministrar`: falso si el actor es de tipo `clienta` y el objetivo de tipo `axs`; si no,
  `cubreClientas(actor, objetivo.alcance, objetivo.clientas)` y `permisosQueSobran(actor,
  permisosEfectivos(objetivo))` vacío. No mira si el actor tiene el permiso de la acción.

- [ ] **Step 1: Tests del catálogo, en rojo** (`catalogo.test.ts`).
  - `tiene exactamente las 24 claves del diseño`: `CATALOGO.claves().sort()` igual a la tabla.
  - `cada clave tiene el nivel del diseño`: `delNivel("plataforma")` es `clientas.crear`,
    `clientas.editar`, `clientas.borrar`, `perfiles.crear`, `perfiles.editar`, `perfiles.borrar`,
    `registro.ver`; las otras 17 son de nivel clienta.
  - `cada permiso requiere lo que dice la tabla`: igualdad con la tabla de arriba.
  - `falla al armarse con dos permisos de la misma clave`: `armarCatalogo` con `fotos.subir` dos
    veces lanza `/Permiso duplicado: fotos.subir/`.
  - `falla al armarse con un requiere que no existe`: lanza
    `/fotos.subir requiere fotos.verr, que no existe/`.
  - `falla si un permiso de nivel clienta requiere uno de plataforma` (DP1).
  - `cada permiso tiene etiqueta y descripción, sin em-dash`.

- [ ] **Step 2: Tests del motor, en rojo** (`motor.test.ts`, con un ayudante local que arma una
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

- [ ] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms exec vitest run tests/unitarios/permisos`
  Expected: FAIL, los módulos no existen.

- [ ] **Step 4: Implementar** los archivos de la lista con las firmas de arriba. Etiquetas y
  descripciones en español, claras para quien lee el panel, a elección de quien implementa.
  `armarCatalogo` arma el mapa y valida al cargar; el cierre de `requiere` tolera ciclos.

- [ ] **Step 5: Verde y suite completa.** Run: `pnpm test`. Expected: todo en verde.

- [ ] **Step 6: El motor no importa Payload.**
  Run: `grep -rnE "from \"(payload|@payloadcms)" apps/cms/src/permisos/tipos.ts apps/cms/src/permisos/catalogo.ts apps/cms/src/permisos/motor.ts apps/cms/src/permisos/perfilesDuenos.ts apps/cms/src/permisos/modulos`
  Expected: sin resultados.

- [ ] **Step 7: Validar cada regla rompiéndola**, un ciclo por regla: duplicado, requiere
  inexistente, nivel del requiere, (a), (b), (c), (d) y (e) de `permisosEfectivos`, la persona de
  clienta en `filtroDeClientas`, `estaActiva`, `cubreClientas` y cada condición de
  `puedeAdministrar`.

- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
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
  opciones `CATALOGO` con `value: clave` y `label: etiqueta`; DP3), `protegido` (checkbox, por
  defecto `false`), `clave` (texto, único, opcional). Acceso: todo `() => false` y
  `admin.hidden: true` hasta la tarea 6.
- Produces: colección `cambios-de-acceso` (tipo `CambiosDeAcceso`, `labels: { singular: "Cambio
  de acceso", plural: "Registro de cambios" }`) con los campos de DP13: `accion` (select,
  obligatorio), `autor` (relación a `usuarios`), `porSistema` (checkbox), `perfil` (relación a
  `perfiles`), `persona` (relación a `usuarios`), `antes` y `despues` (json). Acceso todo
  `() => false` y `admin.hidden: true` hasta la tarea 8.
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
  export async function crearPerfil(opciones: { tipo: TipoDePersona; permisos: ClavePermiso[]; nombre?: string }): Promise<Perfil>;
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
  primera de la lista. `cargarUsuariosConElEsquemaAnterior` es el único lugar de los tests que
  escribe `super_admin` y `tenant_editor` en SQL.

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

- [ ] **Step 1: Test de la migración, en rojo** (`migracion-de-perfiles.test.ts`). Un `beforeAll`:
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
  - `los tres perfiles iniciales quedan como dice el diseño`: la tabla de arriba, campo por campo.
  - `la migración no escribe en el registro de cambios`: 0 filas en `cambios_de_acceso`.
  - `revertir y volver a aplicar deja lo mismo`: último del archivo; repite el `down`/`up` del
    cambio y compara `accesoDe` de todas las personas antes y después.

- [ ] **Step 2: Correrlo y verlo fallar.**
  Run: `pnpm --filter @axs/cms exec vitest run tests/integracion/migracion-de-perfiles.test.ts`

- [ ] **Step 3: Colecciones y campos** con las interfaces de arriba. `payload.config.ts` registra
  `Perfiles` y `CambiosDeAcceso`.

- [ ] **Step 4: Migración de esquema** (`payload migrate:create perfiles_y_alcance`), con los
  arreglos de las restricciones globales. Crea `perfiles`, `perfiles_permisos`, `cambios_de_acceso`,
  `usuarios_rels`, las columnas nuevas y las de `payload_locked_documents_rels`.

- [ ] **Step 5: Migración de datos** con el contenido de arriba, y su cabecera.

- [ ] **Step 6: Fábricas** con las interfaces de arriba. Ningún test existente cambia.

- [ ] **Step 7: Verde y suite completa.** Run: `pnpm test`. Todos los tests de antes siguen
  pasando sin cambiar ninguna comprobación; `arnes.test.ts` ve las dos migraciones nuevas.

- [ ] **Step 8: Validar cada regla rompiéndola**, un ciclo por regla: cada uno de los cinco
  puntos de la migración de datos, la lista de Editora y el valor por defecto de
  `maximoDePersonas`.

- [ ] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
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
  export const PERSONA_DE_SISTEMA: Persona; // tipo axs, alcance todas, perfil con clave CLAVE_DUENO_AXS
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

`personaDe`: el actor de sistema da `PERSONA_DE_SISTEMA`; sin usuario, otra `collection`, o sin
`tipo` o `alcance`, da `null`; las clientas se leen como ids vengan pobladas o no; los perfiles se
usan si todos traen `tipo` y `permisos`, y si no se cargan con un solo
`payload.find({ collection: "perfiles", where: { id: { in } }, depth: 0, pagination: false,
overrideAccess: true, req })`. `resolverPersona` guarda la promesa en un `WeakMap` por `req` y la
recalcula si `req.user` cambió de objeto.

`regla(permiso, opciones)`, en este orden:
1. Sin persona o persona inactiva (`estaActiva`): `false`.
2. Sin el permiso: con `incluirPropio`, `{ id: { equals: persona.id } }`; si no, `false`.
3. Con el permiso y sin `campoClienta`: `true`.
4. Con `campoClienta`: filtro `todas` da `true`; si no, `{ [campoClienta]: { in: ids } }`.
   `incluirPropio` lo une con `or` a la propia persona; `campoTipo` le suma con `and`
   `{ [campoTipo]: { equals: "clienta" } }` cuando la persona es de tipo clienta (DP5);
   `sinProtegidos` le suma `{ protegido: { not_equals: true } }`.

- [ ] **Step 1: Tests de la persona, en rojo** (`persona.test.ts`).
  - `por REST, una editora lista solo su clienta`: `pedir("GET", "/api/clientas", { como })` da
    200 y solo su clienta.
  - `con los perfiles como ids decide lo mismo que con los perfiles poblados`: la misma editora
    por la API local con `perfiles` como ids lista lo mismo y no puede crear una clienta.
  - `con los perfiles como ids los carga una sola vez por operación`: `vi.spyOn(payload, "find")`
    durante un `find` de `clientas` con acceso activo: una sola llamada con `collection:
    "perfiles"`.
  - `una copia del actor de sistema no es el actor de sistema`: `esActorDeSistema({
    ...ACTOR_DE_SISTEMA })` es falso, y un `find` de `clientas` con esa copia y `overrideAccess:
    false` lanza `Forbidden`.
  - `un token firmado para el id del actor de sistema no da acceso`: `jwtSign` de `payload` con el
    secreto de la instancia y `{ id: 0, collection: "usuarios", email }` en `fieldsToSign`; `GET
    /api/clientas` con ese token da 403.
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
    dueño sí.

- [ ] **Step 2: El arnés de tests por permiso, en rojo** (`permisos-por-clave.test.ts`, DP14).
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

- [ ] **Step 3: Tests de la migración, en rojo**, en `migracion-de-perfiles.test.ts`:
  `el dueño migrado crea una clienta`, `la dueña migrada lista solo su clienta y no puede crear
  otra`, `quien era editora sin clienta no puede listar clientas`.

- [ ] **Step 4: Correrlos y verlos fallar.**

- [ ] **Step 5: Implementar** `actorDeSistema.ts`, `errores.ts`, `persona.ts` y `acceso.ts`. En
  `Clientas.ts`: `read: regla("clientas.ver", { campoClienta: "id" })`, `create`, `update` y
  `delete` con `clientas.crear`, `clientas.editar` y `clientas.borrar`; `maximoDePersonas` con
  `reglaDeCampo("clientas.crear")` al crear y `reglaDeCampo("clientas.editar")` al editar;
  `admin.hidden: ocultarSinPermiso("clientas.ver")`.

- [ ] **Step 6: Suite completa.** Run: `pnpm test`. Los tests de `aislamiento.test.ts` sobre
  clientas pasan sin cambios.

- [ ] **Step 7: Validar cada regla rompiéndola**, un ciclo por regla: la referencia del actor (se
  compara por id), el ids sueltos del resolvedor, la caché, cada paso de `regla`, la persona
  inactiva, el filtro por `id` de `clientas`, la exigencia de `todas` y el acceso de campo de
  `maximoDePersonas`.

- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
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
  `ACTOR_DE_SISTEMA` (tarea 3).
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
  archivo." y fuera del alcance "Esa clienta no está entre las asignadas.". Al editar, una
  clienta nueva fuera del alcance da el mismo error.
- Produces: `campoClientaDelArchivo` con `create` y `update` `eligeClienta()` y `filterOptions`
  con el alcance de la persona.
- Produces: el global con `read: reglaDeGlobal("sitio.ver", idClientaSabrina)` y
  `update: reglaDeGlobal("sitio.editar", idClientaSabrina)`; el vínculo por slug `sabrina` se
  mantiene hasta el proyecto 3.
- Produces: `admin.hidden` con `ocultarSinPermiso` de `fotos.ver`, `videos.ver` y `sitio.ver`.

- [ ] **Step 1: Tests de la regla 12 y de la entrega, en rojo** (`archivos-por-clienta.test.ts`).
  Cada rechazo comprueba que no quedó registro.
  - `quien trabaja para dos clientas elige de cuál es la foto que sube`: persona de tipo clienta
    con dos clientas y perfil Editora; `POST /api/medios` con `clienta: B` da 201 y queda en B.
  - `quien trabaja para dos clientas no puede subir una foto sin decir de cuál es`: 400.
  - `quien trabaja para dos clientas no puede subir una foto a una tercera`: 400.
  - `quien administra todas las clientas tiene que decir de cuál es el video`: 400 sin clienta y
    201 con clienta.
  - `quien trabaja para dos clientas no puede pasar una foto a una clienta que no tiene`: `PATCH`
    da 400 y la clienta no cambia.
  - `el archivo de una foto se entrega aunque quien lo pide tenga sesión de otra clienta` (DP8):
    `GET /api/medios/file/<archivo>` como la editora de otra clienta da 200.
- [ ] **Step 2: Casos por permiso, en rojo:** `fotos.ver` (`GET /api/medios` incluye la foto del
  caso), `fotos.subir`, `fotos.editar` (`textoAlternativo`), `fotos.borrar` (una foto que el sitio
  no usa), lo mismo para `videos.*`, `sitio.ver` (`GET /api/globals/sitio-sabrina` da 200) y
  `sitio.editar` (`POST /api/globals/sitio-sabrina` con `config.nombre` lo cambia), estos dos con
  `usaSitio: true`. El archivo corre la carga inicial en su `beforeAll` (tope de 120 segundos,
  como en `aislamiento.test.ts`). Salen de `PENDIENTES`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.** `seed/sabrina.ts` usa `ACTOR_DE_SISTEMA` en vez de
  `ACTOR_SISTEMA_CARGA_INICIAL`; su comentario conserva el porqué (la validación de
  `filterOptions` con acceso activo desde Payload 3.90) y deja de hablar de un rol. El comentario de
  cabecera del global deja de nombrar roles.
- [ ] **Step 5: Suite completa.** `medios.test.ts`, `videos.test.ts`, `aislamiento.test.ts`,
  `carga-inicial.test.ts` y `endpoint-sitio.test.ts` pasan sin cambiar ninguna comprobación.
- [ ] **Step 6: Validar cada regla rompiéndola:** `isReadingStaticFile`, la lectura pública sin
  sesión, el filtro por clienta al leer, editar y borrar en cada colección, cada rama de
  `asignarClientaDelArchivo`, `eligeClienta`, el chequeo del global sobre la clienta del sitio y el
  actor de la carga inicial.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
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
- Create: `apps/cms/tests/integracion/personas.test.ts`, `apps/cms/tests/integracion/primer-registro.test.ts`
- Modify: `apps/cms/tests/integracion/usuarios.test.ts`, `aislamiento.test.ts`,
  `permisos-por-clave.test.ts`, `migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: `regla`, `reglaDeCampo`, `exigir`, `personaDe`, `resolverPersona`,
  `esActorDeSistema`, `PermisoDenegado`, `puedeAdministrar`, `cubreClientas`.
- Produces, en `reglasDePersonas.ts` (se completan en las tareas 7 y 8):
  ```ts
  export const defenderElAlta: CollectionBeforeChangeHook;                // create
  export const administrarSoloAQuienCabe: CollectionBeforeChangeHook;     // update, reglas 7 y 8
  export const borrarSoloAQuienCabe: CollectionBeforeDeleteHook;          // regla 7
  export const desbloquearSoloAQuienCabe: CollectionBeforeOperationHook;  // operation "unlock", regla 9
  export const CAMPOS_PROTEGIDOS = ["email", "password", "tipo", "perfiles", "alcance", "clientas"] as const;
  ```
  - `defenderElAlta`: actor de sistema pasa. Sin persona: si `usuarios` está vacía (regla 11)
    fuerza `tipo: "axs"`, `alcance: "todas"`, `perfiles: [Dueño de Axs]`, `clientas: []` y marca
    `req.context.primerUsuario = true` (DP11); si no, `PermisoDenegado("Sin sesión no se crea a
    nadie.")`. Con persona: `exigir(req, "personas.crear")` y `puedeAdministrar(actor, nueva)`,
    si no, `PermisoDenegado`.
  - `administrarSoloAQuienCabe`: compara `originalDoc` con `data` (que ya trae el valor guardado
    en los campos que la persona no puede escribir). Actor de sistema pasa. Sin persona: pasa si
    no cambió ninguno de `CAMPOS_PROTEGIDOS` (DP11), si no `PermisoDenegado`. La persona sobre sí
    misma pasa. Sobre otra: `personas.editar` y `puedeAdministrar(actor, personaDe(originalDoc))`,
    si no `PermisoDenegado("No se puede modificar a una persona con más acceso.")`.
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

- [ ] **Step 1: Tests nuevos, en rojo** (`personas.test.ts`). Cada rechazo comprueba el efecto:
  el dato sigue igual y la clave de antes sigue sirviendo.
  - Propia cuenta: `una editora cambia su propio correo y su clave` (200, inicia sesión con los
    nuevos); `una editora no ve a otra persona de su misma clienta` (lista solo a sí misma; por id
    `NotFound`); `una editora no puede cambiarle la clave a otra persona de su misma clienta`
    (403); `una persona sin perfiles inicia sesión pero no puede leerse ni editarse` (login 200,
    `/api/usuarios/me` 200, `GET /api/usuarios` y `PATCH` de sí misma 403).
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
    test con `maximoDePersonas: 5`, puesto por el actor de sistema).
  - Borrado: `una dueña borra a una editora de su clienta`; `sin persona no se borra a nadie, ni
    con la API local sin reglas` (`Forbidden`).
  - Desbloqueo (regla 9, con `bloquearCuenta`): `sin sesión no se desbloquea ninguna cuenta`
    (`POST /api/usuarios/unlock`: 403 y sigue bloqueada); `una editora no puede desbloquear a otra
    persona de su clienta`; `una dueña no puede desbloquear a alguien de Axs`; `una dueña
    desbloquea a una persona de su clienta` (200 y desbloqueada).
- [ ] **Step 2: Primer registro, en rojo** (`primer-registro.test.ts`, que no crea a nadie
  antes). `en una base vacía, el primer registro nace dueño de Axs con alcance todas`: `POST
  /api/usuarios/first-register` con `{ email, password, tipo: "clienta", alcance: "asignadas" }`
  da 200; `accesoDe` es `{ tipo: "axs", alcance: "todas", perfiles: [Dueño de Axs], clientas: []
  }`; con su token, `POST /api/clientas` da 201.
- [ ] **Step 3: Casos por permiso:** `personas.ver` (una compañera de su clienta aparece en `GET
  /api/usuarios`), `personas.crear` (`POST` en una clienta con `maximoDePersonas: 5`),
  `personas.editar` (`PATCH` del correo de la compañera), `personas.borrar` (`DELETE` de la
  compañera). En `migracion-de-perfiles.test.ts`: `la dueña migrada no puede tocar al dueño
  migrado` y `quien era editora sin clienta no puede listar personas`.
- [ ] **Step 4: Correrlos y verlos fallar.**
- [ ] **Step 5: Implementar.** Cambiar los tests existentes de la lista. La cabecera de
  `Usuarios.ts` se reescribe sin roles y corrige lo que D18 dejó pendiente: el primer registro sí
  corre `beforeChange`. Borrar `porTenant.ts`.
- [ ] **Step 6: Suite completa.**
- [ ] **Step 7: Validar cada regla rompiéndola:** cada regla de acceso de `usuarios`,
  `incluirPropio`, `campoTipo`, cada rama de los cuatro hooks, la excepción de pedir recuperar la
  clave (con el hook estricto, falla ese test) y el primer registro. Repetir el ciclo de D18:
  `access.create` abierto y, aparte, el hook quitado; cada vez falla su test.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): las personas pasan por el motor, con la propia cuenta y el desbloqueo`

---

### Task 6: Perfiles en el panel

Reglas 3 y 4 sobre los perfiles: nadie arma un perfil con lo que no tiene, y los protegidos no se
editan ni se borran.

**Files:**
- Modify: `apps/cms/src/collections/Perfiles.ts`
- Create: `apps/cms/src/collections/reglasDePerfiles.ts`
- Create: `apps/cms/tests/integracion/perfiles.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`

**Interfaces:**
- Consumes: `regla`, `resolverPersona`, `esActorDeSistema`, `completarPermisos`,
  `permisosQueSobran`, `PermisoDenegado`.
- Produces: acceso de `perfiles`: `read: regla("perfiles.ver", { campoTipo: "tipo" })`,
  `create: regla("perfiles.crear")`, `update: regla("perfiles.editar", { sinProtegidos: true })`,
  `delete: regla("perfiles.borrar", { sinProtegidos: true })`,
  `admin.hidden: ocultarSinPermiso("perfiles.ver")`. Campos `protegido` y `clave`: crear y editar
  `() => false`. `tipo`: editar `() => false` (DP7).
- Produces, en `reglasDePerfiles.ts`:
  ```ts
  export const completarPermisosDelPerfil: CollectionBeforeValidateHook; // antes de que se valide el select
  export const soloPermisosDelTipo: CollectionBeforeChangeHook;
  export const noDarLoQueNoSeTiene: CollectionBeforeChangeHook;          // regla 3
  export const protegerPerfilesDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook };
  ```
  `completarPermisosDelPerfil` pone `completarPermisos(data.permisos)`; en un protegido deja
  `[]`. `soloPermisosDelTipo`: un perfil `clienta` con claves de plataforma da `ValidationError`
  en `permisos` "Un perfil de tipo clienta solo puede tener permisos de nivel clienta: <claves>.".
  `noDarLoQueNoSeTiene`: actor de sistema pasa; sin persona, `PermisoDenegado`; con
  `permisosQueSobran` no vacío, `PermisoDenegado("No se pueden dar permisos que no se tienen:
  <claves>.")`. `protegerPerfilesDuenos`: con `originalDoc.protegido`,
  `PermisoDenegado("Este perfil está protegido: no se puede editar ni borrar.")`, aun con
  `overrideAccess`, salvo el actor de sistema.

- [ ] **Step 1: Tests, en rojo** (`perfiles.test.ts`). Cada rechazo comprueba que el perfil sigue
  igual o que no se creó.
  - `al guardar un perfil se suman solos los permisos que requiere`: `[sitio.editar]` queda
    `[fotos.ver, sitio.editar, sitio.ver, videos.ver]`.
  - `un perfil de tipo clienta no acepta permisos de plataforma`: 400.
  - `nadie crea un perfil con permisos que no tiene`: persona `axs` con `[perfiles.crear,
    fotos.ver]` intenta `[fotos.subir]`: 403; con la API local sin reglas, `Forbidden`.
  - `nadie edita un perfil para darle permisos que no tiene`: lo mismo con `PATCH`.
  - `los perfiles protegidos no se editan ni se borran, ni por la API ni con la API local sin
    reglas`: sobre `perfilDuenoDeAxs()` y `perfilDuena()`, como dueño de Axs.
  - `protegido y clave no se fijan desde la API`: `POST` con `protegido: true, clave: "x"` crea
    un perfil con `protegido: false` y sin clave.
  - `una persona de clienta ve solo los perfiles de tipo clienta`: una dueña lista Editora y
    Dueña, no el de Axs.
  - `el tipo de un perfil no cambia al editarlo`.
  - `borrar un perfil se lo quita a quienes lo tenían`.
- [ ] **Step 2: Casos por permiso:** `perfiles.ver` (clienta; `GET /api/perfiles` lista Editora),
  `perfiles.crear` (axs; crea uno de tipo clienta con `[perfiles.ver]`), `perfiles.editar` (axs;
  `nombre` de un perfil del caso), `perfiles.borrar` (axs; un perfil del caso).
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Suite completa.**
- [ ] **Step 6: Validar cada regla rompiéndola:** cada regla de acceso, `campoTipo`,
  `sinProtegidos`, los accesos de campo, y cada uno de los cuatro hooks.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): perfiles editables desde el panel, con los dueños protegidos`

---

### Task 7: Asignar perfiles, alcance y clientas: nadie da lo que no tiene, el tope y los dueños

Reglas 3, 4 y 10 sobre las personas, y las combinaciones válidas de la sección 5.

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`, `apps/cms/src/collections/reglasDePersonas.ts`
- Create: `apps/cms/tests/integracion/asignaciones.test.ts`,
  `apps/cms/tests/integracion/ultimo-dueno.test.ts`
- Modify: `apps/cms/tests/integracion/permisos-por-clave.test.ts`, `migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: los hooks de la tarea 5, `permisosQueSobran`, `cubreClientas`, `permisosEfectivos`,
  `personaDe`, `CLAVE_DUENO_AXS`, `CLAVE_DUENA_CLIENTA`, `ReglaIncumplida`.
- Produces: campos. `perfiles`: crear y editar con `reglaDeCampo("personas.asignarPerfiles")`,
  `filterOptions` por el `tipo` de la persona. `alcance` y `clientas`: editar con
  `reglaDeCampo("personas.editar")`; `clientas` con `filterOptions` por el alcance de quien edita
  y `admin.condition` solo con `alcance: "asignadas"`.
- Produces, en `reglasDePersonas.ts` (corren en create y update después de los de la tarea 5; con
  `req.context.primerUsuario` no corren las reglas 3 y 10):
  ```ts
  export const validarCombinacion: CollectionBeforeChangeHook; // ValidationError
  export const noDarMasDeLoQueSeTiene: CollectionBeforeChangeHook; // regla 3, PermisoDenegado
  export const respetarElTope: CollectionBeforeChangeHook; // regla 10, ValidationError en "clientas"
  export const noDejarSinDuenos: { cambio: CollectionBeforeChangeHook; borrado: CollectionBeforeDeleteHook }; // regla 4
  ```
  - `validarCombinacion`: un perfil de otro tipo que la persona, en `perfiles`; una persona de
    clienta con `alcance: "todas"`, en `alcance`; tener el perfil de clave `CLAVE_DUENO_AXS` sin
    `alcance: "todas"`, en `alcance`.
  - `noDarMasDeLoQueSeTiene`, solo si cambió `perfiles`, `alcance` o `clientas` (al crear, contra
    nada): `permisosQueSobran(actor, permisosEfectivos(nueva))` vacío; alcance `todas` nuevo solo
    si el actor tiene `todas`; las clientas que se suman, dentro de `cubreClientas`. Sin persona,
    `PermisoDenegado`. Actor de sistema exento.
  - `respetarElTope`: por cada clienta C que se suma a una persona de tipo clienta, las personas
    de tipo clienta con C (sin contar a esta) más uno no pasan `maximoDePersonas`; si no, "La
    clienta <nombre> ya tiene las <n> personas que incluye su plan.". Vale también para Axs; el
    actor de sistema queda exento.
  - `noDejarSinDuenos`: si la persona tenía el perfil de `CLAVE_DUENO_AXS` y deja de tenerlo (o
    se la borra), tiene que quedar otra con él. Por cada clienta C en la que era Dueña (perfil de
    `CLAVE_DUENA_CLIENTA` y C asignada) y deja de serlo (pierde el perfil o la clienta, o se la
    borra), tiene que quedar otra persona de tipo clienta Dueña con C. Al editar,
    `ValidationError` ("Tiene que quedar al menos una persona con el perfil «<nombre>»." y "La
    clienta <nombre> no puede quedarse sin una persona con el perfil «<nombre>»."); al borrar,
    `ReglaIncumplida` con el mismo texto. El nombre del perfil se lee de la base. Borrar una
    clienta no pasa por acá: las filas de `usuarios_rels` se van solas.

- [ ] **Step 1: Tests, en rojo** (`asignaciones.test.ts`, cada uno con sus clientas). Cada rechazo
  comprueba que la persona quedó igual o que no se creó.
  - Regla 3: `una dueña asigna el perfil editora a una persona de su clienta`; `nadie asigna un
    perfil con permisos que no tiene` (actor con `[personas.asignarPerfiles]` asigna Editora:
    403); `con la API local sin reglas, una editora no puede darse el perfil dueña ni alcance
    todas` (`Forbidden`, Foco 1); `nadie da un alcance mayor que el suyo`; `nadie da una clienta
    que no tiene`; `quitarle perfiles o clientas a quien se administra está permitido`.
  - Combinaciones: `un perfil de tipo axs no se asigna a una persona de clienta`; `una persona de
    clienta no puede tener alcance todas`; `el perfil protegido de Axs exige alcance todas`. Todos
    400.
  - Regla 10: `con el tope en 1, la dueña no puede sumar a nadie a su clienta` (400, nadie
    creado); `con el tope en 1, Axs tampoco suma una segunda persona`; `al subir el tope a 2, la
    dueña suma a una persona y no a una tercera` (201 y después 400); `la gente de Axs no cuenta
    para el tope`; `pasar a una persona a una clienta llena también se rechaza`.
  - Regla 4 por clienta: `una clienta con dueña no se queda sin ninguna: no se borra a la
    última` (400), `ni se le quita el perfil`, `ni se le quita esa clienta`, también `con la API
    local sin reglas` (como dueño de Axs); `con dos dueñas, se puede quitar a una`; `una clienta
    recién creada todavía no tiene dueña y recibe la primera`; `borrar una clienta deja a sus
    personas sin clientas, como antes`.
- [ ] **Step 2: El último dueño, en rojo** (`ultimo-dueno.test.ts`, un archivo aparte para que
  haya un solo dueño). Empieza comprobando que hay exactamente una persona con el perfil de
  `CLAVE_DUENO_AXS`. `no se puede borrar a la última persona con el perfil protegido de Axs`
  (`ReglaIncumplida`), `ni quitarle el perfil`, `ni bajarle el alcance`, cada uno por HTTP y con la
  API local sin reglas; el último test suma un segundo dueño y entonces sí se puede quitar al
  primero.
- [ ] **Step 3: Nadie termina pudiendo más que antes** (en `migracion-de-perfiles.test.ts`): `la
  dueña migrada no puede crear a nadie en su clienta` (400 por el tope); `la dueña migrada no
  puede borrarse a sí misma` (400 por la regla 4); `las dos dueñas migradas de una misma clienta
  pueden borrarse entre sí` (fija lo que produce D5; DP15: si Fabricio decide otra cosa, cambia
  este test).
- [ ] **Step 4: Caso por permiso:** `personas.asignarPerfiles` (clienta; `PATCH` de la compañera
  con un perfil del caso con `[personas.ver]`; sin el permiso el campo se descarta y los perfiles
  no cambian).
- [ ] **Step 5: Correrlos y verlos fallar.**
- [ ] **Step 6: Implementar.**
- [ ] **Step 7: Suite completa.**
- [ ] **Step 8: Validar cada regla rompiéndola:** cada combinación, cada condición de la regla 3,
  el tope (al crear y al editar, y el no contar a Axs), cada caso de la regla 4 (borrar, quitar
  perfil, quitar clienta, bajar alcance), la exención del primer usuario y la del actor de sistema.
- [ ] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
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
  `porSistema: true` con el actor de sistema). `AccionDeRegistro` es la unión de los cinco
  valores de `accion` (DP13), exportada desde el mismo archivo.
- Produces: acceso de `cambios-de-acceso`: `read: regla("registro.ver")`, `create`, `update` y
  `delete` `() => false`, `admin.hidden: ocultarSinPermiso("registro.ver")`. Hooks: al editar y
  al borrar, `PermisoDenegado("El registro de cambios no se edita ni se borra.")` siempre, sin
  exentos.
- Produces: `afterChange`/`afterDelete` de `perfiles` anotan `perfilCreado`, `perfilEditado` y
  `perfilBorrado` (`nombre`, `tipo`, `permisos` antes y después). `afterChange` de `usuarios`
  anota `perfilesDePersona` si cambiaron los perfiles (al crear, si tiene alguno) y
  `alcanceDePersona` si cambiaron `alcance` o `clientas`.

- [ ] **Step 1: Tests, en rojo** (`registro-de-cambios.test.ts`).
  - `crear un perfil deja quién, cuándo y qué`: `autor` es quien lo creó, `createdAt` es de ese
    momento, `despues.permisos` son los guardados.
  - `editar un perfil deja su entrada` y `borrar un perfil deja su entrada`.
  - `cambiar los perfiles de una persona deja su entrada`, con los ids de antes y de después.
  - `cambiar el alcance o las clientas de una persona deja su entrada`.
  - `cambiar solo el correo no deja entrada`.
  - `lo que hace el actor de sistema queda anotado como del sistema`.
  - `un cambio rechazado no deja entrada`.
  - `nadie edita ni borra una entrada, ni por la API ni con la API local sin reglas`: `PATCH` y
    `DELETE` como dueño dan 403; `payload.update`/`delete` con `overrideAccess: true` lanzan
    `Forbidden`; la entrada sigue igual.
  - `nadie crea entradas por la API`: `POST` da 403.
- [ ] **Step 2: Caso por permiso:** `registro.ver` (axs; `GET /api/cambios-de-acceso` da 200).
  Con eso `PENDIENTES` queda vacía: se borra, `CASOS` pasa a `Record<ClavePermiso,
  CasoDePermiso>` y el test de control pasa a llamarse `cada permiso del catálogo tiene su par de
  tests` (claves de `CASOS` igual a `CATALOGO.claves()`).
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Suite completa.** Comprobar además que sumar una clave falsa al catálogo hace
  fallar el test de control, y quitarla.
- [ ] **Step 6: Validar cada regla rompiéndola:** cada una de las cinco anotaciones, el autor, el
  rechazo al editar y al borrar, y el acceso de lectura.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cms): registro de cambios de acceso`

---

### Task 9: Contraer: se van `rol` y `clienta`

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`, `apps/cms/src/seed/sabrina.ts` (si queda algún
  rastro)
- Create: `apps/cms/src/migrations/<fecha>_quitar_rol_y_clienta.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Modify: `apps/cms/tests/integracion/migracion-de-perfiles.test.ts`

**Interfaces:**
- Consumes: todo lo anterior. Ningún test existente cambia en esta tarea.
- Produces: `usuarios` sin `rol` ni `clienta`; `Usuario` en `payload-types.ts` sin esos campos. El
  `down()` de la migración rearma las columnas y sus datos (DP12).

- [ ] **Step 1: Tests, en rojo**, en `migracion-de-perfiles.test.ts`: `la base ya no tiene rol
  ni clienta en las personas` (`information_schema.columns` de `usuarios` sin `rol` ni
  `clienta_id`, y sin el tipo `enum_usuarios_rol`) y `revertir la contracción rearma rol y clienta
  desde el modelo nuevo` (tras el `down()` de esta migración: el dueño queda `super_admin` y la
  editora de C1 con `clienta_id` C1; después vuelve a aplicarla).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Quitar los campos, generar la migración con `payload migrate:create
  quitar_rol_y_clienta`, escribir a mano el relleno del `down()`, regenerar los tipos y seguir los
  errores de `pnpm typecheck` hasta las fábricas (que dejan de escribir `rol` y `clienta`).
- [ ] **Step 4: Suite completa.** El test de migración baja y sube ahora las tres migraciones del
  cambio.
- [ ] **Step 5: Comprobaciones de la regla de oro.**
  - `grep -rnE "super_admin|tenant_editor" apps/cms/src apps/cms/tests`: solo en
    `apps/cms/src/migrations/` y en `cargarUsuariosConElEsquemaAnterior` de `fabricas.ts`.
  - `grep -rnE "\.rol\b|rol:" apps/cms/src --include=*.ts`: solo migraciones y el campo `rol` de
    los testimonios en `SitioSabrina.ts` (el cargo de quien da el testimonio, no un permiso).
  - `grep -rnE "Dueño de Axs|\"Dueña\"|\"Editora\"" apps/cms/src apps/cms/tests`: solo
    migraciones y `fabricas.ts`.
  - `grep -rnE "id === 0|id: 0" apps/cms/src`: solo `permisos/actorDeSistema.ts` y las
    migraciones viejas.
- [ ] **Step 6: Validar rompiendo:** el relleno del `down()` (sin él, falla su test).
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(cms): quitar rol y clienta de las personas`

---

### Task 10: Verificación de punta a punta

**Files:** ninguno del repo, salvo arreglos que la verificación destape (cada uno con su test y
su commit).

- [ ] **Step 1: Migraciones sobre una copia de la base del desarrollador.** Copiar `axs_cms` a
  `axs_verif_perfiles` con `pg_dump` (sin escribir en el origen), pasarla a historial de
  migraciones con la receta del cierre de `2026-11-chore-actualizar-dependencias`, y aplicar las
  tres migraciones nuevas. Persona por persona, anotar `tipo`, `alcance`, `perfiles` y `clientas`
  y comprobar con peticiones qué puede y qué no, con los mismos casos del test de migración.
  Revertir y volver a aplicar: queda igual.
- [ ] **Step 2: El panel en el navegador**, con el CMS en modo producción contra la copia
  (`DATABASE_URI` en la línea de comando):
  - como dueño de Axs: crear un perfil (los requeridos se suman solos), asignarlo, subir el tope de
    una clienta, ver el registro de cambios;
  - como una persona con el perfil Editora: el menú no muestra Personas, Perfiles ni Registro;
    cambia su correo y su clave; no ve a nadie más;
  - como Dueña con el tope en 2: crea a una persona, le asigna Editora, la desbloquea; no puede
    sumar una tercera;
  - capturas y consola sin errores.
- [ ] **Step 3: Primer registro** en una base `axs_verif_vacia` armada con las migraciones: la
  pantalla de crear el primer usuario deja a esa persona como dueña de Axs y con el panel completo.
- [ ] **Step 4: Romper las reglas a propósito sobre una copia** del código (un `git worktree` en
  un directorio temporal fuera del repo), una por una: cada regla de las tareas 3 a 8. La suite
  tiene que notar cada una. Anotar la tabla de reglas rotas y tests que fallaron.
- [ ] **Step 5: Desmontar** las bases `axs_verif_*`, el worktree y lo que se haya levantado, y
  comprobar que el entorno quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia
  (D22 de `2026-11-test-cms-suite`).
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] `decisiones.md` con las Decisiones del plan que se usaron (DP1 a DP15) y lo que la ejecución
  haya cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido (DP15
  para que decida Fabricio, y la carrera entre dos cambios simultáneos a los últimos dueños, que
  este cambio no bloquea), lo que no se pudo construir como estaba escrito y los pasos para el
  entorno local.
- [ ] `docs/arquitectura/overview.md` al día: el motor de permisos, las colecciones `perfiles` y
  `cambios-de-acceso`, los campos nuevos de `usuarios` y `clientas`, y el proyecto 2 cerrado en el
  roadmap.
