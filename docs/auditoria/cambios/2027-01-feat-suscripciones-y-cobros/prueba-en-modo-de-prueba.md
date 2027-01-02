# Prueba en el modo de prueba de Mercado Pago y reglas rotas a propósito

Tarea 23 de `tareas.md`. Tiene dos partes: las reglas rotas a propósito (Paso 8), que se hicieron el 2026-12-28 sin
cuentas de Mercado Pago, y los pasos 1 a 7c, que **hace Fabricio con sus cuentas de prueba** (el plan prohíbe que un
agente cree aplicaciones, cuentas de prueba o credenciales). Este documento no lleva credenciales, cuentas ni correos:
lo que se observe se anota acá sin ellos.

## Paso 8: reglas rotas a propósito

**Cómo se hizo.** Sobre una copia del repositorio (un `git worktree` de `08bff4a` en un directorio temporal, borrado al
terminar), una regla por vez: se rompió el código, se corrió la parte de la suite que debía notarlo y se restauró el
archivo con `git checkout`. Ninguna rotura tocó el árbol de trabajo real. La suite contra Postgres usó las bases
`axs_test_*` que crean y borran los propios tests. Las nueve reglas fueron notadas por al menos un test; no hizo falta
escribir ninguno.

| Regla | Cómo se rompió | Test que la notó |
|---|---|---|
| `campoClienta` en `cobros` (aislamiento entre clientes) | En `collections/cobros/Cobros.ts`, `read: regla("cobros.ver", { campoClienta: "clienta" })` pasó a `regla("cobros.ver")` | `reglas-de-aislamiento.test.ts`: «cobros: read nunca da todo a quien trabaja para una sola clienta». Además, 4 tests de `cobros/colecciones.test.ts` (el filtro por otro cliente, el id de otro cliente da 403 o 404, lectura por REST y por la API local con `overrideAccess: false`) |
| Aceptar una firma que no coincide (Foco 1) | En `adaptadores/mercadoPago/firma.ts`, `iguales()` devuelve siempre `true` | 4 tests de `unitarios/cobros/firma.test.ts` («la firma de otro secreto no verifica», «una firma de otro largo no verifica y no lanza», mayúsculas, otro `data.id`, `x-request-id` o `ts`) y 10 de `cobros/ruta-de-avisos.test.ts` (los 401 de «Foco 1», el 429 a la firma 31, el límite por dirección) |
| `servicioDisponible` lee el estado guardado | En `servicios/servicioDisponible.ts`, el estado sale de `suscripcion.estado` y no de `calcularEstado` con el reloj | 7 tests de `cobros/servicio-disponible.test.ts` («usa el reloj aunque el estado guardado diga activa», «es falso en pausada», «es falso en vencida», «una baja pedida cuyo período ya pasó está dada de baja aunque el estado guardado diga activa», la transferencia rechazada) y 4 de `cobros/sitio-no-disponible.test.ts` (un sitio pausado responde 200 con `noDisponible` y sin contenido) |
| `cobros.ver` dado sin reservarlo | En `permisos/modulos/cobros.ts`, `reservado: true` pasó a `false` en `cobros.ver` | `unitarios/permisos/cobros.test.ts`: «solo un dueño reparte un perfil con cobros.ver» y «los siete permisos de cobros son reservados». También `catalogo.test.ts` (dos tests) y `motor.test.ts` («un perfil dueño aporta todos los reservados de su tipo») |
| Un débito que no es el vigente extiende | En `dominio/pagos.ts`, la rama `pago.origen === "debitoNoVigente"` de `aplicarPago` se desactivó (rotura A); y en `servicios/aplicarPagoGuardado.ts`, el origen se fijó siempre en `debitoVigente` (rotura B) | A: `unitarios/cobros/pagos.test.ts` («un pago aprobado de un débito no vigente no extiende y pide cobroDuplicado»), `cobros/procesar-aviso.test.ts` (los dos de «un cobro de un débito no vigente», cancelado y cancelando) y `cobros/conciliar.test.ts` (el débito viejo autorizado en otra pestaña). B: los mismos tres de integración |
| Ignorar `terminadaEn` | En `dominio/estados.ts`: sin la línea de `calcularEstado` que da `dadaDeBaja` desde `terminadaEn` (rotura A); y `estaTerminada` sin mirar `terminadaEn` (rotura B) | A: `unitarios/cobros/estados.test.ts` (3: «con terminadaEn escrito, calcularEstado da dadaDeBaja desde ese instante», «terminadaEn manda sobre una cortesía y sobre una transferencia en espera», «estaTerminada coincide con calcularEstado») y `cobros/baja.test.ts` («cobros:avanzar cancela un débito que sigue vivo en una suscripción dada de baja»). B: `estados.test.ts` (2), `cobros/baja.test.ts` («un pago que llega después del arrepentimiento no extiende ni reactiva», «un cobro aprobado del débito entre el pedido de la baja y pagadoHasta no extiende y abre reembolsoPedido») y `cobros/procesar-aviso.test.ts` (2 de «una suscripción terminada») |
| Reconocer al actor de sistema por su forma y no por su referencia (D86) | En `permisos/actorDeSistema.ts`, `esActorDeSistema` compara `id`, `collection` y `email` en vez de `usuario === ACTOR_DE_SISTEMA` | `unitarios/permisos/actor-entre-copias.test.ts`: «sigue sin valer una copia, un objeto con el mismo id y correo, ni lo que llega en JSON», y `integracion/persona.test.ts`: «una copia del actor de sistema no es el actor de sistema» |
| La ruta pública del arrepentimiento llama `arrepentirse` en el `GET` | En `app/api/cobros/arrepentimiento/[token]/route.ts`, el `GET` llama `confirmarArrepentimiento` en lugar de solo mirar `pedidoVigente` | `cobros/arrepentimiento-sin-sesion.test.ts`: «abrir el enlace muestra el botón y no cambia nada: los programas de correo abren los enlaces» y «muchos pedidos con otros tokens no bloquean un enlace real, y un token tiene su propio límite» |
| Contar el tope de cupones fallidos después del `await` de la base | En `app/api/cobros/cotizar/route.ts`, el pedido mira el contador, espera a `cotizarParaElPublico` y recién suma el fallido | `cobros/precios-y-cotizar.test.ts`: «con el contador en 199, varios pedidos en paralelo con cupones que no valen: solo uno se contesta y el resto recibe 429» |

**Lo que dejó la tabla**

- Ninguna regla pasó sin que un test la notara: no hay nada para parar ni para informar.
- La rotura de `terminadaEn` tiene dos barreras (el cálculo del estado y `estaTerminada`) y cada una la nota un grupo de
  tests distinto. La de `servicioDisponible` la notan los tests propios de ese servicio y los del contenido público.
- En la primera corrida de la rotura del tope de cupones la rotura misma devolvía dos veces el lugar y hacía fallar
  también al test del tope de 200. Se corrigió la rotura (un solo regreso) y se repitió: la nota de la tabla es la de la
  corrida corregida, en la que falla solo el test de los pedidos en paralelo.
- Todas las roturas se restauraron: el árbol de la copia quedó limpio después de cada una y la copia se borró al terminar.

## Pasos 1 a 7c: los hace Fabricio con sus cuentas de prueba

Pendiente: la hace Fabricio con sus cuentas de prueba. Antes hay que crear, en su cuenta de Mercado Pago de Argentina,
una cuenta de prueba vendedora, una compradora y una aplicación en la vendedora, con los tópicos «Planes y
suscripciones» y «Pagos» apuntando a un túnel a `http://localhost:3101/api/cobros/avisos/mercado-pago`. Con la
aplicación salen el token de acceso de la vendedora y el secreto de avisos. Desde la tarea 25 (D92) se cargan **desde el
panel**, en «Cobros · Mercado Pago», y se guardan cifrados; nunca van en un archivo ni en este documento. El entorno
(`MP_ACCESS_TOKEN`, `MP_SECRETO_DE_AVISOS`, en la línea del comando) sigue sirviendo de respaldo mientras la base no tenga
las dos. Las casillas se tachan cuando se observó el resultado, y lo observado se anota debajo de cada paso sin cuentas,
correos ni credenciales.

- [ ] **Paso 1: Preparar.** CMS en el puerto 3101 con una base `axs_verif_mp` (se borra al terminar) y, en la misma línea
  del comando, `CLAVE_DE_CIFRADO_DE_CREDENCIALES` (32 bytes al azar en base64, por ejemplo con `openssl rand -base64 32`;
  sin ella el panel no deja guardar). Entrar con el Dueño de Axs a «Cobros · Mercado Pago» y pegar el token de acceso de la
  vendedora (se prueba contra Mercado Pago antes de guardarlo) y el secreto de avisos de su aplicación. Observar: la vista
  dice «Configurado, termina en …» con los últimos cuatro de cada una, «De prueba» para el token, quién y cuándo; el
  registro de parámetros tiene una entrada por cada una, sin el valor; y la base tiene la lista de precios inicial del
  modelo. Como alternativa, las del entorno de antes (`PROVEEDOR_DE_PAGOS=mercadoPago`, `MP_ACCESS_TOKEN`,
  `MP_SECRETO_DE_AVISOS`): la vista dice «Se usan las del servidor».
  - Cambiar el token por otro de la misma cuenta y repetir el paso 2 sin reiniciar el CMS: el débito nuevo sale con el
    token nuevo (D92, regla 7).
  - Con un débito ya autorizado (después del paso 2), pegar el token de **otra** cuenta de prueba: el panel avisa que hay 1 débito
    automático activo y no guarda hasta «Guardar igual» (D95); volver a la cuenta de la vendedora del mismo modo. Sin las
    credenciales de Mercado Pago en el entorno, borrar las guardadas pregunta antes (los cobros pasarían al proveedor de prueba);
    con `NODE_ENV=production` se niega (D96).
  - Pendiente del proyecto 8 (D73): enganchar la guarda de producción (`elegirProveedor` con `NODE_ENV=production`) al
    arranque del CMS. Hoy solo dispara en el primer uso de `dependenciasDeCobros`.
- [ ] **Paso 2: Débito mensual con la tarjeta de prueba `APRO`.** Iniciar una suscripción, abrir el link con la
  compradora de prueba y autorizar. Observar: llega el aviso con firma válida (una fila en `avisos-de-pago`, procesada);
  hay un cobro `aprobado`; la suscripción pasa a `activa`; `pagadoHasta` es un mes después del día del pago (en el
  calendario de Argentina); el débito de la fila de `debitos` queda `autorizado` y `vigente`. Mirar también la franja y
  «Suscripción» en el panel de esa clienta.
- [ ] **Paso 3: Rechazo al autorizar.** Con el titular de rechazo de las tarjetas de prueba. La tarjeta falla en la
  autorización del checkout, no en un cobro mensual. Observar: el débito sigue `pending`, la suscripción sigue
  `pendiente`, no llega ningún cobro y la clienta puede volver a intentar con el mismo link. Un cobro mensual que falla y
  la gracia no se pueden provocar en el modo de prueba (el reloj de Mercado Pago no se adelanta): los cubren los tests con
  el adaptador falso (tareas 2, 12 y 18).
- [ ] **Paso 4: Diseño en cuotas.** Un cobro de diseño con Checkout Pro. Observar: el checkout ofrece como mucho 3
  cuotas; no ofrece Rapipago ni Pago Fácil (D56); y **el aviso del pago llega firmado por la URL de la aplicación sin
  `notification_url` en la preferencia** (D46). Si no llega, la tarea se detiene y se informa. Anotar también el campo del que
  sale la suscripción de ese pago.
- [ ] **Paso 4b: El correo del pagador.** Autorizar un débito con la compradora de prueba usando un `payer_email` distinto
  del de esa cuenta. Observar y anotar si Mercado Pago lo rechaza, lo acepta o pide iniciar sesión con la cuenta de ese
  correo. De eso depende qué le pide el alta del proyecto 6 a la persona y si `correoDelPagador` tiene que ser el de su
  cuenta de Mercado Pago.
- [ ] **Paso 5: Aviso repetido.** Reenviar un aviso desde el simulador del panel de la aplicación. Observar: una sola
  fila en `avisos-de-pago`, un solo cobro, el período extendido una vez. Anotar el `ts` y el `x-request-id` del original y
  del reenvío: si el `ts` se repite, confirma D45.
- [ ] **Paso 6: Conciliación.** Apagar el túnel, pagar otro cobro, prenderlo y correr `cobros:conciliar` (con el entorno
  del paso 1). Observar: el pago aplicado y una sola extensión del período; la salida del comando lista los pagos nuevos y
  las revisiones abiertas; una segunda corrida seguida no cambia nada.
- [ ] **Paso 7: Cambio de monto y cancelación.** Cargar una lista de precios nueva y correr `cobros:avanzar` con `--ahora`
  en su fecha de vigencia. Observar el monto nuevo en el débito de Mercado Pago. Después dar de baja desde «Suscripción»
  y observar el débito cancelado en Mercado Pago.
- [ ] **Paso 7b: Dos débitos.** Pedir el débito, pedirlo otra vez con otra periodicidad y autorizar **el link viejo**.
  Observar: su cobro no extiende, abre la revisión `cobroDuplicado` en «Para revisar», y la conciliación lo encuentra aunque
  el aviso no llegue (D47). El débito nuevo sigue siendo el vigente.
- [ ] **Paso 7c: Descartar un pendiente.** Iniciar un débito, no autorizarlo y descartarlo con
  `descartarSuscripcionPendiente`. Observar el débito cancelado en Mercado Pago y que su link ya no deja autorizar.

## Preguntas abiertas que dejaron las tareas anteriores

Respuestas que solo Mercado Pago puede dar. Cada una dice dónde se corrige el adaptador si la respuesta es otra (D74).

1. **¿El `back_url` de un preapproval trae `external_reference`?** (tarea 20, paso 2 o 3). De eso depende que la
   pantalla de vuelta reconozca la suscripción a partir de lo que trae la dirección de vuelta, sin otra consulta.
2. **¿Abrir el link de un débito ya autorizado («Pagar ahora») cobra un período vencido?** (tarea 20, pasos 2 y 7).
   Anotar qué pasa con la clienta en gracia: si el débito autorizado no cobra el período vencido, «Pagar ahora» no la
   pone al día.
3. **¿Cómo contesta Mercado Pago a una `X-Idempotency-Key` repetida mientras la primera todavía está en vuelo?**
   (tarea 10, D58). Se prueba mandando dos pedidos de débito con la misma clave casi a la vez. Anotar si contesta con la respuesta de la
   primera, con un error o con un segundo recurso.
4. **¿`/preapproval` y `/checkout/preferences` respetan `X-Idempotency-Key`?** De eso depende que repetir un pedido
   cortado no cree un débito o un link de más.
5. **El correo del pagador (paso 4b).** ¿Hace falta que `payer_email` coincida con la cuenta de la clienta?
   ¿`payer.email` choca con las cuentas de prueba?
6. **¿De qué campo sale la suscripción de un pago?** `point_of_interaction.transaction_data.subscription_id` o, si no
   está, `metadata.preapproval_id`.
7. **Formato de fechas:** ¿acepta la preferencia fechas ISO con `Z`?
8. **¿`/authorized_payments/search` pagina con `offset` y `limit`?** La conciliación lo recorre así (corta en el
   desplazamiento 10.000).
9. **D45:** ¿el `ts` de un aviso reenviado se repite? (paso 5). **D46:** ¿el aviso de un pago de Checkout Pro llega sin
   `notification_url` en la preferencia? (paso 4).

## Cuando se hagan los pasos

Pasar lo observado a este documento (sin credenciales, cuentas ni correos), tachar la casilla, y si una respuesta cambia
una decisión, agregar la entrada fechada en `decisiones.md`. Cumplido esto, y con D45 y D46 confirmadas, queda cumplida la
condición 5 de «Antes de cobrar en producción» del `README.md`.
