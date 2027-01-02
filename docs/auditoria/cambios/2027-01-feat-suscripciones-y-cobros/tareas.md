# Tareas: Suscripciones y cobros

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits, encima de lo que dejen los proyectos 4 y
4b (D38). Se arranca cuando el 4b cierre; si al empezar un nombre de «Lo que este plan supone del código» ya no coincide, se
usa el nuevo y se anota en `decisiones.md`.

**Cambio:** `2027-01-feat-suscripciones-y-cobros`

**Corregido el 2026-12-20** con la revisión independiente del diseño (`.superpowers/sdd/revision-diseno-cobros.md`, hallazgos
1 a 22; D39 a D61) y con tres pedidos del diseño del proyecto 6 (B1 a B3, D62). Suma las tareas 21b (botón de arrepentimiento sin sesión) y 22b (borrar el contenido).

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes
> `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 3.1,
> 5 y 6) y los expedientes `2026-12-feat-perfiles-y-permisos` (el motor y el registro de cambios) y
> `2026-12-feat-panel-espacios` (vistas propias, `exigirVista`, menú).
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada
> una.
> Numeración: D1 a D62 son decisiones de este expediente; DP1 a DP12, del plan (abajo).

**Objetivo:** que cada clienta pague su suscripción sola, por débito automático o transferencia, con cupones, y que la
secuencia de impago, la conciliación y el panel de Axs funcionen sin tocar el código.

**Arquitectura:** dominio puro en `apps/cms/src/cobros/dominio/`, el proveedor detrás del puerto `ProveedorDePagos` con un
adaptador de Mercado Pago (`fetch`) y uno falso para los tests, colecciones de Payload para el libro de cobros y el de
avisos, endpoints de Next en `app/api/cobros/`, y dos comandos de servidor.

**Tecnología:** Payload 3.93.0, Next 16, Zod 4, PostgreSQL, `node:crypto`. Ninguna dependencia nueva.

**Diseño:** `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/diseño.md`.

## Fases

- **Fase 1, tareas 1 a 8: dominio y datos.** Al terminar la 8, el CMS tiene precios, cupones, suscripciones y cobros con su
  aislamiento, las clientas de hoy con cortesía, y un sitio sin servicio muestra la página neutra.
- **Fase 2, tareas 9 a 12: el proveedor y los avisos.** Al terminar la 12, un aviso firmado del adaptador falso entra por
  la ruta real y extiende un período una sola vez.
- **Fase 3, tareas 13 a 19: los flujos.** Precios públicos y cotización (lo que usa el 7), iniciar una suscripción (lo que
  usa el 6), cobros únicos, transferencias, correos, la secuencia y la conciliación.
- **Fase 4, tareas 20 a 24: panel y cierre.** El panel de la clienta, la baja y el arrepentimiento (con su botón sin
  sesión, 21b), el panel de Axs, borrar el contenido (22b), la prueba en modo de prueba de Mercado Pago y los documentos.

Son 26 tareas (24 numeradas más la 21b y la 22b), hechas y revisadas la 1 a la 22b (2026-12-28); de la 23 está hecho el Paso 8 y los pasos 1 a 7c los hace Fabricio; la 24 tiene escritos los documentos y falta su paso 3 (suite completa, typecheck, lint y build). Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de riesgo
alto**. La tarea 23 es además **manual**: la hace Fabricio con sus cuentas de prueba.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 26 a 39 horas. Lo realista está cerca del techo: la 6, la 11, la
12, la 19 y la 22b (aislamiento, firma, idempotencia, conciliación con varios débitos y el borrado) valen cerca de dos cada
una. Unas 38 horas.

## Lo que este plan supone del código (comprobado en `d7b5ff6`)

- `apps/cms/src/permisos/`: `armarCatalogo` y `CATALOGO` en `catalogo.ts` (un módulo por archivo en `modulos/`, como
  `PERMISOS_FOTOS`; `ClavePermiso` es la unión de las claves de cada módulo); `Permiso` con `clave`, `etiqueta`,
  `descripcion`, `nivel`, `requiere`, `reservado` (`tipos.ts`); `regla`, `reglaDeCampo`, `ocultarSinPermiso`, `exigir` en
  `acceso.ts`; `puede`, `esDuenoDeAxs`, `esDuenaDeClienta` en `motor.ts` (el perfil dueño aporta todo su nivel);
  `ACTOR_DE_SISTEMA` y `peticionDelSistema` en `actorDeSistema.ts`; `PermisoDenegado` y `ReglaIncumplida` en `errores.ts`.
- `apps/cms/src/collections/registroDeCambios.ts`: escribir con `req.payload.db.create` dentro de la transacción, marcar la
  petición si una entrada se pierde y rechazar en `afterOperation` (`comprobarQueSeAnoto`); `rechazarEdicionDelRegistro` y
  `rechazarBorradoDelRegistro` sin exentos. Es el patrón de `cobros`, `avisos-de-pago` y `cambios-de-parametros`.
- `apps/cms/src/globals/Parametros.ts`: el global `parametros` con `regla("parametros.ver")` y `regla("parametros.editar")`,
  los validadores con mensaje en castellano antes del de Payload y las funciones de lectura como sistema
  (`horasDeClaveProvisoria`, `lugaresDeMolde`, `maximoDeProductos`).
- `apps/cms/src/collections/Clientas.ts`: `lugaresAdicionales` (la escribe solo quien tiene `clientas.editar`).
- `apps/cms/src/secciones/contrato/contenidoPublicado.ts`: `leerContenidoPublicado(payload, slug)` con sus tres estados;
  `app/api/sitios/[slug]/contenido/route.ts` con `consultarRateLimit` y `tieneFormaDeSlug`;
  `secciones/contrato/promocion.ts` con `finDelDia`, que lee el día **UTC** de un campo de solo fecha (sirve para cupones y
  listas, no para un instante: D50).
- `packages/cms-client/src/cliente.ts`: `obtenerSitio(slug, opciones)`, `ErrorCms(estado, mensaje, reintentarEnSegundos?)`,
  `baseUrlDe`.
- `apps/cms/src/lib/rateLimit.ts`: `consultarRateLimit(clave, ahora)`, 60 por 60 segundos, en memoria, y la clave sale del
  primer valor de `x-forwarded-for` (lo manda el cliente: D54).
- `sites/genericos/proxy.ts` existe; una página del App Router no fija su estado HTTP (D61).
- `apps/cms/src/panel/`: `menu.ts` (`RUTAS_ASOCIADAS`, ítems por espacio), `tablaDePermisos.ts` (`MODULOS`), vistas propias
  con `exigirVista`, `textos.ts` (`TEXTOS_DEL_PANEL`).
- `apps/cms/src/scripts/`: los comandos `permisos:*` con `payload run` y su entrada en `apps/cms/package.json`.
- `apps/cms/tests/soporte/fabricas.ts`: las fábricas de personas por perfil (los únicos nombres de rol);
  `tests/integracion/reglas-de-aislamiento.test.ts` (`CON_DATOS_DE_CLIENTA`); el arnés `CasoDePermiso` de
  `permisos-por-clave.test.ts`; `migracion-del-panel.test.ts` y `migracion-sitio-publicar.test.ts` (el enumerado de
  permisos); los tests de conteo del catálogo en `tests/unitarios/permisos/`.
- `next/server` exporta `after` en Next 16.4 (comprobado en su documentación).

## Restricciones globales

- **Ninguna dependencia nueva.** Mercado Pago por `fetch`; HMAC y referencias con `node:crypto` (D24).
- **Ningún cobro real.** La suite usa siempre `ProveedorFalso`. Los tests del adaptador de Mercado Pago usan un `fetch`
  inyectado que lanza ante cualquier URL que no esté en su tabla. La única llamada a Mercado Pago es la tarea 23, manual,
  con cuentas de prueba que crea Fabricio. Ningún agente crea aplicaciones, cuentas de prueba ni credenciales.
- **Secretos:** `MP_ACCESS_TOKEN` y `MP_SECRETO_DE_AVISOS` solo en el entorno, en la línea del comando; no se lee ningún
  `.env`, no se escriben en la base ni en un log. Todo log del adaptador pasa por `sinSecretos()`.
- **Dinero:** pesos enteros (`Pesos`); ningún endpoint acepta un monto del navegador; descuentos hacia abajo.
- **Fechas:** los instantes (`pagadoHasta`, el arrepentimiento) con `finDelDiaArgentino` y `sumarPeriodo` en el calendario
  de Argentina; los campos de solo fecha (cupones, listas) con `finDelDia` (D50). Los tests fijan el reloj con el puerto
  `Reloj` y prueban a las 21:30, 23:59 y 00:00 de Argentina con el servidor en UTC.
- **Aislamiento:** toda regla de `suscripciones`, `cobros` y `revisiones-de-cobros` con `campoClienta: "clienta"`; toda
  colección nueva clasificada en `reglas-de-aislamiento.test.ts`, con `lockDocuments: false`, `disableBulkEdit` y
  `disableBulkDelete`.
- **Libros:** `cobros`, `avisos-de-pago` y `cambios-de-parametros` no se borran ni se reescriben, tampoco con
  `overrideAccess` ni por el actor de sistema (el patrón de `registroDeCambios.ts`).
- **Permisos, no roles:** ninguna comprobación pregunta por un perfil; los nombres de perfil solo en
  `tests/soporte/fabricas.ts`.
- **Migraciones** (D39 del proyecto 4b): un valor nuevo de un enumerado se agrega en una migración y se usa en otra; todo
  `down()` que quita valores sigue el patrón de D55 del 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`, sin borrar filas);
  **todo `down()` de una migración que crea tablas o carga datos se niega sin borrar nada si hay filas reales** (D52), con
  su test; toda migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`, y se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados. Toda tarea con migración nombra los tests de migraciones que toca
  y los deja en verde.
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms` ni `axs_cms_baseline`. Puertos de verificación:
  3101 el CMS, 3102 genéricos, 3100 Sabrina, 3105 decants.
- **Textos:** en lo visible, «cliente» y «Titular»; sin em-dash; todo texto que ve una clienta o un visitante sale de los
  parámetros o de `TEXTOS_DEL_PANEL`, nunca de un componente.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra; los tests que editan crean sus
  datos. Antes de cerrar una tarea de riesgo alto, «Validar rompiendo» rompe cada regla en una copia y la suite lo nota.
- **No se cobra de verdad antes del proyecto 8** (D44): ninguna tarea configura credenciales de producción ni programa los
  comandos; la tarea 23 usa cuentas de prueba.
- **Débitos:** todo flujo que pide otro débito agrega uno a `debitos` y pasa el anterior a `cancelando` con
  `cancelarDebitoAnterior` (tarea 14); nadie escribe `debitos` de otra forma (D47).
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/` (D37). Se commitea por
  ruta: `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`.

## Foco de revisión

1. **Avisos falsos o repetidos:** un aviso sin `x-signature`, con la firma de otro secreto, con `data.id` en mayúsculas
   cuando la firma se hizo en minúsculas, o con una firma de otro largo: 401 y ni una fila nueva en ninguna colección. Un
   aviso bien firmado con `ts` de hace una hora (un reintento): 200, se procesa y queda una línea en el log (D45). Uno sin
   `x-request-id` firmado sin esa parte: 200 (D60). El mismo aviso dos veces (mismo `x-request-id`): una sola fila en
   `avisos-de-pago`, un solo cobro, el período extendido una vez. Tareas 11 y 12.
2. **Orden y concurrencia:** el aviso de `subscription_authorized_payment` y el de `payment` del mismo pago (con distinto
   `data.id`) procesados a la vez (dos promesas en paralelo) y la conciliación corriendo encima: un cobro, `aprobadoEn`
   escrito una vez, `pagadoHasta` extendido un período; ninguna transacción abierta durante la consulta a Mercado Pago (el
   falso demora la respuesta y el test mira que no haya transacción). Un mismo cobro del débito con un pago rechazado y
   después uno aprobado: una fila, que termina `aprobado` con el último `idDelPago` (D48). Un `refunded` que se procesa antes que su `approved`: el estado final es el que da el proveedor y el
   período no se extiende de más. Tareas 12 y 19.
3. **Nada se pierde:** la base falla al guardar el aviso (500, Mercado Pago reintenta); la consulta al proveedor falla al
   procesar (el aviso queda `fallido`, nada cambió, la conciliación lo procesa en la corrida siguiente); un pago que nunca
   avisó aparece en la conciliación. Tareas 11, 12 y 19.
4. **Cobros entre clientes:** `GET /api/suscripciones` y `/api/cobros` no traen los de otro cliente; `GET` por id de otro
   da 403 o 404; ninguna persona escribe `estado`, `pagadoHasta`, `monto` ni `historial`, tampoco el Dueño de Axs por REST;
   la Editora no ve nada de cobros; `GET /api/cobros/estado/<referencia>` no devuelve ningún dato de la clienta. Lo mismo
   con la API local y `overrideAccess: false`. Tareas 6 y 14.
5. **El borde de los días:** con el servidor en UTC, una suscripción pagada hasta el 10 a las 15:00 está `enGracia` el 17 a
   las 23:59 de Argentina y `pausada` el 18 a las 00:00 (gracia de 7); **una pagada hasta el 10 a las 21:30 de Argentina
   (00:30 del 11 en UTC) está `pausada` el 18 a las 00:00 de Argentina, no un día después**; el 30 de abril a las 22:00 de
   Argentina más un mes es el 30 de mayo a las 22:00 de Argentina; un período mensual desde el 31 de enero termina el 28 de
   febrero (29 en 2028); el sitio de una clienta pagada nunca muestra la página neutra. Tareas 1, 2, 7 y 8.
6. **Lo que ve el público de un sitio pausado:** el endpoint responde 200 con `{ estado: "noDisponible", mensaje }` y nunca
   un campo del contenido; con `next build && next start`, un sitio que estaba en el aire muestra la página neutra después
   de la revalidación de 60 segundos y nunca más su contenido; la vista previa con token sigue andando. Tarea 8.
7. **Un débito viejo que sigue cobrando** (hallazgo 1, crítico): la clienta autoriza el link viejo en otra pestaña, o la
   cancelación del débito anterior se corta. Sus cobros no extienden, abren `cobroDuplicado`, la conciliación los encuentra
   aunque ningún aviso llegue y repite la cancelación hasta que entra (con cinco intentos, `cancelacionQueNoEntra`). Tareas
   12, 14, 19 y 20.
8. **Un servicio terminado que revive:** después de arrepentirse el sitio sale del aire en ese momento; un cobro que llega
   después de la baja o del arrepentimiento no extiende, no reactiva y abre `reembolsoPedido`. Tareas 2, 12 y 21.
9. **La transferencia que espera:** informada y sin confirmar después de la gracia, el sitio sigue en el aire; confirmada,
   el período cuenta desde `informadaEn`; rechazada, el rechazo solo marca la transferencia y el servicio se apaga porque `servicioDisponible` se calcula con los datos;
   la transición la escribe `cobros:avanzar` (D81). Tareas 2 y 16.
10. **El precio que no se avisó:** una lista con su primer aviso mandado no se edita; con `cobros:avanzar` sin correr hasta el
    día de vigencia, ninguna suscripción cambia de monto hasta que su aviso tenga los días de plazo. Tareas 4 y 18.
11. **Cortes al pedir:** Mercado Pago no contesta al crear un débito o un link: la fila queda `pendiente` con su débito
    `pedido`, y el reintento (de la persona o de la conciliación) manda la misma `X-Idempotency-Key`. Tareas 14 y 19.
12. **Revertir sin perder:** el `down()` de cada migración con filas reales se niega y no cambia nada. Tareas 4 a 7.
13. **Borrar el contenido:** borra el sitio, sus archivos y las personas que solo eran de esa clienta; la clienta queda
    anonimizada, todos sus cobros siguen y la suscripción queda `borrada`; borrar la clienta desde `clientas` con cobros se
    rechaza. Tarea 22b.
14. **Lo que entra sin sesión:** el arrepentimiento público responde lo mismo exista o no la suscripción y no da de baja nada
    sin el enlace del correo, y solo el origen del sitio de Axs lo llama desde un navegador (D64); `urlDeRetorno` fuera de
    la lista se rechaza; una `x-forwarded-for` inventada no esquiva el
    límite de `cotizar`. Tareas 13, 14 y 21b.
15. **Lo que pide el alta del proyecto 6** (B1 a B3, D62): el actor de sistema informa una transferencia con el `cobroId`
    que le devolvió `iniciarSuscripcion`; una suscripción pendiente que nadie autorizó se descarta y su débito queda
    cancelado en Mercado Pago (o en `cancelando` hasta que entre), y un pago tardío sobre ella no la revive. Tareas 14 y
    16.

## Decisiones del plan

- **DP1. Carpetas:** `apps/cms/src/cobros/dominio/` (`dinero.ts`, `periodos.ts`, `cotizacion.ts`, `estados.ts`,
  `pagos.ts`), `cobros/puertos.ts`, `cobros/adaptadores/falso.ts`, `cobros/adaptadores/mercadoPago/{cliente.ts,
  esquemas.ts, firma.ts, index.ts}`, `cobros/proveedor.ts`, `cobros/eventos.ts`, `cobros/servicios/`, `cobros/textos.ts`
  (los valores iniciales de los correos y la franja); colecciones en `apps/cms/src/collections/cobros/`; rutas en
  `apps/cms/src/app/api/cobros/`; comandos en `apps/cms/src/scripts/cobros/`.
- **DP2. Slugs:** `listas-de-precios` (interfaz `ListaDePrecios`), `cupones` (`Cupon`), `suscripciones` (`Suscripcion`),
  `cobros` (`Cobro`), `avisos-de-pago` (`AvisoDePago`), `revisiones-de-cobros` (`RevisionDeCobro`), `avisos-enviados`
  (`AvisoEnviado`), `sucesos-pendientes` (`SucesoPendiente`), `cambios-de-parametros` (`CambioDeParametro`),
  `pedidos-de-arrepentimiento` (`PedidoDeArrepentimiento`, tarea 21b). `dbName` corto donde un nombre pase de 63 caracteres.
- **DP3. Estados:** `ESTADOS_DE_SUSCRIPCION = ["pendiente", "activa", "enGracia", "pausada", "vencida", "dadaDeBaja",
  "borrada"]`; `ESTADOS_DE_COBRO = ["pendiente", "aprobado", "rechazado", "reembolsado", "contracargo", "enDisputa",
  "anulado"]`; de Mercado Pago a los nuestros: `approved` aprobado; `pending`, `in_process`, `authorized` pendiente;
  `rejected`, `cancelled` rechazado; `refunded` reembolsado; `charged_back` contracargo; `in_mediation` enDisputa. Un
  período automático se identifica por `idDelCobroDelDebito` (el `authorized_payment`); `idDelPago` es el último intento
  (D48). `ESTADOS_DE_DEBITO = ["pedido", "pendiente", "autorizado", "pausado", "cancelando", "cancelado"]`.
- **DP4. Referencias:** `nuevaReferencia(): string` en `cobros/dominio/dinero.ts`, 15 bytes de `randomBytes` en base 32 sin
  relleno, en minúsculas (24 caracteres).
- **DP5. Clave de idempotencia:** `` `${referencia}-${intento}` `` (el `intento` del débito en `debitos`, o `cobro.intento`).
  El intento sube solo cuando se decide pedir otra cosa, nunca por un error; la fila con su intento se confirma **antes** de
  llamar al proveedor (D58).
- **DP6. Candado:** `conCandado(payload, referencia, fn: (req) => Promise<T>)` en `cobros/servicios/candado.ts`: abre la
  transacción, `select pg_advisory_xact_lock(hashtext($1))` (con `req.payload.db.drizzle.execute` y `sql` de
  `@payloadcms/db-postgres`) y corre `fn`. **Nunca se llama al proveedor dentro de `fn`** (D49): se consulta antes, afuera.
  La referencia es la de la suscripción, o la del cobro único si no hay suscripción.
- **DP7. Rutas HTTP:** `POST /api/cobros/avisos/mercado-pago`; `GET /api/cobros/precios`; `POST /api/cobros/cotizar`;
  `GET /api/cobros/estado/[referencia]`; las del panel bajo `/api/cobros/panel/...` (cada una con Zod y su permiso).
- **DP8. Comandos:** `cobros:conciliar` y `cobros:avanzar` en `apps/cms/package.json`, con `payload run`; aceptan
  `-- --ahora <ISO>` solo con `NODE_ENV` distinto de `production` (para probar fechas a mano).
- **DP9. Reloj:** todo servicio recibe `reloj: Reloj` en sus dependencias (`DependenciasDeCobros = { proveedor, correo, reloj }`),
  armadas una vez por `dependenciasDeCobros(payload)`; los tests pasan las suyas.
- **DP10. El `ts` de la firma** (D45): no rechaza; `DIFERENCIA_QUE_SE_ANOTA_MS = 10 * 60_000` decide solo cuándo se anota en
  el log. `leerTs(valor): Date | null` acepta segundos (10 dígitos) y milisegundos (13).
- **DP11. Límites** (D54): la clave es `direccionDeConfianza(cabeceras, entorno)` en `cobros/servicios/direccion.ts`
  (`PROXIES_DE_CONFIANZA`; sin ella, una clave global). `precios` y `estado` con 60 por minuto; `cotizar` con 20 por minuto y
  200 cupones fallidos por hora en total; `arrepentimiento` con 5 por hora; `avisos` cuenta solo las firmas inválidas (30
  por minuto). `consultarRateLimit` suma un tope y una ventana opcionales (60 en 60 segundos por omisión).
- **DP12. El contrato público** en `packages/cms-client/src/cobros.ts`, por `@axs/cms-client` (barril) y sin Zod en lo que
  importa el navegador del panel: las claves (`CLAVES_DE_PLAN`, `CLAVES_DE_EXTRA`, `PERIODICIDADES`) también por
  `@axs/cms-client/claves`.

### Mensajes

| Caso | Mensaje |
|---|---|
| Cupón que no vale (cualquier motivo) | `Ese cupón no existe o ya no vale.` |
| Cupón con porcentaje fuera de rango | `El descuento va de 1 a 90 por ciento.` |
| Cupón de monto que deja el precio en cero | `El descuento tiene que ser menor que el precio al que se aplica.` |
| Lista de precios con fecha muy cercana | `Una lista nueva tiene que empezar al menos <n> días después de hoy, para avisar a los clientes.` |
| Lista vigente editada o borrada | `Una lista de precios que ya empezó no se cambia: creá una nueva.` |
| Una segunda suscripción viva | `Este cliente ya tiene una suscripción.` |
| Plan a medida pedido por el alta sola | `El plan a medida lo da de alta Axs.` |
| Transferencia sin datos de Axs | `La transferencia no está disponible.` |
| Primera publicación a medida sin el diseño pagado | `Para publicar el sitio por primera vez falta el pago del diseño.` |
| Borrar un cobro, un aviso o un cambio de parámetro | `Los cobros no se borran.` / `Los avisos de pago no se borran.` / `El registro de parámetros no se edita ni se borra.` |
| Marca desconocida en un correo | `La marca {<marca>} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha} y {enlace}.` |
| Baja sin el nombre del sitio | `Para dar de baja, escribí el nombre del sitio tal como aparece.` |
| Arrepentimiento fuera de plazo | `El plazo para arrepentirse terminó el <día>.` |
| Proveedor que no contesta | `Mercado Pago no respondió. Probá de nuevo en unos minutos.` |
| Lista de precios ya avisada editada o borrada | `Una lista de precios que ya se avisó no se cambia: creá una nueva.` |
| Código de cupón corto | `El código va de 6 a 20 letras o números.` |
| URL de retorno fuera de la lista | `Esa dirección de vuelta no está permitida.` |
| Publicar un cliente sin suscripción (aviso, no impide) | `Este cliente no tiene suscripción: el sitio queda guardado pero no sale al público hasta que tenga una.` |
| Arrepentimiento sin sesión (siempre) | `Recibimos tu pedido. Te mandamos un correo con el código del trámite.` |
| Enlace de arrepentimiento vencido o usado | `Este enlace ya no sirve. Pedí el arrepentimiento de nuevo.` |
| Borrar una clienta con cobros desde `clientas` | `Este cliente tiene cobros: usá «Borrar el contenido» desde su suscripción.` |
| Borrar el contenido antes de tiempo | `El contenido se puede borrar recién cuando la suscripción venció o pasó su fecha de borrado.` |
| Revertir una migración con filas | `No se puede revertir <migración>: <tabla> tiene datos. Revertir borraría cobros o registros.` |

---

## Fase 1: dominio y datos

### Task 1: Dinero, períodos, cotización y cupones (dominio puro)

**Estado:** hecha y revisada (commits `55d6a5f..dd90f6d`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/cobros/dominio/dinero.ts`, `periodos.ts`, `cotizacion.ts`
- Create: `packages/cms-client/src/cobros.ts` (solo las claves: `CLAVES_DE_PLAN`, `CLAVES_DE_EXTRA`, `PERIODICIDADES` y sus
  tipos), su entrada en `src/index.ts` y en `catalogo/index.ts` para `@axs/cms-client/claves` (DP12)
- Test: `apps/cms/tests/unitarios/cobros/dinero.test.ts`, `periodos.test.ts`, `cotizacion.test.ts`

**Interfaces:**
- Produces: `type Pesos`; `pesos(n: number): Pesos` (lanza si no es entero no negativo); `porcentajeHaciaAbajo(m: Pesos, p:
  number): Pesos`; `nuevaReferencia(): string` (DP4).
- Produces: `sumarPeriodo(desde: Date, periodicidad: Periodicidad): Date` (en el calendario de Argentina, D50);
  `sumarDias(desde: Date, dias: number): Date`; `finDelDiaArgentino(instante: Date): Date` (el 23:59:59,999 de Argentina del
  día de Argentina de ese instante); `diaArgentino(instante: Date): string` (`AAAA-MM-DD`).
- Produces: `interface ListaParaCotizar { generico: { mensual: Pesos }; aMedida: { mensual: Pesos; diseno: Pesos;
  cuotasDelDiseno: number }; descuentoAnual: number }`; `interface CuponParaCotizar { codigo; tipo: "porcentaje" | "monto";
  valor: number; planes; periodicidades; duracion: "unPeriodo" | "periodos" | "siempre"; cantidadDePeriodos: number | null;
  venceEl: Date | null; usosMaximos: number | null; usos: number; activo: boolean }`;
  `precioDeLista(lista, plan, periodicidad): Pesos`; `cuponVale(cupon, { plan, periodicidad, ahora }): boolean`;
  `cotizar(lista, pedido: { plan; periodicidad; cupon: CuponParaCotizar | null; ahora: Date }): Cotizacion` con la forma de
  `CotizacionSchema` (diseño, sección 19).

- [x] **Step 1: Tests, en rojo:**
  - `el anual de la lista inicial es 287040 en el genérico y 479040 en el a medida`.
  - `un cupón del 15 % sobre 29900 da 25415` (piso de 25415,0) y `sobre 287040 da 243984`.
  - `un cupón de monto 5000 sobre 29900 da 24900`.
  - `el cupón se aplica después del descuento anual` (anual con 10 %: piso(287040 × 0,9) = 258336).
  - `un cupón vencido, apagado, agotado o de otro plan no vale` (cuatro casos, `cuponVale` falso).
  - `un cupón vence al final del día de Argentina` (`venceEl` 2027-03-10: vale el 10 a las 23:59 de Argentina, no el 11 a
    las 00:00, con el reloj en UTC).
  - `totalSiguiente es el precio de lista con un cupón de un período y el total con uno para siempre`.
  - `el diseño no lleva cupón` (`cotizar` del a medida: `pagoInicial` sin descuento).
  - `pesos rechaza 10.5, -1 y NaN`.
  - `31 de enero más un mes es 28 de febrero; en 2028, 29`; `31 de marzo más un mes es 30 de abril`; `29 de febrero de 2028 más
    doce meses es 28 de febrero de 2029`; `sumarPeriodo conserva la hora de Argentina`.
  - `el 30 de abril a las 22:00 de Argentina más un mes es el 30 de mayo a las 22:00 de Argentina` (en UTC, del 1 de mayo
    01:00 al 31 de mayo 01:00: sumar en UTC daría el 31).
  - `finDelDiaArgentino del 10 a las 21:30 de Argentina es el 10 a las 23:59:59,999 de Argentina` (con `finDelDia` del día
    UTC daría el 11).
  - `nuevaReferencia da 24 caracteres en minúsculas de base 32 y dos llamadas no se repiten`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms test -- tests/unitarios/cobros`
- [x] **Step 3: Implementar.** Funciones puras, sin importar Payload. El fin del día viene de `finDelDia`.
- [x] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [x] **Step 5: Validar rompiendo:** redondear con `Math.round` (falla el 15 %); sumar el mes con `setMonth` sin acotar (falla
  el 31 de enero); sumar el mes en UTC (falla el 30 de abril a las 22:00); `finDelDiaArgentino` con `finDelDia` (falla las
  21:30); aplicar el cupón antes del anual.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): dinero, períodos y cotización con cupones`

---

### Task 2: Estados de la suscripción y efectos de un pago (dominio puro)

**Estado:** hecha y revisada (commits `dd90f6d..2445200`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/dominio/estados.ts`, `pagos.ts`
- Test: `apps/cms/tests/unitarios/cobros/estados.test.ts`, `pagos.test.ts`

**Interfaces:**
- Consumes: `sumarPeriodo`, `sumarDias`, `Pesos` (tarea 1).
- Produces: `ESTADOS_DE_SUSCRIPCION`, `ESTADOS_DE_COBRO`, `estadoDeMercadoPago(status: string): EstadoDeCobro` (DP3).
- Produces: `interface DiasDeCobro { diasDeGracia; diasDeConservacion; diasDeArrepentimiento }`;
  `calcularEstado(s: { medio; pagadoHasta: Date | null; inicioDelServicio: Date | null; bajaPedidaEn: Date | null;
  terminadaEn: Date | null; borrada: boolean; transferenciaEnEspera: boolean }, ahora: Date, dias: DiasDeCobro):
  EstadoDeSuscripcion` (tabla de la sección 7 del diseño, en ese orden; las fechas con `finDelDiaArgentino`);
  `servicioDisponibleEn(estado): boolean` (`activa` o `enGracia`); `estaTerminada(s, ahora): boolean` (`terminadaEn` escrito,
  o baja pedida con `pagadoHasta` pasado).
- Produces: `aplicarPago(antes: { estado: EstadoDeCobro; aprobadoEn: Date | null } | null, pago: { estado: EstadoDeCobro;
  fecha: Date; monto: Pesos; origen: "debitoVigente" | "debitoNoVigente" | "cobroUnico" | "transferencia" }, suscripcion: {
  pagadoHasta: Date | null; periodicidad; montoEsperado: Pesos; medio; terminada: boolean }, ahora: Date, dias: DiasDeCobro):
  { estadoDelCobro; aprobadoEn: Date | null; nuevoPagadoHasta: Date | null; diasAdelantados: number; revisiones:
  TipoDeRevision[]; cambio: boolean }`. En una transferencia, `pago.fecha` es `informadaEn` (D39).

- [x] **Step 1: Tests, en rojo** (Foco 5 entero):
  - `calcularEstado` recorre la tabla: cortesía siempre `activa`; sin pago ni inicio, `pendiente`; pagada hasta el 10 a las
    15:00, `activa` el 10 a las 14:59, `enGracia` el 17 a las 23:59 de Argentina y `pausada` el 18 a las 00:00; `vencida` el
    día 68 desde el fin de la gracia más 60; baja pedida, `activa` hasta `pagadoHasta` y `dadaDeBaja` después.
  - `el primer pago aprobado extiende un período desde la fecha del pago`.
  - `un pago aprobado dentro de la gracia extiende desde el pagadoHasta anterior` y `uno después de la gracia, desde el día
    del pago` (D15).
  - `un pago automático aprobado después de la gracia extiende desde su fecha y el cobro siguiente del débito, que llega
    antes de ese pagadoHasta, extiende desde ese pagadoHasta y anota sus días adelantados` (D41).
  - `una transferencia confirmada cuenta desde informadaEn, no desde la confirmación` (informada dentro de la gracia,
    confirmada después: extiende desde el pagadoHasta anterior) (D39).
  - `calcularEstado con una transferencia en espera da enGracia aunque la gracia haya pasado` y `sin ella, pausada` (D39).
  - `con terminadaEn escrito, calcularEstado da dadaDeBaja desde ese instante aunque pagadoHasta no haya llegado` (D40).
  - `un pago aprobado sobre una suscripción terminada no extiende y pide reembolsoPedido` (D40, D43).
  - `un pago aprobado de un débito no vigente no extiende y pide cobroDuplicado` (D47).
  - `una suscripción pagada hasta el 10 a las 21:30 de Argentina está pausada el 18 a las 00:00 de Argentina` (D50).
  - `un cobro ya aprobado no vuelve a extender` (`aprobadoEn` escrito, el mismo pago otra vez: `nuevoPagadoHasta` nulo,
    `cambio` falso).
  - `un reembolso o contracargo después de aprobado no recorta el período y pide una revisión` (D13).
  - `un pago con otro monto se aplica y pide montoDistinto`.
  - `un rechazo no extiende` y `un pendiente no extiende`.
  - `estadoDeMercadoPago` para cada valor de DP3 y `un estado desconocido es pendiente`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** comparar la gracia contra `pagadoHasta + 7 días` sin `finDelDiaArgentino` (falla el 17 a
  las 23:59); usar `finDelDia` (falla las 21:30); extender aunque `aprobadoEn` exista; recortar el período con un reembolso;
  ignorar `terminadaEn`; extender con un débito no vigente; tomar la fecha de confirmación de una transferencia.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): estados de la suscripción y efectos de un pago`

---

### Task 3: Los permisos de cobros

**Estado:** hecha y revisada (commits `2445200..2f9e8b7`, 2026-12-28).

**Juicio:** integración, de riesgo alto (permisos).

**Files:**
- Create: `apps/cms/src/permisos/modulos/cobros.ts` (`PERMISOS_COBROS`, los siete de la sección 16 del diseño)
- Modify: `apps/cms/src/permisos/catalogo.ts` (`ClavePermiso` y `CATALOGO`), `apps/cms/src/panel/tablaDePermisos.ts` (fila
  «Cobros» en `MODULOS`)
- Create: migración `<fecha>_cobros_permisos_valores` (solo el `ADD VALUE` del enumerado de permisos; su `down()` como el de
  `20261217_060606_permiso_sitio_publicar`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify (tests): `tests/unitarios/permisos/catalogo.test.ts` y `motor.test.ts` (conteos derivados de `CATALOGO`, como dejó el
  4b), `tests/integracion/migracion-del-panel.test.ts` y `migracion-sitio-publicar.test.ts` (suman `cobros.*`, `precios.*` y
  `cupones.*` a lo que reconstruyen), el arnés de `permisos-por-clave.test.ts` (un `CasoDePermiso` por permiso; los de
  colecciones que todavía no existen se suman en la tarea 6)
- Test: `tests/unitarios/permisos/cobros.test.ts`

**Interfaces:**
- Produces: las siete claves, todas `reservado: true`; `cobros.ver` requiere `clientas.ver`; `cobros.pagar` y
  `cobros.darDeBaja` requieren `cobros.ver`; `cobros.administrar` requiere `clientas.ver` y `cobros.ver` (D59); `cobros.confirmarTransferencias`
  requiere `cobros.administrar`; `precios.editar` y `cupones.editar` requieren `parametros.ver`.

- [x] **Step 1: Tests, en rojo:** `los siete permisos de cobros son reservados`; `la Titular tiene los tres de nivel cliente y
  ninguno de plataforma` (por la fábrica); `la Editora no tiene ninguno`; `el Dueño de Axs tiene los siete`; `una persona de
  cliente con un perfil que lista cobros.administrar no lo tiene` (nivel); `solo un dueño reparte un perfil con cobros.ver`
  (`puedeRepartir`); `quien tiene cobros.administrar tiene cobros.ver por lo requerido` (D59); `el editor de perfiles
  muestra la fila Cobros con sus siete permisos`; `revertir la tanda con un perfil que
  usa cobros.ver se niega sin cambiar nada`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración sobre `axs_verif_cobros_permisos`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** `cobros.pagar` sin `reservado`; `cobros.administrar` de nivel clienta; la fila fuera de
  `MODULOS`; el `down()` sin la comprobación de valores en uso.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(permisos): permisos reservados de cobros`

---

### Task 4: Listas de precios y cupones

**Estado:** hecha y revisada (commits `2f9e8b7..fe9532a`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/collections/cobros/ListasDePrecios.ts`, `Cupones.ts`
- Modify: `apps/cms/payload.config.ts`, `apps/cms/src/panel/menu.ts` («Precios» y «Cupones» en el espacio Axs, con
  `RUTAS_ASOCIADAS`)
- Create: migración `<fecha>_listas_y_cupones` (las tablas y la lista inicial de la sección 5 del diseño, con `vigenteDesde`
  2026-12-01, nombres y descripciones de los planes y extras de la sección 2 del modelo)
- Create: `apps/cms/src/cobros/servicios/listaVigente.ts`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `tests/soporte/fabricas.ts`
  (`crearListaDePrecios`, `crearCupon`), `reglas-de-aislamiento.test.ts` (las dos, sin datos de cliente)
- Test: `apps/cms/tests/integracion/cobros/listas-y-cupones.test.ts`

**Interfaces:**
- Produces: `listaVigente(req, ahora): Promise<ListaDePrecios>` (la última con `vigenteDesde` ≤ hoy de Argentina; sin lista,
  lanza `Error("No hay lista de precios vigente.")`); `proximaLista(req, ahora): Promise<ListaDePrecios | null>`;
  `aListaParaCotizar(lista): ListaParaCotizar`; `buscarCupon(req, codigo): Promise<CuponParaCotizar | null>` (en mayúsculas,
  `usos` contado con las suscripciones que lo tienen y tienen `inicioDelServicio`).
- Acceso: `listas-de-precios` lee `parametros.ver` y crea `precios.editar`; `update` y `delete` rechazan una lista vigente
  **o ya avisada** (`primerAvisoEn` escrito, D51), con su mensaje (hook, también con `overrideAccess`). `primerAvisoEn` lo
  escribe solo `cobros:avanzar` (acceso de campo cerrado). `cupones`: lee `cobros.administrar`, escribe `cupones.editar`; `delete` nunca (se
  apaga).

- [x] **Step 1: Tests, en rojo:** `la migración carga la lista inicial con los precios del modelo`; `vale la última lista
  que ya empezó` (tres listas, una futura); `una lista vigente no se edita ni se borra, tampoco con overrideAccess`; `una
  lista nueva necesita los días de aviso` (con el parámetro en 30, la tarea 5 lo crea: hasta entonces el test usa la
  constante inicial); `una lista con primerAvisoEn no se edita ni se borra, tampoco con overrideAccess` (D51); `el código del
  cupón se guarda en mayúsculas y es único`; `un código de 5 caracteres no se guarda` (D54); `un cupón del 95 % no se guarda`; `un cupón
  de monto 29900 no se guarda`; `un cupón no se borra`; `una persona de cliente no lee cupones ni listas por la API`;
  `buscarCupon cuenta los usos con las suscripciones que pagaron` (se completa en la tarea 6; hasta entonces cuenta cero);
  `revertir la migración con una lista creada por una persona o un cupón se niega sin cambiar nada` y `sin ellos, revierte`
  (D52).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración sobre `axs_verif_listas`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** permitir editar una vigente; permitir editar una avisada; guardar el código sin pasarlo a
  mayúsculas; aceptar 4 caracteres; que el acceso de lectura de cupones sea `parametros.ver`; el `down()` sin la negativa.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): listas de precios con fecha y cupones`

---

### Task 5: Parámetros de cobros y su registro de cambios

**Estado:** hecha y revisada (commits `fe9532a..7e59370`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (grupo `cobros` de la sección 17 del diseño, con su validador por campo y
  `diasDeCobros(req)`, `textosDeCobros(req)`, `datosDeTransferencia(req)`)
- Create: `apps/cms/src/collections/cobros/CambiosDeParametros.ts`, `apps/cms/src/collections/cobros/registrarParametros.ts`
  (el `afterChange` del global y el de `listas-de-precios`, con `db.create` como `registroDeCambios.ts`)
- Create: `apps/cms/src/cobros/textos.ts` (los valores iniciales de los correos, la franja y la página neutra, sin em-dash)
- Create: migración `<fecha>_parametros_de_cobros` (las columnas del grupo y la tabla del registro)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `reglas-de-aislamiento.test.ts`
- Test: `apps/cms/tests/integracion/cobros/parametros.test.ts`

**Interfaces:**
- Produces: `diasDeCobros(req): Promise<DiasDeCobro & { diasDeAvisoAntesDeBorrar; diasDeAvisoDeAumento;
  diasDeAvisoDeRenovacion; horasDeUnLinkDePago }>`; `textosDeCobros(req): Promise<TextosDeCobros>`;
  `datosDeTransferencia(req): Promise<string | null>` (vacío da `null`).
- Produces: `MARCAS_DE_CORREO = ["cliente", "sitio", "monto", "fecha", "enlace"]` y `completarMarcas(texto, valores):
  string` en `cobros/textos.ts`.

- [x] **Step 1: Tests, en rojo:** `cada parámetro de cobros nace con su valor inicial` (tabla de la sección 17); `cada uno
  rechaza un valor fuera de su rango con su mensaje en castellano`; `diasDeArrepentimiento no baja de 10`; `un correo con
  {telefono} no se guarda` (mensaje de la tabla); `ningún texto inicial tiene em-dash`; `cambiar diasDeGracia deja una
  entrada con antes, después y autor`; `crear una lista de precios deja una entrada por monto`; `una entrada no se edita ni
  se borra, tampoco por el sistema`; `si la entrada no se puede escribir, el cambio se deshace`; `quien no tiene
  parametros.ver no lee el registro`; `revertir la migración con entradas en el registro se niega sin cambiar nada` (D52).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración sobre `axs_verif_parametros_cobros`.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** escribir la entrada con `payload.create` anidado (el test de lote lo nota); quitar el
  rechazo del borrado; aceptar marcas desconocidas.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): parámetros de cobros con registro de cambios`

---

### Task 6: Suscripciones, cobros, avisos de pago, revisiones y avisos enviados

**Estado:** hecha y revisada (commits `7e59370..851e78a`, 2026-12-28).

**Juicio:** integración, de riesgo alto (aislamiento y libros).

**Files:**
- Create: `apps/cms/src/collections/cobros/Suscripciones.ts` (con `debitos`, `terminadaEn`, `motivoDeCortesia`), `Cobros.ts`
  (con `idDelCobroDelDebito`, `idDelDebito`, `diasAdelantados`), `AvisosDePago.ts`, `RevisionesDeCobros.ts`, `AvisosEnviados.ts`,
  `SucesosPendientes.ts`
- Modify: `apps/cms/src/collections/Clientas.ts` (`anonimizadaEn`, que escribe solo el sistema; el `beforeDelete` que rechaza
  borrar una clienta con cobros, con su mensaje: D42)
- Modify: `apps/cms/payload.config.ts`
- Create: migración `<fecha>_suscripciones_y_cobros` (tablas, enumerados propios, el índice único parcial de una suscripción
  viva por cliente, los únicos de `referencia`, `idDelCobroDelDebito`, `idDelPago`, `idDeLaPeticion`, `debitos.id` y la clave
  de `avisos-enviados`; un índice único parcial que deja un solo débito `vigente` por suscripción; la columna
  `clientas.anonimizada_en`; su `down()` se niega si alguna de sus tablas tiene filas, D52)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `tests/soporte/fabricas.ts`
  (`crearSuscripcion(clienta, datos?)`, `crearCobro(clienta, datos?)`), `reglas-de-aislamiento.test.ts` (las tres con cliente
  en `CON_DATOS_DE_CLIENTA`), el arnés de `permisos-por-clave.test.ts` (los `CasoDePermiso` de `cobros.ver` y
  `cobros.administrar`)
- Test: `apps/cms/tests/integracion/cobros/colecciones.test.ts`

**Interfaces:**
- Acceso de `suscripciones` y `cobros`: `read: regla("cobros.ver", { campoClienta: "clienta" })` (`cobros.administrar` ve todas
  por su alcance; `cobros.administrar` requiere `cobros.ver`); `create`, `update`, `delete`: `false` para toda persona (escriben los
  servicios con `peticionDelSistema` y `overrideAccess`); los campos `estado`, `pagadoHasta`, `monto`, `montoSinCupon`,
  `debitos`, `terminadaEn`, `aprobadoEn`, `diasAdelantados`, `historial` con acceso de campo `() => false` en `create` y
  `update`. `sucesos-pendientes`: lee `cobros.administrar`, nadie escribe ni borra. `historial` solo crece (hook que compara con lo guardado).
- `cobros`: `beforeDelete` lanza `Los cobros no se borran.` siempre; `avisos-de-pago`, igual con su mensaje, y solo lo lee
  `cobros.administrar`; `revisiones-de-cobros`: lee `cobros.administrar`, `update` solo de `resueltaEn`, `resueltaPor` y `nota`.
- Produces, en `fabricas.ts`: las dos fábricas, que escriben como sistema.

- [x] **Step 1: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - Foco 4 entero, por REST y por API local con `overrideAccess: false`.
  - `nadie sin sesión lee suscripciones, cobros ni avisos` (403).
  - `ni el Dueño de Axs crea ni edita una suscripción por REST` y `ni escribe el estado de un cobro`.
  - `una clienta no tiene dos suscripciones vivas` (la base lo rechaza aunque se salte el hook) y `sí una dada de baja y una
    nueva`.
  - `un cobro no se borra, tampoco con overrideAccess ni por el sistema`; `un aviso de pago no se borra`.
  - `idDelPago se repite y se rechaza`; `idDelCobroDelDebito se repite y se rechaza`; `idDeLaPeticion se repite y no
    inserta`; `una suscripción no tiene dos débitos vigentes` (la base lo rechaza).
  - `una persona de Axs con solo cobros.administrar lee todas las suscripciones` y `una con cobros.ver y alcance todas, sin
    administrar, también las lee pero no crea ni da cortesía` (D59).
  - `una cortesía sin motivoDeCortesia no se guarda`.
  - `una clienta con cobros no se borra desde clientas, tampoco por el sistema` y `una sin cobros sí` (D42).
  - `revertir la migración con una suscripción o un cobro se niega sin cambiar nada` (D52).
  - `el historial de un cobro solo crece` (quitar una entrada se rechaza).
  - `las tres colecciones con cliente filtran por el espacio y no tienen edición ni borrado en masa`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración sobre `axs_verif_suscripciones`: aplicar, revertir, aplicar; nombres de hasta 63.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** quitar `campoClienta` de cada regla (una por vez); abrir `update` a `cobros.administrar`;
  quitar el índice parcial de suscripciones y el de débitos vigentes; dejar borrar un cobro con `overrideAccess`; dejar que el
  historial se reescriba; quitar el rechazo del borrado de clientas con cobros; el `down()` sin la negativa.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): suscripciones, cobros y libros de avisos`

---

### Task 7: Cortesía para las clientas que existen y `servicioDisponible`

**Estado:** hecha y revisada (commits `851e78a..e2da145`, 2026-12-28).

**Juicio:** integración, de riesgo alto (datos existentes y lo que ve el público).

**Files:**
- Create: `apps/cms/src/cobros/servicios/servicioDisponible.ts`, `apps/cms/src/cobros/servicios/cortesia.ts`
- Create: migración de datos `<fecha>_cortesia_de_las_clientas` (una suscripción `cortesia`, `activa`, con `motivoDeCortesia`
  «Clienta anterior a los cobros», para cada clienta sin suscripción viva; al terminar cuenta las clientas sin suscripción y
  lanza si queda alguna; su `down()` quita solo las suscripciones con ese `motivoDeCortesia`, y se niega sin cambiar nada si
  alguna tiene cobros, D52)
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (el aviso de D57 al publicar el sitio de un cliente sin suscripción
  viva: va con los avisos de la vista al costado y en la respuesta del guardado, no impide publicar)
- Modify: `apps/cms/src/seed/` (la carga inicial y `cargarSitiosDeMuestra` crean la cortesía de cada clienta que crean),
  `apps/cms/src/migrations/index.ts`
- Test: `apps/cms/tests/integracion/cobros/cortesia.test.ts`, `servicio-disponible.test.ts`

**Interfaces:**
- Produces: `servicioDisponible(payload: Payload, clientaId: number, ahora?: Date): Promise<boolean>` (lee la suscripción viva
  como sistema y usa `calcularEstado` con el reloj, no el `estado` guardado: así un día que pasó cuenta aunque
  `cobros:avanzar` no haya corrido); `darCortesia(req, clientaId, motivo): Promise<Suscripcion>` (exige
  `cobros.administrar` o el actor de sistema; motivo de 5 a 200 caracteres).

- [x] **Step 1: Tests, en rojo:** `la migración le da cortesía a cada clienta y a ninguna dos veces` (con tres clientas, una ya
  con suscripción); `subir, bajar y volver a subir deja lo mismo`; `bajarla no borra una cortesía con cobros`; `la carga
  inicial deja a Sabrina y a cada sitio de muestra con cortesía`; `servicioDisponible es verdadero en activa y en gracia y
  falso en pendiente, pausada, vencida, dada de baja y sin suscripción`; `servicioDisponible usa el reloj aunque el estado
  guardado diga activa` (pagada hasta hace 30 días: falso); `una persona de cliente no da cortesía` (403); `revertir con una cortesía que ya tiene un cobro se niega sin cambiar nada` (D52);
  `publicar el sitio de un cliente sin suscripción lo publica y avisa con su mensaje` y `con suscripción, no avisa` (D57).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Sobre una copia de la base de desarrollo restaurada en `axs_verif_cortesia`: aplicar, revertir,
  aplicar, y contar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** que la migración se saltee una clienta (el conteo final la detiene); que
  `servicioDisponible` lea el estado guardado; que la carga inicial no cree la cortesía (el test de carga lo nota).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): cortesía para las clientas de hoy y servicio disponible`

---

### Task 8: El sitio no disponible

**Estado:** hecha y revisada (commits `e2da145..7e7ddb5`, 2026-12-28).

**Juicio:** integración, de riesgo alto (contenido público). Toca el CMS, `cms-client`, `secciones` y los tres sitios.

**Files:**
- Modify: `apps/cms/src/secciones/contrato/contenidoPublicado.ts` (estado nuevo `{ estado: "noDisponible"; mensaje }` cuando
  `servicioDisponible` da falso), `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts` (**200** con
  `{ estado: "noDisponible", mensaje }` y la misma caché que lo publicado; la vista previa con token no cambia: D61)
- Modify: `packages/cms-client/src/cliente.ts` y `contrato.ts` (`RespuestaDeContenidoSchema` = unión del contrato y
  `{ estado: "noDisponible", mensaje }`; `SitioNoDisponible extends ErrorCms` con `mensaje`; `obtenerSitio` la lanza ante ese
  cuerpo; misma firma), su exportación
- Create: `packages/secciones/src/basicos/SitioNoDisponible.tsx` (el mensaje en un `<main>` centrado, fondo y texto de la
  paleta neutra del paquete, sin cabecera ni pie, sin ningún texto propio), su exportación por `./basicos`
- Modify: la página de cada sitio (`sites/genericos/app/...`, `sites/influencers/sabrina/app/page.tsx`,
  `sites/perfumerias/decants/app/(sitio)/page.tsx`) y su `generateMetadata`: atrapan `SitioNoDisponible`, dibujan el componente
  y ponen `robots: { index: false }`; responden 200 (una página del App Router no fija su estado, D61); `unstable_rethrow`
  para no tragar `notFound`
- Test: `apps/cms/tests/integracion/cobros/sitio-no-disponible.test.ts`, `packages/cms-client/tests/cliente.test.ts`,
  `packages/secciones/tests/sitioNoDisponible.test.tsx`, un test por sitio

**Interfaces:**
- Produces: `class SitioNoDisponible extends ErrorCms { readonly mensaje: string }`.

- [x] **Step 1: Tests, en rojo** (Foco 6 entero):
  - `un sitio pausado responde 200 con { estado: "noDisponible", mensaje } y ningún campo del contenido` (se compara la
    respuesta entera).
  - `un sitio pagado nunca responde noDisponible` (activa y en gracia) y `uno de cortesía tampoco`.
  - `la vista previa con token sirve el borrador de un sitio pausado`.
  - `cambiar el parámetro cambia el texto de la página neutra`.
  - `obtenerSitio lanza SitioNoDisponible con el mensaje ante ese cuerpo, y ErrorCms ante un 503`.
  - `SitioNoDisponible no escribe ningún texto propio` (el test de textos del paquete lo cubre) y `no nombra ninguna fuente`.
  - En cada sitio: `con el CMS respondiendo noDisponible, la página muestra el mensaje, no la cabecera del sitio, y lleva
    noindex`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** devolver el contenido a un sitio pausado; que la respuesta noDisponible lleve `ajustes`;
  que la vista previa también responda noDisponible; quitar el `noindex`.
- [x] **Step 6: Prueba con el build** (Foco 6): CMS en 3101 con una base `axs_verif_no_disponible` y la aplicación genérica con
  `pnpm --filter @axs/genericos build && CMS_URL=http://localhost:3101 pnpm --filter @axs/genericos start -p 3102`. Con el
  sitio de muestra en el aire, pedir la página; pausar su suscripción (con `cobros:avanzar -- --ahora <fecha>` o la
  fábrica); pedir la página cada 15 segundos durante 2 minutos. Se anota: en qué pedido aparece la página neutra (tiene que
  ser dentro de los 60 segundos de la caché más uno) y que ningún pedido posterior muestra el contenido. Volver a pagar y
  ver que vuelve. Si la caché no se reemplaza, la tarea se detiene y se informa.
- [x] **Step 7: Comparación de Sabrina** (procedimiento del proyecto 4): con su clienta en cortesía, «Pasa» a 1440 y a 390.
- [x] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): página neutra para un sitio sin servicio`

---

## Fase 2: el proveedor y los avisos

### Task 9: Puertos, adaptador falso, elección del proveedor y sucesos

**Estado:** hecha y revisada (commits `fe0c752..b7beb0a`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/cobros/puertos.ts` (sección 4 del diseño), `adaptadores/falso.ts`, `proveedor.ts`, `eventos.ts`
- Create: `apps/cms/tests/soporte/cobros.ts` (`proveedorFalso()`, `correoEnMemoria()`, `relojFijo(iso)`, `dependenciasDePrueba()`)
- Modify: `apps/cms/vitest.config.ts` o la preparación global (fija `PROVEEDOR_DE_PAGOS=falso` y un `MP_SECRETO_DE_AVISOS` de
  prueba)
- Test: `apps/cms/tests/unitarios/cobros/falso.test.ts`, `proveedor.test.ts`, `eventos.test.ts`

**Interfaces:**
- Produces: los tipos del puerto (`PedidoDeDebito`, `DebitoCreado { id; urlDePago }`, `EstadoDelDebito { id; estado;
  referencia; monto }`, `CobroDelDebito { id; idDelDebito: string; idDelPago: string | null; estado; fecha: Date }`,
  `PedidoDeCobroUnico { referencia; titulo; monto; cuotasMaximas; vigenteDesde; venceEl; urlDeRetorno; correoDelPagador }`, `LinkDePago { id; urlDePago }`, `PagoDelProveedor { id;
  estado: string; referencia: string | null; idDelDebito: string | null; monto: Pesos; fecha: Date }`, `AvisoCrudo { consulta:
  URLSearchParams; cabeceras: Headers; cuerpo: string }`, `AvisoVerificado { topico; idDelRecurso; idDeLaPeticion; cuerpo }`).
- Produces: `class ProveedorFalso implements ProveedorDePagos` con `simularPago(referencia, estado, opciones?: { monto?; fecha? })
  : PagoDelProveedor`, `avisoFirmadoDe(pago | debito, topico): AvisoCrudo` (firma como Mercado Pago con el secreto de
  prueba), `fallarLaProximaLlamada(metodo)`, `llamadas` (registro para los tests).
- Produces: `dependenciasDeCobros(payload): DependenciasDeCobros` (DP9) y `elegirProveedor(entorno): ProveedorDePagos`.
- Produces: `alSuceder(oyente)`; `anotarSuceso(req, suceso)` (escribe la fila en `sucesos-pendientes` dentro de la transacción
  de `req`, D53); `entregarSucesos(payload, deps): Promise<number>` (corre los oyentes de cada fila sin `entregadoEn`, la marca
  entregada si todos terminaron; un oyente que lanza deja la fila con `intentos + 1` y el error, y los demás corren). La
  colección nace en la tarea 6.
- `ProveedorFalso` además `autorizarDebito(id)`, `cobrarDebito(id, estado, opciones?)` (crea un cobro del débito con su
  pago), `reintentarCobro(idDelCobro, estado)` (otro pago del mismo cobro), `fallarCancelacion(veces)` y `demorar(metodo, ms)`
  (para los tests de concurrencia y de transacciones abiertas).

- [x] **Step 1: Tests, en rojo:** `sin PROVEEDOR_DE_PAGOS se elige el falso`; `con mercadoPago y sin los dos secretos se
  elige el falso`; `en producción con el falso el CMS no arranca` (`elegirProveedor` lanza);
  `la corrida de tests nunca ve PROVEEDOR_DE_PAGOS=mercadoPago`; `el falso firma sus avisos como Mercado Pago` (la verifica la
  función de la tarea 11: hasta entonces el test queda `todo` y se enciende en la 11); `un oyente que falla no impide los
  otros`; `un suceso no queda si la transacción se deshizo`; `un suceso anotado y no entregado (el proceso «muere»: la
  entrega no se llama) se entrega en la corrida siguiente de entregarSucesos`; `un suceso entregado no se entrega otra vez`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** elegir Mercado Pago solo con el token; entregar el suceso antes de confirmar; anotarlo fuera
  de la transacción.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): puerto del proveedor de pagos y adaptador falso`

---

### Task 10: El adaptador de Mercado Pago

**Estado:** hecha y revisada (commits `b7beb0a..bca8ddb`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero y secretos).

**Files:**
- Create: `apps/cms/src/cobros/adaptadores/mercadoPago/cliente.ts`, `esquemas.ts`, `index.ts`
- Test: `apps/cms/tests/unitarios/cobros/mercadoPago.test.ts`, con sus ejemplos en
  `apps/cms/tests/unitarios/cobros/ejemplos/mercadoPago/*.json` (armados de las páginas de la sección 2 del diseño, sin datos
  reales)

**Interfaces:**
- Produces: `class ProveedorMercadoPago implements ProveedorDePagos`, construido con `{ token: string; secretoDeAvisos: string;
  fetch: typeof fetch; urlBase?: string }` (`https://api.mercadopago.com` por omisión). Cada método: la llamada de la sección 4
  del diseño, `Authorization: Bearer <token>`, `X-Idempotency-Key` en los `POST`, `AbortSignal.timeout(10_000)`, la respuesta
  validada con Zod (solo los campos que usamos, con `z.object`, que descarta lo demás).
- `crearSuscripcion` manda `status: "pending"`, `auto_recurring.frequency` 1 o 12, `frequency_type: "months"`,
  `currency_id: "ARS"`, `external_reference`, `payer_email`, `back_url` y, si viene, `start_date`.
- `crearCobroUnico` manda `items` (uno, `quantity: 1`, `unit_price: monto`, `currency_id: "ARS"`), `payment_methods:
  { installments, excluded_payment_types: [{ id: "ticket" }, { id: "atm" }] }`, `external_reference`, `back_urls`, `expires:
  true` con `expiration_date_from` y `expiration_date_to`. **No manda `notification_url`** (D46) **ni `date_of_expiration`**
  (D56).
- `cancelarSuscripcion` devuelve el estado que quedó (`cancelled` o no); `consultarCobroDelDebito` lee
  `GET /authorized_payments/{id}`.
- Errores: un 4xx o 5xx o un tiempo agotado lanza `ErrorDelProveedor(operacion, estadoHttp)` con el mensaje `Mercado Pago no
  respondió. Probá de nuevo en unos minutos.`; el detalle (sin el token ni el cuerpo con datos del pagador) va al log con
  `sinSecretos()`.

- [x] **Step 1: Tests, en rojo:** por cada método, `arma la llamada como dice la documentación` (URL, método, cabeceras, cuerpo
  exactos) y `lee la respuesta de ejemplo`; `un POST lleva X-Idempotency-Key y un GET no`; `una respuesta con un campo que falta
  falla con ErrorDelProveedor`; `un 500 y un tiempo agotado dan ErrorDelProveedor con el mensaje de la tabla`; `ningún mensaje
  de error ni línea del log contiene el token` (se busca el token en todo lo capturado); `el fetch de los tests lanza ante una
  URL que no está en su tabla` (salvaguarda: ningún test sale a la red); `una preferencia no lleva notification_url ni
  date_of_expiration y excluye ticket y atm` (D46, D56).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** quitar `X-Idempotency-Key`; registrar las cabeceras sin `sinSecretos()`; aceptar un
  `transaction_amount` que no es número; volver a mandar `notification_url`; usar `date_of_expiration` como vigencia.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): adaptador de Mercado Pago sin SDK`

---

### Task 11: La firma y la ruta de avisos

**Estado:** hecha y revisada (commits `bca8ddb..b84dfcb`, 2026-12-28).

**Juicio:** integración, de riesgo alto (seguridad).

**Files:**
- Create: `apps/cms/src/cobros/adaptadores/mercadoPago/firma.ts`, `apps/cms/src/app/api/cobros/avisos/mercado-pago/route.ts`,
  `apps/cms/src/cobros/servicios/guardarAviso.ts`
- Modify: `apps/cms/src/lib/rateLimit.ts` (tope y ventana por llamada, opcionales, 60 en 60 segundos por omisión: DP11)
- Create: `apps/cms/src/cobros/servicios/direccion.ts` (`direccionDeConfianza`, D54)
- Test: `apps/cms/tests/unitarios/cobros/firma.test.ts`, `apps/cms/tests/integracion/cobros/ruta-de-avisos.test.ts`

**Interfaces:**
- Produces: `verificarFirma(aviso: AvisoCrudo, secreto: string, ahora: Date): AvisoVerificado | null` (manifiesto
  `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`, quitando la parte que falte, D60; HMAC-SHA256,
  `timingSafeEqual`; el `ts` no rechaza, DP10 y D45; devuelve además `diferenciaDeTs: number | null` para el log). La usan
  `ProveedorMercadoPago.verificarAviso` y `ProveedorFalso.verificarAviso`.
- Produces: `direccionDeConfianza(cabeceras: Headers, entorno: { PROXIES_DE_CONFIANZA?: string }): string`.
- Produces: `guardarAviso(payload, aviso: AvisoVerificado): Promise<{ id: number; nuevo: boolean }>` (inserta con su
  transacción; repetido, `nuevo: false`; sin `x-request-id`, la clave de respaldo de D60).
- La ruta: cuerpo hasta 16 KB (413), verificación, guardado, 200; el límite cuenta solo los 401 por dirección de confianza
  (30 por minuto; primero se verifica, y pasado el límite una firma que no vale recibe 429; un aviso bien firmado nunca recibe 429: D54, nota a D75); `after(() =>
  procesarAvisosPendientes(...))` (la función llega en la tarea 12: hasta entonces la ruta solo guarda).

- [x] **Step 1: Tests, en rojo:**
  - `el vector de la ayuda 51017 verifica` (armado con `openssl dgst -sha256 -hmac` y pegado en el test).
  - Foco 1 entero contra la ruta, con el adaptador falso: cuatro casos de 401 sin ninguna fila nueva, el `ts` viejo que pasa
    y se anota, y el aviso sin `x-request-id` que pasa con la clave de respaldo.
  - `el ts se lee en segundos y en milisegundos` (1704908010 y 1704908010000 dan la misma fecha).
  - `cien avisos válidos seguidos desde la misma dirección responden 200` (el límite no los toca) y `31 firmas inválidas en un
    minuto dan 429 a la 31` (D54).
  - `direccionDeConfianza con PROXIES_DE_CONFIANZA=1 toma el último valor de x-forwarded-for` y `sin la variable, la misma
    clave para todos` (un primer valor inventado no cambia la clave).
  - `un aviso válido responde 200 y deja una fila recibida`; `el mismo aviso dos veces deja una fila`.
  - `si la base no puede guardar, responde 500` (base cerrada en el test).
  - `un cuerpo de más de 16 KB responde 413 sin verificar`.
  - `la respuesta no dice por qué se rechazó` (los 401 tienen el mismo cuerpo).
  - La verificación de la firma del falso ya se prueba en la tarea 9 (M5): no hay ningún test `todo` que encender.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** comparar con `===`; no pasar `data.id` a minúsculas; rechazar por el `ts`; rechazar un
  aviso sin `x-request-id`; contar los avisos válidos en el límite; tomar el primer valor de `x-forwarded-for`; contestar 200
  antes de guardar; guardar los avisos con firma inválida.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): ruta de avisos de Mercado Pago con firma`

---

### Task 12: Procesar un aviso

**Estado:** hecha y revisada (commits `b84dfcb..bdb81c7`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero, concurrencia).

**Files:**
- Create: `apps/cms/src/cobros/servicios/candado.ts` (DP6), `procesarAviso.ts`, `aplicarPagoGuardado.ts`
- Modify: `apps/cms/src/app/api/cobros/avisos/mercado-pago/route.ts` (el `after`)
- Test: `apps/cms/tests/integracion/cobros/procesar-aviso.test.ts`

**Interfaces:**
- Consumes: `aplicarPago`, `calcularEstado` (tarea 2), `ProveedorDePagos` (9), `avisarSuceso` (9).
- Produces: `procesarAviso(payload, id: number, deps): Promise<"procesado" | "ignorado" | "fallido">` (sección 9 del diseño,
  en este orden: consultar sin transacción, identificar, `conCandado` sobre la referencia, releer, aplicar, marcar, entregar
  sucesos; D49); `procesarAvisosPendientes(payload, deps, opciones?: { antiguedadMinimaMs?: number; maximo?: number }):
  Promise<number>`; `aplicarPagoDelProveedor(payload, hecho: { cobroDelDebito?: CobroDelDebito; pago?: PagoDelProveedor;
  debito?: EstadoDelDebito }, fuente: "aviso" | "conciliacion", deps): Promise<void>` (recibe lo ya consultado; toma el
  candado, busca el cobro por `idDelCobroDelDebito` o por referencia, decide `origen` con el débito vigente de `debitos`,
  aplica, recalcula, abre revisiones y anota sucesos; la usa también la conciliación); `abrirRevision(req, tipo, datos)` (sin
  repetir una abierta igual).

- [x] **Step 1: Tests, en rojo** (Focos 2 y 3):
  - `un aviso de pago aprobado crea el cobro, extiende un período y activa la suscripción`, `avisa suscripcionActivada con
    primeraVez`.
  - `el mismo pago por payment y por subscription_authorized_payment a la vez deja un cobro y extiende una vez` (dos
    `procesarAviso` con `Promise.all`).
  - `un refunded procesado antes que su approved deja el estado del proveedor y no extiende de más`.
  - `si consultar el pago falla, el aviso queda fallido con un intento y nada cambió`; `al quinto intento abre avisoQueFalla`.
  - `un aviso de una referencia que no es nuestra queda ignorado`.
  - `el procesamiento usa el estado que da el proveedor, no el cuerpo del aviso` (cuerpo que dice approved, proveedor que dice
    rejected: rechazado).
  - `un débito que Mercado Pago canceló abre una revisión y le avisa a la clienta` (el correo llega en la tarea 17: hasta
    entonces se comprueba la revisión).
  - `un pago con otro monto se aplica y abre montoDistinto`.
  - `la consulta a Mercado Pago no corre dentro de una transacción` (el falso demora la respuesta 200 ms y el test comprueba
    que no hay transacción abierta ni candado tomado mientras tanto) (D49).
  - `un cobro del débito rechazado y después aprobado en un reintento es una sola fila aprobada con el último idDelPago` y
    `el panel lo muestra como un renglón` (D48).
  - `un cobro de un débito no vigente no extiende y abre cobroDuplicado` (Foco 7) (D47).
  - `un cobro aprobado después del arrepentimiento o de la baja no extiende, no reactiva y abre reembolsoPedido` (Foco 8)
    (D40, D43).
  - `autorizado el débito nuevo de un cambio de medio de pago, pasa a vigente y el viejo a cancelando con su cancelación
    pedida` (D47).
  - `activar una suscripción anota suscripcionActivada en sucesos-pendientes dentro de la transacción` (D53).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** sacar el candado (el test en paralelo extiende dos veces); consultar dentro de la
  transacción; usar el cuerpo del aviso; escribir `aprobadoEn` en cada aprobado; identificar el cobro por `idDelPago`; dejar
  extender a un débito no vigente o a una suscripción terminada; marcar `procesado` fuera de la transacción.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): procesamiento idempotente de los avisos`

---

## Fase 3: los flujos

### Task 13: Precios públicos y cotizar (lo que consumen los proyectos 7 y 6)

**Estado:** hecha y revisada (commits `bdb81c7..f239d5c`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/app/api/cobros/precios/route.ts`, `apps/cms/src/app/api/cobros/cotizar/route.ts`,
  `apps/cms/src/cobros/servicios/preciosPublicos.ts`
- Modify: `packages/cms-client/src/cobros.ts` (`PreciosPublicosSchema`, `CotizacionSchema`, `obtenerPrecios`, `cotizar`, de la
  sección 19 del diseño)
- Test: `apps/cms/tests/integracion/cobros/precios-y-cotizar.test.ts`, `packages/cms-client/tests/cobros.test.ts`

**Interfaces:**
- Produces: `preciosPublicos(req, ahora): Promise<PreciosPublicos>`; las dos rutas; en `cms-client`, `obtenerPrecios(opciones?)`
  con `next: { revalidate: 300 }` y `cotizar(pedido, opciones?)`.

- [x] **Step 1: Tests, en rojo:** `los precios públicos son los de la lista vigente y avisan la próxima`; `no traen nada que no
  esté en el esquema` (respuesta entera comparada); `cotizar sin cupón da el precio de lista`; `con un cupón válido da el
  descuento y los períodos`; `con un cupón vencido, agotado, apagado o de otro plan da el mismo mensaje`; `un pedido con un
  monto lo ignora` (el cuerpo con `total: 1` da el precio de lista); `pasado el límite de 20 por minuto responde 429 con
  Retry-After`; `cambiar el primer valor de x-forwarded-for en cada pedido no esquiva el límite` (D54); `pasados 200 cupones
  fallidos en una hora, cotizar con cupón responde 429 para todos` (D54); `cms-client valida las dos respuestas con Zod`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** distinguir en el mensaje un cupón vencido de uno inexistente; leer un `total` del cuerpo;
  usar la clave de `rateLimit` de hoy en lugar de `direccionDeConfianza`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): precios públicos y cotización`

---

### Task 14: Iniciar una suscripción y el estado de un pago (lo que consume el proyecto 6)

**Estado:** hecha y revisada (commits `f239d5c..489bf0b`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/servicios/iniciarSuscripcion.ts`, `apps/cms/src/app/api/cobros/estado/[referencia]/route.ts`
- Modify: `packages/cms-client/src/cobros.ts` (`EstadoDelPagoSchema`, `consultarEstadoDelPago`)
- Test: `apps/cms/tests/integracion/cobros/iniciar-suscripcion.test.ts`, `estado-del-pago.test.ts`

**Interfaces:**
- Produces: `iniciarSuscripcion(req, pedido: PedidoDeSuscripcion, deps?): Promise<SuscripcionIniciada>` con los tipos de la
  sección 19 del diseño; `pedirDebito(payload, suscripcionId, deps, opciones?: { inicio?: Date; vigenteAlAutorizar?: boolean })`
  (agrega el débito `pedido` a `debitos` y lo confirma, después llama al proveedor con la clave DP5 y completa el débito; un
  corte lo deja `pedido` y llamarla de nuevo reusa el intento; la usan esta tarea, la 15 al publicar, la 20 al cambiar el
  medio de pago y la 21 al deshacer la baja); `cancelarDebitoAnterior(payload, suscripcionId, idDelDebito, deps)` (lo pasa a
  `cancelando` y pide la cancelación; si falla, queda para la conciliación; D47); `urlDeRetornoPermitida(url, entorno):
  boolean` (`URLS_DE_RETORNO_PERMITIDAS`, D60).
- Produces (B2, pedido del proyecto 6): la variante de transferencia de `SuscripcionIniciada` lleva `cobroId` (el cobro
  `pendiente` del primer período), para que el alta pueda informar la transferencia.
- Produces (B3, pedido del proyecto 6): `descartarSuscripcionPendiente(req, suscripcionId, deps): Promise<void>` (opera
  `cobros.administrar` o el actor de sistema; solo una suscripción `pendiente` sin ningún cobro aprobado; pasa cada débito no
  cancelado a `cancelando` con `cancelarDebitoAnterior` y deja que la conciliación repita lo que no entre; anula el cobro de
  transferencia pendiente; escribe `terminadaEn`, `motivoDeBaja: "descartada"` y pasa a `dadaDeBaja`, así el índice parcial
  deja crear otra; un pago que llegue después abre `reembolsoPedido`, D43; D62).
- Produces: `GET /api/cobros/estado/<referencia>` con `{ estado }` solamente.

- [x] **Step 1: Tests, en rojo:**
  - `una persona con cobros.administrar inicia una suscripción automática y recibe el link del débito`.
  - `el actor de sistema también; una persona de cliente, la Titular incluida, no` (`PermisoDenegado`).
  - `el monto sale de la lista vigente y el cupón` (con un cupón del 15 %: 25415 en el débito del falso).
  - `pedirlo dos veces igual devuelve el mismo link sin crear otro débito`; `con otra periodicidad agrega un débito vigente
    con intento 2 y otra clave, y el anterior queda cancelando con su cancelación pedida` (D47).
  - `si la cancelación del débito anterior falla, el débito queda cancelando y la suscripción sigue con el nuevo` (D47).
  - `el plan a medida se rechaza con su mensaje`; `una segunda suscripción viva se rechaza`.
  - `por transferencia devuelve los datos de Axs y un cobro pendiente que vence a las 72 horas`; `sin datos de transferencia se
    rechaza con su mensaje`.
  - `si Mercado Pago no responde, la suscripción queda pendiente con su débito pedido y sin id` y `pedirla de nuevo manda la
    misma X-Idempotency-Key y completa ese débito` (Foco 11, D58).
  - `una urlDeRetorno fuera de URLS_DE_RETORNO_PERMITIDAS se rechaza con su mensaje y no crea nada`; `una http también` (D60).
  - `por transferencia devuelve el cobroId del primer período` (B2, D62).
  - `descartar una pendiente cancela su débito en Mercado Pago, anula su cobro de transferencia y deja crear otra para la misma
    clienta` (B3, D62); `si la cancelación falla, el débito queda cancelando y la conciliación la repite`; `una suscripción con
    un cobro aprobado no se descarta`; `la Titular no descarta` (`PermisoDenegado`); `un pago del débito descartado que llega
    después abre reembolsoPedido y no activa nada`.
  - `el estado de un pago dice esperandoPago, pagado, rechazado o vencido y nada más`; `una referencia que no existe da 404
    con el mismo cuerpo que el límite` y `pasa por el límite de peticiones`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Tres pasos, en transacciones separadas (D58): confirmar la suscripción `pendiente` con su débito
  `pedido` (referencia e intento); llamar al proveedor con la clave DP5 fuera de toda transacción; completar el débito con el
  `id` y el link. Si el proveedor falla, la fila queda y el error sube con el mensaje de la tabla; nunca se deshace la fila.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** aceptar `plan: "aMedida"`; no subir el intento al recrear; subir el intento después de un
  corte; llamar al proveedor dentro de la transacción que crea la fila; dejar dos débitos vigentes; aceptar cualquier
  `urlDeRetorno`; devolver el monto en el estado.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): iniciar una suscripción y consultar el estado del pago`

---

### Task 15: Cobros únicos: el diseño, los extras y la suscripción a medida al publicar

**Estado:** hecha y revisada (commits `489bf0b..7b308f9`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero y publicación).

**Files:**
- Create: `apps/cms/src/cobros/servicios/cobroUnico.ts`, `apps/cms/src/cobros/servicios/alPublicar.ts`
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (la regla del diseño pagado), el `afterChange` de `sitios` (al pasar a
  publicado por primera vez, `alPublicar`), `aplicarPagoGuardado.ts` (el efecto de `seccionAdicional`)
- Test: `apps/cms/tests/integracion/cobros/cobros-unicos.test.ts`, `a-medida-al-publicar.test.ts`

**Interfaces:**
- Produces: `crearCobroUnico(req, { clientaId; concepto: "diseno" | "mitadDelDiseno" | "extra"; extra?: ClaveDeExtra; monto?:
  Pesos; medio: "mercadoPago" | "transferencia" }, deps): Promise<{ cobroId; urlDePago?: string }>` (el monto sale de la lista
  salvo en los extras «desde», donde es obligatorio y no menor que el «desde»; `cuotasMaximas` = `aMedida.cuotasDelDiseno` en el
  diseño, 1 en los extras; la vigencia de la preferencia, `horasDeUnLinkDePago`; sin efectivo, D56; la fila se confirma antes
  de llamar al proveedor, D58); `cobrarElDisenoPorTransferencia(req, clientaId, deps)` (las dos mitades; la primera con el peso de
  más); `comprarSeccionAdicional(req, deps)` (la clienta, con `cobros.pagar`).
- Produces: `disenoPagado(req, clientaId): Promise<boolean>`; `alPublicar(req, sitio, deps)`.

- [x] **Step 1: Tests, en rojo:**
  - `el link del diseño ofrece hasta 3 cuotas` (en la llamada del falso) y `cambiar el parámetro de la lista lo cambia`.
  - `un extra «desde» con menos del mínimo se rechaza`; `un extra sin monto toma el de la lista`.
  - `las dos mitades de 300001 son 150001 y 150000`.
  - `al aprobarse una sección adicional, el cliente suma un lugar una sola vez` (el mismo pago dos veces).
  - `un sitio a medida sin el diseño pagado no se publica por primera vez, tampoco por el sistema`; `con el diseño pagado o las
    dos mitades, sí`; `una segunda publicación no mira el diseño`; `un sitio genérico no pide diseño`.
  - `la primera publicación de un sitio a medida pide el débito y fija el inicio`; `sin autorizarlo, a los 8 días el sitio está
    pausado`.
  - `la clienta sin cobros.pagar no compra una sección`.
  - `la preferencia del diseño y la de un extra excluyen ticket y atm, no llevan notification_url y vencen a las
    horasDeUnLinkDePago` (D46, D56).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** sumar el lugar en cada aviso aprobado; dejar publicar sin el diseño al actor de sistema;
  tomar el monto del extra del cuerpo sin compararlo con el «desde».
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): diseño en cuotas, extras y suscripción al publicar`

---

### Task 16: Transferencias

**Estado:** hecha y revisada (commits `7b308f9..daaafba`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/servicios/transferencias.ts`, rutas `apps/cms/src/app/api/cobros/panel/transferencias/...`
  (informar, confirmar, rechazar)
- Test: `apps/cms/tests/integracion/cobros/transferencias.test.ts`

**Interfaces:**
- Produces: `informarTransferencia(req, cobroId, datos: string)` (una persona con `cobros.pagar` sobre un cobro de su cliente,
  **o el actor de sistema** para el alta del proyecto 6, donde quien contrata todavía no tiene cuenta (B1, D62); el cobro
  `pendiente`; texto de 1 a 300); `confirmarTransferencia(req, cobroId)` (`cobros.confirmarTransferencias`; pasa a `aprobado` y extiende con el mismo
  `aplicarPago` y candado, con `informadaEn` como fecha del pago, D39; `fuente: "panel"`, `quien`); `rechazarTransferencia(req, cobroId, motivo)`;
  `crearCobroDeRenovacion(req, suscripcion, deps)` (la usa `cobros:avanzar`; no crea otro si ya hay uno para ese período).

- [x] **Step 1: Tests, en rojo:** `informar no extiende nada`; `confirmar extiende un período y activa`; `confirmar dos veces
  extiende una`; `confirmar un cobro rechazado se rechaza`; `una persona de cliente no confirma` y `cobros.administrar sin
  confirmarTransferencias tampoco`; `una clienta no informa una transferencia de otro cliente` (403 sin cambio); `la
  renovación no se crea dos veces para el mismo período`; `el historial del cobro dice quién confirmó`;
  `el actor de sistema informa la transferencia de un cobro pendiente` y `una persona sin cobros.pagar no` (B1, D62);
  `una transferencia informada el día 6 de la gracia y sin confirmar mantiene el sitio en el aire el día 12` (Foco 9, D39);
  `confirmada el día 12, el período corre desde el día 6` (desde el fin del período anterior, porque el 6 cae en la gracia);
  `informada el día 9 (después de la gracia) y confirmada el 12, el período corre desde el 9`; `rechazada el día 12, la
  suscripción pasa a pausada en ese momento`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Rutas con Zod y `exigir`.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** confirmar con `cobros.administrar`; buscar el cobro sin filtrar por el cliente de la
  persona; extender al informar; contar desde la confirmación; ignorar la transferencia en espera al calcular el estado.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): transferencias informadas y confirmadas`

---

### Task 17: Correos de cobros

**Estado:** hecha y revisada (commits `daaafba..04e551a`, 2026-12-28).

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/cobros/servicios/avisar.ts`, `apps/cms/src/cobros/adaptadores/correoDePayload.ts`
- Modify: los servicios de las tareas 12, 14, 15 y 16 (cada cambio de estado deja su correo)
- Test: `apps/cms/tests/integracion/cobros/correos.test.ts`

**Interfaces:**
- Produces: `avisar(req, { tipo: TipoDeCorreo; objeto: string; momento: string; para: string[]; valores }, deps):
  Promise<"enviado" | "yaEnviado" | "falloElEnvio">` (inserta en `avisos-enviados` y después envía; la plantilla sale de
  `textosDeCobros`); `destinatariosDeLaClienta(req, clientaId)` (las personas con `cobros.ver` de ese cliente, por
  `puede`, nunca por perfil); `class CorreoDePayload implements Correo`.

- [x] **Step 1: Tests, en rojo:** `un cobro fallido manda cobroFallido con el monto y el fin de la gracia`; `el mismo suceso dos
  veces manda un correo`; `la Editora no recibe correos de cobros`; `los correos de Axs van a correoDeAvisosDeAxs y sin él no
  se mandan`; `si el envío falla, el cobro no se deshace y no se reintenta`; `cambiar el asunto en los parámetros cambia el
  correo`; `ningún correo lleva datos de la tarjeta ni el motivo técnico del rechazo`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** enviar antes de insertar la fila; elegir destinatarios por el perfil Titular.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): correos de cobros sin repetir`

---

### Task 18: `cobros:avanzar`: la secuencia de impago, renovaciones, aumentos y reportes

**Estado:** hecha y revisada (commits `04e551a..85e7428`, 2026-12-28).

**Juicio:** integración, de riesgo alto (fechas y lo que ve el público).

**Files:**
- Create: `apps/cms/src/scripts/cobros/avanzar.ts`, `apps/cms/src/cobros/servicios/avanzar.ts`, `aumentos.ts`, `reportes.ts`
- Modify: `apps/cms/package.json` (`cobros:avanzar`, DP8)
- Test: `apps/cms/tests/integracion/cobros/avanzar.test.ts`, `aumentos.test.ts`, `reportes.test.ts`

**Interfaces:**
- Produces: `avanzar(payload, deps): Promise<ResumenDeAvanzar>` (por cada suscripción viva, con su candado: recalcula el estado,
  agrega al historial si cambió, manda el correo del paso, abre `contenidoParaBorrar` al llegar a `vencida` y
  `avisoDeBorrado` antes; crea las renovaciones por transferencia; aplica cambios de plan pendientes (D21); el día 1, los
  resúmenes; los lunes, el de Axs). `aplicarAumentos(payload, deps)`: avisos de una lista próxima a cada suscripción afectada
  (escribe `primerAvisoEn` en la lista con el primero, D51), y desde el día de vigencia, `monto` nuevo y
  `cambiarMontoDeSuscripcion` antes del próximo cobro **solo en las suscripciones cuyo correo `aumento` de esa lista tiene al
  menos `diasDeAvisoDeAumento` días**; las demás, en el primer período que lo cumpla. Es el único lugar que termina los
  cupones (D60). Las consultas al proveedor van fuera de la transacción del candado (D49).

- [x] **Step 1: Tests, en rojo:**
  - `con el reloj en el día 8 después del vencimiento, la suscripción pasa a pausada y manda sitioPausado una vez` (correrlo dos
    veces el mismo día no cambia nada la segunda).
  - `abre contenidoParaBorrar al vencer la conservación y avisa diasDeAvisoAntesDeBorrar días antes`; `nunca borra un contenido`.
  - `una lista con vigenteDesde dentro de 30 días avisa a cada clienta con su precio de hoy y el nuevo` y `el día de vigencia
    cambia el monto de cada débito automático`; `una anual cambia en su renovación`; `una cortesía no se toca`; `un débito
    pausado abre una revisión en lugar de fallar`.
  - `un cupón de tres períodos pasa al precio sin cupón después del tercero, con finDelDescuento`.
  - `mandado el primer aviso de una lista, la lista queda con primerAvisoEn y no se edita` (D51).
  - `si cobros:avanzar corre recién el día de vigencia, manda los avisos y no cambia ningún monto hasta que pasen los 30
    días` (Foco 10, D51); `una clienta que llegó después del aviso tiene su aumento 30 días después de su propio aviso`.
  - `el resumen mensual dice cuántas veces publicó y cuántos productos cambió en el mes`.
  - `dos corridas a la vez no se pisan` (la segunda espera el candado y no repite nada).
  - `--ahora no se acepta con NODE_ENV=production`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** usar el estado guardado en lugar de `calcularEstado`; aplicar el aumento a las cortesías;
  aplicarlo sin mirar la edad del aviso; no escribir `primerAvisoEn`; sacar el candado de la corrida.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): secuencia de impago, aumentos y reportes`

---

### Task 19: `cobros:conciliar`

**Estado:** hecha y revisada (commits `85e7428..e011850`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/scripts/cobros/conciliar.ts`, `apps/cms/src/cobros/servicios/conciliar.ts`
- Modify: `apps/cms/package.json` (`cobros:conciliar`)
- Test: `apps/cms/tests/integracion/cobros/conciliar.test.ts`

**Interfaces:**
- Consumes: `procesarAvisosPendientes`, `aplicarPagoDelProveedor` (12).
- Produces: `conciliar(payload, deps): Promise<{ avisosReprocesados; pagosNuevos; revisionesAbiertas; cancelacionesRepetidas;
  pedidosCompletados; sucesosEntregados }>` (sección 10 del diseño, en ese orden, con el candado de la corrida; **cada débito
  no cancelado** de cada suscripción, no solo el vigente; repite las cancelaciones de los `cancelando`; completa los débitos y
  links `pedido` sin id con la misma clave; entrega `sucesos-pendientes`).

- [x] **Step 1: Tests, en rojo** (Foco 3):
  - `un pago aprobado que nunca avisó se aplica` y `extiende un período`.
  - `un aviso fallido se reprocesa y queda procesado`.
  - `correr la conciliación dos veces no cambia nada la segunda`.
  - `dos cobros aprobados con el mismo periodoDesde abren cobroDuplicado` (el caso del cambio de medio de pago).
  - `un débito viejo que la clienta autorizó en otra pestaña cobra dos meses sin que llegue ningún aviso: la conciliación
    encuentra los dos cobros, ninguno extiende y abre cobroDuplicado` (Foco 7, D47).
  - `un débito en cancelando cuya cancelación falla dos veces se cancela en la tercera corrida` y `con cinco fallas abre
    cancelacionQueNoEntra` (D47).
  - `un débito pedido sin id (corte) se completa con la misma X-Idempotency-Key` (D58).
  - `un suceso anotado y no entregado se entrega` (D53).
  - `un pago aprobado con una referencia nuestra sin cobro abre pagoSinCobro`.
  - `un débito con otro monto abre montoDistinto`.
  - `la conciliación nunca crea un cobro en el proveedor ni devuelve dinero` (las llamadas del falso son solo de lectura).
  - `conciliar mientras se procesa un aviso del mismo pago deja un cobro` (Foco 2).
  - `el resumen no lleva datos de la clienta`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** aplicar los pagos sin `aplicarPagoDelProveedor` (con otra forma); consultar solo el débito
  vigente; no repetir las cancelaciones; no buscar duplicados; sacar el candado.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): conciliación con Mercado Pago`

---

## Fase 4: panel y cierre

### Task 20: El panel de la clienta: «Suscripción» y la franja

**Estado:** hecha y revisada (commits `e011850..162a580`, 2026-12-28).

**Juicio:** diseño (pantalla del panel; sigue el estilo del panel por espacios).

**Files:**
- Create: `apps/cms/src/panel/vistas/Suscripcion.tsx`, `apps/cms/src/panel/componentes/FranjaDeCobros.tsx`,
  `apps/cms/src/panel/datos/suscripcion.ts`, rutas `apps/cms/src/app/api/cobros/panel/pagar/...` (pagar ahora, cambiar el medio
  de pago, comprar una sección)
- Modify: `apps/cms/src/panel/menu.ts` («Suscripción» en el espacio del cliente con `cobros.ver`), `apps/cms/src/panel/textos.ts`,
  la plantilla del panel (la franja arriba del espacio del cliente), `apps/cms/payload.config.ts` (la vista)
- Test: `apps/cms/tests/integracion/panel/suscripcion.test.ts`, `apps/cms/tests/unitarios/panel/franja.test.ts`

**Interfaces:**
- Produces: `datosDeLaSuscripcion(req, clientaId): Promise<DatosDeSuscripcion>` (plan, periodicidad, monto, cupón, pagado hasta,
  próximo cobro, cobros con su estado en palabras, acciones posibles según `puede`); `franjaDe(estado, puedeVer): { texto;
  accion } | null` (pura); `cambiarMedioDePago(req, deps)` (D34 y D47: `pedirDebito` con `inicio = pagadoHasta` y
  `vigenteAlAutorizar: true`, así el débito viejo sigue vigente hasta que la clienta autorice el nuevo).

- [x] **Step 1: Tests, en rojo:** `la vista exige cobros.ver` (`exigirVista`, con `next/navigation` simulado); `solo se ve en
  el espacio de un cliente`; `muestra el plan, el monto, hasta cuándo está pagado y el historial en palabras`; `sin cobros.pagar
  no ofrece pagar`; `la franja sale en gracia, pausada y vencida con el texto del parámetro`; `sin cobros.ver la franja dice
  solo que avise a quien administra`; `volver del checkout muestra «Estamos esperando la confirmación de Mercado Pago» hasta que
  entra el aviso`; `cambiar el medio de pago crea un débito que empieza en pagadoHasta y el viejo sigue vigente hasta que se
  autoriza el nuevo` (D47); `un mes con un rechazo y un reintento aprobado es un renglón Pagado` (D48); `un cobro con días
  adelantados los muestra` (D41); `ningún texto sale escrito en el componente`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Sigue `docs/anti-ia-principios.md` en lo que vale para el panel y los estilos del panel.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** que la vista no llame `exigirVista`; ofrecer «Pagar» sin `cobros.pagar`; dar por pagado al
  volver del checkout.
- [x] **Step 6: Prueba a mano en el navegador** (CMS en 3101, base `axs_verif_panel_cobros`, adaptador falso): una clienta en
  gracia ve la franja, toca «Pagar ahora», el adaptador falso simula el pago aprobado y la franja se va. Capturas en
  `.superpowers/sdd/capturas/cobros/20/`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): suscripción del cliente y franja de cobros`

---

### Task 21: Baja, arrepentimiento y descarga del contenido

**Estado:** hecha y revisada (commits `f4fdbb8..4fc5861`, 2026-12-28).

**Juicio:** integración, de riesgo alto (dinero y datos de la clienta).

**Files:**
- Create: `apps/cms/src/cobros/servicios/baja.ts`, `descarga.ts`, rutas `apps/cms/src/app/api/cobros/panel/baja/...`,
  `.../arrepentimiento`, `.../descarga`
- Modify: `apps/cms/src/panel/vistas/Suscripcion.tsx` (los dos botones con su confirmación y la descarga)
- Test: `apps/cms/tests/integracion/cobros/baja.test.ts`, `descarga.test.ts`

**Interfaces:**
- Produces: `darDeBaja(req, { nombreDelSitio; motivo? }, deps)` (`cobros.darDeBaja`; el débito vigente a `cancelando` con
  `cancelarDebitoAnterior`; `bajaPedidaEn`; `terminadaEn = pagadoHasta`); `deshacerLaBaja(req, deps)` (antes de `pagadoHasta`;
  `pedirDebito` con inicio en esa fecha; borra `terminadaEn`); `arrepentirse(payload, suscripcionId, deps, origen: "panel" |
  "sinSesion")` (dentro de `diasDeArrepentimiento` desde el primer pago, contado con `finDelDiaArgentino`; débitos a
  `cancelando`, `terminadaEn = ahora`, revisión `reembolsoPedido` con el monto; desde el panel exige `cobros.darDeBaja`, sin
  sesión lo llama la tarea 21b; D40);
  `contenidoParaDescargar(req, clientaId): Promise<object>` (`cobros.ver`; textos publicados y del borrador, archivos con su
  dirección pública, productos; nada de otro cliente ni de cobros).

- [x] **Step 1: Tests, en rojo:** `la baja sin el nombre exacto del sitio se rechaza con su mensaje`; `la baja cancela el débito
  en el momento y el sitio sigue hasta pagadoHasta`; `después pasa a dadaDeBaja y seBorraDesde es pagadoHasta más 60 días`;
  `deshacer la baja antes del fin crea un débito con inicio en pagadoHasta`; `arrepentirse el día 10 vale y el 11 no` (a las 23:59
  y a las 00:00 de Argentina); `arrepentirse abre reembolsoPedido con el monto y servicioDisponible da falso en ese mismo
  momento, aunque pagadoHasta esté a 25 días` (Foco 8, D40); `un cobro aprobado del débito que llega después de la baja no
  extiende, la suscripción sigue dadaDeBaja y abre reembolsoPedido` (D43); `si la cancelación del débito falla al dar de baja,
  la baja vale igual y el débito queda cancelando` (D47); `la Editora no da de baja`; `la descarga trae los textos y las direcciones de sus fotos y nada de otro cliente`; `la descarga no trae cobros ni
  datos de las personas`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** cancelar el débito recién en `pagadoHasta`; no escribir `terminadaEn` al arrepentirse;
  contar el arrepentimiento desde la creación y no desde el pago; descargar sin filtrar por el cliente.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): baja online, arrepentimiento y descarga del contenido`

---

### Task 21b: El botón de arrepentimiento sin sesión

**Estado:** hecha y revisada (commits `4fc5861..1e2785b`, 2026-12-28).

**Juicio:** integración, de riesgo alto (una ruta pública que da de baja un servicio).

La Resolución 424/2020 pide el botón accesible desde la primera pantalla del sitio del proveedor, sin registrarse (D55). Lo
que este proyecto construye es la ruta, el pedido, el correo y la confirmación; el botón lo dibuja el proyecto 7 en la
primera pantalla del sitio de Axs con `pedirArrepentimiento`. Que pedir la confirmación por correo cumpla la norma se
confirma con un abogado antes de publicar.

**Files:**
- Create: `apps/cms/src/collections/cobros/PedidosDeArrepentimiento.ts` (correo y sitio tal como llegaron, la suscripción si
  coincidió, el código del trámite, la huella del token, `venceEn`, `usadoEn`; nadie la escribe por la API; la lee
  `cobros.administrar`; no se borra), `apps/cms/src/cobros/servicios/arrepentimientoSinSesion.ts`,
  `apps/cms/src/app/api/cobros/arrepentimiento/route.ts`, `apps/cms/src/app/api/cobros/arrepentimiento/[token]/route.ts`
- Create: migración `<fecha>_pedidos_de_arrepentimiento` (su `down()` se niega con filas, D52)
- Modify: `packages/cms-client/src/cobros.ts` (`pedirArrepentimiento` con `credentials: "omit"` y
  `RUTA_DEL_ARREPENTIMIENTO`, también por `@axs/cms-client/claves`, D64), `apps/cms/src/cobros/textos.ts` (el correo
  `arrepentimientoPedido` y el enlace al botón en el pie de todo correo a la clienta, con `URL_DEL_SITIO_DE_AXS` y
  `RUTA_DEL_ARREPENTIMIENTO`),
  `reglas-de-aislamiento.test.ts`, `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Test: `apps/cms/tests/integracion/cobros/arrepentimiento-sin-sesion.test.ts`

**Interfaces:**
- Produces: `pedirArrepentimientoSinSesion(payload, { correo; sitio }, deps): Promise<{ mensaje }>` (siempre el mismo
  mensaje; si el correo es el `correoDelPagador` de una suscripción viva dentro del plazo y el sitio es su nombre, su slug o
  su dirección, guarda el pedido, genera un código de trámite de 8 caracteres y un token de 32 bytes, guarda solo su huella
  y manda `arrepentimientoPedido` a ese correo); `confirmarArrepentimiento(payload, token, deps)` (un solo uso, 24 horas;
  llama `arrepentirse(..., "sinSesion")`).
- Las rutas: `POST /api/cobros/arrepentimiento` con Zod y 5 por hora por dirección de confianza, y su `OPTIONS`, con CORS
  solo para el origen de `URL_DEL_SITIO_DE_AXS` y sin credenciales (D64); el `POST` acepta también un formulario común
  (`application/x-www-form-urlencoded`, sin CORS) y entonces responde una página HTML mínima con el mismo mensaje y un
  enlace de vuelta al sitio de Axs (D65); `GET /api/cobros/
  arrepentimiento/<token>` devuelve una página mínima con «Confirmar el arrepentimiento» (textos de los parámetros) y su
  `POST` lo hace. Sin sesión, sin cookies.

- [x] **Step 1: Tests, en rojo** (Foco 14):
  - `pedir con un correo y un sitio que coinciden manda el correo con el código y el enlace` y `no da de baja nada todavía`.
  - `pedir con datos que no coinciden responde el mismo mensaje y no manda nada` (respuesta entera comparada con la anterior).
  - `confirmar con el enlace da de baja en el momento y abre reembolsoPedido`; `el enlace usado o vencido no sirve` (su
    mensaje); `un token inventado no sirve y responde igual que uno vencido`.
  - `fuera del plazo de arrepentimiento, pedir responde el mismo mensaje y el correo explica que el plazo terminó`.
  - `la base guarda la huella del token, nunca el token`.
  - `pasado el límite de 5 por hora responde 429`.
  - `todo correo de cobros a la clienta lleva al pie el enlace al botón` (con `RUTA_DEL_ARREPENTIMIENTO`).
  - `OPTIONS y POST desde el origen de URL_DEL_SITIO_DE_AXS responden Access-Control-Allow-Origin con ese origen y sin
    Allow-Credentials`; `desde otro origen no llevan la cabecera`; `OPTIONS no cuenta para el límite de 5 por hora` (D64).
  - `un formulario común responde una página HTML con el mismo mensaje y el enlace de vuelta, coincida o no`; `cuenta para
    el mismo límite por dirección que el JSON`; `un formulario sin correo responde la página con el error del campo, sin
    detalle interno`; `con JSON sigue respondiendo JSON` (D65).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** responder distinto cuando no coincide; dar de baja sin la confirmación; guardar el token en
  claro; dejar usar el enlace dos veces.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): botón de arrepentimiento sin sesión`

---

### Task 22: El panel de Axs: «Cobros», la ficha y «Para revisar»

**Estado:** hecha y revisada (commits `1e2785b..ed5e147`, 2026-12-28).

**Juicio:** diseño (pantallas del panel) e integración (acciones).

**Files:**
- Create: `apps/cms/src/panel/vistas/Cobros.tsx`, `FichaDeSuscripcion.tsx`, `ParaRevisar.tsx`, `apps/cms/src/panel/datos/cobros.ts`,
  rutas `apps/cms/src/app/api/cobros/panel/axs/...` (crear suscripción, cortesía, cobro de diseño o extra, cambio de plan,
  factura, reembolso hecho, resolver revisión)
- Modify: `apps/cms/src/panel/menu.ts` («Cobros» y «Para revisar» en el espacio Axs, con el número de revisiones abiertas),
  el inicio de Axs (la tarjeta de la sección 12 del diseño), `apps/cms/src/panel/textos.ts`, `apps/cms/payload.config.ts`
- Test: `apps/cms/tests/integracion/panel/cobros-de-axs.test.ts`

**Interfaces:**
- Produces: `listaDeSuscripciones(req, filtro)` (con las transferencias en espera arriba y sus días, D39),
  `fichaDeSuscripcion(req, id)` (con sus débitos y cuál es el vigente), `revisionesAbiertas(req)`, `clientesSinSuscripcion(req)`
  (D57); cada acción, un
  endpoint con Zod que llama el servicio de su tarea (14, 15, 16, 7) o, para el cambio de plan, `programarCambioDePlan(req, id,
  { plan; periodicidad })` (D21), `anotarFactura(req, cobroId, texto)`, `marcarReembolso(req, revisionId, nota)`,
  `resolverRevision(req, id, nota)`.

- [x] **Step 1: Tests, en rojo:** `las tres vistas exigen cobros.administrar y solo existen en el espacio Axs`; `la lista filtra
  por estado y cuenta cada uno`; `la ficha muestra el historial y los cobros`; `crear una suscripción desde la ficha devuelve el
  link`; `pasar a cortesía pide motivo y queda en el historial`; `confirmar una transferencia desde la ficha exige
  confirmarTransferencias`; `anotar la factura no cambia el estado del cobro`; `resolver una revisión guarda quién y cuándo`;
  `el menú muestra cuántas revisiones hay abiertas`; `una persona de Axs sin cobros.administrar no ve Cobros`; `la lista
  muestra arriba las transferencias que esperan, con sus días`; `la vista Clientas marca «Sin suscripción» y el inicio las
  cuenta` (D57); `la ficha ofrece «Borrar el contenido» solo con clientas.borrar y solo en vencida o con seBorraDesde vencido`
  (la acción es de la tarea 22b).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** una vista sin `exigirVista`; la cortesía sin motivo; el cambio de plan aplicado en el
  momento.
- [x] **Step 6: Prueba a mano en el navegador** (como la 20): el Dueño de Axs crea la suscripción de un cliente de prueba, confirma
  su transferencia y resuelve una revisión. Capturas en `.superpowers/sdd/capturas/cobros/22/`.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): cobros, ficha de la suscripción y revisiones de Axs`

---

### Task 22b: Borrar el contenido de un cliente

**Estado:** hecha y revisada (commits `ed5e147..08bff4a`, 2026-12-28).

**Juicio:** integración, de riesgo alto (borrado irreversible de datos de un cliente).

**Files:**
- Create: `apps/cms/src/cobros/servicios/borrarContenido.ts`, la ruta `apps/cms/src/app/api/cobros/panel/axs/borrar-contenido/route.ts`
- Modify: `apps/cms/src/collections/registroDeCambios.ts` (la acción `contenidoBorrado`, con quién y qué cliente)
- Test: `apps/cms/tests/integracion/cobros/borrar-contenido.test.ts`

**Interfaces:**
- Produces: `borrarContenido(req, suscripcionId, deps): Promise<{ archivosBorrados: number; personasBorradas: number }>`
  (`clientas.borrar`; solo `vencida`, o `dadaDeBaja` con `seBorraDesde` vencido; si no, su mensaje). En una transacción: el sitio
  con sus versiones, los registros de `medios`, `videos` y `productos` de la clienta, las personas cuya única clienta es esa (y
  la clienta de las demás), la clienta anonimizada (`nombre` «Cliente borrado <id>», `slug` `borrada-<id>`, `dominio` vacío,
  `estaActiva` falso, `anonimizadaEn`), la suscripción `borrada` con `terminadaEn` y su historial, y la entrada del registro.
  Los archivos en disco se borran después de confirmar (una falla queda en el log y en una revisión, no deshace). No toca
  `cobros`, `avisos-de-pago`, `revisiones-de-cobros` ni `sucesos-pendientes` (D42).

- [x] **Step 1: Tests, en rojo** (Foco 13):
  - `borrar el contenido deja la clienta anonimizada, la suscripción borrada y todos sus cobros con su clienta`.
  - `borra el sitio, sus versiones, sus fotos, videos y productos, y sus archivos en disco` (la carpeta de medios del test).
  - `borra la persona que solo era de esa clienta y a la que tenía otra clienta solo le quita esta`.
  - `no toca nada de otra clienta` (otra clienta con sitio, fotos y cobros queda igual).
  - `antes de tiempo se rechaza con su mensaje y no cambia nada`; `sin clientas.borrar, 403 sin cambio`.
  - `el endpoint de contenido de su slug viejo responde 404` y `el slug anonimizado no sirve ningún sitio`.
  - `un pago que llega después del borrado abre reembolsoPedido y no revive nada` (D43).
  - `si un paso falla, la transacción se deshace entera` (el borrado de un producto falla en el test).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** borrar la fila de la clienta; borrar los archivos antes de confirmar; olvidar las versiones
  del sitio; borrar una persona que también es de otra clienta.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): borrar el contenido de un cliente sin perder el libro`

---

### Task 23: Prueba en el modo de prueba de Mercado Pago y reglas rotas a propósito

**Juicio:** manual (la hace Fabricio con un agente al lado) e integración.

Esto no corre en el CI ni en `pnpm test`. Necesita que Fabricio cree, en su cuenta de Mercado Pago, dos cuentas de prueba
de Argentina (vendedora y compradora) y una aplicación en la vendedora de prueba, con el tópico «Planes y suscripciones» y
«Pagos» apuntando a un túnel a `http://localhost:3101/api/cobros/avisos/mercado-pago`. El agente no crea nada de eso.

**Files:**
- Create: `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/prueba-en-modo-de-prueba.md` (los pasos y lo que se
  observó, sin credenciales ni correos de las cuentas)

- [ ] **Step 1: Preparar.** CMS en 3101 con una base `axs_verif_mp`, y en la misma línea del comando
  `PROVEEDOR_DE_PAGOS=mercadoPago MP_ACCESS_TOKEN=<de la vendedora de prueba> MP_SECRETO_DE_AVISOS=<de su aplicación>`.
- [ ] **Pendiente del proyecto 8 (D73):** enganchar la guarda de producción (`elegirProveedor` con `NODE_ENV=production`) al arranque del CMS, con
  los secretos reales presentes y sin alcanzar a `next build`; hoy solo dispara en el primer uso de `dependenciasDeCobros`.
- [ ] **Step 2: Débito mensual con tarjeta de prueba `APRO`:** iniciar, abrir el link con la compradora de prueba, autorizar;
  observar el aviso con firma válida, el cobro aprobado, la suscripción activa y el período.
- [ ] **Step 3: Rechazo al autorizar:** con el titular de rechazo de las tarjetas de prueba, la tarjeta falla en la
  autorización del checkout, no en un cobro mensual. Se observa lo que sí se puede: el débito sigue `pending`, la
  suscripción sigue `pendiente`, no llega ningún cobro y la clienta puede volver a intentar con el mismo link. Un cobro
  mensual que falla y la gracia no se pueden provocar en el modo de prueba (el reloj de Mercado Pago no se adelanta): quedan
  cubiertos por los tests con el adaptador falso (tareas 2, 12 y 18).
- [ ] **Step 4: Diseño en cuotas:** un cobro de diseño con Checkout Pro; observar que el checkout ofrece como mucho 3 cuotas,
  que no ofrece Rapipago ni Pago Fácil (D56) y que **el aviso del pago llega firmado por la URL de la aplicación sin
  `notification_url` en la preferencia** (D46). Si no llega, la tarea se detiene y se informa.
- [ ] **Step 4b: El correo del pagador:** autorizar un débito con la compradora de prueba usando un `payer_email` distinto del
  de esa cuenta; anotar si Mercado Pago lo rechaza, lo acepta o pide iniciar sesión con la cuenta de ese correo. De eso
  depende qué le pide el alta del proyecto 6 a la persona (y si `correoDelPagador` tiene que ser el de su cuenta de Mercado
  Pago).
- [ ] **Step 5: Aviso repetido:** reenviar un aviso desde el simulador del panel de la aplicación; observar una sola fila, y
  anotar el `ts` y el `x-request-id` del original y del reenvío (si el `ts` se repite, confirma D45).
- [ ] **Step 6: Conciliación:** apagar el túnel, pagar otro cobro, prenderlo y correr `cobros:conciliar`; observar el pago aplicado.
- [ ] **Step 7: Cambio de monto y cancelación:** `cobros:avanzar` con una lista nueva y `--ahora` en su fecha; observar el monto en
  el débito; dar de baja y observar el débito cancelado.
- [ ] **Step 7b: Dos débitos:** pedir el débito, pedirlo otra vez con otra periodicidad y autorizar **el link viejo**; observar
  que su cobro no extiende y abre `cobroDuplicado`, y que la conciliación lo encuentra (D47).
- [ ] **Step 7c: Descartar un pendiente:** iniciar un débito, no autorizarlo y descartarlo con `descartarSuscripcionPendiente`;
  observar el débito cancelado en Mercado Pago y que su link ya no deja autorizar.
- [x] **Step 8: Reglas rotas a propósito** sobre una copia del repo (CLAUDE.md, permisos y contenido público): quitar `campoClienta`
  de `cobros`, aceptar una firma que no coincide, dejar que `servicioDisponible` lea el estado guardado, dar `cobros.ver` sin
  reservar, dejar extender a un débito no vigente, ignorar `terminadaEn`;
  cada una la nota la suite. Se anota cuál test la nota.
- [ ] **Step 9: Anotar y commit.** `docs(suscripciones-y-cobros): prueba en el modo de prueba de Mercado Pago`

---

### Task 24: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (colecciones, permisos, endpoints, comandos, roadmap del proyecto 5),
  `docs/esquema.sql` (las tablas nuevas; quitar `mantenimientos` y el `pagos` viejo con una nota), `docs/modelo-de-negocio.md`
  (en cada [Abierto, proyecto 5] la decisión tomada con su marca «a confirmar» y el enlace a `decisiones.md`), el `README.md`
  de esta carpeta (`## Cierre`)
- Create: `docs/arquitectura/decisions/006-cobros-con-proveedor-como-adaptador.md` (ADR: el puerto, sin SDK, débito sin plan,
  libro de avisos)

- [x] **Step 1: Escribir.** El cierre lista lo verificado (suite, prueba de la 23, reglas rotas), lo diferido (adaptador de
  correo, programación de comandos, visitas y disponibilidad, cuenta verificada: proyecto 8) y las decisiones a confirmar.
- [x] **Step 2: Comprobar** que ningún documento nombra un secreto, una cuenta de prueba ni un correo real, y que no hay em-dash
  en lo nuevo.
- [x] **Step 3: Suite completa, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @axs/cms build` y commit.**
  `docs(suscripciones-y-cobros): cierre del proyecto 5`
  Hecho por la revisión final de la rama (`8019fdc`, 2026-12-28): `pnpm test` completo y solo, exit 0, **5912 tests** verdes
  (cms-client 258, secciones 732, CMS 4324, genéricos 219, Sabrina 177, decants 202), sin timeouts ni «Unhandled»; `pnpm typecheck`
  y `pnpm lint`, exit 0. El `next build` no se corrió en la revisión (Next carga el `.env` de la carpeta): queda para el CI. La ola
  final de esa revisión (D91) volvió a correr la suite completa: el resultado está en el `## Cierre` del README.

### Task 25: Las credenciales de Mercado Pago desde el panel de Axs (D92)

**Juicio:** seguridad. Lo implementa el modelo más capaz; después de la revisión de la tarea, un verificador independiente.

**Files (orientativos; el implementador ajusta a los patrones del repo):**
- Create: `apps/cms/src/cobros/credenciales/cifrado.ts` (cifrar y descifrar con AES-256-GCM), `apps/cms/src/cobros/credenciales/`
  (leer las vigentes, guardar, probar el token), la colección o global que las guarda, el endpoint para guardarlas y la vista
  del panel de Axs, la migración, los tests.
- Modify: `apps/cms/src/cobros/proveedor.ts` (las credenciales salen de la base si las hay, si no del entorno),
  `apps/cms/src/app/api/cobros/avisos/mercado-pago/route.ts` (`secretosDelEntorno` también tapa las guardadas),
  `apps/cms/src/permisos/modulos/cobros.ts` (el permiso nuevo), el perfil Dueño de Axs, el registro de cambios,
  `apps/cms/src/migrations/tandaDeMigraciones.ts` y los tests de migraciones que cuentan posiciones, `.env.example`
  (`CLAVE_DE_CIFRADO_DE_CREDENCIALES`, sin valor), `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/prueba-en-modo-de-prueba.md`
  (las credenciales de prueba se cargan desde el panel), `docs/arquitectura/overview.md`.

**Reglas (D92, todas obligatorias):**
1. Guardado cifrado: AES-256-GCM, IV de 12 bytes al azar por valor, la etiqueta de autenticación guardada con el cifrado.
   La clave sale de `CLAVE_DE_CIFRADO_DE_CREDENCIALES` (base64 de 32 bytes exactos). Sin la clave, o con una de otro largo,
   guardar se rechaza con «Falta configurar la clave de cifrado del servidor: sin ella no se pueden guardar las credenciales.»
2. Nada devuelve el valor ni el cifrado: la colección o global tiene `read`, `create`, `update` y `delete` cerrados para todo
   pedido por REST, GraphQL y la API local con acceso normal; solo el código del servicio la escribe y la lee, como actor de
   sistema. Los campos cifrados no salen en ninguna respuesta del panel.
3. La vista «Cobros · Mercado Pago» del panel de Axs muestra, por cada credencial: «Configurado, termina en …XXXX» o «Sin
   configurar», si el token es de prueba (`TEST-`) o de producción, quién la cambió y cuándo, y un formulario para
   reemplazarla. Si no hay nada en la base y sí en el entorno: «Se usan las del servidor».
4. Permiso nuevo `cobros.configurarCredenciales`, reservado, nivel plataforma, `requiere: ["cobros.administrar"]`, etiqueta
   «Configurar las credenciales de Mercado Pago (reservado)». Lo recibe solo el perfil Dueño de Axs. Sin el permiso, la vista no
   aparece y el endpoint contesta 403.
5. Cada cambio deja una entrada en el registro de cambios del proyecto (`registroDeCambios`, o su equivalente para cobros si el
   registro de acceso no admite este tipo): quién, cuándo, qué credencial y la terminación nueva; nunca el valor.
6. Antes de guardar el token se prueba con `GET https://api.mercadopago.com/users/me` y `Authorization: Bearer <token>`, fuera de
   toda transacción, con el `fetch` inyectable para los tests (ningún test llama a Mercado Pago). Si no contesta 200: «Mercado
   Pago no aceptó el token: revisá que esté completo y que sea de la cuenta de Axs.» y no se guarda nada.
7. Precedencia: credenciales completas en la base (token y clave de avisos) → Mercado Pago con esas, sin importar
   `PROVEEDOR_DE_PAGOS`. Si no, el comportamiento de hoy con el entorno (sección 4 del diseño), incluido que en producción el
   falso lanza. Un cambio rige desde la llamada siguiente en el mismo proceso, sin reiniciar: el proveedor cacheado en
   `globalThis` se invalida o se arma con las credenciales vigentes. Los comandos `cobros:avanzar` y `cobros:conciliar` leen las
   mismas.
8. Si hay credenciales en la base y falta la clave de cifrado o descifrar falla: en producción, error claro sin el valor; fuera
   de producción, se anota en el log y se sigue con el entorno.
9. Los valores guardados se tapan en todo log y error igual que los del entorno (`sinSecretos()` y la ruta de avisos).
10. Migración nueva, última de cobros, con las reglas de la tanda: su negativa primero en `NEGATIVAS`; su `down()` se niega si
    hay credenciales guardadas («No se puede revertir: ya se guardaron credenciales de Mercado Pago desde el panel.»; el texto
    anterior aconsejaba borrarlas desde el panel, pero el registro de cada borrado igual impide bajar, D93); apply/revert/apply sobre una base `axs_verif_*`; `migrate:create` sin cambios pendientes; los tests de migraciones
    que cuentan posiciones actualizados y nombrados en el cuerpo del commit.
11. Aviso al cambiar de cuenta (D95, a confirmar por Fabricio): `GET /users/me` da el id de la cuenta del token, que se guarda al lado
    (no es un secreto). La cuenta en uso es la que usa el proveedor ahora: la del token guardado si están guardados el token y la clave
    de los avisos, y si no la del token del entorno (probado igual, con el mismo `fetch` y fuera de toda transacción); sin ninguno no hay
    aviso. Se mira en todo guardado o borrado que cambiaría esa cuenta (también la clave que completa un juego de otra cuenta y el borrado
    que vuelve al entorno). Los débitos activos son los `autorizado`, `pausado`, `pendiente` y `cancelando` de suscripciones que no
    terminaron (D96). Si no se puede comprobar la cuenta (la prueba falla o el token guardado no se puede leer) y hay N > 0, pide
    confirmar con «No pudimos comprobar qué cuenta de Mercado Pago se usa ahora. Hay {N} débitos automáticos activos: si la cuenta nueva
    es otra, esos clientes van a tener que volver a autorizar el débito. ¿Guardar igual?» (con N = 1: «Hay 1 débito automático activo:
    si la cuenta nueva es otra, ese cliente va a tener que volver a autorizar el débito.»), y confirmado anota que la de antes no se
    sabía. Borrar el juego en uso sin Mercado Pago en el entorno: en producción se niega con «No se pueden borrar: el servidor no tiene
    otras credenciales de Mercado Pago y los cobros dejarían de funcionar. Cargá las nuevas antes.»; fuera de producción pide confirmar
    con «El servidor no tiene otras credenciales de Mercado Pago: si las borrás, los cobros van a usar el proveedor de prueba. ¿Borrar
    igual?». Si la cuenta cambia y hay N > 0, el primer pedido no guarda ni borra nada y avisa: «Esta cuenta de Mercado Pago es distinta de la que se usa ahora. Hay {N} débitos
    automáticos activos: esos clientes van a tener que volver a autorizar el débito con la cuenta nueva. ¿Guardar igual?» (con N = 1:
    «Hay 1 débito automático activo: ese cliente va a tener que volver a autorizar el débito con la cuenta nueva.»). Un segundo pedido
    con la confirmación guarda. Con N = 0 o la misma cuenta, guarda directo. El registro anota el cambio de cuenta (los dos ids).
    - [x] Hecho el 2026-12-28: tests primero (se vieron fallar), la regla «sin confirmación no guarda» y las piezas que la sostienen
      rotas a mano (la suite lo notó en cada una), suite completa, typecheck y lint. Ver el informe de la tarea.

- [x] **Step 1: Tests primero** para cada regla (cifrar y descifrar, IV distinto en dos guardados, etiqueta alterada rechaza,
  clave ausente o corta, acceso cerrado por REST y API local, el 403 sin permiso, la prueba del token con un `fetch` falso que
  contesta 200 y 401, la precedencia base y entorno, la invalidación sin reinicio, el tapado en los logs, el registro, la vista).
  Verlos fallar.
  - Hecho el 2026-12-28. `credenciales-cifrado.test.ts` se vio fallar antes del módulo; los de integración
    (`cobros/credenciales.test.ts`, 34) se escribieron junto al código, y lo que prueban se vio fallar en el paso 3, regla por regla.
- [x] **Step 2: Implementar** hasta verde. Diseño en D93: las credenciales se leen en cada llamada al proveedor.
- [x] **Step 3: Romper a mano** cada regla de seguridad (2, 4, 6, 7, 9) sobre una copia y ver que la suite lo note.
  - 17 roturas (lectura abierta, cifrado sin `hidden`, sin el hook del sistema, guardar y borrar sin el permiso, la vista y el menú
    con `cobros.administrar`, el permiso sin reservar, sin probar el token, cualquier 2xx, un corte que pasa, la prueba dentro de una
    transacción, la base que no manda, el caché sin invalidar, la base solo con `PROVEEDOR_DE_PAGOS`, los secretos sin los guardados
    y la ruta de avisos con los del entorno): la suite notó cada una, y cada archivo volvió a como estaba.
- [x] **Step 4: Suite completa, `pnpm typecheck`, `pnpm lint`** y commit. `feat(cobros): credenciales de Mercado Pago desde el panel`
  - Suite completa en verde (363 archivos, 6001 tests; el CMS, 236 y 4413), `pnpm typecheck` y `pnpm lint` sin errores. Migración
    aplicada, revertida y vuelta a aplicar sobre `axs_verif_cred_crear` (borrada), su `down()` negado con una credencial guardada, y
    `migrate:create` con «No schema changes detected». Commit `b71457f`. Falta sumar `CLAVE_DE_CIFRADO_DE_CREDENCIALES` a
    `.env.example`: las reglas de permisos de esta sesión no dejan abrir ese archivo.
