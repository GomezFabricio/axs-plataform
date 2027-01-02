# Suscripciones y cobros

**Tipo:** feat
**Estado:** construido y revisado tarea por tarea (2026-12-28), con la revisión final de la rama y su ola de arreglos (D91); falta la prueba en el modo de prueba de Mercado Pago, que hace
Fabricio con sus cuentas de prueba (tarea 23, pasos 1 a 7c). Diseño y plan escritos el 2026-12-20 y corregidos el mismo día con la
revisión independiente del diseño (22 hallazgos, D39 a D61) y con tres pedidos del diseño del proyecto 6 (B1 a B3, D62)
**Nivel de ceremonia:** Completo
**Estructural:** true (suma diez colecciones, siete permisos, un grupo de parámetros, cinco rutas públicas, dos comandos de
servidor, una regla de publicación y un aviso, y la página neutra de los sitios; cambia lo que responde el endpoint de
contenido y deja de borrar desde `clientas` una clienta con cobros)
**Rama:** `feat/suscripciones-y-cobros`, que sale de `feat/sitio-decants` (PR #10) y sería el PR #11 de la cadena: la cadena de
migraciones es lineal y la última anterior es `_decants_pasarela_nota`. El plan decía «la misma `feat/molde-marca-personal`» (D38):
la ejecución cambió de rama el 2026-12-27 (ver `decisiones.md`, D66, y el libro de la ejecución)
**Áreas afectadas:** `apps/cms/src/cobros/` (nueva), `apps/cms/src/collections/cobros/` (nueva),
`apps/cms/src/app/api/cobros/` (nueva), `apps/cms/src/permisos/`, `apps/cms/src/globals/Parametros.ts`,
`apps/cms/src/secciones/contrato/contenidoPublicado.ts`, `apps/cms/src/secciones/reglas/publicacion.ts`, `apps/cms/src/panel/`,
`apps/cms/src/scripts/cobros/`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`, `apps/cms/tests/`,
`packages/cms-client/src/cobros.ts` y `cliente.ts`, `packages/secciones/src/basicos/`, la página de cada sitio en `sites/`,
`docs/arquitectura/`, `docs/esquema.sql`

**Autoridad:** Fabricio delegó las decisiones de producto el 2026-12-20 («Tienes libertad de desicion, luego corregimos si
es necesario»). Cada decisión tomada así lleva la marca `[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]`, con su
razón y lo que cuesta si está mal (`decisiones.md`).

---

## Qué

El proyecto 5 de `docs/modelo-de-negocio.md` (sección 9): "Planes, extras, cupones, cobro automático y por transferencia,
secuencia de impago, reportes, panel de Axs."

- **Precios con fecha:** listas de precios que Axs carga desde el panel, con la historia de cada cambio y el aviso
  anticipado a las clientas. La lista inicial es la del modelo: genérico $29.900 por mes, a medida $49.900 por mes más
  $300.000 de diseño en hasta 3 cuotas, 20 % de descuento anual, y los cinco extras.
- **Cupones** de porcentaje o monto, por plan y periodicidad, para uno, varios o todos los períodos.
- **Cobro automático** con Mercado Pago: un débito por suscripción (tarjeta de crédito, de débito o dinero en cuenta), con la
  lista de todos los débitos pedidos y uno solo vigente, para que un débito viejo nunca cobre de más sin que se vea.
- **Transferencia:** la clienta informa, Axs confirma; el período se extiende solo, desde el día que informó, y mientras
  espera la confirmación el sitio sigue en el aire.
- **Cobros únicos:** el diseño del plan a medida (en cuotas de la tarjeta o en dos mitades por transferencia) y los extras.
- **Secuencia de impago:** gracia con el sitio andando, sitio pausado con la página neutra, contenido para borrar con aviso
  (lo borra una persona y la clienta queda anonimizada con su libro de cobros), baja voluntaria online y arrepentimiento,
  con un botón sin sesión para la primera pantalla del sitio de Axs (Resolución 424/2020).
- **Avisos y conciliación:** cada aviso de Mercado Pago con su firma verificada, guardado antes de contestar y procesado
  una sola vez (la consulta a Mercado Pago, fuera de la transacción); una conciliación cada hora que mira cada débito no
  cancelado, repite cancelaciones, completa lo que se cortó con la misma clave y entrega los sucesos pendientes.
- **Panel:** «Suscripción» para la clienta, «Cobros» y «Para revisar» para Axs.
- **Reportes:** un resumen mensual a la clienta y uno semanal a Axs.

## Por qué

El ingreso del negocio es la suscripción (modelo, sección 5) y se construye todo antes de publicar (sección 9). Los
proyectos 6 (alta con vista previa) y 7 (sitio de Axs) necesitan este para cobrar y mostrar precios.

## Alcance

**Entra:** el dominio de cobros, el puerto del proveedor con sus adaptadores de Mercado Pago y falso, las diez colecciones,
los permisos, los parámetros y su registro, las rutas públicas y las del panel, los dos comandos, la página neutra en los
tres sitios, las pantallas del panel, los correos (con `payload.sendEmail`), la prueba manual en el modo de prueba de Mercado
Pago y los documentos.

**No entra:** el formulario del alta, el sitio generado y los accesos (proyecto 6); el sitio de Axs (proyecto 7); el
adaptador de correo real, la programación de los comandos, el monitoreo de disponibilidad y las visitas (proyecto 8); la
facturación electrónica; los reembolsos automáticos; los cobros a visitantes y el Mercado Pago de la clienta.

## Lo que usan los proyectos 6 y 7

Detalle exacto en `diseño.md`, sección 19.

- **Proyecto 7 (sitio de Axs):** `GET /api/cobros/precios` y `obtenerPrecios()` de `@axs/cms-client` (planes, extras, montos,
  nombres y descripciones de la lista vigente, y si viene una lista nueva); `pedirArrepentimiento()` (`POST
  /api/cobros/arrepentimiento`) para el botón de arrepentimiento de su primera pantalla.
- **Proyecto 6 (alta):** `POST /api/cobros/cotizar` y `cotizar()` (precio con cupón); `iniciarSuscripcion(req, pedido)` dentro
  del CMS (devuelve el link del débito o los datos de la transferencia, idempotente); `GET /api/cobros/estado/<referencia>` y
  `consultarEstadoDelPago()` (para la pantalla de vuelta del checkout); `alSuceder(oyente)` con el suceso
  `suscripcionActivada` (para mandar los accesos; entrega al menos una vez desde una bandeja de salida, el oyente tiene que
  ser idempotente); `servicioDisponible(payload, clientaId)`.
- **Pedidos del proyecto 6 (B1 a B3, D62):** `informarTransferencia(req, cobroId, datos)` también con el actor de sistema; el
  `cobroId` en la variante de transferencia de `SuscripcionIniciada`; `descartarSuscripcionPendiente(req, suscripcionId)`,
  que cierra una pendiente que nadie autorizó y cancela su débito en Mercado Pago.

## Documentos

- `diseño.md`: el diseño, con las páginas de Mercado Pago en que se apoya (sección 2).
- `decisiones.md`: D1 a D62 (D39 a D61, las correcciones de la revisión; D62, los pedidos del proyecto 6).
- `tareas.md`: el plan de implementación, 26 tareas en cuatro fases (las 24 numeradas más la 21b y la 22b). De 26 a 39 horas;
  unas 38 realistas. Hechas y revisadas: la 1 a la 22b. La 23 tiene hecho solo el Paso 8; la 24 está cerrada en lo escrito.
- `prueba-en-modo-de-prueba.md`: las nueve reglas rotas a propósito (Paso 8, hecho) y los pasos 1 a 7c que hace Fabricio con sus
  cuentas de prueba, con lo que hay que observar en cada uno y las preguntas abiertas para Mercado Pago.
- `docs/arquitectura/decisions/008-cobros-con-proveedor-como-adaptador.md`: el ADR de este cambio (el puerto, sin SDK, débito
  sin plan, el libro de avisos y la lección del actor de sistema entre copias).

## Parámetros

Grupo `cobros` del global `parametros` (`diseño.md`, sección 17): `diasDeGracia` (7), `diasDeConservacion` (60),
`diasDeAvisoAntesDeBorrar` (7), `diasDeAvisoDeAumento` (30), `diasDeArrepentimiento` (10), `diasDeAvisoDeRenovacion` (5),
`horasDeUnLinkDePago` (72), `datosDeTransferencia`, `correoDeAvisosDeAxs`, `textoDelSitioNoDisponible`, `textosDeLaFranja` (una
por estado y, desde D91, la del débito sin autorizar) y el asunto y cuerpo de cada correo. Los valores del tope de intentos de un suceso
y de su espera (D91) están en el código (`cobros/eventos.ts`): son de la operación, no del negocio. Los precios y su descuento anual viven en `listas-de-precios`. Todo cambio queda en
`cambios-de-parametros`.

## Riesgos

- **Dinero:** cobrar dos veces o extender dos veces. Cada cobro extiende una vez (`aprobadoEn`), id del pago único, candado por
  suscripción, conciliación que busca duplicados.
- **Avisos falsos:** firma HMAC con ventana de tiempo, y el estado siempre consultado a Mercado Pago.
- **Avisos perdidos:** guardados antes de contestar; 500 si no se pudo; reproceso y conciliación.
- **Aislamiento:** dos colecciones nuevas con datos de cliente y permisos reservados.
- **Bajar un sitio pagado:** la migración de cortesía para las clientas de hoy y `servicioDisponible` probado en cada estado.
- **Un test que cobre de verdad:** la suite usa siempre el adaptador falso y el de Mercado Pago se prueba sin red.
- **Un débito viejo que sigue cobrando:** lista de débitos con uno vigente, cancelaciones repetidas y la revisión
  `cobroDuplicado`.
- **Un servicio terminado que revive:** `terminadaEn`; todo pago posterior abre un pedido de reembolso.

## Antes de cobrar en producción

Ninguna de estas condiciones la cumple este proyecto; las tiene que cumplir el proyecto 8 o Fabricio antes del primer cobro
real:

1. **El proyecto 8 programa `cobros:conciliar` (cada hora) y `cobros:avanzar` (cada día).** Sin ellos nada termina los
   cupones, aplica los aumentos, crea las renovaciones por transferencia, repite las cancelaciones de débitos ni recupera
   avisos perdidos. No se cobra de verdad antes (D44).
2. La cuenta de Mercado Pago de Axs con los datos del vendedor verificados (D36).
3. El adaptador de correo real (D26) y `PROXIES_DE_CONFIANZA`, `URLS_DE_RETORNO_PERMITIDAS` y `URL_DEL_SITIO_DE_AXS` en el
   entorno (D54, D60).
4. El botón de arrepentimiento en la primera pantalla del sitio de Axs (proyecto 7) y la consulta con un abogado sobre él y
   sobre la baja online (D14, D55).
5. La prueba en el modo de prueba de Mercado Pago (tarea 23) hecha, con D45 y D46 confirmadas.

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D2:** un precio nuevo vale también para las que ya están suscriptas, desde su próximo período y con 30 días de aviso.
2. **D10 y D11:** 7 días de gracia, 60 de conservación, y el contenido lo borra una persona de Axs, nunca el sistema; pausada,
   la clienta sigue con todo su panel.
3. **D14:** arrepentimiento de 10 días corridos desde el primer pago, con el reembolso hecho a mano por Axs. El plazo y el
   alcance sobre el diseño hay que confirmarlos con un abogado o contador.
4. **D35:** Axs absorbe la comisión de Mercado Pago (el precio publicado es el que paga la clienta).
5. **D6:** el anual se cobra de una vez por año, sin cuotas.

De la corrección del diseño, las que más conviene mirar: **D39** (una transferencia informada sostiene el sitio hasta que Axs
la confirme, y el período corre desde que se informó), **D41** (un pago automático tardío no rehace el débito: la clienta
paga unos días por adelantado y se le muestran), **D42** (borrar el contenido deja la clienta anonimizada) y **D56**
(Checkout Pro sin efectivo).

Para la tarea 23 hace falta que crees las dos cuentas de prueba y la aplicación de prueba. Lo que hay que cumplir antes de
cobrar de verdad está en «Antes de cobrar en producción».

## Cierre

Cerrado el 2026-12-28 en lo que se puede cerrar sin las cuentas de prueba de Fabricio. Las tareas 1 a 22b (con la 21b y la 22b)
están hechas, cada una con la revisión de un revisor independiente y sus rondas de corrección hasta quedar limpia. De la 23 está
hecho el Paso 8; los pasos 1 a 7c los hace Fabricio. Nada de esto está subido ni se cobra de verdad (D44).

La revisión final de toda la rama (`8019fdc`) no encontró ningún Critical y pidió dos arreglos antes de fusionar (I1: un cobro único
pagado después del fin de la suscripción se aplicaba; I2: un a medida recién publicado recibía «No pudimos cobrar») y cinco menores. Los
aplicó la ola final, en una sola pasada (D91).

### Lo verificado

- **La revisión final de la rama** corrió `pnpm test` completo y solo sobre `8019fdc`: exit 0, **5912 tests** verdes (cms-client 258,
  secciones 732, CMS 4324, genéricos 219, Sabrina 177, decants 202), sin timeouts ni «Unhandled»; `pnpm typecheck` y `pnpm lint`, exit 0.
- **Después de la ola final (D91):** `pnpm test` completo y solo, exit 0, **5939 tests** verdes (CMS 4351 en 232 archivos; los demás
  paquetes sin cambios), sin «Unhandled» y sin bases `axs_test_*` sueltas, ya con la suite en UTC (M4): ningún test se rompió por la zona.
  La primera corrida completa de la ola falló por timeouts de 30 segundos en tres archivos de migraciones (la tanda suma una migración y
  cada `down()` corre todas sus negativas) y por un test que pagaba un extra de un cliente sin suscripción, que ahora se devuelve: esos
  tres archivos tienen un tope de 120 segundos y el test, una suscripción viva. `pnpm typecheck` y `pnpm lint`, exit 0. Cada regla nueva
  se rompió a mano sobre el archivo, con un guion propio que restaura al terminar o al cortarse: las 23 roturas las notó la suite (el
  detalle está en el informe de la ola, `.superpowers/sdd/tareas-2027-01-feat-suscripciones-y-cobros/ola-final-report.md`).
- **La suite del CMS, completa y sola** (sin otra suite corriendo en paralelo, que agota los 30 segundos de los tests de
  migraciones): 4318 tests verdes con la tarea 22b, sin timeouts; typecheck y lint, limpios donde se corrieron en cada tarea. La mezcla del rediseño
  (D72) se verificó con la suite completa de todos los paquetes: cms 3492, cms-client 237, secciones 732, genéricos 219, Sabrina 177
  y decants 202 tests, en ese momento. Los demás paquetes no se volvieron a correr completos después de esa mezcla.
- **Reglas rotas a mano, tarea por tarea:** más de 500 roturas hechas y restauradas en las tareas 3 a 22b (cada test nuevo se
  valida rompiendo la regla que nombra) y, en la tarea 23, las nueve reglas de los focos de revisión sobre una copia del
  repositorio: `campoClienta` en `cobros`, firma que no coincide, `servicioDisponible` leyendo el estado guardado, `cobros.ver` sin
  reservar, un débito no vigente que extiende, `terminadaEn` ignorada, el actor de sistema reconocido por su forma (D86), el
  arrepentimiento llamado desde el `GET` y el tope de cupones fallidos contado después del `await`. Las nueve las notó la suite;
  la tabla con el test de cada una está en `prueba-en-modo-de-prueba.md`.
- **Migraciones con ida y vuelta** (aplicar, revertir y volver a aplicar) sobre bases `axs_verif_*` en cada tarea que creó una; todo
  `down()` con filas reales se niega sin tocar nada (D52).
- **El actor de sistema entre copias de un módulo (D86), verificado en vivo:** dentro de un servidor Next real, antes del arreglo la
  ruta de avisos de Mercado Pago no podía guardar ningún aviso (500) y «Ya transferí» y «Comprar una sección» respondían 500;
  después, 200 y el aviso procesado. Lo revisó además un verificador independiente (sin bloqueantes). Los tests solos no lo
  veían porque corren en un solo grafo de módulos; ahora uno carga dos copias.
- **Probado en un navegador:** el panel de la clienta («Pagar ahora» en gracia aprueba y la franja desaparece, tarea 20), el panel
  de Axs (tarea 22) y, en genéricos y Sabrina, un `next build && next start` con la caché de 60 segundos del sitio no disponible
  (tarea 8). Casa Benítez y decants se probaron solo con tests en esa tarea.

### Pendiente

- **La prueba en el modo de prueba de Mercado Pago (tarea 23, pasos 1 a 7c), con las cuentas de prueba de Fabricio.** Qué observar
  en cada paso y las preguntas abiertas para Mercado Pago están en `prueba-en-modo-de-prueba.md`. Hasta que se haga, D45 y D46 son
  propuestas y los puntos 4 y 5 de D74 (de qué campo sale la suscripción de un pago y el formato de las fechas) no están
  confirmados contra Mercado Pago.
- **El `next build` del CMS** (tarea 24, paso 3): la suite, el typecheck y el lint los corrió la revisión final, pero el build no se
  corrió fuera del CI, porque Next carga el `.env` de la carpeta.
- **El visto bueno de Fabricio** a las decisiones delegadas (abajo).

### Diferido al proyecto 8 o a Fabricio, antes del primer cobro real

- El **adaptador de correo real** (D26): sin él, ningún correo sale (un correo sin adaptador queda sin `enviadoEn`, sin reintento, y
  se manda una vez cuando lo haya).
- `URL_DEL_SITIO_DE_AXS` en el entorno del CMS: sin ella no sale ningún correo al cliente (D82).
- `PROXIES_DE_CONFIANZA`: sin ella, el límite de la ruta de contenido es un solo contador de 60 por minuto para todos y los de
  cobros usan una clave común (D54, D75, D88).
- **La guarda de producción** de `elegirProveedor` enganchada al arranque del CMS (hoy dispara en el primer uso de
  `dependenciasDeCobros`, para no romper `next build` en el CI, D73).
- **Programar `cobros:conciliar` (cada hora) y `cobros:avanzar` (cada día).** Sin ellos nada termina los cupones, aplica los
  aumentos, crea las renovaciones por transferencia, repite las cancelaciones ni recupera avisos perdidos (D44).
- **Keepalive TCP en el pool y los candados de sesión:** el candado de toda la corrida de `cobros:conciliar` es de sesión
  (`pg_try_advisory_lock`) y no anda detrás de pgbouncer en modo transacción; su cliente no tiene listener de `error`.
- **La caché de la CDN**, que vuelve a medirse con una delante (la de 60 segundos del sitio no disponible, D71; las fotos de un
  cliente borrado, D90).
- La cuenta vendedora de Mercado Pago verificada (D36); el botón de arrepentimiento en la primera pantalla del sitio de Axs (proyecto
  7) y la consulta con un abogado sobre él y sobre la baja online (D14, D55); el monitoreo de disponibilidad y las visitas.

### Decisiones «a confirmar por Fabricio», de D66 a D91

Las de D1 a D65 están marcadas igual en `decisiones.md` (las cinco que más conviene mirar, en «Para Fabricio»). De D66 en adelante,
una línea por cada decisión que lleva la marca; D72, D76, D77, D86 y D89 las tomó el controlador o el implementador sin esa marca.

- **D66:** las migraciones de cobros entran en la tanda; la negativa de cobros no cuenta las cortesías de la migración; el editor
  de perfiles muestra «Cobros», «Precios» y «Cupones» con cuatro columnas nuevas; las fábricas de los tests crean cada cliente con
  cortesía; «a medida» sale de la suscripción vigente; las advertencias de publicación no la frenan; borrar un cliente borra sus
  suscripciones sin cobros.
- **D67:** `cupones.editar` escribe pero no lee: quien solo lo tiene no ve la lista de cupones en el panel (propuesta: que la lectura
  pida también `cupones.editar`, o que el permiso pida `cobros.administrar`; lo mismo para `precios.editar`).
- **D68:** la marca `{codigo}` vale solo en `arrepentimientoPedido`; un cambio de parámetros o de una lista nunca va con
  `disableTransaction`; borrar una lista de precios que todavía no rige no deja entrada en el registro.
- **D69:** borrar un cliente se niega si tiene cobros, con un débito vivo o con sucesos sin entregar, y sin cobros borra sus
  suscripciones; ninguna suscripción se borra directo; una cortesía con motivo nulo cuenta como fila real en la negativa de la migración.
- **D70:** la advertencia «Este cliente no tiene suscripción» la ve solo quien tiene `cobros.ver` (la spec lo resolvió); un cliente
  con solo una suscripción dada de baja recibe una cortesía nueva en la migración.
- **D71:** un slug a medida pedido por la aplicación genérica muestra la página neutra y no el 404; la pestaña de Sabrina lleva
  un ícono dinámico (neutro sin servicio).
- **D73:** la guarda de producción de `elegirProveedor` falla en el primer uso y no al arrancar.
- **D74:** las formas del adaptador de Mercado Pago que la sección 4 no fijaba (puntos 4 y 5); se confirman en la tarea 23.
- **D75:** la ruta de avisos verifica la firma antes de mirar el límite y solo las firmas malas cuentan; sin `PROXIES_DE_CONFIANZA`
  la clave es una sola.
- **D78:** cotizar con un cupón que no vale responde `{ ok: false }` con un mensaje único; la lista siguiente se publica solo
  desde que se avisó; sin lista vigente, 503.
- **D79:** el correo del pagador y la dirección de vuelta se guardan en la suscripción; un 4xx de Mercado Pago al pedir un débito
  lo pasa a cancelado; los demás errores se reintentan con la misma clave.
- **D80:** un cliente de cortesía no puede comprar un extra; un cobro único siempre usa el intento 1; publicar no anuncia
  `suscripcionActivada` (lo hace el primer pago); el pagador de la compra sale de la suscripción viva.
- **D81:** el sistema no confirma ni rechaza una transferencia; lo informado no se corrige; informar no recalcula el estado
  guardado; Axs no puede confirmar una transferencia que el cliente no informó.
- **D82:** un envío fallido no se reintenta; el pago del diseño y de un extra no manda correo; el motivo de la baja como marca del correo
  de baja.
- **D83:** una baja de precio también espera su aviso; una suscripción sin nadie que reciba el aviso no recibe el aumento; un cupón
  conserva el descuento en pesos que se copió.
- **D84:** los avisos que pasaron los cinco intentos se reintentan siempre; el id del pago de Mercado Pago va en el detalle de
  `pagoSinCobro`; no se cuenta el primer pedido de cancelación como intento.
- **D85:** la quinta palabra del estado en el panel de la clienta, «Para pagar»; esconder los cobros anulados.
- **D87:** el nombre que escribe el cliente para dar de baja es el `{sitio}` exacto; la baja anula las renovaciones por transferencia
  no informadas; el arrepentimiento devuelve también el diseño mientras Axs no empezó el trabajo.
- **D88:** el correo `arrepentimientoFueraDePlazo` y su texto; el tope de tres correos por día; el código del trámite en claro;
  que la confirmación por correo cumpla la Resolución 424/2020 (con un abogado antes de publicar, D55).
- **D90:** la confirmación con el nombre del cliente para borrar el contenido; una persona de Axs no se borra; rechazar el borrado
  si un archivo lo usa otro cliente; dejar abierta la revisión de `cobros:avanzar`; que el correo de quien pagó quede en la
  suscripción; los archivos públicos de un cliente pausado; y, con un abogado, el correo que guarda el registro de cambios por cada
  persona borrada y su plazo.
- **D91 (ola final de la revisión de la rama):** el texto de la franja del débito sin autorizar («Falta autorizar tu débito: hacelo
  desde acá para que tu sitio no se pause.»); que la franja de un a medida por transferencia en esa misma gracia siga diciendo «Tu pago
  no entró»; que el arrepentimiento deje pendiente una transferencia informada de un cobro único (si Axs la confirma después, se
  devuelve); y el tope de cinco intentos de un suceso con esperas de 5, 10, 20 y 40 minutos.

### Observaciones menores que quedan abiertas (`minor (deferred)` del libro de la ejecución)

Ninguna cambia el dinero ni deja un camino abierto; son las que los revisores dejaron para una ola final. Agrupadas:

- **Estados y dinero:** un reembolso visto después de una aprobación abre `reembolsoPedido` por plata ya devuelta (D68, a confirmar;
  mitigado: no se repite); `diasAdelantados` cuenta un día de más cuando Mercado Pago cobra por fecha un día antes (el panel lo
  muestra desde 2 días); `aplicarPago` no recibe `inicioDelServicio`, así que los días en gracia entre la primera publicación y la
  autorización del débito de un plan a medida no se cobran (8.2, D20); un cobro rechazado con dos o más intentos reescribe `idDelPago`
  en cada corrida de la conciliación; `extenderSuscripcion` compara contra `calcularEstado` antes del pago y no contra el estado
  guardado (si el proyecto 6 necesita «el sitio volvió»).
- **Cobros únicos y fichas:** dos compras de sección en el mismo instante pueden crear dos cobros; la ficha de una suscripción dada de
  baja de un cliente borrado ofrece «Crear otra» (el hook lo rechaza), y la de una dada de baja sigue ofreciendo «Cobrar el diseño o un
  extra» (el servicio lo rechaza desde D91); un cliente al día cuyo último cobro de período está reembolsado vería «esperando»; la
  lista lee los aumentos sin avisar suscripción por suscripción (unas 1000 a 2000 consultas con 500 suscripciones);
  `FranjaDeCobros` hace unas seis lecturas por página.
- **Carreras y candados:** `cambiarMedioDePago` lee `bajaPedidaEn`, `pagadoHasta` e inicio antes del candado; «pedirlo igual» cotiza
  antes de mirar la suscripción existente (un cupón agotado rechaza el mismo pedido); un 408, 409 o 429 sostenidos bloquean descartar
  igual que un 5xx (el proyecto 6 tiene que mostrar «probá de nuevo más tarde»); la comparación del «antes» de un cambio de parámetros
  es por identidad y dos cambios a la vez pueden dejarla mal; `iniciarSuscripcion` que pierde la carrera con una baja devuelve un
  mensaje genérico.
- **Límites, sucesos y adaptador:** un suceso que llega al tope de intentos (D91) queda en «Sucesos pendientes» sin una revisión
  propia (Axs lo ve en esa colección); `alSuceder` sin clave puede registrar un oyente más de una vez (módulos duplicados); dos
  `entregarSucesos` a la vez entregan dos veces (D53 lo tolera); falta `redirect: "error"` en el `fetch` del cliente; la paginación
  corta en el desplazamiento 10.000; el esquema del débito no conoce `expired`; sin `PROXIES_DE_CONFIANZA`, alguien que sabe un
  correo y un sitio puede trabar ese par una hora (arrepentimiento); un pedido que llena la ventana de cupones fallidos puede restar
  un lugar a la ventana siguiente; el tope de 200 cupones lo puede llenar una dirección y dejar sin cupones a todos (D54).
- **Sitios:** los archivos de un cliente pausado siguen públicos por su dirección (D90 (9)); las ayudas del sitio no disponible están
  copiadas en los cuatro sitios; `tieneAvisos` está copiado en cuatro `PaginaConAvisos.tsx`; la consulta de «suscripción viva» está
  repetida en tres lugares y las advertencias de publicación duplican lógica.
- **Textos:** los textos iniciales de los correos, la franja y la página neutra los escribió el
  implementador y los revisa Fabricio; el correo de rechazo de una transferencia no dice cuándo termina la gracia.
- **Tests y herramientas:** varios tests de migraciones no tuvieron un RED propio y se compensaron con roturas; algunas
  roturas de las primeras tareas se hicieron sobre el archivo de trabajo y no sobre una copia; faltan tests de «rechazo después de
  esperar», del orden con la fila vieja de un débito, de la ruta de Checkout Pro del doble cobro, de la rama que relanza en
  `guardarAviso` y de una persona de cliente que intenta crear listas o cupones; un test «primera lista» borra y repone la lista
  sembrada, y otro del borde de 30 días puede fallar un milisegundo a medianoche de Argentina; `aplicarPagoGuardado.ts` tiene unas 500
  líneas.
