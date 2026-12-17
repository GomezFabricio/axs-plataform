# Diseño: biblioteca de secciones

**Estado:** escrito (2026-12-13); plan escrito y puesto al día el 2026-12-17. La sección 22 suma
lo que entró ese día (parte 2 del panel y pedidos de Fabricio); manda sobre lo que contradiga
más arriba, y cada punto afectado lo dice.
**Proyecto:** 3 del orden de `docs/modelo-de-negocio.md` (sección 9). Responde también lo que la
sección 10 de ese documento deja para este proyecto.
**Parte de:** el relevamiento del 2026-12-13 (`.superpowers/sdd/proyecto-3-relevamiento.md`),
con el código leído en el commit `8896ea1` y Payload 3.93.0 tal como está instalado.

Marcas: **[Decidido]** lo decidió Fabricio. **[Delegada]** decisión delegada (2026-12-13), a
revisar por Fabricio: él delegó las decisiones de producto de este documento. **[Propuesta]** la
agrega o la corrige este diseño y espera su visto bueno.

---

## 1. Qué se construye y por qué

Lo que pide el modelo de negocio: "Secciones con variantes, orden, paletas y estilo de
animación; borrador, vista previa y publicación; el sitio de Sabrina rehecho encima con su
diseño." [Decidido]. El público ve exactamente el mismo sitio de Sabrina antes y después.
[Delegada]

Después de Sabrina vienen el molde de marca personal y, en el lanzamiento, el de perfumerías
como un molde más. [Decidido, 2026-12-13]. Nada de lo que se construye acá puede suponer que
todo sitio es de marca personal: las perfumerías venden y van a pedir precios y una acción que
algún día abra la tienda.

**Qué significa "logrado":**

- El sitio de Sabrina se arma con una lista de secciones que llega del CMS, en el orden, la
  variante, la paleta y el estilo de animación que ella eligió.
- Ningún componente escribe un color, un texto visible ni el orden de las secciones.
- La clienta trabaja en borrador, mira la vista previa, publica y vuelve a una versión anterior.
  El público ve solo lo publicado.
- Lo que el diseño no puede mostrar, el panel no lo deja guardar, tampoco por la API.
- Sumar un molde es declarar sus listas en código y, si trae secciones nuevas, sus bloques.

**Qué sería un fracaso aunque funcione:** que el público note el cambio; que una clienta pueda
dejar su sitio feo con el panel; que alguien lea el borrador de otra clienta; que el contenido
real de Sabrina se pierda en la mudanza.

## 2. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Catálogo | claves de tipos de sección, variantes, paletas y estilos | `packages/cms-client/src/catalogo/` |
| Molde | qué puede usar un sitio construido sobre él | código, junto al catálogo |
| Sitio | contenido y elecciones de una clienta | colección `sitios` |
| Contrato | lo que recibe un sitio (Zod) | `packages/cms-client` |
| Biblioteca | componentes por sección y variante, paletas como variables CSS, estilos, renderizador | `packages/secciones` |
| Bloques | la forma de cada sección en el panel, también las exclusivas | `apps/cms/src/secciones/` |
| Sitio a medida | sus exclusivas, su tipografía y su deploy | `sites/<rubro>/<clienta>/` |

**El diseño de las secciones es código compartido.** [Delegada]. El renderizador lleva de `tipo`
y `variante` a un componente; un sitio a medida le suma sus exclusivas. Ningún sitio escribe un
color: las paletas son conjuntos de variables CSS. [Delegada]

**Las claves van en `cms-client`.** [Propuesta]. El CMS las necesita para restringir el panel y
el contrato para tipar, y ninguno de los dos puede importar React. Si vivieran en `secciones`,
ese paquete y `cms-client` dependerían uno del otro. Las claves no son diseño: `cms-client` sigue
sin diseño.

## 3. Moldes

Un molde declara en código lo que puede usar un sitio construido sobre él. [Delegada]. Es el
principio del catálogo de permisos: la lista en el código, las elecciones en la base.

- **Tipos de sección** y, por cada uno, **las variantes** que ofrece.
- **Paletas** y **estilos de animación**.
- **Obligatorias:** tipos que no se quitan ni se ocultan. [Propuesta]
- **Al principio:** tipos que, si están, van primeros. [Propuesta]
- **Mínimo de secciones visibles,** contando las obligatorias. Es un valor del molde en código, no
  un parámetro del panel. [Delegada]

Cada variante declara su **familia de diseño** (`imagenYTexto`, `lista`, `frase`, `portada`...)
para la regla 5 de la sección 6. [Propuesta]

**Sabrina tiene un molde propio,** `sabrina`: sus exclusivas, las de catálogo, sus dos paletas y
los estilos `suave` y `sin-animacion`. [Delegada]. Su portada es la única obligatoria y va
primera; cualquier otra sección se puede ocultar, mientras queden al menos 4 visibles contando la
portada, así no se publica una página que sea solo la portada. El botón flotante de WhatsApp no
es una sección y queda siempre, así el sitio nunca pierde la forma de contacto. [Delegada]. El
molde lo elige Axs al crear el sitio; la clienta no lo cambia.

## 4. Qué pasa con los 14 bloques de hoy

| Bloque de hoy | Destino | Por qué |
|---|---|---|
| `faq`, `testimonios`, `sobreMi`, `contacto`, `marcas`, `comoTrabajo`, `proposito` | catálogo, en `packages/secciones` | núcleo compartido o propio de marca personal [Delegada] |
| `hero`, `pilares`, `experiencias`, `pack`, `reels` | exclusivas de Sabrina, una variante cada una | diseño hecho para ella [Delegada] |
| `config` | ajustes del sitio | nombre, WhatsApp y paleta son del sitio entero |
| `redes` | ajustes del sitio: el pie, como enlaces libres (sección 22) | la cabecera y el pie no ocupan lugar (modelo, sección 2.1) |
| cabecera y botón flotante | componentes del sitio a medida | hoy no tienen bloque; leen los ajustes |

Las exclusivas llevan el prefijo del sitio (`sabrinaHero`, `sabrinaPilares`...), para que la
portada de un molde futuro no choque con la de Sabrina. [Propuesta]

**Los reels son una sección exclusiva que la clienta edita,** no una de lujo. [Delegada]

**Se va el acento en hexadecimal libre** (`config.acento`, `config.acentoSuave`). Hoy la clienta
puede poner cualquier color, y el rosa para texto chico (`--acento-texto`) y la sombra del acento
no cambian con él: un acento distinto ya rompe el contraste. Lo reemplaza la paleta.
`config.instagram` y `config.tiktok` no los muestra el sitio y se descartan. [Propuesta]

## 5. El modelo en Payload

**Una colección `sitios`, un documento por clienta,** en lugar del global. [Delegada]. Un global
es único por instalación: cada clienta nueva sería código y migración.

- `clienta`: relación única. El sitio se identifica por el `slug` de su clienta.
- `molde`: `select` con los moldes del código. Lo fija Axs.
- `paleta`, `estiloDeAnimacion`: `select` con las opciones del molde.
- `bandera`: `texto`, `accion` opcional, `venceEl` opcional. Vence al terminar ese día en hora
  de Argentina. [Delegada]. Es una franja arriba del sitio, nunca encima de las fotos
  (`docs/modelo-de-negocio.md:174,178`): va en el flujo de la página, encima de todo, y la
  cabecera fija se corre solo mientras la franja se ve. Sin bandera cargada el público no ve
  nada distinto. Fabricio aprueba su aspecto con capturas antes de fusionar. [Delegada]
- `seo`: `titulo`, `descripcion`, `imagen` [Delegada] y `descripcionAlCompartir` opcional, porque
  hoy la de Open Graph es distinta de la de la página [Propuesta].
- `cabecera`, `pie`, `datosDeContacto`: los textos, redes, ubicación y WhatsApp de hoy. El grupo
  no se llama `contacto` para no chocar con el tipo de sección `contacto`. [Delegada]
- `secciones`: campo `blocks`. [Delegada]

**Las secciones.** Las definiciones de bloque son compartidas: van en `config.blocks` y el campo
las nombra con `blockReferences` (Payload 4 lo une con `blocks` y trae un codemod). El orden del
arreglo es el de la página y el panel lo deja arrastrar. Cada bloque lleva `variante` y `visible`
(encendida por defecto). `filterOptions` del campo limita los tipos al molde; Payload lo evalúa
con los datos del documento y rechaza al guardar un bloque no permitido, dentro de la validación
del campo (`fields/config/types.d.ts:1259-1260`, `fields/hooks/beforeChange/promise.js:213-226`).
Esa validación no corre al guardar un borrador (`promise.js:121`, `skipValidation`): ver la
sección 6. Se guardan en tablas, una
por tipo, no como JSON: así las fotos y los videos quedan atados por clave foránea a `medios` y
`videos`. [Propuesta, la opción por defecto del adaptador]

**El ADR-005 reemplaza al ADR-002.** [Delegada]. Dice: colección con bloques tipados y no el
modelo genérico de `docs/esquema.sql`; catálogo y moldes en código; los sitios genéricos son una
sola aplicación que resuelve el sitio por el host; los a medida, una aplicación cada uno que
importa `packages/secciones`. [Delegada]. Este proyecto deja el endpoint direccionable por sitio;
la aplicación genérica es del proyecto 4.

## 6. Reglas que cierra el panel

Cada regla se comprueba en el servidor, también por la API, y tiene su test. Que el panel no
muestre una opción es comodidad; la regla es la validación.

**Cuándo corre cada una.** [Delegada]. En cada guardado, borradores incluidos, las que protegen
el dato: 1, 7, 8, 9. Solo cuando el resultado queda publicado: las obligatorias y el mínimo de
secciones visibles del molde (parte de la 3), 2 a 5, 6, 10 y la validez de las acciones `seccion`
(sección 8). Un borrador puede quedar a mitad de camino; lo publicado, nunca.

**Dónde corren.** Payload 3.93 no corre la validación de los campos al guardar un borrador si
`drafts.validate` está apagado (`fields/hooks/beforeChange/promise.js:121`), y eso incluye el
`filterOptions` de los bloques. Por eso las reglas de cada guardado van en un hook de la colección
que corre siempre, no solo en el `validate` de cada campo. Encender `drafts.validate` exigiría los
obligatorios en cada borrador, que es justo lo que no se quiere. [Propuesta]

1. **Solo tipos, variantes, paletas y estilos del molde.** El `filterOptions` de un `select` solo
   filtra lo que se ve: la regla compara contra el molde.
2. **Un tipo no se repite** en un sitio, por ahora. [Delegada]
3. **Mostrar y ocultar** en los dos planes [Delegada], salvo las obligatorias del molde (para
   Sabrina, solo la portada) y sin bajar del mínimo de visibles del molde (para Sabrina, 4 con la
   portada) [Delegada].
4. **Lo que va al principio va al principio.** Sin esto, la portada podría quedar al medio.
   [Delegada]
5. **No más de dos secciones visibles seguidas de la misma familia.** Es la regla de layout de
   `docs/anti-ia-principios.md` (sección 4), que con el orden libre deja de cumplirse sola.
   [Delegada]. Las familias se asignan por cómo se ve cada diseño, no para que pase el orden de
   Sabrina; si su orden no pasa, la copia lo informa y no toca nada (sección 14).
6. **Un destacado por lista.** [Delegada]. En testimonios, a lo sumo un `destacado`; en los
   pilares, a lo sumo un `grande` y una `banda`. Hoy el segundo desaparece sin aviso.
7. **Íconos de una lista cerrada.** Hoy el nombre del ícono es texto libre y uno mal escrito no se
   ve.
8. **Todo enlace es `https://` válido o una acción.** Hoy los del pie (`redes[].url`) terminan en
   un `href` sin validar, a diferencia de los de los reels.
9. **Largos máximos** por campo, los que su diseño soporta.
10. **Listas con al menos un elemento** donde el diseño no tiene versión vacía.

La vista previa muestra un borrador tal cual, aunque incumpla una regla de publicación: arriba de
la página lista lo que impediría publicarlo, para que la clienta no lo descubra al apretar
"Publicar". [Propuesta]

## 7. Paletas, tipografía y estilos de animación

**Paletas.** Variables con nombres por función, no por color: `--fondo`, `--fondo-alterno`,
`--superficie`, `--acento`, `--acento-suave`, `--acento-texto`, `--texto`, `--texto-secundario`,
`--texto-tenue`, `--borde`, `--borde-tenue` y las sombras tintadas. `--marron` sirve para
Sabrina, no para una sección que va a usar otro sitio. [Propuesta]

Entra el mecanismo, la paleta actual de Sabrina como variables y una alternativa dentro de su
marca, para probar el cambio de punta a punta. [Delegada]. Toda paleta de un molde se ve bien en
todas sus secciones. [Delegada]. La alternativa respeta la sección 1 de las reglas anti-IA: nada de
crema genérico con bronce. La propone quien la construye, igual que la segunda variante de
preguntas, y Fabricio aprueba las dos con capturas antes de fusionar la rama. El sitio publicado de
Sabrina sigue con su paleta y su variante de hoy. [Delegada]. Las paletas se definen en código
(sección 16). Antes hay que pasar a variables los cerca de cien colores escritos hoy
en los componentes (93 según el relevamiento, 37 en la portada).

**Tipografía.** También son variables (`--fuente-titulos`, `--fuente-texto`) y las fija el sitio:
la clienta no elige tipografías. Una sección de catálogo nunca nombra una fuente. [Propuesta]

**Estilos:** `suave` (el movimiento de hoy) y `sin-animacion`; `expresiva` después. [Delegada].
`sin-animacion` se comporta como quien pidió menos movimiento: todo estático y Lenis apagado.
`useReducedMotion` de Framer Motion 12.40, que usan hoy los componentes, solo lee el dispositivo
(`MotionConfig` no lo cambia). La biblioteca expone una sola función para preguntar si se mueve, y
todo componente la usa. [Propuesta]

## 8. La acción de una sección

Existe desde este proyecto. [Delegada; el modelo de negocio, sección 4, ya pedía que exista]. Una
acción es un dato con `tipo`:

- `whatsapp`: abre el chat del sitio, con un mensaje inicial opcional.
- `enlace`: una dirección `https://`.
- `seccion`: lleva a otra sección del sitio. Hoy el botón secundario de la portada apunta a
  `#pilares`, escrito en el código: si la clienta oculta los pilares, apunta a nada. El destino
  es un **tipo** de sección (no se repiten), y el ancla es el tipo sin el prefijo del sitio: los
  anclas de hoy, `#pilares`, `#contacto` y `#reels`, quedan iguales aunque el tipo sea
  `sabrinaPilares`. Al publicar se rechaza una acción hacia una sección oculta o quitada.
  [Delegada]

Después entra `modulo` (tienda, turnos) sin rehacer las secciones. Los botones de la portada, el
pack, los reels, la bandera y el botón flotante llevan una acción; su valor inicial es lo que
hacen hoy.

**El formulario de contacto pasa a ser una acción de WhatsApp.** [Delegada]. Se ve igual; al
enviar arma el mensaje con lo escrito y abre WhatsApp. [Propuesta, para que el sitio se vea igual]

## 9. Borrador, publicación y versiones

Drafts y versiones de Payload en `sitios`, sin guardado automático. El endpoint público sirve
solo lo publicado; leer un borrador pide sesión y permiso. [Delegada]

- Un borrador puede quedar incompleto. Cada guardado corre las reglas que protegen el dato;
  publicar exige además los obligatorios y las reglas de publicación, con el reparto de la
  sección 6. [Delegada]
- Volver atrás es la restauración de Payload, como borrador; después se publica y pasa por las
  mismas reglas. [Propuesta]
- Versiones por sitio: el valor por defecto de Payload (100).

**Permiso nuevo `sitio.publicar`,** de nivel clienta, requiere `sitio.editar`. [Delegada]. Es un
permiso normal, no reservado. [Decidido por Fabricio que los permisos se separan en normales y
reservados; la clasificación es Propuesta]

**"Publicar" es todo lo que cambia lo que ve el público.** Tres caminos, cada uno con su test:
guardar con estado `published`; guardar sin modo borrador (un `PATCH` sin `draft=true` escribe
sobre lo publicado); restaurar como publicada (en 3.93 `restoreVersion` le pasa a la regla
`update` el estado que escribe, `data._status`). [Propuesta]

**Despublicar el sitio entero es solo de Axs** (`clientas.editar`), no lo da `sitio.publicar`.
Un despublicar por error hace desaparecer el sitio, y la página de "sitio no disponible" no
existe hasta el proyecto de cobros. La clienta que quiere bajar su sitio se lo pide a Axs.
[Delegada]. Tiene su propio test: con `sitio.publicar` y sin `clientas.editar`, se rechaza.

**Nadie termina pudiendo menos que hoy.** La Dueña lo tiene sola (tiene todo lo de nivel
clienta). La migración que da de alta la clave lo suma **a todo perfil con `sitio.editar`**, no
solo a "Editora": hoy editar es publicar, y un perfil armado a mano no tiene que perder nada.
[Propuesta; la delegada nombraba a "Editora"]. El arnés de tests por permiso del proyecto 2 le
exige su par.

## 10. Vista previa

Vuelve a pedir el borrador al endpoint con un token de vida corta, sin la dependencia de live
preview. [Delegada]. No hace falta: el sitio recibe el contrato armado, no el documento de
Payload, y sin guardado automático no hay nada que refrescar en vivo. **Actualizado el
2026-12-17:** esto sigue valiendo para la vista previa en una pestaña; además entra la vista al
costado mientras se escribe, sin la dependencia (sección 22).

1. `admin.preview`, que Payload calcula en el servidor, firma un token **propio** (sitio,
   persona, pocos minutos) si la persona tiene `sitio.ver` sobre esa clienta. No se usa el token
   de sesión que Payload le ofrece: en una dirección sería una sesión entera. [Propuesta]
2. La ruta `/vista-previa` del sitio pregunta al CMS si el token vale y solo entonces enciende
   `draftMode` de Next y guarda el token en una cookie.
3. En modo borrador la página pide el contenido con el token en un encabezado, sin caché. El CMS
   revisa firma, vencimiento, sitio y que la persona siga teniendo el permiso.

Muestra el último borrador guardado, sin las secciones ocultas. La dirección base del sitio sale
de una variable de entorno si está definida y, si no, del dominio de la clienta, que en
desarrollo está vacío. [Delegada]

## 11. Acceso y aislamiento

Todo pasa por el motor de permisos (`permisos/acceso.ts`) y el aislamiento por clienta. Ninguna
regla pregunta por un rol ni por un perfil. Los permisos por sección quedan afuera (sección 20).
[Delegada]. El único permiso nuevo es `sitio.publicar`; `sitio.ver` y `sitio.editar` ya existen.

- `read`: `regla("sitio.ver", { campoClienta: "clienta" })`. `update`: `sitio.editar`, más
  `sitio.publicar` en los tres caminos de la sección 9.
- Crear un sitio: `clientas.crear`. Borrarlo: `clientas.borrar`. Fijar o cambiar su `molde` o su
  `clienta`, y despublicarlo: `clientas.editar`. Los tres son de nivel plataforma y piden alcance
  `todas`: armar, borrar o bajar un sitio es trabajo de Axs. [Delegada]
- **`readVersions` con regla explícita,** filtrada por `version.clienta`. En 3.93, sin regla,
  `executeAccess` deja pasar a cualquiera con sesión: una editora de otra clienta leería los
  borradores de Sabrina. [Propuesta]
- Fotos y videos de un bloque: `filterOptions` limita a los archivos de la clienta del documento
  (`data.clienta`), no a los de la persona, así Fabricio no le pone a Sabrina una foto ajena.
- Carga inicial y copia de contenido operan con el actor de sistema.

## 12. El contrato

Lo que recibe un sitio, en `packages/cms-client`: [contenido Delegada; forma Propuesta]

- `slug` y `ajustes`: nombre, paleta, estilo de animación, URL del sitio (del dominio de la
  clienta), WhatsApp, `seo`, `bandera` (nula si no hay o venció), `cabecera` y `pie`.
- `secciones`: solo las visibles, en orden. Una unión discriminada por `tipo`, con un esquema Zod
  por tipo: `{ id, tipo: "faq", variante: "acordeon" | "abierta", titulo, items }`. Una variante
  desconocida falla en el borde, como hoy. Los esquemas de las exclusivas van en
  `packages/cms-client/src/catalogo/`, en una carpeta por molde (`catalogo/sabrina/`). [Delegada]
- Imágenes como hoy: `{ url, textoAlternativo, ancho?, alto? }`. Acciones como en la sección 8.
- Un sitio sin ninguna versión publicada responde 404, y el cliente sigue lanzando su error de
  siempre (`ErrorCms`). [Delegada]

**Endpoint:** `GET /api/sitios/<slug>/contenido`, con el límite de peticiones de hoy.
`/api/sitios/sabrina` es una ruta fija que en Next le gana a una con parámetro en la misma
dirección, así que mientras convivan el contrato nuevo necesita otra. [Propuesta]. Cliente:
`obtenerSitio(slug, { tokenDeVistaPrevia? })`; con token sin caché, sin token `revalidate: 60`
como hoy. La aplicación genérica traducirá host a `slug` y llamará a este mismo endpoint.

**Todo texto visible pasa al CMS.** [Delegada]. Título, descripciones y URL del SEO,
"Charlemos", "También organizo", los textos del formulario, la ubicación del JSON-LD (hoy
"Formosa" está escrito en la página). El color de la barra del navegador sale de la paleta. Se
descartan las `keywords`, que no se ven. Las etiquetas de accesibilidad que describen un control
("Siguiente reel") quedan en el componente: no se ven y no cambian entre clientas. [Propuesta]

## 13. Cómo sigue funcionando Sabrina y cómo se prueba que se ve igual

Mientras dura el cambio, `/api/sitios/sabrina` sigue con el contrato de hoy: primero desde el
global, desde el paso 3 de la sección 14 por un adaptador sobre `sitios`. El sitio cambia de
contrato en un solo commit. Lo viejo se borra en el paso 4.

- **Test de contrato:** con el contenido de Sabrina cargado, la salida de `/api/sitios/sabrina`
  armada desde el global es igual a la del adaptador, sin los datos del archivo (como
  `sinDatosDelArchivo` en `endpoint-sitio.test.ts`). Cada campo de hoy tiene lugar en el modelo
  nuevo o figura en una lista de descartados; el test exige esa lista exacta.
- **Test del contrato nuevo:** `/api/sitios/sabrina/contenido` devuelve el contenido de
  referencia nuevo.
- **Capturas a 1440 y 390,** página entera, antes y después, con el mismo contenido: con
  movimiento reducido emulado, comparadas píxel a píxel; y con movimiento, recorridas por una
  persona. La portada ya cae a una primera escena estática con movimiento reducido
  (`HeroEstatico` en `Hero.tsx`): la comparación píxel a píxel cubre esa portada y la persona
  revisa la animada. Toda diferencia se explica o se arregla. [Delegada]
- **La misma tanda prueba lo nuevo:** cada sección de catálogo con cada paleta del molde, la
  segunda variante de preguntas, `sin-animacion` y la bandera.

## 14. La mudanza del contenido

Cuatro pasos, y primero el test que migra una base con contenido (D23 de
`2026-11-test-cms-suite`). [Delegada]

1. **Sumar** la colección, los bloques, el endpoint nuevo y el permiso. El global no cambia.
2. **Copiar.** Un script (`payload run`) lee el global con la API local y crea el sitio de
   Sabrina, publicado, con el actor de sistema. Compara solo `acento` contra las paletas del
   molde; si no coincide, muestra el valor guardado y las opciones válidas y no escribe nada.
   Lo mismo si falta algo obligatorio o si el orden guardado no pasa la regla 5 de la sección 6.
   Si el sitio ya existe, no hace nada. [Delegada]
3. **Comprobar:** el test de contrato en verde, el endpoint viejo al adaptador, el sitio al
   contrato nuevo, capturas.
4. **Quitar** el global, su endpoint, `SitioSabrinaSchema`, `obtenerSitioSabrina` y
   `clientas.theme` (nadie lo lee). La migración que borra las tablas viejas se detiene si el
   global tiene contenido y Sabrina no tiene sitio.

**La copia es un script y no una migración.** [Propuesta]. La suite arma su base corriendo todas
las migraciones con la configuración actual: una migración que lea el global con la API local se
rompe cuando el global sale de la configuración, y una que escriba con la API local escribe con el
esquema de mañana sobre una base de ayer. Por eso el test de D23 vive en los pasos 1 a 3 (arma la
base hasta el paso 1, carga el global, corre la copia, compara), y en el paso 4 lo reemplaza el
test de que la migración de quitar se niega si no se copió.

**La base de Fabricio** (`axs_cms`: la maneja `push` y nunca se migra). Pasos que corre él, que
quien construye ensaya antes sobre dos copias:

0. **Antes que nada, la base tiene que haber pasado por los proyectos anteriores.** `axs_cms` es anterior
   a los perfiles, los videos y los sitios: si todavía tiene el modelo anterior (la columna `rol` de
   `usuarios`, sin la tabla `perfiles`), arrancar Payload con `push` sobre ella le hace preguntas («created or
   renamed», «Accept warnings») y una respuesta equivocada puede borrar datos. Primero, los pasos 0 a 5 de la
   cabecera de `apps/cms/src/scripts/quitar.ts` (perfiles) y los de «Para pasar tu entorno local» de
   `docs/auditoria/cambios/2026-12-feat-panel-espacios/README.md`.
1. Respaldo, y comprobar que no está vacío:
   `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-secciones.dump` y
   `ls -l ~/axs_cms-antes-de-secciones.dump`.
2. Con el código del paso 1: `pnpm --filter @axs/cms dev`, abrir el panel una vez para que `push`
   cree las tablas, cortar con Ctrl+C. **Si Payload pregunta algo sobre el esquema («created or renamed» o
   «Accept warnings»), apretar Ctrl+C y no responder nunca:** el proceso termina y la base queda como estaba;
   quiere decir que falta un paso del 0.
3. Copiar con el script del paso 2, con la base en la línea de comando (`DATABASE_URI=... PAYLOAD_SECRET=...
   MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar`; la línea exacta está en la cabecera de
   `apps/cms/src/scripts/copiar.ts`). El comando no usa la base del `.env`: sin `DATABASE_URI` en la línea se
   niega. Si se detiene, dice por qué y no escribió nada. Lo que prueba que copió es el texto («Copiado: ...» o «ya
   tiene su sitio»), no el código de salida: Ctrl+C en «Accept warnings» también sale con 0 y no copia nada.
4. Cargar el dominio de Sabrina en su clienta si está vacío (lo usa el SEO).
5. Mirar `/api/sitios/sabrina/contenido` y el sitio en local.
6. Con el código del paso 4, `push` pregunta antes de borrar las tablas del global: aceptar solo
   después del paso 5.

## 15. Archivos en uso

La guardia que impide borrar un archivo en uso mira todos los sitios, lo publicado y el último
borrador de cada uno; en los pasos 1 a 3, también el global. [Delegada]. Busca por los campos de
archivo de la configuración, no por el nombre `imagen`, para que cuente la imagen del SEO.
[Propuesta]. Las versiones viejas no cuentan: restaurar una cuya foto se borró deja el campo
vacío, y publicarla falla por obligatorio. Es ruidoso, no silencioso.

## 16. Parámetros

Ninguno nuevo. **Las paletas se definen en código,** por molde. [Delegada]. La sección 1 del
modelo de negocio las pone entre los parámetros del panel, pero cada paleta tiene que verse bien
en cada sección del molde, y eso es diseño, que el mismo documento dice que no se parametriza.
Cuando exista el panel de parámetros, podría serlo cuáles paletas ya diseñadas de un molde están
activas.

## 17. Tests

- **CMS:** cada regla de la sección 6; cada camino de publicar; la lectura de borradores y
  versiones entre clientas; el token (vencido, de otro sitio, de una persona sin permiso); la
  guardia de archivos; la copia; el endpoint. Los nombres de perfil, solo en las fábricas.
- **Paquete y sitio**, que hoy no tienen. [Delegada]. Vitest 5.1.0 ya está en el lockfile (lo usa
  el CMS): se suma como dependencia de desarrollo con esa versión, sin nada nuevo. Se renderiza
  con `react-dom/server`, sin navegador ni DOM simulado. Cada tipo y variante de cada molde tiene
  componente; cada sección se arma con cada paleta y estilo de su molde; ningún archivo de
  `packages/secciones` ni de los componentes del sitio tiene un color escrito (un test que busca
  hexadecimales y `rgb(`); el contrato acepta el contenido de referencia y rechaza una variante
  desconocida.
- `pnpm test` desde la raíz corre todos los paquetes, así el CI los toma sin cambios. El build
  del sitio sigue fuera del CI (D8 de `2026-11-test-cms-suite`).

## 18. Riesgos

De más a menos dañino, con lo que lo detecta.

1. **Una clienta lee el borrador o las versiones de otra** (`readVersions` sin regla, o el token).
   Detecta: tests entre clientas por REST y API local para `read`, `readVersions` y el endpoint
   con token, y romper cada regla a propósito sobre una copia.
2. **Se pierde contenido real en la mudanza.** Detecta: el test de contrato con su lista exacta
   de descartados, el ensayo sobre dos copias de `axs_cms` y el respaldo.
3. **Alguien sin `sitio.publicar` publica** por uno de los tres caminos, o una clienta despublica
   su sitio. Detecta: un test por camino, el de despublicar y el arnés por permiso.
4. **Un borrador guarda algo que el molde no permite.** Payload no valida los campos de un
   borrador. Detecta: tests de guardado en borrador, por REST, para cada regla de cada guardado.
5. **El público ve un cambio.** Detecta: las capturas píxel a píxel con movimiento reducido.
6. **Una combinación aceptada se ve rota.** Detecta: la tanda de capturas por paleta y variante, y
   un test por cada regla de la sección 6.
7. **Nombres demasiado largos.** Las versiones duplican las tablas (`_sitios_v_blocks_...`);
   Payload valida el largo de las tablas, no el de las restricciones. Detecta: generar y aplicar la
   migración sobre una base `axs_verif_*` y revisar nombres; `dbName` corto donde haga falta.
8. **Se borra un archivo de una versión vieja.** Detecta: el test de restaurarla y publicarla,
   que tiene que fallar con un mensaje claro.
9. **El proyecto 2 cambia `acceso.ts` mientras tanto.** Detecta: arrancar con él ya fusionado.
   **Actualizado el 2026-12-17:** la rama sale de la punta de `feat/panel-espacios`, que ya trae el
   proyecto 2 y la parte 1 del panel, sin fusionar todavía (PR 7 de una cadena); si un PR anterior
   cambia, la rama se rebasa sobre él.

## 19. Enfoques considerados

- **Colección `sitios` con secciones en bloques guardados en tablas** (elegido). Formularios
  tipados, orden por arrastre, claves foráneas a los archivos, y el sitio entero se publica de una
  vez. A cambio, cada tipo o campo nuevo es una migración, y las versiones duplican las tablas.
- **La misma colección con `blocksAsJSON`.** La mitad de las tablas y un tipo nuevo sin
  migración. A cambio, vale para todo el adaptador, las fotos de los bloques quedan sin clave
  foránea (la guardia sería la única defensa) y cambiar la forma de un bloque es transformar JSON
  a mano. Se reconsidera si las tablas se vuelven un problema.
- **Una colección por tipo de sección, y el sitio con una relación ordenada a ellas.** Cada
  sección tendría sus propios permisos y versiones, y eso abre los permisos por sección. A cambio,
  publicar el sitio sería publicar varios documentos sin atomicidad, la vista previa juntaría
  borradores de muchos lados y la clienta editaría en pantallas separadas.
- **El modelo genérico de `docs/esquema.sql`**: el ADR-002 lo descartó por formularios y tipos, y
  esas razones siguen. **Un global por clienta**: código y migración por cada alta.

## 20. Fuera de alcance

La aplicación genérica, los moldes de otros rubros, la cantidad de lugares por molde, los precios
promocionales (esperan una sección con precios), las secciones de lujo, `expresiva`, los permisos
por sección, el envío real del formulario y los módulos de tienda y turnos. [Delegada]

**Los permisos por sección se postergan otra vez,** a después de este proyecto. El diseño de
perfiles y permisos decía que llegaban con esta biblioteca. Se postergan porque las secciones son
bloques dentro de un solo documento (un permiso por sección pediría reglas por bloque dentro de
cada guardado), ninguna clienta tiene hoy más de una persona (`maximoDePersonas` vale 1) y el costo
todavía no se justifica. [Delegada]

## 21. Qué queda para quien lo construya

- Los nombres de las variantes (acá, `acordeon` para las preguntas de hoy y `abierta` para la
  nueva, con todas las respuestas a la vista); el diseño de esa variante, de la paleta
  alternativa y de la bandera, que aprueba Fabricio con capturas antes de fusionar.
- Las familias de cada variante (por cómo se ve), los largos máximos y la lista de íconos.
- La forma exacta del contrato, del token y de la función de movimiento.
- Dónde comprueba la copia que el acento coincide con una paleta (los valores viven en
  `packages/secciones`).
- Separar `docs/anti-ia-principios.md` en reglas para todos los sitios, que el panel hace cumplir,
  y la calibración de Sabrina (paleta, tipografía, diales), que pasa a su sitio. Lo pide la
  sección 10 del modelo de negocio. La regla de layout se lee de dos formas ("la siguiente que sea
  distinta" y "máximo dos seguidas"); este diseño usa la segunda.
- El ADR-005 y la actualización de `docs/arquitectura/overview.md`.
- El orden de las tareas, dentro de los cuatro pasos de la sección 14.

## 22. Lo que entra el 2026-12-17: la parte 2 del panel y los pedidos de Fabricio

La parte 2 del panel por espacios va con este proyecto (D4 y "Parte 2" del README del panel), y
Fabricio pidió el 2026-12-15 y el 2026-12-17 cosas que caen acá. Las decisiones están en D52 a D58
y en DP25 a DP30 del plan.

- **El editor del sitio en pestañas, con el sitio al costado.** [Decidido: la maqueta aprobada].
  Las pestañas siguen las partes del documento: «Secciones» (la lista ordenada), «Contacto y
  enlaces», «Colores y movimiento», «Bandera» y «Buscadores». [Propuesta: la maqueta tenía una
  pestaña por parte del sitio porque se dibujó sobre el global de orden fijo]. El resumen de la
  clienta suma atajos a cada parte.
- **El sitio al costado cambia mientras se escribe**, antes de guardar. [Decidido, 2026-12-15].
  Usa la vista en vivo de Payload (el formulario manda los datos sin guardar al marco) sin su
  paquete `@payloadcms/live-preview`, que no está en el lockfile: el sitio hace el apretón de manos
  y le pide al CMS el contrato armado con esos datos, con el mismo token propio de la sección 10,
  de vida más larga (dos horas). El CMS nunca usa un archivo de otro cliente aunque los datos lo
  nombren, y `clienta` y `molde` salen de lo guardado. Nada se guarda hasta que la clienta guarda.
  [Propuesta]
- **Paletas e íconos que se eligen viéndolos.** [Decidido: la maqueta]. Son solo presentación: las
  reglas 1 y 7 de la sección 6 siguen en el servidor.
- **Enlaces libres en el pie.** [Decidido, 2026-12-15]. `redes` pasa a `pie.enlaces`: texto libre,
  ícono de la lista y dirección `https://`. Vive en el pie, no como sección. [Propuesta]
- **Miniaturas de los videos.** [Decidido, 2026-12-15, que hagan falta]. El navegador toma un
  cuadro del video al subirlo y se guarda junto al video; Payload no genera una imagen de un MP4 y
  en el servidor haría falta `ffmpeg`. [Propuesta]
- **El mínimo de 10 caracteres de la contraseña vale por todos los caminos** (la cuenta, la ficha,
  el alta, el primer registro y el restablecimiento por token). [Decidido, 2026-12-17, D18 del
  panel]
- **Cómo se edita una sección exclusiva de un sitio a medida:** ya lo resuelven los moldes. Su
  clave y su esquema van en la carpeta del molde en `cms-client`, su bloque en
  `apps/cms/src/secciones/bloques/<sitio>/` y su componente en el registro de su sitio; el panel
  se lo ofrece solo a los sitios de ese molde y el servidor rechaza los demás. El formulario es el
  que Payload arma con los campos del bloque. [Propuesta]
- **El panel encuentra el sitio en `sitios`** desde el paso 3 de la sección 14: el menú, el
  resumen y la línea «en uso en ...» de Fotos y videos dejan de leer el global.
