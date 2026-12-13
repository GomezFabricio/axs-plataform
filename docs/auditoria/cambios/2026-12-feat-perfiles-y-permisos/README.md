# Perfiles y permisos

**Tipo:** feat
**Estado:** diseño aprobado y plan escrito, con la enmienda de permisos reservados (2026-12-13)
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
