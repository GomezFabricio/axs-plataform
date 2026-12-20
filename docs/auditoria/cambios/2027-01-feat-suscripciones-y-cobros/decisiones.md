# Decisiones: suscripciones y cobros

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y, en las de producto, cuánto cuesta si está mal. Las
decisiones de producto que Fabricio delegó el 2026-12-20 llevan la marca **[Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las cinco que más conviene que mire están en el
`README.md`, sección «Para Fabricio».

Numeración: D1 a D38 son de este expediente. Las de otro se citan con su carpeta («D55 del proyecto 4»).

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
