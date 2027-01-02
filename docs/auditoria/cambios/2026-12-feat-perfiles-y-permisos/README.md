# Perfiles y permisos

**Tipo:** feat
**Estado:** cerrado (2026-12-14). Sin subir: falta el visto bueno de Fabricio para subir la rama.
**Nivel de ceremonia:** Completo
**Estructural:** true (cambia el modelo de usuarios y todas las reglas de acceso del CMS)
**Rama:** `feat/perfiles-y-permisos`.
**Áreas afectadas:** `apps/cms/src/permisos/` (nuevo), `apps/cms/src/access/`,
`apps/cms/src/collections/`, `apps/cms/src/globals/`, `apps/cms/src/seed/`,
`apps/cms/src/migrations/`, `apps/cms/tests/`, `docs/arquitectura/`

---

## Qué

Reemplazar los dos roles fijos del CMS, `super_admin` y `tenant_editor`, por un motor de
permisos: cada acción y cada vista es un permiso, un perfil agrupa permisos y una persona puede
tener varios perfiles. Es el proyecto 2 del orden de `docs/modelo-de-negocio.md`.

## Por qué

- Hoy Axs es una sola persona, pero el motor tiene que servir cuando haya equipo y cuando las
  clientas deleguen trabajo en los módulos que vienen (tienda, turnos, eventos).
- Todo lo que se construya después nace usando permisos y no hay que rehacerlo.
- De paso se cierran tres problemas de seguridad que aparecieron al relevar el código: una
  editora puede cambiarle la contraseña a otra usuaria de su clienta, cualquiera con sesión
  puede desbloquear una cuenta, y el alta del primer usuario en una base vacía probablemente
  falla.

## Alcance

**Entra:** el motor, el catálogo inicial de permisos (normales y reservados), los tres perfiles
iniciales, el alcance por clientas en cada persona, el tope de personas por clienta, el registro
de cambios, la migración de los usuarios actuales y el comando `permisos:adoptar` para la base
del desarrollador y para recuperar al dueño.

**No entra:** perfiles creados por las clientas, permisos por sección del sitio, perfiles
distintos por clienta para una misma persona, el panel de parámetros de Axs, la verificación
en dos pasos y un circuito de aprobación para los permisos reservados.

## Documentos

- `diseño.md`: el diseño aprobado.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan de implementación.

## Parámetros

- **Personas por clienta** (`maximoDePersonas`, valor inicial 1). Lo edita Axs en cada clienta.

## Riesgos

- **Seguridad:** se reescriben todas las reglas de acceso. La red son los tests de aislamiento
  que ya existen, más un par de tests por cada permiso.
- **Datos:** cambia el modelo de usuarios. Se hace en tres movimientos (sumar lo nuevo, cambiar
  las comprobaciones, quitar lo viejo) para que nadie quede afuera a mitad de camino, y la
  migración se prueba sobre una base con usuarios cargados.
- **Quedarse afuera del panel:** siempre tiene que haber al menos una persona con el perfil
  "Dueño de Axs". Si igual pasa (dos cambios simultáneos, o la base del desarrollador después de
  quitar los roles), `permisos:adoptar --dueno <correo>` lo devuelve.

---

## Cierre

Cerrado el 2026-12-14. La rama `feat/perfiles-y-permisos` (de `e9b4cca` a `d9941c2` más este cierre)
**no está subida**: subirla, abrir el PR y fusionarlo necesitan el visto bueno de Fabricio. Los
informes de la ejecución están en `.superpowers/sdd/tareas/` (fuera de git); lo que sigue los resume.

### Qué quedó

- **El motor** (`apps/cms/src/permisos/`). El catálogo de permisos vive en el código: 24 claves, 17 de
  nivel clienta y 7 de nivel plataforma, por módulo (clientas, personas, perfiles, fotos, videos,
  sitio, registro). Los perfiles viven en la base y la persona lleva su alcance. Cada acción y cada
  vista pasa por una sola puerta (`acceso.ts`, `motor.ts`, `persona.ts`); una persona inactiva (sin
  perfil o sin clienta) no puede nada.
- **Tres perfiles iniciales:** "Dueño de Axs" y "Dueña" (protegidos, con las claves internas `duenoAxs` y
  `duenaClienta`) y "Editora". La migración de datos pasa a cada persona vieja a su perfil.
- **Cinco permisos reservados** (`perfiles.crear`, `perfiles.editar`, `perfiles.borrar`,
  `personas.asignarPerfiles`, `clientas.borrar`): los reparte solo un dueño y el panel los rotula
  "(reservado)". Los normales los reparte quien gestiona perfiles.
- **Alcance:** cada persona es de tipo `axs` o `clienta`, con alcance `todas` o `asignadas` y su lista de
  clientas. El aislamiento entre clientas sigue aparte y ningún perfil lo saltea.
- **Colecciones y campos nuevos:** `perfiles`, `cambios-de-acceso` (el registro de cambios de acceso,
  que solo escribe el sistema y nadie edita ni borra), `usuarios.tipo`, `usuarios.perfiles`,
  `usuarios.alcance`, `usuarios.clientas` y `clientas.maximoDePersonas` (el tope de personas, valor
  inicial 1). `usuarios` perdió `rol` y `clienta`.
- **Las reglas del diseño:** tope de personas por clienta, nunca sin dueño (Dueño de Axs y Dueña de cada
  clienta), nadie se cambia sus propios perfiles ni edita un perfil que tiene, quien administra a otra
  persona no puede menos que ella (ser dueño cuenta como poder más), correo y clave de otra persona solo
  con esa regla, y el alta del primer usuario de una base vacía nace Dueño de Axs.
- **Cuatro migraciones:** `20261213_234940_perfiles_y_alcance` (suma lo nuevo),
  `20261213_235307_datos_de_perfiles` (pasa los datos), `20261214_053036_quitar_rol_y_clienta` (quita lo
  viejo) y `20261215_010620_sin_bloqueo_de_documentos` (quita las dos tablas del bloqueo de documentos,
  porque `lockDocuments` quedó en `false` en todas las colecciones y en el global).
- **Dos comandos de servidor**, sin ruta HTTP: `permisos:adoptar -- --dueno <correo>` (asegura los
  perfiles iniciales y hace dueño de Axs a esa persona; sirve también para recuperar a un dueño) y
  `permisos:quitar-modelo-anterior` (contrae sin preguntas la base local que maneja `push`; sin
  `-- --confirmar` solo muestra).

### Qué se verificó

- **Tests:** 746 en 27 archivos, contra Postgres real. Al empezar el proyecto eran 152 en 8.
- **Typecheck y lint:** sin errores.
- **El job `verificacion` del CI, reproducido en Linux** sobre `d9941c2` (Node 26.15.0, pnpm 10.33.0,
  Postgres 17.5): los cinco pasos pasan (install con lockfile congelado, typecheck, lint, 746 tests sin
  "Errors", build del CMS).
- **Revisión de cada tarea** (diez, con rondas de arreglo y re-revisiones acotadas) y **revisión de la
  rama completa** (e9b4cca..5f17160): "lista para fusionar con arreglos"; 0 críticos, 3 importantes
  (todos arreglados en la tanda final), 6 menores.
- **Rotura de reglas a propósito** sobre una copia fuera del repo: 524 mutaciones, la suite notó 429 y 95
  sobrevivieron. De las 95: 33 eran reglas reales sin test (hoy cada una tiene el suyo, visto fallar con
  la regla rota; ninguna escondía un error del código), 20 estaban cubiertas por otra barrera y 42 eran
  redundantes o inalcanzables (esas 62 no llevan test, ver Diferidos).
- **Re-revisión acotada de la tanda final** (11 commits, `5f17160..d9941c2`): los 7 hallazgos arreglados,
  sin rotura crítica ni importante nueva.
- **Tarea 10, sobre copias de la base y con un navegador:** las seis migraciones pendientes de una copia
  de `axs_cms` se aplican y `migrate:down` del lote entero deja `rol` y `clienta_id` como estaban; el
  panel con dueño, dueña, editora, gestor y registro de cambios; el primer usuario de una base vacía;
  los pasos 1 a 4 de la página de `quitar.ts` imprimen lo que dicen; la vuelta atrás funciona; los
  comandos de contenedores sobre una copia del compose, con otro proyecto y otros puertos. La base real
  `axs_cms` no se tocó (mismo `pg_dump` antes y después).
- **Push sin preguntas** con la base contraída y sin bloqueos, comprobado sobre una copia de `axs_cms`
  (`permisos:adoptar` salió con 0 sin preguntar); el control negativo sin quitar las tablas del bloqueo se
  quedó en la pregunta "created or renamed".

### Qué no se verificó

- **El CI de GitHub.** La rama no está subida. La corrida en Linux fue local, en contenedores, y se
  apartó en dos cosas: `node:26` es una etiqueta móvil y pnpm se instaló con npm porque esa imagen no
  trae corepack.
- **Los comandos de contenedores tal cual contra `compose.local.yaml`** y los contenedores
  `axs-local-*`: son de Fabricio y no se corrieron. Se probaron sobre una copia del compose (otro
  proyecto y otros puertos). El paso 5 de la página (reconstruir) funciona porque el paso 4 ya empujó
  el esquema con `NODE_ENV=development`; la imagen del CMS fija `NODE_ENV=production`.
- **El procedimiento sobre la base real `axs_cms`.** Todo se probó sobre copias.
- **El navegador después de la tanda final.** Las comprobaciones del panel son de antes de ella
  (`5f17160`) y los informes de la tanda no registran el panel abierto. La tanda se verificó con tests, rotura a mano y el push sobre una copia, no con el
  panel abierto (selector de clientas con `clientas.ver`, panel sin bloqueo de documentos).
- **"Push sin preguntas" por el re-revisor:** no lo volvió a correr; se apoyó en la salida del informe.
  Tampoco corrió tests.
- **La revisión de la rama completa fue de solo lectura:** trazó los caminos en las fuentes de Payload
  3.93.0 sin ejecutar nada.
- **Un despliegue por migraciones** (staging o producción): no existe todavía (el deploy de producción
  sigue pendiente), así que no hay procedimiento probado.

### Decisiones tomadas por cuenta de Fabricio

Mientras Fabricio estuvo afuera, o cuando delegó la decisión, el orquestador resolvió esto. Cada
línea dice qué se decidió y qué cuesta si estaba mal. Donde no dice el costo, el libro de ejecución no
lo anotó. El detalle de cada una, con su porqué, está en `decisiones.md`. Son 54, en el orden del libro
de ejecución.

1. El escaneo previo del plan lo hizo un sub-agente y no el orquestador. Si estaba mal, un conflicto del plan se descubría recién al revisar la tarea que lo toca.
2. Mientras Fabricio no respondía sobre el gestor de perfiles, se ejecutó la regla 3 tal como estaba aprobada (repartir solo permisos propios). Si estaba mal, se reabría la tarea 6 o la 7. Después Fabricio la cambió (permisos normales y reservados), así que quedó superada.
3. Implementadores en sonnet; revisores de tareas de seguridad, diseño, planes y de la revisión final en opus; tareas mecánicas en haiku; ningún sub-agente nuevo en fable. Si estaba mal, una revisión final menos fina.
4. No se sube ninguna rama ni se abre ni fusiona ningún PR de este proyecto: "hazlo tú" se tomó para aprobar diseño y plan, no para publicar. Si estaba mal, el CI corre unas horas más tarde (se cubrió con una corrida local en Linux).
5. El orquestador decidió las nueve preguntas de producto del proyecto 3 con la opción conservadora del relevamiento, marcadas "decisión delegada, a revisar por Fabricio". Si estaba mal, se rehace la parte del diseño que él cambie.
6. R1: quien crea una persona con alcance `asignadas` le da al menos una clienta, y de las suyas. Si estaba mal, una Dueña no puede crear una persona "vacía".
7. R2: el alta del primer usuario se reconoce por referencia (un conjunto privado de peticiones), nunca por `req.context` ni por la forma del dato.
8. R3: la base de desarrollo usa `push` y nunca corre la migración de datos, así que se suma `permisos:adoptar --dueno <correo>`; `axs_cms` no se convierte a migraciones porque eso es escribir en su base. Si estaba mal, Fabricio corre un comando más al actualizar.
9. R4: `/api/usuarios/me` de una persona inactiva no devuelve 200 ni datos; se fijó lo que Payload responde de verdad y se corrigió DP4.
10. R5: en la fábrica de reglas, `campoTipo` y `sinProtegidos` valen en toda rama que permite; solo se devuelve `true` si no aplica ninguna restricción.
11. R6: los valores esperados con nombres de perfil o de rol y el lector del esquema viejo viven en `fabricas.ts`.
12. R7: donde una regla tiene dos barreras hay un test por barrera que la aísle.
13. R8: todo rechazo de una edición que trae archivo corre antes de que Payload borre el archivo anterior.
14. R9: la regla de "nunca sin dueño" se vuelve a comprobar después del cambio, dentro de la transacción; la carrera entre dos peticiones separadas queda como límite conocido, recuperable con `permisos:adoptar`.
15. R10: el registro guarda además, como texto, el correo del autor, el de la persona y el nombre del perfil, porque las relaciones quedan vacías si se borra el documento.
16. R11: test automático del menú oculto, tests de caché y de JWT que puedan fallar, `crearPerfil` con quién opera, `fabricas.ts` entre los archivos de la tarea 6, plural de "personas" y comandos de búsqueda con comillas.
17. Un permiso reservado lo reparte el dueño de su nivel: el Dueño de Axs, cualquiera; una Dueña, los de nivel clienta y solo a personas de sus clientas; crear y editar perfiles con reservados sigue siendo solo del Dueño de Axs. Si estaba mal, se le quita a la Dueña el reparto de reservados.
18. Proyecto 3, pregunta 1: la paleta alternativa y la segunda variante de FAQ las propone quien construye y Fabricio las aprueba con capturas antes de fusionar; el sitio publicado de Sabrina conserva las actuales.
19. Proyecto 3, pregunta 2: el hero de Sabrina no se oculta ni se mueve.
20. Proyecto 3, pregunta 3: se admiten a lo sumo dos secciones seguidas de la misma familia.
21. Proyecto 3, pregunta 4: las paletas viven en el código.
22. Proyecto 3, pregunta 5: crear o borrar un sitio y fijar su molde usa los permisos de plataforma de clientas, sin permiso nuevo.
23. Proyecto 3, pregunta 6: la bandera vence al final de ese día, hora de Argentina.
24. Proyecto 3: despublicar un sitio entero es solo de Axs (`clientas.editar`) y no de `sitio.publicar`. Si estaba mal, la clienta tiene que pedirle a Axs que baje su sitio.
25. Proyecto 3: en el molde de Sabrina solo el hero es obligatorio y el botón flotante de WhatsApp queda siempre.
26. No se hizo un segundo escaneo del plan enmendado: la enmienda tocó las diez tareas con un chequeo propio de nombres y la revisión por tarea es la red. Si estaba mal, una inconsistencia entre tareas aparece al revisar la tarea que la consume.
27. Quien tiene alcance `asignadas` nunca cubre una lista vacía de clientas; solo `todas` la cubre. Si estaba mal, una Dueña no puede dejar a alguien de su equipo sin clienta: lo borra.
28. `puede` devuelve falso para una persona inactiva (DP4 dentro del motor), un solo lugar que falla cerrado. Si estaba mal, queda la doble barrera con la fábrica de reglas.
29. Cinco menores de la revisión de la tarea 1 (nombres neutros en tests, comentario engañoso, memoizar listas del catálogo, entrada de decisiones, puntos sin escapar en regex) se mandaron con el arreglo. Si estaba mal, la ronda tardaba unos minutos más.
30. Menores de la tarea 2, por ser de seguridad de datos o de una línea (el `DELETE` del `down()` sin filtro por `path`, `maximoDePersonas` con decimales, un test que compare el catálogo con el enum de la base, el `as never`) se mandaron con el arreglo.
31. Modelos por tarea: implementador opus en las tareas 3, 5, 7 y 9 (lógica de seguridad fina y contracción con `down()`), sonnet en 4, 6, 8 y 10; revisores opus salvo las re-revisiones acotadas, en sonnet.
32. La tarea 4 suma un test que recorre la configuración de acceso y falla si una colección con datos de clienta no filtra por clienta. Si estaba mal, un test estructural más.
33. Una ronda de endurecimiento sobre la tarea 4, aunque estaba aprobada: la comprobación de existencia siempre, rechazo de texto vacío antes del borrado, el candado con tres listas, un solo predicado de "quién elige clienta" y el test del lote con mensaje. Si estaba mal, diez minutos más.
34. Para quien no elige clienta, la comprobación de existencia corre solo con `overrideAccess === true` (llamadas internas): cierra el oráculo de ids de clienta por HTTP y conserva la protección del archivo. Si estaba mal, vuelve el 400 informativo para la persona de una sola clienta.
35. Pedir recuperar la clave se reconoce por referencia y solo se deja pasar el cambio del token y su vencimiento, con o sin sesión: cierra el oráculo de existencia de correos. Si estaba mal, vuelve el 403.
36. Sin persona y sin actor de sistema, un cambio en `usuarios` se rechaza siempre, salvo el pedido de recuperar la clave marcado; DP11 se corrigió. Si estaba mal, algún flujo interno de Payload que escriba personas sin usuario deja de andar (se buscó en las fuentes y no apareció ninguno).
37. Se abandona todo chequeo por tiempos: la marca del pedido vive en una petición derivada que solo tiene Payload y quien llamó nunca la recibe. Si estaba mal (Payload no usaría el `req` devuelto), el implementador frenaba y avisaba.
38. La segunda re-revisión de la tarea 5 la hizo el mismo re-revisor y no uno nuevo. Si estaba mal, sesgo hacia su propia idea; la revisión final de la rama lo miró con ojos nuevos.
39. Que `payload.forgotPassword` por la API local devuelva el token se documenta como límite y no se cierra: el código del servidor ya tiene acceso a la base. Si estaba mal, haría falta una política sobre `forgotPassword` en llamadas internas.
40. Nadie con alcance de lista deja a una persona que cubre sin clientas: se rechaza con el mensaje de R1. Si estaba mal, una Dueña no puede "suspender" a alguien sin borrarla.
41. El archivo de reglas de personas (unas 775 líneas) se parte en un commit aparte: la regla de dueños y el registro por operación pasan a su propio módulo. Si estaba mal, un movimiento mecánico de más en el diff.
42. Borrar una clienta se anota en el registro (una entrada de alcance por persona), con la misma técnica del borrado de perfiles. Si estaba mal, un hook más en `Clientas.ts`.
43. Una entrada del registro la crea solo el actor de sistema, reconocido por referencia. Si estaba mal, un hook más.
44. Borrar una persona se anota (dos entradas, con lo que tenía y `despues: null`), sin valor nuevo de `accion` ni migración. Si estaba mal, dos entradas de más por borrado.
45. El mismo defecto de leer `doc` en la regla de dueños de la tarea 7 se corrige leyendo de la base, tocando ese archivo solo para eso.
46. El toque de cierre de la tarea 8 pasó por una re-revisión corta aunque no estaba previsto, porque movió el camino de escritura de un control. Si estaba mal, dos minutos de más.
47. Ocho preguntas "creado o renombrado" son un procedimiento frágil para quien no conoce Payload por dentro, así que se escribió `permisos:quitar-modelo-anterior` y el procedimiento pasó a ser de dos comandos. Si estaba mal, un comando chico de más.
48. La tarea 10 hace los pasos 1, 2, 3, 3b y 5 y deja el paso 4 (romper reglas) a la revisión final, para no cargar a la vez contenedores, navegador y decenas de corridas (así se cayó Docker la vez anterior). Si estaba mal, la rotura de reglas llegaba una etapa más tarde.
49. La revisión final de la rama va en opus y no en el modelo más capaz, porque Fabricio pidió no usarlo para código ni lectura. Si estaba mal, una revisión final menos fina, compensada por la rotura de reglas y las revisiones por tarea.
50. `fotos.subir`, `fotos.editar`, `videos.subir`, `videos.editar`, `personas.crear` y `personas.editar` pasan a requerir `clientas.ver`, sin migración. Efecto: todo perfil guardado con esas claves gana `clientas.ver` y a esas personas les aparece el menú Clientas con lectura de sus propias clientas. Si estaba mal, se vuelve a la lista anterior.
51. Se apaga el bloqueo de documentos (`lockDocuments: false`, con su migración) en lugar de ponerle regla de acceso a `payload-locked-documents`. Si estaba mal, se pierde el aviso de "otra persona está editando esto" hasta reactivarlo con una regla propia.
52. De las 95 sobrevivientes de la rotura de reglas, a la tanda van solo las 33 reglas reales sin test; las 20 cubiertas por otra barrera y las 42 redundantes o inalcanzables quedan sin arreglo. Si estaba mal, una barrera secundaria podría romperse sin aviso mientras la principal la tape.
53. No hay segunda tanda de arreglos: los tres menores de la re-revisión quedan diferidos. Si estaba mal, una edición legítima rara se rechaza y hay que hacerla en dos pasos.
54. Sin que lo pidiera textualmente: "Cuando tengas el panel listo avisame" se tomó como seguir sin frenar (cerrar este proyecto y después planificar el panel por espacios). Subir ramas sigue necesitando su sí explícito.

### Diferidos

Las revisiones dieron estos puntos por aceptables para fusionar. Se dejan dichos para que Fabricio los
vea y decida.

**Para que decida Fabricio**

- **DP15.** Una clienta con dos usuarias queda con dos dueñas (lo aprobado en D5) y cada una puede editar y borrar a la otra, mientras el diseño dice a la vez que nadie termina pudiendo más que antes. Está fijado con un test y decide Fabricio.
- **Lectura delegada de DP16 sobre la Dueña.** Una Dueña reparte los permisos reservados de nivel clienta, solo a personas de sus clientas. Es la lectura que se delegó; Fabricio la revisa. Si la cambia, se le quita a la Dueña el reparto de reservados.
- **Consecuencia de su regla de reservados:** un gestor de perfiles puede borrar o vaciar un perfil normal que él no tiene, aunque lo tenga alguien que puede más (otro gestor, la gente de una Dueña); quien tenía solo ese perfil queda inactiva. No alcanza a los reservados ni a los dueños.
- **Bloqueo de documentos apagado:** el panel ya no avisa cuando dos personas abren el mismo documento. Hoy hay una persona por clienta; si eso cambia, hay que reactivarlo con una regla de acceso propia.

**Límites de seguridad conocidos** (aceptados en las revisiones)

- **La carrera entre dos peticiones separadas y simultáneas que quitan a los últimos dueños.** Este cambio no la bloquea; se recupera con `permisos:adoptar`.
- Payload reescribe el documento entero de la persona al iniciar o cerrar sesión, refrescar o cambiar la clave: un cambio de perfiles que caiga en esa ventana de milisegundos podría deshacerse sin entrada en el registro.
- Con `disableTransaction` en un cambio de una sola persona (solo API local), la entrada del registro se escribe pero nada revierte el cambio si esa escritura falla.
- `payload.forgotPassword` por la API local devuelve el token a quien llama, así que el código del servidor puede cambiar la clave de cualquier cuenta; es diseño de Payload y era así antes.
- Bajo `overrideAccess` con una persona (solo API local), `clientas`, `sitio-sabrina` y `maximoDePersonas` no tienen barrera de hook, y una persona de una sola clienta puede cambiar la clienta de un archivo.
- Quien tiene `personas.crear` y lugar bajo su tope averigua por el error de unicidad si un correo existe en cualquier clienta (comportamiento previo de Payload).
- `permisos:adoptar` corre como actor de sistema y saltea la regla de "nunca sin dueño": si la persona adoptada era la única Dueña de una clienta, esa clienta queda sin Dueña (el comando lo avisa).
- Revertir la contracción convierte a quien tiene un perfil que no es de los iniciales en la editora vieja de su primera clienta, con más acceso del que tenía (el `down()` avisa en dos listas a quién revisar).
- Previos, anotados por las revisiones: `GET /api/medios` público lista los metadatos de todas las clientas (D6), cambiar el `slug` de una clienta reata el global de Sabrina (D7, proyecto 3) y el alta concurrente del primer usuario en una base vacía.

**Panel, entorno y experiencia** (hallazgos de la tarea 10, no arreglados)

- **H3.** Quien no tiene `perfiles.ver` ve su propio perfil como "Untitled - ID: 3". Arreglarlo es una decisión de diseño (que cada persona lea sus propios perfiles).
- **H4.** La pantalla del primer usuario muestra tipo "Clienta" y alcance "asignadas" aunque esa persona nace Dueño de Axs.
- **H5.** El panel ofrece perfiles y permisos que quien opera no puede dar (el gestor ve "Dueño de Axs"; un perfil de clienta ofrece los 24 permisos); el rechazo llega al guardar, en español.
- **H6.** La interfaz del panel y los mensajes propios de Payload salen en inglés; los mensajes de este código están todos en español.
- **H7.** Error de hidratación (React #418) en cada carga completa: `src/app/layout.tsx` y el layout de Payload renderizan los dos `<html>`. Es anterior a este cambio.
- **H1.** `docker-credential-desktop get` colgó el build unos seis minutos en "load metadata"; es del entorno, no del código (con un `DOCKER_CONFIG` temporal sin `credsStore` tardó segundos). Si pasa en la máquina de Fabricio, es eso.
- **H2.** `next dev` crea `apps/cms/AGENTS.md` y modifica `apps/cms/next-env.d.ts`; hay que limpiarlos antes de commitear.
- Quedan en Docker la caché de BuildKit de los dos builds de la tarea 10 y los archivos de evidencia de `.superpowers/sdd/tareas/e2e/`.

**Despliegue y migraciones**

- **`migrate:down` revierte el lote entero.** Si las migraciones se aplicaron juntas, un `migrate:down` se lleva todos los perfiles, las asignaciones hechas desde entonces y todo el registro de cambios (y `videos` si las migraciones de reels iban en el mismo lote). Devuelve el modelo viejo consistente, pero ninguna cabecera lo dice, y `apps/cms/package.json` no tiene script `migrate:down` (se corrió con `pnpm exec payload`).
- **Despliegue escalonado:** una instancia vieja con el bloqueo de documentos encendido falla sus consultas de bloqueo apenas corre la migración que quita las tablas, hasta que se reemplaza.
- **No existe un procedimiento de despliegue para una base de migraciones.** El orden de abajo sale de la lectura del código y de pruebas sobre copias; hace falta uno completo antes del primer deploy de producción (el deploy sigue pendiente en `2026-11-chore-deploy-docker`).

**Reglas rotas que quedan sin test** (62 de las 95 sobrevivientes)

- 20 mutaciones sobrevivieron por estar cubiertas por otra barrera (clase B). Si la barrera principal tapa a la secundaria, esta podría romperse sin aviso.
- 42 mutaciones eran redundantes o inalcanzables (clase R: ramas muertas, comprobaciones repetidas).

**Menores del libro de ejecución** (58, uno por línea; el de `sa04` aparece dos veces en el libro)

- T1: `as ReadonlySet<ClavePermiso>` en `motor.ts:48` y `:70` miente con un catálogo propio (firma mandada por el plan).
- T1: dos tests del motor se escribieron después del código y se validaron solo por mutación.
- T1: la suite muestra avisos `--trace-deprecation` de `pg` en los tests de integración previos.
- T1: `permisosQueSobran` usa siempre el `CATALOGO` por defecto, porque el contrato no le pasa catálogo.
- T1: el título de un test quedó torpe tras un renombre ("administra a una conContenido").
- T2: `campos-de-perfiles.test.ts` (5 tests) se escribió después del código y se validó por mutación.
- T2: cada archivo de test que levanta Payload suma el aviso "No email adapter provided", más los avisos de `pg`.
- T2: `aislamiento.test.ts:585` leía `actual.rol` (resuelto en la tarea 9, que quitó `rol`).
- T2: una línea demasiado larga en la cabecera de `datos_de_perfiles.ts`.
- T3: `personaDe` da `id: NaN` a una persona armada desde datos sin id (hoy no afecta ninguna decisión).
- T3: el aislamiento es opcional por regla (`campoClienta`); lo cubre el test estructural que sumó la tarea 4.
- T3: `createLocalReq` escribe el `user` pasado sobre el `req` compartido, así que un hook que llame `payload.X({ req, user: ACTOR_DE_SISTEMA })` convierte el resto de la petición en actor de sistema (hoy no pasa; quedó como prohibición en las reglas de implementadores).
- T3: un hook de lectura en `perfiles` que espere `resolverPersona(req)` se bloquea a sí mismo.
- T3: el `find` del resolvedor deja `req.query.depth = 0` en la petición compartida (hoy inofensivo).
- T3: el informe de la tarea dice que `jwt.js:6` exige id numérico y acepta número o texto; no cambia ninguna conclusión.
- T3: un test de fábrica confuso en `persona.test.ts:284-292` (mezcla id de clienta con id de persona).
- T3: `persona.test.ts` tiene 469 líneas; el bloque "otras reglas de la puerta" podría ser su propio archivo.
- T3: dos avisos más de "No email adapter", uno por archivo de test nuevo.
- T4: quien elige clienta con `fotos.subir` pero sin `clientas.ver` veía el selector vacío (resuelto en la tanda final).
- T4: por la API local con `overrideAccess: true`, una persona de una clienta pasada como `user` puede cambiar la clienta de un archivo al editar (no alcanzable por HTTP).
- T4: el candado de aislamiento no cubre globales (`sitio-sabrina`) ni detecta un filtro con una rama `or` amplia o un `in` sobre el campo equivocado.
- T4: un valor basura en `clienta` (arreglo, texto no numérico) desde una llamada interna llega a la validación después del borrado del archivo.
- T4: Payload acepta un texto requerido de solo espacios cuando no se manda archivo; solo se rechaza al reemplazar.
- T4: una persona con alcance `todas` sin `fotos.editar` sabe por el 400 si un id de clienta existe, antes de que el acceso la rechace.
- T4: falta un test dedicado de la persona inactiva en el bloque del oráculo de existencia.
- T4: `rechazarTextoVacioAlReemplazar` corre antes del acceso: un PATCH anónimo con archivo y texto vacío recibe 400 y no 403 (no filtra datos).
- T4: dos imprecisiones de redacción en una entrada enmendada de `decisiones.md`.
- T5: los tests de recuperar la clave por HTTP suman la línea INFO "Email attempted without being configured".
- T5: con `auth.verify` encendido, la auto-verificación del alta del primer usuario correría sin usuario y se rechazaría: el alta fallaría cerrada (hoy la verificación por correo no está activa).
- T5: el ayudante de test `empezarPedido` equivale al real solo mientras el hook de reconocimiento sea el último (un test fija el orden).
- T6: cada borrado de perfil carga el perfil dos veces (una por hook).
- T6: el caso `perfiles.ver` de `permisos-por-clave` usa un perfil nuevo en lugar de Editora (equivalente).
- T6: `clavesDe` en `reglasDePerfiles.ts:56` repite el filtro de permisos de `perfilDesde`.
- T6: sangría vieja en las llamadas convertidas a `debeRechazar` en `perfiles.test.ts`.
- T7: en un lote se saltea el chequeo "antes" por documento de la regla de dueños y solo corre el recuento final (más estricto en efecto).
- T7: siete avisos de `pg` "client.query() when the client is already executing a query", previos.
- T7: una operadora con `personas.asignarPerfiles` pero sin `perfiles.ver` distingue por 200 contra 403 o 400 si un id de perfil de tipo clienta existe.
- T7: un operador de Axs con `todas` pero sin `clientas.ver` distingue un id de clienta inexistente (400) de uno existente (200).
- T7: ningún test fija que una operadora de tipo clienta que no es dueña asigne un perfil normal de tipo clienta.
- T7: una frase vieja sobrevive en una entrada de `decisiones.md` ("lo deja afuera (filterOptions: undefined)"), dos oraciones antes de su corrección.
- T7: `anotarAltasDelLote` deja que cualquier módulo sume clientas al conjunto del lote (solo puede volver más estricto el recuento).
- T8: `as Record<ClavePermiso, CasoDePermiso>` en `permisos-por-clave.test.ts` hace que el tipo no prometa nada; la completitud descansa en un test en tiempo de ejecución.
- T8: `registroDeCambios.ts` (unas 400 líneas) junta cuatro asuntos y repite el patrón de guardar y tomar en dos `WeakMap`.
- T8: en un borrado en lote de dos clientas de una misma persona, cada entrada describe solo su borrado.
- T8: `abrirElRegistro` limpia la marca para toda la petición; dos operaciones simultáneas sobre un mismo `req` (mal uso de quien llama) pueden borrársela entre sí.
- T8: el test nuevo de `primer-registro.test.ts` depende del estado que deja el test anterior.
- T8: `decisiones.md` reescribió en su lugar entradas anteriores de la misma tarea.
- T8: el test del lote restauraba su espía con `vi.restoreAllMocks()` y no en un `finally` (resuelto en la ronda 2).
- T8: dos operaciones que cambian a la vez sobre un mismo `req`: si la segunda es de otra colección o del actor de sistema, el borrado de una persona de la primera se confirma sin entrada.
- T8: lo pendiente de un borrado fallido queda en memoria hasta el próximo cambio sobre esa petición.
- T9: la guarda de `adoptar` separa `push` de migraciones pero no comprueba que la base sea de este CMS; una `DATABASE_URI` que apunte a otra base de Payload manejada por `push` pasaría.
- T9: el estado mixto (migraciones aplicadas más la fila `dev`) no tiene test propio (misma rama `aplicadas > 0`).
- T9: `tests/soporte/fabricas.ts:286` tiene su propio `idsDe`.
- Tanda final: el test `sa04` depende de que `@next/env` no rellene `DATABASE_URI=""` desde el `.env`; si cambiara, el comando se conectaría a la base del `.env` con un correo inexistente.
- Tanda final: `rp72` y `du16` fijan la regla con un `req` armado a mano, no contra la base real.
- Tanda final: `comprobarDuenosDespues.borrado` queda redundante con `beforeDelete` (documentado).
- Re-revisión: en un despliegue escalonado, una instancia vieja falla sus consultas de bloqueo hasta que se reemplaza (ver Despliegue y migraciones).
- Re-revisión: `reglasDePersonas.ts:469` cuenta como "ampliar" sumarle clientas a una persona de Axs que ya tiene `todas`; rechaza de más, nunca de menos.

### Lo que no se pudo construir como estaba escrito

- **La base local con `push` no se actualiza "dejando que `push` aplique el esquema".** Contra una copia
  de `axs_cms`, `push` hace ocho preguntas "creado o renombrado" donde una flecha equivocada elige
  renombrar. Se escribió `permisos:quitar-modelo-anterior`, que suelta primero lo viejo, y el
  procedimiento pasó a ser una página de seis pasos (0 a 5) en `quitar.ts`. El ítem de Cierre del plan
  describía el procedimiento anterior.
- **`--dueno <correo>` no llega al comando** salvo que vaya después de `--`: `payload run` descarta la
  opción. La línea correcta es `pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`.
- **Un error en `afterChange` o `afterDelete` no revierte un lote** en Payload 3.93.0: junta el error de cada
  documento y confirma igual (probado: dos últimas dueñas borradas). La regla de "nunca sin dueño" y el
  registro se comprueban en `afterOperation`, que sí revierte todo, y los hooks que lo piden no estaban en
  la interfaz del plan.
- **El registro de cambios no puede leer `doc`:** en `afterChange` y `afterDelete` viene recortado por
  `select`, que es un parámetro de la URL. Lee el estado guardado de la base y escribe con `db.create`,
  en la transacción de quien llama; el ayudante para escribir como sistema dentro de una petición se
  quitó.
- **Pedir recuperar la clave** no se podía reconocer por tiempos ni por una marca en el `req` de quien
  llama: la marca vive en una petición derivada que solo tiene Payload. DP11 se enmendó dos veces.
- **`filterOptions` se valida también contra lo guardado,** lo que rompió la recuperación de la clave y
  dio un 500 por clave foránea con ids inexistentes. Los campos `perfiles` y `clientas` validan con su
  propio `validate`, sin mirar la sesión.
- **Las migraciones son cuatro y se aplican en un solo lote:** el plan hablaba de tres. Una copia de
  `axs_cms` aplica seis migraciones pendientes (con las de videos y reels), y `migrate:down` revierte todo
  el lote (ver Despliegue y migraciones).
- **Un `RAISE NOTICE` dentro de una migración de Payload no se ve:** el `down()` de la contracción avisa
  con el registro de Payload, en dos listas (quien puede quedar con más y quien con menos).
- **"Todas las colecciones por la puerta" no se cumplía:** la colección interna `payload-locked-documents`
  usaba el acceso por defecto de Payload. Se apagó el bloqueo de documentos en lugar de ponerle regla.
- **El catálogo no alcanzaba para un selector de clientas:** quien subía fotos o creaba personas sin
  `clientas.ver` veía el desplegable vacío. Seis claves pasaron a requerirla.

### Para pasar tu entorno local

Los pasos exactos, probados sobre una copia de `axs_cms`, están escritos línea por línea en la
cabecera de `apps/cms/src/scripts/quitar.ts`: copia de seguridad, ver sin cambiar nada, quitar el
modelo anterior, darte el perfil dueño de Axs con tu correo, reconstruir los contenedores, y la vuelta
atrás. Son los del paso 3b de la tarea 10 con las correcciones de la revisión final; no se copian acá
para que haya una sola versión. Resumen del orden: **detener todo, respaldar, `permisos:quitar-modelo-anterior`
(primero sin `-- --confirmar`, después con), `permisos:adoptar -- --dueno <correo>`, reconstruir
`cms` y `sabrina`.** Después de quitar el modelo anterior, las demás personas de la base quedan sin
perfil y sin clienta hasta que las asignes desde el panel.

**Para una base que manejan las migraciones (staging o producción),** el orden que dan los informes:

1. Frenar el código viejo antes de aplicar nada. Una instancia vieja con el bloqueo de documentos
   encendido falla sus consultas de bloqueo apenas corre la migración nueva, y la migración que quita
   `rol` y `clienta_id` rompe al código que todavía los lee. El código nuevo tampoco puede arrancar
   antes: lee `tipo` y `usuarios_rels`.
2. `payload migrate` con `NODE_ENV=production`. Aplica las cuatro migraciones de este cambio en un solo
   lote. La de datos pasa cada persona al modelo nuevo (el administrador queda como Dueño de Axs, la
   editora de una clienta como Dueña, y quien tenía rol de clienta sin clienta queda sin perfiles).
3. Arrancar el código nuevo.
4. Si alguien se quedó afuera, `NODE_ENV=production pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>`,
   con la misma `DATABASE_URI` y el mismo `PAYLOAD_SECRET`. Sobre una base de migraciones `adoptar` se
   niega sin `NODE_ENV=production`: fuera de producción Payload haría `push` y dejaría la fila `dev` con
   lote -1, y el `payload migrate` siguiente se detendría preguntando si aceptás perder datos.
5. No usar `permisos:quitar-modelo-anterior`: se niega en una base de migraciones.

Este orden sale de la lectura del código y de las pruebas sobre copias; nadie lo corrió contra un
despliegue real, y el informe de la revisión final pide un procedimiento de despliegue completo antes
del primer deploy de producción.
