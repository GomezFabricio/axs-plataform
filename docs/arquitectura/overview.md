# Arquitectura — Plataforma Axs

## Problema y proposito

Axs vende sitios web por suscripcion a clientas independientes (influencers, restaurantes, etc.), en dos planes: generico (molde por rubro) y a medida (diseno propio). El problema central es que cada clienta necesita poder editar su propio contenido (textos, precios, fotos) y elegir entre opciones ya disenadas (variantes de seccion, orden, paleta) sin depender de Axs para cada cambio. Disenar esas opciones es trabajo de Axs. El modelo de negocio esta en `docs/modelo-de-negocio.md`.

La solucion es un **CMS headless compartido** que gestiona el contenido de todas las clientas en una sola base de datos y lo sirve por API con DTOs tipados. Cada clienta tiene su **sitio a medida** que consume esa API y renderiza el contenido con su diseno propio.

## Usuarios

- **Clientas (personas de tipo `clienta`):** editan su propio contenido desde el panel de Payload. Ven solo lo de sus clientas. No tocan codigo. Lo que pueden hacer lo fijan sus perfiles (la "Dueña" y la "Editora" son los iniciales).
- **Axs (personas de tipo `axs`):** gestiona el sistema, onboarding de clientas, mantenimientos, pagos. Hoy es una sola persona, con el perfil "Dueño de Axs".
- **Visitantes del sitio:** consumen el sitio frontend de cada clienta; nunca interactuan con el CMS directamente.

## Estructura del monorepo

```
axs-platform/                        (pnpm workspaces)
├── apps/
│   └── cms/                         Motor compartido — Payload 3.x + PostgreSQL
│       ├── payload.config.ts        Config raiz del CMS
│       ├── src/collections/         Clientas, Usuarios, Perfiles, CambiosDeAcceso, Medios, Videos y las reglas de cada una
│       ├── src/globals/             SitioSabrina (contenido del sitio, 14 bloques) y Parametros (parametros de Axs)
│       ├── src/app/api/sitios/      Endpoint custom que ensambla el DTO
│       ├── src/permisos/            Motor de permisos: catalogo (modulos/), motor, persona, acceso, actor de sistema
│       ├── src/claves/              Contrasena provisoria: reglas, endpoints y lo que comparten con el comando
│       ├── src/panel/               El panel por espacios: espacio y filtro, decisiones puras, datos, componentes, vistas, estilos
│       ├── src/scripts/             Comandos de servidor: permisos:adoptar, permisos:clave-provisoria y permisos:quitar-modelo-anterior
│       ├── src/migrations/          Baseline y migraciones del CMS
│       ├── src/seed/                Seed inicial desde fixtures
│       ├── vitest.config.ts         Configuracion de los tests
│       └── tests/
│           ├── soporte/             Arnes: bases descartables, fabricas, peticiones sin servidor
│           ├── integracion/         Aislamiento, permisos por clave, personas, perfiles, registro, migraciones, comandos, medios, endpoint publico, carga inicial
│           └── unitarios/           Motor de permisos y limite de peticiones
├── sites/
│   └── influencers/
│       └── sabrina/                 Primer sitio a medida (Next 16 App Router)
│           └── app/page.tsx         Consume obtenerSitioSabrina(); no cambia cuando cambia el CMS
├── packages/
│   └── cms-client/                  Capa fina compartida: fetch + tipos de DTO
│       ├── src/cliente.ts           obtenerSitioSabrina() — fetch al endpoint + parse Zod
│       ├── src/esquemas.ts          SitioSabrinaSchema — fuente unica de verdad del DTO
│       ├── src/tipos.ts             Tipos TS inferidos del schema
│       └── src/fixtures/sabrina.ts  Contenido de referencia (fuente del seed; no se usa en runtime)
├── .github/workflows/ci.yml         Typecheck, lint, tests, build del CMS; auditoria en job aparte
├── pnpm-workspace.yaml              Incluye minimumReleaseAge (dos semanas)
└── pnpm-lock.yaml
```

## Flujo de datos

```
sites/influencers/sabrina/app/page.tsx
  └── await obtenerSitioSabrina()              [packages/cms-client]
        └── fetch GET /api/sitios/sabrina      [apps/cms — ruta custom Next App Router]
              └── Payload Local API
                    └── Global sitio-sabrina   [14 bloques tipados en PostgreSQL]
```

El sitio nunca conoce el modelo del CMS: solo recibe el DTO `SitioSabrina` ya ensamblado. `cms-client` valida la respuesta con `SitioSabrinaSchema.parse()` en el borde; si el CMS devuelve una forma invalida, falla antes de que el dato llegue al renderizado.

## Modelo de datos (Fase 1)

Colecciones activas en Payload sobre PostgreSQL:

| Coleccion / Global | Rol | Notas |
|---|---|---|
| `clientas` | Tenants del sistema | `slug` unique, `dominio?`, `theme?` (tokens JSON), `estaActiva`, `maximoDePersonas` (tope de personas de la clienta, valor inicial 1, lo edita Axs). |
| `usuarios` | Auth del panel (las personas) | `nombre` (opcional), `tipo` (`axs` o `clienta`, no cambia), `perfiles` (varios), `alcance` (`todas` o `asignadas`) y `clientas` (la lista, cuando el alcance es `asignadas`). Ya no hay `rol` ni `clienta`. Tres campos de la contrasena provisoria que solo escribe el sistema: `debeCambiarClave`, `vencimientoDeClaveProvisoria` y `huellaDeClaveProvisoria` (oculta, nunca sale en la API). |
| `perfiles` | Grupos de permisos | `nombre`, `descripcion`, `tipo` (`axs` o `clienta`), `permisos` (claves del catalogo), `protegido` y `clave` (los dos perfiles dueño: "Dueño de Axs" y "Dueña"). Los inicia la migracion; el panel los edita. |
| `cambios-de-acceso` | Registro de cambios de acceso | Solo lo escribe el sistema, nadie lo edita ni lo borra. Cada entrada guarda `accion`, `autor`, `persona`, `perfil`, `antes` y `despues`, y ademas como texto el correo del autor, el de la persona y el nombre del perfil. Lo ve quien tiene `registro.ver`. |
| `medios` | Upload collection | `textoAlternativo`, relacion a `clientas`. La clienta sube sus fotos desde el panel (JPG, PNG, WebP o AVIF, hasta 10 MB; SVG no). Archivos publicos en `/api/medios/file/<archivo>`; en el panel cada editora ve solo los suyos. Una foto en uso en el sitio no se puede borrar. Desde 2026-11-23. |
| `videos` | Upload collection | `nombre`, relacion a `clientas`. Videos MP4 de hasta 10 MB, en una biblioteca separada de la de fotos y con las mismas reglas de aislamiento. Se guardan en `media/videos` y son publicos en `/api/videos/file/<archivo>`, con entrega por partes. |
| Global `parametros` | Parametros de Axs | Decisiones de negocio editables desde el panel. Hoy uno: `horasDeClaveProvisoria` (24, entre 1 y 168). Lo ven y editan quienes tienen `parametros.ver` y `parametros.editar`. |
| Global `sitio-sabrina` | Contenido del sitio | 14 bloques que espejan 1:1 `SitioSabrinaSchema`. El bloque `reels` referencia archivos de `videos`. Singleton por instalacion. Las imagenes son campos upload a `medios`; el endpoint las convierte a `{ url, textoAlternativo, ancho, alto }`. |

`medios`, `videos` y `usuarios` no tienen edicion ni borrado en lote (`disableBulkEdit` y `disableBulkDelete`): `PATCH` y `DELETE` con `where` responden 403, tambien por la API local sin `overrideAccess`. Se edita y se borra de a uno; la subida en lote sigue.

Ninguna coleccion ni global usa el bloqueo de documentos de Payload (`lockDocuments: false`): su coleccion interna `payload-locked-documents` dejaba ver y pisar bloqueos de otras clientas. La migracion `20261215_010620_sin_bloqueo_de_documentos` quito las dos tablas.

## Permisos

Reemplazan a los dos roles fijos. Detalle y decisiones en `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/`.

- **El catalogo vive en el codigo** (`apps/cms/src/permisos/modulos/`): 26 permisos, 17 de nivel clienta y 9 de nivel plataforma (los dos ultimos, `parametros.ver` y `parametros.editar`). Cinco son reservados (`perfiles.crear`, `perfiles.editar`, `perfiles.borrar`, `personas.asignarPerfiles`, `clientas.borrar`): los reparte solo un dueño.
- **Los perfiles viven en la base** (`perfiles`): un perfil agrupa permisos y una persona puede tener varios. Los iniciales son "Dueño de Axs", "Dueña" y "Editora".
- **El alcance vive en la persona** (`alcance` y `clientas`): es lo que fija en que clientas vale cada permiso. El aislamiento entre clientas va aparte y ningun perfil lo saltea.
- **Una sola puerta.** Toda coleccion con datos de una clienta pasa por `permisos/acceso.ts` (`regla`, `reglaDeGlobal`). Un test falla si una coleccion nueva no esta clasificada. Una persona sin perfil o sin clienta queda inactiva y no puede nada.
- **Reglas en hooks** ademas del acceso: quien administra a otra no puede menos que ella (ser dueño cuenta como mas), nadie cambia sus propios perfiles ni edita uno que tiene, nunca queda una clienta sin Dueña ni Axs sin Dueño, y el tope de personas por clienta. Un lote rechazado se revierte entero en `afterOperation`.
- **Registro de cambios:** todo cambio de perfiles, alcance o clientas de una persona y todo alta, cambio o borrado de un perfil deja una entrada en `cambios-de-acceso`, en la misma transaccion.
- **Comandos de servidor** (`payload run`, sin ruta HTTP): `permisos:adoptar -- --dueno <correo>` hace dueño de Axs a esa persona y asegura los perfiles iniciales (tambien recupera a un dueño que quedo afuera), `permisos:clave-provisoria -- --correo <correo>` le pone una contrasena provisoria a esa persona y la imprime (para el dueño que olvida la suya), y `permisos:quitar-modelo-anterior` contrae la base local que maneja `push`. La cabecera de `apps/cms/src/scripts/quitar.ts` tiene el procedimiento.
- **Las migraciones se aplican en un solo lote**, y `migrate:down` revierte el lote entero (con los perfiles y el registro). Una base de migraciones no se adopta sin `NODE_ENV=production`.

## El panel

Payload sigue dando formularios, listas, ingreso, API y reglas de acceso; el panel por espacios pone encima navegacion, inicio, vistas y estilos propios, en espanol. Detalle en `docs/auditoria/cambios/2026-12-feat-panel-espacios/`.

- **Espacios.** El espacio Axs (para las personas de tipo `axs`) y uno por clienta. El elegido es una preferencia de Payload (`espacio`) que el servidor valida en cada pedido contra el alcance (`espacioDeLaPeticion`): una clienta borrada o fuera del alcance se ignora y vale el primer espacio. El espacio es presentacion: alimenta el `admin.baseFilter` de `medios`, `videos` y `usuarios`, la clienta por defecto de un archivo nuevo y el menu. Las reglas de acceso siguen decidiendo que ve cada persona.
- **Menu propio** (reemplaza el `Nav` de Payload): selector de espacio, buscador (⌘K o Ctrl+K), items segun los permisos, aviso del espacio de una clienta, cuenta, y se achica a iconos. En el celular, una barra arriba y los items abajo.
- **Vistas propias** (cada una comprueba su permiso con `exigirVista`, porque Payload no lo hace con las vistas propias): inicio de Axs y resumen de la clienta, Clientas y Personas (solo en el espacio Axs), Equipo y Fotos y videos (en el espacio de una clienta), la contrasena nueva, sin acceso y el olvido de la contrasena. Perfiles y Registro de cambios usan las listas de Payload; los permisos de un perfil se editan como tabla de casillas.
- **Contrasena provisoria.** Quien tiene `personas.editar` y puede administrar a otra persona (regla 7) le genera una provisoria desde su ficha (`POST /api/usuarios/:id/clave-provisoria`); se muestra una sola vez y cierra todas las sesiones de esa persona. Con la marca puesta, el servidor solo deja elegir la nueva (`POST /api/usuarios/clave-nueva`, al menos 10 caracteres y distinta de la provisoria) o salir: toda regla del motor niega, no entra al panel y no renueva la sesion. Vence segun el parametro `horasDeClaveProvisoria`. Las preferencias de interfaz de la propia persona quedan fuera de esa regla.

Colecciones previstas en `docs/esquema.sql`, a implementar en Fase 2:
`suscripciones`, `mantenimientos`, `pagos`.

## El contrato DTO

`packages/cms-client/src/esquemas.ts` define `SitioSabrinaSchema` (Zod). Es la **fuente unica de verdad** del DTO. El CMS no define su propia forma; se adapta al contrato existente. El DTO tiene 14 secciones: `config`, `hero` (con `escenas[]` min 1), `sobreMi`, `proposito`, `pilares`, `pack`, `comoTrabajo`, `experiencias`, `testimonios`, `marcas`, `faq`, `contacto`, `redes`. La seccion `reels` es opcional en el contrato: si el CMS no la manda vale la seccion vacia, asi el sitio y el CMS se pueden publicar en cualquier orden.

## Tests y CI

La suite vive en `apps/cms/tests/` y se corre con `pnpm test` desde la raiz. Son 1419 tests en 67 archivos. Detalle y razones en ADR-004.

- **Contra un Postgres real.** Al empezar la corrida se crea una base plantilla y se le corren las migraciones reales; cada archivo de test clona su propia base y tiene su propia carpeta de medios. Nunca se toca la base de desarrollo ni `apps/cms/media`.
- **Dos capas.** La API local de Payload con el control de acceso encendido, y los handlers reales de las rutas llamados sin levantar servidor, para lo que solo vive en HTTP (tope de tamano, formatos, alta de usuarios).
- **Que cubre.** Aislamiento entre clientas, un par de tests por cada permiso del catalogo, personas, perfiles y registro de cambios, las migraciones de perfiles con usuarios cargados (subir, bajar y volver a subir), los dos comandos de servidor, escrituras sin sesion, medios, videos, alta de usuarios e inicio de sesion, el endpoint publico comparado contra el contenido de referencia y la carga inicial.
- **Que cubre del panel.** Las decisiones del panel que no necesitan navegador (menu, buscador, tabla de permisos, frases del registro, espacio y filtro) son funciones puras o del servidor con su test, y las vistas propias se llaman en los tests con `next/navigation` simulado.
- **Que no cubre.** El panel en el navegador y el frontend de los sitios. El panel se probo a mano en un navegador el 2026-12-13, el 2026-12-14 y el 2026-12-15 (`docs/auditoria/cambios/2026-11-chore-actualizar-dependencias/`, `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/` y `docs/auditoria/cambios/2026-12-feat-panel-espacios/`).
- **CI.** `.github/workflows/ci.yml` corre typecheck, lint, tests y build del CMS en cada pull request y en cada push a `develop` y `main`. La auditoria de dependencias corre en un job aparte que tambien bloquea; los avisos aceptados se declaran uno por uno en el `package.json` de la raiz.

## Restricciones del sistema

- **Contenido nunca hardcodeado:** todo el contenido visible del sitio viaja por la API. Si algo obliga a hardcodear en un componente, es un defecto de arquitectura.
- **Firma de `obtenerSitioSabrina()` estable:** el sitio no cambia cuando cambia el CMS. El contrato Zod es el punto de desacoplamiento.
- **Multi-tenant con aislamiento por access control de Payload** (Fase 1). Row-Level Security a nivel PostgreSQL esta diferida (opcional en `docs/esquema.sql`).
- **Sin colecciones genericas en runtime:** el panel usa colecciones tipadas, no JSON crudo. Ver ADR-002.
- **Test primero.** Desde 2026-11-25 todo cambio del CMS se hace con test primero. Los tests describen comportamiento y no nombran roles: los nombres de rol aparecen solo en `apps/cms/tests/soporte/fabricas.ts`.
- **Formatos de archivo.** Cada biblioteca tiene su lista: `Medios` acepta solo imagenes y `Videos` solo MP4. Esas listas son la unica barrera contra archivos no validos (SVG, archivos disfrazados). No se quitan ni se amplian sin revisar ese punto. Payload decide mirando el contenido del archivo, no el tipo que declara quien lo sube.
- **Reemplazar un archivo en uso.** Al editar una foto o un video con un archivo nuevo, Payload borra el archivo anterior antes de validar el resto de los campos: si la edicion se rechaza, el archivo publicado se pierde. Para cambiar un archivo en uso se sube uno nuevo y se lo elige en el contenido.
- **La carpeta de videos existe desde el arranque.** El CMS crea `media/videos` al iniciar. Cualquier comando que arranque Payload fuera de los tests necesita `MEDIA_DIR` si no tiene que escribir en la carpeta real.
- **Dependencias.** Versiones exactas y con al menos dos semanas de publicadas. La auditoria se revisa cada dos semanas.
- **Permisos, no roles.** Ninguna comprobacion nueva pregunta por un rol fijo: pregunta por un permiso (`puede(persona, clave)`). Las operaciones internas dicen quien opera: una persona o el actor de sistema; sin ninguna de las dos, un cambio en `usuarios` se rechaza.
- **Operaciones internas.** Desde Payload 3.90, guardar el contenido de un sitio por la API interna valida los filtros de sus campos con el control de acceso encendido. Toda operacion interna que guarde contenido tiene que indicar quien opera (hoy, la carga inicial). El alta automatica de sitios va a necesitar lo mismo.
- **El panel carga codigo externo.** El editor de JSON del panel se descarga de jsDelivr al abrirse. Importa para la politica de contenido al publicar.

## Estado actual y roadmap

| Fase | Estado | Descripcion |
|---|---|---|
| Fase 1 | Completada (2026-06-22) | CMS levantado, Sabrina como primer tenant, endpoint `/api/sitios/sabrina` funcionando, sitio cableado al fetch real. |
| Fase 2.1 | Completada (2026-06-24) | Baseline de migraciones de produccion y hardening del CMS: authz multi-tenant en colecciones, campos y global; endpoint publico con rate limit y errores sin detalle. Expediente: `docs/auditoria/cambios/2026-06-chore-hardening-cms-deploy/`. |
| Fase 2.2 | En pausa (2026-11-25) | Deploy. Hecho: Dockerfiles multi-stage del CMS y de Sabrina, `compose.local.yaml` para levantar ambos en local. Falta: compose de produccion, VPS + Coolify, dominio. Se retoma como proyecto 8 del roadmap nuevo. |

**Roadmap desde 2026-11-25.** El modelo de negocio cambio (`docs/modelo-de-negocio.md`) y reemplaza a las fases 2.3 y 3 anteriores. Se construye el producto completo y se publica al final.

| # | Proyecto | Estado | Descripcion |
|---|---|---|---|
| 1 | Tests del CMS | Completado (2026-11-25) | Suite de 97 tests contra Postgres real, CI y test primero encendido. Expediente: `docs/auditoria/cambios/2026-11-test-cms-suite/`. CI en verde en GitHub; en revision en el PR #2. |
| 2 | Perfiles y permisos | Completado (2026-12-14), rama `feat/perfiles-y-permisos`, sin subir (falta el visto bueno para subirla). Expediente: `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/` | Motor de permisos (permiso, perfil, varios perfiles por usuario) en lugar de los roles fijos `super_admin` y `tenant_editor`: catalogo en el codigo, perfiles en la base, alcance en la persona, registro de cambios y dos comandos de servidor. Los permisos reservados los reparte solo un dueno. El aislamiento por clienta se mantiene aparte. 746 tests, revision de la rama completa y reglas rotas a proposito. |
| 2b | Panel por espacios | Parte 1 cerrada (2026-12-15), rama `feat/panel-espacios` sobre `feat/perfiles-y-permisos`, sin subir. Expediente: `docs/auditoria/cambios/2026-12-feat-panel-espacios/` | El panel se organiza por espacios (uno de Axs y uno por clienta), en espanol y con la marca de Axs, con biblioteca unica de fotos y videos, perfiles como tabla de casillas y contrasena provisoria con cambio obligatorio. La parte 2 (editor del sitio en pestanas) va con el proyecto 3. |
| 3 | Biblioteca de secciones | Pendiente | Secciones con variantes, orden, paletas y estilo de animacion; borrador, vista previa y publicacion; el sitio de Sabrina rehecho encima con su diseno. Requiere un ADR nuevo que reemplace al ADR-002. |
| 4 | Molde de marca personal | Pendiente | Catalogo de secciones del rubro, siluetas, limite de lugares. |
| 4b | Molde de perfumerias | Pendiente | Catalogo, destacados y promociones, y el sitio de demostracion que necesitan las secciones de lujo. Entra en el lanzamiento (2026-12-13). |
| 5 | Suscripciones y cobros | Pendiente | Planes, extras, cupones, cobro automatico y por transferencia, secuencia de impago, reportes. Las tablas `suscripciones`, `mantenimientos` y `pagos` de `docs/esquema.sql` se revisan. |
| 6 | Alta con vista previa | Pendiente | Formulario, sitio generado, pago, accesos por correo, primeros pasos. |
| 7 | Sitio de Axs | Pendiente | Vidriera con planes y embudo. |
| 8 | Publicacion | Pendiente | Deploy de produccion, subdominios por sitio, dominios propios. Continua `docs/auditoria/cambios/2026-11-chore-deploy-docker/`. |

Entre el proyecto 1 y el 2 se hizo la actualizacion de dependencias (cerrada el 2026-12-13, subida el 2026-12-14 como PR #3 con el CI en verde): Payload 3.93.0 y Next 16.4.6, auditoria limpia y bloqueando, la carga inicial arreglada y el panel con su hoja de estilos. Expediente: `docs/auditoria/cambios/2026-11-chore-actualizar-dependencias/`.

Tambien se sumo la pasarela de reels del sitio de Sabrina (cerrada el 2026-12-13, subida el 2026-12-14 como PR #4 con el CI en verde), la primera seccion de lujo del plan a medida: la coleccion `videos`, el bloque `reels` y la seccion en el sitio. Expediente: `docs/auditoria/cambios/2026-12-feat-sabrina-pasarela-reels/`.

Regla transversal: las decisiones de negocio (precios, plazos, limites) son parametros editables desde el panel de Axs; cada proyecto declara los suyos.

## Decisiones de arquitectura

Ver `docs/arquitectura/decisions/`:
- ADR-001 — Endpoint custom `/api/sitios/sabrina` vs. API REST nativa de Payload
- ADR-002 — Colecciones/globals tipados vs. modelo generico `tipos_seccion` + `secciones` JSON
- ADR-003 — Versiones pineadas de Payload y gestion de peers
- ADR-004 — Tests de integracion contra un Postgres real, con una base por archivo
