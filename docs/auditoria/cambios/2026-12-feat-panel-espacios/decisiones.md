# Decisiones: panel por espacios

## D1 (2026-12-14): rediseñar sobre Payload

Fabricio pidió un panel "más intuitivo, amigable, moderno" y eligió rediseñar sobre Payload entre
tres opciones (solo tema, rediseño sobre Payload, panel propio). Conserva la seguridad y los
permisos ya construidos.

## D2 (2026-12-14): organización por espacios

Fabricio aprobó la organización por espacios de la segunda versión de la maqueta: "Es raro que
haya un menu 'medios' con los medios de todas las clientas, ahora que hay una sola no se nota
pero con 3 o 4 sera completamente ilegible."

## D3 (2026-12-14): contraseña provisoria con cambio obligatorio

Fabricio pidió que se pueda restablecer la contraseña de alguien desde el panel y que al
ingresar tenga que cambiarla. Hoy Payload ya permite cambiársela desde la ficha ("Change
Password", respetando la regla 7 del proyecto 2), pero no obliga a cambiarla.

## D4 (2026-12-14): dos partes

La parte 1 (espacios, menú, biblioteca, equipo, perfiles, contraseña, idioma) va después del
proyecto 2. El editor del sitio en pestañas va con el proyecto 3, que rehace el contenido del
sitio. Costo si está mal: la clienta convive un tiempo con el formulario largo de hoy.

## D5 (2026-12-14): diseño aprobado

Fabricio aprobó `diseño.md` ("Si, apruebo el diseno"), incluidas las propuestas: espacio como
preferencia de la persona, `baseFilter` solo de presentación, `medios` y `videos` separados en la
base, contraseña provisoria con comando de servidor para el dueño, y no usar
`@payloadcms/plugin-multi-tenant`.

## D6 (2026-12-14): decisiones de ejecución sobre el plan

Fabricio pidió que se avise cuando el panel esté listo y no está para aprobar cada paso. Tomadas
por el orquestador, a revisar por Fabricio:

- **Rama:** `feat/panel-espacios` sale de la punta de `feat/perfiles-y-permisos` (`81b070d`) y no
  de `develop`, porque esa rama todavía no está fusionada. Costo si está mal: hay que rebasar
  sobre `develop` cuando entren los PR anteriores.
- **DP2, campo `nombre` opcional en las personas:** sí. La maqueta aprobada muestra nombres en
  Equipo y Personas, y sin el campo solo se vería el correo. Es un campo nuevo y opcional, con su
  migración. Costo si está mal: un campo de más que se quita con otra migración.
- **DP12, el botón "Cambiar contraseña" de Payload en la ficha de otra persona:** queda, en
  español, al lado de "Restablecer". Payload 3.93 no deja esconderlo por persona, y ya respeta la
  regla 7. Costo si está mal: dos caminos para lo mismo hasta que se decida esconderlo.

## D7 (2026-12-14): los parámetros de Axs viven en un global `parametros` (DP4 del plan)

Las horas que dura una contraseña provisoria (`horasDeClaveProvisoria`, nace en 24, entero desde
1) son el primer parámetro de la plataforma y van en un global nuevo, `parametros`, con dos
permisos de nivel plataforma, no reservados: `parametros.ver` y `parametros.editar` (que requiere
`parametros.ver`). El catálogo pasa de 24 a 26 claves y el tipo enumerado de los permisos de un
perfil suma los dos valores (migración `parametros`). Por qué: CLAUDE.md pide que las decisiones de
negocio que cambian sin que cambie el producto sean editables desde el panel de Axs, y un global es
el lugar de Payload para un valor único de la plataforma; con permisos propios no hace falta
prestarle `clientas.editar`. Costo si está mal: mover el campo a otro lugar con una migración.
