# Tareas: Panel por espacios, parte 1

**Cambio:** `2026-12-feat-panel-espacios`

> **Para quien lo ejecute con agentes:** usar superpowers:subagent-driven-development o
> superpowers:executing-plans, tarea por tarea. Los pasos usan casillas (`- [ ]`); una casilla se
> tacha solo cuando se observó su resultado. Antes de empezar se leen `diseño.md`, `decisiones.md`
> y `README.md` de esta carpeta, `CLAUDE.md`, y la sección "Hazards found by earlier reviews" de
> `.superpowers/sdd/tareas/reglas-para-implementadores.md`.

**Objetivo:** el panel de Payload pasa a organizarse por espacios (Axs y cada clienta), en
español y con la marca de Axs, con biblioteca única de fotos y videos, equipo y personas con su
ficha, perfiles como tabla de casillas y contraseña provisoria con cambio obligatorio.

**Arquitectura:** el servidor va primero. La contraseña provisoria es un par de endpoints propios
de `usuarios` más una marca en la persona que `resolverPersona` lee de la base: con la marca, toda
regla del motor niega. El espacio es una preferencia de Payload que se valida contra el alcance en
cada pedido (`espacioDeLaPeticion`) y alimenta tres cosas de presentación: `admin.baseFilter`, la
clienta por defecto al subir un archivo y el menú. La interfaz reemplaza el `Nav`, el `dashboard`
y la vista `unauthorized` de Payload, suma vistas propias envueltas en `DefaultTemplate`, y estila
el resto con variables CSS. Las decisiones de la interfaz que se pueden probar sin navegador
(menú, buscador, tabla de permisos, frases del registro, dónde se usa un archivo) son funciones
puras con su test.

**Stack:** Payload 3.93.0 sobre PostgreSQL 17, Next 16.4.6, Node 26, Vitest contra un Postgres
real, `@payloadcms/translations` 3.93.0, `@phosphor-icons/web` 2.1.2, `zod` 4.6.7. Las
comprobaciones de interfaz se hacen con Playwright (las herramientas `mcp__playwright__*`) contra
una vista previa construida.

**Especificación:** `diseño.md` de esta carpeta (gana sobre este plan si no coinciden), su
`README.md` (alcance de la parte 1), `decisiones.md` (D1 a D5) y la maqueta aprobada
`.superpowers/sdd/maqueta-panel/index.html` (pantallas y textos). El motor de permisos sobre el que
se construye está en `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/diseño.md` (reglas 1
a 13). La parte 2 (el editor del sitio en pestañas) queda afuera.

## Restricciones globales

- Rama `feat/panel-espacios`, desde la punta de `feat/perfiles-y-permisos` (`81b070d`), que
  todavía no está fusionada ni subida: el panel se apoya en el motor de permisos tal como quedó
  cerrado (decisión de ejecución del 2026-12-14, `decisiones.md` D6). Sin `git push`. Commits convencionales en español, sin
  firmas ni co-autoría. No se crean documentos `odd/`.
- pnpm, nunca npm. Versiones exactas. Las únicas dependencias nuevas de `apps/cms` son tres, todas
  ya en `pnpm-lock.yaml` en esa versión exacta (así ninguna tiene menos de dos semanas y
  `minimumReleaseAge` no se toca): `@payloadcms/translations` 3.93.0 (la trae `payload`),
  `@phosphor-icons/web` 2.1.2 (la usa el sitio de Sabrina) y `zod` 4.6.7 (la usa
  `packages/cms-client`). Se corre `pnpm audit` al sumarlas.
- TypeScript estricto. Identificadores en español sin tildes ni ñ (`camelCase`, `PascalCase`,
  `UPPER_SNAKE_CASE`). Campos de Payload y JSON de la API en camelCase español.
- **CERO em-dash** en todo texto visible: textos del panel, mensajes de error, etiquetas,
  traducciones propias. Los textos visibles van en español rioplatense (voseo), como la maqueta.
- Reglas anti-IA en todo el panel: un solo acento (el verde petróleo de la maqueta,
  `oklch(.46 .085 192)`, provisorio), sombras tintadas y suaves, tipografía Onest (provisoria; nada
  de Inter, Fraunces ni Instrument Serif), íconos de Phosphor y nunca SVG dibujados a mano, motion
  solo de `transform`/`opacity` con curvas ease-out y `prefers-reduced-motion`, ningún
  `addEventListener('scroll')`, tokens como variables CSS, sin "tells" (numeritos de sección, tres
  tarjetas iguales en fila, cues de scroll).
- **El menú, el filtro del espacio y las vistas no deciden seguridad.** Toda decisión de acceso
  sigue en `apps/cms/src/permisos/acceso.ts` o, en los hooks y endpoints, en `resolverPersona` y
  las funciones del motor. Ninguna comprobación nueva pregunta por un rol ni por el nombre de un
  perfil (las únicas por clave son las de los dueños, con `esDuenoDeAxs`).
- **Toda vista propia comprueba su permiso ella misma** (Payload no lo hace: las vistas propias no
  pasan por `canAccessAdmin`, `@payloadcms/next/dist/views/Root/index.js:125-140`), con
  `exigirVista` (tarea 13). Lee sus datos con `initPageResult.req` y `overrideAccess: false`, sin
  pasar `user`.
- **Las vistas propias no tienen plantilla.** Una vista nueva que no reemplaza una de Payload sale
  sin plantilla (`views/Root/getRouteData.js:113-127`): cada una se envuelve en `DefaultTemplate`
  de `@payloadcms/next/templates` (en 3.93.0 no está en `@payloadcms/ui/rsc`, que es lo que dice la
  documentación actual) y le pasa `req={initPageResult.req}`, `i18n`, `locale`, `params`,
  `payload`, `permissions`, `searchParams`, `user` y `visibleEntities`.
- Cada componente nuevo del panel se registra en `admin.components` con la ruta
  `/src/panel/...#Nombre` y se regenera `apps/cms/src/app/(payload)/admin/importMap.js` con
  `pnpm --filter @axs/cms exec payload generate:importmap`.
- **Parámetro de este cambio:** `horasDeClaveProvisoria` en el global `parametros`, valor inicial
  24, entero desde 1, lo edita Axs con `parametros.editar` (tarea 2).
- Todo global nuevo lleva `lockDocuments: false` (si no, Payload vuelve a registrar
  `payload-locked-documents` y falla `reglas-de-aislamiento.test.ts`).
- Tests: `pnpm test` desde la raíz con el Postgres local levantado; un archivo:
  `pnpm --filter @axs/cms exec vitest run tests/<ruta>`; la salida se filtra con `grep -a`. Test
  primero en todo: se ve fallar cada test antes del código. Cada regla se valida rompiéndola a mano,
  viendo fallar un test que la nombra y restaurando, una regla por ciclo. Donde una regla tiene dos
  barreras, un test aísla cada una. Los nombres de perfil y de rol aparecen solo en
  `tests/soporte/fabricas.ts`. Los tests que editan o borran crean sus datos.
- Migraciones: se generan con `payload migrate:create <nombre>` contra una base `axs_verif_*`
  propia; la importación de tipos pasa a `import type`; cada una con su `down()`, registrada en
  `apps/cms/src/migrations/index.ts`, con la cabecera que dice qué se arregló a mano; se regenera
  `apps/cms/src/payload-types.ts` con `payload generate:types`; se prueba aplicando, revirtiendo y
  volviendo a aplicar. Un valor nuevo de un tipo enumerado se suma con `ALTER TYPE ... ADD VALUE`
  y no se usa en la misma migración; el `down()` que lo saca borra antes las filas que lo guardan
  y rearma el tipo (como dice DP3 del proyecto 2).
- No se lee ningún `.env`. No se escribe en `axs_cms`, `axs_cms_baseline` ni `apps/cms/media`. No
  se tocan los contenedores `cms-postgres-1` (solo se usa), `axs-local-cms-1` ni
  `axs-local-sabrina-1`. Toda base de verificación se llama `axs_verif_*` y se borra al terminar.
  Todo comando que corre `onInit` lleva `MEDIA_DIR` apuntando a una carpeta temporal.
- `.superpowers/sdd/tareas/reglas-para-implementadores.md` obliga en su sección de hazards; sus
  líneas "Read first" y de rama son del proyecto 2: acá valen este plan, la rama de arriba y el
  diseño de esta carpeta. Cada tarea nombra los hazards que pisa.
- Las decisiones del plan (DP) se anotan en `decisiones.md` de esta carpeta, con fecha, al
  ejecutar la tarea que las usa.
- Riesgo de cada tarea, con los ítems de alto riesgo: 1 datos y migraciones, 2 seguridad, 3
  contratos que otros consumen, 4 concurrencia, 5 entrega y dependencias, 6 nada lo notaría.

### Vista previa para el navegador

Las tareas de interfaz se comprueban con Playwright contra un build de producción, nunca contra la
base del desarrollador. Una vez por sesión de verificación, con `T=$(mktemp -d)`:

1. `docker exec cms-postgres-1 createdb -U axs axs_verif_panel`.
2. (En zsh, `${=E}` parte la variable en palabras; con `$E` sola, zsh pasa una sola asignación rota y Payload cae a la base de `.env`, que es la de desarrollo. Pasó en la tarea 6.) Con `E="NODE_ENV=production DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_panel PAYLOAD_SECRET=verif-panel MEDIA_DIR=$T"`:
   `env ${=E} pnpm --filter @axs/cms migrate`, `env ${=E} pnpm --filter @axs/cms cms:seed`,
   `env ${=E} pnpm --filter @axs/cms build`.
3. Como el `Dockerfile`: copiar `apps/cms/.next/static` a
   `apps/cms/.next/standalone/apps/cms/.next/static` y arrancar en segundo plano
   `env ${=E} PORT=3101 node apps/cms/.next/standalone/apps/cms/server.js`.
4. Datos, con `curl` contra `http://localhost:3101` (los comandos van en `$T`, fuera del repo): el
   primer registro (`POST /api/usuarios/first-register`, queda Dueño de Axs), subir
   `maximoDePersonas` de Sabrina a 4, y sumar a Sabrina una Dueña, una Editora y una segunda
   clienta con su Dueña.
5. Al terminar: parar ese proceso por su PID, `docker exec cms-postgres-1 dropdb -U axs
   axs_verif_panel`, borrar `$T`.

Cada comprobación de interfaz se hace en 1280×800 y en 390×844, con el teclado solo (Tab, Enter,
Escape), con `prefers-reduced-motion: reduce` (`browser_emulate_media`), y mirando la consola: no
vale ningún error nuevo (D13 del cambio de dependencias anota un error de hidratación y un ícono que
ya estaban). Se guarda una captura por pantalla en `$T` y se describe en el informe.

## Foco de revisión

1. **Una persona de Axs con alcance `asignadas`** (no `todas`): tiene el espacio Axs con lo que
   den sus permisos y, en el selector, solo sus clientas; una preferencia que apunta a otra clienta
   se ignora. Tests en las tareas 7 y 9.
2. **La clienta elegida se borra o sale del alcance con el panel abierto:** el pedido siguiente
   cae al primer espacio sin error, y el filtro nunca arma un `in` vacío ni un valor que el
   adaptador descarte en silencio. Tests en las tareas 7 y 8.
3. **Dos restablecimientos seguidos, o la persona conectada en dos dispositivos:** la primera
   provisoria y todas las sesiones dejan de servir; la sesión de quien restablece sigue. Tests en
   la tarea 4.
4. **La provisoria vence con la pantalla de la contraseña nueva abierta:** el envío responde el
   mensaje de vencida, la marca sigue puesta, y entrar otra vez con la provisoria tampoco sirve.
   Tests en la tarea 5.
5. **Una petición con la marca que llega con un `user` viejo** (la API local, o un objeto sin la
   marca): igual se rechaza, porque la marca se lee de la base y no del objeto. Test en la tarea 3.

## Lo que el diseño no puede tener tal cual

Comprobado en el código instalado de Payload 3.93.0. Ninguno cambia lo decidido; cada uno lleva la
alternativa que este plan sigue, que Fabricio puede rechazar.

1. **`baseFilter` no filtra "los selectores de relación del editor" en general** (diseño, sección
   4). Filtra la vista de lista, los cajones de lista (elegir un archivo existente en un campo
   `upload`, o un documento en un campo de relación que abre cajón) y los enlaces internos de
   Lexical: lo dice su tipo (`payload/dist/collections/config/types.d.ts:237-246`), lo aplica
   `renderListView` (`@payloadcms/next/dist/views/List/index.js:115-124`) y el cajón pasa por
   ahí (`@payloadcms/ui/dist/elements/ListDrawer/DrawerContent.js`, función de servidor
   `render-list`). No filtra el desplegable con búsqueda de un campo de relación, que pide
   `/api/<coleccion>` por REST con su `filterOptions`, ni ninguna respuesta de la API. **Se
   sigue:** los campos de fotos y videos del sitio son `upload` (cajón) y ya filtran por la clienta
   del sitio; los desplegables que eligen clientas (`clienta` de un archivo, `clientas` de una
   persona) ya filtran por alcance con `filterOptions`. Ninguno necesita el espacio en la parte 1.
2. **"El servidor rechaza cualquier pedido que no sea elegir la contraseña nueva o salir"**
   (sección 6). Con este plan se rechaza todo lo que pasa por las reglas del motor (colecciones,
   globales, hooks, endpoints propios), el ingreso al panel (`access.admin`) y renovar la sesión
   (`refresh-token`, por `beforeOperation`). Queda afuera una cosa: `payload-preferences`, que
   Payload agrega solo al sanear la configuración (`payload/dist/preferences/config.js`, con su
   propia regla de acceso: cada persona lee y escribe sus preferencias). No hay forma soportada de
   sumarle un hook; hacerlo en `onInit` tocando la configuración ya saneada sería frágil. **Se
   sigue:** se acepta, porque solo guarda estado de la interfaz de la propia persona (espacio
   elegido, columnas), y un test fija ese hueco para que un cambio de Payload se note (tarea 3).
   `me` responde 403 sin datos, como para una persona inactiva (DP4 del proyecto 2).
3. **La maqueta no tiene barra superior.** `DefaultTemplate` dibuja siempre `AppHeader` (migas,
   menú de ajustes, avatar; `@payloadcms/next/dist/templates/Default/index.js`), y no hay opción
   para quitarlo. **Se sigue:** queda, finito y estilado con variables CSS; se ocultan su avatar y
   su botón de menú móvil, porque la cuenta y el menú van en el lateral propio (tareas 12 y 19).
4. **En la ficha de otra persona, el botón "Cambiar contraseña" de Payload no se puede ocultar por
   persona.** El bloque de autenticación muestra la contraseña cuando hay permiso de editar el
   documento (`@payloadcms/ui/dist/views/Edit/Auth/index.js:59-78`), sin distinguir si es la
   propia. La maqueta muestra solo "Restablecer". **Se sigue:** quedan los dos, y el servidor
   conserva lo de hoy (D3: quien puede, le cambia la contraseña a otra persona sin obligarla a
   cambiarla). Quitar el cambio directo sería una regla nueva, que el diseño excluye ("No cambia
   ninguna regla de permisos"): queda como pregunta para Fabricio (DP12).

## Decisiones del plan

Lo que el diseño dejó abierto, resuelto con la opción más chica.

- **DP1.** Rama y orden: arriba, en las restricciones globales.
- **DP2.** **Campo `nombre` en las personas** (texto, opcional, etiqueta "Nombre"). La maqueta
  aprobada lo muestra en la ficha, en las listas, en los saludos y en el registro; el diseño no lo
  lista entre los campos nuevos. Va en la migración de la tarea 1. Donde se muestra una persona se
  usa `nombreVisible`: el nombre, o el correo si está vacío. **Se confirma con Fabricio antes de
  empezar la tarea 1;** si no lo aprueba, se quitan de esa tarea las líneas de `nombre` y
  `nombreVisible` devuelve siempre el correo.
- **DP3.** **Huella de la provisoria.** Para comprobar que la nueva sea distinta de la provisoria,
  al restablecer se guarda `huellaDeClaveProvisoria` = HMAC-SHA256 de la provisoria con
  `payload.secret` (campo `hidden: true`, nunca sale en la API) y se borra al elegir la nueva.
  Razones: Payload 3.93.0 no exporta su comparación de contraseñas (`authenticateLocalStrategy`
  no está en los `exports` del paquete), y probar la nueva con un ingreso sumaría un intento
  fallido que puede bloquear la cuenta.
- **DP4.** **El parámetro vive en un global nuevo `parametros`**, con dos permisos nuevos de nivel
  plataforma, no reservados: `parametros.ver` y `parametros.editar` (requiere `parametros.ver`).
  El catálogo pasa de 24 a 26 claves. En el menú del espacio Axs aparece "Parámetros".
- **DP5.** Endpoints: `POST /api/usuarios/:id/clave-provisoria` responde
  `{ clave, vence, horas }` (vence en ISO) con `Cache-Control: no-store`;
  `POST /api/usuarios/clave-nueva` recibe `{ clave }` (validado con zod).
- **DP6.** Restablece quien tiene `personas.editar` y `puedeAdministrar(actor, objetivo)` (regla
  7). Nunca sobre sí misma. Un id que no existe, uno fuera del alcance, uno con más acceso y el
  propio reciben el mismo 403: "No se puede restablecer la contraseña de esa persona."
- **DP7.** Restablecer también desbloquea la cuenta (`loginAttempts` 0, `lockUntil` vacío), como
  `resetLoginAttempts` de Payload. Pide lo mismo que desbloquear (regla 9).
- **DP8.** El registro suma la acción `claveProvisoria` ("Contraseña provisoria"), con `despues:
  { vence }` y `antes: null`. Se anota el restablecimiento; elegir la nueva no se anota.
- **DP9.** Con la marca puesta: `resolverPersona` devuelve `null` (lee la marca de la base),
  `access.admin` da falso, `refresh-token` se rechaza con "Primero tenés que elegir tu contraseña
  nueva."; `logout` y `clave-nueva` responden.
- **DP10.** Elegir la nueva escribe como sistema (eso cierra todas las sesiones de la persona,
  `payload/dist/collections/operations/utilities/update.js:305-309`) y después entra de nuevo con
  `payload.login`, devolviendo la cookie: es el "Guardar y entrar" de la maqueta.
- **DP11.** El mínimo de 10 caracteres vale para la nueva que se elige después de una provisoria.
  El cambio de contraseña de siempre sigue con la regla de Payload.
- **DP12.** El cambio directo de la contraseña de otra persona queda como hoy (punto 4 de arriba).
  Pregunta abierta para Fabricio.
- **DP13.** La preferencia `espacio` guarda `{ tipo: "axs" }` o `{ tipo: "clienta", clienta: <id> }`.
  Espacios posibles: una persona de tipo `axs`, el espacio Axs y las clientas de su alcance (todas,
  si tiene `todas`); una de tipo `clienta`, sus clientas. El primero: Axs para tipo `axs`; la
  clienta de menor id para tipo `clienta`. Una persona inactiva no tiene espacio.
- **DP14.** `baseFilter` va en `medios`, `videos` y `usuarios` (Equipo): en el espacio de una
  clienta, `{ clienta: { equals: id } }` o `{ clientas: { equals: id } }`; en el espacio Axs o sin
  espacio, `null` (no filtra).
- **DP15.** La clienta de un archivo nuevo sale del espacio con un `defaultValue` del campo
  `clienta`; quien decide sigue siendo `asignarClientaDelArchivo` (regla 12).
- **DP16.** Etiquetas del menú como en la maqueta: una persona de clienta ve "Inicio", "Mi sitio",
  "Fotos y videos", "Mi equipo"; alguien de Axs en el espacio de una clienta, "Resumen", "Sitio",
  "Fotos y videos", "Equipo". Las dos, "Ver el sitio".
- **DP17.** "Sitio" enlaza al global `sitio-<slug de la clienta>` si existe (hoy solo
  `sitio-sabrina`); si no, no aparece. "Ver el sitio" abre `https://<dominio>` de la clienta; sin
  dominio, no aparece.
- **DP18.** Resumen de la clienta, sin lo que depende de la parte 2: estado ("Tu sitio está
  funcionando" con `estaActiva`, "Tu sitio está en pausa" sin ella), última edición
  (`updatedAt` del global), la primera foto que use el sitio, y los botones "Editar mi sitio",
  "Ver sitio" y "Subir fotos". Los atajos por sección ("Cambiar la portada", "Ordenar mis reels")
  van con el editor en pestañas.
- **DP19.** Biblioteca: más nuevos primero. Se sube con el cajón de subida en lote de Payload, uno
  por biblioteca; si se sueltan fotos y videos juntos: "Subí las fotos y los videos por separado."
- **DP20.** Perfiles y Registro de cambios usan las listas de Payload, en español; Clientas,
  Personas y Equipo son vistas propias.
- **DP21.** Íconos con `@phosphor-icons/web` (CSS `regular` y `fill`) y Onest con
  `next/font/google`, como el sitio de Sabrina.
- **DP22.** El menú achicado se guarda en la preferencia `menuAchicado`.
- **DP23.** Se sobrescriben en voseo los textos de Payload más vistos (lista en la tarea 12); el
  resto queda como lo trae `es` de `@payloadcms/translations`.
- **DP24.** Las horas del registro se muestran en `America/Argentina/Cordoba` (la zona de
  Formosa), con "Hoy", "Ayer" o la fecha.
- **DP25.** La fila de una clienta muestra nombre, dominio y "Activa" o "En pausa": el esquema no
  tiene rubro ni plan.
- **DP26.** La pantalla de la contraseña nueva tiene "Salir" como segundo botón (el "Volver a la
  maqueta" es de la maqueta).

## Mapa de archivos

```
apps/cms/src/claves/              contraseña provisoria (servidor)
  campos.ts                       CAMPOS_DE_CLAVE_PROVISORIA
  reglasDeClaves.ts               hooks y acceso al panel con la marca
  claveProvisoria.ts              generar, huella, aplicar (lo comparten endpoint y comando)
  endpoints.ts                    POST /:id/clave-provisoria y POST /clave-nueva
apps/cms/src/globals/Parametros.ts           global de parámetros de Axs
apps/cms/src/permisos/modulos/parametros.ts  parametros.ver, parametros.editar
apps/cms/src/scripts/claveProvisoria*.ts     comando permisos:clave-provisoria
apps/cms/src/panel/               espacios y panel
  espacio.ts, filtroDelEspacio.ts, sitio.ts  servidor, con tests de integración
  menu.ts, buscador.ts, tablaDePermisos.ts, frasesDelRegistro.ts, personas.ts, textos.ts
                                  puras (no importan payload), con tests unitarios
  datos/                          lo que leen las vistas, con el acceso de la persona
  componentes/                    Menu, SelectorDeEspacio, Buscador, CuentaDelMenu, Logo, Icono
  vistas/                         Inicio, ClaveNueva, SinAcceso, FotosYVideos, Equipo, Personas, Clientas
  campos/                         AccesoDeLaPersona, DialogoRestablecer, CampoPermisos, TablaDePermisos
  estilos/panel.css               tokens y estilos
```

## Orden

Tareas 1 a 8, servidor, de lo más riesgoso a lo menos: campos y migraciones (1, 2), la marca que
cierra el servidor (3), restablecer (4), elegir la nueva (5), el comando (6), el espacio (7) y el
filtro (8). Tareas 9 a 11, las decisiones puras de la interfaz. Tareas 12 a 20, interfaz: primero
lo que no se ve en el menú (idioma, pantalla obligatoria, vistas), después el inicio y al final el
menú propio, que enlaza todo lo anterior. Así ningún commit deja un enlace a una pantalla que no
existe, y la pantalla de la contraseña nueva (13) llega antes que el botón Restablecer (16).

---

### Task 1: Los campos nuevos de la persona y su migración

**Implementa:** opus. **Riesgo:** item 1 (migración y formato guardado), item 2 (campos de la
contraseña). **Hazards:** «Field access does not run with `overrideAccess: true`» (esta tarea pone
la primera barrera; la segunda es la tarea 3), «The Postgres adapter stores `""`...».

**Files:**
- Modify: `apps/cms/src/collections/Usuarios.ts`, `apps/cms/src/collections/CambiosDeAcceso.ts`,
  `apps/cms/src/collections/registroDeCambios.ts` (tipo `AccionDeRegistro`)
- Create: `apps/cms/src/claves/campos.ts`, `apps/cms/src/panel/personas.ts`
- Create: `apps/cms/src/migrations/<fecha>_panel_personas.ts` y `.json` (generadas)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Test: `apps/cms/tests/integracion/migracion-del-panel.test.ts` (nuevo),
  `apps/cms/tests/integracion/etiquetas-del-panel.test.ts`, `apps/cms/tests/unitarios/panel/personas.test.ts` (nuevo)

**Interfaces:**
- Produces, en `usuarios`: `nombre` (texto, opcional, `label: "Nombre"`); `debeCambiarClave`
  (checkbox, `defaultValue: false`, `admin.hidden: true`); `vencimientoDeClaveProvisoria` (fecha,
  `admin.hidden: true`); `huellaDeClaveProvisoria` (texto, `hidden: true`). Los tres últimos con
  acceso de campo `{ create: () => false, update: () => false }` (lo escribe solo el código).
- Produces, en `claves/campos.ts`: `export const CAMPOS_DE_CLAVE_PROVISORIA = ["debeCambiarClave",
  "vencimientoDeClaveProvisoria", "huellaDeClaveProvisoria"] as const;`
- Produces, en `cambios-de-acceso.accion`: la opción `{ label: "Contraseña provisoria", value:
  "claveProvisoria" }`; `AccionDeRegistro` suma `"claveProvisoria"`.
- Produces, en `panel/personas.ts` (no importa payload): `export function nombreVisible(persona:
  { nombre?: string | null; email: string }): string` (el nombre sin espacios de los costados, o el
  correo si queda vacío).

- [ ] **Step 0: Confirmar DP2 con Fabricio.** Sin respuesta, no se empieza.

- [ ] **Step 1: Tests en rojo.**
  - `migracion-del-panel.test.ts`, describe `campos de la contraseña provisoria`:
    - `una persona creada sin decir nada queda sin marca, sin vencimiento, sin huella y sin nombre`:
      la fila de `usuarios` tiene `debe_cambiar_clave = false` y las otras tres columnas en `NULL`.
    - `por HTTP nadie se pone la marca, el vencimiento ni la huella: el acceso de campo los descarta`:
      el Dueño de Axs hace `PATCH /api/usuarios/<editora>` con `{ debeCambiarClave: true,
      vencimientoDeClaveProvisoria: "2030-01-01T00:00:00.000Z", huellaDeClaveProvisoria: "x" }`;
      lo guardado sigue en `false`, `NULL`, `NULL`.
    - `la huella no sale en ninguna respuesta`: con la huella escrita por `payload.db.updateOne`,
      `GET /api/usuarios/<id>` (como Dueño de Axs) y `GET /api/usuarios/me` (como la persona) no
      tienen la clave `huellaDeClaveProvisoria`.
    - `revertir la migración quita los campos y la acción claveProvisoria, y aplicarla de nuevo los
      repone`: con una entrada `claveProvisoria` escrita por `payload.db.create`, `down()` deja
      `information_schema.columns` sin las cuatro columnas, `pg_enum` de
      `enum_cambios_de_acceso_accion` sin `claveProvisoria` y ninguna entrada con esa acción;
      `up()` las repone. Con `migracionDelCambio` y `argumentosDeMigracion`, como
      `migracion-de-perfiles.test.ts` (si hacen falta en los dos archivos, se mueven a
      `tests/soporte/migraciones.ts`).
  - `etiquetas-del-panel.test.ts`: suma `["usuarios", "nombre", "Nombre"]`.
  - `tests/unitarios/panel/personas.test.ts`: `nombreVisible` da `"Lucía"` para `{ nombre: " Lucía ",
    email: "l@x.test" }`, y el correo para `nombre` `""`, `"  "`, `null` y ausente.

- [ ] **Step 2: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/integracion/migracion-del-panel.test.ts tests/integracion/etiquetas-del-panel.test.ts
  tests/unitarios/panel`. Expected: FAIL (no existen los campos ni el módulo).

- [ ] **Step 3: Implementar** los campos y la opción, generar la migración `panel_personas` contra
  una base `axs_verif_*`, arreglarla a mano como dicen las restricciones (el `down()` hace `DELETE
  FROM "cambios_de_acceso" WHERE "accion" = 'claveProvisoria'` antes de rearmar el tipo),
  registrarla y regenerar los tipos.

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`. Expected: todo en verde.

- [ ] **Step 5: Romper a mano**, una por ciclo: el acceso de campo de cada uno de los tres campos,
  el `hidden` de la huella, el `DELETE` del `down()`.

- [ ] **Step 6:** `pnpm --filter @axs/cms typecheck`, `pnpm --filter @axs/cms lint`, y commit:
  `feat(cms): campos de la contraseña provisoria y nombre en las personas`

---

### Task 2: El parámetro `horasDeClaveProvisoria` y sus permisos

**Implementa:** opus. **Riesgo:** item 3 (el catálogo cambia y es un tipo enumerado en la base),
item 1 (migración). **Hazards:** «The isolation lock lists every collection» (el global no es
colección, pero sin `lockDocuments: false` aparece `payload-locked-documents`).

**Files:**
- Create: `apps/cms/src/permisos/modulos/parametros.ts`, `apps/cms/src/globals/Parametros.ts`
- Modify: `apps/cms/src/permisos/catalogo.ts`, `apps/cms/payload.config.ts`
- Create: `apps/cms/src/migrations/<fecha>_parametros.ts` y `.json` (generadas)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Test: `apps/cms/tests/integracion/parametros.test.ts` (nuevo), `tests/unitarios/permisos/catalogo.test.ts`,
  `tests/unitarios/permisos/motor.test.ts`, `tests/integracion/permisos-por-clave.test.ts`,
  `tests/integracion/migracion-del-panel.test.ts`

**Interfaces:**
- Produces: `PERMISOS_PARAMETROS` con `parametros.ver` ("Ver los parámetros", plataforma, `requiere:
  []`, no reservado) y `parametros.editar` ("Editar los parámetros", plataforma, `requiere:
  ["parametros.ver"]`, no reservado), sumado a `ClavePermiso` y a `CATALOGO`.
- Produces, en `globals/Parametros.ts`: `export const HORAS_DE_CLAVE_PROVISORIA_INICIAL = 24;` y el
  global `parametros` (`label: "Parámetros"`, `lockDocuments: false`, `admin.hidden:
  ocultarSinPermiso("parametros.ver")`, `access: { read: regla("parametros.ver"), update:
  regla("parametros.editar") }`) con un campo `horasDeClaveProvisoria` (número, obligatorio,
  `defaultValue: HORAS_DE_CLAVE_PROVISORIA_INICIAL`, `min: 1`, `label: "Horas que dura una
  contraseña provisoria"`, entero con el mensaje "Tiene que ser un número entero de horas.", como
  `validarCantidadDePersonas` de `Clientas.ts`).
- Produces: `export async function horasDeClaveProvisoria(req: PayloadRequest): Promise<number>`
  (lee el global con `overrideAccess: true` y `req`; sin valor guardado, el inicial).

- [ ] **Step 1: Tests en rojo.**
  - `catalogo.test.ts`: `tiene exactamente las 26 claves del diseño` (la tabla suma las dos);
    `delNivel("plataforma")` suma `parametros.ver` y `parametros.editar`; los reservados no cambian.
    `motor.test.ts:610` y `el perfil dueño de Axs tiene los 24 permisos` pasan a 26.
  - `permisos-por-clave.test.ts`: casos `parametros.ver` (tipo `axs`; `GET /api/globals/parametros`
    200 con `horasDeClaveProvisoria` numérico) y `parametros.editar` (tipo `axs`; `POST
    /api/globals/parametros` con `{ horasDeClaveProvisoria: 12 }`, 200 y guardado 12). Sin ellos la
    suite falla sola (`Object.keys(CASOS)` igual al catálogo).
  - `parametros.test.ts`:
    - `el parámetro nace en 24`: `horasDeClaveProvisoria(req)` da 24 en una base recién migrada.
    - `acepta solo horas enteras desde 1`: como Dueño de Axs, `0` y `1.5` dan 400 en el campo
      `horasDeClaveProvisoria` (el segundo con "Tiene que ser un número entero de horas."); `12`
      da 200 y `horasDeClaveProvisoria(req)` pasa a 12.
    - `una Dueña no lo ve ni lo cambia`: `GET` y `POST /api/globals/parametros` dan 403.
  - `migracion-del-panel.test.ts`: `revertir la migración de parámetros quita el global y las dos
    claves`: con un perfil que guarda `parametros.ver`, `down()` deja sin la tabla `parametros`, sin
    esas filas en `perfiles_permisos` y sin los dos valores en `enum_perfiles_permisos`; `up()` los
    repone. `campos-de-perfiles.test.ts` (el tipo enumerado igual al catálogo) queda en verde sin
    tocarlo.

- [ ] **Step 2: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/unitarios/permisos tests/integracion/parametros.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implementar** el módulo, el global y la migración `parametros` (el `down()` borra
  las filas de `perfiles_permisos` con las dos claves antes de rearmar el tipo).

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`. Expected: todo en verde, también
  `reglas-de-aislamiento.test.ts`.

- [ ] **Step 5: Romper a mano:** el nivel de cada clave, el `requiere`, el validador de enteros, el
  `min`, `lockDocuments: false` (debe fallar `reglas-de-aislamiento.test.ts`), cada regla de acceso.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): parámetro de horas de la contraseña provisoria`

---

### Task 3: Con la marca puesta, el servidor solo deja elegir la nueva o salir

**Implementa:** opus. **Riesgo:** item 2 (todas las reglas de acceso dependen de esto).
**Hazards:** «A refusal in `beforeOperation` answers before the access rule», «The forgot-password
recognition is the last `beforeOperation` hook ... and stays last», «Field access does not run
with `overrideAccess: true`», «"Is this the same person" is never decided from the data of a
change», «Never pass `user` together with a shared `req`» (los tests), «`puede` already refuses
inactive people».

**Files:**
- Modify: `apps/cms/src/permisos/persona.ts`, `apps/cms/src/collections/Usuarios.ts`
- Create: `apps/cms/src/claves/reglasDeClaves.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`, `apps/cms/tests/soporte/http.ts`
- Test: `apps/cms/tests/integracion/clave-obligatoria.test.ts` (nuevo)

**Interfaces:**
- Produces, en `persona.ts`: `export async function debeCambiarSuClave(req: PayloadRequest):
  Promise<boolean>`. Falso sin `req.user`, con el actor de sistema o sin fila. Si no, lee la marca de
  la base: `req.payload.db.findOne({ collection: "usuarios", where: { id: { equals: <id> } },
  select: { debeCambiarClave: true }, req })`, nunca de `req.user`. Se resuelve una vez por
  petición, en el mismo `WeakMap` que la persona. Es el único lector de la marca.
- Changes: `resolverPersona(req)` devuelve `null` cuando `debeCambiarSuClave(req)` es verdadero.
  `personaDe` no cambia (sigue armando a la persona objetivo de los hooks).
- Produces, en `reglasDeClaves.ts`:
  - `export const protegerCamposDeClave: CollectionBeforeChangeHook`: al crear, un valor de
    `CAMPOS_DE_CLAVE_PROVISORIA` distinto del de por defecto (`false`, vacío); al editar, uno que
    viene en el dato y difiere de `originalDoc` (fechas comparadas en ISO), se rechaza con
    `PermisoDenegado("Los datos de la contraseña provisoria los cambia solo el sistema.")`, salvo
    el actor de sistema. Va en `beforeChange` de `usuarios`, primero.
  - `export const soloElegirLaClaveNueva: CollectionBeforeOperationHook`: con `operation ===
    "refresh"` y `debeCambiarSuClave(req)`, `PermisoDenegado("Primero tenés que elegir tu
    contraseña nueva.")`. Va antes de `reconocerPedidoDeRecuperarLaClave`, que sigue última.
  - `export const accesoAlPanel = async ({ req }: { req: PayloadRequest }): Promise<boolean>`:
    `Boolean(req.user) && !(await debeCambiarSuClave(req))`. Va en `Usuarios.access.admin`.
- Produces, en `fabricas.ts`: `marcarParaCambiarLaClave(usuario: Pick<Usuario, "id">, opciones?:
  { vence?: Date }): Promise<void>` (con `payload.db.updateOne`; sin `vence`, dentro de 24 horas;
  la clave de test sigue sirviendo) y `peticionDe(usuario: Usuario): Promise<PayloadRequest>`
  (`createLocalReq({ user: { ...usuario, collection: "usuarios" } }, payload)`).
- Produces, en `http.ts`: la opción `token?: string` de `pedir` (manda `Authorization: JWT
  <token>` sin iniciar sesión) y `iniciarSesion(usuario: UsuarioDeTest, clave?: string):
  Promise<string>` (devuelve el token).

- [ ] **Step 1: Tests en rojo** (`clave-obligatoria.test.ts`). En cada uno, una Dueña de su
  clienta con un medio, marcada con `marcarParaCambiarLaClave`; sin la marca podría todo lo que se
  prueba.
  - `sin la marca, la misma persona lista sus fotos` (el control): `GET /api/medios` 200.
  - `con la marca, no lista fotos`: `GET /api/medios` 403.
  - `con la marca, no lista personas`: `GET /api/usuarios` 403.
  - `con la marca, no se cambia su propia contraseña por la colección`: `PATCH /api/usuarios/<propio>`
    con `{ password: "otra-clave-de-prueba" }` 403, y la clave de test sigue entrando.
  - `con la marca, no se cambia su correo`: `PATCH` con `{ email }` 403, el correo guardado igual.
  - `con la marca, no lee el contenido del sitio`: `GET /api/globals/sitio-sabrina` 403 (con una
    Dueña de Sabrina, `seedSabrina`).
  - `con la marca, no sube fotos`: `POST /api/medios` con una imagen 403 y `medios` no suma filas.
  - `con la marca, me responde 403 sin sus datos`: el cuerpo no tiene su correo ni `"id":<id>`.
  - `con la marca, no renueva la sesión`: `POST /api/usuarios/refresh-token` 403 con "Primero tenés
    que elegir tu contraseña nueva."
  - `con la marca, no entra al panel`: `GET /api/access` da `canAccessAdmin: false`; sin la marca,
    `true`.
  - `con la marca, sale`: `POST /api/usuarios/logout` 200, y después ese token en `GET
    /api/usuarios/me` no trae persona.
  - `con la marca, la API local con su petición tampoco cambia a otra persona`: con `peticionDe(duena)`,
    `payload.update({ collection: "usuarios", id: <editora>, data: { email }, req,
    overrideAccess: true })` lanza `Forbidden` (lo frenan los hooks).
  - `la marca se lee de la base, no del objeto user` (foco 4): `payload.find({ collection: "medios",
    overrideAccess: false, user: <la Dueña leída antes de marcarla> })` lanza `Forbidden`.
  - `con la marca, sus preferencias propias siguen respondiendo` (fija el punto 2 de "Lo que el
    diseño no puede tener tal cual"): `POST /api/payload-preferences/espacio` 200.
  - `nadie que no sea el sistema cambia la marca, el vencimiento ni la huella con la API local`
    (segunda barrera): con `peticionDe(duenoDeAxs)` y `overrideAccess: true`, un `payload.update`
    de una Editora con cada uno de los tres campos lanza `Forbidden` con "Los datos de la contraseña
    provisoria los cambia solo el sistema." y lo guardado no cambia; con `user: ACTOR_DE_SISTEMA`,
    sí cambia.
  - `nadie se saca su propia marca con la API local`: `peticionDe(duenaMarcada)` con `{
    debeCambiarClave: false }` y `overrideAccess: true` lanza `Forbidden`.
  - `un alta con la marca puesta solo la hace el sistema`: `payload.create` de una persona con
    `debeCambiarClave: true`, con `peticionDe(duenoDeAxs)` y `overrideAccess: true`, lanza
    `Forbidden`.
  - `pedir recuperar la clave sigue funcionando`: `POST /api/usuarios/forgot-password` de una
    persona sin sesión responde 200 (no toca los campos protegidos).

- [ ] **Step 2: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/integracion/clave-obligatoria.test.ts`. Expected: FAIL en los de la marca; pasan el control,
  el de las preferencias y el de recuperar la clave.

- [ ] **Step 3: Implementar** `debeCambiarSuClave`, el cambio de `resolverPersona`, los tres de
  `reglasDeClaves.ts` en su lugar, y los ayudantes de los tests.

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`. Expected: todo en verde, con el test que fija
  `reconocerPedidoDeRecuperarLaClave` como último `beforeOperation`.

- [ ] **Step 5: Romper a mano:** la vuelta de `resolverPersona`, leer la marca de `req.user` en vez
  de la base (debe fallar `la marca se lee de la base`), cada campo de `protegerCamposDeClave`, la
  excepción del actor de sistema, `soloElegirLaClaveNueva`, `accesoAlPanel`.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): con la contraseña provisoria el servidor solo deja elegir la nueva o salir`

---

### Task 4: Restablecer la contraseña desde el panel

**Implementa:** opus. **Riesgo:** item 2. **Hazards:** «Never pass `user` together with a shared
`req`» (esta tarea crea `peticionDelSistema`), «An error inside a nested Local API operation kills
the caller's transaction», «The change log is written with `req.payload.db.create`», «An error that
names something tells the caller it exists», «`cubrePersona` and `puedeAdministrar` do not check the
permission for the action: pair them with `puede`», «"Is this the same person" is never decided
from the data of a change», «On the people collection, a change that carries no person and is not
made by the system actor is refused».

**Files:**
- Create: `apps/cms/src/claves/claveProvisoria.ts`, `apps/cms/src/claves/endpoints.ts`
- Modify: `apps/cms/src/permisos/actorDeSistema.ts`, `apps/cms/src/collections/Usuarios.ts` (`endpoints`)
- Test: `apps/cms/tests/unitarios/claves/claveProvisoria.test.ts` (nuevo),
  `apps/cms/tests/integracion/clave-provisoria.test.ts` (nuevo)

**Interfaces:**
- Consumes: `horasDeClaveProvisoria(req)` (tarea 2), `debeCambiarSuClave`, `resolverPersona`,
  `personaDe`, `puede`, `puedeAdministrar`, `anotarCambio`, `ACTOR_DE_SISTEMA`.
- Produces, en `actorDeSistema.ts`: `export function peticionDelSistema(req: PayloadRequest):
  PayloadRequest` (`isolateObjectProperty(req, ["user"])` con `user = ACTOR_DE_SISTEMA`: comparte la
  transacción y deja intacto el `user` de `req`).
- Produces, en `claveProvisoria.ts`:
  - `export const PALABRAS_DE_CLAVE: readonly string[]`: al menos 256 palabras distintas en español,
    de 3 a 7 letras minúsculas, sin tildes ni ñ, fáciles de dictar.
  - `export function generarClaveProvisoria(azar: (maximo: number) => number = (maximo) =>
    randomInt(maximo)): string`: `<palabra>-<cuatro cifras>-<palabra>`, las cifras con ceros a la
    izquierda (por ejemplo `jazmin-4827-rio`).
  - `export function huellaDeClave(clave: string, secreto: string): string`: HMAC-SHA256 en hexa.
  - `export const LARGO_MINIMO_DE_CLAVE = 10;`
  - `export async function aplicarClaveProvisoria(req: PayloadRequest, idPersona: number):
    Promise<{ clave: string; vence: Date; horas: number }>`. No decide quién puede: lo decide quien
    la llama. Dentro de una transacción abierta con `initTransaction(req)`: `payload.update` de la
    persona con `req: peticionDelSistema(req)` y `overrideAccess: true`, con `password`,
    `debeCambiarClave: true`, `vencimientoDeClaveProvisoria` (ahora más `horas`) y
    `huellaDeClaveProvisoria`; eso cierra todas sus sesiones (`update.js:305-309`, quien escribe no
    es ella). Después desbloquea con `req.payload.db.updateOne({ collection: "usuarios", id, data: {
    loginAttempts: 0, lockUntil: null }, req, returning: false })`, y anota
    `anotarCambio(req, { accion: "claveProvisoria", persona: idPersona, antes: null, despues: {
    vence: <ISO> } })`. Confirma con `commitTransaction`; ante cualquier error, `killTransaction` y
    relanza.
- Produces, en `endpoints.ts`: `export const restablecerClave: Endpoint` (`path:
  "/:id/clave-provisoria"`, `method: "post"`). Con `exigir(req, "personas.editar")` (su propio
  mensaje); después lee al objetivo con `req.payload.db.findOne` y responde 403 "No se puede
  restablecer la contraseña de esa persona." si el id no es un número, no existe, es el propio o
  `!puedeAdministrar(actor, objetivo)`. Si pasa, `aplicarClaveProvisoria` y 200 con `{ clave,
  vence, horas }` y `Cache-Control: no-store`.

- [ ] **Step 1: Tests unitarios en rojo** (`claveProvisoria.test.ts`):
  - `tiene tres partes: palabra, cuatro cifras y palabra`: 200 claves cumplen
    `/^[a-z]+-\d{4}-[a-z]+$/` y sus palabras están en `PALABRAS_DE_CLAVE`.
  - `con el mismo azar da la misma clave, y con otro azar otra`.
  - `las cifras llevan ceros a la izquierda`: con `azar` que da 7 para las cifras, `-0007-`.
  - `la lista tiene al menos 256 palabras distintas, sin tildes, sin ñ y de 3 a 7 letras`.
  - `la huella depende de la clave y del secreto`: igual para los mismos dos, distinta si cambia
    cualquiera, 64 caracteres hexa.

- [ ] **Step 2: Tests de integración en rojo** (`clave-provisoria.test.ts`). Una clienta con Dueña
  y Editora; otra clienta con su Dueña; el Dueño de Axs.
  - `una Dueña restablece a una Editora de su clienta`: 200, `clave` con la forma de arriba,
    `horas` 24, `vence` a 24 horas (entre antes y después del pedido), `Cache-Control: no-store`.
  - `la Editora entra con la provisoria y no con la anterior`.
  - `queda la marca, el vencimiento y la huella de esa provisoria`: en la fila,
    `debe_cambiar_clave` verdadero, el vencimiento igual a `vence`, la huella igual a
    `huellaDeClave(clave, payload.secret)`.
  - `la provisoria no se guarda ni se vuelve a mostrar`: ni la fila de `usuarios`
    (`row_to_json`) ni ninguna fila de `cambios_de_acceso` contienen la clave, y `GET
    /api/usuarios/<id>` tampoco.
  - `restablecer cierra todas las sesiones de la persona` (foco 3): con dos tokens de la Editora
    sacados antes, después de restablecer los dos dan `me` sin persona.
  - `restablecer no cierra la sesión de quien restablece`: el token de la Dueña sigue sirviendo.
  - `un segundo restablecimiento deja sin efecto la primera provisoria` (foco 3).
  - `las horas salen del parámetro`: con `horasDeClaveProvisoria` en 3, `horas` 3 y `vence` a 3
    horas.
  - `restablecer también desbloquea la cuenta`: con `bloquearCuenta(editora)`, después
    `estaBloqueada` es falso y la provisoria entra.
  - `restablecer anota claveProvisoria, con quien la restableció y a quién, sin la contraseña`:
    una entrada nueva con `accion` `claveProvisoria`, `autor` la Dueña, `persona` la Editora,
    `porSistema` falso, `antes` `null`, `despues` `{ vence }`, sus dos correos, y
    `JSON.stringify(entrada)` sin la clave.
  - `si la entrada no se puede escribir, la contraseña no cambia`: con `vi.spyOn(payload.db,
    "create")` que rechaza una vez para `cambios-de-acceso`, el pedido falla, la clave de test sigue
    entrando, la marca sigue en falso y las sesiones abiertas siguen sirviendo.
  - `después de restablecer, req.user sigue siendo la persona que pidió`: en el mismo test que
    llama `aplicarClaveProvisoria(req, id)` con `peticionDe(duena)`, `req.user.id` es la Dueña.
  - `sin personas.editar no se restablece`: una Editora a otra Editora, 403 con 'Hace falta el
    permiso "personas.editar".' y nada cambia.
  - `nadie restablece a quien puede más`: la Editora con un perfil de solo `personas.editar` a la
    Dueña, 403 con "No se puede restablecer la contraseña de esa persona."
  - `una Dueña no restablece a la persona de otra clienta`, `una Dueña no restablece al Dueño de
    Axs`, `nadie restablece su propia contraseña por esta vía`, `un id que no existe responde lo
    mismo` (99999 y `"abc"`): los cuatro 403 con el mismo cuerpo, y sin entradas nuevas.
  - `sin sesión no se restablece`: 403 y nada cambia.

- [ ] **Step 3: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/unitarios/claves tests/integracion/clave-provisoria.test.ts`. Expected: FAIL.

- [ ] **Step 4: Implementar** con las firmas de arriba; el endpoint va en `Usuarios.endpoints`.

- [ ] **Step 5: Verde y suite.** Run: `pnpm test`. Expected: todo en verde.

- [ ] **Step 6: Romper a mano:** `exigir`, cada condición del 403, la transacción (sacar el
  `killTransaction`), el desbloqueo, la huella, el `no-store`, `peticionDelSistema` pasando `user`
  con el `req` compartido (debe fallar el test de `req.user`).

- [ ] **Step 7:** typecheck, lint, commit: `feat(cms): restablecer la contraseña con una provisoria`

---

### Task 5: Elegir la contraseña nueva, y la provisoria vencida

**Implementa:** opus. **Riesgo:** item 2. **Hazards:** «Never decide by comparing times stored in
the database» (el vencimiento lo escribe solo el código, tareas 1 y 3, y se compara con el reloj
del servidor, como Payload con `resetPasswordExpiration`), «Never pass `user` together with a
shared `req`».

**Files:**
- Modify: `apps/cms/src/claves/endpoints.ts`, `apps/cms/src/claves/reglasDeClaves.ts`,
  `apps/cms/src/collections/Usuarios.ts` (`hooks.beforeLogin`, `endpoints`), `apps/cms/package.json` (`zod`)
- Test: `apps/cms/tests/integracion/clave-nueva.test.ts` (nuevo)

**Interfaces:**
- Consumes: `debeCambiarSuClave`, `huellaDeClave`, `LARGO_MINIMO_DE_CLAVE`, `peticionDelSistema`.
- Produces, en `reglasDeClaves.ts`: `export const rechazarProvisoriaVencida: CollectionBeforeLoginHook`:
  con `user.debeCambiarClave` y `vencimientoDeClaveProvisoria` en el pasado, lanza
  `PermisoDenegado("La contraseña provisoria venció. Pedí que te la restablezcan de nuevo.")`.
  Payload ya verificó la contraseña y, si el hook lanza, revoca la sesión que abrió
  (`auth/operations/login.js`, `catch` con `revokeSession`).
- Produces, en `endpoints.ts`: `export const elegirClaveNueva: Endpoint` (`path: "/clave-nueva"`,
  `method: "post"`), en este orden: sin sesión, 403 "Hace falta iniciar sesión."; sin la marca, 403
  "No hay una contraseña provisoria que cambiar."; vencida, 403 con el mensaje de vencida; el cuerpo
  con `z.object({ clave: z.string() })`, si no, 400 "Falta la contraseña nueva."; menos de
  `LARGO_MINIMO_DE_CLAVE` caracteres, 400 "La contraseña nueva tiene que tener al menos 10
  caracteres."; `huellaDeClave(clave)` igual a la guardada, 400 "La contraseña nueva tiene que ser
  distinta de la provisoria.". Si pasa: `payload.update` con `peticionDelSistema(req)` de `{
  password, debeCambiarClave: false, vencimientoDeClaveProvisoria: null, huellaDeClaveProvisoria:
  null }` (cierra todas sus sesiones), y `payload.login` con la nueva, sin `req`; responde 200 `{ ok:
  true }` con la cookie de `generatePayloadCookie` en `Set-Cookie`. No anota en el registro (DP8).

- [ ] **Step 1: Tests en rojo** (`clave-nueva.test.ts`). Cada uno restablece a una Editora con el
  endpoint de la tarea 4 y entra con la provisoria.
  - `elegir la nueva baja la marca, deja entrar con la nueva y no con la provisoria`.
  - `responde una sesión nueva en la cookie, que ya puede usar el panel`: `Set-Cookie` con
    `payload-token=`; con ese token, `GET /api/medios` 200.
  - `la sesión con la que se eligió deja de servir`: el token de la provisoria da `me` sin persona.
  - `con menos de 10 caracteres se rechaza y no cambia nada`: `"abcdefghi"`, 400 con su mensaje, la
    marca sigue y la provisoria sigue entrando.
  - `igual a la provisoria se rechaza`: 400 con su mensaje.
  - `sin cuerpo o con otra forma se rechaza`: `{}` y `{ clave: 123 }`, 400 "Falta la contraseña nueva."
  - `vencida se rechaza y la marca sigue` (foco 4): con `marcarParaCambiarLaClave(editora, { vence:
    hace un minuto })`, 403 con el mensaje de vencida; la marca sigue.
  - `sin la marca se rechaza`: una persona sin marca, 403 "No hay una contraseña provisoria que cambiar."
  - `sin sesión se rechaza`: 403 "Hace falta iniciar sesión."
  - `elegir la nueva no escribe en el registro`: la cantidad de entradas no cambia.
  - `con la provisoria vencida no se entra y no queda ninguna sesión` (foco 4): `POST
    /api/usuarios/login` responde el mensaje de vencida, y la columna de sesiones de la persona queda
    como antes.
  - `con la provisoria vigente se entra`.
  - `sin la marca, un vencimiento viejo guardado no impide entrar`: con `vencimiento` en el pasado y
    `debeCambiarClave` falso (escritos por `payload.db.updateOne`), entra.

- [ ] **Step 2: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/integracion/clave-nueva.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implementar.** Sumar `"zod": "4.6.7"` a `apps/cms` (`pnpm --filter @axs/cms add
  zod@4.6.7`), comprobar con `git diff pnpm-lock.yaml` que no baja nada nuevo, y `pnpm audit`.

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`. Expected: todo en verde.

- [ ] **Step 5: Romper a mano:** cada condición del endpoint, en orden; el hook de vencida; la
  escritura como sistema (con la petición de la persona, la marca la deja en 403).

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): elegir la contraseña nueva y vencimiento de la provisoria`

---

### Task 6: El comando `permisos:clave-provisoria` para el dueño

**Implementa:** opus. **Riesgo:** item 2 (le da una contraseña a cualquiera). **Hazards:** los del
comando `permisos:adoptar`: el `--` de `payload run`, `MEDIA_DIR` temporal, `NODE_ENV` y `push`
(cabecera de `src/scripts/adoptar.ts`).

**Files:**
- Create: `apps/cms/src/scripts/claveProvisoria.ts` (entrada), `apps/cms/src/scripts/claveProvisoriaPorCorreo.ts`
- Modify: `apps/cms/package.json` (`"permisos:clave-provisoria": "payload run src/scripts/claveProvisoria.ts"`)
- Test: `apps/cms/tests/integracion/comando-clave-provisoria.test.ts` (nuevo)

**Interfaces:**
- Consumes: `aplicarClaveProvisoria`, `ACTOR_DE_SISTEMA`, `manejoDeLaBase`/`motivoParaNoArrancar`.
- Produces: `export async function claveProvisoriaPorCorreo(payload: Payload, correo: string):
  Promise<{ clave: string; vence: Date; horas: number } | null>`: busca el correo como lo guarda
  Payload (minúsculas, sin espacios); sin persona, `null` sin cambiar nada; con persona,
  `aplicarClaveProvisoria` con `createLocalReq({ user: ACTOR_DE_SISTEMA }, payload)`.
- Produces: la entrada lee `--correo <correo>` de `process.argv`, no arranca si
  `motivoParaNoArrancar` lo impide (igual que `adoptar.ts`), imprime la clave y el vencimiento y sale
  con 0; sin `--correo`: "Falta --correo <correo>." y 1; correo desconocido: "No hay ninguna persona
  con el correo <correo>." y 1. No lo importa ningún archivo de `src/app` ni `payload.config.ts`. Su
  cabecera dice la línea exacta: `NODE_ENV=production DATABASE_URI=... PAYLOAD_SECRET=...
  MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:clave-provisoria -- --correo <correo>`.

- [ ] **Step 1: Tests en rojo:**
  - `le pone una provisoria a la persona de ese correo y la devuelve`: la marca queda, la clave
    entra.
  - `sirve para el único Dueño de Axs, al que nadie restablece desde el panel`: otra persona de Axs
    con `personas.editar` recibe 403 en el endpoint; el comando sí lo hace.
  - `la entrada del registro dice que lo hizo el sistema`: `porSistema` verdadero, `autor` vacío,
    sin la clave.
  - `el correo se compara como lo guarda Payload`: `"  ADMIN-x@Prueba.Test "` encuentra a
    `admin-x@prueba.test`.
  - `un correo que no existe no cambia nada`: `null`, sin entradas nuevas.

- [ ] **Step 2: Verlos fallar.** Expected: FAIL.

- [ ] **Step 3: Implementar.**

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`.

- [ ] **Step 5: Probarlo de verdad** sobre una copia `axs_verif_clave_*` migrada, con la línea de
  la cabecera: imprime la clave, la clave entra por `POST /api/usuarios/login` contra un servidor
  de esa base (vista previa), y sin `--` responde "Falta --correo <correo>." sin tocar nada. Borrar
  la base.

- [ ] **Step 6: Sin ruta HTTP.** Run: `grep -rn "claveProvisoriaPorCorreo\|scripts/claveProvisoria"
  apps/cms/src/app apps/cms/payload.config.ts apps/cms/src/collections`. Expected: sin resultados.

- [ ] **Step 7:** typecheck, lint, commit: `feat(cms): comando de servidor para la contraseña provisoria del dueño`

---

### Task 7: El espacio elegido, validado en el servidor

**Implementa:** opus. **Riesgo:** none (presentación; lo que se ve lo siguen decidiendo las reglas).
**Hazards:** «Isolation is opt-in per rule» (el espacio nunca reemplaza `campoClienta`), «One
reader per stored shape» (`idDeRelacion` para leer ids).

**Files:**
- Create: `apps/cms/src/panel/espacio.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts` (`elegirEspacioDe`)
- Test: `apps/cms/tests/unitarios/panel/espacio.test.ts` (nuevo), `apps/cms/tests/integracion/espacios.test.ts` (nuevo)

**Interfaces:**
- Produces, en `espacio.ts`:
  ```ts
  export type Espacio = { tipo: "axs" } | { tipo: "clienta"; clienta: number };
  export interface OpcionDeEspacio { espacio: Espacio; nombre: string; slug: string | null; dominio: string | null; activa: boolean }
  export const CLAVE_DE_PREFERENCIA_DEL_ESPACIO = "espacio";
  export function leerEspacio(valor: unknown): Espacio | null;              // pura
  export function elegirEspacio(persona: Persona, elegido: Espacio | null, clientasExistentes: readonly number[]): Espacio | null; // pura, DP13
  export async function espacioDeLaPeticion(req: PayloadRequest): Promise<Espacio | null>;
  export async function espaciosDeLaPeticion(req: PayloadRequest): Promise<OpcionDeEspacio[]>;
  ```
  `leerEspacio` acepta solo `{ tipo: "axs" }` y `{ tipo: "clienta", clienta: <entero positivo> }`.
  `espacioDeLaPeticion`: `resolverPersona(req)`; sin persona, `null`; la preferencia de esa persona
  como la lee Payload (`payload-preferences` con `key`, `user.relationTo: "usuarios"` y
  `user.value`, `overrideAccess: true`, `req`; como `getPreferences` de
  `@payloadcms/next/dist/utilities/getPreferences.js`); los ids de clientas existentes, una vez por
  petición (caché en `WeakMap`); y `elegirEspacio`. `espaciosDeLaPeticion` da las opciones para el
  selector: Axs primero (solo para tipo `axs`, nombre "Axs") y las clientas por nombre.
- Produces, en `fabricas.ts`: `elegirEspacioDe(usuario: UsuarioDeTest, valor: unknown):
  Promise<void>` (por REST: `POST /api/payload-preferences/espacio` con `{ value }`).

- [ ] **Step 1: Tests unitarios en rojo** (`espacio.test.ts`, con personas armadas en el test):
  - `leerEspacio` acepta las dos formas y da `null` para `"sabrina"`, `{ tipo: "clienta", clienta:
    "3" }`, `{ tipo: "clienta", clienta: 0 }`, `{ tipo: "otro" }`, `null` y un número.
  - `una persona de clienta sin preferencia está en su clienta de menor id`.
  - `una persona de clienta que eligió una de sus clientas está en esa`.
  - `una clienta elegida fuera del alcance se ignora y queda el primer espacio`.
  - `una persona de clienta no puede estar en el espacio Axs`.
  - `una persona de Axs sin preferencia está en el espacio Axs`.
  - `una persona de Axs con todas puede estar en cualquier clienta que exista, y no en una que no existe`.
  - `una persona de Axs con alcance asignadas solo puede estar en Axs y en sus clientas` (foco 1).
  - `una persona inactiva no tiene espacio`.

- [ ] **Step 2: Tests de integración en rojo** (`espacios.test.ts`):
  - `la preferencia guardada por el panel decide el espacio`: con `elegirEspacioDe(duenoDeAxs, {
    tipo: "clienta", clienta: <id> })`, `espacioDeLaPeticion(peticionDe(duenoDeAxs))` da esa.
  - `la preferencia de otra persona no cuenta`.
  - `una clienta borrada después de elegirla deja el primer espacio, sin error` (foco 2).
  - `quitarle la clienta a la persona después de elegirla deja el primer espacio` (foco 2).
  - `con la marca de la contraseña provisoria no hay espacio`.
  - `el selector ofrece a una persona de Axs el espacio Axs y todas las clientas por nombre, y a una
    de clienta solo las suyas`.

- [ ] **Step 3: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run
  tests/unitarios/panel/espacio.test.ts tests/integracion/espacios.test.ts`. Expected: FAIL.

- [ ] **Step 4: Implementar.** `elegirEspacio` y `leerEspacio` no importan payload.

- [ ] **Step 5: Verde y suite.** Run: `pnpm test`.

- [ ] **Step 6: Romper a mano:** cada condición de `elegirEspacio`, cada forma de `leerEspacio`, el
  filtro por `user.value` y `user.relationTo`.

- [ ] **Step 7:** typecheck, lint, commit: `feat(cms): espacio elegido como preferencia validada en el servidor`

---

### Task 8: El filtro del espacio y la clienta por defecto al subir

**Implementa:** opus. **Riesgo:** item 2 (toca el campo `clienta` de los archivos, que es
aislamiento). **Hazards:** «An access `Where` never carries a malformed value», «On an update that
carries a file, only `beforeOperation` and the collection access rule run before Payload deletes
the previous file» (el `defaultValue` corre solo al crear), «A relationship field's `filterOptions`
also judges stored values on every update» (no se toca `filterOptions`), «The isolation lock lists
every collection».

**Files:**
- Create: `apps/cms/src/panel/filtroDelEspacio.ts`
- Modify: `apps/cms/src/collections/Medios.ts`, `Videos.ts`, `Usuarios.ts` (`admin.baseFilter`),
  `apps/cms/src/collections/archivosDeClienta.ts` (`defaultValue` de `campoClientaDelArchivo`)
- Test: `apps/cms/tests/integracion/filtro-del-espacio.test.ts` (nuevo),
  `apps/cms/tests/integracion/reglas-de-aislamiento.test.ts`

**Interfaces:**
- Consumes: `espacioDeLaPeticion` (tarea 7).
- Produces: `export function filtroDelEspacio(campo: "clienta" | "clientas"): BaseFilter`: en el
  espacio de una clienta, `{ [campo]: { equals: <id> } }`; si no, `null`.
- Produces: `export const clientaDelEspacio = async ({ req }: { req: PayloadRequest }):
  Promise<number | undefined>`: la clienta del espacio, o `undefined`. Payload lo aplica al crear,
  cuando el valor falta o el acceso de campo lo descarta
  (`payload/dist/fields/hooks/beforeValidate/getFallbackValue.js`), y después decide
  `asignarClientaDelArchivo`.

- [ ] **Step 1: Tests en rojo** (`filtro-del-espacio.test.ts`). Dos clientas, A y B, con fotos y
  videos cada una; el Dueño de Axs; la Dueña de A.
  - `en el espacio de una clienta, el filtro de medios deja solo sus fotos`: con el espacio en A,
    `Medios.admin.baseFilter({ req, limit: 10, page: 1, sort: "-createdAt" })` da `{ clienta: {
    equals: A } }`, y `payload.find` de medios con ese `where`, `req` y `overrideAccess: false` da
    solo las de A.
  - `videos usa el mismo filtro`, `usuarios filtra por clientas para el Equipo`: igual, con `{
    clientas: { equals: A } }` en usuarios.
  - `en el espacio Axs el filtro no restringe`: `null`.
  - `el filtro no reemplaza al acceso: con el filtro apagado, la Dueña de A sigue sin ver lo de B`:
    `GET /api/medios` y `GET /api/videos` como la Dueña de A no traen ningún id de B.
  - `elegir en la preferencia la clienta de otra no cambia nada`: la Dueña de A con preferencia B
    tiene filtro de A, y `GET /api/medios` sigue sin traer nada de B.
  - `la API no usa el espacio`: el Dueño de Axs en el espacio de A recibe por `GET /api/medios` las
    fotos de A y de B (el filtro es solo del panel).
  - `sin espacio el filtro no agrega nada y el acceso sigue negando`: una persona inactiva, `null`,
    y `GET /api/medios` 403.
  - `quien es de Axs y sube sin clienta dentro del espacio de una clienta la deja en esa clienta`:
    el Dueño de Axs en el espacio de A sube por `POST /api/medios` sin `clienta`; queda en A.
  - `en el espacio Axs, subir sin clienta pide elegirla`: 400 con "Hay que elegir de qué clienta es
    este archivo."
  - `quien tiene una sola clienta sube a la suya, aunque la preferencia diga otra`: la Dueña de A
    con preferencia B sube y queda en A.
  - `elegir la clienta a mano gana sobre la del espacio`: el Dueño de Axs en A sube con `clienta: B`
    y queda en B.
- `reglas-de-aislamiento.test.ts`, test nuevo `cada colección con datos de una clienta, salvo
  clientas, filtra el panel por el espacio`: para cada slug de `CON_DATOS_DE_CLIENTA` menos
  `clientas`, `payload.collections[slug].config.admin.baseFilter` está definido.

- [ ] **Step 2: Verlos fallar.** Expected: FAIL.

- [ ] **Step 3: Implementar.**

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`.

- [ ] **Step 5: Romper a mano:** el `baseFilter` de cada colección, `clientaDelEspacio`, la
  validación de alcance de `asignarClientaDelArchivo` (debe fallar `elegir en la preferencia la
  clienta de otra`).

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): listas del panel filtradas por espacio`

---

### Task 9: El menú y el buscador, como datos

**Implementa:** sonnet. **Riesgo:** none (el menú no decide seguridad).

**Files:**
- Create: `apps/cms/src/panel/menu.ts`, `apps/cms/src/panel/buscador.ts`
- Test: `apps/cms/tests/unitarios/panel/menu.test.ts`, `apps/cms/tests/unitarios/panel/buscador.test.ts`

**Interfaces:**
- Consumes: `Persona`, `puede`, `Espacio`.
- Produces, en `menu.ts` (no importa payload):
  ```ts
  export type IdDeItem = "inicio" | "clientas" | "personas" | "perfiles" | "registro" | "parametros" | "sitio" | "archivos" | "equipo" | "verSitio";
  export interface ItemDelMenu { id: IdDeItem; etiqueta: string; icono: string; ruta: string; grupo: "Accesos" | null; externo: boolean }
  export interface ContextoDelMenu { espacio: Espacio; rutaDelSitio: string | null; urlDelSitio: string | null }
  export function itemsDelMenu(persona: Persona, contexto: ContextoDelMenu): ItemDelMenu[];
  ```
  Espacio Axs: Inicio (`/admin`, `house`), Clientas (`/admin/clientas`, `storefront`,
  `clientas.ver`), grupo "Accesos": Personas (`/admin/personas`, `users`, `personas.ver`), Perfiles
  (`/admin/collections/perfiles`, `identification-badge`, `perfiles.ver`), Registro de cambios
  (`/admin/collections/cambios-de-acceso`, `clock-counter-clockwise`, `registro.ver`); y Parámetros
  (`/admin/globals/parametros`, `sliders-horizontal`, `parametros.ver`). Espacio de una clienta, con
  las etiquetas de DP16: Inicio o Resumen (`/admin`, `house`), Mi sitio o Sitio (`rutaDelSitio`,
  `browser`, `sitio.ver`), Fotos y videos (`/admin/fotos-y-videos`, `images-square`, `fotos.ver` o
  `videos.ver`), Mi equipo o Equipo (`/admin/equipo`, `users`, `personas.ver`), Ver el sitio
  (`urlDelSitio`, `globe`, `externo: true`).
- Produces, en `buscador.ts` (no importa payload):
  ```ts
  export interface Comando { etiqueta: string; icono: string; tipo: "Ir a" | "Acción" | "Clienta" | "Espacio"; destino: { ruta: string } | { espacio: Espacio } }
  export function comandosDelBuscador(items: readonly ItemDelMenu[], espacios: readonly { espacio: Espacio; nombre: string }[], actual: Espacio): Comando[];
  export function filtrarComandos(comandos: readonly Comando[], texto: string): Comando[];
  ```
  Un "Ir a" por ítem que no sea externo; "Subir fotos o videos" si está Fotos y videos;
  "Restablecer una contraseña" si están Personas o Equipo (va a esa lista); "Ir al espacio de
  <nombre>" por cada clienta que no sea la actual, y "Volver a Axs" si se puede estar en Axs y no
  se está. `filtrarComandos` compara sin mayúsculas ni tildes.

- [ ] **Step 1: Tests en rojo:**
  - `una Dueña ve Inicio, Mi sitio, Fotos y videos, Mi equipo y Ver el sitio, en ese orden`.
  - `una Editora no ve Mi equipo`.
  - `sin sitio no aparece Mi sitio, y sin dominio no aparece Ver el sitio`.
  - `quien solo ve videos ve Fotos y videos`.
  - `alguien de Axs en el espacio de una clienta ve Resumen, Sitio, Fotos y videos y Equipo`.
  - `en el espacio Axs, cada ítem aparece solo con su permiso de ver`: una persona con solo
    `personas.ver` ve Inicio y Personas, con grupo "Accesos"; sin ninguno de los tres, ningún ítem
    del grupo.
  - `Registro de cambios exige registro.ver, y Parámetros parametros.ver`.
  - `una persona de Axs con alcance asignadas no ve lo de plataforma` (foco 1): con un perfil con
    `registro.ver` y `parametros.ver`, no ve esos dos ítems (son de plataforma).
  - `una persona inactiva solo ve Inicio`.
  - Buscador: `ofrece lo mismo que el menú, más subir y cambiar de espacio`; `en el espacio de una
    clienta ofrece volver a Axs solo a quien es de Axs`; `filtrar ignora mayúsculas y tildes`
    ("parametros" encuentra "Parámetros"); `sin coincidencias, ninguno`.

- [ ] **Step 2: Verlos fallar.** Run: `pnpm --filter @axs/cms exec vitest run tests/unitarios/panel`.
  Expected: FAIL.

- [ ] **Step 3: Implementar.** Los textos de las etiquetas, en el código del panel (son diseño de
  Axs, no contenido de la clienta).

- [ ] **Step 4: Verde, sin payload, suite.** Run: `grep -nE "from \"(payload|@payloadcms)"
  apps/cms/src/panel/menu.ts apps/cms/src/panel/buscador.ts` (sin resultados) y `pnpm test`.

- [ ] **Step 5: Romper a mano** el permiso de cada ítem, una por ciclo.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): menú y buscador del panel como datos`

---

### Task 10: Dónde está en uso cada archivo

**Implementa:** sonnet. **Riesgo:** item 3 (cambia el recorrido que usa `impedirBorrarArchivoEnUso`,
que protege los archivos publicados).

**Files:**
- Modify: `apps/cms/src/collections/archivosDeClienta.ts`
- Create: `apps/cms/src/panel/sitio.ts`
- Test: `apps/cms/tests/unitarios/panel/donde-se-usa.test.ts` (nuevo); siguen
  `tests/integracion/medios.test.ts` y `videos.test.ts`

**Interfaces:**
- Produces, en `archivosDeClienta.ts`: `export function seccionesQueUsan(sitio: unknown, campo:
  string, idArchivo: number | string): string[]`: las claves de primer nivel del global en las que
  algún campo `campo` apunta al archivo, sin repetir y en el orden del global. `usaArchivo` pasa a
  ser `seccionesQueUsan(...).length > 0`, con el mismo resultado de hoy.
- Produces, en `panel/sitio.ts`: `export function globalDelSitio(payload: Payload, slugDeLaClienta:
  string | null): string | null` (`sitio-<slug>` si ese global existe en la configuración) y
  `export function etiquetaDeSeccion(payload: Payload, slugDelGlobal: string, clave: string):
  string` (la `label` del campo de primer nivel si es texto; si no, la clave con mayúscula inicial).

- [ ] **Step 1: Tests en rojo:** `una foto usada en una sección dice esa sección`; `en dos
  secciones dice las dos, en el orden del global`; `dos veces en la misma sección la dice una vez`;
  `encuentra el archivo dentro de listas y grupos`; `compara el id como número o como texto`; `un
  campo con otro nombre no cuenta`; `sin uso, ninguna`.

- [ ] **Step 2: Verlos fallar.** Expected: FAIL.

- [ ] **Step 3: Implementar** y mantener `impedirBorrarArchivoEnUso` con el mismo resultado.

- [ ] **Step 4: Verde y suite.** Run: `pnpm test` (con los tests de borrado de una foto y un video
  en uso de `medios.test.ts` y `videos.test.ts`).

- [ ] **Step 5: Romper a mano** el recorrido de listas y la comparación de ids, y ver fallar el
  unitario y el de borrado en uso.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): saber en qué sección del sitio se usa un archivo`

---

### Task 11: La tabla de permisos, como datos

**Implementa:** sonnet. **Riesgo:** none (el servidor completa y juzga los permisos como hoy).

**Files:**
- Create: `apps/cms/src/panel/tablaDePermisos.ts`
- Test: `apps/cms/tests/unitarios/panel/tabla-de-permisos.test.ts` (nuevo)

**Interfaces:**
- Consumes: `CATALOGO`, `completarPermisos`.
- Produces (no importa payload):
  ```ts
  export type ColumnaDePermiso = "ver" | "crear" | "editar" | "borrar" | "asignar";
  export const COLUMNAS: readonly { columna: ColumnaDePermiso; etiqueta: string }[]; // Ver, Crear, Editar, Borrar, Asignar
  export interface CeldaDePermiso { clave: ClavePermiso; etiqueta: string; reservado: boolean }
  export interface FilaDePermisos { modulo: string; nombre: string; celdas: Partial<Record<ColumnaDePermiso, CeldaDePermiso>> }
  export function tablaDePermisos(tipo: TipoDePersona, catalogo?: Catalogo): FilaDePermisos[];
  export function alMarcar(claves: readonly string[], clave: string, catalogo?: Catalogo): ClavePermiso[];
  export function alDesmarcar(claves: readonly string[], clave: string, catalogo?: Catalogo): ClavePermiso[];
  ```
  Filas: Contenido del sitio (`sitio`), Fotos, Videos, Personas, Clientas, Perfiles, Registro de
  cambios, Parámetros. Columnas por la acción de la clave: `ver` a Ver; `crear` y `subir` a Crear;
  `editar` a Editar; `borrar` a Borrar; `asignarPerfiles` a Asignar. Para tipo `clienta`, solo las
  claves de nivel clienta (un perfil de clienta no aporta las de plataforma; filas sin celdas no
  salen). `alMarcar` suma lo requerido (`completarPermisos`); `alDesmarcar` saca la clave y todo lo
  que la requiere, de forma transitiva.

- [ ] **Step 1: Tests en rojo:**
  - `cada clave del catálogo ocupa exactamente una celda de la tabla de Axs` (una clave nueva con
    una acción sin columna hace fallar la suite).
  - `un perfil de tipo clienta no muestra claves de plataforma`.
  - `las celdas reservadas llevan la marca, y solo esas`.
  - `marcar subir fotos marca ver fotos y ver clientas`.
  - `desmarcar ver fotos desmarca subir, editar y borrar fotos, y editar el sitio`.
  - `desmarcar algo que no estaba no cambia nada`.

- [ ] **Step 2: Verlos fallar.** **Step 3: Implementar.** **Step 4: Verde, sin payload, suite.**
  **Step 5: Romper a mano** el mapa de columnas y el cierre de `alDesmarcar`.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): tabla de permisos de un perfil como datos`

---

### Task 12: Español y marca de Axs en todo el panel, también en el ingreso

**Implementa:** sonnet. **Riesgo:** item 5 (dependencias nuevas). **Reemplaza:**
`admin.components.graphics.Logo` y `graphics.Icon` de Payload por `Logo` e `Icono` propios. **Estila
con variables CSS:** las de tema de Payload (`--theme-bg`, `--theme-text`, `--theme-elevation-*`,
`--theme-success-*`, `--theme-error-*`, `--font-body`, `--style-radius-s/m/l`), `AppHeader` (finito,
sin avatar ni botón de menú móvil), botones, campos, tablas de lista y la pantalla de ingreso.

**Files:**
- Modify: `apps/cms/payload.config.ts` (`i18n`, `admin.theme: "light"`, `admin.meta`,
  `admin.components.graphics`), `apps/cms/src/app/(payload)/layout.tsx`, `apps/cms/package.json`,
  `pnpm-lock.yaml`, labels de colecciones y globales en español (`Usuarios`: "Persona"/"Personas";
  `Medios`: "Foto"/"Fotos"; `Clientas`: "Clienta"/"Clientas"; `sitio-sabrina`: "Sitio de Sabrina")
- Create: `apps/cms/src/panel/textos.ts`, `apps/cms/src/panel/componentes/Logo.tsx`,
  `apps/cms/src/panel/componentes/Icono.tsx`, `apps/cms/src/panel/estilos/panel.css`
- Modify: `apps/cms/src/app/(payload)/admin/importMap.js` (generado)
- Test: `tests/integracion/videos.test.ts:226` y `tests/integracion/aislamiento.test.ts:909` (el
  mensaje pasa a "Este campo es obligatorio."), `tests/unitarios/panel/textos.test.ts` (nuevo),
  `tests/integracion/etiquetas-del-panel.test.ts`

**Interfaces:**
- Produces: `i18n: { supportedLanguages: { es }, fallbackLanguage: "es", translations: { es:
  TEXTOS_DEL_PANEL } }`, con `es` de `@payloadcms/translations/languages/es`.
- Produces, en `textos.ts`: `export const TEXTOS_DEL_PANEL` con las sobrescrituras en voseo (DP23)
  como mínimo de: `general.dashboard` "Inicio", `authentication.login` "Ingresar",
  `authentication.logOut` "Salir", `authentication.forgotPassword` "¿Te olvidaste la
  contraseña?", `error.notAllowedToPerformAction` "No tenés permiso para hacer esto.", y todo
  valor de `es` (`@payloadcms/translations/dist/languages/es.js`) que diga "tienes", "puedes",
  "debes" o "quieres", reescrito en voseo; y un grupo `axs` con los textos propios que usen los
  componentes.
- Produces: `Logo` (palabra "axs" en Onest 700 con el acento, para el ingreso) e `Icono` (cuadrado
  redondeado con "a"), sin SVG.
- Produces, en `panel.css`: las variables de la maqueta (`--fondo`, `--lateral`, `--linea`,
  `--borde`, `--tinta`, `--apagado`, `--acento`, `--acento-fuerte`, `--suave`, `--lienzo`,
  `--hover`, `--ok`, `--alerta`, `--alerta-suave`, `--r`, `--rc`, `--curva`, con sus valores
  `oklch` de `index.html:14-19`) asignadas a las de tema de Payload, `--font-body` con la variable
  de Onest, y el bloque `prefers-reduced-motion`.
- Produces, en `layout.tsx`: `Onest` de `next/font/google` (`subsets: ["latin"]`, `variable`),
  `htmlProps={{ className: onest.variable }}` en `RootLayout`, e importa
  `@phosphor-icons/web/regular`, `@phosphor-icons/web/fill` y `panel.css` después de
  `@payloadcms/next/css`.

- [ ] **Step 1: Tests en rojo:** los dos mensajes existentes en español;
  `textos.test.ts`: `los textos propios del panel no tienen em-dash` (recorre `TEXTOS_DEL_PANEL`
  entero) y `no tutean` (ningún valor con "tienes", "puedes", "debes", "quieres"); un test nuevo
  `Payload responde en español` (`POST /api/videos` sin nombre da "Este campo es obligatorio.");
  `etiquetas-del-panel.test.ts` suma las etiquetas de las colecciones.

- [ ] **Step 2: Verlos fallar.** Expected: FAIL.

- [ ] **Step 3: Implementar.** `pnpm --filter @axs/cms add @payloadcms/translations@3.93.0
  @phosphor-icons/web@2.1.2`; `git diff pnpm-lock.yaml` no baja paquetes nuevos; `pnpm audit`;
  regenerar el importMap.

- [ ] **Step 4: Verde y suite.** Run: `pnpm test`, `pnpm --filter @axs/cms typecheck`, `lint`.

- [ ] **Step 5: En el navegador** (vista previa): la pantalla de ingreso con el logo propio, en
  español y en Onest; un error de ingreso en español; la lista de fotos y la edición de una foto en
  español, con el acento verde y sin ningún azul de Payload; `getComputedStyle(document.body).fontFamily`
  empieza por Onest; ninguna fuente Inter en las pedidas por la red; en 390×844 se lee y se usa.
  Capturas en `$T`.

- [ ] **Step 6:** commit: `feat(cms): panel en español con la marca de Axs`

---

### Task 13: La pantalla de la contraseña nueva

**Implementa:** sonnet. **Riesgo:** none (interfaz; el servidor ya lo exige, tareas 3 y 5).
**Reemplaza:** `admin.components.views.unauthorized` (`UnauthorizedView` de Payload) por
`SinAcceso`. **Suma:** la vista `claveNueva` en `/clave-nueva`, con `MinimalTemplate`.

**Files:**
- Create: `apps/cms/src/panel/vistas/exigirVista.ts`, `apps/cms/src/panel/vistas/SinAcceso.tsx`,
  `apps/cms/src/panel/vistas/ClaveNueva.tsx`, `apps/cms/src/panel/vistas/FormularioClaveNueva.tsx`
- Modify: `apps/cms/payload.config.ts` (`admin.components.views`), `importMap.js`

**Interfaces:**
- Produces: `export async function exigirVista(initPageResult: InitPageResult, permiso: ClavePermiso
  | null): Promise<Persona>`: sin `req.user`, `redirect` al ingreso con `redirect=` de la ruta; con
  `debeCambiarSuClave`, `redirect("/admin/clave-nueva")`; sin persona o sin el permiso, `notFound()`.
  Las rutas con `formatAdminURL` de `payload/shared`. La usan todas las vistas propias.
- Produces: `SinAcceso`: con la marca, `redirect("/admin/clave-nueva")`; si no, "No tenés acceso a
  esta parte del panel." con "Volver al inicio" y "Salir".
- Produces: `ClaveNueva`: sin sesión, al ingreso; sin la marca, a `/admin`; con la marca, el
  formulario con los textos de la maqueta (`index.html:362`): título "Elegí tu contraseña nueva",
  "Entraste con una contraseña provisoria. Para seguir, elegí una que solo sepas vos.", campo
  "Contraseña nueva", requisitos "Al menos 10 caracteres" y "Distinta de la provisoria" (el segundo
  se marca cuando hay texto; lo comprueba el servidor), "Guardar y entrar", y "Salir" (DP26) a
  `/admin/logout`. Envía a `POST /api/usuarios/clave-nueva`, muestra el mensaje del servidor junto
  al campo y, si sale bien, va a `/admin` con el aviso "Contraseña nueva guardada."

- [ ] **Step 1: En el navegador** (vista previa), antes de implementar, comprobar lo que hoy pasa:
  con una Editora restablecida por `curl`, entrar con la provisoria lleva a la pantalla de
  "Unauthorized" de Payload, en inglés o sin forma.

- [ ] **Step 2: Implementar.** Regenerar el importMap.

- [ ] **Step 3: En el navegador:** entrar con la provisoria lleva a `/admin/clave-nueva`; ir a mano
  a `/admin`, `/admin/collections/medios` y `/admin/fotos-y-videos` vuelve ahí; con 9 caracteres
  muestra "La contraseña nueva tiene que tener al menos 10 caracteres."; con la provisoria, "La
  contraseña nueva tiene que ser distinta de la provisoria."; con una válida entra al panel con el
  aviso, y la provisoria ya no entra; "Salir" cierra la sesión. Comprobar que la pantalla no se cae
  cuando el panel pide `me` y recibe 403 (consola y red); si se cae, parar y avisar. Con una
  provisoria vencida (por `curl` y SQL en `axs_verif_panel`), el ingreso muestra el mensaje de
  vencida. Todo con teclado, en las dos medidas.

- [ ] **Step 4:** `pnpm test`, typecheck, lint, commit: `feat(cms): pantalla para elegir la contraseña nueva`

---

### Task 14: Fotos y videos en una sola biblioteca

**Implementa:** sonnet. **Riesgo:** none (lee con el acceso de la persona y el filtro, ya probados).
**Suma:** la vista `fotosYVideos` en `/fotos-y-videos`. Usa de Payload el cajón de subida en lote
(`useBulkUpload`, `useBulkUploadDrawerSlug`, `useModal`) y el cajón de documento
(`useDocumentDrawer`) para editar o borrar un archivo; no reemplaza las listas de `medios` y
`videos`, que siguen para los cajones de los campos del sitio.

**Files:**
- Create: `apps/cms/src/panel/datos/archivosDelEspacio.ts`, `apps/cms/src/panel/vistas/FotosYVideos.tsx`,
  `apps/cms/src/panel/vistas/Biblioteca.tsx`
- Modify: `apps/cms/payload.config.ts`, `importMap.js`
- Test: `apps/cms/tests/integracion/biblioteca.test.ts` (nuevo)

**Interfaces:**
- Consumes: `espacioDeLaPeticion`, `seccionesQueUsan`, `globalDelSitio`, `etiquetaDeSeccion`.
- Produces:
  ```ts
  export interface ArchivoDeLaBiblioteca { coleccion: "medios" | "videos"; id: number; titulo: string; url: string; enUso: string[]; creado: string }
  export async function archivosDelEspacio(req: PayloadRequest): Promise<ArchivoDeLaBiblioteca[] | null>; // null fuera del espacio de una clienta
  ```
  Lee `medios` y `videos` con `req`, `overrideAccess: false` y `{ clienta: { equals: <id> } }`;
  `titulo` es `textoAlternativo` o `nombre`; `enUso`, las etiquetas de las secciones del sitio de
  esa clienta. Más nuevos primero (DP19). Una biblioteca sin permiso de ver no se lee.
- Produces: la vista, con `exigirVista(initPageResult, null)` y al menos `fotos.ver` o
  `videos.ver`; textos de la maqueta (`index.html:286`): "Fotos y videos", "Todo lo que podés usar
  en el sitio. Cada archivo dice dónde está en uso.", filtro "Todo", "Fotos", "Videos", zona
  "Arrastrá fotos o videos acá" con "Fotos JPG, PNG, WebP o AVIF. Videos MP4. Hasta 10 MB cada
  uno." y "Elegir archivos", y cada archivo con "Foto" o "Video" y "en uso en <sección>" o "Sin
  usar". Los botones de subir aparecen solo con `fotos.subir` o `videos.subir`.

- [ ] **Step 1: Tests en rojo** (`biblioteca.test.ts`): `lista las fotos y los videos de la clienta
  del espacio, más nuevos primero, cada uno con dónde está en uso` (con `seedSabrina`); `no lista
  lo de otra clienta aunque quien mira sea de Axs`; `sin fotos.ver no lista fotos, y sí videos con
  videos.ver`; `en el espacio Axs devuelve null`.

- [ ] **Step 2: Verlos fallar. Step 3: Implementar. Step 4: Verde y suite.**

- [ ] **Step 5: En el navegador:** como la Dueña de Sabrina: la grilla con las fotos y videos del
  seed y dónde se usa cada uno; el filtro Todo, Fotos, Videos; arrastrar una foto abre el cajón de
  subida de fotos y queda en Sabrina; arrastrar un video, el de videos; las dos juntas, "Subí las
  fotos y los videos por separado."; abrir una foto en uso y querer borrarla muestra el mensaje de
  en uso. Como el Dueño de Axs en el espacio de Sabrina: solo lo de Sabrina, y una subida queda en
  Sabrina sin elegir clienta. Teclado y las dos medidas.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): biblioteca de fotos y videos por espacio`

---

### Task 15: Equipo, Personas y Clientas

**Implementa:** sonnet. **Riesgo:** none (lectura con el acceso de la persona). **Suma:** las
vistas `equipo` (`/equipo`), `personas` (`/personas`) y `clientas` (`/clientas`). Elegir una
clienta usa `usePreferences().setPreference` de `@payloadcms/ui`.

**Files:**
- Create: `apps/cms/src/panel/datos/personasYClientas.ts`, `apps/cms/src/panel/vistas/Equipo.tsx`,
  `Personas.tsx`, `Clientas.tsx`, `ListaDePersonas.tsx`, `FilaDeClienta.tsx`
- Modify: `apps/cms/payload.config.ts`, `importMap.js`
- Test: `apps/cms/tests/integracion/equipo-y-clientas.test.ts` (nuevo)

**Interfaces:**
- Consumes: `espacioDeLaPeticion`, `filtroDelEspacio`, `nombreVisible`, `CLAVE_DE_PREFERENCIA_DEL_ESPACIO`.
- Produces:
  ```ts
  export interface PersonaDeLaLista { id: number; nombre: string; correo: string; perfiles: string[]; clientas: string[]; esVos: boolean }
  export async function personasDelEspacio(req: PayloadRequest): Promise<PersonaDeLaLista[]>;
  export interface ClientaDeLaLista { id: number; nombre: string; dominio: string | null; activa: boolean }
  export async function clientasDeLaLista(req: PayloadRequest): Promise<ClientaDeLaLista[]>;
  ```
  `personasDelEspacio`: con `req`, `overrideAccess: false`, `depth: 1`; en el espacio de una
  clienta, `{ clientas: { equals: <id> } }` y solo tipo `clienta`; en el espacio Axs, todas las que
  se pueden ver. `perfiles` y `clientas` son nombres, solo los que llegan poblados.
- Produces: las tres vistas con `exigirVista` (`personas.ver`, `personas.ver`, `clientas.ver`) y
  los textos de la maqueta (`index.html:287-291, 299-301`): "Mi equipo" o "Equipo de <clienta>",
  "Quiénes pueden entrar a este panel y qué puede hacer cada una."; "Personas", "Todas las personas
  que entran al panel, de Axs y de cada clienta."; "Sumar persona" (solo con `personas.crear`, a
  `/admin/collections/usuarios/create`); "(vos)" junto a la propia; en Personas, los perfiles y las
  clientas; "Clientas" con "Nueva clienta" (solo con `clientas.crear`) y cada fila con DP25. Una
  fila de persona abre su ficha (`/admin/collections/usuarios/<id>`); una de clienta guarda la
  preferencia `espacio` y va a `/admin`.

- [ ] **Step 1: Tests en rojo:** `el Equipo de una clienta lista a sus personas y no a las de otra
  ni a las de Axs`; `Personas, en el espacio Axs, lista a todas las que se pueden ver, con sus
  perfiles y clientas`; `una Dueña no lista personas de Axs aunque mire Personas`; `la propia
  persona sale marcada`; `clientasDeLaLista da a una Dueña solo su clienta`.

- [ ] **Step 2: Verlos fallar. Step 3: Implementar. Step 4: Verde y suite.**

- [ ] **Step 5: En el navegador:** como el Dueño de Axs, Clientas lista las dos y elegir Sabrina
  deja el panel en su espacio (lo dice el inicio de Payload todavía; el aviso llega con el menú);
  Personas lista a todos; como la Dueña, `/admin/equipo` muestra su equipo con "(vos)" y "Sumar
  persona", y `/admin/clientas` da "no encontrada"; como la Editora, `/admin/equipo` da "no
  encontrada". Teclado y las dos medidas.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): equipo, personas y clientas en el panel`

---

### Task 16: La ficha de la persona y el botón Restablecer

**Implementa:** sonnet. **Riesgo:** none (el endpoint decide, tarea 4). **Suma:** el campo `ui`
`acceso` en `usuarios`, con el componente `AccesoDeLaPersona`; el resto de la ficha es la vista de
edición de Payload con etiquetas en español.

**Files:**
- Create: `apps/cms/src/panel/campos/AccesoDeLaPersona.tsx`, `apps/cms/src/panel/campos/DialogoRestablecer.tsx`
- Modify: `apps/cms/src/collections/Usuarios.ts` (campo `acceso`, `label` de `tipo` "Tipo",
  `perfiles` "Qué puede hacer", `alcance` "Alcance", `clientas` "Clientas"), `importMap.js`
- Test: `tests/integracion/etiquetas-del-panel.test.ts`

**Interfaces:**
- Consumes: `POST /api/usuarios/:id/clave-provisoria` (tarea 4).
- Produces: `AccesoDeLaPersona` (cliente; `useDocumentInfo`, `useAuth`): en la ficha propia,
  "Contraseña", "La cambiás cuando quieras." y "Cambiar" a `/admin/account`; en la de otra,
  "Contraseña", "Si se la olvidó, le generás una provisoria." y "Restablecer" (el botón se ve con
  `personas.editar` en los permisos de la sesión; el servidor decide). Con una provisoria pendiente
  dice hasta cuándo vale.
- Produces: `DialogoRestablecer` (`<dialog>` nativo con `showModal`), con los textos de la maqueta
  (`index.html:356-358`): "¿Restablecer la contraseña de <nombre>?", "Se cierra su sesión en todos
  lados y la contraseña actual deja de servir. Al entrar con la provisoria va a tener que elegir
  una nueva.", "Cancelar" y "Restablecer"; después "Contraseña provisoria de <nombre>", "Pasásela
  vos, por ejemplo por WhatsApp. No se vuelve a mostrar y vence en <horas> horas.", la clave en
  monoespaciada con "Copiar contraseña" (avisa "Copiada" en una región `aria-live`), y "Listo". Un
  403 muestra el mensaje del servidor. Al cerrar, la clave no queda en el estado del componente.

- [ ] **Step 1: Test en rojo:** `etiquetas-del-panel.test.ts` suma `usuarios.tipo` "Tipo",
  `usuarios.perfiles` "Qué puede hacer", `usuarios.alcance` "Alcance", `usuarios.clientas`
  "Clientas". Verlo fallar.

- [ ] **Step 2: Implementar.** Regenerar el importMap.

- [ ] **Step 3: Verde y suite.** Run: `pnpm test`.

- [ ] **Step 4: En el navegador:** como la Dueña, en la ficha de la Editora, "Restablecer",
  confirmar, ver la clave, copiarla (el portapapeles la tiene), "Listo"; volver a abrir la ficha no
  la muestra; en otra ventana privada la Editora entra con esa clave y cae en la pantalla de la
  tarea 13. En su propia ficha, "Cambiar". Como la Editora (después de elegir la nueva), la ficha de
  la Dueña no muestra "Restablecer". Teclado (el diálogo atrapa el foco, Escape cierra) y las dos
  medidas.

- [ ] **Step 5:** typecheck, lint, commit: `feat(cms): ficha de la persona con restablecer la contraseña`

---

### Task 17: El editor de perfiles como tabla de casillas

**Implementa:** sonnet. **Riesgo:** none (el campo guarda la misma lista y los hooks de
`reglasDePerfiles.ts` juzgan igual). **Reemplaza:** el `SelectField` de Payload del campo
`perfiles.permisos` (`admin.components.Field`) por `CampoPermisos`.

**Files:**
- Create: `apps/cms/src/panel/campos/CampoPermisos.tsx` (servidor), `apps/cms/src/panel/campos/TablaDePermisos.tsx` (cliente)
- Modify: `apps/cms/src/collections/Perfiles.ts`, `importMap.js`

**Interfaces:**
- Consumes: `tablaDePermisos`, `alMarcar`, `alDesmarcar`, `COLUMNAS` (tarea 11), `esDuenoDeAxs`,
  `resolverPersona`.
- Produces: `CampoPermisos` arma la tabla para el `tipo` del documento (sin tipo todavía, pide
  elegirlo antes) y calcula `puedeReservados = esDuenoDeAxs(persona)`; `TablaDePermisos` usa
  `useField<string[]>({ path })`, una `<table>` con `<th scope>` y una casilla de 44×44 por celda
  con `aria-label` "<acción>: <módulo>" (más " (reservado)" y el candado `lock-simple` en las
  reservadas, deshabilitadas sin `puedeReservados`), y el aviso de la maqueta (`index.html:294`):
  "Los permisos con candado son reservados: solo el Dueño de Axs los reparte. Al marcar una acción
  se marca sola la de ver." En un perfil protegido, todo en solo lectura.

- [ ] **Step 1: En el navegador, antes:** la edición de un perfil muestra el select múltiple de
  Payload; anotar la lista guardada del perfil Editora.

- [ ] **Step 2: Implementar.** Regenerar el importMap.

- [ ] **Step 3: En el navegador:** como el Dueño de Axs, un perfil nuevo de tipo clienta muestra
  solo las filas de nivel clienta; marcar "Crear: Fotos" marca "Ver: Fotos" (y "Ver: Clientas");
  desmarcar "Ver: Fotos" desmarca la fila; guardar y comprobar por `GET /api/perfiles/<id>` que
  `permisos` es la lista de claves de siempre; las reservadas llevan candado. Como una persona de
  Axs con `perfiles.ver` y sin ser dueña, las reservadas están deshabilitadas. Los perfiles
  protegidos se ven en solo lectura. Teclado y 390×844 (la tabla se desliza de costado).

- [ ] **Step 4:** `pnpm test` (con `perfiles.test.ts` y `campos-de-perfiles.test.ts` sin cambios),
  typecheck, lint, commit: `feat(cms): permisos del perfil como tabla de casillas`

---

### Task 18: El inicio de Axs y el resumen de la clienta

**Implementa:** sonnet. **Riesgo:** none. **Reemplaza:** `admin.components.views.dashboard`
(`DefaultDashboard` de Payload) por `Inicio`, que dibuja `InicioDeAxs` o `ResumenDeLaClienta`
según el espacio. Payload ya lo envuelve en su plantilla (`views/Dashboard/index.js`).

**Files:**
- Create: `apps/cms/src/panel/frasesDelRegistro.ts`, `apps/cms/src/panel/datos/inicio.ts`,
  `apps/cms/src/panel/vistas/Inicio.tsx`, `InicioDeAxs.tsx`, `ResumenDeLaClienta.tsx`
- Modify: `apps/cms/payload.config.ts`, `importMap.js`
- Test: `apps/cms/tests/unitarios/panel/frases-del-registro.test.ts` (nuevo),
  `apps/cms/tests/integracion/inicio.test.ts` (nuevo)

**Interfaces:**
- Produces, en `frasesDelRegistro.ts` (no importa payload):
  `export function fraseDelCambio(entrada: { accion: AccionDeRegistro; porSistema?: boolean | null;
  autor: string | null; persona: string | null; perfil: string | null }): string` y `export
  function cuandoFue(fecha: Date, ahora: Date): string` (DP24). Frases: perfilCreado "<autor> creó
  el perfil <perfil>", perfilEditado "<autor> editó el perfil <perfil>", perfilBorrado "<autor>
  borró el perfil <perfil>", perfilesDePersona "<autor> cambió los perfiles de <persona>",
  alcanceDePersona "<autor> cambió las clientas de <persona>", claveProvisoria "<autor> restableció
  la contraseña de <persona>"; autor "El sistema" con `porSistema`, "Alguien" sin autor.
- Produces, en `datos/inicio.ts`: `ultimosCambios(req: PayloadRequest, cantidad: number)` (con
  `req` y `overrideAccess: false`; sin `registro.ver`, lista vacía) y `resumenDeLaClienta(req:
  PayloadRequest)` (la clienta del espacio con `nombre`, `activa`, `dominio`; y del sitio, si se
  puede ver, la ruta, `updatedAt` y la primera foto que use: DP18).
- Produces: `InicioDeAxs` con "Hola, <nombreVisible>", "Nueva clienta" (con `clientas.crear`), la
  sección "Clientas" (las filas de la tarea 15), "Últimos cambios de acceso" (tres) y "Ver todo el
  registro" (con `registro.ver`). `ResumenDeLaClienta` con "Hola, <nombre de la clienta>" para la
  persona de clienta o el nombre de la clienta y "Estás en el espacio de esta clienta. Lo que
  cambies acá lo ve en su sitio." para alguien de Axs, la tarjeta del sitio y "¿Qué querés hacer?"
  con los atajos de DP18 que su permiso permita.

- [ ] **Step 1: Tests en rojo:** cada frase; "El sistema" y "Alguien"; `cuandoFue` da "Hoy, 15:20",
  "Ayer, 18:42" y "12 de diciembre, 10:05" con fechas fijas en la zona de Formosa, también cerca de
  la medianoche UTC. `inicio.test.ts`: `ultimosCambios trae los últimos tres, el más nuevo primero`;
  `sin registro.ver no trae nada`; `una Editora sin sitio.ver recibe el resumen sin el sitio`.

- [ ] **Step 2: Verlos fallar. Step 3: Implementar. Step 4: Verde y suite.**

- [ ] **Step 5: En el navegador:** como el Dueño de Axs en el espacio Axs, el inicio de Axs con el
  restablecimiento de la tarea 16 en "Últimos cambios de acceso"; elegir Sabrina (desde Clientas)
  muestra su resumen; como la Dueña, "Hola, Sabrina Báez" (o el nombre de su clienta) con los
  atajos; como la Editora, sin "Ver todo el registro". Teclado y las dos medidas.

- [ ] **Step 6:** typecheck, lint, commit: `feat(cms): inicio de Axs y resumen de la clienta`

---

### Task 19: El menú lateral propio, con el selector de espacio y el buscador

**Implementa:** opus (mucha interacción y accesibilidad). **Riesgo:** none (el menú no decide
nada). **Reemplaza:** `admin.components.Nav` (`DefaultNav` de Payload, con su `NavToggler` y
`NavHamburger`) por `Menu`. `DefaultTemplate` le pasa `req` (`templates/Default/index.js:46-58`).

**Files:**
- Create: `apps/cms/src/panel/componentes/Menu.tsx` (servidor), `MenuCliente.tsx`,
  `SelectorDeEspacio.tsx`, `Buscador.tsx`, `CuentaDelMenu.tsx`
- Modify: `apps/cms/payload.config.ts`, `apps/cms/src/panel/estilos/panel.css`, `importMap.js`

**Interfaces:**
- Consumes: `resolverPersona`, `espacioDeLaPeticion`, `espaciosDeLaPeticion`, `itemsDelMenu`,
  `comandosDelBuscador`, `filtrarComandos`, `globalDelSitio`, `nombreVisible`.
- Produces: `Menu` calcula en el servidor la persona, el espacio, las opciones, los ítems (con
  `rutaDelSitio` de `globalDelSitio` y `urlDelSitio` del dominio) y los comandos, y se los pasa a
  `MenuCliente`. Lo que dibuja, como la maqueta (`index.html:306-317, 329-348`):
  - arriba, el espacio actual (logo, nombre, "Plataforma" o "Sitio a medida"); con más de una
    opción, botón con `aria-haspopup="menu"` que abre "Cambiar de espacio" (Axs y "Clientas") y
    "Nueva clienta" con `clientas.crear`; elegir guarda la preferencia `espacio`, va a `/admin` y
    refresca. Una persona con un solo espacio no ve el selector.
  - "Achicar el menú" / "Mostrar el menú" (`aria-expanded`), que guarda `menuAchicado` (DP22) y deja
    solo los íconos.
  - "Buscar" con `⌘K` (`Ctrl+K` fuera de Mac): un `<dialog>` modal con el campo "¿Qué querés
    hacer?", la lista filtrada, flechas para moverse, Enter para elegir, Escape para cerrar, y "No
    hay resultados." Se abre con un `keydown` en `document`.
  - los ítems, con el actual marcado (`aria-current="page"`, ícono `fill`) y el grupo "Accesos".
  - con alguien de Axs en el espacio de una clienta, "Estás en el espacio de <clienta>" y "Salir",
    que vuelve al espacio Axs.
  - abajo, la cuenta (inicial, `nombreVisible`, correo) con "Mi cuenta", "Cambiar contraseña" (los
    dos a `/admin/account`) y "Salir" (`/admin/logout`).
  - hasta 700 px de ancho, la barra inferior con los ítems y una barra superior con el espacio y la
    lupa (`index.html:213-231`); se ocultan el `NavHamburger` y el avatar de `AppHeader`.

- [ ] **Step 1: En el navegador, antes:** captura del menú de Payload en las dos medidas.

- [ ] **Step 2: Implementar.** Regenerar el importMap.

- [ ] **Step 3: En el navegador:**
  - como la Dueña de Sabrina: sin selector, ítems "Inicio", "Mi sitio", "Fotos y videos", "Mi
    equipo", "Ver el sitio" (si la clienta tiene dominio); el actual marcado en cada pantalla;
  - como la Editora: sin "Mi equipo";
  - como el Dueño de Axs: el selector con Axs y las dos clientas; elegir Sabrina cambia el menú, el
    aviso "Estás en el espacio de Sabrina Báez" y el inicio; "Salir" vuelve a Axs; el espacio
    elegido se mantiene al salir y entrar de nuevo, y en otro navegador;
  - con una persona de Axs con alcance asignadas: el selector solo con Axs y su clienta;
  - el buscador: `⌘K` abre, escribir "fotos" filtra, flechas y Enter navegan, Escape cierra y el foco
    vuelve a donde estaba; "Ir al espacio de" cambia de espacio;
  - achicar el menú y recargar lo deja achicado; con el menú achicado cada ícono tiene su nombre
    (`title` y nombre accesible);
  - en 390×844, la barra inferior y la superior, sin el menú de Payload;
  - con `prefers-reduced-motion: reduce`, sin transiciones; todo con teclado.

- [ ] **Step 4:** `pnpm test`, typecheck, lint, commit: `feat(cms): menú lateral por espacios con buscador`

---

### Task 20: Cierre

**Implementa:** opus. **Riesgo:** item 2 (la rotura de reglas sobre una copia es la última
barrera antes de fusionar).

**Files:**
- Modify: `docs/auditoria/cambios/2026-12-feat-panel-espacios/README.md` (estado y `## Cierre`),
  `decisiones.md` (las DP que falten), `docs/arquitectura/overview.md` (espacios, contraseña
  provisoria, global `parametros`, 26 permisos)

- [ ] **Step 1: Romper las reglas sobre una copia** (CLAUDE.md: el cambio toca permisos): en una
  copia de trabajo fuera del repo, una por vez, romper `debeCambiarSuClave` en `resolverPersona`,
  `protegerCamposDeClave`, `soloElegirLaClaveNueva`, `accesoAlPanel`, cada condición de
  `restablecerClave` y de `elegirClaveNueva`, `rechazarProvisoriaVencida`, `elegirEspacio` y
  `filtroDelEspacio`, y anotar qué test falló en cada caso. Si alguna rotura no hace fallar ningún
  test, se suma el test que falta y se vuelve a la tarea dueña.

- [ ] **Step 2: Recorrido completo en el navegador** con la vista previa: ingreso, los dos tipos de
  espacio, cada pantalla nueva, restablecer y elegir la nueva de punta a punta, el comando del dueño
  contra `axs_verif_panel`, el sitio de Sabrina se sigue editando como hoy, y las capturas finales.

- [ ] **Step 3: Verificación completa.** Run: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm
  --filter @axs/cms build`, `pnpm audit`. Expected: todo en verde y sin avisos nuevos.

- [ ] **Step 4: Escribir el cierre** en `README.md`: lo verificado (con la lista de reglas rotas y
  sus tests), lo diferido (parte 2; preferencias fuera de las reglas; DP12 pendiente) y los pasos
  para la base del desarrollador (`push` suma los campos nuevos; nadie tiene `parametros.*` salvo el
  Dueño de Axs). Actualizar `overview.md`.

- [ ] **Step 5:** borrar `axs_verif_*`, carpetas temporales y procesos propios; commit:
  `docs(cms): cierre de la parte 1 del panel por espacios`

---

## Hazards por tarea

| Hazard de `reglas-para-implementadores.md` | Tareas |
|---|---|
| Never pass `user` together with a shared `req` | 3 (tests), 4 (`peticionDelSistema`), 5, 6, 14, 15, 18 (vistas leen con `req`, sin `user`) |
| "Is this the same person" is never decided from the data of a change | 3, 4 |
| Isolation is opt-in per rule | 7, 8 |
| `puede` already refuses inactive people | 3, 4 |
| An access `Where` never carries a malformed value | 8 |
| A refusal in `beforeOperation` answers before the access rule | 3 |
| On an update that carries a file... | 8 |
| The isolation lock lists every collection | 2, 8 |
| On the people collection, a change that carries no person... | 4, 5, 6 |
| The forgot-password recognition is the last `beforeOperation` hook | 3 |
| Never decide by comparing times stored in the database | 5 |
| Field access does not run with `overrideAccess: true` | 1, 3 |
| One reader per stored shape | 3 (`debeCambiarSuClave`), 7 |
| A relationship field's `filterOptions` also judges stored values | 8 |
| An error that names something tells the caller it exists | 4 |
| An error inside a nested Local API operation kills the caller's transaction | 4 |
| The change log is written with `req.payload.db.create` | 4 |
| One request, one changing operation at a time | 4 (las escrituras van una después de otra) |

## Revisión del plan contra la especificación

- Sección 2 (organización): tareas 7, 9, 15, 18, 19. Sección 3 (espacio como preferencia
  validada): 7. Sección 4 (`baseFilter`, que no es seguridad, y la clienta al crear): 8. Sección 5
  (biblioteca): 10, 14. Sección 6 (contraseña provisoria): 1, 2, 3, 4, 5, 6, 13, 16. Sección 7
  (idioma y marca): 12. Sección 8 (componentes que se reemplazan, tabla de permisos, tests): 11, 12,
  13, 17, 18, 19 y los tests de 3 a 9.
- Alcance de la parte 1 del README: espacios, menú, buscador, inicio de Axs y resumen (7, 9, 18,
  19); biblioteca (14); equipo y personas con su ficha (15, 16); perfiles como tabla (11, 17);
  contraseña (1 a 6, 13, 16); español y marca (12). Fuera: el editor en pestañas, el correo, el
  modo oscuro (`admin.theme: "light"`), la marca definitiva.
