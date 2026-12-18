# ADR-005: Sitios como colección con secciones en bloques tipados, sobre un catálogo y unos moldes en código

**Fecha:** 2026-12-17
**Estado:** aceptado. Las decisiones que Fabricio todavía tiene que confirmar están al final.
**Cambio origen:** `2026-12-feat-biblioteca-de-secciones`
**Reemplaza a:** ADR-002 (el global `sitio-sabrina`). **Actualiza a:** ADR-001 (la ruta y el contrato
concretos; la decisión de fondo sigue).

## Contexto

El ADR-002 modeló el contenido de Sabrina como un global de Payload de orden fijo, con un bloque por
parte de la página, y dejó dicho que con más clientas se migraría a otra cosa. Ese momento llegó con
el modelo de negocio de 2026-11-25: cada clienta elige la variante de cada sección, el orden, la
paleta y el estilo de animación; trabaja en borrador, mira una vista previa, publica y vuelve a una
versión anterior. Un global es único por instalación: cada clienta nueva sería código y migración.

El ADR-001 fijó una ruta custom que arma el contenido de un solo sitio (`/api/sitios/sabrina`) y un
contrato Zod con las 14 partes de Sabrina. Con secciones en orden libre y varios sitios, ni la ruta ni
el contrato sirven como estaban.

Lo que el panel no puede dejar que una clienta haga (un diseño que no existe, una paleta que no se
ve bien, un ícono que no está) tiene que rechazarlo también el servidor, porque la API es otra puerta.

## Decisión

1. **Una colección `sitios`, un documento por cliente, con las secciones como bloques tipados
   guardados en tablas.** Cada tipo de sección es un bloque de Payload con sus campos
   (`apps/cms/src/secciones/bloques/`); el campo `secciones` es una lista ordenada que la clienta
   arrastra. Tiene drafts y versiones de Payload, sin guardado automático. No se adopta el modelo
   genérico de `docs/esquema.sql` (`tipos_seccion` + `secciones` con `jsonb`): las razones del ADR-002
   siguen valiendo (formularios estructurados y tipos estáticos), y las tablas dan algo más: las fotos
   y los videos de cada bloque quedan atados por clave foránea a `medios` y `videos`.

2. **El catálogo y los moldes viven en el código; las elecciones, en la base.** Las claves de tipos
   de sección, variantes, familias de diseño, paletas, estilos de animación, íconos y moldes están en
   `packages/cms-client/src/catalogo/`, junto al contrato. Es el mismo principio del catálogo de
   permisos. Un molde declara qué puede usar un sitio construido sobre él: tipos y variantes,
   paletas, estilos, secciones obligatorias, secciones que van al principio y un mínimo de visibles.
   Hoy existe un molde, `sabrina`. Lo fija Axs al crear el sitio y la clienta no lo cambia. Las
   claves no importan React, así que el CMS y el contrato las comparten sin depender del diseño.

3. **Un contrato nuevo y un endpoint por sitio.** `ContenidoDeSitio` (Zod, en `packages/cms-client`) es
   lo que recibe un sitio: `ajustes` y la lista de secciones visibles, en orden, como unión
   discriminada por `tipo`. `GET /api/sitios/<slug>/contenido` lo sirve, con el límite de peticiones
   de siempre, y solo lo publicado; sin ninguna versión publicada responde 404. El ensamblado sigue
   viviendo en el CMS y `cms-client` sigue siendo una capa fina (ADR-001). Todo texto visible llega
   por ahí: ningún componente lo escribe.

4. **Las reglas de contenido son del servidor y corren en hooks de la colección.** Payload 3.93 no
   valida los campos al guardar un borrador, `filterOptions` incluido, y encender esa validación
   exigiría los obligatorios en cada borrador. Por eso hay dos grupos de reglas. En cada guardado,
   borradores incluidos, las que protegen el dato: solo tipos, variantes, paletas y estilos del molde,
   íconos de la lista, enlaces `https://`, largos máximos y que los archivos sean del cliente del
   sitio. Solo cuando el resultado queda publicado, las que exigen algo completo: obligatorias y
   mínimo de visibles, un tipo una sola vez, lo que va al principio, no más de dos secciones visibles
   seguidas de la misma familia de diseño, un destacado por lista, listas no vacías y acciones que no
   lleven a una sección oculta. Un borrador puede quedar a mitad de camino; lo publicado, nunca. Las
   reglas de datos no tienen exentos.

5. **Publicar es todo lo que cambia lo que ve el público, y pide `sitio.publicar`.** Es un permiso
   normal de nivel cliente que requiere `sitio.editar` (la migración lo suma a todo perfil con
   `sitio.editar`: nadie termina pudiendo menos que antes). Un hook `beforeOperation` decide el efecto
   de cada operación sobre lo publicado (guardar como publicado, un `PATCH` sin modo borrador,
   restaurar una versión publicada), también con `overrideAccess`. Despublicar el sitio entero queda
   para Axs (`clientas.editar`). Fijar o cambiar `molde` o `clienta` es solo de Axs. Las versiones se
   leen con una regla explícita filtrada por el cliente del documento: sin ella, Payload deja pasar a
   cualquiera con sesión.

6. **Borrador y vista previa con un token propio, nunca la sesión.** Una persona con `sitio.ver`
   abre el borrador en una pestaña: el CMS firma, al hacer clic, un token (sitio, persona,
   vencimiento, HMAC con una clave derivada del secreto) de vida corta, y el sitio lo guarda en una
   cookie de modo borrador. Cada pedido vuelve a decidir si la persona sigue pudiendo. La respuesta
   ante cualquier falla es la misma y no dice si el sitio existe.

7. **La vista del sitio al costado del editor usa la vista en vivo de Payload, sin su paquete.** Payload
   manda al marco los datos sin guardar con `postMessage` y espera antes una señal de «lista».
   `@payloadcms/live-preview`, que hace ese apretón de manos, no está en el lockfile y no se suma: el
   sitio lo hace con su propio componente, que le pide al CMS el contrato armado con esos datos
   (`POST /api/sitios/<slug>/vista-previa`) y lo dibuja con el mismo renderizador. El token es de
   vida más larga (dos horas, renovado en cada guardado). El CMS nunca usa un archivo de otro cliente
   aunque los datos lo nombren, y `clienta` y `molde` salen de lo guardado. Nada se guarda hasta que la
   clienta guarda. El editor del sitio se organiza en pestañas por parte del documento (secciones,
   contacto y enlaces, colores y movimiento, bandera y buscadores), sin cambiar la forma del dato.

8. **El diseño de las secciones es código compartido en `packages/secciones`.** Tiene los componentes
   por tipo y variante, el renderizador (de `tipo` y `variante` al componente), las paletas como
   variables CSS, el estilo de animación (`useSeMueve` es la única función que pregunta si algo se
   mueve), y los básicos (`Icono`, `Reveal`, `Bandera`, `BotonDeAccion`). Ningún componente escribe
   un color, un texto visible ni una fuente. Las paletas se escriben por su base y el resto se deriva
   (`armarPaleta`), y los valores viven en `@axs/secciones/paletas`, que no importa React.

9. **Dos formas de sitio sobre la misma biblioteca.** Los sitios genéricos de un molde serán una sola
   aplicación que resuelve el sitio por el host y llama al mismo endpoint (proyecto 4: este cambio deja
   el endpoint direccionable por sitio, la aplicación no existe todavía). Un sitio a medida es una
   aplicación propia, con su deploy y su dominio, que importa `packages/secciones` y le suma sus
   exclusivas. Hoy el único es el de Sabrina.

### Cómo se suma y se edita una sección exclusiva de un sitio a medida

Una exclusiva es un tipo con el prefijo del sitio (`sabrinaPilares`, `sabrinaHero`) que vive en cuatro
lugares. No hace falta un componente de edición propio: el formulario es el que Payload arma con los
campos del bloque.

1. Su clave, en la carpeta del molde: `packages/cms-client/src/catalogo/<sitio>/claves.ts`, y en la
   lista del molde (`molde.ts`) con sus variantes.
2. Su esquema del contrato: `packages/cms-client/src/catalogo/<sitio>/esquemas.ts`.
3. Su bloque de Payload: `apps/cms/src/secciones/bloques/<sitio>/`.
4. Su componente, registrado solo en el registro de ese sitio (`REGISTRO_DE_SABRINA` en
   `sites/influencers/sabrina/lib/registro.ts`, que es `combinarRegistros(REGISTRO_DE_CATALOGO, ...)`).

Todos los bloques están en `config.blocks`, pero el panel le ofrece a cada sitio solo los tipos de su
molde (`filterOptions` del campo `secciones`) y el servidor rechaza los demás (regla 1). Una variante
nueva declara su familia de diseño para la regla de familias seguidas, y una paleta nueva pasa los
tests de contraste. Es el camino para la próxima clienta a medida.

### Qué tiene que poner un sitio que use `packages/secciones`

El paquete no importa CSS ni nombra una fuente, un color o un texto. Todo eso lo pone el sitio. La lista
completa y su razón están en `packages/secciones/README.md` (D86 del cambio origen); un test del
paquete (`tokensDelSitio.test.ts`) exige que todo `var(--x)` de las secciones sea de la paleta o esté
en la lista `TOKENS_QUE_PONE_EL_SITIO`, y cada sitio comprueba que define las suyas (el de Sabrina:
`tests/tokensDelPaquete.test.ts`).

- Las dos variables de fuente: `--fuente-titulos` y `--fuente-texto`.
- Los tres radios: `--radio-sm`, `--radio-lg` y `--radio-pill`. Sin ellos las secciones usan el
  respaldo de hoy (12px, 20px y 999px).
- La paleta: `variablesDePaleta(paleta)` en el `style` de `<html>`.
- La hoja de `@phosphor-icons/web` de cada peso que use (`light`, `regular` y `fill`): `Icono` solo
  escribe las clases. No se usa `@phosphor-icons/react`.
- React 19: la regla de mobile de «Sobre mí» y las de otras secciones van en un
  `<style href precedence>` que React 19 sube al `<head>`.
- El margen de los saltos de ancla (`scroll-margin-top`) si el sitio tiene una cabecera fija, y
  `--alto-de-cabecera` en `:root` para lo que se queda quieto al bajar.
- `transpilePackages` con `@axs/secciones` y `@axs/cms-client`, que se distribuyen como TypeScript.
- El estilo de animación: `ProveedorDeMovimiento` con el estilo del sitio, y en CSS cada regla bajo
  `prefers-reduced-motion: reduce` vale también bajo `[data-movimiento="sin-animacion"]`.

## Alternativas consideradas

- **Colección `sitios` con secciones en bloques guardados en tablas** (elegida). Formularios tipados,
  orden por arrastre, claves foráneas a los archivos, y el sitio entero se publica de una vez. A
  cambio, cada tipo o campo nuevo es una migración y las versiones duplican las tablas.
- **La misma colección con `blocksAsJSON`.** La mitad de las tablas y un tipo nuevo sin migración. A
  cambio, vale para todo el adaptador, las fotos de los bloques quedan sin clave foránea (la guardia
  de archivos en uso sería la única defensa) y cambiar la forma de un bloque es transformar JSON a
  mano. Se reconsidera si las tablas se vuelven un problema.
- **Una colección por tipo de sección y el sitio con una relación ordenada a ellas.** Cada sección
  tendría sus propios permisos y versiones. A cambio, publicar el sitio sería publicar varios
  documentos sin atomicidad, la vista previa juntaría borradores de muchos lados y la clienta editaría
  en pantallas separadas.
- **El modelo genérico de `docs/esquema.sql`.** Lo descartó el ADR-002 por formularios y tipos, y esas
  razones siguen.
- **Un global por clienta.** Código y migración por cada alta.
- **El paquete `@payloadcms/live-preview` para la vista al costado.** No está en el lockfile y el
  cambio no suma dependencias; el apretón de manos es corto y el sitio ya tiene el renderizador.

## Consecuencias

- Sumar un molde es declarar sus listas en código y, si trae secciones nuevas, sus bloques y
  componentes. No hay que tocar la colección.
- Cada tipo o campo nuevo de un bloque es una migración. Las versiones duplican las tablas
  (`_sitios_v_blocks_...`) y Postgres trunca en silencio los identificadores de más de 63
  caracteres: toda migración generada se revisa con `grep -oE '"[a-z0-9_]{64,}"'` sin resultados, y
  un bloque o un campo con nombre largo lleva `dbName` corto.
- Los permisos por sección quedan fuera: las secciones son bloques de un solo documento y un permiso
  por sección pediría reglas por bloque dentro de cada guardado.
- La clienta nunca diseña: elige entre opciones ya diseñadas, y toda combinación que el molde permite
  tiene que verse bien. Las tandas de capturas por paleta y variante, y un test por cada regla,
  sostienen eso.
- Lo que queda de los ADR anteriores. Del ADR-001: la ruta custom que arma el contenido en el CMS y el
  contrato Zod validado en el borde. Del ADR-002: nada del modelo, que se reemplaza entero.
- **Lo que se fue.** El global `sitio-sabrina`, la ruta `/api/sitios/sabrina`, `SitioSabrinaSchema`,
  `obtenerSitioSabrina`, el adaptador del contrato viejo, el comando `sitios:copiar` y `clientas.theme`
  ya no existen. La migración `20261217_230302_quitar_sitio_sabrina` suelta las tablas del global y se
  niega mientras el global tenga contenido y Sabrina no tenga sitio (para correr la copia con el código
  anterior). El orden de despliegue está en el `README.md` del cambio origen.
- La copia del global a `sitios` fue un comando y no una migración: la suite arma su base corriendo
  todas las migraciones con la configuración actual, y una migración que leyera el global con la API
  local se rompería cuando el global saliera de la configuración.

## Decisiones que Fabricio todavía tiene que confirmar

Las tomó Axs por delegación del 2026-12-13 y siguen a su revisión. Todo lo que `decisiones.md` del cambio
origen (`docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/decisiones.md`) marca como delegado de
D85 a D104 está a su revisión; lo que sigue son los puntos que esas decisiones señalan de forma explícita.
Entre paréntesis, la decisión que lo dice.

### De D85 a D104

- Las miniaturas de los videos las toma el navegador y se guardan como texto junto al video; la
  alternativa descartada es pedir una foto de portada al subir. Un video viejo guarda su miniatura solo
  al abrir su ficha, y el cuadro mide 320 por el lado mayor. Safari no se probó (D100, D103).
- El editor del sitio en pestañas por parte del documento y no una por sección (D97; propuesta D56).
- Del editor, sin cambio hasta que Fabricio diga: el título de la edición es el nombre del sitio y no
  «Mi sitio», las pestañas bajan a una segunda línea con el sitio al costado, «Cambiar la portada» abre
  «Secciones» con las filas plegadas, y la pestaña «API» y la barra de tamaños de la vista al costado de
  Payload siguen visibles para la clienta (`admin.hideAPIURL` queda para otra tarea) (D98).
- Los archivos de la vista previa en una pestaña y de la vista al costado se leen con el acceso de la
  persona (D88, D92).
- La vista previa: el token se firma al hacer clic y el HTML del panel nunca lo lleva; si la vista previa
  no se puede abrir o mantener, el sitio no muestra lo publicado en silencio sino una página propia, que
  abre en el sitio y no en el panel; y los ajustes que el contrato no admite se muestran con un
  reemplazo neutro y un aviso, no con un 422 (D90, resoluciones 1 a 3; D88 para la página vencida).
- El aspecto de la franja de avisos de la vista previa y si lleva un título, que pediría un campo de
  texto en el contrato (D88).
- El nombre «Frambuesa» de la paleta alternativa, esa paleta y la variante abierta de las preguntas, con
  capturas (D94, D41).
- El aspecto de la bandera de descuento y del botón del pack, con capturas; en la paleta rosa, el botón
  del pack y la franja van en un rosa más profundo que los botones llenos de la portada, la cabecera y el
  contacto (D99).
- Un `POST /versions/:id` propio que restaura como borrador toda versión en borrador, y la conservación
  del cliente y el molde al restaurar (D97).
- Si el límite de 60 pedidos por minuto de la vista al costado alcanza, ahora que reintenta una vez
  (D91, D92), y si el aviso del espacio se quita cuando se edita desde el espacio de Axs (D97).
- Si los radios pasan a las paletas o al paquete cuando entre el segundo sitio (D85).
- El seguimiento de accesibilidad de la paleta rosa de hoy: blanco sobre el acento a 2,58:1 en los
  botones principales, la banda de pilares a 3,57:1, los textos tenues sobre fondos teñidos y los nombres
  de «Marcas». Mueve píxeles de lo publicado, así que va en un cambio aparte (D94, D95).
- `happy-dom` 21.0.4 como dependencia de desarrollo de `packages/secciones` y del sitio de Sabrina, para
  probar el dispositivo y Lenis sin `jsdom` (D89).
- Lo que quitó la tarea 19: la copia del global (`sitios:copiar`) se va y producción la corre con el código
  anterior; la migración se niega si Sabrina no tiene sitio y no mira qué contiene; `cms:seed` reinicia el
  sitio de Sabrina con el contenido de referencia (D102, D104).

### Anteriores a D85

Caen fuera del rango de la fase 2, pero también esperan su confirmación.

- `clienta` y `molde` solo cambian en un guardado publicado (D64).
- Despublicar solo se hace pidiéndolo, para toda persona, también Axs y el actor de sistema (D70).
- Una acción «enlace» sin dirección no se guarda ni como borrador (D79).
- La regla transitoria de que el sitio de Sabrina solo se publicaba con todas sus secciones, visibles y en
  orden, mientras sirvió el contrato viejo (D78). La tarea 13 la quitó; se anota para que figure.
- El criterio para comparar capturas de las tareas 13 a 21, que reemplaza el «cero píxeles distintos» del
  plan (D80), y el paso 0 del procedimiento: el zoom del navegador (D82).
