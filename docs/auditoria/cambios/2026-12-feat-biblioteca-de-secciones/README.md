# Biblioteca de secciones

**Tipo:** feat
**Estado:** fase 1 cerrada (tareas 0 a 12, 2026-12-17); fase 2 sin empezar. Diseño escrito
(2026-12-13); plan puesto al día el 2026-12-17 (27 tareas)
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
