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
Sabrina sigue igual para el público. El último commit de código de la fase 1 es `5379e7a`.

**Qué hay al cerrar la fase 1.** La contraseña de 10 caracteres vale por todos los caminos; la
colección `sitios` con borrador, versiones y todas sus reglas; el permiso `sitio.publicar`; el
endpoint nuevo `/api/sitios/<slug>/contenido`; la copia `sitios:copiar`; el endpoint viejo
`/api/sitios/sabrina` armado desde `sitios` por un adaptador; el global `sitio-sabrina` oculto y de
solo lectura; y el menú, el resumen y la biblioteca del panel leyendo el sitio de la colección (la
clienta lo edita con el formulario de Payload, todavía sin pestañas).

**Orden de despliegue de la fase 1** (una base que manejan las migraciones: staging o producción):

1. Respaldo de la base.
2. `payload migrate` con `NODE_ENV=production`: suma las tablas de `sitios` (`sitios`) y el permiso
   `sitio.publicar` (`permiso_sitio_publicar` y `datos_sitio_publicar`, que se lo da a todo perfil con
   `sitio.editar`). Solo suman: el código viejo puede seguir sirviendo mientras tanto.
3. `sitios:copiar` con la base y `PAYLOAD_SECRET` en la línea de comando (la línea exacta está en la
   cabecera de `apps/cms/src/scripts/copiar.ts`). Tiene que decir «Copiado: el sitio de Sabrina quedó
   publicado» o «ya tiene su sitio».
4. Recién ahora, levantar el código nuevo. **Si el código nuevo sirve `/api/sitios/sabrina` antes de la
   copia, responde 404** (DP19: no hay sitio publicado en `sitios`) y el sitio público de Sabrina no
   puede armarse. Para volver atrás, volver al código anterior: el global no se tocó.

**Para la base local** (`axs_cms`, la que maneja `push`):

- Si todavía tiene el modelo anterior, primero los pasos de la cabecera de
  `apps/cms/src/scripts/quitar.ts` (probados otra vez el 2026-12-17 sobre una copia: con
  `permisos:quitar-modelo-anterior` y `permisos:adoptar`, `push` creó las tablas de `sitios` sin hacer
  ninguna pregunta; después `sitios:copiar` copió y el endpoint viejo y el nuevo respondieron).
- `push` no corre la migración de datos de `sitio.publicar`: un perfil que ya tenía `sitio.editar` no
  recibe `sitio.publicar` solo. Los tres perfiles que crea `permisos:adoptar` y la Titular lo tienen; si
  hay otro perfil con `sitio.editar`, sumárselo desde Perfiles.
- **`cms:seed` ya no reinicia el sitio** (hasta la tarea 19): si Sabrina ya tiene su sitio en `sitios`, la
  carga responde que existe y lo deja como está. Para volver al contenido de referencia, borrar antes
  ese sitio (desde el panel como Axs, o `DELETE /api/sitios/<id>`) y recién después correr
  `pnpm --filter @axs/cms cms:seed`.
- El comando `sitios:copiar` toma la base del entorno de ese comando (en la línea o exportada en la
  terminal), nunca solo del `.env`; una base exportada hace mucho también vale, y se ve en la línea
  «Base: ...» que imprime. Mirarla antes de seguir.

**Para que Fabricio confirme** (decisiones marcadas «a confirmar por Fabricio» en `decisiones.md`, D59
a D78; la primera es la que más cambia lo que se puede hacer):

1. **Despublicar solo se hace pidiéndolo, para toda persona, y solo lo pide Axs** (D70). Ninguna
   operación baja el sitio sin que se lo haya pedido, ni siquiera la de Axs: lo que lo bajaría sin
   decirlo se rechaza con un mensaje que explica cómo guardar un borrador.
2. **Hasta la tarea 13, el sitio de Sabrina solo se publica con todas sus secciones, visibles y en su
   orden** (D78; reemplaza la propuesta de D75 de dejar un bloque vacío). Ocultar, quitar o reordenar
   se puede en un borrador pero no se publica. La bandera, el SEO, las etiquetas del formulario, la
   paleta y el estilo de animación se pueden editar y publicar en la fase 1 sin efecto en el sitio
   público.
3. **Quién puede publicar se decide después del permiso de editar** (D72): quien no puede tocar el
   sitio recibe siempre el mismo 403 genérico y nunca sabe, por el mensaje, si un sitio ajeno está
   publicado.
4. **El cliente y el molde de un sitio solo cambian en un guardado publicado, nunca en un borrador**
   (D64), para que el sitio no tenga dos dueños a la vez.
5. **Restaurar una versión como borrador cuenta como guardar un borrador** y por eso tampoco puede
   cambiar el cliente ni el molde (D66).

Fuera de lo que decidió Axs, queda un hallazgo (D70): volver a aplicar todas las migraciones después de
`payload migrate:down` de toda la tanda falla porque el `down()` de la migración base no suelta un tipo
enumerado. Es anterior a este cambio y no afecta al despliegue hacia adelante.
