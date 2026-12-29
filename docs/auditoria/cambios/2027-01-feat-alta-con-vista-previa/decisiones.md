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

---

## Correcciones de la revisión del diseño (2026-12-20)

La revisión independiente (`.superpowers/sdd/revision-diseno-alta.md`: 2 críticos, 10 importantes, 16 menores) y el proyecto 5
de `0893767` (sus D39 a D62). Todos los hallazgos se corrigen; ninguno queda sin hacer. Cada corrección que cambia una conducta
tiene su test en la tarea dueña y su falla en el «Foco de revisión» de `tareas.md`.

## D43: Qué cambió con la revisión (2026-12-20)

**Qué:** hallazgos 1 a 28 de la revisión, en D44 a D59; las cinco preguntas para Fabricio, decididas en D46, D51, D53, D57 y D58.
El proyecto 5 ya hace B1 a B3 (su D62): la tarea 9 se reduce (D47). **Por qué:** dejar el diseño en línea con lo que el 5 tiene
ahora y cerrar los dos críticos antes de construir. [Propuesta]

## D44: Reintentar los accesos es otro camino, con una provisoria nueva (2026-12-20)

Hallazgo 1 (crítico). **Qué:** `entregarAccesos` corre una vez por alta (`entregadosEn`); `reintentarAccesos` corre con `envio`
`fallido` o `pendiente` de más de 10 minutos, solo si la persona todavía tiene `debeCambiarClave`, le pone otra provisoria como
actor de sistema y manda el correo de nuevo. «Pagadas» muestra arriba también las `pendiente`. **Por qué:** la provisoria no se
guarda; si el proceso moría entre la confirmación y el correo, el reintento encontraba `entregadosEn` y no hacía nada, y la persona
pagaba sin poder entrar. Corrige D22. [Propuesta]

## D45: La dirección es la de confianza del 5, por /64 en IPv6, y sin la variable no hay diario por dirección (2026-12-20)

Hallazgo 2 (crítico). **Qué:** `direccionDeConfianza` con `PROXIES_DE_CONFIANZA` (D54 del 5); una IPv6 cuenta por su /64. Sin la
variable, el diario por dirección no se aplica, el límite por minuto es 30 para todos y el CMS lo anota al arrancar en producción.
Un test fija que un `x-forwarded-for` inventado no reinicia el diario. **Por qué:** el primer valor de `x-forwarded-for` lo manda el
cliente; y sin la variable la dirección del 5 es una sola clave, con lo que «5 por día» sería 5 altas por día para todo el sitio.
**Distinto de la revisión** en lo que pasa sin la variable: la revisión daba un ejemplo; se elige este porque cerrar el alta por
una variable que falta es peor que perder un límite que el tope total y D46 cubren. [Propuesta]

## D46: Lo que nadie vuelve a abrir vence a las 24 horas y la dificultad sube con la ocupación (2026-12-20)

Hallazgo 2 y pregunta 1 de la revisión. **Qué:** una vista previa del alta sola nace con 24 horas
(`horasDeUnaVistaPreviaNoReabierta`); si alguien vuelve a pedir su resumen más de 10 minutos después de crearla, pasa a
`diasDeLaVistaPrevia`. La dificultad es 16 bits con menos de la mitad del tope ocupado, 18 hasta el 80 % y 20 arriba. Al llegar al
tope, el formulario sigue pasando a consulta (D27). **Por qué:** una prueba de 16 bits cuesta milisegundos en código nativo, así que
un script podía llenar el tope en minutos y cerrar el alta 7 días; con esto, un ataque lo cierra menos de un día y le cuesta cada
vez más, y una persona real que vuelve tiene su semana. Se eligieron las dos opciones de la revisión juntas. **Si está mal:** si
Fabricio prefiere no cerrar nunca el alta, el tope pasa a solo subir la dificultad (una condición); si 24 horas es poco para quien
lo piensa, es el parámetro. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D47: B1 a B3 son del proyecto 5; la tarea 9 queda en lo que falta (2026-12-20)

Hallazgo 3. **Qué:** se usan `informarTransferencia` con el actor de sistema, `cobroId` en `SuscripcionIniciada` y
`descartarSuscripcionPendiente(req, suscripcionId, deps)` del 5 (su D62), con sus firmas y su `motivoDeBaja: "descartada"`; y
`conCandado(payload, referencia, fn)`, `direccionDeConfianza`, `sucesos-pendientes`, `debitos[]` y `URLS_DE_RETORNO_PERMITIDAS`.
La tarea 9 ya no crea servicios en el 5 ni escribe en su `decisiones.md`: comprueba las firmas y suma la guarda de D48 y, si hace
falta, saca el contador de cupones fallidos a una función (D52). Reemplaza D33 a D35 en dónde viven esas piezas. [Propuesta]

## D48: Una transferencia informada y sin rechazar gana al descarte y a la limpieza (2026-12-20)

Pedido del coordinador: qué pasa cuando el B3 del 5 encuentra una transferencia que la persona ya informó. **Qué:** B3 se niega
(«ni una transferencia informada sin rechazar» se suma a su guarda en la tarea 9, con su test); la limpieza no toca el alta
(`transferenciaInformada`) y `pagar` no la reemplaza por otra. La espera la cierra Axs: si confirma, llegan los accesos; si
rechaza, D51. **Por qué:** la persona pagó y espera que Axs mire la cuenta; borrarle el sitio por eso sería culpa de Axs, como dice
el 5 en su D39 para la gracia. **Si está mal:** una transferencia informada falsa retiene un sitio en borrador hasta que Axs la
rechace; «Cobros» del 5 muestra arriba las que esperan, y el costo es un borrador más en la base. [Decidido por Axs el 2026-12-20,
a confirmar por Fabricio]

## D49: Un candado por alta en todas las rutas de la clave, y el del alta antes que el de la suscripción (2026-12-20)

Hallazgo 4. **Qué:** `actual`, `actual/paleta`, `actual/pagar` y `actual/transferencia` corren dentro de `conCandado(payload,
alta.referencia, ...)` y miran la vigencia adentro. `vencerAlta` llama primero a B3 (que toma el candado de la suscripción) y borra
solo si B3 descartó. Orden en todo el proyecto: alta, después suscripción. Si la transacción del borrado falla después de un B3 que
ya confirmó, la corrida siguiente encuentra la suscripción `dadaDeBaja` y borra. **Por qué:** el 5 aplica pagos y transferencias
bajo el candado de la suscripción; releer bajo el del alta no cerraba esa ventana, y un `pagar` podía cruzarse con un borrado.
[Propuesta]

## D50: La limpieza no borra un cliente que Axs tocó (2026-12-20)

Hallazgo 5. **Qué:** antes de borrar se busca cualquier suscripción del cliente además de la del alta, cualquier persona y si el
sitio se publicó alguna vez; con alguna, `saltadaPorque: tocadaPorAxs` y queda en el panel. Un test por caso. **Por qué:** Axs puede
darle a ese cliente una cortesía o una suscripción desde «Cobros» sin pasar por el alta, y la guarda del 5 (no borrar con cobros) no
frena a una cortesía. [Propuesta]

## D51: Una transferencia rechazada se avisa al correo del pago y se puede probar de nuevo (2026-12-20)

Hallazgo 6 y pregunta 2. **Qué:** `altas:avanzar` manda `transferenciaRechazadaDelAlta` al correo que la persona dio al pagar, con
el motivo, y extiende `venceEl` en `horasDeUnLinkDePago`; la pantalla ofrece «Probar de nuevo» con transferencia o tarjeta. Los
accesos siguen esperando la confirmación (D19). **Por qué:** el correo del 5 va a una Titular que todavía no existe, y la pantalla
decía «Ya nos avisaste» para siempre; ese correo es el único canal con la persona, y lo dio para pagar (D10 no aplica). **Si está
mal:** dar los accesos al informar es D19; avisar también por WhatsApp pide pedirlo en el pago. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D52: Cambiar de medio descarta y empieza de nuevo; «Pagar» tiene tope de intentos y de pedidos (2026-12-20)

Hallazgos 7 y 8. **Qué:** con otro medio, o después de una transferencia rechazada, y sin cobro aprobado ni transferencia
informada sin rechazar, `pagar` descarta la suscripción pendiente con B3 y crea otra; periodicidad y cupón los resuelve el 5 en la
misma (su D47). Hasta 3 intentos por alta (cada uno, una suscripción o un débito nuevos), 5 pedidos por hora por clave además del
límite de la dirección, y un cupón que no vale cuenta en el contador de 200 fallidos por hora del 5. Tests: tarjeta y después
transferencia dan una suscripción viva y un débito cancelando; el cuarto intento responde su mensaje; un cupón probado por «Pagar»
cuenta. **Por qué:** sin esto, quien probaba la tarjeta y volvía a transferencia recibía un error, cada vista previa de un bot podía
generar miles de llamadas a Mercado Pago, y `pagar` servía para adivinar cupones salteando el tope de `cotizar`. [Propuesta]

## D53: Las acciones del panel que tocan una cuenta o borran un cliente llevan las guardas de siempre (2026-12-20)

Hallazgo 9 y pregunta 3. **Qué:** «Descartar» con suscripción o persona pide `clientas.borrar` (reservado); «Reenviar accesos» solo
mientras la persona tiene `debeCambiarClave`, con `personas.editar` y `puedeAdministrar`; «Cambiar el correo» después de entregar,
con esos dos, cambia también el de la persona y lo anota con `anotarCambio`. **No se reservan al Dueño** las acciones enteras: con
estas guardas, quien solo tiene `altas.administrar` no borra un cliente con algo adentro ni toma una cuenta que ya se usó, y Axs
puede tener una persona que atienda altas sin ser dueña. **Si está mal:** reservar `altas.administrar` es una línea del módulo
de permisos y una migración de valores. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D54: La clave va en una cabecera hacia el CMS, y nada registra las direcciones del alta (2026-12-20)

Hallazgo 10. **Qué:** `X-Clave-Del-Alta` sobre rutas fijas (`/api/altas/actual`, `/actual/paleta`, `/actual/pagar`,
`/actual/transferencia`); `apps/cms/next.config.ts` no registra `/api/altas/`. Para el proyecto 8: su proxy inverso no registra
`/alta/` del sitio de Axs ni `/vista-previa/` de la aplicación genérica (los dos llevan una clave o un token en la dirección).
**Por qué:** el CMS no tenía la exclusión del registro y el proxy registra direcciones enteras por omisión; una clave en un log
abre la vista y el pago por días. [Propuesta]

## D55: Las migraciones del alta se niegan a revertir con datos (2026-12-20)

Hallazgo 11. **Qué:** el `down()` de la tabla `altas` lanza si tiene alguna fila; el del grupo `altas` de parámetros, si algún valor
difiere del inicial. Cada uno con el test «revertir con una fila real se niega sin cambiar nada». **Por qué:** la regla global solo
cubría los valores de un enumerado; revertir se llevaba las altas y los textos y condiciones que Axs editó. Sigue D52 del 5.
[Propuesta]

## D56: El arrepentimiento en el pie del marco y en el correo de accesos (2026-12-20)

Hallazgo 12. **Qué:** `PieDeAxs` del layout raíz dibuja siempre «Botón de arrepentimiento» hacia `/legales/arrepentimiento` (la
página del proyecto 7, que usa `pedirArrepentimiento` del 5), fuera del hueco del 7; el correo `accesos` y el de la transferencia
rechazada llevan la marca `{arrepentimiento}`, puesta en su texto inicial. Tests: «el pie de /alta/<clave> enlaza el
arrepentimiento» y «accesos lo lleva». **Por qué:** las páginas donde se paga no pasan por el layout `(vidriera)` del 7, y el 5
pide el enlace al pie de todo correo a la clienta (su D55, Resolución 424/2020). **Cambia lo que recibe el 7:** el enlace ya está
en `PieDeAxs`; el 7 no lo repite en su hueco. [Propuesta]

## D57: Los textos del recorrido del alta siguen en el código (2026-12-20)

Pregunta 4. **Qué:** se mantiene D29: preguntas, ayudas y botones en `sites/axs/lib/textos.ts`. **Por qué:** el proyecto 7 dice que
el alta no tiene que depender del contenido publicado de la vidriera (su sección 2), y estos textos cambian con el formulario, no
con el negocio; los que sí son negocio (correos, condiciones, precios, rubros) ya son parámetros. **Si está mal:** pasarlos a un
global del CMS con la misma forma del archivo es una tarea; el alta tendría que tener valores por omisión por si el CMS no
responde. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D58: La revisión legal antes de publicar cubre las condiciones y el arrepentimiento del alta (2026-12-20)

Pregunta 5. **Qué:** antes de publicar, el abogado o el contador revisa juntos las condiciones (D18), el enlace de arrepentimiento
del pie del alta y del correo de accesos (D56) y la página de arrepentimiento del 7. Queda en el `README.md`. **Por qué:** la
Resolución 424/2020 pide el botón desde la primera pantalla y sin registrarse; que las tres piezas las mire la misma persona evita
que digan cosas distintas. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D59: Los menores de la revisión, todos corregidos (2026-12-20)

**Qué**, por hallazgo, con su test en la tarea que se nombra:

| Hallazgo | Corrección | Tarea |
|---|---|---|
| 13 | la dirección del sitio de Axs va en `URLS_DE_RETORNO_PERMITIDAS` del 5; sin ella, `No pudimos iniciar el pago. Escribinos.` | 10 |
| 14 | `cupon` de 6 a 20 caracteres, como los códigos del 5 | 1 |
| 15 | pagar extiende `venceEl` solo si existe; el tope total cuenta solo el origen `sola` | 6, 10 |
| 16 | `pg_advisory_xact_lock` de clave fija alrededor del conteo y la fila; un reintento con el sufijo siguiente si el slug choca | 6 |
| 17 | marca sin letras ni números: el nombre de la persona y, si no, `sitio-<cuatro al azar>` | 2 |
| 18 | el correo de un alta vencida se borra recién cuando todos sus débitos están `cancelado` | 12 |
| 19 | el token de la vista lleva 8 caracteres de la huella de la clave; cambiar la paleta pide un resumen nuevo | 8, 16 |
| 20 | `frame-ancestors 'none'` en `/alta/**`; el marco con `sandbox="allow-scripts allow-same-origin"` | 13, 16 |
| 21 | la huella de la dirección se borra a las 24 horas, en altas y consultas | 12 |
| 22 | `clientas.enAlta`, fuera de «Clientes» y del conteo «Sin suscripción» del 5 hasta que se entregan los accesos | 5, 11, 18 |
| 23 | pasadas 10 consultas en el día, un solo correo diario `consultasDelDia` | 7, 12 |
| 24 | las tres huellas con lectura `() => false` | 5 |
| 25 | la tarea 12 usa una base `axs_verif_*` nueva con datos de las fábricas, no una copia de la de desarrollo | 12 |
| 26 | la tarea 8 arma las altas vencidas y pagadas escribiendo como sistema | 8 |
| 27 | estado `accesosDemorados` a los 10 minutos sin `enviado` | 10, 17 |
| 28 | §10 nombra la bandeja del 5; el pago muestra el correo entero para confirmarlo; sin adaptador, `accesos` sale por la consola solo en desarrollo; CORS sin credenciales y `cms-client` con `credentials: "omit"` | 7, 11, 16 |

**Por qué:** cada uno es barato y cierra una falla concreta. **Cambia lo que recibe el 7** en el hallazgo 14 (`direccionDelAlta` y
`leerParametrosDelAlta` aceptan cupones de 6 a 20) y en el 20 (`frame-ancestors 'none'` en `/alta/**`, que el 7 no tiene que
enmarcar). [Propuesta]

## D60: Volver a abrir la vista previa le cuesta algo al que la abre (precisa D46) (2026-12-20)

**Qué:** una vista previa del alta propia pasa de 24 horas a 7 días solo si, después de los 10 minutos, alguien
la reabre con una prueba de trabajo nueva, cambia la paleta o toca «Pagar». Un pedido del resumen sin prueba
nueva no extiende nada.
**Por qué:** la segunda lectura de la revisión mostró que, con D46 tal como estaba, un bot que pide el resumen
una vez más por vista previa vuelve a tener 7 días y sostiene el tope de 300 igual que antes.
**Costo si está mal:** una persona real que vuelve a mirar su vista previa paga otra prueba de trabajo, de
milisegundos a un par de segundos según qué tan lleno esté el tope.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D61: Un layout raíz por grupo y el enlace de arrepentimiento también en la cabecera (2026-12-20)

Lo pidió la revisión del diseño del proyecto 7 (`docs/auditoria/cambios/2027-01-feat-sitio-de-axs/`, sus D33 y D34).
**Qué:** no hay `app/layout.tsx` común; el 6 hace `app/(marco)/layout.tsx` (raíz, con `PALETA_DE_AXS`, las fuentes,
`CabeceraDeAxs` y `PieDeAxs`), donde viven `/alta/**` y la página `/legales/arrepentimiento` del 7; el 7 hace sus layouts
raíz `(vidriera)` y `(vista-previa)`; el 404 es `app/global-not-found.tsx`. `CabeceraDeAxs` dibuja siempre el enlace al
botón de arrepentimiento, como ya lo hacía `PieDeAxs` (D56), y los dos usan `RUTA_DEL_ARREPENTIMIENTO` (D64 del 5). Cambia
la sección 14 y la tarea 13. **Por qué:** un layout anidado no puede llenar el hueco de una cabecera que dibuja el raíz, la
paleta del raíz en `<html>` dejaría la cabecera clara alrededor de una vidriera oscura, y la vista previa copiada de Casa
Benítez es un layout raíz; la cabecera es lo que está en la primera pantalla, que pide la Resolución 424/2020 (D55 del 5).
**Nota para el 6, sin cambio acá:** `headers()` de `next.config.ts` se calcula al construir; el `frame-src` hacia el dominio
de los sitios, si sale de una variable de entorno, queda fijo en el build. [Propuesta]

## D62: Las rutas del plan, alineadas con D61 (2026-12-20)

Lo pidió la segunda lectura de la revisión del proyecto 7 (`docs/auditoria/cambios/2027-01-feat-sitio-de-axs/`, su D53).
**Qué:** DP8 y los archivos de las tareas 14, 16 y 17 nombran `app/(marco)/layout.tsx`, `app/global-not-found.tsx` y
`app/(marco)/alta/**`, en lugar de `app/layout.tsx`, `app/not-found.tsx` y `app/alta/**`. **Por qué:** D61 ya lo decía,
pero esas listas seguían con los nombres anteriores. No cambia ninguna conducta. [Propuesta]

---

## Puesta al día con el proyecto 5 (2026-12-28)

El plan se escribió el 2026-12-20 contra el código de ese día. El proyecto 5 se implementó después (su expediente, D60 a D96)
y cambió nombres, servicios, reglas de migración, correos y candados. Esta puesta al día compara cada tarea con el código de
`1cf1a7f` y corrige el plan sin cambiar el alcance ni ninguna decisión de Fabricio. El escaneo de choques entre tareas está en
`.superpowers/sdd/tareas-2027-01-feat-alta-con-vista-previa/preflight.md` (fuera de git).

## D63: La rama es `feat/alta-con-vista-previa`, encima de los cobros (2026-12-28)

**Qué:** el proyecto 6 se construye en `feat/alta-con-vista-previa`, creada desde `feat/suscripciones-y-cobros` en `1cf1a7f`;
reemplaza la rama de D42 (`feat/molde-marca-personal`), que ya no es la línea de trabajo. Lo demás de D42 sigue: va después del 5
y los PR se cortan en tramos. Las migraciones del alta van después de `20261228_235500_credenciales_de_mercado_pago`. **Por qué:**
el 5 se cerró en su propia rama y el 6 depende de todo lo que dejó. **Si está mal:** rebasar la rama sobre otra base es una
operación de git, sin cambio de código. [Propuesta]

## D64: Nada del proyecto 5 corre dentro del candado del alta (2026-12-28)

**Qué:** corrige D49 en cómo se toman los candados, sin cambiar lo que protege. El candado del alta (`conCandado(payload,
alta.referencia, ...)`) envuelve solo lecturas y escrituras del alta, su cliente y su sitio, en una transacción corta. Lo que
abre su propia transacción o llama a Mercado Pago (`iniciarSuscripcion`, `descartarSuscripcionPendiente`,
`informarTransferencia`) corre **después** de confirmar, fuera del candado:

- **Pagar**, en tres pasos. (1) Con el candado: relee el alta, comprueba la vigencia, las condiciones, el cupón (`probarCupon`), el
  tope de intentos y si hace falta descartar la suscripción anterior (lee la suscripción y sus cobros); guarda el correo, las
  condiciones y el intento, pasa a `pagando` y extiende `venceEl` (D37). Confirma. (2) Sin candado: si corresponde, B3; después
  `iniciarSuscripcion`. (3) Con el candado: guarda `suscripcion`. Como el paso 1 deja `venceEl` en el futuro, ninguna limpieza
  vence el alta mientras corre el paso 2: la garantía de D49 (nunca una suscripción de un cliente borrado) sale del paso 1.
- **Vencer**, en tres pasos. (1) Con el candado: relee, comprueba que sigue vencida, `sola` y sin tocar por Axs. Sin suscripción
  viva del cliente, borra y vence en esa misma transacción. Con una, escribe `venciendoDesde` y confirma. (2) Sin candado: B3.
  (3) Con el candado: relee; si B3 descartó, borra, anonimiza y vence; si B3 se negó, borra `venciendoDesde` y anota
  `saltadaPorque`; si el alta ya no está en `vistaPrevia` ni `pagando` (el pago entró), no hace nada. Una corrida que murió entre
  pasos deja `venciendoDesde`: la siguiente retoma desde el paso 2 (una suscripción ya `dadaDeBaja` con `motivoDeBaja:
  "descartada"` cuenta como descartada).
- **Informar la transferencia:** con el candado, comprueba el alta y lee el `cobroId`; después, sin candado,
  `informarTransferencia` como sistema y `entregarSucesos` (así sale el correo `transferenciaInformada` a Axs, como en las rutas
  del 5).
- Mientras `venciendoDesde` está escrito, las rutas de la clave responden como a un alta vencida, y «Extender», «Enlace nuevo» y
  «Cambiar el correo» del panel se niegan.

`altas` suma el campo `venciendoDesde` (fecha, solo el sistema). El oyente de accesos busca el alta por el cliente de la
suscripción (no por `alta.suscripcion`, que el paso 3 de pagar puede no haber escrito) y se registra como el de los correos del 5
(`globalThis`, una vez por proceso). **Por qué:** el 5 fija que nunca se llama al proveedor dentro de un candado (su D49 y su
`candado.ts`), y cada `conCandado` toma una conexión del pool (10 por omisión): anidar uno dentro de otro deja una conexión tomada
mientras espera otra, y diez pedidos a la vez sobre la misma clave (permitidos por el límite de 30 por minuto) agotan el pool y
traban el CMS entero. **Si está mal:** un alta puede gastar un intento de pago aunque Mercado Pago no responda en el paso 2; el
costo es que la persona llegue antes al tope de tres. [Propuesta]

## D65: La guarda de B3 y el contador de cupones siguen pendientes y quedan en la tarea 9 (2026-12-28)

**Qué:** comprobado en el código: `comprobarQueSeDescarta` de `iniciarSuscripcion.ts` mira solo los cobros aprobados (el
comentario de `descartarSuscripcionPendiente` dice que la guarda de D63 del 5 la suma el proyecto 6), y el contador de los 200
cupones fallidos por hora vive dentro de `app/api/cobros/cotizar/route.ts` (`CLAVE_DE_CUPONES_FALLIDOS`, reservado antes de todo
`await`). La tarea 9 suma la guarda con un mensaje propio exportado y saca el contador a
`apps/cms/src/cobros/servicios/cuponesFallidos.ts`, que usan la ruta de `cotizar` (sin cambiar lo que responde) y `probarCupon`.
No existe `cobros/servicios/cupones.ts` ni `tests/integracion/cobros/cotizar.test.ts`: los tests del 5 son
`iniciar-suscripcion.test.ts` y `precios-y-cotizar.test.ts`. **Por qué:** el plan dejaba las dos cosas condicionales. [Propuesta]

## D66: El enlace de arrepentimiento de los correos del alta es el pie del 5, no una marca (2026-12-28)

**Qué:** corrige D56 en lo de los correos. Los correos `accesos` y `transferenciaRechazadaDelAlta` llevan al final
`pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento())` de `cobros/textos.ts` y `cobros/servicios/avisar.ts`, puesto por
quien manda el correo; ningún texto editable lleva `{arrepentimiento}`. Sin `URL_DEL_SITIO_DE_AXS` (o sin `https://`), el correo
no sale y el envío queda `fallido`. Lo del pie del sitio (`PieDeAxs` y `CabeceraDeAxs`) no cambia. **Por qué:** el 5 decidió que
el pie lo agrega quien manda, «así nadie lo saca al editar un texto» (su D82, punto 5); una marca en el texto se podía borrar
desde el panel. [Propuesta]

## D67: Sin adaptador de correo, ningún entorno manda los accesos (2026-12-28)

**Qué:** corrige D59 (hallazgo 28) y la sección 10. `CorreoDePayload` del 5 devuelve `noSalio` con el adaptador de la consola en
cualquier entorno y no escribe nada del correo (su D82, nota b). `entregarAccesos` y `reintentarAccesos` pasan `noSalio` a
`envio: fallido`, en desarrollo también: la provisoria nunca llega a un registro. Para probar a mano en desarrollo, Axs usa
«Restablecer» del panel sobre la persona creada. **Por qué:** el plan suponía que en desarrollo Payload escribía el correo en la
consola; el 5 lo cerró porque la consola lleva el destinatario. **Si está mal:** sumar un adaptador de desarrollo es del
proyecto 8. [Propuesta]

## D68: El correo de transferencia rechazada del 5 no sale para un cliente en alta (2026-12-28)

**Qué:** el oyente de correos del 5 manda `transferenciaRechazada` al `correoDelPagador` de la suscripción (su D82, punto 4), con
un enlace al panel, que la persona del alta todavía no tiene. Para un cliente con `enAlta`, `correoDelSuceso` de
`cobros/servicios/avisar.ts` no arma ese correo: lo reemplaza `transferenciaRechazadaDelAlta` (D51), con el enlace al alta. Los
demás correos del 5 al pagador siguen saliendo: con el primer pago llegan `pagoRecibido` (del 5) y `accesos` (del alta), dos
correos distintos. `altas:avanzar` sigue encontrando el rechazo por el cobro, como dice la sección 9; el suceso
`transferenciaRechazada` del 5 existe y podría reemplazar esa búsqueda más adelante. **Por qué:** sin esto la persona recibe dos
correos por el mismo rechazo y uno la manda a un panel donde no puede entrar. **Si está mal:** sacar la excepción es una línea, y
la persona recibe los dos. [Decidido por Axs el 2026-12-28, a confirmar por Fabricio]

## D69: La ruta pública que crea un alta es `POST /api/altas/nueva` (2026-12-28)

**Qué:** cambia `POST /api/altas` de la sección 15 y de la tarea 7. **Por qué:** la colección `altas` tiene su REST de Payload
en `/api/altas` (`app/(payload)/api/[...slug]`), y un `app/api/altas/route.ts` le gana por ser estático: `GET /api/altas`
respondería 405 y el `POST` del REST caería en el formulario público. Los demás caminos (`opciones`, `actual`, `estado/...`,
`panel/...`) no chocan: los ids del REST son números. El 5 hace lo mismo con `cobros`: nada en `app/api/cobros/route.ts`.
[Propuesta]

## D70: El contrato del alta en `cms-client` se parte como el de cobros (2026-12-28)

**Qué:** en lugar de `packages/cms-client/src/alta.ts`, dos archivos: `src/alta/claves.ts` (sin Zod: `OPCIONES_DE_COLOR`,
`ESTADOS_DEL_ALTA`, `paletaMasCercana`, `leerParametrosDelAlta`, `direccionDelAlta`, `resolverDesafio`), que reexporta
`src/catalogo/claves.ts` (la entrada `@axs/cms-client/claves`), y `src/alta/index.ts` (los esquemas con Zod y las funciones que
llaman al CMS), que reexporta `src/index.ts`. Tests: `tests/alta-claves.test.ts` y `tests/alta.test.ts`, como
`cobros-claves.test.ts` y `cobros.test.ts`. El tipo del plan es `ClaveDePlan` (no `ClavePlan`). **Por qué:** es la forma que el 5
fijó (M9): el panel y el navegador importan `claves` y no tienen que cargar Zod. [Propuesta]

## D71: Las migraciones del alta: nombres, orden y la tanda (2026-12-28)

**Qué:** tres migraciones, todas después de `20261228_235500_credenciales_de_mercado_pago`: `<fecha>_permisos_de_altas_valores`
(tarea 3), `<fecha>_parametros_de_altas` (tarea 4) y `<fecha>_coleccion_de_altas` (tarea 5). Ninguna se llama `_altas` a secas:
`migracionesEntre` de `tests/soporte/migraciones.ts` busca por final del nombre, y `_altas` también es el final de
`_parametros_altas`. Cada una entra en la tanda, como pide D66 del 5: su `down()` empieza con `comprobarQueLaTandaPuedeBajar`, su
negativa va primera en `NEGATIVAS` de `lib/tandaDeMigraciones.ts`, tiene su par de tests (`migracion-<nombre>.test.ts` y
`migracion-<nombre>-sin-la-tanda.test.ts`) y se suma a los tramos de los tests que hoy nombran la última migración (`grep -rln
credenciales_de_mercado_pago apps/cms/tests` da 27 archivos el 2026-12-28; cada tarea suma la suya arriba de esa lista). **Por qué:**
el plan nombraba cuatro tests de conteo y ninguna tanda; el 5 tocó unos veinte archivos de tests por migración. **Si está mal:**
la suite falla en el test que falte, sin daño en la base. [Propuesta]

## D72: Lo que el alta reusa en lugar de copiar (2026-12-28)

**Qué:** el código del 5 ya tiene piezas que el plan mandaba escribir de nuevo. Cada tarea usa la existente o la saca a un lugar
común sin cambiar su conducta:

- **CORS** (tarea 7): `cabecerasDeCors` y `conCabeceras` salen de `app/api/cobros/arrepentimiento/route.ts` a
  `apps/cms/src/lib/cors.ts`, con los métodos y las cabeceras como argumento; el origen, de `origenDelSitioDeAxs()` del 5. No se
  crea `apps/cms/src/altas/cors.ts`.
- **Correos** (tareas 4, 7, 11 y 12): `completarMarcas` de `cobros/textos.ts` pasa a aceptar cualquier marca (hoy su tipo son las
  de cobros), y el alta usa `marcasDe`, `primeraMarcaDesconocida` y `mensajeDeMarcaDesconocida`; no se crea `marcas.ts`. La reserva,
  el envío y la marca `noSalio` de `avisar` salen a `mandarUnaVez` (exportada de `avisar.ts`), que el alta usa con tipos
  `altas.<correo>` en `avisos-enviados`: así salen «una vez por día» (`topeDeVistasPrevias`, `consultasDelDia`) y «una vez por
  cobro» (`transferenciaRechazadaDelAlta`).
- **Parámetros** (tarea 4): el grupo `altas` usa el armado de los de cobros (`campoNumericoDeCobros` y `campoDeCorreo`,
  generalizados a recibir el parámetro, las marcas y el valor inicial).
- **Borrar el contenido** (tarea 12): el borrado del sitio, sus versiones, los productos y los archivos de `borrarContenido` del 5
  (con `db.deleteMany` y los archivos del disco después de confirmar, su M13) sale a una función sin la regla de quién opera, que
  usan `borrarContenido` y `vencerAlta`.
- **El candado de la corrida** (tarea 12): el `pg_try_advisory_lock` de sesión de `conciliar` sale a `candado.ts` como
  `conCandadoDeLaCorrida(payload, clave, fn)`; `altas:avanzar` lo toma con `altas:avanzar` y responde como `conciliar` si otra
  corrida lo tiene.
- **El comando** (tarea 12): `ahoraDeLaCorrida`, `manejoDeLaBase` y `motivoParaNoArrancar` de `scripts/`.
- **El tope total** (tarea 6): `tomarOtroCandado(r, "altas:tope")` dentro de la transacción de `crearAlta`, no un SQL propio.
- **Rutas** (tareas 7, 8 y 10): `respuestaDeDemasiadasSolicitudes` de `cobros/servicios/limites.ts` y `leerCuerpoConTope` de
  `cms-client`. La advertencia sin `PROXIES_DE_CONFIANZA` ya la deja `advertirSiNoHayProxiesDeConfianza` del 5 al arrancar:
  la tarea 7 no suma otra. `direccionParaElAlta` devuelve `null` cuando `direccionDeConfianza` devuelve `CLAVE_PARA_TODOS`.
- **La vista en la aplicación genérica** (tarea 15): `components/VistaDelBorrador.tsx`, y el origen del sitio de Axs con una
  función hermana de `origenDelPanel` en `packages/secciones/src/vistaPrevia/panel.ts`. El registro de `next.config.ts` ya ignora
  todo `/vista-previa...`: la tarea 15 no lo cambia, lo fija con un test.
- **Firmas con etiqueta** (tareas 2, 6 y 8): un solo módulo del alta, `altas/dominio/firma.ts` (clave derivada por etiqueta,
  firmar, leer con `timingSafeEqual`), que usan el desafío, el token de la vista y las huellas. `secciones/vistaPrevia/token.ts`
  no se toca.

**Por qué:** copiar cualquiera de estas piezas es lógica duplicada que una revisión rechaza, y dos copias de una regla de
seguridad (CORS, M13, el candado) se separan con el tiempo. **Si está mal:** cada extracción tiene los tests del 5 que la cubren;
si alguno cambia de resultado, se vuelve a la copia. [Propuesta]

## D73: Cambiar el correo de una persona deja una entrada propia en el registro de accesos (2026-12-28)

**Qué:** el registro de cambios de acceso no anota hoy un cambio de correo («cambiar solo el correo no deja nada»,
`registrarCambioDePersona`), y `AccionDeRegistro` no tiene un valor para eso. «Cambiar el correo» después de entregar (D53) suma
la acción `correoDePersona`: su valor del enumerado va en la migración de valores de la tarea 3 (junto con los permisos) y su uso
y su frase (`panel/frasesDelRegistro.ts`) en la tarea 18. El `down()` de esa migración se niega si alguna entrada la usa.
**Por qué:** D53 pide anotarlo con `anotarCambio`, y sin el valor la llamada no compila. [Propuesta]

## D74: Las direcciones del panel que enlazan los correos se declaran antes que sus vistas (2026-12-28)

**Qué:** `RUTA_DE_ALTAS`, la de la ficha de un alta y `RUTA_DE_PRIMEROS_PASOS` se declaran en `apps/cms/src/panel/rutas.ts` en la
tarea 4, con los textos de los correos. **Por qué:** `{ficha}` (de `consultaRecibida` y `altaPagada`, tareas 7 y 11) y
`{primerosPasos}` (de `accesos`, tarea 11) se arman antes de que existan las vistas (tareas 18 y 19). [Propuesta]

## D75: La prueba en el navegador y la dirección de vuelta https (2026-12-28)

**Qué:** `urlDeRetornoPermitida` del 5 (su D60) acepta solo `https://`. El alta arma la vuelta con `URL_DEL_SITIO_DE_AXS`, que en
desarrollo es `http://localhost:3106`: ahí `iniciarSuscripcion` rechaza la vuelta y el pago responde `No pudimos iniciar el pago.
Escribinos.` Los tests de integración ponen las dos variables con `https://`. En el paso 3 de la tarea 20, el sitio de Axs corre
con `next dev --experimental-https` si funciona sin instalar nada nuevo; si no, el recorrido en el navegador llega hasta «Pagar»
y el pago lo cubre el test de punta a punta. La regla https del 5 no se cambia. **Por qué:** sin esto la tarea 20 pedía un paso
que el código no deja hacer. **Si está mal:** aceptar `http://localhost` en la vuelta fuera de producción es un cambio en la regla
del 5, que decide Fabricio. [Decidido por Axs el 2026-12-28, a confirmar por Fabricio]

## D76: Los datos de los tests del alta salen de `crearAlta` (2026-12-28)

**Qué:** `crearClienta` de `tests/soporte/fabricas.ts` le da a cada cliente una cortesía (D66 del 5). Un alta armada con esa
fábrica sería «tocada por Axs» para la limpieza (D50) y tendría servicio. Los tests del alta crean el cliente con `crearAlta` y
usan `crearCortesia` solo en el caso que la prueba. Las fábricas de personas (`crearDuena`, `crearAdministradorAxs`) se usan como
siempre. **Por qué:** sin esto los tests de la tarea 12 pasan por la razón equivocada. [Propuesta]

## D77: Nombres y detalles que cambiaron en el código (2026-12-28)

**Qué:** el plan usa ahora los del código de `1cf1a7f`:

- `exigirVista` vive en `panel/vistas/exigirVista.ts`; el conteo «Sin suscripción» es `clientesSinSuscripcion` de
  `panel/datos/cobros.ts`; la lista «Clientes», `clientasDeLaLista` de `panel/datos/personasYClientas.ts`.
- `horasDeUnLinkDePago` se lee con `diasDeCobros(req)`; `datosDeTransferencia(req)` y `correoDeAvisosDeAxs(req)` existen con esos
  nombres. `nuevaReferencia()` está en `cobros/dominio/dinero.ts`.
- `armarVistaPrevia` está en la línea 251 de `leerBorrador.ts`.
- `aplicarClaveProvisoria(req, idPersona)` toma la hora de `new Date()`: la tarea 11 le suma `opciones?: { horas?: number; ahora?:
  Date }` para que los tests con el reloj de cobros midan el vencimiento.
- `informarTransferencia` del 5 no cambia nada si se informa otra vez el mismo texto y rechaza otro texto con su mensaje: «Ya
  transferí» dos veces con el mismo texto responde igual las dos; con otro texto, `Ya nos avisaste de esta transferencia.`
- Un choque del índice único deja abortada la transacción de Postgres: el reintento de `crearAlta` con el sufijo siguiente es una
  transacción nueva entera (con el candado del tope otra vez).
- `apps/cms/README.md` no existe: los comandos se documentan en `docs/arquitectura/overview.md`, como `cobros:avanzar`.
- `altas/dominio/direccion.ts` se llama `direccionDelSitio.ts`: «dirección» ya nombra la de la persona en
  `cobros/servicios/direccion.ts`, y `direccionParaElAlta` vive en `altas/servicios/limites.ts`.

**Por qué:** el plan pedía anotar cada nombre que no coincidiera. [Propuesta]

## D78: Cómo quedó la vista previa del alta en el CMS (2026-12-29)

**Qué:** al escribir la tarea 8 hubo que fijar lo que el plan dejaba abierto o que el código pedía distinto:

- `conElAlta(payload, clave, ahora, fn, ruta?)` devuelve `{ estado: "vigente", valor } | { estado: "noVale" } | { estado: "demasiadas",
  reiniciaEn }`, no el valor a secas: la ruta traduce `noVale` al 404 de siempre y `demasiadas` al 429. El límite por minuto de la
  clave (`actual` 30, `paleta` 10; la vista, 120 por alta) se cuenta **después** de saber que la clave existe y antes de tomar el
  candado: una clave que no existe no crea ningún contador, porque el limitador purga todo el mapa en cada pedido y un chorro de
  claves inventadas lo volvería caro.
- Una prueba de trabajo **nueva** (D60) es la que `verificarSolucion` acepta, cuyo desafío no figura como `huellaDelDesafio` de ninguna
  alta o consulta y que no reabrió ya otra vista previa. Lo último se guarda en memoria del proceso (`globalThis`, como el limitador y
  la compuerta) por las 2 horas que vale el desafío, en `altas/servicios/pruebasGastadas.ts`, que **también usan `crearAlta` y
  `guardarConsulta`**: cada camino **reserva** la prueba antes de hacer nada (mirar y marcar es un solo paso síncrono, así dos pedidos a
  la vez con la misma no la aceptan los dos), la **confirma** al terminar y la **suelta** si lo rechazaron, falló o se deshizo. Una
  prueba vale una vez para crear, consultar o reabrir, y una que reabrió una vista previa no sirve después para crear otra. Entre dos
  procesos no hay reserva (la memoria es de cada uno): el diseño no tiene dónde guardarlo sin una migración, y sin esto una prueba
  resuelta una vez reabriría todas las vistas previas de un bot. Reiniciar el proceso la olvida; el desafío vence a las 2 horas de
  todos modos. Si Fabricio prefiere guardarla, es una columna en `altas` y su migración.
- `leerVistaPreviaDelAlta(payload, sitioId, clientaId, ahora)` lleva el cliente del alta: lee sin acceso, y sin comprobar que el sitio
  sea de ese cliente un sitio de otro saldría por esta función. Sin avisos ni advertencias porque `armarVistaPrevia` recibe un
  `sinAvisos` y no los calcula (no se arman y se descartan).
- El resumen devuelve el `correo` solo en el origen `axs` (el que cargó Axs); en el origen `sola` es siempre `null`, también después
  de «Pagar»: quien tiene la clave ya lo escribió, y la pantalla no lo necesita de vuelta.
- `GET actual` y `POST actual/paleta` contestan `OPTIONS` con el CORS del sitio de Axs. El de `actual` permite además las dos cabeceras
  de la prueba de trabajo (`X-Desafio-Del-Alta`, `X-Solucion-Del-Alta`): la página puede pedir el resumen desde el navegador, con la
  prueba que resolvió su Web Worker. Las rutas del formulario siguen con las suyas. `vista-previa` la lee el servidor de la aplicación
  genérica y no lleva CORS.
- Las cabeceras, la forma de la clave (`FORMA_DE_LA_CLAVE_DEL_ALTA`) y `CLAVES_DE_PALETA_DEL_ALTA` están en
  `packages/cms-client/src/alta/claves.ts`, por la entrada liviana: el CMS y los sitios usan los mismos nombres.
- `logging.incomingRequests.ignore` de `apps/cms/next.config.ts` ignora todo `/api/altas` (D54), no solo las rutas de la clave: las
  del formulario no llevan datos en la dirección, pero ninguna del alta tiene por qué escribirse.

**Por qué:** cada punto cierra algo que la revisión nombra (Foco 1, Foco 2) o que el código no dejaba hacer como decía el plan.
[Propuesta]

## D79: Cómo quedó la entrega de los accesos (2026-12-29)

**Qué:** al escribir la tarea 11 hubo que fijar lo que el plan dejaba abierto:

- **Tope de reintentos.** `altas/dominio/tokenDeVista.ts` suma `INTENTOS_DE_ACCESOS_MAXIMOS = 5` (la entrega cuenta como el primero). Sin
  tope, un correo que no sale nunca (sin adaptador, D67) cambiaría la provisoria de la persona en cada corrida de `altas:avanzar` para
  siempre. `necesitaReintento(alta, ahora)` dice cuándo el sistema reintenta (`fallido`, o `pendiente` hace más de 10 minutos, con una
  persona creada y menos de cinco intentos); «Reenviar accesos» del panel (`reintentarAccesos` con `quien`) no lo cuenta ni mira `envio`.
- **`entregadosEn` es la hora del último intento.** El reloj de los 10 minutos de un envío `pendiente` sale de ahí, y cada reintento lo
  renueva; la guarda de «una sola vez» sigue siendo que esté escrito. El historial del alta suma una entrada por reintento
  (`anotarEnElHistorial`, sin cambio de estado).
- **`clientas.enAlta` se apaga en la misma transacción que pasa el alta a `pagada`** (paso 1), no después del correo: si el proceso muere
  entre la confirmación y el correo, el cliente no queda pagado y todavía «en alta». También con `correoEnUso`: el cliente pagó.
- **`correoEnUso` no escribe `entregadosEn`:** no se entregó nada, y si Axs cambia el correo del alta, la próxima corrida crea la
  persona. Una segunda corrida con el mismo correo en uso no cambia nada ni manda otro `altaPagada` (una fila por alta).
- **Un envío que vuelve tarde no pisa a un reintento:** el paso 3 solo escribe `envio` si `intentos` sigue siendo el del intento que mandó
  el correo.
- **Lo que no se registra.** El log de un error de envío lleva solo el nombre del error (el mensaje de un adaptador puede traer el
  destinatario); sin `URL_DEL_SITIO_DE_AXS` el correo no se intenta, no reserva fila y deja una línea sin datos.
- `reintentarAccesos` devuelve `fallido` también cuando no había nada que reenviar (sin persona, o el sistema ya llegó al tope);
  quien decide es `necesitaReintento`. `ETIQUETAS_DE_ORIGEN` y `ETIQUETAS_DE_RUBRO` de `collections/Altas.ts` se exportan: el correo
  `altaPagada` dice el origen y el rubro con las mismas palabras que el panel.

**Por qué:** cada punto cierra algo del Foco 3 o del Foco 7, o que el código no dejaba hacer como decía el plan. **Si está mal:** el
tope es una constante; el momento de apagar `enAlta` es una línea. [Propuesta]

## D80: Cómo quedó `altas:avanzar` (2026-12-29)

**Qué:** al escribir la tarea 12 hubo que fijar lo que el plan dejaba abierto:

- **Dos archivos.** `vencerAlta` vive en `altas/servicios/vencer.ts` y `avanzarAltas` con `avisarTransferenciasRechazadas` en
  `altas/servicios/avanzar.ts` (el comando, en `scripts/altas/avanzar.ts`): juntos pasaban de las 700 líneas.
- **Un resultado más: `vigente`.** `vencerAlta` devuelve también `"vigente"` cuando, releída bajo el candado, el alta ya no corresponde
  (su `venceEl` se extendió, o es de Axs y no vence sola). No es una falla ni un salto: la corrida no cuenta nada. Un alta pagada
  responde `{ salteada: "pagoEnCurso" }` y una que ya estaba vencida o descartada responde su estado.
- **El orden de la corrida cambia el de la sección 13:** primero las transferencias rechazadas, después las vencidas. Un alta cuyo rechazo
  todavía no se avisó recibe su plazo nuevo antes de que la limpieza la mire; al revés, la limpieza podía vencerla sin que la persona
  supiera que podía volver a pagar.
- **Cliente borrado o anonimizado.** Con una suscripción que armó el alta (la de ahora o una que se descartó al cambiar de idea) el
  cliente se anonimiza (`Vista previa vencida`, `vencida-<referencia>`, o `descartada-` si la descartó Axs); sin ninguna, se borra con los
  hooks de `clientas`, que se niegan ante un cobro, un débito vivo o sucesos sin entregar. Una cortesía no es nunca del alta. Un cliente que
  ya no está `enAlta` pagó: la limpieza no lo toca, tampoco «Descartar».
- **«Descartar» (`descartadaPor`).** No mira el plazo, el origen ni lo que Axs tocó, pero tampoco anonimiza por encima de una persona o
  de una suscripción ajena: con una suscripción del alta y alguna de las dos, responde `tocadaPorAxs` y Axs usa «Borrar el contenido» del 5,
  que cierra los débitos como corresponde. Sin suscripción del alta, borra al cliente y sus hooks se ocupan de la cortesía y de las personas.
- **Pago que entra a mitad de la limpieza.** Si B3 se niega por un cobro aprobado (o la suscripción ya está activa), no se borra nada, se
  quita `venciendoDesde` y, como la suscripción estaba activa sin accesos, se entregan (`entregarAccesos`), afuera de todo candado.
- **El WhatsApp** se borra junto con el nombre y la marca; el correo, cuando ningún débito siga sin cancelar (D59).
- **`consultasDelDia`:** un correo por día de Argentina con todas las consultas del día (cuenta y quién escribió), la primera corrida
  después de pasar `consultasPorDiaSinAgrupar`. Las que lleguen después de ese correo quedan en «Consultas» del panel.
- **Las consultas del genérico** (las que deja quien quería el alta con ella cerrada, estado `consulta` o `contactada`, sin cliente) se
  borran como las del a medida: el hook de `altas` solo dejaba borrar el plan `aMedida`, y esas filas quedaban para siempre.
- **El 5, sin cambiar su conducta:** `borrarElContenidoDelCliente`, `dejarLaRevisionDeLosArchivos` y `borrarLosArchivosYCerrarLaRevision`
  salen de `borrarContenido.ts` (la regla de quién opera y el borrado de las personas siguen ahí); `conCandadoDeLaCorrida(payload, clave,
  fn)` sale de `conciliar` a `candado.ts` y devuelve `{ tomado, resultado }`; `correoDelSuceso` no arma `transferenciaRechazada` para un
  cliente `enAlta` (D68).

**Por qué:** cada punto cierra algo del Foco 4, 9 o 3, o que el código no dejaba hacer como decía el plan. **Si está mal:** `vigente` es
una palabra del resultado; el orden de la corrida son dos líneas; la excepción del D68 es una línea. [Propuesta]

## D81: Ronda 1 de la tarea 12: lo que es de Axs, el correo de las consultas y el orden de los candados (2026-12-29)

**Qué:** la revisión de `altas:avanzar` cambió cuatro cosas de D80.
- **Qué suscripción es del alta.** Una cortesía nunca; la de `alta.suscripcion` siempre; y las que `pagar` armó y todavía no guardó, o que se
  descartaron al cambiar de idea, solo si el alta ya estaba `pagando` y la suscripción es a nombre del correo del alta. En `vistaPrevia`
  toda suscripción del cliente la armó Axs (por ejemplo desde «Cobros»): `tocadaPorAxs`, la limpieza no la descarta ni borra nada (D50).
- **`consultasDelDia` mira el día cerrado.** La primera corrida después de la medianoche manda **un** correo por el día anterior, con las
  consultas que pasaron de `consultasPorDiaSinAgrupar` (las primeras ya salieron solas) y las que llegaron tarde. Mira hasta tres días para
  atrás, para que un comando caído no pierda un día. Reemplaza lo de D80. El texto inicial del correo dice «Hoy llegaron…»: es un parámetro
  que Axs puede cambiar; ajustarlo a «ayer» pide cambiar el valor inicial.
- **Los accesos solo con la suscripción paga.** Si B3 se niega y la suscripción no está paga (o terminó por otro motivo), no se entregan accesos.
- **El candado `alta:<cliente>`** se toma en los pasos 1 y 3, después del del alta y antes de leer, como `borrarContenido`.

**Por qué:** la limpieza borra datos, y lo que no se puede probar que es del alta se trata como de Axs. **Si está mal:** cada punto es una
condición o una línea. [Propuesta]

## D82: Cómo quedó `/alta` en el sitio de Axs (2026-12-29)

**Qué:** al escribir la tarea 14 hubo que fijar lo que el plan dejaba abierto.

- **La prueba de trabajo se midió y se aceleró.** `resolverDesafio` hacía un `await crypto.subtle.digest` por intento: en Node, unas 150.000
  cuentas por segundo, es decir unos 7 s de media y 16 s en el percentil 90 con 20 bits. Ahora resume en lotes de 256 con `Promise.all`
  y recorre cada lote en orden, así que da el mismo número que antes (un test lo compara con la búsqueda de a uno, cruzando el borde de
  un lote): unas 370.000 por segundo en Node (2,5 veces). **En el Chromium de Playwright, dentro de un worker:** 16 bits, media 128 ms,
  p90 343 ms; 18 bits, media 538 ms, p90 1,1 s; 20 bits, media 1,9 s, p90 3,9 s, máximo 4,9 s (12 corridas). El `Emulation.setCPUThrottlingRate`
  de Playwright **no alcanza a los workers** (las corridas con la CPU 4 veces más lenta no se movieron), así que el «4 veces más lenta» es
  la cuenta: 16 bits, media 0,5 s y p90 1,4 s (el tope de 5 s); 20 bits, media 7,7 s y p90 15,6 s (el tope de 30 s). **No se baja el
  escalón** (DP4). Con la página en 4 veces más lenta, el hilo de la página nunca se paró más de 26 ms entre fotogramas mientras el
  worker buscaba 20 bits.
- **El desafío se espera 3,2 s como mínimo** desde que llega: el CMS rechaza una solución a menos de 3 s de emitida (`MINIMO_DEL_DESAFIO_MS`),
  y quien contesta con el rubro ya elegido puede llegar al último botón antes. El botón dice «Un momento…» mientras no está la solución;
  si la persona lo toca, el pedido queda hecho y sale solo al llegar. Lo que sale es lo que se ve en ese momento, no lo que se veía al tocar.
- **Cada rechazo pide un desafío nuevo** (cada uno vale una vez). Qué se le dice a la persona lo decide una sola función
  (`lib/alta/rechazos.ts`): un campo que el CMS no acepta la devuelve a su paso; el 403 y el 429 sin `Retry-After` (alta cerrada, tope
  total) pasan al formulario de consulta con lo contestado; el 429 con `Retry-After` dice cuánto esperar con texto propio; el 400
  anti-bots y el 503 `ocupado` muestran el texto del CMS; un 500, un 413 o la red, el texto de la aplicación, nunca el del servidor.
- **Si el CMS no responde, la página responde 500, no 503.** Una página de Next no puede fijar su estado; la que falla en el servidor
  se dibuja con `error.tsx` (el texto de la aplicación y «Probar de nuevo», con el marco y el botón de arrepentimiento). Sin JavaScript
  se ve en blanco. Si hace falta el 503 de verdad, es un manejador de ruta o el proxy inverso del proyecto 8.
- **`/alta` sin plan es una lista de enlaces**, no un paso del cliente: los dos planes de `obtenerPrecios` con `/alta?plan=...`, que
  conserva la periodicidad y el cupón. Funciona sin JavaScript y un enlace de una publicidad puede ir directo a uno. La consulta lleva
  el WhatsApp (opcional); las cuatro preguntas del alta, nunca.
- **`noindex`:** el `robots` del layout de `alta/` (que la página `/alta` levanta para sí) y un `X-Robots-Tag: noindex, nofollow` en
  `next.config.ts` para `/alta/:path+`, que cubre también lo que no es una página (el manejador de `abrir`).
- **La cookie `axs_alta`** solo se muestra si tiene la forma de una clave; no se le pregunta al CMS si sigue viva (la pantalla de la
  tarea 16 dice «Este enlace venció o no existe.» si no).
- **`a { color: inherit }` pasa a `@layer base`.** Sin capa le ganaba a toda utilidad de Tailwind: el botón azul quedaba con texto oscuro y
  el enlace de arrepentimiento de la cabecera, sin el color del acento.

**Por qué:** cada punto cierra algo de la tarea 14 o del Foco 5. **Si está mal:** el lote es una constante; la espera mínima, otra;
el 503 es el único punto que pide cambiar de mecanismo. [Propuesta]

**D82, ronda 1 de la revisión (2026-12-29):**
- **Con el CMS caído `/alta` responde 200, no 503, y no se indexa.** Una página de Next no puede fijar un 503; en lugar del `error.tsx` (500,
  en blanco sin JavaScript) la página dibuja el aviso «No pudimos cargar esta página.» con «Probar de nuevo» en el servidor, dentro del marco
  (`NoDisponible`), y su `generateMetadata` pone `noindex`. `error.tsx` queda para errores inesperados. Reemplaza el punto del 500 de arriba.
  El 503 de la sección 4 del diseño no se cumple: **a confirmar por Fabricio** (un 503 de verdad es un manejador de ruta o el proxy del 8).
- **Las opciones se guardan 60 s en la memoria del servidor** (`lib/alta/opciones.ts`; lo que el CMS deja guardar): sin eso todas las visitas
  compartían la dirección del servidor de Axs ante el límite de 60 por minuto del CMS, y la 61.ª cerraba la puerta a todas. Una falla no se guarda.
- **Al pasar de las preguntas a la consulta, el foco va al título de la consulta** y el aviso se anuncia en una región `role="status"`
  que ya estaba dibujada antes del cambio.

## D83: La prueba de punta a punta y las reglas rotas a propósito (2026-12-29)

**Qué:** la tarea 20 dejó `apps/cms/tests/integracion/altas/punta-a-punta.test.ts` y esto es lo que se encontró.

- **El test de punta a punta** recorre por las rutas reales el formulario (desafío, prueba de trabajo, crear), el resumen y la vista, el
  cambio de paleta, el pago, el aviso de pago firmado por la ruta de Mercado Pago, los accesos, entrar con la provisoria y elegir otra,
  «Primeros pasos», reemplazar el ejemplo, publicar y el contenido público (200). Hay tres recorridos: tarjeta con cupón, transferencia que
  Axs confirma con `cobros.confirmarTransferencias`, y el alta que arma Axs desde el panel. No registra ningún oyente ni llama a
  `entregarAccesos`: quien crea la cuenta es el oyente que registra `payload.config.ts`. Sin esa línea fallan los cuatro tests del archivo
  (`expected 'pagando' to be 'pagada'`). Para que el correo de accesos salga y se pueda leer, el test reemplaza `payload.email` y
  `payload.sendEmail` de su proceso por un adaptador que guarda cada mensaje (con el de la consola el 5 no manda nada, D67).
- **El paso 3 (navegador) llegó hasta «Pagar»**, como dice D75, sin `--experimental-https`: baja `mkcert` e instala una autoridad certificadora
  local en el llavero de la máquina, un cambio de seguridad que Fabricio no aprobó. Se hizo con el Chromium de Playwright, el CMS en 3101, la
  aplicación genérica en 3102 y el sitio de Axs en 3106, sobre una base `axs_verif_t20` que se borró al terminar. Se vio: el formulario con
  teclado solo y la reducción de movimiento pedida (rubro, nombre, marca, colores), la vista dentro del marco, el cambio de paleta, la
  confirmación del correo y «Pagar», que responde `No pudimos iniciar el pago. Escribinos.` por tarjeta y por transferencia (la vuelta
  `http://` no pasa la regla del 5), la pantalla de la vuelta (`Estamos esperando que se confirme tu pago.`) y «Altas» del panel de Axs con
  las dos vistas previas en `Pagando`. **No se pudo hacer «Restablecer» sobre la persona creada:** sin un pago no nace ninguna (una cortesía
  tampoco la entrega: no anota `suscripcionActivada`), así que el recorrido de la persona entrando al panel lo cubre solo el test de punta a
  punta. Dos cosas del navegador, sin cambios: el marco recorta a la derecha el párrafo de la portada de marca personal con 1440 de ancho
  (`muchas ganas d…`), y en desarrollo Next dibuja su botón de herramientas dentro de la vista.
- **Reglas rotas a propósito** (una por vez, sobre el árbol de trabajo, revertida cada una; `git diff` vacío entre una y otra). Se rompieron 26
  formas de las 22 reglas de la lista; el nombre de cada test que falla está en el informe de la tarea. Dos no las notó ningún test:
  - **La ruta pública de `nueva` mirando la sesión** (con una sesión de Axs saltea las barreras anti-bots): el test de la sesión solo mandaba
    un pedido bueno. Se sumó un test (`con la sesión de una persona de Axs, las barreras anti-bots valen igual…`), visto fallar con la ruptura.
  - **El desafío de un solo uso sin la lectura previa de la huella en la base** (`contar` en `crearAlta`): no cambia nada que se vea. La
    reserva en memoria y el índice único de `huellaDelDesafio` dan el mismo rechazo, y cada una por separado sí la nota un test (sin la
    reserva y sin el índice fallan los suyos). Se deja como una defensa repetida a propósito: es la que vale tras reiniciar el proceso.
- Del plan, dos reglas cambiaron de forma y se rompió la actual: la clave del alta viaja en `X-Clave-Del-Alta` (no en un cuerpo) y el desafío
  se gasta por su huella más la reserva en memoria de `pruebasGastadas.ts` (ya no hay un único índice).

**Por qué:** una prueba de punta a punta que no falla sin el oyente no prueba que esté conectado, y una regla que ningún test nota no está
protegida. **Si está mal:** el recorrido del navegador hasta la persona entrando al panel queda pendiente hasta que el sitio de Axs corra con
`https` (proyecto 8) o el 5 acepte `http://localhost` fuera de producción, que decide Fabricio. [Propuesta]

## D84: Corrección de D83: por qué se queda la lectura previa de la huella del desafío (2026-12-29)

**Qué:** D83 dice que la lectura de la huella del desafío en la base (`contar` en `crearAlta`, la «2a») se queda como «la defensa que vale
tras reiniciar el proceso». La revisión de la tarea 20 mostró que eso es inexacto: después de un reinicio, el índice único de
`huella_del_desafio` por sí solo ya rechaza un desafío reusado. El valor real de la lectura es **rechazar temprano**: antes de
escribir nada y antes de las comprobaciones de `cerrada` y `rubroCerrado`. Sin ella, con la puerta cerrada un desafío reusado
recibiría el 403 `cerrada` y no el 400 anti-bots, y el rechazo llegaría tarde, ya dentro del trabajo de crear. D83 no se edita (este
registro es de solo agregar): vale esta entrada en lo que contradiga. **Por qué:** una regla que se conserva tiene que conservarse por
la razón correcta, o el próximo que la lea la saca creyendo que sobra. **Si está mal:** nada cambia en el código; solo la razón. [Propuesta]

## D85: Límites por minuto, estados HTTP y la compuerta del tope, como quedaron (2026-12-29)

**Qué:** lo que el plan dejaba sin fijar y que las tareas 6, 7 y 10 resolvieron, todo en constantes del código:

- **Límites por minuto** (`altas/servicios/limites.ts`, `LIMITES_POR_MINUTO`): por dirección de confianza y, sin `PROXIES_DE_CONFIANZA`, uno
  solo para todos. `crear` 5 y 30; `consultas` 3 y 30; `desafio` 20 y 200; `opciones` 60 y 600; `pagar` 10 y 60; `transferencia` 10 y 60; `estado`
  60 y 600. Por clave del enlace (`LIMITES_POR_CLAVE`): `actual` 30, `paleta` 10, `vista` 120 por alta, `transferencia` 10 por minuto y `pagar` 5 por
  hora. El límite por clave se cuenta después de saber que la clave existe, para que una clave inventada no cree contadores.
- **Estados HTTP.** Alta cerrada o rubro cerrado: 403 con el texto de «no hay lugar». Tope total: 429 con ese mismo texto. Límite por minuto:
  429 con `Retry-After`. Compuerta llena o espera del candado vencida (`ocupado`): 503 con `Retry-After: 5` y el texto anti-bots. En el pago
  y la transferencia: 409 para lo que cambió el estado (pagada, condiciones que cambiaron, pago en curso, intentos, transferencia ya
  informada o sin transferencia), 400 para un cupón o un dato que no vale, 503 cuando no se pudo iniciar o el proveedor no respondió.
- **La compuerta del tope** (`MAXIMO_EN_LA_COMPUERTA_DEL_TOPE = 8`): cada creación pública espera el candado `altas:tope` y ese candado toma
  una conexión del pool; una ráfaga podía ocuparlas todas y frenar el CMS. Una compuerta en el proceso (en `globalThis`, como el
  limitador) deja pasar de a una, con `lock_timeout` para acotar la espera entre procesos; cuenta 8 en total (una corriendo y siete
  esperando) y el noveno pedido se rechaza al llegar. El mismo riesgo que D64 cerró para el pago.
- **`pagarAlta` devuelve una unión** (`ResultadoDePagar`: `iniciado`, `noVale`, `demasiadas` o un rechazo con su motivo) y la ruta la traduce con la tabla de arriba; el texto de
  «no hay transferencia para avisar» es `MENSAJE_SIN_TRANSFERENCIA_PARA_AVISAR`.

**Por qué:** son ajustes técnicos contra el abuso y la sobrecarga, no decisiones de negocio, así que no son parámetros (regla de
`CLAUDE.md`: los parámetros son lo que cambia sin que cambie el producto). **Si está mal:** cada número es una constante; cambiar un
estado HTTP es una línea de la tabla de `comun.ts`. [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## D86: Las marcas en la memoria del proceso: prueba gastada y pago en vuelo (2026-12-29)

**Qué:** dos marcas viven en la memoria del proceso (`globalThis[Symbol.for(...)]`) y no en la base:

- **Prueba de trabajo gastada** (`altas/servicios/pruebasGastadas.ts`, ya descrita en D78): crear, consultar y reabrir la **reservan**
  antes de hacer nada, la **confirman** al terminar y la **sueltan** si algo falla, así dos pedidos a la vez con la misma prueba no
  la aceptan los dos.
- **Pago en vuelo** (`altas/servicios/pagosEnVuelo.ts`): una reserva de «un inicio de pago en curso por alta». La fase 1 de «Pagar» la
  toma en un paso síncrono; un pedido idéntico mientras está tomada responde como el mismo; uno distinto responde 409 «Ya hay un pago en
  curso. Esperá a que se confirme.»; se suelta al terminar la fase 3 o ante un error. Sin esto dos «Pagar» distintos a la vez pasaban
  el tope de tres intentos, porque la fase 1 solo mira lo guardado. La tabla tiene un tope de 1000 altas.

**Entre procesos** ninguna de las dos cubre: cada proceso tiene su memoria. El desborde queda acotado por el límite por clave de 5 «Pagar»
por hora (D85) y por el índice único de la huella del desafío, y un reinicio las olvida. Se acepta porque guardarlas pide una columna
y una migración. **Por qué:** el desafío vale 2 horas y cada reuso igual exige una vista previa vigente; el cuarto inicio de pago
raro entre procesos cuesta, como mucho, un cobro que B3 cancela. **Si está mal:** una columna en `altas` y su migración, que Fabricio
decide. [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## D87: «Pagar»: cuándo se extiende `venceEl` y qué gasta un intento (2026-12-29)

**Qué:** dos precisiones al diseño, sección 9, que D64 y D52 dejaron abiertas.
- **`venceEl` se extiende solo cuando se emite un link nuevo**, es decir cuando el pedido suma un intento. La razón del diseño («que la
  vista previa no venza antes que su link de pago») solo vale con un link nuevo; así la extensión queda acotada por el tope de 3
  intentos y repetir «Pagar» no corre el vencimiento sin límite.
- **Una negativa del 5 no gasta intento**: el intento se cuenta cuando el 5 inició algo. Esto cambia lo que D64 decía del conteo.
- Dos «Pagar» idénticos seguidos dan un solo débito (D86).

**Por qué:** cierra el Foco 10 sin que un bot que repite «Pagar» mantenga viva una vista previa. **Si está mal:** una vista previa
puede vencer antes que un link viejo; extender en cada pedido es una línea. [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## D88: Lo que el dominio puro decidió sin que el plan lo fijara (tareas 1, 2, 5 y 6) (2026-12-29)

**Qué:**
- **Colores del formulario.** Los hex de las nueve muestras los eligió el implementador (rosa, rojo, naranja, amarillo, verde, celeste, azul,
  violeta, gris) y cada una cae en su paleta: rosa a `lapacho`, verde a `bañado`, celeste y azul a `laguna`, violeta a `iris`. El diseño no
  fija los hex. **Si está mal:** nueve valores. [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]
- **Nombres.** El tipo del estado se llama `ClaveDeEstadoDelAlta` (no `EstadoDelAlta`, que es la respuesta del estado de la vuelta);
  `ESTADOS_DEL_ALTA` entra en la tarea 1 porque D70 lo pone en `alta/claves.ts`.
- **Dificultad del desafío con `<` en los dos límites:** con la ocupación en 0,5 ya es de 18 bits y en 0,8, de 20. El Foco 8 dice «al 50 %
  y al 80 % sube» y, ante la ambigüedad con «hasta el 80 %» de D46, gana lo más estricto contra bots. Más: la ventana del desafío es
  inclusiva (3 s a 2 h), la solución no lleva ceros a la izquierda y un slug repetido recibe `-2` a `-50` y después un sufijo de cuatro letras al azar (`siguienteDireccion` solo reconoce de `-2` a `-50`).
- **La tabla de transiciones** (`transiciones.ts`) la armó la tarea 5 contra el diseño, secciones 6 y 9 a 13: `vistaPrevia` puede pasar directo a
  `pagada` y `contactada` solo a `descartada`. Pasar al mismo estado lanza; para anotar en el historial sin cambiar de estado está
  `anotarEnElHistorial` (D79).
- **El alta pública no guarda el WhatsApp** (origen `sola`): el diseño no lo pide y es un dato personal. Solo la consulta lo lleva.
- **Los rechazos de `crearAlta` son `AltaRechazada`** (`esAltaRechazada`, con `motivo`: `cerrada`, `rubroCerrado`, `topeTotal`,
  `topeDeLaDireccion`, `desafioUsado`, `ocupado`); los mensajes los decide la ruta, no el servicio. `nuevaClave(secreto)` arma la clave y
  `deps?: { reloj }` deja fijar la hora en un test. Las dos rutas guardan el mismo valor en la misma columna única
  (`huellaDelDesafio`): el SHA-256 del texto firmado del desafío, de `huellaDelDesafio(desafio)`. Solo cambia quién calcula el hash:
  `crearAlta` lo calcula por su cuenta y `guardarConsulta` lo recibe ya calculado de la ruta de consultas. El diario por dirección cuenta
  también una consulta descartada como si fuera un alta.

**Por qué:** cada punto cerraba un hueco que el plan no resolvía. **Si está mal:** son constantes y nombres. [Propuesta]

## D89: Parámetros del alta: rubros, registro de cambios y el texto de `consultasDelDia` (2026-12-29)

**Qué:**
- **`rubrosAbiertos` es un `select` con `hasMany`:** en la base es una tabla (`parametros_altas_rubros_abiertos`) y no una columna, y la
  migración de los parámetros la siembra para la fila que ya existe. Exige al menos un rubro.
- **El registro de cambios compara listas por contenido** (`cambiosEntre` en `collections/cobros/registrarParametros.ts`, código del 5):
  con un array el `!==` dejaba una entrada en `cambios-de-parametros` en cada guardado. Los parámetros de cobros no cambian de conducta.
- **Los tests de migración vacían `cambios_de_parametros`** antes de bajar, porque con una entrada la tanda no baja (D52 del 5).
- **Corrección de D81:** D81 dice que el texto inicial del correo `consultasDelDia` dice «Hoy llegaron…». El texto se corrigió en su lugar
  en la migración de los parámetros (la rama no está publicada, así que no hace falta una migración nueva) y ahora dice «Ayer llegaron
  {cantidad} consultas más por el plan a medida…», coherente con que el correo cuenta el día cerrado. Quien ya haya cambiado el parámetro
  no se ve afectado.
- **Los textos iniciales** de las condiciones y de los siete correos son borradores de redacción propia (las condiciones, sin plazos ni
  montos). **Las condiciones las revisa un abogado antes de publicar (D18, D58).** [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

**Por qué:** el array de rubros obligó el cambio del registro y el resumen del día cerrado, el del texto. **Si está mal:** los textos son
parámetros editables sin tocar el código. [Propuesta]

## D90: CORS en `POST /api/cobros/cotizar` y `condiciones.texto` en las opciones (2026-12-29)

**Qué:** para que la pantalla de pago del sitio de Axs (otro origen) funcione, la tarea 16 tocó el CMS en dos puntos.
- **`POST /api/cobros/cotizar`**, que es una ruta del proyecto 5, contesta `OPTIONS` y lleva el CORS del sitio de Axs (`lib/cors.ts`, solo
  `URL_DEL_SITIO_DE_AXS`, sin credenciales), también en 400, 413, 429, 503 y 500, con `Retry-After` legible. Sin esto el navegador no puede
  cotizar desde `/alta`. No cambia lo que la ruta responde.
- **`GET /api/altas/opciones` suma `condiciones.texto`** (el parámetro `altas.condiciones`) y `OpcionesDelAltaSchema` lo exige: de ahí sale la
  página `/alta/condiciones`. Antes solo traía la versión.

**Por qué:** no había otra forma de que el sitio de Axs cotizara ni mostrara las condiciones sin copiarlas a su código (regla: el texto
visible llega del CMS). **Si está mal:** quitar el CORS de cotizar deja la pantalla de pago sin total. [Propuesta]

## D91: Las acciones del panel sobre un alta: lo que quedó (tarea 18) (2026-12-29)

**Qué:**
- **El historial nombra a la persona del panel** como `persona del panel (<id>)`, sin nombre ni correo (un test fija que no lleva `@`):
  en `vencerAlta` con `descartadaPor` y en `reintentarAccesos`, además de las acciones de `panel.ts`. Antes decía solo `persona del panel`.
- **«Descartar» exige `clientas.borrar`** dentro de `vencerAlta` cuando quien descarta no lo tiene y el cliente tiene suscripciones o
  personas: `PermisoDenegado` antes de escribir. Sin suscripción ni personas no hace falta. Es un cambio de la tarea 12 con el default
  seguro, y cierra el Foco 11 (D53).
- **«Reenviar accesos» a quien ya eligió su contraseña** responde 403 con su mensaje y no cambia nada.
- **«Cambiar el correo» de un alta pagada con `correoEnUso`** entrega los accesos al correo nuevo en ese momento (`entregarAccesos`, fuera
  del candado), porque `altas:avanzar` saltea esas altas; un correo nuevo que ya tiene cuenta se rechaza.
- **«Mandar el enlace»** sin la clave arma uno nuevo (el anterior deja de valer); con la clave recién vista en «Nueva alta» manda ese mismo,
  comparado con la huella en tiempo constante. La clave va al CMS solo en `X-Clave-Del-Alta` (D54), no en el cuerpo.
- **La marca `{vence}`** de un alta de Axs, que no vence, dice «día que la pagues» («Vale hasta el día que la pagues»): texto fijo en
  `altas/textos.ts`. **El embudo** son las vistas previas armadas en los últimos 30 días (sin consultas), por cohorte: cuántas hoy están
  pagadas o vencidas, sin importar la fecha del evento.
- **Un cliente `enAlta` no aparece** en «Clientes» ni en «Sin suscripción» del panel.

**Por qué:** cada punto cierra el Foco 11 o algo que el brief pedía de dos maneras. **Si está mal:** son condiciones y textos. [Decidido por
Axs el 2026-12-29, a confirmar por Fabricio] (la marca `{vence}` y la ventana de 30 días del embudo)

## D92: Sitio de Axs: `agentRules: false` y la dirección de los sitios en su servidor (2026-12-29)

**Qué:**
- **`agentRules: false`** en `sites/axs/next.config.ts`: `next dev` escribe un `AGENTS.md` de herramientas en el sitio y, sin la opción,
  deja el árbol sucio. Se desactiva para que el repositorio solo tenga lo que se escribe a propósito.
- **`URL_BASE_DE_VISTA_PREVIA_GENERICOS` es obligatoria en el servidor del sitio de Axs** (la misma variable que arma la dirección de la
  vista en el CMS, `https://{slug}.<dominio>`; en desarrollo `http://{slug}.localhost:3102`). El proxy de `sites/axs/proxy.ts` arma
  `frame-src https://*.<dominio>` de ella en cada pedido a `/alta/**`. Sin la variable, o con una que no sirva, el resultado es
  `frame-src 'none'` y el navegador no dibuja la vista previa dentro del marco: no es un error visible, es un marco vacío. Va con
  `frame-ancestors 'none'`, y la variable la tiene que poner el proyecto 8 en el entorno del servidor del sitio de Axs.

**Por qué:** el dominio de los sitios es del despliegue y no se puede fijar en el build. **Si está mal:** quitar la obligación es cambiar
el valor por defecto de `politicaDeContenidoDelAlta`. [Propuesta]

## D93: La vuelta del pago (`/alta/listo/<referencia>`): el sondeo y lo que dice (tarea 17) (2026-12-29)

**Qué:**
- **El navegador sondea** `GET /api/altas/estado/<referencia>` cada 3 segundos durante 2 minutos y después cada 15; tras un fallo
  espera al menos 15 segundos y respeta un `Retry-After` mayor. **A los 30 minutos deja de preguntar sola** y ofrece «Revisar de nuevo», que
  empieza el ritmo otra vez. Una transferencia puede tardar un día hábil: una pestaña olvidada no consulta para siempre. El texto de
  «Revisar de nuevo» es nuevo.
- **El estado no trae más que `estado` y `correoOculto`**; una referencia que no existe responde como una vencida. Un alta pagada sin el
  correo enviado a los 10 minutos dice `accesosDemorados` («Hubo una demora con tus accesos. Axs te escribe en el día.»).
- **La referencia se valida con `FORMA_DE_LA_REFERENCIA`** de `@axs/cms-client/claves` (exportada, no copiada, D72).
- **La clave de la cookie va al cliente como prop** para el enlace del caso «rechazado»: llega en el contenido de la página de quien
  tiene la cookie, nunca a otra persona.

**Por qué:** cierra el Foco 6 y el cuidado de no castigar a un CMS en problemas. **Si está mal:** son constantes de `lib/alta/espera.ts`.
[Decidido por Axs el 2026-12-29, a confirmar por Fabricio] (el tope de 30 minutos)

## D94: La pantalla de pago: el motivo del rechazo y reabrir con una prueba (tarea 16) (2026-12-29)

**Qué:**
- **El motivo de una transferencia rechazada se muestra solo en el resumen por clave** (el que usa `/alta/<clave>`), no en la ruta de
  estado por referencia, que sigue con `estado` y `correoOculto` (D93): quien tiene la clave es la dueña de esa transferencia.
- **Al montar, si el alta tiene más de 10 minutos, la página pide un desafío, lo resuelve en su worker y pide el resumen con la prueba, en
  segundo plano y sin bloquear la vista.** Así volver a mirar extiende la vista previa a 7 días (D46, D60) sin que la persona espere.
  Cuesta una prueba de trabajo por visita. Si los límites rechazan la reapertura no se reintenta hasta la carga siguiente.
- **El total sale siempre de `cotizar`** y se confirma con lo que se vio: el cupón y el correo no se editan mientras se confirma.
- **La vista dentro del marco** lleva el token del alta en su dirección (lo tiene quien tiene el enlace), con `no-store` y sin `Referer`.
  Si el token no vale, la aplicación genérica dibuja el «no disponible» del alta **en línea** y no redirige, porque el destino tiene
  `frame-ancestors 'none'`; con textos propios del alta («Este enlace venció o no existe.»), no los del panel. `X-Robots-Tag` va en el proxy
  de la aplicación genérica y la aplicación genérica toma `origenDelSitioDeAxs` de `packages/secciones` (`vistaPrevia/panel.ts`).

**Por qué:** cierra el Foco 1 y la pregunta I3 e I4 de la revisión de la tarea 16 con lo que dicen el diseño, sección 7.6, D46 y D60.
**Si está mal:** el motivo en la ruta de estado es un campo de más en una respuesta pública. [Decidido por Axs el 2026-12-29, a confirmar por
Fabricio]

## D95: «Elegí qué secciones se ven» se muestra como hecho en un sitio recién generado (2026-12-29)

**Qué:** en «Primeros pasos» un sitio recién generado tiene hecho el paso «Elegí qué secciones se ven» (1 de 5 pasos), aunque el brief decía
«todos los pasos sin hacer salvo el logo». La única regla de ese paso es no pasarse de los lugares del molde, y la plantilla entra.
Mostrarlo sin hacer contradiría la tabla de la sección 11 del diseño y la regla de publicar. El test lo dice así. **Por qué:** el diseño
manda sobre el brief y un paso pendiente que no impide publicar confundiría. **Si está mal:** un paso más en la lista. Se anota también que
quien no tiene `cobros.ver` puede leer «Está todo listo» y que publicar falle por el cobro (como D57). [Decidido por Axs el 2026-12-29, a
confirmar por Fabricio]

## D96: Textos nuevos del recorrido, a confirmar (2026-12-29)

**Qué:** las tareas 13 a 18 sumaron textos que el diseño no fija y que Fabricio tiene que mirar: «Condiciones del alta», «Esta página no
existe.» y «Saltar al contenido» (tarea 13); los de `lib/textos.ts` de la pantalla de pago y «Tu vista previa se guarda hasta el …» (tarea
16); el de «Revisar de nuevo» y su aviso (tarea 17); los textos propios del «no disponible» del alta (tarea 15). Los de los correos y las
condiciones son parámetros y se cambian desde el panel (D29); los demás son código del sitio de Axs. **Por qué:** un texto que ve el público
es producto. **Si está mal:** cambiar un texto de `lib/textos.ts`. [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## D97: D68 y D75 se mantienen; qué queda confirmado y qué no (2026-12-29)

**Qué:** D68 (no mandar `transferenciaRechazada` del 5 a un cliente en alta, lo reemplaza el correo propio del alta) se mantuvo tal como
quedó escrito y se hizo en `correoDelSuceso` en la tarea 12. D75 se mantuvo y se afinó: **no se agregó una excepción de `localhost` a la
regla https del 5 ni se instaló una autoridad certificadora local** (`next dev --experimental-https` baja `mkcert` y modifica el llavero,
una acción de seguridad que Fabricio no aprobó). El recorrido en el navegador llega hasta «Pagar» con el `ProveedorFalso`, y la vuelta
`https://` real se prueba con un túnel de `cloudflared` en la prueba en modo de prueba de Mercado Pago. **Por qué:** no cambiar la regla
del 5 ni la máquina de quien ejecuta. **Si está mal:** volver a habilitar un correo (D68), o ver la redirección real recién en esa
prueba (D75). [Decidido por Axs el 2026-12-28 y 2026-12-29, a confirmar por Fabricio]

## D98: La ola final de correcciones de la rama (2026-12-29)

**Qué:** las dos revisiones de toda la rama (CMS y sitios) encontraron tres cosas importantes y tres menores que se corrigieron antes de
cerrar, cada una con su test visto fallar antes.
1. **«Unhandled Rejection» de `borrar-contenido.test.ts`** («un alta que llega mientras se borra espera al borrado y se niega»): el alta se
   creaba sin manejo del rechazo y se esperaba recién después del borrado. Si el alta se negaba antes de que el borrado terminara sus pasos
   de después, Node avisaba de un rechazo sin manejar y Vitest salía con 1 con todas las aserciones en verde. Ahora el manejo se pone al
   crear la promesa (`expect(...).rejects`) y se espera después. Se buscó el mismo patrón en los tests del alta y del 5: las demás
   promesas creadas y esperadas más tarde se resuelven (no rechazan) o ya usan `rechazo()`, así que no hacía falta tocarlas.
2. **`esDelAlta` (`vencer.ts`)**: se quitó la condición `delAlta === undefined`. Si «Pagar» se cortó entre crear la suscripción nueva y
   guardarla (fase 3), `alta.suscripcion` sigue en la descartada y la nueva se tomaba por de Axs: el alta nunca vencía. La prueba de que es
   del alta es la misma de siempre (`alta.suscripcion`, o la dirección de vuelta `/alta/listo/<referencia>` con el alta en `pagando`); la
   regla de que el camino de la dirección de vuelta vale solo con el alta en `pagando` no cambia.
3. **Los precios en `/alta/<clave>`**: la página es `force-dynamic` (necesita la clave), y eso anula la caché de 300 s del `fetch`: cada
   carga pedía `/api/cobros/precios` desde la misma dirección y gastaba el límite de 60 por minuto de todas las visitas. Se guardan 300 s en
   la memoria del servidor (`sites/axs/lib/alta/precios.ts`), con la forma de `opciones.ts`; una falla no se guarda. La página sigue dinámica.
   `/alta` no se cambió: no es `force-dynamic` y su `fetch` conserva la caché de Next.
4. **Formularios sin `method`**: un envío antes de la hidratación hacía un GET nativo y ponía el nombre, el correo, el WhatsApp y el mensaje
   en la dirección. Los cuatro formularios del sitio de Axs (la consulta, las preguntas, el pago y el aviso de transferencia) llevan
   `method="post"`. **Qué pasa con un POST nativo a la página:** se probó con `next dev` (16.4.6) y un CMS de mentira: `POST /alta?plan=aMedida`
   y `POST /alta/<clave>` responden 200 y dibujan la misma página que el GET (el cuerpo se ignora, la dirección conserva el plan y no lleva
   ningún dato), no una página de error. Por eso **no** se deshabilitó el botón hasta hidratar: con `method="post"` alcanza. La persona
   que manda antes de tiempo ve el formulario vacío otra vez (el envío se pierde, como antes) pero sus datos ya no quedan en el historial ni en
   los registros del proxy.
5. **Foco en las paletas**: al cambiar de paleta con el teclado se deshabilitaban todas las opciones, incluida la que tenía el foco, y el
   foco caía al `<body>`. Ahora quedan con `aria-disabled` (y una elección nueva se ignora mientras la anterior termina).
6. **Pie del modal a 390**: el diálogo del pago lleva `scroll-pb-64` para que un control con foco (o «Cómo pagás») se pueda desplazar por
   encima del total y «Pagar» fijos.

**Por qué:** 1 rompería el job `verificacion` del CI al azar; 2 deja un alta que no vence y conserva datos personales; 3 deja a todas las
personas sin pantalla de pago con 60 aperturas por minuto; 4 pierde un envío y deja datos personales en los registros; 5 y 6 son WCAG 2.4.11 y
el foco de quien usa lector de pantalla. **Si está mal:** 2: una suscripción de Axs con la dirección de vuelta de un alta en `pagando` se
limpia con ella (es lo que `pagar` arma; Axs no escribe esa dirección). 3: los precios pueden tardar hasta 5 minutos en verse (lo que ya
decía el CMS). 6: `scroll-pb-64` es una cota fija; si el pie crece más, se ajusta o se mide. Quedan diferidos los menores restantes de las
dos revisiones (README, «Diferido»). [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]
