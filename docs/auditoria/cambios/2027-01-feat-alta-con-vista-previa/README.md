# Alta con vista previa

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20), corregidos el mismo día con la revisión del diseño (D43 a D62) y puestos al día
el 2026-12-28 con el código del proyecto 5 ya implementado (`1cf1a7f`, D63 a D77); sin implementar, listo para ejecutar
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
  del proyecto 5 (2026-12-28).
- `tareas.md`: el plan de implementación, 21 tareas en cuatro fases. Unas 36 horas realistas con la puesta al día.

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
