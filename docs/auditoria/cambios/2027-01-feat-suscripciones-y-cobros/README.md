# Suscripciones y cobros

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20) y corregidos el mismo día con la revisión independiente del diseño (22
hallazgos, D39 a D61) y con tres pedidos del diseño del proyecto 6 (B1 a B3, D62); sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma diez colecciones, siete permisos, un grupo de parámetros, cinco rutas públicas, dos comandos de
servidor, una regla de publicación y un aviso, y la página neutra de los sitios; cambia lo que responde el endpoint de
contenido y deja de borrar desde `clientas` una clienta con cobros)
**Rama:** la misma `feat/molde-marca-personal`, en una sola línea de commits, después de los proyectos 4 y 4b (D38)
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
  unas 38 realistas.

## Parámetros

Grupo `cobros` del global `parametros` (`diseño.md`, sección 17): `diasDeGracia` (7), `diasDeConservacion` (60),
`diasDeAvisoAntesDeBorrar` (7), `diasDeAvisoDeAumento` (30), `diasDeArrepentimiento` (10), `diasDeAvisoDeRenovacion` (5),
`horasDeUnLinkDePago` (72), `datosDeTransferencia`, `correoDeAvisosDeAxs`, `textoDelSitioNoDisponible`, `textosDeLaFranja` y
el asunto y cuerpo de cada correo. Los precios y su descuento anual viven en `listas-de-precios`. Todo cambio queda en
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
