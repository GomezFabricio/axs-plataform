# Diseño: suscripciones y cobros

**Estado:** diseño y plan escritos el 2026-12-20, sin implementar; corregidos el mismo día con la revisión independiente del
diseño (`.superpowers/sdd/revision-diseno-cobros.md`, hallazgos 1 a 22, D39 a D61).
**Proyecto:** 5 del orden de `docs/modelo-de-negocio.md` (sección 9): "Planes, extras, cupones, cobro automático y por
transferencia, secuencia de impago, reportes, panel de Axs."
**Parte de:** el motor de permisos (`docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/`), el panel por espacios
(`2026-12-feat-panel-espacios/`), la biblioteca de secciones (`2026-12-feat-biblioteca-de-secciones/`, el endpoint de
contenido y el contrato) y los moldes de los proyectos 4 y 4b (los lugares adicionales de `clientas`). Este documento
no los repite: los nombra.
**Lo consumen:** el proyecto 6 (alta con vista previa) y el 7 (sitio de Axs). Sus interfaces exactas están en la
sección 19; el código de esos proyectos queda fuera.

Marcas: **[Decidido]** lo decidió Fabricio (en el modelo de negocio o en una conversación). **[Decidido por Axs el
2026-12-20, a confirmar por Fabricio]** decisión de producto delegada ese día; la razón y lo que cuesta si está mal están
en `decisiones.md`. **[Propuesta]** decisión técnica de este diseño. **[Doc MP]** lo afirma la documentación de Mercado
Pago citada en la sección 2.

"Cliente" es quien contrata el sitio, como dicen los textos del panel; en el código el campo sigue siendo `clienta`. La
persona dueña del espacio del cliente tiene el perfil «Titular».

---

## 1. Qué se construye y por qué

El modelo de negocio decide que toda clienta paga una suscripción, mensual o anual con 20 % de descuento, con cupones, por
tarjeta, cuenta de Mercado Pago o transferencia, y una secuencia fija si deja de pagar (sección 5). [Decidido] Este
proyecto lo hace funcionar sin que Fabricio toque el código: los precios, plazos y textos son parámetros del panel de Axs.

**Qué significa "logrado":**

- Una clienta del plan genérico paga su primer período desde un link, y después Mercado Pago le cobra solo cada mes o
  cada año. Su sitio está en el aire mientras su pago esté al día o dentro de la gracia.
- Una clienta que paga por transferencia informa el pago desde su panel y Axs lo confirma con un clic; el período se
  extiende solo.
- Una clienta del plan a medida paga el diseño una vez (en cuotas con su tarjeta o en dos mitades por transferencia) y su
  suscripción empieza cuando el sitio sale al público.
- Si un cobro falla, la clienta recibe un correo, ve en su panel qué pasó y cómo arreglarlo, y su sitio sigue andando
  durante la gracia. Si no paga, el sitio muestra la página neutra; si sigue sin pagar, Axs recibe el aviso de que hay
  un contenido para borrar.
- Ningún aviso de pago se pierde: lo que Mercado Pago avisó queda guardado antes de contestarle, y lo que no avisó lo
  encuentra la conciliación.
- Fabricio cambia un precio, un cupón o los días de gracia desde el panel, y queda registrado quién, cuándo y qué había.

**Qué sería un fracaso aunque funcione:** cobrarle dos veces el mismo período a una clienta; que un aviso falso de
pago encienda un sitio; que una clienta vea los cobros de otra; que un sitio pagado quede en la página neutra; que un
test le cobre a una tarjeta real; que el token de Mercado Pago quede en la base, en un log o en el repositorio.

## 2. Lo que dice Mercado Pago (documentación consultada el 2026-12-20)

Solo lectura, con la herramienta de documentación de Mercado Pago y Context7. No se creó ninguna aplicación, cuenta de
prueba ni credencial.

| Tema | Página | Qué tomamos |
|---|---|---|
| Suscripción sin plan, con pago pendiente | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/integration-configuration/subscription-no-associated-plan/pending-payments | `POST /preapproval` con `status: pending` devuelve `init_point`; la clienta elige el medio en el checkout y la suscripción pasa a `authorized`. El vendedor no puede autorizarla por API. `external_reference` hasta 255 caracteres, sin datos personales. |
| Suscripción sin plan, con pago autorizado | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/integration-configuration/subscription-no-associated-plan/authorized-payments | Mercado Pago genera los cobros según la recurrencia; estados de un cobro (`scheduled`, `recycling`, `processed`, `cancelled`); `processed` no es aprobado, hay que mirar el pago; reintentos sin calendario fijo; un cobro vencido puede pausar la suscripción y varios seguidos, cancelarla. |
| Suscripción con plan | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/integration-configuration/subscription-associated-plan | Cambiar el monto del plan pisa el de todas sus suscripciones; medios aceptados: `credit_card`, `debit_card`, `account_money`; la cuenta vendedora necesita sus datos verificados (403 si no); tópicos de notificación por recurso. |
| Gestión de suscripciones | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/subscription-management | `PUT /preapproval/{id}` cambia el monto (vale para los cobros generados después; no en una pausada), pausa, reactiva y cancela (definitivo); una pausada 90 días se cancela sola; `start_date` solo se cambia en `pending`. |
| Probar una suscripción | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/integration-test/payment-approval | Dos cuentas de prueba del mismo país; Suscripciones no emite credenciales de prueba: se usan las de producción de la cuenta vendedora **de prueba**; tarjetas de prueba con titular `APRO`. |
| Webhooks y firma | https://www.mercadopago.com.ar/developers/es/docs/subscriptions/additional-content/your-integrations/notifications/webhooks y https://www.mercadopago.com.ar/ayuda/51017 | Manifiesto `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`, HMAC-SHA256 con la clave secreta de webhooks (distinta del token), comparado con `v1` de `x-signature` (`ts=...,v1=...`); `data.id` alfanumérico en minúsculas; si falta `data.id` o `x-request-id`, esa parte se quita del manifiesto (no se rechaza); la tolerancia del `ts` es opcional y la documentación no aclara su unidad (dice milisegundos y su ejemplo está en segundos); responder 200 o 201 dentro de 22 segundos; reintentos cada 15 minutos al principio; el aviso es una señal, el estado se consulta por API; el procesamiento tiene que ser idempotente. IPN no se puede validar con la firma. Una `notification_url` puesta al crear un pago pisa la de «Tus integraciones», que es la que la firma documenta. |
| Checkout Pro, preferencia | https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/create-payment-preference, .../additional-settings/payment-methods, .../additional-settings/term-of-preference y .../additional-settings/expiration-date | Una preferencia por pago; `payment_methods.installments` fija el máximo de cuotas; `excluded_payment_types` saca los medios en efectivo (`ticket`, `atm`); la vigencia de la preferencia es `expires: true` con `expiration_date_from` y `expiration_date_to`; `date_of_expiration` es solo el plazo de un pago en efectivo. |
| SDK de Node | Context7 `/mercadopago/sdk-nodejs` | `X-Idempotency-Key` por operación; reintentos del cliente. No lo usamos (D24), pero tomamos la clave de idempotencia. |

Consecuencia directa para el modelo: **el cobro automático solo existe con tarjeta de crédito, de débito o dinero en
cuenta de Mercado Pago** (`payment_types` de Suscripciones). Con transferencia, cada pago se confirma a mano. [Doc MP,
confirma la Propuesta del modelo, sección 5]

## 3. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Dominio de cobros | dinero, cotización, cupones, períodos, estados de la suscripción, efectos de un pago | `apps/cms/src/cobros/dominio/` (funciones puras, no importan Payload) |
| Puertos | `ProveedorDePagos`, `Correo`, `Reloj` | `apps/cms/src/cobros/puertos.ts` |
| Adaptador falso | proveedor en memoria que firma sus avisos como Mercado Pago | `apps/cms/src/cobros/adaptadores/falso.ts` |
| Adaptador de Mercado Pago | `fetch` a la API con Zod en el borde, firma de avisos | `apps/cms/src/cobros/adaptadores/mercadoPago/` |
| Elección del adaptador | según `PROVEEDOR_DE_PAGOS`; en los tests siempre el falso | `apps/cms/src/cobros/proveedor.ts` |
| Servicios | iniciar una suscripción, cobro único, transferencia, baja, procesar un aviso, conciliar, avanzar la secuencia | `apps/cms/src/cobros/servicios/` |
| Colecciones | listas de precios, cupones, suscripciones, cobros, avisos de pago, revisiones, avisos enviados, sucesos pendientes, cambios de parámetros, pedidos de arrepentimiento | `apps/cms/src/collections/cobros/` |
| Parámetros | días, textos y datos de transferencia | grupo `cobros` del global `parametros` |
| Permisos | siete, en un módulo | `apps/cms/src/permisos/modulos/cobros.ts` |
| Endpoints | avisos de Mercado Pago, precios públicos, cotizar, estado de un pago, arrepentimiento sin sesión, acciones del panel | `apps/cms/src/app/api/cobros/` |
| Comandos de servidor | conciliar y avanzar la secuencia | `apps/cms/src/scripts/cobros/` (`payload run`, como `permisos:*`) |
| Panel | «Suscripción» en el espacio del cliente; «Cobros» y «Para revisar» en el de Axs | `apps/cms/src/panel/vistas/` |
| Contrato público | precios, cotización, estado del pago, sitio no disponible | `packages/cms-client/src/cobros.ts` y `cliente.ts` |
| Página neutra | lo que ve un visitante de un sitio pausado | `packages/secciones/src/basicos/SitioNoDisponible.tsx` |

## 4. Arquitectura: el proveedor es un adaptador

El dominio no sabe que existe Mercado Pago. [Propuesta]

```
endpoints, panel, comandos ──► servicios ──► dominio (puro)
                                 │
                                 ├─► puerto ProveedorDePagos ──► adaptador MercadoPago (fetch)
                                 │                           └─► adaptador Falso (memoria, tests)
                                 ├─► puerto Correo ───────────► payload.sendEmail
                                 └─► Payload (colecciones, transacciones)
```

```ts
// apps/cms/src/cobros/puertos.ts
export interface ProveedorDePagos {
  crearSuscripcion(pedido: PedidoDeDebito, claveDeIdempotencia: string): Promise<DebitoCreado>;   // POST /preapproval, status pending
  consultarSuscripcion(id: string): Promise<EstadoDelDebito>;                                       // GET /preapproval/{id}
  cambiarMontoDeSuscripcion(id: string, monto: Pesos): Promise<void>;                              // PUT /preapproval/{id}
  cancelarSuscripcion(id: string): Promise<EstadoDelDebito>;                                        // PUT status cancelled; devuelve el estado que quedó
  cobrosDeLaSuscripcion(id: string): Promise<CobroDelDebito[]>;                                     // GET /authorized_payments/search
  consultarCobroDelDebito(id: string): Promise<CobroDelDebito>;                                     // GET /authorized_payments/{id}
  crearCobroUnico(pedido: PedidoDeCobroUnico, claveDeIdempotencia: string): Promise<LinkDePago>;  // POST /checkout/preferences
  consultarPago(id: string): Promise<PagoDelProveedor>;                                             // GET /v1/payments/{id}
  pagosPorReferencia(referencia: string): Promise<PagoDelProveedor[]>;                             // GET /v1/payments/search
  verificarAviso(aviso: AvisoCrudo): AvisoVerificado | null;                                        // firma; null si no vale
}
export interface Correo { enviar(mensaje: { para: string; asunto: string; texto: string }): Promise<void> }
export interface Reloj { ahora(): Date }
```

- **Sin SDK.** El adaptador usa `fetch` y valida con Zod solo los campos que usamos; no se suma ninguna dependencia. El
  SDK de Node trae lo mismo con tipos, pero es una dependencia más que vigilar cada dos semanas, y la firma de los avisos
  igual la escribimos nosotros (D24). [Propuesta]
- **Toda llamada que crea algo lleva `X-Idempotency-Key`**: la clave es la referencia de lo que se crea más su número de
  intento guardado, así un reintento después de un corte no crea dos suscripciones ni dos links. Para que la clave se
  repita justo cuando hace falta, **la fila se confirma antes de llamar al proveedor**: primero se guarda (en su propia
  transacción) la suscripción o el cobro `pendiente` con su referencia y su intento; después se llama a Mercado Pago; al
  volver, otra transacción completa la fila con el id y el link. Si la llamada se corta, la fila queda `pendiente` sin id y
  el reintento (de la persona o de la conciliación) usa la misma referencia y el mismo intento, o sea la misma clave. El
  intento sube solo cuando se decide crear otra cosa (otras condiciones), nunca por un error. [Propuesta] (D58)
- **Tiempo de espera de 10 segundos** y ningún reintento automático dentro de una petición: si Mercado Pago no contesta,
  la operación falla con un mensaje y la conciliación arregla lo que haya quedado a medias. [Propuesta]
- **El adaptador falso** guarda suscripciones, cobros y pagos en memoria, deja que el test decida cada resultado
  (`simularPago(referencia, "aprobado" | "rechazado" | ...)`) y produce el aviso con la misma firma que Mercado Pago,
  con un secreto de prueba. Así los tests pasan por la verificación real de la firma. [Propuesta]
- **Elección:** `PROVEEDOR_DE_PAGOS=mercadoPago` y los dos secretos (`MP_ACCESS_TOKEN`, `MP_SECRETO_DE_AVISOS`) en el
  entorno del servidor; si falta cualquiera, el falso. Con `NODE_ENV=production` y el falso, el CMS no arranca. En los
  tests el arnés fija el falso, y un test falla si la corrida ve `PROVEEDOR_DE_PAGOS=mercadoPago`. [Propuesta]

## 5. Dinero, precios y cupones

### Pesos enteros

Todo monto se guarda como **pesos enteros** (`integer`, nunca coma flotante): los precios de Axs no tienen centavos y
Mercado Pago acepta un número. Un descuento que da decimales se redondea **hacia abajo** al peso, a favor de la clienta.
El tipo del dominio es `type Pesos = number & { readonly __pesos: true }` con `pesos(n)` que rechaza lo que no es un
entero no negativo. [Propuesta] (D23)

### La lista de precios

Los precios viven en la colección `listas-de-precios`, una fila por lista con su `vigenteDesde` (un día de Argentina).
Vale la última lista cuya fecha ya llegó. Una lista vigente no se edita ni se borra: un precio nuevo es una lista nueva.
Así la historia de precios queda sola, y el reajuste trimestral es cargar la lista del trimestre siguiente con su fecha.
[Propuesta] (D31)

Campos de una lista (valores de la lista inicial, la de diciembre de 2026, que carga la migración):

| Campo | Inicial | Origen |
|---|---|---|
| `vigenteDesde` | 2026-12-01 | |
| `generico.mensual` | 29900 | modelo, sección 5 [Decidido] |
| `aMedida.mensual` | 49900 | [Decidido] |
| `aMedida.diseno` | 300000 | [Decidido] |
| `aMedida.cuotasDelDiseno` | 3 | [Decidido, parámetro] |
| `descuentoAnual` | 20 (por ciento) | [Decidido] |
| `extras.seccionAdicional` | 25000 | [Propuesta del modelo] |
| `extras.seccionNueva` | 80000, «desde» | [Propuesta del modelo] |
| `extras.cargaDeContenido` | 40000 | [Propuesta del modelo] |
| `extras.dominio` | 15000 | [Propuesta del modelo] |
| `extras.productoDeLujo` | 40000, «desde» | [Propuesta del modelo] |
| nombre y descripción de cada plan y extra | los textos de la sección 2 y 2.3 del modelo | lo que muestra el sitio de Axs |

El anual no se guarda: es `piso(mensual × 12 × (100 − descuentoAnual) / 100)`. Con la lista inicial da 287040 y 479040,
los del modelo; un test lo fija. [Decidido]

Las claves de los planes (`generico`, `aMedida`) y de los extras viven en el código (`CLAVES_DE_PLAN`,
`CLAVES_DE_EXTRA`), porque cada una tiene una conducta programada; sus montos y textos, en la lista. [Propuesta]

### La cotización

`cotizar(lista, { plan, periodicidad, cupon }) → Cotizacion` es una función pura:

1. `precioDeLista` = mensual o anual de la lista.
2. Con cupón válido para ese plan y esa periodicidad: `porcentaje` da `piso(precio × (100 − p) / 100)`; `monto` da
   `precio − m`. El cupón se aplica después del descuento anual. [Decidido por Axs, a confirmar] (D8)
3. `total` es lo que se cobra el primer período; `totalSiguiente`, lo de los períodos siguientes (igual al total si el
   cupón vale para siempre, el precio de lista si vale un período).
4. El pago inicial del plan a medida (el diseño) va aparte y nunca lleva cupón.

### Cupones

Colección `cupones`, la edita Axs con `cupones.editar`:

| Campo | Regla |
|---|---|
| `codigo` | de 6 a 20 letras o números, se guarda en mayúsculas, único (seis como mínimo: probar códigos tiene que ser caro, D54) |
| `tipo` | `porcentaje` (de 1 a 90) o `monto` (menor que el precio más bajo al que se aplica) |
| `valor` | entero |
| `planes` | uno o los dos |
| `periodicidades` | mensual, anual o las dos |
| `duracion` | `unPeriodo`, `periodos` (con `cantidadDePeriodos`, de 2 a 24) o `siempre` |
| `venceEl` | día de Argentina opcional; después no se acepta en una suscripción nueva |
| `usosMaximos` | opcional; se cuenta con las suscripciones que lo usaron y pagaron al menos una vez |
| `activo` | apagarlo no cambia las suscripciones que ya lo tienen |

Un cupón no deja un período en cero: para regalar el servicio está la cortesía (sección 8.6). Una suscripción tiene un
solo cupón y lo guarda copiado (`descuento`, `periodosConDescuento`), así cambiar o apagar el cupón no cambia lo
contratado. Cuando se terminan sus períodos, `cobros:avanzar` (no la conciliación) pasa la suscripción al precio sin
cupón (sección 13).
[Decidido por Axs, a confirmar] (D8, D9)

## 6. Modelo de datos

Revisa las tablas `suscripciones`, `mantenimientos` y `pagos` de `docs/esquema.sql` (modelo, sección 10): respondían a
"cuota con un cambio estructural incluido". `mantenimientos` desaparece (la suscripción ya incluye el mantenimiento, modelo
sección 5); `pagos` pasa a ser `cobros`, que guarda tanto lo que se debe como lo que se pagó; `suscripciones` cambia
entera. Todas las colecciones nuevas siguen las reglas de siempre: `lockDocuments: false`, `disableBulkEdit` y
`disableBulkDelete`, el acceso por `permisos/acceso.ts` con `campoClienta` donde hay un cliente, y su clasificación en
`reglas-de-aislamiento.test.ts`. [Propuesta]

### `suscripciones`

Una clienta tiene a lo sumo **una** suscripción no terminada (índice único parcial sobre `clienta` donde `estado` no es
`dadaDeBaja` ni `borrada`); las anteriores quedan como historia.

| Campo | Qué |
|---|---|
| `clienta` | relación, obligatoria, no cambia |
| `plan` | `generico` o `aMedida` |
| `periodicidad` | `mensual` o `anual` |
| `medio` | `automatico`, `transferencia` o `cortesia` |
| `estado` | `pendiente`, `activa`, `enGracia`, `pausada`, `vencida`, `dadaDeBaja`, `borrada` (sección 7) |
| `monto` | lo que se cobra cada período, en pesos, ya con cupón |
| `montoSinCupon` | el precio de lista que valía al contratar o en el último reajuste |
| `cupon`, `descuento`, `periodosConDescuento` | copia del cupón (relación más los números) |
| `pagadoHasta` | fecha y hora hasta la que el servicio está pagado; nula hasta el primer pago |
| `inicioDelServicio` | primer pago (genérico) o primera publicación (a medida) |
| `referencia` | 24 caracteres al azar, única: el `external_reference` en Mercado Pago. Nunca lleva datos personales. [Doc MP] |
| `debitos` | **lista**, uno por débito que se pidió alguna vez: `id` (preapproval, nulo hasta que Mercado Pago contesta), `intento`, `estado` (`pedido`, `pendiente`, `autorizado`, `pausado`, `cancelando`, `cancelado`), `vigente` (a lo sumo uno), `urlDePago`, `inicio`, `canceladoEn` (D47) |
| `bajaPedidaEn`, `motivoDeBaja` | baja voluntaria |
| `terminadaEn` | cuándo terminó el servicio por baja, arrepentimiento o borrado; con él escrito, ningún pago extiende (D40) |
| `motivoDeCortesia` | obligatorio cuando `medio = cortesia` (de 5 a 200 caracteres) |
| `seBorraDesde` | cuándo el contenido pasa a estar para borrar |
| `historial` | lista de solo agregar: `{ en, de, a, porque, quien }` por cada cambio de estado |

**Un débito y nada más que uno vigente** (D47). Todo flujo que pide otro débito (pedirlo de nuevo con otras condiciones,
cambiar el medio de pago, deshacer una baja) agrega uno con `vigente: true`, pasa el anterior a `vigente: false` y
`estado: cancelando`, y le pide a Mercado Pago que lo cancele. El anterior queda en `cancelando` hasta que Mercado Pago
contesta `cancelled`; si la llamada falla o se corta, la conciliación la repite en cada corrida (sección 10). Un pago que
llega de un débito no vigente nunca extiende: abre `cobroDuplicado` (o `reembolsoPedido` si la suscripción ya terminó).

Solo escriben los servicios (con `peticionDelSistema`): el acceso de campo de `estado`, `pagadoHasta`, `monto`,
`debitos`, `terminadaEn` e `historial` no lo deja a ninguna persona, tampoco a Axs. Axs cambia una suscripción por las acciones del panel
(sección 12), que pasan por los mismos servicios y dejan su entrada en el historial. Nadie la borra. [Propuesta]

### `cobros`

El libro del dinero: cada cosa que se le pide pagar a una clienta y cómo terminó. **Nunca se borra ni se reescribe**: un
cobro cambia de estado y cada cambio se agrega a su `historial`, como el registro de cambios de acceso
(`collections/registroDeCambios.ts`). [Propuesta]

| Campo | Qué |
|---|---|
| `clienta`, `suscripcion` | relaciones (la suscripción, opcional: el diseño y los extras se cobran aunque no haya una activa) |
| `concepto` | `periodo`, `diseno`, `mitadDelDiseno`, `extra` |
| `extra` | clave del extra, si es uno |
| `monto` | pesos |
| `periodoDesde`, `periodoHasta` | para un período |
| `medio` | `mercadoPago` o `transferencia` |
| `estado` | `pendiente`, `aprobado`, `rechazado`, `reembolsado`, `contracargo`, `enDisputa`, `anulado` |
| `idDelCobroDelDebito` | en un período automático, el id del cobro del débito (`authorized_payment`), **único**: es la clave del período (D48) |
| `idDelDebito` | de qué débito vino |
| `idDelPago` | el último intento: id del pago en Mercado Pago, **único** cuando existe. Un cobro de un débito puede tener varios pagos (los reintentos); los anteriores quedan en el historial |
| `referencia` | 24 caracteres al azar, única (el `external_reference` de un cobro único) |
| `aprobadoEn` | se escribe una vez, la primera vez que el cobro pasa a aprobado |
| `diasAdelantados` | en un pago automático que llegó tarde, cuántos días del período siguiente pagó por adelantado (D41) |
| `venceEl` | hasta cuándo se puede pagar (link o transferencia) |
| `transferencia` | grupo: `informadaEn`, `datosQueInformo` (texto de hasta 300), `confirmadaPor`, `confirmadaEn` |
| `factura` | texto libre que llena Axs al emitir la factura a mano (modelo, sección 5) |
| `historial` | `{ en, de, a, fuente: "aviso" | "conciliacion" | "panel", quien }` |

### `avisos-de-pago`

El libro de avisos: **cada aviso con firma válida se guarda antes de contestarle a Mercado Pago**, en su propia
transacción. [Propuesta] (D28)

| Campo | Qué |
|---|---|
| `topico` | `payment`, `subscription_preapproval`, `subscription_authorized_payment` u otro (se guarda igual, se ignora) |
| `idDelRecurso` | `data.id` |
| `idDeLaPeticion` | `x-request-id`, **único**: el mismo aviso repetido no crea otra fila. Si el aviso no lo trae, el SHA-256 de tópico, `data.id` y cuerpo (D60) |
| `recibidoEn`, `procesadoEn` | |
| `estado` | `recibido`, `procesado`, `ignorado`, `fallido` |
| `intentos`, `ultimoError` | el error sin datos de la clienta ni del pago |
| `cuerpo` | JSON tal como llegó, hasta 16 KB |

Un aviso con firma inválida no se guarda (cualquiera podría llenar la base): se responde 401 y se cuenta en el log sin el
cuerpo. El límite de peticiones de esta ruta cuenta **solo las firmas inválidas** por dirección de confianza: un aviso
bueno de Mercado Pago nunca recibe un 429. [Propuesta] (D54)

### `revisiones-de-cobros`

La bandeja «Para revisar» de Axs: lo que el sistema encontró y no debe resolver solo. `tipo`: `cobroDuplicado`,
`montoDistinto`, `contracargo`, `reembolsoPedido`, `debitoCanceladoPorMercadoPago`, `avisoQueFalla`, `contenidoParaBorrar`,
`pagoSinCobro`, `extraPagado`, `cancelacionQueNoEntra` (un débito en `cancelando` con cinco intentos sin éxito). Con
`clienta`, `detalle`, `cobro` y `suscripcion` opcionales, `resueltaEn`, `resueltaPor` y una nota. Una
revisión del mismo tipo para el mismo objeto no se repite mientras esté abierta. [Propuesta]

### `avisos-enviados`

Un correo de cobros por suceso: clave única `(tipo, objeto, momento)` (por ejemplo `cobroFallido`, suscripción 12, período
2027-03-01). El servicio inserta la fila antes de enviar; si la fila ya estaba, no envía. Así reintentar la secuencia o la
conciliación nunca manda dos veces el mismo aviso. [Propuesta] (D26)

### `sucesos-pendientes`

La bandeja de salida de los sucesos de cobro (sección 19, `alSuceder`): `tipo`, `clienta`, `suscripcion`, `datos`,
`creadoEn`, `entregadoEn`, `intentos`, `ultimoError`. El servicio que activa, pausa o da de baja una suscripción escribe la
fila **en la misma transacción** que el cambio. Después de confirmar, se entregan a los oyentes; si el proceso muere antes,
o un oyente falla, la conciliación entrega lo que quedó sin `entregadoEn`. Un oyente puede recibir un suceso dos veces
(se lo dice el contrato) y tiene que ser idempotente. Solo la lee `cobros.administrar`; no se borra. [Propuesta] (D53)

### `cambios-de-parametros`

Lo que pide el modelo (sección 10): "Los cambios de parámetros sensibles (precios, plazos) tienen que quedar registrados:
quién, cuándo y qué valor había." Un `afterChange` del global `parametros` y de `listas-de-precios` escribe, en la misma
transacción y con `db.create` como `registroDeCambios.ts`, una entrada por campo que cambió: `objeto`, `campo`, `antes`,
`despues`, `autor`, `en`. Nadie la edita ni la borra; la ve quien tiene `parametros.ver`. [Propuesta] (D32)

### Lo que cambia en lo que ya existe

- `clientas`: un campo `anonimizadaEn` (sección 14, borrar el contenido). `estaActiva` sigue siendo un interruptor de Axs,
  aparte del pago.
- `parametros`: el grupo `cobros` (sección 17).
- `sitios`: una regla de publicación nueva para el plan a medida (sección 8.2) y un aviso, que no impide publicar, cuando
  el cliente no tiene suscripción (sección 7, D57).

### Revertir una migración con datos

Toda migración de este proyecto tiene un `down()` que **se niega sin borrar nada** si hay filas reales: las que crean
tablas (listas de precios, cupones, suscripciones, cobros, avisos, revisiones, avisos enviados, sucesos, cambios de
parámetros, pedidos de arrepentimiento) lanzan si su tabla tiene alguna fila que no cargó la propia migración (la lista inicial de precios sí se puede
quitar si nadie la usa); la de cortesía quita solo las suscripciones con `motivoDeCortesia` igual a «Clienta anterior a los
cobros» y sin cobros, y se niega si alguna tiene cobros. Cada migración tiene su test de esa negativa. [Propuesta] (D52)

## 7. Estados de la suscripción y secuencia de impago

El estado no se decide por lo que diga Mercado Pago de su débito: sale de **hasta cuándo está pagado el servicio y qué día
es**. El estado de los débitos (`debitos[].estado`) solo dice si hay un cobro automático andando. Así un aviso perdido o
desordenado no cambia lo que ve el público: lo cambia el pago que entró o el día que pasó. [Propuesta]

`calcularEstado(s, ahora, p) → Estado`, pura, con `p` los días de los parámetros y `s` con `medio`, `pagadoHasta`,
`inicioDelServicio`, `bajaPedidaEn`, `terminadaEn`, `borrada` y `transferenciaEnEspera` (hay un cobro con la
transferencia informada y sin confirmar ni rechazar):

| Condición, en este orden | Estado |
|---|---|
| ya se borró el contenido | `borrada` |
| `terminadaEn` escrito y `ahora` ≥ `terminadaEn` (arrepentimiento, o baja cuyo período ya pasó) | `dadaDeBaja` |
| baja pedida y `ahora` pasó `pagadoHasta` | `dadaDeBaja` |
| `medio = cortesia` | `activa` |
| `pagadoHasta` nulo e `inicioDelServicio` nulo | `pendiente` |
| `ahora` ≤ `pagadoHasta` (o el inicio, si nunca pagó) | `activa` |
| `ahora` ≤ fin del día de Argentina de `pagadoHasta + diasDeGracia` | `enGracia` |
| `transferenciaEnEspera` | `enGracia`, hasta que Axs la confirme o la rechace (D39) |
| `ahora` ≤ fin del día de Argentina de `pagadoHasta + diasDeGracia + diasDeConservacion` | `pausada` |
| si no | `vencida` |

**Los días son de Argentina** (UTC−3 todo el año: Argentina no tiene horario de verano). `finDelDia` de
`secciones/contrato/promocion.ts` no sirve acá: lee el día **UTC** de un campo de solo fecha, y `pagadoHasta` es un
instante; un pago entre las 21:00 y las 24:00 de Argentina ganaría un día de gracia. Este proyecto suma
`finDelDiaArgentino(instante)` en `cobros/dominio/periodos.ts`: corre el instante −3 horas, toma ese día de calendario y
devuelve su 23:59:59,999 de Argentina como instante UTC. Los cupones y las listas de precios, que sí son campos de solo
fecha, siguen con `finDelDia`. [Propuesta] (D50)

`sumarPeriodo(desde, periodicidad)` suma un mes o doce meses **en el calendario de Argentina**: pasa el instante a la
fecha y hora de Argentina, suma los meses (si el día no existe en el mes de llegada, el último día de ese mes) y vuelve a
UTC. El 30 de abril a las 22:00 de Argentina más un mes da el 30 de mayo a las 22:00 de Argentina, no el 31; el 31 de
enero más un mes da el 28 o 29 de febrero. [Propuesta] (D50)

**Lo que pasa en cada paso** (modelo, sección 5, "Si deja de pagar o se da de baja") [Decidido; los días son parámetros]:

| Paso | Sitio público | Panel de la clienta | Aviso |
|---|---|---|---|
| `pendiente` | no sale (lo ve solo en la vista previa) | entra; ve cómo pagar | ninguno |
| `activa` | en el aire | todo | ninguno |
| `enGracia` | en el aire | todo, con la franja «Tu pago no entró» | correo `cobroFallido` al entrar |
| `pausada` | página neutra | todo, con la franja «Tu sitio está pausado» | correo `sitioPausado` |
| `vencida` | página neutra | puede pagar y descargar su contenido | `avisoDeBorrado` `diasDeAvisoAntesDeBorrar` días antes, y una revisión `contenidoParaBorrar` para Axs |
| `dadaDeBaja` | página neutra | puede descargar su contenido hasta `seBorraDesde` | correo `bajaConfirmada` |
| `borrada` | no existe (el sitio se borró) | no existe | ninguno |

- **El contenido no se borra solo.** Al llegar a `vencida` (o a `seBorraDesde` en una baja), Axs recibe la revisión y
  lo borra una persona con `clientas.borrar` (que ya es reservado), con la acción «Borrar el contenido» de la sección 14.
  Borrar es irreversible y un error de fechas costaría el sitio de una clienta que pagó. [Decidido por Axs, a confirmar]
  (D10, D42)
- **Pausada, el panel sigue abierto entero.** "La clienta sigue entrando al panel para pagar" (modelo). Puede seguir
  editando: no cambia lo que ve el público y le ahorra rehacer cambios al volver. [Decidido por Axs, a confirmar] (D11)
- **Volver a pagar** desde `enGracia`, `pausada` o `vencida` vuelve a `activa` en el mismo momento en que entra el pago.
  Cuánto se extiende depende del medio:
  - **Transferencia o cobro único:** el período nuevo corre desde el fin del anterior si la fecha del pago cae dentro de
    la gracia, y desde la fecha del pago si cae después (no se cobra el tiempo que el sitio estuvo pausado). La fecha del
    pago de una transferencia es `informadaEn`, no el día en que Axs la confirma. [Decidido por Axs, a confirmar] (D15,
    D39)
  - **Débito automático:** Mercado Pago sigue con su propio calendario y no se rehace el débito. Un cobro aprobado tarde
    extiende como D15 (desde la fecha del pago si fue después de la gracia), y el cobro siguiente de Mercado Pago, que
    llega en su fecha de siempre, extiende desde el `pagadoHasta` que haya: la clienta paga unos días por adelantado y el
    cobro guarda cuántos en `diasAdelantados`, que su panel muestra. [Decidido por Axs, a confirmar] (D41)
- **Una suscripción terminada no revive con un pago** (baja, arrepentimiento o borrado, `terminadaEn` escrito; o una baja
  pedida cuyo `pagadoHasta` ya pasó): un pago que llega después nunca extiende el período, el sitio sigue sin servicio y
  se abre `reembolsoPedido`; el reembolso lo hace siempre una persona. [Decidido por Axs, a confirmar] (D40, D43)

**Sitio disponible:** `servicioDisponible(clientaId)` es verdadero si la clienta tiene una suscripción en `activa` o
`enGracia`. Una clienta sin suscripción no sale al público: la migración le da una suscripción de cortesía a cada clienta
que ya existe (Sabrina y los sitios de muestra), y la carga inicial hace lo mismo con las que crea. [Decidido por Axs, a
confirmar] (D33)

**Una clienta creada a mano sin suscripción** (Axs la da de alta desde el panel después del despliegue) no debe quedar
con su sitio fuera del aire sin que nadie lo sepa: la vista Clientas de Axs marca «Sin suscripción» en su fila, el inicio
de Axs las cuenta, y publicar su sitio muestra el aviso `Este cliente no tiene suscripción: el sitio queda guardado pero
no sale al público hasta que tenga una.` (no impide publicar). [Propuesta] (D57)

## 8. Flujos de cobro

### 8.1 Plan genérico, cobro automático

1. Se pide `iniciarSuscripcion` (sección 19) con `medio: "automatico"`. El servicio cotiza con la lista vigente y el
   cupón, confirma la suscripción en `pendiente` con un débito `pedido` (sin id) y recién después le pide al proveedor un
   débito **sin plan asociado y con pago pendiente** (`POST /preapproval`, `status: pending`, `auto_recurring: {
   frequency: 1 | 12, frequency_type: "months", transaction_amount: monto, currency_id: "ARS" }`, `external_reference:
   referencia`, `payer_email`, `back_url`). Al volver guarda el `id` y el `init_point` en ese débito, que queda `pendiente`
   y `vigente`. Si la llamada se corta, el reintento usa la misma clave (sección 4). [Doc MP] (D58)
2. La clienta abre el link, elige tarjeta o dinero en cuenta en el checkout de Mercado Pago y autoriza. Mercado Pago hace
   el primer cobro. [Doc MP]
3. Llega el aviso del pago (o lo encuentra la conciliación). Al aprobarse el primer cobro, `pagadoHasta = sumarPeriodo(
   fecha del pago)` e `inicioDelServicio = fecha del pago`: "el período corre desde el pago, no desde que publica"
   (modelo, sección 5). La suscripción pasa a `activa` y se dispara el suceso `suscripcionActivada` (lo escucha el
   proyecto 6 para mandar los accesos).
4. Cada período, Mercado Pago cobra solo; cada cobro del débito vigente que se aprueba extiende `pagadoHasta` un período
   desde el `pagadoHasta` anterior. **El período es el cobro del débito** (`authorized_payment`), no el pago: Mercado Pago
   reintenta un mismo cobro con varios pagos, y todos van a la misma fila de `cobros` (clave `idDelCobroDelDebito`); el
   panel muestra un renglón por mes con su último estado, y los intentos en el historial. [Propuesta] (D48)

**Por qué sin plan asociado:** con un plan, cambiar su monto pisa el de todas sus suscripciones [Doc MP]; con cupones de
distinta duración y un aviso de aumento por clienta, cada suscripción necesita su propio monto. El costo es crear cada
débito por API en lugar de compartir un link fijo, que el proyecto 6 hace igual desde la vista previa. [Propuesta] (D4)

**El anual** es el mismo débito con `frequency: 12`: un cobro por año, sin cuotas (el débito automático no ofrece
cuotas). [Decidido por Axs, a confirmar] (D6)

**Pedirlo dos veces** (la clienta vuelve a tocar «Pagar»): si hay una suscripción `pendiente` de esa clienta con el mismo
plan, periodicidad y cupón, se devuelve el link del débito vigente; si cambió algo, se agrega un débito nuevo con el
intento siguiente y el anterior pasa a `cancelando` (sección 6). Si la clienta ya había autorizado el link viejo en otra
pestaña, sus cobros llegan de un débito no vigente: no extienden y abren `cobroDuplicado`. [Propuesta] (D47)

### 8.2 Plan a medida: el diseño y la suscripción al publicar

- **El diseño** es un cobro único (`concepto: diseno`) de `aMedida.diseno`: una preferencia de Checkout Pro con
  `payment_methods.installments = aMedida.cuotasDelDiseno` (3), sin medios en efectivo
  (`excluded_payment_types: [{ id: "ticket" }, { id: "atm" }]`) y con vigencia de `horasDeUnLinkDePago` (`expires: true`,
  `expiration_date_from`, `expiration_date_to`). Sin efectivo no hay pagos que entran días después de vencido el link.
  [Doc MP; sacar el efectivo, Decidido por Axs, a confirmar] (D56) Las cuotas son las de la tarjeta, con el interés de su
  banco, y el total con interés lo muestra el checkout. [Decidido; mecanismo: Doc MP] Lo crea Axs desde la ficha del
  cliente y le manda el link.
- **Sin tarjeta de crédito:** dos cobros por transferencia (`mitadDelDiseno`), la mitad al arrancar y la mitad antes de
  publicar; si el total es impar, la primera mitad lleva el peso de más. [Decidido el reparto; el redondeo, Propuesta]
- **Regla de publicación nueva:** el sitio de un cliente del plan a medida no se publica por primera vez si su diseño no
  está pagado entero (un cobro `diseno` aprobado, o las dos mitades). Mensaje: `Para publicar el sitio por primera vez
  falta el pago del diseño.` Corre en las reglas de publicación de `sitios` y vale también para el actor de sistema.
  [Decidido por Axs, a confirmar] (D20)
- **La suscripción empieza cuando el sitio se publica** (modelo, sección 5). Axs crea la suscripción a medida antes, en
  `pendiente`; la primera publicación del sitio fija `inicioDelServicio` y pide el débito (como en 8.1, con su monto). La
  clienta tiene `diasDeGracia` días para autorizarlo; si no, el sitio se pausa como cualquier impago. [Decidido por Axs,
  a confirmar] (D20)

### 8.3 Transferencia

1. Con `medio: transferencia`, cada período tiene un cobro `pendiente` con `venceEl = pagadoHasta` (el primero, con
   `venceEl` a `horasDeUnLinkDePago` del pedido). La clienta ve en su panel el monto y los `datosDeTransferencia` de los
   parámetros (alias, CBU y titular de Axs).
2. Transfiere desde su banco y toca «Ya transferí»: escribe de dónde y cuándo (hasta 300 caracteres). El cobro guarda
   `transferencia.informadaEn` y Axs recibe el aviso por correo.
3. Una persona con `cobros.confirmarTransferencias` lo confirma desde «Cobros» después de verlo en la cuenta. El cobro
   pasa a `aprobado` y la suscripción se extiende con `informadaEn` como fecha del pago (sección 7). O lo rechaza con un
   motivo, que le llega a la clienta.
   **Mientras espera la confirmación, el sitio sigue en el aire:** una transferencia informada y sin confirmar ni
   rechazar mantiene la suscripción en `enGracia` aunque la gracia haya pasado (la clienta pagó y la demora es de Axs). Al
   rechazarla, el rechazo solo marca la transferencia y guarda el motivo (el estado guardado no se toca: `cobros:avanzar` es el
   único dueño de las transiciones y de sus correos); el servicio se apaga igual, porque `servicioDisponible` se calcula con el
   reloj y los datos (D81). Axs ve las que esperan arriba de
   «Cobros», con cuántos días llevan. [Decidido por Axs, a confirmar] (D39)
4. `diasDeAvisoDeRenovacion` días antes de `pagadoHasta`, la secuencia crea el cobro del período siguiente y manda el
   correo `renovacionPorTransferencia`.

Informar no extiende nada: solo una persona de Axs mueve dinero. [Decidido: "cada pago se confirma a mano"]

### 8.4 Extras

- **Sección adicional** (sin trabajo de diseño): la clienta la compra desde su panel (cobro único por Checkout Pro). Al
  aprobarse, `clientas.lugaresAdicionales` suma uno, como sistema y en la misma transacción que el cobro. [Decidido por
  Axs, a confirmar] (D19)
- **Los demás** (sección nueva a medida, carga del contenido, dominio, producto de lujo) son trabajo de Axs: Axs crea el
  cobro desde la ficha del cliente con el monto acordado (nunca menos que el «desde» de la lista), y la clienta lo paga
  desde su panel o el link. Al aprobarse queda una revisión `extraPagado` para que Axs lo haga. [Propuesta]
- Los extras no llevan cupón. [Decidido por Axs, a confirmar] (D8)
- Su preferencia de Checkout Pro es como la del diseño: sin efectivo y con la misma vigencia, con una cuota. (D56)

### 8.5 Cambiar el medio de pago

Mercado Pago cambia la tarjeta de un débito solo con un token de tarjeta del navegador [Doc MP], y Axs no toca datos de
tarjetas. Por eso «Cambiar el medio de pago» crea **otro débito** pendiente con `start_date = pagadoHasta` (o ahora, si
está en gracia). Cuando la clienta lo autoriza (aviso `subscription_preapproval` o conciliación), el nuevo pasa a
`vigente` y el anterior a `cancelando`, con su cancelación pedida y reintentada hasta que Mercado Pago diga `cancelled`.
Hasta que la clienta autorice el nuevo, el vigente sigue siendo el viejo, así nunca queda sin débito. Un pago que llega del
débito viejo después del cambio no extiende y abre `cobroDuplicado` para que Axs lo devuelva. [Propuesta] (D34, D47)

### 8.6 Cortesía

Una suscripción con `medio: cortesia` no cobra y está siempre `activa`. La crea solo quien tiene `cobros.administrar`, con
un motivo obligatorio en `motivoDeCortesia` que también queda en el historial. Es para Sabrina (que "no es una venta", modelo sección 1), los sitios de
muestra y de demostración. [Decidido por Axs, a confirmar] (D18)

## 9. Avisos de Mercado Pago

`POST /api/cobros/avisos/mercado-pago` (ruta de Next, como las de `app/api/sitios/`). Mercado Pago manda los avisos a la
URL configurada en «Tus integraciones» de la aplicación de Axs, con los tópicos `payment` y «Planes y suscripciones».
**Ningún cobro único lleva `notification_url`:** una URL puesta en el pago pisa la de la aplicación, y la firma está
documentada para la de la aplicación; con la de la preferencia los avisos podrían llegar sin firma y recibir 401. La
tarea 23 confirma que los pagos de Checkout Pro avisan con firma por la URL de la aplicación. [Doc MP] (D46)

1. **Tamaño:** un cuerpo de más de 16 KB, 413.
2. **Firma.** Lee `data.id` de la consulta, `x-request-id` y `x-signature` (`ts=<ts>,v1=<firma>`) de las cabeceras. Arma
   el manifiesto como dice Mercado Pago: `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`, **quitando la
   parte que falte** (sin `data.id`, sin `id:...;`; sin `x-request-id`, sin `request-id:...;`). Calcula HMAC-SHA256 con
   `MP_SECRETO_DE_AVISOS` y compara con `v1` con `timingSafeEqual` (largos distintos: no vale, sin comparar). Sin
   `x-signature`, sin `ts` o sin `v1`, o con la firma que no coincide: **401** y nada más. [Doc MP] (D60)
3. **El `ts` no se usa para rechazar.** La documentación dice que la tolerancia es opcional, no aclara si está en segundos
   o en milisegundos (dice milisegundos y su ejemplo está en segundos) ni si un reintento trae un `ts` nuevo; si trajera el
   original, una ventana de tiempo rechazaría cada reintento y el aviso se perdería hasta la conciliación. Repetir un aviso
   viejo y bien firmado no hace daño acá: el estado siempre se consulta a Mercado Pago y el procesamiento es idempotente.
   El `ts` se interpreta en las dos unidades y, si se aleja más de 10 minutos del reloj, solo se anota en el log (para
   medirlo en la tarea 23). [Propuesta] (D45)
4. **Límite solo a las firmas que fallan:** cada 401 cuenta para la dirección de confianza (sección 21); con más de 30 en
   un minuto, esa dirección recibe 429 sin verificar. Un aviso con firma válida nunca pasa por el límite. [Propuesta] (D54)
5. **Guardar.** Inserta la fila en `avisos-de-pago` con `estado: recibido`; si `idDeLaPeticion` ya estaba, no inserta.
   Si la base falla, **500**: Mercado Pago reintenta. [Propuesta]
6. **Contestar 200** apenas la fila está confirmada (Mercado Pago espera 200 o 201 dentro de 22 segundos [Doc MP]).
7. **Procesar después** con `after()` de `next/server` (corre cuando la respuesta ya salió): `procesarAvisosPendientes`
   toma los `recibido` y `fallido` de a uno.

**Procesar un aviso** (`procesarAviso(payload, id, deps)`). La consulta a Mercado Pago va **fuera** de toda transacción, y
el candado se toma recién cuando se sabe sobre qué objeto (D49):

1. **Consultar, sin transacción.** Según el tópico: `payment`, `consultarPago(data.id)`; `subscription_authorized_payment`,
   `consultarCobroDelDebito(data.id)` y, si tiene `payment_id`, `consultarPago`; `subscription_preapproval`,
   `consultarSuscripcion(data.id)`. **Nunca se usa el cuerpo del aviso para decidir.** Si la consulta falla, el aviso queda
   `fallido` con `intentos + 1` y nada más cambió. [Doc MP]
2. **Identificar.** Con lo que devolvió Mercado Pago: la `external_reference` (de la suscripción o del cobro único) y, en
   un débito, su id. Si no es nuestro, `ignorado`.
3. **Transacción y candado.** Abre la transacción y toma `pg_advisory_xact_lock` sobre la referencia de la
   **suscripción** (o la del cobro único). Los dos avisos de un mismo pago (el del cobro del débito y el del pago, con
   distinto `data.id`) llegan al mismo candado porque los dos se resuelven a la misma referencia. [Propuesta] (D29, D49)
4. **Releer** la suscripción y el cobro dentro de la transacción, ya con el candado.
5. **Aplicar** con `aplicarPago(cobro | null, pago, suscripcion) → Efectos`, pura:
   - un cobro de débito se busca por `idDelCobroDelDebito` y uno único por su `referencia`; si no existe, se crea; si
     existe, se actualiza su estado e `idDelPago` (el último intento) y se agrega al historial solo si cambió (D48);
   - **el período se extiende una sola vez por cobro**: cuando pasa a `aprobado` por primera vez (`aprobadoEn` nulo).
     Un aviso repetido, uno que llega tarde o la conciliación encuentran `aprobadoEn` escrito y no extienden;
   - **solo extiende un cobro del débito vigente** de una suscripción que no terminó; uno de un débito no vigente abre
     `cobroDuplicado`, y cualquiera sobre una suscripción terminada (o con la baja pedida y el período pasado) abre
     `reembolsoPedido` y no cambia el estado (D40, D43, D47);
   - `reembolsado`, `contracargo` y `enDisputa` después de aprobado no recortan el período: abren una revisión para Axs
     [Decidido por Axs, a confirmar] (D13);
   - el monto que entró distinto del esperado: se aplica igual (el dinero entró) y abre `montoDistinto`.
6. Recalcula el estado de la suscripción con `calcularEstado`, agrega al historial, escribe los sucesos en
   `sucesos-pendientes` y deja los correos del cambio.
7. Marca el aviso `procesado` en la misma transacción. Si algo falla, la transacción se deshace entera, el aviso queda
   `fallido` con `intentos + 1` y el error, y lo reintenta la conciliación. Con 5 intentos fallidos abre `avisoQueFalla`.
8. Después de confirmar, entrega los sucesos pendientes a los oyentes (sección 19).

Tópicos (Doc MP): `payment` (cobros únicos y cada pago de un débito), `subscription_authorized_payment` (un cobro del
débito), `subscription_preapproval` (cambia el estado de ese débito en `debitos`; autorizado el nuevo de un cambio de
medio de pago, pasa a vigente y el viejo a `cancelando`; un débito vigente que Mercado Pago pausó o canceló abre
`debitoCanceladoPorMercadoPago` y le avisa a la clienta que cambie su medio de pago). Otro tópico: `ignorado`.

## 10. Conciliación

Comando `pnpm --filter @axs/cms cobros:conciliar` (`payload run`, como `permisos:adoptar`). Lo programa el servidor cada
hora en el proyecto 8; en desarrollo se corre a mano. Toma un candado de Postgres de toda la corrida: dos corridas
juntas no se pisan. **No se cobra de verdad antes de que el proyecto 8 programe los dos comandos** (README, «Antes de
cobrar en producción»). [Propuesta] (D25, D44)

1. Reprocesa los avisos `recibido` con más de 2 minutos y los `fallido` con menos de 5 intentos.
2. Completa lo que quedó a medias: suscripciones y cobros únicos `pendiente` con un débito o link `pedido` sin id
   (la llamada se cortó) vuelven a pedirse con la misma clave de idempotencia (D58).
3. Para cada suscripción, **cada débito que no esté `cancelado`** (el vigente, los `cancelando` y los que Mercado Pago
   todavía no confirmó): `consultarSuscripcion` y `cobrosDeLaSuscripcion`; cada cobro se aplica con el mismo
   `aplicarPagoDelProveedor` que un aviso (consulta fuera, candado y relectura adentro). Un débito en `cancelando` cuya
   cancelación todavía no entró se vuelve a cancelar; con cinco intentos, `cancelacionQueNoEntra`. (D47)
4. Para cada cobro único `pendiente` con link: `pagosPorReferencia`; aplica lo que encuentre.
5. Detecta: un cobro aprobado de un débito no vigente, o dos cobros aprobados con el mismo `periodoDesde` en la misma
   suscripción (`cobroDuplicado`); un pago aprobado de una referencia nuestra sin cobro (`pagoSinCobro`); un débito vigente
   con monto distinto del de la suscripción (`montoDistinto`).
6. Entrega los `sucesos-pendientes` sin `entregadoEn` (D53).
7. Imprime un resumen: cuántos avisos, pagos nuevos, revisiones abiertas. Sin datos de la clienta.

La conciliación nunca crea un cobro en Mercado Pago ni devuelve dinero: lee, aplica, completa lo que se cortó con su misma
clave y repite cancelaciones. [Propuesta]

El segundo comando, `cobros:avanzar`, corre una vez por día (también en el proyecto 8): recalcula el estado de cada
suscripción no terminada con el reloj, crea los cobros de renovación por transferencia, aplica los aumentos y es **el
único** que termina los cupones (sección 13), y manda los correos de cada paso. Es idempotente: correrlo dos veces el mismo
día no cambia nada la segunda vez (los correos los cuida `avisos-enviados`). [Propuesta]

## 11. Lo que ve la clienta

**En su panel** (`/admin/suscripcion`, espacio del cliente, con `cobros.ver`):

- Una franja arriba de todo el espacio del cliente cuando la suscripción está `enGracia`, `pausada` o `vencida`, con
  el texto del parámetro de ese estado y el botón que lo arregla. Con `cobros.ver`; sin el permiso, la franja dice solo
  «Hay un tema con el pago del sitio. Avisale a quien lo administra.» (texto del panel).
- El plan, la periodicidad, el monto, el cupón y hasta cuándo, hasta cuándo está pagado y cuál es el próximo cobro.
- El historial de cobros, un renglón por período con su último estado en palabras (`Pagado`, `No entró`, `Esperando la
  confirmación`, `Devuelto`) y, si pagó días por adelantado, cuántos (D41, D48).
- Con `cobros.pagar`: «Pagar ahora» (el link del débito o del cobro pendiente), «Cambiar el medio de pago», «Ya transferí»,
  comprar una sección adicional, pagar un extra que le cargó Axs.
- Con `cobros.darDeBaja`: «Dar de baja el sitio» (sección 14) y, dentro del plazo, «Arrepentirme de la contratación».
  El arrepentimiento además tiene su botón **sin sesión**, en la primera pantalla del sitio de Axs (sección 14, D55).
- «Descargar mi contenido» (sección 14), con `cobros.ver`.

**Cuando un cobro falla** recibe el correo `cobroFallido` (asunto y cuerpo de los parámetros), con: el monto, la fecha
hasta la que el sitio sigue andando (el fin de la gracia) y el enlace al panel. La franja del panel dice lo mismo. No se le
muestra el motivo técnico del rechazo de Mercado Pago; se le dice que revise la tarjeta o cambie el medio de pago.
[Propuesta]

**Al volver del checkout** (`back_url` de Mercado Pago) llega al panel con la referencia; la pantalla consulta el estado
y dice «Estamos esperando la confirmación de Mercado Pago» hasta que el aviso entra. Nunca da por pagado lo que dice la
dirección de vuelta. [Propuesta]

**El visitante de un sitio pausado** ve la página neutra (sección 18).

## 12. El panel de Axs

En el espacio Axs, con `cobros.administrar`:

- **Cobros** (`/admin/cobros`): las suscripciones con su cliente, plan, estado, pagado hasta y monto, filtrables por
  estado; arriba, cuántas hay en cada estado, lo cobrado en el mes y las **transferencias que esperan confirmación**, con
  cuántos días llevan (D39). Cada fila abre la ficha.
- **Ficha de la suscripción** (`/admin/cobros/<id>`): el historial, los cobros, y las acciones: crear la suscripción de un
  cliente (plan, periodicidad, medio, cupón), crear un cobro de diseño o de extra, pasar a cortesía (con motivo), cambiar
  de plan o de periodicidad (vale desde el período siguiente), confirmar o rechazar una transferencia (con
  `cobros.confirmarTransferencias`), anotar la factura de un cobro, marcar como hecho un reembolso que hizo en Mercado
  Pago y, con `clientas.borrar`, «Borrar el contenido» de una suscripción `vencida` o dada de baja con `seBorraDesde`
  vencido (sección 14). Cada acción es un endpoint con Zod que exige su permiso y pasa por un servicio.
- **Para revisar** (`/admin/cobros/revisar`): `revisiones-de-cobros` abiertas, con «Resolver» y una nota.
- **Precios** y **Cupones**: las listas de Payload de `listas-de-precios` y `cupones` (con `precios.editar` y
  `cupones.editar`).
- **Avisos de pago**: la lista de Payload de `avisos-de-pago`, solo lectura.
- El inicio de Axs suma una tarjeta: suscripciones activas, en gracia y pausadas, revisiones abiertas y clientes sin
  suscripción (D57).
- La vista Clientas marca «Sin suscripción» en la fila de cada cliente que no tiene una viva (D57).

Las vistas propias comprueban su permiso con `exigirVista`, como las del panel por espacios. [Propuesta]

## 13. Cambios de precio y reajuste trimestral

- **Una lista nueva vale para todas las suscripciones** desde su fecha, también las que ya existen, en su próximo
  período, con `diasDeAvisoDeAumento` días de aviso. Una mensual paga el precio nuevo desde el primer cobro después de
  la fecha; una anual, desde su próxima renovación. [Decidido por Axs, a confirmar] (D2)
- **Sin índice automático.** Axs carga cada trimestre la lista nueva con los precios que decide (el IPC del INDEC es
  la referencia sugerida). La plataforma no calcula el aumento. [Decidido por Axs, a confirmar] (D3)
- **El aviso:** una lista solo se puede guardar con `vigenteDesde` al menos `diasDeAvisoDeAumento` días adelante (salvo
  la primera). La corrida siguiente de `cobros:avanzar` manda a cada clienta afectada el correo `aumento` con su precio de
  hoy, el nuevo y desde cuándo, y escribe en la lista `primerAvisoEn`.
- **Una lista avisada no se cambia** (D51): con `primerAvisoEn` escrito, la lista ya no se edita ni se borra, igual que una
  vigente (mensaje `Una lista de precios que ya se avisó no se cambia: creá una nueva.`). Si Axs se equivocó, crea otra con
  una fecha posterior, que a su vez se avisa.
- **La aplicación:** el día que la lista entra en vigencia, `cobros:avanzar` recalcula el monto de cada suscripción (el
  precio nuevo con su cupón, si le queda) y, en las automáticas, llama `cambiarMontoDeSuscripcion` antes de la fecha de su
  próximo cobro. **Solo se aplica a una suscripción cuyo correo `aumento` de esa lista está en `avisos-enviados` desde hace
  al menos `diasDeAvisoDeAumento` días**; si no (el comando no corrió, el correo falló, la clienta llegó después), esa
  suscripción sigue con su precio y el aumento se le aplica en el primer período que cumpla el plazo, contado desde su
  aviso. Así nadie paga un precio que no le avisaron. Un débito pausado no acepta el cambio [Doc MP]: queda una revisión.
  (D51)
- **Cupones que terminan:** el mismo paso, y ningún otro, pasa a `montoSinCupon` (o al precio de la lista vigente) la
  suscripción cuyo cupón ya no tiene períodos, con el correo `finDelDescuento`.

## 14. Baja, arrepentimiento, borrado y descarga

- **Baja voluntaria** (modelo, sección 5, punto 4) con `cobros.darDeBaja`: la clienta confirma escribiendo el nombre de su
  sitio. El servicio pasa el débito vigente a `cancelando` y pide su cancelación **en ese momento** (si la llamada falla,
  la conciliación la repite hasta que Mercado Pago diga `cancelled`), guarda `bajaPedidaEn` y el motivo, y el sitio sigue
  en el aire hasta `pagadoHasta`; ese instante queda como `terminadaEn`, la suscripción pasa a `dadaDeBaja` y
  `seBorraDesde = pagadoHasta + diasDeConservacion`. No se devuelve la parte del período que falta. Puede volver atrás
  mientras no pasó `pagadoHasta` (crea un débito nuevo con inicio en esa fecha y borra `terminadaEn`). [Decidido por Axs, a
  confirmar] (D13, D47)
- La baja se hace online y en dos pasos, sin pedir que escriba a nadie: lo que pide la ley para la contratación online
  (modelo, sección 5). [Propuesta, a confirmar con un contador o abogado]
- **Un cobro después de la baja** (un reintento tardío del débito, o un pago de un link viejo) nunca extiende el período y
  el sitio sigue sin servicio: abre `reembolsoPedido` con el monto, y lo devuelve una persona. [Decidido por Axs, a
  confirmar] (D43)
- **Arrepentimiento:** dentro de `diasDeArrepentimiento` días corridos (10, el mínimo que fija la ley de defensa del
  consumidor para la venta a distancia, a confirmar con un abogado) desde el primer pago, el arrepentimiento cancela el
  débito, escribe `terminadaEn = ahora` (así `calcularEstado` da `dadaDeBaja` en ese momento y el sitio sale del aire
  enseguida, no al fin del período) y abre `reembolsoPedido` con el monto. Axs devuelve el dinero desde Mercado Pago y lo
  marca hecho. Vale para el primer período del genérico y para el diseño del plan a medida mientras Axs no empezó el
  trabajo. [Decidido por Axs, a confirmar] (D14, D40)
- **El botón de arrepentimiento está donde lo pide la norma** (D55): la Resolución 424/2020 de la Secretaría de Comercio
  Interior pide un «botón de arrepentimiento» accesible desde la primera pantalla del sitio del proveedor, sin registrarse
  ni iniciar sesión. Por eso hay dos caminos, los dos con el mismo servicio `arrepentirse`:
  - **Sin sesión:** `POST /api/cobros/arrepentimiento`, público, con `{ correo, sitio }` (el correo con que pagó y el nombre o
    la dirección del sitio). Responde siempre lo mismo (`Recibimos tu pedido. Te mandamos un correo con el código del
    trámite.`), exista o no la suscripción, y con límite por dirección de confianza. Si el correo y el sitio coinciden con
    una suscripción dentro del plazo, manda al correo con que pagó un código de trámite y un enlace de confirmación de un
    solo uso que vence en 24 horas (`GET /api/cobros/arrepentimiento/<token>` muestra «Confirmar el arrepentimiento» y el
    `POST` lo hace). Pedir la confirmación por correo evita que cualquiera dé de baja el sitio de otra persona; el código
    del trámite es lo que la norma pide entregar. El botón que llama a esta ruta va en la **primera pantalla del sitio de
    Axs** (lo dibuja el proyecto 7, que recibe la función `pedirArrepentimiento` de `cms-client`, sección 19) y en el pie
    de cada correo de cobros. Hasta que el proyecto 7 exista no se vende nada (modelo, sección 9).
  - **El navegador del sitio de Axs llama la ruta directo** (D64): `POST` y `OPTIONS` responden CORS solo al origen de
    `URL_DEL_SITIO_DE_AXS` (`Access-Control-Allow-Origin` con ese origen exacto, métodos `POST`, cabecera `Content-Type`,
    sin credenciales); otro origen no recibe la cabecera. Así el límite por dirección de confianza ve a la persona, no al
    servidor del sitio. `OPTIONS` no cuenta para el límite. La dirección del botón es `RUTA_DEL_ARREPENTIMIENTO`
    (`/legales/arrepentimiento`, sección 19), la misma que usan los correos y el sitio.
  - **Y sin JavaScript** (D65): el formulario de esa página es un `<form method="post">` común hacia esta ruta, que no
    necesita CORS. Con `application/x-www-form-urlencoded` la ruta valida lo mismo, cuenta el mismo límite por dirección
    y responde una página HTML mínima con el mismo mensaje y un enlace de vuelta a `URL_DEL_SITIO_DE_AXS`, como la del
    enlace de confirmación; con JSON responde JSON como hasta ahora.
  - **Con sesión:** el botón «Arrepentirme de la contratación» de la vista «Suscripción», con `cobros.darDeBaja`, que no
    pide confirmación por correo.
  Que la confirmación por correo y el alcance sobre el diseño cumplan la norma hay que **confirmarlo con un abogado** antes
  de publicar. [Decidido por Axs, a confirmar]
- **Devolver dinero lo hace una persona**, no el sistema: un reembolso automático es dinero que sale y el primer año
  serán pocos. [Decidido por Axs, a confirmar] (D14)
- **Borrar el contenido** (D42): la acción de la ficha de Axs, con `clientas.borrar`, solo sobre una suscripción `vencida` o
  `dadaDeBaja` con `seBorraDesde` vencido. En una transacción: borra el sitio de la clienta con sus versiones, sus fotos,
  videos y productos (con sus archivos en disco, después de confirmar la transacción); borra las personas cuya única
  clienta es esa y le quita la clienta a las demás; **deja la fila de la clienta, anonimizada** (`nombre` «Cliente borrado
  <id>», `slug` `borrada-<id>`, `dominio` vacío, `estaActiva` falso, `anonimizadaEn` ahora), para que `suscripciones` y
  `cobros` sigan teniendo dueño; pasa la suscripción a `borrada` con `terminadaEn`. Deja una entrada en el historial y en
  el registro de cambios de acceso. No borra cobros, avisos ni revisiones. El borrado de una clienta por la colección
  `clientas` se rechaza mientras tenga cobros (mensaje `Este cliente tiene cobros: usá «Borrar el contenido» desde su
  suscripción.`). [Decidido por Axs, a confirmar]
- **Descargar mi contenido:** un JSON con los textos de su sitio publicado y de su borrador, y la lista de sus fotos y
  videos con su dirección pública, más sus productos si tiene. Un ZIP con los archivos queda para después: necesitaría una
  dependencia. [Decidido por Axs, a confirmar] (D13)

## 15. Reportes automáticos

El modelo deja abierto "a quién van y qué dicen (visitas, disponibilidad, qué se actualizó)" (sección 5).
[Decidido por Axs, a confirmar] (D16)

- **A la clienta, un correo al mes** (el día 1, desde `cobros:avanzar`), a la Titular: el estado de su suscripción y el
  próximo cobro, cuántas veces publicó su sitio en el mes y cuántos productos cambió, y la fecha de su última publicación.
  Visitas y disponibilidad no entran: hoy no se mide ninguna de las dos; las suma el proyecto 8, que pone el monitoreo.
- **A Axs:** la tarjeta del inicio (sección 12) y un correo semanal a `correoDeAvisosDeAxs` con las revisiones abiertas y
  las suscripciones que cambiaron de estado.

## 16. Permisos

Módulo `PERMISOS_COBROS` en `permisos/modulos/cobros.ts`. "Lo de plata entra como reservado con el proyecto de cobros"
(modelo, sección 3.1): todos son reservados. [Decidido el criterio; la lista, Propuesta] (D27)

| Clave | Nivel | Requiere | Qué deja |
|---|---|---|---|
| `cobros.ver` | clienta | `clientas.ver` | ver la suscripción y los cobros de su cliente, descargar su contenido |
| `cobros.pagar` | clienta | `cobros.ver` | pagar, cambiar el medio de pago, informar una transferencia, comprar un extra |
| `cobros.darDeBaja` | clienta | `cobros.ver` | dar de baja el sitio y arrepentirse |
| `cobros.administrar` | plataforma | `clientas.ver`, `cobros.ver` | ver todas las suscripciones, crearlas, cortesía, cobros de diseño y extras, revisiones, avisos de pago |
| `cobros.confirmarTransferencias` | plataforma | `cobros.administrar` | confirmar o rechazar una transferencia, marcar un reembolso |
| `precios.editar` | plataforma | `parametros.ver` | crear listas de precios |
| `cupones.editar` | plataforma | `parametros.ver` | crear, cambiar y apagar cupones |

- La Titular los recibe todos los de nivel clienta por ser dueña (`aportesDelPerfil`); el Dueño de Axs, todos. La Editora,
  ninguno: así una persona que solo edita textos no ve cuánto paga su cliente. Ningún perfil cambia en la base: alcanza la
  migración que suma los valores al enumerado de permisos.
- `parametros.editar` sigue cubriendo el grupo `cobros` del global. Los precios no están ahí: tienen su permiso.
- El aislamiento sigue aparte: toda regla de `suscripciones` y `cobros` pasa `campoClienta: "clienta"`.
- **Leer** `suscripciones` y `cobros` es `regla("cobros.ver", { campoClienta })`. `cobros.administrar` requiere `cobros.ver`,
  así quien administra también lee (por su alcance, que es `todas`). Al revés, una persona de Axs con `cobros.ver` y alcance
  `todas` lee todas las suscripciones sin `cobros.administrar`: es lo que dice su alcance, y como `cobros.ver` es reservado,
  solo el Dueño de Axs se lo da a alguien. Las acciones (crear, cortesía, cobros de diseño, revisiones, avisos de pago)
  piden `cobros.administrar`. Los dos casos tienen su test. [Propuesta] (D59)

## 17. Parámetros

Grupo `cobros` del global `parametros`. Cada uno con su `min`, su `max` y su mensaje en castellano antes del de Payload,
como los de hoy. Los cambios quedan en `cambios-de-parametros`. [Decidido: son parámetros; los valores, ejemplos del
modelo]

| Campo | Inicial | Rango | Qué |
|---|---|---|---|
| `diasDeGracia` | 7 | 1 a 30 | modelo, sección 5 |
| `diasDeConservacion` | 60 | 15 a 365 | modelo, sección 5 |
| `diasDeAvisoAntesDeBorrar` | 7 | 1 a 30 | "con aviso previo" |
| `diasDeAvisoDeAumento` | 30 | 0 a 90 | D2 |
| `diasDeArrepentimiento` | 10 | 10 a 30 | D14 |
| `diasDeAvisoDeRenovacion` | 5 | 1 a 15 | transferencia |
| `horasDeUnLinkDePago` | 72 | 1 a 720 | cobros únicos y primer pago por transferencia |
| `datosDeTransferencia` | vacío; sin datos no se ofrece la transferencia | hasta 500 caracteres | alias, CBU, titular |
| `correoDeAvisosDeAxs` | vacío | un correo | a dónde van los avisos para Axs |
| `textoDelSitioNoDisponible` | «Este sitio no está disponible por ahora.» | 10 a 200 | página neutra |
| `textosDeLaFranja` | uno por estado (`enGracia`, `pausada`, `vencida`) | hasta 200 | franja del panel |
| `correos` | un asunto (hasta 120) y un cuerpo (hasta 2000) por tipo de la sección 18 | | con marcas `{cliente}`, `{sitio}`, `{monto}`, `{fecha}`, `{enlace}`; una marca que no existe no se guarda |

## 18. Correos y página neutra

**Tipos de correo:** `pagoRecibido`, `cobroFallido`, `sitioPausado`, `avisoDeBorrado`, `renovacionPorTransferencia`,
`transferenciaRechazada`, `aumento`, `finDelDescuento`, `bajaConfirmada`, `arrepentimientoPedido` (el código y el enlace
de confirmación), `arrepentimientoFueraDePlazo` (el código y el motivo, cuando el pedido sin sesión ya no se puede tomar; D88),
`arrepentimientoRecibido`, `resumenMensual`, y para Axs `transferenciaInformada`, `resumenSemanal`. Todo
correo a la clienta lleva al pie el enlace al botón de arrepentimiento del sitio de Axs (D55). Cada texto sale de los parámetros, con un valor inicial escrito con las
reglas del copy (sin em-dash, sin relleno). [Propuesta]

**Cómo se mandan:** con `payload.sendEmail` detrás del puerto `Correo`. El adaptador de correo real (SMTP o un servicio)
se elige en el proyecto 8, que pone el servidor; hasta entonces Payload, sin adaptador, escribe el correo en la consola,
y los tests usan un `Correo` en memoria. Cada correo pasa antes por `avisos-enviados` (sección 6). Un correo que no se
pudo mandar no deshace el cobro: queda en el log y la próxima corrida no lo reintenta (ya tiene su fila); la franja del
panel dice lo mismo. [Propuesta] (D26)

**Página neutra** (D12, corregida por D61): `GET /api/sitios/<slug>/contenido` de un cliente sin servicio disponible
responde **200** con `{ "estado": "noDisponible", "mensaje": <textoDelSitioNoDisponible> }` y nunca el contenido, con la
misma caché que lo publicado. Que sea un 200 importa: el sitio pide lo publicado con `revalidate: 60`, y una respuesta 200
reemplaza en la caché de datos de Next a la versión anterior en la revalidación siguiente; un 503 podría no reemplazarla y
el sitio seguiría mostrando el contenido viejo. Con la cabecera `X-Vista-Previa` y un token válido sigue sirviendo el
borrador: la clienta pausada ve su sitio en el panel.
En `cms-client`, el esquema de la respuesta es la unión del contrato de siempre y `{ estado: "noDisponible", mensaje }`;
`obtenerSitio` (misma firma) lanza `SitioNoDisponible` (subclase de `ErrorCms`, con `mensaje`). Cada sitio lo atrapa en su
página y dibuja `SitioNoDisponible` de `packages/secciones/basicos` con ese mensaje, sin cabecera ni pie, con la paleta
neutra y `robots: { index: false }`. **La página responde 200, no 503**: una página del App Router no puede fijar su estado
HTTP, y ponerlo en el `proxy.ts` de cada sitio obligaría a consultar el CMS en cada petición. `noindex` saca la página de
los buscadores mientras dure la pausa. Que el sitio deje de mostrar el contenido dentro de los 60 segundos de la caché se
prueba con `next build && next start`, no solo con tests unitarios (tarea 8). Vale para los tres sitios de hoy
(`sites/genericos`, `sites/influencers/sabrina`, `sites/perfumerias/decants`) y los que vengan. [Decidido por Axs el
texto y la forma, a confirmar; el estado HTTP, Propuesta] (D12, D61)

## 19. Interfaces para los proyectos 6 y 7

### Lo que lee el sitio de Axs (proyecto 7)

`GET /api/cobros/precios`, público, con límite de peticiones, `Cache-Control: public, max-age=300`. En `cms-client`:

```ts
// packages/cms-client/src/cobros.ts
export const CLAVES_DE_PLAN = ["generico", "aMedida"] as const;
export const CLAVES_DE_EXTRA = ["seccionAdicional", "seccionNueva", "cargaDeContenido", "dominio", "productoDeLujo"] as const;
export const PERIODICIDADES = ["mensual", "anual"] as const;

export const PreciosPublicosSchema = z.object({
  moneda: z.literal("ARS"),
  vigenteDesde: z.string(),                           // AAAA-MM-DD
  proximaLista: z.object({ vigenteDesde: z.string() }).nullable(),
  descuentoAnual: z.number().int(),                   // 20
  diasDeArrepentimiento: z.number().int().positive().optional(), // 10: el parámetro de cobros (D111 del sitio de Axs)
  planes: z.array(z.object({
    clave: z.enum(CLAVES_DE_PLAN),
    nombre: z.string(),
    descripcion: z.string(),
    pagoInicial: z.number().int(),                    // 0 en el genérico
    cuotasDelPagoInicial: z.number().int(),           // 1 en el genérico
    mensual: z.number().int(),
    anual: z.number().int(),
  })),
  extras: z.array(z.object({
    clave: z.enum(CLAVES_DE_EXTRA),
    nombre: z.string(),
    descripcion: z.string(),
    monto: z.number().int(),
    desde: z.boolean(),
  })),
});
export type PreciosPublicos = z.infer<typeof PreciosPublicosSchema>;
export function obtenerPrecios(opciones?: OpcionesCliente): Promise<PreciosPublicos>;  // revalidate 300
```

El sitio de Axs no escribe ningún precio ni nombre de plan: los lee de acá. También el plazo de arrepentimiento, que dice la página del botón (opcional: un CMS de antes no lo manda).

**El botón de arrepentimiento** (sección 14, D55) va en la primera pantalla del sitio de Axs y llama:

```ts
export function pedirArrepentimiento(pedido: { correo: string; sitio: string }, opciones?: OpcionesCliente):
  Promise<{ mensaje: string }>;   // POST /api/cobros/arrepentimiento; siempre el mismo mensaje; credentials: "omit"
export const RUTA_DEL_ARREPENTIMIENTO = "/legales/arrepentimiento";  // también por @axs/cms-client/claves (D64)
```

### Lo que llama el alta (proyecto 6)

**Cotizar** (público, para la pantalla de pago con cupón): `POST /api/cobros/cotizar` con
`{ plan, periodicidad, codigoDeCupon? }`, límite de 20 por minuto por dirección de confianza y de 200 cupones fallidos por
hora en total (probar cupones no puede ser barato: con códigos de 6 caracteres como mínimo y estos topes, adivinar uno
lleva años; D54).

```ts
export const CotizacionSchema = z.object({
  plan: z.enum(CLAVES_DE_PLAN), periodicidad: z.enum(PERIODICIDADES), moneda: z.literal("ARS"),
  precioDeLista: z.number().int(), descuentoAnual: z.number().int(),
  cupon: z.object({ codigo: z.string(), descuento: z.number().int(), periodos: z.number().int().nullable() }).nullable(),
  total: z.number().int(), totalSiguiente: z.number().int(),
});
export function cotizar(pedido: { plan; periodicidad; codigoDeCupon?: string }, opciones?: OpcionesCliente):
  Promise<{ ok: true; cotizacion: Cotizacion } | { ok: false; mensaje: string }>;
```

Un cupón que no existe, vencido, agotado o que no vale para ese plan da el mismo `{ ok: false, mensaje: "Ese cupón no
existe o ya no vale." }` (no dice cuál de las cuatro).

**Iniciar la suscripción** (dentro del CMS: el endpoint del alta lo escribe el proyecto 6 y llama esto):

```ts
// apps/cms/src/cobros/servicios/iniciarSuscripcion.ts
export interface PedidoDeSuscripcion {
  clientaId: number;
  plan: "generico";                       // el a medida lo da de alta Axs desde el panel
  periodicidad: "mensual" | "anual";
  medio: "automatico" | "transferencia";
  codigoDeCupon?: string;
  correoDelPagador: string;
  urlDeRetorno: string;                   // https y de una de las URLS_DE_RETORNO_PERMITIDAS (D60)
}
export type SuscripcionIniciada =
  | { suscripcionId: number; referencia: string; monto: number; medio: "automatico"; urlDePago: string }
  | { suscripcionId: number; referencia: string; monto: number; medio: "transferencia"; cobroId: number;   // B2
      datosDeTransferencia: string; venceEl: string };
export function iniciarSuscripcion(req: PayloadRequest, pedido: PedidoDeSuscripcion): Promise<SuscripcionIniciada>;

// B1: también el actor de sistema, para el alta sola (quien contrata todavía no tiene cuenta)
export function informarTransferencia(req: PayloadRequest, cobroId: number, datos: string): Promise<void>;

// B3: cierra una suscripción pendiente que nadie autorizó (la vista previa venció, la persona se fue)
export function descartarSuscripcionPendiente(req: PayloadRequest, suscripcionId: number): Promise<void>;
```

Las tres de abajo las pidió el diseño del proyecto 6 (`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/`) y
viven en este proyecto (D62):

- **B1:** `informarTransferencia` acepta una persona con `cobros.pagar` sobre un cobro de su cliente **o el actor de
  sistema** (el alta sola llama con él, después de su control anti-bots).
- **B2:** la variante de transferencia de `SuscripcionIniciada` devuelve `cobroId`, el cobro pendiente del primer período,
  que es lo que `informarTransferencia` necesita.
- **B3:** `descartarSuscripcionPendiente` opera con `cobros.administrar` o el actor de sistema, y solo sobre una suscripción
  `pendiente` sin ningún cobro aprobado. Pasa cada débito no cancelado a `cancelando` y pide su cancelación en Mercado Pago
  (la conciliación repite lo que no entre, como en D47), anula el cobro de transferencia pendiente, escribe `terminadaEn` y
  `motivoDeBaja: "descartada"` y deja la suscripción `dadaDeBaja`, así la clienta puede tener otra. Un pago que llegue
  después sobre ella abre `reembolsoPedido` y no la revive (D43).

Opera quien llama: una persona con `cobros.administrar` (el alta hecha por Axs, que manda el link) o el actor de sistema
(el alta sola, que hace su propio control anti-bots antes). Cualquier otra persona: `PermisoDenegado`. Es idempotente
como dice la sección 8.1, y si Mercado Pago no contesta deja la fila `pendiente` con su débito `pedido`: llamarla de nuevo
reusa la misma clave de idempotencia (D58). `urlDeRetorno` tiene que empezar con una de las direcciones de
`URLS_DE_RETORNO_PERMITIDAS` (variable de entorno: la del panel y la del sitio de Axs); otra, `ReglaIncumplida` (así nadie
usa el checkout para mandar a la clienta a otro sitio).

**Saber que pagó:**

```ts
// apps/cms/src/cobros/eventos.ts
export type SucesoDeCobro =
  | { tipo: "suscripcionActivada"; clientaId: number; suscripcionId: number; primeraVez: boolean }
  | { tipo: "suscripcionPausada" | "suscripcionDadaDeBaja"; clientaId: number; suscripcionId: number };
export function alSuceder(oyente: (suceso: SucesoDeCobro, req: PayloadRequest) => Promise<void>): void;
```

Cada suceso se escribe en `sucesos-pendientes` en la misma transacción que el pago (D53). Después de confirmar se entrega
a los oyentes; si el proceso muere antes o un oyente falla, la conciliación lo entrega en su corrida siguiente. Un oyente
que falla no deshace el pago. **Un oyente puede recibir el mismo suceso más de una vez** (entrega al menos una vez) y tiene
que ser idempotente: el del proyecto 6 no manda dos veces los accesos (puede usar `avisos-enviados` con la clave del
suceso). El proyecto 6 registra el suyo (los accesos y el manual por correo) en `payload.config.ts`.

**La pantalla de vuelta del checkout:** `GET /api/cobros/estado/<referencia>`, público, límite por dirección, responde
solo `{ estado: "esperandoPago" | "pagado" | "rechazado" | "vencido" }` (ningún dato de la clienta; la referencia es
larga y al azar). En `cms-client`: `consultarEstadoDelPago(referencia, opciones?)`.

**Lo que también usa el 6:** `servicioDisponible(payload, clientaId): Promise<boolean>` para saber si un sitio sale al
público (la vista previa del alta no lo necesita: usa el token de siempre).

## 20. Pruebas sin cobrar de verdad

- **La suite usa siempre el adaptador falso** (sección 4). Los avisos de los tests se firman con un secreto de prueba y
  entran por la ruta real.
- **El adaptador de Mercado Pago se prueba con un `fetch` inyectado** que responde con ejemplos guardados de la
  documentación y **lanza si alguien intenta salir a la red**. Comprueba la URL, el método, las cabeceras
  (`Authorization`, `X-Idempotency-Key`), el cuerpo y la lectura de cada respuesta.
- **La firma** se prueba con un vector armado a mano con `openssl dgst -sha256 -hmac` (el ejemplo de la ayuda 51017) más
  los casos que rompen (`data.id` en mayúsculas, sin `v1`, otro secreto, firma de otro largo), los que Mercado Pago
  acepta (sin `data.id` o sin `x-request-id`, con esa parte fuera del manifiesto) y un `ts` viejo, que pasa y solo se
  anota (D45).
- **Lo que una prueba unitaria no muestra** (la caché de Next con la página neutra) se prueba con `next build && next start`
  (tarea 8).
- **La prueba en modo de prueba de Mercado Pago es manual**, una vez antes de cerrar (tarea 23): Fabricio crea las dos
  cuentas de prueba y la aplicación en la cuenta vendedora de prueba; las credenciales van en la línea del comando, nunca
  en un archivo del repo; el aviso llega por un túnel a la máquina local. Ningún agente crea cuentas, aplicaciones ni
  credenciales.

## 21. Seguridad y secretos

- Las credenciales de Mercado Pago de Axs (el token y la clave secreta de los avisos) se cargan desde el panel de Axs y se
  guardan cifradas con `CLAVE_DE_CIFRADO_DE_CREDENCIALES`, que vive solo en el entorno; sin credenciales en la base se usan
  `MP_ACCESS_TOKEN` y `MP_SECRETO_DE_AVISOS` del entorno (D92). Ninguna respuesta las devuelve, no salen en ningún log ni
  error (el adaptador quita `Authorization` de todo lo que registra) y no las ve el navegador.
- Axs nunca ve ni guarda datos de tarjetas: todo se carga en el checkout de Mercado Pago. [Decidido, modelo sección 8]
- Ningún endpoint de cobros acepta un monto del navegador: el monto sale siempre de la lista vigente, del cupón o del
  cobro guardado.
- Las referencias son al azar (`crypto.randomBytes`), no secuenciales ni con datos personales.
- Los endpoints públicos (`precios`, `cotizar`, `estado`, `arrepentimiento`, y `avisos` solo para las firmas que fallan)
  tienen límite de peticiones y contestan sin detalle de errores internos, como el de contenido.
- **La dirección de confianza** (D54): `lib/rateLimit.ts` hoy toma el primer valor de `x-forwarded-for`, que manda el
  cliente y se puede inventar. Los endpoints de cobros usan `direccionDeConfianza(cabeceras, entorno)`: con
  `PROXIES_DE_CONFIANZA=<n>` (la cantidad de proxies propios delante del CMS, que fija el proyecto 8), el valor que está
  `n` lugares desde el final de `x-forwarded-for`; sin la variable, una sola clave para todos (el límite pasa a ser
  global, que es lo seguro). El límite sigue en memoria (D1 del hardening): con varias instancias se divide, y el proyecto 8
  lo revisa.
- `URLS_DE_RETORNO_PERMITIDAS` y `URL_DEL_SITIO_DE_AXS` (para el enlace al botón de arrepentimiento de los correos) van en el
  entorno, como los secretos.
- La cuenta de Mercado Pago de Axs tiene que tener los datos del vendedor verificados antes de cobrar [Doc MP]: lo hace
  Fabricio antes del proyecto 8.
- **No se cobra de verdad antes de que el proyecto 8 programe `cobros:conciliar` y `cobros:avanzar`** (D44): sin ellos
  nada termina los cupones, aplica los aumentos, crea las renovaciones por transferencia, repite cancelaciones ni recupera
  avisos perdidos. El proyecto 5 no suma un programador propio.

## 22. Lo que queda fuera

- El formulario del alta, el sitio generado y los accesos por correo (proyecto 6); el sitio de Axs y su embudo
  (proyecto 7).
- El adaptador de correo real, la programación de los dos comandos, el monitoreo de disponibilidad y las visitas
  (proyecto 8).
- Facturación electrónica (las facturas se emiten a mano, modelo sección 5).
- Cobros a los visitantes de la clienta y el Mercado Pago de la clienta (modelo, sección 8).
- Si las personas que suma una clienta se cobran como extra (modelo, sección 3.1, abierto): `maximoDePersonas` sigue como
  lo edita Axs.
- Reembolsos automáticos, ZIP de descarga, varios cupones por suscripción, cambio de plan a mitad de período.

## 23. Riesgos

- **Cobrar dos veces:** dos débitos vivos (pedir de nuevo, cambio de medio de pago, deshacer una baja) o un aviso aplicado
  dos veces. Lista `debitos` con uno solo vigente, cancelaciones repetidas hasta que entran, la conciliación de cada débito
  no cancelado, `aprobadoEn` escrito una vez, `idDelCobroDelDebito` e `idDelPago` únicos, el candado por suscripción y la
  revisión `cobroDuplicado` para todo cobro de un débito no vigente.
- **Un cobro después de terminar:** nunca extiende, el sitio sigue sin servicio y abre `reembolsoPedido`.
- **Un aviso falso:** la firma y que el estado se consulte siempre a Mercado Pago (la ventana de tiempo no protege nada que
  la consulta no proteja ya, y rechazaría reintentos legítimos).
- **Perder un aviso:** guardar antes de contestar, 500 si no se pudo, reprocesar y conciliar; ningún cobro único con
  `notification_url` propia.
- **Perder un suceso:** la bandeja `sucesos-pendientes`, escrita en la misma transacción y vaciada por la conciliación.
- **Fechas:** días de Argentina con el servidor en UTC (`finDelDiaArgentino`, `sumarPeriodo` en el calendario de Argentina),
  fines de mes y años bisiestos.
- **Cobrar un precio no avisado:** la lista avisada no se cambia y el aumento se aplica solo con su aviso viejo.
- **Aislamiento:** dos colecciones nuevas con datos de cliente, y la bandeja de revisiones.
- **Bajar un sitio pagado:** la migración de cortesía para los que existen, el aviso al publicar un cliente sin
  suscripción, la transferencia informada que sostiene la gracia, y `servicioDisponible` probado contra cada estado.
- **Un sitio pausado que sigue mostrándose:** la señal viaja en un 200 que reemplaza la caché, probado con `next build`.
- **Revertir y perder dinero:** todo `down()` se niega si hay filas reales.
- **Borrar de más:** «Borrar el contenido» deja la clienta anonimizada y todo el libro de cobros; la colección `clientas`
  ya no borra una clienta con cobros.
- **La API de Mercado Pago cambia:** Zod en el borde falla fuerte y la conciliación lo hace visible en «Para revisar».
