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
