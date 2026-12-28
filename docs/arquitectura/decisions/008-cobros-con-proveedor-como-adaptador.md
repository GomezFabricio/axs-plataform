# ADR-008: Los cobros pasan por un puerto de proveedor de pagos, con Mercado Pago como adaptador

**Fecha:** 2026-12-28
**Estado:** aceptado. Las decisiones que Fabricio todavía tiene que confirmar están al final.
**Cambio origen:** `2027-01-feat-suscripciones-y-cobros`
**Nota de numeración:** el plan de la tarea 24 llamaba a este documento `006-cobros-con-proveedor-como-adaptador.md`; el 006 y el
007 ya los ocupan los ADR de productos y de material de lujo, así que lleva el 008.

## Contexto

El ingreso del negocio es la suscripción (sección 5 de `docs/modelo-de-negocio.md`). El proyecto 5 la cobra por débito automático
con Mercado Pago, por transferencia que Axs confirma y por cobros únicos (el diseño del plan a medida y los extras). Lo que sale mal
en un sistema de cobros es caro y difícil de ver: cobrar dos veces, extender dos veces el servicio, perder un aviso de pago, o que
un débito viejo siga cobrando sin que nadie lo sepa. Además, el proveedor puede cambiar (Mercado Pago es el primero, no el único
posible) y la suite de tests no puede cobrar de verdad nunca.

## Decisión

1. **Un puerto, `ProveedorDePagos`** (`apps/cms/src/cobros/puertos.ts`), y dos adaptadores: el de Mercado Pago
   (`cobros/adaptadores/mercadoPago/`) y uno falso para los tests (`cobros/adaptadores/falso.ts`). Todo el dominio y los servicios
   hablan con el puerto; ninguno nombra a Mercado Pago. `elegirProveedor` lee `PROVEEDOR_DE_PAGOS` y falla en producción si le
   toca el falso. La suite usa siempre el falso; los tests del adaptador de Mercado Pago usan un `fetch` inyectado que lanza ante
   cualquier URL que no esté en su tabla, así que ninguna prueba hace una llamada real. La única llamada real es la prueba manual
   de la tarea 23, con cuentas de prueba de Fabricio.
2. **Sin el SDK de Mercado Pago:** `fetch` y Zod (D24). Cada respuesta se valida en el borde, las credenciales viven solo en el
   entorno y todo texto que sale a un log pasa por `sinSecretos()`. Son nueve llamadas, la firma de los avisos se escribe igual y cada
   dependencia es una revisión más cada dos semanas. El costo: si Mercado Pago cambia un campo, Zod falla fuerte y la
   conciliación lo muestra.
3. **Débito sin plan, uno por suscripción** (D4, D47, D48). Cada suscripción pide su propio débito (`preapproval` sin plan
   asociado): con un plan, cambiar su monto pisa el de todas sus suscripciones, y eso choca con los cupones de distinta duración
   y con el aviso de aumento por clienta. La suscripción lleva la **lista de todos los débitos
   pedidos y uno solo vigente**; pedir otro agrega una fila y pasa el anterior a `cancelando`, y la cancelación se repite hasta que
   entra. Un cobro de un débito que no es el vigente no extiende el servicio: abre la revisión `cobroDuplicado`. Un período
   automático es un cobro del débito, no un pago: se identifica por `idDelCobroDelDebito`, y el `idDelPago` es el último intento.
   Todo flujo que pide otro débito pasa por `cancelarDebitoAnterior`: nadie escribe esa lista de otra forma (D47).
4. **El libro de avisos** (D28, D29, D49, D53). Cada aviso de Mercado Pago se guarda en `avisos-de-pago` **antes de contestar**,
   con la firma ya verificada, y se procesa después; una base que no puede guardarlo contesta 500 y Mercado Pago reintenta. Todo
   dato se relee del proveedor (el tópico del aviso no está firmado y solo dice qué consultar), la consulta va **fuera de la
   transacción** y el candado de Postgres por suscripción se toma después (`conCandado`, `pg_advisory_xact_lock`): nunca se llama
   al proveedor con una transacción abierta. El mismo aviso dos veces deja una sola fila, un solo cobro y el período extendido una
   vez. La conciliación (`cobros:conciliar`) es la red: mira cada débito no cancelado, encuentra los pagos que nunca avisaron, repite
   las cancelaciones y entrega los sucesos pendientes. Los sucesos hacia afuera (`suscripcionActivada`, etc.) pasan por una
   bandeja de salida (`sucesos-pendientes`) con entrega al menos una vez, para que ningún oyente que falle pierda un suceso.
5. **Los libros no se reescriben.** `cobros`, `avisos-de-pago` y `cambios-de-parametros` no se borran ni se editan, tampoco con
   `overrideAccess` ni por el actor de sistema; borrar el contenido de un cliente lo deja anonimizado y conserva todos sus cobros.
6. **Las transiciones de estado las escribe un solo lugar:** `cobros:avanzar`. El estado que decide si el sitio sale al público se
   calcula con el reloj en cada visita (`servicioDisponible`) y no se lee del guardado; así un día que pasó cuenta aunque nadie haya
   corrido el comando.

### Lo que dejó la lección del actor de sistema (D86)

En un servidor de Next las rutas de la API y las páginas del panel cargan cada módulo por separado. El actor de sistema se
reconoce **por referencia** y nunca por su forma (un objeto con el mismo `id` y correo, una persona guardada con id 0 o lo que
llega en un JSON no es el actor). Eso es lo correcto, y a la vez se rompía en vivo: `conCandado` ponía el actor de la copia de la
ruta, y los hooks que registró la configuración al arrancar Payload comparaban contra el de otra copia. Resultado: toda escritura del sistema que venía de una ruta se
negaba con `PermisoDenegado` («Ya transferí» respondía 500), y la ruta de avisos de Mercado Pago no podía guardar ningún aviso.
Los tests no lo veían porque corren en un solo grafo de módulos. Se encontró probando en un navegador y con un servidor Next real.

La regla que queda para el resto del CMS:

- **Lo que se reconoce por identidad vive una vez por proceso.** El actor es un único objeto congelado guardado en
  `globalThis[Symbol.for("axs.actorDeSistema")]` como propiedad no escribible ni configurable; las copias lo leen. Se lee solo la
  propiedad propia (no la cadena de prototipos) y si hay una propia que no cumple, el módulo no carga: falla cerrado. Una clave
  `Symbol` no viaja en un JSON ni en una petición, así que una petición no puede traerlo.
- **Una identidad que cruza copias se reconoce por una marca, no por el prototipo ni por el nombre.** `ErrorDelProveedor` usa
  `Symbol.hasInstance` con una clave de `Symbol.for`; lo mismo `PermisoDenegado` y `ReglaIncumplida`. Un error con el mismo nombre
  o con los mismos campos no es un error del proveedor.
- **El estado compartido va igual.** Los cubos del limitador de pedidos viven en `globalThis[Symbol.for("axs.rateLimit")]`: con un
  `Map` por copia, el tope de 200 cupones fallidos por hora valía el doble.
- **Un test carga el módulo dos veces** (`vi.resetModules()`) y comprueba que las dos copias reconocen al actor, y que una copia
  del objeto, uno con el mismo id y correo y lo que llega en un JSON siguen sin serlo. Reconocerlo por su forma es justo lo que no
  se hace: la rotura a propósito de la tarea 23 lo prueba.
- Queda comparado por identidad entre copias, a propósito, `instanceof` de las clases de Payload y `SinListaVigente` y
  similares que se lanzan y se miran dentro de la misma llamada de servicio.

## Consecuencias

- Cambiar de proveedor es escribir otro adaptador y elegirlo por el entorno. El dominio, los servicios y los tests no cambian.
- Lo que cuesta: un sistema de cobros más grande que un SDK con un par de llamadas. A cambio, cada regla de dinero tiene su test
  y su rotura a propósito, y ningún camino cobra de más sin dejar una revisión.
- **Nada corre solo todavía.** `cobros:conciliar` y `cobros:avanzar` son comandos de servidor y los programa el proyecto 8. No se
  cobra de verdad antes (D44).
- El adaptador de correo real, `URL_DEL_SITIO_DE_AXS` en el CMS, `PROXIES_DE_CONFIANZA` y la guarda de producción de
  `elegirProveedor` enganchada al arranque quedan para el proyecto 8.
- Quien consuma los sucesos (el alta, proyecto 6) tiene que ser idempotente: la entrega es al menos una vez.

## Decisiones que Fabricio todavía tiene que confirmar

La lista completa, de D66 a D90 y con una línea por decisión, está en el `## Cierre` del `README.md` del expediente. Las que
más pesan sobre este diseño son: D2 (un precio nuevo vale también para las que ya están suscriptas), D4 (un débito sin plan por
suscripción), D35 (Axs absorbe la comisión de Mercado Pago), D47 (un solo débito vigente) y D86 (el actor de sistema, uno por proceso).
