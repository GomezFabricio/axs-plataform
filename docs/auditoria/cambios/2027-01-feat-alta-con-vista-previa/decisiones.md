# Decisiones: alta con vista previa

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y, en las de producto, cuánto cuesta si está mal. Las
decisiones de producto que Fabricio delegó el 2026-12-20 llevan la marca **[Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las cinco que más conviene que mire están en el `README.md`, sección
«Para Fabricio».

Numeración: D1 a D42 son de este expediente. Las de otro se citan con su carpeta o su número («D33 del proyecto 5»).

---

## D1: Fabricio delega las decisiones de producto (2026-12-20)

Fabricio: «Tienes libertad de desicion, luego corregimos si es necesario». **Qué:** el diseño decide cada pregunta que el modelo
deja abierta para el proyecto 6 y la marca. **Por qué:** que ningún paso del plan espere una respuesta.

## D2: Un parámetro inválido de `/alta` se descarta con una redirección, nunca un 404 (2026-12-20)

**Qué:** `/alta` acepta `plan`, `rubro`, `periodicidad` y `cupon` con las claves exactas del código (diseño, sección 4). Un valor
que no es una clave, repetido, de un rubro cerrado o incompatible con el plan se saca con una redirección 307 a la dirección con
solo lo válido, y el formulario pregunta lo que falte. **Por qué:** el enlace viene de una publicidad o del sitio del proyecto 7; un
error ahí no tiene que perder a quien ya quiso contratar. **Si está mal:** mostrar un aviso («Ese rubro todavía no está») es un
parámetro de consulta más y un texto; nada del resto cambia. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D3: Se preguntan rubro, nombre, marca y colores; el correo, recién al pagar (2026-12-20)

**Qué:** cuatro pasos (diseño, sección 5); «fondo oscuro» va con los colores; el correo y las condiciones, en la pantalla de pago.
**Por qué:** es "lo mínimo" del modelo (6.2, Decidido), y pedir el correo antes de ver el sitio es la fricción que más abandono da.
**Si está mal:** pedir el correo antes es mover un campo de pantalla y del esquema de crear al de pagar; menos de una tarea.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D4: Qué es `{nombre}` lo decide cada molde (2026-12-20)

**Qué:** `generacionPara`, un `Record` por molde genérico: en marca personal el nombre del sitio es la persona; en perfumes, la
marca. El nombre de la persona va al alta, al correo y a la cuenta. Nombre y marca, de 2 a 30 caracteres. **Por qué:** las
plantillas del proyecto 4 ya usan `{nombre}` así ("Hola, soy {nombre}." y "{nombre} vende perfumes"), y el nombre del sitio
admite 30. Un molde nuevo no compila sin decidirlo. [Propuesta]

## D5: La paleta más cercana se mide en OKLab contra el acento (2026-12-20)

**Qué:** con «fondo oscuro», entre las oscuras del molde; si no, entre las claras; gana la de menor distancia entre su acento y el
color elegido más cercano; sin colores, la primera. **Por qué:** cada paleta se define por su único acento (reglas anti-IA), y
OKLab mide la distancia como la ve una persona. **Si está mal:** la persona la cambia en la vista previa (D6); cambiar el criterio
es una función pura y su test. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D6: En la vista previa solo se cambia la paleta (2026-12-20)

**Qué:** las paletas del molde, al costado de la vista; nada más se edita antes de pagar. **Por qué:** es la elección que más
cambia cómo se ve y la que la persona hizo a ciegas con los colores; editar textos antes de pagar sería armar un editor público.
**Si está mal:** sacarlo es borrar un componente y una ruta; sumar el estilo de animación es lo mismo con otro campo.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D7: La dirección del sitio sale de la marca y no se elige (2026-12-20)

**Qué:** `direccionDesdeMarca` (diseño, sección 5), con `-2`, `-3` si está tomada y `-sitio` si es reservada. **Por qué:** una
pregunta más en el formulario; y el slug del cliente "no se cambia después del setup inicial". **Si está mal:** un campo
«Dirección» en la pantalla de pago, con la misma validación del proyecto 4, es media tarea; cambiarla después de pagar sigue
siendo cosa de Axs. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D8: Una colección `altas`, aparte de `clientas` (2026-12-20)

**Qué:** una fila por alta o consulta, de plataforma (diseño, sección 6). **Por qué:** una consulta no tiene cliente, los datos del
formulario tienen otra vida que el cliente (se borran al vencer) y el embudo se cuenta sobre esta tabla. [Propuesta]

## D9: La clave del alta es una capacidad en la dirección, guardada como huella (2026-12-20)

**Qué:** 32 bytes al azar en `/alta/<clave>`; en la base, su HMAC; el enlace que manda Axs es `/alta/abrir/<clave>`, que la deja
en una cookie. Sin registro de esas direcciones y con `no-referrer`. **Por qué:** la persona no tiene cuenta antes de pagar, y el
modelo quiere que "el link de pago es la misma pantalla de vista previa con el botón de pagar". Guardar solo la huella hace que
una copia de la base no abra ninguna vista previa. **Costo:** Axs no puede volver a ver un enlace: genera uno nuevo. [Propuesta]

## D10: Antes de pagar no se le manda ningún correo a la persona del alta sola (2026-12-20)

**Qué:** el enlace queda en la pantalla y en la cookie `axs_alta`, que `/alta` ofrece para seguir. **Por qué:** un formulario
público que manda correos sirve para mandar correos de Axs a direcciones ajenas, y daña la reputación del dominio antes de vender.
**Si está mal:** «Mandame el enlace» es el correo `enlaceDeAlta` que ya existe para Axs, con un límite por correo y por dirección;
una tarea chica. Quien cambia de dispositivo hoy vuelve a empezar (son cuatro preguntas). [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D11: Contra los bots, barreras propias y sin terceros (2026-12-20)

**Qué:** prueba de trabajo de 16 bits en un Web Worker, ventana de 3 segundos a 2 horas, desafío de un solo uso, campo trampa y
límites (diseño, sección 7). Ningún CAPTCHA ni servicio externo. **Por qué:** el pedido es sin rastreadores; un CAPTCHA de terceros
rastrea y suma una dependencia, y la prueba de trabajo hace caro llenar miles de formularios sin molestar a una persona, que la
resuelve mientras contesta. **Si está mal:** si los bots pasan, la dificultad es una constante y el tope total protege el servidor
igual; un CAPTCHA propio sería un proyecto aparte. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio: sin terceros;
Propuesta: el mecanismo]

## D12: Límites de 5 por día por dirección y 300 vistas previas abiertas (2026-12-20)

**Qué:** parámetros `altasPorDireccionPorDia` (5), `consultasPorDireccionPorDia` (5) y `vistasPreviasAbiertasMaximas` (300); más 5
por minuto en el límite en memoria. Al tope total, el formulario pasa a consulta y Axs recibe un correo por día. **Por qué:** una
persona prueba dos o tres veces como mucho; 300 sitios en borrador con siete días de vida es varias veces lo que se espera el primer
año y poco para la base. **Si está mal:** son parámetros. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D13: Las vistas previas sin pagar vencen a los 7 días y se borran solas; las de Axs no vencen (2026-12-20)

**Qué:** `diasDeLaVistaPrevia` (7). `altas:avanzar` borra el sitio, los productos y los archivos de una vencida del alta sola (y el
cliente, o lo deja sin datos si tiene una suscripción pendiente, D38). Las de Axs no tienen vencimiento; Axs las descarta. **Por
qué:** el modelo dice "vencen a los pocos días"; sin pago no hay nada que cuidar, y es lo que impide que el servidor se llene. Las
de Axs tienen fotos y trabajo que una fecha no debería tirar. A diferencia del proyecto 5 (D10 del 5), acá sí borra el sistema:
lo que se borra nunca se pagó. **Si está mal:** que avise antes de borrar pide un correo (que D10 evita); que guarde el borrador
más tiempo es el parámetro. Lo borrado no vuelve. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D14: La vista previa del alta la dibuja la aplicación genérica dentro de un marco (2026-12-20)

**Qué:** la página del alta enmarca `<slug>.<dominio>/vista-previa/alta?token=...`, con un token propio de 30 minutos sin persona y
la etiqueta `alta-vista-previa` (diseño, sección 8). **Por qué:** se ve exactamente como se va a publicar, sin copiar al sitio de
Axs la tipografía, la cabecera y el pie de cada molde; el token del panel no sirve porque decide con los permisos de una persona
que todavía no existe. **Costo:** el subdominio tiene que resolver desde el día uno (en desarrollo `ana.localhost` ya resuelve; en
producción, el DNS comodín del proyecto 8). [Propuesta]

## D15: Los enlaces dentro de la vista del alta no salen de la página (2026-12-20)

**Qué:** `SinSalir`, en la ruta de la aplicación genérica, cancela el clic en todo enlace que no sea un ancla. **Por qué:** el
WhatsApp de la plantilla es un número que no existe y un sitio externo no carga dentro del marco; tocar un botón no debería romper
la vista. No toca ninguna sección de la biblioteca. [Propuesta]

## D16: Lo público del alta lo llama el navegador directo al CMS, y nunca mira la sesión (2026-12-20)

**Qué:** CORS solo para `URL_DEL_SITIO_DE_AXS`; las rutas públicas ignoran `req.user`. **Por qué:** así el límite por dirección ve a
la persona y no al servidor del sitio de Axs (el problema del cupo compartido, D45 del proyecto 4), y una persona de Axs con sesión
abierta en el mismo navegador no cambia lo que hace el alta sola. [Propuesta]

## D17: La pantalla de pago tiene periodicidad, cupón, medio, correo y condiciones (2026-12-20)

**Qué:** diseño, sección 9. El monto que se ve sale de `cotizar`; el que se cobra, de `iniciarSuscripcion`. **Por qué:** es lo que
pide el cobro del 5 y nada más; el modelo pone el precio de contado como el publicado. [Propuesta]

## D18: Las condiciones son un parámetro y se guarda la versión aceptada (2026-12-20)

**Qué:** `altas.condiciones` se muestra en `/alta/condiciones`; al pagar se guarda la fecha y la versión (los primeros 12
caracteres del SHA-256 del texto). Si cambió mientras la persona miraba, se le pide leerla de nuevo. **Por qué:** la contratación
online tiene obligaciones hacia el consumidor (modelo, sección 5); el texto lo cambia Axs, no el código. **El texto inicial hay que
revisarlo con un abogado o un contador antes de publicar.** **Si está mal:** si el 7 quiere su propia página de condiciones, la de
`/alta/condiciones` lee el mismo parámetro; mover el enlace es una línea. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D19: La transferencia también va en el alta sola, y los accesos llegan cuando Axs la confirma (2026-12-20)

**Qué:** con `datosDeTransferencia` cargados, la pantalla ofrece «Transferencia»; «Ya transferí» informa el cobro; la cuenta y el
correo salen con la confirmación de Axs. **Por qué:** el modelo pide "tarjeta, transferencia y otros", y en Formosa mucha gente
transfiere; "al pagar recibe los accesos" y pagado es confirmado. **Costo:** quien transfiere espera la confirmación (horas). **Si
está mal:** dar los accesos al informar es un oyente más sobre `transferenciaInformada`, con el riesgo de abrir paneles sin pago.
Quitar la transferencia del alta sola es una condición en la pantalla. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D20: Los accesos son una contraseña provisoria por correo, de 72 horas (2026-12-20)

**Qué:** la persona Titular nace al confirmarse el pago, con `aplicarClaveProvisoria` y `horasDeLaClaveDeLosAccesos` (72); la
primera entrada pide elegir otra. «Reenviar accesos» genera otra. **Por qué:** reusa el mecanismo del panel por espacios (la marca,
el vencimiento, el registro, el cambio obligado) y el correo es el único canal con la persona; 24 horas es poco para un correo
que se lee al otro día. **Si está mal:** un enlace para elegir la contraseña (el de recuperar de Payload con su token) cambia el
correo y un paso, no el resto. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D21: Si el correo ya tiene cuenta, el sistema no la toca y Axs lo resuelve (2026-12-20)

**Qué:** `accesos.envio = correoEnUso`, el aviso en el correo `altaPagada` y arriba en «Pagadas». **Por qué:** sumar un cliente a
una cuenta que ya existe por un formulario público dejaría que cualquiera le asigne sitios a la cuenta de otro (o de una persona de
Axs). Va a ser raro. **Si está mal:** sumar el cliente a la cuenta existente es una rama más de `entregarAccesos`, con su correo.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D22: Entregar los accesos es idempotente y tiene tres caminos (2026-12-20)

**Qué:** el oyente de `suscripcionActivada`, `altas:avanzar` y «Reenviar accesos», todos por `entregarAccesos` con el candado del
5. **Por qué:** un oyente que falla no deshace el pago (regla del 5); sin reintento, alguien pagaría y no tendría cómo entrar.
[Propuesta]

## D23: El manual es «Primeros pasos» del panel (2026-12-20)

**Qué:** una pantalla del espacio del cliente que arma la lista de lo que falta con las mismas reglas que impiden publicar (diseño,
sección 11), y una tarjeta en su inicio. El correo de los accesos la enlaza. **Por qué:** el modelo pide "los accesos y el manual" y
"primeros pasos"; si son la misma pantalla, el manual nunca dice algo que el panel ya no hace. **Si está mal:** un manual en PDF o
una página del sitio de Axs (proyecto 7) es contenido, no código; el correo suma su enlace como marca. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D24: Las secciones con ejemplo se marcan para revisar, no se ocultan (2026-12-20)

**Qué:** el modelo dice "se ocultan o se le marcan para revisar"; se elige marcar. Las reglas del proyecto 4 ya impiden publicar con
ejemplo. **Por qué:** ocultarlas cambiaría el sitio que la persona vio y pagó, y le escondería justo lo que tiene que completar.
**Si está mal:** un botón «Ocultar lo que tenga ejemplo» en «Primeros pasos» es una acción más. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D25: El alta hecha por Axs usa `crearAlta` con origen `axs` y el enlace se muestra una vez (2026-12-20)

**Qué:** «Nueva alta» en el panel; sin barreras anti-bots, sin vencimiento, con correo y WhatsApp opcionales; enlace nuevo y
«Mandarlo por correo». **Por qué:** "los dos caminos usan el mismo mecanismo" (modelo 6.2); mostrarlo una vez es lo que permite
guardar solo la huella (D9). **Si está mal:** que el enlace también venza es poner `venceEl` en el origen `axs`. [Decidido por Axs
el 2026-12-20, a confirmar por Fabricio]

## D26: Las consultas se guardan, avisan a Axs y se borran a los 180 días (2026-12-20)

**Qué:** el formulario breve del a medida (nombre, marca, rubro en texto, correo, WhatsApp opcional, mensaje de hasta 1000) va a
`altas` como `consulta`, con el correo `consultaRecibida`; `diasDeConservacionDeConsultas` (180). **Por qué:** "sirve para que Axs
tenga contexto antes de contactarla" (6.3); guardarla deja ver cuáles faltan contestar si el correo se pierde; seis meses alcanza
para retomar una conversación y no acumula datos ajenos. **Si está mal:** es un parámetro. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D27: Con el alta sola cerrada o al tope, el formulario pasa a ser una consulta (2026-12-20)

**Qué:** `altaSolaAbierta` apagado, o `vistasPreviasAbiertasMaximas` alcanzado, muestran el formulario breve con el plan genérico
anotado. **Por qué:** nadie que llega a contratar se va sin dejar sus datos, y Axs puede pausar el alta sin tocar el código. **Si
está mal:** una página de «volvé más tarde» es un texto. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D28: Dos permisos normales de plataforma, `altas.ver` y `altas.administrar` (2026-12-20)

**Qué:** diseño, sección 16. **Por qué:** no mueven dinero (el cobro lo inicia quien paga, y lo de plata ya es reservado en el 5);
`administrar` pide además `clientas.crear`, porque crea clientes. [Propuesta]

## D29: Los textos del recorrido son código del sitio de Axs; los de correos y condiciones, parámetros (2026-12-20)

**Qué:** las preguntas, ayudas y botones viven en `sites/axs/lib/textos.ts`, con el test de que ningún `.tsx` escribe texto, como la
aplicación genérica; los nombres y precios de los planes salen de `obtenerPrecios`. **Por qué:** son textos de la interfaz, como los
del panel (`TEXTOS_DEL_PANEL`), no contenido de una clienta; los correos y las condiciones cambian sin que cambie el producto
(CLAUDE.md, parámetros). **Si está mal:** si el 7 los quiere editables, pasan a un global del CMS con la misma forma del archivo.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D30: El sitio de Axs usa Bricolage Grotesque y una paleta de azul cobalto sobre gris frío (2026-12-20)

**Qué:** una sola familia en varios pesos para títulos y texto; `PALETA_DE_AXS` con los tokens del catálogo (fondo `#F4F5F7`,
superficie `#FFFFFF`, texto `#151A22`, acento `#2346B8`), con AA. **Por qué:** ninguna fuente prohibida, ninguna de un molde (el sitio
de Axs no tiene que parecerse a los que vende), lejos del crema con bronce; con los tokens del catálogo, el 7 puede usar secciones de
la biblioteca. **Si está mal:** son valores de partida que la tarea de diseño y el 7 ajustan con capturas; cambiar la familia es una
línea. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D31: La cabecera y el pie del sitio de Axs son mínimos, con un hueco para el 7 (2026-12-20)

**Qué:** `CabeceraDeAxs` con la marca y `children` para la navegación; `PieDeAxs` con `children` y el enlace a las condiciones.
**Por qué:** la frontera con el proyecto 7, que diseña las otras páginas en paralelo: el 6 no decide su navegación. [Propuesta]

## D32: El embudo se mide en la base, sin rastreadores (2026-12-20)

**Qué:** «Altas» cuenta creadas, pagadas y vencidas en 30 días. Ningún análisis de terceros en el sitio de Axs. **Por qué:** el
pedido es sin rastreadores; lo que Fabricio necesita saber (cuántas ven su sitio y cuántas pagan) está en la tabla. **Si está mal:**
contar en qué paso abandonan pide guardar algo antes de crear el alta, con su aviso de privacidad. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D33: Brecha B1 del proyecto 5: informar una transferencia como sistema (2026-12-20)

**Qué:** `informarTransferencia` acepta también el actor de sistema, con las mismas reglas del cobro. **Por qué:** antes de pagar la
persona no tiene cuenta ni `cobros.pagar`; el alta comprueba la clave antes de llamarla. **Costo:** una condición en el servicio del
5 y dos tests. [Propuesta]

## D34: Brecha B2 del proyecto 5: `cobroId` en la suscripción iniciada por transferencia (2026-12-20)

**Qué:** la variante `transferencia` de `SuscripcionIniciada` suma `cobroId`. **Por qué:** sin él, el alta no sabe qué cobro
informar. **Costo:** un campo y su test. [Propuesta]

## D35: Brecha B3 del proyecto 5: descartar una suscripción pendiente que nunca se pagó (2026-12-20)

**Qué:** `descartarSuscripcionPendiente(req, suscripcionId, motivo)`, del sistema o `cobros.administrar`, solo sin cobro aprobado ni
transferencia informada: cancela el débito o anula el cobro pendiente y la deja `dadaDeBaja`. **Por qué:** al vencer una vista previa
con «Pagar» tocado queda un débito pendiente en Mercado Pago que alguien podría autorizar después; el 5 no tiene cómo cerrarlo y no
borra suscripciones. **Costo:** un servicio del 5 con sus tests. [Propuesta]

## D36: El correo de los accesos va como correo del pagador, y los dos proyectos leen `URL_DEL_SITIO_DE_AXS` (2026-12-20)

**Qué:** un solo campo de correo; la dirección de vuelta es `<URL_DEL_SITIO_DE_AXS>/alta/listo/<referencia>`. **Por qué:** un campo
menos. **Riesgo:** si Mercado Pago pide que el débito lo autorice la cuenta de ese correo, se suma «Correo de tu cuenta de Mercado
Pago»; se comprueba en la prueba manual del 5 (su tarea 23). [Propuesta]

## D37: Pagar extiende la vista previa hasta que venza su enlace de pago (2026-12-20)

**Qué:** al pagar, `venceEl` pasa a ser al menos ahora más `horasDeUnLinkDePago` (parámetro del 5). **Por qué:** que la limpieza no
borre el sitio de alguien que está en el checkout de Mercado Pago. [Propuesta]

## D38: Una vencida con suscripción pendiente deja su cliente sin datos (2026-12-20)

**Qué:** sin suscripción, se borra el cliente; con una pendiente, se descarta (D35) y el cliente queda «Vista previa vencida», con
slug `vencida-<referencia>` y apagado. **Por qué:** el 5 no borra suscripciones y cada una necesita su cliente; así la dirección
queda libre y no queda ningún dato de la persona. [Propuesta]

## D39: `sites/axs/` es el paquete `@axs/sitio-axs` en el puerto 3106, con las versiones de la aplicación genérica (2026-12-20)

**Qué:** Next 16.4.6, React 19.2.7, Tailwind 4.3.5, Framer Motion 12.40.0, Lenis 1.3.23, Vitest 5.1.0, happy-dom 21.0.4, las del
lockfile. **Por qué:** ninguna dependencia nueva ni versión nueva; 3100 a 3105 ya están tomados (3105 es la tienda de decants).
[Propuesta]

## D40: El Dockerfile del sitio de Axs no es de este proyecto (2026-12-20)

**Qué:** lo pone el proyecto 8, o el 7 si lo necesita antes. **Por qué:** el CI no construye las imágenes de los sitios y el
despliegue es del 8. [Propuesta]

## D41: Este expediente no crea documentos `odd/` (2026-12-20)

**Qué:** el plan vive en `tareas.md` de esta carpeta. **Por qué:** el `CLAUDE.md` del repo manda sobre los flujos globales. [Propuesta]

## D42: El proyecto 6 va después del 5, en la misma línea de commits (2026-12-20)

**Qué:** la rama es `feat/molde-marca-personal`, encima de lo que deje el 5. **Por qué:** usa `iniciarSuscripcion`, `alSuceder`,
`conCandado`, el puerto `Correo` y el tope de `consultarRateLimit`, y toca `Parametros.ts`, el catálogo de permisos, el menú y la
aplicación genérica, que los proyectos 4, 4b y 5 también cambian. Los PR se cortan después en tramos (skill `chained-pr`); subirlos
lo decide Fabricio. [Propuesta]
