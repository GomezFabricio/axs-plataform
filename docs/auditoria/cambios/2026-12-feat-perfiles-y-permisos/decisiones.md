# Decisiones — Perfiles y permisos

Registro append-only. Cada entrada: fecha, qué se decidió y por qué.

## D1 — El punto de partida ya estaba decidido (2026-11-25)

La sección 3.1 de `docs/modelo-de-negocio.md` fija el modelo: permisos, perfiles, varios
perfiles por persona, permisos que se suman, aislamiento entre clientas aparte, nadie otorga lo
que no tiene, un perfil dueño que no se puede editar, la lista de permisos en el código y las
clientas asignando perfiles ya armados. Lo decidió Fabricio.

## D2 — Hoy Axs es una sola persona; el motor se hace modular y granular igual (2026-12-13)

A la pregunta de si alguien de su equipo iba a trabajar solo con algunas clientas, Fabricio
respondió: "No hay equipo axs, solo soy yo, pero si en el futuro hay, genera un sistema de
permisos modular y granulado".

**Cómo se tomó:**

- **Modular:** cada módulo declara sus permisos en un archivo y el motor no cambia.
- **Granular:** un permiso por cada acción sobre cada recurso.
- **El alcance de una persona es una lista de clientas desde el primer día,** para no migrar
  datos cuando haya equipo. Esta última lectura es mía.

## D3 — El alcance es un dato de la persona, no un permiso (2026-12-13)

"Ver a todas las clientas" no puede ser un permiso, porque la regla aceptada dice que ningún
perfil saltea el aislamiento. Queda como dato de cada persona: todas las clientas, o una lista.

## D4 — Lo que resolvió la lectura de un revisor independiente (2026-12-13)

Antes de pedir la aprobación, un revisor leyó el diseño poniéndose en el lugar de quien lo
tiene que construir. Marcó siete huecos y cinco contradicciones. Ninguno era una decisión de
negocio; se resolvieron en el documento. Los que más pesan:

- **Nadie administra a quien puede más que él.** Sin esa regla, cambiarle la contraseña a una
  cuenta con más acceso era una forma de quedarse con ese acceso. Era el hueco más serio.
- **Cada persona es de Axs o de una clienta,** y eso define qué perfiles puede recibir.
- **Los perfiles dueños no guardan una lista: tienen todos los permisos de su tipo.** Así un
  módulo nuevo no deja a Fabricio afuera de lo nuevo.
- **El tope de personas cuenta solo a la gente de la clienta,** no a la de Axs.
- **Al subir un archivo, quien trabaja para varias clientas dice de cuál es.**

## D5 — Fabricio aprobó el diseño (2026-12-13)

"Apruebo el diseño de permisos, armá el plan". Aprobó `diseño.md` con las propuestas que traía,
entre ellas: el tope de personas por clienta con valor inicial 1, el registro de cambios, que
cada persona edite solo su propio correo y contraseña, y que al migrar todas las usuarias de
una misma clienta queden como dueñas.

## D6 — El código arranca cuando cierre la pasarela de reels (2026-12-13)

Los dos trabajos tocan los mismos archivos: las reglas de acceso, las colecciones y las
fábricas de los tests. En paralelo se hizo solo el diseño y el plan.

## D7 — El plan, y tres ajustes al diseño que salieron al armarlo (2026-12-13)

El plan está en `tareas.md`: diez tareas, en tres movimientos (sumar lo nuevo junto a lo viejo,
cambiar cada comprobación al motor, quitar lo viejo). Sus quince decisiones propias están
listadas en el plan como "Decisiones del plan".

Al contrastar el diseño con el código aparecieron tres cosas, ya corregidas en `diseño.md`:

- **Sumar un permiso viene con una migración.** La lista de permisos de un perfil se guarda de
  forma que la base solo admite los del catálogo. Es el costo de tener en el panel una lista
  para tildar, con sus nombres, en vez de un campo de texto libre. Crear perfiles y asignarlos
  sigue sin tocar código.
- **Las codueñas pueden darse de baja entre sí.** Si una clienta tiene más de una usuaria,
  quedan todas como "Dueña" (así lo aprobó Fabricio) y cada una puede dar de baja a la otra.
  Hoy ninguna clienta está en ese caso. Queda un test que lo fija, para que sea una decisión y
  no un accidente.
- **GraphQL no está expuesto** en este CMS, así que no hay que cubrir ese camino.

## D8: Permisos normales y reservados: cambia la regla 3 (2026-12-13)

Lo decidió Fabricio ("Me gusta el plan, asi sera"). La regla "nadie otorga lo que no tiene" deja
de valer para los permisos, porque con ella quien gestiona perfiles tenía que tener todos los
permisos para servir de algo. Queda así:

- Cada permiso del catálogo es normal o reservado. La marca vive en el código, junto a `nivel` y
  `requiere`; no se guarda en la base.
- Los normales los pone en cualquier perfil quien gestiona perfiles, y quien asigna perfiles los
  asigna a cualquiera, aunque no los tenga.
- Los reservados los reparte solo el dueño.
- Dos trabas: nadie se cambia sus propios perfiles (ni alcance, clientas o tipo), y nadie edita ni
  borra un perfil que él mismo tiene.
- No cambia: nadie da alcance ni clientas fuera de los suyos; la regla 7 sigue para el correo, la
  contraseña, el borrado y el desbloqueo de otra persona; los perfiles dueños no se editan; todo
  queda en el registro de cambios.
- Reservados al arrancar: `perfiles.crear`, `perfiles.editar`, `perfiles.borrar`,
  `personas.asignarPerfiles` y `clientas.borrar`. Lo de plata entra como reservado con el
  proyecto de cobros.
- Sin circuito de aprobación por ahora.

La sección 3.1 de `docs/modelo-de-negocio.md`, la sección 6 de `diseño.md` y las tareas 1, 5, 6
y 7 del plan se cambiaron en consecuencia.

## D9: Qué dueño reparte qué reservado (2026-12-13)

Decisión delegada, a revisar por Fabricio. Fabricio habló "del Dueño"; la sección 3.1 del modelo
de negocio pide además que las clientas deleguen en su gente. Lectura tomada:

- El "Dueño de Axs", cualquiera de ellos, reparte todos los reservados.
- Una "Dueña" reparte solo los de nivel `clienta`, y solo a personas que tienen al menos una
  clienta y todas entre las de ella. Así puede nombrar a su propia gente (por ejemplo, darle
  `personas.asignarPerfiles`).
- Crear y editar perfiles sigue siendo de plataforma, así que un perfil con reservados lo crea,
  lo edita y lo borra solo el "Dueño de Axs".
- Los perfiles dueños tienen todos los permisos de su tipo, así que cuentan siempre como perfiles
  con reservados.

Si Fabricio no lo quiere así, se le quita a la Dueña el reparto de reservados: es un paso de
`puedeRepartir` y sus tests.

## D10: Lo que resolvió el escaneo previo del plan (2026-12-13)

Rulings del orquestador, con la autoridad que delegó Fabricio el mismo día ("Tienes libertad
creativa y de decisión"). El detalle está en el plan; acá, el porqué:

- **Quien tiene clientas asignadas, al crear a una persona le da al menos una clienta de las
  suyas.** Si no, una Dueña con el tope en 1 podía sumar a alguien sin clientas, y el diseño dice
  que no suma a nadie.
- **El alta del primer usuario se reconoce por referencia,** con un conjunto privado de
  peticiones, no por `req.context`: cualquier llamada interna puede mandar un `context`.
- **Comando `permisos:adoptar --dueno <correo>`.** La base del desarrollador la maneja `push` y
  nunca corre la migración de datos: después de la contracción sus personas quedarían sin
  perfiles. El comando le devuelve el dueño, y sirve también si alguien se queda afuera. La base
  real no se toca ni se pasa a migraciones; se prueba sobre una copia.
- **`/api/usuarios/me` no le responde 200 con sus datos a una persona sin perfiles,** porque
  Payload lo lee con las reglas activas. El plan decía lo contrario.
- **En la fábrica de reglas, las restricciones de tipo y de protegidos valen en toda rama que
  permite;** devuelve `true` solo si no queda ninguna restricción. Antes, sin filtro de clientas,
  se perdían.
- **Valores esperados con nombres de perfil o de rol, y quien lee o escribe el esquema anterior,
  viven en las fábricas de tests.**
- **Una barrera, un test:** donde una regla tiene dos barreras, un test aísla cada una.
- **El rechazo de una edición que trae archivo va antes de que Payload borre el anterior.**
- **La regla 4 se vuelve a comprobar después del cambio, dentro de la transacción,** por los
  borrados y las ediciones de varias personas a la vez. Dos pedidos separados al mismo tiempo
  quedan como límite conocido, recuperable con el comando de adopción.
- **El registro copia como texto el correo del autor, el de la persona y el nombre del perfil,**
  porque las relaciones quedan vacías al borrar el documento.
- Y los arreglos menores que marcó el escaneo: tests de la caché y del id del actor de sistema
  que puedan fallar, `personaDe` con documentos sin `collection`, quién opera en las fábricas,
  un test automático del menú oculto, el singular en el mensaje del tope y los `grep` de la tarea
  9 entre comillas para zsh.

## D11: Perfumerías entra en el lanzamiento (2026-12-13)

Lo decidió Fabricio: el molde de perfumerías entra al lanzamiento, como un proyecto más después
del de marca personal. Restaurantes y barberías se siguen decidiendo al terminar el primer molde.
Queda en las secciones 4 y 9 de `docs/modelo-de-negocio.md` (proyecto 4b, sin renumerar los
demás) y en el roadmap de `docs/arquitectura/overview.md`. No cambia nada de este proyecto.

## D12: Los permisos por sección llegan después de la biblioteca de secciones (2026-12-13)

Decisión delegada, tomada en el diseño de la biblioteca de secciones. `diseño.md` decía que los
permisos por sección del sitio llegaban con esa biblioteca; quedan fuera también de ese proyecto
y llegan después. Por qué: allí las secciones son bloques dentro de un solo documento, hoy
ninguna clienta tiene más de una persona, y el costo todavía no se justifica.

## DP1 a DP4, DP16 y DP17: lo que fija el motor puro (2026-12-13)

Decisiones del plan que usa la tarea 1, anotadas al ejecutarla, cada una con su razón:

- **DP1.** `personas.asignarPerfiles` requiere `personas.editar` y `perfiles.ver`. `armarCatalogo`
  falla al cargar si un permiso de nivel `clienta` requiere uno de `plataforma`, con el mensaje
  "<clave> es de nivel clienta y requiere <otra>, que es de nivel plataforma". Por qué: los de
  plataforma solo se ejercen con alcance `todas`, así que un permiso de clienta que dependa de uno
  de plataforma quedaría dado en el perfil de una Dueña y sin efecto; asignar perfiles sin poder
  editar a la persona ni ver los perfiles no sirve. Es mejor que el error aparezca al cargar el
  código que al usar el panel.
- **DP2.** Las claves de los perfiles protegidos son `duenoAxs` y `duenaClienta`
  (`perfilesDuenos.ts`). Un perfil dueño solo cuenta como tal si su clave coincide con su tipo.
  Por qué: las reglas no pueden nombrar a un perfil por su nombre visible, que se puede editar en
  el panel; y una clave de dueño en un perfil del otro tipo no debe dar nada.
- **DP3 (la parte del motor).** El motor ignora las claves que el catálogo no tiene. Por qué: la
  base solo admite las del catálogo, pero llegan igual en una persona armada a mano para la API
  local o en un perfil de una versión anterior del código; deben dar nada y no hacer fallar.
- **DP4.** Una persona está activa si tiene al menos un perfil y alguna clienta (o es de Axs con
  alcance `todas`). Por qué: sin clientas, el aislamiento no tiene sobre qué decidir, y sin
  perfiles no hay nada que dar; la persona inicia sesión y no puede nada.
- **DP16.** `reservado` vive en el código. La etiqueta de cada permiso reservado termina en
  " (reservado)". `puedeRepartir` aplica en orden: perfil sin reservados, dueño de Axs, dueña de
  clienta con perfil de tipo `clienta` y personas cuyas clientas están todas entre las suyas. Por
  qué: cambiar qué es reservado es un cambio de código revisable y no un dato que se edite desde
  el panel.
- **DP17.** La regla 7 se parte en `cubrePersona` (tipo y clientas, sin mirar permisos) y
  `puedeAdministrar` (`cubrePersona` y que los permisos del objetivo estén entre los propios).
  Ninguna mira si el actor tiene el permiso de la acción. Por qué: asignar perfiles, alcance o
  clientas solo exige cubrir a la persona (lo que se reparte lo dice la regla 3), mientras que
  cambiar el correo o la clave de alguien con más permisos sería una forma de quedarse con su
  acceso.

## Ajustes al motor después de la revisión de la tarea 1 (2026-12-13)

Decisiones tomadas por el orquestador al revisar la tarea 1, no parte del plan:

- **El alcance se lee por `filtroDeClientas`.** `estaActiva` y `cubreClientas` leen el alcance a
  través de `filtroDeClientas`, no del dato crudo. Una persona de tipo `clienta` con
  `alcance: "todas"` en el dato (una combinación que el diseño no admite) cuenta como una persona
  con su lista, igual que en el filtro. Por qué: que las tres funciones coincidan; con datos
  válidos el resultado es el de la regla escrita en el plan.
- **Quien tiene una lista de clientas nunca cubre una lista vacía.** Solo quien tiene alcance
  `todas` cubre a una persona sin clientas. `cubreClientas`, `cubrePersona` y `puedeAdministrar`
  lo heredan, y `puedeRepartir` usa la misma comprobación. Por qué: con `every` sobre una lista
  vacía, cualquier actor con lista "cubría" a quienes se quedaron sin clienta al borrarla, y en la
  API local con `overrideAccess: true` una Dueña podía asignarle su clienta a una de ellas y
  cambiarle la clave.
- **`puede` devuelve falso para una persona inactiva.** `permisosEfectivos` sigue listando lo que
  darían los perfiles. Por qué: DP4 dependía de que cada llamador se acordara de `estaActiva`;
  esto solo quita respuestas afirmativas.
- **El estado compartido se congela en tiempo de ejecución.** `armarCatalogo` congela los permisos
  que recibe (y sus listas `requiere`), el mapa que expone es de solo lectura, las listas de
  `claves()`, `delNivel()` y `reservados()` se calculan una vez y se devuelven como copias, y
  `TIPO_DEL_DUENO` está congelado. Por qué: `readonly` solo protege al compilador, y una
  asignación suelta a `permiso.reservado` en una tarea posterior cambiaría decisiones de seguridad
  de todo el proceso.

## DP3 (la parte de la base), DP12 (expandir) y DP13: lo que fija la tarea 2 (2026-12-13)

Decisiones del plan que usa la tarea 2, anotadas al ejecutarla, cada una con su razón:

- **DP3.** `permisos` de `perfiles` es un `select` con `hasMany` cuyas opciones salen de
  `CATALOGO.claves()` y `etiqueta`. En Postgres es el tipo enumerado `enum_perfiles_permisos`, con
  las 24 claves. Por qué: el panel muestra una lista para tildar, con sus nombres, y la base no
  puede guardar una clave que el código no tiene. El costo es el de DP3: quitar una clave pide una
  migración que borre antes las filas que la guardan, y sumar una pide otra que agregue el valor.
- **DP12 (expandir).** La migración de datos (`datos_de_perfiles`) es aparte de la de esquema, en
  SQL a mano, con los valores escritos y no importados del catálogo: una migración cuenta lo que
  pasó cuando se aplicó, y el catálogo cambia. Su `down()` borra todas las filas de `usuarios_rels`
  y los tres perfiles iniciales (no otros que se hayan creado) y no restaura nada: `rol` y
  `clienta_id` nunca se tocan, así que `up()` arma otra vez exactamente lo mismo, con otros ids de
  perfil. Lo que se pierde al revertirla es lo que se haya escrito después en el modelo nuevo y el
  viejo no puede expresar (asignaciones distintas de las de `up()`, personas con más de una
  clienta); lo que se pierde al revertir la de esquema, además, los perfiles propios y el registro.
  Por qué: es lo que pedía el plan y es exacto para todo lo que la migración produjo; quedó dicho
  en la cabecera de las dos migraciones para que nadie lo descubra al revertir.
- **DP13.** El registro de cambios (`cambios-de-acceso`) lleva `accion` (cinco valores), `autor`,
  `porSistema`, `perfil`, `persona`, `antes`, `despues` y, como texto, `correoDelAutor`,
  `correoDeLaPersona` y `nombreDelPerfil`. `porSistema` no tiene valor por defecto: la tarea 8 lo
  escribe siempre.
- **El valor inicial de `maximoDePersonas` vive en una constante** (`MAXIMO_DE_PERSONAS_INICIAL`,
  en `Clientas.ts`). Los tipos de Payload piden todo campo obligatorio aunque tenga valor por
  defecto, así que quien crea una clienta por código (la carga inicial y las fábricas de tests) lo
  pasa explícito, con la constante. Por qué: que el número no quede escrito en tres lugares.
- **El tipo de `perfiles` se llama `Perfil`** (`typescript.interface` en la colección): sin eso
  Payload singulariza el slug y genera `Perfile`.

## DP4 (la parte de la puerta), DP5, DP6, DP9, DP10 y DP14: lo que fija la tarea 3 (2026-12-13)

Decisiones del plan que usa la tarea 3, anotadas al ejecutarla, cada una con su razón:

- **DP9.** `ACTOR_DE_SISTEMA` es un objeto congelado con `id: 0`, `collection: "usuarios"` y el
  correo `sistema@axs.invalid`, y `esActorDeSistema` lo compara por referencia. Por qué: sin
  `collection`, `createLocalReq` de Payload 3.93.0 copia el `user` para ponérsela
  (`utilities/createLocalReq.js:94-99`) y la referencia se pierde; con ella, lo guarda tal cual
  (línea 91). Una persona guardada con `id = 0` o una copia del objeto no son el actor.
- **DP10.** `personaDe` usa los perfiles que llegan poblados (traen `tipo` y `permisos`) y carga
  los que llegan como id en una sola consulta; `resolverPersona` guarda la promesa en un `WeakMap`
  por petición y la recalcula si `req.user` pasa a ser otro objeto. `personaDesdeUsuarioPoblado`
  (para el menú, que no recibe `req`) da `null` si algún perfil llegó como id. Por qué: por REST,
  la estrategia JWT de Payload recarga a la persona con `overrideAccess: true` y la profundidad
  por defecto (`auth/strategies/jwt.js:100-108`), así que los perfiles llegan poblados; llegan como
  ids en la API local con `depth: 0` y donde quien lee no puede leer perfiles
  (`fields/hooks/afterRead/relationshipPopulationPromise.js:47-50`).
- **DP4 (la puerta).** El primer paso de `regla` niega a la persona inactiva. Para las reglas que
  pasan por `puede` es una segunda barrera (ya lo niega el motor); es la única donde no pasa por
  `puede`: con `incluirPropio`, sin él una persona inactiva se alcanzaría a sí misma. Por lo mismo,
  `eligeClienta` (que no mira permisos) niega a la persona inactiva por su cuenta. Cada una tiene
  su test que la aísla.
- **DP5 y la fábrica.** `campoTipo` y `sinProtegidos` valen en toda rama que permite, haya o no
  `campoClienta`; `regla` devuelve `true` solo si no queda ninguna restricción.
- **DP6.** `PermisoDenegado` hereda de `Forbidden` (403) con el mensaje propio;
  `ReglaIncumplida` es un `APIError` 400 público. El mensaje de `exigir` es
  `Hace falta el permiso "<clave>".`
- **DP14.** El arnés `permisos-por-clave.test.ts` arma "sin el permiso" con todas las claves del
  tipo salvo esa y las que la requieren (según `completarPermisos`) y "con el permiso" con solo esa
  clave. Esta tarea cubre las cuatro de `clientas`; las otras 20 quedan en `PENDIENTES`.

Lo que no estaba en el plan y salió al ejecutarla:

- **Payload le pone `collection` a lo que lee de una colección de autenticación**
  (`collections/operations/find.js:151-158`, `findByID.js:162-169`); el plan decía que solo lo
  ponía en `req.user`. No cambia la regla: sin `collection` o con `collection: "usuarios"` es una
  persona, con otra no. Con `collection` (siempre así en `req.user`) el id es obligatorio; sin
  ella, un documento todavía sin guardar (el `data` de un alta) es una persona con id `NaN`, que no
  es igual a ningún id. Por qué: la tarea 5 compara a la persona que se crea con quien opera.
- **Las sesiones de Payload están activas** (`auth.useSessions` vale `true` por defecto,
  `collections/config/defaults.js:144`), así que un token firmado a mano solo vale con una sesión
  guardada y su `sid` (`auth/strategies/jwt.js:110-117`). El test de la persona con `id = 0` guarda
  esa sesión: sin ella el 403 llegaría por la sesión y no probaría nada.
- **El test de `campos-de-perfiles.test.ts` que fijaba que ninguna petición cambia
  `maximoDePersonas`** pasó a fijar que Axs lo fija al crear y lo cambia al editar por HTTP: esta
  tarea abre ese acceso a propósito.

## DP8 y la regla 12: lo que fija la tarea 4 (2026-12-13)

Decisiones del plan que usa la tarea 4, anotadas al ejecutarla, cada una con su razón:

- **DP8.** La entrega del archivo (`/api/<coleccion>/file/<archivo>`) es pública aun con sesión de
  otra clienta: `read` da `true` si `isReadingStaticFile` o si no hay usuario, y recién después
  pregunta por `fotos.ver` o `videos.ver` con el filtro por clienta. La clienta de un archivo la
  elige o la cambia solo quien tiene `todas` o más de una (`eligeClienta`), y siempre dentro de su
  alcance; quien tiene una sola no la elige: el archivo queda en la suya, pida lo que pida.
- **El rechazo de una edición con archivo va antes de que Payload borre el anterior.** En
  Payload 3.93.0, `updateByID` corre `beforeOperation` (`operations/updateByID.js:61`) y el acceso
  de la colección (`:95`, con su `Forbidden` en `:142-144`) antes de `generateFileData` (`:157`),
  que no borra nada; la edición en lote hace lo mismo (`operations/update.js:74` y `:108`, y
  recién después busca los documentos). El archivo anterior se borra en `updateDocument`
  (`operations/utilities/update.js:91`), y el acceso de campo (`beforeValidate` de los campos,
  `:109`), `beforeValidate` y `beforeChange` de la colección (`:137` y `:158`) y la validación de
  los campos (`:198`) corren después. Por eso `rechazarClientaFueraDelAlcance` va en
  `beforeOperation`, y el acceso de la colección ya filtra por clienta antes. Una sonda mostró que
  el archivo anterior se perdía con una clienta inexistente y con un texto obligatorio vacío.
- **Quien administra todas las clientas no puede pasar un archivo a una clienta que no existe.**
  `rechazarClientaFueraDelAlcance` lo comprueba con una consulta (`count`, sin acceso) y responde
  "Esa clienta no existe.". Sin eso la validación del campo la rechazaba igual, pero después de
  borrar el archivo anterior. Es el mismo defecto que ya tenía el rol anterior; se cierra acá
  porque es parte de la regla 12.
- **`clienta: null` o un valor que no es un id, de quien puede elegir clienta, se rechaza** con
  "Hay que elegir de qué clienta es este archivo.". Dejar un archivo sin clienta lo escondería de
  todas las personas que no administran todas las clientas.
- **La validación del campo `clienta` corre sin acceso.** Con `filterOptions`, Payload valida el
  valor consultando `clientas` con el acceso de quien opera (`fields/validations.js:404-470`), y
  exigiría `clientas.ver` para subir o editar cualquier archivo (el caso por permiso de
  `fotos.subir`, con solo esa clave, daba 400). El campo lleva una `validate` que llama a la
  validación de relaciones de Payload con `overrideAccess: true`: las opciones siguen siendo las
  del alcance (`filterOptions`), solo cambia quién hace la consulta. Quien sube una foto no tiene
  por qué poder listar clientas.
- **`filterOptions` de `clienta` no restringe sin persona ni con el actor de sistema.** Las
  llamadas internas (la carga inicial, las fábricas de los tests) crean archivos sin usuario; una
  petición sin persona no llega a escribir porque el acceso de la colección la niega. Una persona
  inactiva no tiene opciones (`false`) y una persona con una lista de clientas, solo esas
  (`{ id: { in: [...] } }`, nunca `{ in: [] }`).
- **Una persona inactiva no sube archivos ni con la API local sin reglas de acceso**
  (`PermisoDenegado`): `asignarClientaDelArchivo` corre aunque el acceso esté saltado.
- **Candado de la fábrica.** `tests/integracion/reglas-de-aislamiento.test.ts` llama el acceso de
  leer, editar y borrar de cada colección que guarda datos de una clienta como una persona de una
  sola clienta con todos los permisos de su nivel, y falla si el resultado es `true` o un filtro
  que no nombra a su clienta. Las reglas son funciones y no se pueden leer, así que el candado las
  ejecuta. Cada colección registrada tiene que estar en `CON_DATOS_DE_CLIENTA` o en `PENDIENTES`:
  una colección nueva sin clasificar rompe la suite, y la tarea que mueve una colección suma una
  línea.

## Endurecimiento de la tarea 4: decidido tras su revisión (2026-12-13)

Cambios pedidos después de la revisión de la tarea 4, cada uno con su razón:

- **Que la clienta exista se comprueba para quien elige y para toda operación con `overrideAccess`
  (desvío del brief).** El brief decía que `rechazarClientaFueraDelAlcance` no mira con el actor de
  sistema ni sin persona. La revisión mostró que con esa exención el actor de sistema (o una
  llamada sin usuario) que trae un archivo nuevo y una clienta inexistente llegaba hasta la
  validación del campo con el archivo anterior ya borrado en `update.js:91`. Hoy: quien puede
  elegir clienta recibe primero el rechazo de alcance y, solo para un id dentro de su alcance, el de
  existencia; el actor de sistema y las llamadas sin usuario (siempre con `overrideAccess: true`)
  conservan la comprobación de existencia; quien no puede elegir clienta y opera con el acceso
  activo (toda petición HTTP) no tiene comprobación: el acceso de campo descarta su valor, sea una
  clienta que existe o no, como antes de esta ronda. Por qué (nueva revisión, 2026-12-13): la
  comprobación de existencia corría antes de la regla de acceso (`beforeOperation` en `update.js:74`
  y `updateByID.js:61`, el acceso en `:108` y `:95`) y le decía a quien llamaba sin sesión qué ids de
  clienta existen. `overrideAccess` llega al hook desde la operación
  (`buildBeforeOperation.js:11-17`): las rutas REST no lo pasan (`undefined`) y la API local lo pasa
  en `true` por defecto (`operations/local/update.js`).
- **Un texto obligatorio vacío no destruye el archivo publicado.** Una edición que trae un
  archivo nuevo y deja `textoAlternativo` (fotos) o `nombre` (videos) vacío, solo con espacios o
  nulo se rechaza en `beforeOperation` con 400 ("El texto alternativo no puede quedar vacío." y
  "El nombre no puede quedar vacío."), por id y en lote. Una edición que no nombra el campo, o que
  no trae un archivo, no se toca (en este último caso lo valida Payload, que no borra nada).
  **Lo que sigue sin cubrir:** cualquier otro campo que falle su validación en la misma edición.
  Hoy no hay otro campo obligatorio ni validado en estas dos colecciones fuera de la clienta (ya
  cubierta) y el tipo de archivo (cubierto en `Videos.ts`), pero un campo nuevo con una validación
  propia tendría el mismo problema: Payload borra el archivo anterior (`update.js:91`) antes de
  validar los campos (`:198`). No se reimplementa la validación de Payload.
- **Un solo predicado para "quién elige la clienta".** `puedeElegirClienta(persona)` vive en
  `permisos/acceso.ts`; `eligeClienta()` (sin cambiar su firma) y el hook de las bibliotecas lo
  usan, así el acceso de campo y el hook no pueden separarse.
- **El candado separa tres listas.** `CON_DATOS_DE_CLIENTA` (se comprueba),
  `SIN_DATOS_DE_CLIENTA` (colección a razón por la que no guarda datos de una clienta) y
  `PENDIENTES` (colección a la tarea que la mueve). La cabecera dice lo que el candado no atrapa.
  No exige que `PENDIENTES` quede vacía: lo comprueba la tarea 10.

## DP4 (`me`), DP5, DP7, DP11 y DP17: lo que fija la tarea 5 (2026-12-13)

Decisiones del plan que usa la tarea 5, anotadas al ejecutarla, cada una con su razón:

- **DP4 (`/api/usuarios/me`).** A una persona sin perfiles, Payload 3.93.0 le responde **403**, sin
  su id ni su correo: `me` lee a la persona con `overrideAccess: false` (`auth/operations/me.js:15-26`)
  y la regla de leer le niega todo. El inicio de sesión sí responde 200. Lo fija `personas.test.ts`.
- **DP5.** Sin `personas.ver` ni `personas.editar`, la regla de leer y la de editar alcanzan solo a
  la propia persona (`incluirPropio`); la de borrar y la de desbloquear no la alcanzan ni a ella.
  Quien es de una clienta alcanza solo a personas de tipo `clienta` (`campoTipo`). Por qué: una
  editora ya no lee ni edita a otras personas de su clienta (lo que D15 y D23 de
  `2026-11-test-cms-suite` pedían decidir), y nadie de una clienta ve a la gente de Axs.
- **DP7.** `tipo`, `alcance` y `clientas` los fija al crear quien tiene `personas.crear`; ninguna
  petición los cambia al editar (`tipo` nunca, los otros dos hasta la tarea 7). `perfiles` no lo
  escribe ninguna petición hasta la tarea 7. Por qué: es lo que pide el plan, y sin abrir el alta no
  habría forma de crear a una persona de una clienta por HTTP.
- **DP11.** El alta sin persona en una base vacía nace dueño de Axs con alcance `todas` y sin
  clientas, pida lo que pida, y queda en `ALTAS_DEL_PRIMER_USUARIO` (privado de
  `reglasDePersonas.ts`); con la base no vacía se rechaza aunque traiga `context`. *(Lo que sigue
  sobre las ediciones sin persona quedó reemplazado por "DP11, enmendada", en la entrada "Tras la
  revisión de la tarea 5": hoy una edición sin persona se rechaza siempre, salvo el pedido de
  recuperar la clave.)* Una edición sin
  persona pasa solo si no toca `CAMPOS_PROTEGIDOS`: así sigue funcionando pedir recuperar la clave
  (`auth/operations/forgotPassword.js:156-164`, una edición con `req` y sin persona que solo
  escribe el token). Por qué: una llamada interna puede mandar cualquier `context`; quién comprobó
  que la base está vacía se sabe por referencia.
- **DP17 (la traba sobre sí misma y el caso de otra).** Nadie se cambia su `tipo`, `perfiles`,
  `alcance` ni `clientas`, ni con `overrideAccess`; el correo y la clave propios sí. Quién es "sí
  misma" sale de `originalDoc`, nunca de `data`. Sobre otra persona hacen falta `personas.editar` y
  `puedeAdministrar` **sobre la persona de antes y sobre la de después del cambio**. Lo segundo no
  estaba en el plan: con `overrideAccess` el acceso de campo no corre, y mirar solo el antes dejaba
  a una dueña darle a una editora de su clienta alcance `todas`, otra clienta o tipo `axs` por la
  API local. La tarea 7 parte este caso con `cubrePersona` y la regla 3.
- **El orden del alta.** El plan lista `puedeAdministrar` antes de la comprobación de que quien
  tiene una lista de clientas le da al menos una; acá va primero la de las clientas. Por qué: con
  una lista vacía `puedeAdministrar` ya da falso (quien tiene una lista nunca cubre una vacía), y el
  test R1 del plan pide el 400 en `clientas`, no el 403.
- **El desbloqueo da el mismo rechazo para una cuenta que no existe y para una que no se
  administra.** El hook corre antes de la regla de acceso (`auth/operations/unlock.js:26` y `:37`):
  quien no tiene `personas.editar` recibe el rechazo antes de que se busque a nadie, y quien lo
  tiene no distingue por el mensaje si el correo existe. El desbloqueo no pasa por ningún hook de
  cambio (borra el bloqueo con `payload.db.updateOne`, `auth/strategies/local/resetLoginAttempts.js:5-14`).

## Pedir recuperar la clave con sesión, y un límite conocido de DP11 (2026-12-13)

Decidido por el orquestador tras el informe de la tarea 5:

- **Pedir recuperar la clave responde igual con sesión y sin ella.** Antes, quien tenía sesión y lo
  pedía para alguien a quien no administra recibía 403, y para un correo que no existe 200: eso le
  decía qué correos existen y rompía la recuperación de esas cuentas. Ahora la petición se reconoce
  por referencia, como el primer registro: `reconocerPedidoDeRecuperarLaClave` la suma a
  `PEDIDOS_DE_RECUPERAR_LA_CLAVE` (privado de `reglasDePersonas.ts`) en el `beforeOperation` de la
  operación `forgotPassword`. (Corregido tras la revisión, ver la entrada siguiente: la marca no
  termina con la operación, así que ahora es un `WeakMap` atado al correo, que se gasta al primer
  uso; se quitó `olvidarPedidoDeRecuperarLaClave`.) Dentro de esa petición, la regla de editar a otra persona deja pasar solo
  un cambio que no toca nada fuera de `resetPasswordToken` y `resetPasswordExpiration`, comparado
  campo por campo con el documento guardado; cualquier otro campo se rechaza como antes. Fuera de
  ella nada cambia: ponerle el token a otra persona con una edición común se rechaza, con
  `overrideAccess` o sin él. Comprobado en Payload 3.93.0: la operación corre los `beforeOperation`
  de la colección con la operación `forgotPassword` antes de escribir
  (`auth/operations/forgotPassword.js:35-40`, `collections/operations/utilities/buildBeforeOperation.js:10-18`
  con `req: args.req`), y escribe con el mismo `req` (`:41` y `:156-164`; `createLocalReq` devuelve
  el mismo objeto, `utilities/createLocalReq.js:65-107`). Por qué: nunca por `req.context`, que
  cualquier llamada interna puede mandar.
- **Límite conocido y aceptado: el código del servidor puede obtener el token de recuperación de
  cualquier cuenta.** Lo que se cerró después (la enmienda de DP11 y la marca del pedido, en las
  entradas siguientes) es que alguien **elija** el token o escriba en una persona sin decir quién
  opera: una edición sin persona ya no escribe `resetPasswordToken`, `hash`, `salt` ni el bloqueo, y
  la excepción del pedido de recuperar la clave solo la alcanza la escritura de Payload. Lo que no
  se cierra, y siempre fue así: `payload.forgotPassword` por la API local le devuelve el token a
  quien lo llama (`auth/operations/local/forgotPassword.js:10-17`, `auth/operations/forgotPassword.js:226`),
  así que cualquier código que corre dentro del servidor puede pedir un token para cualquier cuenta
  y usarlo con `payload.resetPassword`, que cambia la clave sin `beforeChange`
  (`auth/operations/resetPassword.js:101-106`). Por HTTP no: el endpoint devuelve solo un mensaje
  (`auth/endpoints/forgotPassword.js:14-27`). Queda así a sabiendas. Por qué: el código que corre
  dentro del servidor con la instancia de Payload ya tiene la base; estas reglas existen para que
  nuestro propio código no actúe por una persona más allá de lo que esa persona puede, no para
  contener código hostil en el servidor.

## Tras la revisión de la tarea 5: la marca del pedido de recuperar la clave y DP11 enmendada (2026-12-13)

Decidido tras la revisión de la tarea 5, cada punto con su razón:

- **La marca del pedido de recuperar la clave está atada a una cuenta y sirve una sola vez.**
  La revisión mostró que la marca no terminaba con la operación en caminos normales: Payload sale
  antes de escribir y antes de su `afterOperation` cuando no encuentra la cuenta o cuando el envío
  se pidió hace menos de `minRequestInterval` (`auth/operations/forgotPassword.js:73-110` y
  `:150-155`). Una llamada interna con una persona como `user` podía pedirlo para cualquier correo y
  después, con el mismo `req`, ponerle a otra persona un token elegido y quedarse con la cuenta por
  `resetPassword`. Ahora `PEDIDOS_DE_RECUPERAR_LA_CLAVE` es un `WeakMap` que guarda el correo
  pedido, limpio como lo limpia Payload antes de buscar (`:19`: en minúsculas y sin espacios), y la
  regla de editar lo borra al mirarlo: solo vale para la cuenta de ese correo y para una escritura.
  Esto **no alcanzaba** para el segundo pedido dentro del intervalo: la marca quedaba en la petición
  de quien llamó, atada justo a esa cuenta. En esta ronda se probó una comprobación por la hora de la
  reserva (`resetPasswordRequestedAt`), y la segunda revisión mostró que tampoco cierra: cualquier
  reserva posterior de otro pedido la cumple. Se reemplazó por la marca en una petición derivada que
  solo tiene Payload (entrada siguiente). Se quitó `olvidarPedidoDeRecuperarLaClave`
  (`afterOperation`): ningún camino dependía de ella.
- **DP11, enmendada: un cambio sin una persona que opere se rechaza, toque lo que toque.** En
  `usuarios`, una edición sin `user` y que no hace el actor de sistema se rechaza siempre. La única
  excepción es el pedido de recuperar la clave reconocido por referencia, que solo escribe el token
  y su vencimiento. El alta del primer usuario de una base vacía conserva su propio reconocimiento.
  Por qué: la razón de dejar pasar lo que no tocaba `CAMPOS_PROTEGIDOS` era que así funcionaba
  pedir recuperar la clave, y eso ya se reconoce por referencia; lo que quedaba abierto era escribir
  `hash` y `salt` (cambiar la clave sin `password`), `loginAttempts` y `lockUntil` (desbloquear sin
  la regla 9) y el token de recuperación. Antes de cambiarlo se revisó en Payload 3.93.0 cada
  escritura que hace Payload solo sobre una colección de autenticación: solo dos pasan por los hooks
  de la colección, el alta de `first-register` (`auth/operations/registerFirstUser.js:37-42`; su
  `payload.update` de `:45-52` corre solo con `auth.verify`, que `usuarios` no usa) y pedir recuperar
  la clave (`forgotPassword.js:156-164`). Las demás van por `payload.db` sin hooks: iniciar sesión
  (`auth/operations/login.js:244`, `auth/strategies/local/incrementLoginAttempts.js:11-103`,
  `resetLoginAttempts.js:5`), las sesiones (`auth/sessions.js:37` y `:54`), cerrar sesión
  (`auth/operations/logout.js:54`), renovar (`auth/operations/refresh.js:58`), restablecer la clave
  (`auth/operations/resetPassword.js:101`), desbloquear (`resetLoginAttempts.js:5`), verificar
  (`auth/operations/verifyEmail.js:36`) y la reserva del envío (`forgotPassword.js:77` y `:114`).
  La carga inicial no escribe personas, y las fábricas y los tests ya escriben personas como el
  actor de sistema; los únicos cambios sin persona de los tests son los que comprueban el rechazo.
- **Un solo lector de ids de relaciones.** `idDeRelacion` (exportado de `permisos/persona.ts`, sin
  cambiar ninguna firma exportada) acepta un número, un texto con un número o un documento poblado,
  y descarta lo demás; los hooks de `usuarios` lo usan para las listas de clientas y perfiles. Por
  qué: antes los hooks aceptaban un id como texto y la persona no, y podían ver listas distintas
  para el mismo dato.
- **El candado de aislamiento comprueba también `unlock`** en las colecciones con autenticación.

## Tras la segunda revisión de la tarea 5: la marca va en una petición que solo tiene Payload (2026-12-13)

Decidido por el orquestador tras la segunda revisión, que mostró que la comprobación por la hora de
la reserva no cierra el caso del segundo pedido: un pedido sin sesión reserva el envío, una llamada
interna lo pide con su petición dentro del intervalo (no reserva y sale antes, con la marca puesta),
pasado el intervalo otro pedido reserva y escribe su propio token, y la llamada interna, con su
petición, le pone a la cuenta un token elegido que la reserva posterior deja pasar. Cualquier
comprobación por horas se puede burlar: quien llama controla el dato y puede leer la base.

- **La marca no está en la petición de quien llama.** El `beforeOperation` de `forgotPassword`
  (`reconocerPedidoDeRecuperarLaClave`) le devuelve a Payload sus argumentos con una petición
  derivada, `isolateObjectProperty(req, [])`, y marca solo esa. Quien llamó conserva la suya, que
  nunca queda marcada; una marca que queda tras una salida temprana o un error está en un objeto que
  solo tuvo la operación ya terminada. La marca sigue siendo de un solo uso y atada a la cuenta: el
  correo pedido, limpio como lo limpia Payload (`auth/operations/forgotPassword.js:19`), se compara
  tal cual con el guardado, como compara Payload su búsqueda (`:51-55`, `equals`); una fila escrita
  fuera de Payload con otras mayúsculas no coincide. Se quitó toda comprobación por horas.
- **Lo comprobado en Payload 3.93.0 antes de construirlo:**
  - la operación sigue con los argumentos que devuelven los hooks (`:35-41`;
    `collections/operations/utilities/buildBeforeOperation.js:10-21`): con ese `req` hace la
    escritura del token (`:156-164`), la reserva (`:75`, sobre un `Proxy` de ese `req`), confirma
    (`:152`, `:224`) y deshace (`:228`), y arma el correo (`:165-198`);
  - la derivada es un `Proxy` sin propiedades propias (`utilities/isolateObjectProperty.js:3-37`):
    toda lectura, escritura y borrado va a la petición original, así que la transacción que la
    operación abrió sobre la original (`:31`, `utilities/initTransaction.js:4-25`) sigue siendo la
    misma y `commitTransaction`/`killTransaction` (que leen y borran `transactionID`) actúan sobre
    ella;
  - la API local de editar devuelve el mismo objeto que recibe (`utilities/createLocalReq.js:65-107`)
    y la operación se lo pasa a los hooks de `beforeChange`
    (`collections/operations/updateByID.js:175-193`, `utilities/update.js:158-169`): la regla
    encuentra la marca;
  - nada le devuelve la derivada a quien llamó: la operación devuelve el token (`:226`), el endpoint
    solo un mensaje (`auth/endpoints/forgotPassword.js:14-27`), y la marca no es una propiedad de la
    petición, así que las escrituras del `Proxy` sobre la original no la llevan.

## DP1, DP7, DP16 y DP17 sobre los perfiles: lo que fija la tarea 6 (2026-12-13)

- **Quién cambia perfiles.** Acceso: `perfiles.ver` para leer (quien es de una clienta ve solo los
  perfiles de tipo `clienta`, por `campoTipo`), `perfiles.crear`, `perfiles.editar` y
  `perfiles.borrar` para el resto, y editar y borrar dejan afuera los protegidos
  (`sinProtegidos`). Las reglas que comparan el antes y el después están en los hooks de
  `reglasDePerfiles.ts`, que corren también con `overrideAccess` y eximen solo al actor de
  sistema: `completarPermisosDelPerfil` (`beforeValidate`), `soloPermisosDelTipo`,
  `protegerPerfilesDuenos` y `quienCambiaPerfiles` (`beforeChange` y `beforeDelete`).
- **Un perfil con reservados se juzga sobre lo guardado y sobre el resultado.** El perfil de
  después es lo guardado con lo que trae el cambio encima (`tipo`, `clave` y los permisos ya
  completados). Así quien no es dueño no le suma un reservado a un perfil, no edita uno que ya lo
  tiene, no se lo quita para después tocarlo, y no vuelve dueño a un perfil cambiándole la `clave`
  con `overrideAccess` (el campo `clave` no se escribe por HTTP, pero la API local saltea el acceso
  de campo). "Un perfil que tengo" sale del `id` del perfil guardado, nunca del dato del cambio.
  Por qué: la puerta resuelve los perfiles de cada persona en cada petición, así que editar un
  perfil cambia al instante lo que pueden todas las personas que lo tienen.
- **`protegido`, `clave` y `tipo` no los pone ninguna persona, tampoco con `overrideAccess`.** El
  acceso de campo los cierra por HTTP, pero con `overrideAccess` no corre
  (`fields/hooks/beforeValidate/promise.js:221-228`), y la revisión de la tarea 6 mostró el daño de
  dejarlo abierto: marcar protegido a un perfil normal lo vacía (`protegido` no guarda lista) y lo
  deja fuera del alcance hasta del dueño de Axs; cambiar el `tipo` le quita a todos sus titulares lo
  que el perfil daba (el motor ignora un perfil de otro tipo que la persona); una `clave` que no
  coincide con su tipo (`duenoAxs` en un perfil `clienta`) no cuenta como dueña, pasa la regla de
  reservados y bloquea después a `permisos:adoptar`. La especificación lo dice (sección 4:
  `protegido` "solo lo fija una migración", `clave` "solo en los protegidos"; DP7: el tipo no
  cambia). `quienCambiaPerfiles.cambio`, justo después de la exención del actor de sistema, rechaza
  con `PermisoDenegado`: al crear, `protegido: true` o una `clave` presente; al editar, un
  `protegido`, una `clave` o un `tipo` distinto del guardado. Se compara con el documento guardado, no
  con las claves que trae el dato: Payload completa lo que falta con el valor guardado, y volver a
  mandarlo igual no cambia nada. Un tipo que no se puede leer (ni `axs` ni `clienta`) también se
  rechaza en el hook, para que la guarda no dependa de la validación que corre después.
- **La exención del actor de sistema en `quienCambiaPerfiles` hace falta.** Es lo que deja a las
  migraciones, la carga inicial y el comando de adopción crear y cambiar perfiles protegidos y con
  `clave`: sin ella, `exigirCamposDelCodigo` se los negaría. La fija el test "el actor de sistema,
  que opera la carga inicial, sí los cambia".
- **Un solo lector de perfiles guardados.** `perfilDesde` de `permisos/persona.ts` (ahora exportado,
  sin cambiar ninguna firma exportada) lo usan la puerta y los hooks de `perfiles`: no pueden ver
  datos distintos del mismo perfil.
- **Borrar un perfil se lo quita a quienes lo tenían.** La relación `usuarios_rels` apunta a
  `perfiles` con `ON DELETE cascade` (`20261213_234940_perfiles_y_alcance.ts`): las filas se van y
  quien solo tenía ese perfil queda sin perfiles, inactiva (DP4): inicia sesión y no puede nada. Las
  entradas del registro de cambios quedan con la relación vacía (`ON DELETE set null`).
- **Los hooks y el lote.** Una edición o un borrado en lote pasa cada documento por los hooks de la
  colección (citas en `reglasDePerfiles.ts`); el error de uno no corta a los demás y Payload lo junta
  en `errors`. Un test lo fija.

## DP15, DP16 y DP17 sobre las personas, y las reglas 4 y 10: lo que fija la tarea 7 (2026-12-14)

Decisiones del plan que usa la tarea 7, anotadas al ejecutarla, cada una con su razón:

- **DP17, el reparto partido.** Sobre otra persona, `administrarSoloAQuienCabe` pide
  `personas.editar` y, si todo lo que cambia está en `CAMPOS_DE_ASIGNACION` (perfiles, alcance,
  clientas) y cambia algo, solo `cubrePersona` sobre la persona de antes; si cambia cualquier otro
  campo, o ninguno, `puedeAdministrar` sobre la de antes y la de después, como en la tarea 5. El alta
  (`defenderElAlta`) usa `cubrePersona` y conserva R1. Lo que se le puede dar lo decide la regla 3
  (`repartirSoloLoQueCabe`): un perfil con reservados solo lo da o lo quita un dueño
  (`puedeRepartir`, con las clientas de antes y de después juntas), alcance `todas` solo quien lo
  tiene, y las clientas que se suman tienen que estar en `cubreClientas` de quien opera. Por qué: es
  lo que pide el plan, y con `puedeAdministrar` sobre la persona de después nadie podía dar un perfil
  normal que no tuviera. **Consecuencia:** quien cubre a una persona puede quitarle todas sus
  clientas; queda inactiva (DP4) y fuera de su alcance. No es una escalada: no le da a nadie más de
  lo que tenía.
- **El orden de los hooks.** Primero los de la tarea 5, después `repartirSoloLoQueCabe` (403),
  `validarCombinacion` (400), `respetarElTope` (400) y `noDejarSinDuenos.cambio` (400). Por qué:
  quien no puede hacer el cambio recibe el 403 antes de saber si el dato sería válido, igual que en
  la tarea 5, y el test de la tarea 5 "nadie le da a otra persona un alcance, clientas o un tipo
  fuera de los suyos" sigue esperando `Forbidden`.
- **Las combinaciones válidas (sección 5) quedan en `validarCombinacion`.** El brief tenía las tres:
  un perfil de otro tipo que la persona (en `perfiles`), una persona de clienta con alcance `todas`
  (en `alcance`) y el perfil de `CLAVE_DUENO_AXS` sin alcance `todas` (en `alcance`). Se juzgan sobre
  lo guardado con el cambio encima, para todos (también el actor de sistema: es una regla del dato),
  al crear siempre y al editar solo si el cambio toca el tipo, los perfiles o el alcance. Por qué
  esto último: una persona guardada antes de esta regla con una combinación inválida (hasta esta
  tarea un dueño de Axs podía darle alcance `todas` a una persona de clienta por HTTP) no queda
  bloqueada para cambiar su correo ni para recuperar su clave. La segunda barrera es `filterOptions`:
  `perfiles` ofrece solo los del tipo de la persona, `clientas` solo las del alcance de quien edita.
- **La validación de `perfiles` y `clientas` corre sin acceso.** Con `filterOptions`, Payload valida
  el valor consultando la colección con el acceso de quien opera
  (`fields/validations.js:404-470`), y como Payload rellena en el dato los campos que la edición no
  trae (`fields/hooks/beforeValidate/promise.js:238-246`), editar el correo de alguien habría exigido
  `perfiles.ver` y `clientas.ver`. Los dos campos llevan la `validate` de los archivos
  (`relationship` con `overrideAccess: true`): las opciones siguen siendo las de `filterOptions`.
- **Lo que revierte Payload 3.93.0 en un lote (la pregunta que el plan dejó abierta).** En una
  edición o un borrado en lote los documentos pasan por los hooks **en paralelo**
  (`collections/operations/update.js:324`, `delete.js:85` y `:244`) dentro de una sola transacción,
  la de la operación (`update.js:37`, `delete.js:28`). El error de un documento, también de
  `afterChange` o `afterDelete`, se junta en `errors` y la operación sigue: no revierte nada
  (`update.js:288-298`, `delete.js:222-232`; la rama de `bulkOperationsSingleTransaction` no aplica,
  vale `false` por defecto, `database/createDatabaseAdapter.js:34`). Así, un `afterDelete` que
  cuenta y falla para cada una de las dos últimas dueñas deja las dos borradas y confirmadas. Lo
  único que revierte la operación entera es un error de `afterOperation`, que corre una vez después
  de todos los documentos y antes de confirmar (`update.js:338-348`, `delete.js:262-271`): su error
  llega al `catch`, que deshace la transacción de la petición aunque la hubiera abierto quien llamó
  (`update.js:351-363`, `delete.js:273-276`, `utilities/killTransaction.js:3-12`). Lo mismo en las
  operaciones por id (`updateByID.js:215-240`, `deleteByID.js:206-222`). Por eso:
  - `comprobarDuenosDespues.cambio` y `.borrado` (`afterChange` y `afterDelete`) **no cuentan**:
    anotan lo que cada documento dejó de ser (dueño de Axs, Dueña de qué clientas), mirando el
    documento de antes y el de después;
  - `comprobarAlTerminarLaOperacion` (`afterOperation`, nuevo) vuelve a contar con `req`, dentro de
    la transacción, todo lo anotado, y lanza `ReglaIncumplida`; la operación entera se revierte;
  - en lote, `noDejarSinDuenos` y `respetarElTope` no cuentan por documento: en paralelo, cada uno
    vería todavía a los otros y el resultado dependería del orden. El tope anota la clienta y se
    cuenta al terminar. Así un lote que se llevaría a las últimas dueñas, o que pasaría un tope,
    falla entero, siempre igual;
  - `prepararLaOperacion` (`beforeOperation`, nuevo, antes de `reconocerPedidoDeRecuperarLaClave`)
    abre lo pendiente de cada operación, reconocido por referencia a la petición, y distingue el
    lote por sus argumentos (`where` sin `id`): Payload le pasa a `beforeOperation` la misma
    operación para la edición por id y en lote (`collections/operations/utilities/types.js:2-23`, `updateByID: 'update'`).
  - **Un lote sin transacción se rechaza** (`disableTransaction: true`, que solo pasa la API local):
    sin transacción no hay qué revertir. El rechazo no depende de lo guardado (corre antes de la
    regla de acceso).
  Los dos tests masivos de `asignaciones.test.ts` aíslan a `comprobarDuenosDespues` y a
  `comprobarAlTerminarLaOperacion`; con la cuenta puesta en `afterDelete` en vez de `afterOperation`,
  el borrado masivo se llevó a las dos dueñas (ver el informe de la tarea).
- **Los dos hooks nuevos no estaban en la interfaz del plan.** El plan preveía que, si un error por
  documento no revertía la operación, la tarea la hiciera fallar entera; `prepararLaOperacion` y
  `comprobarAlTerminarLaOperacion` son cómo. Las firmas del plan no cambian.
- **Límite conocido (aceptado por el plan):** dos peticiones separadas y simultáneas que quitan cada
  una a una de las dos últimas dueñas (o a uno de los dos últimos dueños de Axs) pueden dejar sin
  dueños: cada una ve todavía a la otra. No se cierra con bloqueos; se recupera con
  `permisos:adoptar` (tarea 9).
- **Límite conocido del lote:** un lote que le suma gente a una clienta que ya estaba por encima de
  su tope (porque Axs lo bajó después) falla entero, aunque el documento que la sumaba falle por otra
  razón. Falla del lado seguro.
- **Borrar un perfil no pasa por estas reglas** (se lleva sus filas de `usuarios_rels` por cascada),
  y no puede dejar sin dueños: los perfiles dueños están protegidos y no se borran
  (`protegerPerfilesDuenos.borrado`, lo fija `perfiles.test.ts`). Borrar una clienta tampoco: sus
  personas quedan sin ella, como antes (lo fija `asignaciones.test.ts`).
- **La exención del primer usuario en el tope no se alcanza:** el alta del primer usuario nace sin
  clientas (DP11), así que el tope no tiene nada que contar. Se deja porque el plan la pide para las
  reglas 3 y 10; la de la regla 3 sí la fija un test (`primer-registro.test.ts`).
- **DP15 queda fijado:** dos dueñas migradas de una misma clienta pueden borrarse entre sí
  (`migracion-de-perfiles.test.ts`). Si Fabricio decide otra cosa, cambia ese test.
- **Tests de tareas anteriores que cambian a propósito** (`campos-de-perfiles.test.ts`): "al crear,
  ... y ninguna petición los perfiles" pasa a "y quien asigna perfiles los perfiles" (con un perfil
  de Axs, para que la combinación sea válida), con un test nuevo de que quien no asigna perfiles no
  los da; "ninguna petición los cambia al editar" pasa a "ninguna petición cambia el tipo al editar".
  Lo que cada uno puede dar de alcance, clientas y perfiles está en `asignaciones.test.ts`.

## Tras la revisión de la tarea 7 (2026-12-14)

Decidido tras la revisión de la tarea 7, cada punto con su razón:

- **La validación de un valor guardado no depende de quien tiene la sesión.** Payload rellena en el
  dato todos los campos que la edición no trae (`fields/hooks/beforeValidate/promise.js:238-246`) y
  valida cada uno contra su `filterOptions` (`fields/validations.js:404-500`). Con el alcance de quien
  opera en `clientas`, pedir recuperar la clave con sesión para alguien de otra clienta respondía 400
  y deshacía el token, mientras que un correo que no existe daba 200: el pedido volvía a decir qué
  correos existen (lo que cerró la tarea 5), y una persona inactiva con sesión no podía recuperar la
  suya. Ahora `filterOptions` de `clientas` y de `perfiles` decide solo lo que ofrece el panel; la
  `validate` de los dos campos lo deja afuera (`filterOptions: undefined`) y solo comprueba, sin
  acceso, que los ids existan. *(Eso último no era cierto: sin `filterOptions`, la validación de
  Payload solo mira la forma del id; corregido en la entrada "Un id que no existe", más abajo.)* Lo que se acepta lo deciden los hooks: `repartirSoloLoQueCabe` (nadie
  da una clienta que no tiene) y `validarCombinacion` (un perfil de otro tipo). Lo fijan
  `personas.test.ts` (pedir recuperar la clave para alguien de otra clienta y para la propia cuenta
  inactiva) y `asignaciones.test.ts`.
- **Nadie con una lista de clientas deja a una persona sin ninguna** (decisión delegada, a revisar por
  Fabricio). R1 vale también al editar: si quien opera tiene alcance de lista, la persona queda con al
  menos una clienta, con el mensaje de R1 en `clientas`. Sacar a alguien de la clienta propia es
  borrarlo. Quien tiene alcance `todas` sí puede dejarla sin ninguna. Por qué: si no, una dueña podía
  crear a alguien, sacarle la clienta (queda inactiva, deja de contar para el tope y sale de su
  alcance) y crear a otra persona, sin pasar nunca el tope; las cuentas sueltas solo las vería Axs.
  Reemplaza la "Consecuencia" anotada en la entrada de la tarea 7.
- **Lo pendiente de una operación falla cerrado.** Si `comprobarAlTerminarLaOperacion` no encuentra
  lo pendiente de una operación que cambia (otra operación con la misma petición lo reemplazó y lo
  cerró), la rechaza con `ReglaIncumplida` y la operación entera se revierte, salvo el actor de
  sistema. Una operación nueva no se rechaza porque quede lo de una anterior que falló: la nueva lo
  reemplaza, y eso es seguro.
- **El tipo de una persona no cambia (DP7) tampoco con `overrideAccess`.** `validarCombinacion`
  rechaza con `PermisoDenegado` un `tipo` distinto del guardado, salvo el actor de sistema.
- **Un solo filtro de clientas por alcance.** `clientasDelAlcance` vive en `permisos/acceso.ts` y lo
  usan el campo `clientas` de las personas y el campo `clienta` de los archivos.
- **La marca del primer usuario se borra después de su último uso** (`respetarElTope`): una segunda
  alta con la misma petición pasa por las reglas 3 y 10 (lo fija `primer-registro-dos-altas.test.ts`).
- Las dos exenciones que ningún test nota (el primer usuario en el tope, inalcanzable; el actor de
  sistema en el reparto, redundante) quedan, con un comentario que lo dice.

## Un id que no existe, y lo pendiente de cada operación queda privado (2026-12-14)

Decidido tras la segunda revisión de la tarea 7:

- **Un id que no existe vuelve a rechazarse en el campo, con 400.** Con `filterOptions: undefined`,
  la validación de relaciones de Payload solo mira la forma del id (`fields/validations.js:569-621`):
  la consulta que buscaba los ids no corría. Un perfil que no existe pasaba los hooks
  (`perfilesGuardados` descarta lo que no encuentra) y una clienta que no existe también, para quien
  tiene `todas` (`clientaGuardada` da `undefined` y el tope la saltea). Los frenaba la clave foránea de
  `usuarios_rels`, y la respuesta era 500 (lo fijaron tres tests antes del arreglo: `expected 500 to be
  400`). No se guardaba nada: la transacción se deshacía. Ahora la `validate` de `perfiles` y de
  `clientas` usa `existenLosIds` (`Usuarios.ts`): `filterOptions: () => true` y `overrideAccess: true`.
  Payload busca los ids sin acceso y sin filtro (`fields/validations.js:404-470`), así que comprueba
  que existan sin mirar a quien opera: lo de la entrada anterior sigue valiendo (pedir recuperar la
  clave responde igual para alguien de otra clienta y para una persona inactiva con sesión).
- **Un id que no existe no le dice nada a quien no lo puede saber.** Quien tiene una lista de clientas
  y manda una ajena recibe antes el 403 de `repartirSoloLoQueCabe` ("Nadie da una clienta que no
  tiene."), exista o no: los hooks de la colección corren antes que la validación de los campos
  (`collections/operations/utilities/update.js:158-198`). Quien recibe el 400 por una clienta que no
  existe tiene alcance `todas`, y puede listar todas las clientas. Con los perfiles pasaba algo
  parecido: quien es de una clienta solo ve los de tipo clienta (DP5), y un perfil de Axs le respondía
  400 con su nombre (`validarCombinacion`) mientras que uno que no existe daba otro 400. Ahora
  `repartirSoloLoQueCabe`, a quien es de una clienta, le rechaza con el mismo 403 ("Ese perfil no está
  entre los que se pueden asignar.") un perfil que suma y que no ve, exista o no. Quien es de Axs ve los
  perfiles de los dos tipos, y para él un id que no existe da el 400 del campo. Lo fija
  `asignaciones.test.ts`.
- **Lo pendiente de cada operación no sale de `reglasDeDuenos.ts`.** `Operacion` y su `WeakMap` vuelven a
  ser privados; `respetarElTope` usa `anotarAltasDelLote(req, clientas)`, que solo anota las altas de un
  lote y dice si lo era. Ningún otro módulo puede marcar un lote ni borrar lo anotado.


## DP13: lo que fija la tarea 8, el registro de cambios (2026-12-14)

- **(Reemplazado tras la revisión de la tarea 8, ver "Tras la revisión de la tarea 8" más abajo.)** La
  primera versión escribía la entrada con la API local y una petición derivada (`peticionComoSistema`).
  Se quitó: ver más abajo por qué.
- **La entrada va en la misma transacción que el cambio.** Se escribe en los hooks de cada operación.
  Como en un lote el error de un documento no deshace la transacción, una entrada que no se pudo
  escribir marca la petición y `comprobarQueSeAnoto` (`afterOperation` de `perfiles`, `usuarios` y
  `clientas`) rechaza la operación entera. Lo fijan tests con la escritura de la entrada rota a propósito
  y con una falla real de la base (ver más abajo), y uno con el rechazo del tope en lote: las entradas
  de las personas ya procesadas desaparecen con la operación.
- **Borrar un perfil se lleva sus vínculos con las personas sin hooks de `usuarios`.** Quiénes lo
  tenían se lee en `beforeDelete` (después de las reglas que pueden rechazar el borrado) y se guarda en
  `antes.personas` (`id` y correo) de la entrada `perfilBorrado`, que se escribe en `afterDelete`. Se
  pasa de un hook al otro en un `WeakMap` por petición y por id, no en `req.context`: lo puede traer
  quien llama a la API local, y el registro diría lo que él quiera.
- **Qué se anota.** `perfilCreado`, `perfilEditado` y `perfilBorrado` guardan `nombre`, `tipo`,
  `permisos`, y además `clave` y `protegido` (decide quién es dueño: cambiarla cambia lo que pueden
  quienes tienen el perfil). Editar un perfil sin tocar nada de eso (la descripción) no deja entrada.
  `perfilesDePersona` guarda `{ perfiles: ids }` y `alcanceDePersona` `{ alcance, clientas: ids }`, antes
  y después. Al crear una persona: deja `perfilesDePersona` si nace con algún perfil y
  `alcanceDePersona` (antes: nada) si nace con alcance `todas` o con alguna clienta. Esto último el
  plan no lo dice (solo habla de los perfiles); se anota porque dar acceso al crear es dar acceso.
- **Quién.** El actor de sistema se anota `porSistema: true`, sin `autor` y con
  `correoDelAutor: ACTOR_DE_SISTEMA.email`: nunca como una persona. Sin ninguna persona (el alta del
  primer usuario) no hay autor y tampoco es del sistema. El correo del autor, el de la persona y el
  nombre del perfil se leen de la base (sin hooks, dentro de la transacción) al escribir, y el del
  perfil borrado sale de `antes`.
- **El registro no se edita ni se borra, sin exentos.** `beforeChange` (`operation === "update"`) y
  `beforeDelete` rechazan con `PermisoDenegado` también al actor de sistema y con `overrideAccess`. Es
  la segunda barrera de `update` y `delete`; la primera es `() => false`, y cada una tiene su test. Lo
  que no cierra: el borrado de una persona o de un perfil deja vacías las relaciones de sus entradas por
  la clave foránea (`ON DELETE set null`), a propósito; para eso están los textos copiados.
- **`registro.ver` y el aislamiento.** El permiso es de nivel plataforma y `permisosEfectivos` se lo
  quita a quien tiene una lista de clientas, así que quien lo lee ve a todas: la regla no filtra por
  clienta y la razón de `reglas-de-aislamiento.test.ts` sigue siendo cierta (un test lo fija con una
  persona de Axs con lista y el permiso: 403).
- **Lo que Payload escribe solo sobre una persona** (iniciar y cerrar sesión, renovar, restablecer la
  clave, verificar el correo, desbloquear, pedir recuperarla) va por `payload.db` o por el pedido de
  recuperar la clave, que solo toca el token: ninguno cambia perfiles, alcance ni clientas (los que
  escriben el documento entero, `auth/sessions.js:37-60`, `auth/operations/resetPassword.js:101`,
  `refresh.js:58` y `verifyEmail.js:36`, vuelven a escribir lo que leyeron). Un test comprueba que
  iniciar sesión y pedir la clave no dejan entrada.
- **Borrar una clienta también se anota (decidido tras el primer informe de la tarea 8).** Borrar una
  clienta se lleva por cascada sus filas de `usuarios_rels` sin pasar por los hooks de `usuarios`
  (`usuarios_rels_clientas_fk`, `ON DELETE cascade`): las personas pierden esa clienta, y quien solo
  tenía esa queda inactiva. Se comprobó antes de arreglarlo: el borrado respondía 200 y no quedaba
  ninguna entrada. Ahora `beforeDelete` de `clientas` lee quiénes la tienen (con su alcance y todas sus
  clientas, en un `WeakMap` por petición y por id) y `afterDelete` escribe una entrada
  `alcanceDePersona` por cada una (antes con la clienta, después sin ella), con el autor, como en el
  borrado de un perfil. `comprobarQueSeAnoto` está también en `afterOperation` de `clientas`: una entrada
  que no se pudo escribir deshace el borrado entero, en lote también. Si un lote borra dos clientas de la
  misma persona, cada entrada cuenta lo que hizo su borrado por separado (la segunda no ve el efecto de
  la primera: los documentos de un lote pasan en paralelo).
- **Solo el sistema crea una entrada.** `soloElSistemaEscribe` (`beforeChange` de `cambios-de-acceso`,
  solo en `create`) rechaza con `PermisoDenegado` toda creación cuyo `user` no sea el actor de sistema,
  reconocido por referencia. Con `overrideAccess: true` la regla de acceso no corre: sin este hook, la
  API local escribiría una entrada falsa que atribuya un cambio a otra persona. Las entradas del código
  no pasan por ese hook: se escriben con `db.create`, que no corre hooks de colección.
- **Otros caminos que cambian perfiles, alcance o clientas de una persona sin hooks de `usuarios`**
  (revisión de la tarea 8): fuera de las dos cascadas de arriba (perfil y clienta), no hay ninguna
  escritura directa a la base en `src` (ninguna llamada a `payload.db.*` ni SQL fuera de las
  migraciones). Quedan: `usuarios_rels` en las migraciones (la de datos los escribe al migrar y los
  borra en su `down()`, y una migración futura que quite una clave del catálogo borra las filas de
  `permisos` de los perfiles, DP3): una migración no pasa por hooks y no deja entrada, por naturaleza.
  `usuarios.clienta_id` (el modelo anterior, `ON DELETE set null`, baseline) cambia al borrar una
  clienta, pero ninguna regla lo lee ya (`rol` y `clienta` no deciden nada) y se va en la contracción.
- **Límites conocidos (no se arreglan):**
  - Payload escribe el documento entero de la persona, con sus `perfiles` y `clientas` tal como los
    leyó, al iniciar sesión, cerrar sesión, renovar, restablecer la clave y verificar el correo
    (`auth/sessions.js:37-60`, `refresh.js:58`, `resetPassword.js:101`, `verifyEmail.js:36`, todos con
    `payload.db.updateOne`, sin hooks). Si otro cambio de perfiles, alcance o clientas de esa persona
    cae en la ventana de milisegundos entre su lectura y su escritura, esa escritura lo puede pisar sin
    que quede entrada de la reversión. Es una carrera de Payload, no un camino.
  - Con `disableTransaction: true` en un cambio de una sola persona (solo la API local), la entrada se
    escribe igual, pero si falla no hay nada que deshaga el cambio ya hecho. Un lote sin transacción ya
    lo rechaza `prepararLaOperacion` para quien no es el actor de sistema.
  - El caso contrario (una entrada que queda de un borrado que falló) no existe desde el cierre de la
    tarea 8: ninguna entrada de borrado se escribe antes de borrar. Lo de antes se lee y se guarda en
    `beforeDelete`; la de perfiles y clientas se escribe en `afterDelete` y la de personas al terminar la
    operación. Con `disableTransaction: true` en un borrado por id (solo la API local), si el borrado
    falla no se escribe nada; el único riesgo es el de arriba: el borrado hecho y la entrada que falla.

## Tras la revisión de la tarea 8 (2026-12-14)

- **Lo que se anota sale de la base, nunca del `doc` del hook.** El `doc` de `afterChange` y de
  `afterDelete` lo da forma el `select` de quien llama (`?select[perfiles]=false` en POST, PATCH y
  DELETE: `collections/endpoints/create.js:9`, `updateByID.js:8`, `deleteByID.js:8`). Se comprobó con
  seis pedidos HTTP antes de arreglarlo: crear una persona con `select` sin sus perfiles, alcance ni
  clientas no dejaba entrada; cambiar perfiles o clientas con ese `select` no dejaba entrada, o dejaba
  `perfiles: []`; crear o editar un perfil sin `permisos` anotaba `permisos: []`; borrar un perfil sin
  `nombre` ni `tipo` anotaba un nombre y un tipo vacíos. Ahora el después se lee con
  `req.payload.db.findOne` en `afterChange`, y el antes también de la base: en `beforeChange` (personas y
  perfiles) y en `beforeDelete` (perfil con sus titulares, clienta con los suyos), guardado en un `WeakMap`
  por petición. Hay un test por cada pedido. `previousDoc` y `originalDoc` no los da forma el `select` y
  se usan solo para el id.
- **La entrada se escribe con `req.payload.db.create`, no con la API local anidada.** `createOperation`
  hace `killTransaction(args.req)` ante cualquier error (`create.js:435`): con una petición derivada que
  comparte `transactionID`, una falla real de la base deshacía la transacción de quien llama y le borraba
  el id. En un lote los demás documentos seguían sin transacción y sus entradas se confirmaban solas:
  una entrada sobrevivía a un cambio deshecho. Se reprodujo con un test de dos documentos donde la base
  rechaza la entrada de uno (una clave foránea inexistente, dentro de la llamada) y la del otro llega
  después. `db.create` es lo mismo que llama `createOperation` al guardar (`create.js:291`), sin
  `killTransaction`: un error de la base deja la transacción abortada y nada se confirma. La fila
  guardada es idéntica (misma forma en cada columna: se comparó con la que escribe la API local, con
  `createdAt` y `updatedAt` puestos a mano); `db.create` no corre hooks de colección, así que
  `soloElSistemaEscribe` solo guarda a la API local. Con eso `peticionComoSistema` ya no hace falta y se
  quitó: exportada, era una manera general de actuar como el sistema.
- **Decisión delegada, a revisar por Fabricio: borrar una persona se anota.** La especificación nombra
  tres casos y este no es uno; se decide porque una persona que desaparece del sistema es el mayor
  cambio de acceso que hay y el registro existe para decir quién lo hizo. Sin valores nuevos de `accion`
  ni migración: al borrar a una persona se escribe una entrada `perfilesDePersona` (si tenía perfiles) y
  una `alcanceDePersona` (si tenía alcance `todas` o alguna clienta) con lo que tenía en `antes` y `null`
  en `despues`, el correo de la persona como texto y el autor. Quien no tenía nada no deja entrada. Se
  leen de la base en `beforeDelete` (último de la lista, después de lo que puede rechazar el borrado) y se
  dejan pendientes en la petición; las escribe `comprobarQueSeAnoto` (`afterOperation`), dentro de la
  misma transacción y solo en una operación que cambia algo (`create`, `update`, `updateByID`, `delete`,
  `deleteByID`). En un borrado por id, después de borrar a la persona; en un lote, después de que
  terminaron todos los documentos (`await Promise.all`, `delete.js:244`; `afterOperation`, `:265`). En
  lote también hay una entrada por persona. Esperar es por quien borra: los documentos de un lote corren
  en paralelo, y si quien lo pide es una de las personas que se borran, la entrada de otro documento
  podía llegar a la base después de que su autora ya no existe y la clave foránea de `autor` rechazaba el
  lote entero (se reprodujo: 500 y nada borrado). Si quien opera ya no existe cuando se escribe, la
  entrada deja `autor` vacío y conserva su correo, leído de la base al empezar la operación; si nunca
  existió, la clave foránea rechaza la entrada y la operación no se hace. `persona` va vacío desde el
  principio (ya no existe), con su correo como texto: es lo que la clave foránea dejaría de todos modos.
- **La regla 4 y el `select` (`reglasDeDuenos.ts`, con permiso para este punto solo).** Se corrió lo que
  pedía la revisión: `PATCH` a un dueño con `?select[perfiles]=false`. `comprobarDuenosDespues.cambio`
  lee el `doc` y cuenta una pérdida que no existe, pero no hay rechazo falso: el recuento del final lee
  la base y encuentra al dueño. Se dejó como estaba; el test (`ultimo-dueno.test.ts`) fija que el pedido
  se acepta. En cambio `comprobarDuenosDespues.borrado` leía el `doc` del borrado y **fallaba abierto**:
  con ese `select` un borrado en lote del último dueño no contaba como pérdida, el recuento del final no
  se disparaba y el dueño se borraba (200 en lugar de 400; se comprobó antes de arreglarlo). Ahora la
  persona de un borrado se lee de la base en `beforeDelete` (en `noDejarSinDuenos.borrado`, que antes
  cortaba en un lote antes de leerla) y se pasa al hook de después. Quitarle el perfil al último dueño en
  lote con el mismo `select` se rechaza igual, y no deja entrada.
- **Orden.** El hook del registro va primero entre los `afterChange` y `afterDelete` de personas,
  perfiles y clientas: ningún hook anterior puede fallar entre el cambio y su entrada. En
  `afterOperation`, `comprobarQueSeAnoto` va antes del recuento de dueños y tope, así limpia su marca
  aunque esa comprobación rechace. El `beforeOperation` de personas suma `abrirElRegistro` antes del
  reconocedor de recuperar la clave, que sigue último (lo fija su test). Tests: `el orden de los hooks`.
- **La marca de entradas perdidas se limpia al empezar cada alta, edición y borrado** (`abrirElRegistro`,
  en las tres colecciones): si una operación falla antes de `afterOperation`, no queda marcada la
  siguiente operación de la misma petición.
- **Una edición o un borrado en lote sin transacción** (`disableTransaction: true`) se rechaza también en
  perfiles y clientas, como en las personas, salvo para el actor de sistema.
- **El correo del autor se lee de la base**, como el de la persona: quien llama a la API local no puede
  pasar cualquier correo en `user`.
- **"Nada" se anota siempre como `null`**: el antes de un alta (`perfilCreado`, el alta de una persona) y
  el después de un borrado. Una persona que sigue existiendo sin perfiles se anota como `{ perfiles: [] }`:
  eso no es "nada", es una lista vacía.
- **Cobertura:** el primer registro por `/api/usuarios/first-register` deja sus entradas (sin autor y sin
  ser del sistema; `primer-registro.test.ts`), y un cambio que se escribe y se rechaza al final (el
  recuento del último dueño) no deja su entrada (`ultimo-dueno.test.ts`).
- **Una advertencia de `pg` en un test:** con una falla real de la base, `pg`
  avisa una vez por proceso que encola consultas de los documentos de un lote en la misma conexión. Es de
  cómo Payload corre los lotes; el test lo silencia solo para esa falla.
- **Cobertura agregada al cierre de la tarea 8:** un borrado que se rechaza al terminar la operación (el
  recuento de dueños) no deja ninguna entrada, ni las de las personas que no se borraron
  (`registro-de-cambios.test.ts`); y borrar en lote a la última dueña de una clienta con
  `?select[perfiles]=false` se rechaza y la persona sigue existiendo, igual que con el último dueño de Axs
  (`ultimo-dueno.test.ts`).
- **Las lecturas no escriben ni pagan nada del registro (segunda revisión del cierre de la tarea 8).** La
  primera versión escribía lo pendiente en cualquier `afterOperation`. Pero Payload corre `afterOperation`
  también con `find`, `findByID` y `count` (`find.js:276`, `findByID.js:288`, `count.js:71`), y en medio
  de un lote la misma petición lee: `borrarSoloAQuienCabe` hace `findByID` de `usuarios` y el resolvedor de
  la persona hace `find` de `perfiles` (`persona.ts`), todos con la `req` de quien llama. La lectura de un
  documento escribía las entradas que ya tenía pendientes otro, a mitad del lote, y reabría la carrera
  con el autor (se reprodujo con un test que lee justo antes de borrar: las dos entradas se escribían en
  la lectura). Además, un error de esa escritura quedaba en el `errors` de un documento y se perdían las
  demás. Ahora `comprobarQueSeAnoto` escribe lo pendiente y comprueba la marca de entradas perdidas solo
  con `OPERACIONES_QUE_CAMBIAN`, la misma lista (exportada de `reglasDeDuenos.ts`) que usa el recuento de
  dueños, con los nombres que recibe `afterOperation` citados con su `path:line`. Otra operación
  cualquiera vuelve sin tocar nada. No hay en `src` ningún hook que llame a `payload.update`,
  `payload.delete` ni `payload.create` sobre las tres colecciones con la `req` de la operación; Payload
  solo anida el `update` de pedir recuperar la clave, con una petición derivada propia (otro objeto, con
  su propio estado pendiente y marca) y el `create` del primer registro, que no está dentro de ninguna
  operación de esas colecciones. Si alguna vez se suma uno, vaciaría lo pendiente a mitad de la operación
  de afuera como lo hacía la lectura. Lo que dejó pendiente una operación que falló antes de llegar a
  `afterOperation` lo descarta `abrirElRegistro` al empezar la siguiente que cambia algo, no lo escribe
  (test: un borrado que falla y un cambio posterior con la misma petición).

## DP12 (contraer) y DP18: lo que fija la tarea 9 (2026-12-14)

Decisiones del plan que usa la tarea 9, anotadas al ejecutarla, cada una con su razón:

- **DP12, la contracción** (`20261214_053036_quitar_rol_y_clienta`). El `up()` es el del CLI: suelta
  la clave foránea, el índice, `rol`, `clienta_id` y el tipo `enum_usuarios_rol`. El `down()` vuelve a
  crear las columnas (lo del CLI) y las rellena desde el modelo nuevo, escrito a mano: `super_admin`
  solo para el dueño de Axs tal como lo reconoce el motor (tipo `axs`, alcance `todas` y un perfil de
  tipo `axs` con la clave `duenoAxs`); `clienta_id` con la primera clienta asignada (menor `order`) para
  quien tiene al menos un perfil de su tipo; nadie más recibe una clienta. Por qué lo último: una
  persona sin perfiles no puede nada hoy, y con una clienta en el modelo viejo pasaría a editarla toda.
  Lo que el modelo viejo no puede expresar (varias clientas, un perfil con menos que la Dueña, alguien
  de Axs sin el perfil dueño) está en la cabecera de la migración, forma por forma, con lo que hace el
  `down()` con cada una. Como toda migración, no deja entradas en el registro de cambios. Lo fijan
  `revertir la contracción rearma rol y clienta desde el modelo nuevo` y `revertir la contracción no le
  da una clienta a quien no tiene perfiles, y a quien tiene varias le deja la primera`
  (`migracion-de-perfiles.test.ts`), y se probó con el CLI aplicando, revirtiendo y volviendo a
  aplicar sobre una base `axs_verif_*`.
- **Qué puede cada persona migrada (lo que pidió la revisión de la tarea 2).** Un test nuevo pregunta al
  motor (`puede`, `permisosEfectivos`, `filtroDeClientas`), persona por persona sobre las filas cargadas
  con el esquema anterior, qué puede y sobre qué clientas, y lo compara con su rol: quien administraba,
  las 24 claves sobre todas; quien editaba una clienta, las 17 de nivel clienta y solo sobre la suya,
  ninguna de plataforma; quien no tenía clienta, nada.
- **DP18, `adoptarPermisos`.** Todo con la API local, `overrideAccess: true`, `user: ACTOR_DE_SISTEMA`
  y sin petición compartida, una operación después de la otra. Lo que no estaba escrito en el plan:
  - **La persona se busca primero.** Un correo que no existe falla sin crear nada, aunque falten los
    perfiles (el plan ordenaba buscarla en el paso 3). El correo se busca en minúsculas y sin espacios,
    como lo guarda Payload.
  - **Los perfiles dueños se buscan por clave y tipo juntos.** Si otro perfil ocupa la clave (con otro
    tipo: para el motor no es dueño y no da nada como tal) pierde la clave; si otro ocupa el nombre,
    pasa a llamarse "<nombre> (anterior <id>)". Nada más de ese perfil cambia, y los dos cambios se
    avisan en el registro de Payload y quedan en el registro de cambios. Por qué: `perfiles` tiene
    índice único en `nombre` y en `clave`, y el alta fallaría contra cualquiera de los dos.
  - **"Sin proteger"** es `protegido` en falso o sin valor.
  - **El tipo cambia.** Una base de `push` les da a todas sus personas el valor por defecto
    (`tipo: clienta`), así que el comando tiene que pasar a la persona a `axs`; solo el actor de sistema
    puede (DP7, `validarCombinacion`). Le deja los perfiles de tipo `axs` que tenía, en su orden, y el
    dueño de Axs al final; sus clientas no se tocan. Si ya está así, no la edita: correrlo dos veces
    deja todo igual, también `updatedAt` y el registro.
  - **No hay una transacción que abarque todo.** Si falla a mitad de camino, lo hecho queda y volver a
    correrlo completa lo que falta.
  - **Las reglas 4 y 10 no lo frenan** (el actor de sistema está exento): si la persona era la única
    Dueña de una clienta, esa clienta queda sin Dueña. Es la herramienta para recuperar el acceso.
  - **Lo que deja el registro de cambios** después de una corrida sobre una base sin perfiles: una
    entrada `perfilCreado` por cada perfil creado y, para la persona, `perfilesDePersona` (antes sus
    perfiles, después con el dueño) y `alcanceDePersona` (antes `asignadas` con sus clientas, después
    `todas` con las mismas). Todas con `porSistema: true`, `autor` vacío y `correoDelAutor`
    `sistema@axs.invalid`. El cambio de tipo no tiene acción propia (DP13) y no se anota. Lo fija
    `deja sus cambios en el registro, como cambios del sistema`.
- **Cómo `payload run` le pasa los argumentos al script** (Payload 3.93.0): arma `process.argv` con
  `args._` de minimist (`payload/dist/bin/index.js:41` y `:85-89`). minimist toma `--dueno <correo>`
  como una opción suya y lo saca de `args._`, así que no llega; lo que va después de un `--` queda en
  `args._`. pnpm 10.33.0 deja pasar el `--` hasta el script (comprobado: la línea que ejecuta es
  `payload run src/scripts/adoptar.ts -- --dueno <correo>`). La forma es entonces
  `pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`; sin el `--`, el script responde
  "Falta --dueno <correo>." y sale con 1 sin tocar nada. Los tests del comando lo corren con esa misma
  línea. `payload run` carga los `.env` de `apps/cms` (`loadEnv.js`, con @next/env), y lo que va en la
  línea de comando gana.
- **Qué hace `push` en una base que todavía tiene las columnas viejas** (probado sobre
  `axs_verif_push`: el esquema de `axs_cms` copiado con `pg_dump --schema-only`, sin escribir en el
  origen, más una clienta, una persona `super_admin` y la fila `dev` de `payload_migrations`, que es
  lo que tiene la base real). Corriendo el comando fuera de producción, Payload hace `push` al
  conectarse, antes de que corra el comando (`@payloadcms/db-postgres/dist/connect.js:110`):
  - Con una terminal, drizzle-kit pregunta, una por una (en esa base, que es de antes de los videos):
    "Is enum_usuarios_tipo enum created or renamed from another enum?", lo mismo para
    `enum_usuarios_alcance`, `enum_perfiles_permisos`, `enum_perfiles_tipo` y
    `enum_cambios_de_acceso_accion`; después "Is tipo column in usuarios table created or renamed from
    another column?", lo mismo para `alcance` y `reset_password_requested_at`. Cada una ofrece
    `create` primero (marcada) y `rename` desde `enum_usuarios_rol`, `rol` o `clienta_id`. Se contesta
    **Enter** en todas (create), **nunca rename**. Después Payload: "Warnings detected during schema
    push: You're about to delete rol column in usuarios table with 1 items / You're about to delete
    clienta_id column in usuarios table with 1 items ... Accept warnings and push schema to database?
    (y/N)", y se contesta **y**. Con eso aplicó el esquema y el comando imprimió "Perfiles creados:
    Dueño de Axs, Dueña, Editora.", "Dueño: <correo>." y "Personas sin perfiles: ninguna.". La persona
    quedó `axs`, `todas`, con el perfil dueño; el registro, con las cinco entradas de arriba.
  - Contestar **N** deja la base como estaba (las respuestas de antes no se aplican) y el proceso
    termina con 0 sin correr el comando ni imprimir sus tres líneas
    (`@payloadcms/drizzle/dist/utilities/pushDevSchema.js:45-59`). Se vuelve a correr.
  - **Sin una terminal** (la entrada cerrada) se queda esperando para siempre en la primera pregunta y
    no cambia nada (se cortó a los dos minutos). Lo mismo le pasaría a `pnpm dev` sin terminal: el
    `push` es el mismo.
  - Una segunda corrida no pregunta nada ("Perfiles creados: ninguno.").
  - Qué se pregunta depende de lo vieja que sea la base: la copia de la tarea 10, con los datos, debería
    ver lo mismo, y es la que lo confirma.
- **Los pasos para el entorno local** *(reemplazados el mismo día: ver la entrada siguiente, "La base
  local se contrae antes de que arranque push")* (borrador para el cierre; la tarea 10 los repite de punta a
  punta): (1) actualizar el código; (2) desde la raíz del repo, en una terminal, sin nadie usando el
  panel:
  `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:adoptar -- --dueno <su correo>`
  (el secreto sale del `.env` de `apps/cms`; si no está, Payload falla antes de conectarse:
  `payload/dist/index.js:319`, la conexión es en `:380`);
  (3) Enter en cada pregunta "created or renamed" e `y` en "Accept warnings"; (4) la salida tiene que
  decir "Dueño: <su correo>."; (5) volver a correrlo: no pregunta nada y dice "Perfiles creados:
  ninguno.". **Sin verificar:** el contenedor `axs-local-cms-1` corre con `NODE_ENV=production`
  (`apps/cms/Dockerfile`), sin `push` y sin migraciones, contra `axs_cms`. Con la imagen vieja, después
  del paso 2 pide columnas que ya no existen; con una imagen nueva antes del paso 2, también. Por eso
  se reconstruye después del paso 2 (`docker compose -f compose.local.yaml up -d --build cms`). No se
  probó: en esta tarea no se tocan los contenedores.
- **Las listas pendientes** del candado de aislamiento (`PENDIENTES` en
  `reglas-de-aislamiento.test.ts`) y de los tests por permiso (`permisos-por-clave.test.ts`, cuyo
  primer test exige un par por cada clave) ya están vacías: esta tarea no suma colecciones ni permisos.
- **Tests de tareas anteriores que cambian:** en `migracion-de-perfiles.test.ts`, `revertir solo la
  migración de datos...` revierte antes la contracción y la vuelve a aplicar al final (la migración de
  datos lee `rol` y `clienta_id`), sin cambiar lo que comprueba; y `quien era super_admin queda de
  Axs...` pasa a llamarse `quien administraba queda de Axs...`, para que el nombre de un rol no quede
  fuera de las fábricas. El `expect(actual.rol)` de `aislamiento.test.ts` ya no existía: la tarea 5 lo
  había cambiado por `accesoDe`.

## La base local se contrae antes de que arranque push (2026-12-14)

Decidido tras el informe de la tarea 9 (lo pidió el coordinador): los pasos para la base del
desarrollador no dependen de contestar bien ocho preguntas de `push`. Una flecha de más en cualquiera
de ellas renombra una columna vieja en una nueva.

- **Lo probado.** Sobre la misma copia (`axs_verif_push`, el esquema de `axs_cms` con `pg_dump
  --schema-only` más una clienta, una persona `super_admin` y la fila `dev` de `push`), se quitaron
  antes, en SQL y en una transacción, la clave foránea `usuarios_clienta_id_clientas_id_fk`, el índice
  `usuarios_clienta_idx`, las columnas `rol` y `clienta_id` y el tipo `enum_usuarios_rol`. Después
  `permisos:adoptar`, con la entrada cerrada (sin terminal, donde cualquier pregunta lo deja esperando
  para siempre), mostró solo esto y salió con 0:
  ```
  [⣷] Pulling schema from database...
  [✓] Pulling schema from database...
  WARN: No email adapter provided. Email will be written to console. ...
  Perfiles creados: Dueño de Axs, Dueña, Editora.
  Dueño: dueno@verif.test.
  Personas sin perfiles: ninguna.
  ```
  `push` armó las 28 tablas sin preguntar nada: sin columnas ni tipos viejos no hay nada que
  emparejar con los nuevos. Las preguntas del informe anterior salían de eso.
- **Ctrl+C en la primera pregunta** (si alguien corre el código nuevo sin haber quitado antes) termina
  con 1 y deja la base como estaba: probado con la misma copia.
- **El comando nuevo, `permisos:quitar-modelo-anterior`** (`src/scripts/quitarModeloAnterior.ts`, la
  función, y `src/scripts/quitar.ts`, el punto de entrada con `payload run`, que carga el `.env` pero
  no arranca Payload). Habla con la base directo con `pg`, con la `DATABASE_URI` de la aplicación. Se
  niega, diciendo por qué y sin cambiar nada, si la base no tiene `payload_migrations`, si tiene alguna
  migración aplicada (ahí lo hace la migración de la contracción) o si no tiene la fila `dev` de
  `push`. En una transacción, con `usuarios` bloqueada: lista a cada persona con su rol y su clienta,
  dice quiénes quedan sin perfil hasta que se les asigne uno y quita lo que encuentre, en el orden del
  `up()` de la migración. Sin `-- --confirmar` hace lo mismo y deshace la transacción: solo muestra.
  Correrlo dos veces no encuentra nada la segunda. Si algo falla a mitad de camino no queda nada a
  medias (lo fija un test que hace fallar el último paso). No deja entradas en el registro de cambios,
  como una migración. Sus tests arman cada uno su base con el esquema anterior (nunca `axs_cms`).
  **Excepción a la regla de oro:** es el único archivo de `src` fuera de las migraciones que nombra la
  columna `rol` (para quitarla); no escribe ningún nombre de rol: lee el que está guardado. Usa `pg`,
  que es dependencia de desarrollo de `apps/cms` (y de `@payloadcms/db-postgres`): no se suma ninguna.
- **Los pasos** *(reemplazados tras la revisión de la tarea 9: los vigentes están solo en la cabecera
  de `src/scripts/quitar.ts`, ver la entrada siguiente)* (los mismos que la cabecera de
  `src/scripts/quitar.ts`, que es donde se leen; el cierre los copia). Desde la raíz del repo, con el código de esta rama, cada línea tal cual:
  1. Copia de seguridad:
     `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-perfiles.dump`
     No muestra nada. `ls -l ~/axs_cms-antes-de-perfiles.dump` tiene que mostrar el archivo con un tamaño
     mayor que 0.
  2. Ver lo que se va a quitar, sin cambiar nada:
     `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior`
     Muestra "Base: axs_cms en localhost:5432.", cada persona ("- <correo>: rol super_admin, sin
     clienta."), "Quedan sin perfil hasta que se les asigne uno: ...", "Se quitaría: ..." y "No se
     cambió nada. Para quitarlo, volver a correrlo con -- --confirmar.". Si dice "Esta base la manejan
     las migraciones" o "no tiene la tabla payload_migrations", parar.
  3. Quitarlo:
     `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior -- --confirmar`
     Termina con "Hecho, en una sola transacción: se quitó ...".
  4. Darse el perfil dueño de Axs:
     `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`
     Muestra "Pulling schema from database..." y después "Perfiles creados: Dueño de Axs, Dueña,
     Editora.", "Dueño: <correo>." y "Personas sin perfiles: ...". No pregunta nada. Si pregunta algo,
     Ctrl+C (no cambia nada) y volver al paso 2.
  5. Reconstruir los contenedores:
     `docker compose -f compose.local.yaml up -d --build cms`
     `docker compose -f compose.local.yaml up -d --build sabrina`
  Si algo sale mal, volver a la copia:
     `docker exec cms-postgres-1 dropdb -U axs --force axs_cms`
     `docker exec cms-postgres-1 createdb -U axs axs_cms`
     `docker exec -i cms-postgres-1 pg_restore -U axs -d axs_cms --no-owner < ~/axs_cms-antes-de-perfiles.dump`
  Los pasos 1 a 4 y la vuelta a la copia se probaron sobre `axs_verif_push` (con su nombre en lugar de
  `axs_cms`; la copia restaurada volvió a tener `rol`, la persona y la fila `dev`). El paso 5 no se
  probó: en esta tarea no se tocan los contenedores. El secreto del paso 4 sale del `.env` de
  `apps/cms`.
- **Si la persona adoptada era la única Dueña de una clienta**, el comando no se niega (es la manera
  de volver a entrar) y lo dice en su salida, una línea por clienta: "La clienta <nombre> queda sin
  ninguna persona con el perfil «Dueña»: <correo> era la única. Hay que asignárselo a otra persona de
  esa clienta." Lo fijan dos tests, uno con la función y otro con el comando.
- **Revertir la contracción avisa a quién revisar.** El `down()` escribe en el registro de Payload
  (`payload.logger.warn`) a cada persona que queda como editora de una clienta sin tener el perfil
  Dueña (puede quedar con más de lo que le daban sus perfiles), con su clienta. Un `RAISE NOTICE` de
  Postgres no se vería: `pg` lo emite como evento (`pg/lib/client.js:507`) y ni Payload ni su adaptador
  lo escuchan. El aviso se vio con `payload migrate:down` sobre una base `axs_verif_*`: "WARN: Al
  revertir la contracción, estas personas quedan como editoras de toda su clienta sin tener el perfil
  de dueña, y pueden quedar con más de lo que les daban sus perfiles. Revisalas: editora@revertir.test
  (Clienta revisada).". El `up()` no cambió.

## Tras la revisión de la tarea 9 (2026-12-14)

- **`permisos:adoptar` ya no puede dañar una base que manejan las migraciones.** Lo encontró la
  revisión y se reprodujo antes de arreglarlo, sobre una base `axs_verif_*` migrada: con la línea
  genérica de la cabecera (sin `NODE_ENV`), Payload hizo `push` al arrancar, el comando adoptó y dejó la
  fila `dev` con `batch` -1, y el `payload migrate` siguiente se detuvo en "It looks like you've run
  Payload in dev mode, meaning you've dynamically pushed changes to your database. If you'd like to run
  migrations, data loss will occur. Would you like to proceed? (y/N)". Ahora, antes de arrancar Payload,
  el comando lee `payload_migrations` con `pg`, con el mismo lector que `permisos:quitar-modelo-anterior`
  (`src/scripts/manejoDeLaBase.ts`, `leerManejoDeLaBase`; `pushActivo` repite la condición de
  `payload.config.ts:45`), y decide:
  - **sin la tabla**: no arranca nunca, con ningún `NODE_ENV`. Las dos maneras de armar una base de
    este CMS la crean (`push` y las migraciones), así que no es una base ya armada, y la persona del
    correo no puede estar ahí. Con `push` encendido, Payload la armaría de cero y le dejaría la marca de
    `push`; con `push` apagado, no tendría ni las tablas;
  - **con migraciones aplicadas** (también si además tiene la fila de `push`): arranca solo con `push`
    apagado (`NODE_ENV=production`; también `test`, que lo apaga igual). Si no, dice por qué y la línea
    exacta, `NODE_ENV=production pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`, "con la
    misma DATABASE_URI y el mismo PAYLOAD_SECRET";
  - **con la tabla vacía** (no se sabe quién la maneja): igual que con migraciones;
  - **una base de `push`**: como siempre.
  En todos los rechazos sale con 1 sin haber arrancado Payload ni cambiado nada. Lo fijan cinco tests
  con bases propias clonadas de la plantilla migrada: migraciones con `NODE_ENV=development` (rechazo,
  sin fila `dev`, sin "Pulling schema"); la misma con `NODE_ENV=production` (adopta, sin fila `dev`);
  una de `push` (adopta, la fila `dev` sigue siendo una); la tabla vacía; y sin la tabla, con los dos
  `NODE_ENV`. La cabecera de `adoptar.ts` da ahora dos líneas: la de una base de migraciones, con
  `NODE_ENV=production`, y la local, que remite a la página de `quitar.ts`.
- **La página que sigue el desarrollador** está solo en la cabecera de `src/scripts/quitar.ts` (el
  cierre la copia). Cambios:
  - **un paso 0**: detener `pnpm dev` (Ctrl+C en su terminal) y los dos contenedores
    (`docker compose -f compose.local.yaml stop cms sabrina`), comprobar con
    `lsof -nP -iTCP:3001 -iTCP:3002 -sTCP:LISTEN` que no queda nada escuchando, y recién entonces traer el
    código. Si aparecen las preguntas de `push` igual, Ctrl+C y volver al paso 0;
  - **cada paso lista todas las líneas que se ven**, también las de pnpm (`>`), el aviso de Ctrl+C que
    imprime `adoptar.ts` y el `WARN: No email adapter provided`, y que un "Perfiles creados" distinto
    también está bien. Las salidas se copiaron de una corrida sobre una copia (`axs_verif_push`);
  - **el código de salida de Ctrl+C**, corregido y probado: 1 en las preguntas "created or renamed"
    de drizzle-kit, 0 en "Accept warnings" de Payload (`onCancel`, `pushDevSchema.js:51-53`). En las dos,
    la base queda como estaba;
  - **el paso 4 lleva `NODE_ENV=development`**: si el `.env` tuviera `NODE_ENV=production`, Payload no
    haría `push` y el comando fallaría por las tablas que faltan; lo que va en la línea gana;
  - **la vuelta atrás termina**: primero detener los contenedores (si se llegó al paso 5 corren el código
    nuevo), restaurar, y después una de dos, volver al paso 2, o volver a la rama de antes
    (`git switch develop`, por ejemplo) y reconstruir los contenedores;
  - el comentario que citaba los nombres de los perfiles iniciales dice ahora "<los tres perfiles
    iniciales, separados por comas>".
- **`permisos:adoptar` imprime a la persona antes y después** ("Antes: <correo>, tipo clienta, alcance
  asignadas, perfiles: ninguno, clientas: ninguna." y "Después: ..."), con `describirAcceso`
  (exportada de `adoptarPermisos.ts`; la interfaz del plan no cambia). Un correo mal escrito que da con
  otra persona se ve en el acto; no se pide confirmación, porque el comando tiene que poder correr sin
  terminal. Lo fija el test del comando.
- **Revertir la contracción avisa en dos listas**, cada una con su título, en un solo aviso del
  registro de Payload: quien puede quedar con más (queda con una clienta sin tener el perfil Dueña) y
  quien puede quedar con menos (con algún perfil de su tipo, tenía alcance `todas` sin ser dueño de Axs
  o más de una clienta, y queda con una sola o con ninguna). Una persona puede estar en las dos. Lo fija
  el test de las formas que el modelo viejo no expresa, con el texto completo.
- **Un solo lector de listas de ids:** `idsDeRelaciones` (en `permisos/persona.ts`, junto a
  `idDeRelacion`, ordenados de menor a mayor) reemplaza las tres copias de `reglasDePersonas.ts`,
  `registroDeCambios.ts` y `adoptarPermisos.ts`. La de `adoptarPermisos.ts` no ordenaba: el comando ahora
  compara los perfiles como conjuntos y deja los de Axs de menor a mayor, con el dueño al final.
- **Tests:** el de qué puede cada persona migrada se llama ahora por lo que comprueba (la editora de
  antes recibe las 17 claves de la Dueña, más de lo que tenía en los papeles); y el espía del aviso en
  `revertir la contracción rearma...` se restaura en un `finally`.

## Tras la revisión final de la rama (2026-12-14)

- **Regla 3 al ampliar el alcance o sumar clientas.** Hasta acá `repartirSoloLoQueCabe` llamaba a
  `puedeRepartir` solo cuando cambiaban los perfiles: con `personas.editar` y alcance `todas`, quien no
  es dueño le subía el alcance a `todas` a alguien con un perfil de plataforma reservado (que con
  `asignadas` no vale) o le sumaba una clienta a una Dueña, y así repartía reservados sin ser dueño.
  Ahora, cuando una edición pasa el alcance de `asignadas` a `todas` o le suma clientas a la persona,
  cada perfil que conserva pasa por `puedeRepartir` con sus clientas de antes y de después juntas, y el
  rechazo es el mismo que al dar un perfil con reservados ("Solo un dueño puede dar o quitar un perfil
  con permisos reservados: «<nombre>»."). Por qué: el permiso reservado se reparte igual por esa vía, y
  la regla 3 dice que solo lo reparte un dueño. Las comprobaciones que ya estaban (alcance y clientas
  fuera de los propios) se miran antes y conservan su mensaje.
- **Elegir la clienta exige verlas.** `fotos.subir`, `fotos.editar`, `videos.subir`, `videos.editar`,
  `personas.crear` y `personas.editar` requieren ahora también `clientas.ver`. Por qué: quien sube una
  foto o crea a una persona elige la clienta en un selector que el panel llena con `/api/clientas`;
  sin `clientas.ver` ese selector quedaba vacío y la acción no se podía hacer desde el panel. Sin
  migración: los perfiles guardados antes no cambian en la base, y el motor cierra lo requerido al
  evaluar (`conLoRequerido`), así que valen desde el arranque; al guardar un perfil, lo que falta se
  suma solo, como con los demás requisitos. Quien tiene esas claves ve solo sus clientas (la regla de
  `clientas.ver` filtra por el alcance). Las tablas del catálogo de `tareas.md` y la frase de
  `requiere` de `diseño.md` se corrigieron.
- **Sin bloqueo de documentos.** `payload-locked-documents` usa el acceso por defecto de Payload (con
  sesión, todo) y queda fuera de la puerta: cualquiera con sesión, de cualquier clienta, listaba los
  bloqueos de todas, creaba bloqueos sobre documentos ajenos y borraba los de otros. Se decidió apagar el
  bloqueo (`lockDocuments: false`) en las seis colecciones y en el global `sitio-sabrina`. Comprobado en
  Payload 3.93.0: sin ninguna colección ni global que bloquear, `getLockedDocumentsCollection` devuelve
  `null` (`locked-documents/config.js:6-9`) y `config/sanitize.js:322-325` no registra la colección; los
  usos de Payload y del panel miran antes si existe (`utilities/checkDocumentLockStatus.js:6`,
  `collections/operations/find.js:36`, `@payloadcms/ui/dist/utilities/handleFormStateLocking.js:12`,
  `@payloadcms/next/dist/views/Document/getIsLocked.js:13`). Como la colección desaparece, no hizo falta
  ponerle un acceso propio. Lo fija `reglas-de-aislamiento.test.ts`: las colecciones propias de Payload
  son solo `payload-kv`, `payload-migrations` y `payload-preferences`, y `GET` y `POST
  /api/payload-locked-documents` con sesión dan 404. Lo que se pierde: el aviso del panel cuando dos
  personas abren el mismo documento a la vez; hoy no hay dos personas por clienta.
- **La migración `20261215_010620_sin_bloqueo_de_documentos`** (generada con `migrate:create` contra
  `axs_verif_lock`, revisada a mano) quita las dos tablas. Su `down()` las vuelve a crear vacías: sobre
  `axs_verif_lock`, el esquema (columnas, índices, restricciones y tipos) antes de la migración y después
  de `up()` y `down()` es idéntico. Lo fija un test de `migracion-de-perfiles.test.ts`.
- **`permisos:quitar-modelo-anterior` quita también esas dos tablas**, para que la base local quede como
  una migrada. Probado sobre `axs_verif_push` (el esquema de `axs_cms` con `pg_dump --schema-only`, sin
  escribir en el origen, más una clienta, un `super_admin`, una `tenant_editor` de esa clienta, un
  bloqueo y la fila `dev`): con solo lo de las personas quitado (lo que hacía el comando hasta acá),
  `permisos:adoptar` con `push` y la entrada cerrada se quedó en "Is usuarios_rels table created or
  renamed from another table?", ofreciendo renombrar `payload_locked_documents`; con el comando nuevo y
  `-- --confirmar`, `permisos:adoptar` terminó con 0 sin preguntar nada, y las columnas, los índices y
  las restricciones de esa base quedaron iguales a los de `axs_verif_lock` migrada. Si solo quedan las
  dos tablas (una base contraída con la versión anterior del comando), las quita sin listar a las
  personas. El rechazo en una base de migraciones nombra ahora también la migración de los bloqueos.
  La página de `quitar.ts` lista las siete cosas que se quitan.
- **Ser dueño cuenta como poder más (regla 7).** `puedeAdministrar` comparaba solo permisos: quien tenía
  un perfil sin proteger con todas las claves de su tipo le cambiaba el correo o la clave a un dueño y se
  quedaba con lo que el dueño reparte, que no es un permiso. Ahora al Dueño de Axs lo administra solo otro
  Dueño de Axs, y a una Dueña solo el Dueño de Axs u otra Dueña que la cubra (las codueñas de una
  clienta se siguen administrando entre sí, como pide la sección 9). Vale para editar, borrar y
  desbloquear, que comparten `puedeAdministrar`.
- **La pérdida de un dueño se anota en `beforeDelete`.** En un borrado en lote, lo que la persona dejaba
  de ser se anotaba solo en `afterDelete`; un error entre el borrado de la fila y ese hook (en
  `afterRead`, por ejemplo) se junta en `errors`, el `afterDelete` de ese documento no corre y la
  operación se confirma: se perdía la última Dueña sin que la cuenta del final la viera. Se reprodujo con
  un `afterRead` que falla después de borrarla. Ahora `noDejarSinDuenos.borrado` la anota antes de borrar;
  si el borrado no llega a ocurrir, solo se cuenta de más. `comprobarDuenosDespues.borrado` queda (es la
  firma del plan) y volver a anotar no cambia nada.
- **El paso 4 de la página de `quitar.ts`** prometía "Personas sin perfiles: ninguna.", y eso solo pasa si
  quien lo corre es la única persona de la base. Ahora dice qué se ve en cada caso, y que las demás
  personas necesitan que el dueño les asigne desde el panel su clienta y un perfil (el paso 3 quitó
  también `clienta_id`). Comprobado sobre `axs_verif_push`: con una `tenant_editor` en la base, la línea
  fue "Personas sin perfiles: editora@verif.test.".
- **Un test con un rechazo sin atender.** "al borrar, la regla se mira antes del borrado" llamaba al hook
  y recién después esperaba el mensaje: según el orden de las promesas, Vitest veía el rechazo del hook
  sin atender y la corrida terminaba con "Errors 1 error" aunque todos los tests pasaran. Pasó una vez en
  la corrida completa de esta tanda. El test arma ahora el mensaje antes de llamar al hook.
- **Las 33 reglas reales sin test de la rotura de reglas** (`mutacion-report.md`, clase G) tienen ahora un
  test cada una, visto fallar con la regla rota a mano y pasar con la regla en su lugar. Ninguna
  escondía un error del código: todas hacían lo que decían. La más grave, el cambio mixto (correo y
  perfiles a la vez sobre alguien con más permisos), da Forbidden "No se puede modificar a una persona
  con más acceso." sin cambiar nada, y las dos mitades de `puedeAdministrar` (antes y después del
  cambio) quedaron fijadas cada una sola. Cuatro barreras no se alcanzan por la API y se prueban
  llamando al hook directo, como ya se hacía con la regla 4 al borrar: la unión de las clientas de antes
  y de después en la regla 3 (por la API la frena antes `administrarSoloAQuienCabe`), una clienta que ya
  no existe en el bucle de las Dueñas, y `rechazarLoteSinTransaccion` ante una operación que no es
  edición ni borrado (Payload 3.93.0 no deja pedir lecturas sin transacción por la API local). Dos
  necesitan además una consulta armada en el test, porque la base no guarda esa forma y los datos
  compartidos no se tocan: un perfil de tipo clienta con la clave del dueño de Axs (la clave es única) y
  una base sin el perfil Dueña. Las 20 "cubiertas por otra barrera" y las 42 "redundantes o
  inalcanzables" quedan como estaban.

## Cierre: qué Decisiones del plan se usaron y qué cambió la ejecución (2026-12-14)

Las dieciocho Decisiones del plan (DP1 a DP18) se usaron. Cada una se anotó en la entrada de la tarea
que la aplicó; esta entrada las junta y dice cuáles cambiaron al ejecutar. Las fuentes son el libro de
ejecución y los informes de la tarea 10, de la revisión final, de la rotura de reglas, de la tanda
final, de su re-revisión y de la corrida del CI en Linux (`.superpowers/sdd/tareas/`, fuera de git).

**Se usaron como estaban escritas:**

- **DP2** (claves `duenoAxs` y `duenaClienta`), tarea 1.
- **DP3** (`permisos` como `select` con `hasMany`), tarea 2. Sumó un test que compara
  `CATALOGO.claves()` con el enum de la base, porque quitar una clave del código obliga a borrar antes
  sus filas.
- **DP5** (sin `personas.ver` ni `personas.editar`, una persona se ve a sí misma), tareas 3 y 5.
- **DP6** (las tres clases de error), tarea 3.
- **DP9** (`ACTOR_DE_SISTEMA` con `id: 0` y `collection: "usuarios"`) y **DP10** (perfiles poblados o
  cargados, con caché por petición), tarea 3. La lectura de Payload dio una contradicción con el brief:
  los documentos leídos de `usuarios` también traen `collection`, no solo `req.user`; no cambió ninguna
  decisión.
- **DP14** (el arnés de tests por permiso), tarea 3.
- **DP15** (dos dueñas de una clienta se administran entre sí), tarea 7: fijada con un test y todavía
  para que decida Fabricio.

**Se usaron y la ejecución las cambió o las completó:**

- **DP1** (`personas.asignarPerfiles` requiere `personas.editar` y `perfiles.ver`), tareas 1 y 6. En la
  revisión final se sumó una regla del mismo tipo para otras seis claves: `fotos.subir`, `fotos.editar`,
  `videos.subir`, `videos.editar`, `personas.crear` y `personas.editar` requieren también `clientas.ver`,
  porque el selector de clienta del panel quedaba vacío (tarea 10, hallazgo del selector; tanda final,
  bloque B).
- **DP4** (persona activa): el motor mismo niega a la inactiva (`puede` devuelve falso) y quien tiene
  lista nunca cubre una lista vacía (revisión de la tarea 1); `/api/usuarios/me` de una persona inactiva
  no devuelve 200 ni datos (R4 del escaneo previo, tarea 5).
- **DP7** (el `tipo` no cambia): se extendió. El `tipo` de una persona no lo cambia nadie que no sea el
  sistema, tampoco por la API local (tarea 7), y `protegido`, `clave` y `tipo` de un perfil tampoco
  (revisión de la tarea 6).
- **DP8** (archivos): la comprobación de que la clienta existe corre solo con `overrideAccess === true`,
  para no ser un oráculo de ids por HTTP (ronda 2 de la tarea 4).
- **DP11** (cambios sin persona): se enmendó dos veces en la tarea 5. Sin persona y sin actor de sistema
  no se cambia a nadie, salvo el pedido de recuperar la clave, y la marca de ese pedido vive en una
  petición derivada que solo tiene Payload, sin chequeos por tiempos.
- **DP12** (migrar en tres movimientos): el plan decía tres migraciones y son cuatro; la cuarta
  (`20261215_010620_sin_bloqueo_de_documentos`) quita las tablas del bloqueo de documentos (tanda final).
  El `down()` de la contracción avisa en dos listas a quién revisar, porque `RAISE NOTICE` no se ve en una
  migración de Payload (tarea 9).
- **DP13** (registro de cambios): lee el estado guardado de la base y nunca `doc`, escribe con
  `db.create` dentro de la transacción de quien llama, anota también el borrado de personas y de
  clientas, y solo el actor de sistema crea entradas (tarea 8).
- **DP16** (permisos reservados): la lectura delegada sobre la Dueña (decisión delegada de la sesión del
  2026-12-13) se mantiene y la revisa Fabricio. Cambió dos veces en la revisión final: la regla 3 vale
  también al ampliar el alcance o sumar clientas a quien tiene un perfil con reservados, y ser dueño
  cuenta como poder más (tanda final, bloques A y D).
- **DP17** (la regla 7 en dos funciones): `puedeAdministrar` suma `noEsMenosDueno` en la tanda final, y
  un cambio que quita todas las clientas a una persona se rechaza si quien opera tiene alcance de lista
  (tarea 7).
- **DP18** (`permisos:adoptar`): no se puede correr sobre una base que manejan las migraciones sin
  `NODE_ENV=production`, y el procedimiento de la base local pasó de "dejar que `push` aplique el
  esquema" a un comando propio, `permisos:quitar-modelo-anterior`, porque `push` hace ocho preguntas
  "creado o renombrado" (tarea 9, ruling del libro de ejecución). `payload run` descarta `--dueno` si no
  va después de `--`.

**Decisiones que la ejecución sumó** y que no estaban en la lista DP: los permisos normales y reservados
(D8 y D9), la regla de que un error en un lote no revierte salvo en `afterOperation`, y el apagado del
bloqueo de documentos. Quedan en las entradas de sus tareas y en "Tras la revisión final de la rama".

## Cierre: lo que la tanda final no arregló y por qué (2026-12-14)

La tanda final y su lista de decisiones (Importantes 1 a 3, los tres menores y las 33 reglas sin test)
ya están anotadas en "Tras la revisión final de la rama"; no se repiten acá. Falta dejar escrito lo que
se dejó a propósito:

- **62 de las 95 sobrevivientes de la rotura de reglas no llevan test.** Son las 20 cubiertas por otra
  barrera y las 42 redundantes o inalcanzables. Un test por cada una sumaría mantenimiento sin cubrir
  comportamiento nuevo (`mutacion-report.md`). El paso 4 de la tarea 10 pedía que la suite notara cada
  regla rota: notó 429 de 524, y se tachó con esa salvedad.
- **No hay segunda tanda.** La re-revisión acotada dio los siete hallazgos por arreglados y encontró tres
  menores: sumarle clientas a una persona de Axs que ya tiene `todas` cuenta como ampliar (rechaza de
  más, nunca de menos), el test `sa04` depende de `@next/env`, y el despliegue escalonado con bloqueos
  encendidos (`tanda-final-rerevision.md`). Quedan diferidos en el README.
- **El ítem de Cierre del plan sobre el entorno local describía pasos viejos** ("dejar que `push` aplique
  el esquema y correr `permisos:adoptar`"). Los pasos vigentes son los de la cabecera de
  `apps/cms/src/scripts/quitar.ts`; el README los remite ahí para que haya una sola versión.
- **Nada se subió.** El CI de este cambio se reprodujo en Linux sobre `d9941c2` (los cinco pasos
  pasan); el de GitHub corre cuando Fabricio suba la rama (`ci-linux-report.md`).
