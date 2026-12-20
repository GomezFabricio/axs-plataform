# Alta con vista previa

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20), sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma la colección `altas`, dos permisos, un grupo de parámetros, doce rutas en el CMS, un comando de servidor,
una ruta en la aplicación genérica, dos pantallas del panel y una aplicación nueva, `sites/axs/`; suma tres piezas chicas al
proyecto 5)
**Rama:** la misma `feat/molde-marca-personal`, en una sola línea de commits, después del proyecto 5 (D42)
**Áreas afectadas:** `apps/cms/src/altas/` (nueva), `apps/cms/src/collections/Altas.ts` (nueva), `apps/cms/src/app/api/altas/`
(nueva), `apps/cms/src/permisos/`, `apps/cms/src/globals/Parametros.ts`, `apps/cms/src/claves/claveProvisoria.ts`,
`apps/cms/src/secciones/vistaPrevia/leerBorrador.ts`, `apps/cms/src/cobros/servicios/` (B1 a B3), `apps/cms/src/panel/`,
`apps/cms/src/scripts/altas/`, `apps/cms/src/migrations/`, `apps/cms/tests/`, `packages/cms-client/src/alta.ts`,
`sites/genericos/` (la vista del alta), `sites/axs/` (nueva), `docs/arquitectura/`, `docs/esquema.sql`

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
  y `PieDeAxs` con un hueco para su navegación y sus enlaces, `lib/textos.ts` con el test de textos, `lib/cms.ts`,
  `direccionDelAlta()` para armar enlaces tipados y `obtenerOpcionesDelAlta()` para saber qué rubros están abiertos.
- **El contrato:** `/alta?plan=<generico|aMedida>&rubro=<marcaPersonal|perfumes>&periodicidad=<mensual|anual>&cupon=<código>`, todos
  opcionales; un valor desconocido se descarta con una redirección 307 a la dirección con lo válido, nunca un 404.
- **Lo que no toca el 7:** nada bajo `/alta/**`.

## Documentos

- `diseño.md`: el diseño, en 24 secciones.
- `decisiones.md`: D1 a D42.
- `tareas.md`: el plan de implementación, 21 tareas en cuatro fases. De 21 a 31,5 horas; unas 30 realistas.

## Parámetros

Grupo `altas` del global `parametros` (`diseño.md`, sección 17): `altaSolaAbierta`, `rubrosAbiertos`, `diasDeLaVistaPrevia` (7),
`altasPorDireccionPorDia` (5), `consultasPorDireccionPorDia` (5), `vistasPreviasAbiertasMaximas` (300),
`horasDeLaClaveDeLosAccesos` (72), `diasDeConservacionDeConsultas` (180), `condiciones` y el asunto y cuerpo de cinco correos. Usa
del 5 `datosDeTransferencia`, `correoDeAvisosDeAxs` y `horasDeUnLinkDePago`. Todo cambio queda en `cambios-de-parametros`.

## Lo que le pide al proyecto 5

Sus interfaces se usan como están; tres no alcanzan y se suman en la tarea 9 (`diseño.md`, sección 19):

- **B1:** `informarTransferencia` también como actor de sistema (antes de pagar la persona no tiene cuenta).
- **B2:** `cobroId` en `SuscripcionIniciada` por transferencia.
- **B3:** `descartarSuscripcionPendiente`, para cerrar el débito de una vista previa que venció sin pagarse.

## Riesgos

- **La vista de otro:** token propio atado al sitio y al host, clave guardada como huella, el mismo 404 para todo.
- **Un pago sin accesos:** oyente, reintento en el comando y «Reenviar accesos».
- **Borrar algo pagado:** candado, lectura de nuevo y la regla de que un pago o una transferencia informada ganan.
- **Bots:** cinco barreras propias y un tope total que convierte el formulario en consulta.
- **Datos personales:** mínimos, la IP solo como huella, borrados al vencer.

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D13:** las vistas previas sin pagar vencen a los 7 días y el sistema las borra solo (las de Axs no vencen).
2. **D20:** los accesos son una contraseña provisoria por correo que dura 72 horas y obliga a elegir otra al entrar.
3. **D19:** la transferencia también está en el alta sola, pero los accesos llegan cuando Axs la confirma.
4. **D10:** antes de pagar no se le manda ningún correo a la persona; el enlace queda en la pantalla y en una cookie.
5. **D23:** el manual es la pantalla «Primeros pasos» del panel, armada con las reglas que impiden publicar.

Antes de publicar, el texto de las condiciones (D18) hay que revisarlo con un abogado o un contador.
