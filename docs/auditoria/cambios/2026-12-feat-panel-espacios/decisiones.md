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

## D8 (2026-12-15): con la marca de la contraseña nueva, el servidor solo deja elegirla o salir (DP9 del plan)

`resolverPersona` no da persona cuando `debeCambiarSuClave(req)` es verdadero, así que toda regla
del motor niega; `access.admin` de `usuarios` da falso y renovar la sesión se rechaza con "Primero
tenés que elegir tu contraseña nueva.". Salir sigue respondiendo y elegir la nueva es un endpoint
propio (tarea 5). La marca se lee de la base en cada petición (una vez, en el mismo `WeakMap` que la
persona) y nunca de `req.user`, porque la API local acepta un `user` viejo o armado a mano. La
columna `debe_cambiar_clave` admite NULL (`boolean DEFAULT false` sin NOT NULL, como la generó la
migración de la tarea 1): solo `true` cuenta como marca puesta, y un test lo fija. Los tres campos
de la provisoria tienen dos barreras, cada una con su test: el acceso de campo (por HTTP) y el hook
`protegerCamposDeClave` (por todos los caminos, salvo el actor de sistema). Queda abierto, como
acepta el plan, `payload-preferences`: la persona marcada sigue guardando sus preferencias de
interfaz, y un test fija ese hueco. Costo si está mal: si NULL tuviera que contar como marca, se
cambia en `leerLaMarca` (persona.ts) y en `comparable` (reglasDeClaves.ts), con su test.

## D9 (2026-12-15): restablecer la contraseña con una provisoria (DP3, DP5 a DP8 del plan)

`POST /api/usuarios/:id/clave-provisoria` responde `{ clave, vence, horas }` (vence en ISO) con
`Cache-Control: no-store`; la clave se muestra esa vez y no se guarda: queda solo su huella
(HMAC-SHA256 con `payload.secret`, DP3), para comprobar en la tarea 5 que la nueva sea distinta.
Restablece quien tiene `personas.editar` y puede administrar a esa persona (regla 7), nunca sobre
sí misma; un id que no es un número, uno que no existe, uno fuera del alcance, uno con más acceso y
el propio reciben el mismo 403, "No se puede restablecer la contraseña de esa persona.", así la
respuesta no dice si la persona existe. La escritura la hace el sistema con una petición derivada
(`peticionDelSistema`) que comparte la transacción y deja intacto el `user` de la petición: así
Payload cierra todas las sesiones de la persona y no la de quien restablece. Restablecer también
desbloquea la cuenta (DP7) y anota `claveProvisoria` con `antes: null` y `despues: { vence }`
(DP8). La contraseña, la marca, el desbloqueo y la entrada van en una transacción: si la entrada
no se puede escribir, no cambia nada. Costo si está mal: el endpoint y su test.

## D10 (2026-12-15): una provisoria dura como mucho una semana

El parámetro `horasDeClaveProvisoria` no tiene tope (la tarea 2 acepta 12000000), y un valor así
daría una fecha inválida. Al calcular el vencimiento se toman las horas enteras entre 1 y 168
(`MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA`); un valor que no es un número da 1, la opción más segura.
La respuesta de restablecer dice las horas que valieron, no las del parámetro. Por qué una semana:
una provisoria que dura más deja de ser provisoria, y cubre un fin de semana largo. Queda pendiente
que el panel lo diga al guardar el parámetro (un `max` en el campo): hoy acepta más y vale 168.
Costo si está mal: cambiar la constante y su test.

## D11 (2026-12-15): elegir la contraseña nueva y la provisoria vencida (DP10 y DP11 del plan)

`POST /api/usuarios/clave-nueva` recibe `{ clave }` (validado con zod) y rechaza en este orden: sin
sesión (403 "Hace falta iniciar sesión."), sin la marca (403 "No hay una contraseña provisoria que
cambiar."), con la provisoria vencida (403 "La contraseña provisoria venció. Pedí que te la
restablezcan de nuevo."), sin una clave de texto (400 "Falta la contraseña nueva."), con menos de 10
caracteres (400, DP11; se cuentan caracteres, no unidades de texto, así un emoji cuenta uno) e igual a
la provisoria (400, por su huella). Los 400 usan `ReglaIncumplida`. Si pasa, escribe como sistema
(cierra todas las sesiones de la persona), borra la marca, el vencimiento y la huella, entra con la
nueva y devuelve la cookie (DP10). No se anota en el registro (DP8). La vencida es una sola regla,
`provisoriaVencida(fila, ahora)` en `reglasDeClaves.ts` (ruling L7 del preflight), que usan el hook
`beforeLogin` y el endpoint: vence desde el instante guardado, con el reloj del servidor, como
`resetPasswordExpiration` de Payload, y con la marca y sin un vencimiento que se pueda leer también
cuenta como vencida (ante la duda la provisoria no sirve; el sistema siempre escribe los dos juntos).
Sin la marca, un vencimiento viejo no cuenta. Comparar con un horario guardado es aceptable acá porque
solo el sistema lo escribe (`protegerCamposDeClave`, D8). Además, lo pendiente de D10: el campo del
parámetro lleva `max: 168` y un mensaje propio, "Una contraseña provisoria dura como mucho 168 horas
(una semana).", y la constante pasa a `Parametros.ts`; la columna sigue siendo `numeric`, así que no
hace falta migración, y el tope al calcular el vencimiento queda para un valor guardado antes. Y
`POST /api/usuarios/:id/clave-provisoria` acota el id a 2147483647 (`usuarios.id` es un `integer`):
uno más grande respondía 500 y ahora recibe el mismo 403. Costo si está mal: el endpoint, el hook y
sus tests.

## D12 (2026-12-15): cambiar la contraseña de otra persona le saca la provisoria (DP12 del plan)

Decisión del orquestador al revisar la tarea 5. El cambio directo de la contraseña de otra persona
("Cambiar contraseña" de Payload en su ficha, que queda por DP12) reemplaza a la provisoria: en la
misma operación se le sacan la marca, el vencimiento y la huella. Por qué: si no, una persona marcada
cuya provisoria venció no entraría con ninguna contraseña, tampoco con la que le eligió quien la
administra, hasta otro restablecimiento. Lo hace el servidor, no el pedido: el hook
`soltarLaProvisoriaAlCambiarLaClave` va en `beforeChange` de `usuarios` justo después de
`protegerCamposDeClave` (que sigue rechazando cualquier valor de esos campos que traiga el pedido) y,
cuando el dato trae una `password` y quien escribe no es el actor de sistema, los deja en "sin
provisoria". Es la única escritura de esos campos que no hace el sistema. Quién puede cambiar la
contraseña no cambia: lo deciden la regla de `update` y los hooks de siempre (regla 7), y un test
fija que quien no puede administrar a la persona sigue recibiendo 403 y la marca queda. La propia
persona marcada no llega a este hook: con la marca, ninguna regla del motor la deja editar. El
sistema queda afuera, porque restablecer escribe la contraseña junto con la marca. Costo si está mal:
el hook, su línea en `Usuarios.ts` y sus tests.

## D13 (2026-12-15): el comando `permisos:clave-provisoria` (tarea 6)

`pnpm --filter @axs/cms permisos:clave-provisoria -- --correo <correo>` le pone una provisoria a la
persona de ese correo y la imprime con su vencimiento: es para el dueño que olvida la suya, al que
nadie puede más que él y por eso nadie restablece desde el panel (diseño, sección 6). Hace lo mismo
que restablecer (`aplicarClaveProvisoria`) como el actor de sistema, así que el registro lo anota
`porSistema`; no mira quién puede, porque solo lo corre quien tiene acceso al servidor, y no tiene
ruta HTTP. El correo se busca como lo guarda Payload (minúsculas, sin espacios alrededor); un correo
que no es de nadie no cambia nada. Antes de arrancar Payload aplica el mismo cuidado que
`permisos:adoptar`: `motivoParaNoArrancar` pasó de `adoptar.ts` a `manejoDeLaBase.ts`, con la línea
de cada comando como parámetro (ruling M2 del preflight). Además, la huella de la provisoria se
compara en tiempo constante (`coincideConLaHuella`, con `timingSafeEqual` y el mismo largo), como
pidió la revisión de la tarea 5. Costo si está mal: el comando, sus dos archivos y sus tests.

## D14 (2026-12-15): el filtro del espacio y la clienta por defecto de un archivo (DP14 y DP15 del plan, tarea 8)

`medios`, `videos` y `usuarios` (el Equipo) llevan `admin.baseFilter`: en el espacio de una clienta,
`{ clienta: { equals: <id> } }` en los archivos y `{ clientas: { equals: <id> } }` en las personas;
en el espacio Axs o sin espacio, `null` (no filtra). El diseño (sección 4) nombra una función
`filtroDelEspacio(req)`; el plan la hace una fábrica por campo, `filtroDelEspacio(campo)`, porque
las personas guardan sus clientas en otro campo, y así queda (ruling L21 del preflight). El `where`
lo arma una sola función, `whereDelEspacio(req, campo)`, que envuelve el `baseFilter` y que van a
usar las vistas propias que listan por espacio (tareas 14 y 15, ruling L8), así el filtro no queda
escrito tres veces. Todo vive en `apps/cms/src/panel/filtroDelEspacio.ts`.

El filtro es presentación: Payload lo aplica en la lista, los cajones de lista y los enlaces de
Lexical, nunca en la API, y el acceso lo siguen decidiendo las reglas con su `campoClienta`. Un test
fija que con el filtro apagado (por la API) una persona sigue sin ver lo de otra clienta, y otro que
la API no usa el espacio.

La clienta de un archivo nuevo sale del espacio con un `defaultValue` del campo `clienta`
(`clientaDelEspacio`): Payload lo usa al crear, cuando el pedido no trae clienta o el acceso de campo
la descarta, y no al editar. Quien decide sigue siendo `asignarClientaDelArchivo` (regla 12), que
valida esa clienta contra el alcance como a cualquier otra. Una consecuencia que el plan no nombra:
quien trabaja para dos o más clientas siempre está en el espacio de una de ellas (DP13), así que
subir sin decir de cuál es ya no se rechaza con "Hay que elegir de qué clienta es este archivo.": el
archivo queda en la clienta del espacio. El rechazo sigue para quien es de Axs y está en el espacio
Axs. El test de `archivos-por-clienta.test.ts` que fijaba el rechazo pasa a fijar esto. Y como la
clienta por defecto de quien tiene una sola ya es la suya, un test con `overrideAccess` aísla que
`asignarClientaDelArchivo` igual la fija. Costo si está mal: `filtroDelEspacio.ts`, una línea en cada
colección, una en `campoClientaDelArchivo` y sus tests.

**Agregado el 2026-12-15, al revisar la tarea 8: sin edición ni borrado en lote en `medios`, `videos`
y `usuarios`.** La revisión encontró que las acciones en lote de la lista del panel ignoran el
`baseFilter`. Con "seleccionar todo en todas las páginas", `DeleteMany` y `EditMany` de
`@payloadcms/ui` 3.93.0 arman el `where` solo con los parámetros de la URL
(`elements/DeleteMany/index.js:65`, `:103-110`, `:164-186`; `elements/EditMany/DrawerContent.js:254-270`).
Así, alguien de Axs en el espacio de A borraría las fotos sin uso de todas las clientas, o pasaría a A
los archivos de otras con la edición en lote del campo `clienta`. Lo mismo pasa en `usuarios`, y entre
las dos clientas de una persona de clienta. El acceso sigue mandando, pero el panel muestra un alcance
y actúa sobre otro. **Decisión del orquestador:** las tres colecciones llevan `disableBulkEdit: true`
y `disableBulkDelete: true`. Payload las usa en la lista, que deja de ofrecer esas acciones
(`@payloadcms/next/dist/views/List/index.js:321-322`), y también en el servidor: toda operación en
lote sin `overrideAccess` responde 403 (`payload/dist/collections/operations/update.js:33-35` y
`delete.js:24-26`). **Qué cambia:** es un contrato de la API. `PATCH` y `DELETE` con `where` sobre
esas tres colecciones, y la API local con `where` sin `overrideAccess`, responden 403 y no cambian
nada. Ningún cliente de la API los usa: el único era el panel. No cambian la edición y el borrado por
id (`updateByID`, `deleteByID`) ni la subida en lote, que es un `POST` por archivo y depende solo de
`upload.bulkUpload` (`@payloadcms/ui/dist/views/List/index.js:97`,
`elements/BulkUpload/FormsManager/index.js:318-332`). Las defensas del proyecto 2 para el lote
quedan, porque el código del servidor todavía puede hacer un lote con `overrideAccess: true` y ahí
corren los mismos hooks: el recuento del final de los dueños y del tope (`comprobarAlTerminarLaOperacion`),
el registro con el autor ya borrado, y los rechazos de la clienta, el texto vacío y el tipo de video
al reemplazar un archivo. Sus 16 tests ahora hacen el lote por la API local con `overrideAccess: true`
y la persona como `user`, y cada uno falla si se rompe la defensa que nombra. Un test de configuración
fija las seis opciones, y los tests de REST fijan el 403. Costo si está mal: seis líneas en las
colecciones y los tests del lote. Las vistas propias de las tareas 14 y 15 pueden volver a ofrecer
acciones en lote si las arman con el `where` del espacio.

**Agregado el 2026-12-15, al ejecutar la tarea 13: la pantalla de la contraseña nueva y el olvido de
la contraseña sin formulario.** Se aplica DP26: la pantalla de la contraseña nueva lleva "Salir" como
segundo botón, un enlace a `/admin/logout`. `ClaveNueva` es la única vista propia que no pasa por
`exigirVista` (se redirigiría a sí misma) ni por `DefaultTemplate` (quien tiene la marca todavía no
tiene panel): va en `MinimalTemplate` y hace sus tres comprobaciones (sin sesión, sin marca, con
marca). **Decisión del orquestador:** mientras el panel no envíe correos, `/admin/forgot` reemplaza la
vista de Payload (`admin.components.views.forgot`, vista `OlvidoDeClave`) por el texto que manda a
pedir la contraseña provisoria y un enlace al ingreso, sin el campo de correo ni el botón. Cambia solo
la pantalla: el endpoint `POST /api/usuarios/forgot-password` y la ruta siguen como estaban. Cuando
haya envío de correos, se saca la vista del `admin.components.views` y vuelve la de Payload. Costo si
está mal: una entrada en la configuración y `OlvidoDeClave.tsx`.

**Agregado el 2026-12-15, al corregir la tarea 13 (ronda 1): el requisito "Distinta de la provisoria"
no se tilda, y la pantalla "sin acceso" tiene una sola salida.** Esto corrige la entrada anterior de la
tarea 13. El plan decía que "Distinta de la provisoria" "se marca cuando hay texto". **Decisión del
orquestador, que manda sobre el plan:** no se marca nunca. El navegador no conoce la provisoria, así
que "hay texto" no comprueba nada: el tilde verde y el "cumplido" que oye un lector de pantalla
afirmaban una comprobación que no corrió y contradecían el mensaje rojo del servidor cuando la persona
escribía la propia provisoria. Queda como una regla fija de la pantalla, con un ícono neutro
(`ph-info`), sin estado ni texto de "cumplido"; la decide el servidor. Solo "Al menos 10 caracteres" es
una comprobación en vivo. En `SinAcceso` se quitó "Volver al inicio": Payload manda a esa vista solo a
quien no puede entrar al panel (`canAccessAdmin` falso), y `/admin` lo devolvía a la misma vista;
"Salir" queda como única acción. Costo si está mal: `requisitosDeClave.ts`, una línea del formulario
y el botón de `SinAcceso`.

**Agregado el 2026-12-15, al ejecutar la tarea 14: la biblioteca de fotos y videos.** Se aplica DP19
con estas elecciones de la tarea. (1) El sitio se lee solo con `usosEnElSitio` (M7): quien ve fotos y
no ve el sitio (`sitio.ver`) ve la biblioteca sin la línea de uso (cada archivo dice solo "Foto" o
"Video"; decirle "sin usar" afirmaría algo que no puede comprobar), no un 403. (2) La lista se filtra
con `whereDelEspacio` (L8). (3) Editar o borrar un archivo se hace desde su propia página
(`/admin/collections/<medios|videos>/<id>`), no desde el cajón de documento: el borrado en lote está
apagado en el servidor (tarea 8) y no hay selección múltiple; un archivo en uso sigue sin poder
borrarse, y el mensaje lo da el servidor. (4) Lo que se suelta se clasifica por tipo en el navegador
(`destinoDeLaSubida`): fotos van al cajón de `medios`, videos al de `videos`, y juntas se rechazan con
"Subí las fotos y los videos por separado."; el cajón de Payload valida el tipo exacto. (5) En el
espacio Axs no hay biblioteca: la vista vuelve al inicio. (6) Se suma `PlantillaDelPanel`, el envoltorio
de `DefaultTemplate` que usarán las demás vistas propias. Costo si está mal: `Biblioteca.tsx` y los
textos de `axs.biblioteca`.

**Agregado el 2026-12-15, al ejecutar la tarea 15: Equipo, Personas y Clientas.** Se aplican DP14, DP16
y DP25. (1) M5 del preflight: `personas` y `clientas` responden `notFound()` fuera del espacio Axs
(diseño, sección 2), porque el perfil de una Dueña incluye `personas.ver` y `clientas.ver` y el permiso
solo no alcanza; cada vista pide además el suyo con `exigirVista`. Vale también para alguien de Axs que
está en el espacio de una clienta: sus pantallas de plataforma aparecen al volver al espacio Axs. (2) El
Equipo del espacio de una clienta lista solo personas de tipo `clienta` con esa clienta (las de Axs
asignadas a ella no son de su equipo); en el espacio Axs el Equipo vuelve al inicio, como la biblioteca.
(3) `PersonaDeLaLista` suma `todasLasClientas` (alcance `todas`) a los campos del plan: una persona de
Axs con todas las clientas no tiene ninguna en su lista y la maqueta dice "todas las clientas" en su
fila. Es un campo más, nadie más consume la interfaz. (4) Elegir una clienta guarda la preferencia con
`usePreferences().setPreference` y va a `/admin`; si guardar falla, la fila lo dice y no navega
(`setPreference` no mira el estado HTTP: solo un rechazo de red se detecta). (5) Costo si está mal:
`datos/personasYClientas.ts` y las tres vistas.

**Agregado el 2026-12-15, al ejecutar la tarea 16: la ficha de la persona y el botón Restablecer.** Se
aplican DP5, DP6 y DP12. (1) L18 del preflight: `AccesoDeLaPersona` es un componente de servidor (campo
`ui` `acceso`, último de los campos propios de `usuarios`) y decide qué se ve con `puedeRestablecer`, la
misma función que usa el endpoint (`personas.editar`, no ser ella misma y `puedeAdministrar`, regla 7): el
botón no promete lo que el servidor niega. El diálogo es solo presentación; quien decide sigue siendo
`POST /api/usuarios/:id/clave-provisoria`. (2) Quien mira la ficha de otra persona sin poder restablecerla
no ve el bloque «Acceso» (la maqueta lo dibuja con el botón, y sin él no hay nada que decir). En la ficha
propia el bloque dice «Cambiar» y lleva a `/admin/account`, también a quien solo tiene `personas.ver`. (3)
DP12: el botón «Cambiar contraseña» de Payload queda, ya en español, junto al bloque; no se tocó. (4) Con una
provisoria sin estrenar, la ficha dice hasta cuándo vale (hora de Formosa) o que venció; al cerrar el
diálogo después de restablecer, la ficha se vuelve a leer para mostrarlo. (5) Cerrar el diálogo con Escape
o «Listo» borra la contraseña del estado: no se vuelve a mostrar, como dice el texto. Mientras se espera
la respuesta no se puede cerrar. (6) Se extrae `mensajeDelServidor` de `FormularioClaveNueva` a
`panel/respuestaDelServidor.ts`, porque el diálogo lo necesita igual. Costo si está mal: `campos/` y
`restablecer.ts`.

**Agregado el 2026-12-15, ronda 1 de la revisión de la tarea 16.** (1) Escape no se puede frenar siempre: el
`cancel` de un `<dialog>` solo es cancelable mientras la página conserva una activación de historial, y
cancelarlo la gasta; con la tercera pulsación el navegador cierra sin preguntar. Cerrar con un pedido en
camino descartaba una provisoria que el servidor ya había puesto. Ahora, si el diálogo se cierra con un pedido
en camino, se vuelve a abrir (`accionAlCerrarElDialogo`) y la clave aparece al llegar la respuesta. (2) Soltar
con «Listo» ya no relee la página (`router.refresh` borraba lo escrito y no guardado en el resto de la ficha):
`FilaDeRestablecer` actualiza la nota de la provisoria pendiente desde el vencimiento de la respuesta. (3)
`personaGuardada` vuelve a ser privada de `claves/endpoints.ts`; la ficha usa `puedeRestablecerA(req, id)`,
que devuelve solo el sí o el no.


**Agregado el 2026-12-15, al ejecutar la tarea 17: los permisos del perfil como tabla de casillas.** (1) El
campo `permisos` de `perfiles` sigue siendo el mismo `select` con `hasMany` (misma lista de claves, mismo tipo
enumerado en la base): solo cambia su `admin.components.Field` por `CampoPermisos`. Los hooks de
`reglasDePerfiles.ts` juzgan igual; la tabla solo presenta. (2) `alDesmarcar` mantiene su contrato: devuelve
siempre un conjunto cerrado y ordenado, como el que guarda el servidor, así que con una entrada sin cerrar suma
lo que falta en lugar de dejar la tabla mostrando algo que al guardar cambiaría (un test lo fija). El editor
parte siempre de un estado cerrado, así que en el uso normal solo quita. (3) El tipo se lee del formulario
(`useFormFields`) y no del documento: al crear un perfil el tipo se elige en la misma pantalla. Al cambiarlo se
descartan las claves que la tabla del tipo nuevo no muestra (`conLoDelTipo`); si no, el servidor las rechazaría
(`soloPermisosDelTipo`) sin que se vieran. (4) Un perfil protegido guarda `permisos: []` y tiene todo lo de su
tipo: la tabla lo muestra con todo marcado y en solo lectura. (5) Quien no es dueño de Axs ve las casillas
reservadas deshabilitadas (`disabled`, con `aria-describedby` al motivo); una reservada que el perfil ya tiene
se ve marcada. Si el perfil ya tiene reservados y no lo toca un dueño, el servidor rechaza guardar cualquier
cambio (regla 3): la tabla no lo adelanta. (6) La parte sin ganchos de Payload vive aparte
(`TablaDeCasillas.tsx`) para poder dibujarla y probarla sin el formulario: importar `@payloadcms/ui` en Node
falla por las hojas de estilo que carga. Costo si está mal: `campos/` y el `Field` de `perfiles`.

**Agregado el 2026-12-15, al ejecutar la tarea 18: el inicio de Axs y el resumen de la clienta.** (1) `Inicio`
reemplaza `admin.components.views.dashboard` y no se envuelve en `PlantillaDelPanel`: Payload ya envuelve el
tablero en su plantilla. Pide `exigirVista(..., null)` (toda persona activa lo ve) y elige `InicioDeAxs` o
`ResumenDeLaClienta` por el espacio. (2) Cada parte pide su permiso y los datos se leen con el acceso de quien
mira: las clientas con `clientas.ver`, los cambios con `registro.ver` (sin él, lista vacía y sin la sección),
«Nueva clienta» con `clientas.crear`. Donde la regla se negaría con un error, el permiso se comprueba antes. (3)
DP18, sin lo que espera a la parte 2: el resumen es la tarjeta del sitio (estado con `estaActiva`, última
edición con `updatedAt` del global, la primera foto que use el sitio, «Editar mi sitio» con `sitio.editar` y
«Ver sitio» con dominio) y «¿Qué querés hacer?» con «Subir fotos» (con `fotos.subir`). Sin `sitio.ver` no hay
tarjeta; sin `fotos.ver` la tarjeta no lleva foto. Un atajo que lleva a una pantalla que la persona no puede usar
no se ofrece. (4) La clienta del resumen sale de `espaciosDeLaPeticion` (solo ids de su alcance): el nombre de la
propia clienta no pide `clientas.ver`. (5) DP24: `cuandoFue` cuenta el día en `America/Argentina/Cordoba`, no en
UTC; suma el año si no es el actual. (6) Texto: la persona de la clienta lee «Tu sitio está funcionando» y
«Editar mi sitio»; alguien de Axs en su espacio, «El sitio está funcionando» y «Editar el sitio» (la maqueta usaba
la primera versión para los dos). (7) La lista de clientas pasó a `ListaDeClientas` para que la compartan la
pantalla de Clientas y el inicio. (8) `direccionPublicaDelSitio` (DP17) y `primeraFotoDelSitio` viven en
`panel/sitio.ts`; la dirección pública la reusa el menú de la tarea 19. Costo si está mal: `vistas/Inicio*`,
`ResumenDeLaClienta` y `datos/inicio.ts`.

**Agregado el 2026-12-15, al ejecutar la tarea 19: el menú lateral propio.** (1) `Menu` reemplaza
`admin.components.Nav`. Calcula en el servidor (`datosDelMenu`) el espacio, las opciones del selector, los ítems,
los comandos del buscador, el aviso del espacio de una clienta, la cuenta y si está achicado (DP22), y se los pasa
a `MenuCliente` ya decididos. Ningún componente `"use client"` llega a `payload`, `persona.ts` ni
`actorDeSistema.ts` (H2): lo fija `importaciones-del-cliente.test.ts`, que recorre las importaciones de valor de
cada archivo de cliente del panel. (2) El selector solo aparece con más de un espacio, y «Nueva clienta» va dentro
del selector con `clientas.crear`. Debajo del nombre de una clienta dice «Sitio a medida», como pide el plan: el
esquema no tiene plan, así que hoy lo dice de toda clienta (a revisar cuando exista el plan genérico). (3) El
buscador ofrece «Subir fotos o videos» solo con `fotos.subir` o `videos.subir`, y «Restablecer una contraseña»
solo con `personas.editar` (`accionesDelBuscador`), además de que el ítem al que llevan esté en el menú. (4)
Guardar una preferencia (el espacio, el menú achicado) se hace con un `fetch` propio (`preferencias.ts`) que mira
`response.ok`: el `setPreference` de Payload no mira el estado y un rechazo navegaba sin cambiar de espacio. Lo usan
el selector, el buscador, el aviso del espacio y `FilaDeClienta`. Si el servidor rechaza el cambio no se navega y
se avisa (un aviso de Payload, o dentro del buscador, que es modal). Si no se guarda el menú achicado, queda así
hasta recargar, sin aviso. (5) Los menús desplegables (espacio y cuenta) son `popover` nativos con `role="menu"`,
abiertos con `popovertarget`, ubicados junto a su botón por `posicionDelMenu` y con el foco devuelto al botón al
cerrar; el buscador es un `<dialog>` modal con un combobox (`aria-activedescendant`). ⌘K en Mac, Ctrl+K fuera de
Mac: en Mac, Ctrl+K es un atajo de edición del sistema. (6) El ítem actual se marca con `aria-current="page"` y el
ícono relleno, por la ruta (`idDelItemActual`): la página de un archivo marca «Fotos y videos», la ficha de una
persona marca Personas o el equipo. (7) La grilla de la plantilla de Payload queda fija (260px, o 68px achicado)
sin importar su propio botón de abrir y cerrar, y el contenido va en una hoja con borde, como la maqueta. Se ocultan
el botón y la hamburguesa de Payload y el avatar de la barra superior (L10). Hasta 700px, barra arriba (espacio,
lupa y cuenta: sin la cuenta arriba, en el celular no habría forma de salir) y los ítems abajo; «Ver el sitio» y el
aviso del espacio no van en el celular, como en la maqueta (el resumen ya los tiene y el selector sigue arriba). El
ancho del menú no se anima: solo se mueven `opacity` y `transform`. (8) El ícono de la pestaña es la «a» de Axs como
texto en un SVG (`iconoDeLaPestana.ts`, en `admin.meta.icons`), servido como dirección `data:`: sin archivo en
`public/`, que el `Dockerfile` no copia, y sin ningún trazo dibujado. Costo si está mal: `componentes/`,
`datos/menu.ts`, `preferencias.ts`, `teclado.ts` y la sección del menú en `panel.css`.

**Agregado el 2026-12-15, corrección de la tarea 19 tras la revisión.** (1) La barra superior de Payload queda solo
para las migas (listas y edición) y sus acciones: sin el ícono «a» de inicio ni la barra que lo sigue, y sin
dibujarse cuando no tiene migas ni acciones (el inicio). En el celular no va: la barra de arriba es la del menú.
Ninguna vista propia ni de Payload mide desde `--app-header-height`. (2) En el celular, la barra de guardar de
Payload (`.doc-controls`, pegada arriba al desplazar) se pega debajo de la barra del menú
(`--axs-alto-de-la-barra`, 57px): sin eso quedaba tapada. (3) Las preferencias se guardan con
`credentials: "same-origin"`. Costo si está mal: la sección del menú en `panel.css`.

## D15 (2026-12-15): el cierre de la parte 1 (tarea 20)

Decisiones tomadas al cerrar, sobre lo que las tareas anteriores dejaron para acá.

- **«Sin título - ID: n» en la ficha de una persona.** El campo de relación de Payload pide los títulos con el
  acceso de quien mira y, por cada perfil o clienta que no puede leer, dibuja «Sin título - ID: n»
  (`@payloadcms/ui/dist/fields/Relationship/optionsReducer.js:65` en 3.93.0). Le pasaba a la Editora en su propia
  cuenta (no tiene `perfiles.ver`) y a quien tiene alcance `asignadas` en la ficha de alguien con otras clientas.
  `perfiles` y `clientas` de `usuarios` llevan ahora un componente de servidor, `RelacionLegible`: si quien mira
  puede leer todos, deja el campo de Payload tal cual; si no, dibuja solo el texto, «Clienta A y 1 clienta que no
  podés ver» (`textoDeLaRelacion`). Lee con el acceso de quien mira, nunca con más, y el valor guardado no cambia.
  **Qué cambia además:** en ese caso el campo no se edita desde el panel, porque elegir entre opciones que no se
  pueden leer no tiene sentido. La API no cambia. Costo si está mal: alguien con `personas.editar` y sin acceso a
  una de esas clientas o perfiles cambia ese campo por la API, o se vuelve al campo de Payload con una línea.
- **La barra de guardar en el celular.** Hasta 700px, `.doc-controls` se pega con
  `top: calc(var(--axs-alto-de-la-barra) - var(--axs-alto-de-los-datos))`: queda a la vista solo la fila de
  guardar y la de datos («Última modificación») se corre bajo la barra del menú, como hace Payload en el celular.
  Las dos alturas las mide `MenuCliente` en el navegador (`ResizeObserver`; la fila de datos se vuelve a buscar
  cuando Payload dibuja otra vista) y las deja en `<html>`. No se usa el `base(2.8)` fijo de Payload: es más que la
  fila de datos en un global (vacía, 32px) y crece con el texto agrandado (`--base` está en `rem` y la fila no),
  y en los dos casos tapaba parte de la fila de guardar. El mínimo de la barra pasa a
  `--axs-alto-minimo-de-la-barra`, que no depende de la medida (si no, la barra no volvería a achicarse). Costo si
  está mal: el efecto de `MenuCliente` y dos reglas de `panel.css`.
- **Tests que faltaban, encontrados al romper reglas a propósito:** el id de la ruta de restablecer se escribe
  solo con dígitos (`"5.0"` y `"5e0"` daban la persona 5 y la restablecían), y `accesoAlPanel` sin sesión da
  falso (Payload 3.93.0 nunca la llama sin persona, `auth/getAccessResults.js:10-16`, así que se prueba llamándola
  directo). Ninguno escondía un error del código.
- **DP12** sigue decidida como dice D6 (ruling L2 del preflight): el botón «Cambiar contraseña» de Payload queda.

## D16 (2026-12-15): la ronda final de arreglos tras la revisión de toda la rama

Lo que la revisión final dejó y se arregló en una sola ronda: el rechazo sin atender de `asignaciones.test.ts` (el
mensaje se calcula antes de lanzar la operación), la nota del `csrf` y el requisito de `PAYLOAD_SERVER_URL` en el
cierre, `plazoDeLaProvisoria` con algo que no es un número, las rutas del menú y de la cuenta armadas desde la ruta
configurada del panel, `MenuCliente` buscando la fila de datos al cambiar de ruta en vez de vigilar la página entera,
los ids repetidos en `RelacionLegible` y el `down()` de `parametros` fijando que otro permiso del perfil sobrevive.

- **`plazoDeLaProvisoria`:** la revisión proponía `Number.isFinite(horas) ? ... : 1`, pero eso manda `Infinity` a 1 y
  el test existente fija que va al máximo (168). Se usa `typeof horas === "number" && !Number.isNaN(horas)`: da 1 con
  `undefined`, `null` o texto, y deja `Infinity` en el tope.
- **La ruta del panel en el menú:** `ContextoDelMenu` recibe `rutaDelAdmin` como dato (el módulo sigue sin importar
  `payload`) y las rutas se arman con `rutaDelPanel` de `rutas.ts`. `idDelItemActual` toma la ruta del panel del ítem
  de inicio, que siempre está, para no cambiar su firma.
- **Reglas del orquestador, fuera de esta ronda:** el mínimo de 10 caracteres de la contraseña cambiada por el
  «Cambiar contraseña» de Payload o por `/account` queda como decisión de Fabricio; el texto de «olvidé mi
  contraseña» que le dice al Dueño de Axs que le pida a «quien administra tu espacio» espera al envío de correos (el
  comando del dueño ya cubre su caso).
- **«Tres migraciones nuevas»:** esta rama suma dos (`panel_personas` y `parametros`); `sin_bloqueo_de_documentos` es
  del proyecto 2. No quedaba ningún texto de la rama que dijera tres: el cierre ya dice dos.

## D17 (2026-12-15): cinco ajustes de uso después de probar el panel

Fabricio probó el panel nuevo y pidió cinco ajustes, todos en esta rama (con sus tests y sin cambio de esquema,
salvo los datos de un perfil). Sus palabras, tal cual: «si estoy creando una clienta, que sentido tiene darle de
alcance todas las clientas? debe validarse eso»; «en la parte de elegir de los existentes (fotos/videos) en el
listado debe verse una miniatura porque si veo solo la lista con los titulos no se que estoy eligiendo»; «dice
anadir rede en lugar de Red, revisa eso tambien»; «tambien podemos tener clientes, asi que no solo es clienta».
Aprobó además llamar «Titular» al perfil «Dueña».

- **Alcance (commit `534b0f8`).** El servidor ya rechazaba `todas` para una persona de tipo `clienta`
  (`validarCombinacion`). Ahora el formulario tampoco la ofrece: el campo `alcance` lleva `filterOptions`
  (Payload 3.93 lo acepta en `select` y lo evalúa al armar el estado del formulario, `addFieldStatePromise.js`, y
  al validar, `validations.js`), que quita la opción cuando `data.tipo` es `clienta` y deja las dos con otro tipo o
  sin tipo. Los hooks de la colección corren antes que la validación de campos, así que el mensaje claro del
  servidor sigue siendo el que llega. La ayuda del campo explica el alcance en una frase. Costo: si alguien
  elige «todos» siendo Axs y después pasa el tipo a cliente, el formulario conserva el valor y el servidor lo
  rechaza al guardar con el mensaje de siempre (no se limpia solo).
- **Miniaturas (commits `b2d8907` y `90ead23`).** La lista de elegir existentes no mostraba miniatura porque la
  columna que la dibuja (`filename`) no está entre las cuatro primeras cuando la colección tiene `useAsTitle`;
  `displayPreview` ya valía `true` por defecto en la celda. `medios` declara `displayPreview: true` y
  `defaultColumns` con `filename` primero. Se comprobó en el navegador que las fotos salen con miniatura. Para
  los videos Payload no genera imagen (`thumbnailURL` no existe para un MP4): la columna solo mostraría un ícono
  de archivo igual en todas las filas, así que `videos` quedó como estaba (el `nombre` ya los distingue). Una
  miniatura real de video necesita generarla (un cuadro del MP4) y va con el proyecto 3.
- **Etiquetas de los arrays (commit `07a96b1`).** Payload arma el singular de un array quitando la «s» final del
  nombre («Añadir Rede») y el título del campo con el nombre sin tildes («Parrafos», «Tambien Organizo»). Los 12
  arrays de `SitioSabrina.ts` declaran `labels` y, donde el nombre no alcanza, `label`. Un test lee la
  configuración sin sanear (la saneada ya trae las etiquetas que Payload adivinó) y falla ante cualquier array
  nuevo sin `labels`.
- **«Cliente» en lugar de «clienta» (commit `5830904`).** Cambian solo los textos que lee una persona: etiquetas
  y opciones de campos, menú, `textos.ts`, descripciones de permisos y mensajes de error de la API y del panel
  (con concordancia: «un cliente», «ese cliente», «los clientes asignados»). No cambian los identificadores, los
  slugs, las columnas ni el valor guardado `tipo: "clienta"`. Dos detalles: la colección sigue generando el tipo
  `Clienta` (`typescript.interface`), porque Payload lo deriva de la etiqueta; y el valor del tipo que aparece en
  un mensaje pasa por `etiquetaDelTipo` para leerse «cliente». Las decisiones anteriores y los documentos del
  proyecto no se reescriben (este registro es de solo agregar).
- **«Titular» en lugar de «Dueña» (commit `1b8724a`).** Migración de datos `titular_en_lugar_de_duena`: cambia
  `nombre` y `descripcion` del perfil de clave `duenaClienta`, con un `down()` que los devuelve; cada `UPDATE`
  exige el valor de partida, así que no pisa un nombre cambiado a mano y repetirla no hace nada. `migrate:create`
  no detectó cambios de esquema y generó el archivo vacío; el SQL es a mano. Se probó arriba y abajo sobre una
  base `axs_verif_*` y en el test. «Dueño de Axs» no cambia. La migración de datos del proyecto 2 queda como
  estaba (una base nueva pasa por las dos). Las entradas del registro de cambios que ya guardaron «Dueña» se
  quedan: el registro no se reescribe. `adoptarPermisos.ts` siembra el nombre nuevo. Los nombres de perfiles de los
  tests están en `fabricas.ts` (`NOMBRE_DE_LA_TITULAR` y `NOMBRE_ANTERIOR_DE_LA_TITULAR`).
- **Pedidos que no entran acá.** Fabricio pidió además tres cosas grandes; van a la parte 2 y al proyecto 3 (ver
  «Pedidos después del cierre» en el README): vista previa del sitio mientras se edita, un bloque libre de enlaces
  (redes y cualquier enlace) y cómo se editan las secciones exclusivas de un sitio a medida.

## D18 (2026-12-17): dos respuestas de Fabricio sobre la contraseña

- **El mínimo de 10 caracteres vale también al cambiar la contraseña desde el formulario propio de Payload**
  (la cuenta y la ficha de la persona), no solo al elegir la nueva después de una provisoria. Respuesta de
  Fabricio: "Si". Se implementa con el proyecto 3, en su rama.
- **Recuperar la contraseña por correo saca la marca de provisoria**, cuando exista el envío de correos.
  Respuesta de Fabricio: "Si".
