# Tareas: Alta con vista previa

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits, encima de lo que deje el proyecto 5 (D42). Se
arranca cuando el 5 cierre; si al empezar un nombre de «Lo que este plan supone del código» ya no coincide, se usa el nuevo y se
anota en `decisiones.md`.

**Cambio:** `2027-01-feat-alta-con-vista-previa`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes `diseño.md`,
> `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 3.1, 5 y 6),
> `docs/anti-ia-principios.md`, y los expedientes `2027-01-feat-suscripciones-y-cobros` (sección 19 de su diseño),
> `2027-01-feat-molde-marca-personal` (secciones 7, 10 y 11) y `2026-12-feat-panel-espacios` (la contraseña provisoria).
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada una.
> Numeración: D1 a D42 son decisiones de este expediente; DP1 a DP10, del plan (abajo).

**Objetivo:** que una persona arme su sitio genérico con cuatro preguntas, lo vea con siluetas, lo pague ahí mismo y reciba sus
accesos, que Axs dé de alta clientes con el mismo mecanismo y que el a medida deje su consulta.

**Arquitectura:** dominio puro en `apps/cms/src/altas/dominio/` y en `packages/cms-client/src/alta.ts`; servicios que crean el
cliente y el sitio con la plantilla del proyecto 4 y cobran con `iniciarSuscripcion` del 5; rutas de Next en `app/api/altas/`; la
vista previa la dibuja la aplicación genérica dentro de un marco del sitio de Axs (`sites/axs/`), que nace en este proyecto.

**Tecnología:** Payload 3.93.0, Next 16.4.6, Zod 4, PostgreSQL, `node:crypto`, Web Crypto en el navegador, Tailwind 4.3.5, Framer
Motion 12.40.0. Ninguna dependencia nueva (D39).

**Diseño:** `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`.

## Fases

- **Fase 1, tareas 1 a 6: dominio y datos.** Al terminar la 6, el CMS crea un alta con su cliente y su sitio generado, o nada.
- **Fase 2, tareas 7 a 12: rutas, cobro y accesos.** Al terminar la 12, un alta se crea, se ve, se paga con el adaptador falso,
  entrega sus accesos y vence sola.
- **Fase 3, tareas 13 a 17: los sitios.** El sitio de Axs con su marco, `/alta`, la vista dentro de la aplicación genérica, la
  pantalla de pago y la vuelta.
- **Fase 4, tareas 18 a 21: panel y cierre.** «Altas» con el alta hecha por Axs, «Primeros pasos», la prueba de punta a punta con
  las reglas rotas a propósito, y los documentos.

Son 21 tareas, ninguna hecha. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de riesgo
alto**.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 21 a 31,5 horas. Lo realista está cerca del techo: la 6, la 8, la 10,
la 11, la 12 y la 16 (transacción, aislamiento de la vista, dinero, cuentas, borrado y la pantalla más cargada) valen cerca de dos
cada una. Unas 30 horas.

## Lo que este plan supone del código (comprobado en `11cc591`; lo del 5, en su diseño)

- `apps/cms/src/secciones/plantilla.ts`: `llenarConLaPlantilla` (hook `beforeChange` de `sitios`, solo en `create`, llena con
  `PLANTILLAS[molde]`, pone `{nombre}` con el nombre del sitio y `{marca}` con `generacion.marca`, y en perfumes crea los productos
  de ejemplo en la misma transacción); `datosDeLaPlantilla`.
- `packages/cms-client/src/catalogo/plantillas.ts`: `PLANTILLAS`, `GeneracionDelSitio { nombre; marca }`,
  `textosQueSiguenDeEjemplo`; `catalogo/reservados.ts`: `SLUGS_RESERVADOS`, `esSlugReservado`; `CLAVES_DE_MOLDE_GENERICO`,
  `MOLDES` (con `paletas`, `minimoDeVisibles` y su etiqueta en el panel).
- `apps/cms/src/claves/claveProvisoria.ts`: `aplicarClaveProvisoria(req, idPersona)` (abre su transacción solo si no hay una, lee
  `horasDeClaveProvisoria`), `generarClaveProvisoria`; `scripts/claveProvisoriaPorCorreo.ts`: el patrón `createLocalReq` con
  `ACTOR_DE_SISTEMA`.
- `apps/cms/src/permisos/perfilesDuenos.ts`: `CLAVE_DUENA_CLIENTA`, `TIPO_DEL_DUENO`; `collections/reglasDeDuenos.ts`:
  `perfilDuenoGuardado` (privada; la tarea 11 la exporta). `Usuarios`: `nombre`, `tipo`, `perfiles`, `alcance`, `clientas`, los
  campos de la provisoria. `Clientas`: `nombre`, `slug`, `dominio`, `estaActiva`, `maximoDePersonas`, `lugaresAdicionales`.
- `apps/cms/src/secciones/vistaPrevia/`: `token.ts` (`firmarTokenDeVistaPrevia`, `leerTokenDeVistaPrevia`, la forma del token);
  `leerBorrador.ts` (`armarVistaPrevia`, privada en la línea 242; `productosParaLasSecciones`, `bloquesQueSeMuestran`);
  `avisos.ts` (`avisosDeVistaPrevia`); `secciones/reglas/publicacion.ts:389` (`incumplimientosDePublicacion` con su contexto).
- `apps/cms/src/lib/rateLimit.ts`: `consultarRateLimit(clave, ahora)` y, después del 5, su tope opcional (DP11 del 5).
- `apps/cms/src/globals/Parametros.ts`: el global con sus validadores en castellano y las lecturas como sistema.
- `apps/cms/src/panel/`: vistas con `exigirVista`, `espacioDeLaPeticion`, `PlantillaDelPanel`, `TEXTOS_DEL_PANEL`, `menu.ts`;
  `editorDelSitio.ts` (`parteDeLaConsulta`, para abrir una parte del editor).
- `sites/genericos/`: `proxy.ts` (reescribe a `/s/<slug>/...` y pone `frame-ancestors` a la vista al costado), el grupo
  `(vista-previa)/s/[slug]/vista-previa/` con `no-disponible`, `lib/tipografias.ts` (`TIPOGRAFIAS`), `lib/textosDeLaAplicacion.ts`,
  `next.config.ts` (`logging.incomingRequests.ignore`, `transpilePackages`), el test de textos en los `.tsx`.
- Del proyecto 5 (sección 19 de su diseño y su plan): `cotizar`, `obtenerPrecios`, `iniciarSuscripcion(req, pedido)`,
  `SuscripcionIniciada`, `consultarEstadoDelPago`, `alSuceder` y `SucesoDeCobro`, `servicioDisponible(payload, clientaId)`,
  `conCandado(req, referencia, fn)`, `nuevaReferencia()`, `dependenciasDeCobros(payload)` con el puerto `Correo` y
  `CorreoDePayload`, `informarTransferencia`, `ProveedorFalso` y `tests/soporte/cobros.ts`, los parámetros `datosDeTransferencia`,
  `correoDeAvisosDeAxs` y `horasDeUnLinkDePago`, y el registro `cambios-de-parametros`.

## Restricciones globales

- **Ninguna dependencia nueva.** Las versiones del sitio de Axs son las del lockfile (D39). HMAC, azar y SHA-256 con `node:crypto`;
  en el navegador, Web Crypto.
- **Ningún cobro real:** la suite usa siempre `ProveedorFalso` del 5.
- **Ningún rastreador de terceros** en el sitio de Axs ni en la vista del alta: sin análisis, CAPTCHA, píxeles ni fuentes de otro
  servidor en el navegador (`next/font` las sirve desde el sitio).
- **Ninguna ruta pública acepta del navegador** un monto, un cliente, un sitio, un molde ni una persona, y ninguna mira `req.user`.
- **La clave del alta** no se guarda (solo su huella), no se escribe en ningún log y no viaja como referente. La provisoria tampoco.
- **Datos personales:** los logs y la salida de los comandos no llevan nombre, marca, correo, WhatsApp, dirección IP ni clave.
- **Aislamiento:** `altas` es de plataforma, clasificada en `reglas-de-aislamiento.test.ts`, con `lockDocuments: false`,
  `disableBulkEdit` y `disableBulkDelete`; ninguna persona de cliente la lee.
- **Permisos, no roles:** ninguna comprobación pregunta por un perfil; los nombres de perfil solo en `tests/soporte/fabricas.ts`.
- **Migraciones** (D39 del proyecto 4b y D55 del 4): un valor nuevo de un enumerado en una migración y su uso en otra; todo `down()`
  que quita valores comprueba que ninguna fila los usa; cada migración se aplica, revierte y vuelve a aplicar sobre una base
  `axs_verif_*`, y `grep -oE '"[a-z0-9_]{64,}"' <archivo>` no da nada.
- **Bases:** solo `axs_verif_*`, borradas al terminar. **Puertos:** 3101 el CMS, 3102 la aplicación genérica, 3106 el sitio de Axs.
- **Textos:** sin em-dash; voseo; «cliente» y «Titular» en el panel; todo texto visible sale de los parámetros, de
  `TEXTOS_DEL_PANEL`, de `sites/axs/lib/textos.ts` o del catálogo, nunca de un `.tsx`. Íconos de Phosphor. Motion solo en el cambio
  de paso (opacidad y 8 px, 180 ms, ease-out), apagado con `prefers-reduced-motion`.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra; los tests que editan crean sus datos.
  Antes de cerrar una tarea de riesgo alto, «Validar rompiendo» rompe cada regla en una copia y la suite lo nota.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/` (D41). Se commitea por ruta:
  `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`.

## Foco de revisión

1. **La vista de otro:** el token del alta de `ana` pedido desde `beto.localhost`; un token de la vista previa del panel en la ruta
   del alta y uno del alta en la del panel; la clave de un alta vencida, pagada o de otra; una clave con la forma bien y que no
   existe. Todos: nada del borrador y el mismo cuerpo. Tareas 8 y 15.
2. **Bots:** sin solución, con la solución de otro desafío, con un desafío reusado, firmado con otro secreto, enviado a los 2
   segundos o a las 3 horas, con la trampa llena, la sexta del día desde la misma dirección, y con el tope total: ninguna fila nueva
   en `clientas`, `sitios`, `productos` ni `altas`, y el mismo mensaje. Tareas 6 y 7.
3. **Dos veces:** dos «Pagar» seguidos (un débito); el aviso de pago repetido, y el oyente con `altas:avanzar` corriendo a la vez
   (una persona, una provisoria, un correo `accesos`); «Ya transferí» dos veces (un aviso). Tareas 10 y 11.
4. **Borrar lo pagado:** una vencida cuyo pago entra mientras corre la limpieza; una con la transferencia informada; una del
   origen `axs`; la limpieza de un alta no toca el sitio ni los archivos de otro cliente. Tarea 12.
5. **El contrato de `/alta`:** `plan=AMEDIDA`, `rubro=perfumes&rubro=marcaPersonal`, `rubro=restaurantes`, `rubro` cerrado por el
   parámetro, `plan=aMedida&rubro=perfumes`, `cupon=<script>`: 307 a la dirección canónica, nunca 404 ni 500. Tarea 14.
6. **Lo que dice la vuelta:** `GET /api/altas/estado/<referencia>` no trae nada más que `estado` y `correoOculto`, y una referencia
   que no existe responde como una vencida. Tarea 10.

## Decisiones del plan

- **DP1. Carpetas:** `apps/cms/src/altas/dominio/` (`direccion.ts`, `generacion.ts`, `desafio.ts`, `tokenDeVista.ts`,
  `transiciones.ts`, `marcas.ts`), `apps/cms/src/altas/servicios/` (`crearAlta.ts`, `vistaPrevia.ts`, `pagar.ts`,
  `entregarAccesos.ts`, `vencer.ts`, `panel.ts`, `consultas.ts`), `apps/cms/src/altas/cors.ts`, `apps/cms/src/altas/textos.ts` (los
  valores iniciales de los correos y las condiciones); `collections/Altas.ts`; `app/api/altas/`; `scripts/altas/avanzar.ts`.
- **DP2. Slug y tipos:** colección `altas` (interfaz `Alta`); `ESTADOS_DEL_ALTA = ["vistaPrevia", "pagando", "pagada", "vencida",
  "descartada", "consulta", "contactada"]`; `ENVIOS_DE_ACCESOS = ["pendiente", "enviado", "fallido", "correoEnUso"]`.
- **DP3. Formas:** clave = 32 bytes de `randomBytes` en base64url (43 caracteres, `/^[A-Za-z0-9_-]{43}$/`); referencia =
  `nuevaReferencia()` del 5 (24, `/^[a-z2-7]{24}$/`); huellas con HMAC-SHA256 y una clave derivada del secreto por etiqueta
  (`alta-clave`, `alta-direccion`, `alta-desafio`, `alta-vista-previa`), como `token.ts`.
- **DP4. Constantes de seguridad** (en `altas/dominio/desafio.ts` y `tokenDeVista.ts`): `DIFICULTAD_DEL_DESAFIO = 16`,
  `MINIMO_DEL_DESAFIO_MS = 3_000`, `MAXIMO_DEL_DESAFIO_MS = 2 * 60 * 60_000`, `VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS = 30`,
  `LARGO_MAXIMO_DEL_DESAFIO = 600`.
- **DP5. Variables de entorno:** `URL_DEL_SITIO_DE_AXS` en el CMS (CORS, vuelta, correos) y en la aplicación genérica
  (`frame-ancestors`); `URL_DEL_CMS` y `NEXT_PUBLIC_URL_DEL_CMS` en el sitio de Axs; la base de la vista sigue en
  `URL_BASE_DE_VISTA_PREVIA_GENERICOS`. Sin `URL_DEL_SITIO_DE_AXS`, el CMS rechaza todo CORS y la ruta de la vista del alta pone
  `frame-ancestors 'none'`.
- **DP6. La cookie:** `axs_alta`, `HttpOnly`, `SameSite=Lax`, `Secure` fuera de desarrollo, `Path=/alta`, que vence con el alta.
- **DP7. Límites:** claves del límite en memoria con prefijo por ruta (`alta:crear:<ip>`, `alta:clave:<huella>`); el diario y el
  total cuentan en `altas`.
- **DP8. El sitio de Axs:** `sites/axs/` con `app/layout.tsx`, `app/not-found.tsx`, `app/alta/` (`page.tsx`, `abrir/[clave]/route.ts`,
  `[clave]/page.tsx`, `listo/[referencia]/page.tsx`, `condiciones/page.tsx`, `layout.tsx` con `noindex` salvo `/alta`),
  `components/` (`CabeceraDeAxs`, `PieDeAxs`) y `components/alta/`, `lib/` (`textos.ts`, `paleta.ts`, `cms.ts`, `alta/direccion.ts`,
  `alta/desafio.worker.ts`), `tests/`.
- **DP9. El comando:** `altas:avanzar` en `apps/cms/package.json` con `payload run`; acepta `-- --ahora <ISO>` solo fuera de
  `production`, como los del 5.
- **DP10. Las dependencias de los servicios:** reciben `DependenciasDeCobros` del 5 (`{ proveedor, correo, reloj }`); los tests pasan
  las suyas con `dependenciasDePrueba()`.

### Mensajes

| Caso | Mensaje |
|---|---|
| Cualquier rechazo anti-bots | `No pudimos crear tu vista previa. Probá de nuevo en un rato.` |
| Tope total o alta cerrada (la pantalla) | `Ahora no podemos armar más vistas previas. Dejanos tus datos y te escribimos.` |
| Nombre fuera de rango | `Escribí tu nombre, de 2 a 30 letras.` |
| Marca fuera de rango | `El nombre de la marca va de 2 a 30 letras.` |
| Más de tres colores | `Elegí hasta tres colores.` |
| Clave o referencia que no vale (página y API) | `Este enlace venció o no existe.` |
| Paleta de otro molde | `Esa paleta no es de este molde.` |
| Sin aceptar las condiciones | `Para pagar tenés que aceptar las condiciones.` |
| Condiciones que cambiaron | `Las condiciones cambiaron. Leelas de nuevo antes de pagar.` |
| Correo que no es un correo | `Ese correo no parece válido. Revisalo.` |
| Pagar un alta pagada | `Esta vista previa ya está pagada. Te mandamos los accesos por correo.` |
| Segunda transferencia informada | `Ya nos avisaste de esta transferencia.` |
| Enlace mostrado en el panel | `Copiá el enlace ahora: no se vuelve a mostrar.` |
| Marca desconocida en un correo | `La marca {<marca>} no existe. Se pueden usar <lista>.` |

---

## Fase 1: dominio y datos

### Task 1: El contrato del alta y sus funciones puras (`cms-client`)

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/alta.ts`; sus exportaciones en `src/index.ts` y en `@axs/cms-client/claves`
- Test: `packages/cms-client/tests/alta.test.ts`

**Interfaces:**
- Produces: `OPCIONES_DE_COLOR: readonly { clave; etiqueta; muestra: string }[]` (los nueve de la sección 5 del diseño, `muestra`
  en `#RRGGBB`); `ClaveDeColor`.
- Produces: `paletaMasCercana(molde: ClaveMoldeGenerico, colores: readonly ClaveDeColor[], prefiereOscuro: boolean): ClavePaleta`
  (D5; OKLab a mano, sin dependencia; necesita saber qué paletas son oscuras: si el catálogo no lo dice, `esPaletaOscura` por la
  luminancia del fondo).
- Produces: `ParametrosDelAlta { plan?: ClavePlan; rubro?: ClaveMoldeGenerico; periodicidad?: Periodicidad; cupon?: string }`;
  `leerParametrosDelAlta(consulta: URLSearchParams, rubrosAbiertos: readonly ClaveMoldeGenerico[]): { parametros:
  ParametrosDelAlta; habiaInvalidos: boolean }`; `direccionDelAlta(p: ParametrosDelAlta): string` (`/alta?...` en el orden fijo).

- [ ] **Step 1: Tests, en rojo:**
  - `rosa en marca personal da lapacho`; `verde da banado`; `con fondo oscuro da noche aunque elija verde`; `sin colores da la
    primera clara`; `con fondo oscuro y sin colores, la primera oscura`; `en perfumes, violeta da iris y oscuro da oud`; `cada molde
    genérico tiene al menos una paleta oscura` (si no, `paletaMasCercana` no tiene a dónde ir).
  - `leerParametrosDelAlta` con los casos del Foco 5 (`habiaInvalidos` verdadero y solo lo válido en `parametros`); `sin plan y con
    rubro, el plan es generico`; `un nombre de parámetro desconocido no cuenta como inválido`.
  - `leerParametrosDelAlta(direccionDelAlta(x))` devuelve `x` para cada combinación de claves.
- [ ] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms-client test -- tests/alta.test.ts`
- [ ] **Step 3: Implementar.** Funciones puras; sin Zod en lo que va por `claves` (el navegador del panel lo importa).
- [ ] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [ ] **Step 5: Validar rompiendo:** comparar en RGB en vez de OKLab (falla el caso de iris); aceptar `rubro` repetido tomando el
  primero; ordenar la dirección por cómo llegó.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): contrato del alta y paleta más cercana`

---

### Task 2: Dirección del sitio, generación por molde y desafío anti-bots (dominio puro)

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/altas/dominio/direccion.ts`, `generacion.ts`, `desafio.ts`
- Modify: `packages/cms-client/src/alta.ts` (`resolverDesafio`, con Web Crypto)
- Test: `apps/cms/tests/unitarios/altas/direccion.test.ts`, `generacion.test.ts`, `desafio.test.ts`; `packages/cms-client/tests/alta.test.ts`

**Interfaces:**
- Produces: `direccionDesdeMarca(marca: string, tomada: (slug: string) => Promise<boolean>): Promise<string>` (diseño, sección 5).
- Produces: `generacionPara: Record<ClaveMoldeGenerico, (r: { nombre: string; marca: string }) => { nombreDelSitio: string;
  generacion: GeneracionDelSitio }>` (D4).
- Produces: `emitirDesafio(secreto: string, ahora: Date, azar?): string`; `verificarSolucion(desafio: string, solucion: string,
  secreto: string, ahora: Date): { ok: true; huella: string } | { ok: false }` (DP4; la huella es el SHA-256 del desafío).
- Produces (cms-client): `resolverDesafio(desafio: string, dificultad: number): Promise<string>`.

- [ ] **Step 1: Tests, en rojo:**
  - `«Perfumería Acosta» da perfumeria-acosta`; `«Ñandú & Co.» da nandu-co`; `una marca de 80 letras da 40 sin guion al final`;
    `«Admin» da admin-sitio`; `tomada da -2 y después -3`; `con -2 a -50 tomadas, cuatro letras al azar`; `toda salida cumple la
    regla de etiqueta DNS del proyecto 4`.
  - `en marca personal el nombre del sitio es la persona`; `en perfumes es la marca`; `la marca vacía toma el nombre`.
  - `una solución de resolverDesafio pasa verificarSolucion`; `a los 2 segundos no vale y a las 2 horas y 1 segundo tampoco`; `con
    otro secreto no vale`; `un desafío firmado con la etiqueta de la vista previa no vale`; `una solución con 15 bits en cero no
    vale`; `un desafío de más de 600 caracteres no se decodifica`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** `verificarSolucion` nunca lanza; compara firmas con `timingSafeEqual`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** no quitar tildes; aceptar el desafío sin mirar el mínimo; contar los bits en cero en el último
  byte.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): dirección del sitio, generación y desafío`

---

### Task 3: Los permisos de altas

**Juicio:** integración, de riesgo alto (permisos).

**Files:**
- Create: `apps/cms/src/permisos/modulos/altas.ts` (`PERMISOS_ALTAS`, sección 16 del diseño)
- Modify: `apps/cms/src/permisos/catalogo.ts`, `apps/cms/src/panel/tablaDePermisos.ts` (fila «Altas»)
- Create: migración `<fecha>_altas_permisos_valores` (solo el `ADD VALUE`; su `down()` como el de cobros del 5)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, los tests de conteo y de migraciones que tocó el 5
  (`catalogo.test.ts`, `motor.test.ts`, `migracion-del-panel.test.ts`, `migracion-sitio-publicar.test.ts`) y el arnés de
  `permisos-por-clave.test.ts`
- Test: `apps/cms/tests/unitarios/permisos/altas.test.ts`

**Interfaces:**
- Produces: `altas.ver` (plataforma, requiere `clientas.ver`) y `altas.administrar` (plataforma, requiere `altas.ver` y
  `clientas.crear`), los dos `reservado: false`.

- [ ] **Step 1: Tests, en rojo:** `el Dueño de Axs tiene los dos`; `la Titular y la Editora no tienen ninguno`; `una persona de
  cliente con un perfil que lista altas.ver no lo tiene` (nivel); `altas.administrar sin clientas.crear no se guarda en un perfil`;
  `el editor de perfiles muestra la fila Altas`; `revertir la tanda con un perfil que usa altas.ver se niega sin cambiar nada`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_altas_permisos`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** `altas.ver` de nivel cliente; la fila fuera de `MODULOS`; el `down()` sin la comprobación.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(permisos): permisos de altas`

---

### Task 4: Los parámetros de altas

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (grupo `altas`, sección 17 del diseño; lecturas como sistema `parametrosDeAltas(req)`)
- Create: `apps/cms/src/altas/textos.ts` (valores iniciales de los cinco correos y de las condiciones), `apps/cms/src/altas/dominio/marcas.ts`
- Create: migración `<fecha>_parametros_altas`
- Test: `apps/cms/tests/integracion/altas/parametros.test.ts`, `apps/cms/tests/unitarios/altas/marcas.test.ts`

**Interfaces:**
- Produces: `parametrosDeAltas(req): Promise<ParametrosDeAltas>`; `versionDeLasCondiciones(texto: string): string` (DP3, 12
  hexadecimales); `conMarcas(plantilla: string, valores: Record<string, string>): string`; `validadorDeMarcas(permitidas: readonly
  string[])`. Si el 5 dejó una función de marcas genérica con esta forma en `cobros/textos.ts`, se usa esa y no se crea `marcas.ts`.

- [ ] **Step 1: Tests, en rojo:** `cada parámetro nace con su valor inicial`; `fuera de rango responde con su mensaje en castellano`
  (uno por campo numérico); `rubrosAbiertos no queda vacío`; `una marca que no existe en el correo accesos no se guarda`; `cambiar un
  parámetro de altas deja su entrada en cambios-de-parametros`; `ningún texto inicial tiene em-dash`; `la versión cambia si cambia
  una coma del texto`; `una persona sin parametros.editar no los cambia`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_parametros_altas`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar `{clave}` en `consultaRecibida`; un máximo de horas de 169.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): parámetros del alta`

---

### Task 5: La colección `altas`

**Juicio:** integración, de riesgo alto (datos personales y aislamiento).

**Files:**
- Create: `apps/cms/src/collections/Altas.ts` (sección 6 del diseño), `apps/cms/src/altas/dominio/transiciones.ts`
- Create: migración `<fecha>_altas` (tabla, índices únicos de `referencia`, `huellaDeLaClave` y `huellaDelDesafio`, índice por
  `huellaDeLaDireccion` y `createdAt`)
- Modify: `payload.config.ts`, `payload-types.ts`, `tests/integracion/reglas-de-aislamiento.test.ts` (de plataforma)
- Test: `apps/cms/tests/integracion/altas/coleccion.test.ts`, `apps/cms/tests/unitarios/altas/transiciones.test.ts`

**Interfaces:**
- Produces: `TRANSICIONES_DEL_ALTA`; `cambiarEstado(alta, a, porque, quien): { estado; entradaDelHistorial }` (lanza ante una
  transición que no está).

- [ ] **Step 1: Tests, en rojo:** `solo altas.ver la lee` (la Titular, la Editora y sin sesión: 403 o vacío, por REST y por API
  local con `overrideAccess: false`); `nadie la crea, la cambia ni la borra por REST, tampoco el Dueño de Axs`; `el historial no se
  reescribe`; `dos altas con la misma huella de desafío no se guardan`; `de pagada no se vuelve a vistaPrevia`; `de consulta no se
  pasa a pagando`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_altas`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** `read` con `altas.ver` de nivel cliente; quitar el índice único del desafío; una transición
  `vencida → vistaPrevia`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): colección de altas`

---

### Task 6: Crear un alta

**Juicio:** integración, de riesgo alto (crea clientes y sitios desde lo público).

**Files:**
- Create: `apps/cms/src/altas/servicios/crearAlta.ts`
- Test: `apps/cms/tests/integracion/altas/crear-alta.test.ts`

**Interfaces:**
- Consumes: `generacionPara`, `direccionDesdeMarca` (tarea 2), `paletaMasCercana` (1), `parametrosDeAltas` (4), `llenarConLaPlantilla`
  (por el `create` de `sitios`), `nuevaReferencia` (5).
- Produces: `DatosDelAlta { rubro; nombre; marca; colores; prefiereOscuro; correo?; whatsapp? }`; `crearAlta(req, datos, origen:
  { origen: "sola"; desafio: string; huellaDeLaDireccion: string } | { origen: "axs" }): Promise<{ altaId; clave; referencia; slug }>`;
  `capacidadDelAltaSola(req, huellaDeLaDireccion, ahora): Promise<"abierta" | "cerrada" | "topeTotal" | "topeDeLaDireccion">`;
  `nuevaClave(): { clave; huella }`; `huellaDeLaClave(clave, secreto)`.

- [ ] **Step 1: Tests, en rojo:**
  - `crea el cliente, el sitio en borrador con la plantilla y el alta` (marca personal: el título de la portada dice «Hola, soy
    Ana.»; la paleta es la de `paletaMasCercana`; `generacion` guardada).
  - `en perfumes crea los seis productos de ejemplo del cliente nuevo`.
  - `si falla el sitio, no queda ni el cliente ni el alta` (una paleta inválida forzada).
  - `el sitio no se publica` (`_status` sigue en borrador) y `no sale al público` (`servicioDisponible` falso).
  - `dos altas con la misma marca dan dos direcciones`.
  - `con el alta sola cerrada, un rubro cerrado, el tope total o el de la dirección, no crea nada` (cuatro casos, conteo de las
    cuatro colecciones).
  - `el origen axs no mira los topes ni vence` (`venceEl` nulo) y `guarda creadaPor`.
  - `la clave no se guarda: solo su huella`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Todo en una transacción, como sistema; los topes se cuentan dentro de ella.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** crear el cliente fuera de la transacción; contar el tope antes de abrirla; guardar la clave.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): crear un alta con su sitio generado`

---

## Fase 2: rutas, cobro y accesos

### Task 7: Las rutas públicas del formulario

**Juicio:** integración, de riesgo alto (público).

**Files:**
- Create: `apps/cms/src/altas/cors.ts`, `apps/cms/src/app/api/altas/opciones/route.ts`, `desafio/route.ts`, `route.ts` (crear),
  `consultas/route.ts`, `apps/cms/src/altas/servicios/consultas.ts`
- Modify: `packages/cms-client/src/alta.ts` (`OpcionesDelAltaSchema`, `PedidoDeAltaSchema`, `AltaCreadaSchema`,
  `PedidoDeConsultaSchema` y sus funciones)
- Test: `apps/cms/tests/integracion/altas/rutas-del-formulario.test.ts`, `packages/cms-client/tests/alta.test.ts`

**Interfaces:**
- Consumes: `crearAlta`, `capacidadDelAltaSola` (6), `verificarSolucion` (2).
- Produces: las cuatro rutas de la sección 15 del diseño; `conCors(respuesta, origen)` y `opcionesDeCors(req)`;
  `guardarConsulta(req, datos, huellaDelDesafio, huellaDeLaDireccion)`.

- [ ] **Step 1: Tests, en rojo:**
  - Foco 2 entero sobre `POST /api/altas` y sobre `consultas`.
  - `opciones lista solo los rubros abiertos y dice si hay transferencia`.
  - `CORS: con el origen del sitio de Axs, lo permite; con otro, sin la cabecera`; `OPTIONS contesta`.
  - `con una cookie de sesión de una persona de Axs, crear sigue siendo del origen sola` (pasa por los topes).
  - `al tope total, crear responde 429 con su mensaje y Axs recibe un correo topeDeVistasPrevias por día`.
  - `una consulta guarda la fila y manda consultaRecibida a correoDeAvisosDeAxs; sin ese parámetro, la guarda igual`.
  - `cms-client valida cada respuesta con Zod`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Zod con `.strict()`; la dirección se lee como en `app/api/sitios/[slug]/contenido/route.ts`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** decir en el mensaje cuál barrera falló; mirar `req.user`; CORS con `*`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): rutas públicas del formulario`

---

### Task 8: La vista previa del alta en el CMS

**Juicio:** integración, de riesgo alto (lo que ve alguien sin cuenta).

**Files:**
- Create: `apps/cms/src/altas/dominio/tokenDeVista.ts`, `apps/cms/src/altas/servicios/vistaPrevia.ts`,
  `apps/cms/src/app/api/altas/[clave]/route.ts`, `[clave]/paleta/route.ts`, `vista-previa/route.ts`
- Modify: `apps/cms/src/secciones/vistaPrevia/leerBorrador.ts` (exporta `leerVistaPreviaDelAlta`, que usa `armarVistaPrevia` como
  sistema y con `avisos: []`), `packages/cms-client/src/alta.ts` (`ResumenDelAltaSchema`, `obtenerResumenDelAlta`,
  `cambiarPaletaDelAlta`, `obtenerVistaPreviaDelAlta`)
- Test: `apps/cms/tests/integracion/altas/vista-previa.test.ts`, `apps/cms/tests/unitarios/altas/token-de-vista.test.ts`

**Interfaces:**
- Produces: `firmarTokenDelAlta({ alta, sitio }, secreto, ahora): string`; `leerTokenDelAlta(token, secreto, ahora): { alta; sitio;
  vence } | null`.
- Produces: `altaPorClave(req, clave, ahora): Promise<Alta | null>` (vigente, en `vistaPrevia` o `pagando`);
  `resumenDelAlta(req, alta, ahora): Promise<ResumenDelAlta>` (con `direccionDeLaVista`); `cambiarPaleta(req, alta, paleta)`.

- [ ] **Step 1: Tests, en rojo:**
  - Foco 1 entero (REST, con el mismo cuerpo de 404).
  - `la vista trae el borrador con siluetas y sin avisos`; `después de cambiar la paleta, la trae con la nueva`.
  - `una paleta de otro molde responde su mensaje y no cambia nada`.
  - `el resumen no trae el correo en el origen sola antes de pagar` y `trae el que cargó Axs en el origen axs`.
  - `la dirección de la vista usa URL_BASE_DE_VISTA_PREVIA_GENERICOS con el slug`.
  - `pasado el límite por clave responde 429`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** no comprobar el slug del host; firmar con la etiqueta de la vista previa del panel; devolver
  los avisos.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): vista previa del alta`

---

### Task 9: Lo que le falta al proyecto 5

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Modify: `apps/cms/src/cobros/servicios/transferencias.ts` (B1), `iniciarSuscripcion.ts` (B2)
- Create: `apps/cms/src/cobros/servicios/descartarPendiente.ts` (B3)
- Modify: `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/decisiones.md` (una entrada que nombra D33 a D35 de este
  expediente)
- Test: `apps/cms/tests/integracion/cobros/transferencias.test.ts`, `iniciar-suscripcion.test.ts`, `descartar-pendiente.test.ts`

**Interfaces:**
- Produces: `informarTransferencia` acepta el actor de sistema; `SuscripcionIniciada` por transferencia con `cobroId: number`;
  `descartarSuscripcionPendiente(req, suscripcionId, motivo: string, deps): Promise<void>` (diseño, sección 19).

- [ ] **Step 1: Tests, en rojo:** `el sistema informa una transferencia pendiente`; `una persona sin cobros.pagar sigue sin poder`;
  `iniciar por transferencia devuelve el cobro pendiente`; `descartar cancela el débito pendiente en el falso y deja dadaDeBaja con
  el motivo en el historial`; `descartar con un cobro aprobado o una transferencia informada se rechaza sin cambiar nada`; `una
  persona de cliente no descarta`; `después de descartar, un pago que entra abre una revisión y no activa nada` (lo que ya hace el 5
  con un pago sin suscripción viva).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Con `conCandado` sobre la referencia de la suscripción.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** descartar sin mirar los cobros aprobados; dejar informar a cualquiera.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): lo que el alta necesita del cobro`

---

### Task 10: Pagar, informar la transferencia y el estado de la vuelta

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/altas/servicios/pagar.ts`, `apps/cms/src/app/api/altas/[clave]/pagar/route.ts`,
  `[clave]/transferencia/route.ts`, `estado/[referencia]/route.ts`
- Modify: `packages/cms-client/src/alta.ts` (`PedidoDePagoSchema`, `PagoIniciadoSchema`, `EstadoDelAltaSchema` y sus funciones)
- Test: `apps/cms/tests/integracion/altas/pagar.test.ts`, `estado.test.ts`

**Interfaces:**
- Consumes: `iniciarSuscripcion`, `informarTransferencia`, `servicioDisponible` (5 y tarea 9); `altaPorClave` (8).
- Produces: `pagarAlta(req, alta, pedido, deps): Promise<PagoIniciado>`; `informarTransferenciaDelAlta(req, alta, datos, deps)`;
  `estadoDelAlta(req, referencia, ahora): Promise<EstadoDelAlta>`; `ocultarCorreo(correo): string`.

- [ ] **Step 1: Tests, en rojo:**
  - `pagar inicia una suscripción genérica con el correo y la vuelta a /alta/listo/<referencia>` (en la llamada del falso).
  - `dos pagar iguales dan el mismo link`; `con un cupón del 15 % el débito es 25415`; `un monto en el cuerpo se rechaza` (`strict`).
  - `sin aceptar las condiciones, o con otra versión, su mensaje y nada cambia`.
  - `pagar pasa a pagando y extiende venceEl a 72 horas`; `pagar un alta pagada responde su mensaje`.
  - `la transferencia se informa una vez` y `la segunda responde su mensaje`.
  - Foco 6 entero; `el estado dice pagado cuando servicioDisponible es verdadero y accesosEnviados con el envío hecho`;
    `ocultarCorreo de ana.gomez@gmail.com da a***@gmail.com`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Como actor de sistema, con la clave comprobada antes.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** tomar el plan del cuerpo; no extender `venceEl`; devolver el correo entero en el estado.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): pagar desde la vista previa`

---

### Task 11: Entregar los accesos

**Juicio:** integración, de riesgo alto (crea cuentas).

**Files:**
- Create: `apps/cms/src/altas/servicios/entregarAccesos.ts`
- Modify: `apps/cms/src/claves/claveProvisoria.ts` (`aplicarClaveProvisoria(req, idPersona, opciones?: { horas?: number })`,
  acotadas como hoy), `apps/cms/src/collections/reglasDeDuenos.ts` (exporta `perfilDuenoGuardado`), `apps/cms/payload.config.ts`
  (`alSuceder(alActivarseLaSuscripcion)`)
- Test: `apps/cms/tests/integracion/altas/accesos.test.ts`, `apps/cms/tests/integracion/clave-provisoria.test.ts`

**Interfaces:**
- Produces: `entregarAccesos(req, altaId, deps): Promise<"entregados" | "yaEntregados" | "correoEnUso" | "fallido">`;
  `reenviarAccesos(req, altaId, deps)` (una provisoria nueva); `alActivarseLaSuscripcion(suceso, req)`.

- [ ] **Step 1: Tests, en rojo:**
  - `al activarse la suscripción, nace la Titular del cliente con la marca de la provisoria y le llega el correo accesos con la
    clave, el panel y Primeros pasos` (correo en memoria del 5).
  - `con esa clave entra y tiene que elegir otra` (el endpoint de siempre); `la provisoria vence a las 72 horas`.
  - Foco 3: `el oyente y entregarAccesos a la vez dan una persona, una provisoria y un correo` (dos promesas en paralelo).
  - `con el correo de una persona que ya existe, no la toca y queda correoEnUso`, y `altaPagada lo dice`.
  - `si el envío falla, la persona queda creada y el envío en fallido`; `reenviar genera otra clave y la anterior deja de valer`.
  - `una suscripción activada sin alta no hace nada`; `la segunda activación (primeraVez falso) tampoco`.
  - `aplicarClaveProvisoria sin opciones sigue usando horasDeClaveProvisoria` (el panel no cambia).
  - `ningún log lleva la clave`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** El oyente arma su propia petición de sistema con `createLocalReq` (la del 5 ya confirmó); persona,
  provisoria y alta en una transacción con `conCandado`; el correo, después de confirmar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** mandar el correo antes de confirmar; sumar el cliente a la persona que ya existe; entregar sin
  el candado.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): accesos por correo al pagar`

---

### Task 12: `altas:avanzar`: vencer, reintentar y olvidar

**Juicio:** integración, de riesgo alto (borra datos).

**Files:**
- Create: `apps/cms/src/altas/servicios/vencer.ts`, `apps/cms/src/scripts/altas/avanzar.ts`, su entrada en `apps/cms/package.json`
- Test: `apps/cms/tests/integracion/altas/avanzar.test.ts`

**Interfaces:**
- Consumes: `descartarSuscripcionPendiente` (9), `entregarAccesos` (11).
- Produces: `vencerAlta(req, altaId, deps, ahora): Promise<"vencida" | "salteada">`; `avanzarAltas(payload, deps, ahora):
  Promise<ResumenDeAvanzar>`.

- [ ] **Step 1: Tests, en rojo:**
  - `una vencida sin suscripción borra el cliente, el sitio, sus versiones, los productos y los archivos`.
  - `una vencida con suscripción pendiente la descarta, borra el sitio y deja el cliente sin datos y con la dirección libre`
    (`crearAlta` con la misma marca vuelve a dar esa dirección).
  - Foco 4 entero, con el pago que entra durante la corrida (el falso aprueba entre la lectura y el candado).
  - `el alta vencida pierde nombre, marca, correo, colores y huella de la dirección`.
  - `una pagada sin accesos los recibe`; `una consulta de 181 días se borra y una de 179 no`.
  - `dos corridas a la vez no se pisan` (candado); `correrlo dos veces el mismo día no cambia nada la segunda`.
  - `la salida no lleva ningún dato personal`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Sobre una copia de la base de desarrollo en `axs_verif_altas_avanzar` para el borrado de archivos.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** borrar sin leer de nuevo dentro del candado; borrar el cliente con suscripción; vencer las del
  origen `axs`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): vencer las vistas previas sin pagar`

---

## Fase 3: los sitios

### Task 13: El sitio de Axs y su marco común

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/` (`package.json` con las versiones de D39, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`,
  `eslint.config.mjs`, `vitest.config.ts`, `PRODUCT.md` con sus diales de calibración), `app/layout.tsx`, `app/globals.css`,
  `app/not-found.tsx`, `components/CabeceraDeAxs.tsx`, `components/PieDeAxs.tsx`, `lib/textos.ts`, `lib/paleta.ts`, `lib/cms.ts`
- Modify: `pnpm-lock.yaml` (solo el paquete nuevo del espacio de trabajo)
- Test: `sites/axs/tests/marco.test.tsx`, `textos.test.ts`, `paleta.test.ts`

**Interfaces:**
- Produces: `PALETA_DE_AXS` (con `armarPaletaDelCatalogo`, D30); `CabeceraDeAxs({ children? })`, `PieDeAxs({ children? })`;
  `TEXTOS_DEL_SITIO` (con su parte `alta`); `opcionesDelCms(): OpcionesCliente`.

- [ ] **Step 1: Tests, en rojo:** `la paleta pasa AA en los pares de los moldes genéricos`; `el layout pone las dos variables de
  fuente y las de la paleta en html`; `ningún .tsx escribe texto` (el test de la aplicación genérica, copiado); `ninguna fuente
  prohibida`; `la cabecera dibuja lo que recibe en children`; `el pie enlaza /alta/condiciones`; `el 404 responde con su frase`.
- [ ] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs test`
- [ ] **Step 3: Implementar.** `pnpm install` para enlazar el paquete: el lockfile solo suma el importador `sites/axs`, sin
  ninguna versión nueva (se revisa el diff); `pnpm audit` sin avisos nuevos.
- [ ] **Step 4: Verde, `pnpm --filter @axs/sitio-axs build` y suite completa.**
- [ ] **Step 5: Captura** a 390 y a 1440 en el puerto 3106 de la página 404 con el marco, para Fabricio.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): la aplicación y su marco común`

---

### Task 14: `/alta`: el contrato, las preguntas y la consulta

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/app/alta/page.tsx`, `app/alta/layout.tsx`, `components/alta/Preguntas.tsx` (cliente), `PasoRubro.tsx`,
  `PasoNombre.tsx`, `PasoMarca.tsx`, `PasoColores.tsx`, `FormularioDeConsulta.tsx`, `lib/alta/direccion.ts`,
  `lib/alta/desafio.worker.ts`
- Test: `sites/axs/tests/alta/contrato.test.ts`, `preguntas.test.tsx`, `consulta.test.tsx`

**Interfaces:**
- Consumes: `leerParametrosDelAlta`, `direccionDelAlta`, `OPCIONES_DE_COLOR` (1); `obtenerOpcionesDelAlta`, `pedirDesafio`,
  `resolverDesafio`, `crearAlta`, `mandarConsulta` (7); `obtenerPrecios` (5).
- Produces: `direccionDelAlta` reexportada para el proyecto 7 desde `lib/alta/direccion.ts`.

- [ ] **Step 1: Tests, en rojo:**
  - Foco 5 entero (la página responde 307 con la dirección esperada).
  - `con plan y rubro arranca en el nombre`; `sin nada arranca en el plan`; `aMedida muestra el formulario breve`.
  - `con el alta cerrada, plan=generico muestra la consulta con el plan anotado`.
  - `el desafío se resuelve mientras contesta y el botón espera si no terminó`; `al crear lleva a /alta/abrir/<clave>`.
  - `la trampa no está en el orden del teclado ni para el lector de pantalla`; `cada paso es un fieldset con su legend y el foco va
    al título del paso nuevo`; `los errores se leen con aria-live`.
  - `con la cookie axs_alta viva ofrece seguir`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Los textos de `TEXTOS_DEL_SITIO.alta`; los planes de `obtenerPrecios`; motion de la restricción global.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Medición:** cuánto tarda el desafío en el Chromium de Playwright con la CPU 4 veces más lenta; si pasa de 5 segundos,
  se anota en `decisiones.md` y se baja la dificultad.
- [ ] **Step 6: Capturas** de cada paso a 390 y a 1440, para Fabricio.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): preguntas del alta`

---

### Task 15: La vista del alta en la aplicación genérica

**Juicio:** integración, de riesgo alto (lo que ve alguien sin cuenta).

**Files:**
- Create: `sites/genericos/app/(vista-previa)/s/[slug]/vista-previa/alta/page.tsx`, `components/SinSalir.tsx`
- Modify: `sites/genericos/proxy.ts` (`frame-ancestors` con `URL_DEL_SITIO_DE_AXS` en `/vista-previa/alta`), `next.config.ts` (el
  registro no escribe `/vista-previa/alta`)
- Test: `sites/genericos/tests/vista-del-alta.test.tsx`, `tests/proxy.test.ts`

**Interfaces:**
- Consumes: `obtenerVistaPreviaDelAlta(slug, token, opciones)` (8).

- [ ] **Step 1: Tests, en rojo:** `con un token que vale dibuja el borrador con la tipografía y la paleta del molde`; `con el token de
  otro host, sin token o vencido lleva a no-disponible sin dibujar nada`; `solo la enmarca el sitio de Axs` y `sin la variable,
  frame-ancestors 'none'`; `SinSalir deja las anclas y cancela el resto`; `no pone cookie ni enciende el modo borrador`; `la
  respuesta lleva no-store y noindex`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** tomar el slug de la consulta y no del host; `frame-ancestors *`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(genericos): vista previa del alta`

---

### Task 16: `/alta/<clave>`: la vista y el pago

**Juicio:** diseño, de riesgo alto (dinero).

**Files:**
- Create: `sites/axs/app/alta/abrir/[clave]/route.ts`, `app/alta/[clave]/page.tsx`, `app/alta/condiciones/page.tsx`,
  `components/alta/VistaYPago.tsx`, `Pago.tsx` (cliente), `Paletas.tsx`, `Transferencia.tsx`, `EnlaceVencido.tsx`
- Test: `sites/axs/tests/alta/abrir.test.ts`, `pago.test.tsx`, `condiciones.test.tsx`

**Interfaces:**
- Consumes: `obtenerResumenDelAlta`, `cambiarPaletaDelAlta` (8), `cotizar` y `obtenerPrecios` (5), `pagarAlta`,
  `informarTransferenciaDelAlta` (10).

- [ ] **Step 1: Tests, en rojo:**
  - `abrir guarda la cookie (DP6) y redirige con 303 conservando periodicidad y cupon`; `una clave con otra forma da el enlace
    vencido sin preguntar al CMS`.
  - `el marco apunta a la dirección de la vista del resumen`; `cambiar de paleta recarga el marco`.
  - `el total sale de cotizar y cambia con el cupón`; `un cupón que no vale muestra el mensaje del 5`; `con cupon en la dirección
    viene escrito`.
  - `sin transferenciaDisponible no ofrece transferencia`; `Pagar sin condiciones muestra su mensaje`.
  - `automático lleva a urlDePago sin referente`; `transferencia muestra datos, monto y Ya transferí, y después de informar, el
    texto de espera`.
  - `en 390 la vista ocupa la pantalla y el pago abre desde la franja`.
  - `condiciones muestra el texto del parámetro`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Capturas** a 390 y a 1440 con marca personal y con perfumes, con paleta clara y oscura, para Fabricio.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): vista previa con el pago`

---

### Task 17: `/alta/listo/<referencia>`

**Juicio:** integración.

**Files:**
- Create: `sites/axs/app/alta/listo/[referencia]/page.tsx`, `components/alta/Esperando.tsx` (cliente)
- Test: `sites/axs/tests/alta/listo.test.tsx`

**Interfaces:**
- Consumes: `consultarEstadoDelAlta` (10).

- [ ] **Step 1: Tests, en rojo:** `pregunta cada 3 segundos durante dos minutos y después cada 15` (relojes falsos); `con pagado dice
  que los accesos están saliendo y con accesosEnviados dice a qué correo`; `con rechazado ofrece volver con la clave de la cookie, y
  sin cookie, empezar de nuevo`; `con vencido o una referencia que no existe, el enlace vencido`; `nunca dice pagado por lo que
  trae la dirección`; `deja de preguntar al llegar a accesosEnviados`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): vuelta del pago`

---

## Fase 4: panel y cierre

### Task 18: «Altas» en el panel de Axs y el alta hecha por Axs

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/panel/vistas/Altas.tsx`, `FichaDelAlta.tsx`, `NuevaAlta.tsx`, `apps/cms/src/altas/servicios/panel.ts`,
  `apps/cms/src/app/api/altas/panel/route.ts` y `panel/[id]/[accion]/route.ts`
- Modify: `apps/cms/src/panel/menu.ts` (ítem «Altas» del espacio Axs), `textos.ts` (`TEXTOS_DEL_PANEL.axs.altas`), `payload.config.ts`
- Test: `apps/cms/tests/integracion/altas/panel.test.ts`

**Interfaces:**
- Consumes: `crearAlta` (6), `reenviarAccesos` (11), `vencerAlta` (12).
- Produces: `nuevaAltaDeAxs`, `enlaceNuevo`, `extender`, `descartar`, `cambiarCorreo`, `mandarEnlace`, `marcarConsulta`, cada una
  `(req, id, datos?, deps)` con `exigir(req, "altas.administrar")`; `embudo(req, ahora): { creadas; pagadas; vencidas }` (30 días).

- [ ] **Step 1: Tests, en rojo:** `sin altas.ver la vista responde no encontrada`; `nueva alta crea el cliente y el sitio y muestra el
  enlace una vez`; `enlace nuevo invalida el anterior`; `extender suma diasDeLaVistaPrevia`; `descartar hace lo mismo que vencer y
  no toca una pagada`; `mandar el enlace manda enlaceDeAlta`; `cada acción sin altas.administrar da 403 sin cambiar nada`; `cada
  acción deja su entrada en el historial con quién`; `el embudo cuenta los últimos 30 días`; `las pagadas con fallido o correoEnUso
  van primero`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Rutas con Zod y `exigir`; vistas con `exigirVista`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Capturas** de la lista y la ficha a 1440, para Fabricio.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): altas y alta hecha por Axs`

---

### Task 19: «Primeros pasos»

**Juicio:** diseño.

**Files:**
- Create: `apps/cms/src/altas/dominio/primerosPasos.ts`, `apps/cms/src/panel/vistas/PrimerosPasos.tsx`, la tarjeta del inicio del
  cliente
- Modify: `apps/cms/src/panel/menu.ts`, `textos.ts`; `secciones/reglas/publicacion.ts` solo si los incumplimientos no dicen qué
  regla los produjo (se suma `regla` a su tipo, sin cambiar los mensajes)
- Test: `apps/cms/tests/unitarios/altas/primeros-pasos.test.ts`, `apps/cms/tests/integracion/altas/primeros-pasos.test.ts`

**Interfaces:**
- Produces: `pasosDelSitio(incumplimientos, sitio, molde): Paso[]` con `Paso { clave; hecho: boolean; pendientes: number;
  primero: string | null; parte: ParteDelEditor | null; opcional: boolean }` (tabla de la sección 11 del diseño).

- [ ] **Step 1: Tests, en rojo:** `un sitio recién generado tiene todos los pasos sin hacer salvo el logo opcional`; `cambiar un texto
  baja el contador`; `perfumes suma el paso de productos y marca personal no`; `publicado, la tarjeta del inicio desaparece`; `cada
  paso abre su parte del editor`; `la Editora con sitio.editar lo ve; sin sitio.editar, no encontrada`; `ningún paso oculta una
  sección`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Capturas** de la pantalla y la tarjeta a 390 y a 1440, para Fabricio.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): primeros pasos`

---

### Task 20: De punta a punta y reglas rotas a propósito

**Juicio:** integración, de riesgo alto.

**Files:**
- Create: `apps/cms/tests/integracion/altas/punta-a-punta.test.ts`
- Modify: `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/decisiones.md` (lo que se encuentre)

- [ ] **Step 1: El test de punta a punta**, con el adaptador falso del 5: crear con desafío resuelto, resumen, vista del alta, cambiar
  la paleta, pagar con cupón, aviso firmado de pago aprobado por la ruta real, oyente, correo de accesos en memoria, entrar con la
  provisoria, elegir otra, «Primeros pasos» con sus pasos, reemplazar el ejemplo, publicar, contenido público 200. El mismo camino
  con transferencia (informar, confirmar con `cobros.confirmarTransferencias`, accesos) y con el origen `axs`.
- [ ] **Step 2: Verlo pasar** y verlo fallar sacando el oyente de `payload.config.ts`.
- [ ] **Step 3: En el navegador** (CMS en 3101, genérica en 3102, Axs en 3106, Chromium de Playwright): el formulario hasta la
  vista, la vista dentro del marco, el pago hasta la dirección del falso, la vuelta con el estado; con teclado solo y con la
  reducción de movimiento.
- [ ] **Step 4: Validar rompiendo**, una por vez sobre una copia, y ver que la suite lo note: el token del alta sin comprobar el
  host; el desafío de un solo uso sin índice; la trampa sin mirar; `entregarAccesos` sin candado; la limpieza sin leer de nuevo;
  `pagar` con el plan del cuerpo; el estado con el correo entero; las rutas públicas mirando `req.user`.
- [ ] **Step 5: Commit.** `test(alta): de punta a punta y reglas rotas a propósito`

---

### Task 21: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (el sitio de Axs en la estructura, la colección `altas`, el proyecto 6 en el roadmap),
  `docs/esquema.sql` (la tabla `altas`), `apps/cms/README.md` o el que nombre los comandos (`altas:avanzar`), `sites/axs/README.md`
  (qué es del 6 y qué del 7, sección 14 del diseño)
- Modify: `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/README.md` (`## Cierre`: lo verificado, lo diferido, las capturas
  aprobadas o pendientes) y `tareas.md` (casillas)

- [ ] **Step 1: Escribir** cada documento; ningún em-dash (`grep -n "—"` sin resultados en lo nuevo).
- [ ] **Step 2: Suite completa, `pnpm typecheck`, `pnpm lint`, `pnpm audit`** y los tres builds (CMS, genérica, Axs).
- [ ] **Step 3: Commit.** `docs(alta-con-vista-previa): cierre`
