# Tareas: Suscripciones y cobros

**Rama y base:** la misma `feat/molde-marca-personal`, en una sola línea de commits, encima de lo que dejen los proyectos 4 y
4b (D38). Se arranca cuando el 4b cierre; si al empezar un nombre de «Lo que este plan supone del código» ya no coincide, se
usa el nuevo y se anota en `decisiones.md`.

**Cambio:** `2027-01-feat-suscripciones-y-cobros`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes
> `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 3.1,
> 5 y 6) y los expedientes `2026-12-feat-perfiles-y-permisos` (el motor y el registro de cambios) y
> `2026-12-feat-panel-espacios` (vistas propias, `exigirVista`, menú).
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada
> una.
> Numeración: D1 a D38 son decisiones de este expediente; DP1 a DP12, del plan (abajo).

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
- **Fase 4, tareas 20 a 24: panel y cierre.** El panel de la clienta, la baja y el arrepentimiento, el panel de Axs, la
  prueba en modo de prueba de Mercado Pago y los documentos.

Son 24 tareas, ninguna hecha. Cada una dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de riesgo
alto**. La tarea 23 es además **manual**: la hace Fabricio con sus cuentas de prueba.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 24 a 36 horas. Lo realista está cerca del techo: la 6, la 11, la
12 y la 19 (aislamiento, firma, idempotencia y conciliación) valen cerca de dos cada una. Unas 34 horas.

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
  `secciones/contrato/promocion.ts` con `finDelDia` (el fin del día de Argentina).
- `packages/cms-client/src/cliente.ts`: `obtenerSitio(slug, opciones)`, `ErrorCms(estado, mensaje, reintentarEnSegundos?)`,
  `baseUrlDe`.
- `apps/cms/src/lib/rateLimit.ts`: `consultarRateLimit(clave, ahora)`, 60 por 60 segundos.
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
- **Fechas:** días de Argentina con `finDelDia`; los tests fijan el reloj con el puerto `Reloj` y prueban a las 23:59 y
  00:00 de Argentina con el servidor en UTC.
- **Aislamiento:** toda regla de `suscripciones`, `cobros` y `revisiones-de-cobros` con `campoClienta: "clienta"`; toda
  colección nueva clasificada en `reglas-de-aislamiento.test.ts`, con `lockDocuments: false`, `disableBulkEdit` y
  `disableBulkDelete`.
- **Libros:** `cobros`, `avisos-de-pago` y `cambios-de-parametros` no se borran ni se reescriben, tampoco con
  `overrideAccess` ni por el actor de sistema (el patrón de `registroDeCambios.ts`).
- **Permisos, no roles:** ninguna comprobación pregunta por un perfil; los nombres de perfil solo en
  `tests/soporte/fabricas.ts`.
- **Migraciones** (D39 del proyecto 4b): un valor nuevo de un enumerado se agrega en una migración y se usa en otra; todo
  `down()` que quita valores sigue el patrón de D55 del 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`, sin borrar filas);
  toda migración se aplica, revierte y vuelve a aplicar sobre una base `axs_verif_*`, y se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados. Toda tarea con migración nombra los tests de migraciones que toca
  y los deja en verde.
- **Bases:** solo `axs_verif_*`, borradas al terminar; nunca `axs_cms` ni `axs_cms_baseline`. Puertos de verificación:
  3101 el CMS, 3102 genéricos, 3100 Sabrina, 3104 Casa Benítez.
- **Textos:** en lo visible, «cliente» y «Titular»; sin em-dash; todo texto que ve una clienta o un visitante sale de los
  parámetros o de `TEXTOS_DEL_PANEL`, nunca de un componente.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra; los tests que editan crean sus
  datos. Antes de cerrar una tarea de riesgo alto, «Validar rompiendo» rompe cada regla en una copia y la suite lo nota.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/` (D37). Se commitea por
  ruta: `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`.

## Foco de revisión

1. **Avisos falsos o repetidos:** un aviso sin `x-signature`, con la firma de otro secreto, con `ts` de hace 11 minutos, con
   `data.id` en mayúsculas cuando la firma se hizo en minúsculas, o con una firma de otro largo: 401 y ni una fila nueva en
   ninguna colección. El mismo aviso dos veces (mismo `x-request-id`): una sola fila en `avisos-de-pago`, un solo cobro, el
   período extendido una vez. Tareas 11 y 12.
2. **Orden y concurrencia:** el aviso de `subscription_authorized_payment` y el de `payment` del mismo pago procesados a la
   vez (dos promesas en paralelo) y la conciliación corriendo encima: un cobro, `aprobadoEn` escrito una vez, `pagadoHasta`
   extendido un período. Un `refunded` que se procesa antes que su `approved`: el estado final es el que da el proveedor y el
   período no se extiende de más. Tareas 12 y 19.
3. **Nada se pierde:** la base falla al guardar el aviso (500, Mercado Pago reintenta); la consulta al proveedor falla al
   procesar (el aviso queda `fallido`, nada cambió, la conciliación lo procesa en la corrida siguiente); un pago que nunca
   avisó aparece en la conciliación. Tareas 11, 12 y 19.
4. **Cobros entre clientes:** `GET /api/suscripciones` y `/api/cobros` no traen los de otro cliente; `GET` por id de otro
   da 403 o 404; ninguna persona escribe `estado`, `pagadoHasta`, `monto` ni `historial`, tampoco el Dueño de Axs por REST;
   la Editora no ve nada de cobros; `GET /api/cobros/estado/<referencia>` no devuelve ningún dato de la clienta. Lo mismo
   con la API local y `overrideAccess: false`. Tareas 6 y 14.
5. **El borde de los días:** con el servidor en UTC, una suscripción pagada hasta el 10 a las 15:00 está `enGracia` el 17 a
   las 23:59 de Argentina y `pausada` el 18 a las 00:00 (gracia de 7); un período mensual desde el 31 de enero termina el 28
   de febrero (29 en 2028); el sitio de una clienta pagada nunca responde 503. Tareas 2, 7 y 8.
6. **Lo que ve el público de un sitio pausado:** el endpoint responde 503 con el texto del parámetro y nunca un campo del
   contenido, también si la caché del sitio tenía la versión de antes (el sitio deja de mostrarla dentro de los 60 segundos
   de la caché); la vista previa con token sigue andando. Tarea 8.

## Decisiones del plan

- **DP1. Carpetas:** `apps/cms/src/cobros/dominio/` (`dinero.ts`, `periodos.ts`, `cotizacion.ts`, `estados.ts`,
  `pagos.ts`), `cobros/puertos.ts`, `cobros/adaptadores/falso.ts`, `cobros/adaptadores/mercadoPago/{cliente.ts,
  esquemas.ts, firma.ts, index.ts}`, `cobros/proveedor.ts`, `cobros/eventos.ts`, `cobros/servicios/`, `cobros/textos.ts`
  (los valores iniciales de los correos y la franja); colecciones en `apps/cms/src/collections/cobros/`; rutas en
  `apps/cms/src/app/api/cobros/`; comandos en `apps/cms/src/scripts/cobros/`.
- **DP2. Slugs:** `listas-de-precios` (interfaz `ListaDePrecios`), `cupones` (`Cupon`), `suscripciones` (`Suscripcion`),
  `cobros` (`Cobro`), `avisos-de-pago` (`AvisoDePago`), `revisiones-de-cobros` (`RevisionDeCobro`), `avisos-enviados`
  (`AvisoEnviado`), `cambios-de-parametros` (`CambioDeParametro`). `dbName` corto donde un nombre pase de 63 caracteres.
- **DP3. Estados:** `ESTADOS_DE_SUSCRIPCION = ["pendiente", "activa", "enGracia", "pausada", "vencida", "dadaDeBaja",
  "borrada"]`; `ESTADOS_DE_COBRO = ["pendiente", "aprobado", "rechazado", "reembolsado", "contracargo", "enDisputa",
  "anulado"]`; de Mercado Pago a los nuestros: `approved` aprobado; `pending`, `in_process`, `authorized` pendiente;
  `rejected`, `cancelled` rechazado; `refunded` reembolsado; `charged_back` contracargo; `in_mediation` enDisputa.
- **DP4. Referencias:** `nuevaReferencia(): string` en `cobros/dominio/dinero.ts`, 15 bytes de `randomBytes` en base 32 sin
  relleno, en minúsculas (24 caracteres).
- **DP5. Clave de idempotencia:** `` `${referencia}-${intento}` `` (`debito.intento` o `cobro.intento`, que sube cuando se crea
  de nuevo).
- **DP6. Candado:** `conCandado(req, referencia, fn)` en `cobros/servicios/candado.ts`: `select pg_advisory_xact_lock(hashtext($1))`
  dentro de la transacción de `req` (con `req.payload.db.drizzle.execute` y `sql` de `@payloadcms/db-postgres`).
- **DP7. Rutas HTTP:** `POST /api/cobros/avisos/mercado-pago`; `GET /api/cobros/precios`; `POST /api/cobros/cotizar`;
  `GET /api/cobros/estado/[referencia]`; las del panel bajo `/api/cobros/panel/...` (cada una con Zod y su permiso).
- **DP8. Comandos:** `cobros:conciliar` y `cobros:avanzar` en `apps/cms/package.json`, con `payload run`; aceptan
  `-- --ahora <ISO>` solo con `NODE_ENV` distinto de `production` (para probar fechas a mano).
- **DP9. Reloj:** todo servicio recibe `reloj: Reloj` en sus dependencias (`DependenciasDeCobros = { proveedor, correo, reloj }`),
  armadas una vez por `dependenciasDeCobros(payload)`; los tests pasan las suyas.
- **DP10. Ventana de la firma:** `VENTANA_DE_LA_FIRMA_MS = 10 * 60_000`, constante (es seguridad, no negocio).
- **DP11. Límites:** `precios` y `estado` con el límite de siempre (60 por minuto); `cotizar` con 20 por minuto
  (`consultarRateLimit` con un tope por llamada, que se suma como parámetro opcional con 60 por omisión); `avisos` con 120.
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

---

## Fase 1: dominio y datos

### Task 1: Dinero, períodos, cotización y cupones (dominio puro)

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/cobros/dominio/dinero.ts`, `periodos.ts`, `cotizacion.ts`
- Create: `packages/cms-client/src/cobros.ts` (solo las claves: `CLAVES_DE_PLAN`, `CLAVES_DE_EXTRA`, `PERIODICIDADES` y sus
  tipos), su entrada en `src/index.ts` y en `catalogo/index.ts` para `@axs/cms-client/claves` (DP12)
- Test: `apps/cms/tests/unitarios/cobros/dinero.test.ts`, `periodos.test.ts`, `cotizacion.test.ts`

**Interfaces:**
- Produces: `type Pesos`; `pesos(n: number): Pesos` (lanza si no es entero no negativo); `porcentajeHaciaAbajo(m: Pesos, p:
  number): Pesos`; `nuevaReferencia(): string` (DP4).
- Produces: `sumarPeriodo(desde: Date, periodicidad: Periodicidad): Date`; `sumarDias(desde: Date, dias: number): Date`.
- Produces: `interface ListaParaCotizar { generico: { mensual: Pesos }; aMedida: { mensual: Pesos; diseno: Pesos;
  cuotasDelDiseno: number }; descuentoAnual: number }`; `interface CuponParaCotizar { codigo; tipo: "porcentaje" | "monto";
  valor: number; planes; periodicidades; duracion: "unPeriodo" | "periodos" | "siempre"; cantidadDePeriodos: number | null;
  venceEl: Date | null; usosMaximos: number | null; usos: number; activo: boolean }`;
  `precioDeLista(lista, plan, periodicidad): Pesos`; `cuponVale(cupon, { plan, periodicidad, ahora }): boolean`;
  `cotizar(lista, pedido: { plan; periodicidad; cupon: CuponParaCotizar | null; ahora: Date }): Cotizacion` con la forma de
  `CotizacionSchema` (diseño, sección 19).

- [ ] **Step 1: Tests, en rojo:**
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
    doce meses es 28 de febrero de 2029`; `sumarPeriodo conserva la hora`.
  - `nuevaReferencia da 24 caracteres en minúsculas de base 32 y dos llamadas no se repiten`.
- [ ] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms test -- tests/unitarios/cobros`
- [ ] **Step 3: Implementar.** Funciones puras, sin importar Payload. El fin del día viene de `finDelDia`.
- [ ] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [ ] **Step 5: Validar rompiendo:** redondear con `Math.round` (falla el 15 %); sumar el mes con `setMonth` sin acotar (falla
  el 31 de enero); aplicar el cupón antes del anual.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): dinero, períodos y cotización con cupones`

---

### Task 2: Estados de la suscripción y efectos de un pago (dominio puro)

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/dominio/estados.ts`, `pagos.ts`
- Test: `apps/cms/tests/unitarios/cobros/estados.test.ts`, `pagos.test.ts`

**Interfaces:**
- Consumes: `sumarPeriodo`, `sumarDias`, `Pesos` (tarea 1).
- Produces: `ESTADOS_DE_SUSCRIPCION`, `ESTADOS_DE_COBRO`, `estadoDeMercadoPago(status: string): EstadoDeCobro` (DP3).
- Produces: `interface DiasDeCobro { diasDeGracia; diasDeConservacion; diasDeArrepentimiento }`;
  `calcularEstado(s: { medio; pagadoHasta: Date | null; inicioDelServicio: Date | null; bajaPedidaEn: Date | null; borrada:
  boolean }, ahora: Date, dias: DiasDeCobro): EstadoDeSuscripcion` (tabla de la sección 7 del diseño, en ese orden);
  `servicioDisponibleEn(estado): boolean` (`activa` o `enGracia`).
- Produces: `aplicarPago(antes: { estado: EstadoDeCobro; aprobadoEn: Date | null } | null, pago: { estado: EstadoDeCobro;
  fecha: Date; monto: Pesos }, suscripcion: { pagadoHasta: Date | null; periodicidad; montoEsperado: Pesos }, ahora: Date,
  dias: DiasDeCobro): { estadoDelCobro; aprobadoEn: Date | null; nuevoPagadoHasta: Date | null; revisiones: TipoDeRevision[];
  cambio: boolean }`.

- [ ] **Step 1: Tests, en rojo** (Foco 5 entero):
  - `calcularEstado` recorre la tabla: cortesía siempre `activa`; sin pago ni inicio, `pendiente`; pagada hasta el 10 a las
    15:00, `activa` el 10 a las 14:59, `enGracia` el 17 a las 23:59 de Argentina y `pausada` el 18 a las 00:00; `vencida` el
    día 68 desde el fin de la gracia más 60; baja pedida, `activa` hasta `pagadoHasta` y `dadaDeBaja` después.
  - `el primer pago aprobado extiende un período desde la fecha del pago`.
  - `un pago aprobado dentro de la gracia extiende desde el pagadoHasta anterior` y `uno después de la gracia, desde el día
    del pago` (D15).
  - `un cobro ya aprobado no vuelve a extender` (`aprobadoEn` escrito, el mismo pago otra vez: `nuevoPagadoHasta` nulo,
    `cambio` falso).
  - `un reembolso o contracargo después de aprobado no recorta el período y pide una revisión` (D13).
  - `un pago con otro monto se aplica y pide montoDistinto`.
  - `un rechazo no extiende` y `un pendiente no extiende`.
  - `estadoDeMercadoPago` para cada valor de DP3 y `un estado desconocido es pendiente`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** comparar la gracia contra `pagadoHasta + 7 días` sin `finDelDia` (falla el 17 a las 23:59);
  extender aunque `aprobadoEn` exista; recortar el período con un reembolso.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): estados de la suscripción y efectos de un pago`

---

### Task 3: Los permisos de cobros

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
  `cobros.darDeBaja` requieren `cobros.ver`; `cobros.administrar` requiere `clientas.ver`; `cobros.confirmarTransferencias`
  requiere `cobros.administrar`; `precios.editar` y `cupones.editar` requieren `parametros.ver`.

- [ ] **Step 1: Tests, en rojo:** `los siete permisos de cobros son reservados`; `la Titular tiene los tres de nivel cliente y
  ninguno de plataforma` (por la fábrica); `la Editora no tiene ninguno`; `el Dueño de Axs tiene los siete`; `una persona de
  cliente con un perfil que lista cobros.administrar no lo tiene` (nivel); `solo un dueño reparte un perfil con cobros.ver`
  (`puedeRepartir`); `el editor de perfiles muestra la fila Cobros con sus siete permisos`; `revertir la tanda con un perfil que
  usa cobros.ver se niega sin cambiar nada`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_cobros_permisos`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** `cobros.pagar` sin `reservado`; `cobros.administrar` de nivel clienta; la fila fuera de
  `MODULOS`; el `down()` sin la comprobación de valores en uso.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(permisos): permisos reservados de cobros`

---

### Task 4: Listas de precios y cupones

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
  (hook, también con `overrideAccess`). `cupones`: lee `cobros.administrar`, escribe `cupones.editar`; `delete` nunca (se
  apaga).

- [ ] **Step 1: Tests, en rojo:** `la migración carga la lista inicial con los precios del modelo`; `vale la última lista
  que ya empezó` (tres listas, una futura); `una lista vigente no se edita ni se borra, tampoco con overrideAccess`; `una
  lista nueva necesita los días de aviso` (con el parámetro en 30, la tarea 5 lo crea: hasta entonces el test usa la
  constante inicial); `el código del cupón se guarda en mayúsculas y es único`; `un cupón del 95 % no se guarda`; `un cupón
  de monto 29900 no se guarda`; `un cupón no se borra`; `una persona de cliente no lee cupones ni listas por la API`;
  `buscarCupon cuenta los usos con las suscripciones que pagaron` (se completa en la tarea 6; hasta entonces cuenta cero).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_listas`: aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** permitir editar una vigente; guardar el código sin pasarlo a mayúsculas; que el acceso de
  lectura de cupones sea `parametros.ver`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): listas de precios con fecha y cupones`

---

### Task 5: Parámetros de cobros y su registro de cambios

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

- [ ] **Step 1: Tests, en rojo:** `cada parámetro de cobros nace con su valor inicial` (tabla de la sección 17); `cada uno
  rechaza un valor fuera de su rango con su mensaje en castellano`; `diasDeArrepentimiento no baja de 10`; `un correo con
  {telefono} no se guarda` (mensaje de la tabla); `ningún texto inicial tiene em-dash`; `cambiar diasDeGracia deja una
  entrada con antes, después y autor`; `crear una lista de precios deja una entrada por monto`; `una entrada no se edita ni
  se borra, tampoco por el sistema`; `si la entrada no se puede escribir, el cambio se deshace`; `quien no tiene
  parametros.ver no lee el registro`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_parametros_cobros`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** escribir la entrada con `payload.create` anidado (el test de lote lo nota); quitar el
  rechazo del borrado; aceptar marcas desconocidas.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): parámetros de cobros con registro de cambios`

---

### Task 6: Suscripciones, cobros, avisos de pago, revisiones y avisos enviados

**Juicio:** integración, de riesgo alto (aislamiento y libros).

**Files:**
- Create: `apps/cms/src/collections/cobros/Suscripciones.ts`, `Cobros.ts`, `AvisosDePago.ts`, `RevisionesDeCobros.ts`,
  `AvisosEnviados.ts`
- Modify: `apps/cms/payload.config.ts`
- Create: migración `<fecha>_suscripciones_y_cobros` (tablas, enumerados propios, el índice único parcial de una suscripción
  viva por cliente, los únicos de `referencia`, `idDelPago`, `idDeLaPeticion` y la clave de `avisos-enviados`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, `tests/soporte/fabricas.ts`
  (`crearSuscripcion(clienta, datos?)`, `crearCobro(clienta, datos?)`), `reglas-de-aislamiento.test.ts` (las tres con cliente
  en `CON_DATOS_DE_CLIENTA`), el arnés de `permisos-por-clave.test.ts` (los `CasoDePermiso` de `cobros.ver` y
  `cobros.administrar`)
- Test: `apps/cms/tests/integracion/cobros/colecciones.test.ts`

**Interfaces:**
- Acceso de `suscripciones` y `cobros`: `read: regla("cobros.ver", { campoClienta: "clienta" })` (`cobros.administrar` ve todas
  por su alcance); `create`, `update`, `delete`: `false` para toda persona (escriben los servicios con `peticionDelSistema` y
  `overrideAccess`); los campos `estado`, `pagadoHasta`, `monto`, `montoSinCupon`, `debito`, `aprobadoEn`, `historial` con
  acceso de campo `() => false` en `create` y `update`. `historial` solo crece (hook que compara con lo guardado).
- `cobros`: `beforeDelete` lanza `Los cobros no se borran.` siempre; `avisos-de-pago`, igual con su mensaje, y solo lo lee
  `cobros.administrar`; `revisiones-de-cobros`: lee `cobros.administrar`, `update` solo de `resueltaEn`, `resueltaPor` y `nota`.
- Produces, en `fabricas.ts`: las dos fábricas, que escriben como sistema.

- [ ] **Step 1: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - Foco 4 entero, por REST y por API local con `overrideAccess: false`.
  - `nadie sin sesión lee suscripciones, cobros ni avisos` (403).
  - `ni el Dueño de Axs crea ni edita una suscripción por REST` y `ni escribe el estado de un cobro`.
  - `una clienta no tiene dos suscripciones vivas` (la base lo rechaza aunque se salte el hook) y `sí una dada de baja y una
    nueva`.
  - `un cobro no se borra, tampoco con overrideAccess ni por el sistema`; `un aviso de pago no se borra`.
  - `idDelPago se repite y se rechaza`; `idDeLaPeticion se repite y no inserta`.
  - `el historial de un cobro solo crece` (quitar una entrada se rechaza).
  - `las tres colecciones con cliente filtran por el espacio y no tienen edición ni borrado en masa`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración sobre `axs_verif_suscripciones`: aplicar, revertir, aplicar; nombres de hasta 63.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar `campoClienta` de cada regla (una por vez); abrir `update` a `cobros.administrar`;
  quitar el índice parcial; dejar borrar un cobro con `overrideAccess`; dejar que el historial se reescriba.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): suscripciones, cobros y libros de avisos`

---

### Task 7: Cortesía para las clientas que existen y `servicioDisponible`

**Juicio:** integración, de riesgo alto (datos existentes y lo que ve el público).

**Files:**
- Create: `apps/cms/src/cobros/servicios/servicioDisponible.ts`, `apps/cms/src/cobros/servicios/cortesia.ts`
- Create: migración de datos `<fecha>_cortesia_de_las_clientas` (una suscripción `cortesia`, `activa`, con motivo «Clienta
  anterior a los cobros», para cada clienta sin suscripción viva; al terminar cuenta las clientas sin suscripción y lanza si
  queda alguna; su `down()` borra solo las suscripciones con ese motivo y sin cobros)
- Modify: `apps/cms/src/seed/` (la carga inicial y `cargarSitiosDeMuestra` crean la cortesía de cada clienta que crean),
  `apps/cms/src/migrations/index.ts`
- Test: `apps/cms/tests/integracion/cobros/cortesia.test.ts`, `servicio-disponible.test.ts`

**Interfaces:**
- Produces: `servicioDisponible(payload: Payload, clientaId: number, ahora?: Date): Promise<boolean>` (lee la suscripción viva
  como sistema y usa `calcularEstado` con el reloj, no el `estado` guardado: así un día que pasó cuenta aunque
  `cobros:avanzar` no haya corrido); `darCortesia(req, clientaId, motivo): Promise<Suscripcion>` (exige
  `cobros.administrar` o el actor de sistema; motivo de 5 a 200 caracteres).

- [ ] **Step 1: Tests, en rojo:** `la migración le da cortesía a cada clienta y a ninguna dos veces` (con tres clientas, una ya
  con suscripción); `subir, bajar y volver a subir deja lo mismo`; `bajarla no borra una cortesía con cobros`; `la carga
  inicial deja a Sabrina y a cada sitio de muestra con cortesía`; `servicioDisponible es verdadero en activa y en gracia y
  falso en pendiente, pausada, vencida, dada de baja y sin suscripción`; `servicioDisponible usa el reloj aunque el estado
  guardado diga activa` (pagada hasta hace 30 días: falso); `una persona de cliente no da cortesía` (403).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Sobre una copia de la base de desarrollo restaurada en `axs_verif_cortesia`: aplicar, revertir,
  aplicar, y contar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** que la migración se saltee una clienta (el conteo final la detiene); que
  `servicioDisponible` lea el estado guardado; que la carga inicial no cree la cortesía (el test de carga lo nota).
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): cortesía para las clientas de hoy y servicio disponible`

---

### Task 8: El sitio no disponible

**Juicio:** integración, de riesgo alto (contenido público). Toca el CMS, `cms-client`, `secciones` y los tres sitios.

**Files:**
- Modify: `apps/cms/src/secciones/contrato/contenidoPublicado.ts` (estado nuevo `{ estado: "noDisponible"; mensaje }` cuando
  `servicioDisponible` da falso), `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts` (503 con
  `{ estado: "noDisponible", mensaje }` y `Cache-Control: no-store`; la vista previa con token no cambia)
- Modify: `packages/cms-client/src/cliente.ts` (`SitioNoDisponible extends ErrorCms` con `mensaje`; `obtenerSitio` la lanza
  ante un 503 con ese cuerpo, validado con Zod; misma firma), su exportación
- Create: `packages/secciones/src/basicos/SitioNoDisponible.tsx` (el mensaje en un `<main>` centrado, fondo y texto de la
  paleta neutra del paquete, sin cabecera ni pie, sin ningún texto propio), su exportación por `./basicos`
- Modify: la página de cada sitio (`sites/genericos/app/...`, `sites/influencers/sabrina/app/page.tsx`,
  `sites/perfumerias/casa-benitez/app/page.tsx`): atrapan `SitioNoDisponible`, dibujan el componente, `robots: noindex` y
  responden 503 (con `unstable_rethrow` para no tragar `notFound`)
- Test: `apps/cms/tests/integracion/cobros/sitio-no-disponible.test.ts`, `packages/cms-client/tests/cliente.test.ts`,
  `packages/secciones/tests/sitioNoDisponible.test.tsx`, un test por sitio

**Interfaces:**
- Produces: `class SitioNoDisponible extends ErrorCms { readonly mensaje: string }`.

- [ ] **Step 1: Tests, en rojo** (Foco 6 entero):
  - `un sitio pausado responde 503 con el texto del parámetro y ningún campo del contenido` (se compara la respuesta entera).
  - `un sitio pagado nunca responde 503` (activa y en gracia) y `uno de cortesía tampoco`.
  - `la vista previa con token sirve el borrador de un sitio pausado`.
  - `cambiar el parámetro cambia el texto de la página neutra`.
  - `obtenerSitio lanza SitioNoDisponible con el mensaje ante un 503 de ese cuerpo, y ErrorCms ante otro 503`.
  - `SitioNoDisponible no escribe ningún texto propio` (el test de textos del paquete lo cubre) y `no nombra ninguna fuente`.
  - En cada sitio: `con el CMS respondiendo noDisponible, la página muestra el mensaje y no la cabecera del sitio`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** devolver 200 con el contenido a un sitio pausado; que el 503 lleve `ajustes`; que la vista
  previa también responda 503.
- [ ] **Step 6: Comparación de Sabrina** (procedimiento del proyecto 4): con su clienta en cortesía, «Pasa» a 1440 y a 390.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): página neutra para un sitio sin servicio`

---

## Fase 2: el proveedor y los avisos

### Task 9: Puertos, adaptador falso, elección del proveedor y sucesos

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/cobros/puertos.ts` (sección 4 del diseño), `adaptadores/falso.ts`, `proveedor.ts`, `eventos.ts`
- Create: `apps/cms/tests/soporte/cobros.ts` (`proveedorFalso()`, `correoEnMemoria()`, `relojFijo(iso)`, `dependenciasDePrueba()`)
- Modify: `apps/cms/vitest.config.ts` o la preparación global (fija `PROVEEDOR_DE_PAGOS=falso` y un `MP_SECRETO_DE_AVISOS` de
  prueba)
- Test: `apps/cms/tests/unitarios/cobros/falso.test.ts`, `proveedor.test.ts`, `eventos.test.ts`

**Interfaces:**
- Produces: los tipos del puerto (`PedidoDeDebito`, `DebitoCreado { id; urlDePago }`, `EstadoDelDebito { id; estado;
  referencia; monto }`, `CobroDelDebito { id; idDelPago: string | null; estado }`, `PedidoDeCobroUnico { referencia; titulo;
  monto; cuotasMaximas; venceEl; urlDeRetorno; correoDelPagador }`, `LinkDePago { id; urlDePago }`, `PagoDelProveedor { id;
  estado: string; referencia: string | null; idDelDebito: string | null; monto: Pesos; fecha: Date }`, `AvisoCrudo { consulta:
  URLSearchParams; cabeceras: Headers; cuerpo: string }`, `AvisoVerificado { topico; idDelRecurso; idDeLaPeticion; cuerpo }`).
- Produces: `class ProveedorFalso implements ProveedorDePagos` con `simularPago(referencia, estado, opciones?: { monto?; fecha? })
  : PagoDelProveedor`, `avisoFirmadoDe(pago | debito, topico): AvisoCrudo` (firma como Mercado Pago con el secreto de
  prueba), `fallarLaProximaLlamada(metodo)`, `llamadas` (registro para los tests).
- Produces: `dependenciasDeCobros(payload): DependenciasDeCobros` (DP9) y `elegirProveedor(entorno): ProveedorDePagos`.
- Produces: `alSuceder(oyente)`, `avisarSuceso(suceso, req)` (corre los oyentes después de confirmada la transacción; un
  oyente que lanza queda en el log y los demás corren).

- [ ] **Step 1: Tests, en rojo:** `sin PROVEEDOR_DE_PAGOS se elige el falso`; `con mercadoPago y sin los dos secretos se
  elige el falso`; `en producción con el falso el CMS no arranca` (`elegirProveedor` lanza);
  `la corrida de tests nunca ve PROVEEDOR_DE_PAGOS=mercadoPago`; `el falso firma sus avisos como Mercado Pago` (la verifica la
  función de la tarea 11: hasta entonces el test queda `todo` y se enciende en la 11); `un oyente que falla no impide los
  otros`; `un suceso no corre si la transacción se deshizo`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** elegir Mercado Pago solo con el token; avisar el suceso antes de confirmar.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): puerto del proveedor de pagos y adaptador falso`

---

### Task 10: El adaptador de Mercado Pago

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
- `crearCobroUnico` manda `items` (uno, `quantity: 1`, `unit_price: monto`, `currency_id: "ARS"`), `payment_methods.installments`,
  `external_reference`, `notification_url`, `back_urls`, `expires: true` con `date_of_expiration`.
- Errores: un 4xx o 5xx o un tiempo agotado lanza `ErrorDelProveedor(operacion, estadoHttp)` con el mensaje `Mercado Pago no
  respondió. Probá de nuevo en unos minutos.`; el detalle (sin el token ni el cuerpo con datos del pagador) va al log con
  `sinSecretos()`.

- [ ] **Step 1: Tests, en rojo:** por cada método, `arma la llamada como dice la documentación` (URL, método, cabeceras, cuerpo
  exactos) y `lee la respuesta de ejemplo`; `un POST lleva X-Idempotency-Key y un GET no`; `una respuesta con un campo que falta
  falla con ErrorDelProveedor`; `un 500 y un tiempo agotado dan ErrorDelProveedor con el mensaje de la tabla`; `ningún mensaje
  de error ni línea del log contiene el token` (se busca el token en todo lo capturado); `el fetch de los tests lanza ante una
  URL que no está en su tabla` (salvaguarda: ningún test sale a la red).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar `X-Idempotency-Key`; registrar las cabeceras sin `sinSecretos()`; aceptar un
  `transaction_amount` que no es número.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): adaptador de Mercado Pago sin SDK`

---

### Task 11: La firma y la ruta de avisos

**Juicio:** integración, de riesgo alto (seguridad).

**Files:**
- Create: `apps/cms/src/cobros/adaptadores/mercadoPago/firma.ts`, `apps/cms/src/app/api/cobros/avisos/mercado-pago/route.ts`,
  `apps/cms/src/cobros/servicios/guardarAviso.ts`
- Modify: `apps/cms/src/lib/rateLimit.ts` (tope por llamada, opcional, 60 por omisión: DP11)
- Test: `apps/cms/tests/unitarios/cobros/firma.test.ts`, `apps/cms/tests/integracion/cobros/ruta-de-avisos.test.ts`

**Interfaces:**
- Produces: `verificarFirma(aviso: AvisoCrudo, secreto: string, ahora: Date): AvisoVerificado | null` (manifiesto
  `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`, HMAC-SHA256, `timingSafeEqual`, ventana DP10). La usan
  `ProveedorMercadoPago.verificarAviso` y `ProveedorFalso.verificarAviso`.
- Produces: `guardarAviso(payload, aviso: AvisoVerificado): Promise<{ id: number; nuevo: boolean }>` (inserta con su
  transacción; repetido, `nuevo: false`).
- La ruta: límite (120 por minuto), cuerpo hasta 16 KB (413), verificación, guardado, 200; `after(() =>
  procesarAvisosPendientes(...))` (la función llega en la tarea 12: hasta entonces la ruta solo guarda).

- [ ] **Step 1: Tests, en rojo:**
  - `el vector de la ayuda 51017 verifica` (armado con `openssl dgst -sha256 -hmac` y pegado en el test).
  - Foco 1 entero contra la ruta, con el adaptador falso: cinco casos de 401 sin ninguna fila nueva.
  - `un aviso válido responde 200 y deja una fila recibida`; `el mismo aviso dos veces deja una fila`.
  - `si la base no puede guardar, responde 500` (base cerrada en el test).
  - `un cuerpo de más de 16 KB responde 413 sin verificar`.
  - `la respuesta no dice por qué se rechazó` (los 401 tienen el mismo cuerpo).
  - Se enciende el test `todo` de la tarea 9.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** comparar con `===`; no pasar `data.id` a minúsculas; quitar la ventana de tiempo; contestar
  200 antes de guardar; guardar los avisos con firma inválida.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): ruta de avisos de Mercado Pago con firma`

---

### Task 12: Procesar un aviso

**Juicio:** integración, de riesgo alto (dinero, concurrencia).

**Files:**
- Create: `apps/cms/src/cobros/servicios/candado.ts` (DP6), `procesarAviso.ts`, `aplicarPagoGuardado.ts`
- Modify: `apps/cms/src/app/api/cobros/avisos/mercado-pago/route.ts` (el `after`)
- Test: `apps/cms/tests/integracion/cobros/procesar-aviso.test.ts`

**Interfaces:**
- Consumes: `aplicarPago`, `calcularEstado` (tarea 2), `ProveedorDePagos` (9), `avisarSuceso` (9).
- Produces: `procesarAviso(payload, id: number, deps): Promise<"procesado" | "ignorado" | "fallido">`;
  `procesarAvisosPendientes(payload, deps, opciones?: { antiguedadMinimaMs?: number; maximo?: number }): Promise<number>`;
  `aplicarPagoDelProveedor(req, pago: PagoDelProveedor, fuente: "aviso" | "conciliacion", deps): Promise<void>` (la que usa
  también la conciliación: candado, buscar por referencia o débito, crear o actualizar el cobro, extender, recalcular, abrir
  revisiones, sucesos); `abrirRevision(req, tipo, datos)` (sin repetir una abierta igual).

- [ ] **Step 1: Tests, en rojo** (Focos 2 y 3):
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
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** sacar el candado (el test en paralelo extiende dos veces); usar el cuerpo del aviso; escribir
  `aprobadoEn` en cada aprobado; marcar `procesado` fuera de la transacción.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): procesamiento idempotente de los avisos`

---

## Fase 3: los flujos

### Task 13: Precios públicos y cotizar (lo que consumen los proyectos 7 y 6)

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

- [ ] **Step 1: Tests, en rojo:** `los precios públicos son los de la lista vigente y avisan la próxima`; `no traen nada que no
  esté en el esquema` (respuesta entera comparada); `cotizar sin cupón da el precio de lista`; `con un cupón válido da el
  descuento y los períodos`; `con un cupón vencido, agotado, apagado o de otro plan da el mismo mensaje`; `un pedido con un
  monto lo ignora` (el cuerpo con `total: 1` da el precio de lista); `pasado el límite de 20 por minuto responde 429 con
  Retry-After`; `cms-client valida las dos respuestas con Zod`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** distinguir en el mensaje un cupón vencido de uno inexistente; leer un `total` del cuerpo.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): precios públicos y cotización`

---

### Task 14: Iniciar una suscripción y el estado de un pago (lo que consume el proyecto 6)

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/servicios/iniciarSuscripcion.ts`, `apps/cms/src/app/api/cobros/estado/[referencia]/route.ts`
- Modify: `packages/cms-client/src/cobros.ts` (`EstadoDelPagoSchema`, `consultarEstadoDelPago`)
- Test: `apps/cms/tests/integracion/cobros/iniciar-suscripcion.test.ts`, `estado-del-pago.test.ts`

**Interfaces:**
- Produces: `iniciarSuscripcion(req, pedido: PedidoDeSuscripcion, deps?): Promise<SuscripcionIniciada>` con los tipos de la
  sección 19 del diseño; `pedirDebito(req, suscripcion, deps, inicio?: Date)` (la usan esta tarea, la 15 al publicar y la 20 al
  cambiar el medio de pago).
- Produces: `GET /api/cobros/estado/<referencia>` con `{ estado }` solamente.

- [ ] **Step 1: Tests, en rojo:**
  - `una persona con cobros.administrar inicia una suscripción automática y recibe el link del débito`.
  - `el actor de sistema también; una persona de cliente, la Titular incluida, no` (`PermisoDenegado`).
  - `el monto sale de la lista vigente y el cupón` (con un cupón del 15 %: 25415 en el débito del falso).
  - `pedirlo dos veces igual devuelve el mismo link sin crear otro débito`; `con otra periodicidad cancela el pendiente y crea
    otro con intento 2 y otra clave de idempotencia`.
  - `el plan a medida se rechaza con su mensaje`; `una segunda suscripción viva se rechaza`.
  - `por transferencia devuelve los datos de Axs y un cobro pendiente que vence a las 72 horas`; `sin datos de transferencia se
    rechaza con su mensaje`.
  - `si Mercado Pago no responde, no queda ninguna suscripción a medias` (el falso falla: ninguna fila nueva).
  - `el estado de un pago dice esperandoPago, pagado, rechazado o vencido y nada más`; `una referencia que no existe da 404
    con el mismo cuerpo que el límite` y `pasa por el límite de peticiones`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** La suscripción y el pedido del débito: primero la fila en `pendiente` con `debito.intento`, después
  el proveedor con la clave DP5, y la fila se completa con el `id`; si el proveedor falla, la transacción se deshace.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aceptar `plan: "aMedida"`; no subir el intento al recrear; devolver el monto en el estado.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): iniciar una suscripción y consultar el estado del pago`

---

### Task 15: Cobros únicos: el diseño, los extras y la suscripción a medida al publicar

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
  diseño, 1 en los extras); `cobrarElDisenoPorTransferencia(req, clientaId, deps)` (las dos mitades; la primera con el peso de
  más); `comprarSeccionAdicional(req, deps)` (la clienta, con `cobros.pagar`).
- Produces: `disenoPagado(req, clientaId): Promise<boolean>`; `alPublicar(req, sitio, deps)`.

- [ ] **Step 1: Tests, en rojo:**
  - `el link del diseño ofrece hasta 3 cuotas` (en la llamada del falso) y `cambiar el parámetro de la lista lo cambia`.
  - `un extra «desde» con menos del mínimo se rechaza`; `un extra sin monto toma el de la lista`.
  - `las dos mitades de 300001 son 150001 y 150000`.
  - `al aprobarse una sección adicional, el cliente suma un lugar una sola vez` (el mismo pago dos veces).
  - `un sitio a medida sin el diseño pagado no se publica por primera vez, tampoco por el sistema`; `con el diseño pagado o las
    dos mitades, sí`; `una segunda publicación no mira el diseño`; `un sitio genérico no pide diseño`.
  - `la primera publicación de un sitio a medida pide el débito y fija el inicio`; `sin autorizarlo, a los 8 días el sitio está
    pausado`.
  - `la clienta sin cobros.pagar no compra una sección`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** sumar el lugar en cada aviso aprobado; dejar publicar sin el diseño al actor de sistema;
  tomar el monto del extra del cuerpo sin compararlo con el «desde».
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): diseño en cuotas, extras y suscripción al publicar`

---

### Task 16: Transferencias

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/cobros/servicios/transferencias.ts`, rutas `apps/cms/src/app/api/cobros/panel/transferencias/...`
  (informar, confirmar, rechazar)
- Test: `apps/cms/tests/integracion/cobros/transferencias.test.ts`

**Interfaces:**
- Produces: `informarTransferencia(req, cobroId, datos: string)` (`cobros.pagar`, el cobro de su cliente, `pendiente`; texto de
  1 a 300); `confirmarTransferencia(req, cobroId)` (`cobros.confirmarTransferencias`; pasa a `aprobado` y extiende con el mismo
  `aplicarPago` y candado; `fuente: "panel"`, `quien`); `rechazarTransferencia(req, cobroId, motivo)`;
  `crearCobroDeRenovacion(req, suscripcion, deps)` (la usa `cobros:avanzar`; no crea otro si ya hay uno para ese período).

- [ ] **Step 1: Tests, en rojo:** `informar no extiende nada`; `confirmar extiende un período y activa`; `confirmar dos veces
  extiende una`; `confirmar un cobro rechazado se rechaza`; `una persona de cliente no confirma` y `cobros.administrar sin
  confirmarTransferencias tampoco`; `una clienta no informa una transferencia de otro cliente` (403 sin cambio); `la
  renovación no se crea dos veces para el mismo período`; `el historial del cobro dice quién confirmó`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Rutas con Zod y `exigir`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** confirmar con `cobros.administrar`; buscar el cobro sin filtrar por el cliente de la
  persona; extender al informar.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): transferencias informadas y confirmadas`

---

### Task 17: Correos de cobros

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

- [ ] **Step 1: Tests, en rojo:** `un cobro fallido manda cobroFallido con el monto y el fin de la gracia`; `el mismo suceso dos
  veces manda un correo`; `la Editora no recibe correos de cobros`; `los correos de Axs van a correoDeAvisosDeAxs y sin él no
  se mandan`; `si el envío falla, el cobro no se deshace y no se reintenta`; `cambiar el asunto en los parámetros cambia el
  correo`; `ningún correo lleva datos de la tarjeta ni el motivo técnico del rechazo`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** enviar antes de insertar la fila; elegir destinatarios por el perfil Titular.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): correos de cobros sin repetir`

---

### Task 18: `cobros:avanzar`: la secuencia de impago, renovaciones, aumentos y reportes

**Juicio:** integración, de riesgo alto (fechas y lo que ve el público).

**Files:**
- Create: `apps/cms/src/scripts/cobros/avanzar.ts`, `apps/cms/src/cobros/servicios/avanzar.ts`, `aumentos.ts`, `reportes.ts`
- Modify: `apps/cms/package.json` (`cobros:avanzar`, DP8)
- Test: `apps/cms/tests/integracion/cobros/avanzar.test.ts`, `aumentos.test.ts`, `reportes.test.ts`

**Interfaces:**
- Produces: `avanzar(payload, deps): Promise<ResumenDeAvanzar>` (por cada suscripción viva, con su candado: recalcula el estado,
  agrega al historial si cambió, manda el correo del paso, abre `contenidoParaBorrar` al llegar a `vencida` y
  `avisoDeBorrado` antes; crea las renovaciones por transferencia; aplica cambios de plan pendientes (D21); el día 1, los
  resúmenes; los lunes, el de Axs). `aplicarAumentos(payload, deps)`: avisos de una lista próxima a cada suscripción afectada,
  y el día de vigencia, `monto` nuevo y `cambiarMontoDeSuscripcion` antes del próximo cobro; cupones sin períodos al precio
  sin cupón.

- [ ] **Step 1: Tests, en rojo:**
  - `con el reloj en el día 8 después del vencimiento, la suscripción pasa a pausada y manda sitioPausado una vez` (correrlo dos
    veces el mismo día no cambia nada la segunda).
  - `abre contenidoParaBorrar al vencer la conservación y avisa diasDeAvisoAntesDeBorrar días antes`; `nunca borra un contenido`.
  - `una lista con vigenteDesde dentro de 30 días avisa a cada clienta con su precio de hoy y el nuevo` y `el día de vigencia
    cambia el monto de cada débito automático`; `una anual cambia en su renovación`; `una cortesía no se toca`; `un débito
    pausado abre una revisión en lugar de fallar`.
  - `un cupón de tres períodos pasa al precio sin cupón después del tercero, con finDelDescuento`.
  - `el resumen mensual dice cuántas veces publicó y cuántos productos cambió en el mes`.
  - `dos corridas a la vez no se pisan` (la segunda espera el candado y no repite nada).
  - `--ahora no se acepta con NODE_ENV=production`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** usar el estado guardado en lugar de `calcularEstado`; aplicar el aumento a las cortesías;
  sacar el candado de la corrida.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): secuencia de impago, aumentos y reportes`

---

### Task 19: `cobros:conciliar`

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/scripts/cobros/conciliar.ts`, `apps/cms/src/cobros/servicios/conciliar.ts`
- Modify: `apps/cms/package.json` (`cobros:conciliar`)
- Test: `apps/cms/tests/integracion/cobros/conciliar.test.ts`

**Interfaces:**
- Consumes: `procesarAvisosPendientes`, `aplicarPagoDelProveedor` (12).
- Produces: `conciliar(payload, deps): Promise<{ avisosReprocesados; pagosNuevos; revisionesAbiertas }>` (sección 10 del
  diseño, con el candado de la corrida).

- [ ] **Step 1: Tests, en rojo** (Foco 3):
  - `un pago aprobado que nunca avisó se aplica` y `extiende un período`.
  - `un aviso fallido se reprocesa y queda procesado`.
  - `correr la conciliación dos veces no cambia nada la segunda`.
  - `dos pagos aprobados del mismo período abren cobroDuplicado` (el caso del cambio de medio de pago).
  - `un pago aprobado con una referencia nuestra sin cobro abre pagoSinCobro`.
  - `un débito con otro monto abre montoDistinto`.
  - `la conciliación nunca crea un cobro en el proveedor ni devuelve dinero` (las llamadas del falso son solo de lectura).
  - `conciliar mientras se procesa un aviso del mismo pago deja un cobro` (Foco 2).
  - `el resumen no lleva datos de la clienta`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** aplicar los pagos sin `aplicarPagoDelProveedor` (con otra forma); no buscar duplicados;
  sacar el candado.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): conciliación con Mercado Pago`

---

## Fase 4: panel y cierre

### Task 20: El panel de la clienta: «Suscripción» y la franja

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
  accion } | null` (pura); `cambiarMedioDePago(req, deps)` (D34, con `pedirDebito` y `inicio = pagadoHasta`).

- [ ] **Step 1: Tests, en rojo:** `la vista exige cobros.ver` (`exigirVista`, con `next/navigation` simulado); `solo se ve en
  el espacio de un cliente`; `muestra el plan, el monto, hasta cuándo está pagado y el historial en palabras`; `sin cobros.pagar
  no ofrece pagar`; `la franja sale en gracia, pausada y vencida con el texto del parámetro`; `sin cobros.ver la franja dice
  solo que avise a quien administra`; `volver del checkout muestra «Estamos esperando la confirmación de Mercado Pago» hasta que
  entra el aviso`; `cambiar el medio de pago crea un débito que empieza en pagadoHasta`; `ningún texto sale escrito en el
  componente`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Sigue `docs/anti-ia-principios.md` en lo que vale para el panel y los estilos del panel.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** que la vista no llame `exigirVista`; ofrecer «Pagar» sin `cobros.pagar`; dar por pagado al
  volver del checkout.
- [ ] **Step 6: Prueba a mano en el navegador** (CMS en 3101, base `axs_verif_panel_cobros`, adaptador falso): una clienta en
  gracia ve la franja, toca «Pagar ahora», el adaptador falso simula el pago aprobado y la franja se va. Capturas en
  `.superpowers/sdd/capturas/cobros/20/`.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): suscripción del cliente y franja de cobros`

---

### Task 21: Baja, arrepentimiento y descarga del contenido

**Juicio:** integración, de riesgo alto (dinero y datos de la clienta).

**Files:**
- Create: `apps/cms/src/cobros/servicios/baja.ts`, `descarga.ts`, rutas `apps/cms/src/app/api/cobros/panel/baja/...`,
  `.../arrepentimiento`, `.../descarga`
- Modify: `apps/cms/src/panel/vistas/Suscripcion.tsx` (los dos botones con su confirmación y la descarga)
- Test: `apps/cms/tests/integracion/cobros/baja.test.ts`, `descarga.test.ts`

**Interfaces:**
- Produces: `darDeBaja(req, { nombreDelSitio; motivo? }, deps)` (`cobros.darDeBaja`; cancela el débito ya; `bajaPedidaEn`);
  `deshacerLaBaja(req, deps)` (antes de `pagadoHasta`; débito nuevo con inicio en esa fecha); `arrepentirse(req, deps)` (dentro de
  `diasDeArrepentimiento` desde el primer pago; débito cancelado, `dadaDeBaja` ya, revisión `reembolsoPedido` con el monto);
  `contenidoParaDescargar(req, clientaId): Promise<object>` (`cobros.ver`; textos publicados y del borrador, archivos con su
  dirección pública, productos; nada de otro cliente ni de cobros).

- [ ] **Step 1: Tests, en rojo:** `la baja sin el nombre exacto del sitio se rechaza con su mensaje`; `la baja cancela el débito
  en el momento y el sitio sigue hasta pagadoHasta`; `después pasa a dadaDeBaja y seBorraDesde es pagadoHasta más 60 días`;
  `deshacer la baja antes del fin crea un débito con inicio en pagadoHasta`; `arrepentirse el día 10 vale y el 11 no` (a las 23:59
  y a las 00:00 de Argentina); `arrepentirse abre reembolsoPedido con el monto y baja el sitio en el momento`; `la Editora no da de
  baja`; `la descarga trae los textos y las direcciones de sus fotos y nada de otro cliente`; `la descarga no trae cobros ni
  datos de las personas`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** cancelar el débito recién en `pagadoHasta`; contar el arrepentimiento desde la creación y no
  desde el pago; descargar sin filtrar por el cliente.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(cobros): baja online, arrepentimiento y descarga del contenido`

---

### Task 22: El panel de Axs: «Cobros», la ficha y «Para revisar»

**Juicio:** diseño (pantallas del panel) e integración (acciones).

**Files:**
- Create: `apps/cms/src/panel/vistas/Cobros.tsx`, `FichaDeSuscripcion.tsx`, `ParaRevisar.tsx`, `apps/cms/src/panel/datos/cobros.ts`,
  rutas `apps/cms/src/app/api/cobros/panel/axs/...` (crear suscripción, cortesía, cobro de diseño o extra, cambio de plan,
  factura, reembolso hecho, resolver revisión)
- Modify: `apps/cms/src/panel/menu.ts` («Cobros» y «Para revisar» en el espacio Axs, con el número de revisiones abiertas),
  el inicio de Axs (la tarjeta de la sección 12 del diseño), `apps/cms/src/panel/textos.ts`, `apps/cms/payload.config.ts`
- Test: `apps/cms/tests/integracion/panel/cobros-de-axs.test.ts`

**Interfaces:**
- Produces: `listaDeSuscripciones(req, filtro)`, `fichaDeSuscripcion(req, id)`, `revisionesAbiertas(req)`; cada acción, un
  endpoint con Zod que llama el servicio de su tarea (14, 15, 16, 7) o, para el cambio de plan, `programarCambioDePlan(req, id,
  { plan; periodicidad })` (D21), `anotarFactura(req, cobroId, texto)`, `marcarReembolso(req, revisionId, nota)`,
  `resolverRevision(req, id, nota)`.

- [ ] **Step 1: Tests, en rojo:** `las tres vistas exigen cobros.administrar y solo existen en el espacio Axs`; `la lista filtra
  por estado y cuenta cada uno`; `la ficha muestra el historial y los cobros`; `crear una suscripción desde la ficha devuelve el
  link`; `pasar a cortesía pide motivo y queda en el historial`; `confirmar una transferencia desde la ficha exige
  confirmarTransferencias`; `anotar la factura no cambia el estado del cobro`; `resolver una revisión guarda quién y cuándo`;
  `el menú muestra cuántas revisiones hay abiertas`; `una persona de Axs sin cobros.administrar no ve Cobros`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** una vista sin `exigirVista`; la cortesía sin motivo; el cambio de plan aplicado en el
  momento.
- [ ] **Step 6: Prueba a mano en el navegador** (como la 20): el Dueño de Axs crea la suscripción de un cliente de prueba, confirma
  su transferencia y resuelve una revisión. Capturas en `.superpowers/sdd/capturas/cobros/22/`.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): cobros, ficha de la suscripción y revisiones de Axs`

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
- [ ] **Step 2: Débito mensual con tarjeta de prueba `APRO`:** iniciar, abrir el link con la compradora de prueba, autorizar;
  observar el aviso con firma válida, el cobro aprobado, la suscripción activa y el período.
- [ ] **Step 3: Rechazo:** con el titular de rechazo de las tarjetas de prueba; observar `cobroFallido` y la gracia.
- [ ] **Step 4: Diseño en cuotas:** un cobro de diseño con Checkout Pro; observar que el checkout ofrece como mucho 3 cuotas.
- [ ] **Step 5: Aviso repetido:** reenviar un aviso desde el simulador del panel de la aplicación; observar una sola fila.
- [ ] **Step 6: Conciliación:** apagar el túnel, pagar otro cobro, prenderlo y correr `cobros:conciliar`; observar el pago aplicado.
- [ ] **Step 7: Cambio de monto y cancelación:** `cobros:avanzar` con una lista nueva y `--ahora` en su fecha; observar el monto en
  el débito; dar de baja y observar el débito cancelado.
- [ ] **Step 8: Reglas rotas a propósito** sobre una copia del repo (CLAUDE.md, permisos y contenido público): quitar `campoClienta`
  de `cobros`, aceptar una firma vencida, dejar que `servicioDisponible` lea el estado guardado, dar `cobros.ver` sin reservar;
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

- [ ] **Step 1: Escribir.** El cierre lista lo verificado (suite, prueba de la 23, reglas rotas), lo diferido (adaptador de
  correo, programación de comandos, visitas y disponibilidad, cuenta verificada: proyecto 8) y las decisiones a confirmar.
- [ ] **Step 2: Comprobar** que ningún documento nombra un secreto, una cuenta de prueba ni un correo real, y que no hay em-dash
  en lo nuevo.
- [ ] **Step 3: Suite completa, `pnpm typecheck`, `pnpm lint`, `pnpm --filter @axs/cms build` y commit.**
  `docs(suscripciones-y-cobros): cierre del proyecto 5`
