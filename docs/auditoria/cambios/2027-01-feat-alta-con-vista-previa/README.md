# Alta con vista previa

**Tipo:** feat
**Estado:** construido y revisado (2026-12-29), sin subir. Diseño y plan escritos el 2026-12-20, corregidos con la revisión del diseño
(D43 a D62) y puestos al día el 2026-12-28 con el código del proyecto 5 (`1cf1a7f`, D63 a D77); las 21 tareas están hechas, las 20 primeras con su
revisión independiente (D78 a D98 anotan lo que se resolvió al construir). Falta el visto bueno de Fabricio: ver `## Cierre`
**Nivel de ceremonia:** Completo
**Estructural:** true (suma la colección `altas`, dos permisos, una acción del registro de accesos, un grupo de parámetros, doce
rutas en el CMS, un comando de servidor, una ruta en la aplicación genérica, dos pantallas del panel, un campo en `clientas` y una
aplicación nueva, `sites/axs/`; suma una guarda a un servicio del proyecto 5 y saca a funciones comunes piezas del 5 que el alta
reusa, D72)
**Rama:** `feat/alta-con-vista-previa`, creada desde `feat/suscripciones-y-cobros` en `1cf1a7f`, en una sola línea de commits
(D63, que reemplaza la rama de D42)
**Áreas afectadas:** `apps/cms/src/altas/` (nueva), `apps/cms/src/collections/Altas.ts` (nueva), `apps/cms/src/app/api/altas/`
(nueva), `apps/cms/src/permisos/`, `apps/cms/src/globals/Parametros.ts`, `apps/cms/src/claves/claveProvisoria.ts`,
`apps/cms/src/secciones/vistaPrevia/leerBorrador.ts`, `apps/cms/src/cobros/servicios/iniciarSuscripcion.ts` (la guarda de B3),
`apps/cms/src/cobros/servicios/` (`cuponesFallidos.ts`, `avisar.ts`, `borrarContenido.ts`, `conciliar.ts`, `candado.ts`, D72),
`apps/cms/src/cobros/textos.ts`, `apps/cms/src/lib/cors.ts`, `apps/cms/src/lib/tandaDeMigraciones.ts`,
`apps/cms/src/collections/registroDeCambios.ts`, `apps/cms/src/secciones/reglas/`,
`apps/cms/src/collections/Clientas.ts` (`enAlta`), `apps/cms/next.config.ts`, `apps/cms/src/panel/`,
`apps/cms/src/scripts/altas/`, `apps/cms/src/migrations/`, `apps/cms/tests/`, `packages/cms-client/src/alta/`,
`packages/secciones/src/vistaPrevia/panel.ts`, `sites/genericos/` (la vista del alta), `sites/axs/` (nueva), `docs/arquitectura/`,
`docs/esquema.sql`

**Autoridad:** Fabricio delegó las decisiones de producto el 2026-12-20 («Tienes libertad de desicion, luego corregimos si es
necesario»). Cada decisión tomada así lleva la marca `[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]`, con su razón y lo
que cuesta si está mal (`decisiones.md`).

---

## Qué

El proyecto 6 de `docs/modelo-de-negocio.md` (sección 9): "Formulario, sitio generado, pago, accesos por correo, primeros pasos, alta
hecha por Axs."

- **Las preguntas:** rubro, nombre, marca y colores, en cuatro pasos, en `/alta` del sitio de Axs.
- **El sitio generado:** el molde del rubro con su plantilla, el nombre y la marca puestos, la paleta más cercana a los colores y
  siluetas en lugar de fotos, en borrador y sin salir al público.
- **La vista previa con el pago:** la aplicación genérica dibuja el borrador dentro de la página del alta, con el pago al costado
  (débito automático o transferencia, con cupón), y se puede cambiar de paleta.
- **Los accesos:** al confirmarse el pago nace la Titular del cliente y le llega un correo con una contraseña provisoria.
- **Primeros pasos:** la pantalla del panel que dice qué falta para publicar, que también es el manual.
- **El alta hecha por Axs:** la misma función desde el panel, con un enlace que Axs manda.
- **El a medida:** un formulario breve que llega a Axs como consulta.
- **Sin bots ni basura:** prueba de trabajo propia, límites, y las vistas previas sin pagar vencen a los 7 días y se borran solas.
- **El marco del sitio de Axs:** la aplicación `sites/axs/` con su tipografía, su paleta y una cabecera y un pie mínimos, que llena
  el proyecto 7.

## Por qué

Es el camino por el que llega una clienta del plan genérico sin que Axs intervenga (modelo, sección 6.2), y se construye todo antes de
publicar (sección 9). Usa los moldes de los proyectos 4 y 4b y el cobro del 5.

## Alcance

**Entra:** el contrato de `/alta` y sus subrutas, la colección `altas`, los permisos, los parámetros, las rutas públicas y las del
panel, la vista del alta en la aplicación genérica, la pantalla de pago, la entrega de accesos, `altas:avanzar`, «Altas» y «Primeros
pasos» en el panel, el marco del sitio de Axs y los documentos.

**No entra:** las demás páginas del sitio de Axs y su navegación (proyecto 7); el adaptador de correo real, el DNS de los
subdominios, la programación del comando y el Dockerfile del sitio de Axs (proyecto 8); el alta automática del a medida; editar
textos antes de pagar.

## La frontera con el proyecto 7

Detalle exacto en `diseño.md`, secciones 4 y 14.

- **Lo que recibe el 7:** `sites/axs/` con su layout raíz, la tipografía, `PALETA_DE_AXS` con los tokens del catálogo, `CabeceraDeAxs`
  y `PieDeAxs` con un hueco para su navegación y sus enlaces (el pie ya trae fijos el de `/alta/condiciones` y el «Botón de
  arrepentimiento» a `/legales/arrepentimiento`, D56), `lib/textos.ts` con el test de textos, `lib/cms.ts`,
  `direccionDelAlta()` para armar enlaces tipados y `obtenerOpcionesDelAlta()` para saber qué rubros están abiertos.
- **El contrato:** `/alta?plan=<generico|aMedida>&rubro=<marcaPersonal|perfumes>&periodicidad=<mensual|anual>&cupon=<código de 6
  a 20>`, todos opcionales; un valor desconocido se descarta con una redirección 307 a la dirección con lo válido, nunca un 404.
- **Lo que no toca el 7:** nada bajo `/alta/**`, que nadie puede enmarcar (`frame-ancestors 'none'`).

## Documentos

- `diseño.md`: el diseño, en 24 secciones.
- `decisiones.md`: D1 a D42; D43 a D62 con las correcciones de la revisión del diseño; D63 a D77 con la puesta al día con el código
  del proyecto 5 (2026-12-28); D78 a D97 con lo que se resolvió al construir (2026-12-29).
- `tareas.md`: el plan de implementación, 21 tareas en cuatro fases, con sus casillas tachadas.

## Parámetros

Grupo `altas` del global `parametros` (`diseño.md`, sección 17): `altaSolaAbierta`, `rubrosAbiertos`, `diasDeLaVistaPrevia` (7),
`horasDeUnaVistaPreviaNoReabierta` (24), `altasPorDireccionPorDia` (5), `consultasPorDiaSinAgrupar` (10), `consultasPorDireccionPorDia` (5), `vistasPreviasAbiertasMaximas` (300),
`horasDeLaClaveDeLosAccesos` (72), `diasDeConservacionDeConsultas` (180), `condiciones` y el asunto y cuerpo de siete correos. Usa
del 5 `datosDeTransferencia`, `correoDeAvisosDeAxs` y `horasDeUnLinkDePago`. Todo cambio queda en `cambios-de-parametros`.

## Lo que usa del proyecto 5

Las tres piezas que este diseño pidió ya son del 5 (su D62): **B1**, `informarTransferencia` como actor de sistema; **B2**, `cobroId`
en `SuscripcionIniciada` por transferencia; **B3**, `descartarSuscripcionPendiente(req, suscripcionId, deps)`. Lo único que falta,
en la tarea 9 (comprobado en el código, D65): que B3 se niegue con una transferencia informada y sin rechazar (D48), y que «Pagar»
cuente los cupones fallidos en el mismo contador que `cotizar` (D52). Nada del 5 que abra su transacción o llame a Mercado Pago
corre dentro del candado del alta (D64). Usa además `conCandado(payload, referencia, fn)`, `direccionDeConfianza` con
`PROXIES_DE_CONFIANZA`, la bandeja `sucesos-pendientes`, `debitos[]` y `URLS_DE_RETORNO_PERMITIDAS` (`diseño.md`, sección 19).

## Riesgos

- **La vista de otro:** token propio atado al sitio y al host, clave guardada como huella, el mismo 404 para todo.
- **Un pago sin accesos:** la bandeja del 5, el oyente idempotente y un reintento con provisoria nueva cuando el correo no salió.
- **Borrar algo pagado:** el candado del alta en todas sus rutas, B3 antes de borrar, y no tocar un cliente que Axs tocó.
- **Bots:** seis barreras propias (con la dirección de confianza del 5 y la dificultad que sube con la ocupación), un vencimiento de 24 horas para lo que nadie vuelve a abrir y un tope total que convierte el formulario en consulta.
- **Datos personales:** mínimos, la IP solo como huella, borrados al vencer.

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D13:** las vistas previas sin pagar vencen a los 7 días y el sistema las borra solo (las de Axs no vencen).
2. **D20:** los accesos son una contraseña provisoria por correo que dura 72 horas y obliga a elegir otra al entrar.
3. **D19:** la transferencia también está en el alta sola, pero los accesos llegan cuando Axs la confirma.
4. **D10:** antes de pagar no se le manda ningún correo a la persona; el enlace queda en la pantalla y en una cookie.
5. **D23:** el manual es la pantalla «Primeros pasos» del panel, armada con las reglas que impiden publicar.

También conviene que mires **D46** (lo que nadie vuelve a abrir vence a las 24 horas y la dificultad sube con la ocupación) y
**D53** (las acciones del panel que tocan una cuenta piden los permisos de siempre, sin reservarlas al Dueño).

De la puesta al día del 2026-12-28, dos a confirmar: **D68** (para un cliente en alta, el correo de transferencia rechazada del 5 no
sale y lo reemplaza el del alta) y **D75** (la vuelta del pago tiene que ser `https://`: la prueba en el navegador con el sitio de
Axs en `http://localhost` no llega al pago).

Antes de publicar, un abogado o un contador revisa juntos las condiciones (D18), el enlace de arrepentimiento del pie del alta y del
correo de accesos (D56) y la página de arrepentimiento del proyecto 7 (D58).

---

## Cierre

**Cerrado el 2026-12-29.** Las 21 tareas están hechas; las 20 primeras con su revisión independiente (spec y calidad), en una sola línea de commits
sobre `feat/suscripciones-y-cobros`. La rama no se subió: push, PR y fusión son decisión de Fabricio.

### Ola final de correcciones (2026-12-29, D98)

Las dos revisiones de toda la rama dejaron tres cosas importantes y tres menores; se corrigieron todas, cada una con su test visto fallar antes:
el «Unhandled Rejection» de `borrar-contenido.test.ts` (el manejo del rechazo se pone al crear la promesa; 20 corridas del archivo, 20 pasan y
ninguna lo imprime, contra 1 de 20 antes), `esDelAlta` en `vencer.ts` (una suscripción que `pagar` creó y no llegó a guardar ya no hace que el
alta no venza), los precios de `/alta/<clave>` (caché de 300 s en la memoria del servidor), `method="post"` en los cuatro formularios del
sitio de Axs (un POST nativo dibuja la misma página, sin error), el foco de las paletas con el teclado y el pie del modal de pago a 390.
Resultados de esta ola, abajo, en «Lo verificado».

### Lo verificado

Todo en la rama `feat/alta-con-vista-previa`, el 2026-12-29, con el Postgres local del CMS y el proveedor falso del 5 (ningún cobro real).

| Qué | Resultado |
|---|---|
| `pnpm test` (raíz, 7 paquetes), después de la ola final | Pasa, salida 0, sin ningún «Unhandled Rejection»: CMS 271 archivos y 5125 tests; `cms-client` 358; `secciones` 737; sitio de Axs 274; genéricos 247; Sabrina 177; decants 202 (los números de genéricos y del sitio de Axs estaban cambiados en la corrida anterior) |
| `pnpm typecheck` | Limpio (también tras la ola final) |
| `pnpm lint` | Limpio, sin avisos (también tras la ola final) |
| `pnpm audit` | Salida 0: 3 avisos moderados, los tres declarados en `pnpm.auditConfig.ignoreGhsas` |
| Builds del CMS, de `sites/genericos` y de `sites/axs` | Los tres compilan (tras la ola final, los del CMS y de Axs se repitieron y compilan). El de Axs no necesita `URL_BASE_DE_VISTA_PREVIA_GENERICOS` (el proxy la lee en cada pedido) |
| `payload generate:importmap` | «No new imports found»: el `importMap.js` que una tarea editó a mano coincide con el generado, sin diferencias |
| Reglas rotas a propósito (tarea 20, D83) | 26 formas de las 22 reglas, una por vez sobre una copia; las dos que ninguna prueba notaba se corrigieron (una con un test nuevo) o se explicaron (D84) |
| `borrar-contenido.test.ts` solo, 20 veces (D98) | 20 de 20 pasan (salida 0), 0 con «Unhandled Rejection». Antes de la corrección: 19 de 20 pasaban y 1 salió con 1 por el rechazo sin manejar |
| POST nativo a `/alta` y `/alta/<clave>` (D98) | Con `next dev` y con `next start` y un CMS de mentira: 200 y la misma página que el GET, sin página de error |
| Recorrido en el navegador (tarea 20, D75, D83, D97) | Hasta «Pagar» con el proveedor falso, con teclado solo y con movimiento reducido; la vuelta `https://` real no se probó |

Cada migración (permisos, parámetros, colección de altas) se aplicó, revirtió y volvió a aplicar sobre una base `axs_verif_*` con sus tests
de «se niega con datos» y «con y sin la tanda» (tareas 3 a 5).

### Capturas pendientes del visto bueno de Fabricio

Están fuera del repositorio, en `/private/tmp/claude-501/s/180742629265/scratchpad/` (no se copian al repo hasta que las apruebe):
`capturas-t13` (el 404 con el marco), `capturas-t14` (`/alta`, cada paso a 390 y 1440), `capturas-t15` (la vista del alta en la aplicación
genérica), `capturas-t16` (la vista con el pago, marca personal y perfumes, clara y oscura), `capturas-t17` (la vuelta del pago),
`capturas-t18` (la lista y la ficha de «Altas»), `capturas-t19` («Primeros pasos») y `capturas-t20` (el recorrido de punta a punta).
**Ninguna fue aprobada todavía**, y un problema visual de la tarea 20 sigue abierto: a 1440 de ancho el marco de la vista previa recorta el
párrafo de la portada del molde de marca personal (`muchas ganas d…`). El otro, el pie del modal de pago a 390 que tapaba «Cómo pagás», se
corrigió en la ola final (D98: `scroll-pb-64`, sin recaptura todavía).

### Decisiones «a confirmar por Fabricio»

Las cinco de la sección «Para Fabricio» (D13, D20, D19, D10, D23) más D46 y D53, y las que se tomaron al construir: D68 (el correo de
transferencia rechazada del 5 no sale para un cliente en alta) y D75 y D97 (la prueba de la vuelta `https://`); D82 (con el CMS caído `/alta`
responde 200 con el aviso y no 503); D85 (límites, estados HTTP y la compuerta del tope); D86 (las marcas de prueba gastada y de pago en
vuelo viven en la memoria del proceso y no en la base: guardarlas es una columna y una migración); D87 (cuándo se extiende `venceEl` y qué
gasta un intento); D88 (los hex de las nueve muestras de color y el `<` en los límites de la dificultad); D89 (los textos iniciales de las
condiciones y de los siete correos, redacción propia); D91 (la marca `{vence}` y el embudo de 30 días); D93 (el tope de 30 minutos del
sondeo de la vuelta); D94 (el motivo del rechazo solo en el resumen por clave); D95 («Elegí qué secciones se ven» ya hecho en un sitio
nuevo); D96 (los textos nuevos de lo que ve el público).

### Diferido

**Para el proyecto 8 (publicación):**
- El proxy inverso no tiene que registrar `/alta/` ni `/vista-previa/` (D54), y puede dar el 503 de `/alta` con el CMS caído (D82).
- `PROXIES_DE_CONFIANZA` (la dirección de la persona; sin ella no hay límite por dirección y el diario no se aplica) y
  `URLS_DE_RETORNO_PERMITIDAS` en el entorno, con `https://`, incluida la dirección de `URL_DEL_SITIO_DE_AXS`.
- `URL_DEL_SITIO_DE_AXS` y `URL_BASE_DE_VISTA_PREVIA_GENERICOS` en el servidor del sitio de Axs (D92), y `URL_DEL_CMS` y `NEXT_PUBLIC_URL_DEL_CMS`.
- La programación de `altas:avanzar` junto con `cobros:avanzar` y `cobros:conciliar`.
- Un adaptador de correo: sin él los accesos no salen y quedan `fallido` (D67); el sistema reintenta hasta 5 veces (D79).
- El Dockerfile del sitio de Axs (D40) y el DNS de los subdominios.

**Para Fabricio, antes de publicar:**
- La revisión legal de D58: las condiciones (D18), el enlace de arrepentimiento del pie del alta y del correo de accesos (D56) y la página
  de arrepentimiento del proyecto 7.
- La prueba de la vuelta `https://` real, con un túnel de `cloudflared` y el modo de prueba de Mercado Pago (D75, D97); y «Restablecer» sobre
  la persona creada, que solo cubre un test porque sin un pago no nace ninguna persona (D83).
- Agregar `CLAVE_DE_CIFRADO_DE_CREDENCIALES=` a `.env.example`, si todavía no está (el cierre de este proyecto no pudo editar ese archivo).

**Para el proyecto 7:** todas las páginas de `sites/axs/` salvo `/alta/**` y el 404, la navegación y los enlaces del pie, `robots.txt`, `sitemap.xml`,
`/legales/arrepentimiento` y los layouts `(vidriera)` y `(vista-previa)` (ver `sites/axs/README.md`).

**Para la revisión final de la rama («MIRAR EN FINAL»):**
- Plata (tarea 10): la fase 3 de «Pagar» puede guardar una suscripción vieja (`pagar.ts:356-359`; su efecto sobre `altas:avanzar` se corrigió en D98); B3 rechaza en la fase 2 y el intento igual se
  gasta; el reinicio por otro período o cupón, y `otroDebito`, no tienen test (`pagar.ts:183-191`).
- `conElAlta` con la `ruta?` opcional deja posible una ruta sin límite (`vistaPrevia.ts:80`).
- Panel (tarea 18): «Cambiar el correo» se traga el resultado de la entrega; «Descartar» se ofrece en un alta pagada; «Mandar el enlace» sin
  clave reemplaza la clave antes de confirmar el correo; «Pagadas» usa `updatedAt` como fecha de pago; el borde del embudo y el formulario sin test.
- Textos de negocio en el código y no en parámetros: el `{aviso}` de los correos (`altas/textos.ts`) y `{vence}` «día que la pagues».
- Las rutas públicas que no miran `req.user` se rompieron a propósito solo en `nueva` y `estado`; faltan los tests de «ignora la sesión» en
  `desafio`, `actual/paleta` y `actual/transferencia`. El test de barreras con sesión no cubre la espera mínima, el desafío reusado ni la firma ajena.
- Un test opcional para D84: vaciar la reserva en memoria, cerrar la puerta y repetir el desafío (400, no 403).
- Accesibilidad: el 404 sin enlace de salto y con `<p>` en vez de `<h1>`; el foco tras «Revisar de nuevo»; la paleta elegida se marca solo por
  color; `motion` fuera del cambio de paso en `estilos.ts:12`. (El foco de las paletas con el teclado y el pie del modal a 390 se corrigieron en D98.)
- `down()` de la migración de parámetros no falla cerrado si `column_default` no es una cadena; cuatro copias privadas de la regex de la
  referencia en el CMS; la cookie `axs_alta` vence antes que una vista previa extendida.

- De las dos revisiones finales (informes en `.superpowers/sdd/`, fuera del repo), sin corregir por ser menores: el resumen `consultasDelDia` puede
  dejar afuera una consulta agrupada si otra del día se descarta (A-M2); «Ya transferí» espera `entregarSucesos` dentro del pedido (A-M3); las
  ráfagas con una misma clave retienen conexiones del pool sin `esperaMaximaMs` (A-M4); `topeTotal` y el límite por minuto dan dos 429
  distinguidos solo por `Retry-After` (A-M5); `{vence}` es un texto fijo en el código (A-M7); un alta `axs` pagada cuyo oyente falla 5 veces queda
  `pagando` (A-M8); ninguna lectura de `cms-client` tiene tiempo máximo (B-M1); la paleta elegida se ve solo por color (B-M3); el foco tras
  «Revisar de nuevo» y en el 404 (B-M4, B-M5); una clave o referencia mal formada responde 200 y no 404 (B-M6); `tabIndex={-1}` en el marco de la
  vista previa (B-M8); dos workers de prueba de trabajo a la vez (B-M9); `frame-src` solo de `URL_BASE_DE_VISTA_PREVIA_GENERICOS` (B-M11);
  helpers duplicados (B-M12); sin `X-Frame-Options` en `/alta/**` (B-M13); el foco al vencer con el modal abierto (B-M14).

**Menores sin tarea** (cada uno está en el ledger de la ejecución, en la revisión de su tarea): nombres y comentarios (T1 y T2: el empate
de `paletaMasCercana` sin test, `siguienteDireccion("acosta-51")`), tests débiles o que prometen de más (T3, T4, T5, T8, T10, T11, T14), el
sitio de Axs (T13 y T14: `Bricolage_Grotesque` cargada dos veces, radios sin `aria-invalid`, clases repetidas) y la pantalla de pago (T16:
«Pagar» vuelve a habilitarse tras iniciar la redirección, la versión de las condiciones puede quedar vieja 60 s, un cupón malo en un enlace
compartido gasta el presupuesto global de cupones).
