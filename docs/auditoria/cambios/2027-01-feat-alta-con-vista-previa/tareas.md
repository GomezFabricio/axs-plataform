# Tareas: Alta con vista previa

**Rama y base:** `feat/alta-con-vista-previa`, creada desde `feat/suscripciones-y-cobros` en `1cf1a7f`, en una sola línea de
commits (D63, que reemplaza la rama de D42). El plan se puso al día con el código del 5 el 2026-12-28 (D63 a D77); si al empezar
una tarea un nombre de «Lo que este plan supone del código» ya no coincide, se usa el nuevo y se anota en `decisiones.md`.

**Cambio:** `2027-01-feat-alta-con-vista-previa`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo ejecute lee antes `diseño.md`,
> `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, `docs/modelo-de-negocio.md` (secciones 2, 3.1, 5 y 6),
> `docs/anti-ia-principios.md`, y los expedientes `2027-01-feat-suscripciones-y-cobros` (sección 19 de su diseño),
> `2027-01-feat-molde-marca-personal` (secciones 7, 10 y 11) y `2026-12-feat-panel-espacios` (la contraseña provisoria).
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una revisión después de cada una.
> Numeración: D1 a D77 son decisiones de este expediente (D43 a D62, las correcciones de la revisión del diseño del
> 2026-12-20; D63 a D77, la puesta al día con el código del 5 del 2026-12-28); DP1 a DP10, del plan (abajo).

**Objetivo:** que una persona arme su sitio genérico con cuatro preguntas, lo vea con siluetas, lo pague ahí mismo y reciba sus
accesos, que Axs dé de alta clientes con el mismo mecanismo y que el a medida deje su consulta.

**Arquitectura:** dominio puro en `apps/cms/src/altas/dominio/` y en `packages/cms-client/src/alta/claves.ts` (D70); servicios que
crean el cliente y el sitio con la plantilla del proyecto 4 y cobran con `iniciarSuscripcion` del 5, siempre fuera del candado del
alta (D64); rutas de Next en `app/api/altas/` (sin `route.ts` en esa carpeta, D69); la
vista previa la dibuja la aplicación genérica dentro de un marco del sitio de Axs (`sites/axs/`), que nace en este proyecto.

**Tecnología:** Payload 3.93.0, Next 16.4.6, Zod 4, PostgreSQL, `node:crypto`, Web Crypto en el navegador, Tailwind 4.3.5, Framer
Motion 12.40.0. Ninguna dependencia nueva (D39).

**Diseño:** `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`.

## Fases

- **Fase 1, tareas 1 a 6: dominio y datos.** Al terminar la 6, el CMS crea un alta con su cliente y su sitio generado, o nada.
- **Fase 2, tareas 7 a 12: rutas, cobro y accesos.** Al terminar la 12, un alta se crea, se ve, se paga con el adaptador falso,
  entrega sus accesos y vence sola.
- **Fase 3, tareas 13 a 17: los sitios.** El sitio de Axs con su marco, `/alta`, la vista dentro de la aplicación genérica, la
  pantalla de pago y la vuelta.
- **Fase 4, tareas 18 a 21: panel y cierre.** «Altas» con el alta hecha por Axs, «Primeros pasos», la prueba de punta a punta con
  las reglas rotas a propósito, y los documentos.

Son 21 tareas. Las 20 primeras están hechas y revisadas (2026-12-29; el registro de cada una está en el ledger de la ejecución, fuera del repositorio); la 21 cierra los documentos.
Una casilla de captura («para Fabricio») significa que la captura se tomó, no que él la aprobó: el visto bueno sigue pendiente (README, `## Cierre`). La casilla del navegador de la tarea 20 llegó
hasta «Pagar» por D75 y D83.

Cada tarea dice cuánto juicio pide: **mecánico**, **integración** o **diseño**, y si es **de riesgo
alto**.

**Tiempo** (de 1 a 1,5 horas por tarea, con su revisión): de 21 a 31,5 horas. Lo realista está cerca del techo: la 6, la 7, la 8,
la 10, la 11, la 12, la 16 y la 18 (transacción y candado del tope, dirección de confianza, aislamiento de la vista, dinero y
cambios de medio, accesos con su reintento, borrado bajo dos candados, la pantalla más cargada, las guardas del panel) valen cerca
de dos cada una; la 9, una guarda y un contador que sale de su ruta (D65), vale una. La puesta al día suma trabajo que el plan no
contaba: tres migraciones en la tanda con sus pares de tests y unos veinte tramos de tests cada una (D71), y las extracciones de
D72 en las tareas 7 y 12. Unas 36 horas.

## Lo que este plan supone del código (comprobado en `1cf1a7f` el 2026-12-28, D63 a D77)

- `apps/cms/src/secciones/plantilla.ts`: `llenarConLaPlantilla` (hook `beforeChange` de `sitios`, solo en `create`, llena con
  `PLANTILLAS[molde]`, pone `{nombre}` con el nombre del sitio y `{marca}` con `generacion.marca`, y en perfumes crea los productos
  de ejemplo en la misma transacción); `datosDeLaPlantilla`.
- `packages/cms-client/src/catalogo/plantillas.ts`: `PLANTILLAS`, `GeneracionDelSitio { nombre; marca }`,
  `textosQueSiguenDeEjemplo`; `catalogo/reservados.ts`: `SLUGS_RESERVADOS`, `esSlugReservado`; `catalogo/claves.ts`:
  `CLAVES_DE_MOLDE_GENERICO`, `ClaveMoldeGenerico`, `ClavePaleta` (marca personal: `lapacho`, `banado`, `laguna`, `noche`;
  perfumes: `azahar`, `iris`, `oud`); `MOLDES` (con `paletas`, `minimoDeVisibles` y su etiqueta en el panel). La entrada
  `@axs/cms-client/claves` es `src/catalogo/claves.ts`, que reexporta `src/cobros/claves.ts` (sin Zod, M9 del 5): el alta hace lo
  mismo con `src/alta/claves.ts` (D70).
- `packages/cms-client/src/cobros/`: `claves.ts` (`CLAVES_DE_PLAN`, `ClaveDePlan`, `PERIODICIDADES`, `Periodicidad`,
  `RUTA_DEL_ARREPENTIMIENTO`) e `index.ts` (`obtenerPrecios`, `cotizar`, `consultarEstadoDelPago`, `pedirArrepentimiento`, con
  `credentials: "omit"`); `cuerpo.ts`: `leerCuerpoConTope`; `cliente.ts`: `OpcionesCliente`, `ErrorCms`.
- `apps/cms/src/claves/claveProvisoria.ts`: `aplicarClaveProvisoria(req, idPersona)` (abre su transacción solo si no hay una, lee
  `horasDeClaveProvisoria`, toma la hora de `new Date()`), `generarClaveProvisoria`; `scripts/claveProvisoriaPorCorreo.ts`: el
  patrón `createLocalReq` con `ACTOR_DE_SISTEMA`; `permisos/actorDeSistema.ts`: `peticionDelSistema`, `esActorDeSistema`.
- `apps/cms/src/permisos/perfilesDuenos.ts`: `CLAVE_DUENA_CLIENTA`, `TIPO_DEL_DUENO`; `collections/reglasDeDuenos.ts`:
  `perfilDuenoGuardado` (privada; la tarea 11 la exporta). `Usuarios`: `nombre`, `tipo`, `perfiles`, `alcance`, `clientas`,
  `debeCambiarClave` y los campos de la provisoria. `Clientas`: `nombre`, `slug`, `dominio`, `estaActiva`, `maximoDePersonas`,
  `lugaresAdicionales`, `anonimizadaEn` (la fija solo el sistema); borrar un cliente se niega con cobros, con un débito vivo o con
  sucesos sin entregar, y borra sus suscripciones sin cobros (D42 y D66 del 5).
- `apps/cms/src/secciones/vistaPrevia/`: `token.ts` (`firmarTokenDeVistaPrevia`, `leerTokenDeVistaPrevia`, la forma del token);
  `leerBorrador.ts` (`armarVistaPrevia`, privada en la línea 251); `avisos.ts` (`avisosDeVistaPrevia`); `direccion.ts`
  (`VARIABLE_DE_LA_URL_BASE_DE_LOS_GENERICOS`); `secciones/reglas/publicacion.ts` (`incumplimientosDePublicacion` en la línea 445,
  `advertenciasDePublicacion`).
- `apps/cms/src/lib/rateLimit.ts`: `consultarRateLimit(clave, ahora, { tope, ventanaMs }?)`, `sumarAlRateLimit`,
  `restarAlRateLimit`; `cobros/servicios/limites.ts`: `respuestaDeDemasiadasSolicitudes`.
- `apps/cms/src/globals/Parametros.ts`: el global con sus validadores en castellano, las lecturas como sistema
  (`datosDeTransferencia`, `correoDeAvisosDeAxs`, `diasDeCobros` con `horasDeUnLinkDePago`) y el armado de los campos de cobros
  (`PARAMETROS_NUMERICOS_DE_COBROS`, `campoNumericoDeCobros`, `campoDeCorreo`); cambiarlo exige una transacción
  (`rechazarCambioDeParametrosSinTransaccion`) y deja su entrada en `cambios-de-parametros` (todo el global).
- `apps/cms/src/lib/tandaDeMigraciones.ts`: `comprobarQueLaTandaPuedeBajar` y `NEGATIVAS`; `tests/soporte/migraciones.ts`:
  `migracionesEntre(desde, hasta)` y `migracionDelTramo`, que buscan por final del nombre (D71).
- `apps/cms/src/panel/`: `vistas/exigirVista.ts` (`exigirVista`), `espacio.ts` (`espacioDeLaPeticion`), `vistas/PlantillaDelPanel.tsx`,
  `textos.ts` (`TEXTOS_DEL_PANEL`), `menu.ts`, `rutas.ts` (`RUTA_DE_...`, que registra `payload.config.ts`), `frasesDelRegistro.ts`,
  `datos/personasYClientas.ts` (`clientasDeLaLista`), `datos/cobros.ts` (`clientesSinSuscripcion`), `tablaDePermisos.ts`
  (`MODULOS`, `COLUMNA_DE_LA_ACCION`); `editorDelSitio.ts` (`parteDeLaConsulta`, para abrir una parte del editor).
- `sites/genericos/`: `proxy.ts` (reescribe a `/s/<slug>/...`, pone los encabezados de la vista previa y `frame-ancestors` con
  `origenDelPanel()` a la vista al costado, leída en cada pedido), el grupo `(vista-previa)/s/[slug]/vista-previa/` con su layout
  raíz (fuentes de marca personal y `lapacho` en `<html>`), `no-disponible`, `en-vivo` y `route.ts`;
  `components/VistaDelBorrador.tsx`; `lib/tipografias.ts` (`TIPOGRAFIAS`), `lib/textosDeLaAplicacion.ts`, `next.config.ts`
  (`logging.incomingRequests.ignore` con `/^\/vista-previa(?:[/?#]|$)/`, `transpilePackages`, `experimental.globalNotFound`), el
  test de textos en los `.tsx`. `packages/secciones/src/vistaPrevia/panel.ts`: `origenDelPanel`.
- Del proyecto 5 (comprobado en el código, no en su diseño):
  - `cobros/servicios/iniciarSuscripcion.ts`: `iniciarSuscripcion(req, pedido, deps?)` (opera `cobros.administrar` o el sistema;
    `PedidoDeSuscripcion { clientaId; plan: "generico"; periodicidad; medio; codigoDeCupon?; correoDelPagador; urlDeRetorno }`, la
    vuelta `https://` debajo de una de `URLS_DE_RETORNO_PERMITIDAS`, `urlDeRetornoPermitida`), con su propio candado
    `alta:<clientaId>` y después el de la suscripción; `SuscripcionIniciada` (la de transferencia con `cobroId`, B2);
    `descartarSuscripcionPendiente(req, suscripcionId, deps?)` (B3, que hoy se niega solo con un cobro aprobado,
    `comprobarQueSeDescarta`, D65); los mensajes `MENSAJE_DE_LA_URL_DE_RETORNO`, `MENSAJE_DE_OTRA_SUSCRIPCION`,
    `MENSAJE_DEL_DESCARTE`.
  - `cobros/servicios/transferencias.ts`: `informarTransferencia(req, cobroId, datos, deps?)` (también el sistema, B1; el mismo
    texto otra vez no cambia nada y otro texto da `MENSAJE_DE_LA_TRANSFERENCIA_YA_INFORMADA`), `rechazarTransferencia`.
  - `cobros/servicios/candado.ts`: `conCandado(payload, referencia, fn: (req) => Promise<T>)` (su propia petición y transacción, una
    conexión del pool; nunca se llama al proveedor dentro, su D49) y `tomarOtroCandado(req, clave)`.
  - `cobros/servicios/direccion.ts`: `direccionDeConfianza(cabeceras, entorno)` con `PROXIES_DE_CONFIANZA` (sin la variable
    devuelve `CLAVE_PARA_TODOS`) y `advertirSiNoHayProxiesDeConfianza` (ya en el `onInit`).
  - `cobros/eventos.ts`: `alSuceder` (no duplica un oyente; vive en `globalThis`), `SucesoDeCobro` (con `suscripcionActivada {
    clientaId; suscripcionId; primeraVez }` y `transferenciaRechazada`), `entregarSucesos` (lo llaman las rutas después de confirmar,
    con una petición de sistema sin transacción; al menos una vez).
  - `cobros/servicios/avisar.ts`: `avisar` (se niega dentro de una transacción; una fila por `(tipo, objeto, momento)` en
    `avisos-enviados`), `correoDelSuceso`, `origenDelSitioDeAxs`, `enlaceDelBotonDeArrepentimiento`, `registrarLosCorreosDeCobros`;
    `cobros/textos.ts`: `marcasDe`, `primeraMarcaDesconocida`, `mensajeDeMarcaDesconocida`, `listaDeMarcas`, `completarMarcas`
    (tipada con las marcas de cobros), `pieDeLosCorreosALaClienta`; `cobros/adaptadores/correoDePayload.ts`: `CorreoDePayload`
    (sin adaptador devuelve `noSalio` en todo entorno, D67); `cobros/puertos.ts`: `Correo.enviar(): "enviado" | "noSalio"`,
    `DependenciasDeCobros { proveedor; correo; reloj }`; `cobros/proveedor.ts`: `dependenciasDeCobros(payload)`.
  - `cobros/servicios/servicioDisponible.ts`: `servicioDisponible(payload, clientaId, ahora?)`; `cobros/servicios/preciosPublicos.ts`:
    `cotizarParaElPublico`; `app/api/cobros/cotizar/route.ts`: el contador de cupones fallidos, dentro de la ruta (D65);
    `cobros/servicios/borrarContenido.ts`: `borrarContenido` (solo una persona con `clientas.borrar`); `cobros/servicios/conciliar.ts`:
    el candado de la corrida, dentro de `conciliar`; `cobros/dominio/dinero.ts`: `nuevaReferencia()`.
  - `scripts/cobros/ahoraDeLaCorrida.ts`, `scripts/manejoDeLaBase.ts` (`manejoDeLaBase`, `motivoParaNoArrancar`).
  - `tests/soporte/cobros.ts`: `dependenciasDePrueba`, `correoEnMemoria`, `relojFijo`, `proveedorFalso`; `tests/soporte/fabricas.ts`:
    `crearClienta` da una cortesía (D76), `crearCortesia`, `crearSuscripcion`, `crearCobro`, `crearListaDePrecios`, `crearCupon`.
  - Los parámetros `datosDeTransferencia`, `correoDeAvisosDeAxs` y `cobros.horasDeUnLinkDePago`, y el registro
    `cambios-de-parametros`.
- `apps/cms/src/claves/endpoints.ts`: `puedeRestablecer(actor, objetivo)` (`personas.editar` y `puedeAdministrar`);
  `collections/registroDeCambios.ts`: `anotarCambio`, `AccionDeRegistro` (sin un valor para el correo, D73); `permisos/modulos/clientas.ts`:
  `clientas.borrar` (reservado); `permisos/acceso.ts`: `exigir`.

## Restricciones globales

- **Ninguna dependencia nueva.** Las versiones del sitio de Axs son las del lockfile (D39). HMAC, azar y SHA-256 con `node:crypto`;
  en el navegador, Web Crypto.
- **Ningún cobro real:** la suite usa siempre `ProveedorFalso` del 5.
- **Ningún rastreador de terceros** en el sitio de Axs ni en la vista del alta: sin análisis, CAPTCHA, píxeles ni fuentes de otro
  servidor en el navegador (`next/font` las sirve desde el sitio).
- **Ninguna ruta pública acepta del navegador** un monto, un cliente, un sitio, un molde ni una persona, y ninguna mira `req.user`.
- **La clave del alta** no se guarda (solo su huella), no se escribe en ningún log, no viaja como referente y hacia el CMS va
  solo en la cabecera `X-Clave-Del-Alta` (D54). La provisoria tampoco se guarda ni se registra.
- **La dirección de la persona** es siempre `direccionDeConfianza` del 5, nunca el primer valor de `x-forwarded-for` (D45).
- **Candados:** las rutas de la clave y `vencerAlta` deciden y escriben dentro de `conCandado(payload, alta.referencia, ...)`;
  primero el del alta, después los del 5 (`alta:<clientaId>` y el de la suscripción), nunca al revés (D49). **Ningún servicio del 5
  que abra su transacción o llame a Mercado Pago corre dentro del candado del alta** (`iniciarSuscripcion`,
  `descartarSuscripcionPendiente`, `informarTransferencia`): se llaman después de confirmar, en pasos (D64).
- **Reusar, no copiar** (D72): CORS de `lib/cors.ts`, marcas y pie de los correos de `cobros/textos.ts`, `mandarUnaVez` de
  `avisar.ts`, el borrado del contenido y el candado de la corrida del 5, el armado de los campos de `Parametros.ts`.
- **Datos personales:** los logs y la salida de los comandos no llevan nombre, marca, correo, WhatsApp, dirección IP ni clave.
- **Aislamiento:** `altas` es de plataforma, clasificada en `reglas-de-aislamiento.test.ts`, con `lockDocuments: false`,
  `disableBulkEdit` y `disableBulkDelete`; ninguna persona de cliente la lee.
- **Permisos, no roles:** ninguna comprobación pregunta por un perfil; los nombres de perfil solo en `tests/soporte/fabricas.ts`.
- **Migraciones** (D39 del proyecto 4b, D55 del 4 y D52 del 5): un valor nuevo de un enumerado en una migración y su uso en otra;
  todo `down()` que quita valores comprueba que ninguna fila los usa; todo `down()` que borra una tabla o un grupo de parámetros
  se niega si hay filas o valores que no puso la migración (D55); cada migración se aplica, revierte y vuelve a aplicar sobre una
  base `axs_verif_*`, y `grep -oE '"[a-z0-9_]{64,}"' <archivo>` no da nada. **La tanda** (D66 del 5, D71): todo `down()` empieza con
  `comprobarQueLaTandaPuedeBajar`, su negativa va primera en `NEGATIVAS`, tiene su par de tests (con y sin la tanda) y se suma a
  los tramos de los tests que nombran la última migración. Las tres van después de `20261228_235500_credenciales_de_mercado_pago`
  y ninguna se llama `_altas` a secas.
- **Bases:** solo `axs_verif_*`, borradas al terminar. **Puertos:** 3101 el CMS, 3102 la aplicación genérica, 3106 el sitio de Axs.
- **Textos:** sin em-dash; voseo; «cliente» y «Titular» en el panel; todo texto visible sale de los parámetros, de
  `TEXTOS_DEL_PANEL`, de `sites/axs/lib/textos.ts` o del catálogo, nunca de un `.tsx`. Íconos de Phosphor. Motion solo en el cambio
  de paso (opacidad y 8 px, 180 ms, ease-out), apagado con `prefers-reduced-motion`.
- **Tests:** test primero; cada test nuevo se valida rompiendo a mano la regla que nombra; los tests que editan o borran crean sus
  datos con las fábricas, sobre una base `axs_verif_*` nueva, nunca una copia de la de desarrollo. El cliente de un alta sale de
  `crearAlta`, nunca de `crearClienta`, que le da una cortesía (D76). Antes de cerrar una tarea de riesgo alto, «Validar rompiendo»
  rompe cada regla en una copia y la suite lo nota.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/` (D41). Se commitea por ruta:
  `git add -- <rutas> && git commit -m "<mensaje>" -- <rutas>`.

## Foco de revisión

1. **La vista de otro:** el token del alta de `ana` pedido desde `beto.localhost`; un token de la vista previa del panel en la ruta
   del alta y uno del alta en la del panel; la clave de un alta vencida, pagada o de otra; una clave con la forma bien y que no
   existe. Todos: nada del borrador y el mismo cuerpo. Tareas 8 y 15.
2. **Bots:** sin solución, con la solución de otro desafío, con un desafío reusado, firmado con otro secreto, enviado a los 2
   segundos o a las 3 horas, con la trampa llena, la sexta del día desde la misma dirección, y con el tope total: ninguna fila nueva
   en `clientas`, `sitios`, `productos` ni `altas`, y el mismo mensaje. Tareas 6 y 7.
3. **Dos veces:** dos «Pagar» seguidos (un débito); el aviso de pago repetido, y el oyente con `altas:avanzar` corriendo a la vez
   (una persona, una provisoria, un correo `accesos`); «Ya transferí» dos veces (un aviso). Tareas 10 y 11.
4. **Borrar lo pagado:** una vencida cuyo pago entra mientras corre la limpieza; una con la transferencia informada; una del
   origen `axs`; la limpieza de un alta no toca el sitio ni los archivos de otro cliente. Tarea 12.
5. **El contrato de `/alta`:** `plan=AMEDIDA`, `rubro=perfumes&rubro=marcaPersonal`, `rubro=restaurantes`, `rubro` cerrado por el
   parámetro, `plan=aMedida&rubro=perfumes`, `cupon=<script>`, `cupon=ABC12` (5 caracteres, D59): 307 a la dirección canónica,
   nunca 404 ni 500. Tarea 14.
6. **Lo que dice la vuelta:** `GET /api/altas/estado/<referencia>` no trae nada más que `estado` y `correoOculto`, y una referencia
   que no existe responde como una vencida; un alta pagada sin el correo enviado a los 10 minutos dice `accesosDemorados`. Tareas 10
   y 17.
7. **El correo de accesos que se pierde** (D44): el proceso muere entre la confirmación y el envío (un `Correo` que lanza después de
   confirmar) y corre `altas:avanzar`: un correo con una provisoria que funciona y la primera ya no vale; con la persona que ya
   eligió su contraseña, nada. Tarea 11.
8. **La dirección inventada** (D45, D46): un `x-forwarded-for` distinto en cada pedido no reinicia el diario; sin
   `PROXIES_DE_CONFIANZA` el diario no se aplica y el minuto es 30 para todos; al 50 % y al 80 % del tope la dificultad sube; una
   vista previa que nadie volvió a abrir vence a las 24 horas y una reabierta a los 7 días. Tareas 6 y 7.
9. **El pago que entra a mitad de la limpieza** (D48, D49, D50, D64): el falso aprueba después del paso 1 de `vencerAlta` y antes
   de B3; una
   transferencia informada y sin rechazar; una cortesía que Axs le dio al cliente; el sitio publicado una vez: nada borrado y el alta
   no `vencida`. Con una transferencia rechazada, sí vence después del plazo extendido. Tareas 9 y 12.
10. **Cambiar de idea en el pago** (D52): tarjeta y después transferencia (una suscripción viva, un débito cancelando); transferencia
    rechazada y después tarjeta; el cuarto intento; seis «Pagar» en una hora; un cupón inventado por «Pagar» que cuenta como fallido.
    Tarea 10.
11. **Una cuenta tomada desde el panel** (D53): «Reenviar accesos» de una persona que ya eligió su contraseña, «Cambiar el correo»
    después de entregar sin `personas.editar`, «Descartar» con una persona del cliente sin `clientas.borrar`: 403 y nada cambia.
    Tarea 18.
12. **Revertir con datos** (D55): bajar la migración de `altas` con una fila, o la de los parámetros con un texto cambiado: se niega
    y nada cambia. Tareas 4 y 5.

## Decisiones del plan

- **DP1. Carpetas:** `apps/cms/src/altas/dominio/` (`direccionDelSitio.ts`, `generacion.ts`, `firma.ts`, `desafio.ts`,
  `tokenDeVista.ts`, `transiciones.ts`, `primerosPasos.ts`), `apps/cms/src/altas/servicios/` (`crearAlta.ts`, `limites.ts`,
  `vistaPrevia.ts`, `pagar.ts`, `entregarAccesos.ts`, `vencer.ts`, `panel.ts`, `consultas.ts`, `correos.ts`),
  `apps/cms/src/altas/textos.ts` (los valores iniciales de los correos y las condiciones); `collections/Altas.ts`; `app/api/altas/`
  (sin `route.ts` en la carpeta misma, D69); `scripts/altas/avanzar.ts`. Lo común con el 5 va en `apps/cms/src/lib/cors.ts`,
  `cobros/servicios/cuponesFallidos.ts` y las extracciones de D72; no hay `altas/cors.ts` ni `altas/dominio/marcas.ts` (D72).
- **DP2. Slug y tipos:** colección `altas` (interfaz `Alta`); `ESTADOS_DEL_ALTA = ["vistaPrevia", "pagando", "pagada", "vencida",
  "descartada", "consulta", "contactada"]`; `ENVIOS_DE_ACCESOS = ["pendiente", "enviado", "fallido", "correoEnUso"]`.
- **DP3. Formas:** clave = 32 bytes de `randomBytes` en base64url (43 caracteres, `/^[A-Za-z0-9_-]{43}$/`); referencia =
  `nuevaReferencia()` del 5 (24, `/^[a-z2-7]{24}$/`); huellas con HMAC-SHA256 y una clave derivada del secreto por etiqueta
  (`alta-clave`, `alta-direccion`, `alta-desafio`, `alta-vista-previa`), como `token.ts`. La clave viaja al CMS en la cabecera
  `X-Clave-Del-Alta`; las rutas de la clave son `GET /api/altas/actual`, `POST /api/altas/actual/paleta`, `/actual/pagar` y
  `/actual/transferencia` (D54). El token de la vista lleva `clave`: los primeros 8 caracteres de `huellaDeLaClave` (D59). Las
  firmas y huellas salen de `altas/dominio/firma.ts` (D72). La ruta pública que crea es `POST /api/altas/nueva` (D69).
- **DP4. Constantes de seguridad** (en `altas/dominio/desafio.ts` y `tokenDeVista.ts`): `DIFICULTADES_DEL_DESAFIO = [{ hasta: 0.5,
  bits: 16 }, { hasta: 0.8, bits: 18 }, { hasta: Infinity, bits: 20 }]` según la ocupación del tope (D46),
  `MINIMO_DEL_DESAFIO_MS = 3_000`, `MAXIMO_DEL_DESAFIO_MS = 2 * 60 * 60_000`, `VIDA_DEL_TOKEN_DEL_ALTA_EN_MINUTOS = 30`,
  `LARGO_MAXIMO_DEL_DESAFIO = 600`, `MINUTOS_PARA_CONTAR_COMO_REABIERTA = 10`, `MINUTOS_DE_UN_ENVIO_COLGADO = 10`,
  `INTENTOS_DE_PAGO_MAXIMOS = 3`.
- **DP5. Variables de entorno:** `URL_DEL_SITIO_DE_AXS` en el CMS (CORS, vuelta, correos) y en la aplicación genérica
  (`frame-ancestors`); esa misma dirección tiene que estar en `URLS_DE_RETORNO_PERMITIDAS` del 5 (D59); `PROXIES_DE_CONFIANZA` del
  5 decide la dirección de la persona (D45); `URL_DEL_CMS` y `NEXT_PUBLIC_URL_DEL_CMS` en el sitio de Axs; la base de la vista sigue
  en `URL_BASE_DE_VISTA_PREVIA_GENERICOS`. Sin `URL_DEL_SITIO_DE_AXS`, el CMS rechaza todo CORS y la ruta de la vista del alta pone
  `frame-ancestors 'none'`.
- **DP6. La cookie:** `axs_alta`, `HttpOnly`, `SameSite=Lax`, `Secure` fuera de desarrollo, `Path=/alta`, que vence con el alta.
- **DP7. Límites:** claves del límite en memoria con prefijo por ruta (`alta:crear:<direccion>`, `alta:clave:<huella>`,
  `alta:pagar:<huella>` con ventana de una hora), con la dirección de `direccionParaElAlta(cabeceras, entorno): string | null`
  (en `altas/servicios/limites.ts`: `direccionDeConfianza` del 5 y la IPv6 recortada a su /64; `null` cuando el 5 devuelve
  `CLAVE_PARA_TODOS`, sin `PROXIES_DE_CONFIANZA`); el diario y el total cuentan en `altas`, el total con
  `tomarOtroCandado(r, "altas:tope")` dentro de la transacción de `crearAlta` (D72). Un 429 sale de
  `respuestaDeDemasiadasSolicitudes` del 5.
- **DP8. El sitio de Axs:** `sites/axs/` con `app/(marco)/layout.tsx`, `app/global-not-found.tsx` (D61), `app/(marco)/alta/` (`page.tsx`, `abrir/[clave]/route.ts`,
  `[clave]/page.tsx`, `listo/[referencia]/page.tsx`, `condiciones/page.tsx`, `layout.tsx` con `noindex` salvo `/alta`),
  `components/` (`CabeceraDeAxs`, `PieDeAxs`) y `components/alta/`, `lib/` (`textos.ts`, `paleta.ts`, `cms.ts`, `alta/direccion.ts`,
  `alta/desafio.worker.ts`), `tests/`.
- **DP9. El comando:** `altas:avanzar` en `apps/cms/package.json` con `payload run`; acepta `-- --ahora <ISO>` solo fuera de
  `production`, con `ahoraDeLaCorrida`, `manejoDeLaBase` y `motivoParaNoArrancar` del 5, y toma `conCandadoDeLaCorrida` (D72).
- **DP10. Las dependencias de los servicios:** reciben `DependenciasDeCobros` del 5 (`{ proveedor, correo, reloj }`); los tests pasan
  las suyas con `dependenciasDePrueba()`.

### Mensajes

| Caso | Mensaje |
|---|---|
| Cualquier rechazo anti-bots | `No pudimos crear tu vista previa. Probá de nuevo en un rato.` |
| Tope total o alta cerrada (la pantalla) | `Ahora no podemos armar más vistas previas. Dejanos tus datos y te escribimos.` |
| Nombre fuera de rango | `Escribí tu nombre, de 2 a 30 letras.` |
| Marca fuera de rango | `El nombre de la marca va de 2 a 30 letras.` |
| Más de tres colores | `Elegí hasta tres colores.` |
| Clave o referencia que no vale (página y API) | `Este enlace venció o no existe.` |
| Paleta de otro molde | `Esa paleta no es de este molde.` |
| Sin aceptar las condiciones | `Para pagar tenés que aceptar las condiciones.` |
| Condiciones que cambiaron | `Las condiciones cambiaron. Leelas de nuevo antes de pagar.` |
| Correo que no es un correo | `Ese correo no parece válido. Revisalo.` |
| Pagar un alta pagada | `Esta vista previa ya está pagada. Te mandamos los accesos por correo.` |
| Segunda transferencia informada con otro texto (con el mismo, nada cambia, D77) | `Ya nos avisaste de esta transferencia.` |
| Enlace mostrado en el panel | `Copiá el enlace ahora: no se vuelve a mostrar.` |
| Marca desconocida en un correo (`mensajeDeMarcaDesconocida` del 5, D72) | `La marca {<marca>} no existe. Se pueden usar <lista>.` |
| Un pago en curso al cambiar de medio | `Ya hay un pago en curso. Esperá a que se confirme.` |
| Cuarto intento de pago | `Ya probaste varias veces. Escribinos y lo resolvemos.` |
| El 5 rechaza la dirección de vuelta | `No pudimos iniciar el pago. Escribinos.` |
| La vuelta con los accesos demorados | `Hubo una demora con tus accesos. Axs te escribe en el día.` |
| Descartar con una transferencia informada (la guarda de B3, tarea 9) | `Hay una transferencia informada esperando la confirmación.` |
| Una acción del panel sobre un alta que se está venciendo (D64) | `Esta vista previa se está venciendo. Probá de nuevo en unos minutos.` |
| Confirmar el correo al pagar | `¿Está bien escrito? Te mandamos los accesos a <correo>.` |
| Reenviar accesos a quien ya eligió su contraseña | `Esta persona ya eligió su contraseña. Que use «¿Olvidaste tu contraseña?».` |
| Revertir una migración con datos | `Hay altas guardadas: esta migración no se revierte.` / `Los parámetros del alta cambiaron: esta migración no se revierte.` |

---

## Fase 1: dominio y datos

### Task 1: El contrato del alta y sus funciones puras (`cms-client`)

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/alta/claves.ts` (sin Zod) y `src/alta/index.ts` (vacío salvo la reexportación, lo llenan las
  tareas 7, 8 y 10), como `src/cobros/` (D70)
- Modify: `packages/cms-client/src/catalogo/claves.ts` (`export * from "../alta/claves"`) y `src/index.ts`
- Test: `packages/cms-client/tests/alta-claves.test.ts`

**Interfaces:**
- Produces: `OPCIONES_DE_COLOR: readonly { clave; etiqueta; muestra: string }[]` (los nueve de la sección 5 del diseño, `muestra`
  en `#RRGGBB`); `ClaveDeColor`.
- Produces: `paletaMasCercana(molde: ClaveMoldeGenerico, colores: readonly ClaveDeColor[], prefiereOscuro: boolean): ClavePaleta`
  (D5; OKLab a mano, sin dependencia; necesita saber qué paletas son oscuras: si el catálogo no lo dice, `esPaletaOscura` por la
  luminancia del fondo).
- Produces: `ParametrosDelAlta { plan?: ClaveDePlan; rubro?: ClaveMoldeGenerico; periodicidad?: Periodicidad; cupon?: string }`;
  `leerParametrosDelAlta(consulta: URLSearchParams, rubrosAbiertos: readonly ClaveMoldeGenerico[]): { parametros:
  ParametrosDelAlta; habiaInvalidos: boolean }`; `direccionDelAlta(p: ParametrosDelAlta): string` (`/alta?...` en el orden fijo).

- [x] **Step 1: Tests, en rojo:**
  - `rosa en marca personal da lapacho`; `verde da banado`; `con fondo oscuro da noche aunque elija verde`; `sin colores da la
    primera clara`; `con fondo oscuro y sin colores, la primera oscura`; `en perfumes, violeta da iris y oscuro da oud`; `cada molde
    genérico tiene al menos una paleta oscura` (si no, `paletaMasCercana` no tiene a dónde ir).
  - `leerParametrosDelAlta` con los casos del Foco 5 (`habiaInvalidos` verdadero y solo lo válido en `parametros`); `sin plan y con
    rubro, el plan es generico`; `un nombre de parámetro desconocido no cuenta como inválido`; `un cupón de 5 caracteres es
    inválido y uno de 6 vale` (D59).
  - `leerParametrosDelAlta(direccionDelAlta(x))` devuelve `x` para cada combinación de claves.
  - `salen por la entrada liviana y por la principal, las mismas`. El test existente «`@axs/cms-client/claves` no importa zod» de
    `cobros-claves.test.ts` sigue las rutas relativas y ya cubre `alta/claves.ts`: no se copia, se comprueba que siga verde.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/cms-client test -- tests/alta-claves.test.ts`
- [x] **Step 3: Implementar.** Funciones puras; sin Zod en lo que va por `claves` (el navegador del panel lo importa).
- [x] **Step 4: Verde y suite completa.** Run: `pnpm test`
- [x] **Step 5: Validar rompiendo:** comparar en RGB en vez de OKLab (falla el caso de iris); aceptar `rubro` repetido tomando el
  primero; ordenar la dirección por cómo llegó.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): contrato del alta y paleta más cercana`

---

### Task 2: Dirección del sitio, generación por molde y desafío anti-bots (dominio puro)

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/altas/dominio/direccionDelSitio.ts` (D77), `generacion.ts`, `firma.ts` (D72), `desafio.ts`
- Modify: `packages/cms-client/src/alta/claves.ts` (`resolverDesafio`, con Web Crypto)
- Test: `apps/cms/tests/unitarios/altas/direccion-del-sitio.test.ts`, `generacion.test.ts`, `firma.test.ts`, `desafio.test.ts`;
  `packages/cms-client/tests/alta-claves.test.ts`

**Interfaces:**
- Produces: `direccionDesdeMarca(marca: string, nombre: string, tomada: (slug: string) => Promise<boolean>): Promise<string>`
  (diseño, sección 5; `nombre` es la persona, para la marca sin letras ni números); `siguienteDireccion(slug: string): string`
  (el sufijo siguiente, para el reintento de la tarea 6).
- Produces: `dificultadPara(ocupacion: number): number` (DP4, D46).
- Produces: `firmarConEtiqueta(datos: string, secreto: string, etiqueta: string): string`, `huellaConEtiqueta(valor, secreto,
  etiqueta): string` y `leerFirmado(texto, secreto, etiqueta, largoMaximo): string | null` (nunca lanza, `timingSafeEqual`); las
  etiquetas de DP3 como constantes. Lo usan el desafío, el token de la tarea 8 y las huellas de la 6 (D72).
- Produces: `generacionPara: Record<ClaveMoldeGenerico, (r: { nombre: string; marca: string }) => { nombreDelSitio: string;
  generacion: GeneracionDelSitio }>` (D4).
- Produces: `emitirDesafio(secreto: string, dificultad: number, ahora: Date, azar?): string` (la dificultad va firmada adentro);
  `verificarSolucion(desafio: string, solucion: string, secreto: string, ahora: Date): { ok: true; huella: string } | { ok: false }`
  (DP4; la huella es el SHA-256 del desafío; exige los bits que dice el desafío).
- Produces (cms-client): `resolverDesafio(desafio: string, dificultad: number): Promise<string>`.

- [x] **Step 1: Tests, en rojo:**
  - `«Perfumería Acosta» da perfumeria-acosta`; `«Ñandú & Co.» da nandu-co`; `una marca de 80 letras da 40 sin guion al final`;
    `«Admin» da admin-sitio`; `tomada da -2 y después -3`; `con -2 a -50 tomadas, cuatro letras al azar`; `toda salida cumple la
    regla de etiqueta DNS del proyecto 4`; `«✨💄» toma el nombre de la persona` y `con nombre y marca sin letras da sitio- y
    cuatro al azar` (D59).
  - `dificultadPara da 16 por debajo de 0,5, 18 hasta 0,8 y 20 arriba`; `una solución de 16 bits no pasa un desafío de 18`.
  - `en marca personal el nombre del sitio es la persona`; `en perfumes es la marca`; `la marca vacía toma el nombre`.
  - `una solución de resolverDesafio pasa verificarSolucion`; `a los 2 segundos no vale y a las 2 horas y 1 segundo tampoco`; `con
    otro secreto no vale`; `un desafío firmado con la etiqueta de la vista previa no vale`; `una solución con 15 bits en cero no
    vale`; `un desafío de más de 600 caracteres no se decodifica`.
- [x] **Step 2: Correrlos y verlos fallar.**
  - `firma: lo firmado con una etiqueta no se lee con otra`; `un byte cambiado no se lee`; `un texto más largo que el máximo no se
    decodifica`.
- [x] **Step 3: Implementar.** `verificarSolucion` nunca lanza; compara firmas con `timingSafeEqual` (las dos por `firma.ts`).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** no quitar tildes; aceptar el desafío sin mirar el mínimo; contar los bits en cero en el último
  byte.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): dirección del sitio, generación y desafío`

---

### Task 3: Los permisos de altas

**Juicio:** integración, de riesgo alto (permisos).

**Files:**
- Create: `apps/cms/src/permisos/modulos/altas.ts` (`PERMISOS_ALTAS`, sección 16 del diseño)
- Modify: `apps/cms/src/permisos/catalogo.ts`, `apps/cms/src/panel/tablaDePermisos.ts` (fila «Altas» en `MODULOS`; las columnas
  «Ver» y «Administrar» ya existen)
- Create: migración `<fecha>_permisos_de_altas_valores`, después de `20261228_235500_credenciales_de_mercado_pago` (D71): solo los
  `ADD VALUE` de los dos permisos y de la acción `correoDePersona` de `cambios-de-acceso` (D73); su `down()` empieza con
  `comprobarQueLaTandaPuedeBajar`, como `20261227_231500_cobros_permisos_valores`
- Modify: `apps/cms/src/collections/registroDeCambios.ts` (`AccionDeRegistro` suma `correoDePersona`; la colección
  `CambiosDeAcceso.ts`, su opción), `apps/cms/src/lib/tandaDeMigraciones.ts` (su negativa primera en `NEGATIVAS`),
  `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`, y los tests que tocó la migración de permisos del 5
  (`2f9e8b7`): `unitarios/permisos/catalogo.test.ts`, `motor.test.ts`, `unitarios/panel/tabla-de-permisos.test.ts`,
  `tabla-de-casillas.test.ts`, `integracion/permisos-por-clave.test.ts`, `migracion-tanda-de-los-moldes.test.ts` y los tramos de
  cada test de migraciones que nombra la última (`grep -rln credenciales_de_mercado_pago apps/cms/tests`)
- Test: `apps/cms/tests/unitarios/permisos/altas.test.ts`, `apps/cms/tests/integracion/permisos-de-altas.test.ts`,
  `migracion-permisos-de-altas.test.ts` y `migracion-permisos-de-altas-sin-la-tanda.test.ts`

**Interfaces:**
- Produces: `altas.ver` (plataforma, requiere `clientas.ver`) y `altas.administrar` (plataforma, requiere `altas.ver` y
  `clientas.crear`), los dos `reservado: false`.

- [x] **Step 1: Tests, en rojo:** `el Dueño de Axs tiene los dos`; `la Titular y la Editora no tienen ninguno`; `una persona de
  cliente con un perfil que lista altas.ver no lo tiene` (nivel); `altas.administrar sin clientas.crear no se guarda en un perfil`;
  `el editor de perfiles muestra la fila Altas`; `revertir la tanda con un perfil que usa altas.ver se niega sin cambiar nada`;
  `revertir con una entrada correoDePersona en cambios-de-acceso se niega sin cambiar nada` (D73); `sin la tanda, la migración
  baja sola` (el test hermano, como los del 5).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Migración sobre `axs_verif_altas_permisos`: aplicar, revertir, aplicar. `correoDePersona` no tiene
  uso todavía (lo usa la tarea 18): su frase en `panel/frasesDelRegistro.ts` llega con ella.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** `altas.ver` de nivel cliente; la fila fuera de `MODULOS`; el `down()` sin la comprobación.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(permisos): permisos de altas`

---

### Task 4: Los parámetros de altas

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (grupo `altas`, sección 17 del diseño; lecturas como sistema `parametrosDeAltas(req)`;
  `campoNumericoDeCobros` y `campoDeCorreo` generalizados para el grupo nuevo, el de cobros sin cambios, D72)
- Modify: `apps/cms/src/cobros/textos.ts` (`completarMarcas` acepta cualquier marca; los tests de `unitarios/cobros/textos.test.ts`
  siguen verdes), `apps/cms/src/panel/rutas.ts` (`RUTA_DE_ALTAS`, la de la ficha y `RUTA_DE_PRIMEROS_PASOS`, D74)
- Create: `apps/cms/src/altas/textos.ts` (valores iniciales de los siete correos de la sección 18 del diseño, sin
  `{arrepentimiento}`: el pie lo agrega quien manda, D66, y de las condiciones)
- Create: migración `<fecha>_parametros_de_altas`, después de la de la tarea 3, en la tanda (D71)
- Modify: `apps/cms/src/lib/tandaDeMigraciones.ts`, `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts` y los tramos
  de los tests de migraciones que nombran la última (los que tocó `4c5fd43` del 5, más `migracion-permisos-de-altas.test.ts`)
- Test: `apps/cms/tests/integracion/altas/parametros.test.ts`, `migracion-parametros-de-altas.test.ts`,
  `migracion-parametros-de-altas-sin-la-tanda.test.ts`

**Interfaces:**
- Produces: `parametrosDeAltas(req): Promise<ParametrosDeAltas>`; `versionDeLasCondiciones(texto: string): string` (los primeros
  12 hexadecimales del SHA-256, sección 9 del diseño, paso 2); `MARCAS_DE_LOS_CORREOS_DEL_ALTA: Record<TipoDeCorreoDelAlta, readonly
  string[]>`. Las marcas se validan y completan con `primeraMarcaDesconocida`, `mensajeDeMarcaDesconocida` y `completarMarcas` del 5
  (D72): no se crea `marcas.ts`.
- Produces: `RUTA_DE_ALTAS` (`/altas`), `RUTA_DE_LA_FICHA_DEL_ALTA` (`/altas/:id`, como `RUTA_DE_LA_FICHA` de cobros) y
  `RUTA_DE_PRIMEROS_PASOS` (`/primeros-pasos`) en `panel/rutas.ts` (las vistas son de las tareas 18 y 19, D74).

- [x] **Step 1: Tests, en rojo:** `cada parámetro nace con su valor inicial`; `fuera de rango responde con su mensaje en castellano`
  (uno por campo numérico); `rubrosAbiertos no queda vacío`; `una marca que no existe en el correo accesos no se guarda`; `cambiar un
  parámetro de altas deja su entrada en cambios-de-parametros`; `ningún texto inicial tiene em-dash`; `la versión cambia si cambia
  una coma del texto`; `una persona sin parametros.editar no los cambia`; `{arrepentimiento} no es una marca permitida en ningún
  correo del alta` (el pie lo pone quien manda, D66; el test de que el correo que sale lo lleva es de la tarea 11); `los parámetros
  de cobros siguen con sus valores y sus mensajes` (la generalización no los cambia); Foco 12: `revertir con un parámetro del alta
  cambiado se niega sin cambiar nada` (D55); `sin la tanda, la migración baja sola`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El `down()` compara cada campo del grupo con su valor inicial y lanza su mensaje si alguno difiere.
  Migración sobre `axs_verif_parametros_altas`: aplicar, revertir, aplicar.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** aceptar `{clave}` en `consultaRecibida`; un máximo de horas de 169; el `down()` sin
  `comprobarQueLaTandaPuedeBajar`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): parámetros del alta`

---

### Task 5: La colección `altas`

**Juicio:** integración, de riesgo alto (datos personales y aislamiento).

**Files:**
- Create: `apps/cms/src/collections/Altas.ts` (sección 6 del diseño, con `venciendoDesde`, D64), `apps/cms/src/altas/dominio/transiciones.ts`
- Create: migración `<fecha>_coleccion_de_altas`, después de la de la tarea 4, en la tanda (D71): tabla, índices únicos de
  `referencia`, `huellaDeLaClave` y `huellaDelDesafio`, índice por `huellaDeLaDireccion` y `createdAt`; la columna `en_alta` de
  `clientas`
- Modify: `apps/cms/src/collections/Clientas.ts` (`enAlta`, casilla que escribe solo el sistema, con un hook como
  `soloElSistemaFijaLaAnonimizacion`, D59), `payload.config.ts`, `payload-types.ts`, `lib/tandaDeMigraciones.ts`,
  `migrations/index.ts`, `tests/integracion/reglas-de-aislamiento.test.ts` (de plataforma) y los tramos de los tests de
  migraciones que nombran la última
- Test: `apps/cms/tests/integracion/altas/coleccion.test.ts`, `apps/cms/tests/unitarios/altas/transiciones.test.ts`,
  `migracion-coleccion-de-altas.test.ts`, `migracion-coleccion-de-altas-sin-la-tanda.test.ts`

**Interfaces:**
- Produces: `TRANSICIONES_DEL_ALTA`; `cambiarEstado(alta, a, porque, quien): { estado; entradaDelHistorial }` (lanza ante una
  transición que no está).

- [x] **Step 1: Tests, en rojo:** `solo altas.ver la lee` (la Titular, la Editora y sin sesión: 403 o vacío, por REST y por API
  local con `overrideAccess: false`); `nadie la crea, la cambia ni la borra por REST, tampoco el Dueño de Axs`; `el historial no se
  reescribe`; `dos altas con la misma huella de desafío no se guardan`; `de pagada no se vuelve a vistaPrevia`; `de consulta no se
  pasa a pagando`; `el Dueño de Axs no lee huellaDeLaClave, huellaDelDesafio ni huellaDeLaDireccion por REST` (D59); `ninguna
  persona escribe clientas.enAlta`, `ni venciendoDesde`; `GET /api/altas del REST de Payload responde la lista a quien tiene
  altas.ver` (nada de `app/api/altas/` la tapa, D69); Foco 12: `revertir con una fila en altas se niega sin cambiar nada` (D55);
  `sin la tanda, la migración baja sola`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El `down()` cuenta las filas de `altas` y lanza su mensaje si hay alguna; quita `en_alta` solo
  si ninguna clienta la tiene en verdadero. Migración sobre `axs_verif_altas`.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** `read` con `altas.ver` de nivel cliente; quitar el índice único del desafío; una transición
  `vencida → vistaPrevia`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): colección de altas`

---

### Task 6: Crear un alta

**Juicio:** integración, de riesgo alto (crea clientes y sitios desde lo público).

**Files:**
- Create: `apps/cms/src/altas/servicios/crearAlta.ts`
- Test: `apps/cms/tests/integracion/altas/crear-alta.test.ts`

**Interfaces:**
- Consumes: `generacionPara`, `direccionDesdeMarca`, `siguienteDireccion`, `huellaConEtiqueta` (tarea 2), `paletaMasCercana` (1),
  `parametrosDeAltas` (4), `llenarConLaPlantilla` (por el `create` de `sitios`), `nuevaReferencia` (5, `cobros/dominio/dinero.ts`),
  `tomarOtroCandado` (5, `cobros/servicios/candado.ts`).
- Produces: `DatosDelAlta { rubro; nombre; marca; colores; prefiereOscuro; correo?; whatsapp? }`; `crearAlta(req, datos, origen:
  { origen: "sola"; desafio: string; huellaDeLaDireccion: string | null } | { origen: "axs" }): Promise<{ altaId; clave;
  referencia; slug }>` (`null` sin `PROXIES_DE_CONFIANZA`: no se cuenta el diario, D45);
  `capacidadDelAltaSola(req, huellaDeLaDireccion: string | null, ahora): Promise<{ estado: "abierta" | "cerrada" | "topeTotal" |
  "topeDeLaDireccion"; ocupacion: number }>` (`ocupacion` = vistas previas `sola` vivas sobre el tope; la usa `dificultadPara`);
  `nuevaClave(): { clave; huella }`; `huellaDeLaClave(clave, secreto)`. Un alta `sola` nace con `venceEl` a
  `horasDeUnaVistaPreviaNoReabierta` (D46).

- [x] **Step 1: Tests, en rojo:**
  - `crea el cliente, el sitio en borrador con la plantilla y el alta` (marca personal: el título de la portada dice «Hola, soy
    Ana.»; la paleta es la de `paletaMasCercana`; `generacion` guardada).
  - `en perfumes crea los seis productos de ejemplo del cliente nuevo`.
  - `si falla el sitio, no queda ni el cliente ni el alta` (una paleta inválida forzada).
  - `el sitio no se publica` (`_status` sigue en borrador) y `el cliente nace sin ninguna suscripción, tampoco una cortesía`
    (lo que hace que no salga al público; `servicioDisponible` falso solo lo confirmaría sin mirar `crearAlta`).
  - `dos altas con la misma marca dan dos direcciones`.
  - `con el alta sola cerrada, un rubro cerrado, el tope total o el de la dirección, no crea nada` (cuatro casos, conteo de las
    cuatro colecciones).
  - `el origen axs no mira los topes ni vence` (`venceEl` nulo), `no cuenta para el tope total` y `guarda creadaPor` (D59).
  - `la clave no se guarda: solo su huella`; `el cliente nace con enAlta`.
  - `un alta sola nace con venceEl a las 24 horas` (D46).
  - `con 9 abiertas y el tope en 10 (su mínimo), dos crear a la vez dejan 10 y uno recibe el tope` (dos promesas en paralelo,
    D59; con 300 el test armaría 299 sitios).
  - `dos crear a la vez con la misma marca dan dos direcciones` (el que pierde el índice único reintenta con el sufijo siguiente).
  - `sin huella de la dirección (sin PROXIES_DE_CONFIANZA) no mira el diario y sí el tope total` (D45).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Todo en una transacción, como sistema (`createLocalReq` con `ACTOR_DE_SISTEMA` e
  `initTransaction`); los topes se cuentan dentro de ella, después de `tomarOtroCandado(r, "altas:tope")` (DP7). El reintento por
  el índice único del slug es una transacción nueva entera, con el candado otra vez: el error deja abortada la primera (D77).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** crear el cliente fuera de la transacción; contar el tope sin el candado (falla el test de los
  dos a la vez); guardar la clave; contar las del origen `axs` en el tope.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): crear un alta con su sitio generado`

---

## Fase 2: rutas, cobro y accesos

### Task 7: Las rutas públicas del formulario

**Juicio:** integración, de riesgo alto (público).

**Files:**
- Create: `apps/cms/src/lib/cors.ts` (sale de `app/api/cobros/arrepentimiento/route.ts`, D72), `apps/cms/src/app/api/altas/opciones/route.ts`,
  `desafio/route.ts`, `nueva/route.ts` (crear, D69), `consultas/route.ts`, `apps/cms/src/altas/servicios/consultas.ts`,
  `limites.ts` (`direccionParaElAlta`, las claves de DP7), `correos.ts` (arma cada correo del alta con sus marcas y lo manda con
  `mandarUnaVez`)
- Modify: `apps/cms/src/app/api/cobros/arrepentimiento/route.ts` (usa `lib/cors.ts`, sin cambiar lo que responde),
  `apps/cms/src/cobros/servicios/avisar.ts` (`mandarUnaVez` sale de `avisar`, que la usa igual, D72),
  `packages/cms-client/src/alta/index.ts` (`OpcionesDelAltaSchema`, `PedidoDeAltaSchema`, `AltaCreadaSchema`,
  `PedidoDeConsultaSchema` y sus funciones)
- Test: `apps/cms/tests/integracion/altas/rutas-del-formulario.test.ts`, `packages/cms-client/tests/alta.test.ts`; siguen verdes sin
  tocarlos `integracion/cobros/arrepentimiento-sin-sesion.test.ts` y `correos.test.ts`

**Interfaces:**
- Consumes: `crearAlta`, `capacidadDelAltaSola` (6), `verificarSolucion` (2).
- Consumes: `direccionDeConfianza(cabeceras, entorno)` y `CLAVE_PARA_TODOS` (5, su D54), `origenDelSitioDeAxs` (5), `dificultadPara`
  (2), `respuestaDeDemasiadasSolicitudes` (5), `leerCuerpoConTope` (`cms-client`), `RUTA_DE_LA_FICHA_DEL_ALTA` (4).
- Produces: las cuatro rutas de la sección 15 del diseño; `cabecerasDeCors(req, { metodos, cabeceras, preflight? })` y
  `conCabeceras(respuesta, cabeceras)` en `lib/cors.ts` (el alta permite `X-Clave-Del-Alta`; nunca
  `Access-Control-Allow-Credentials`); `direccionParaElAlta(cabeceras, entorno): string | null` (DP7);
  `guardarConsulta(req, datos, huellaDelDesafio, huellaDeLaDireccion)`; `mandarUnaVez(req, { tipo, objeto, momento, para, asunto,
  texto }, deps): Promise<ResultadoDeAvisar>` en `avisar.ts` (fuera de toda transacción, una fila por `(tipo, objeto, momento)`).

- [x] **Step 1: Tests, en rojo:**
  - Foco 2 entero sobre `POST /api/altas/nueva` y sobre `consultas`.
  - Foco 8: `seis crear con un x-forwarded-for distinto cada uno y PROXIES_DE_CONFIANZA=1, desde la misma dirección de confianza,
    dan cinco altas y un 429`; `dos IPv6 del mismo /64 cuentan juntas`; `sin PROXIES_DE_CONFIANZA no hay diario y el minuto es 30
    para todos`; `el desafío lleva 18 bits con el 60 % del tope ocupado y 20 con el 85 %` (D45, D46).
  - `opciones lista solo los rubros abiertos y dice si hay transferencia`.
  - `CORS: con el origen del sitio de Axs, lo permite; con otro, sin la cabecera`; `OPTIONS contesta y permite X-Clave-Del-Alta`;
    `ninguna respuesta lleva Access-Control-Allow-Credentials` y `cms-client llama con credentials omit` (D59).
  - `con una cookie de sesión de una persona de Axs, crear sigue siendo del origen sola` (pasa por los topes).
  - `al tope total, crear responde 429 con su mensaje y Axs recibe un correo topeDeVistasPrevias por día` (dos topes el mismo día,
    un correo: la fila `altas.topeDeVistasPrevias` del día en `avisos-enviados`).
  - `una consulta guarda la fila y manda consultaRecibida a correoDeAvisosDeAxs; sin ese parámetro, la guarda igual`; `la undécima
    del día no manda consultaRecibida y queda para consultasDelDia` (D59).
  - `cms-client valida cada respuesta con Zod`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Zod con `.strict()`; la dirección, siempre con `direccionParaElAlta`, nunca el primer valor de
  `x-forwarded-for`. La advertencia sin `PROXIES_DE_CONFIANZA` al arrancar en producción ya la deja
  `advertirSiNoHayProxiesDeConfianza` del 5 en el `onInit`: no se suma otra (D72). Los correos, después de responder o de
  confirmar, nunca dentro de una transacción.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** decir en el mensaje cuál barrera falló; mirar `req.user`; CORS con `*`; leer el primer
  `x-forwarded-for` (falla el Foco 8); la dificultad fija en 16.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): rutas públicas del formulario`

---

### Task 8: La vista previa del alta en el CMS

**Juicio:** integración, de riesgo alto (lo que ve alguien sin cuenta).

**Files:**
- Create: `apps/cms/src/altas/dominio/tokenDeVista.ts`, `apps/cms/src/altas/servicios/vistaPrevia.ts`,
  `apps/cms/src/app/api/altas/actual/route.ts`, `actual/paleta/route.ts`, `vista-previa/route.ts`
- Modify: `apps/cms/src/secciones/vistaPrevia/leerBorrador.ts` (exporta `leerVistaPreviaDelAlta`, que usa `armarVistaPrevia` como
  sistema y con `avisos: []`), `apps/cms/next.config.ts` (`logging.incomingRequests.ignore` para `/api/altas/`, D54),
  `packages/cms-client/src/alta/index.ts` (`ResumenDelAltaSchema`, `obtenerResumenDelAlta`, `cambiarPaletaDelAlta`,
  `obtenerVistaPreviaDelAlta`, todas con la clave en `X-Clave-Del-Alta`; `obtenerResumenDelAlta` acepta una prueba de trabajo
  resuelta, D60)
- Test: `apps/cms/tests/integracion/altas/vista-previa.test.ts`, `apps/cms/tests/unitarios/altas/token-de-vista.test.ts`

**Interfaces:**
- Produces: `firmarTokenDelAlta({ alta, sitio, clave }, secreto, ahora): string` (`clave` = los primeros 8 caracteres de
  `huellaDeLaClave`, D59), con `firma.ts` y la etiqueta `alta-vista-previa` (D72); `leerTokenDelAlta(token, secreto, ahora): {
  alta; sitio; clave; vence } | null`.
- Produces: `claveDeLaPeticion(req): string | null` (lee `X-Clave-Del-Alta` con la forma de DP3); `altaPorClave(req, clave, ahora):
  Promise<Alta | null>` (vigente, en `vistaPrevia` o `pagando`, sin `venciendoDesde`, D64); `conElAlta(payload, clave, ahora, fn:
  (req, alta) => Promise<T>)` (busca el alta sin candado y, si no es vigente, responde como a una que no existe sin tomar ninguno;
  si es, toma `conCandado(payload, alta.referencia, ...)` y la vuelve a leer y mirar adentro: lo usan las cuatro rutas de la clave,
  D49). `fn` solo lee y escribe el alta, su cliente y su sitio: nunca llama un servicio del 5 que abra su transacción (D64).
  `resumenDelAlta(req, alta, ahora, prueba?: { desafio; solucion }): Promise<ResumenDelAlta>` (con `direccionDeLaVista`; con una
  prueba que `verificarSolucion` acepta, pasados 10 minutos desde la creación, anota `reabiertaEn` y pasa `venceEl` a
  `diasDeLaVistaPrevia` desde la creación, D46 y D60; la prueba viaja en las cabeceras `X-Desafio-Del-Alta` y
  `X-Solucion-Del-Alta` del `GET actual`); `cambiarPaleta(req, alta, paleta)` (también cuenta como reabierta pasados 10 minutos).

- [x] **Step 1: Tests, en rojo:**
  - Foco 1 entero (REST, con el mismo cuerpo de 404). Las altas vencidas y pagadas del Foco se arman escribiendo como sistema en
    `altas`, sin las tareas 10 a 12 (D59).
  - `una clave en la dirección no abre nada`: `/api/altas/<clave>` no es una ruta del alta (cae en el REST de Payload, que sin
    sesión no devuelve ninguna fila) y `/api/altas/actual?clave=<clave>` sin la cabecera responde el 404 del alta (D54, D69).
  - `después de Enlace nuevo, un token sacado con la clave anterior no vale` (se simula cambiando `huellaDeLaClave` como sistema).
  - `el resumen pedido a los 11 minutos con una prueba de trabajo nueva anota reabiertaEn y pasa venceEl a 7 días`;
    `a los 11 minutos sin prueba nueva, no`; `con una prueba ya usada, no`; `cambiar la paleta a los 11 minutos, sí`; `a los 5
    minutos, no` (D46, D60; el caso de «Pagar» es de la tarea 10).
  - `con venciendoDesde escrito, las rutas de la clave responden el 404 de siempre` (D64).
  - `la vista trae el borrador con siluetas y sin avisos`; `después de cambiar la paleta, la trae con la nueva`.
  - `una paleta de otro molde responde su mensaje y no cambia nada`.
  - `el resumen no trae el correo en el origen sola antes de pagar` y `trae el que cargó Axs en el origen axs`.
  - `la dirección de la vista usa URL_BASE_DE_VISTA_PREVIA_GENERICOS con el slug`.
  - `pasado el límite por clave responde 429`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** no comprobar el slug del host; firmar con la etiqueta de la vista previa del panel; devolver
  los avisos; no comparar la `clave` del token; aceptar la clave en la dirección.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): vista previa del alta`

---

### Task 9: Lo que falta del proyecto 5: la guarda de B3 y el contador de cupones

**Juicio:** integración, de riesgo alto (dinero). Una hora: B1 a B3 ya son del 5 (su D62, D47 de este expediente); la guarda y
el contador siguen pendientes en el código de `1cf1a7f` (D65).

**Files:**
- Modify: `apps/cms/src/cobros/servicios/iniciarSuscripcion.ts` (la guarda en `comprobarQueSeDescarta`, que corre antes y dentro
  del candado de la suscripción; su mensaje exportado), `apps/cms/src/app/api/cobros/cotizar/route.ts` (usa el contador nuevo, sin
  cambiar lo que responde)
- Create: `apps/cms/src/cobros/servicios/cuponesFallidos.ts` (el contador sale de la ruta de `cotizar`: la clave, el tope de 200 por
  hora y la reserva antes de todo `await`)
- Test: `apps/cms/tests/integracion/cobros/iniciar-suscripcion.test.ts` y `precios-y-cotizar.test.ts` (los del 5; no existe
  `cotizar.test.ts`)

**Interfaces:**
- Consumes (comprobadas en el código el 2026-12-28): `informarTransferencia(req, cobroId, datos, deps?)` con el actor de sistema
  (B1); `cobroId` en la variante de transferencia de `SuscripcionIniciada` (B2); `descartarSuscripcionPendiente(req, suscripcionId,
  deps?)` (B3); `cotizarParaElPublico(req, pedido, ahora)`; `sumarAlRateLimit` y `restarAlRateLimit`.
- Produces: `descartarSuscripcionPendiente` también se niega con un cobro de transferencia `pendiente` con
  `transferencia.informadaEn` (informado y sin rechazar, D48), con `MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA = "Hay una transferencia
  informada esperando la confirmación."` (exportado, así `vencerAlta` distingue `transferenciaInformada` de `pagoEnCurso`).
- Produces: `conElTopeDeCuponesFallidos<T>(ahora, traeCupon, fn: () => Promise<{ resultado: T; fallido: boolean }>): Promise<{
  ok: true; resultado: T } | { ok: false; reiniciaEn: number }>` en `cuponesFallidos.ts` (reserva el lugar antes de `fn`, lo
  devuelve si no fue un fallido); `probarCupon(req, pedido: PedidoDeCotizacion, ahora): Promise<{ resultado: "vale" } | {
  resultado: "noVale"; mensaje } | { resultado: "tope"; reiniciaEn }>` (el mismo control de `cotizar`, D52).

- [x] **Step 1: Tests, en rojo:** `descartar con una transferencia informada y sin rechazar se niega con su mensaje sin cambiar
  nada` (ni el débito ni el cobro ni la suscripción); `un cupón fallido por probarCupon cuenta para el tope de cotizar` (con 200
  fallidos de la hora entre los dos caminos, el siguiente `cotizar` con código responde 429 y el siguiente `probarCupon` da `tope`).
  Además, como regresión (pasan antes y después, no cuentan como rojo): `descartar con la transferencia rechazada, sí`; `descartar
  con la transferencia pendiente sin informar, sí`; `cotizar sin código no entra en el tope` (lo que el 5 ya hace).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Una condición en `comprobarQueSeDescarta`; el contador, una función que usan la ruta y
  `probarCupon`.
- [x] **Step 4: Verde y suite completa** (con los tests del 5).
- [x] **Step 5: Validar rompiendo:** mirar solo los cobros aprobados (falla el primero); contar los fallidos de `probarCupon` aparte;
  reservar el lugar después del primer `await` (falla el test de ráfaga del 5 en `precios-y-cotizar.test.ts`).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `fix(cobros): no descartar una transferencia informada`

---

### Task 10: Pagar, informar la transferencia y el estado de la vuelta

**Juicio:** integración, de riesgo alto (dinero).

**Files:**
- Create: `apps/cms/src/altas/servicios/pagar.ts`, `apps/cms/src/app/api/altas/actual/pagar/route.ts`,
  `actual/transferencia/route.ts`, `estado/[referencia]/route.ts`
- Modify: `packages/cms-client/src/alta/index.ts` (`PedidoDePagoSchema`, `PagoIniciadoSchema`, `EstadoDelAltaSchema` y sus
  funciones)
- Test: `apps/cms/tests/integracion/altas/pagar.test.ts`, `estado.test.ts`

**Interfaces:**
- Consumes: `iniciarSuscripcion`, `descartarSuscripcionPendiente`, `informarTransferencia`, `servicioDisponible`, `entregarSucesos`,
  `diasDeCobros` (5); `probarCupon` y `MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA` (9); `conElAlta` (8); `versionDeLasCondiciones` (4).
- Produces: `pagarAlta(payload, clave, pedido, deps): Promise<PagoIniciado>` (los pasos 1 a 8 de la sección 9 del diseño, en las
  tres fases de D64: decidir y escribir con `conElAlta`; B3 e `iniciarSuscripcion` sin candado; guardar `suscripcion` con
  `conElAlta`); `informarTransferenciaDelAlta(payload, clave, datos, deps)` (lee el `cobroId` con `conElAlta`, informa sin candado y
  llama `entregarSucesos`); `estadoDelAlta(req, referencia, ahora): Promise<EstadoDelAlta>`; `ocultarCorreo(correo): string`.

- [x] **Step 1: Tests, en rojo:**
  - `pagar inicia una suscripción genérica con el correo y la vuelta a /alta/listo/<referencia>` (en la llamada del falso).
  - `dos pagar iguales dan el mismo link y no suman intentos`; `con un cupón del 15 % el débito es 25415`; `un monto en el cuerpo se
    rechaza` (`strict`).
  - `sin aceptar las condiciones, o con otra versión, su mensaje y nada cambia`.
  - `pagar pasa a pagando y extiende venceEl a 72 horas`; `en el origen axs no le pone venceEl` (D59); `pagar un alta pagada responde
    su mensaje`; `pagar a los 11 minutos de creada cuenta como reabierta` (D60, el caso que la tarea 8 deja acá).
  - `iniciarSuscripcion y descartarSuscripcionPendiente corren con el candado del alta libre` (un espía sobre los dos toma
    `pg_try_advisory_xact_lock` con la referencia del alta desde otra conexión y lo consigue; D64).
  - Foco 10 entero: `tarjeta y después transferencia dan una suscripción viva y la anterior dadaDeBaja con su débito cancelando`;
    `transferencia rechazada y después tarjeta`; `con una transferencia informada sin rechazar, cambiar de medio responde Ya hay un
    pago en curso`; `el cuarto intento responde su mensaje`; `el sexto pagar de la hora responde 429`; `un cupón inventado responde
    el mensaje de cotizar y cuenta como fallido`.
  - `sin la dirección del sitio de Axs en URLS_DE_RETORNO_PERMITIDAS responde No pudimos iniciar el pago` (el
    `MENSAJE_DE_LA_URL_DE_RETORNO` del 5 no llega a la persona, D59); los tests ponen `URL_DEL_SITIO_DE_AXS` y
    `URLS_DE_RETORNO_PERMITIDAS` con `https://` (D75).
  - `la transferencia se informa una vez`: `la segunda con el mismo texto responde lo mismo y no cambia nada`, `con otro texto
    responde su mensaje` (D77); `informar manda transferenciaInformada a correoDeAvisosDeAxs` (por `entregarSucesos`).
  - Foco 6 entero; `el estado dice pagado cuando servicioDisponible es verdadero, accesosEnviados con el envío hecho y
    accesosDemorados a los 11 minutos con fallido, correoEnUso o pendiente` (D59; `accesos.envio` se escribe como sistema, sin la
    tarea 11, como en la 8); `ocultarCorreo de ana.gomez@gmail.com da a***@gmail.com`.
  - El caso `pagar y vencerAlta a la vez` es de la tarea 12, que hace `vencerAlta`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Como actor de sistema, con la clave comprobada antes; lo del alta dentro de `conElAlta`, lo del 5
  fuera (D64).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** tomar el plan del cuerpo; no extender `venceEl`; devolver el correo entero en el estado;
  cambiar de medio sin descartar (falla el Foco 10); llamar `iniciarSuscripcion` dentro de `conElAlta` (falla el del espía).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): pagar desde la vista previa`

---

### Task 11: Entregar los accesos y reintentarlos

**Juicio:** integración, de riesgo alto (crea cuentas).

**Files:**
- Create: `apps/cms/src/altas/servicios/entregarAccesos.ts`
- Modify: `apps/cms/src/claves/claveProvisoria.ts` (`aplicarClaveProvisoria(req, idPersona, opciones?: { horas?: number; ahora?:
  Date })`, acotadas como hoy; `ahora` para el reloj de los tests, D77), `apps/cms/src/collections/reglasDeDuenos.ts` (exporta
  `perfilDuenoGuardado`), `apps/cms/payload.config.ts` (`registrarElOyenteDelAlta()`, al lado de `registrarLosCorreosDeCobros()`,
  con el oyente en `globalThis` como el de los correos del 5, D64)
- Test: `apps/cms/tests/integracion/altas/accesos.test.ts`, `apps/cms/tests/integracion/clave-provisoria.test.ts`

**Interfaces:**
- Consumes: `mandarUnaVez`, `pieDeLosCorreosALaClienta`, `enlaceDelBotonDeArrepentimiento` (5, D66 y D72); `RUTA_DE_PRIMEROS_PASOS`
  y `RUTA_DE_LA_FICHA_DEL_ALTA` (4, D74); `correoDeAvisosDeAxs` (5).
- Produces: `entregarAccesos(payload, altaId, deps): Promise<"entregados" | "yaEntregados" | "correoEnUso" | "fallido">` (pasos 1
  a 4 de la sección 10 del diseño dentro de `conCandado(payload, alta.referencia, ...)`, y 5 y 6 después de confirmar; `noSalio`
  del `Correo` cuenta como `fallido`, D67); `reintentarAccesos(payload, altaId, deps, quien?: Persona): Promise<"reenviados" |
  "yaEligioSuClave" | "fallido">` (como sistema o con la persona del panel, D44); `oyenteDelAlta(suceso, req)` (con
  `suscripcionActivada` y `primeraVez`, busca el alta por el cliente del suceso; idempotente: el 5 entrega al menos una vez) y
  `registrarElOyenteDelAlta()`.

- [x] **Step 1: Tests, en rojo:**
  - `al activarse la suscripción, nace la Titular del cliente con la marca de la provisoria y le llega el correo accesos con la
    clave, el panel y Primeros pasos, y al final el pie del arrepentimiento del 5` (correo en memoria del 5, D56 y D66); `el pie
    sale aunque Axs haya borrado todo el cuerpo del texto` (D66); `el cliente deja de estar enAlta`.
  - `el oyente encuentra el alta por el cliente aunque alta.suscripcion siga vacía` (el paso 3 de pagar no llegó, D64).
  - `con esa clave entra y tiene que elegir otra` (el endpoint de siempre); `la provisoria vence a las 72 horas`.
  - Foco 3: `el oyente y entregarAccesos a la vez dan una persona, una provisoria y un correo` (dos promesas en paralelo); `el mismo
    suceso entregado dos veces por la bandeja del 5 da un correo`.
  - Foco 7: `un Correo cuyo enviar no termina nunca (el proceso que muere entre la confirmación y el correo) deja envio pendiente;
    a los 11 minutos reintentarAccesos manda un correo con una provisoria que entra y la primera ya no entra`; `con la persona que
    ya eligió su contraseña, reintentar no hace nada`. (Un `Correo` que lanza no sirve para esto: `mandarUnaVez` atrapa el error y
    el envío queda `fallido`, que es otro caso de abajo.)
  - `con el correo de una persona que ya existe, no la toca y queda correoEnUso`, y `altaPagada lo dice`.
  - `si el envío falla (el Correo lanza), la persona queda creada y el envío en fallido`.
  - `con un Correo que devuelve noSalio (sin adaptador, en cualquier entorno), queda fallido y la clave no sale en ningún log`
    (D67); `sin URL_DEL_SITIO_DE_AXS, accesos no sale y queda fallido` (el pie no se puede armar, D66).
  - `una suscripción activada sin alta no hace nada`; `la segunda activación (primeraVez falso) tampoco`.
  - `aplicarClaveProvisoria sin opciones sigue usando horasDeClaveProvisoria` (el panel no cambia).
  - `ningún log lleva la clave`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** El oyente recibe la petición de sistema de `entregarSucesos`, sin transacción (la del 5 ya
  confirmó); persona, provisoria y alta en la transacción de `conCandado` (`aplicarClaveProvisoria` usa esa misma, no abre otra);
  el correo, después de confirmar, con `mandarUnaVez` y el tipo `altas.accesos` (el `momento` es el intento: un reintento es otra
  fila).
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** mandar el correo antes de confirmar; sumar el cliente a la persona que ya existe; entregar sin
  el candado; que el reintento llame a `entregarAccesos` (falla el Foco 7).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): accesos por correo al pagar`

---

### Task 12: `altas:avanzar`: vencer, avisar, reintentar y olvidar

**Juicio:** integración, de riesgo alto (borra datos).

**Files:**
- Create: `apps/cms/src/altas/servicios/vencer.ts`, `apps/cms/src/scripts/altas/avanzar.ts`, su entrada en `apps/cms/package.json`
- Modify (D72, sin cambiar la conducta del 5): `apps/cms/src/cobros/servicios/borrarContenido.ts` (el borrado del sitio, sus
  versiones, los productos y los archivos, con los archivos del disco después de confirmar, sale a una función sin la regla de quién
  opera), `apps/cms/src/cobros/servicios/conciliar.ts` y `candado.ts` (`conCandadoDeLaCorrida(payload, clave, fn)` sale de
  `conciliar`), `apps/cms/src/cobros/servicios/avisar.ts` (`correoDelSuceso` no arma `transferenciaRechazada` para un cliente
  `enAlta`, D68)
- Test: `apps/cms/tests/integracion/altas/avanzar.test.ts`; siguen verdes sin tocarlos `integracion/cobros/borrar-contenido.test.ts`,
  `conciliar.test.ts` y `correos.test.ts`

**Interfaces:**
- Consumes: `descartarSuscripcionPendiente` y `MENSAJE_DE_UNA_TRANSFERENCIA_INFORMADA` (5, con la guarda de la tarea 9),
  `entregarAccesos` y `reintentarAccesos` (11), `conCandado`, `mandarUnaVez`, `ahoraDeLaCorrida`, `manejoDeLaBase` (5).
- Produces: `vencerAlta(payload, altaId, deps, ahora, opciones?: { descartadaPor?: Persona }): Promise<"vencida" | "descartada" |
  { salteada: "pagoEnCurso" | "transferenciaInformada" | "tocadaPorAxs" }>` (con `descartadaPor`, la usa «Descartar» del panel de la
  tarea 18: no mira `venceEl`, el origen ni «tocada por Axs», y termina en `descartada`; la sección 13 del diseño, paso 1, en las
  tres fases de D64: candado del alta, releer, tocada por Axs, sin
  suscripción borrar ahí mismo o escribir `venciendoDesde`; B3 sin candado; candado del alta, releer, borrar o deshacer la marca);
  `avisarTransferenciasRechazadas(payload, deps, ahora)`; `avanzarAltas(payload, deps, ahora): Promise<ResumenDeAvanzar>` (con
  `otraCorridaEnCurso`, como `conciliar`).

- [x] **Step 1: Tests, en rojo:**
  - `una vencida sin suscripción borra el cliente, el sitio, sus versiones, los productos y los archivos`.
  - `una vencida con suscripción pendiente la descarta con B3, borra el sitio y deja el cliente con anonimizadaEn y la dirección
    libre` (`crearAlta` con la misma marca vuelve a dar esa dirección).
  - Foco 9 entero: `el falso aprueba un pago desde un gancho que corre después del paso 1 y antes de B3: nada borrado, el alta no
    vencida y sin venciendoDesde`; `con una transferencia informada sin rechazar, salteada transferenciaInformada`; `con una cortesía
    del cliente (crearCortesia, D76), una persona o el sitio publicado una vez, tocadaPorAxs` (tres casos); `con la transferencia
    rechazada, vence después del plazo extendido`.
  - `pagar y vencerAlta a la vez sobre un alta sin suscripción: o se paga o se vence, nunca una suscripción de un cliente borrado`
    (dos promesas en paralelo, D49; viene de la tarea 10).
  - `una corrida que murió con venciendoDesde escrito la retoma la siguiente` (la suscripción ya descartada cuenta como descartada,
    D64); `B3 corre con el candado del alta libre` (el mismo espía de la tarea 10).
  - Foco 4 entero.
  - `una transferencia rechazada manda transferenciaRechazadaDelAlta al correo del alta una vez y extiende venceEl 72 horas`, con el
    pie del arrepentimiento (D66); `el oyente de correos del 5 no manda transferenciaRechazada por ese rechazo` (un solo correo a la
    persona, D68), y `sí la manda para un cliente que no está en alta` (lo que el 5 ya hace).
  - `el alta vencida pierde nombre, marca, colores y huella; el correo queda mientras algún débito siga cancelando y se borra en la
    corrida siguiente a que todos estén cancelado` (D59).
  - `una huella de la dirección de 25 horas se borra, en altas y en consultas; una de 23, no` (D59).
  - `una pagada sin accesos los recibe`; `una con envio fallido los reintenta`; `una consulta de 181 días se borra y una de 179 no`;
    `pasadas 10 consultas del día sale un solo consultasDelDia`.
  - `dos corridas a la vez no se pisan` (la segunda responde `otraCorridaEnCurso` sin tocar nada); `correrlo dos veces el mismo día
    no cambia nada la segunda`.
  - `la salida no lleva ningún dato personal`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Sobre una base `axs_verif_altas_avanzar` nueva, con las altas armadas por `crearAlta` y las personas
  y cortesías por las fábricas (D59, D76), borrada al terminar. El borrado usa la función que sale de `borrarContenido` (con
  `db.deleteMany` y los archivos después de confirmar, M13 del 5), nunca `payload.delete` del sitio dentro de la transacción.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** borrar sin leer de nuevo dentro del candado; borrar antes de llamar a B3 (falla el Foco 9);
  borrar el cliente con suscripción; vencer las del origen `axs`; no mirar las suscripciones del cliente fuera del alta; llamar B3
  dentro del candado del alta (falla el del espía); no mirar `enAlta` en `correoDelSuceso` (falla el de un solo correo).
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(alta): vencer las vistas previas sin pagar`

---

## Fase 3: los sitios

### Task 13: El sitio de Axs y su marco común

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/` (`package.json` con las versiones de D39, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`,
  `eslint.config.mjs`, `vitest.config.ts`, `PRODUCT.md` con sus diales de calibración), `app/(marco)/layout.tsx` (un layout
  raíz por grupo, sin `app/layout.tsx` común, D61), `app/globals.css`, `app/global-not-found.tsx` (con
  `experimental.globalNotFound` en `next.config.ts`), `components/CabeceraDeAxs.tsx`, `components/PieDeAxs.tsx`, `lib/textos.ts`,
  `lib/paleta.ts`, `lib/fuentes.ts`, `lib/cms.ts`
- Modify: `pnpm-lock.yaml` (solo el paquete nuevo del espacio de trabajo)
- Test: `sites/axs/tests/marco.test.tsx`, `textos.test.ts`, `paleta.test.ts`

**Interfaces:**
- Produces: `PALETA_DE_AXS` (con `armarPaletaDelCatalogo`, D30); `FUENTES_DE_AXS` (`lib/fuentes.ts`, las variables de las dos
  fuentes para el `<html>` de cada layout raíz); `CabeceraDeAxs({ children? })` (con el enlace fijo a
  `RUTA_DEL_ARREPENTIMIENTO`, fuera del hueco, D61), `PieDeAxs({ children? })` (con los enlaces fijos a `/alta/condiciones` y a
  `RUTA_DEL_ARREPENTIMIENTO`, fuera del hueco, D56); `TEXTOS_DEL_SITIO` (con su parte
  `alta`); `opcionesDelCms(): OpcionesCliente` (con `credentials: "omit"`).

- [x] **Step 1: Tests, en rojo:** `la paleta pasa AA en los pares de los moldes genéricos`; `el layout pone las dos variables de
  fuente y las de la paleta en html`; `ningún .tsx escribe texto` (el test de la aplicación genérica, copiado); `ninguna fuente
  prohibida`; `la cabecera dibuja lo que recibe en children`; `el pie enlaza /alta/condiciones y el botón de arrepentimiento aunque
  no reciba children` (D56); `la cabecera enlaza el botón de arrepentimiento aunque no reciba children` (D61); `no hay
  app/layout.tsx y el 404 sale de global-not-found` (D61); `las respuestas de /alta/** llevan frame-ancestors 'none' y Referrer-Policy no-referrer` (D59); `el 404
  responde con su frase`.
- [x] **Step 2: Correrlos y verlos fallar.** Run: `pnpm --filter @axs/sitio-axs test`
- [x] **Step 3: Implementar.** `pnpm install` para enlazar el paquete: el lockfile solo suma el importador `sites/axs`, sin
  ninguna versión nueva (se revisa el diff); `pnpm audit` sin avisos nuevos.
- [x] **Step 4: Verde, `pnpm --filter @axs/sitio-axs build` y suite completa.**
- [x] **Step 5: Captura** a 390 y a 1440 en el puerto 3106 de la página 404 con el marco, para Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): la aplicación y su marco común`

---

### Task 14: `/alta`: el contrato, las preguntas y la consulta

**Juicio:** diseño.

**Files:**
- Create: `sites/axs/app/(marco)/alta/page.tsx`, `app/(marco)/alta/layout.tsx`, `components/alta/Preguntas.tsx` (cliente), `PasoRubro.tsx`,
  `PasoNombre.tsx`, `PasoMarca.tsx`, `PasoColores.tsx`, `FormularioDeConsulta.tsx`, `lib/alta/direccion.ts`,
  `lib/alta/desafio.worker.ts`
- Test: `sites/axs/tests/alta/contrato.test.ts`, `preguntas.test.tsx`, `consulta.test.tsx`

**Interfaces:**
- Consumes: `leerParametrosDelAlta`, `direccionDelAlta`, `OPCIONES_DE_COLOR` (1); `obtenerOpcionesDelAlta`, `pedirDesafio`,
  `crearAlta`, `mandarConsulta` (7, en `cms-client/src/alta/index.ts`); `resolverDesafio` (2, en `alta/claves.ts`); `obtenerPrecios`
  (5).
- Produces: `direccionDelAlta` reexportada para el proyecto 7 desde `lib/alta/direccion.ts`.

- [x] **Step 1: Tests, en rojo:**
  - Foco 5 entero (la página responde 307 con la dirección esperada).
  - `con plan y rubro arranca en el nombre`; `sin nada arranca en el plan`; `aMedida muestra el formulario breve`.
  - `con el alta cerrada, plan=generico muestra la consulta con el plan anotado`.
  - `el desafío se resuelve mientras contesta y el botón espera si no terminó`; `al crear lleva a /alta/abrir/<clave>`.
  - `la trampa no está en el orden del teclado ni para el lector de pantalla`; `cada paso es un fieldset con su legend y el foco va
    al título del paso nuevo`; `los errores se leen con aria-live`.
  - `con la cookie axs_alta viva ofrece seguir`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Los textos de `TEXTOS_DEL_SITIO.alta`; los planes de `obtenerPrecios`; motion de la restricción global.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Medición:** cuánto tarda el desafío en el Chromium de Playwright con la CPU 4 veces más lenta, con 16 y con 20 bits;
  si 16 pasa de 5 segundos o 20 pasa de 30, se anota en `decisiones.md` y se baja el escalón (DP4).
- [x] **Step 6: Capturas** de cada paso a 390 y a 1440, para Fabricio.
- [x] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): preguntas del alta`

---

### Task 15: La vista del alta en la aplicación genérica

**Juicio:** integración, de riesgo alto (lo que ve alguien sin cuenta).

**Files:**
- Create: `sites/genericos/app/(vista-previa)/s/[slug]/vista-previa/alta/page.tsx` (dibuja con `components/VistaDelBorrador.tsx`,
  como `en-vivo/page.tsx` dibuja con lo suyo; las fuentes y la paleta del molde las pone la página, porque el layout de la vista
  previa fija las de marca personal en `<html>`), `components/SinSalir.tsx`
- Modify: `sites/genericos/proxy.ts` (`frame-ancestors` con el origen de `URL_DEL_SITIO_DE_AXS` en `/vista-previa/alta`, leído en
  cada pedido como el del panel), `packages/secciones/src/vistaPrevia/panel.ts` (`origenDelSitioDeAxs()`, hermana de
  `origenDelPanel` con la misma validación, D72). `next.config.ts` no cambia: su `logging.incomingRequests.ignore` ya cubre todo
  `/vista-previa...`
- Test: `sites/genericos/tests/vista-del-alta.test.tsx`, `tests/proxy.test.ts`, `tests/configuracion.test.ts`

**Interfaces:**
- Consumes: `obtenerVistaPreviaDelAlta(slug, token, opciones)` (8); `VistaDelBorrador`, `TIPOGRAFIAS` (genéricos).

- [x] **Step 1: Tests, en rojo:** `con un token que vale dibuja el borrador con la tipografía y la paleta del molde`; `con el token de
  otro host, sin token o vencido lleva a no-disponible sin dibujar nada`; `solo la enmarca el sitio de Axs` y `sin la variable,
  frame-ancestors 'none'`; `SinSalir deja las anclas y cancela el resto`; `no pone cookie ni enciende el modo borrador`; `la
  respuesta lleva no-store y noindex`; `en perfumes dibuja con las fuentes de perfumes aunque el layout ponga las de marca
  personal`; `el registro no escribe /vista-previa/alta?token=...` (en `configuracion.test.ts`: la expresión que ya está lo cubre;
  es un test de regresión, no rojo).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Validar rompiendo:** tomar el slug de la consulta y no del host; `frame-ancestors *`.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(genericos): vista previa del alta`

---

### Task 16: `/alta/<clave>`: la vista y el pago

**Juicio:** diseño, de riesgo alto (dinero).

**Files:**
- Create: `sites/axs/app/(marco)/alta/abrir/[clave]/route.ts`, `app/(marco)/alta/[clave]/page.tsx`, `app/(marco)/alta/condiciones/page.tsx`,
  `components/alta/VistaYPago.tsx`, `Pago.tsx` (cliente), `Paletas.tsx`, `Transferencia.tsx`, `EnlaceVencido.tsx`
- Test: `sites/axs/tests/alta/abrir.test.ts`, `pago.test.tsx`, `condiciones.test.tsx`

**Interfaces:**
- Consumes: `obtenerResumenDelAlta`, `cambiarPaletaDelAlta` (8), `cotizar` y `obtenerPrecios` (5), `pagarAlta`,
  `informarTransferenciaDelAlta` (10).

- [x] **Step 1: Tests, en rojo:**
  - `abrir guarda la cookie (DP6) y redirige con 303 conservando periodicidad y cupon`; `una clave con otra forma da el enlace
    vencido sin preguntar al CMS`; `la página manda la clave al CMS en X-Clave-Del-Alta y nunca en la dirección` (D54).
  - `el marco apunta a la dirección de la vista del resumen y lleva sandbox allow-scripts allow-same-origin`; `cambiar de paleta pide
    un resumen nuevo y recarga el marco con su token` (D59).
  - `el total sale de cotizar y cambia con el cupón`; `un cupón que no vale muestra el mensaje del 5`; `con cupon en la dirección
    viene escrito`.
  - `sin transferenciaDisponible no ofrece transferencia`; `Pagar sin condiciones muestra su mensaje`; `Pagar muestra el correo
    entero y pide confirmarlo antes de seguir` (D59).
  - `automático lleva a urlDePago sin referente`; `transferencia muestra datos, monto y Ya transferí, y después de informar, el
    texto de espera`; `con la transferencia rechazada muestra el motivo y Probar de nuevo con transferencia o tarjeta` (D51);
    `Ya hay un pago en curso y el cuarto intento muestran sus mensajes` (D52).
  - `el pie de /alta/<clave> enlaza el arrepentimiento` (D56).
  - `en 390 la vista ocupa la pantalla y el pago abre desde la franja`.
  - `condiciones muestra el texto del parámetro`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas** a 390 y a 1440 con marca personal y con perfumes, con paleta clara y oscura, para Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): vista previa con el pago`

---

### Task 17: `/alta/listo/<referencia>`

**Juicio:** integración.

**Files:**
- Create: `sites/axs/app/(marco)/alta/listo/[referencia]/page.tsx`, `components/alta/Esperando.tsx` (cliente)
- Test: `sites/axs/tests/alta/listo.test.tsx`

**Interfaces:**
- Consumes: `consultarEstadoDelAlta` (10).

- [x] **Step 1: Tests, en rojo:** `pregunta cada 3 segundos durante dos minutos y después cada 15` (relojes falsos); `con pagado dice
  que los accesos están saliendo y con accesosEnviados dice a qué correo`; `con rechazado ofrece volver con la clave de la cookie, y
  sin cookie, empezar de nuevo`; `con vencido o una referencia que no existe, el enlace vencido`; `nunca dice pagado por lo que
  trae la dirección`; `deja de preguntar al llegar a accesosEnviados`; `con accesosDemorados dice que Axs escribe en el día y deja
  de preguntar` (D59).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(sitio-axs): vuelta del pago`

---

## Fase 4: panel y cierre

### Task 18: «Altas» en el panel de Axs y el alta hecha por Axs

**Juicio:** integración, de riesgo alto (acciones sobre cuentas y clientes).

**Files:**
- Create: `apps/cms/src/panel/vistas/Altas.tsx`, `FichaDelAlta.tsx`, `NuevaAlta.tsx`, `apps/cms/src/altas/servicios/panel.ts`,
  `apps/cms/src/app/api/altas/panel/route.ts` y `panel/[id]/[accion]/route.ts`
- Modify: `apps/cms/src/panel/menu.ts` (ítem «Altas» del espacio Axs), `textos.ts` (`TEXTOS_DEL_PANEL.axs.altas`),
  `payload.config.ts` (las vistas en `RUTA_DE_ALTAS` y `RUTA_DE_LA_FICHA_DEL_ALTA`, declaradas en la tarea 4);
  `panel/datos/personasYClientas.ts` (`clientasDeLaLista` deja afuera `enAlta`) y `panel/datos/cobros.ts`
  (`clientesSinSuscripcion`, el conteo «Sin suscripción» del inicio de Axs del 5: lo mismo, D59); `panel/frasesDelRegistro.ts` (la
  frase de `correoDePersona`, D73)
- Test: `apps/cms/tests/integracion/altas/panel.test.ts`

**Interfaces:**
- Consumes: `crearAlta` (6), `reintentarAccesos` (11), `vencerAlta` con `descartadaPor` (12), `mandarUnaVez` (7),
  `puedeRestablecer`, `anotarCambio` con la acción `correoDePersona` (3, D73).
- Produces: `nuevaAltaDeAxs`, `enlaceNuevo`, `extender`, `descartar`, `cambiarCorreo`, `mandarEnlace`, `reenviarAccesos`,
  `marcarConsulta`, cada una `(req, id, datos?, deps)` con `exigir(req, "altas.administrar")` y, según D53: `descartar` con
  suscripción o persona del cliente exige además `clientas.borrar`; `reenviarAccesos` exige `personas.editar` y
  `puedeRestablecer(actor, persona)`, y la persona con `debeCambiarClave`; `cambiarCorreo` después de entregar exige lo mismo,
  cambia el correo de la persona y lo anota con `anotarCambio` (`correoDePersona`). Con `venciendoDesde` escrito, «Enlace nuevo»,
  «Extender» y «Cambiar el correo» responden `Esta vista previa se está venciendo. Probá de nuevo en unos minutos.` (D64).
  `embudo(req, ahora): { creadas; pagadas; vencidas }` (30 días).

- [x] **Step 1: Tests, en rojo:** `sin altas.ver la vista responde no encontrada`; `nueva alta crea el cliente y el sitio y muestra el
  enlace una vez`; `enlace nuevo invalida el anterior`; `extender suma diasDeLaVistaPrevia`; `descartar hace lo mismo que vencer y
  no toca una pagada`; `mandar el enlace manda enlaceDeAlta`; `cada acción sin altas.administrar da 403 sin cambiar nada`; `cada
  acción deja su entrada en el historial con quién`; `el embudo cuenta los últimos 30 días`; `las pagadas con pendiente de más de
  10 minutos, fallido o correoEnUso van primero` (D44); Foco 11 entero (D53): `reenviar a quien ya eligió su contraseña responde su
  mensaje`, `cambiar el correo después de entregar sin personas.editar da 403`, `con personas.editar cambia el de la persona y deja
  su entrada correoDePersona en cambios-de-acceso con su frase`, `descartar con una persona del cliente sin clientas.borrar da 403`;
  `un cliente enAlta no aparece en Clientes ni en Sin suscripción`; `extender un alta con venciendoDesde responde su mensaje y no
  cambia nada` (D64); `descartar un alta tocada por Axs la descarta` (lo que la limpieza no hace, D50).
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.** Rutas con Zod y `exigir`; vistas con `exigirVista`.
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas** de la lista y la ficha a 1440, para Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): altas y alta hecha por Axs`

---

### Task 19: «Primeros pasos»

**Juicio:** diseño.

**Files:**
- Create: `apps/cms/src/altas/dominio/primerosPasos.ts`, `apps/cms/src/panel/vistas/PrimerosPasos.tsx`, la tarjeta del inicio del
  cliente
- Modify: `apps/cms/src/panel/menu.ts`, `textos.ts`, `payload.config.ts` (la vista en `RUTA_DE_PRIMEROS_PASOS`, declarada en la
  tarea 4); `secciones/reglas/cadaGuardado.ts` y `publicacion.ts`: hoy `Incumplimiento` es `{ ruta; mensaje }` y no dice qué regla
  lo produjo, así que se le suma `regla` y cada regla la llena, sin cambiar ningún mensaje (comprobado el 2026-12-28)
- Test: `apps/cms/tests/unitarios/altas/primeros-pasos.test.ts`, `apps/cms/tests/integracion/altas/primeros-pasos.test.ts`; siguen
  verdes `reglas-de-publicacion.test.ts` y `reglas-de-cada-guardado.test.ts` (los mensajes no cambian)

**Interfaces:**
- Produces: `pasosDelSitio(incumplimientos, sitio, molde): Paso[]` con `Paso { clave; hecho: boolean; pendientes: number;
  primero: string | null; parte: ParteDelEditor | null; opcional: boolean }` (tabla de la sección 11 del diseño).

- [x] **Step 1: Tests, en rojo:** `un sitio recién generado tiene todos los pasos sin hacer salvo el logo opcional`; `cambiar un texto
  baja el contador`; `perfumes suma el paso de productos y marca personal no`; `publicado, la tarjeta del inicio desaparece`; `cada
  paso abre su parte del editor`; `la Editora con sitio.editar lo ve; sin sitio.editar, no encontrada`; `ningún paso oculta una
  sección`.
- [x] **Step 2: Correrlos y verlos fallar.**
- [x] **Step 3: Implementar.**
- [x] **Step 4: Verde y suite completa.**
- [x] **Step 5: Capturas** de la pantalla y la tarjeta a 390 y a 1440, para Fabricio.
- [x] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(panel): primeros pasos`

---

### Task 20: De punta a punta y reglas rotas a propósito

**Juicio:** integración, de riesgo alto.

**Files:**
- Create: `apps/cms/tests/integracion/altas/punta-a-punta.test.ts`
- Modify: `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/decisiones.md` (lo que se encuentre)

- [x] **Step 1: El test de punta a punta**, con el adaptador falso del 5: crear con desafío resuelto, resumen, vista del alta, cambiar
  la paleta, pagar con cupón, aviso firmado de pago aprobado por la ruta real, oyente, correo de accesos en memoria, entrar con la
  provisoria, elegir otra, «Primeros pasos» con sus pasos, reemplazar el ejemplo, publicar, contenido público 200. El mismo camino
  con transferencia (informar, confirmar con `cobros.confirmarTransferencias`, accesos) y con el origen `axs`.
- [x] **Step 2: Verlo pasar** y verlo fallar sacando el oyente de `payload.config.ts`.
- [x] **Step 3: En el navegador** (CMS en 3101, genérica en 3102, Axs en 3106, Chromium de Playwright): el formulario hasta la
  vista, la vista dentro del marco, el pago hasta la dirección del falso, la vuelta con el estado; con teclado solo y con la
  reducción de movimiento. La vuelta tiene que ser `https://` (D60 del 5): el sitio de Axs corre con `next dev --experimental-https`
  si eso funciona sin instalar nada; si no, el recorrido llega hasta «Pagar», que responde `No pudimos iniciar el pago.
  Escribinos.`, y se anota en `decisiones.md` (D75). Sin adaptador de correo los accesos quedan `fallido` (D67): para entrar al
  panel se usa «Restablecer» sobre la persona creada.
- [x] **Step 4: Validar rompiendo**, una por vez sobre una copia, y ver que la suite lo note: el token del alta sin comprobar el
  host; el desafío de un solo uso sin índice; la trampa sin mirar; `entregarAccesos` sin candado; la limpieza sin leer de nuevo;
  `pagar` con el plan del cuerpo; el estado con el correo entero; las rutas públicas mirando `req.user`; y lo que sumó la revisión:
  el reintento de accesos que llama a `entregarAccesos`; el primer `x-forwarded-for` como dirección; la dificultad fija; borrar antes
  de B3; la guarda de B3 sin la transferencia informada; cambiar de medio sin descartar; «Reenviar accesos» sin `debeCambiarClave`;
  el `down()` de `altas` sin contar filas; el pie del alta sin el enlace de arrepentimiento; y lo que sumó la puesta al día:
  `iniciarSuscripcion` o B3 dentro del candado del alta (D64); el correo `accesos` sin el pie del 5 (D66); `correoDelSuceso` sin
  mirar `enAlta` (D68); un `route.ts` en `app/api/altas/` (D69); un `down()` sin `comprobarQueLaTandaPuedeBajar` (D71).
- [x] **Step 5: Commit.** `test(alta): de punta a punta y reglas rotas a propósito`

---

### Task 21: Documentos y cierre

**Juicio:** mecánico.

**Files:**
- Modify: `docs/arquitectura/overview.md` (el sitio de Axs en la estructura, la colección `altas`, el proyecto 6 en el roadmap, y
  el comando `altas:avanzar` junto a `cobros:avanzar`: `apps/cms/README.md` no existe, D77), `docs/esquema.sql` (la tabla `altas`,
  la columna `clientas.en_alta` y la acción `correoDePersona`)
- Create: `sites/axs/README.md` (qué es del 6 y qué del 7, sección 14 del diseño; ninguna tarea anterior lo crea)
- Modify: `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/README.md` (`## Cierre`: lo verificado, lo diferido, las capturas
  aprobadas o pendientes) y `tareas.md` (casillas)

- [x] **Step 1: Escribir** cada documento; ningún em-dash (`grep -n "—"` sin resultados en lo nuevo). En el cierre, lo que queda
  para el proyecto 8 (D54: el proxy no registra `/alta/` ni `/vista-previa/`; `PROXIES_DE_CONFIANZA` y `URLS_DE_RETORNO_PERMITIDAS`
  en el entorno, con `https://`; la programación de `altas:avanzar`; un adaptador de correo, sin el cual los accesos no salen,
  D67) y la revisión legal de D58.
- [x] **Step 2: Suite completa, `pnpm typecheck`, `pnpm lint`, `pnpm audit`** y los tres builds (CMS, genérica, Axs).
- [x] **Step 3: Commit.** `docs(alta-con-vista-previa): cierre`
