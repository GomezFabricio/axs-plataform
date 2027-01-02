# Decisiones: suscripciones y cobros

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y, en las de producto, cuánto cuesta si está mal. Las
decisiones de producto que Fabricio delegó el 2026-12-20 llevan la marca **[Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las cinco que más conviene que mire están en el
`README.md`, sección «Para Fabricio».

Numeración: D1 a D62 son de este expediente (D39 a D61, de la revisión del diseño del 2026-12-20; D62, de lo que pidió el
diseño del proyecto 6). Las de otro se citan con su carpeta («D55 del proyecto 4»).

---

## D1: Fabricio delega las decisiones de producto (2026-12-20)

Fabricio: «Tienes libertad de desicion, luego corregimos si es necesario». **Qué:** el diseño decide cada pregunta que el
modelo deja abierta para el proyecto 5 y la marca. **Por qué:** que ningún paso del plan espere una respuesta.

## D2: Un precio nuevo vale también para las que ya están suscriptas, con aviso (2026-12-20)

El modelo lo deja abierto dos veces (secciones 2.3 y 5). **Qué:** una lista de precios nueva se aplica a todas las
suscripciones desde su próximo período (la anual, en su renovación), con `diasDeAvisoDeAumento` (30) días de aviso por
correo. **Por qué:** los precios se reajustan cada trimestre por la inflación [Decidido el 2026-12-17]; si cada clienta
conservara su precio, en un año las primeras pagarían una fracción del real y el ingreso del negocio es la suscripción.
**Si está mal:** si Fabricio prefiere que conserven el precio, cada suscripción ya guarda su `monto`; alcanza con que
`cobros:avanzar` no aplique la lista nueva a las existentes (una condición y sus tests, menos de una tarea). Los correos
de aumento ya mandados no se pueden deshacer. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D3: El reajuste trimestral lo carga Axs a mano, sin índice automático (2026-12-20)

**Qué:** Axs crea la lista del trimestre siguiente con los montos que decide; el IPC del INDEC es la referencia sugerida.
**Por qué:** un índice automático necesita una fuente externa que se puede caer o cambiar, y Fabricio puede querer
redondear o no aumentar. **Si está mal:** sumar un cálculo sugerido desde un índice es una función pura más en el panel de
precios; nada de lo construido cambia. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D4: Débito sin plan asociado, uno por suscripción (2026-12-20)

**Qué:** `POST /preapproval` sin `preapproval_plan_id`, con `status: pending` y el `init_point` como link de pago.
**Por qué:** con plan, cambiar su monto pisa el de todas sus suscripciones (documentación de gestión de suscripciones),
lo que choca con los cupones de distinta duración y con el aviso de aumento por clienta. Sin plan, cada suscripción
tiene su monto. **Costo:** cada link se crea por API; el proyecto 6 lo hace igual desde la vista previa. [Propuesta]

## D5: Cobro automático solo con tarjeta o dinero en cuenta; la transferencia se confirma a mano (2026-12-20)

**Qué:** confirma la propuesta del modelo (sección 5) con la documentación: los medios de Suscripciones son
`credit_card`, `debit_card` y `account_money`. **Por qué:** es lo que ofrece Mercado Pago. La tarjeta de débito también
sirve para el cobro automático, cosa que el modelo no decía. [Propuesta, confirmada con la documentación]

## D6: El anual es un cobro por año, sin cuotas (2026-12-20)

**Qué:** la periodicidad anual es el mismo débito con `frequency: 12`. **Por qué:** el débito automático no ofrece
cuotas, y un anual en cuotas sería un cobro único por año fuera del débito (otro camino de renovación que mantener).
**Si está mal:** si Fabricio quiere el anual en cuotas, se cobra con Checkout Pro como el diseño y la renovación pasa a
ser un link anual con aviso, como la transferencia: una tarea más, sin cambiar el modelo de datos. Hasta que se decida,
una clienta anual que no tiene el total en su tarjeta elige la mensual. [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]

## D7: Las cuotas del diseño se topean con `installments` de Checkout Pro (2026-12-20)

**Qué:** el cobro del diseño es una preferencia con `payment_methods.installments = aMedida.cuotasDelDiseno` (3). Cuántas
cuotas ve cada clienta y con qué interés lo decide su tarjeta y su banco dentro de ese tope. **Por qué:** responde lo
que el modelo dejó abierto ("cuántas cuotas se pueden ofrecer"): Axs fija el máximo, no la oferta. [Propuesta, con la
documentación de medios de pago de Checkout Pro]

## D8: Cupones solo para la suscripción, uno por suscripción, después del descuento anual (2026-12-20)

**Qué:** un cupón descuenta un porcentaje (1 a 90) o un monto fijo, para uno o los dos planes y periodicidades, por un
período, por varios o para siempre; no vale para el diseño ni los extras; se aplica sobre el precio ya con el descuento
anual. **Por qué:** el diseño tiene que cubrir solo su trabajo (modelo, sección 5, "sin permanencia mínima"), y un solo
cupón por suscripción evita combinaciones que nadie revisó. Que se sume al anual es lo más simple de explicar en la
pantalla de pago. **Si está mal:** que no se sume al anual es una condición en `cotizar`; que valga para extras, sumar el
concepto al cupón. Menos de una tarea cada una. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D9: Ningún cupón deja un período en cero; para regalar está la cortesía (2026-12-20)

**Qué:** el tope del porcentaje es 90 y el monto fijo tiene que ser menor que el precio. **Por qué:** un débito de cero no
existe en Mercado Pago y un período gratis mezclado con cobros es el caso más difícil de conciliar. **Si está mal:** un
primer período gratis se puede hacer con el período de prueba del débito (`free_trial`, documentación de gestión), en
una tarea. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D10: Gracia de 7 días, 60 de conservación, aviso 7 días antes y el borrado lo hace una persona (2026-12-20)

**Qué:** los días son los ejemplos del modelo, como parámetros. Al vencer la conservación, Axs recibe una revisión
«contenido para borrar» y una persona con `clientas.borrar` lo borra. **Por qué:** borrar es irreversible y un error de
fechas o de conciliación le costaría el sitio a una clienta que pagó. **Si está mal:** el borrado automático es un paso
más en `cobros:avanzar` que llama al borrado de la clienta como sistema; el riesgo es el que se evita. [Decidido por Axs
el 2026-12-20, a confirmar por Fabricio]

## D11: Pausada, la clienta sigue con todo su panel (2026-12-20)

**Qué:** con el sitio pausado la clienta entra, paga, edita y ve su vista previa; solo el público ve la página neutra.
**Por qué:** "la clienta sigue entrando al panel para pagar" (modelo); bloquear la edición no le cobra a nadie y le haría
perder trabajo. **Si está mal:** bloquear la edición es una condición en la regla de `sitios.update`. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D12: La página neutra es la misma para todos, con su texto en los parámetros (2026-12-20)

**Qué:** el endpoint de contenido responde 503 con el texto de `textoDelSitioNoDisponible`; cada sitio dibuja
`SitioNoDisponible` sin marca de la clienta, sin marca de Axs y con `noindex`. **Por qué:** "una página neutra de sitio
no disponible" (modelo); sin la marca de la clienta, nadie confunde un sitio pausado con un negocio cerrado, y sin la de
Axs no se expone la situación de la clienta. 503 le dice a los buscadores que es pasajero. **Si está mal:** cambiar el
texto es un parámetro; mostrar el logo de la clienta es un campo más en la respuesta. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D13: Baja al fin del período pagado, sin devolución parcial; descarga en JSON (2026-12-20)

**Qué:** la baja cancela el débito en el momento y deja el sitio hasta `pagadoHasta`; no se devuelve lo que falta del
período; un reembolso o contracargo de un pago ya aprobado no recorta el período, abre una revisión; la descarga es un
JSON con los textos y las direcciones de sus archivos. **Por qué:** es lo que hacen las suscripciones en general y no
mueve dinero; el ZIP necesitaría una dependencia. **Si está mal:** la devolución proporcional es un cálculo más y un
reembolso que hace Axs; el ZIP, una tarea con su dependencia revisada. [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]

## D14: Arrepentimiento de 10 días y reembolsos hechos por una persona (2026-12-20)

**Qué:** dentro de `diasDeArrepentimiento` (10, mínimo 10) días corridos del primer pago, la clienta se arrepiente desde
el panel: el débito se cancela, el sitio sale del aire y Axs recibe una revisión con el monto a devolver, que devuelve
desde Mercado Pago y marca hecho. Vale para el primer período del genérico y para el diseño mientras Axs no empezó.
**Por qué:** la contratación online tiene derecho de arrepentimiento (modelo, sección 5); 10 días corridos es lo que se
entiende de la ley de defensa del consumidor para la venta a distancia, **a confirmar con un abogado o contador antes
de publicar**. Un reembolso automático es dinero que sale sin que nadie mire. **Si está mal:** el plazo es un parámetro;
el alcance sobre el diseño (por ejemplo, devolverlo aunque Axs haya empezado) es una regla del servicio. El reembolso
automático es un método más en el puerto. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D15: Pagar tarde no cobra el tiempo pausado (2026-12-20)

**Qué:** un pago dentro de la gracia extiende desde el fin del período anterior; uno después de la gracia, desde el día
del pago. **Por qué:** dentro de la gracia el sitio anduvo y se cobra; pausado, no anduvo. **Si está mal:** es una línea
de `aplicarPago` y su test. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D16: Reporte mensual a la clienta sin visitas ni disponibilidad; resumen semanal a Axs (2026-12-20)

**Qué:** el correo mensual dice el estado de la suscripción, el próximo cobro y qué actualizó (publicaciones y
productos). **Por qué:** hoy no se miden visitas ni disponibilidad; prometerlas sería inventarlas. El proyecto 8 pone el
monitoreo y las suma al mismo correo. **Si está mal:** es un texto de los parámetros y una consulta. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D17: Las facturas se anotan, no se emiten (2026-12-20)

**Qué:** cada cobro tiene un campo `factura` que Axs llena a mano. **Por qué:** "al lanzar, las facturas se emiten a mano,
fuera del sistema" (modelo, sección 5); anotarlas deja ver cuáles faltan. [Propuesta]

## D18: Cortesía para Sabrina, las muestras y las demos (2026-12-20)

**Qué:** una suscripción con `medio: cortesia` no cobra y está siempre activa; la crea `cobros.administrar` con un motivo.
La migración se la da a toda clienta que ya existe. **Por qué:** Sabrina "no es una venta" y los sitios de muestra tienen
que verse; sin suscripción, la regla de D33 los bajaría. **Si está mal:** pasar una cortesía a un plan pago es una acción
de la ficha. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D19: La sección adicional se compra sola; los otros extras los cotiza Axs (2026-12-20)

**Qué:** la clienta compra una sección adicional desde su panel y el lugar se suma al aprobarse el pago; los demás
extras los crea Axs como un cobro con el monto acordado. **Por qué:** la sección adicional "no requiere trabajo de
diseño" (modelo, 2.3); los otros son trabajo y precio "desde". **Si está mal:** ofrecer la compra directa de otro extra es
sumar su clave a la lista de los que se compran solos. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D20: A medida: el diseño pagado antes de la primera publicación; la suscripción arranca al publicar (2026-12-20)

**Qué:** una regla de publicación nueva impide la primera publicación de un sitio a medida sin el diseño pagado entero;
la primera publicación pide el débito y la clienta tiene la gracia para autorizarlo. **Por qué:** "mitad al arrancar y
mitad antes de publicar" y "la suscripción empieza cuando el sitio se publica" (modelo, sección 5) llevados a una regla
del servidor. **Si está mal:** si Fabricio quiere publicar sin el diseño pagado (por confianza con una clienta), alcanza
con la cortesía del diseño: Axs marca el cobro como aprobado con un motivo. [Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]

## D21: Cambiar de plan o de periodicidad vale desde el período siguiente, y solo lo hace Axs (2026-12-20)

**Qué:** el cambio se guarda y `cobros:avanzar` lo aplica en el próximo período (nuevo monto en el débito). **Por qué:**
el prorrateo de mitad de período es la parte más propensa a errores de cualquier sistema de cobros y el primer año serán
pocos. **Si está mal:** un cambio inmediato con prorrateo es un cobro único por la diferencia, una tarea. [Decidido por
Axs el 2026-12-20, a confirmar por Fabricio]

## D22: Las personas extra de una clienta no se cobran en este proyecto (2026-12-20)

**Qué:** `maximoDePersonas` sigue como lo edita Axs. **Por qué:** el modelo lo deja como parámetro abierto (sección 3.1)
y no hay módulos donde delegar todavía. **Si está mal:** se suma como un extra más (`personaAdicional`) con la misma
mecánica que la sección adicional. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D23: Los montos son pesos enteros (2026-12-20)

**Qué:** `integer` en la base y un tipo `Pesos` en el dominio; los descuentos redondean hacia abajo. **Por qué:** ningún
precio de Axs tiene centavos y la coma flotante no sirve para dinero. **Costo si un día hacen falta centavos:** una
migración que multiplica por 100. [Propuesta]

## D24: Sin el SDK de Mercado Pago: `fetch` y Zod (2026-12-20)

**Qué:** el adaptador llama la API REST con `fetch` y valida las respuestas con Zod. **Por qué:** son nueve llamadas, la
firma de los avisos la escribimos igual, y cada dependencia es una revisión más cada dos semanas (CLAUDE.md, paquetes).
**Costo:** si Mercado Pago cambia un campo, lo notamos nosotros (Zod falla fuerte y la conciliación lo muestra).
[Propuesta]

## D25: Los trabajos periódicos son comandos de servidor, no una cola dentro del CMS (2026-12-20)

**Qué:** `cobros:conciliar` (cada hora) y `cobros:avanzar` (cada día) con `payload run`, como `permisos:adoptar`, con un
candado de Postgres por corrida. Los programa el servidor en el proyecto 8. **Por qué:** la cola de trabajos de Payload
corre dentro del servidor de Next y con dos instancias correría dos veces; un comando con candado no. **Costo:** hasta el
proyecto 8 se corren a mano. [Propuesta]

## D26: Correos con `payload.sendEmail` y un registro para no mandar dos veces (2026-12-20)

**Qué:** el puerto `Correo` usa `payload.sendEmail`; el adaptador real lo elige el proyecto 8; `avisos-enviados` tiene una
clave única por suceso. **Por qué:** no hay hoy ningún adaptador de correo en el CMS, y elegirlo depende del servidor.
[Propuesta]

## D27: Siete permisos, todos reservados (2026-12-20)

**Qué:** la lista de la sección 16 del diseño. **Por qué:** "lo de plata entra como reservado con el proyecto de cobros"
(modelo, 3.1). La Editora no ve cuánto paga su cliente; la Titular reparte los de su cliente a su gente. [Propuesta,
sobre un criterio Decidido]

## D28: Cada aviso se guarda antes de contestar y se procesa después (2026-12-20)

**Qué:** firma, fila en `avisos-de-pago`, 200, y el procesamiento con `after()`. Sin poder guardar, 500. **Por qué:**
Mercado Pago reintenta lo que no recibe 200 y espera la respuesta 22 segundos; consultar su API dentro de ese tiempo puede
fallar. Así ningún aviso válido se pierde y el procesamiento puede reintentarse. [Propuesta]

## D29: Un candado de Postgres por suscripción o cobro al procesar (2026-12-20)

**Qué:** `pg_advisory_xact_lock` sobre un número derivado de la referencia, dentro de la transacción. **Por qué:** un pago
y el cambio de su débito llegan casi juntos, y la conciliación puede procesar lo mismo a la vez; sin candado, los dos
leerían `aprobadoEn` vacío y extenderían dos veces. La clave única de `idDelPago` es la última barrera. [Propuesta]

## D30: Referencias al azar, sin datos personales (2026-12-20)

**Qué:** 24 caracteres de `crypto.randomBytes` en base 32 como `external_reference`. **Por qué:** la documentación prohíbe
datos personales ahí, y una referencia secuencial dejaría adivinar el estado de otro pago en `GET /api/cobros/estado`.
[Propuesta]

## D31: Los precios son listas con fecha, en una colección (2026-12-20)

**Qué:** `listas-de-precios`, una fila por lista, inmutable una vez vigente. **Por qué:** da la historia de precios, el
aviso anticipado y el reajuste trimestral con un solo mecanismo; en el global se perdería el precio que valía. [Propuesta]

## D32: Un registro de cambios de parámetros y precios (2026-12-20)

**Qué:** `cambios-de-parametros`, escrito en la misma transacción con `db.create`, como `registroDeCambios.ts`. **Por
qué:** "los cambios de parámetros sensibles (precios, plazos) tienen que quedar registrados: quién, cuándo y qué valor
había" (modelo, sección 10). [Propuesta]

## D33: Un sitio sale al público solo con una suscripción activa o en gracia (2026-12-20)

**Qué:** `servicioDisponible` decide el endpoint de contenido; una clienta sin suscripción no sale; la migración le da
cortesía a las que existen. **Por qué:** sin esta regla, el proyecto 6 tendría que acordarse de bajar los sitios que no
pagaron; con ella, el alta crea la clienta y su sitio sale cuando paga. **Si está mal:** si la migración se saltea a una
clienta, su sitio se baja: la migración cuenta las clientas sin suscripción y falla si queda alguna, y un test lo
fija. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D34: Cambiar el medio de pago es un débito nuevo (2026-12-20)

**Qué:** se crea otro débito con inicio en `pagadoHasta` y se cancela el anterior al autorizarse el nuevo. **Por qué:**
cambiar la tarjeta de un débito pide un token de tarjeta del navegador (documentación de gestión), y Axs no toca datos de
tarjetas. **Costo:** un reintento del débito viejo puede entrar entre medio; la conciliación lo detecta como duplicado y
Axs lo devuelve. [Propuesta]

## D35: Axs absorbe la comisión de Mercado Pago (2026-12-20)

**Qué:** el precio publicado es el que paga la clienta; la comisión de Mercado Pago la paga Axs. Las cuotas del diseño sí
llevan el interés de la tarjeta, a cargo de la clienta [Decidido el 2026-11-25]. **Por qué:** un recargo por medio de pago
complica la pantalla de precios y el aviso de aumento. **Si está mal:** sumar un recargo por medio es un campo de la lista
de precios y una línea en `cotizar`; el costo real es comercial, no técnico. [Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]

## D36: La cuenta vendedora tiene que estar verificada (2026-12-20)

**Qué:** antes de cobrar en producción, Fabricio completa la verificación de datos de la cuenta de Mercado Pago de Axs.
**Por qué:** sin ella, la API responde 403 o 401 al crear un débito (documentación de suscripciones con plan). Va en el
cierre como pendiente del proyecto 8. [Propuesta]

## D37: Este expediente no crea documentos `odd/` (2026-12-20)

**Qué:** el plan vive en `tareas.md` de esta carpeta. **Por qué:** el `CLAUDE.md` del repo manda sobre los flujos
globales. [Propuesta]

## D38: El proyecto 5 va después del 4 y el 4b en la misma línea de commits (2026-12-20)

**Qué:** la rama es `feat/molde-marca-personal`, encima de lo que dejen los proyectos 4 y 4b. **Por qué:** toca
`Parametros.ts`, `CATALOGO`, el menú, el endpoint de contenido y los tres sitios, que esos proyectos también cambian;
una sola línea evita fusiones cruzadas. Los PR se cortan después en tramos (skill `chained-pr`) y subirlos lo decide
Fabricio. [Propuesta]

---

## Correcciones de la revisión independiente del diseño (2026-12-20)

La revisión (`.superpowers/sdd/revision-diseno-cobros.md`) encontró 22 problemas (1 crítico, 14 importantes, 7 menores) y
dejó cinco preguntas para Fabricio. El coordinador respondió las cinco con libertad de decisión; van en D39 a D43 y D44.
Las demás entradas son la corrección de cada hallazgo. Ninguna entrada anterior se reescribe: donde una nueva cambia lo
dicho antes, lo nombra.

## D39: Una transferencia informada sostiene la gracia; el período corre desde `informadaEn` (2026-12-20)

Responde la pregunta 1 de la revisión (hallazgo 8). **Qué:** mientras una transferencia informada espera que Axs la
confirme o la rechace, la suscripción sigue `enGracia` aunque la gracia haya pasado; al confirmarla, la fecha del pago es
`informadaEn`, no la de la confirmación. **Por qué:** la clienta pagó; que su sitio caiga a la página neutra porque Axs
tardó en mirar la cuenta sería culpa de Axs. **Si está mal:** una clienta podría informar una transferencia falsa para
ganar días; el costo es esos días, y «Cobros» muestra arriba las que esperan con cuántos días llevan. Ponerle un tope es un
parámetro más. Cambia D15 en lo que hace a la transferencia. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D40: `terminadaEn` en `calcularEstado`; el arrepentimiento baja el sitio en el momento (2026-12-20)

Hallazgo 2. **Qué:** la suscripción tiene `terminadaEn`; `calcularEstado` da `dadaDeBaja` desde ese instante. El
arrepentimiento lo escribe con la hora del pedido; la baja, con `pagadoHasta`; el borrado, con la hora del borrado. Con
`terminadaEn` escrito, ningún pago extiende el período. **Por qué:** con la regla de antes (`dadaDeBaja` recién después de
`pagadoHasta`), un sitio cuyo dinero se devuelve seguía en el aire todo el período, y un pago tardío lo reactivaba.
[Propuesta]

## D41: Un pago automático tardío no rehace el débito; se anota lo que la clienta paga por adelantado (2026-12-20)

Responde la pregunta 3 (sobre D15). **Qué:** se acepta la fecha de cobro de Mercado Pago. El cobro tardío extiende como dice
D15 (desde la fecha del pago si fue después de la gracia), el débito no se cancela ni se crea otro, y el cobro siguiente de
Mercado Pago, que llega en su fecha de siempre, extiende desde el `pagadoHasta` que haya. Los días que eso adelanta quedan
en `cobros.diasAdelantados` y la clienta los ve en su panel. **Por qué:** rehacer el débito para mover la fecha es otro
débito vivo (el riesgo de D47) y otra autorización de la clienta en el checkout. **Si está mal:** si Fabricio prefiere no
cobrar ese adelanto, se rehace el débito con `start_date = pagadoHasta` después de un pago tardío, con la mecánica de
cambiar el medio de pago. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D42: «Borrar el contenido» borra el sitio y sus archivos y deja la clienta anonimizada (2026-12-20)

Responde la pregunta 4 (hallazgo 12). **Qué:** la acción, con `clientas.borrar`, borra el sitio con sus versiones, fotos,
videos y productos, borra las personas cuya única clienta es esa, deja la fila de `clientas` anonimizada (`anonimizadaEn`)
para que el libro de cobros siga teniendo dueño, y pasa la suscripción a `borrada`. La colección `clientas` deja de borrar
una clienta que tiene cobros. Tiene su test. **Por qué:** borrar la fila de la clienta rompía la clave foránea de `cobros`
(el borrado fallaba o el libro quedaba sin dueño), y nada pasaba nunca una suscripción a `borrada`. **Si está mal:** borrar
también la fila exigiría pasar el libro a un dueño genérico, con una migración. Completa D10. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D43: Un cobro después de la baja nunca extiende, el sitio sigue sin servicio y se devuelve a mano (2026-12-20)

Responde la pregunta 5. **Qué:** un pago que llega sobre una suscripción terminada, o con la baja pedida y el período pasado
(un reintento tardío del débito, un link viejo), no extiende, no reactiva y abre `reembolsoPedido`; el reembolso lo hace
siempre una persona. **Por qué:** la clienta pidió irse; reactivar su sitio y cobrarle sin que lo pida es peor que
devolverle el dinero. **Si está mal:** para ofrecerle volver, la revisión puede terminar en «reactivar» en lugar de
devolver, una acción más de la ficha. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D44: No se cobra de verdad antes de que el proyecto 8 programe los dos comandos (2026-12-20)

Responde la pregunta 2 (hallazgo 10). **Qué:** queda como condición en el `README.md`, «Antes de cobrar en producción».
El proyecto 5 no suma un programador propio. **Por qué:** sin `cobros:avanzar` y `cobros:conciliar` corriendo, un cupón de
un período quedaría para siempre, los aumentos no se aplicarían, no habría renovaciones por transferencia y un aviso
perdido no se recuperaría. Nada se publica antes del proyecto 8 igual (modelo, sección 9). Completa D25. [Decidido por Axs
el 2026-12-20, a confirmar por Fabricio]

## D45: El `ts` de la firma no se usa para rechazar (2026-12-20)

Hallazgo 3; sigue lo que sugiere la revisión. **Qué:** el aviso se valida con el HMAC; el `ts` se lee en segundos o en
milisegundos y, si se aleja más de 10 minutos del reloj, solo se anota en el log. La tarea 23 mide qué `ts` traen los
reintentos. **Por qué:** la documentación dice que la tolerancia es opcional, no aclara la unidad ni si un reintento trae
un `ts` nuevo; con una ventana, cada reintento con el `ts` original recibiría 401. Un aviso viejo repetido no hace daño:
el estado se consulta a Mercado Pago y el procesamiento es idempotente. Cambia DP10 del plan. [Propuesta]

## D46: Ningún cobro único lleva `notification_url` (2026-12-20)

Hallazgo 4. **Qué:** los avisos de Checkout Pro llegan por la URL de «Tus integraciones», con el tópico `payment`. La tarea
23 lo confirma. **Por qué:** una URL puesta en el pago pisa la de la aplicación, y la firma está documentada para la de la
aplicación; los avisos del diseño y de los extras podrían llegar sin firma y perderse con un 401. [Propuesta]

## D47: Una lista de débitos con uno solo vigente; las cancelaciones se repiten hasta que entran (2026-12-20)

Hallazgo 1 (crítico). **Qué:** `suscripciones.debitos` guarda cada débito pedido con su estado; uno solo es `vigente`. Pedir
otro (condiciones nuevas, cambio de medio de pago, deshacer la baja) pasa el anterior a `cancelando` y pide su
cancelación, que la conciliación repite hasta que Mercado Pago diga `cancelled` (con cinco intentos, una revisión). La
conciliación consulta cada débito no cancelado. Un cobro de un débito no vigente nunca extiende y abre `cobroDuplicado`.
**Por qué:** con un solo `debito.id`, un débito viejo que no se canceló (corte, o la clienta autorizó el link viejo en otra
pestaña) seguía cobrando cada mes, cada cobro extendía otra vez y nadie lo veía. Completa D34. [Propuesta]

## D48: Un período automático es un cobro del débito, no un pago (2026-12-20)

Hallazgo 6. **Qué:** la fila de `cobros` de un período automático se identifica por el id del `authorized_payment`
(`idDelCobroDelDebito`, único); `idDelPago` es el último intento, y los anteriores quedan en el historial. **Por qué:**
Mercado Pago reintenta un mismo cobro con varios pagos; con la clave en el pago, un mes tenía un renglón «No entró» y otro
«Pagado», y «dos pagos del mismo período» no tenía definición. Ahora un duplicado es un cobro aprobado de un débito no
vigente, o dos cobros aprobados con el mismo `periodoDesde`. Cambia DP3 en lo que hace a la clave. [Propuesta]

## D49: Se consulta a Mercado Pago fuera de la transacción y el candado se toma después (2026-12-20)

Hallazgo 5. **Qué:** procesar un aviso consulta el recurso sin transacción, identifica la referencia de la suscripción o del
cobro, y recién entonces abre la transacción, toma el candado sobre esa referencia, relee y aplica. **Por qué:** el candado
necesitaba una referencia que solo se conoce después de consultar, y los dos avisos de un mismo pago llegan con distinto
`data.id`; además, una transacción abierta durante una llamada de hasta 10 segundos retiene conexiones y candados. Cambia
D29 y DP6 en el orden, no en el mecanismo. [Propuesta]

## D50: Los días y los meses se cuentan en el calendario de Argentina (2026-12-20)

Hallazgo 7. **Qué:** `finDelDiaArgentino(instante)` (corre −3 horas, toma el día y devuelve su último instante en Argentina)
para todo lo que es un instante (`pagadoHasta`, el arrepentimiento); `sumarPeriodo` suma meses en la fecha y hora de
Argentina. `finDelDia` sigue para los campos de solo fecha (cupones, listas). Tests a las 21:30 de Argentina. **Por qué:**
`finDelDia` lee el día UTC; con un instante, un pago entre las 21:00 y las 24:00 de Argentina ganaba un día de gracia, y el
30 de abril a las 22:00 más un mes daba el 31 de mayo. Argentina no tiene horario de verano, así que −3 horas vale todo el
año. [Propuesta]

## D51: Una lista de precios avisada no se cambia y el aumento se aplica solo con su aviso viejo (2026-12-20)

Hallazgo 9. **Qué:** con `primerAvisoEn` escrito, la lista no se edita ni se borra; el monto nuevo se aplica a una
suscripción solo si su correo `aumento` de esa lista tiene al menos `diasDeAvisoDeAumento` días; si no, pasa al primer
período que cumpla el plazo. **Por qué:** antes se podía cambiar una lista después de avisar, y si el comando no corría, el
precio nuevo entraba sin aviso. Completa D2. [Propuesta]

## D52: Todo `down()` se niega si hay filas reales (2026-12-20)

Hallazgo 11. **Qué:** cada migración que crea tablas lanza en su `down()` si sus tablas tienen filas que no cargó ella; la de
cortesía quita solo las suscripciones con `motivoDeCortesia` «Clienta anterior a los cobros» y sin cobros, y se niega si
alguna tiene; `suscripciones` suma el campo `motivoDeCortesia`. Un test por migración. **Por qué:** revertir no puede llevarse
el libro de cobros, los avisos o el registro de parámetros, y la migración de cortesía buscaba por un campo que no existía.
[Propuesta]

## D53: Los sucesos de cobro pasan por una bandeja de salida (2026-12-20)

Hallazgo 17. **Qué:** `sucesos-pendientes`, escrita en la misma transacción que el cambio, entregada después de confirmar y
vaciada por la conciliación; entrega al menos una vez y oyentes idempotentes. **Por qué:** si el proceso moría entre la
confirmación y el oyente, la clienta pagaba y no recibía sus accesos. [Propuesta]

## D54: Límites por dirección de confianza, códigos de seis y el límite de avisos solo a las firmas que fallan (2026-12-20)

Hallazgo 19. **Qué:** `direccionDeConfianza` con `PROXIES_DE_CONFIANZA` (sin la variable, una clave global); cupones de 6 a
20 caracteres; `cotizar` con 20 por minuto por dirección y 200 fallidos por hora en total; la ruta de avisos limita solo las
firmas inválidas. **Por qué:** `x-forwarded-for` lo manda el cliente y se puede inventar, así probar cupones era barato; y
limitar la ruta de avisos antes de la firma podía contestarle 429 a Mercado Pago. La configuración real de los proxies es
del proyecto 8. Cambia DP11. [Propuesta]

## D55: El botón de arrepentimiento, sin sesión y en la primera pantalla del sitio de Axs (2026-12-20)

Hallazgo 22. **Qué:** además del botón del panel, `POST /api/cobros/arrepentimiento` público con correo y sitio, que
responde siempre lo mismo y manda al correo con que se pagó un código de trámite y un enlace de confirmación de un solo uso
(24 horas). El botón que lo llama va en la primera pantalla del sitio de Axs (lo dibuja el proyecto 7 con
`pedirArrepentimiento`) y en el pie de cada correo de cobros. **Por qué:** la Resolución 424/2020 pide el botón accesible
desde la primera pantalla, sin registrarse; el diseño lo había puesto detrás del ingreso al panel y de un permiso. La
confirmación por correo evita que un tercero dé de baja un sitio ajeno. **A confirmar con un abogado:** si pedir esa
confirmación cumple la norma, y el alcance sobre el diseño (D14). **Si está mal:** sacar la confirmación es una línea del
servicio; el riesgo que vuelve es el de las bajas ajenas. Cambia D14 en dónde está el botón. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D56: Checkout Pro sin efectivo y con la vigencia de la preferencia (2026-12-20)

Hallazgo 14. **Qué:** las preferencias del diseño y de los extras excluyen `ticket` y `atm` y usan `expires: true` con
`expiration_date_from` y `expiration_date_to` (de `horasDeUnLinkDePago`); no se usa `date_of_expiration`. **Por qué:**
`date_of_expiration` es el plazo de un pago en efectivo, no la vigencia del link (documentación «Definir vigencia de
preferencia» y «Cambiar fecha de vencimiento»), y un pago en Rapipago o Pago Fácil entra días después, con el link ya
vencido y el cobro dado por perdido. **Si está mal:** ofrecer efectivo es quitar la exclusión y tratar el pago tardío como
D43 (o aceptarlo si el cobro sigue pendiente); se pierde la clienta que no tiene tarjeta ni cuenta y no quiere transferir.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D57: Aviso de cliente sin suscripción (2026-12-20)

Hallazgo 15. **Qué:** publicar el sitio de un cliente sin suscripción viva muestra un aviso (no lo impide); la vista Clientas
marca «Sin suscripción» y el inicio de Axs las cuenta. **Por qué:** con D33, un cliente que Axs creó a mano después del
despliegue quedaba con su sitio fuera del aire sin que nadie lo notara. [Propuesta]

## D58: La fila se confirma antes de llamar al proveedor (2026-12-20)

Hallazgo 16. **Qué:** iniciar una suscripción o un cobro único confirma primero la fila `pendiente` con su referencia, su
intento y el débito o link `pedido`; después llama a Mercado Pago con la clave de idempotencia; al volver, completa la
fila. Un corte deja la fila y el reintento usa la misma clave. **Por qué:** con la fila dentro de la misma transacción que la
llamada, un tiempo agotado la deshacía y el reintento nacía con otra referencia y otra clave: la idempotencia fallaba justo
en el caso para el que existe. Cambia DP5 y el paso 3 de la tarea 14. [Propuesta]

## D59: `cobros.administrar` requiere `cobros.ver` (2026-12-20)

Hallazgo 18. **Qué:** la lectura de suscripciones y cobros sigue siendo `cobros.ver` por el alcance; `cobros.administrar` lo
requiere, así quien administra lee. Una persona de Axs con `cobros.ver` y alcance `todas` lee todas sin administrar, lo que
es coherente con su alcance y solo lo da el Dueño de Axs (es reservado). Tests de los dos casos. **Por qué:** antes, quien
tenía solo `cobros.administrar` no podía leer lo que administraba. [Propuesta]

## D60: El manifiesto sin las partes que faltan y las direcciones de retorno permitidas (2026-12-20)

Hallazgo 20. **Qué:** sin `data.id` o sin `x-request-id`, esa parte sale del manifiesto, como dice Mercado Pago, y la fila usa
de `idDeLaPeticion` un SHA-256 de tópico, `data.id` y cuerpo; `urlDeRetorno` tiene que empezar con una de
`URLS_DE_RETORNO_PERMITIDAS`, con su test; el fin de un cupón lo hace solo `cobros:avanzar` (el diseño también lo asignaba a
la conciliación). **Por qué:** rechazar lo que Mercado Pago firma igual perdía avisos; una URL de retorno libre convertía el
checkout en una redirección abierta. [Propuesta]

## D61: La página neutra viaja en un 200 y el sitio la muestra con 200 y `noindex` (2026-12-20)

Hallazgo 13. **Distinto de lo que sugiere la revisión**, que proponía fijar el 503 en el `proxy.ts` de cada sitio o aceptar
200 con `noindex`. **Qué:** el endpoint de contenido responde **200** con `{ estado: "noDisponible", mensaje }` (no 503) y el
sitio dibuja la página neutra con 200 y `noindex`. **Por qué:** una página del App Router no puede fijar su estado HTTP;
hacerlo en el `proxy.ts` obliga a consultar el CMS en cada petición de cada visitante. Y que la señal viaje en un 200 del
CMS, no en un 503, es lo que hace que reemplace la respuesta guardada en la caché de datos de Next en la revalidación
siguiente; con un 503 la duda de la revisión (el sitio sirviendo el contenido viejo) seguía abierta. Se prueba con
`next build && next start`. Cambia D12 en el estado HTTP. **Costo:** un buscador ve 200 en vez de 503 durante la pausa;
`noindex` lo saca del índice y al volver a pagar se reindexa. [Propuesta]

## D62: Tres piezas que pidió el diseño del proyecto 6 (2026-12-20)

El diseño del alta con vista previa (`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/`) encontró tres faltas en las
interfaces de este proyecto. **Qué:** B1, `informarTransferencia` acepta también el actor de sistema (quien contrata en el
alta sola todavía no tiene cuenta); B2, la variante de transferencia de `SuscripcionIniciada` devuelve `cobroId`; B3,
`descartarSuscripcionPendiente` cierra una suscripción pendiente que nadie autorizó, cancela sus débitos en Mercado Pago con
la mecánica de D47, anula su cobro de transferencia y la deja `dadaDeBaja` con `motivoDeBaja: "descartada"`. Las tres con su
test en las tareas 14 y 16. **Por qué:** sin B1 y B2 el alta sola no puede ofrecer transferencia; sin B3, cada vista previa
abandonada dejaba un débito pendiente vivo en Mercado Pago, que la persona podía autorizar días después, y bloqueaba otra
suscripción para la misma clienta por el índice parcial. Abrir `informarTransferencia` al actor de sistema no abre nada por
HTTP: el actor no se puede activar desde una petición (`permisos/actorDeSistema.ts`). [Propuesta]

## D63: `descartarSuscripcionPendiente` se niega con una transferencia informada (2026-12-20)

**Qué:** el proyecto 6 (D48 y D51 de su expediente, tarea 9) agrega una guarda a este servicio: no descarta
una suscripción pendiente mientras tenga una transferencia informada que Axs no rechazó. Hasta ahora, D62
decía que solo se negaba con un cobro aprobado.
**Por qué:** descartarla dejaría sin registro una transferencia que el cliente dice haber hecho.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D64: El botón de arrepentimiento del sitio de Axs llama la ruta desde el navegador, con CORS (2026-12-20)

Lo pidió la revisión del diseño del proyecto 7 (`docs/auditoria/cambios/2027-01-feat-sitio-de-axs/`, su D32). **Qué:**
`POST /api/cobros/arrepentimiento` y su `OPTIONS` responden CORS solo al origen de `URL_DEL_SITIO_DE_AXS`, sin
credenciales (`pedirArrepentimiento` con `credentials: "omit"`); `OPTIONS` no cuenta para el límite. Y
`RUTA_DEL_ARREPENTIMIENTO = "/legales/arrepentimiento"` en `cms-client/src/cobros.ts`, también por
`@axs/cms-client/claves`, que usan los correos de este proyecto, el pie y la cabecera del 6 y la página del 7. **Por qué:**
el navegador no podía llamar la ruta desde otro origen, y llamarla desde el servidor del sitio de Axs haría que el límite de
5 por hora viera una sola dirección para todo el mundo (un tercero bloquearía el botón para todos). Una sola constante evita
que tres proyectos escriban la misma dirección. **Cambia:** la sección 14 (el camino sin sesión), la 19
(`pedirArrepentimiento` y la constante) y la tarea 21b (archivos y tres tests). [Propuesta] Lo amplía D65 (el formulario
sin JavaScript).

## D65: La ruta del arrepentimiento acepta también un formulario común (2026-12-20)

Lo pidió la segunda lectura de la revisión del proyecto 7 (`docs/auditoria/cambios/2027-01-feat-sitio-de-axs/`, su D48).
**Qué:** `POST /api/cobros/arrepentimiento` acepta `application/x-www-form-urlencoded` además de JSON: valida igual, cuenta
el mismo límite por dirección de confianza y responde una página HTML mínima con el mismo mensaje y un enlace de vuelta a
`URL_DEL_SITIO_DE_AXS`, como la del enlace de confirmación. **Por qué:** sin JavaScript, el botón del sitio de Axs
mandaba al panel, que pide iniciar sesión, y la Resolución 424/2020 lo pide sin registrarse; un formulario común no
necesita CORS y el límite sigue viendo a la persona. Amplía D64, que queda para la llamada desde el navegador con
JavaScript. Cambia la sección 14 y la tarea 21b (una línea de las rutas y cuatro tests). [Propuesta]

## D66: Lo que cambia la revisión previa del plan contra el código de hoy (2026-12-27)

**Qué:** el plan se escribió el 20/12, antes del código del sitio de decants. La revisión previa contra `9ade4d6`
encontró 8 problemas graves, 13 medios y 16 menores; se aceptan sus resoluciones y cada tarea las recibe en su
indicación, sin reescribir `tareas.md`. Las que cambian lo que se construye:

- **Migraciones en la tanda.** Toda migración de cobros entra en la tanda de D91 del molde de marca personal: su
  `down()` empieza con `comprobarQueLaTandaPuedeBajar`, su negativa va primera en `NEGATIVAS` y se suma a las listas
  de los tests de migraciones que ya existen. [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]
- **La negativa de cobros no cuenta las cortesías de la migración.** Las cortesías que crea
  `_cortesia_de_las_clientas` («Clienta anterior a los cobros», sin cobros) no impiden volver atrás la tanda. Sin esto,
  ninguna base con clientes podría bajar.
- **El editor de perfiles muestra tres filas:** «Cobros», «Precios» y «Cupones», con cuatro columnas nuevas («Pagar»,
  «Dar de baja», «Administrar» y «Confirmar transferencias»). La tabla de hoy tiene una fila por prefijo de clave y
  seis columnas fijas, y no tiene lugar para los siete permisos. [Decidido por Axs el 2026-12-27, a confirmar por
  Fabricio]
- **Las fábricas de los tests crean cada cliente con cortesía,** con la misma marca de la migración, para que los
  tests que leen el contenido publicado sigan funcionando cuando el sitio sin suscripción deje de mostrarse.
  [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]
- **«A medida» sale de la suscripción vigente del cliente,** y la regla del diseño pagado vale solo con `plan:
  "aMedida"` y un medio que no sea cortesía. La cortesía cubre el diseño, toma el plan del molde del sitio del cliente
  (genérico si no tiene sitio) y es mensual. Así Sabrina, Casa Benítez y decants se siguen publicando. [Decidido por Axs
  el 2026-12-27, a confirmar por Fabricio]
- **Avisos que no frenan la publicación:** se suma `advertenciasDePublicacion` junto a los incumplimientos, y la vista
  al costado los muestra aparte. [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]
- **Borrar un cliente borra también sus suscripciones sin cobros,** como la cortesía, para que el borrado no falle por
  una relación. [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]
- **El sitio no disponible se resuelve en el diseño de cada sitio,** no solo en la página, en los cuatro sitios
  (Sabrina, genéricos, Casa Benítez y decants), con `robots.txt` cerrado y el mapa del sitio vacío, y con una paleta
  neutra nueva en el paquete de secciones.
- **El candado de los avisos se toma en la transacción de la petición,** no en la conexión común: en la común se
  suelta en el acto.
- **El llamado a Mercado Pago al publicar va después de confirmar el guardado,** no dentro de la transacción (D49).
- **Corrección de la sección 6 de `diseño.md`:** el identificador del débito de cada fila de `debitos` se llama
  `idDelDebito`; el `id` de la fila queda el de Payload.
- **Un cambio de plan pedido se guarda** en un campo `cambioPendiente` de la suscripción.

**Por qué:** el código cambió desde que se escribió el plan, y la especificación manda sobre el plan. **Si está mal:**
las tareas afectadas se rehacen en una ronda. El detalle de cada punto está en la revisión previa, fuera de git; lo que
cambia lo que se construye está acá.

## D67: Listas de precios y cupones: lo que la tarea 4 fija para las que siguen (2026-12-28)

**Qué:**

- **`primerAvisoEn` se escribe con `payload.db.update`,** no con la API local. Una lista que ya empezó o que ya se avisó no
  se edita (D51), y eso lo juzga un hook que corre también con `overrideAccess`: el campo tiene el acceso cerrado y solo
  `cobros:avanzar` lo escribe, directo en la base y sin pasar por los hooks (tarea 18).
- **La lista inicial se reconoce por su día,** el 1 de diciembre de 2026 (fecha UTC del valor guardado). La negativa del
  `down()` de `20261228_001500_listas_y_cupones` no la cuenta (G2(a) de la revisión previa, D66): cualquier otra lista y
  cualquier cupón sí. Una lista con ese día no se puede crear por la API (una lista nueva empieza al menos
  `diasDeAvisoDeAumento` días adelante).
- **Los cupones se leen con `cobros.administrar` y se escriben con `cupones.editar`,** como dice el diseño. Quien tiene
  solo `cupones.editar` (que pide `parametros.ver`) puede crear y editar por la API pero el panel no le lista los cupones.
  [Propuesta, a confirmar por Fabricio: o la lectura pide también `cupones.editar`, o el permiso pide `cobros.administrar`.]
- **El menú:** «Precios» aparece con `parametros.ver` (el permiso con que se leen las listas) y «Cupones» con
  `cobros.administrar`. Los dos son colecciones de Payload, así que su ruta es la de la colección y no hacen falta
  `RUTAS_ASOCIADAS`.
- **Los días de aviso de un aumento** valen 30 (`DIAS_DE_AVISO_DE_AUMENTO_INICIAL`) hasta que la tarea 5 cree el
  parámetro `diasDeAvisoDeAumento` y el hook lo lea.
- **`buscarCupon` cuenta cero usos** hasta que la tarea 6 cree `suscripciones`.

**Por qué:** son decisiones que las tareas 5, 6 y 18 tienen que respetar y que el plan no dice. **Si está mal:** son
cambios de un archivo cada una (la colección, el menú o la negativa).

## D68: Parámetros de cobros y su registro: lo que la tarea 5 fija para las que siguen (2026-12-28)

**Qué:**

- **Los parámetros viven en el grupo `cobros` del global `parametros`** (columnas `cobros_*`). Se leen con `diasDeCobros(req)`,
  `textosDeCobros(req)`, `datosDeTransferencia(req)` y `correoDeAvisosDeAxs(req)` (vacío da `null`: sin datos no se ofrece la
  transferencia y sin correo no se mandan los avisos para Axs), y con `textoDelSitioNoDisponible(payload, req?)`, que la tarea 8
  lee sin petición. `TextosDeCobros` es `{ textoDelSitioNoDisponible, textosDeLaFranja: { enGracia, pausada, vencida }, correos:
  Record<TipoDeCorreo, { asunto, cuerpo }> }`. `MARCAS_DE_CORREO`, `TIPOS_DE_CORREO` (los catorce de la sección 18) y
  `completarMarcas` están en `cobros/textos.ts`; una marca sin valor se deja escrita, no se borra.
- **`diasDeAvisoDeAumento` reemplaza a `DIAS_DE_AVISO_DE_AUMENTO_INICIAL`:** una lista de precios nueva empieza al menos esos días
  después de hoy, y el mensaje dice el número del parámetro.
- **Los valores por defecto de las columnas son los iniciales del código** (`cobros/textos.ts` y la tabla de `Parametros.ts`): la
  fila que ya existía los toma al migrar. Un test compara las dos listas, y por eso ningún texto inicial lleva comillas simples.
- **El registro `cambios-de-parametros`** guarda `objeto` (`parametros` o `listaDePrecios`), `referencia` (de una lista, el día
  desde el que vale), `campo` (el camino con puntos: `cobros.diasDeGracia`), `antes`, `despues`, `autor`, `porSistema`,
  `correoDelAutor` y `en`. Los tres que el plan no nombra (`referencia`, `porSistema`, `correoDelAutor`) existen por la misma razón
  que en `cambios-de-acceso`: las relaciones quedan vacías si se borra a la persona.
- **De una lista se anotan** los ocho montos, el descuento anual, las cuotas del diseño y `vigenteDesde`; no los nombres ni las
  descripciones. Del global, todo campo que cambió. Borrar una lista que todavía no rige no deja entrada: el plan pide solo el
  `afterChange`. [Propuesta, a confirmar por Fabricio: si el borrado de una lista futura debe anotarse]
- **El `down()` de `20261228_021500_parametros_de_cobros` se niega si el registro tiene una entrada,** y no mira la fila de
  `parametros`: todo valor que Axs cambió por la API dejó su entrada, y sin entradas las columnas solo tienen los valores
  iniciales.
- **`registroDeCambios.ts` suma tres fábricas** (`rechazarEdicionDeUnLibro`, `rechazarBorradoDeUnLibro` y
  `soloElSistemaEscribeEnUnLibro`, cada una con su mensaje) y exporta `quienOpera` y `sinPerderEntradas`. Las tareas 6 y 9 las usan
  para `cobros` y `avisos-de-pago` con los mensajes de la tabla del plan. Las constantes de siempre quedaron iguales.
- **Los hooks toman la hora con `new Date()`:** el puerto `Reloj` nace en la tarea 9 y todavía no existe.

**Por qué:** son nombres y formas que las tareas 6, 8, 9, 14, 16, 17 y 18 consumen y que el plan no fija del todo. **Si está
mal:** son cambios de un archivo cada una (el lector, el campo o el hook).

**Nota a D68 (2026-12-28, ronda 1 de la revisión de la tarea 5):** la sección 18 dice que el correo `arrepentimientoPedido` lleva «el
código y el enlace de confirmación», y con las cinco marcas no podía llevar el código. Se suma la marca `{codigo}` (el código del
trámite de la sección 14, D55), válida solo en el asunto y el cuerpo de `arrepentimientoPedido`: en cualquier otro correo se
rechaza con el mensaje de marca desconocida. El mensaje de ese correo nombra las seis marcas. `MARCAS_DE_CORREO` sigue siendo las
cinco de todos los correos; el tipo de correo decide las suyas (`marcasPermitidasDe(tipo)` en `cobros/textos.ts`), y su cuerpo
inicial dice «Tu código de trámite es {codigo}.». La sección 18 no pide el código en `arrepentimientoRecibido`, así que ahí no
vale. Además, un cambio de parámetros o de una lista sola (creada o cambiada por id) no se hace con `disableTransaction`: sin
transacción no habría cómo deshacerlo si la entrada no se pudiera escribir. [Decidido por el controlador, a confirmar por Fabricio]

## D69: Suscripciones, cobros y sus libros: lo que la tarea 6 fija para las que siguen (2026-12-28)

**Qué:**

- **Seis colecciones**, todas en `apps/cms/src/collections/cobros/`: `suscripciones`, `cobros`, `avisos-de-pago`, `revisiones-de-cobros`,
  `avisos-enviados` y `sucesos-pendientes`, con `lockDocuments: false`, `disableBulkEdit` y `disableBulkDelete`. Las tres con cliente
  (`suscripciones`, `cobros`, `revisiones-de-cobros`) pasan `campoClienta: "clienta"` y `admin.baseFilter`; las otras tres se leen con
  `cobros.administrar`, de nivel plataforma, y están en `SIN_DATOS_DE_CLIENTA` con la razón de `cambios-de-acceso` (L5 del preflight).
- **Solo el sistema las escribe.** Crear, editar y borrar son `false` para toda persona, y el hook `soloElSistemaCambia` cierra la API
  local con `overrideAccess`: **un servicio escribe con `user: ACTOR_DE_SISTEMA` (o con `peticionDelSistema(req)`) y
  `overrideAccess: true`**. Con `overrideAccess: true` y sin `user` se rechaza. Las excepciones son `revisiones-de-cobros`, que quien
  tiene `cobros.administrar` resuelve (cambia solo `resueltaEn` y `nota`; `resueltaPor` lo pone el hook con quien opera, no quien lo
  pida), y `clientas.anonimizadaEn`, que fija solo el sistema.
- **Los libros no se borran,** tampoco con `overrideAccess` ni por el sistema: `cobros` (`Los cobros no se borran.`), `avisos-de-pago`,
  `revisiones-de-cobros`, `avisos-enviados` y `sucesos-pendientes`. Una suscripción con cobros tampoco (`Una suscripción con cobros no se
  borra.`): sin cobros, solo se borra con su cliente. **El historial de `suscripciones` y de `cobros` solo crece:** quien lo escribe pasa
  la lista entera (Payload reemplaza el arreglo) con las entradas de antes, iguales y en su orden, y las nuevas al final; un cambio que
  no menciona `historial` no lo toca. De un aviso de pago guardado no cambia nada de lo que llegó (`topico`, `idDelRecurso`,
  `idDeLaPeticion`, `recibidoEn`, `cuerpo`); cambian el estado, los intentos y el error. La clienta y la referencia de una suscripción y
  de un cobro no cambian nunca.
- **M10:** el id del débito de cada fila de `suscripciones.debitos` se llama `idDelDebito` (índice único sobre `id_del_debito`, que deja
  repetir el nulo); el `id` de la fila queda el de Payload. **M12:** `suscripciones.cambioPendiente` (`plan`, `periodicidad`,
  `pedidoEn`, `pedidoPor`). `ESTADOS_DE_DEBITO` está en `cobros/dominio/estados.ts`.
- **La migración `20261228_041500_suscripciones_y_cobros`** crea las nueve tablas (con las de `debitos` y `historial`) y
  `clientas.anonimizada_en`, y a mano los dos índices únicos parciales: una suscripción viva por cliente (`estado` fuera de
  `dadaDeBaja` y `borrada`) y un solo débito vigente por suscripción. Su negativa (primera de `NEGATIVAS`) mira las seis tablas más los
  clientes anonimizados, y **no cuenta las suscripciones `medio = cortesia` con el motivo «Clienta anterior a los cobros»** (G2(a)). Con un
  cobro en `cobros` se niega por esa tabla antes de llegar a la cortesía, así que «sin cobros» queda cubierto sin consultarlos de nuevo.
  **La migración de cortesía (tarea 7) tiene que quitar exactamente esas filas** (`medio`, motivo y sin cobros) en su `down()`.
- **`buscarCupon` cuenta como uso** a las suscripciones con ese cupón y `pagadoHasta` escrito, en cualquier estado: una pendiente que lo
  reservó no gasta un uso, una que pagó y se dio de baja sí (L10). Es lo que dice la sección 5 («pagaron al menos una vez»); la tarea 4
  lo había apuntado a `inicioDelServicio`, que en el plan a medida se escribe al publicar y no al pagar.
- **Borrar un cliente (D42, M13(3))** rechaza si tiene cobros (`Este cliente tiene cobros: usá «Borrar el contenido» desde su
  suscripción.`, también por el sistema) y, sin cobros, borra sus suscripciones en la misma transacción y sin hooks: la clave foránea de
  `suscripciones.clienta_id` es obligatoria y la base fallaría con un error ajeno. [A confirmar por Fabricio: borrar un cliente borra sus
  suscripciones sin cobros.]
- **Por ahora no hay un índice que impida repetir una revisión abierta del mismo tipo y objeto:** el objeto de una revisión es un cobro,
  una suscripción o una clienta según el tipo, y `avisoQueFalla` no tiene ninguno. Lo juzga el servicio que la abre (tareas 12 y 19).
- **Los hooks toman la hora con `new Date()` donde hace falta:** el puerto `Reloj` nace en la tarea 9. Ninguno la necesita todavía.

**Por qué:** son nombres, reglas y formas que las tareas 7 a 22b consumen y que el plan no fija del todo. **Si está mal:** son cambios
de un archivo cada una (el hook, el campo o la migración); lo único caro de mover es el nombre de una columna.

**Nota a D69 (2026-12-28, ronda 1 de la revisión de la tarea 6):** la decisión «borrar un cliente borra sus suscripciones sin cobros» se
afina. Borrarlas se lleva en cascada sus filas de `debitos`, que son lo único desde lo que la conciliación repite la cancelación de un
débito (D47): un débito con id en Mercado Pago y sin cancelar seguiría cobrando sin que nadie lo vea. Por eso el borrado de un cliente
se rechaza, sin cambiar nada y también por el sistema, cuando alguna de sus suscripciones tiene un débito con `idDelDebito` y estado
distinto de `cancelado` (`Este cliente tiene un débito que sigue vivo en Mercado Pago: cancelalo antes de borrarlo.`) o cuando tiene
sucesos de cobro sin `entregadoEn` (`Este cliente tiene sucesos de cobro sin entregar: esperá a que se entreguen antes de borrarlo.`,
porque la clave foránea les vaciaría la clienta). Un débito `pedido` sin id todavía no frena el borrado: queda a cargo de la tarea 14
que un pedido sin respuesta no deje una suscripción sin cobros a la deriva. Además, **ninguna suscripción se borra directo**, con o sin
cobros, con o sin `overrideAccess`, tampoco por el sistema (`Las suscripciones no se borran.`, «Nadie la borra», sección 6): el
borrado del cliente usa `db.deleteMany`, que no corre hooks, y es la única forma de que una suscripción sin cobros desaparezca. La
negativa de la migración compara el motivo de la cortesía con `IS NOT DISTINCT FROM`, así que una cortesía con motivo nulo cuenta como
fila real. [Decidido por el controlador, a confirmar por Fabricio]

## D70: Cortesía y servicio disponible: lo que la tarea 7 fija para las que siguen (2026-12-28)

- **La migración `20261228_061500_cortesia_de_las_clientas`** da una cortesía (`medio = cortesia`, `activa`, mensual, monto 0, motivo
  «Clienta anterior a los cobros», una entrada en el historial hecha por «sistema») a cada clienta sin una suscripción viva (ni
  `dadaDeBaja` ni `borrada`), cuenta al final las que siguen sin ella y lanza si queda alguna (D33). Su plan sale del molde del sitio
  (`generico` con `marcaPersonal` o `perfumes` y sin sitio; `aMedida` con cualquier otro: G6). `inicioDelServicio` y `pagadoHasta` quedan
  vacíos: una cortesía no tiene período. Su `down()` corre las negativas de toda la tanda y la propia
  (`comprobarQueNingunaCortesiaTengaCobros`, primera en `NEGATIVAS`, mira las cortesías con ese motivo que tienen un cobro de su
  suscripción) y quita solo las cortesías con ese motivo.
- **`darCortesia(req, clientaId, motivo, { plan? })`** exige `cobros.administrar` o el actor de sistema, recorta el motivo y lo exige de 5
  a 200 caracteres, y escribe como sistema con `peticionDelSistema(req)` (no cambia el `user` de la petición). El plan sale del molde
  del sitio salvo que quien la da lo pase: las cargas iniciales la dan antes de que exista el sitio y lo pasan. **`asegurarCortesia`**
  es la versión idempotente de las cargas: si ya hay una suscripción viva no hace nada. La carga inicial la da en `asegurarCliente`
  (muestras, Casa Benítez y decants) y en la creación de Sabrina (M8), cada una con su motivo.
- **`servicioDisponible(payload, clientaId, ahora?)`** lee la suscripción viva como sistema y calcula con `calcularEstado` y el reloj, no
  con el `estado` guardado. Un `dadaDeBaja` o `borrada` guardado no vuelve nunca. La transferencia informada y sin confirmar (un cobro de
  esa suscripción `pendiente` con `transferencia.informadaEn`) sostiene la gracia (D39); se mira solo cuando el estado calculado no
  alcanza, para no leer los cobros en cada visita a un sitio que está en el aire.
- **`crearClienta` de los tests da una cortesía** con el motivo de la migración (G4); `{ sinSuscripcion: true }` para los tests de
  suscripciones, de D33, de D57 y de `servicioDisponible`. `crearCortesia` es la fábrica de esa fila.
- **Advertencias de publicación (M7, D57).** `advertenciasDePublicacion(contexto)` junto a `incumplimientosDePublicacion`, pura; el
  contexto trae `sinSuscripcion` (lo arma `armarContextoDePublicacion` con `clientaSinSuscripcionViva`). No impide publicar. El
  contrato del sitio suma `advertencias` (opcional, solo en la vista previa y la vista al costado), que `AvisosDeVistaPrevia` dibuja en
  una nota aparte de la de los avisos y con otro ícono; los cuatro sitios la pasan. El editor del sitio la muestra arriba de las
  pestañas (`AdvertenciasDelSitio`). «En la respuesta del guardado» no existe en Payload: queda como ese aviso. [A confirmar por
  Fabricio: si la quiere además como campo de la respuesta REST, es un campo en `afterRead` de `sitios`.]
- **Quién la ve:** la advertencia sale a toda persona que abre el editor o la vista previa del sitio, también las de un cliente. Si
  Axs prefiere que la vean solo quienes tienen `cobros.ver`, es un filtro en `advertenciasDelSitioAbierto` y en `leerBorrador`.

**Nota a D70 (2026-12-28, ronda 1 de la revisión de la tarea 7):** la pregunta «quién ve la advertencia» la cierra la especificación, no
Fabricio. La sección 11 le da a quien no tiene `cobros.ver` solo el texto neutro, y el Foco 4 del plan dice que la Editora no ve nada de
cobros: la advertencia de D57 es para Axs, que dio de alta al cliente a mano. Por eso `advertenciasParaLaPersona` (en
`secciones/reglas/contexto.ts`) la calcula y la devuelve solo si la persona de la petición tiene `cobros.ver`, juzgado con `puede` del
motor y nunca por el nombre de un perfil; el editor del sitio y la vista previa (y la vista al costado) usan esa misma función. Sin el
permiso no hay advertencias y no se lee `suscripciones`. [Decidido por la especificación]

## D71: El sitio no disponible: lo que la tarea 8 fija para las que siguen (2026-12-28)

- **El CMS pregunta el servicio después de encontrar lo publicado.** `leerContenidoPublicado` busca el cliente y su sitio publicado y
  recién ahí llama a `servicioDisponible`: un cliente sin nada publicado sigue dando 404, así `noDisponible` no le dice a nadie que ese
  cliente existe. El cuerpo es exactamente `{ estado: "noDisponible", mensaje }`, con las mismas cabeceras que lo publicado; la vista
  previa con token no pasa por acá (D11).
- **`cms-client`:** `RespuestaDeContenidoSchema` es la unión con el no disponible primero (un cuerpo que dice `noDisponible` nunca se
  toma por contenido) y `SitioNoDisponible extends ErrorCms` lleva `estado` 200 y `mensaje`, así ninguna rama que mira un 401 o un 404
  lo toma por otra cosa.
- **Los cuatro sitios (G5):** cada uno atrapa `SitioNoDisponible` con `sitioNoDisponibleDe` (`lib/sitioNoDisponible.ts`, con
  `unstable_rethrow`), usado como `.catch(...)` sobre la lectura de siempre, en el layout, sus metadatos, la página, `robots` y el mapa
  del sitio. El layout dibuja `<html>` con la paleta neutra y `SitioNoDisponible` en lugar de la página; los metadatos son el mensaje
  como título y `robots: { index: false }`; la barra del navegador, el fondo neutro; `robots` dice `Disallow: /` y el mapa sale vacío.
  La página neutra usa la fuente de texto del sitio (`var(--fuente-texto)`, la regla de los básicos), no sus colores. La pestaña de
  decants, que pinta la gota con la paleta del sitio, la pinta con la neutra.
- **La paleta neutra** (`PALETA_NEUTRA`, `packages/secciones/src/paletas/neutra.ts`) es de grises (croma OKLCH hasta 0,02), con los
  tokens del catálogo y la matriz AA; no está en `PALETAS` y ningún molde la ofrece.
- **En la aplicación genérica,** un slug a medida sin servicio (Sabrina pedida como `sabrina.<dominio>`) muestra la página neutra y no
  el 404: la respuesta del CMS no dice el molde. [Propuesta, a confirmar por Fabricio]
- **Sabrina tiene un ícono fijo** (`app/icon.svg`): la pestaña de su página neutra lleva su ícono de siempre (Casa Benítez no tiene
  ícono propio). Cambiarlo es hacer el ícono dinámico, como el de decants. [A confirmar por Fabricio]

**Por qué:** son formas que leen las tareas que siguen (la 21 hace salir del aire al sitio al arrepentirse y la 22b lo borra) y que el
plan no fijaba del todo. **Si está mal:** son cambios de un archivo cada uno.

**Nota a D71 (2026-12-28, ronda 1 de la revisión de la tarea 8):** el ícono de Sabrina lo cierra la especificación, no Fabricio. D12, en
la que se apoya la sección 18, pide la página neutra «sin marca de la clienta», y la pestaña es parte de la página. El `app/icon.svg` fijo
se reemplaza por un `app/icon.ts` dinámico, como el de decants: con el servicio disponible sirve la marca de siempre, el mismo SVG byte por
byte (con el acento y el fondo de la Rosa), y sin servicio sirve un cuadrado de la paleta neutra, sin la inicial. Tiene que ser un
archivo, porque en Next el ícono por archivo le gana al de `metadata.icons`. Si el CMS no responde, se dibuja la marca, para que la
pestaña no falle. [Decidido por la especificación]

## D72: El rediseño de los sitios se junta en cobros, sin Casa Benítez (2026-12-28)

**Qué:** la rama `feat/rediseno-de-sitios` se juntó en esta con un merge (sin rebase), como manda D6 del rediseño. La demo de
Casa Benítez sale de esta rama: se quedan borrados `apps/cms/src/seed/casaBenitez.ts` y todo `sites/perfumerias/casa-benitez/`,
también lo que las tareas 7 y 8 le habían sumado (la cortesía de su carga, y en el sitio `lib/sitioNoDisponible.ts`,
`tests/sitioNoDisponible.test.tsx` y los cambios del layout, la página, `robots`, el mapa del sitio, `PaginaConAvisos` y los
metadatos). En `seed/decants.ts` quedan las dos cosas: el comentario del rediseño y la cortesía `aMedida` de la carga.
`cortesia.test.ts` ya no carga Casa Benítez: el test de las cargas iniciales cubre a Sabrina, las muestras y decants, y la
cortesía `aMedida` pedida por la carga se sigue probando con decants. La página neutra no pierde cobertura: el test que tenía Casa
Benítez era el mismo que ya tienen decants, Sabrina y genéricos (uno por sitio), así que no se movió nada. El plan (`tareas.md`,
la página de cada sitio de la tarea 8 y el puerto de verificación) y la sección 18 del diseño nombran decants en lugar de Casa
Benítez. D70 y D71 quedan como estaban: cuentan lo que se hizo entonces. **Por qué:** D1, D4 y D6 del rediseño. **Si está mal:**
Casa Benítez se recupera de la historia de git (PR #9) y de esta rama antes del merge (7e7ddb5).

## D73: El proveedor de pagos, la firma y los sucesos: lo que la tarea 9 fija para las que siguen (2026-12-28)

**Qué:** (1) **La guarda de producción dispara en el primer uso, no al arrancar.** El diseño dice que con `NODE_ENV=production` y el
falso «el CMS no arranca»; `elegirProveedor` lanza en ese caso, pero hoy solo lo llama `dependenciasDeCobros`, o sea la primera
ruta o comando de cobros que lo use. No se enganchó a `onInit` porque `next build` del CMS corre con `NODE_ENV=production` y sin
secretos en el CI: caería. **El proyecto 8 tiene que engancharlo al arranque**, con los secretos reales presentes y de modo que no
alcance al build (por ejemplo, saltándolo cuando `NEXT_PHASE` es `phase-production-build`). Hasta entonces, un despliegue de
producción sin las variables arranca y responde error en cada ruta de cobros. D44 ya impide cobrar antes del proyecto 8.
(2) **M5:** la parte pura de `firma.ts` (manifiesto, HMAC, `timingSafeEqual`, `leerTs`, `verificarFirma`) y sus tests, con el vector de
la ayuda 51017, nacieron en la tarea 9; la tarea 11 conserva la ruta, `guardarAviso`, `direccionDeConfianza` y los tests de la
ruta. El falso verifica con el mismo código con que firma, y su test recalcula la firma aparte: los tests de verificación viven en
la tarea 9 y ya no hay un test `todo` que la 11 encienda. (3) **`elegirProveedor(entorno, fabrica?)`:** su fábrica de Mercado Pago por
omisión lanza («llega con la tarea 10») hasta que la tarea 10 ponga la suya, para que pedir Mercado Pago con los dos secretos nunca
caiga en silencio al falso. (4) **`entregarSucesos` sin ningún oyente registrado devuelve 0 y deja las filas pendientes:** un suceso
no se pierde por no haber quién lo escuche (D53); quedan hasta que alguien se registre. (5) **Foco 1:** `data.id` va en minúsculas en
el manifiesto (sección 9, D60, ayuda 51017). Un aviso con el `data.id` en mayúsculas cuya firma se calculó sobre el id en
minúsculas **verifica** (200) y `idDelRecurso` vuelve en minúsculas; el 401 es para una firma calculada sobre el id en mayúsculas,
porque no coincide con el manifiesto en minúsculas. Lo fija un test de la tarea 9 y la tarea 11 lo prueba contra la ruta.
**Por qué:** la sección 9 es la especificación y coincide con Mercado Pago; rechazar lo que Mercado Pago firma bien perdería avisos.
**Si está mal:** si el arranque tiene que fallar ya, se engancha a `onInit` y se salta en la fase de build. [Propuesta, a confirmar por
Fabricio]

## D74: El adaptador de Mercado Pago: lo que la tarea 10 fija para las que siguen (2026-12-28)

**Qué:** (1) **Errores.** Un 4xx o un 5xx, una respuesta que no es JSON o que no tiene la forma esperada lanzan
`ErrorDelProveedor` con el mensaje de la tabla, su `estadoHttp` (el que contestó, también 200 si la forma no sirve) y su
`operacion` (el método del puerto). Un tiempo agotado o una conexión cortada lanzan `ProveedorNoRespondio` (subclase, sin
`estadoHttp`): es el caso en que el pedido pudo haber entrado y el reintento va con la misma clave (D58). `operacion` entra como
tercer parámetro opcional de `ErrorDelProveedor` y como parámetro opcional de `ProveedorNoRespondio`, para no cambiar las
llamadas del falso; el plan decía `ErrorDelProveedor(operacion, estadoHttp)`. (2) **`X-Idempotency-Key` solo en los `POST`**; los
`PUT` (cambiar el monto, cancelar) no la llevan: repetirlos deja lo mismo. (3) **`PedidoDeDebito.inicio?: Date`**, opcional, es el
`start_date` del cambio de medio de pago (sección 8.5); sin él, el débito cobra desde que se autoriza. (4) **La preferencia lleva
`payer.email`** (el `correoDelPagador` del pedido) e `items[0].id` con la referencia, además de lo que lista el plan; nunca
`notification_url` (D46) ni `date_of_expiration` (D56). Las fechas van en ISO con `Z`. (5) **El débito de un pago** se lee de
`point_of_interaction.transaction_data.subscription_id` o, si falta, de `metadata.preapproval_id`; la documentación consultada no
lo fija. La fecha de un pago es `date_approved` o, sin aprobar, `date_created`; la de un cobro del débito, `debit_date` o
`date_created`. Un monto con centavos o que no es número falla (pesos enteros, D23). (6) **Las búsquedas paginan** de a 50
(`offset`, `limit`) hasta el `paging.total`. (7) **El log:** cada error deja una línea con la operación, el método, la URL, las
cabeceras sin `Authorization` y, del error de Mercado Pago, solo `error` y `message`; nunca el cuerpo de la petición ni valores
de la respuesta. Todo pasa por `sinSecretos()`, que además tapa el token y el secreto por su valor y los correos. El logger es
`payload.logger` (lo pasa `dependenciasDeCobros`) o la consola. (8) **`verificarAviso` no anota la diferencia del `ts`:** el puerto
devuelve `AvisoVerificado` sin `diferenciaDeTs`, como el falso; la línea de D45 la tiene que resolver la tarea 11.
**Por qué:** son las partes de la llamada que la sección 4 y el plan no fijaban; quedan escritas para la 11, la 12, la 14 y la 19.
**Si está mal:** la tarea 23 lo muestra con las cuentas de prueba: los puntos 4 y 5 se corrigen en `index.ts` y `esquemas.ts` sin
tocar el puerto. [Propuesta, a confirmar en la tarea 23]

**Nota a D74 (2026-12-28, revisión de la tarea 10):** el punto 1 se queda corto y lo que vale es esto. En un `POST` (crear un
débito o un link), **todo error salvo un 4xx se reintenta con la misma clave de idempotencia**: un tiempo agotado o una conexión
cortada (`ProveedorNoRespondio`), un 5xx y también un 2xx cuya respuesta no es JSON o no tiene la forma esperada, porque en
todos esos casos Mercado Pago pudo haber creado el débito o el link (un 2xx seguro lo creó). Por ninguno de esos errores la fila
se marca fallida: queda `pendiente` con su débito o link `pedido` y la reintenta la persona o la conciliación. Y **el intento
nunca sube por un error** (D58): sube solo cuando se decide pedir otra cosa. Leer un 5xx o un 2xx inválido como «Mercado Pago
dijo que no» rompería la idempotencia justo en el caso para el que existe.

## D75: La ruta de avisos: lo que la tarea 11 fija para las que siguen (2026-12-28)

**Qué:** (1) **El puerto suma `AvisoVerificado.diferenciaDeTs?: number | null`** (cierra el punto 8 de D74): cuánto se aleja el `ts`
de la firma del reloj del proveedor, en milisegundos, o nulo si no se pudo leer. Los dos adaptadores lo llenan con lo que ya
devolvía `verificarFirma`; es opcional para que un proveedor sin `ts` no lo invente. La ruta lo anota con `payload.logger.warn`, por
`sinSecretos()`, cuando pasa de `DIFERENCIA_QUE_SE_ANOTA_MS`, y nunca rechaza por él (D45). (2) **El limitador (M4):**
`consultarRateLimit(clave, ahora?, { tope?, ventanaMs?, contar? })` y `sumarAlRateLimit(clave, ahora?, { tope?, ventanaMs? })`; cada
bucket guarda la ventana con que nació y la purga usa la suya; consultar sin contar no crea buckets; `sumarAlRateLimit` cuenta aunque
se haya pasado el tope. Sin opciones, todo sigue igual (60 en 60 segundos, contando). La ruta usa el prefijo `cobros:avisos:`.
(3) **`direccionDeConfianza`:** con `PROXIES_DE_CONFIANZA=<n>`, el valor `n` lugares desde el final de `x-forwarded-for`; sin la
variable, con un valor que no es un entero positivo, sin la cabecera o con menos valores que proxies (el pedido no pasó por ellos),
la clave `todas`. (4) **La clave de respaldo de D60** es `sha256:` más el hexadecimal del SHA-256 de `JSON.stringify([tópico, data.id,
cuerpo])`: el prefijo la separa de un `x-request-id`. (5) **El cuerpo** se guarda si es JSON y entra en los 16 KB de la colección; si
no, la fila queda sin cuerpo y el aviso no se pierde (la firma no lo mira y nada se decide con él). (6) **El orden de la ruta:** el
límite (sin verificar), el tamaño (413, sin verificar), la firma (401, que suma al límite), el guardado (500 si falla) y el 200. Un
aviso bien firmado que llega desde una dirección que ya pasó las 30 firmas inválidas del minuto recibe 429, como piden la sección 9 y
el plan («pasado, 429 sin verificar»): Mercado Pago lo reintenta y la conciliación lo recupera. (7) **L14:** el test de «la base no
puede guardar» envuelve `guardarAviso` con `vi.mock` y le pide una vez que lance; la base del archivo no se cierra.
**Por qué:** son las formas que la sección 9 y el plan no fijaban del todo, y la 12 (el `after(...)`), la 13, la 14 y la 21b las
leen. **Si está mal:** el punto 6 es una línea de la ruta (verificar antes de mirar el límite); con `PROXIES_DE_CONFIANZA` sin fijar
la clave es global y quien mande 30 firmas falsas por minuto demora todos los avisos hasta el reintento. El proyecto 8 fija la
variable. [Propuesta, a confirmar por Fabricio]

**Nota a D75 (2026-12-28, ronda 1 de la revisión de la tarea 11):** el punto 6 y la clave del punto 4 cambian, y se suma uno.
(a) **Primero la firma.** D54 manda sobre la frase del plan «pasado, 429 sin verificar»: su razón es que un aviso bueno nunca reciba
429 («Un aviso con firma válida nunca pasa por el límite», sección 9). La ruta lee el cuerpo con tope, verifica, y un aviso con firma
válida se guarda sin mirar el límite; solo una firma que no vale suma al límite, y pasadas 30 en un minuto esa firma recibe 429 en lugar
de 401. Verificar es un HMAC sin E/S: no verificar no ahorraba nada. (b) **La clave de respaldo** de un aviso sin `x-request-id` sale
solo de lo firmado: `sha256:` del SHA-256 de `JSON.stringify([data.id, ts, v1])` (D60 decía tópico, `data.id` y cuerpo). El tópico y el
cuerpo no se firman: con la clave vieja, reenviar un aviso capturado con otro cuerpo dejaba otra fila. Un reintento de Mercado Pago con
otro `ts` deja otra fila, sin daño (el procesamiento es idempotente). Para eso `AvisoVerificado` suma `partesFirmadas?: { ts, v1 }`, que
llenan los dos proveedores. (c) **Cada ruta, su prefijo, y la dirección de confianza:** la ruta de contenido usaba de clave el primer
valor de `x-forwarded-for` sin prefijo, en el mismo mapa que los avisos, y con `X-Forwarded-For: cobros:avisos:todas` cualquiera llenaba
el contador de los avisos. Ahora usa `contenido:` más `direccionDeConfianza`. La vista en vivo conserva su clave por persona
(`vista-en-vivo:<persona del token>`), que ya tenía prefijo y no sale de ninguna cabecera: sus pedidos llegan todos desde el servidor
del sitio, y por dirección compartirían un solo contador. La corrida de tests fija `PROXIES_DE_CONFIANZA=1` (`preparacionArchivo.ts`).
[Decidido por la especificación (a) y por la revisión (b, c)]

## D76: Procesar un aviso: lo que la tarea 12 fija para las que siguen (2026-12-28)

**Qué:** (1) **El candado (G7):** `conCandado(payload, referencia, fn)` arma su propia petición como el actor de sistema, abre la
transacción con `initTransaction`, toma `pg_advisory_xact_lock(hashtext(referencia))` con la sesión de esa transacción
(`sessions[transactionID].db`) y lanza si la sesión no existe, en lugar de caer al pool. Si `fn` deja la transacción cerrada (un error
anidado que alguien atrapó), no confirma: lanza. Las claves que no son una referencia llevan prefijo (`aviso:<id>` marca un aviso
fallido o ignorado). (2) **Una lectura vieja no se aplica:** `esUnaLecturaVieja(antes, pago)` en `dominio/pagos.ts`. Con el mismo
`idDelPago`, es vieja si su estado no puede seguir al guardado (de aprobado solo siguen disputa, reembolso y contracargo; de una
disputa, aprobado, reembolso y contracargo; un rechazo, un reembolso, un contracargo y un anulado no cambian más). Con otro intento,
es viejo un rechazo o un pendiente sobre un cobro ya aprobado. Cubre el arrastre (b): un aviso que leyó `approved` antes de un
reembolso no entra después como primera aprobación. (3) **Un `payment` de un débito se lleva a su cobro del débito:** el aviso
consulta `cobrosDeLaSuscripcion` del débito del pago (o de cada débito de la suscripción, si el pago no dice de cuál) y busca el cobro
cuyo último intento es ese pago; los dos avisos llegan a `aplicarPago` con el mismo `antes` (arrastre (a)). Si no aparece, un pago
aprobado deja el aviso `fallido` (se reintenta) y uno sin aprobar es un intento viejo: `ignorado`. Un pago nunca entra como un período
nuevo sin su cobro del débito. (4) **`aplicarPagoDelProveedor`** devuelve `"aplicado" | "ignorado"` (no `void`) y acepta un quinto
parámetro opcional, `{ avisoId }`: con él relee el aviso adentro del candado (si otro proceso ya lo procesó, no aplica nada) y lo marca
`procesado` en la misma transacción. La conciliación lo llama sin `avisoId`. `aplicarPagoDelProveedor` también aplica los cobros únicos: uno
de un período extiende con `origen: cobroUnico`; el diseño y los extras toman de `aplicarPago` solo el estado, `aprobadoEn` y las
revisiones. (5) **`abrirRevision(req, tipo, datos)`** no repite una abierta del mismo tipo para el mismo objeto: el cobro, o si no la
suscripción, o la clienta, o el detalle (así se juzga `avisoQueFalla`, que no tiene objeto). Un `reembolsoPedido` de un cobro no se
repite nunca, tampoco con la anterior resuelta: el aviso del reembolso que hizo Axs no pide otro (arrastre (c)). Toda revisión se abre
dentro de un `conCandado` con la clave de su objeto. (6) **`debitos.ts` (M6):** `agregarDebito(req, suscripcionId, { intento, vigente,
inicio? })`, `pasarAVigente(req, suscripcionId, idDelDebito, estado?)`, `cambiarEstadoDelDebito(req, suscripcionId, idDelDebito,
estado, ahora)` y `cancelarDebitoAnterior(payload, suscripcionId, idDelDebito, deps)`, que devuelve `"cancelando" | "cancelado"` y no
lanza si el proveedor falla. Las tres primeras corren con la `req` de quien tiene el candado; las cuatro escriben `debitos` por una sola
función. La tarea 14 suma ahí completar un débito pedido. (7) **Un período nuevo** guarda como `monto` lo que cobró el proveedor y como
`periodoDesde` lo que devuelve `aplicarPago` (campo nuevo de `EfectosDeUnPago`). Un pago que llega reembolsado sin haberse visto
aprobado no escribe `aprobadoEn` ni extiende. (8) **La ruta** llama `after(() => procesarAvisosPendientes(payload, deps))` con el 200;
los tests que llaman la ruta directo reemplazan `after` de `next/server` (fuera de una petición de Next lanza). (9) **El falso** suma
`cambiarEstadoDelPago(id, estado)` y `numeracionDesde`: cada falso de los tests numera sus ids desde otro lugar, porque los de un
archivo comparten base y las claves únicas de `cobros` chocaban.
**Por qué:** son las formas que la sección 9 y el plan no fijaban, y la 14, la 15, la 19 y la 20 las leen. **Si está mal:** el punto 3
cuesta una consulta por débito en cada aviso `payment` de un débito; si la tarea 23 muestra que Mercado Pago manda el id del cobro del
débito en el pago, se lee de ahí en `esquemas.ts`. [Propuesta]

**Nota a D48 (2026-12-28, ronda 1 de la revisión de la tarea 12):** «los anteriores quedan en el historial» no se cumple y se corrige
lo que dice. El historial de un cobro guarda `{ en, de, a, fuente, quien }` y no tiene dónde poner el id de un intento: **los intentos
rechazados anteriores de un pago no se guardan**. Un reintento reemplaza `idDelPago` mientras el cobro no se aprobó, y deja una entrada
en el historial solo si cambia el estado. **El id del pago aprobado está protegido:** una vez aprobado el cobro, ningún otro intento
(aprobado, rechazado, pendiente, reembolsado, con contracargo o en disputa) reemplaza su `idDelPago` ni cambia su estado
(`esUnaLecturaVieja`). La descripción del campo `idDelPago` dice esto mismo. Los intentos rechazados no llevan dinero; si hiciera falta
conservar sus ids, es un campo más en el historial y una migración, en otra tarea. [Decidido por el controlador]

## D77: El cobro de un débito nuevo que llega antes que el aviso de su autorización (2026-12-28)

Ronda 1 de la revisión de la tarea 12 (I1); completa la sección 9 («solo extiende un cobro del débito vigente»). **Qué:** Mercado Pago no
garantiza el orden de los avisos, y en gracia el débito nuevo de un cambio de medio de pago cobra apenas la clienta lo autoriza (sección
8.5): el aviso del pago puede procesarse antes que el `subscription_preapproval` del débito. Con el mismo candado de la suscripción, **un
cobro de un débito que no es el vigente pero tampoco está `cancelando` ni `cancelado`** (o sea, uno nuevo `pedido`, `pendiente`,
`autorizado` o `pausado`) prueba que la clienta lo autorizó: ese débito pasa a vigente con la misma función que usa el aviso del débito
(`pasarAVigente`), el anterior pasa a `cancelando` y se pide su cancelación después de confirmar (`cancelarDebitoAnterior`), y el pago se
aplica como de un débito vigente: extiende y no abre revisión. El aviso del débito que llega después no cambia nada. Un cobro de un débito
`cancelando` o `cancelado` sigue sin extender y abre `cobroDuplicado` (el débito viejo de la sección 8.5); sobre una suscripción
terminada no se pasa nada a vigente y abre `reembolsoPedido`. **Por qué:** sin esto el primer cobro de un débito recién autorizado
quedaba como duplicado para siempre (escribía `aprobadoEn`, así que nunca extendía después) y la revisión le pedía a Axs devolver un pago
legítimo. **Si está mal:** la otra salida era dejar el aviso `fallido` hasta que el débito fuera vigente; depende de que el aviso del
débito llegue, y en un corte del proveedor gastaba los cinco intentos. [Decidido por el controlador]

**Segunda nota a D48 (2026-12-28, ronda 2 de la revisión de la tarea 12):** el id del pago aprobado sigue protegido, pero **otro pago
aprobado sobre un cobro ya aprobado** (un doble cobro, que Mercado Pago no debería hacer) ya no se ignora en silencio: con el mismo
candado de la suscripción abre `cobroDuplicado` sobre ese cobro (sin repetir una abierta), no reemplaza `idDelPago`, no cambia el estado y
no extiende otra vez. Otro intento rechazado o pendiente sobre un cobro aprobado sigue sin abrir nada. Además, **una disputa vista antes
que su aprobación** abre su revisión `contracargo` igual que un contracargo visto primero; un reembolso visto primero no abre nada.
[Decidido por el controlador]

**Nota a D77 y tercera nota a D48 (2026-12-28, ronda 3 de la revisión de la tarea 12):** (1) El débito que pasa a vigente por su cobro
toma el estado que el proveedor ya había dicho de él: uno que el aviso de su débito dejó `pausado` pasa a vigente pausado y abre
`debitoCanceladoPorMercadoPago`, como el aviso de un débito vigente que se pausa, así el cliente sabe que tiene que cambiar su medio de
pago; cualquier otro pasa a vigente `autorizado`. Si el aviso de la pausa llega después, el camino de siempre (débito vigente que se
pausa) hace lo mismo. (2) Sobre un cobro ya aprobado, un contracargo o una disputa de **otro** pago (el segundo de un doble cobro) abre
`contracargo` sobre ese cobro, sin repetir una abierta y sin cambiar el cobro: así Axs no devuelve ese pago por `cobroDuplicado` y además
pierde el contracargo. [Decidido por el controlador]

## D78: Precios públicos y cotizar: lo que la tarea 13 fija para las que siguen (2026-12-28)

**Qué:** (1) **Un cupón que no vale y un total en cero dan lo mismo.** `cotizar` (dominio) lanza `ErrorDeCotizacion` (`motivo`:
`cuponQueNoVale` o `totalEnCero`) en vez de un `Error` común, y `POST /api/cobros/cotizar` lo atrapa por tipo: responde **200** con
`{ ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE }` para un cupón que no existe, vencido, agotado, apagado, de otro plan o
periodicidad, **y también para el que una lista más barata deja en cero** (que pasó `cuponVale`): el mensaje propio del cero («El
descuento tiene que ser menor...») le diría a quien prueba códigos que ese existe. Cualquier otro error sigue siendo un 500. (2) **Los
fallidos:** la clave `cobros:cuponesFallidos` (una para todas las direcciones, 200 por hora) suma una por cada `{ ok: false }`; antes de
mirar un código se pregunta sin contar. Un pedido sin código no entra en este límite y un cupón que vale no suma. El 429 de los dos
límites lleva `Retry-After`. (3) **El pedido:** `PedidoDeCotizacionSchema` (en `cms-client`, la lee también el CMS) descarta todo lo que
no sea `plan`, `periodicidad` y `codigoDeCupon` (un `total` del navegador no se lee); un código vacío o de espacios es no pedir cupón; un
cuerpo que no es JSON o no cumple el esquema da 400 y uno de más de 4 KB da 413; el código no tiene tope de largo en el esquema (uno
largo es un cupón que no existe: el mismo `ok: false`, no un 400 que lo distinga). (4) **Los precios:** `proximaLista` lleva solo la
fecha (el día UTC del valor guardado, como el resto de las listas, D50), aun si la lista todavía no se avisó (`primerAvisoEn`): ningún
precio de la próxima sale hasta que rige. Se arma campo por campo, así ningún `id` ni fecha de alta sale por accidente. Sin lista
vigente, 500 con un mensaje que no dice por qué. (5) **Prefijos:** `cobros:precios:` (60 por minuto) y `cobros:cotizar:` (20 por minuto),
con `direccionDeConfianza`. **Por qué:** son las formas que el plan no fijaba y que el alta (6) y el sitio de Axs (7) leen. **Si está
mal:** (1) es una línea de `cotizarParaElPublico` (devolver el mensaje del cero en vez del único); (4), publicar la próxima solo desde
que se avisó es filtrar por `primerAvisoEn`. [Propuesta, a confirmar por Fabricio]

**Nota a D78 (2026-12-28, ronda 1 de la revisión de la tarea 13):** (a) **El lugar de los cupones fallidos se reserva al llegar.** Preguntar
sin contar y sumar después de esperar a la base dejaba pasar a todos los pedidos en paralelo que llegaban con el contador en 199. Ahora
todo pedido con código suma su lugar (`sumarAlRateLimit`) antes de cualquier `await`; si ya se pasó el tope, lo devuelve y responde 429; si
el cupón vale, o el pedido falla por otra cosa, lo devuelve con `restarAlRateLimit` (nueva en `lib/rateLimit.ts`, no baja de cero ni toca
una ventana vencida). Solo un `ok: false` conserva el lugar. (b) **`proximaLista` solo anuncia una lista ya avisada** (`primerAvisoEn`
escrito): una sin avisar todavía se puede editar o borrar (D51) y el público no se entera antes que las clientas. Es una opción
(`soloAvisada`) de `proximaLista`: la usa solo `preciosPublicos`, porque `cobros:avanzar` necesita la próxima sin avisar para avisarla.
(c) **Sin lista vigente:** `listaVigente` lanza `SinListaVigente` (mismo mensaje de siempre) y las dos rutas responden **503** con
`MENSAJE_DE_PRECIOS_NO_DISPONIBLES` (`cobros/textos.ts`: «Los precios no están disponibles por ahora. Probá de nuevo en unos minutos.») y
`no-store`; el log lleva el nombre `SinListaVigente`, no el de un 500 cualquiera. Un pedido con código que termina así devuelve su lugar.
[Decidido por el controlador]

## D79: Iniciar una suscripción y el estado de un pago: lo que la tarea 14 fija para las que siguen (2026-12-28)

**Qué:** (1) **Los datos del pagador viven en la suscripción.** `pedirDebito(payload, suscripcionId, deps, opciones?)` no recibe el
correo ni la dirección de vuelta, y la tarea 15 (al publicar), la 19 (completar un débito cortado), la 20 y la 21 lo llaman sin una
persona que pague delante. Por eso `suscripciones` suma `correoDelPagador` y `urlDeRetorno`, texto opcional (migración
`20261228_081500_datos_del_pagador`, cuyo `down()` se niega si alguna fila tiene alguno de los dos, D52, y su negativa va primera en la
tanda). Los escribe `iniciarSuscripcion` con lo que llega en el pedido (el correo recortado y en minúsculas) y los lee `pedirDebito`. El
correo es un dato personal: el acceso de lectura de los dos campos pide `cobros.ver` además del de la colección, ningún log lo lleva y no
sale en el contenido público ni en la vista previa. Es también el «`correoDelPagador` de una suscripción viva» que lee la tarea 21b.
(2) **Un cobro de un débito cuyo id todavía no se conoce se reintenta.** Si la suscripción no terminó y tiene un débito sin id que no está
cancelado (el pedido llegó a Mercado Pago y la respuesta se perdió), el cobro y el aviso de ese débito lanzan `DebitoTodaviaSinId`: el
aviso queda `fallido` y se reintenta, en lugar de abrir un `cobroDuplicado` para siempre. Cuando `pedirDebito` (o la conciliación)
completa el id con la misma clave, el reintento encuentra la fila y extiende, o la promueve por D77. Sobre una suscripción terminada se
aplica igual (`reembolsoPedido`): el id no cambia el resultado. (3) **Pedir otras condiciones sobre un débito `pedido` sin id** primero
lo completa con su clave y sus condiciones de antes, y recién después escribe las nuevas y agrega el intento siguiente, en la misma
transacción; el anterior pasa a `cancelando` y se pide su cancelación. Así nunca queda un `cancelando` sin id que nadie puede cancelar.
`descartarSuscripcionPendiente` hace lo mismo antes de cancelar. Si completarlo falla, no cambia nada y el error sube. (4) **Un 4xx de
Mercado Pago** sube como los demás errores: la fila queda `pedido` y el intento no sube; se distingue solo por `estadoHttp`. No hay un
estado «fallido» de un débito. (5) **`completarDebito(req, suscripcionId, intento, creado)`** y **`pasarDebitosACancelando(req,
suscripcionId)`** están en `debitos.ts` y escriben por `escribirDebitos` (D47, D76(6)). (6) **Un débito `pedido` sin id frena el borrado
de un cliente** (nota a D69): `tieneUnDebitoVivo` lo cuenta como vivo. (7) **Lo que no cubre «pedirlo dos veces»:** con otro medio, o por
transferencia con otras condiciones, la respuesta es `Este cliente ya tiene una suscripción.`; el alta descarta la pendiente y pide otra.
El correo y la dirección de vuelta no cuentan como condiciones: pedirlo igual con otro correo devuelve el mismo link. (8) **Descartar no
anota ningún suceso** (la suscripción nunca estuvo activa: `suscripcionDadaDeBaja` mandaría el correo de una baja que no hubo), y anula
todo cobro `pendiente` de la suscripción. (9) **El estado de un pago** sale de lo guardado, por la referencia de una suscripción o de un
cobro único: pagada (o cortesía), `pagado`; terminada sin pagar, `vencido`; si no, su último cobro (aprobado o en disputa, `pagado`;
rechazado, reembolsado o con contracargo, `rechazado`; anulado o pendiente vencido sin transferencia informada, `vencido`; si no,
`esperandoPago`). La ruta usa el prefijo `cobros:estado:` con 60 por minuto, y una referencia que no existe (404) y una dirección que pasó
el límite (429) responden el mismo cuerpo. (10) **Mensajes nuevos:** `Ese correo no es válido.` y `Solo se descarta una suscripción
pendiente que nunca se pagó.`; el motivo que ve quien paga en el checkout está en `MOTIVOS_DEL_DEBITO` (`cobros/textos.ts`).
**Por qué:** son las formas que el plan no fijaba y que las tareas 15, 19, 20, 21, 21b y el proyecto 6 leen; (1) a (4) los propuso la
implementación y los aprobó el controlador. **Si está mal:** (1) se mueve a cada fila de `debitos` con otra migración; (2) es una
condición de `aplicarPagoGuardado.ts`; (7) y (8) son una rama de `iniciarSuscripcion.ts`. [Decidido por el controlador (1 a 4); lo demás,
Propuesta, a confirmar por Fabricio]

**Nota a D79 (2026-12-28, ronda 1 de la revisión de la tarea 14):** (a) **Completar no es pedir otro.** `completarDebitoCortado(payload,
suscripcionId, deps)` decide bajo el candado de la suscripción: si un débito sigue sin id y sin cancelar, lo vuelve a pedir con su propio
intento (la misma clave) y lo completa. Si ya no queda ninguno, porque otro pedido lo completó, no agrega ni cancela nada y devuelve el
vigente si su link sirve. Lo usan `iniciarSuscripcion` («pedirla igual», la nueva y, antes de otras condiciones, el cortado) y
`descartarSuscripcionPendiente`, y lo tiene que usar la conciliación (tarea 19). Antes, esos llamadores decidían con una lectura de
afuera del candado y llamaban a `pedirDebito`, que con el débito ya completado pedía otro y cancelaba el bueno. (b) **Un 4xx cancela la
fila sin id.** Cuando Mercado Pago contesta un 4xx al `POST` del débito no creó nada (nota a D74). Esa fila pasa a `cancelado` y deja de
ser vigente (`cancelarDebitoQueNoSeCreo`), así la pendiente se puede descartar y la clienta borrar. Pedirlo de nuevo pide el intento
siguiente. El descarte y el paso de completar antes de otras condiciones siguen después de un 4xx. Un corte, un 5xx o un 2xx que no
sirve siguen como en D79 (4): la fila queda `pedido` y el reintento manda la misma clave. Esto reemplaza D79 (4) en lo del 4xx. (c) **La
dirección de vuelta se guarda normalizada** (`new URL(...).href`), que es la que validó la regla y la que va a Mercado Pago. (d) **Por
transferencia, «pedirla igual» con el plazo vencido** sin una transferencia informada anula ese cobro y crea otro con un plazo nuevo de
`horasDeUnLinkDePago`. Con la transferencia informada devuelve el mismo. Sin ningún cobro pendiente crea otro. (e) **Descartar y un pedido
en curso:** `pasarDebitosACancelando` lanza `DebitoPidiendose`, sin escribir nada, si hay un débito sin id y sin cancelar. El descarte
entonces lo completa con su clave y vuelve a probar, hasta tres veces. Un pedido cuyo débito ya no espera autorización cuando lo completa
(otro lo reemplazó o la suscripción se descartó) no devuelve su link: `Ese pedido de pago ya no vale: pedilo de nuevo.`. (f) **«Pedirlo
igual» con el vigente pausado o cancelado por Mercado Pago** pide un débito nuevo en vez de devolver su link. Solo sirve el link de uno
`pendiente` o `autorizado`. [Decidido por el controlador]

**Nota a D79 (2026-12-28, ronda 2 de la revisión de la tarea 14):** **No todo 4xx es una negativa.** Un 408 (tiempo agotado), un 409 (la
misma clave mientras Mercado Pago la procesa: el código manda la misma clave a la vez a propósito) o un 429 (demasiados pedidos) pueden
llegar con el débito creado o con el pedido sin correr. Por eso se tratan como un 5xx: la fila queda `pedido` y el reintento manda la
misma clave. Solo los demás 4xx pasan la fila sin id a `cancelado`. Y si una fila que una negativa dejó `cancelado` sin id resulta creada
(otro pedido con la misma clave sí entró), `completarDebito` la pasa a `cancelando` con su id y `pedirAlProveedor` pide su cancelación:
ningún débito creado queda vivo en Mercado Pago sin que nadie lo cancele. Esto afina la nota de la ronda 1 (b). Cómo contesta de verdad
Mercado Pago a una clave repetida en curso se mide en la tarea 23. [Decidido por el controlador]

## D80: Cobros únicos y la suscripción a medida al publicar: lo que la tarea 15 fija para las que siguen (2026-12-28)

**Qué:** (1) **El link de un cobro único se guarda en el cobro.** `cobros` suma `idDelLink` (el id de la preferencia) y `urlDePago`
(migración `20261228_101500_link_de_los_cobros`, cuyo `down()` se niega si algún cobro tiene alguno de los dos, D52, y su negativa va
primera en la tanda). Un cobro por Mercado Pago `pendiente` sin `idDelLink` es un link pedido que no volvió: `completarLinkCortado(payload,
cobroId, deps)` (en `cobroUnico.ts`) lo completa con la misma clave, y es lo que usa la conciliación (tarea 19) en el paso 2. (2) **El
intento de un cobro único es siempre 1** (clave `<referencia>-1`): pedir otro link es otro cobro, con otra referencia; por eso no hay
`cobro.intento` (DP5). Un 4xx que dice que no (no 408, 409 ni 429) deja el cobro `anulado`; un corte, un 5xx o un 2xx que no sirve lo
dejan `pendiente` (nota a D74 y rondas de D79). (3) **El reintento manda el mismo cuerpo:** el monto y el plazo salen del cobro, el título
y las cuotas de la lista que regía cuando se pidió (la primera entrada del historial), y el pagador de la suscripción. (4) **El pagador
de un cobro único sale de la suscripción viva del cliente** (`correoDelPagador`, `urlDeRetorno`, D79): sin ellos el pedido por Mercado Pago
se rechaza con `La suscripción de este cliente no tiene el correo de quien paga ni la dirección de vuelta.` antes de crear nada. La
suscripción a medida que crea Axs (tarea 22) tiene que llevarlos. (5) **Un cobro único no se relaciona con la suscripción**
(`suscripcion` vacía): el estado del pago de la suscripción y su descarte miran los cobros de la suscripción y no deben ver el diseño ni
un extra. (6) **Montos:** el diseño y un extra de precio fijo rechazan un monto pedido (`El monto de este cobro sale de la lista de
precios.`); un extra «desde» lo exige (`Este extra no tiene un precio fijo: falta el monto acordado.`) y no menor que el de la lista
(`El monto de este extra no puede ser menor que <n> pesos.`). Las mitades del diseño se cobran solo juntas, con
`cobrarElDisenoPorTransferencia` (que devuelve las dos y los datos de transferencia); `crearCobroUnico` con `mitadDelDiseno` lanza. Un
cobro único por transferencia no tiene plazo (`venceEl` vacío): lo confirma Axs. (7) **La sección adicional** la compra quien tiene
`cobros.pagar` para el cliente del espacio en que está (en el espacio Axs, `Elegí un cliente para comprar una sección adicional.`). Al
aprobarse por primera vez suma un lugar a `clientas.lugaresAdicionales` directo en la base, con un candado del cliente (`lugares:<id>`)
para que dos secciones aprobadas a la vez no pierdan una suma; los demás extras abren `extraPagado`. (8) **«Primera publicación» es la
de una suscripción que todavía no empezó:** `empiezaAlPublicar` (en `dominio/estados.ts`) es verdadero con `plan: "aMedida"`, un medio que
no es cortesía y sin `inicioDelServicio`. La usan la regla del diseño pagado (por el contexto, `primeraPublicacionAMedida` y
`disenoPagado`) y `alPublicar`, así dicen lo mismo. Una publicación después de que empezó (aunque el sitio se haya bajado) no mira el diseño.
(9) **`alPublicar`** corre en el `afterChange` de `sitios` solo si la operación publica y la fila guardada quedó publicada; toma el candado
de la suscripción en la transacción del guardado, escribe `inicioDelServicio` y el estado que da el reloj (`activa`, con su entrada en el
historial), agrega el débito `pedido` con `agregarDebito` (si no hay uno vivo) y anota `suscripcionActivada` con `primeraVez`. Por
transferencia, en lugar del débito crea el cobro del primer período (`crearCobroDeTransferencia`, a las `horasDeUnLinkDePago`). Después de
confirmar, con `after()` de `next/server`, `completarDebitoCortado` y `entregarSucesos`; fuera de una petición de Next (la carga inicial, un
comando) queda todo para la conciliación. Las dependencias de cobros se arman solo cuando hacen falta: publicar a Sabrina en producción sin
los secretos no lanza. (10) **Quién ve la regla en la vista previa:** el aviso `Para publicar el sitio por primera vez falta el pago del
diseño.` sale solo a quien tiene `cobros.ver` (`contextoParaLaPersona`, como la advertencia de D57): la Editora no lo ve. Al publicar vale
para todos, también para el actor de sistema.
**Por qué:** son las formas que el plan no fijaba y que las tareas 19, 20 y 22 leen; D58 pide completar la fila al volver del proveedor, y la
tarea 6 no había dejado dónde guardar el link. **Si está mal:** (1) se mueve a una lista de links si un cobro tiene que renovar el suyo
(intento 2); (4) el pagador de la compra de la clienta podría ser la persona que compra; (7) la compra con varias clientas podría recibir
el cliente en lugar de leerlo del espacio; (8) es una línea de `empiezaAlPublicar`. [Propuesta, a confirmar por Fabricio]

**Nota a D80 (2026-12-28, ronda 1 de la revisión de la tarea 15):** (a) **Una suscripción terminada no empieza ni pide nada.** `alPublicar`
lee la suscripción viva sin candado y después espera el candado: si mientras tanto un descarte (o una baja) la terminó, al releerla bajo el
candado no escribe `inicioDelServicio` ni agrega un débito. `completarOReservar` (y con ella `completarDebitoCortado`, la que usa la
conciliación de la tarea 19) también vuelve sin hacer nada sobre una suscripción terminada (`suscripcionTerminada`: un estado guardado
terminado, `terminadaEn`, o una baja cuyo período pasó). Así nadie crea en Mercado Pago un débito vivo para una suscripción descartada.
(b) **Publicar no anota `suscripcionActivada`.** El suceso es «saber que pagó» (sección 19), también en el plan a medida: lo anota el primer
período que se paga, aunque el estado guardado ya fuera `activa` (la publicación lo deja así sin pago). `primeraVez` es verdadero cuando la
suscripción nunca se extendió (`pagadoHasta` vacío) y ningún otro cobro de período suyo se aprobó antes pagando un período (con
`periodoHasta`): un cobro aprobado de un débito viejo, que no extendió y abre `cobroDuplicado`, no cuenta. Reemplaza el
`primeraVez: s.pagadoHasta == null` de antes. (c) **Para la tarea 19:** el débito que una publicación deja `pedido` sin id (porque `after`
no corrió o la llamada se cortó) es de una suscripción **`activa`**, no `pendiente`: el paso 2 de la sección 10 tiene que completar los
débitos `pedido` sin id de toda suscripción no terminada, con `completarDebitoCortado`. Si no, la clienta se pausa a los ocho días sin haber
tenido nunca el link. [Decidido por el controlador]

## D81: Transferencias: lo que la tarea 16 fija para las que siguen (2026-12-28)

**Qué:** (1) **Las rutas** son `POST /api/cobros/panel/transferencias/informar` (`{ cobroId, datos }`), `.../confirmar` (`{ cobroId }`) y
`.../rechazar` (`{ cobroId, motivo }`), con Zod (lo que el esquema no nombra se descarta: ningún monto entra), un límite de 30 por minuto por
dirección de confianza con el prefijo `cobros:transferencias:` (antes de mirar la sesión), 401 sin sesión, 413 con más de 4 KB, 403 y 400 con
el mensaje del servicio. Después de responder, `after()` entrega los sucesos; fuera de Next, la conciliación. (2) **Quién:** informar lo hace
una persona con `cobros.pagar` sobre un cobro que alcanza con su propio acceso (`cobros.ver` con el filtro por cliente), o el actor de
sistema (B1); un cobro de otro cliente y uno que no existe dan el mismo 403 (`Ese cobro no es de un cliente tuyo.`). Confirmar y rechazar
piden `cobros.confirmarTransferencias` (de plataforma, que requiere `cobros.administrar`), como dicen la sección 8.3 y la tabla de permisos,
y **nunca el actor de sistema** (`Una transferencia la confirma o la rechaza una persona de Axs.`): solo una persona mueve dinero. (3) **La
copia en texto de quién la resolvió** (arrastre de la tarea 6): `transferencia.confirmadaPor` es una clave foránea `ON DELETE set null`, así
que `cobros` suma `transferencia.correoDeQuienResolvio` (el correo de quien confirmó o rechazó, leído de la base, como `correoDelAutor` de
`cambios-de-acceso`) y `transferencia.motivoDelRechazo` (el motivo que le llega al cliente, de 1 a 300 caracteres). El correo es de alguien
de Axs: lo lee solo quien tiene `cobros.administrar`. Migración `20261228_121500_resolucion_de_las_transferencias`, cuyo `down()` se niega si
algún cobro tiene alguno de los dos (D52), con su negativa primera en la tanda. El historial del cobro (y el de la suscripción, si cambia de
estado) dice `fuente: "panel"` y `quien: "usuario <id>"`. (4) **Idempotencia:** informar otra vez lo mismo no cambia nada (un reintento del
alta); otra cosa se rechaza (`Esta transferencia ya se informó: Axs la está revisando.`) y vale la primera, cuyo `informadaEn` es la fecha del
pago. Confirmar una confirmada o rechazar una rechazada no cambia nada; confirmar una rechazada (`Esta transferencia ya se rechazó.`) o
rechazar una confirmada (`Esta transferencia ya se confirmó.`) se rechaza. Solo se confirma o rechaza una transferencia informada (`Esta
transferencia todavía no se informó.`). (5) **El monto** es el del cobro, y es también el que se esperaba: un aumento aplicado entre el cobro y
la confirmación no abre `montoDistinto`. (6) **Confirmar** pasa por `aplicarPago` con `origen: "transferencia"` y `informadaEn` como fecha
(`aplicarTransferenciaConfirmada` en `aplicarPagoGuardado.ts`), extiende y recalcula como un pago del proveedor y anota `suscripcionActivada`
con el `primeraVez` de la ronda 1 de la tarea 15. Las mitades del diseño, el diseño y los extras por transferencia solo quedan aprobados (un
extra abre lo suyo). **Rechazar** deja el cobro `rechazado` y recalcula en el momento el estado guardado de la suscripción, con su entrada y
su suceso (`suscripcionPausada`). **Informar no toca el estado guardado:** `servicioDisponible` ya calcula la gracia que sostiene, y el
estado guardado lo pone al día `cobros:avanzar`. (7) **La transferencia que espera** (arrastre de la tarea 7) se cuenta en una sola función,
`hayUnaTransferenciaEnEspera` de `servicioDisponible.ts`, que usan el sitio y los pagos, y **solo con un cobro de período**: el diseño y los
extras no tienen suscripción (D80), y aunque otro concepto la tuviera, no paga el servicio. (8) **`crearCobroDeRenovacion`** devuelve
`{ cobroId, venceEl, creado }` o nulo (otro medio, sin `pagadoHasta`, con la baja pedida, terminada, o antes de `diasDeAvisoDeRenovacion` días
del vencimiento). «Ya hay uno para ese período» es un cobro de período por transferencia `pendiente`, o uno aprobado con el mismo `venceEl`;
uno rechazado no cuenta, así después de un rechazo la corrida siguiente le da al cliente otro cobro que pagar. No manda el correo: eso es de
las tareas 17 y 18. (9) **El candado** es el de la referencia de la suscripción del cobro, o la del cobro si no tiene una: la misma clave que
`aplicarPagoDelProveedor` (G7). **Para la tarea 17:** el correo `transferenciaInformada` va en `informarTransferencia`, y
`transferenciaRechazada` (con `motivoDelRechazo`) y el de la pausa, en `aplicarTransferenciaRechazada`; para la 18, el estado guardado que deja
un rechazo ya es `pausada`, así que `avanzar` no ve ese cambio.
**Por qué:** son las formas que el plan no fijaba y que las tareas 17, 18, 20 y 22 y el proyecto 6 leen. **Si está mal:** (2) dejar
confirmar al sistema es una línea de `quienResuelve`; (4) dejar corregir lo informado es borrar la rama del rechazo; (6) que informar
recalcule el estado guardado es llamar a lo mismo que el rechazo. Que Axs pueda confirmar una transferencia que el cliente no informó
(la vio en la cuenta y el cliente no tocó «Ya transferí») necesita una fecha del pago que no sea `informadaEn`: hoy se rechaza. [Propuesta,
a confirmar por Fabricio]

**Nota a D81 (2026-12-28, ronda 1 de la revisión de la tarea 16):** reemplaza lo que (6) y (9) dicen del rechazo. **Rechazar no escribe el
estado guardado de la suscripción ni anota ningún suceso de cambio de estado** (ni `suscripcionPausada` ni otro): escribirlo dejaba un
segundo escritor del estado guardado con otros efectos, y un rechazo que llevaba a `vencida` se comía `contenidoParaBorrar` y
`avisoDeBorrado`, o uno que llevaba a `enGracia`, el `cobroFallido`. **La tarea 18 (`cobros:avanzar`) es la única dueña de los cambios
del estado guardado y de sus efectos.** Rechazar deja el cobro `rechazado` con su motivo y la copia en texto de quién lo rechazó, y anota
su propio suceso, `transferenciaRechazada` (`{ clientaId, suscripcionId, cobroId }`; la suscripción es nula en un cobro sin ella, y el
motivo se lee del cobro). El sitio sale del aire en el momento igual: `servicioDisponible` calcula con los datos y la transferencia ya no
espera. **Para la tarea 17:** el correo del rechazo, con `transferencia.motivoDelRechazo`, sale del suceso `transferenciaRechazada`; el de
la pausa, de la transición que detecte `avanzar`. [Decidido por el controlador]

## D82: Los correos de cobros: lo que la tarea 17 fija para las que siguen (2026-12-28)

**Qué:** (1) **Los correos salen de los sucesos.** El oyente `oyenteDeCorreos` (en `cobros/servicios/avisar.ts`) se registra una vez por
proceso desde `payload.config.ts` (`registrarLosCorreosDeCobros`; `alSuceder` ya no duplica un oyente registrado dos veces) y corre en
`entregarSucesos`, después de confirmar y fuera de toda transacción: `avisar` se niega a correr dentro de una. Los servicios solo anotan
el suceso en su transacción (D53). (2) **Sucesos nuevos**, sumados a la unión de la sección 19 sin cambiar los de antes: `pagoAprobado`
(todo pago que extiende un período: débito, link de un período o transferencia confirmada; correo `pagoRecibido`), `cobroRechazado` (el
débito vigente no pudo cobrar un período de una suscripción que ya empezó y no terminó; `cobroFallido`), `transferenciaInformada` (al
informar, para Axs), `renovacionPedida` (al crear el cobro de la renovación; `renovacionPorTransferencia`), y para la tarea 18
`suscripcionEnGracia` (`cobroFallido`) y `borradoProximo` con `seBorraDesde` (`avisoDeBorrado`). `suscripcionPausada` manda `sitioPausado`;
`suscripcionDadaDeBaja`, `bajaConfirmada` con `terminadaEn`, o `arrepentimientoRecibido` si `motivoDeBaja` es `MOTIVO_DEL_ARREPENTIMIENTO`
(«arrepentimiento», lo escribe la tarea 21); el descarte de una pendiente no avisa nada (D79). `suscripcionActivada` no manda correo: el pago
ya lo avisa `pagoAprobado`. (3) **Las claves** de `avisos-enviados`: `cobro:<id>` con `aprobado`, `rechazada`, `renovacion` o
`informada:<instante>`; `suscripcion:<id>` con `periodo:<pagadoHasta>` (o el inicio si nunca pagó) para `cobroFallido` y `sitioPausado`,
`borrado:<seBorraDesde>` y `baja:<terminadaEn>`. El rechazo del débito y la entrada en la gracia del mismo período comparten la clave: un
solo `cobroFallido`. (4) **A quién:** el `correoDelPagador` de la suscripción (la del suceso, o la viva del cliente si el cobro no tiene) y
las personas de tipo clienta de ese cliente con `cobros.ver` por `puede` (`destinatariosDeLaClienta`); cada destinatario recibe su propio
correo. Una persona de Axs asignada a ese cliente no recibe los de la clienta. Los de Axs van a `correoDeAvisosDeAxs`; sin él, ni fila ni
correo. (5) **Marcas y pie:** todo correo lleva las cinco marcas completas (`{cliente}` el nombre, `{sitio}` el dominio o el nombre,
`{monto}` como «$29.900», `{fecha}` el día de Argentina como «17 de marzo de 2027», `{enlace}` el panel, `serverURL` más `/admin`), así
cualquier texto que Axs escriba sale completo; una marca de la plantilla sin valor hace lanzar a `avisar` antes de insertar nada (el
`{codigo}` de `arrepentimientoPedido`). Al de la clienta se le agrega el pie `pieDeLosCorreosALaClienta` con `URL_DEL_SITIO_DE_AXS` y
`RUTA_DEL_ARREPENTIMIENTO`; sin esa variable (o sin `https://`) el correo no sale y el suceso queda para la corrida siguiente. El motivo
de un rechazo va en una línea fija después del cuerpo (`Motivo: ...`): `transferenciaRechazada` no tiene una marca para él, y sumarla
cambiaba el valor inicial que guardó la migración de los parámetros. (6) **Un envío que falla no se reintenta** (sección 18): la fila
queda sin `enviadoEn`, el cobro no se deshace y el suceso queda entregado. Lo que reintenta la bandeja es lo que falla antes de insertar
la fila (la base, la dirección del sitio de Axs). (7) **`CorreoDePayload`** manda con `payload.sendEmail`; sin adaptador (el de la consola
de Payload, que escribiría el destinatario en el log) no llama a Payload y deja una línea sin nada del correo, y `avisar` lo da por
enviado. Reemplaza al correo del log de la tarea 9 (L13). (8) **Para la tarea 18:** `avanzar` anota `suscripcionEnGracia`,
`suscripcionPausada` y `borradoProximo` en su transacción; `aumento`, `finDelDescuento` y los resúmenes los manda con `avisar` después de
confirmar, con sus propias claves (el `aumento` con `objeto` la suscripción y `momento` la lista, así puede leer su `enviadoEn`; uno que
falló queda sin `enviadoEn`). **Para la 21b:** `arrepentimientoPedido` se manda con `avisar` después de confirmar, con `{codigo}` y el
enlace de un solo uso, nunca por un suceso (el token no se guarda). **Por qué:** son las formas que el plan no fijaba; la nota de D81 deja
las transiciones a `avanzar`. **Si está mal:** (5) el motivo como marca es una migración que cambie el valor inicial; (2) el pago del
diseño y de un extra no manda correo (ningún tipo de la sección 18 le sirve: `pagoRecibido` dice hasta cuándo está pagado el sitio).
[Propuesta, a confirmar por Fabricio]

**Nota a D82 (2026-12-28, ronda 1 de la revisión de la tarea 17):** reemplaza lo que (2), (3) y (7) decían de los períodos, de la baja y del
correo sin adaptador. (a) **El período viaja en el suceso.** `cobroRechazado` y `suscripcionEnGracia` llevan `periodo` (el fin del período que
no se pagó) y `finDeLaGracia`; `suscripcionPausada` lleva `periodo` y `conservadoHasta`; los tres instantes ISO se fijan al anotarlo (con
`finDeLaGracia` y `finDeLaConservacion` de `dominio/estados.ts`, las que usa `calcularEstado`) y la clave y las fechas del correo salen de
ahí, no de la suscripción al entregar: la entrega es al menos una vez y puede llegar después de un pago. Al entregar no se manda nada si el
cobro de un `cobroRechazado` ya no está `rechazado` (un reintento que entró, D48) o si la suscripción ya quedó pagada más allá de ese
período. (b) **Sin adaptador de verdad el correo no cuenta como enviado.** `Correo.enviar` devuelve `"enviado" | "noSalio"`; `CorreoDePayload`
devuelve `noSalio` con el adaptador de la consola de Payload; `avisar` deja la fila sin `enviadoEn`, devuelve `falloElEnvio` sin anotar un
error y no lo vuelve a mandar (la fila ya está). Así un aumento no se aplica por un aviso que no salió (D51). Con `NODE_ENV=production`, el
`onInit` de `payload.config.ts` deja una advertencia si no hay adaptador (`advertirSiNoHayAdaptadorDeCorreo`), sin nombrar a nadie. (c) **La
causa de una baja la pone el servicio.** `suscripcionDadaDeBaja` lleva `causa: "baja" | "arrepentimiento" | "descarte"` (`CAUSAS_DE_LA_BAJA`),
nunca leída de `motivoDeBaja`, que escribe la clienta; se borra `MOTIVO_DEL_ARREPENTIMIENTO`. `arrepentimiento` manda
`arrepentimientoRecibido`; `baja` y `descarte` no mandan nada. (d) **Para la tarea 21:** `suscripcionDadaDeBaja` se anota cuando la
suscripción termina de verdad (`terminadaEn` alcanzado), no al pedir la baja, porque el proyecto 6 la escucha como «se dio de baja». La
confirmación al pedirla sale del suceso `bajaPedida` (`{ clientaId, suscripcionId, terminaEn }`, el instante en que el sitio sale del
aire), que manda `bajaConfirmada` con esa fecha; la tarea 21 lo anota, y su correo, su oyente y su lugar en el catálogo ya están. (e) Un
valor con llaves (el nombre del cliente, el motivo que escribe Axs) sale tal cual: las marcas se completan en una sola pasada y la línea
del motivo no pasa por ellas. Con varios destinatarios, si a uno no le sale la fila queda sin `enviadoEn` aunque otro lo recibió.
[Decidido por el controlador]

## D83: `cobros:avanzar`: lo que la tarea 18 fija para las que siguen (2026-12-28)

**Qué:** (1) **Un aviso que no salió no es un envío rechazado** (ruling de la revisión de la tarea 17). `avisos-enviados` suma `noSalio`
(migración `20261228_141500_avisos_que_no_salieron`, cuyo `down()` se niega si alguna fila lo tiene, D52, con su negativa primera en la
tanda): `avisar` la marca cuando el puerto devuelve «no salió». Con `reintentarSiNoSalio` (lo usa el aviso de un aumento), esa fila se
reclama bajo el candado `avisoEnviado:<id>` y se manda una vez; el plazo del aumento cuenta desde ese envío. Un envío que el adaptador
rechazó sigue sin reintentarse nunca (sección 18) y ese aumento no se aplica. (2) **Las transiciones.** `avanzar` mira toda suscripción no
borrada, una por una con el candado de su referencia, y compara `calcularEstado` (con la transferencia que espera) con el estado guardado:
`enGracia` anota `suscripcionEnGracia` solo si venía de `pendiente` o `activa` (volver a la gracia desde una pausa porque se informó una
transferencia no le manda otro `cobroFallido`); `pausada`, `suscripcionPausada`; `vencida`, la revisión `contenidoParaBorrar`;
`dadaDeBaja`, `suscripcionDadaDeBaja` con causa `baja` y, si faltan, `terminadaEn` (`pagadoHasta`) y `seBorraDesde` (`terminadaEn` más
`diasDeConservacion`). Una baja abre `contenidoParaBorrar` al llegar a `seBorraDesde`, una sola vez. Cualquier otro cambio se escribe con
su entrada y sin suceso. (3) **`borradoProximo`** es solo de un impago: `seBorraDesde` es el fin de la conservación
(`finDeLaConservacion`, el `conservadoHasta` de la pausa), sale `diasDeAvisoAntesDeBorrar` días antes y una vez por fecha (se mira la
bandeja de sucesos); si la corrida no anduvo a tiempo sale igual, tarde. Una baja no lo recibe: su texto habla de regularizar el pago.
(4) **La renovación por transferencia** corre en la transacción de la suscripción (`renovarConElCandado`, la misma de
`crearCobroDeRenovacion`, que ahora la envuelve). (5) **Los montos** (`aumentos.ts`, el único que cambia el monto de una suscripción
viva): una lista vale para la suscripción que ya empezó, no es cortesía, no pidió la baja y tiene otro precio de lista; se avisan la
vigente (aviso tarde) y la próxima. `primerAvisoEn` se escribe antes de mandar el primer correo, con el candado `lista:<id>`, con
`payload.update` y `overrideAccess` en una lista futura y con `db.updateOne` en una vigente; los hooks de editar y borrar una lista toman
ese candado y releen la fila antes de juzgar (arrastre (b) de la tarea 4). Se aplica la vigente cuando el aviso de esa suscripción tiene
`diasDeAvisoDeAumento` días: la mensual desde ese día, la anual en la ventana de su renovación (`diasDeAvisoDeRenovacion` días antes de
`pagadoHasta`). `{fecha}` es el día de vigencia o el día en que el aviso cumple el plazo, lo que llegue después (la anual, su primera
renovación desde ahí), y el correo suma la línea fija `Hoy pagás $X por período.`. (6) **Los cupones:** los períodos pagados son los
cobros de período aprobados con `periodoHasta`; pagados todos, el monto pasa a `montoSinCupon` y sale `finDelDescuento` (momento
`cupon:<id>`). Un aumento o un cambio de plan conserva lo que queda del cupón con el descuento en pesos copiado, nunca menos de un peso.
(7) **El cambio de plan** (`cambioPendiente`, M12) se aplica en la ventana de la renovación con el precio de la lista vigente y se borra;
en un débito automático un cambio de periodicidad no se aplica (el débito cobra con la suya): queda pedido y en el log. (8) **El proveedor**
se llama afuera de toda transacción y después se escribe releyendo con el candado; un débito vigente sin id espera a la corrida siguiente, y
uno pausado abre `montoDistinto` (sin repetir una abierta) y conserva el monto hasta que ande. (9) **Los resúmenes:** el día 1 de Argentina,
a cada suscripción viva que paga y tiene `pagadoHasta`, del mes anterior: versiones publicadas del sitio, productos con `updatedAt` en el
mes y la última publicación, en la línea fija del cuerpo. Los lunes, a `correoDeAvisosDeAxs`: revisiones abiertas y suscripciones con una
entrada del historial en los siete días anteriores; `{monto}` es lo aprobado en esa semana. (10) **El comando** `cobros:avanzar` acepta
`-- --ahora <ISO>` fuera de producción y sale con 1 si alguna suscripción falló.
**Para las que siguen:** la 19 (conciliar) no escribe el estado guardado por el paso del tiempo; la 21 anota ella misma el estado y
`suscripcionDadaDeBaja` con causa `arrepentimiento` (si lo deja a `avanzar`, saldría con causa `baja`); la 20 y la 22 muestran las
suscripciones con un aumento sin avisar (un aviso rechazado o sin destinatarios) y la 22 rechaza programar un cambio de periodicidad en un
débito automático o lo resuelve con un débito nuevo (sección 8.5).
**Por qué:** son las formas que el plan no fijaba y que las tareas 19 a 22 leen. **Si está mal:** (3) avisar también a la baja es una
condición; (5) una baja de precio sin aviso es una rama de `afectadaPor`; (6) recalcular un cupón de porcentaje sobre el precio nuevo
necesita guardar el porcentaje (una migración); (7) la periodicidad en un débito automático es un débito nuevo con `pedirDebito`.
[Propuesta, a confirmar por Fabricio: una baja de precio también espera su aviso; una suscripción sin nadie que reciba el aviso no recibe
el aumento; el cupón se conserva en pesos]

**Nota a D83 (2026-12-28, ronda 1 de la revisión de la tarea 18):** reemplaza lo que (2), (5), (7) y (10) decían de estos casos. (1) **Entrar en
la gracia con una transferencia que espera no avisa nada.** `calcularEstado` da `enGracia` por la regla de la gracia antes de mirar la
transferencia, así que una clienta que informó antes de `pagadoHasta` y espera a que Axs confirme recibía `cobroFallido` («Revisá tu
tarjeta»), contra D39. Ahora `suscripcionEnGracia` se anota solo si venía de `pendiente` o `activa` **y no hay una transferencia informada
esperando**; el estado guardado sigue moviéndose como dice la sección 7. Si Axs la rechaza, le llega `transferenciaRechazada` con el motivo.
(2) **Un cambio de periodicidad en un débito automático** abre una revisión `montoDistinto` para Axs (sin repetir una abierta) en lugar de
solo una línea del log, y el plan del mismo pedido se aplica igual en la ventana de la renovación; la periodicidad queda en
`cambioPendiente`. Se usa un tipo de revisión que ya existe para no sumar un valor al enumerado (sería otra migración). (3) **Cada parte de
la corrida, aislada:** un fallo al empezar `aplicarAumentos` o al entregar los sucesos se cuenta como fallida y no frena la secuencia de
impago, las renovaciones ni los resúmenes. (4) **Una anual con la renovación atrasada** (`pagadoHasta` ya pasado, con la ventana abierta)
no toma el precio nuevo antes de la fecha que dijo su aviso: se aplica solo si el período que se renueva empieza en el día de vigencia y en
`enviadoEn` más `diasDeAvisoDeAumento`, o después. [Decidido por el controlador]

## D84: `cobros:conciliar`: lo que la tarea 19 fija para las que siguen (2026-12-28)

**Qué:** (1) **Sin candado de toda la corrida** (G7): la sección 10 pedía uno, y G7 lo reemplaza por los de siempre. Todo lo que la corrida
escribe lo escribe con `conCandado` sobre la referencia de la suscripción (o del cobro único, o la clave del aviso) y releyendo; las
consultas a Mercado Pago van afuera (D49). Dos corridas a la vez, o una corrida y un aviso, no aplican nada dos veces (tests de las dos
cosas). (2) **Los avisos:** los `recibido` con más de dos minutos y los `fallido` con menos de cinco intentos, por `procesarAvisosPendientes`;
y además los que **pasaron los cinco**, que ningún aviso que llega vuelve a tomar: solo la conciliación los prueba, por `procesarAviso`.
Para que esas fallas no abran revisiones repetidas, `avisoQueFalla` se abre **una sola vez por aviso**, al quinto intento exacto (antes
«con cinco o más»): con la de antes resuelta, una falla más no abre otra. (3) **Lo cortado:** el débito `pedido` sin id de toda suscripción
automática con uno así, `pendiente` o `activa` (D80), con `completarDebitoCortado`, y el link sin id de un cobro único `pendiente`, con
`completarLinkCortado`. Las dos deciden con el candado y mandan la misma clave. Un 5xx, un corte, un 2xx que no sirve, un 408, un 409 o un
429 dejan la fila `pedido` con su intento para la corrida siguiente (y la corrida sale con 1); un 4xx que dice que no la cancela sin id
(nota a D74, rondas de D79). (4) **Los débitos:** cada fila con id que no está `cancelado`, del estado que sea la suscripción (una terminada
puede tener uno que sigue cobrando). Se lee el débito, cada cobro del débito con un intento y su último pago, y los pagos de la referencia,
sin transacción; después se aplica con `aplicarPagoDelProveedor` (fuente `conciliacion`). El estado del débito se aplica solo si cambió; uno
guardado `cancelando` solo cuando Mercado Pago ya lo dice cancelado. Si no, se le vuelve a pedir la cancelación con `cancelarDebitoAnterior`.
(5) **Los intentos de cancelar:** cada vez que la conciliación la pide y no entra, `intentosDeCancelar` del débito suma uno
(`anotarCancelacionQueNoEntro` en `debitos.ts`, con el candado, solo si sigue `cancelando`); al quinto exacto abre
`cancelacionQueNoEntra` (una vez) y la corrida la sigue pidiendo. Es una columna nueva de `suscripciones_debitos` (migración
`20261228_161500_intentos_de_cancelar`, cuyo `down()` se niega si algún débito lleva intentos, D52, con su negativa primera en la tanda).
Cuentan solo los pedidos de la conciliación: el primero, el del flujo que lo pasó a `cancelando`, no. (6) **Las detecciones**, con el candado
de la suscripción: un cobro de período aprobado de un débito que no es el vigente y que no extendió (`periodoHasta` vacío), y dos cobros
aprobados con el mismo `periodoDesde` (el segundo y los que siguen), abren `cobroDuplicado` **si ese cobro nunca tuvo** un `cobroDuplicado`
ni un `reembolsoPedido`: así una que Axs resolvió no vuelve cada hora. Un pago aprobado de la referencia de la suscripción que no es el
último intento de ningún cobro del débito leído ni el `idDelPago` de ningún cobro abre `pagoSinCobro` con la suscripción, **con el id del pago
de Mercado Pago en el detalle** (sin él Axs no sabe cuál es, y es lo que impide abrirla otra vez para el mismo pago); no se mira mientras la
suscripción tenga un débito cortado. El débito vigente con otro monto que la suscripción abre `montoDistinto` con la suscripción (la misma
que deja un aumento sobre un débito pausado; no se repite mientras esté abierta). (7) **El resumen** suma `fallidas` a los seis números de la
interfaz: el comando sale con 1 si alguna parte falló, como `cobros:avanzar`. `pagosNuevos` cuenta cobros creados o cambiados por lo leído
(un pago que ya está guardado igual no se aplica ni toma candado); `revisionesAbiertas`, las revisiones con un id mayor al último que había al
empezar. (8) **El comando** `cobros:conciliar` acepta `-- --ahora <ISO>` fuera de producción (DP8).
**Por qué:** son las formas que la sección 10 y el plan no fijaban, y la 20 y la 22 las muestran. **Si está mal:** (2) dejar de reprocesar
los que pasaron los cinco es un `find` menos; (5) contar también el primer pedido es sumar el intento en `cancelarDebitoAnterior`; (6) que un
`pagoSinCobro` no nombre el pago es sacar el id del detalle y volver a abrirla cada hora después de resuelta. [Propuesta, a confirmar por
Fabricio: el id del pago en el detalle de `pagoSinCobro`; reprocesar sin fin los avisos que pasaron los cinco intentos]

**Nota a D84 (2026-12-28, ronda 1 de la revisión de la tarea 19):** reemplaza lo que (1) decía del candado y suma tres cosas. (1) **Sí hay
candado de toda la corrida**, como pide la sección 10. La razón que daba (1) estaba mal: G7 fija cómo toma `conCandado` su candado de
transacción, no prohíbe uno de la corrida. `conciliar` toma `pg_try_advisory_lock` de sesión con dos claves (`hashtext('cobros')`,
`hashtext('cobros:conciliar')`, otro espacio que el de una sola clave de `conCandado`, así ninguna referencia choca), en una conexión propia
del pool, fuera de toda transacción (D49), y lo suelta en un `finally` (si no puede, cierra la conexión, y Postgres lo suelta con ella). Si
otra corrida lo tiene, esta no consulta ni escribe nada, devuelve el resumen en cero con `otraCorridaEnCurso: true` y el comando lo dice y
sale con 0 (no es una falla; si pasa seguido, una corrida tarda más que su intervalo). Los candados por suscripción siguen igual y siguen
cubriendo una corrida con un aviso. (2) **El paso 4 también mira los cobros únicos `rechazado`** con link: un intento rechazado deja el cobro
`rechazado` (`aplicarPago` toma el estado del pago; un test lo fija) y no cierra la preferencia, que acepta otro pago hasta `venceEl`
(`expiration_date_to`, D56). Se miran mientras `venceEl` no pasó hace más de `MARGEN_DE_UN_LINK_RECHAZADO_MS` (siete días): cubre un pago
que entró sobre la hora y cuyo aviso se perdió. (3) **Un 4xx al completar el débito cortado de una suscripción que ya empezó** (la `activa`
de una publicación, D80) deja la fila cancelada sin id y la suscripción sin débito vigente: la corrida abre `debitoCanceladoPorMercadoPago`
para Axs con la suscripción (con el candado, sin repetir una abierta), así la clienta no se pausa a los ocho días sin haber tenido nunca un
link. Una `pendiente` no la abre: quien la pidió está en el alta. (4) **Los avisos que pasaron los cinco intentos se reprocesan por
`updatedAt`** (el que se probó hace más tiempo primero), no por `recibidoEn`: cada falla lo mueve al final, y uno que falla siempre (el aviso
de prueba de Mercado Pago, con un `data.id` que no existe) no deja sin turno a los demás detrás del tope de 500. Además, (3) de D84 decía
«`pendiente` o `activa`»: se completan los de toda suscripción automática no terminada. [Decidido por el controlador]

## D85: La suscripción en el panel de la clienta y la franja: lo que la tarea 20 fija para las que siguen (2026-12-28)

**Qué:** (1) **La vista** es `/admin/suscripcion` (`RUTA_DE_SUSCRIPCION`), en el espacio de un cliente, con `cobros.ver` por `exigirVista`; en
el espacio Axs vuelve al inicio. El menú suma «Suscripción» (ícono `receipt`) después del equipo, con `cobros.ver`, solo en el espacio de un
cliente. Muestra el estado **calculado** (`calcularEstado` con el reloj y la transferencia que espera, como `servicioDisponible`), nunca el
guardado. (2) **La franja va en `admin.components.header`** de Payload, que la plantilla dibuja arriba del menú en toda vista, también en las
listas y fichas de Payload: así queda «arriba de todo el espacio del cliente». `franjaDe(estado, puedeVer, textos)` recibe además los
textos de la franja: es pura y el texto es un parámetro, así que alguien se los tiene que pasar (el plan la nombraba con dos argumentos).
(3) **El historial** es un renglón por cobro (un reintento escribe sobre el mismo cobro, D48) con su último estado en palabras: aprobado
`Pagado`; rechazado `No entró`; reembolsado y contracargo `Devuelto`; en disputa, un período del débito pendiente o una transferencia
informada `Esperando la confirmación`; un link o una transferencia que espera que la paguen `Para pagar` (una quinta palabra que la sección
11 no nombraba: «esperando la confirmación» de algo que nadie pagó confundía). Un cobro anulado, o pendiente con el plazo vencido sin
transferencia informada, no se muestra: nunca movió dinero. Los días adelantados, desde dos (D41). (4) **Las rutas** son
`POST /api/cobros/panel/pagar/ahora` (`{}` o `{ cobroId }`), `.../medio` (`{}`) y `.../seccion` (`{}`), con lo de las transferencias
(`atender.ts`, que pasa a `app/api/cobros/panel/` y acepta el prefijo del límite: `cobros:pagar:`) y responden `{ ok, urlDePago }`. Un error
del proveedor responde 503 con `Mercado Pago no respondió. Probá de nuevo en unos minutos.` (en las seis rutas). Comprar una sección es
`comprarSeccionAdicional` (tarea 15), no `crearCobroUnico`, que pide `cobros.administrar`. (5) **«Pagar ahora»** (`pagarAhora` en
`cobros/servicios/pagarDesdeElPanel.ts`): con `cobroId`, el link de un cobro único del cliente del espacio que alcanza con su acceso (otro
cliente y uno que no existe, el mismo 403); sin él, el débito vigente si su link sirve o el cortado completado con su clave
(`completarDebitoCortado`); si no queda ninguno (pausado o cancelado por Mercado Pago), uno nuevo con `pedirDebito` desde `pagadoHasta` o
ahora. Por transferencia se paga con «Ya transferí» (la ruta de la tarea 16), que la vista ofrece en cada transferencia sin informar. (6)
**«Cambiar el medio de pago»** (`cambiarMedioDePago(req, deps)`): `pedirDebito` con `vigenteAlAutorizar` e `inicio` en `pagadoHasta`, o
ahora si ya pasó (sección 8.5); pedirlo otra vez con un débito nuevo esperando la autorización devuelve su link en lugar de pedir otro. Se
niega sin primer pago, con la baja pedida, terminada o por otro medio. (7) **Volver del checkout** lee `external_reference` (o
`referencia`) de la dirección y, si es de este cliente y su pago no se confirmó (`estadoDelPago` en `esperandoPago`, o un débito nuevo que
espera la autorización), dice «Estamos esperando la confirmación de Mercado Pago». `status` y `collection_status` no se leen. (8) **Un
aumento sin avisar** (`aumentosSinAvisar` en `aumentos.ts`, que reusa sus lecturas): la lista vigente y la próxima que ya empezó a
avisarse, si le cambian el precio a la suscripción y su fila de `avisos-enviados` no tiene `enviadoEn` (no salió, se rechazó o no tenía a
quién). (9) **La tabla de permisos** muestra por tipo solo las columnas que alguna fila usa (`columnasDe`): un perfil de clienta no ve
«Administrar» ni «Confirmar transferencias» vacías y la tabla entra en 390 px. (10) **Lo que salió de la prueba en el navegador:** con
una transferencia avisada que Axs no confirmó no hay franja (la clienta ya pagó: D39, como la nota de D83 con `cobroFallido`); el
«próximo cobro» se muestra solo mientras `pagadoHasta` no pasó; con una transferencia que pagar, la pantalla muestra los
`datosDeTransferencia` de los parámetros; comprar una sección se ofrece solo a una suscripción que ya empezó; cada extra se nombra en
su renglón («Configuración del dominio», no «Extra»).
**Por qué:** son las formas que el plan no fijaba; (2) el texto de la franja es un parámetro y la función es pura; (3) la sección 11 pide
«un renglón por período con su último estado». **Si está mal:** (2) es el `header` de la configuración; (3) es `palabrasDe` en
`panel/datos/suscripcion.ts`; (6) que pedirlo otra vez pida otro débito es borrar la rama del que espera. [Propuesta, a confirmar por
Fabricio: la quinta palabra «Para pagar»; esconder los cobros anulados]

## D86: El actor de sistema y los errores del proveedor, uno por proceso (2026-12-28)

**Qué:** (1) **`ACTOR_DE_SISTEMA` es uno solo por proceso.** La primera copia de `permisos/actorDeSistema.ts` que carga lo crea congelado y
lo deja en `globalThis[Symbol.for("axs.actorDeSistema")]` como una propiedad que no se reescribe ni se borra (`writable` y
`configurable` en falso); las demás copias lo leen. Si esa clave tuviera otra cosa que un objeto congelado, el módulo no carga.
`esActorDeSistema` sigue comparando por referencia: una copia del objeto, uno con el mismo id y correo, lo que llega en un JSON o una
persona guardada con el id 0 siguen sin ser el actor (una clave de `Symbol` no viaja en un JSON ni en una petición). (2) **`ErrorDelProveedor`
se reconoce por una marca y no por el prototipo** (`static [Symbol.hasInstance]` con la clave `Symbol.for("axs.cobros.errorDelProveedor")`
puesta en cada instancia): el proveedor es uno por proceso (`proveedor.ts`) y lo arma la primera copia que lo pide, así que sus errores son
de la clase de esa copia. Una subclase (`ProveedorNoRespondio`) sigue juzgándose por el prototipo, así un error del proveedor cualquiera no
pasa por «no respondió». Un error con el mismo nombre o un objeto con los mismos campos no es un error del proveedor.
**Por qué:** en un servidor de Next las rutas de la API y las páginas del panel cargan cada módulo por separado. Los hooks de las
colecciones los registra la configuración desde la copia que arrancó Payload (el panel, por lo general), y `conCandado` y
`peticionDelSistema` ponen el actor de la copia de la ruta: `soloElSistemaCambia` y las demás reglas lo veían distinto y negaban toda
escritura del sistema que venía de una ruta. En el CMS de verificación de la tarea 20, «Ya transferí» y comprar una sección respondían
500 (`PermisoDenegado`); con el cambio, 200. Lo mismo le pasaba a `esUnaNegativa` y a `procesarAviso` con un error del proveedor que lanzaba
el proveedor de otra copia: una negativa de Mercado Pago quedaba como un corte. Los tests no lo veían porque corren en un solo grafo de
módulos; ahora uno carga dos copias con `vi.resetModules()`. **Lo que queda comparado por identidad entre copias y no se cambió:**
`instanceof PermisoDenegado` y `instanceof ReglaIncumplida` en `app/api/cobros/panel/atender.ts`, que con un error que lanza un hook (de la
copia de la configuración) responde 500 en lugar de 403 o 400; no da ni quita permisos, solo cambia el código de la respuesta. Las clases
que se lanzan y se miran dentro de la misma llamada de servicio (`SinListaVigente`, `DebitoPidiendose`, `AvisoQueTodaviaNoSeAplica`,
`ErrorDeCotizacion`) no cruzan copias. [Decidido por el controlador]

**Nota a D85 (2026-12-28, ronda 1 de la revisión de la tarea 20):** reemplaza lo que (3), (5), (6), (7) y (9) decían de estos casos. (1) **Una
renovación por transferencia sigue a la vista y se paga** mientras el servidor acepta que se la informe: `seAceptaLaTransferencia` (en
`transferencias.ts`, la usan `informarTransferencia` y la pantalla) es un cobro por transferencia `pendiente`, sin mirar `venceEl`. La
renovación vence en `pagadoHasta`, así que en la gracia, pausada o vencida el renglón, «Ya transferí» y los datos para transferir antes
desaparecían justo cuando había que pagarla. El plazo vencido esconde solo un link. (2) **Volver del checkout mira lo que se pagó en ese
checkout**, nunca `pagadoHasta`: un cobro único, su propio estado; la suscripción, el débito nuevo de un cambio de medio que espera la
autorización y el último cobro de período (espera mientras no está aprobado o en disputa; sin ningún cobro, mientras no hubo un primer
pago). Así la clienta en la gracia que paga desde el panel ve «Estamos esperando la confirmación de Mercado Pago» hasta que entra el aviso.
(3) **Qué débito pedir se decide bajo el candado de la suscripción:** «Pagar ahora» usa `completarOReservarDebito` (el `completarOReservar`
de la tarea 14 con la reserva y el `inicio`) y «Cambiar el medio», `pedirDebitoParaCambiarElMedio`, que busca el débito que espera la
autorización, completa uno cortado con su clave y reserva el intento nuevo no vigente en el mismo `conCandado`. Dos pedidos a la vez piden
un solo débito. (4) **Las seis rutas del panel de cobros piden `Content-Type: application/json`** (415 si no, antes de mirar la sesión): un
formulario de otra página del mismo sitio no lo manda sin pasar por CORS. (5) **Comprar una sección** se niega en el servidor si la
suscripción viva no empezó (`Una sección adicional se compra cuando el sitio ya tiene servicio.`), y pedirla otra vez mientras la anterior
sigue pendiente y dentro de su plazo devuelve esa. (6) **Corrige (9):** la tabla de permisos de un perfil de clienta no entra entera en
390 px: con siete columnas se desliza de costado dentro de su región (que se alcanza con el teclado y tiene nombre); lo que cambió es que
ya no lleva las dos columnas de plataforma vacías. [Decidido por el controlador]

**Nota a D86 (2026-12-28, lo que dejó la verificación independiente de la tarea 20):** (1) **Los buckets del limitador viven una vez por
proceso**, en `globalThis[Symbol.for("axs.rateLimit")]` (propiedad no escribible ni configurable, `rateLimit.ts`): con un Map por copia del
módulo, un tope (los 200 cupones fallidos por hora de la ruta de cotizar, el límite de cada ruta con prefijo `cobros:` o `contenido:`) se
repartía entre las copias y valía el doble. La API pública no cambió. Si esa clave tiene algo que no es un Map, el módulo no carga. No hay
helper de reinicio: los tests usan claves propias, como ya hacían. (2) **`actorDelProceso` lee solo la propiedad propia** de `globalThis`,
no la cadena de prototipos, y la acepta únicamente si es un objeto congelado con descriptor no escribible y no configurable. Si no hay
propia, la crea aunque un prototipo traiga algo con esa clave. **Si hay una propia que no cumple, falla cerrado** (el módulo no carga) en
lugar de pisarla: quien la puso pudo guardar su referencia. La función se exporta con el registro como parámetro (por omisión
`globalThis`) para probar cada caso sin tocar el del proceso. [Decidido por el implementador]

## D87: La baja, el arrepentimiento y la descarga: lo que la tarea 21 fija para las que siguen (2026-12-28)

**Qué:** (1) **Las rutas** son `POST /api/cobros/panel/baja` (`{ nombreDelSitio, motivo? }`, el motivo de hasta 300 caracteres),
`.../baja/deshacer` (`{}`) y `.../arrepentimiento` (`{}`), con lo de `atender.ts` (prefijo `cobros:baja:`, 30 por minuto, JSON obligatorio,
401, 403, 400 con el mensaje del servicio y 503 si Mercado Pago no responde), y `GET /api/cobros/panel/descarga` (prefijo
`cobros:descarga:`, 30 por minuto, el JSON como archivo adjunto, sin caché): es un `GET` porque no cambia nada y anda como un enlace sin
JavaScript. (2) **El nombre que se escribe para dar de baja** es el `{sitio}` de los correos (`nombreDelSitio` en `avisar.ts`: el dominio
del cliente o, sin él, su nombre), comparado tal cual después de recortar los espacios; la vista lo muestra arriba del campo. (3) **La baja**
escribe en el mismo pedido `bajaPedidaEn`, el motivo y `terminadaEn = pagadoHasta` (D40), pasa cada débito no cancelado a `cancelando`
con `pasarDebitosACancelando` y pide su cancelación después de confirmar (D47, D49); antes completa el débito cortado (`completarDebitoCortado`
no hace nada sobre una terminada). Anota `bajaPedida` con esa fecha. Si `terminadaEn` ya llegó al pedirla (sin período pagado: una
cortesía, una pendiente; o en la gracia), la baja escribe también `dadaDeBaja`, `seBorraDesde` y `suscripcionDadaDeBaja` con la causa
`baja`; si no, lo hace `cobros:avanzar` al llegar. Anula los cobros de período por transferencia pendientes que nadie informó (con la baja
no hay período siguiente). Pedirla otra vez no cambia nada. (4) **Deshacerla** borra `bajaPedidaEn`, `motivoDeBaja` y `terminadaEn` mientras
no pasó `terminadaEn`, y en una suscripción por débito automático pide `pedirDebito` con `inicio` en `pagadoHasta`, que hay que autorizar en
Mercado Pago (la ruta devuelve su link). Si ese pedido falla, la baja ya quedó deshecha y el error sube: un corte lo completa la conciliación
con la misma clave; una negativa abre `debitoCanceladoPorMercadoPago` (D84). (5) **El arrepentimiento** cuenta desde el primer pago, que es
el `aprobadoEn` más viejo de un cobro de período de la suscripción, hasta el fin del día de Argentina `diasDeArrepentimiento` días después.
Escribe `dadaDeBaja`, `terminadaEn = ahora` y `seBorraDesde = ahora + diasDeConservacion` (no toca `bajaPedidaEn`), cancela los débitos como la
baja y abre un `reembolsoPedido` por cada cobro de período aprobado, con el cobro y el monto en el detalle. Vale también con la baja pedida.
Sin ningún período pagado se rechaza (`Todavía no hay un pago del que arrepentirse: para irte, usá «Dar de baja el sitio».`). **El diseño del
plan a medida no entra:** es un cobro único sin suscripción (D80) y no hay un dato que diga si Axs empezó el trabajo (D14); si corresponde, lo
devuelve Axs a mano. (6) **`arrepentirse(payload, suscripcionId, deps, origen, quien?)`** no mira permisos: el panel llama
`arrepentirseDesdeElPanel` (con `cobros.darDeBaja`) y la tarea 21b la llama con `"sinSesion"` después de validar el enlace de un solo uso.
El quinto parámetro, opcional, es lo que queda en el historial (sin él, el origen). (7) **La clave del correo `arrepentimientoRecibido`** es
`suscripcion:<id>` con `arrepentimiento`, sin fecha: una suscripción se arrepiente una sola vez, y la de antes caía en `updatedAt` sin
`terminadaEn`. (8) **La descarga** es `{ cliente: { nombre, sitio }, sitio: { publicado, borrador }, fotos, videos, productos }`: el sitio y
cada producto tal como se guardaron (con todos sus campos, también los de decants), sin `clienta`, `generacion` ni `deEjemplo`; cada foto y
video con su id, su `url` y el nombre del archivo; las fotos de un producto como `{ id, url }`, y una que no es del cliente sin `url`. Lee
solo filas de ese cliente; nada de cobros, suscripciones ni personas. (9) **Mensajes nuevos:** `Elegí un cliente para ver su suscripción.`,
`Este cliente no tiene una suscripción para dar de baja.`, `Esta suscripción ya terminó.`, `El motivo de la baja va en hasta 300
caracteres.`, `No hay una baja para deshacer.`, `La baja ya no se puede deshacer: el servicio terminó.`, `Ese cliente no es tuyo.` y
`Elegí un cliente para descargar su contenido.`.
**Por qué:** son las formas que el plan no fijaba y que la 21b, la 22 y la 22b leen. **Si está mal:** (2) es `nombreParaLaBaja` en
`baja.ts`; (3) no anular las renovaciones es sacar `anularTransferenciasSinInformar` de la baja; (5) contar desde `inicioDelServicio`, o
devolver también el diseño, es una línea de `plazoDelArrepentimiento`. [Propuesta, a confirmar por Fabricio: el nombre a escribir; anular las
renovaciones al pedir la baja; el diseño fuera del arrepentimiento]

**Nota a D87 (2026-12-28, ronda 1 de la revisión de la tarea 21):** reemplaza lo que (5) decía del diseño y suma dos cosas. (1) **El
arrepentimiento cubre también el diseño a medida mientras Axs no empezó el trabajo**, como dicen la sección 14 y D14. `suscripciones` suma
`disenoEmpezadoEn` (instante opcional; migración `20261228_181500_diseno_empezado`, cuyo `down()` se niega si alguna suscripción lo tiene,
D52, con su negativa primera en la tanda). Lo lee quien tiene `cobros.ver`; nadie lo escribe por la API: lo marca
`marcarElDisenoEmpezado(req, suscripcionId, deps)` en `baja.ts`, con `cobros.administrar` (nunca el cliente ni la ruta sin sesión), solo en
una suscripción a medida y sin cambiar una fecha ya escrita (el botón lo suma la tarea 22). `plazoDelArrepentimiento(req, s, dias, ahora)`
mira dos tramos, cada uno desde su primer pago (el `aprobadoEn` más viejo) hasta el fin del día de Argentina `diasDeArrepentimiento` días
después: el período (los cobros de período de la suscripción) y el diseño (los cobros únicos `diseno` y `mitadDelDiseno` del cliente, D80),
este solo con `disenoEmpezadoEn` vacío. Vale si alguno sigue abierto, y se abre un `reembolsoPedido` por cada cobro aprobado de los tramos
abiertos (`abrirRevision` no repite el de un cobro). En la fase del diseño, sin ningún período pagado, el tramo del diseño es el único: el
panel ofrece el arrepentimiento con lo pagado del diseño, y la 21b llama la misma `arrepentirse`. Con solo el diseño y el trabajo empezado
se rechaza con `Axs ya empezó el trabajo del diseño: el arrepentimiento no lo cubre.`; marcar el diseño en una que no es a medida, con
`Solo una suscripción a medida tiene un diseño.`. (2) **Ningún débito vivo después del fin.** `pedirDebito` (y todo lo que pide un débito)
se niega bajo el candado de la suscripción con la baja pedida (`Con la baja pedida no se pide un débito: deshacé la baja primero.`), así una
baja que se confirma mientras otra pestaña la deshace no deja un débito vigente. Y `cobros:avanzar`, dueño de las transiciones, pasa a
`cancelando` todo débito con id que todavía cobra en una suscripción dada de baja (`pasarACancelandoLosQueCobran` en `debitos.ts`) y pide su
cancelación después de confirmar, con una línea en el log. (3) **Las cancelaciones después de confirmar la baja o el arrepentimiento**
atrapan un error de la base, como `aplicarPagoDelProveedor`: la baja ya entró, la ruta responde 200 y la conciliación repite lo que quedó
`cancelando`. [Decidido por el controlador]

**Nota a D87 (2026-12-28, re-revisión de la tarea 21):** (1) **El tramo del diseño cuenta solo los cobros del diseño aprobados desde que se
creó la suscripción** (`aprobadoEn >= createdAt`): el de una suscripción anterior del mismo cliente, devuelto o no, ya no le fija el plazo a
la nueva. (2) **Con el sitio publicado por primera vez (`inicioDelServicio` escrito) el diseño no se devuelve**, aunque nadie haya marcado
`disenoEmpezadoEn`: publicado, el trabajo está hecho. Queda así hasta que la tarea 22 sume el botón «diseño empezado». (3) Pedir un débito
sobre una suscripción que ya terminó (su estado guardado es terminado o llegó su `terminadaEn`) responde `Esta suscripción ya terminó.` antes
que `Con la baja pedida no se pide un débito: deshacé la baja primero.`: una arrepentida después de pedir la baja no se puede deshacer.
[Decidido por el controlador]

## D88: El arrepentimiento sin sesión: lo que la tarea 21b fija para las que siguen (2026-12-28)

**Qué:** (1) **Las rutas.** `POST /api/cobros/arrepentimiento` (`{ correo, sitio }`, por JSON o por un formulario común) y su `OPTIONS`;
`GET` y `POST /api/cobros/arrepentimiento/<token>`. El pedido responde siempre `Recibimos tu pedido. Te mandamos un correo con el código del
trámite.` y hace el trabajo (buscar la suscripción, guardar el pedido, mandar el correo) con `after()`, cuando la respuesta ya salió: ni el
cuerpo, ni las cabeceras, ni la demora dicen si un correo o un sitio existen. Otro tipo de cuerpo, 415; un JSON que no valida, 400 sin
detalle; un formulario que no valida, la página con un mensaje por campo (`Escribí el correo con el que pagaste.`, `Escribí el nombre o la
dirección de tu sitio.`). El límite del pedido es el de DP11 (5 por hora, prefijo `cobros:arrepentimiento:`); el del enlace, 20 por minuto
con el prefijo `cobros:arrepentimiento:enlace:`, y cuentan el `GET` y el `POST`. (2) **El enlace.** El `GET` no cambia nada: muestra la
página con el botón (los programas de correo abren los enlaces). El `POST` confirma. Usado, vencido o inventado: 404 con `Este enlace ya no
sirve. Pedí el arrepentimiento de nuevo.`, igual para los tres. Si el servicio lo rechaza (la suscripción terminó o pasó el plazo entre el
pedido y la confirmación), 409 con su mensaje, y el enlace queda gastado. Si Mercado Pago no contesta, 503 y el enlace sigue sirviendo. Las
páginas no tienen scripts, no guardan caché, no mandan la dirección (`Referrer-Policy: no-referrer`) y su política de contenido solo deja
mandar un formulario al CMS. (3) **Qué coincide.** El correo, recortado y en minúsculas, igual al `correoDelPagador` de una suscripción no
terminada; el sitio, el nombre del cliente o su slug (sin mayúsculas ni espacios de más) o su dominio (sin esquema, camino, puerto ni
`www.`). La dirección de un sitio genérico en su subdominio no coincide todavía: el dominio base lo fija el proyecto 8. (4) **Dentro del
plazo** se manda `arrepentimientoPedido` con `{codigo}`, `{enlace}` (el de un solo uso), `{fecha}` (cuándo vence) y `{monto}` (lo que se
devolvería). **Fuera de él** (vencido, sin un pago, con el diseño empezado) se manda un correo nuevo, `arrepentimientoFueraDePlazo`, con el
código y el motivo del servicio en una línea fija después del cuerpo (como el motivo de un rechazo, D81); la norma pide entregar el código
del trámite también entonces y la prueba de la tarea pide que el correo explique que el plazo terminó. Una suscripción terminada no
coincide: no se manda nada. Los dos correos van solo al `correoDelPagador`, salen con `avisar` (clave `pedidoDeArrepentimiento:<id>`,
`pedido`) y nunca por un suceso (D82). (5) **A lo sumo tres correos por suscripción en 24 horas** (`PEDIDOS_POR_DIA_DE_UNA_SUSCRIPCION`),
contados en la base por `pedidoEn`, que escribe el sistema con el reloj de los cobros: quien conoce el correo y el sitio de otra persona no le
llena la casilla desde muchas direcciones. Los de más quedan anotados, sin correo. (6) **`pedidos-de-arrepentimiento`** guarda `pedidoEn`,
el correo y el sitio tal como llegaron, la suscripción si coincidió, el código del trámite (8 caracteres al azar, sin I, O, 0 ni 1; en claro,
porque no da de baja nada y es lo que la persona le dice a Axs), la **huella** del token (SHA-256 de 32 bytes al azar en base64url; el token
solo viaja en el correo), `venceEn` y `usadoEn`. La lee solo `cobros.administrar`, la escribe solo el sistema, no se borra y, guardada, solo
cambia `usadoEn`, una vez. (7) **Los textos de la página** son parámetros (`cobros.paginaDelArrepentimiento`: `explicacion`, `boton`,
`hecho`, de 3 a 300 caracteres), como el correo nuevo; los mensajes fijos (el del pedido, el del enlace que no sirve, el título y el enlace
de vuelta a `URL_DEL_SITIO_DE_AXS`) están en `cobros/textos.ts`. (8) **La migración** `20261228_201500_pedidos_de_arrepentimiento` crea la
tabla y las cinco columnas de texto de `parametros`; su `down()` se niega si hay un pedido o si uno de esos textos ya no es el inicial (D52),
y su negativa va primera en la tanda. (9) `cms-client` exporta `pedirArrepentimiento` (`credentials: "omit"`), `PedidoDeArrepentimientoSchema`
y `RespuestaDeArrepentimientoSchema`; `RUTA_DEL_ARREPENTIMIENTO` ya salía por `@axs/cms-client/claves`. **Por qué:** son las formas que el
plan no fijaba. **Si está mal:** (4) el correo fuera de plazo es un tipo de la lista y una migración que lo saque; (5) es una constante del
servicio; (6) guardar también el código como huella cambia `guardarPedido` y la búsqueda del panel. [Propuesta, a confirmar por Fabricio: el
correo fuera de plazo y su texto; el tope de tres correos por día; el código del trámite en claro; que la confirmación por correo cumpla la
Resolución 424/2020 se confirma con un abogado antes de publicar (D55)]

**Nota a D88 (2026-12-28, ronda 1 de la revisión de la tarea 21b):** (1) **Sin `PROXIES_DE_CONFIANZA` el botón no se bloquea para todos.**
Con la clave única de D54, el límite por dirección dejaba a cualquiera poner el botón y el enlace en 429 para todo el mundo. Entonces el
pedido se cuenta por su par (el SHA-256 del correo en minúsculas y del sitio como se compara, `cobros:arrepentimiento:par:`, 5 por hora,
después de validar) con 300 por hora para todos como respaldo (`cobros:arrepentimiento:todos`), y el enlace por la huella de su token (10
por minuto, `cobros:arrepentimiento:enlace:token:`) con 600 por minuto para todos (`cobros:arrepentimiento:enlace:todos`). Con una dirección
de verdad siguen los de (1). Al arrancar en producción sin la variable, el `onInit` deja una advertencia sin datos de nadie
(`advertirSiNoHayProxiesDeConfianza`). (2) **El tope de tres correos se cuenta y se guarda bajo el candado de la suscripción**
(`arrepentimientoSinSesion:<id>`); el correo sale después de soltarlo. (3) **`correoDelPagador` se guarda recortado y en minúsculas** por un
hook del campo, que corre por cualquier camino de la colección (el alta de la tarea 14, el panel de Axs, el proyecto 6), y el pedido lo
compara recortado y en minúsculas de los dos lados. (4) `arrepentimientoFueraDePlazo` está ahora en la sección 18 del diseño. (5) **Riesgo
aceptado, para el abogado:** quien conoce el correo y el sitio de una clienta puede gastarle los tres correos del día; ella recibe esos
enlaces (le sirven igual) y le queda el arrepentimiento con sesión desde el panel. [Decidido por el controlador]

## D89: El panel de Axs para los cobros: lo que la tarea 22 fija para las que siguen (2026-12-28)

**Qué:** (1) **Las vistas** son `/admin/cobros` («Cobros»), `/admin/cobros/revisar` («Para revisar») y `/admin/cobros/<id>` (la ficha), las
tres con `cobros.administrar` por `exigirVista` y solo en el espacio Axs (en el de un cliente, «no encontrada»). En la configuración «Para
revisar» va antes que la ficha, porque `/cobros/:id` también la cubriría. Muestran el estado **calculado** (`calcularEstado` con la
transferencia que espera, como `servicioDisponible`), nunca el guardado. La lista no es una tabla: cada suscripción es una fila que apila sus
datos en pantallas chicas, así nada se desliza de costado a 390 px. El menú suma «Cobros», «Para revisar» (con el número de revisiones
abiertas, solo si hay alguna) y «Avisos de pago» (la colección, solo lectura), los tres con `cobros.administrar` (L6). (2) **Las rutas** son
`POST /api/cobros/panel/axs/{suscripcion,cortesia,cobro,plan,plan/cancelar,factura,reembolso,revision,diseno-empezado}`, con lo de
`atender.ts` y el prefijo `cobros:axs:`; confirmar y rechazar una transferencia siguen siendo las de la tarea 16. Solo `cobro` acepta un
monto: el acordado de un extra «desde», en pesos enteros, de 1 a 100.000.000, que el servicio exige no menor que el de la lista (D80). El
diseño por transferencia es siempre en sus dos mitades. (3) **Crear la suscripción** pasa por el alta de la tarea 14 en el genérico y por
`iniciarSuscripcionAMedida` (nueva, en `iniciarSuscripcion.ts`) en el a medida: queda `pendiente`, con el monto de la lista y el cupón, el
correo de quien paga y la dirección de vuelta, y sin pedir nada al proveedor; el débito o el primer cobro los pide `alPublicar`. **La
dirección de vuelta no llega del pedido:** es la suscripción del cliente en el panel si está permitida, o si no la primera de
`URLS_DE_RETORNO_PERMITIDAS` (que según D60 es la del panel): un CMS sin https, como el de desarrollo, no tiene otra. (4) **Pasar a
cortesía** a un cliente sin suscripción viva le da una (`darCortesia`); a una que cobra la convierte en el lugar, como la baja: completa el
débito cortado, pasa cada débito a `cancelando` y pide su cancelación después de confirmar (`cerrarConLosDebitos`, ahora exportada), anula
los cobros por transferencia sin informar, y deja `medio: cortesia`, el motivo, monto cero, sin cupón ni cambio pedido y `activa`, con su
entrada en el historial y sin suceso. Se niega con una cortesía que ya lo es, con la baja pedida, terminada o con una transferencia informada
que espera (`Hay una transferencia informada sin confirmar: confirmala o rechazala antes.`). (5) **El cambio de plan** (`programarCambioDePlan`)
escribe solo `cambioPendiente` con `pedidoEn` y `pedidoPor`, y su entrada en el historial: nada cambia en el momento. **Con débito
automático un cambio de periodicidad se rechaza** (`Con débito automático la periodicidad no se cambia: el débito cobra con la suya y hace
falta pedir uno nuevo.`, sección 8.5, D83); también en una cortesía, terminada o con la baja pedida. `cancelarCambioDePlan` lo borra. (6)
**Resolver una revisión** (`resolverRevision`) escribe `resueltaEn`, `resueltaPor` (quien opera) y la nota, de 1 a 300 caracteres, bajo el
candado de lo que revisa; una ya resuelta se rechaza. **Una `montoDistinto` de una suscripción con una periodicidad pedida que el débito no
toma cancela esa periodicidad en la misma transacción** (si no, `cobros:avanzar` abriría otra cada día); la vista lo avisa y muestra siempre el
detalle. Pedir un débito nuevo con la otra periodicidad queda fuera: es un flujo de la sección 8.5 que nadie construyó. (7) **Un reembolso pedido
se marca hecho** con `marcarReembolso` y `cobros.confirmarTransferencias` (nunca el sistema): cierra la revisión con la nota, no llama al
proveedor ni cambia el cobro (lo cambia el aviso del reembolso). `resolverRevision` no lo resuelve, y la colección pide ese permiso también por
la API para cerrar un `reembolsoPedido`. (8) **La factura** (`anotarFactura`) escribe `factura` como sistema bajo el candado del cobro, de 1 a
300 caracteres, sin tocar el estado ni el historial; anotarla otra vez la reemplaza. (9) **«Sin suscripción»** (D57) lo calcula
`clientesSinSuscripcion` (sin las clientas anonimizadas) y lo ve solo quien tiene `cobros.ver`: para los demás, `ClientaDeLaLista.sinSuscripcion`
es falso y no se lee `suscripciones`. El inicio de Axs suma la tarjeta de la sección 12 con `cobros.administrar`. (10) **«Borrar el contenido»**
se ofrece con `clientas.borrar` en una vencida o en una dada de baja con `seBorraDesde` guardado y pasado; el botón llama
`/api/cobros/panel/axs/borrar-contenido`, que crea la tarea 22b.
**Por qué:** son las formas que el plan no fijaba y que la 22b y el proyecto 6 leen. **Si está mal:** (3) que la vuelta llegue del pedido es un
campo más del esquema; (4) que pasar a cortesía exija una suscripción sin cobros es una condición de `pasarACortesia`; (5) pedir un débito
nuevo con la periodicidad nueva es `pedirDebito` después de cambiarla; (7) que alcance `cobros.administrar` es una línea del hook. [Propuesta, a
confirmar por Fabricio: la conversión en el lugar a cortesía; rechazar la periodicidad en un débito automático en lugar de pedir otro; el
permiso del reembolso también por la API]

**Nota a D89 (2026-12-28, lo que mostró la prueba en el navegador de la tarea 22):** (1) **El link que devuelve una acción queda hasta que
Axs lo cierra** («Listo»): volver a leer la pantalla en el acto sacaba de «Clientes sin suscripción» la fila del cliente recién dado de alta, y el
link se perdía. (2) **La ficha muestra el link que espera:** el del débito pendiente de autorizar (el vigente de una pendiente o el nuevo de un
cambio de medio) arriba, y el de cada cobro por Mercado Pago pendiente y no vencido en su renglón, para mandárselo al cliente después. (3) Las
cuentas de los estados usan clases propias (`axs-cuentas`, `axs-cuenta`): `axs-filtros` ya era de la biblioteca de fotos. (4) Un correo o una
referencia largos parten dentro de su dato en lo contratado. [Decidido por el implementador]

**Nota a D89 (2026-12-28, ronda 1 de la revisión de la tarea 22):** reemplaza lo que (4) y (6) decían de estos casos. (1) **Una revisión
`montoDistinto` de una periodicidad pedida que el débito automático no toma tiene una sola puerta:** «Para revisar». La colección rechaza
resolverla por la API (`Esta revisión se resuelve desde «Para revisar»: ahí se cancela la periodicidad pedida, que si no vuelve a abrirla
cada día.`, 400); `resolverRevision` la resuelve y cancela el pedido en la misma transacción. Una `montoDistinto` sin periodicidad pedida
se sigue resolviendo por la API. `tienePeriodicidadQueNoSeAplica` pasó a `cobros/dominio/estados.ts`. (2) **Pasar a cortesía anula el
diseño y los extras pendientes del cliente** (los que no tienen suscripción, D80 (5)), en la misma transacción y con el candado de cada uno,
tanto al convertir una suscripción como al darle la primera; la cortesía cubre el diseño. Uno por transferencia informada que espera se
niega con el mismo mensaje que el período. Dar la primera cortesía corre ahora bajo el candado `alta:<clienta>`: dos a la vez dan `Este
cliente ya tiene una suscripción.` y no un error de la base. La ficha de una cortesía no ofrece «Cobrar el diseño o un extra». (3) **Un pago
que entra por el link de un cobro único anulado no se aplica:** el cobro queda como está (nada se aprueba, ningún extra suma un lugar ni
abre `extraPagado`) y se abre `reembolsoPedido` con el cobro y el id del pago en el detalle, una sola vez. (4) **El diseño por Mercado Pago es
uno por cliente:** bajo el candado `diseno:<clienta>`, uno pendiente y dentro de su plazo se devuelve en lugar de crear otro (un reintento o
una segunda pestaña no dejan dos links). Las mitades por transferencia no tienen esa guarda todavía. [Decidido por el controlador]

## D90: Borrar el contenido: lo que la tarea 22b fija para las que siguen (2026-12-28)

**Qué:** (1) **El servicio y la ruta.** `borrarContenido(req, suscripcionId, deps)` en `cobros/servicios/borrarContenido.ts` devuelve
`{ archivosBorrados, personasBorradas }`; la ficha de Axs lo llama por `POST /api/cobros/panel/axs/borrar-contenido` (`{ suscripcionId,
nombreDelCliente }`, con lo de `atender.ts` y el prefijo `cobros:axs:`) a través de `borrarContenidoDesdeElPanel`, que pide el **nombre del
cliente escrito tal como aparece**, recortado, como la baja con el del sitio (`Para borrar el contenido, escribí el nombre del cliente tal como
aparece.`). El botón de la ficha suma ese campo. (2) **Quién:** una persona con `clientas.borrar`; el actor de sistema se rechaza aunque tenga
todo (`El contenido de un cliente lo borra una persona de Axs.`, D10). (3) **Cuándo:** por el estado **calculado**, con la regla
`sePuedeBorrarElContenido` (en `cobros/dominio/estados.ts`), que usa también la ficha para ofrecer el botón: `vencida`, o `dadaDeBaja` con
`seBorraDesde` guardado y pasado. Se niega además si el cliente tiene **otra suscripción viva** (`Este cliente tiene otra suscripción viva: su
contenido no se borra.`), si ya se borró (`El contenido de este cliente ya se borró.`) o si una foto o un video suyo está en el sitio o en un
producto de **otro** cliente (`Una foto o un video de este cliente está en el sitio o en un producto de otro cliente: reemplazalo ahí antes de
borrar.`): borrarlo le cambiaría el contenido a ese otro cliente (la clave foránea lo dejaría vacío sin aviso). (4) **Qué borra**, en la
transacción del candado de la suscripción: el sitio con sus versiones, los productos, las fotos y los videos, en ese orden, con
`db.deleteVersions` y `db.deleteMany`, sin hooks (M13: el borrado de Payload saca el archivo del disco antes de borrar la fila); las personas del
tipo cliente cuya única clienta es esa, con sus preferencias (como `deleteUserPreferences` de Payload), y a las demás les quita ese cliente con
`db.updateOne`, sin tocar sus perfiles. **Una persona de Axs nunca se borra**, aunque ese fuera su único cliente asignado: pierde el cliente,
como cuando se borra un cliente desde `clientas`. Los débitos que todavía cobran pasan a `cancelando` (`pasarACancelandoLosQueCobran`) y su
cancelación se pide después de confirmar, por `cerrarConLosDebitos` (D47, D49): una suscripción `vencida` por débito automático podía seguir
cobrando. La clienta queda anonimizada (`dominio` en nulo) y la suscripción `borrada`, con la `terminadaEn` de la baja o, si no había, la de
ese momento, y su entrada en el historial. No toca `cobros`, `avisos-de-pago`, `revisiones-de-cobros` ni `sucesos-pendientes` (D42): la revisión
`contenidoParaBorrar` que abrió `cobros:avanzar` queda abierta para que Axs la resuelva. (5) **Los archivos del disco, después de confirmar.**
Uno que ya no está no es un error. Uno que no se puede borrar deja una línea en el log, sin nombres, y una revisión `contenidoParaBorrar` nueva
con el lugar de cada archivo, abierta directo y no con `abrirRevision` (que la juntaría con la de `cobros:avanzar`); no deshace nada.
(6) **El registro de cambios de acceso.** La acción `contenidoBorrado` (G8) lleva al autor y su correo, y el cliente en `despues` (`{ clienta
}`), nada del contenido. **Sin una columna `clienta`:** el id alcanza (la fila del cliente queda), y una columna nueva en `cambios_de_acceso`
la perdería la reversión de `_perfiles_y_alcance` de `migracion-de-perfiles.test.ts`, que vuelve a crear la tabla. Además, cada persona que se
borró deja las entradas de borrar una persona (`perfilesDePersona` y `alcanceDePersona` con su correo) y cada una a la que se le quitó el
cliente, la `alcanceDePersona` de borrar un cliente, todas a nombre de quien borró (`anotarContenidoBorrado` en `registroDeCambios.ts`): el
borrado corre como el sistema y quién lo pidió se lee antes. El inicio de Axs lo cuenta como «<autor> borró el contenido de un cliente».
(7) **La migración** `20261228_221500_registro_contenido_borrado` suma solo el valor; su `down()` se niega si alguna entrada lo usa
(`No se puede revertir el registro del contenido borrado: la tabla «cambios_de_acceso» tiene datos. Revertir borraría cobros o registros.`) y
su negativa va primera en la tanda. `migracion-del-panel.test.ts` la baja antes de `_panel_personas` y la sube después. (8) **Lo que queda con
datos de la persona que pagó:** `suscripciones.correoDelPagador`, los `pedidos-de-arrepentimiento` y los `avisos-enviados` son el registro de
lo contratado y de lo que se le avisó, como el libro de cobros, y no se tocan. (9) **El arrastre de los archivos públicos** (los de un cliente
sin servicio se siguen entregando por su dirección, `archivosDeClienta.ts:71`) **no se cierra en esta tarea:** la sección 7 saca del aire el
sitio, no los archivos; cerrarlo pediría leer la suscripción en cada pedido de cada foto de todos los sitios, y un cliente pausado que vuelve a
pagar necesita que sus fotos sigan ahí. Después del borrado los archivos ya no existen; la caché de la CDN la resuelve el proyecto 8.
**Por qué:** son las formas que el plan no fijaba y que el proyecto 6 y el 8 leen. **Si está mal:** (4) borrar también a una persona de Axs con
un solo cliente es una condición de `personasDelCliente`; (5) un reintento automático de los archivos sería una corrida de `cobros:conciliar`
sobre esas revisiones; (9) cerrar los archivos de un cliente sin servicio es una regla más en `accesoArchivosDeClienta`. [Propuesta, a
confirmar por Fabricio: la confirmación con el nombre del cliente; que una persona de Axs no se borre; rechazar con un archivo usado por otro
cliente; dejar abierta la revisión de `cobros:avanzar`; que el correo de quien pagó quede en la suscripción; los archivos de un cliente pausado]

**Nota a D90 (2026-12-28, ronda 1 de la revisión de la tarea 22b):** reemplaza lo que (5) decía de los archivos y suma lo que sigue.
(1) **La lista de archivos queda en la base antes de confirmar.** La transacción del borrado abre una revisión `contenidoParaBorrar` con cada
archivo (`medios/<archivo>`, `videos/<archivo>`); después de confirmar, los archivos salen del disco **antes** de pedir las cancelaciones a
Mercado Pago, y el sistema cierra esa revisión con la nota `Los archivos se borraron del disco.` Si alguno no sale, la revisión queda abierta
solo con los que quedan. Así un corte del proceso después de confirmar no deja fotos de un cliente borrado servidas por su dirección sin que
nadie lo sepa. `cerrarConLosDebitos` suma las opciones `candadoAntes` y `despuesDeConfirmar` para esto. (2) **Un cliente borrado no vuelve a
tener suscripción:** la colección `suscripciones` rechaza crear una para un cliente con `anonimizadaEn` (`El contenido de este cliente se
borró: no puede tener una suscripción nueva.`), por cualquier camino (el alta, el a medida de Axs, las cortesías, una carga); la ficha de una
`borrada` ya no ofrece «Crear otra» ni «Cobrar el diseño o un extra»; y el borrado toma el candado `alta:<clienta>` antes que el de la
suscripción, el mismo orden que `iniciarSuscripcion`, así un alta que llega en el medio espera y se niega. Un cobro único del cliente
borrado no se rechaza en el servicio: la ficha no lo ofrece. (3) **Contenido que entra en el medio:** después de borrar, el servicio vuelve a
contar el sitio, los productos, las fotos y los videos del cliente en la transacción; si apareció algo (una subida que se confirmó sola), se
deshace todo (`Mientras se borraba entró contenido nuevo de este cliente: no se borró nada. Probá de nuevo.`). (4) **Para confirmar con un
abogado,** junto al correo de quien pagó de (8): las entradas del registro de cambios de acceso por cada persona borrada guardan su correo
(como el borrado común de una persona), y la sección 8 no le pone un plazo al registro. Además, borrar a esas personas deja vacíos, por la
clave foránea, `suscripciones.cambio_pendiente_pedido_por` y el autor o la persona de entradas viejas del registro (que conservan el correo
como texto). [Decidido por el controlador]

## D91: La ola final de la revisión de la rama (2026-12-28)

Responde a `review-final.md` (I1, I2, M3, M4, M6, M7, M8 y el texto del libro). **Qué:** (1) **Un cobro único después del fin no se
aplica (I1, D40, D43).** `situacionParaUnCobroUnico` (en `servicioDisponible.ts`) dice qué es el cliente para el diseño, una mitad o un
extra: `borrado` (`anonimizadaEn`), `sinServicio` (sin suscripción viva, o la viva ya terminó por `terminoElServicio`, en
`dominio/estados.ts`: borrada, `terminadaEn` alcanzado o baja cumplida; una baja con período por delante **todavía no** terminó, así lo
pendiente se paga hasta ese momento), `cortesia` o `conServicio`. **Al aprobarse por primera vez** (por Mercado Pago o al confirmar Axs una
transferencia), un cobro único de un cliente `borrado` o `sinServicio` pasa a `anulado` con su entrada en el historial y abre
`reembolsoPedido` con el id del pago (o «Transferencia confirmada desde el panel.») en el detalle: no queda pagado, ningún extra suma un
lugar ni abre `extraPagado`. Otro aviso del mismo pago encuentra el cobro anulado y no abre otra (la regla de D89 ronda 1). En la
confirmación queda escrito igual quién la confirmó. (2) **`anularLosCobrosUnicos` pasó a `cobroUnico.ts`** (exportada, con
`MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA`, que `panelDeAxs.ts` vuelve a exportar) y la llaman la cortesía (como antes), el arrepentimiento y
el borrado del contenido, cada uno en su transacción y con el candado de cada cobro. La opción `conUnaTransferenciaInformada` dice qué pasa
con uno que la clienta informó y Axs no resolvió: la cortesía y el borrado (que hace Axs) **se niegan** con ese mensaje; el arrepentimiento
(que pide la clienta, a veces sin sesión) **lo deja pendiente**: si Axs lo confirma después, cae en (1) y se devuelve. El arrepentimiento
anula **antes** de contar lo que devuelve, así un pago que estaba entrando por uno de esos cobros termina primero y su devolución entra en la
cuenta. (3) **El panel de la clienta no ofrece pagarlos** («Pagar este» ni «Ya transferí» de un cobro único) con la suscripción terminada o
el contenido borrado, y la ruta del link (`pagarAhora` con `cobroId`) se niega con `Esta suscripción terminó: ya no se paga.`. (4)
**`crearElCobro` y `cobrarElDisenoPorTransferencia` se niegan antes de crear nada:** `El contenido de este cliente se borró: no se le cobra
nada.`, `Este cliente tiene una cortesía: no se le cobra el diseño ni un extra.` y `Este cliente no tiene una suscripción viva: no se le
cobra el diseño ni un extra.` (los diferidos 329 y 337 del libro). Con eso una cortesía tampoco compra una sección adicional, y su panel ya
no la ofrece. (5) **Un a medida recién publicado no recibe «No pudimos cobrar» (I2).** `cobros:avanzar` no anota `suscripcionEnGracia` (ni
sale `cobroFallido`) al entrar en la gracia una suscripción sin `pagadoHasta`; los demás pasos de la gracia (la pausa y su correo, el
vencimiento) no cambian. La franja de esa gracia, por débito automático, dice el parámetro nuevo `cobros.textosDeLaFranja.debitoSinAutorizar`
(«Falta autorizar tu débito: hacelo desde acá para que tu sitio no se pause.»), que edita Axs como las otras franjas; por transferencia
sigue la de la gracia. Lo suma la migración `20261228_231500_franja_del_debito_sin_autorizar` (una columna con su valor inicial; su
`down()` se niega si el texto ya no es el inicial, D52, y su negativa va primera en la tanda). (6) **M3:** `entregarSucesos` deja de
intentar un suceso al quinto intento fallido (`INTENTOS_DE_UN_SUCESO = 5`, el mismo tope que los avisos) y entre intentos espera 5, 10,
20 y 40 minutos (`ESPERA_INICIAL_DE_UN_SUCESO_MS`, que dobla), contados desde `creadoEn` con el reloj de cobros
(`proximoIntentoDeUnSuceso`): la fila no guarda cuándo fue el último intento, y sumarlo pedía otra columna. El que llega al tope queda sin
`entregadoEn`, con sus intentos y su último error, en «Sucesos pendientes» (que ve quien tiene `cobros.administrar`), y deja una línea en
el log con su id y su tipo. (7) **M4:** `apps/cms/vitest.config.ts` fija `TZ=UTC` (en el proceso de la configuración y en el `env` de los
trabajadores), y un test de `periodos.test.ts` lo comprueba. (8) **M6:** las mitades del diseño son un par por cliente: bajo el candado
`diseno:<clienta>`, si el par más nuevo tiene una mitad pendiente se devuelve ese par. (9) **M7:** «Cobrado este mes» suma solo los cobros
`aprobado`: uno reembolsado, con contracargo o en disputa no suma. (10) **M8:** «arrepentirse de la contratación» en la descripción de
`cobros.darDeBaja` y «No se pueden revertir las listas…» en la negativa de `_listas_y_cupones` (con sus tests).
**Por qué:** D40 y D43 dicen que un pago después del fin no revive nada y se devuelve, y la revisión final mostró con una sonda que un extra
pagado sobre una `dadaDeBaja` sumaba un lugar; el correo «No pudimos cobrar… Revisá tu tarjeta» a quien todavía no autorizó nada es falso.
**Si está mal:** (1) que una baja con período por delante tampoco cobre lo pendiente es usar `estaTerminada` en `situacionParaUnCobroUnico`;
(2) que el arrepentimiento se niegue con una transferencia informada es pasar `negar`; (5) un correo propio («autorizá el débito») sería
un suceso y un tipo de correo más; (6) una espera desde el último intento pide la columna `proximoIntentoEn` (otra migración).
[Decidido por el implementador de la ola final; a confirmar por Fabricio: el texto de la franja del débito sin autorizar, que la franja
de un a medida por transferencia en esa gracia siga diciendo «Tu pago no entró», que el arrepentimiento deje pendiente una transferencia
informada, y los valores del tope y la espera de los sucesos]

**Nota para la junta con el rediseño (M1, nota a D12 del rediseño):** la última migración de cobros es ahora
`20261228_231500_franja_del_debito_sin_autorizar`: las del rediseño se renombran después de esa.

## D92: Las credenciales de Mercado Pago de Axs se cargan desde el panel, cifradas (2026-12-28)

**Qué se decidió.** El token de acceso y la clave secreta de los avisos de la cuenta de Mercado Pago **de Axs** dejan de
depender solo del entorno: se cargan desde el panel de Axs y se guardan cifrados en la base. Pedido de Fabricio, textual:
«si, se que son dos cosas distintas, pero tambien quiero que la cuenta de axs, el pago se configure asi, si manana
cambiamos de mercado pago, no tenemos que modificar el env, solo lo hacemos desde ese campo, se puede hacer y que sea
seguro?». Aprobó la propuesta con «Si, hacelo así». Las reglas, todas parte de la propuesta aprobada:

1. Un lugar en el panel de Axs, «Cobros · Mercado Pago», donde se pegan el token y la clave secreta de los avisos.
2. Se guardan cifrados (AES-256-GCM, un IV al azar por valor) con una clave que vive solo en el entorno del servidor,
   `CLAVE_DE_CIFRADO_DE_CREDENCIALES` (32 bytes en base64). Esa clave se configura una vez y no cambia al cambiar de cuenta.
   Sin ella no se puede guardar, y el panel lo dice.
3. De solo escritura: ninguna respuesta (REST, GraphQL, la API local con acceso normal, el panel) devuelve el valor ni el
   cifrado. El panel muestra «Configurado, termina en …XXXX» (los últimos cuatro caracteres), si es de prueba o de producción
   (el token de prueba empieza con `TEST-`), quién lo cambió y cuándo, y un botón para reemplazarlo.
4. Lo cambia solo quien tenga el permiso nuevo `cobros.configurarCredenciales`, reservado, de nivel plataforma, que recibe
   solo el perfil Dueño de Axs. Cada cambio queda en el registro, con quién y cuándo, sin la clave.
5. Antes de guardar, el token se prueba contra Mercado Pago (`GET /users/me` con el token). Si no responde 200, no se guarda.
   La clave de los avisos no se puede probar contra Mercado Pago: se guarda tal cual.
6. Si no hay credenciales en la base, el sistema usa las del entorno como hasta ahora (sección 4 del diseño). Si las hay,
   mandan las de la base. Un cambio rige desde la llamada siguiente, sin reiniciar el CMS.
7. Los valores guardados se tapan en todo log igual que los del entorno (`sinSecretos()`).

**Por qué.** Cambiar de cuenta no tiene que obligar a tocar el servidor. Guardarlas en claro expondría la cuenta de Axs a
cualquiera que llegue a la base o a una copia; cifradas con una clave que no está en la base, la base sola no alcanza.

**Lo que no cambia.** La cuenta de Mercado Pago de un cliente sigue postergada y, cuando llegue, se vincula con OAuth sin
que nadie pegue un token (modelo de negocio, sección 5). Esta decisión es solo para la cuenta de Axs. Reemplaza la primera
viñeta de la sección 21 del diseño.

## D93: Cómo se construyen las credenciales de Mercado Pago desde el panel (tarea 25, 2026-12-28)

Lo que D92 no fijaba y decidió la tarea 25. **Qué:** (1) **Se leen en cada llamada al proveedor.** `dependenciasDeCobros` sigue
siendo síncrona (la llaman muchas rutas, servicios y los dos comandos, a veces como valor por omisión de un parámetro); su
`proveedor` es `ProveedorSegunCredenciales`, que en cada método busca el vigente con `proveedorVigente(payload)`: lee el global,
descifra y devuelve el adaptador armado para ese juego de credenciales (un caché en `globalThis` por la huella de las credenciales, un
hash). Un cambio rige desde la llamada siguiente, en el proceso del CMS, en otra instancia y en los comandos, sin invalidar nada a
mano; con el entorno de siempre el falso es siempre el mismo. `verificarAviso` es síncrona y no puede leer la base: la ruta de los
avisos pide `proveedorVigente` y verifica con ese; la de `ProveedorSegunCredenciales` lanza. (2) **Un global**,
`credenciales-de-mercado-pago`, con `read` y `update` cerrados, los cifrados `hidden` y un hook que rechaza todo cambio que no sea del
actor de sistema. (3) **El registro es `cambios-de-parametros`**, con el objeto nuevo `credencialesDeMercadoPago`, la credencial en
`campo` y la terminación de antes y la nueva: es el libro de las decisiones de configuración de Axs, y el de acceso nombra personas y
perfiles. La entrada va en la misma transacción que el cambio, con el candado `credenciales:mercadoPago`. (4) **Borrar** una credencial
lo permite el mismo permiso y queda en el registro con el después vacío. (5) **Lo más corto que se guarda son 12 caracteres, sin
espacios**: con menos, los cuatro que muestra el panel dirían casi todo. (6) El cifrado lleva el nombre de la credencial como dato
autenticado: el token no se descifra en el lugar de la clave de los avisos. (7) La suite reemplaza el `fetch` del proceso por uno que
rechaza toda URL de Mercado Pago (`preparacionArchivo.ts`): con credenciales en la base, el proveedor del proceso sería el adaptador
de verdad.

**Por qué.** Leer en cada llamada cumple «desde la llamada siguiente» también con varias instancias, sin volver asíncronas veinte
firmas; cuesta una lectura de una fila por cada llamada a Mercado Pago, que ya es una llamada por la red. **Lo que queda:** como el
registro no se borra, después del primer cambio de credenciales la migración ya no baja (D52), aunque se borren desde el panel.

## D94: Ronda 1 de la revisión de las credenciales (tarea 25, 2026-12-28)

**Qué:** (1) Las credenciales guardadas que no se descifran en producción lanzan `CredencialesIlegibles`, con ese nombre y una marca de
`Symbol.for("axs.cobros.credencialesIlegibles")` (`sonCredencialesIlegibles`, D86): los catchers del servidor anotan solo `error.name`, y
con un `Error` común la línea decía «Error». Ni el nombre ni el mensaje llevan un valor ni la clave. (2) `estadoDeLasCredenciales` dice si
las guardadas se descifran con la clave del entorno (`legibles`), y «Cobros · Mercado Pago» avisa cuando no: «No se pueden leer las
credenciales guardadas: la clave de cifrado del servidor no es la que se usó para guardarlas. Volvé a cargarlas o restaurá la clave.».
(3) El `down()` de la migración dice «No se puede revertir: ya se guardaron credenciales de Mercado Pago desde el panel.»: el texto
anterior aconsejaba borrarlas desde el panel, y eso nunca alcanza, porque el borrado deja su entrada en el registro (D93).

**Por qué.** Con la clave cambiada o perdida, Axs deja de cobrar: quien mira el log y el panel tiene que poder saberlo sin leer el código.

## D95: El aviso al cambiar de cuenta de Mercado Pago (tarea 25, 2026-12-28, a confirmar por Fabricio)

**Qué.** Antes de guardar un token de **otra** cuenta de Mercado Pago que la que se usa, el panel avisa y pide confirmar. Los débitos
automáticos de los clientes (los preapproval) viven en la cuenta de antes: siguen cobrando ahí, sus avisos ya no pasan la firma con la clave
nueva y su cancelación sale con el token nuevo, así que esos clientes tienen que volver a autorizar. Fabricio aceptó la recomendación del
coordinador; queda a confirmar por él.
- **La cuenta:** la prueba del token (`GET /users/me`) da el id de la cuenta, que se guarda al lado del token (`accessToken.cuenta`; no es un
  secreto). La cuenta en uso es **la que usa el proveedor ahora** (regla 7): la del token guardado solo si están guardados el token y la
  clave de los avisos; si no, la del token del entorno cuando el entorno elige Mercado Pago (se prueba igual, con el mismo `fetch`
  inyectable y fuera de toda transacción). Sin ningún token no hay con qué comparar y no hay aviso. Un 200 sin id de cuenta no vale como
  token.
- **Cuándo se mira:** en todo guardado o borrado que cambiaría la cuenta que usa el proveedor, comparando la de hoy con la de después: un
  token de otra cuenta en un juego completo, la clave de los avisos que completa un juego cuyo token es de otra cuenta que la del entorno, y
  el borrado de una guardada que deja el juego incompleto y vuelve al entorno (con el mismo texto; la cuenta «nueva» es la del entorno). Un
  token solo, con el juego incompleto, no cambia la cuenta: se guarda directo. (Regla del controlador sobre la revisión de la tarea.)
- **Los débitos activos:** los que siguen atados a la cuenta de hoy, `autorizado`, `pausado` y `pendiente` (un link que el cliente todavía
  puede autorizar), en suscripciones que no terminaron (ni dadas de baja ni borradas); se cuentan clientes.
- **Con otra cuenta y N > 0:** el primer pedido no guarda ni borra nada; `CambioDeCuentaSinConfirmar` (marca de `Symbol.for`, D86) da el aviso, la
  ruta contesta 409 con `{ error, confirmar: true }` y el formulario lo muestra con «Guardar igual», que manda lo mismo con
  `confirmarCambioDeCuenta: true`. El valor no se borra del campo hasta entonces. Con N = 0 o la misma cuenta, guarda directo.
- **El registro:** todo cambio de cuenta deja, además de la del token, una entrada `cuenta` con el id de antes y el nuevo.
- La columna se sumó a `20261228_235500_credenciales_de_mercado_pago`, que todavía no se subió a ninguna rama compartida: una migración más
  solo para una columna de una tabla recién creada habría sumado otra vuelta de tests de posiciones sin ganar nada.

**Lo que queda.** La clave de los avisos no se compara: no se puede saber de qué cuenta es. La comparación lee lo guardado fuera de la
transacción del cambio (llama a Mercado Pago): dos guardados a la vez desde dos pestañas podrían compararse con el mismo estado de antes.

## D96: Los avisos de cuenta desconocida y de borrado sin respaldo (tarea 25, 2026-12-28, a confirmar por Fabricio)

Responde a las advertencias de la verificación independiente de la tarea 25 (`task-25-verificacion.md`, A1 a A3), con las reglas del
controlador. **Qué:** (1) **Cuenta que no se puede comprobar (A1).** Cuando cambia el token que usaría el proveedor y la cuenta de hoy o la
nueva no se sabe (la prueba del token del entorno falla, se corta o Mercado Pago lo rechaza; o un token guardado sin cuenta no se puede
descifrar o probar), con débitos activos no se guarda directo: el panel pregunta «No pudimos comprobar qué cuenta de Mercado Pago se usa
ahora. Hay {N} débitos automáticos activos: si la cuenta nueva es otra, esos clientes van a tener que volver a autorizar el débito. ¿Guardar
igual?» (con N = 1: «Hay 1 débito automático activo: si la cuenta nueva es otra, ese cliente va a tener que volver a autorizar el
débito.»). Confirmado, guarda y el registro anota la cuenta de antes como `desconocida`. Sin débitos, guarda directo. La nueva que no se sabe
(borrar y volver a un entorno cuya prueba falla) se trata igual. (2) **Borrar sin respaldo (A2).** Borrar una credencial del juego en uso
cuando el entorno no tiene Mercado Pago (sin `PROVEEDOR_DE_PAGOS=mercadoPago` o sin sus dos secretos): en producción se niega con «No se
pueden borrar: el servidor no tiene otras credenciales de Mercado Pago y los cobros dejarían de funcionar. Cargá las nuevas antes.», también
confirmado; fuera de producción pregunta «El servidor no tiene otras credenciales de Mercado Pago: si las borrás, los cobros van a usar el
proveedor de prueba. ¿Borrar igual?», haya débitos o no, y confirmado anota la cuenta de antes y el después vacío. En ese caso la pregunta
del botón de borrar ya no promete «las del servidor». (3) **`cancelando` cuenta (A3):** un débito cuya cancelación no entró sigue en la
cuenta de antes, y la cancelación se repetiría con el token nuevo; reemplaza la lista de D95. (4) La cuenta de suscripciones terminadas sale
de `ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA`. (5) Las pruebas del verificador quedan como tests de regresión
(`cobros/credenciales-sin-fugas-ni-atajos.test.ts` y `unitarios/cobros/credenciales-cifrado-alterado.test.ts`).

**Por qué.** Ante la duda, preguntar: guardar sin saber de qué cuenta es la de hoy puede dejar débitos cobrando en otra cuenta, y borrar sin
respaldo apaga los cobros.
