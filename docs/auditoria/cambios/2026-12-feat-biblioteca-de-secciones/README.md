# Biblioteca de secciones

**Tipo:** feat
**Estado:** construido y revisado (tareas 0 a 21, 2026-12-18); falta el visto bueno de Fabricio a las capturas y a lo
marcado «a confirmar» (ver `## Cierre`). Fase 1 cerrada el 2026-12-17. Diseño escrito (2026-12-13); plan puesto al día el 2026-12-17
(27 tareas)
**Nivel de ceremonia:** Completo
**Estructural:** true (cambia el modelo de contenido del CMS, el contrato de la API y la forma
de armar los sitios)
**Rama:** `feat/biblioteca-de-secciones`, desde la punta de `feat/panel-espacios` (`4fc7b4e`), que
ya trae perfiles y permisos y la parte 1 del panel. Será el PR 7 de una cadena (los PR 1 a 6 están
abiertos, con el CI en verde) y se abre contra `feat/panel-espacios`.
**Áreas afectadas:** `packages/secciones/` (nuevo), `packages/cms-client/`,
`apps/cms/src/collections/`, `apps/cms/src/globals/`, `apps/cms/src/secciones/` (nuevo),
`apps/cms/src/app/api/sitios/`, `apps/cms/src/permisos/`, `apps/cms/src/panel/`,
`apps/cms/src/claves/`, `apps/cms/src/seed/`,
`apps/cms/src/migrations/`, `apps/cms/tests/`, `sites/influencers/sabrina/`,
`docs/arquitectura/`, `docs/anti-ia-principios.md`

---

## Qué

Convertir el contenido del sitio en una lista ordenada de secciones con variantes, más los
ajustes del sitio (paleta, estilo de animación, bandera de descuento, SEO). Sumar borrador,
vista previa, publicación y vuelta a una versión anterior. Rehacer el sitio de Sabrina encima,
sin que el público note la diferencia. Es el proyecto 3 del orden de
`docs/modelo-de-negocio.md`.

## Por qué

- El modelo de negocio le da a la clienta el poder de elegir variante, orden, paleta y estilo de
  animación entre opciones ya diseñadas. Hoy el orden y la presencia de cada sección son código.
- Hoy el contenido vive en un global único, `sitio-sabrina`: una clienta nueva pide código y una
  migración. El alta sola (proyecto 6) necesita que un sitio sea un dato.
- Los moldes por rubro (proyecto 4, y después perfumerías) se arman con las secciones de esta
  biblioteca. Si las secciones no se comparten como código, cada molde las rehace.
- De paso se cierran combinaciones que el panel ya permite y que hoy se ven rotas: un segundo
  testimonio destacado desaparece de la página, un ícono mal escrito no se ve, un enlace de redes
  no se valida.

## Alcance

**Entra:** el paquete compartido de secciones con su renderizador, las paletas y los estilos de
animación; la colección `sitios` con sus secciones en bloques; los moldes declarados en código;
el molde propio de Sabrina; una segunda variante de preguntas frecuentes; una paleta alternativa
para Sabrina; la bandera de descuento; el SEO editable; la acción de una sección; borrador,
vista previa, publicación y versiones; el permiso `sitio.publicar`; la mudanza del contenido de
Sabrina en cuatro pasos; los tests del paquete y del sitio; el ADR que reemplaza al ADR-002; la
separación de las reglas anti-IA generales y las propias de Sabrina. Y la parte 2 del panel por
espacios, con los pedidos de Fabricio del 15 y del 17 de diciembre: el editor del sitio en
pestañas con el sitio al costado que cambia mientras se escribe, paletas e íconos que se eligen
viéndolos, enlaces libres en el pie, miniaturas de los videos, el mínimo de 10 caracteres de la
contraseña por todos los caminos, y el menú, el resumen y la biblioteca del panel leyendo el sitio
de la colección.

**No entra:** la aplicación de sitios genéricos, los moldes de otros rubros, la cantidad de
lugares por molde, los precios promocionales, las secciones de lujo, el estilo `expresiva`, los
permisos por sección, el envío real del formulario de contacto y los módulos de tienda y turnos.

## Documentos

- `diseño.md`: el diseño (la sección 22 suma lo que entró el 2026-12-17).
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan, en dos fases; la fase 1 (tareas 0 a 12) se puede fusionar sola.
- Fuera de git: el preflight del plan, con las preguntas para Fabricio, en
  `.superpowers/sdd/tareas-2026-12-feat-biblioteca-de-secciones/preflight.md`.

## Parámetros

Este cambio no suma parámetros editables. El tope de reels (8) sigue siendo una constante a la
espera del panel de parámetros, como dejó la pasarela de reels. Ver `diseño.md`, sección 16,
sobre las paletas.

## Riesgos

- **Aislamiento:** una colección nueva con versiones abre caminos de lectura que hoy no existen.
  Payload deja leer las versiones a cualquiera con sesión si no se le pone una regla.
- **Datos:** el contenido real de Sabrina se muda de modelo. Se hace en cuatro pasos y se prueba
  primero sobre una base con contenido cargado.
- **Lo que ve el público:** el sitio se rehace por dentro y tiene que verse igual. Se compara con
  capturas antes y después.
- **La vista al costado:** arma contenido con datos que manda el navegador. Nunca usa un archivo de
  otro cliente, saca el cliente y el molde de lo guardado y pide el mismo token que la vista previa.
- **El ingreso:** el mínimo de la contraseña toca crear, editar y restablecer personas.

---

## Cierre de la fase 1

La fase 1 (tareas 0 a 12) se puede fusionar sola: el modelo nuevo convive con el viejo y el sitio de
Sabrina sigue igual para el público. El último commit de código de la fase 1 es `c0bafbd` (lo que
sigue son documentos).

**Qué hay al cerrar la fase 1.** La contraseña de 10 caracteres vale por todos los caminos; la
colección `sitios` con borrador, versiones y todas sus reglas; el permiso `sitio.publicar`; el
endpoint nuevo `/api/sitios/<slug>/contenido`; la copia `sitios:copiar`; el endpoint viejo
`/api/sitios/sabrina` armado desde `sitios` por un adaptador; el global `sitio-sabrina` oculto y de
solo lectura; y el menú, el resumen y la biblioteca del panel leyendo el sitio de la colección (la
clienta lo edita con el formulario de Payload, todavía sin pestañas).

### Orden de despliegue (una base que manejan las migraciones: staging o producción)

Condición previa: los PR 1 a 6 de la cadena ya están desplegados (esta rama se apoya en ellos; las
migraciones de perfiles, por ejemplo, no solo suman). Con eso hecho:

1. Respaldo de la base.
2. `payload migrate` con `NODE_ENV=production`. Las tres migraciones de este cambio (`sitios`,
   `permiso_sitio_publicar`, `datos_sitio_publicar`) solo suman: crean tablas y un valor de un tipo
   enumerado, y la de datos le da `sitio.publicar` a todo perfil con `sitio.editar`. El código viejo
   puede seguir sirviendo mientras tanto.
3. `sitios:copiar` con la base y `PAYLOAD_SECRET` en el entorno del comando (la línea exacta está en la
   cabecera de `apps/cms/src/scripts/copiar.ts`). Tiene que decir «Copiado: el sitio de Sabrina quedó
   publicado» o «ya tiene su sitio». **Si dice que se detuvo, no se hace el paso 4:** la copia no
   escribió nada. En producción el código viejo sigue sirviendo durante este paso y su panel todavía
   edita el global `sitio-sabrina`: se corrige ahí lo que el mensaje nombra (un texto más largo que su
   máximo, un acento que no es el de ninguna paleta, algo obligatorio vacío, un ícono fuera de la
   lista) y se vuelve a correr. El código nuevo no puede hacerlo: oculta el global y lo deja de solo
   lectura. Antes del paso 4, mirar que el cliente de Sabrina tenga su dominio cargado (en Clientes): la copia no lo pone,
   y sin dominio `urlDelSitio` sale `null` y el sitio queda sin canónico ni mapa del sitio (en la copia de `axs_cms` de la
   tarea 21 estaba vacío y `/contenido` lo dio así).
4. Recién ahora, levantar el código nuevo. **El sitio de Sabrina de la tarea 13 (`33552a6` o posterior) sale junto con, o antes que,
   el CMS que quita la regla transitoria de D78 (`2de3b4f`):** un sitio anterior sigue leyendo `/api/sitios/sabrina` y, si la clienta
   oculta una sección, el adaptador la sirve como un bloque vacío (D84). **Si el código nuevo sirve `/api/sitios/sabrina` antes de la
   copia, responde 404** (DP19: no hay sitio publicado en `sitios`) y el sitio público de Sabrina no
   puede armarse.

**Volver atrás en producción:** volver al código anterior alcanza. Se probó el 2026-12-17 sobre una
copia: el código viejo, sin `push`, lee y guarda un perfil que ya tiene `sitio.publicar`, aun con ese
valor en el tipo enumerado de la base; no hace falta deshacer las migraciones. El global no se tocó, y por eso
**todo lo que se editó y publicó en `sitios` mientras servía el código nuevo deja de verse**: el código viejo
sirve el global, que no recibió esos cambios. Si se vuelve atrás después de que la clienta publicó algo, ese
contenido hay que pasarlo a mano al global (en el panel viejo) o esperar a volver a subir.

### La base local (`axs_cms`, la que maneja `push`)

Es la sección 14 del diseño (`diseño.md`, «La base de Fabricio», pasos 0 a 5); este es el mismo orden
para escribirlo corrido, con lo que se ensayó el 2026-12-17 sobre una copia de `axs_cms`:

0. **Antes que nada.** Si la base todavía tiene el modelo anterior (la columna `rol` en `usuarios`, sin
   la tabla `perfiles`), primero los pasos 0 a 5 de la cabecera de `apps/cms/src/scripts/quitar.ts`
   (`permisos:quitar-modelo-anterior` y `permisos:adoptar`) y los de «Para pasar tu entorno local» de
   `docs/auditoria/cambios/2026-12-feat-panel-espacios/README.md`. Con la copia de `axs_cms`, después
   de esos pasos `push` creó las tablas de `sitios` sin hacer ninguna pregunta.
1. **Respaldo, y comprobar que no está vacío:**
   `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-secciones.dump` y
   `ls -l ~/axs_cms-antes-de-secciones.dump` (el tamaño tiene que ser mayor que 0).
2. **Levantar el código de esta rama para que `push` cree las tablas:** `pnpm --filter @axs/cms dev`,
   abrir el panel una vez y cortar con Ctrl+C. **Si Payload pregunta algo sobre el esquema («created or
   renamed» o «Accept warnings»), apretar Ctrl+C y no responder nunca:** la base queda como estaba y
   quiere decir que falta un paso del 0.
3. **Copiar,** con la base en el entorno del comando (la línea de la cabecera de `copiar.ts`):
   `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar`.
   Lo que prueba que copió es el texto («Copiado: ...» o «ya tiene su sitio»), no el código de salida: Ctrl+C
   en «Accept warnings» también sale con 0 y no copia nada. Mirar la línea «Base: ...» antes de seguir: una
   base exportada hace mucho en la terminal también vale. **Si se detuvo,** el contenido del global es lo que
   hay que corregir y esta rama no lo permite (el global está oculto y de solo lectura); y volver a levantar
   `feat/panel-espacios` sobre una base que ya tiene las tablas de `sitios` no sirve (su `push` avisa de
   pérdida de datos: «Accept warnings», que no se acepta nunca; se probó). Lo que sirve es la vuelta atrás de
   la cabecera de `quitar.ts`: restaurar el respaldo del paso 1, levantar `feat/panel-espacios`, corregir el
   texto en su panel, volver a esta rama y repetir desde el paso 2.
4. **Cargar el dominio de Sabrina** en su cliente (en Clientes) si está vacío: lo usa el SEO y el enlace «Ver
   el sitio». En la copia de `axs_cms` estaba vacío.
5. **Mirar** `http://localhost:3001/api/sitios/sabrina/contenido` (tiene que dar las secciones de Sabrina y la
   paleta) y el sitio en local. En la copia, `axs_cms` no tiene reels, así que la sección de reels queda
   oculta y la página no la dibuja, como hoy.
6. **Los perfiles que ya existían.** `push` no corre la migración de datos de `sitio.publicar`: un perfil que
   ya tenía permiso de editar el sitio no recibe el de publicar solo. Para ver cuáles son: en el panel, Accesos,
   Perfiles, abrir cada perfil y mirar la fila «Contenido del sitio»: si «Editar» está tildado y «Publicar» no,
   tildar «Publicar». Los tres perfiles que crea `permisos:adoptar` y la Titular ya lo tienen.

   **Volver al código anterior con esta base:** la forma de hacerlo es restaurar el respaldo del paso 1 (la
   vuelta atrás de la cabecera de `quitar.ts`); con eso la base vuelve a no tener ni las tablas de `sitios` ni
   el permiso, y no hace falta nada más. Sin restaurar, el código anterior (`feat/panel-espacios`) no arranca:
   su `push` quiere borrar las tablas de `sitios` y pregunta «DATA LOSS WARNING / Accept warnings», que el
   paso 2 manda no aceptar nunca. Solo quien acepta a sabiendas perder las tablas de `sitios` tiene esta
   alternativa: antes de levantar el código anterior, quitar el permiso de las filas, porque `push` tampoco
   puede convertir la columna mientras una fila guarde `sitio.publicar` (se probó):
   `docker exec cms-postgres-1 psql -U axs -d axs_cms -c "DELETE FROM perfiles_permisos WHERE value = 'sitio.publicar';"`
7. **Volver al contenido de referencia con `cms:seed`** (así era hasta la tarea 19; desde ella la carga reinicia el
   sitio, ver «Quitar lo viejo» más abajo): no reiniciaba el sitio. Si
   Sabrina ya tiene su sitio en `sitios`, la carga responde que existe y lo deja como está. Para empezar de
   cero, borrar antes ese sitio (en el panel, como Axs, o `DELETE /api/sitios/<id>`) y recién después correr
   `pnpm --filter @axs/cms cms:seed`.
8. `PAYLOAD_SERVER_URL` tiene que ser el origen del panel tal como se abre en el navegador (el mismo aviso
   del panel por espacios). El paso 6 del diseño (aceptar en `push` el borrado de las tablas del global) es de
   la fase 2: no se acepta todavía.

### Para que Fabricio confirme

Decisiones marcadas «a confirmar por Fabricio» (o decididas por el orquestador en este cambio) de D59 a
D82, la que más cambia lo que se puede hacer primero:

1. **Despublicar solo se hace pidiéndolo, para toda persona, y solo lo pide Axs** (D70). Ninguna operación
   baja el sitio sin que se lo haya pedido, ni siquiera la de Axs o la del sistema: lo que lo bajaría sin
   decirlo se rechaza con un mensaje que explica cómo guardar un borrador.
2. **Hasta la tarea 13, el sitio de Sabrina solo se publica con todas sus secciones, visibles y en su orden**
   (D78; reemplaza la propuesta de D75 de dejar un bloque vacío). Ocultar, quitar o reordenar se puede en un
   borrador pero no se publica. La bandera, el SEO, las etiquetas del formulario, la paleta y el estilo de
   animación se pueden editar y publicar en la fase 1 sin efecto en el sitio público.
3. **Una acción de tipo «Enlace» sin dirección ya no se guarda, ni como borrador** (D79, la regla 8 más
   estricta): quien elige «Enlace» y todavía no escribió la dirección no puede guardar a medias.
4. **La copia se detiene en lugar de acortar** (D73): si un texto de Sabrina es más largo que el máximo de su
   campo, o si el acento guardado no coincide con ninguna paleta, `sitios:copiar` no copia nada y dice qué
   corregir. Decide qué pasa en producción si el contenido real no es el de referencia.
5. **El criterio para comparar capturas de las tareas 13 a 21** (D80 y D82): en vez de cero píxeles distintos contra
   una sola captura de referencia (que este navegador no puede dar, porque dos capturas del mismo código
   difieren), se miden varias capturas del punto de partida y una rama pasa si alguna captura suya es idéntica
   a alguna del punto de partida o queda dentro del ruido medido. Cambia un procedimiento obligatorio del plan, y
   su paso 0 es corregir el zoom del 90 % del navegador de la herramienta: hoy las capturas «1440» y «390» tienen
   1600 y 433 px de ancho.
6. **Quién puede publicar se decide después del permiso de editar** (D72): quien no puede tocar el sitio recibe
   siempre el mismo 403 genérico y nunca sabe, por el mensaje, si un sitio ajeno está publicado.
7. **El cliente y el molde de un sitio solo cambian en un guardado publicado, nunca en un borrador** (D64), y
   **restaurar una versión como borrador cuenta como guardar un borrador** (D66): para que el sitio no tenga
   dos dueños a la vez.
8. **Las paletas se escriben por su base y `armarPaleta` deriva 36 de los 76 tokens** (D61; `tinteDeSombra` es
   una entrada de la base). No cambia nada que se vea hoy; fija cómo se escribe toda paleta nueva, incluidas las
   oscuras de los proyectos siguientes.

**Abierto, para Fabricio** (no está decidido por nadie; el registro los deja como preguntas):

- D71: un sitio publicado sigue sirviéndose aunque su cliente se dé de baja (`estaActiva`); la ruta vieja tampoco
  lo mira.
- D74 (2): el dueño de un archivo que un sitio publicado usa todavía se puede cambiar; el endpoint ya no sirve
  un archivo que no es del cliente del sitio, pero nada impide el cambio de dueño.
- D66: un hueco latente si algún día se monta GraphQL (restaurar como borrador por GraphQL pasa `draft` como
  argumento y el hook no lo ve); hay que cambiar la comprobación o apagar GraphQL antes de montarlo.
- D76: `permisos:adoptar` y `permisos:quitar-modelo-anterior` siguen tomando la base del `.env` si no la reciben
  en la línea (solo `sitios:copiar` se niega); en la base local es lo que se espera, en otra puede sorprender.

Fuera de lo que decidió Axs queda un hallazgo (D70): volver a aplicar todas las migraciones después de
`payload migrate:down` de toda la tanda falla porque el `down()` de la migración base no suelta un tipo
enumerado. Es anterior a este cambio y no afecta al despliegue hacia adelante.

### Lo verificado y lo diferido de la fase 1

**Lo verificado** (D79 y D81 de `decisiones.md`): la suite completa, el tipado, el lint y el build del CMS; la
copia del desarrollador sobre una copia de `axs_cms` (el `push`, `sitios:copiar` y los dos endpoints); el
panel en un navegador, como Axs, como la Titular y como la Editora; las capturas del sitio, píxel a píxel, contra
el punto de partida (cada captura de la rama coincide con una del punto de partida); y las reglas de las tareas 0 y
4 a 11b rotas una por una (70 roturas) y vistas fallar en la suite.

**Lo diferido o no comprobado:**

- Los asuntos abiertos de arriba (D71, D74 (2), D66, D76).
- El error de React #418 (hidratación) en la consola del panel: no se comparó con el punto de partida; el del sitio
  sí es igual en el punto de partida y en la rama.
- `sitios:copiar` solo corrió sobre una copia local, nunca sobre contenido de producción.
- Las capturas que la herramienta de navegador llama «1440» y «390» tienen en realidad 1600 y 433 px de ancho
  (el navegador renderiza a un 90 %: `window.innerWidth` da 1600 con la ventana en 1440). No hay desborde horizontal
  de la página pública (`scrollWidth` = `clientWidth` = 1600 y 433), así que no es un defecto del sitio; sí es un
  defecto del procedimiento: lo que se compara a «1440» se ve con el ancho de 1600. Queda como ticket del
  procedimiento de capturas (D81).
- La fase 2: el sitio sobre el contrato nuevo, `packages/secciones`, la vista previa, el editor en pestañas y
  quitar lo viejo.

---

## Quitar lo viejo (tarea 19)

Se van el global `sitio-sabrina` (sus 13 tablas y su tipo enumerado), la columna `clientas.theme` (nadie la leía), la ruta
`/api/sitios/sabrina` con el adaptador al contrato viejo, `SitioSabrinaSchema` y los demás esquemas de sección del contrato
viejo, `obtenerSitioSabrina`, el fixture `sitioSabrina` y la copia `sitios:copiar`. Lo hace la migración
`20261217_230302_quitar_sitio_sabrina`, que **se niega** si el global tiene contenido y el cliente `sabrina` no tiene ningún
sitio en `sitios` (no se corrió la copia), con el mensaje `El contenido del sitio de Sabrina no se copió a la colección de
sitios. Correr sitios:copiar con el código anterior antes de esta migración.`, y en ese caso no suelta nada. «El código
anterior» es el commit anterior al de esta tarea (`refactor: quitar el global de Sabrina, su endpoint y el contrato viejo`),
`60ece82`:
es el último que trae la copia, y su cabecera de `apps/cms/src/scripts/copiar.ts` tiene la línea exacta.

Desde acá **`/api/sitios/sabrina` es la API de Payload** (un sitio con id «sabrina»): sin sesión responde 403 y nunca sirve
contenido. Un sitio de Sabrina anterior a la tarea 13 (`33552a6`) no puede armarse con este CMS.

### Orden de despliegue (staging o producción)

Condición previa, en los dos caminos: **el código anterior a esta tarea (`60ece82`) ya está desplegado y migrado** (su
`payload migrate` corrió y aplicó `20261217_084743_textos_de_reels` y `20261217_222736_miniatura_de_videos`, que son
posteriores al cierre de la fase 1), y su `sitios:copiar` dijo «Copiado» o «ya tiene su sitio». Si producción está en la
fase 1 o antes, primero se despliega `60ece82` con los pasos 1 a 4 del orden de la fase 1. Sin esto, el paso 3 de abajo
aplicaría esas dos migraciones en la misma tanda que la de esta tarea, y volver atrás con `migrate:down` se las llevaría
también (ver «Volver atrás»). Se comprueba con `payload migrate:status` (con `NODE_ENV=production` y la base en la línea):
la única pendiente tiene que ser `20261217_230302_quitar_sitio_sabrina`.

**La negativa de la migración mira si Sabrina tiene un sitio, no qué tiene adentro.** Antes del paso 3 hay que confirmar que
el sitio de Sabrina en `sitios` tiene su contenido real (el que dejó `sitios:copiar`, más lo que se editó después), no uno
creado a mano en el panel o por una carga de prueba: se mira `/api/sitios/sabrina/contenido` contra el sitio público. Y **no
se corre `cms:seed` con este código antes de migrar**: crearía el sitio de Sabrina con el contenido de referencia, la negativa
dejaría pasar la migración y el contenido real del global se perdería (solo quedaría en el respaldo). Con `NODE_ENV=production`
el comando se niega solo: sale con 1 y un mensaje, sin conectarse a la base, salvo que se le pase `-- --forzar`
(`seed/barreraDeProduccion.ts`, D112). En producción no se le pasa.

1. Respaldo de la base.
2. El sitio de Sabrina de la tarea 13 o posterior (lee `/api/sitios/<slug>/contenido`) ya sirviendo, antes o junto con este
   CMS. **Antes de levantar el sitio y el CMS nuevos, los registros no guardan el token de la vista previa:** las direcciones
   `/vista-previa?token=...` y `/vista-previa/en-vivo?token=...` del sitio llevan el token en el query string (vive 10 minutos
   y 120, y abre el borrador de quien lo pidió), y `/api/sitios/<slug>/abrir-vista-previa` del CMS responde con esa dirección
   en `Location`. En el proxy, el balanceador o la plataforma que sirve el sitio y el CMS, los registros de acceso de
   `/vista-previa/*` se configuran sin el query string (y sin la cabecera `Location`). Es configuración del despliegue: el
   código no lo puede hacer (tarea 21, D105).
3. `payload migrate` con `NODE_ENV=production` y este código. Si responde con el mensaje de arriba, la migración no se aplicó
   y el código anterior sigue sirviendo sin cambios: se corre `sitios:copiar` con `60ece82` (la línea de su `copiar.ts`, con
   la base y `PAYLOAD_SECRET` en la línea), se mira que diga «Copiado» o «ya tiene su sitio», y se vuelve a correr
   `payload migrate` con este código. Con la condición previa cumplida, esta migración queda sola en su tanda de
   `payload_migrations` (importa para volver atrás).
4. Levantar el código nuevo enseguida.

**La ventana entre el paso 3 y el 4.** Apenas se aplica la migración, el CMS anterior que siga corriendo falla en toda lectura
de clientes (`column "theme" does not exist`), `/api/sitios/<slug>/contenido` incluido, así que el sitio público no puede
regenerar sus páginas hasta que arranque el CMS nuevo. Para achicarla: frenar el CMS anterior, correr el paso 3 y arrancar
el nuevo, uno detrás del otro (la migración tarda menos de un segundo en las bases de prueba); o correr `payload migrate`
como primer paso del arranque del CMS nuevo, así el anterior se reemplaza en el mismo momento. Si la migración se niega, se
vuelve a arrancar el CMS anterior tal como estaba: la base no cambió. No se probó qué muestra el sitio público durante la
ventana (su caché de 60 segundos puede seguir sirviendo la página de antes).

**Volver atrás.** El código anterior a esta tarea no arranca sobre la base migrada: toda lectura de clientes falla con
`column "theme" does not exist` (probado). Antes de levantarlo, con este código:

1. `payload migrate:status` (con `NODE_ENV=production` y la base en la línea): `20261217_230302_quitar_sitio_sabrina` tiene
   que ser la única migración de la última tanda. **`payload migrate:down` revierte la tanda entera**, no una migración: si
   esta compartiera tanda con otras (por ejemplo, si se migró todo de una vez sobre una base vacía), revertiría también esas,
   y la de las miniaturas de los videos o la del texto del enlace de los reels perderían lo que guardan. En ese caso no se
   usa `migrate:down`: se restaura el respaldo del paso 1.
2. `payload migrate:down`: rearma las tablas del global, su tipo enumerado y la columna `theme`, **vacías**. Payload 3.93
   escribe «Rolling back batch N consisting of M migration(s)» aunque revierta una sola: M es la cantidad de migraciones
   aplicadas en todas las tandas (`existingMigrations.length` en `migrateDown.js`), no la de la tanda que revierte; lo que
   vale son las líneas «Migrating down» que siguen (en la tarea 21, una sola). El contenido del
   global y lo que guardara `theme` no vuelven (están en el respaldo); el código anterior a esta tarea no los necesita: lo que
   sirve sale de `sitios`, que la migración no toca. Se probó con el código de `27b29aa` (lo que le sigue hasta `60ece82`
   solo toca las miniaturas de los videos) sobre una base migrada en dos tandas y revertida: `migrate:down` revirtió
   solo esta migración, la ruta vieja respondió 200 con el contenido del sitio y el global, vacío, 403 sin sesión.
3. Levantar el código anterior. Volver más atrás (a un código que servía desde el global, antes de la fase 1) pide restaurar
   el respaldo.

### La base local (`axs_cms`, la que maneja `push`)

Condición previa: los pasos 0 a 6 de «La base local» de la fase 1 ya hechos con el código anterior a esta tarea, es decir,
Sabrina ya tiene su sitio en `sitios` (se ve en el panel, en «Mi sitio», o en
`http://localhost:3001/api/sitios/sabrina/contenido`). Esta rama ya no trae la copia: si falta, se hace antes con el código
anterior.

1. **Respaldo, y comprobar que no está vacío:**
   `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-quitar-el-global.dump` y
   `ls -l ~/axs_cms-antes-de-quitar-el-global.dump`.
2. **Levantar este código:** `pnpm --filter @axs/cms dev`. `push` no corre la negativa de la migración: pregunta antes de
   borrar. Se probó sobre una copia y lista una línea por tabla del global (`You're about to delete sitio_sabrina_hero_escenas
   table with 3 items`, ...) y `You're about to delete theme column in clientas table with 1 items`, después «DATA LOSS
   WARNING» y «Accept warnings and push schema to database? (y/N)». **Aceptar solo si la lista nombra únicamente tablas
   `sitio_sabrina...` y la columna `theme`, y si Sabrina ya tiene su sitio (la condición previa).** Si nombra otra cosa, o si
   no se está seguro, Ctrl+C: la base queda como estaba.
3. **Volver al contenido de referencia, si se quiere:** `cms:seed` ahora **reinicia** el sitio de Sabrina: lo vuelve a dejar
   publicado con el contenido de referencia (`cargarContenidoDeSabrina`, por los mismos hooks que cualquier guardado), aunque
   tenga cambios en el panel o un borrador más nuevo, y vacía lo que la referencia deja vacío (la bandera, la foto para
   compartir). Las versiones anteriores quedan y se pueden restaurar. Ya no hace falta borrar el sitio antes. Si el cliente
   no tiene dominio, le pone `sabrinabaez.com.ar`. Con `NODE_ENV=production` se niega (sale con 1 y dice por qué, sin
   tocar la base) salvo con `pnpm --filter @axs/cms cms:seed -- --forzar`: el `--` hace falta para que `payload run` le
   pase la opción. En la base local, que corre en desarrollo, no cambia nada.

**Volver al código anterior con esta base:** restaurar el respaldo del paso 1. Sin restaurar, el `push` del código anterior
tendría que volver a crear las tablas del global y la columna `theme`, vacías (no se probó).

### Para la tarea 20

El ADR-001 (la ruta vieja), el ADR-002 (el global) y `docs/arquitectura/overview.md` todavía nombran el global, la ruta
`/api/sitios/sabrina`, `SitioSabrinaSchema` y `obtenerSitioSabrina`; los pone al día la tarea 20 (nota en su sección de
`tareas.md`). `stack.md`, `config/modulos-transversales.yaml` y `docs/esquema.sql` ya están al día.

---

## Cierre

Construido y revisado el 2026-12-18; falta el visto bueno de Fabricio a las capturas y a lo marcado «a confirmar». Rama local
`feat/biblioteca-de-secciones` (sin subir; la fase 1 ya está en el PR 7). El último commit de código es `5334fdc`; los
documentos de la revisión final llegan hasta `9e928b9` y este cierre va encima. La revisión final de la rama entera (dos revisores
sobre mitades disjuntas, `4fc7b4e..87c9aa2`) pidió una sola tanda de arreglos (`87c9aa2..9e928b9`, D107 a D112) y su re-revisión
acotada la dio por resuelta, sin hallazgos Critical ni Important nuevos. No se encontró ninguna fuga de datos entre clientes.

### Lo verificado

- **La suite, el tipado y el lint sobre la rama final:** `pnpm test` con salida 0 y sin «Errors» ni «Unhandled» (cms-client 74 tests,
  secciones 130, sabrina 155, cms 2191 en 110 archivos), `pnpm typecheck` y `pnpm lint` sin errores ni avisos.
- **Los pasos del desarrollador, camino `push`** (tarea 21, paso 1, D105): el código de la fase 1 (`c0bafbd`) creó las tablas de `sitios`
  sin preguntar nada, `sitios:copiar` copió a Sabrina, y con el código final `push` preguntó por exactamente las tablas `sitio_sabrina*` y la
  columna `theme`. El endpoint `/contenido` quedó idéntico campo por campo antes y después, y el sitio dio 0 píxeles distintos a 1440 y a 390.
- **El camino de las migraciones** (paso 2): el orden de despliegue del README sobre una base pasada a historial; la migración de quitar
  el global se niega sin la copia y deja las 13 tablas; con la copia pasa sola en su tanda; `migrate:down` revierte solo esa migración y
  rearma las tablas vacías; volver a aplicar pasa.
- **Lo que ve el público no cambió:** `compararCapturas --veredicto` da «Pasa» a 1440 y a 390 contra el punto de partida (D80), en la
  tarea 21 y otra vez después de la tanda de la revisión final. Las variantes (paleta Frambuesa, preguntas abiertas, `sin-animacion`)
  salen idénticas a las que se capturaron para aprobar.
- **DP22:** con 121 campos de texto llenos hasta su máximo, con las dos paletas, a 1440 y a 390, nada se sale de la ventana ni queda
  recortado. No se bajó ningún máximo.
- **El panel en un navegador** (Chromium de Playwright, a 1280 y a 390): como el Dueño de Axs y como una persona de Sabrina sin permiso
  de publicar. Escribir y ver el sitio al costado sin guardar, elegir paleta, sumar un enlace con ícono, miniaturas de video, guardar
  borrador, vista previa en una pestaña con avisos, publicar, volver a una versión, despublicar y volver a publicar, y el rechazo de
  una contraseña de 9 caracteres. Las cinco pestañas a 390 no desbordan.
- **Otro origen:** la vista al costado no se puede enmarcar desde un sitio ajeno (`frame-ancestors`) y ignora un `postMessage` de otro origen.
- **Las reglas rotas a propósito** (D22 de `2026-11-test-cms-suite`): 139 roturas de las tareas 0 y 4 a 19, cada una sobre una copia y
  vista fallar en la suite. Dos no las notaba nadie (la vista al costado desde Axs y el prefijo de la miniatura) y quedaron con test;
  cinco barreras repetidas recibieron su test aislado y una (17c.4) quedó como excepción documentada (la ata el tipado, D106).
- **La imagen del sitio:** `docker build` del sitio falla sin `packages/secciones` y construye con el arreglo; el contenedor sirvió la
  portada con sus 12 secciones (D107). Un test del `Dockerfile` ata cada paquete del que depende el sitio.
- **Aislamiento entre clientes de punta a punta:** cada lectura, escritura, versión, vista previa y archivo del sitio se decide por cliente
  (lo confirmó la revisión final, sin hallazgos).

### Lo no verificado

- **Safari.** En la máquina de verificación solo hay el Chromium de Playwright. Quedan sin mirar: que el `<video>` fuera de la página
  dispare `loadedmetadata` y `seeked` con una URL `blob:` (la miniatura de los videos), y todo el panel y el sitio.
- **Las cookies entre el marco de la vista al costado y la pestaña de la vista previa,** probadas solo con `curl` (D108). La cookie real
  del modo borrador es `Secure` y no viaja por `http://localhost`, así que lo que se probó es el pedido que haría el marco en
  producción: antes de la tanda terminaba en «La vista previa venció o no se pudo abrir»; ahora da 200. En un navegador con panel y
  sitio en dominios distintos no se vio.
- **El error de React #418 del panel.** Es previo: el mismo error de hidratación aparece en el punto de partida (`4fc7b4e`) y en la rama,
  porque `apps/cms/src/app/layout.tsx` envuelve en `<html><body>` el layout de Payload, que trae su propio `<html>` (desde `32fe21f`). Se
  comparó en modo desarrollo, para ver el mensaje sin minificar; no se comparó el build de producción, y el arreglo no se hizo.
- **Contenido real de producción:** `sitios:copiar` y la migración que quita el global solo corrieron sobre copias locales de `axs_cms`.
  No se probó qué muestra el sitio público en la ventana entre aplicar la migración y levantar el CMS nuevo.
- **Los cuadros con movimiento** no se tomaron: los recorre Fabricio. Tampoco se probó el panel solo con teclado ni con movimiento reducido
  a 390.
- **El CI de GitHub sobre la fase 2:** la rama no se subió. El CI no construye el sitio de Sabrina (D8).
- Las capturas del panel de la tarea 21 salen al 90 % de escala (la herramienta de navegador renderiza así); los anchos CSS sí fueron
  1280 y 390 exactos.

### Lo diferido

- **Proyectos 4 y 4b** (los moldes siguientes): tienen diseño y plan escritos (16 y 15 tareas), con decisiones marcadas «a confirmar»; se
  implementan después de este proyecto porque se apoyan en su biblioteca. Las preguntas están fuera de git, en
  `.superpowers/sdd/preguntas-4-y-4b.md`. Antes de armarlos: separar los tokens del catálogo de los de cada molde, endurecer `armarMolde`
  y corregir en el diseño del proyecto 4 las menciones a `--sobre-acento` (ya es `--texto-sobre-acento`).
- **Proyecto 5:** el cupo de 60 pedidos por minuto por IP compartido entre rutas y falsificable con `x-forwarded-for`, y que un sitio
  de un cliente dado de baja se siga sirviendo (D71).
- **Un cambio aparte para el layout raíz del CMS** (la causa del #418): toca la estructura de rutas de todo el CMS.
- **Un cambio aparte para la accesibilidad de la paleta Rosa** (D95): el blanco sobre el acento da 2,58:1 en los botones principales. Mueve
  píxeles de lo publicado, por eso no entró.
- **Ocultar al cliente la pestaña «API» y la barra de tamaños** de la vista al costado de Payload (`admin.hideAPIURL`).
- **Las pestañas del editor** son botones sin `role="tab"` ni `aria-selected` (excepción conocida WCAG 4.1.2, anotada en
  `apps/cms/PRODUCT.md`): arreglarla pide reemplazar el componente de Payload.
- **Escribir las variables del despliegue** `URL_DEL_PANEL` (sitio) y `URL_BASE_DE_VISTA_PREVIA` (CMS) en el orden de despliegue y en
  `compose.local.yaml`: sin ellas las dos vistas previas se apagan en silencio. Y una sección «Producción» con lo que el código no puede
  imponer: no definir `URL_BASE_DE_VISTA_PREVIA` en producción con varios clientes, no correr `cms:seed`, y los registros sin el query
  string de `/vista-previa/*` (D105).
- **Que el CI construya la imagen del sitio,** aunque no la publique: el defecto de `packages/secciones` pasó todas las revisiones por tarea
  porque nada la construye.
- **Los 46 detalles de la lista «Detalles menores diferidos»** de abajo.

### Lo que no se pudo construir como estaba escrito

Cada punto está en `decisiones.md` con su porqué.

- **Tarea 6 (D67):** los hooks de las reglas de cada guardado van después de `soloAxsCambiaMoldeYClienta`, no antes.
- **Tarea 8 (D70, D72):** `exigirPermisoDePublicar` va en `beforeChange`, no en `beforeOperation` como fijaba el plan, para que el
  aislamiento entre clientes mande sobre el mensaje del permiso. Despublicar sin pedirlo se rechaza para toda persona.
- **Tarea 11 (D78):** la fase 1 no podía dejar ocultar ni reordenar secciones sin romper la página vieja; se puso una regla transitoria
  y la tarea 13 la quitó.
- **Tarea 12 (D80, D82):** «cero píxeles distintos contra una sola referencia» no se puede cumplir, porque la herramienta de navegador
  renderiza al 90 % y dos capturas del mismo código difieren. Se usa un script propio con viewport exacto y un veredicto mecánico.
- **Tarea 13 (D84):** el texto «Ver en Instagram» no tenía lugar en el contrato; se sumó `textoDelEnlace` a la sección de reels, con migración.
- **Tarea 14 (D85, D86):** el paquete necesitó una ruta liviana (`@axs/secciones/basicos`), la lista de tokens que pone el sitio anfitrión
  y los detectores de las guardias en un solo lugar; el diseño del proyecto 4 nombraba `@phosphor-icons/react`, que no está en el lockfile
  (es `@phosphor-icons/web`).
- **Tarea 15 (D89):** el único lugar que lee el dispositivo no tenía test; se sumó `happy-dom` 21.0.4 (ya estaba en el lockfile) como
  dependencia de desarrollo del paquete y del sitio, contra la restricción de «ninguna dependencia nueva».
- **Tarea 16 (D90):** el token de la vista previa no se firma al cargar la página sino al hacer clic (un endpoint propio), y un token
  rechazado nunca cae a mostrar lo publicado en silencio.
- **Tarea 16b (D92):** los archivos de la vista al costado se leen con el acceso de la persona, no con `overrideAccess: true` como pedía el plan.
- **Tarea 17c (D97, D98):** el botón «Restaurar esta versión» de Payload manda `?draft=false` también para una versión en borrador; `sitios`
  tiene su propio endpoint de restauración. Las pestañas del editor no tienen los roles de accesibilidad (Payload no los trae).
- **Tarea 18b (D100, D103):** la miniatura de un video se lee solo con sesión (desvío de DP27: la lectura pública habría llevado hasta 60000
  caracteres por video a cada listado), y un video viejo guarda su miniatura al abrir su ficha, no «la deja lista para guardar».
- **Tarea 21 (D105, D106):** el brief pedía correr la copia con `c0bafbd` y el README con `60ece82`; se probaron las dos. La herramienta de
  navegador del paso 4 renderiza al 90 %; se fijó el viewport para obtener 1280 y 390 exactos. Seis barreras repetidas no se podían romper
  una por una sin mirar la otra; cinco recibieron test y una quedó como excepción.
- **Revisión final (D108):** sacar la vista previa del layout raíz cambió el 404 de una dirección inexistente (sin la hoja de estilos del sitio).

### Pasos para el entorno local (los que probó la tarea 21)

Es la receta que pide el plan para la base local `axs_cms`, con lo que se ensayó el 2026-12-17 y 18 sobre copias. Las variables de la base
van siempre en la misma línea del comando, y la base de un comando de Payload fuera de los tests tiene que ser la que se quiere (el
comando se niega si falta). Los comandos de `sitios:copiar` y de `payload migrate` están en «La base local» de la fase 1 y de la tarea 19.

1. **Respaldo de `axs_cms`,** y comprobar que no está vacío: `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-secciones.dump`
   y `ls -l` del archivo. Si la base todavía tiene el modelo anterior (la columna `rol` en `usuarios`, sin `perfiles`), antes van los
   pasos 0 a 5 de la cabecera de `apps/cms/src/scripts/quitar.ts` (`permisos:quitar-modelo-anterior` y `permisos:adoptar`).
2. **Con el código de la tarea 12 (`c0bafbd`),** dejar que `push` cree las tablas: `pnpm --filter @axs/cms dev`, abrir el panel una vez y
   cortar con Ctrl+C. Si Payload pregunta algo sobre el esquema («created or renamed» o «Accept warnings»), Ctrl+C y no responder nunca.
3. **Correr `sitios:copiar`** con ese mismo código, con `DATABASE_URI`, `PAYLOAD_SECRET` y un `MEDIA_DIR` temporal en la línea (la línea
   exacta está en la cabecera de `apps/cms/src/scripts/copiar.ts` de `c0bafbd`). Tiene que decir «Copiado: el sitio de Sabrina quedó
   publicado» o «ya tiene su sitio»; el código de salida no prueba nada. Mirar la línea «Base: ...» antes.
4. **Cargar el dominio de Sabrina** en su cliente (en Clientes) si está vacío: sin él `urlDelSitio` sale `null` y el sitio queda sin
   canónico ni mapa del sitio.
5. **Sumar `sitio.publicar` a todo perfil que tenga `sitio.editar` y no lo tenga** (Accesos, Perfiles, fila «Contenido del sitio»,
   tildar «Publicar»): `push` no corre la migración de datos. Los perfiles que crea `permisos:adoptar` y la Titular ya lo tienen.
6. **Mirar** `http://localhost:3001/api/sitios/sabrina/contenido` (las secciones de Sabrina y su paleta; `axs_cms` no tiene reels, así que
   esa sección queda oculta) y el sitio en local, levantado siempre con `CMS_URL` apuntando al CMS que se mira.
7. **Con el código final** (esta rama), `pnpm --filter @axs/cms dev`: `push` lista una línea por tabla del global («You're about to
   delete sitio_sabrina_... table with N items») y la columna `theme` de `clientas`, después «DATA LOSS WARNING» y «Accept warnings
   and push schema to database? (y/N)». **Aceptar solo después de mirar el paso 6 y solo si la lista nombra únicamente tablas
   `sitio_sabrina*` y la columna `theme`.** Si nombra otra cosa, Ctrl+C. Después, `/contenido` tiene que seguir igual y
   `/api/sitios/sabrina` pasa a ser la API de Payload (403 sin sesión).
8. **Volver atrás:** restaurar el respaldo del paso 1; sin restaurar, el código anterior no arranca sobre la base ya empujada.
9. **Volver al contenido de referencia:** `pnpm --filter @axs/cms cms:seed` reinicia el sitio de Sabrina (en local corre en desarrollo y no
   hace falta nada más). Con `NODE_ENV=production`, que es como se arma la base de las capturas, se niega salvo con
   `pnpm --filter @axs/cms cms:seed -- --forzar` (el `--` hace falta para que `payload run` le pase la opción, D112).
10. `PAYLOAD_SERVER_URL` es el origen del panel tal como se abre en el navegador; para probar la vista previa, el CMS lleva
    `URL_BASE_DE_VISTA_PREVIA` y el sitio `URL_DEL_PANEL`.

### Para que Fabricio confirme

Todo lo marcado «a confirmar por Fabricio» (o «propuesta») de D52 a D112, más DP27 y DP28 y el recorrido del sitio, agrupado por tema.
Cada ítem dice qué quedó hecho mientras no responda. Las entradas D59 a D112 son además «delegadas, a revisar» en general: lo de
abajo es lo que cada una marcó con una pregunta concreta.

**Publicar, despublicar y permisos**

1. **Despublicar solo se hace pidiéndolo, para toda persona, y solo lo pide Axs** (D70, `clientas.editar`). Ninguna operación baja el
   sitio sin que se lo hayan pedido, ni la de Axs ni la del sistema; lo que lo bajaría sin decirlo se rechaza con un mensaje que explica
   cómo guardar un borrador.
2. **«Despublicar» solo se dibuja a quien puede bajar el sitio** (D110), y el 403 dice «Solo Axs puede bajar el sitio.» (sin la clave
   interna). Para una persona de Axs sin `clientas.editar` el texto es inexacto (igual que el del molde). Alternativa: «Bajar el sitio
   necesita el permiso de editar clientes.».
3. **Quién puede publicar se decide después del permiso de editar** (D72): quien no puede tocar el sitio recibe siempre el mismo 403 genérico
   y no sabe por el mensaje si un sitio ajeno está publicado.
4. **El cliente y el molde de un sitio solo cambian en un guardado publicado** (D64), y **restaurar como borrador cuenta como guardar un
   borrador** (D66). El hueco latente de GraphQL que D66 dejaba abierto quedó cerrado con GraphQL apagado (D111).
5. **Restaurar una versión en borrador la restaura siempre como borrador** (D97, endpoint propio): el botón de Payload lo habría publicado.
6. **Una acción de tipo «Enlace» sin dirección no se guarda ni como borrador** (D79, regla 8 más estricta).
7. **Si hace falta una regla de publicación para un botón del pack a medias** (D99), y que la bandera vencida puede seguir unos 2 minutos
   por la revalidación.
8. **Abiertos sin decidir:** un sitio publicado se sigue sirviendo aunque su cliente se dé de baja (D71, `estaActiva`); el dueño de un
   archivo que un sitio publicado usa todavía se puede cambiar y el sitio pierde la foto en silencio (D74 (2)); `permisos:adoptar` y
   `permisos:quitar-modelo-anterior` siguen tomando la base del `.env` si no la reciben en la línea (D76).

**La vista previa y la vista al costado**

9. **La vista al costado cambia mientras se escribe, sin el paquete de Payload** (D53, propuesta): token de 120 minutos, el navegador nunca
   habla con el CMS.
10. **Los archivos del borrador siguen el acceso de la persona** (D88) y los de la vista al costado también (D92, reemplaza DP26): quien
    no tiene `fotos.ver` ve la vista sin esas fotos. El límite de 60 pedidos por minuto lleva un reintento (D91, D92).
11. **El token se firma al hacer clic, una página «venció» en lugar de mostrar lo publicado en silencio, y los ajustes que el contrato no
    admite se muestran con reemplazo y aviso** (D90, resoluciones 1 a 3).
12. **El aspecto de la franja de avisos y si lleva título** (D88; un título pediría un campo de texto en el contrato). Los textos de la
    página «La vista previa venció o no se pudo abrir» están escritos en el sitio, no vienen del CMS.
13. **La página «venció» se ve siempre con la paleta Rosa,** aunque el sitio publique otra (D108).
14. **El 404 de una dirección que no existe ya no usa el layout del sitio** (D108): mismo texto, título de Next y sin la hoja de estilos
    (1340 píxeles distintos, el suavizado de una línea). Dos caminos para dejarlo como antes: `global-not-found` (experimental) o una ruta
    `[...resto]` que vuelva a pedirle el contenido al CMS en cada 404. No se tomó ninguno.
15. **`/`, la portada pública, se puede enmarcar desde cualquier sitio** (D106): no manda `frame-ancestors` ni `X-Frame-Options`. El
    borrador no se filtra por ahí (cookie `SameSite=Lax`), pero queda expuesta a clickjacking.

**El editor del sitio y la biblioteca**

16. **Pestañas por parte del documento** (D56, DP28, propuesta): «Secciones», «Contacto y enlaces», «Colores y movimiento», «Bandera» y
    «Buscadores». Si prefiere una pestaña por sección, cambia solo la tarea 17c.
17. **Los enlaces del pie son libres** (D54, propuesta): texto, ícono de la lista y dirección `https://`, en el pie y no como sección.
18. **Detalles del editor** (D98): el título de la edición es el nombre del sitio y no «Mi sitio» como decía la maqueta; el aviso del
    espacio sigue desde Axs aunque el cajón muestra las fotos del cliente (D98); las pestañas bajan a una segunda línea con el sitio al
    costado a 1280; «Cambiar la portada» abre «Secciones» con las filas plegadas; la pestaña «API» y la barra de tamaños de Payload
    siguen a la vista del cliente.
19. **Miniaturas de los videos** (D55, DP27, propuesta; D100, D103): un cuadro que toma el navegador, guardado como texto. La alternativa
    descartada es pedir una foto de portada al subir. Dos desvíos de DP27: la miniatura se lee solo con sesión, y un video viejo guarda su
    miniatura solo al abrir su ficha, con una escritura al mirar (`updatedAt` cambia en la primera visita).
20. **Las preferencias de columnas guardadas esconden la columna nueva «Miniatura»** en la lista de videos (D103, tarea 18b).
21. **Nombres de los íconos en castellano** (D96), con «Corazón» y «Corazón recto» por decidir.

**Aspecto, nombres y colores**

22. **Las paletas se escriben por su base y `armarPaleta` deriva 36 de los 76 tokens** (D61; `tinteDeSombra` es una entrada de la base).
    No cambia nada que se vea hoy; fija cómo se escribe toda paleta nueva, incluidas las oscuras de los proyectos siguientes.
23. **Nombres de paletas y estilos** (D60, D94): «Rosa» y «Frambuesa» (la alternativa sería «Rosa claro» y «Frambuesa»), «Suave» y «Sin
    animación».
24. **Aprobar la paleta Frambuesa y las preguntas «abierta»** con las capturas de `aprobar-tarea-17` (D94), y el poco ritmo entre
    secciones que tiene la Frambuesa.
25. **Accesibilidad de la Rosa** (D95): el blanco sobre el acento da 2,58:1 en todos los botones principales, la banda de los pilares
    3,57:1, `textoTenue` sobre los fondos teñidos 4,29:1 y «Marcas» 2,93:1; además `Pack.tsx` tiene un borde lateral de color. Arreglarlo
    mueve píxeles de lo publicado, por eso es un cambio aparte.
26. **Dos rosas llenos en la paleta Rosa** (D99): la franja y el botón del pack en `--acento-texto`, los botones de hoy en `--acento`. Se
    unifican si se resuelve el punto anterior.
27. **DP22 a 390** (D105): con 20 caracteres, el botón de la cabecera ocupa tres renglones, y en la portada el texto largo tapa la foto.
    Nada se rompe; bajar un máximo es decisión suya.
28. **El texto del enlace de los reels** (D83, D84): «Ver en Instagram» pasó a ser un campo de la sección (un solo texto para todos los
    reels con acción), en lugar de ser parte del molde.

**Procedimiento, despliegue y verificación**

29. **El criterio para comparar capturas** (D80, D82): varias capturas del punto de partida y una rama pasa si alguna suya es idéntica a
    alguna de la base o queda dentro del ruido medido; el script con viewport exacto está en `pruebas/capturas/` del sitio (D84). Cambia un
    procedimiento obligatorio del plan.
30. **La copia se detiene en lugar de acortar** (D73): un texto más largo que su máximo o un acento que no es el de ninguna paleta frena
    `sitios:copiar`. Decide qué pasa en producción si el contenido real no es el de referencia (la copia vive en `60ece82`, el código
    anterior a la tarea 19).
31. **La regla transitoria de D78** (el sitio de Sabrina solo se publicaba completo y en orden hasta la tarea 13) ya se quitó en `2de3b4f`;
    queda para confirmar que fue la opción correcta frente al bloque vacío de D75.
32. **Textos de Payload en el panel** (D106): «Successfully saved 1 files» (en inglés, subida en lote), «Está a punto de restaurar...» (de usted)
    y «Sin publicar exitosamente.» no son de `TEXTOS_DEL_PANEL`.
33. **Safari sin probar** (D100, D105).
34. **El error #418 del panel,** previo (D106): si se saca el layout raíz del CMS en un cambio aparte.
35. **Los registros de acceso sin el query string de `/vista-previa/*`** (D105): configuración del despliegue, no código.

**El recorrido del sitio animado a 1440 y a 390 y las capturas**

36. **Recorrer el sitio animado a 1440 y a 390** (diseño, sección 13) y aprobar las capturas de las tareas 16, 16b, 17, 17b, 17c, 18 y 18b
    (están en `.superpowers/sdd/capturas/`, no se versionan):

    | Tarea | Qué mirar | Carpeta |
    |---|---|---|
    | 16 | la vista previa en una pestaña, con la franja de avisos | `tarea-16/vista-previa-avisos-2` |
    | 16b | la vista al costado: escribir sin guardar a 1440 y el celular | `aprobar-tarea-16b` |
    | 17 | Rosa y Frambuesa, preguntas en acordeón y abiertas, con y sin movimiento | `aprobar-tarea-17` |
    | 17b | el selector de paletas y de íconos | `tarea-17b` |
    | 17c | el editor en pestañas, el resumen y la vista del Dueño de Axs | `aprobar-tarea-17c` |
    | 18 | la bandera con acción, sin acción y con texto largo, con las dos paletas | `aprobar-tarea-18` |
    | 18b | las miniaturas de los videos: ficha, grilla, subida en lote y elegir uno | `tarea-18b` |

    Se aprueban junto con las propuestas DP27 (miniaturas, ítem 19) y DP28 (pestañas, ítem 16) si no las respondió antes.

### Decisiones que tomé por Fabricio

Cada línea `Ruling:` del registro del trabajo (`progress.md`, fuera de git), en el orden en que se tomaron, con lo que cuesta si Fabricio
las ve distinto. Fabricio dio libertad de decisión el 2026-12-17 («Tienes libertad de desicion, luego corregimos si es necesario»). Las que
decidieron producto están además en la lista de arriba.

| # | Decisión | Qué cuesta si está mal |
|---|---|---|
| 1 | El plan se pone al día antes de la tarea 1 (nombres viejos romperían cada tarea). | Una hora de plan. |
| 2 | La parte 2 del panel (editor en pestañas con vista al costado, enlaces con selector de íconos, miniaturas) entra al plan del proyecto 3. | Tareas de más, que se pueden diferir. |
| 3 | El diseño de los proyectos 4 y 4b lo escribe un agente en paralelo, solo documentos, con cada decisión de producto marcada «a confirmar»; la implementación va después del proyecto 3. | Rehacer las decisiones que Fabricio corrija. |
| 4 | Las cuatro preguntas del preflight siguen la propuesta del plan: pestañas por parte del documento, miniatura por fotograma del navegador, enlaces solo en el pie, vista al costado según lo que permita Payload 3.93. | Una tarea cada una (17c, 18b, 17b, 16b). |
| 5 | Cada implementador registra en `decisiones.md` las DP que ejecuta y lo que resolvió. | Entradas de más. |
| 6 | Tarea 2: `armarPaleta(base)` deriva los tintes con los mismos alfas, con un test que ata la paleta de Sabrina byte a byte (opción a). | Un helper de más. |
| 7 | Tarea 2: `PALETAS` se ajusta a la interfaz del plan (rompía el tipado de las tareas 10 y 11). | Nulo. |
| 8 | Desde la tarea 3 cada implementador tacha sus casillas en su commit; las de las tareas 0 a 2 se tacharon al cerrar la fase 1. | Nulo. |
| 9 | Tarea 4: `clienta` y `molde` solo cambian en un guardado publicado; en un borrador se rechazan con un mensaje claro (D64). | Axs tiene que publicar para mover un sitio. |
| 10 | Tarea 4: una ronda chica con los menores 1, 2, 3, 4 y 6 (comentario del filtro, lo de arriba, tests de borradores ajenos, hook por nombre, `disableDuplicate`). | Una ronda corta. |
| 11 | Tarea 5: los menores 1 (un `blockReferences` desconocido debe lanzar) y 2 (un test que falle si un campo no `upload` apunta a medios o videos) se arreglan en la tarea 12. | Dos cambios chicos más tarde. |
| 12 | Tarea 6: sus hooks van después de `soloAxsCambiaMoldeYClienta`, no antes como dice el plan, para ver primero el 403 de permiso y el 400 de D64. | El orden de los mensajes cuando hay dos errores a la vez. |
| 13 | La ronda 1 de la tarea 6 se despacha cuando la 7 commitee (comparten archivos). | Algo de espera. |
| 14 | Tarea 8: la despublicación implícita se rechaza para todos, Axs y sistema incluidos; despublicar solo con la acción explícita y `sitio.publicar` (D70). | Axs tiene que despublicar a propósito. |
| 15 | Los menores 1 (exención del sistema) y 3 (`ACTOR_DE_SISTEMA` con `req` compartida) de la tarea 7 entran en la tarea 8, que toca esos tests. | No se declaró costo. |
| 16 | Tarea 8: `exigirPermisoDePublicar` pasa a `beforeChange`, aunque el plan lo ponía en `beforeOperation` (D72). | Ninguno: el mensaje del permiso se conserva para quien sí accede. |
| 17 | Tarea 9: la ronda 1 lleva I1 (un archivo de otro dueño es ausente) más los menores 1, 4 y 5. | No se declaró costo (baratos y en los mismos archivos). |
| 18 | Tarea 10: la ronda 1 lleva I1, I2 (exigir la base en la línea de comandos), I3 (`COPY` de `packages/secciones` y un `docker build` de prueba) y los menores de nombre de test y Ctrl+C. | No se declaró costo. |
| 19 | Una acción «Enlace» sin dirección (mutación sobreviviente) se cierra en la tarea 12 exigiendo la dirección en la regla 8. | Un cambio chico; efecto de borde en D79. |
| 20 | Tarea 11, opción B: regla de publicación transitoria para el cliente `sabrina` hasta la tarea 13 (todas las secciones, visibles y en orden). | El cliente no puede ocultar ni reordenar hasta la 13 (ya quitada). |
| 21 | Tarea 13: `textoDelEnlace` como campo de la sección de reels (contrato, bloque, migración, copia, sitio) para sacar «Ver en Instagram» del componente. | Una migración chica. |
| 22 | Tarea 14: los tres Important (guardia de cliente liviano, contrato del sitio anfitrión, detectores en un solo lugar) entran antes de la tarea 15. | Una ronda. |
| 23 | Tarea 15: `happy-dom` 21.0.4 exacto como dependencia de desarrollo del paquete y del sitio, con un test DOM por proyecto. | Una dependencia de desarrollo (ya estaba en el lockfile). |
| 24 | Tarea 16: firmar el token al hacer clic (`admin.preview` devuelve una dirección del CMS), página «venció» en lugar de mostrar lo publicado, y avisos con reemplazo para el 422 (D90). | Un endpoint y una página. |
| 25 | Tarea 16b: los archivos de la vista al costado se leen con `overrideAccess: false` y el `req` de la persona (D92). | Quien no tiene `fotos.ver` ve la vista sin esas fotos. |
| 26 | Tarea 18b: un video viejo guarda su miniatura solo al abrir la ficha (`PATCH` solo de la miniatura), sin la pregunta «Salir sin guardar» (D103). | `updatedAt` cambia en la primera visita. |
| 27 | Tarea 19: entran a la ronda 1 el Important (la tanda queda sola con `60ece82`) y los menores 2, 3, 5 y 6 (negativa por contenido, aviso del corte entre el paso 3 y el 4, comentario viejo, test sin cliente). | Un poco más de diff. |
| 28 | Tarea 20: el overview dice «En verificación» hasta cerrar la tarea 21, sin tildes como el resto del archivo. | Un cambio de palabra (se actualiza en este cierre). |
| 29 | Tarea 20: los siete menores entran a la ronda 1 (afirmaciones falsas en documentos de arquitectura). | Más diff de documentos. |
| 30 | Tarea 21: entran los menores del README (numeración, el «18» de `migrate:down`) y ver fallar solo el `expect` del video. | Poco diff. |
| 31 | Revisión final: dos revisores en paralelo sobre mitades disjuntas (`apps/cms`; paquetes, sitios, documentos y CI) porque 41 mil líneas no entran en uno. | Se pierde lo que cruza la frontera entre las dos mitades. |
| 32 | Revisión final: una sola tanda de arreglos (C1, I1 y I2 del frente, I1 del CMS, GraphQL apagado, negativa de `cms:seed` en producción); los otros 16 menores quedan para el cierre. | Los menores quedan sin arreglar hasta que Fabricio los vea. |

### Detalles menores diferidos

Ninguno bloquea. La columna «Línea» es la del registro del trabajo (`progress.md`, fuera de git). «Resuelto» es lo que la revisión final y su
re-revisión comprobaron en el código; «Pendiente» se queda como está. Son 27 líneas del registro, 16 menores de los dos veredictos finales
(el M1 del frente quedó cerrado por el arreglo de I1, y los M2 y M3 del CMS por D111 y D112) y 3 de la re-revisión final: 46 en total.

**Del registro del trabajo (`minor (deferred`)**

| Línea | Tarea | Qué | Estado |
|---|---|---|---|
| 15 | 0 | Los títulos de test nombran «Titular» y «Editora»; el test del primer registro depende de ir primero (falla ruidoso); un cast de argumentos en `reglasDeClaves.ts`. | Pendiente |
| 19 | 1 | Tests de catálogo con listas fijas; endurecer `armarMolde` (variantes vacías, obligatorias repetidas, mínimo mayor que los tipos); doble export de `CLAVES_DE_MOLDE`; la etiqueta «Alternativa». | La etiqueta ya es «Frambuesa» (resuelto); el doble export es el mismo binding y no choca; endurecer `armarMolde` va al proyecto 4 (pendiente) |
| 26 | 2 | M2 ampliar `sinColoresEscritos` (oklch, `color-mix`, nombres) y un test de `var(--x)` sin definir; M3 globs de vitest sin `.tsx`; M4 tests del decodificador con RGB y filtros; M5 el diseño del proyecto 4 propone `--sobre-acento`; la ventana con `config.acento` sin efecto. | M3 resuelto (el `vitest.config.ts` del paquete incluye `.tsx`); la ventana se cerró con la tarea 13. M2, M4 y M5 pendientes |
| 28 | 2 | `Derivacion.de` admite un token derivado (lo atrapa un test). | Pendiente |
| 32 | 3 | La salida sin campos de más, `urlDelSitio` como https y tests faltantes (`urlDelSitio` nulo, FAQ abierta, `tambienOrganizo` con ícono libre). | `urlDelSitio` ya es `UrlHttpsSchema.nullable()` y el cliente descarta lo que sobra (resuelto); los tests faltantes, pendientes |
| 38 | 4 | Cinco listas a mano que no siguen al catálogo; `dbName` de `sitios_experiencias` para los proyectos 4 y 4b; el orden de «test primero». | Pendiente |
| 44 | 4 | GraphQL no estaba deshabilitado (restaurar como borrador por GraphQL salta el hook); falso positivo conservador al restaurar publicando una versión borrador de otro cliente. | GraphQL: resuelto (D111). El falso positivo, pendiente (es conservador) |
| 48 | 5 | El `upload` polimórfico ignora `relationTo` (solo bloquea de más); un `toEqual` de una ruta de video; dos `find` seguidos y chequeo más borrado no atómicos; un comentario que nombra «Titular». | Pendiente |
| 54 | 6 | Un test de que `sinElHook` restaura tras un `throw`; una sección sin `blockType` sale «undefined»; endurecer un `maxLength` vuelve inguardables documentos viejos; un texto real de Sabrina más largo que el máximo frenaría la copia. | Pendiente (la copia ya no existe) |
| 59 | 7 | El efecto en `req.context` es pisable por una operación anidada; las reglas de publicación corren en lotes del sistema con `draft`; ayudantes repetidos en los tests; `listasDe` no entraba en las pestañas; quitar las ocultas antes de Zod; el botón restaurar con `draft=true`. | `listasDe` ya entra en las pestañas y las ocultas no viajan en el contrato (resueltos); el resto, pendiente |
| 64 | 6 | `esFechaValida` rechaza un `Date` de la API local; el id de fila numérico da 400; la nota de D69 sobre `_status` es inexacta; faltan tests de grupo `{}` por REST y de `upload` poblado. | Pendiente |
| 69 | 8 | `migracion-del-panel` lista a mano las migraciones del enum; «volver a lo publicado» da 403 a quien no tiene `sitio.publicar`; doblar D70 en el diseño (sección 9). | «Volver a lo publicado» se resolvió en la tarea 17c; el resto, pendiente |
| 70 | 8 | Restaurar un id de versión inexistente da 404 de Payload antes del acceso y uno ajeno 403 (revela la existencia de ids). | Pendiente (es propio de Payload) |
| 76 | 9 | Un solo cupo de 60/min por IP compartido entre rutas y `x-forwarded-for` falsificable (D1); filas sin id en el fixture; los 500 sin `X-RateLimit-Remaining`; un cliente inactivo se sigue sirviendo. | Pendiente hasta el proyecto 5 |
| 85 | 10 | `copiar.ts` sin test de punto de entrada; `adoptar.ts` cae al `.env`; ningún test copia sin dominio; ruido de pnpm y pg en la salida. | `copiar.ts` ya no existe (tarea 19); lo de `adoptar.ts` sigue abierto en D76 |
| 95 | 11 | `archivos-por-clienta` escribe borradores en el sitio sembrado y duplica `ultimaVersionDe`; el slug en dos constantes; el 404 de la ruta vieja con `X-RateLimit-Remaining`. | Pendiente; las constantes y la ruta se fueron |
| 99 | 11 | El slug «sabrina» en tres constantes; falta el test de la regla al restaurar una versión que publica. | Resuelto: la regla transitoria y la ruta vieja se quitaron |
| 122 | 13 | `capturar.mjs` no comprueba la versión de `playwright-core` y un `PLAYWRIGHT_CORE` relativo se resuelve contra la carpeta del script; vaciar `textoDelEnlace` oculta todos los enlaces de reels sin aviso; el detector de textos no ve condicionales ni constantes; el timeout intermitente del `afterAll` de `quitar-modelo-anterior.test.ts`. | Pendiente (conviene vigilar el timeout antes de marcar `verificacion` como requerido) |
| 130 | 14 | Nada impide importar `@axs/secciones/guardias` desde código de producción; la expresión de `var(...)` del test de tokens corta en el primer paréntesis (falla cerrado). | Pendiente (antes del proyecto 4) |
| 140 | 15 | El test de una sola llamada a `matchMedia` depende de ir primero; el nombre de un test de `lenis` promete «con y sin Lenis»; sumar `./guardias` y `./dispositivo` a `ENTRADAS_PESADAS`. | Pendiente |
| 175 | 17c | La caché de fotos usa la clave `""` si no hay usuario; «que guardaste» en el diálogo de revertir (debería ser «guardados»); `atajosDelSitio` con `boolean | QueSube`. | Pendiente |
| 189 | 18b | Restaurar tras el guardado solo de la miniatura vuelve a `null` (debería volver al último valor guardado); falta el test de «una vez por apertura». | Pendiente |
| 193 | 19 | `cms:seed` pisa lo publicado sin barrera; `seed/index.ts` dice solo «Idempotente». | Resuelto: se niega con `NODE_ENV=production` salvo con `--forzar` (D112) y el comentario está al día |
| 195 | 19 | El test «se niega si todavía no existe el cliente `sabrina`» depende del orden (lo cubre un `expect`). | Pendiente |
| 203 | 20 | El punto de D98 en el ADR-005 no recoge el aviso del espacio desde Axs; «Anteriores a D85» no lista lo «Abierto» de D81 (`estaActiva`, D74 (2), GraphQL de D66, D76) ni D75. | Pendiente (documentos; lo abierto está en el cierre de la fase 1 y arriba) |
| 209 | 21 | Sin control positivo de que Axs recibe el archivo del cliente en `vista-en-vivo.test.ts`; falta teclado solo y movimiento reducido del panel a 390; el informe no lista los archivos de capturas. | Pendiente |
| 211 | 21 | La reasignación del `id` en `enVivo.ts` sin test aislado (hay dos barreras y la de la lista sí tiene test). | Pendiente |

**De los dos veredictos de la revisión final**

| Origen | Qué | Estado |
|---|---|---|
| Frente M1 | En la vista al costado, Lenis seguía el estilo guardado y no el que se estaba eligiendo. | Resuelto (D108: `VistaDelBorrador` monta su propio `LenisProvider`) |
| Frente M2 | La franja de avisos deja un hueco de 6 rem arriba cuando hay bandera (solo en la vista previa). | Pendiente |
| Frente M3 | `URL_DEL_PANEL` y `URL_BASE_DE_VISTA_PREVIA` no están escritas en el orden de despliegue ni en `compose.local.yaml`. | Pendiente |
| Frente M4 | La ruta en vivo del sitio lee y parsea hasta 512 KB de cualquiera antes de mirar el token (el token viaja en el cuerpo). | Pendiente |
| Frente M5 | `packages/secciones` no tiene `lint`: las reglas de hooks no miran sus componentes de cliente. | Pendiente |
| Frente M6 | La base de una paleta obliga a un molde genérico a escribir los colores de las exclusivas de Sabrina; el diseño del proyecto 4b habla de `--sobre-acento` y propone el botón principal en `--acento` con blanco (contra D94). | Pendiente (proyecto 4) |
| Frente M7 | Un punto visible escrito en el componente: `Formulario.tsx:102-103` cierra la confirmación con un `.`. | Pendiente |
| CMS M1 | «Restaurar esta versión» de una versión publicada da 403 a quien edita sin poder publicar (hay que usar «Restaurar como borrador»). | Pendiente |
| CMS M2 | GraphQL no estaba apagado. | Resuelto (D111) |
| CMS M3 | `cms:seed` reiniciaba lo publicado de Sabrina sin ninguna barrera. | Resuelto (D112) |
| CMS M4 | Borrar un cliente deja su sitio huérfano (`ON DELETE set null`) y sus fotos ya no se pueden borrar desde el panel. | Pendiente |
| CMS M5 | El efecto sobre lo publicado se calcula antes de escribir y puede quedar viejo con dos guardados simultáneos. | Pendiente |
| CMS M6 | La miniatura marca el formulario como modificado si no puede tomar el cuadro de un video ya subido. | Pendiente |
| CMS M7 | Se perdió la prueba de integración del tope de 8 reels (queda la de configuración). | Pendiente |
| CMS M8 | Tras mover un sitio de un cliente a otro, el historial de versiones queda partido. | Pendiente (anotar junto a D64) |
| CMS M9 | Comentario desactualizado en `soloAxsCambiaMoldeYClienta` (`Sitios.ts:78-84`). | Pendiente |

**De la re-revisión final**

| Qué | Estado |
|---|---|
| «Solo Axs puede bajar el sitio.» es inexacto para una persona de Axs sin `clientas.editar` (`publicacion.ts:271`; hoy solo lo lee por la API). Decide Fabricio (D110). | Pendiente |
| El 404 de una dirección inexistente sale sin `globals.css`, sin las fuentes, con el título de Next y sin `lang="es"` (D108). Decide Fabricio. | Pendiente |
| La aserción `status >= 400` por REST de `graphql-apagado.test.ts` es laxa y pasaría igual sin el arreglo; la barrera real la cubre el test de `GRAPHQL_POST`. | Pendiente |
