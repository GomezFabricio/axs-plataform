# Diseño — Perfiles y permisos

**Estado:** borrador para aprobar (2026-12-13)
**Proyecto:** 2 del orden de `docs/modelo-de-negocio.md` (sección 9). Implementa la sección 3.1.
**Parte de:** el relevamiento del código del 2026-12-13 sobre la rama
`chore/actualizar-dependencias`, y de la lectura que hizo un revisor independiente poniéndose
en el lugar de quien lo tiene que construir.

Lo marcado **[Decidido]** lo decidió Fabricio. Lo marcado **[Propuesta]** lo decidí yo y espera
su visto bueno.

---

## 1. Qué se construye y por qué

El CMS tiene dos roles fijos, `super_admin` y `tenant_editor`. Se reemplazan por un motor de
permisos: cada acción y cada vista es un permiso, un perfil agrupa permisos y una persona puede
tener varios perfiles. [Decidido]

Hoy Axs es una sola persona. El motor se construye modular y granular para cuando haya equipo,
y para que las clientas puedan delegar trabajo en los módulos que vienen (tienda, turnos,
eventos). [Decidido]

**Qué significa "logrado":**

- Ninguna regla de acceso pregunta por el nombre de un rol ni de un perfil. Las únicas
  referencias a un perfil concreto son las dos reglas de los perfiles dueños (sección 6, reglas
  4 y 11), y lo nombran por una clave interna, no por su nombre visible.
- Fabricio puede crear un perfil nuevo y asignarlo desde el panel, sin tocar código.
- Sumar un módulo es declarar sus permisos en un archivo, más una migración que los da de alta
  en la base (la misma con la que el módulo crea sus tablas). El motor no cambia.
- El aislamiento entre clientas sigue pasando sus tests, y ningún perfil lo puede saltear.

**Qué sería un fracaso aunque funcione:** que alguien quede con más acceso del que tenía, que
Fabricio se quede afuera de su panel, o que para saber qué puede hacer una persona haya que
leer código.

## 2. Tres piezas separadas

Hoy "administrador" significa dos cosas a la vez: puede hacer todo y ve a todas las clientas.
El motor las separa. [Propuesta]

| Pieza | Responde | Dónde vive |
|---|---|---|
| **Permiso** | qué acción | en el código, declarado por cada módulo |
| **Perfil** | qué conjunto de permisos | en la base, editable desde el panel |
| **Alcance** | sobre los datos de qué clientas | en la persona, no en el perfil |

## 3. Permisos

Cada módulo declara los suyos en un archivo propio. Un registro central los junta y falla al
arrancar si hay dos con la misma clave.

Cada permiso tiene:

- `clave`: `recurso.accion`, por ejemplo `fotos.subir`.
- `etiqueta` y `descripcion`: lo que se lee en el panel.
- `nivel`: `clienta` o `plataforma`.
- `requiere`: otros permisos sin los que no tiene sentido. Editar, subir o borrar algo exige
  poder verlo, y editar el contenido del sitio exige ver las fotos y los videos. Al guardar un
  perfil, lo que falte se suma solo.

**Los permisos de nivel `plataforma` exigen alcance `todas`.** Una persona con clientas
asignadas no los puede ejercer aunque un perfil se los dé. Son los que no pertenecen a ninguna
clienta: crear una clienta, editar un perfil.

**Catálogo inicial:** [Propuesta]

| Recurso | Nivel clienta | Nivel plataforma |
|---|---|---|
| Clientas | `clientas.ver` | `clientas.crear`, `clientas.editar`, `clientas.borrar` |
| Personas | `personas.ver`, `personas.crear`, `personas.editar`, `personas.borrar`, `personas.asignarPerfiles` | |
| Perfiles | `perfiles.ver` | `perfiles.crear`, `perfiles.editar`, `perfiles.borrar` |
| Fotos | `fotos.ver`, `fotos.subir`, `fotos.editar`, `fotos.borrar` | |
| Videos | `videos.ver`, `videos.subir`, `videos.editar`, `videos.borrar` | |
| Contenido del sitio | `sitio.ver`, `sitio.editar` | |
| Registro de cambios | | `registro.ver` |

Los permisos por sección del sitio (editar testimonios pero no el pack) llegan con la
biblioteca de secciones, que es donde las secciones pasan a ser datos.

**La base solo admite los permisos del catálogo.** Por eso sumar o quitar un permiso viene con
una migración, y un perfil no puede quedar guardando un permiso que el código ya no tiene.

**Las fotos y los videos que muestra un sitio siguen siendo públicos.** Los permisos `ver`
controlan las listas del panel, no la entrega del archivo.

## 4. Perfiles

Colección `perfiles`:

- `nombre` y `descripcion`.
- `tipo`: `axs` o `clienta`. Dice a qué tipo de persona se le puede asignar. Un perfil de tipo
  `clienta` solo admite permisos de nivel `clienta`.
- `permisos`: los que agrupa, elegidos del catálogo.
- `protegido`: no se puede editar ni borrar. Solo lo fija una migración.
- `clave`: un identificador interno, solo en los protegidos.

**Los perfiles dueños no guardan una lista: tienen todos los permisos de su tipo.** Así, cuando
un módulo nuevo suma permisos, el dueño ya los tiene sin migrar nada. [Propuesta]

**Perfiles iniciales:** [Propuesta]

| Perfil | Tipo | Permisos | Protegido |
|---|---|---|---|
| Dueño de Axs | axs | todos | sí |
| Dueña | clienta | todos los de nivel clienta | sí |
| Editora | clienta | contenido del sitio, fotos y videos; `clientas.ver` | no |

Una persona de una clienta ve, de la lista de perfiles, solo los de tipo `clienta`.

## 5. Personas

En `usuarios`:

- Se va `rol`. Entran `tipo` (`axs` o `clienta`) y `perfiles` (varios).
- Se va `clienta`. Entran `alcance` (`todas` o `asignadas`) y `clientas` (varias).

Combinaciones válidas: [Propuesta]

| Tipo de persona | Perfiles que puede tener | Alcance |
|---|---|---|
| `axs` | de tipo `axs` | `todas`, o `asignadas` con una lista |
| `clienta` | de tipo `clienta` | siempre `asignadas` |

- "Dueño de Axs" exige alcance `todas`.
- Hoy Fabricio es el único de tipo `axs`. Cada usuaria de una clienta tiene una lista con su
  clienta.
- Queda preparado para alguien de Axs que trabaje solo con algunas clientas, y para una persona
  que trabaje para dos clientas. No hace falta migrar datos cuando eso llegue.
- **Límite conocido:** los perfiles de una persona valen igual en todas sus clientas. Que
  alguien sea "Dueña" en una y "Caja" en otra queda fuera de este proyecto.

En `clientas` entra `maximoDePersonas`, con valor inicial 1. Es el parámetro de cuántas personas
incluye el plan de esa clienta, y lo edita Axs. Cuentan solo las personas de tipo `clienta` que
la tienen asignada; la gente de Axs no cuenta. [Propuesta]

## 6. Reglas del motor

Las seis primeras ya estaban aceptadas en la sección 3.1 del modelo de negocio. El resto son
propuestas.

1. **Los permisos se suman.** No hay permisos de negar.
2. **El aislamiento va aparte y por encima.** El filtro por clienta sale del alcance de la
   persona y nunca mira sus perfiles.
3. **Nadie otorga lo que no tiene.** Al crear o editar un perfil, y al asignar perfiles a una
   persona, los permisos que resultan tienen que estar entre los propios. Lo mismo vale para el
   alcance y para las clientas: nadie da un alcance mayor que el suyo.
4. **Los perfiles dueños no se pueden editar ni quedar sin nadie.** Siempre hay al menos una
   persona con "Dueño de Axs". Una clienta que ya tiene una "Dueña" no puede quedarse sin
   ninguna: no se puede borrar a la última, ni quitarle el perfil, ni quitarle esa clienta. Una
   clienta recién creada todavía no tiene Dueña; la regla vale desde la primera.
5. **La lista de permisos vive en el código.** Los perfiles y las asignaciones, en el panel.
6. **Las clientas asignan perfiles ya armados.** Crear perfiles propios queda para después.
7. **Nadie administra a quien puede más que él.** Para editar, borrar o desbloquear a otra
   persona hace falta el permiso y, además, que todas las clientas de esa persona estén dentro
   del alcance propio y que sus permisos estén entre los propios. La Dueña de una clienta no
   puede tocar a alguien de Axs ni a alguien que también trabaja para otra clienta. Sin esta
   regla, cambiarle la contraseña a una cuenta con más acceso sería una forma de quedarse con
   ese acceso.
8. **Cada persona edita su propio correo y su contraseña.** Editar a otra exige
   `personas.editar`. Hoy una editora puede cambiarle la contraseña a cualquier otra usuaria de
   su clienta: eso se cierra.
9. **Desbloquear una cuenta exige `personas.editar` sobre esa persona.** Hoy lo puede hacer
   cualquiera con sesión.
10. **Nadie suma personas a una clienta por encima de su `maximoDePersonas`.** Con el valor
    inicial, 1, la Dueña está sola y no puede sumar a nadie. Cuando Axs sube el número, la
    Dueña crea a su gente, le asigna perfiles ya armados y la da de baja por su cuenta: es la
    delegación que pide el modelo de negocio. El tope vale también para Axs, que primero lo
    sube.
11. **El primer usuario de una base vacía nace como "Dueño de Axs" con alcance `todas`.** Hoy
    ese alta probablemente falla. Se arregla y se cubre con un test.
12. **Al subir una foto o un video, la persona dice de qué clienta es,** entre las de su
    alcance. Si tiene una sola, se asigna sola, como hoy.
13. **Las operaciones internas dicen quién opera** con un actor de sistema explícito. Reemplaza
    a los dos usuarios falsos con rol de administrador que hoy usan la carga inicial y los
    tests. No se puede activar desde una petición HTTP.

**Borrar una clienta** se comporta como hoy: sus personas quedan sin ninguna clienta asignada y
no pueden hacer nada. La regla 4 no lo impide.

## 7. Cómo se comprueba

Una sola puerta para todo el código:

- `puede(persona, permiso)`: verdadero si alguno de sus perfiles tiene el permiso y, si el
  permiso es de plataforma, su alcance es `todas`.
- `filtroDeClientas(persona)`: sin filtro si su alcance es `todas`; si no, la lista de sus
  clientas.
- Una fábrica de reglas de acceso que combina las dos. Todas las colecciones, los campos, el
  contenido del sitio y los hooks pasan por ahí.

**Las reglas 3, 4, 7 y 10 comparan el antes y el después de un cambio**, así que no caben en
una regla de acceso: van en hooks. Esos hooks corren también cuando el código interno saltea
las reglas de acceso; el único que queda exento es el actor de sistema de la regla 13.

**El contenido del sitio de Sabrina** no tiene un campo de clienta: hoy se ata a la clienta con
identificador `sabrina`. Ese vínculo se mantiene hasta el proyecto 3, que rehace el contenido.

**El panel:** cada colección se oculta del menú si la persona no tiene su permiso de `ver`.
Ocultar es comodidad; la seguridad está en las reglas de acceso, que se comprueban también por
la API. Cada vista propia que se sume después comprueba su permiso ella misma, porque Payload no
lo hace por ellas.

## 8. Registro de cambios

Una colección de solo agregar, que nadie edita ni borra desde el panel ni desde la API.
Anota quién, cuándo y qué en tres casos: se creó, editó o borró un perfil; cambiaron los
perfiles de una persona; cambió su alcance o sus clientas. [Propuesta]

**Por qué:** con permisos granulares, "quién le dio esto a quién" es la pregunta que hay que
poder contestar. El modelo de negocio ya pide registrar los cambios sensibles.

## 9. Migración de lo que hay

- `super_admin` pasa a ser de tipo `axs`, con "Dueño de Axs" y alcance `todas`.
- `tenant_editor` con clienta pasa a ser de tipo `clienta`, con "Dueña" y esa clienta asignada.
  Si una clienta tiene más de una usuaria, todas quedan como "Dueña".
- `tenant_editor` sin clienta queda sin perfiles y sin clientas: no puede hacer nada, igual que
  hoy.
- Una clienta sin usuarias queda sin Dueña, y no es un error.

**Nadie termina pudiendo más que antes.** La "Dueña" tiene en los papeles permisos que hoy una
editora no tiene (crear, borrar y asignar perfiles a personas). Mientras `maximoDePersonas` sea
1 no tienen efecto: no puede crear a nadie, no hay nadie más a quien tocar y no se puede borrar
a sí misma (regla 4). Empiezan a valer cuando Axs sube ese número.

**La excepción:** si una clienta tiene más de una usuaria, quedan como codueñas, y cada una
puede dar de baja a la otra, cosa que hoy no puede. Hoy ninguna clienta está en ese caso.

Se prueba sobre una base armada con el esquema anterior y con usuarios cargados: se corre la
migración y se comprueba, persona por persona, qué puede y qué no.

## 10. Tests

- Los tests de aislamiento que ya existen son la red: siguen pasando sin cambiar lo que
  comprueban, salvo los que fijan un comportamiento que este diseño cambia a propósito. Esos se
  listan uno por uno antes de tocarlos.
- Los nombres de perfil aparecen solo en las fábricas de tests, como hoy los roles.
- Por cada permiso del catálogo, un test generado: sin el permiso se rechaza, con el permiso se
  permite. Un permiso nuevo sin su par de tests hace fallar la suite.
- Cada regla de la sección 6 tiene su test, validado rompiendo la regla a mano.

## 11. Enfoques considerados

- **Catálogo en código, perfiles en base y una sola puerta de comprobación** (elegido). Es lo
  que piden las reglas ya aceptadas, y deja un único lugar para revisar.
- **El plugin oficial de varios inquilinos de Payload** (descartado). Resuelve el aislamiento,
  no los perfiles, y obligaría a rehacer un aislamiento que ya está cubierto por tests. Suma
  una dependencia.
- **Más roles fijos** (descartado por Fabricio al aprobar la sección 3.1).
- **Perfiles distintos por clienta para una misma persona** (postergado). Es el modelo más
  flexible, pero hoy no hay ningún caso que lo pida y complica cada comprobación.

## 12. Fuera de alcance

- Perfiles creados por las clientas.
- Permisos por sección del sitio.
- Perfiles distintos por clienta para una misma persona.
- El panel de parámetros de Axs.
- Verificación en dos pasos al iniciar sesión.

## 13. Qué queda para quien lo construya

- La forma exacta del registro de permisos y de la fábrica de reglas.
- Cómo se cargan los perfiles de la persona en cada petición sin consultar la base de más.
- La forma del actor de sistema.
- GraphQL no está expuesto en este CMS: las personas llegan por la API REST y por las llamadas
  internas.
- Las migraciones: la columna `rol` es un tipo enumerado de PostgreSQL, y pasar de una clienta
  a varias pide una tabla de relaciones.
- El orden de las tareas.

**Orden con el resto del trabajo:** el código arranca cuando cierre la pasarela de reels, porque
toca los mismos archivos. La colección `videos` entra al catálogo desde el primer día.
