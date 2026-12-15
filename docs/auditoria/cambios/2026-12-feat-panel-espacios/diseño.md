# Diseño: panel por espacios

Escrito el 2026-12-14 sobre Payload 3.93.0. Las marcas: **[Decidido]** lo decidió Fabricio,
**[Propuesta]** lo propone este diseño y espera su aprobación.

## 1. Enfoques considerados

- **Rediseñar sobre Payload** (elegido por Fabricio el 2026-12-14). Navegación, inicio, estilos
  e idioma propios; Payload sigue dando formularios, listas, ingreso, API y las reglas de acceso
  ya construidas.
- **Solo tema, logo e idioma** (descartado): sigue igual de confuso.
- **Panel propio desde cero** (descartado): hay que rehacer y mantener cada pantalla.

Para los espacios se miró también `@payloadcms/plugin-multi-tenant`, que trae selector de
clienta y filtro de listas. **Descartado [Propuesta]:** suma su propio campo de clienta y su
propio control de acceso, que se superponen con el motor de permisos y el aislamiento del
proyecto 2, y por defecto borra los documentos de una clienta cuando se borra la clienta. Lo
que hace falta de él son dos piezas chicas que se construyen aparte (secciones 3 y 4).

## 2. Organización [Decidido]

| Espacio | Quién lo ve | Menú |
|---|---|---|
| Axs | Personas de tipo `axs` | Inicio, Clientas; "Accesos": Personas, Perfiles, Registro de cambios |
| Una clienta | Las personas de esa clienta, y las de Axs que la eligen | Resumen, Sitio, Fotos y videos, Equipo, Ver el sitio |

- La clienta no ve el selector: tiene un solo espacio. Una persona de clienta con varias
  clientas en su alcance sí lo ve, con sus clientas.
- Cuando alguien de Axs está en el espacio de una clienta, el menú muestra "Estás en el espacio
  de <clienta>" con un botón para salir.
- Cada ítem del menú aparece solo si la persona tiene el permiso de ver ese módulo. El menú no
  decide nada de seguridad: solo deja de ofrecer lo que la API rechazaría.

## 3. Cómo se elige el espacio [Propuesta]

- El espacio elegido se guarda como **preferencia de la persona** (preferencias de Payload), así
  se mantiene entre sesiones y dispositivos.
- Se valida en el servidor en cada pedido: si la clienta elegida ya no está en el alcance de la
  persona, se ignora y se usa el primer espacio que le corresponda.

## 4. Cómo se filtran las listas [Propuesta]

- Cada colección con datos de clienta (`medios`, `videos`, y lo que sume el proyecto 3) usa
  `admin.baseFilter` de Payload 3.93, que recibe el `req` y devuelve un `where`. Lo arma una
  sola función, `filtroDelEspacio(req)`, que lee el espacio elegido y devuelve
  `{ clienta: { equals: <id> } }`.
- `baseFilter` filtra la lista y los selectores de relación del editor. **No es seguridad:** las
  reglas de acceso del proyecto 2 se aplican igual. Un test lo fija: con el filtro apagado, una
  persona sigue sin ver lo de otra clienta.
- Al crear un archivo dentro de un espacio, la clienta se completa sola con la del espacio, con
  la regla que ya existe para quien tiene una sola clienta.

## 5. Biblioteca de fotos y videos [Propuesta]

- Las colecciones `medios` y `videos` **siguen separadas** en la base: tienen reglas distintas
  (formatos, tope, carpeta) y ya están probadas.
- La pantalla "Fotos y videos" es una vista propia del panel que lista las dos, con filtro Todo,
  Fotos y Videos, y dice dónde está en uso cada archivo.

## 6. Contraseña provisoria [Decidido el qué; Propuesta el cómo]

Pedido de Fabricio (2026-12-14): poder restablecerle la contraseña a alguien desde el panel, y
que al ingresar tenga que cambiarla.

- **Quién puede:** quien hoy puede cambiarle la contraseña a esa persona (`personas.editar` y la
  regla 7: nadie toca a quien puede más). No cambia ninguna regla de permisos.
- **Qué pasa al restablecer:**
  1. El servidor genera una contraseña provisoria legible (tres partes, por ejemplo
     `jazmin-4827-rio`) y la muestra **una sola vez** a quien restableció.
  2. Guarda en la persona `debeCambiarClave` y `vencimientoDeClaveProvisoria` (24 horas, como
     parámetro).
  3. Cierra todas las sesiones de esa persona.
  4. Lo anota en el registro de cambios, sin la contraseña.
- **Al ingresar con la provisoria:** el servidor rechaza cualquier pedido que no sea elegir la
  contraseña nueva o salir. No alcanza con esconder pantallas: la API también lo exige. La
  nueva tiene que tener al menos 10 caracteres y ser distinta de la provisoria.
- **Vencida:** la provisoria deja de servir y hay que restablecer de nuevo.
- **El dueño que olvida la suya:** nadie puede más que él, así que nadie se la restablece desde
  el panel. Hasta que exista el envío de correos, se resuelve con un comando de servidor
  (`permisos:clave-provisoria -- --correo <correo>`), que hace lo mismo y la imprime.

## 7. Idioma y marca [Propuesta]

- `i18n` con español como único idioma del panel (`@payloadcms/translations`, la misma versión
  de Payload), más los textos propios, todos en español.
- Logo e ícono propios en el ingreso y el menú. El verde petróleo y la fuente Onest son
  provisorios hasta que exista la marca de Axs.

## 8. Lo que queda para el plan

- Qué componentes de Payload se reemplazan (`Nav`, `views.dashboard`, `graphics`) y cuáles se
  estilan con variables CSS.
- La tabla de permisos como campo propio en `perfiles`, que sigue guardando la misma lista de
  claves (no cambia el esquema).
- Tests: filtro por espacio que no reemplaza al acceso, contraseña provisoria de punta a punta,
  menú que oculta lo que no se puede ver.
