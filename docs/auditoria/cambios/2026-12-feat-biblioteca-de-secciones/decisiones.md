# Decisiones: biblioteca de secciones

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y quién lo decidió.

Las entradas D4 a D26 son decisiones delegadas: Fabricio delegó las decisiones de producto de
este diseño, y quedan **a revisar por Fabricio**. Las entradas D27 a D39 las agrega o las
corrige el diseño; D40 registra que se aceptaron, y D41 a D50 son las respuestas y precisiones
que siguieron. Cada entrada dice si es delegada o propuesta del diseño.

## D1: El punto de partida (2026-11-25)

`docs/modelo-de-negocio.md` fija lo que entrega el proyecto: "Secciones con variantes, orden,
paletas y estilo de animación; borrador, vista previa y publicación; el sitio de Sabrina rehecho
encima con su diseño." Fija también que la clienta elige entre opciones ya diseñadas, que toda
combinación que el panel permita se tiene que ver bien, que el plan a medida tiene el mismo poder
de edición que el genérico y que el sitio de Sabrina se rehace manteniendo su diseño. Lo decidió
Fabricio.

## D2: Las perfumerías entran al lanzamiento (2026-12-13)

Después del molde de marca personal entra el de perfumerías, como un molde más. **Por qué
importa acá:** la biblioteca no puede suponer que todos los sitios son de marca personal, y la
acción de una sección tiene que poder abrir una tienda más adelante. Lo decidió Fabricio.

## D3: Los permisos se separan en normales y reservados (2026-12-13)

Los reservados solo los entrega el dueño. Lo decidió Fabricio. Este diseño clasifica
`sitio.publicar` como normal (ver D32).

## D4: El diseño de las secciones es código compartido (2026-12-13)

`packages/secciones` tiene los componentes de catálogo con sus variantes, las paletas, los
estilos de animación y el renderizador. Ningún sitio escribe un color. **Por qué:** el modelo de
negocio dice que los sitios a medida se construyen sobre la misma biblioteca que los genéricos;
eso solo es literal si se comparten los componentes y no solo la forma de los datos. Delegada.

## D5: Cada sitio es un documento de la colección `sitios` (2026-12-13)

Un documento por clienta, en lugar del global. Las secciones son un campo `blocks` con
definiciones compartidas; el orden del arreglo es el orden de la página; cada sección lleva
`variante` y `visible`. Un ADR nuevo reemplaza al ADR-002. **Por qué:** un global es único por
instalación, y el alta sola necesita crear sitios sin tocar código. Delegada.

## D6: Lo que puede usar un sitio lo define su molde, en código (2026-12-13)

Un molde lista los tipos de sección, las variantes, las paletas y los estilos que puede elegir un
sitio construido sobre él. Sabrina tiene un molde propio: sus exclusivas más las de catálogo.
**Por qué:** es el mismo principio que el catálogo de permisos: la lista en el código, las
elecciones en la base. Delegada.

## D7: Qué bloque es de catálogo y cuál es exclusivo (2026-12-13)

De catálogo: `faq`, `testimonios`, `sobreMi`, `contacto`, `marcas`, `comoTrabajo`, `proposito`.
Exclusivos de Sabrina, con una variante cada uno: `hero`, `pilares`, `experiencias`, `pack`,
`reels`. **Por qué:** los primeros son el núcleo compartido o propios de marca personal; los
segundos son diseño hecho para ella. Delegada. El diseño ubica los dos que la lista no nombraba:
`config` y `redes` pasan a los ajustes del sitio, porque la cabecera y el pie no ocupan lugar.

## D8: Variantes (2026-12-13)

Cada sección conserva su aspecto actual como primera variante. Para probar el mecanismo con una
elección real, `faq` suma una segunda. No hay otras variantes nuevas: diseñarlas es trabajo de
los moldes. Delegada.

## D9: Paletas (2026-12-13)

El mecanismo, la paleta actual de Sabrina como variables y una paleta alternativa para ella
dentro de su marca, para probar el cambio de paleta de punta a punta. Toda paleta de un molde se
ve bien en todas sus secciones. Delegada.

## D10: Estilos de animación (2026-12-13)

`suave` (el movimiento de hoy) y `sin-animacion`. `expresiva` viene después. Delegada.

## D11: Los reels son una sección exclusiva que la clienta edita (2026-12-13)

No son una sección de lujo. **Por qué:** es material propio de ella y ya funciona así; lo de lujo
queda para la animación de producto. Delegada.

## D12: Un destacado por lista, y se cierran las combinaciones rotas (2026-12-13)

El panel lo hace cumplir; la página nunca descarta los demás en silencio. Se cierran las dos
combinaciones rotas que nombra el relevamiento (testimonios y pilares). Delegada.

## D13: Bandera de descuento ahora, precios promocionales después (2026-12-13)

La bandera es un ajuste del sitio, con texto, enlace opcional y vencimiento opcional. Los precios
promocionales esperan una sección que tenga precios. Delegada.

## D14: Mostrar y ocultar en los dos planes; un tipo no se repite (2026-12-13)

Delegada. Sin tipos repetidos por ahora.

## D15: Borrador, publicar y volver atrás (2026-12-13)

Drafts y versiones de Payload en `sitios`, sin guardado automático al principio. El endpoint
público sirve solo lo publicado. Leer un borrador pide sesión y permiso. Delegada.

## D16: Permiso nuevo `sitio.publicar` (2026-12-13)

De nivel clienta, requiere `sitio.editar`. El perfil "Editora" lo recibe, para que nadie termine
pudiendo menos que hoy. Necesita una migración, porque la base solo admite claves del catálogo.
**Por qué:** con borradores, publicar es una acción aparte, y el dueño pidió permisos
granulares. Delegada. Ver D32 sobre a quién se le suma.

## D17: Vista previa sin live preview (2026-12-13)

Vuelve a pedir el borrador al endpoint con un token de vida corta. **Por qué:** el sitio recibe el
contrato armado por el endpoint, no el documento de Payload, y sin guardado automático no hay
nada que refrescar en vivo; la dependencia no hace falta. Delegada.

## D18: SEO editable y todo texto visible al CMS (2026-12-13)

Título, descripción e imagen para compartir por sitio. Todo texto visible que hoy está escrito en
el sitio pasa al CMS. Delegada.

## D19: El formulario de contacto pasa a ser una acción de WhatsApp (2026-12-13)

Hoy muestra una confirmación y pierde el mensaje. El envío real queda afuera. Delegada.

## D20: La acción de una sección existe desde ahora (2026-12-13)

Hoy abre WhatsApp o un enlace; más adelante puede abrir un módulo sin rehacer la sección. Lo había
decidido ya el modelo de negocio (sección 4); la forma es delegada.

## D21: Sitios genéricos en una aplicación; a medida, una cada uno (2026-12-13)

Los genéricos son una sola aplicación que resuelve el sitio por el host. Los a medida siguen
siendo una aplicación cada uno e importan el paquete compartido. Este proyecto lo deja en el ADR y
hace el endpoint direccionable por sitio; construir la aplicación genérica es del proyecto 4.
Delegada.

## D22: El contenido se muda en cuatro pasos (2026-12-13)

Sumar el modelo nuevo junto al viejo, copiar con la API local, probar que la salida del endpoint
es igual, quitar el global. El test que cubre migrar una base con contenido se escribe primero.
La base del desarrollador no se migra: el diseño dice los pasos que corre él. Delegada. Ver D34.

## D23: La guardia de archivos mira todos los sitios y los borradores (2026-12-13)

Delegada.

## D24: El acceso a `sitios` pasa por el motor de permisos (2026-12-13)

Y por el aislamiento por clienta. Ninguna regla pregunta por un rol ni por un perfil. Los permisos
por sección quedan afuera. Delegada.

## D25: El sitio y el paquete compartido tienen tests (2026-12-13)

Hoy no tienen. Vitest ya está en el repositorio; ninguna dependencia nueva sin una razón escrita,
y nunca una versión publicada hace menos de dos semanas. Delegada.

## D26: Fuera de alcance (2026-12-13)

La aplicación genérica, los moldes de otros rubros, la cantidad de lugares por molde, los precios
promocionales, las secciones de lujo, `expresiva`, los permisos por sección, el envío real del
formulario y los módulos de tienda y turnos. Delegada.

## D27: El catálogo de claves vive en `cms-client` (2026-12-13)

Los moldes y las claves de tipos, variantes, paletas y estilos van en
`packages/cms-client/src/catalogo/`; los componentes y los valores de las paletas, en
`packages/secciones`. **Por qué:** el CMS y el contrato necesitan las claves y no pueden importar
React; si vivieran en `secciones`, los dos paquetes dependerían uno del otro. Propuesta del diseño.

## D28: Reglas de molde que la lista no traía (2026-12-13)

Un molde declara tipos **obligatorios** (no se quitan ni se ocultan) y tipos que van **al
principio**; la portada de Sabrina es las dos cosas. Cada variante declara su familia de diseño,
y no puede haber más de dos secciones visibles seguidas de la misma familia. **Por qué:** con el
orden libre y el ocultar, la portada podía quedar en el medio o desaparecer, y la regla de layout
de `docs/anti-ia-principios.md` dejaba de cumplirse sola. Limita el "mostrar y ocultar" de D14
para la portada. Propuesta del diseño.

## D29: Más combinaciones que hoy se ven rotas (2026-12-13)

Al revisar el código aparecieron otras, además de las dos de D12: el nombre del ícono es texto
libre y uno mal escrito no se ve; los enlaces del pie terminan en un `href` sin validar; un texto
largo rompe la portada; el botón secundario de la portada apunta a `#pilares`, que la clienta
puede ocultar. Se cierran con una lista cerrada de íconos, enlaces `https://` validados, largos
máximos por campo y la acción `seccion`, que se rechaza al publicar si apunta a una sección oculta.
Propuesta del diseño.

## D30: El formulario de contacto se ve igual (2026-12-13)

Al enviar, arma el mensaje con lo escrito y abre WhatsApp. **Por qué:** D19 cambia lo que hace el
formulario, y el público tiene que ver el mismo sitio. Propuesta del diseño.

## D31: Paletas por función, tipografía como variable, una sola pregunta de movimiento (2026-12-13)

Las variables se nombran por función (`--texto-secundario`), no por color (`--marron`). La
tipografía también es variable y la fija el sitio. Todo componente pregunta si se mueve a una sola
función de la biblioteca, porque `useReducedMotion` de Framer Motion solo lee el dispositivo y no
ve el estilo `sin-animacion`. **Por qué:** una sección de catálogo la usan sitios con otra paleta y
otra tipografía. Propuesta del diseño.

## D32: `sitio.publicar`: cuatro caminos, a quién se le suma y qué tipo es (2026-12-13)

"Publicar" es todo lo que cambia lo que ve el público: guardar como publicado, guardar sin modo
borrador (un `PATCH` sin `draft=true` escribe sobre lo publicado), restaurar como publicada y
despublicar. La migración suma el permiso a todo perfil que tenga `sitio.editar`, no solo a
"Editora": hoy editar es publicar, y un perfil armado a mano no tiene que perder nada. Es un
permiso normal. **Por qué:** con un solo camino cubierto, el permiso se saltea por otro. Corrige
D16. Propuesta del diseño.

## D33: Regla explícita para leer versiones, y token de vista previa propio (2026-12-13)

`readVersions` lleva su regla, filtrada por la clienta del sitio: en Payload 3.93, sin regla,
cualquiera con sesión lee las versiones de todos los sitios. El token de vista previa lo firma el
CMS con sitio, persona y vencimiento; no se usa el token de sesión que Payload le pasa a
`admin.preview`, que en una dirección sería una sesión entera a la vista. Propuesta del diseño.

## D34: La copia es un script, no una migración (2026-12-13)

La suite arma su base corriendo todas las migraciones con la configuración actual: una migración
que use la API local se rompe cuando el global ya no existe, o escribe con el esquema de mañana
sobre una base de ayer. La copia se corre con `payload run` una vez por base con contenido; la
migración que quita el global se niega si no se copió. El test de D23 de `2026-11-test-cms-suite`
corre la copia en lugar de una migración, y en el último paso lo reemplaza el test de esa
negativa. Precisa D22. Propuesta del diseño.

## D35: El contrato nuevo en otra dirección mientras convive el viejo (2026-12-13)

`GET /api/sitios/<slug>/contenido`. **Por qué:** `/api/sitios/sabrina` es una ruta fija que en
Next le gana a una con parámetro en la misma dirección. Mientras dura el cambio, la ruta vieja
sigue con el contrato de hoy, armado por un adaptador sobre la colección nueva. Propuesta del
diseño.

## D36: Lo que se descarta y lo que queda en el código (2026-12-13)

Se descartan el acento en hexadecimal libre (lo reemplaza la paleta), `config.instagram` y
`config.tiktok` (el sitio no los muestra), las `keywords` del SEO y `clientas.theme` (nadie lo
lee). Las etiquetas de accesibilidad que describen un control quedan en el componente: no se ven
y no cambian de una clienta a otra. El SEO suma una descripción opcional para compartir, porque
hoy la de Open Graph es distinta de la de la página. Propuesta del diseño.

## D37: Detalles que el diseño fija (2026-12-13)

Los tipos exclusivos llevan el prefijo del sitio (`sabrinaHero`). Crear o borrar un sitio, y
cambiar su clienta o su molde, usan los permisos de plataforma de clientas. Un borrador puede
quedar incompleto; publicar exige todo. Restaurar una versión deja un borrador. La bandera vence
al terminar el día indicado, en hora de Argentina. Propuesta del diseño.

## D38: Contradicción con el modelo de negocio sobre las paletas (2026-12-13)

La sección 1 del modelo de negocio pone las paletas entre los parámetros del panel. Este diseño
las deja en código, por molde, porque cada una tiene que verse bien en cada sección y eso es
diseño. Lo que podría ser parámetro más adelante es cuáles paletas ya diseñadas de un molde están
activas. Queda para que decida Fabricio.

## D39: Las reglas anti-IA se separan en este proyecto (2026-12-13)

La sección 10 del modelo de negocio lo pide y la lista delegada no lo nombraba. Las reglas
generales pasan a ser límites del panel para todos los sitios; la paleta, la tipografía y la
calibración de Sabrina pasan a su sitio. Propuesta del diseño.

## D40: Se aceptan las propuestas D27 a D39 (2026-12-13)

Quien tiene la delegación aceptó tal como están escritas las propuestas del diseño, D27 a D39,
con las precisiones de D41 a D50. Delegada, a revisar por Fabricio.

## D41: Paleta alternativa, segunda variante y bandera se aprueban con capturas (2026-12-13)

Las propone quien las construye; Fabricio las aprueba con capturas antes de fusionar la rama. El
sitio publicado de Sabrina sigue con la paleta y la variante de hoy, y sin bandera cargada el
público no ve nada distinto. La bandera es una franja en el flujo de la página, arriba de todo y
nunca encima de las fotos (`docs/modelo-de-negocio.md:174,178`); la cabecera fija se corre solo
mientras la franja se ve. **Por qué:** son diseño nuevo y el criterio es de Fabricio. Delegada, a
revisar por Fabricio.

## D42: Respuestas a las preguntas del diseño (2026-12-13)

- La portada de Sabrina no se oculta ni se mueve, y es la única obligatoria: cualquier otra
  sección se puede ocultar. El botón flotante de WhatsApp queda siempre, así el sitio nunca pierde
  la forma de contacto.
- La regla de layout es "no más de dos secciones visibles seguidas de la misma familia". Las
  familias se asignan por cómo se ve cada diseño, no para que pase el orden de Sabrina; si no pasa,
  la copia lo informa y no toca nada.
- Las paletas se definen en código. Cierra la contradicción de D38.
- Crear un sitio usa `clientas.crear`, borrarlo `clientas.borrar`, y fijar su molde o su clienta
  `clientas.editar`, todos de nivel plataforma con alcance `todas`. Ningún permiso nuevo salvo
  `sitio.publicar`; `sitio.ver` y `sitio.editar` ya existen.
- La bandera vence al terminar su día, en hora de Argentina.

Delegada, a revisar por Fabricio.

## D43: Despublicar el sitio entero es solo de Axs (2026-12-13)

Lo hace `clientas.editar`, no `sitio.publicar`. La clienta tiene tres caminos que cambian lo que
ve el público, no cuatro: guardar como publicado, guardar sin modo borrador y restaurar como
publicada. **Por qué:** un despublicar por error hace desaparecer el sitio, y la página de "sitio
no disponible" no existe hasta el proyecto de cobros. La clienta que quiere bajar su sitio se lo
pide a Axs. Corrige D32. Delegada, a revisar por Fabricio.

## D44: Qué reglas corren en cada guardado y cuáles al publicar (2026-12-13)

En cada guardado, borradores incluidos, las que protegen el dato: solo opciones del molde, íconos
de la lista, enlaces válidos, largos máximos. Solo cuando el resultado queda publicado: las
secciones obligatorias, tipo sin repetir, mostrar y ocultar, lo que va al principio, la regla de
layout, un destacado por lista, listas no vacías y la validez de las acciones `seccion`.
**Por qué:** un borrador puede quedar a mitad de camino; lo publicado, nunca. Delegada, a revisar
por Fabricio.

**Consecuencia técnica, comprobada en Payload 3.93:** el `filterOptions` de un campo `blocks`
rechaza al guardar un bloque no permitido, pero lo hace dentro de la validación del campo
(`fields/config/types.d.ts:1259-1260`, `fields/hooks/beforeChange/promise.js:213-226`), y esa
validación no corre en un borrador con `drafts.validate` apagado (`promise.js:121`). Las reglas de
cada guardado van, por eso, en un hook de la colección. Propuesta del diseño.

## D45: La acción `seccion` apunta a un tipo, y los anclas no cambian (2026-12-13)

El destino es un tipo de sección (no se repiten) y el ancla es ese tipo sin el prefijo del sitio.
Los anclas de hoy, `#pilares`, `#contacto` y `#reels`, quedan iguales con los tipos con prefijo.
Al publicar, el destino tiene que ser una sección visible. Delegada, a revisar por Fabricio.

## D46: La portada en las capturas (2026-12-13)

La portada ya cae a una primera escena estática con movimiento reducido (`HeroEstatico`). La
comparación píxel a píxel cubre esa portada y una persona revisa la animada. Delegada, a revisar
por Fabricio.

## D47: Detalles menores (2026-12-13)

- El grupo de ajustes `contacto` se llama `datosDeContacto`, para no chocar con el tipo de sección
  `contacto`.
- La dirección base de la vista previa sale de una variable de entorno si está definida y, si no,
  del dominio de la clienta, vacío en desarrollo.
- Un sitio sin versión publicada responde 404, y el cliente sigue lanzando su error de siempre.
- Los esquemas Zod de las exclusivas van en `packages/cms-client/src/catalogo/`, una carpeta por
  molde.

Delegada, a revisar por Fabricio.

## D48: La copia compara solo el acento (2026-12-13)

El script compara `acento` contra las paletas del molde. Si no coincide, muestra el valor guardado
y las opciones válidas y no escribe nada. Precisa D34. Delegada, a revisar por Fabricio.

## D49: La vista previa avisa lo que impediría publicar (2026-12-13)

Con las reglas de publicación fuera de los borradores (D44), un borrador puede incumplirlas, por
ejemplo con dos testimonios destacados. La vista previa lo muestra tal cual y lista arriba lo que
impediría publicarlo. **Por qué:** que la clienta no lo descubra recién al apretar "Publicar".
Propuesta del diseño.

## D50: Los permisos por sección se postergan otra vez (2026-12-13)

El diseño de perfiles y permisos decía que llegaban con esta biblioteca. Quedan para después de
este proyecto. **Por qué:** las secciones son bloques dentro de un solo documento, así que un
permiso por sección pediría reglas por bloque en cada guardado; ninguna clienta tiene hoy más de
una persona; el costo todavía no se justifica. La frase del diseño de permisos se corrige aparte.
Delegada, a revisar por Fabricio.

## D51: Un molde declara un mínimo de secciones visibles (2026-12-13)

Junto a las obligatorias, cada molde declara cuántas secciones visibles tiene que tener un sitio
para publicarse, contando las obligatorias. Se comprueba solo al publicar. Es un valor del molde
en código, no un parámetro del panel. Para el molde de Sabrina el mínimo es 4, contando la
portada: no puede publicar una página que sea solo la portada. **Por qué:** el principio rector
del proyecto dice que toda combinación que el panel permita se tiene que ver bien, y con solo la
portada obligatoria (D42) podía ocultar todo lo demás. Decisión delegada (2026-12-13), a revisar
por Fabricio.

## D52: El plan se pone al día antes de la tarea 1 (2026-12-17)

`tareas.md` se escribió el 2026-12-13, antes de que cerraran perfiles y permisos y la parte 1 del
panel por espacios. Se puso al día antes de empezar: los nombres, firmas y rutas del código real
(sección "Lo que el plan usa de los proyectos anteriores", confirmada en el código), las cuentas del
catálogo (hoy 26 claves; con `sitio.publicar`, 27: 18 de nivel clienta y 9 de plataforma), la
regla de «cliente» en todo texto visible y el perfil «Titular» (D17 del panel), la rama, y seis
tareas nuevas: 0 (contraseña), 11b (el panel encuentra el sitio en `sitios`), 16b (vista al
costado), 17b (paletas e íconos), 17c (editor en pestañas) y 18b (miniaturas). Quedan 27 tareas.
La rama es `feat/biblioteca-de-secciones`, desde la punta de `feat/panel-espacios` (`4fc7b4e`), y
será el PR 7 de una cadena cuyos PR 1 a 6 están abiertos con el CI en verde; ya no sale de
`develop`. El preflight de esta versión y sus preguntas para Fabricio están en
`.superpowers/sdd/tareas-2026-12-feat-biblioteca-de-secciones/preflight.md`. **Por qué:** ejecutar
un plan con nombres viejos rompe cada tarea, y la parte 2 del panel tiene que entrar en el mismo
modelo que este proyecto rehace. `diseño.md` suma la sección 22 con lo que entró. Lo decidió el
orquestador con la libertad que dio Fabricio ("Tienes libertad de decisión, luego corregimos si
es necesario"), a revisar por él.

## D53: La vista al costado cambia mientras se escribe, sin el paquete de Payload (2026-12-17)

Fabricio pidió el 2026-12-15 ver el sitio al costado del formulario "que se actualice con lo que
se escribe antes de guardar"; la maqueta decía "Se actualiza al guardar" y manda el pedido. Se usa
la vista en vivo que Payload 3.93.0 ya trae en el panel (manda los datos sin guardar al marco en
cada cambio), sin `@payloadcms/live-preview`, que no está en el lockfile: el sitio hace el apretón
de manos (dos mensajes, leídos en las fuentes instaladas) y le pide al CMS el contrato armado con
esos datos, con el token propio de D33 y una vida de 120 minutos. El navegador nunca habla con el
CMS: el sitio reenvía desde su servidor, así no hacen falta CORS ni cookies de terceros, que
Safari bloquea dentro de un marco. El CMS saca `clienta` y `molde` de lo guardado y nunca pone un
archivo de otro cliente. Reemplaza en parte a D17 (la vista previa en una pestaña sigue como
estaba). **Por qué:** es lo que pidió Fabricio, sin dependencia nueva y con el mismo armado que lo
publicado, así la vista no puede mentir. Propuesta, a revisar por Fabricio.

## D54: Los enlaces del pie son libres (2026-12-15, escrito el 2026-12-17)

Pedido de Fabricio: "un bloque donde la clienta suma redes sociales y cualquier otro enlace, con
texto libre, selector de ícono y el hipervínculo". El grupo `pie` lleva `enlaces` (`texto`,
`icono`, `url`) en lugar de `redes` (`icono`, `etiqueta`, `url`): el ícono sale de la lista cerrada
y se elige viéndolo, y la dirección es `https://` (reglas 7 y 8). Vive en el pie, no como una
sección de la página, porque el pie no ocupa lugar (sección 4 del diseño). La lista de íconos suma
los genéricos de enlaces y los logos de las redes más usadas. **Por qué:** es lo que se pidió, y
hacerlo ahora evita migrar `redes` dos veces. Si Fabricio quería una sección «Enlaces» dentro de la
página (como una página de enlaces), es un tipo de catálogo nuevo, aparte. Propuesta, a revisar.

## D55: Las miniaturas de los videos las toma el navegador (propuesta, 2026-12-17)

Pedido de Fabricio del 2026-12-15 (D17 del panel): al elegir un video existente tiene que verse
qué se elige. Payload no genera una imagen de un MP4 y en el servidor haría falta `ffmpeg`, que no
se suma. Propuesta: `videos` gana un campo `miniatura`, un JPEG de un cuadro del video de hasta
320 px de ancho, que el navegador toma al elegir el archivo (o al abrir un video viejo sin ella) y
se guarda como texto `data:image/jpeg;base64,...` de hasta 60000 caracteres; el servidor no acepta
otra cosa. La lista de elegir un video, la grilla de Fotos y videos y la ficha la muestran. La
alternativa descartada: pedir una foto de portada al subir cada video (un paso más para la clienta y
un archivo más en su biblioteca). **Por qué:** no suma dependencias ni archivos, y un video sin
miniatura sigue como hoy. Espera el visto bueno de Fabricio.

## D56: El editor del sitio tiene pestañas por parte del documento (propuesta, 2026-12-17)

La maqueta aprobada tiene una pestaña por parte del sitio (Portada, Sobre mí, Lo que hago, Reels,
Opiniones, Contacto y redes, Colores) porque se dibujó sobre el global, de orden fijo. Con orden y
visibilidad editables, las secciones son una lista: las pestañas pasan a ser «Secciones»,
«Contacto y enlaces», «Colores y movimiento», «Bandera» y «Buscadores», y la vista al costado
acompaña a todas. Los atajos del resumen («Cambiar la portada», «Ordenar las secciones»,
«Actualizar WhatsApp y enlaces», «Cambiar los colores», «Subir fotos») llevan a su parte. Las
pestañas son un `tabs` de Payload sin nombre: la forma del dato no cambia. **Por qué:** una
pestaña por sección pediría un componente propio que rearme el campo de bloques de Payload. Si
Fabricio prefiere una pestaña por sección, cambia solo la tarea 17c. Espera su visto bueno.

## D57: El mínimo de la contraseña vale por todos los caminos (2026-12-17)

Respuesta de Fabricio ("Si", D18 del panel): el mínimo de 10 caracteres vale también al cambiar la
contraseña desde la cuenta y la ficha de Payload. Se hace cumplir en el servidor, en el
`beforeOperation` de `usuarios`, para crear, editar y restablecer por token, con la misma regla y
el mismo mensaje que `elegirClaveNueva`, también para el sistema (la provisoria más corta tiene 12
caracteres). Es la tarea 0, al principio, porque es chica e independiente. **Por qué:** una regla
del servidor cubre el formulario de Payload y la API por igual. Decidido por Fabricio; el cómo, del
orquestador.

## D58: Lo que el código de hoy obligó a cambiar en el plan (2026-12-17)

- **El panel buscaba el sitio en el global** (menú, resumen, «en uso en ...»): desde que el global
  es de solo lectura (tarea 11), la clienta no podría editar su sitio desde «Mi sitio». La tarea
  11b muda el panel a `sitios` dentro de la fase 1, así la fase sigue fusionable sola.
- **`sitio.publicar` necesita una columna «Publicar»** en la tabla de casillas de los perfiles:
  una acción sin columna no aparece y un test lo ata.
- **`sitios` sigue las convenciones del panel:** va en las colecciones con datos de un cliente de
  `reglas-de-aislamiento.test.ts`, con `baseFilter` del espacio, sin edición ni borrado en lote y
  sin bloqueo de documentos; sus arrays declaran etiquetas.
- **El CMS declara `@axs/secciones`** como dependencia del workspace en la tarea 10, la primera
  que importa sus paletas.
- **El global de Sabrina no es el único:** la tarea 19 deja `Parametros` en `globals`.
- **Las secciones exclusivas de un sitio a medida** (pedido del 2026-12-15) no piden trabajo
  aparte: las resuelven los moldes (DP30); el ADR-005 lo deja escrito.

**Por qué:** cada uno rompía una tarea o la suite tal como estaba escrita. Decisiones del
orquestador, a revisar por Fabricio.


## D59: Lo que la tarea 1 resolvió al armar el catálogo (2026-12-17)

- **DP1 y DP2 se ejecutaron como estaban:** el catálogo y el molde de Sabrina son los del plan; ninguna
  familia cambió después de mirar los componentes, y un test ata que el orden de hoy nunca junta tres
  secciones seguidas de la misma familia.
- **Los moldes son objetos planos que valida `MOLDES`.** `MOLDE_SABRINA` no llama a `armarMolde`: lo
  hace `MOLDES` al cargarse. Así se evita un ciclo de importación, y es la convención para los moldes de
  los proyectos 4 y 4b (`catalogo/<molde>/molde.ts`). `CLAVES_DE_MOLDE` vive en `claves.ts`, porque
  `anclaDe` la necesita, y `moldes.ts` la reexporta.
- **`armarMolde` también rechaza un tipo que no está en el catálogo.**
- **Etiquetas:** «Opiniones» y «Lo que hago» son las que el cliente ve hoy en el panel. Las de paletas
  («Rosa», «Alternativa») y estilos («Suave», «Sin animación») son provisorias; «Alternativa» dice poco y
  se revisa con Fabricio antes de la tarea 17b, que las muestra.
- **Queda para el proyecto 4:** que `armarMolde` rechace un tipo con la lista de variantes vacía, una
  obligatoria repetida y un mínimo de visibles mayor que los tipos del molde. Con un solo molde hoy no
  hace falta; con moldes nuevos sí.

## D60: Lo que la tarea 2 resolvió al pasar los colores a la paleta (2026-12-17)

- **DP12 se ejecutó como estaba:** los valores viven en `packages/secciones/src/paletas/`, sin React,
  y se exportan como `@axs/secciones/paletas`. `PALETAS` tiene solo `sabrinaRosa`; `sabrinaAlternativa`
  queda sin valores hasta la tarea 17, y un test exige que toda paleta que lista un molde tenga valores.
- **76 tokens por función, no 14.** Los del diseño (sección 7) no alcanzaban para que la página quedara
  idéntica: cada degradado, velo, borde y sombra que tenía un valor propio en un componente lleva su
  token con el nombre de lo que pinta (`fondoTenido`, `haloCentro`, `bandaTitulo`, `campoBorde`,
  `pieDivisor`, `sombraFormulario`). Una paleta nueva define los 76. Unificar valores "casi iguales"
  habría movido píxeles, y la tarea no lo permite.
- **Los colores con transparencia quedan en `rgba()` con el texto exacto de hoy.** Pasarlos a
  hexadecimal de 8 dígitos redondea el alfa, y `color-mix()` da un color no heredado que cambia cómo
  Chromium interpola los degradados. Los opacos van en hexadecimal de 6 dígitos en mayúsculas.
- **Las sombras son tokens enteros** (el valor de `box-shadow` o de `drop-shadow()`), como las tres que
  ya existían. El test de colores válidos las reconoce porque su nombre empieza con `sombra`.
- **`--marron` pasa a `--texto-secundario` y `--marron-claro` a `--texto-tenue`.** `--marron-tenue` no
  lo usaba nadie y desaparece. `borde` sigue sin uso en el sitio (como antes), pero el diseño lo nombra.
- **El pie deja de usar `--texto` de fondo:** usa `--pie-fondo`, con el mismo valor, para que una
  paleta pueda cambiar el texto sin cambiar el pie.
- **El sitio ya no toma el acento del CMS.** `page.tsx` dejaba en un `div` el `acento` y el
  `acentoSuave` del global; ahora la paleta los trae con el mismo valor. Si alguien cambia el acento
  del global, el sitio no lo refleja: lo publicado sale de la paleta, como pide el diseño.
- **`themeColor` sale de la paleta** y cambia de `#fcf9f8` a `#FCF9F8` en la etiqueta `meta`. Es el
  mismo color.
- **La comparación de capturas:** `compararCapturas.mjs` sale con 0 sin diferencias, 1 con
  diferencias y 2 si no pudo comparar; rechaza una máscara sin `porque`. Las dos tandas de referencia
  dieron cero píxeles distintos a 1440 y a 390, así que `mascaras.json` es `[]`. Los cuadros con
  movimiento a 1440 difieren entre dos tandas del mismo código en la forma orgánica que flota
  (`flotarBlob`): se comparan a ojo, como dice el plan.
- **Puertos:** las capturas usaron 3101 (CMS) y 3102 (sitio), no 3100, porque el despacho de la
  tarea reservó esos dos. El procedimiento del plan dice 3100 para el sitio.

**Por qué:** cada punto es lo que el plan dejó a quien implementa o lo que el código de hoy obligó.
Delegadas, a revisar por Fabricio con las capturas.

## D61: Una paleta se escribe por su base y `armarPaleta` deriva el resto (2026-12-17)

Corrige la última parte del punto de los 76 tokens de D60 ("Una paleta nueva define los 76"), a
pedido de la revisión de la tarea 2.

- **36 de los 76 tokens se derivan.** Son el color de otro token con transparencia: velos y fondos
  translúcidos de `fondo`, aros y la sombra del botón flotante de `acento`, halos y bordes del pie de
  `acentoSuave`, el subrayado de `acentoTexto`, el fondo del botón secundario de `superficie`, los
  indicadores inactivos de `textoSecundario` y todas las sombras. `armarPaleta(base)` los calcula con
  la transparencia de hoy; la geometría de cada sombra es la misma para toda paleta y vive en
  `DERIVACIONES_DE_PALETA`. Quien escribe una paleta escribe 41 valores: 40 tokens base y
  `tinteDeSombra`.
- **`tinteDeSombra` es una entrada de la base, no un token.** Hoy es el marrón del texto secundario,
  pero en una paleta oscura el texto es claro y la sombra no, así que no se derivan del mismo color.
- **Queda escrito y no derivado:** `flechaFondo` (`rgba(253,250,249,.72)`), porque su color no es el
  de `fondo` (252,249,248) y derivarlo movería un píxel. También quedan escritos los tokens con el
  mismo valor que otro pero otra función (`bandaAcento`, `pieFondo`, `bandaInicio`, `bandaFin`,
  `pieTitulo`, `textoSobreAcento`): una paleta oscura los separa.
- **La paleta de Sabrina sale igual carácter por carácter.** Un test fija los 76 valores de hoy y
  `armarPaleta` los reproduce, incluido el formato espaciado de las tres sombras que venían de
  `globals.css` (`rgba(110, 75, 58, 0.4)`). Las capturas con movimiento reducido siguen con cero
  píxeles distintos a 1440 y a 390.
- **`PALETAS` tiene el tipo del plan,** `Readonly<Partial<Record<ClavePaleta, Paleta>>>`, para que las
  tareas 10 y 11 lo lean con una `ClavePaleta`. Quien necesita una paleta que existe seguro la importa
  por su nombre: el layout usa `PALETA_SABRINA_ROSA`.

**Por qué:** con 76 valores a mano, cambiar `fondo` y olvidar un velo dejaba una costura que ningún
test veía, y cada paleta nueva (la alternativa, las cuatro de marca personal y las tres de
perfumerías, dos oscuras) repetía ese trabajo. Decisión del orquestador a partir de la revisión, a
revisar por Fabricio.

## D62: Lo que la tarea 3 resolvió al escribir el contrato nuevo (2026-12-17)

- **DP3, DP4, DP5, DP6, DP7 y DP25 se ejecutaron como estaban:** los esquemas se llaman
  `SeccionDe<Tipo>Schema`, `pilares[].variante` pasa a `lugar`, `reels[].enlace` a `accion` (una acción
  `enlace` o nula), el formulario de contacto no lleva acción, el botón flotante solo admite
  `AccionWhatsappSchema`, el pack lleva `boton: BotonSchema | null` y el pie lleva `enlaces` en lugar
  de `redes`. `RedSocialSchema` queda solo para el contrato viejo. DP13 y DP15 se ejecutan en el
  contenido de referencia y en `ajustes.urlDelSitio`; DP14 en la cabecera `X-Vista-Previa`.
- **`UrlHttpsSchema` es un esquema propio y exportado,** con `MENSAJE_ENLACE_INVALIDO` (el texto de hoy
  de `globals/SitioSabrina.ts`): lo usan `AccionEnlaceSchema` y `EnlaceSchema`, así el enlace de una
  acción y el del pie no pueden diferir. El CMS puede importarlo para la regla 8 en vez de repetir el
  texto. El global viejo no se toca.
- **`tambienOrganizo` reusa `EtiquetaConIconoSchema.extend({ icono: IconoSchema })`:** el esquema de hoy
  admite cualquier texto como ícono y el contrato nuevo exige uno de `ICONOS`. El esquema viejo sigue
  como está.
- **La ubicación del pie pasa a `ajustes.datosDeContacto.ubicacion`,** no a `pie`: el plan manda ese
  lugar y no hay otro campo `ubicacion` en el contrato. El pie del sitio la tomará de ahí (tarea 13).
- **La confirmación del formulario se parte en tres textos:** `titulo` ("Gracias, te leo pronto"),
  `texto` ("Te respondo en cuanto pueda. Si es urgente,") y `textoDelEnlace` ("escribime directo por
  WhatsApp"). El punto final después del enlace es parte de la forma de la frase y queda en el
  componente (tarea 13), igual que el espacio entre el texto y el enlace.
- **Lo que el contenido de referencia no lleva, a propósito:** las `keywords` del SEO (no se ven, diseño
  sección 12), `config.instagram`, `config.tiktok` y los dos colores de `config` (pasan a la paleta). La
  plantilla de título de Next (`"%s · Sabrina Báez"`) tampoco: el sitio tiene una sola página, así que
  no se ve. Si el sitio gana páginas, el título compuesto saldrá del `seo.titulo` o de `nombre`.
- **Los objetos del contrato son `z.object`,** como los de hoy: quitan campos de más al validar en el
  sitio. Que el endpoint no mande campos de más lo prueba la tarea 9 comparando contra el esquema, no
  este paquete.
- **`"./fixtures"` exporta `src/fixtures/index.ts`,** que reexporta `sitioSabrina` (viejo) y
  `contenidoDeSabrina` (nuevo). Las importaciones de hoy (`@axs/cms-client/fixtures`) siguen igual.
- **Cabos sueltos que pide el plan y esta tarea no hace:** el endpoint
  `GET /api/sitios/<slug>/contenido` y que el CMS arme este contrato son las tareas 9 y 11; los textos
  que hoy escribe el sitio siguen escritos en sus componentes hasta la tarea 13.
- **Pensado para los proyectos 4 y 4b:** `ajustes`, `cabecera` y `seo` son `z.object` abiertos a
  campos nuevos (`ajustes.molde`, `cabecera.logo`) y `seo.imagen` ya es nula. Una foto de catálogo que
  pase a nula se cambia en el esquema de esa sección, sin tocar `Ajustes`.

**Por qué:** cada punto es lo que el plan dejó a quien implementa o lo que el código de hoy obligó.
Delegadas, a revisar por Fabricio.

## D63: Lo que la tarea 4 resolvió al crear la colección `sitios` (2026-12-17)

- **DP2, DP4, DP5, DP6, DP7 y DP25 se ejecutaron como estaban.** La migración trae desde el principio la
  variante `abierta` de las preguntas, la paleta `sabrinaAlternativa` y el estilo `sin-animacion`, aunque
  el molde de Sabrina todavía no los liste (DP2). `pilares[].lugar` y `reels[].accion` tienen los nombres
  del contrato (DP4). El contacto no lleva acción (DP5), el botón flotante solo ofrece WhatsApp y viene
  con ese tipo elegido (DP6), el botón del pack es opcional y ninguno de sus campos se pide (DP7), y el
  pie trae `enlaces` con «Texto», «Ícono» y «Dirección» (DP25). DP30 queda como está: una exclusiva es un
  archivo en `secciones/bloques/<molde>/` y el panel le ofrece a cada sitio solo los tipos de su molde.
- **Una sola tabla por tipo de sección con `blockReferences`.** Payload 3.93.0 nombra las tablas de los
  bloques que vienen de `config.blocks` igual que las de un bloque escrito dentro del campo
  (`sitios_blocks_<tipo>` y `_sitios_v_blocks_<tipo>`, con el tipo en `snake_case`) y las comparte: una
  tabla por tipo y por raíz (documento y versiones), no una por uso.
- **Dos nombres pasaban los 63 caracteres de Postgres y se acortaron.** El bloque `sabrinaExperiencias`
  lleva `dbName: "sitios_experiencias"` (sus tablas y las de sus dos listas, y las de las versiones con
  `_v`), y los tipos enumerados que se repiten comparten uno solo por lista de opciones con `enumName`:
  `enum_icono`, `enum_accion_destino`, `enum_accion_tipo`, `enum_accion_tipo_enlace` y
  `enum_accion_tipo_whatsapp`. Sin eso, un solo botón de la portada daba un enumerado de 66 caracteres
  y Payload se negaba a arrancar. Además de caber, sumar un ícono o una sección es un solo
  `ALTER TYPE`. La migración lleva los nombres en su cabecera. Se probó aplicar, revertir y volver a aplicar,
  y la salida del generador no trae la advertencia de identificadores truncados.
- **Las listas no son `required` en Payload, salvo las escenas de la portada.** La regla 10 (una lista
  necesita al menos un elemento, tarea 7) tiene su propio mensaje y es de publicación: con `required` en
  el array, Payload respondería antes con el suyo. Las escenas quedan con `minRows: 1` y `required`
  como en el global de hoy; la tarea 7 anota la lista final de la regla 10.
- **Los campos de texto sí son `required` donde el contrato no admite vacío:** un borrador no los valida
  (Payload no valida borradores) y publicar sí, con el error de Payload (`publicar exige los obligatorios`,
  tarea 7). Son opcionales los mismos que en el global: la nota de un pilar, la descripción de un reel,
  el título y el copete de los reels, la descripción al compartir del SEO, la imagen del SEO y todo lo de
  la bandera.
- **Las listas de textos sueltos (`parrafos`, `marcas`, `incluye`) guardan un campo `texto`** (el plan lo
  pide para todas): el global las llamaba `texto`, `nombre` e `item`. La copia (tarea 10) lo traduce.
- **`campoAccion` suma un tercer parámetro, `obligatoria` (por defecto `true`).** El plan lo declara con
  dos; sin el tercero no se distingue la acción que se tiene que elegir (los botones de la portada, de la
  cabecera) de la que puede quedar vacía (la bandera, la de un reel, el botón del pack). Una acción
  obligatoria de un solo tipo viene con ese tipo elegido. Los datos de cada tipo (`mensaje`, `url`,
  `destino`) se piden solo cuando ese tipo está elegido (`admin.condition`, que Payload respeta al validar).
- **Ayudantes que el plan no nombra, en `bloques/comunes.ts`:** `campoTexto`, `listaDeTextos` y `bloqueDe`
  (arma el bloque con su variante y `visible`), para que cada archivo de bloque quede en lo suyo. Todo
  campo declara su `label`: es la convención de las colecciones nuevas y Payload escribiría «Titulo» y
  «Descripcion» sin tilde. `soloArchivosDeLaClientaDelSitio` (el `filterOptions` de las fotos y los
  videos) es una función exportada y no una constante, así un test la llama directo; sin cliente en los
  datos filtra por `-1`, que no es el id de ninguno.
- **`validarEnlace` usa `UrlHttpsSchema` del contrato** (D62) en lugar de repetir la comprobación: el panel
  y el sitio no pueden diferir. El global viejo importa la misma función y `MAXIMO_DE_REELS`, y sigue
  igual. La comprobación y el mensaje son los de hoy.
- **El hook `soloAxsCambiaMoldeYClienta` no nombra al actor de sistema.** El plan pide exceptuarlo, pero el
  motor ya lo resuelve, por referencia, como una persona de Axs con todos los permisos
  (`PERSONA_DE_SISTEMA`), así que `puede(..., "clientas.editar")` lo deja pasar. Una línea que lo nombrara
  sería código muerto que ningún test podría romper; el comportamiento lo fija el test «el actor de sistema
  cambia el cliente». Por la misma razón la comparación es contra `originalDoc` (con `idDeRelacion`) y no
  contra las claves que trae el pedido.
- **El filtro de tipos del campo `secciones` no ofrece nada sin un molde que exista** (`[]`, no `true`),
  y busca el molde con `Object.hasOwn`: un `molde` llamado `toString` no encuentra nada. Es solo lo que
  muestra el panel; la regla 1 es de la tarea 6.
- **Lo que responde Payload 3.93.0, fijado en `sitios.test.ts`:** una versión ajena por id, 403; el
  borrador o el documento ajeno por id, 404; restaurar una versión ajena y guardar un borrador ajeno, 403;
  sin sesión, 403 en la lista, en las versiones y por id; editar o borrar en lote, 403.
- **`sitios` es un cliente más del aislamiento:** entra en `CON_DATOS_DE_CLIENTA`, con `baseFilter` del
  espacio, lote apagado y `lockDocuments: false`. El nombre en el panel y el tipo generado son `Sitio`
  (por la etiqueta singular), distinto de `SitioSabrina`, el del global.
- **Hasta la tarea 8, publicar lo permite `sitio.editar`:** `update` no pide `sitio.publicar` todavía.

**Por qué:** cada punto es lo que el plan dejó a quien implementa o lo que Payload obligó. Delegadas, a
revisar por Fabricio.

## D64: Correcciones a la tarea 4 después de su revisión (2026-12-17)

No reescribe D63: la corrige y la completa.

- **El `filterOptions` del campo `secciones` no es solo presentación.** D63 lo dice así, y Payload 3.93.0
  también lo hace cumplir al guardar algo que no es un borrador: el validador de `blocks` llama a
  `validateBlocksFilterOptions` (`fields/validations.js:387-391`) y responde con `invalidBlock`. Para la
  tarea 6, la regla 1 (tipo de sección) tiene entonces dos barreras con mensajes distintos: la de Payload
  al publicar (el `filterOptions`, que la tarea 4 prueba llamándolo directo) y el hook de cada guardado,
  que es la única que cubre un borrador. Una barrera, un test: la tarea 6 aísla cada una, igual que con
  los íconos y los largos.
- **Decidido por Axs el 2026-12-17, a confirmar por Fabricio: `clienta` y `molde` solo cambian en un
  guardado publicado.** Si Axs pasara un sitio de un cliente a otro en un borrador, la fila publicada
  seguiría siendo del cliente de origen y el último borrador del de destino: el sitio tendría dos dueños a
  la vez (Payload toma `originalDoc` de la última versión que pasa el acceso, y si no hay, de la fila
  principal). El hook `soloAxsCambiaMoldeYClienta` rechaza ese cambio cuando `data._status` es `draft`
  (Payload lo deja así en todo guardado como borrador) con un 400: «El cliente y el molde de un sitio solo se
  cambian al guardarlo publicado, no como borrador.». Se compara contra lo guardado, así que mandar el mismo
  cliente o el mismo molde en un borrador sigue pasando. Antes se pregunta el permiso: quien no puede recibe
  el 403 de siempre, no este mensaje. Al cambiar de cliente publicado, las fotos tienen que ser del cliente de
  destino (el `filterOptions` de las fotos lo valida con el cliente nuevo), y el panel de Axs tendrá que
  pedirlas. La tarea 7 puede cambiar la comprobación de `_status` por el efecto de la operación.
- **`disableDuplicate: true` en `sitios`:** un cliente tiene un solo sitio, así que un duplicado nunca podría
  guardarse; el panel no ofrece el botón.
- **Dos caminos más con test:** listar borradores (`GET /api/sitios?draft=true`) y restaurar con `?draft=true`
  una versión ajena (403, nada cambia). El test del molde toma el hook por su nombre exportado, no por su
  posición en `beforeChange`.

**Por qué:** cada punto sale de la revisión de la tarea 4. El segundo lo decidió el orquestador con Axs el
mismo día; Fabricio lo confirma.

## D65: Lo que la tarea 5 resolvió en la guardia de archivos en uso (2026-12-17)

- **DP17 se ejecutó como estaba.** La guardia busca los archivos de un sitio por la configuración: recorre los
  campos `upload` de `sitios` que apuntan a la biblioteca (dentro de grupos, listas, filas, plegables, pestañas
  y de cada bloque, con los `blockReferences` resueltos contra `config.blocks`) y arma rutas como
  `seo.imagen` o `secciones[sabrinaHero].escenas[].imagen`. No usa el nombre `imagen` ni `video`.
- **Qué cuenta como "en uso" (diseño, sección 15; lo pidió la tarea).** Cuenta lo publicado de cada sitio (la
  fila principal) y su último borrador. Un archivo que solo usa una versión vieja no cuenta. El último borrador
  incluye uno que no es de la fila publicada: Payload no valida los borradores, así que un borrador puede guardar
  un archivo de otro cliente; por eso la guardia mira todos los sitios y no solo los del cliente del archivo (un
  test lo ata). Un archivo que usa solo una versión vieja se borra; restaurar esa versión como borrador deja el
  campo vacío (la clave foránea de las versiones es `ON DELETE SET NULL`) y publicarla da el error de obligatorio
  de Payload (400, `secciones.0.escenas.0.imagen`, `Este campo es obligatorio.`); restaurarla directamente como
  publicada da 400. Es ruidoso, no silencioso.
- **El global `sitio-sabrina` se sigue mirando por nombre** (`imagen` en fotos, `video` en videos), con
  `seccionesQueUsan`, que el panel también usa. La guardia lo lee con `overrideAccess: true`; la tarea 19 quita
  esa parte con el global.
- **Un solo guardián.** `impedirBorrarArchivoEnUso` pasa de recibir el nombre del campo a recibir la biblioteca
  (`"medios"` o `"videos"`); `Medios.ts` y `Videos.ts` siguen siendo sus únicos usuarios y los mensajes de hoy
  no cambian. Los campos se leen de la configuración ya
  sanitizada (`payload.collections.sitios.config.fields`) y los bloques de `BLOQUES`: `payload.config.blocks` viene
  tipado como bloques aplanados y no sirve para recorrer los campos, y en la configuración sanitizada
  `blockReferences` sigue siendo una lista de claves que `BLOQUES` resuelve. `archivosDeClienta.ts` no importa
  `Sitios`, así que no hay ciclo.
- **`sitioUsaArchivo` acepta `number | string` como id.** El plan lo declara `number`; el gancho de borrado de
  Payload entrega `number | string` y así no hay una conversión que pueda dar `NaN`. Un campo que admite varias
  bibliotecas (`relationTo: [...]`) cuenta para todas las que nombra: ante la duda no deja borrar.
- **Dos lecturas por borrado, sin paginar.** `find` de `sitios` sin y con `draft`, `depth: 0`, `pagination:
  false`, con `overrideAccess: true` y el `req` de la operación. Hoy hay un sitio por cliente; si algún día
  fueran miles, la guardia pasaría a consultar por el campo de archivo en la base.
- **Qué prueba cada test y lo que el plan decía del paso 5.** El plan esperaba que buscar por el nombre `imagen`
  hiciera fallar el test del SEO; no pasa, porque el campo del SEO también se llama `imagen`. Lo que ata la
  búsqueda por configuración son los tests unitarios (un campo de texto llamado `imagen` no cuenta, un archivo
  con otro nombre sí, los campos sin nombre y los bloques). Además se sumó un test que el plan no nombraba: lo
  publicado cuenta aunque el último borrador ya no use la foto; sin él, mirar solo los borradores pasaba.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload obligó, o una corrección de
lo que el plan esperaba de una de sus pruebas.

## D66: Restaurar como borrador cuenta como guardar un borrador (2026-12-17)

Precisa D64.

- **Restaurar como borrador cuenta como guardar un borrador.** En `restoreVersion` el hook `beforeChange` recibe el `_status` de la versión que se restaura, no el del modo (Payload fuerza `draft` después de los hooks, `restoreVersion.js:240`), y con `draft=true` solo se escribe una versión nueva, nunca la fila publicada. Restaurar como borrador la versión anterior a un cambio de cliente dejaba el mismo sitio con dos dueños. `soloAxsCambiaMoldeYClienta` reconoce la restauración como borrador por `req.context.isRestoringVersion` y `req.query.draft`, y rechaza ahí cualquier cambio de `clienta` o `molde` respecto de lo guardado, con el mismo 400. Restaurar publicando (sin `draft`) sigue permitido para Axs: escribe la fila y la versión con el mismo dueño. Corrige el comentario del hook, que decía que todo borrador trae `_status: "draft"`. Decidido por Axs el 2026-12-17, a confirmar por Fabricio.
- **Hueco latente:** GraphQL no está montado en el proyecto; si se monta, una restauración como borrador por GraphQL pasa `draft` como argumento y no por `req.query`, y el hook no la ve. Antes de montarlo hay que cambiar la comprobación o apagar GraphQL con `graphQL: { disable: true }`.

## D67: Lo que la tarea 6 resolvió en las reglas de cada guardado (2026-12-17)

- **DP11 se ejecutó como estaba:** un dato que no puede quedar así es un `ValidationError` de Payload (400) con
  `path` y uno de los mensajes de la tabla. Todos los incumplimientos de un guardado viajan juntos.
- **Dos hooks en `beforeChange` de `sitios`, después de `soloAxsCambiaMoldeYClienta` (el plan los pedía antes):**
  `reglasDeCadaGuardado` (reglas 1, 7, 8 y 9) y `archivosDeLaClientaDelSitio` (los archivos de un sitio son del
  cliente del sitio). Corren en `create` y `update`, en borradores y en publicaciones, también para el actor de
  sistema y con `overrideAccess: true`: ninguno nombra una excepción, y un test rompe cada exención posible. **El
  orden es la diferencia con el plan, y la impuso la suite:** con el de archivos primero, quien no puede cambiar el
  cliente de un sitio (`sitios.test.ts`, «la Titular no cambia el cliente de su sitio aunque la regla de acceso no
  corra») recibía el error de sus archivos, que ya no son del cliente nuevo, en lugar del 403, y un cambio de
  cliente en un borrador («el sitio no puede quedar con dos dueños») el mismo error en lugar del 400 de D64. La
  pregunta de quién puede va primero, como en D64 («antes se pregunta el permiso»); los dos tests siguen como
  estaban. Cuando Axs cambia el cliente al guardar publicado, las fotos tienen que ser del cliente de destino, como
  ya decía D64.
- **Un test de la tarea 5 cambió de camino, no de lo que prueba.** «no se borra una foto que usa el borrador de un
  sitio de otro cliente» (`archivos-en-uso.test.ts`) armaba su situación guardando un borrador con la foto de otro
  cliente, cosa que esta tarea ahora impide. Esa situación solo existe con datos de antes de la regla, y la guardia
  de borrado sigue mirando todos los sitios por eso: el test arma el estado quitando el hook de archivos durante ese
  guardado (`tests/soporte/sinElHook.ts`, que también usan los tests de esta tarea).
- **Los íconos se reconocen por una marca, `custom.esIcono`, igual que los enlaces por `custom.esEnlace`.** El plan
  dice "todo campo `select` de íconos, por sus opciones": la marca dice cuáles son y la regla compara el valor
  contra las opciones del propio campo. Mirar solo las opciones habría obligado a adivinar cuál `select` es de
  íconos. El valor `null` o ausente no incumple (un borrador puede quedar a mitad de camino); cualquier otro que no
  esté en la lista sí, incluido `""` y un número. Sin esta regla, un ícono inválido en un borrador llega a Postgres
  (es un tipo enumerado) y la respuesta es un 500 con el texto de la consulta, no un 400 que nombra el campo.
- **La regla 1 falla cerrada:** sin un molde que exista (`molde` ausente o con un nombre que no es de ningún
  molde, como `toString`) ninguna sección, paleta ni estilo vale. Una variante, una paleta o un estilo todavía sin
  elegir (`undefined` o `null`) no incumple: es un borrador, y publicar los pide. Un tipo que no está ni en el
  catálogo se nombra tal cual en el mensaje.
- **El largo se cuenta con `valor.length`, igual que la validación de Payload** (`fields/validations.js`, `text`),
  así lo que pasa en un borrador pasa también al publicar. Un texto de emojis o de letras fuera del plano básico
  cuenta por unidades de texto, no por caracteres que ve la persona: el máximo es una protección de diseño con
  margen (el doble del texto más largo de Sabrina), no un límite exacto.
- **`data` ya es el documento entero en un `update`: la mezcla `{ ...originalDoc, ...data }` no se puede romper
  con un test.** Se confirmó imprimiendo las claves que recibe el hook en un `PATCH` que solo trae `estiloDeAnimacion`:
  llegan todas (`nombre`, `paleta`, `secciones`, `clienta`, `molde`...), porque el `beforeValidate` de los campos
  rellena lo que el pedido no trae (`collections/operations/utilities/update.js:109`). Lo mismo en `restoreVersion`
  (la versión entera) y en `create` (todo lo que se crea). Por eso el paso 6 del plan, "que el hook mire solo
  `data` (falla un `PATCH` parcial)", no falla: probado a mano, con el hook mirando solo `data` pasan todos los tests.
  La mezcla queda porque el plan la pide y no cuesta nada, y los tests del `PATCH` parcial (que solo trae las
  secciones o solo la paleta) quedan como tests de comportamiento: dicen lo que tiene que pasar sin importar quién
  rellena. Si una versión de Payload dejara de rellenar, una regla que mirara solo `data` fallaría cerrada
  (rechazaría todo guardado parcial), no abierta.
- **Los archivos:** se buscan los campos `upload` por la configuración (como la guardia de la tarea 5, sin
  nombres), con `find` de la API local, `overrideAccess: true`, la petición de la operación y los ids de cada
  biblioteca de una vez. Un archivo que no existe, uno de otro cliente y uno que no es un id dan el mismo mensaje y
  la misma ruta: la respuesta no dice qué ids existen. Un sitio sin cliente (un alta de Axs que se olvidó de
  `clienta`) no puede apuntar a ningún archivo. Un campo que admite varias bibliotecas se lee como
  `{ relationTo, value }`. `recorrerCampos` repite los 8 renglones de `bloquesDelCampo` de `archivosEnUso.ts`
  (tarea 5) en lugar de importarlos: esa tarea la está revisando otra persona, y juntarlas es un cambio de dos
  líneas para cuando termine.
- **Lo que responde Payload cuando el hook no está (las segundas barreras, ahora con test):** al publicar, un ícono
  inválido da `La selección en este campo es inválida.` en `secciones.1.icono`; un texto largo, `Este valor debe
  tener una longitud máxima de 30 caracteres.` en el campo; una foto de otro cliente, `Este campo tiene las
  siguientes selecciones inválidas: <id>, ` en la ruta de la foto; y una sección que el molde no ofrece, `El bloque
  "testimonios" no está permitido.` con la ruta `secciones.4.id` (no `secciones`). El hook se quita por referencia
  (`indexOf` sobre `payload.collections.sitios.config.hooks.beforeChange`), no por posición ni con `vi.spyOn`: un
  `spyOn` no puede sacar un elemento de un arreglo.
- **Hoy hay un solo molde y todos los bloques son suyos,** así que ninguna sección está "fuera del molde" sin
  tocar el molde. Los tests de ese caso usan `conElTipoFueraDelMolde` (`tests/soporte/moldeSinTipo.ts`), que saca
  un tipo del molde de Sabrina durante una acción y lo repone aunque falle. Cuando exista un segundo molde, esos
  tests pasan a usarlo.
- **Un hallazgo de Payload que no es de este cambio:** un grupo mandado como `null` por la API (`accion: null`)
  rompe con un 500 (`Cannot read properties of null (reading 'tipo')`, `fields/hooks/beforeValidate/promise.js:183`).
  El contrato del sitio manda `accion: null`, pero eso es lo que el CMS entrega, no lo que recibe. Las pruebas omiten
  la clave. Queda anotado para la tarea 10 (la copia escribe con la API local: que omita los grupos vacíos).

**Los largos máximos (DP22).** Cada valor es el doble del texto más largo que hoy tiene Sabrina en ese campo,
redondeado hacia arriba a la decena (hacia arriba para no quedar nunca por debajo del doble). Se midieron sobre
`contenidoDeSabrina`. **No se puso tope por debajo de la fórmula:** el mayor valor es 410 (los párrafos de «Sobre
mí») y en los componentes y las páginas del sitio no hay `line-clamp`, `overflow: hidden`, alturas fijas ni
`max-height`, así que un texto largo hace crecer la caja y no se corta; lo que sí puede pasar es que se vea mal, y
eso lo prueba la tarea 21 con cada campo lleno hasta su máximo (DP22). Los que no tienen referencia en Sabrina van
marcados con (*): el valor es una propuesta y se corrige igual en la 21.

| Campo (ruta del documento) | Más largo hoy | Máximo |
|---|---|---|
| `nombre` | 12 | 30 |
| `seo.titulo` | 47 | 100 |
| `seo.descripcion` | 145 | 290 |
| `seo.descripcionAlCompartir` | 76 | 160 |
| `cabecera.boton.texto` | 9 | 20 |
| botón de la portada y del pack, `texto` | 17 | 40 |
| `bandera.texto` (*) | sin referencia | 120 |
| `pie.nombre` | 12 | 30 |
| `pie.descripcion` | 110 | 220 |
| `pie.enlaces[].texto` | 16 | 40 |
| `pie.nota` | 48 | 100 |
| `datosDeContacto.whatsapp` | 13 | 30 |
| `datosDeContacto.ubicacion` | 18 | 40 |
| `datosDeContacto.localidad` | 7 | 20 |
| `datosDeContacto.codigoDePais` | 2 | 10 |
| cualquier dirección (`pie.enlaces[].url`, `accion.url`) (*) | 35 | 500 |
| `accion.mensaje` de WhatsApp (*) | sin referencia | 300 |
| `sabrinaHero`: `etiqueta` / `titulo` / `copete` | 23 / 25 / 128 | 50 / 50 / 260 |
| `sobreMi`: `copete` / `titulo` / `parrafos[].texto` | 17 / 68 / 201 | 40 / 140 / 410 |
| `proposito.texto` | 129 | 260 |
| `sabrinaPilares`: `titulo` / `copete` | 16 / 111 | 40 / 230 |
| pilar: `titulo` / `descripcion` / `nota` | 21 / 127 / 14 | 50 / 260 / 30 |
| `sabrinaReels`: `titulo` / `copete` | 27 / 84 | 60 / 170 |
| reel: `titulo` / `descripcion` | 35 / 80 | 70 / 160 |
| `sabrinaPack`: `etiqueta` / `titulo` / `descripcion` / `cita` / `incluye[].texto` | 11 / 17 / 120 / 39 / 40 | 30 / 40 / 240 / 80 / 80 |
| `comoTrabajo`: `copete` / `titulo` | 12 / 38 | 30 / 80 |
| paso: `numero` / `titulo` / `descripcion` | 4 / 42 / 117 | 10 / 90 / 240 |
| `sabrinaExperiencias`: `titulo` / `copete` / `tituloTambienOrganizo` | 25 / 120 / 16 | 50 / 240 / 40 |
| experiencia: `titulo` / `descripcion` | 22 / 65 | 50 / 130 |
| `tambienOrganizo[].texto` | 19 | 40 |
| `testimonios.titulo` | 20 | 40 |
| testimonio: `cita` / `nombre` / `rol` | 127 / 5 / 13 | 260 / 10 / 30 |
| `marcas`: `copete` / `marcas[].texto` | 31 / 17 | 70 / 40 |
| `faq`: `titulo` / `pregunta` / `respuesta` | 20 / 43 / 140 | 40 / 90 / 280 |
| `contacto`: `titulo` / `descripcion` | 26 / 113 | 60 / 230 |
| formulario: nombre / contacto / mensaje / botón | 9 / 16 / 15 / 14 | 20 / 40 / 30 / 30 |
| confirmación: `titulo` / `texto` / `textoDelEnlace` | 22 / 43 / 30 | 50 / 90 / 60 |

`campoTexto` y `listaDeTextos` piden el máximo como argumento obligatorio (antes no lo llevaban): un campo de texto
nuevo sin máximo no compila, y un test recorre la configuración y falla si alguno queda sin tope. Una dirección
(`campoEnlace`) y el mensaje inicial de WhatsApp llevan el suyo dentro de su ayudante, así no pueden diferir entre
los lugares donde se usan. `campoBoton` suma un tercer argumento para el largo del texto (la cabecera es más chica).

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload obligó, o una corrección de lo
que el plan esperaba de una de sus pruebas. Delegadas, a revisar por Fabricio.

## D68: Lo que la tarea 7 resolvió en las reglas de publicación y el efecto de cada operación (2026-12-17)

- **DP8, DP10, DP11 y DP23 se ejecutaron como estaban, salvo donde se dice.** `anotarEfecto` es el primer
  `beforeOperation` de `sitios` y calcula `publica`, `despublica` o `ninguno` para `create`, `update` y
  `restoreVersion` (`calcularEfecto`, pura). `reglasDePublicacion` va en `beforeChange` y corre cuando el efecto
  es `publica` o no hay efecto anotado (falla cerrada), también para el actor de sistema y con
  `overrideAccess: true`. El error es un `ValidationError` con todos los incumplimientos juntos. DP9 queda
  para la tarea 8: `update` todavía no pide `sitio.publicar`.
- **El efecto se anota en `req.context`, bajo la clave de texto `efectoSobreLoPublicado`, no en un `WeakMap` por
  `req` (lo que pedía DP10).** Se probó el `WeakMap` y falla: `restoreVersion` pasa a los hooks de `beforeChange`
  una petición derivada (`isolateObjectProperty`, un `Proxy`, otro objeto), así que `restaurar como borrador una
  versión publicada` corría las reglas de publicación y se rechazaba (el test del foco 2 lo ve). Con
  `req.context` hay una segunda trampa: `createLocalReq` reemplaza `req.context` por una copia cada vez que una
  operación local anidada recibe la petición (`getRequestContext`), y la copia conserva las claves de texto pero
  no las claves símbolo, porque decide con `Object.keys` que un contexto con solo símbolos "está vacío". Con un
  símbolo la anotación se perdía a mitad de la operación (el test que la lee desde un `afterOperation` lo vio). Una
  petición HTTP no escribe en `req.context`; quien usa la API local puede pasar un `context`, y `anotarEfecto`
  lo pisa en cada operación (y lo borra al empezar, así una operación sin efecto calculable no hereda el de la
  anterior de la misma petición).
- **`anotarEfecto` lee con la base (`payload.db.findOne`, `findVersions`) y la petición de la operación, no con
  `findByID`.** Un error de una operación local anidada mata la transacción de quien la llama, y un sitio que no
  existe tiene que llegar a Payload para que responda su 404.
- **Lo que se confirmó de Payload 3.93.0 (los casos (a) a (f) del plan, uno por test de `efecto-de-publicar`):**
  (a) `PATCH` sin `draft` ni `_status` sobre un sitio publicado sin borrador posterior publica; (b) con un borrador más
  nuevo, Payload completa el documento desde la última versión (`updateByID.js:123`, `getLatestCollectionVersion`)
  y escribe la tabla principal con `_status: "draft"`: **despublica** (`publicadoDe` queda en `null`); (c) `draft=true`
  con `_status: "published"` publica; (d) restaurar sin `draft` deja la tabla principal con el `_status` de la
  versión: publica o despublica; (e) restaurar con `draft=true` solo escribe una versión; (f) la API local no tiene
  `draft` y restaura con el estado de la versión. `create` con `draft` fuerza el borrador aunque pida `published`.
- **Quien edita su propio sitio no restaura y publica de una vez: restaura como borrador y después publica.** Al restaurar
  sin `draft`, el acceso de campo descarta `clienta` y `molde` (solo los escribe Axs) y la versión no pasa el
  obligatorio de Payload (400 `Cliente, Molde`). Es lo que dice el diseño (sección 9: volver atrás es restaurar
  como borrador y después publicar); los tests de restaurar sin `draft` lo hacen como Axs. Para la tarea 17c: el
  botón del panel de la clienta restaura como borrador.
- **Editar varios sitios de una vez:** `disableBulkEdit` responde 403 antes de que corra ningún `beforeOperation`
  cuando no hay `overrideAccess` (`update.js:33`), así que el hook solo se alcanza con `overrideAccess: true`: son dos
  barreras de verdad, cada una con su test (REST contra la API local). El actor de sistema puede (la copia y la carga
  inicial); su lote no anota efecto y las reglas de publicación corren en cada documento (un lote no rechaza la
  operación entera: Payload junta el error de cada documento).
- **Lo oculto no se publica, así que las reglas que miran el contenido de una sección juzgan solo las visibles:**
  3, 4, 5, 6, 10, las acciones y el pack. El plan lo decía solo de 3, 4, 5 y la acción, pero DP23 y el foco 3 (la copia
  deja oculta la sección de reels sin reels y eso tiene que poder publicarse) obligan a lo mismo con la 10, y 6 y el
  pack siguen el mismo criterio. La regla 2 mira todas: un tipo repetido, oculto o no, sigue "en el sitio". Un test
  de integración publica con una sección oculta de lista vacía y dos destacados.
- **Una oculta no corta la seguidilla de la regla 5:** quien visita el sitio no la ve y las que quedan juntas se ven
  juntas (el diseño dice "visibles seguidas"). La frase del plan "ocultas que cortan la seguidilla" se leyó así;
  si se quería lo contrario, cambia una línea (`reglaDeLaMismaFamilia` filtra por visibles).
- **Regla 5 sin test de integración:** ningún molde tiene tres tipos de la misma familia (como anticipa el plan). Los
  tests unitarios la prueban con las dos variantes de las preguntas, que comparten familia.
- **La lista final de la regla 10 (revisada contra cada componente del sitio):** `faq.items`,
  `testimonios.testimonios`, `sobreMi.parrafos`, `marcas.marcas`, `comoTrabajo.pasos`, `sabrinaPilares.pilares`,
  `sabrinaExperiencias.experiencias`, `sabrinaPack.incluye` y `sabrinaReels.reels` (DP23). **Salen de la lista del plan
  `pie.enlaces`:** el pie se dibuja sin enlaces (`Footer.tsx` recorre una lista que puede estar vacía) y quien no tiene
  redes tiene que poder publicar; además `contenidoMinimoDeSitio` ya tiene `enlaces: []`. Tampoco piden elemento
  `sabrinaExperiencias.tambienOrganizo` (queda la etiqueta de al lado; la tarea 13 puede ocultarla si está vacía) ni
  `sabrinaHero.escenas` (lo pide Payload con `required` y `minRows`). Las tres están en `LISTAS_SIN_MINIMO` con su razón y un
  test recorre la configuración: una lista nueva sin decidir hace fallar la suite.
- **Las acciones `seccion` se reconocen por su forma** (un objeto con `tipo: "seccion"` y un `destino` de texto) y el
  incumplimiento lleva la ruta del grupo (`secciones.0.botonSecundario.accion`, `bandera.accion`,
  `cabecera.boton.accion`). Un destino guardado en una acción de otro tipo no se juzga (el campo se oculta pero el valor
  puede quedar), y una acción sin destino la rechaza Payload (es obligatorio), no esta regla.
- **El botón del pack "tiene datos"** si trae un texto o una acción elegida: los campos vacíos que devuelve Payload
  para un grupo sin completar no cuentan. Se quita en la tarea 18.
- **Un detalle de redacción:** con un mínimo de una sola sección el mensaje dice «al menos 1 sección» (la tabla del
  plan daría «1 secciones»).
- **Sin molde que exista, `reglasDePublicacion` no tiene con qué comparar y no juzga.** Lo rechazan otras dos barreras,
  cada una con su test: la regla 1 de cada guardado (sin molde ninguna paleta ni estilo vale) y, sin ella, Payload (el
  molde es obligatorio).
- **El orden en `beforeChange` es** `soloAxsCambiaMoldeYClienta`, `reglasDeCadaGuardado`, `reglasDePublicacion`,
  `archivosDeLaClientaDelSitio`: la pregunta de quién puede primero (D64, D67), después las dos reglas que son funciones
  puras y por último la que lee la base.
- **`soloAxsCambiaMoldeYClienta` no cambió.** D64 dejaba abierto reemplazar su comprobación de `_status` por el efecto
  de la operación. Con el efecto rechazaría también el caso `despublica` (hoy ya se rechaza por `data._status`) y
  cerraría el hueco latente de GraphQL de D66, pero cambia un hook de la tarea 4 sin que esta tarea lo pida; queda para
  quien monte GraphQL.
- **Se exportaron `moldeDe` y `etiquetaDe` de `reglas/cadaGuardado.ts`** (antes privadas) para no repetirlas; es el único
  cambio en un archivo de la tarea 6. Los ayudantes de los tests de la tarea 6 (`clienteConSitio`, `seccionesDe`,
  `estadoDe`, `esperarRechazo`, `documentoDeSabrina`) se repiten en `tests/soporte/guardadoDeSitios.ts` y
  `tests/soporte/documentoDeSabrina.ts`; los tests de la tarea 6 pueden pasar a importarlos cuando esa revisión termine.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload obligó, o una corrección de lo que el
plan esperaba. Delegadas, a revisar por Fabricio.

## D69: Correcciones a la tarea 6 después de su revisión (2026-12-17)

No reescribe D67: la corrige y la completa.

- **Lo que llega con otra forma es un 400 que nombra el campo, nunca un 500 ni algo que se descarta en silencio.**
  Payload recorre los campos con lo que manda la persona suponiendo la forma de la configuración, y con otra se
  cae: un grupo `null` rompe en `fields/hooks/beforeValidate/promise.js:183` (el caso de un grupo es
  `typeof === "object"` y `typeof null` lo es), y los hooks de campos corren antes que los de `beforeChange`
  (`utilities/update.js:101-138`). Lo alcanza cualquiera con `sitio.editar` (`PATCH /api/sitios/<id>?draft=true`
  con `{"seo": null}`), no solo la copia o la vista previa. Lo cierra un `beforeOperation` de `sitios`,
  `rechazarDatosMalFormados`, después de `anotarEfecto` (que no mira la forma de nada, así que no se pisan ni
  caminan dos veces el documento: la caminata es `recorrerCampos` con `contenedores: true`, la de las demás
  reglas). Rechaza, en `create` y `update` y para todos, también el sistema y con `overrideAccess: true`:
  un grupo con nombre que no es un objeto (`null`, un texto, una lista), un elemento de una lista o una sección
  que no es un objeto, un texto que no es un texto, un checkbox que no es verdadero o falso y una fecha que no es
  una fecha válida. Mensaje único, `Ese dato no tiene la forma esperada.`, con la ruta del campo (el elemento
  de una lista, `pie.enlaces.0`). Una lista `null` es una lista vacía y la resuelve Payload; un valor `null` en
  un campo suelto es vaciarlo. Antes del acceso responde solo según lo que se mandó, nunca según lo guardado, así
  que no le dice nada nuevo a nadie; `restoreVersion` no lleva datos de una persona y no entra. Lo que Payload ya
  rechazaba con un 400 (una lista que no es lista) o coerciona sin romper (un grupo mandado como texto pasaba como
  vacío) queda igual de rechazado o, para los grupos, ahora rechazado.
- **Todo `select` se compara contra sus opciones, no solo los de íconos (regla 7 ampliada).** Payload no valida un
  borrador y cada `select` es un tipo enumerado de la base: `pilares[].lugar`, el tipo y el destino de una acción
  llegaban a Postgres y daban un 500. Mensaje nuevo para los que no son de íconos, `Esa opción no está
  disponible.`; los de íconos siguen con `Ese ícono no está en la lista.` (se reconocen por `enumName`, que
  `comunes.ts` exporta como `ENUM_DE_ICONO`; ya no hay marca `custom.esIcono`, así un `select` futuro queda
  protegido aunque no se arme con `campoIcono`: solo su mensaje sería el genérico). La variante, la paleta y el
  estilo también son `select`: si el molde ya los rechazó con su mensaje, no se repite el error de ese campo.
- **Otros valores de personas que daban un 500 y se cerraron:** `visible` y `destacado` que no son verdadero o
  falso, una fecha de `bandera.venceEl` que no es fecha, y el id de un archivo que no es un entero que cabe en la
  columna (`1.5`, o más de 2 147 483 647): este último lo trata `archivosDeLaClientaDelSitio` como un archivo
  que no existe, con el mismo mensaje que uno ajeno, antes de preguntarle a la base. No hay campos `number` en el
  sitio. Un texto que no es un texto (`nombre: 5`) no daba un 500 sino que se guardaba convertido: ahora se rechaza.
- **Quedó sin cambios, a propósito:** un `_status` inválido y una lista o sección `null` no dan un 500 (Payload los
  trata como borrador y como lista vacía).
- **Un solo `bloquesDelCampo`.** Se exporta desde `reglas/recorrer.ts` y lo importa `archivosEnUso.ts` (la
  tarea 5 está cerrada).
- **Los máximos de largo se pueden endurecer, pero no gratis.** Las reglas de cada guardado juzgan el documento
  entero, no solo lo que cambia: bajar más adelante un `maxLength` deja imposible de guardar, hasta que se acorte
  ese texto, todo documento ya guardado que lo supere. Es una decisión, no un descuido: un máximo que sube no
  rompe nada y uno que baja se decide sabiendo qué hay guardado. La copia de la tarea 10 corre como sistema, que
  tampoco está exento: un texto del global actual más largo que su máximo la detiene, y esa tarea decide si lo
  acorta o lo informa, sin aflojar el hook.
- **Lo que cierra el hallazgo de D67:** «un grupo mandado como `null` rompe con un 500» ya no queda para la tarea 10
  ni la 16b: el CMS lo rechaza con un 400. Quienes escriban con la API local pueden omitir la clave o mandar el
  grupo, y el contrato que sale del endpoint sigue pudiendo traer `null`.

**Por qué:** cada punto sale de la revisión de la tarea 6, que midió estos casos contra la regla global «un dato
mal formado de una persona da un 400, nunca un 500». Decidido por quien implementa; a revisar por Fabricio.

## D70: Lo que la tarea 8 resolvió al publicar y despublicar con `sitio.publicar` (2026-12-17)

- **DP8, DP9, DP11 y DP18 se ejecutaron como estaban, salvo donde se dice.** `sitio.publicar` es un permiso normal
  de nivel cliente, requiere `sitio.editar`, y el catálogo pasa a 27 claves (18 de nivel cliente, 9 de
  plataforma). Publicar se frena en dos barreras con su test cada una: la regla de acceso `update`
  (`reglaConPermisoExtra("sitio.editar", "sitio.publicar", ...)`), que pide el permiso cuando el guardado trae
  `_status: "published"` (guardar como publicado y restaurar una versión publicada), y el hook
  `exigirPermisoDePublicar` (`beforeOperation`, segundo después de `anotarEfecto`), que lo pide en todos los
  caminos, también en el `PATCH` sin `draft=true` y al crear un sitio ya publicado, y corre con `overrideAccess: true`.
  Los tres caminos tienen su test con cada barrera por separado (el hook se quita con `sinElHookDeOperacion`).
- **Decidido por Axs el 2026-12-17, a confirmar por Fabricio: despublicar solo se hace pidiéndolo, para toda
  persona.** Ninguna operación baja el sitio sin que se lo haya pedido, ni siquiera la de Axs o la del actor de
  sistema. Pedirlo es guardar sin el modo borrador con `_status: "draft"` (lo que manda el botón de despublicar del
  panel); eso, además, pide `clientas.editar` (D43: solo Axs). Se rechaza con un 400 (`ReglaIncumplida`) y el mensaje
  `Esta operación dejaría el sitio sin publicar y no se pidió bajarlo. Para guardar sin publicar, guardá un borrador;
  para volver a una versión, restaurala como borrador.` lo que bajaría el sitio sin decirlo: un `PATCH` sin `draft` y sin
  `_status` sobre un sitio con un borrador más nuevo que lo publicado (Payload completa el estado con el de la última
  versión, `updateByID.js:123`, y hoy la Titular recibía un 200 y el sitio quedaba caído), y restaurar sin el modo
  borrador una versión que es un borrador (el botón de restaurar del panel manda `?draft=false` para esas versiones).
  Restaurar nunca cuenta como pedirlo. Cambian de resultado los tests `(b)`, `(d)` y `(f)` de `efecto-de-publicar.test.ts`
  (antes pinaban el 200 y `publicadoDe` en `null`) y el de despublicar con la API local; el Dueño de Axs sigue
  despublicando con `PATCH` y `_status: "draft"`. Lo que el plan pedía para restaurar un borrador sin `clientas.editar`
  (`PermisoDenegado` por ese permiso) ya no corresponde: ahora lo rechaza este mensaje, para todos. La sección 9 del
  diseño (despublicar solo es de Axs) sigue valiendo; lo nuevo es que despublicar es siempre explícito.
- **El rechazo de lo implícito va en `beforeChange` (`rechazarDespublicarSinPedirlo`, primero de la lista), no en
  `beforeOperation`.** Antes del acceso, una persona de otro cliente con `sitio.editar` vería, por la diferencia entre este
  400 y el 403 de siempre, si el sitio ajeno tiene un borrador más nuevo que lo publicado. Después del acceso solo lo ve
  quien puede tocar ese sitio. `exigirPermisoDePublicar` no juzga lo implícito (no pide `clientas.editar` por algo que
  nadie pidió): así la Titular lee qué le falta en lugar de un permiso que ni tendría que pedir. El efecto sigue
  siendo `despublica`; qué se pidió lo anota `anotarEfecto` en `req.context` (clave `bajaPedida`, que la operación siguiente
  pisa) con `pideBajarElSitio`.
- **El actor de sistema no tiene una excepción propia en `exigirPermisoDePublicar`.** El motor lo resuelve, por
  referencia, como una persona de Axs con todos los permisos (como en `soloAxsCambiaMoldeYClienta`, D63), y `exigir` lo deja
  pasar: una excepción escrita acá no cambiaría ningún resultado y ningún test podría distinguirla. El test
  `el sistema publica sin permiso` es el que la ata. Sin efecto anotado el hook se comporta como en una publicación (falla
  cerrado), y un test lo llama directo.
- **`reglaConPermisoExtra(base, extra, cuando, opciones)` vive en `permisos/acceso.ts`.** Si alguna da `false`, `false`; si
  las dos dan un filtro, los dos unidos con `and`; si una pasa sin restricción, queda la otra. Las dos reciben las mismas
  opciones, así que el filtro por cliente de la regla extra repite el de la base: quitárselo a la extra no cambia ningún
  resultado (queda el de la base), por eso ningún test distingue esa mutación; lo que sí ata la combinación es el test
  unitario de la forma `{ and: [...] }`.
- **Los permisos se reparten con dos migraciones.** `20261217_060606_permiso_sitio_publicar` agrega el valor
  `sitio.publicar` al tipo enumerado de los permisos de un perfil (generada por el CLI contra una base `axs_verif_*`; a
  mano, `import type` y que `down()` borra antes las filas que guardan la clave, como `parametros`: sin eso, rearmar el
  tipo sin el valor falla). `20261217_060621_datos_sitio_publicar` (SQL a mano) inserta la fila en cada perfil con
  `sitio.editar` que no la tiene y renumera las filas de esos perfiles en el orden alfabético (`COLLATE "C"`) con que las deja
  el hook de perfiles; aplicarla dos veces no repite nada. Los perfiles dueños no guardan permisos: la Titular lo tiene por
  su clave. Probadas aplicando, revirtiendo y volviendo a aplicar (`migracion-sitio-publicar.test.ts`) y sobre una base
  `axs_verif_*` con `payload migrate` y `payload migrate:down`.
- **Dos tests de otros cambios cambiaron por la migración nueva, no por una regla nueva.** `migracion-de-perfiles.test.ts`
  compara los perfiles iniciales al terminar su tramo, que termina antes de la migración de datos de esta tarea:
  descuenta `sitio.publicar` de lo esperado de la Editora (`PERFILES_INICIALES_ESPERADOS` ya la cuenta con 12 permisos,
  porque así queda después de todas las migraciones y de `adoptarPermisos`). `migracion-del-panel.test.ts` revierte
  `parametros` solo, y esa migración rearma el tipo sin los valores de después: ahora revierte antes las dos nuevas y las
  vuelve a aplicar, como haría una reversión de verdad.
- **La tabla de casillas de un perfil tiene la columna «Publicar»** (entre «Editar» y «Borrar»), solo en la fila del
  contenido del sitio. Sin su entrada en `COLUMNA_DE_LA_ACCION` la acción no aparecería: lo ata el test de la tabla.
- **Restaurar publicando lo hace Axs en los tests.** Quien edita su propio sitio no puede restaurar y publicar de una vez
  (D68: sin `clientas.editar` el acceso de campo descarta `clienta` y `molde` y la versión no pasa el obligatorio). El test
  de «con sitio.publicar se publica por los tres caminos» usa para el tercero una persona de Axs con `sitio.publicar` y
  `clientas.editar`.
- **Pendientes de la revisión de la tarea 7, arreglados en los tests que se tocaron:** las pruebas de «valen para todos»
  de `reglas-de-publicacion.test.ts` ahora comprueban la ruta y el mensaje del `ValidationError`, no solo su clase; y
  el test de «sin efecto calculable no hereda» usa `peticionDeSistema()` (una petición cuyo `user` es el actor de sistema)
  en lugar de pasar `user: ACTOR_DE_SISTEMA` junto con una petición compartida de otra persona. `versionesDe` y
  `restaurar` pasan a `tests/soporte/guardadoDeSitios.ts` porque los usan dos archivos.
- **Una sombra que queda y se informa:** el 403 de `exigirPermisoDePublicar` corre antes del acceso y su mensaje depende
  de lo que haría la operación sobre el sitio (`sitio.publicar` o `clientas.editar`), así que una persona de otro cliente
  con `sitio.editar` podría distinguir, por el mensaje, si un sitio ajeno está publicado cuando intenta bajarlo por id. No
  llega contenido de ningún tipo. Cerrarlo pide que el permiso se decida después del acceso, o un mensaje único.
- **Hallazgo ajeno a la tarea:** volver a aplicar todas las migraciones después de `payload migrate:down` (toda la tanda)
  falla en `enum_sitio_sabrina_pilares_pilares_variante already exists`: el `down()` de `20260624_000000_baseline` no
  suelta ese tipo. No lo toca esta tarea ni nada de este cambio.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload obligó, o lo que decidió Axs el
2026-12-17 para cerrar el hueco de despublicar sin pedirlo. A confirmar por Fabricio.


## D71: Lo que la tarea 9 resolvió en el endpoint del contenido de un sitio (2026-12-17)

- **DP15, DP16 y el contrato de la sección 12 del diseño se ejecutaron como estaban, salvo donde se dice.** `GET
  /api/sitios/<slug>/contenido` busca el cliente por `slug` (igual, entero: un pedazo o otras mayúsculas dan 404, con
  test) y su fila publicada (`_status: "published"`, sin `draft`, profundidad 1 para que lleguen las fotos y los videos), y
  responde 404 `{ error: "Sitio no encontrado" }` sin cliente o sin publicado. El límite de peticiones es el mismo `consultarRateLimit` de la
  ruta anterior y corre antes de buscar nada, así que las que no encuentran el sitio también cuentan. **El contador es uno solo por IP:** la ruta vieja y
  la nueva comparten sus 60 por minuto mientras convivan.
- **Cómo guarda Payload una fecha de solo día (lo que pedía el Step 1).** Una fecha mandada por la API como `2026-12-14`
  queda `2026-12-14T00:00:00.000Z`; el selector del panel (`DatePicker.js:65-67`, `setHours(12 - tzOffset)`) la deja a las
  `12:00:00.000Z` de ese día en cualquier zona. En los dos casos el día elegido es la fecha UTC del valor guardado, y es lo único
  que lee `banderaVigente`: el día termina a las 03:00 UTC del siguiente (Argentina es UTC-3 sin horario de verano). Una fecha que no se
  puede leer no muestra la bandera (falla cerrado; la regla de forma de cada guardado, D69, ya impide guardarla).
- **`urlDelSitio` es una dirección `https://` que el navegador pueda leer, o `null`, y se decide donde se arma, no en el
  contrato.** El sitio la pasa a `new URL(...)` (la base de los metadatos). `urlDelSitioDe` toma lo que da `direccionPublicaDelSitio` (que se muda
  sin cambios, DP15, y sigue dando `http://x` si el dominio ya lo trae) y lo pasa por la misma `UrlHttpsSchema` de los enlaces: un dominio con un espacio, o
  con `http://`, da `null` en lugar de una URL que rompería la página. **No se endureció `AjustesSchema`** (`urlDelSitio:
  z.string().nullable()` sigue como está): la tarea no toca `packages/cms-client/src`, y endurecerlo haría que el sitio tire
  toda la página en el borde (`ErrorCms`) ante un dominio mal escrito en el panel de Axs, en lugar de quedarse sin la URL. Si
  se prefiere que el contrato lo exija, es un cambio de una línea (`UrlHttpsSchema.nullable()`) con su test en `contrato.test.ts`.
- **Lo que sale es lo que el contrato acepta, no lo que se armó.** La ruta sirve `ContenidoDeSitioSchema.safeParse(...).data`: `z.object` descarta lo que
  no conoce, así que ningún campo privado (el cliente, las fechas, el estado, cómo se llama un archivo en disco) puede llegar al público aunque el armado se
  equivoque. Como un `parse` plano prueba poco (descarta en silencio lo que sobra), la prueba de que el armado no deja pasar nada vive en un test unitario del
  armado mismo (`armarContenido.test.ts`: el contenido armado es igual a su propia validación, con un documento que lleva campos privados de más en el
  documento, el cliente y cada archivo), y el test del endpoint comprueba que el cuerpo es igual a su validación y que ninguna clave interna aparece en él. Cada campo se copia por
  su nombre: no hay `...` sobre un documento de Payload.
- **Lo oculto se descarta antes de armar nada.** Solo `visible === true` entra (como en las reglas de publicación: lo que no se eligió no se
  muestra; un `visible` nulo o ausente no entra). Las reglas 6, 10 y la del pack juzgan solo lo visible (D68): un sitio puede publicarse con una sección oculta con la lista
  vacía, dos destacados o un botón en el pack, y esos datos no llegan al contrato. Un test lo publica de verdad y otro arma una portada oculta que el contrato rechazaría.
  Un tipo que el catálogo no conoce no tiene mapeador y se deja afuera (no hay forma de dibujarlo).
- **Si lo publicado no cumple el contrato, 500 genérico.** Un sitio publicado pasó las reglas de publicación y los obligatorios de Payload: que el contrato lo
  rechace es un dato dañado o un defecto, no algo que el público arregle. Responde `{ error: "No se pudo obtener el sitio" }` (el de la ruta vieja ante cualquier error) y
  el registro nombra la ruta del campo, nunca su contenido. La tarea 16 (vista previa) es la que deja afuera lo que no cumple y lo nombra en `avisos` (DP21).
- **El armado no inventa.** Un botón obligatorio sin acción queda con la acción nula y lo rechaza el contrato; una acción incompleta (un enlace sin dirección, una sección sin
  destino) es `null`; lo vacío que el contrato quiere nulo llega nulo (`mensaje` de WhatsApp, `nota` de un pilar, `descripcionAlCompartir`, el botón del pack
  sin completar) y lo vacío que quiere texto llega como texto vacío (título y copete de los reels, descripción de un reel), como la ruta vieja. La acción de un reel es un
  enlace o `null`. El `id` de cada sección es el de Payload, o su tipo si faltara (cada tipo va una sola vez, regla 2).
- **Los ayudantes de forma viven en `contrato/comunes.ts`, no en `armarContenido.ts` (el plan decía lo segundo).** `aMedioDto`, `aVideoDto`, `aAccion`, `aBotonObligatorio`,
  `aBotonOpcional`, `aListaDeTextos` y `ContextoDeArmado`: `armarContenido.ts` importa los bloques y cada bloque necesita estos ayudantes, así que en el mismo archivo harían un ciclo de
  importaciones. `armarContenido.ts` reexporta `ContextoDeArmado` y define `direccionPublicaDelSitio`. `ContextoDeArmado.vistaPrevia` existe como pide la interfaz
  y todavía nadie lo lee (lo usa la tarea 16).
- **`direccionPublicaDelSitio` se mudó sin cambios** y el menú y el resumen del panel la importan de `secciones/contrato/armarContenido`. Sus tres tests siguen en
  `sitio-del-panel.test.ts`; solo cambia de dónde importan.
- **`cargarContenidoDeSabrina` deja el contrato como lo guarda Payload:** cada foto y cada video como el id de su archivo (subido una sola vez por
  `asegurarMedio` y `asegurarVideo`; el video se llama como su reel), las listas de textos como filas `{ texto }`, y **sin ningún `null`** (D69 rechaza un grupo en `null`
  con un 400, y un campo suelto vacío se guarda igual si se omite). Corre como el actor de sistema, crea el sitio o reemplaza el del cliente, y le pone `dominio:
  "sabrinabaez.com.ar"` al cliente solo si no tiene uno. Volver a correrla no duplica nada y deja el contenido de referencia aunque alguien lo haya cambiado. Se probó
  también contra un servidor real (`next dev` en el puerto 3101 sobre una base `axs_verif_t9`, ya borrada): `/api/sitios/sabrina/contenido` responde la ruta nueva, `/api/sitios/sabrina`
  sigue en la vieja y `/api/sitios/1`, `/api/sitios/versions` y `/api/sitios/count` siguen en la API de Payload.
- **Los tests de las dos rutas públicas comparten sus ayudantes** (`tests/soporte/contrato.ts`: `imagenesDe`, `videosDe`, `sinDatosDelArchivo`, `sinIdDeSecciones`), movidos de
  `endpoint-sitio.test.ts` sin cambiar ninguna de sus comprobaciones. `documentoDeSabrinaPoblado()` (en `documentoDeSabrina.ts`) da el contenido de referencia como lo devuelve
  Payload, con archivos poblados y campos privados de más, y `crearClienta` acepta `dominio`.
- **Tres tests de contrato que faltaban**, en `contrato.test.ts`: `urlDelSitio: null` pasa y la URL no puede faltar, la variante `abierta` de las preguntas, y «también organizo» con
  un ícono libre de la lista (y uno de fuera que falla). Describen comportamiento que el contrato ya tenía: se validan rompiendo el esquema a mano.
- **Una sombra que queda:** el endpoint no mira `estaActiva` del cliente (la ruta vieja tampoco): el sitio publicado de un cliente dado de baja sigue sirviéndose. Queda para quien
  decida qué significa dar de baja a un cliente (el proyecto de cobros).

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload o el código obligó, o lo que pidieron las revisiones de las tareas 3 y 6 para esta tarea.
Delegadas, a revisar por Fabricio.

## D72: El permiso de publicar se decide después del acceso (2026-12-17)

Precisa D70, tras la revisión de la tarea 8.

- **`exigirPermisoDePublicar` va en `beforeChange`, no en `beforeOperation` (corrige la primera viñeta de D70 y el punto del rechazo de lo implícito).** Payload corre los `beforeOperation` antes de la regla de acceso (`updateByID.js`, `restoreVersion.js`, `create.js`), y el mensaje del hook (`sitio.publicar` o `clientas.editar`) depende de lo que la operación haría sobre el sitio. Antes del acceso, cualquier persona de otro cliente, y también una petición sin sesión, distinguía ese 403 del genérico de Payload y sabía si un sitio ajeno está publicado, si tiene un borrador más nuevo que lo publicado y de qué estado es una versión (un id de versión). Ahora el hook corre después de la regla de acceso, primero en `beforeChange` junto a `rechazarDespublicarSinPedirlo`, y quien no puede tocar el sitio recibe siempre el 403 genérico; un test compara estado y cuerpo, byte por byte, en los tres pares de estados y para esos dos tipos de quien llama. Decidido por el orquestador (el aislamiento del diseño manda sobre la ubicación del plan), a confirmar por Fabricio. La referencia al plan (DP9: el hook de `beforeOperation`) queda corregida.
- **La «sombra» de D70 queda reducida a la lectura previa de `anotarEfecto`:** sigue leyendo la fila y las versiones antes del acceso (viene de la tarea 7), lo que deja solo una diferencia de tiempo de respuesta, sin ningún mensaje que dependa del estado. Ya no es cierto que alguien de otro cliente con `sitio.editar` pueda distinguir si un sitio ajeno está publicado.
- **Lo que se mantiene:** `rechazarDespublicarSinPedirlo` corre después del acceso (D70). El mensaje `Hace falta el permiso "sitio.publicar"` sigue siendo el de la API local con `overrideAccess: true`, que ya tenía pasado el acceso o lo salteó a propósito.
- **Queda de Payload, sin arreglo en este cambio:** restaurar un id de versión que no existe responde 404 antes del acceso, así que cualquiera puede saber si un id de versión existe (no su estado ni su contenido).

## D73: Lo que la tarea 10 resolvió al copiar el global a `sitios` (2026-12-17)

- **DP4, DP5, DP13, DP23, DP25, D34, D36 y D48 se ejecutaron como estaban.** La copia es un script (`pnpm --filter @axs/cms
  sitios:copiar`, `payload run src/scripts/copiar.ts`) y la función `copiarSitioDeSabrina` hace, en el orden del plan: el
  cliente `sabrina`, el sitio que ya tuviera (`yaExistia`, sin escribir), el global con `depth: 0`, el acento contra las
  paletas del molde y la creación publicada como actor de sistema. Pasan a `pie.enlaces` las redes (`etiqueta` a `texto`),
  a `lugar` la variante de cada pilar, a una acción `enlace` el enlace de cada reel (sin enlace, sin acción), y la sección
  de reels queda oculta si no hay ninguno. Los textos que escribía el sitio (DP13) viven en
  `TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO`; un test los ata al contenido de referencia, que los copió del sitio, y otro comprueba que
  llegan al endpoint nuevo.
- **Un texto del global más largo que su máximo detiene la copia: no se acorta, no se afloja ningún hook y se informa
  qué campo y cuánto mide (lo que dejaron pendiente D67 y D69).** El actor de sistema no tiene excepciones en las reglas de
  datos, así que el `ValidationError` del guardado se vuelve la lista de motivos, una línea por campo, con la ruta, la
  etiqueta de la sección y, cuando el mensaje habla de caracteres, el largo real del texto: `secciones.10.items.0.pregunta
  («Preguntas frecuentes»): Este texto admite hasta 90 caracteres. El texto del global tiene 91 caracteres.` Se eligió
  detener y no acortar porque cortar un texto de una persona es perder contenido sin que lo sepa, que es el riesgo 2 del
  diseño; quien corre la copia acorta el texto en el panel (el global sigue siendo la fuente hasta la tarea 19) y vuelve a
  correrla, o decide subir el máximo con una tarea aparte (D69 dice cómo se sube sin romper nada). Todos los incumplimientos
  viajan juntos, así que se corrige todo de una vez. Un test con un texto de 91 caracteres, otro con dos incumplimientos a la
  vez (un ícono fuera de la lista y un texto largo) y uno con un enlace que no es `https://` fijan el formato.
- **Lo vacío se omite, no se manda como `null` ni `""`.** Un grupo en `null` da un 400 (D69) y un obligatorio sin valor
  lo rechaza Payload con la ruta del campo, que es lo que tiene que leer quien corre la copia. Un global casi vacío no rompe
  la función pura: da un documento al que le falta todo y el guardado dice qué. Los textos vacíos opcionales (`nota`,
  `descripcion` de un reel, `titulo` y `copete` de los reels) no viajan y el endpoint nuevo los entrega como texto vacío o
  `null`, igual que hoy. Las fechas no se mandan (la bandera queda sin crear) y los archivos van como el id entero que ya
  guarda el global (D69); si Payload trae un archivo poblado se toma su `id`.
- **El cliente `sabrina` es lo primero que se busca y, si no está, la copia se detiene** (`No hay un cliente con el slug
  «sabrina»...`): el plan no decía qué hacer sin cliente y crear uno no es cosa de este comando. No escribe nada.
- **El resultado `yaExistia` mira cualquier sitio del cliente, publicado o borrador.** Un cliente solo puede tener uno
  (`unique`), así que sería un error de la base crear otro; volver a correr nunca reescribe lo que ya se editó en el panel.
- **`_status: "published"` se pone al crear, no en `datosDelSitioDesdeElGlobal`:** la función pura da el contenido y quien
  la usa decide cómo guardarlo (la tarea 11 la usa para la carga inicial).
- **La prueba más fuerte es una inversa escrita aparte** (`aLaFormaVieja`, en `mudanza-de-contenido.test.ts`): arma, desde lo que
  sirve `/api/sitios/<slug>/contenido`, lo que sirve la ruta vieja hoy, y compara con lo que la ruta vieja respondió antes de
  copiar, campo por campo, con las fotos incluidas (la copia reusa los mismos archivos, así que la dirección, el ancho y el
  alto coinciden). Lo único que no vuelve es lo descartado (D36): el acento y el acento suave, que los reemplaza la paleta, y
  Instagram y TikTok de la configuración, que el sitio no muestra. El test unitario `cada campo del global tiene su lugar...`
  lo ata campo por campo: cambia cada hoja del global, una por una, y exige que el documento cambie, salvo esas cuatro, que
  exige que no cambien.
- **Cómo se probó la copia contra datos reales.** `axs_cms` es una base vieja: no tiene `videos`, `perfiles` ni `sitios`, y
  Payload con `push` le pregunta primero por los cambios de las tareas anteriores («enum_usuarios_tipo created or renamed»). Por
  eso la copia no se probó sobre ella con `push` sino sobre una base `axs_verif_*` sacada con `pg_dump` (lectura) de `axs_cms`,
  llevada a las migraciones de hoy con `payload migrate` y con los datos reales del global, el cliente y las fotos copiados
  encima, sin tocar `axs_cms`. En ella: copió (exit 0), volvió a correr y no hizo nada, y un servidor de Next sobre esa base respondió
  `/api/sitios/sabrina` y `/api/sitios/sabrina/contenido` iguales campo por campo (con la inversa de arriba). Dos hallazgos
  que sirven a quien corre los pasos de Fabricio: el global de `axs_cms` **no tiene reels** (la copia deja la sección oculta y el endpoint
  no la dibuja, como hoy) y el cliente **no tiene dominio** (el `urlDelSitio` del contenido nuevo sale `null` hasta el paso 4, que
  lo carga). Con un acento cambiado o un texto de 100 caracteres, el comando salió con 1 y "No se copió nada.", y las tablas
  de `sitios` quedaron vacías. Sin `NODE_ENV=production` sobre una base de migraciones, el comando se niega antes de arrancar
  Payload (la misma guarda de `permisos:adoptar`).
- **`payload run` resuelve `@axs/secciones/paletas` igual que `@axs/cms-client/fixtures`:** la copia corrió con el CMS como
  corre en producción, sin pasos extra. `payload run` no le pasa argumentos a este comando (no tiene ninguno), así que no
  hace falta el `--` de `permisos:adoptar`.
- **El lockfile se editó a mano en tres líneas** (el enlace `@axs/secciones` de `apps/cms`): `pnpm install` sin congelar
  reescribía además líneas de `eslint-import-resolver-typescript` que no son de este cambio. Con las tres líneas, `pnpm install
  --frozen-lockfile` pasa y `pnpm audit` no suma avisos (los 3 moderados de siempre, ya aceptados).
- **Dos ayudantes de los tests sacan del paso la validación de Payload sobre el global** (`payload.db.updateGlobal`): para armar
  un global que Payload no dejaría guardar (una portada sin escenas, un enlace que no es `https://`) y probar que la copia lo
  detiene. Los demás cambios del global van con `payload.updateGlobal` como el actor de sistema, que es lo que pide el filtro de
  las fotos (ver `seed/sabrina.ts`). Cada test repone el global y quita el sitio al terminar, y el último comprueba que el
  global quedó como se cargó.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que dejaron pendiente las revisiones de las tareas 6 y 7, o lo
que la base real mostró. Delegadas, a revisar por Fabricio.

## D74: Lo que corrigió la revisión de la tarea 9 (2026-12-17)

Precisa D71.

1. En la viñeta «`urlDelSitio` es una dirección `https://` ... y se decide donde se arma, no en el contrato», reemplazar desde «**No se endureció `AjustesSchema`**» hasta el final de la viñeta por: «**Además se endureció el contrato** (ronda de arreglos 1): `AjustesSchema.urlDelSitio` es `UrlHttpsSchema.nullable()`. El razonamiento anterior ("haría caer toda la página ante un dominio mal escrito") estaba mal: `urlDelSitioDe` ya convierte un dominio inválido en `null`, así que el esquema más estricto no rechaza nada de lo que emite el endpoint y protege el `new URL(...)` del sitio frente a cualquier otro productor futuro. El protocolo escrito en mayúsculas (`HTTPS://marca.com`) se acepta igual: `urlDelSitioDe` lo pasa a minúsculas antes de juzgar.»
2. Sumar viñeta: «**Un archivo que no es del cliente del sitio no se sirve.** El guardado ya lo exige (D65), pero el dueño de un archivo puede cambiar después de publicar (`archivosDeClienta.ts:33-34`, y las colecciones de archivos solo protegen el borrado). `ContextoDeArmado.clientaId` lleva el cliente del sitio y `aMedioDto`, `aMedioOpcional` y `aVideoDto` comparan con él el `clienta` del archivo poblado (con `depth: 1` y `overrideAccess: true` el campo viene). Un archivo ajeno, o sin dueño, cuenta como ausente, igual que uno que no vino poblado: foto y video obligatorios salen con `url` vacía (la sección y el contenido siguen válidos), la foto al compartir sale `null`. No se prohíbe cambiar el dueño de un archivo en uso: queda como pregunta abierta para quien decida esa regla de la biblioteca. La tarea 16b necesita la misma comprobación y la tiene ya en el armado.»
3. Sumar viñeta: «**Un slug con caracteres de control (`%00`), vacío o de más de 200 caracteres responde 404 antes de consultar** (un NUL hace fallar a Postgres con un 500). No se le exige más forma: el slug es un texto libre.»
4. En «Una sombra que queda», sin cambios (`estaActiva`).

## D75: Lo que la tarea 11 resolvió al sacar el endpoint viejo de `sitios` (2026-12-17)

- **DP19, DP20 y DP24 se ejecutaron como estaban.** `GET /api/sitios/sabrina` busca el sitio publicado del cliente
  `sabrina` y responde 404 `{ error: "Sitio no encontrado" }` si no hay (antes, 422 con el global vacío). El global
  `sitio-sabrina` queda con `admin.hidden: true` y `update: () => false`: la lectura sigue por `reglaDeGlobal`, y la carga inicial
  lo escribe con `overrideAccess`, que no mira esa regla. El límite de peticiones no cambia (la ruta nueva y la vieja siguen
  compartiendo el contador por IP).
- **Una sola lectura de lo publicado.** `leerContenidoPublicado(payload, slug)` (`secciones/contrato/contenidoPublicado.ts`) es lo
  que antes hacía la ruta de `/contenido` por dentro: el cliente por `slug`, su fila publicada con profundidad 1, el armado y el
  contrato. La usan las dos rutas, así no pueden servir sitios distintos; la ruta de `/contenido` cambió solo en que llama a
  esa función (sus tests no cambiaron). Da `encontrado`, `noEncontrado` o `invalido` (con las rutas de los campos, nunca el contenido).
- **El adaptador es puro y total** (`armarContratoViejo`, `secciones/contrato/adaptadorViejo.ts`): copia cada campo por su nombre,
  saca el acento y el acento suave de la paleta y hace los mapeos de DP4 y DP25 al revés (lugar a `variante`, nota nula sin nota,
  acción a `enlace` con texto vacío si no hay, enlaces del pie a redes con el texto como etiqueta). Una paleta sin valores
  (`sabrinaAlternativa`, hasta la tarea 17) lanza en lugar de inventar un color; la ruta responde 500 genérico.
- **Una sección oculta sale vacía en el contrato viejo.** El plan no dice qué hace el adaptador con una sección que no está (el
  contenido nuevo trae solo las visibles) salvo para los reels (foco 3, sale vacía). Se hizo igual para todas: textos y listas
  vacíos y una foto sin dirección, y el contrato viejo sigue cumpliendo su esquema (un test por tipo). **Riesgo, a decidir por
  Fabricio:** hasta la tarea 13, el sitio de hoy dibuja todas las secciones, así que ocultar una que no sea la de reels en el panel
  deja un bloque vacío en la página pública. La alternativa (responder 422 como cuando faltaba la portada) tira toda la página.
  Elegí el bloque vacío porque falla menos; el plan de la tarea 13 lo resuelve de raíz. La portada es obligatoria en el molde, por
  eso la ruta no necesita el 422 de "portada sin escenas" que tenía.
- **Lo que el endpoint viejo deja de servir:** `config.instagram` y `config.tiktok` (`DESCARTADOS_DEL_CONTRATO_VIEJO`, D36). El
  sitio no los dibuja; un test exige que sean exactamente las únicas rutas que se pierden y que el adaptador no invente ninguna.
- **`armarContratoDesdeElGlobal` (`globals/contratoDelGlobal.ts`) es el cuerpo de la ruta de antes, movido sin cambiar lo que
  arma.** Ninguna ruta lo usa: queda como la referencia de `mudanza-de-contenido.test.ts` y se va con el global (tarea 19).
- **La comparación es más fuerte que la del plan:** además de `sinDatosDelArchivo`, se compara el cuerpo entero (direcciones, anchos
  y altos incluidos), porque la copia reusa los mismos archivos. Los cuatro casos del foco 3 se prueban por los dos caminos y cada uno
  copia el global cambiado.
- **`cms:seed` ya no reinicia el contenido del sitio** (a resolver en la tarea 19). La carga inicial termina con
  `copiarSitioDeSabrina`: en una base sin sitio lo crea; en una donde Sabrina ya tiene el suyo, responde `yaExistia` y no lo pisa, así
  que volver al contenido de referencia pide borrar antes ese sitio. Si la copia se detiene, la carga lanza con los motivos. Un
  test fija el `yaExistia`. La rama `detenido` de la carga no tiene test: la carga escribe el global desde el fixture y ninguna entrada
  natural la provoca sin sustituir la función.
- **Tests existentes que cambiaron, y su reemplazo.** `endpoint-sitio.test.ts`: lo que el plan indica (404, referencia sin los
  descartados, los dos casos de reels sobre `sitios`, el 500 espía `payload.find`), más dos tests nuevos: un reel sin enlace llega como
  texto vacío (venía de `aislamiento`) y un borrador más nuevo no se sirve. `permisos-por-clave.test.ts`: `sitio.ver` y `sitio.editar` pasan
  a `sitios` y desaparecen `usaSitio` y la carga inicial de ese archivo. `archivos-por-clienta.test.ts`: la edición pasa a
  `PATCH /api/sitios/<id>?draft=true` (de la clienta sí, de otra 403, de las dos sí, de todas sí) y sale la fila del menú que miraba el
  `hidden` del global. `aislamiento.test.ts`: las dos ediciones válidas pasan a esperar `Forbidden`, las cuatro de fotos de otra
  clienta y el bloque de reels (varios tests) pasan a uno que prueba que nada se edita por el global, y lo que cada uno
  protegía queda en un comentario con su reemplazo: foto o video de otro cliente (`reglas-de-cada-guardado.test.ts`, el filtro al publicar
  en «una barrera, un test»), enlace que no es `https://` (`reglas-de-cada-guardado.test.ts` y `bloques.test.ts`), máximo de reels y
  obligatorios del reel (`bloques.test.ts`; el segundo es un test nuevo, porque el reel sin video, portada o título no tenía otro),
  un reel sin enlace (`endpoint-sitio.test.ts`). `mudanza-de-contenido.test.ts`: la migración que suma `sitios` vacía las tablas, así
  que el paso 1 vuelve a copiar el global antes de comparar el endpoint. `carga-inicial.test.ts` cuenta los sitios.
- **Capturas (paso 6).** Referencia y tarea difieren (979748 píxeles a 1440 y 214924 a 390, casi todos de un nivel de un canal: el
  tramado de los degradados, más una fila de 1 px en el borde del pie), pero **no es de esta tarea:** con el código de antes (la ruta
  leyendo el global, el mismo contenido y la misma sesión de navegador) la diferencia con la referencia es idéntica, y la captura del
  endpoint nuevo contra la del viejo da cero píxeles a 1440 y a 390. Con los dos caminos servidos, el cuerpo de la ruta vieja y el de la
  nueva son iguales salvo `instagram` y `tiktok`, hasta en el orden de las claves. La referencia guardada se tomó en otra sesión de
  navegador; las próximas tareas que comparen contra ella van a ver el mismo ruido y conviene retomar la referencia en esta sesión
  (o enmascarar con su porqué). Las capturas quedan en `.superpowers/sdd/capturas/tarea-11/` (nuevo) y `tarea-11-ab/` (viejo).
- **Queda para la 11b:** el menú, el resumen y la biblioteca del panel siguen apuntando al global (oculto y de solo lectura); las dos
  tareas se fusionan juntas.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que el código obligó, o lo que las pruebas mostraron.
Delegadas, a revisar por Fabricio.

## D76: Lo que corrigió la revisión de la copia (2026-12-17)

Precisa D73.

- **La copia solo corre sobre la base de la línea de comando.** `payload run` carga el `.env` antes de importar el script, y lo ya definido en el entorno gana sobre el `.env`, así que un `if (!DATABASE_URI)` dentro del script nunca se cumple con un `.env` presente y un comando escrito sin la base correría sobre la local y saldría con 0. `copiar.ts` compara con el `initialEnv` de `@next/env` (el entorno antes de cargar el `.env`, que `payload` ya carga; no se suma ninguna dependencia) y se niega con exit 1 si la base no vino en la línea, si no pudo leer ese entorno o si la del proceso no es la de la línea (`baseDeLaLinea.ts`, con test). Bajo `payload run` no existe `import.meta.resolve`: se resuelve con `createRequire`. `permisos:adoptar` y `permisos:quitar-modelo-anterior` tienen la misma caída al `.env`; queda para quien decida endurecerlos.
- **Los pasos de la base local empiezan por los proyectos anteriores.** `axs_cms` es anterior a perfiles, videos y sitios; con `push` pregunta («created or renamed», «Accept warnings») y una respuesta equivocada puede borrar datos. La cabecera de `copiar.ts` y la sección 14 del diseño ponen como paso 0 los pasos 0 a 5 de `quitar.ts` y los de «Para pasar tu entorno local» del panel por espacios, agregan el respaldo y el aviso de Ctrl+C también para el `pnpm dev`, y dicen que un 0 no prueba «Copiado» (Ctrl+C en «Accept warnings» sale con 0).
- **El Dockerfile del CMS trae `packages/secciones`** (omisión del plan, que no lo listaba): sin él `next build` falla porque `src/scripts` importa `@axs/secciones/paletas`. Probado con `docker build` (imagen borrada) y con la contraprueba del Dockerfile anterior.
- **La base también puede venir exportada en la shell:** para el proceso es lo mismo que escribirla en la línea. Una export vieja se usa igual; se ve en la línea «Base: ...» que el comando imprime antes de arrancar.

## D77: Lo que la tarea 11b resolvió al mudar el menú, el resumen y la biblioteca a `sitios` (2026-12-17)

- **El plan se ejecutó como estaba.** El ítem «Mi sitio» o «Sitio», la tarjeta del sitio del resumen y la línea «en uso en ...» de Fotos y
  videos buscan el sitio del cliente en la colección `sitios` y no en el global (D75 lo dejó oculto y de solo lectura). «Ver el sitio» no
  cambia. El ítem y la tarjeta llevan a `/admin/collections/sitios/<id>`; el editor es el formulario que arma Payload (sin pestañas ni
  vista al costado, que llegan en las tareas 16b y 17c).
- **El sitio se busca por el cliente, no por el slug.** `sitioDeLaClienta(req, idClienta)` lee con `overrideAccess: false` y el `req`, así que
  `sitio.ver` y el aislamiento los decide el acceso de la colección. Sin sitio, sin permiso (`Forbidden`) o de otro cliente da `null`; otro
  error se propaga. Lee el **último borrador** (`draft: true`): es lo que la clienta encuentra al abrir el editor y su `updatedAt` es la
  última vez que alguien guardó, publicado o no (la fila publicada no cambia al guardar un borrador). El id es el mismo del documento.
  `datosDelMenu` y `resumenDeLaClienta` pasan el id del cliente del espacio (`opcion.espacio.clienta`); `archivosDelEspacio` ya no
  necesita buscar el `slug`.
- **`SitioDelPanel` trae también el contenido** (`{ id, actualizado, contenido }`; el plan lo declaraba con dos campos). La tarjeta del
  resumen necesita la primera foto y leer el documento otra vez habría sido una segunda consulta por pedido. El menú solo usa el `id`.
- **`primeraFotoDelSitio` mira solo secciones con `visible: true`, en el orden de `secciones`, y cae a `seo.imagen`.** Es la misma regla
  que el contrato (solo `visible: true` se muestra, D71). Sigue siendo una búsqueda por el nombre `imagen` y no por la configuración (como
  antes): es la foto de la tarjeta, no una guardia, y todo campo de foto de las secciones y del SEO se llama así. Si algún día una sección
  guarda su foto con otro nombre, la tarjeta no la ve; no deja pasar nada que se pueda perder.
- **La línea de uso sale de la configuración, igual que la guardia (DP17, D65).** `usosEnElSitio(req, idClienta)` lee lo publicado y el
  último borrador (dos lecturas) y, por archivo, usa `rutasQueUsan` (nueva en `secciones/archivosEnUso.ts`; `sitioUsaArchivo` ahora es
  `rutasQueUsan(...).length > 0`, sin cambiar lo que dice). El primer argumento de `UsosEnElSitio` pasa a ser la biblioteca (`"medios"` o
  `"videos"`) y desaparece `CAMPO_DEL_SITIO` (`imagen` y `video`). Un archivo que usa solo una versión vieja no cuenta, como en la guardia.
  Un archivo que usa una sección **oculta** sí cuenta y se nombra: borrarlo rompería la sección al mostrarla.
- **Cómo se nombra cada uso (`etiquetaDelUso`).** Una sección dice `ETIQUETAS_DE_TIPO` de su tipo («Portada», «Reels»); un grupo de ajustes,
  el texto de `TEXTOS_DEL_PANEL.axs.biblioteca.usoEnAjustes` (`seo` dice «Buscadores», no «Buscadores y redes»: es el nombre corto que pide
  el plan y el de la pestaña de la tarea 17c); lo que ninguno conoce cae a la clave con mayúscula inicial, como `etiquetaDeSeccion`. El
  orden de la línea: primero las secciones, en el orden del catálogo (el de los campos de `rutasDeArchivo`), después los ajustes, sin
  repetir. No sigue el orden de la página (que la clienta puede cambiar): depende solo del tipo, así que la línea no cambia al arrastrar una
  sección.
- **Una barrera, un test:** la lectura con acceso (`overrideAccess: true` rompe cuatro tests de quien no ve el sitio o es de otro cliente),
  lo publicado y el borrador (mirar solo uno rompe un test cada uno), la sección oculta, el respaldo de `seo.imagen`, el orden de la línea y
  la ruta al editor. Se rompió cada una a mano y se vio fallar.
- **Qué quedó de `globalDelSitio` y `etiquetaDeSeccion`:** sin uso en el panel, con sus tests, hasta la tarea 19 (que quita el global).
  `seccionesQueUsan` y `CAMPO_DEL_GLOBAL` de `archivosDeClienta.ts` siguen en la guardia de borrado, que todavía mira el global.
- **La suite completa no quedó en verde en mi corrida, por trabajo ajeno.** Mientras escribía esta tarea, otra persona arreglaba la tarea 11
  en el mismo árbol (cambios sin commitear en `secciones/reglas/hooks.ts`, `publicacion.ts` y `seed/sabrina.ts`, y tests nuevos sin
  seguir). En la última corrida fallaban 5 tests de `endpoint-sitio`, `mudanza-de-contenido`, `reglas-del-sitio-viejo` y
  `reglasDePublicacion` (todos de los reels ocultos y sin reels). Sin esos archivos, el resto de `apps/cms` pasa (1958 tests, más
  `quitar-modelo-anterior.test.ts`, que en esa corrida se pasó de tiempo por la carga y pasa solo: 12 tests). No toqué esos archivos.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que el código obligó o lo que mostraron las pruebas. Delegadas, a
revisar por Fabricio.

## D78: Regla transitoria: el sitio de Sabrina solo se publica con todas sus secciones, visibles y en orden (2026-12-17)


Decidido por Axs el 2026-12-17, a confirmar por Fabricio. Corrige el punto "Una sección oculta sale vacía en el contrato viejo" de D75 (revisión de la tarea 11, opción B).
- Mientras `/api/sitios/sabrina` sirve el contrato de hoy, la página de Sabrina dibuja siempre las mismas doce secciones en el mismo orden y no sabe de secciones ocultas. Con el panel de la 11b, ocultar una sección y publicar habría dejado un bloque vacío en la página pública (con `<img src="">` en Sobre mí y Pack) y reordenar no habría tenido efecto: una regresión de la fase 1. Mismo patrón que DP7 (el botón del pack).
- Regla: para publicar el sitio del cliente `sabrina`, todas las secciones del molde están presentes, visibles y en el orden del molde. Única excepción: los reels ocultos y sin reels (lo que produce la copia, DP23, y lo que la página dibuja como nada). Los borradores pueden tener cualquier arreglo. Vale para todos, también el actor de sistema y `overrideAccess`. Código: `incumplimientosDelSitioViejo` en `secciones/reglas/publicacion.ts` y su llamada en `reglasDePublicacion` (`secciones/reglas/hooks.ts`); tests en `reglas-del-sitio-viejo.test.ts` y en `reglasDePublicacion.test.ts`. **La tarea 13 la quita** (con el archivo de tests y la constante `SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO`).
- Se aplica al cliente `sabrina` y no a todo sitio de molde `sabrina`: la ruta vieja solo sirve a ese cliente (DP24), y los sitios de prueba de otros clientes usan ese molde con menos secciones.
- Mensajes (con la sección entre comillas angulares): `«<sección>» no se puede ocultar todavía: ocultar, quitar o reordenar secciones llega con el sitio nuevo.`, `... no se puede quitar todavía: ...`, `... no puede cambiar de lugar todavía: ...`. Rutas: `secciones.<i>.visible`, `secciones` y `secciones.<i>`.
- Efecto en D75: el adaptador sigue devolviendo una sección ausente como vacía (es total), pero con esta regla ya no es alcanzable para el sitio publicado de Sabrina salvo los reels. Queda a mencionar a Fabricio: la bandera, el SEO, las etiquetas del formulario y la paleta y el estilo de animación se pueden editar y publicar en la fase 1 sin efecto público hasta la tarea 13.
- Además (menores de la revisión): el error de `cms:seed` cuando la copia se detiene dice que el global ya quedó cargado y tiene test (`carga-inicial-detenida.test.ts`); la rama `invalido` de la ruta vieja tiene test.

## D79: Cierre de la fase 1: lo que mostró la tarea 12 (2026-12-17)

Código de la fase 1: **`c0bafbd`**, el último commit de código (la tarea 21 lo usa como "código del paso 1"; D81 y D82 explican por qué
cambió de `5379e7a`, el commit de endurecimientos que se describe abajo, y hoy es c0bafbd). Después de él solo hay documentos.

- **Endurecimientos que dejaron pendientes las revisiones, en un commit (`5379e7a`), cada uno con su test visto
  fallar antes.** (1) `bloquesDelCampo` lanza si un `blockReferences` nombra un bloque que no existe: antes lo saltaba y la
  guardia de borrado de archivos fallaba abierta. (2) Un test recorre `Sitios` y `BLOQUES` y falla si algún campo que no
  sea `upload` tiene un `relationTo` a `medios` o `videos`; se probó agregando uno. (3) Regla 8: una acción de tipo
  `enlace` sin dirección (vacía, nula o ausente) se rechaza con `El enlace tiene que empezar con https://`, en la
  ruta `<acción>.url`; un enlace vacío fuera de una acción (el del pie) sigue pasando como antes. Efecto de borde: una
  acción que la persona dejó a mitad (eligió «Enlace» y todavía no escribió la dirección) ya no se guarda ni como
  borrador. Lo pidió el orquestador; a confirmar por Fabricio si prefiere dejarlo pasar en borradores. (4) La
  cabecera de `copiar.ts` dice que la base tiene que estar en el entorno del comando (en la línea o exportada),
  nunca solo en el `.env`. (5) La regla transitoria de D78 importa `SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO` de
  `secciones/contrato/adaptadorViejo.ts`, el mismo que usa `app/api/sitios/sabrina/route.ts` (la constante local de la
  ruta se quitó): no hay tres copias. Un test restaura una versión publicada que la regla no habría dejado pasar y ve el
  400. (6) El menú pregunta `sitio.ver` antes de leer el sitio y lo lee con `select: { id: true }` (el tipo de
  `select` de Payload no nombra el `id`: va con un cast comentado); `usosEnElSitio` ordena las rutas una vez por
  biblioteca (con `rutasQueUsanDe`, nueva) en lugar de una por archivo; el comentario de `rutasQueUsan` dice que
  devuelve el orden de los campos y que "las secciones primero" lo aplica `usosEnElSitio`. (7) Se tacharon las
  casillas de las tareas 0, 1 y 2.
- **Paso 1, la copia del desarrollador sobre una base `axs_verif_secciones_push` sacada con `pg_dump` (solo lectura) de
  `axs_cms`.** `axs_cms` tiene el modelo anterior (`rol` en `usuarios`, sin `perfiles`, sin `sitios`, una persona). Con el
  código de esta rama, `permisos:quitar-modelo-anterior` (sin y con `-- --confirmar`) y `permisos:adoptar -- --dueno <correo>`
  anduvieron como dice la cabecera de `quitar.ts`; **`push` creó las tablas de `sitios`, `perfiles`, `videos` y
  `parametros` sin hacer ninguna pregunta** (ni en `adoptar` ni al levantar el CMS en desarrollo). `sitios:copiar` dijo
  «Copiado: el sitio de Sabrina quedó publicado (sitio 1)». Antes de copiar, `/api/sitios/sabrina` y `/contenido`
  respondían 404 (el orden de despliegue del README). El dominio de Sabrina estaba vacío: se cargó. Después, `/contenido` dio 200 con 11
  secciones (sin reels: el global de `axs_cms` no los tiene), paleta `sabrinaRosa`, y `/api/sitios/sabrina` dio 200. Perfiles con
  `sitio.editar` sin `sitio.publicar`: ninguno en esta copia, porque `adoptar` los crea nuevos y ya con `sitio.publicar` (`push` no
  corre la migración de datos: un perfil viejo con `sitio.editar` hay que completarlo a mano).
- **Paso 2, capturas contra esa copia.** Distintas de la referencia (11350 contra 9806 de alto a 1440, 11154 contra 8920 a 390), y es el
  contenido: el global de `axs_cms` no tiene reels ni videos (0 videos, 5 fotos) y esos archivos no existen en la carpeta
  de medios de la verificación, así que las imágenes dan 500 en esa copia. No es un defecto del código. La comparación que sí vale es la de
  más abajo, con el mismo contenido.
- **La referencia de capturas, retomada.** Con una base `axs_verif_capturas` sembrada con el código actual, el CMS en 3101
  (producción), y la misma sesión de navegador para todo: el sitio del punto de partida (`4fc7b4e`, en un `git worktree`
  fuera del repo, con su propio `pnpm install` y su propio build) capturado dos veces (`ref-a`, `ref-b`), el sitio de la
  rama una vez (`ref-actual`) y una cuarta captura de control (`ref-actual-2`). Resultado a 1440 y 390, movimiento reducido:
  **dos capturas del mismo código no coinciden entre sí**: `ref-a` contra `ref-b` da 979748 píxeles a 1440 (978238 de delta 1, 1510
  mayores, con un máximo de 109 en la fila 10214) y 215036 a 390 (máximo 5); `ref-actual` contra `ref-actual-2` (el mismo
  build) da 58416 píxeles a 1440 en las dos fotos de arriba (hasta delta 26). Y cada captura de la rama coincide con una del punto de
  partida **píxel a píxel**: `ref-actual-2` es igual a `ref-b` a 1440 (0 distintos) y `ref-actual` y `ref-actual-2` son iguales a `ref-a` a 390 (0
  distintos). Entre el punto de partida y la rama no hay una diferencia que no se vea también entre dos capturas del mismo código. La referencia
  vieja (`referencia/`, código `2c5c01a`) es igual a `ref-a` a 1440 (0 distintos), con la fila 10214.
  **Decisión: no se reemplaza `referencia/`.** La condición era que las dos capturas del punto de partida coincidieran entre sí, y no
  coinciden. La **fila de 1 px en el borde del pie (y=10214 a 1440)** aparece en una de las cuatro capturas (`ref-a`, y por eso en la
  referencia vieja, que es igual a ella) y en ninguna de las otras tres con el mismo contenido: es ruido del renderizado de la captura de página
  entera, no del código ni del contenido. Lo mismo vale para los 979748 píxeles que vieron las tareas 2 y 11 contra la referencia. Para
  las próximas tareas: **comparar contra la referencia y, si hay diferencia, capturar otra vez el código de antes y el de ahora en la misma sesión;
  una diferencia que aparece también entre dos capturas del mismo código es ruido** (`mascaras.json` sigue en `[]`). Los cuadros con movimiento
  difieren entre dos capturas del punto de partida (hasta 13700 píxeles a 1440: es la animación) tanto como entre el punto de partida y la rama; a 390 son
  iguales salvo 6, 10 y 4 píxeles en el cuadro 100 %. Las capturas quedan en `.superpowers/sdd/capturas/ref-a`, `ref-b`, `ref-actual`,
  `ref-actual-2` y `t12-copia`. **Hallazgo ajeno:** el sitio da el error de React #418 (hidratación) en la consola, igual en el punto de partida y en la
  rama; y la captura de página entera a 1440 sale de 1600 px de ancho, también en la referencia vieja. No son de este cambio.
- **Paso 3, reglas rotas sobre una copia del código** (un `git worktree` fuera del repo, una regla por vez, restaurada: 56 roturas de las
  tareas 0 y 4 a 11b; D81 corrige el número y suma las de las tareas 9 a 11 que faltaban). La suite la notó en **todas** salvo lo siguiente, que se explica: `unique` de `clienta` en la configuración no falla ningún test
  porque el índice lo crea la migración (rota en la migración: falla `un cliente tiene un solo sitio`); y dos roturas que la primera vez corrieron con un grupo de tests
  que no era el de la regla (la de «sin efecto anotado falla cerrado» y una del endpoint que no rompía nada) se repitieron con el grupo correcto y con una rotura que
  sí cambia algo: las dos fallan. Tabla (cantidad de tests que fallaron): tarea 0: sacar `create`, `update` o `resetPassword` del hook de
  la contraseña corta 2, 3 y 2, y dejar de rechazar la corta 7. Tarea 4: `read` sin `campoClienta` 5, `readVersions` sin `campoClienta` 2, `create` abierto 1,
  `delete` abierto 2, `update` sin `campoClienta` 4, `update` con `sitio.ver` 2, acceso de campo de `clienta` y de `molde` abiertos 2, 1 y 1,
  `admin.hidden` 1, `baseFilter` 1, `disableBulkEdit` 1, `disableBulkDelete` 1, `filterOptions` de `secciones` 1, `lockDocuments` 15, `unique` (en la
  migración) 1. Tarea 5: la guardia sin ver ningún uso 9, y `apunta()` que nunca coincide 9. Tarea 6: regla 1 (molde 13, paleta 5, estilo 3), 7 (10), 8 (5) y la
  de la acción de enlace sin dirección (2), 9 (5), sacar cada hook de `Sitios` (`reglasDeCadaGuardado` 14, archivos de otra clienta 9, forma 7, molde y cliente 3).
  Tarea 7: reglas 2, 3, 4, 5, 6 y 10 (5, 10, 4, 3, 7 y 12), acciones hacia secciones 7, botón del pack 3, sacar `reglasDePublicacion` 22, el rechazo del lote
  1, sin efecto anotado 1. Tarea 8: publicar sin `sitio.publicar` 7, despublicar sin `clientas.editar` 3, sacar el hook de publicar 12 y el de despublicar sin
  pedirlo 6, la regla de acceso sin el permiso extra 3. Tarea 9: la hora de vencimiento de la bandera 4, un sitio que no está publicado 1. Tarea 10: el sitio que ya existe 2.
  Tarea 11: el acento del adaptador 3. Tarea 11b: leer el sitio con `overrideAccess: true` 5, el menú sin `sitio.ver` 1, el orden «secciones primero» 1.
- **Paso 3b, el panel en el navegador (compilación de producción en 3101, base `axs_verif_*`, copia de `axs_cms` ya copiada).** Como Axs
  (el dueño de la copia): entró con la provisoria y la pantalla de la contraseña nueva rechazó una de 9 caracteres («La contraseña nueva tiene que tener al
  menos 10 caracteres.») y aceptó una de 23; `/admin/globals/sitio-sabrina` da «No encontrado» (el global está oculto), no figura en
  el menú, `GET /api/globals/sitio-sabrina` da 200 y `POST` da 403 (de solo lectura). Como la Titular de Sabrina: el menú dice «Mi
  sitio» y lleva a `/admin/collections/sitios/1`; la tarjeta del resumen («Editar mi sitio») lleva al mismo lugar; el formulario abre; «Guardar borrador» guardó
  («Borrador guardado con éxito.», versiones 2) y dejó lo publicado como estaba; Fotos y videos dice «en uso en Portada y Pack» y similares; la cuenta rechaza
  una contraseña de 9 caracteres con el mensaje y la sesión sigue. Como la Editora: «Editar mi sitio» del resumen abre el mismo documento, tiene
  «Guardar borrador» y «Publicar cambios» (tiene `sitio.publicar`), y el borrador se guardó sin tocar lo publicado. Capturas
  `.superpowers/sdd/capturas/t12-panel-*.png` y `t12-copia/`. En la consola: 404 de `favicon.ico`, los 400 y 403 que hicieron a propósito las pruebas, los 500 de
  `/api/medios/file/...` (esa copia no tiene los archivos en disco) y el error de React #418 (hidratación) en el sitio y en el panel; el del sitio ya está en el
  punto de partida, el del panel no se comparó con el punto de partida.
- **Se tocó la base `axs_cms` solo para leer** (`pg_dump`, como pide el paso 1 y como hizo la tarea 10). `axs_cms`, `axs_cms_baseline`, `axs_vista_previa`, los
  puertos 3001, 3002, 4001, 4002 y los contenedores `axs-vista-previa-*` no se tocaron. Las bases `axs_verif_secciones_push` y `axs_verif_capturas`, los dos
  worktrees, los procesos de 3100 y 3101 y las carpetas temporales se borraron.

## D80: El criterio para comparar capturas de las tareas 13 a 21 (2026-12-17)

Reemplaza el último punto de D79 sobre cómo comparar de acá en adelante (D79 queda como está) y cambia, para las tareas 13 a 21, la
comparación «cero píxeles distintos contra la referencia» de «Cómo se comparan las capturas» del plan. A confirmar por Fabricio.

**Por qué cambia.** Este navegador no da dos capturas iguales del mismo código: `ref-a` contra `ref-b` difieren en 979748 píxeles a 1440 (casi toda la página, con
delta 1, y 1510 píxeles con más) y en 215036 a 390 (D79). Contra una sola referencia, la comparación sin tolerancia falla por ruido, y una tolerancia por conteo o por
zona dejaría pasar cualquier cambio chico dentro de los degradados o de las dos fotos de arriba. La evidencia de D79 es más fuerte y se puede decidir sin criterio
humano: alguna captura de la rama es idéntica, píxel por píxel, a alguna del punto de partida.

**El criterio.** Siempre contra el punto de partida de la rama (`4fc7b4e`), nunca contra la tarea anterior ni contra la anterior de la rama:

1. En **una misma sesión de navegador**, y a cada ancho, se capturan `k >= 2` veces el sitio del punto de partida (un `git worktree` fuera del repo con su propio
   build, el mismo contenido y el mismo CMS) y `m >= 1` veces el de la rama, con movimiento reducido emulado, página entera.
2. **Pasa** si alguna captura de la rama es idéntica (0 píxeles distintos y el mismo tamaño) a alguna del punto de partida.
3. Si no, una captura de la rama **está dentro del ruido** si, contra cada captura del punto de partida, los píxeles que difieren están todos entre los que
   difieren entre dos capturas del punto de partida (la unión de todos los pares) y el mayor cambio de un canal no pasa del mayor que se ve entre ellas. La tarea pasa si
   alguna captura de la rama lo está.
4. **Cualquier otra cosa detiene la tarea** (otro tamaño, un píxel fuera del ruido, un cambio mayor): se arregla, o se muestra que es ruido sumando más capturas
   (`k` y `m` más grandes) antes de decir que lo es. Las máscaras siguen sin usarse salvo para zonas que difieren entre dos capturas del punto de partida, con su porqué.

**Cómo se hace mecánico.** `node sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs --veredicto --bases a.png b.png [...] --ramas x.png [...]`
(`veredictoDeRuido`, con tests en `compararCapturas.test.ts`) imprime el ruido medido y el resultado de cada captura de la rama y sale con 0 si pasa, con 1 si la
tarea se detiene y con 2 si no pudo decidir. Sobre las capturas de D79: a 390 `ref-a` y `ref-b` como punto de partida y `ref-actual` como rama pasa (idéntica a `ref-a`); a 1440 con
`ref-a` y `ref-b` y la rama `ref-actual` **no** pasa (114660 píxeles fuera del ruido, hasta 109) y con `ref-actual-2` pasa (idéntica a `ref-b`). Es decir: con `k = 2` una sola captura de la rama a veces
no alcanza; el criterio pide `m` capturas y mira si alguna pasa. Los cuadros con movimiento no entran: son animación, se miran a ojo, como dice el plan.

## D81: Ronda 1 de la tarea 12 (2026-12-17)

Lo que corrigió la revisión de la tarea 12 (`task-12-review.md`). Era documentación y verificación; el único código es lo de abajo.

- **El README de la fase 1 se rehizo:** la lista «Para que Fabricio confirme» pasa a D81 e incluye la regla 8 estricta (D79), la copia que se detiene en lugar de
  acortar (D73), el criterio de capturas (D80), `armarPaleta` y `tinteDeSombra` (D61) y las decisiones D64, D66, D70, D72 y D78, más una lista «Abierto, para
  Fabricio» (D71 `estaActiva`, D74 (2) cambio de dueño de un archivo, D66 hueco de GraphQL, D76 `adoptar` y `quitar-modelo-anterior` con el `.env`). Los pasos de la base
  local son una sola lista ordenada (la sección 14 del diseño, pasos 0 a 5, con la condición previa del panel por espacios, el paso de los perfiles y cómo
  reconocerlos en el panel, `cms:seed` y las notas de entorno), y el orden de despliegue dice qué hacer si la copia se detiene.
- **Si la copia se detiene, la corrección del contenido no se puede hacer con el código de esta rama** (el global está oculto y de solo lectura, DP20). Se
  verificó además que **volver a levantar el código de `feat/panel-espacios` sobre una base que ya tiene las tablas de `sitios` no sirve:** su `push` imprime «You're
  about to delete _sitios_... table with N items», «DATA LOSS WARNING» y «Accept warnings and push schema to database? (y/N)», y no se acepta (probado sobre una base
  `axs_verif_*`; las 25 tablas de `sitios` quedaron). En producción el código viejo sigue sirviendo durante el paso de la copia y su panel edita el global:
  ahí se corrige. En local, la vuelta atrás de la cabecera de `quitar.ts` (restaurar el respaldo, corregir en el panel viejo, volver y repetir). La cabecera de
  `copiar.ts` dice lo mismo.
- **Volver al código anterior después de `datos_sitio_publicar`** (la duda de la revisión: ¿un perfil con `sitio.publicar` falla al guardarse en el panel viejo?). Se
  probó con el código de `4fc7b4e` sobre una base `axs_verif_*` con una fila `sitio.publicar` en `perfiles_permisos` y el valor en el tipo enumerado: **sin `push`
  (producción) lee el perfil, cambia su descripción y sus permisos con y sin `sitio.publicar` sin ningún error**, así que volver al código anterior alcanza y no hay que deshacer las
  migraciones. **Con `push` (la base local) no arranca**: `ALTER TABLE "perfiles_permisos" ... SET DATA TYPE "enum_perfiles_permisos"` falla con «invalid input value for enum
  enum_perfiles_permisos: "sitio.publicar"» mientras una fila guarda ese valor; sin la fila (por ejemplo, después de quitarlo de ese perfil) arranca y el tipo enumerado
  pierde el valor. El README lo dice en el paso 6 de la base local.
- **Las roturas de las tareas 9, 10 y 11 que faltaban** (mismo método que D79, ahora 14 más, todas vistas fallar): archivo de otro cliente servido (`aMedioDto` y compañía), 6 tests; secciones
  ocultas en el contrato, 4; **salida sin `safeParse(...).data`: sobrevivía (0 tests)**, porque el armado copia por nombre y el esquema no tiene qué quitar; se sumó
  `contenido-publicado-filtra.test.ts` (un armado que deja pasar un campo de más no lo deja salir) y ahora falla 1; slug con forma, 1; `urlDelSitioDe` sin juzgar el dominio, 13; la ruta vieja sin sitio
  publicado, 1; el global sin `hidden`, 1; el global con `update` abierto, 9; el adaptador sin lanzar con una paleta sin valores, 1; la copia sin detenerse por el acento, 1, por un texto largo,
  4, y sin el cliente, 1; la copia con una base que no vino del comando, 2 y 1. En total 70 roturas en la tarea 12 (D79 decía 59 por un error de cuenta: eran 56).
- **«Solo suman»,** en el README: es cierto para las tres migraciones de este cambio (`up()` solo crea tablas y suma un valor al tipo enumerado), y solo si los PR 1 a 6 ya
  están desplegados; la condición previa está escrita.
- **La captura «1440» no es de 1440 px:** `window.innerWidth` da 1600 con la ventana puesta en 1440, y 433 con 390 (un 90 % de zoom del navegador de la herramienta). En la
  página pública, `scrollWidth` es igual a `clientWidth` (1600 y 433, con y sin movimiento reducido): **no hay desborde horizontal**, no es un defecto del sitio y no hace falta
  un ticket por eso. Es un defecto del procedimiento de capturas: lo que se compara a «1440» se ve con el ancho de 1600 y a «390» con 433, así que un cambio que solo se nota a
  1440 px de ancho no se vería. Queda como ticket del procedimiento (corregir el zoom del navegador antes de las capturas de la fase 2).
- **Código:** `compararCapturas.mjs` suma `--veredicto` (D80, con tests: 7 nuevos), un test de la lectura pública, la nota del import del slug en `hooks.ts` (se va con la regla en la tarea 13) y la
  cabecera de `copiar.ts`. El commit es `bb29de7`; la ronda 2 (D82) sumó tests y un comentario encima, y el «código del paso 1» de la fase 1 es hoy `c0bafbd`.

## D82: El paso 0 del procedimiento de capturas: el zoom del navegador (2026-12-17)

Precisa D80 (que queda como está) y D81. A confirmar por Fabricio junto con D80.

Las capturas que la herramienta de navegador llama «1440» y «390» tienen en realidad 1600 y 433 px de ancho CSS (D81: `window.innerWidth` da 1600 con la ventana
en 1440, un 90 % de zoom). Mientras sea así, una comparación a «1440» juzga el sitio con el ancho de 1600 y un cambio que solo se ve a 1440 px reales no aparece. Por eso el
**paso 0 del procedimiento de D80** es dejar el navegador a un 100 %: antes de cualquier captura, en esa sesión, `window.innerWidth` tiene que valer 1440 con la ventana
en 1440 y 390 con la ventana en 390 (se mira con `browser_evaluate`). Si no vale eso, se corrige el zoom o se prueba con otro navegador y no se captura; **las capturas
de D79 y las referencias que existen hoy se tomaron a 1600 y 433**, así que ninguna sirve de punto de partida para la fase 2: las tareas 13 a 21 empiezan retomando las
del punto de partida (`4fc7b4e`) ya a 1440 y 390 reales. Nada de esto cambia lo que dice D79 sobre la fase 1 (el sitio de la rama es idéntico al del punto de partida al ancho
en que se midió).

## D83: Lo que la tarea 13 resolvió al pasar el sitio de Sabrina al contrato nuevo (2026-12-17)

Delegadas, a revisar por Fabricio. El sitio se rehizo por dentro y el público ve lo mismo: las capturas a 1440 y 390 reales son idénticas píxel a píxel a las del punto de partida (abajo).

- **Se quitó la regla transitoria de D78** (`incumplimientosDelSitioViejo` en `secciones/reglas/publicacion.ts`, su llamada y su lectura del cliente en `hooks.ts`, su import del slug y `reglas-del-sitio-viejo.test.ts` con sus 9 tests, más el `describe` de `reglasDePublicacion.test.ts`). `reglasDePublicacion` volvió a ser síncrono. Test nuevo, visto fallar antes con los mensajes de D78 (`publicar-con-secciones-ocultas.test.ts`): el sitio de Sabrina se publica con una sección oculta, con dos de lugar cambiadas, con una quitada y, como sistema con `overrideAccess`, con otra oculta, y `/contenido` lo refleja. **`SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO` se queda** (D78 decía que se iba, pero la ruta vieja `/api/sitios/sabrina` la usa hasta la tarea 19). Efecto en lo dicho a Fabricio: ocultar, quitar y reordenar ya no necesita esperar; la bandera, la paleta y el estilo de animación siguen sin efecto hasta las tareas 15 a 18 (el sitio lee la paleta, no dibuja la bandera todavía).
- **Qué dibuja el sitio cuando la `url` de una foto o un video está vacía** (el armado trata como ausente un archivo de otro cliente o que ya no existe): se saca el elemento, la escena o el reel, nunca una caja en blanco. `lib/archivos.ts` (`hayArchivo`). Sobre mí y Pack: la sección sigue y no dibuja la figura. Experiencias: la que no tiene foto se saca entera (con su texto); si ninguna tiene, quedan el encabezado y «también organizo». Portada: la escena sin foto se saca (el alto del bloque cuenta solo las que quedan) y si ninguna tiene foto no se dibuja la portada (los botones de la cabecera y de WhatsApp siguen). Reels: un reel sin video se saca; si no queda ninguno, no se dibuja la sección; un reel con video y sin portada sigue y el `<video>` va sin `poster`. Una portada que se vuelve invisible es el costo de que la sección obligatoria dependa de fotos: es un caso de datos rotos, no de uso normal.
- **La página es una función del contrato:** `PaginaDelSitio` (cabecera, secciones con `Renderizador`, pie y botón de WhatsApp, JSON-LD) recibe el `ContenidoDeSitio`; `app/page.tsx` solo lo pide y lo pasa. Así se prueba entera con `renderToStaticMarkup` y la vista al costado de la tarea 16b la podrá reusar. Solo se dibuja lo que manda el contrato, en su orden; cada sección pone `id={anclaDe(tipo)}`: ahora todas tienen ancla (antes solo `pilares`, `reels` y `contacto`), sin efecto visual. Los anclas de hoy no cambian. Una sección oculta no deja ni su `id` ni un enlace a ella (el CMS ya impide publicar un botón hacia una oculta).
- **Metadatos desde los ajustes** (`lib/metadatos.ts`, con test): título, plantilla `%s · <nombre>`, descripción, Open Graph y Twitter con `descripcionAlCompartir` (si es nula, la descripción de la página), `metadataBase` y `canonical` solo si hay `urlDelSitio`, color de la barra desde la paleta, sin `keywords` (D36). Se mantuvo `authors` con el nombre del sitio. `seo.imagen` todavía no entra en Open Graph: el plan no lo pedía y su dirección es relativa al CMS. `robots` y `sitemap` usan `urlDelSitio` (sin dominio: sin `sitemap` en robots y mapa vacío). El JSON-LD usa `ubicacion`, `localidad` y `codigoDePais`. Una paleta sin valores (`sabrinaAlternativa` hasta la tarea 17) lanza un error claro en lugar de dibujar sin colores.
- **Los botones** usan `enlaceDeAccion` (paquete `secciones`): WhatsApp con solo dígitos, `?text=` codificado, otra pestaña; enlace, otra pestaña; sección, `#<ancla>` en la misma. Un botón de WhatsApp lleva el ícono de WhatsApp (el de hoy), cualquier otra acción una flecha. `Registro`, `combinarRegistros` (falla solo si dos registros dan el mismo tipo **y** variante: dos pueden aportar variantes distintas del mismo tipo) y `Renderizador` están en `packages/secciones/src/renderizador/`, sin `"use client"`. El sitio registra los 12 componentes en `lib/registro.ts`.
- **El formulario de contacto abre WhatsApp** (DP5) con nombre, contacto y mensaje en líneas, sin palabras fijas (`lib/formulario.ts`), y después muestra la confirmación con sus textos del CMS. Se probó en un navegador: abre `wa.me` con el texto armado y muestra «Gracias, te leo pronto».
- **Un texto visible sin lugar en el contrato: «Ver en Instagram»** (el enlace de cada reel en `PasarelaReels.tsx`). La acción de un reel es solo una dirección. Quitarlo pide un campo nuevo en el contrato, el bloque y la copia (cambio de modelo, fuera de esta tarea): `sinTextosEscritos.test.ts` lo lista como pendiente, con un test que exige que la lista no guarde nada que ya no esté en el código. A decidir por Fabricio: un campo `texto` en la acción del reel, o que el texto sea parte del molde.
- **`sinTextosEscritos.test.ts` lee los componentes con el analizador de TypeScript** (texto suelto entre etiquetas, cadenas dentro de llaves como hijos, `placeholder`, `title` y `alt` con texto), no con una expresión regular: `=>` y los tipos genéricos darían falsos positivos. `aria-label` queda permitido (D36). Antes de cambiar nada vio «Charlemos», «También organizo», «Gracias, te leo pronto», las etiquetas y el botón del formulario.
- **JSX en los tests sin plugin:** Vite 8 transforma `.tsx` con Oxc (documentación de Vite, «JSX» y `oxc.jsx`); el paquete lo hace con el valor por omisión (runtime automático, `jsx: "react-jsx"` en su `tsconfig`) y el sitio, cuyo `tsconfig` deja `jsx: "preserve"` para Next, lo pide en `vitest.config.ts` con `oxc: { jsx: { runtime: "automatic" } }`. Sin esa línea Vite se niega a leer los `.tsx`. Las dependencias que suma `packages/secciones` (`react`, `react-dom`, `framer-motion`, `@types/react`, `@types/react-dom`; las dos primeras y Framer Motion también como pares) ya estaban en el lockfile con esas versiones; `pnpm install --offline` no pudo resolver los tipos sin red, así que las 15 líneas del importador `packages/secciones` se escribieron a mano y `pnpm install --frozen-lockfile` pasa.
- **El paso 0 de las capturas (D82) con un navegador propio:** el navegador de la herramienta sigue en 90 % (`innerWidth` 1600 con la ventana en 1440, `devicePixelRatio` 0,9) y ni un contexto nuevo ni `Emulation.setDeviceMetricsOverride` lo corrigieron. Se usó un script de Playwright fuera del repo (el `playwright-core` que ya trae la caché de `npx` y el Chromium ya instalado, sin sumar nada al proyecto), con contexto de viewport exacto, `deviceScaleFactor` 1 y movimiento reducido, y el script falla si `innerWidth` no es exactamente 1440 o 390 o el `devicePixelRatio` no es 1. Valió 1440 y 390 en las cuatro corridas. El script no es parte del repo; el procedimiento del plan lo pide con la herramienta de navegador, que hoy no puede cumplir el paso 0: queda para Fabricio decidir si el script entra a `pruebas/capturas/`.
- **Capturas (D80):** base vacía con `cms:seed` del código de la rama, CMS en 3101 (desarrollo), el punto de partida (`4fc7b4e`, en un `git worktree` fuera del repo con su propio `pnpm install` y su `next build`) capturado dos veces, y el sitio de la rama (`next build` + `next start` en 3102) dos veces, en la misma tanda y con el mismo contenido. `compararCapturas.mjs --veredicto`: a 1440 y a 390 el ruido entre las dos capturas del punto de partida es **0 píxeles** (a 1440 reales el navegador sí es determinista; el ruido de D79 era de renderizar a 90 %) y las dos de la rama son idénticas a la del punto de partida, mismo alto (11227 a 1440): **pasa**, exit 0. Las capturas están en `.superpowers/sdd/capturas/tarea-13/` (`base-a`, `base-b`, `rama-1`, `rama-2`; no se versionan). Los cuadros con movimiento no se tomaron: la persona que recorre el sitio animado es Fabricio, en el cierre.
- **Pilares ocultos (Foco 5):** en la misma base se ocultaron los pilares y se pasó el botón secundario de la portada a una acción de WhatsApp (el CMS no deja publicar un botón hacia una sección oculta), por SQL sobre la base de verificación; después de la revalidación, el HTML no tiene `id="pilares"` ni `href="#pilares"` y las demás secciones conservan su ancla.
- **Roturas a mano** (cada una vista fallar y restaurada): un texto escrito de vuelta (cabecera, botón del formulario), un tipo o variante del registro sin componente, el ancla con el prefijo del tipo (en la página y en `enlaceDeAccion`), un orden escrito en el código, cada filtro de archivo ausente (sobre mí, pack, experiencias, escenas, portada sin escenas, reels sin video, póster vacío), `enlaceDeAccion` sin solo dígitos, sin codificar o en la misma pestaña, `Renderizador` y `combinarRegistros` sin lanzar, el canónico sin dirección, las palabras clave, la descripción para compartir y el mensaje del formulario con palabras fijas.
- **Pendiente de otras tareas, no hecho acá:** la bandera no se dibuja (tarea 18), el estilo `sin-animacion` no cambia el movimiento (tarea 15), el botón del pack no existe (DP7, tarea 18) y los componentes de catálogo siguen en el sitio (tarea 14).
- **Se tocaron:** ninguna base fuera de `axs_verif_capturas13` (borrada), ni los puertos 3001, 3002, 4001 y 4002, ni los contenedores `axs-vista-previa-*`. Los dos procesos de 3101 y 3102, el `git worktree` y las carpetas temporales se borraron; `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó.

## D84: Ronda 1 de la tarea 13: el cliente sin Zod, el texto de los reels en el CMS y la portada sin fotos (2026-12-17)

Precisa D83 (que queda como está) y corrige tres de sus puntos. Delegadas, a revisar por Fabricio.

- **Corrección a D83 sobre las dependencias.** D83 dice que `react`, `react-dom` y Framer Motion de `packages/secciones` también son pares. Los pares son solo `react` y `framer-motion`: `react-dom` es solo de desarrollo (el paquete nunca lo importa, solo sus tests).
- **I1: el navegador cargaba Zod.** `Hero`, `Faq` y `Contacto` importaban `anclaDe` de la entrada principal de `@axs/cms-client` (que reexporta los esquemas Zod y el cliente HTTP) y `Contacto` además la de `@axs/secciones` por `acciones.ts`. Se midió el JavaScript de `/` en tres builds contra el mismo CMS (`pesoDeLaPagina.mjs`, suma los archivos de `/_next/static/` que pide la portada): el punto de partida `4fc7b4e` 7 archivos, 736,2 KB, 228,1 KB comprimidos, 0 apariciones de `ZodError` e `invalid_type`; la rama en `33552a6` (sin el arreglo) 7 archivos, 856,1 KB, 261,9 KB comprimidos, **28 apariciones**; la rama con el arreglo 7 archivos, 738,5 KB, 228,8 KB comprimidos, 0 apariciones (+2,3 KB sobre el punto de partida: los componentes nuevos). Arreglo, las dos cosas: (a) rutas sin Zod, `@axs/cms-client/claves` (`catalogo/claves.ts`: `anclaDe` y las claves) y `@axs/secciones/acciones` (`acciones.ts`), que usan los componentes y `lib/enlaces.ts` y `lib/formulario.ts`; (b) `"sideEffects": false` en los `package.json` de los dos paquetes (solo exportan funciones y constantes; el único efecto de carga que había, la validación de `MOLDES` con `armarMolde`, la sigue corriendo cada import de `MOLDES` y tiene sus tests). **Un test lo vigila** (`clienteLiviano.test.ts`): recorre con el analizador de TypeScript todo archivo `"use client"` y lo que importa como valor (sigue los imports locales, también `@/`), y falla si algo importa como valor `@axs/cms-client`, `@axs/secciones` o `zod`; un `import type` y los nombres con `type` no cuentan. Visto fallar contra el código de `33552a6` con las cinco importaciones que halló la revisión, y roto a mano en `Faq.tsx` y `formulario.ts`.
- **I2: «Ver en Instagram» sale del componente.** Un campo de la sección: `sabrinaReels.textoDelEnlace` (un solo texto para el enlace de todos los reels que tienen acción, no uno por reel: deja la forma de `accion` de DP4 como está). Contrato (`SeccionDeSabrinaReels.textoDelEnlace: z.string()`), bloque (texto, 40 caracteres como máximo: el doble de «Ver en Instagram» redondeado a la decena de arriba; el enlace baja de renglón si hace falta; **no obligatorio**, porque una sección de reels oculta o sin acciones no necesita texto y un obligatorio frenaría el guardado de los sitios ya copiados), regla 9 por el `maxLength` del campo (probada en `reglas-de-cada-guardado.test.ts`: 41 se rechaza con «Este texto admite hasta 40 caracteres.», 40 se guarda), copia (`TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO.textoDelEnlaceDeLosReels`, atado al endpoint nuevo en `mudanza-de-contenido.test.ts` y al documento de referencia en `datosDesdeElGlobal.test.ts`), fixture, y el sitio lo lee (`Reels` se lo pasa a `PasarelaReels`). El adaptador del contrato viejo lo ignora. Sin texto, el sitio no dibuja el enlace (un enlace sin nombre no se dibuja). Se quitó la lista `PENDIENTES_DEL_CONTRATO` de `sinTextosEscritos.test.ts`: ya no hay excepción.
- **Migración propia** `20261217_084743_textos_de_reels`, generada con `payload migrate:create` contra una base `axs_verif_*` con todas las anteriores aplicadas: dos `ALTER TABLE ... ADD COLUMN "texto_del_enlace" varchar` (sección y versiones), nullable como las demás. SQL revisado (sin identificadores de 64 caracteres o más). Cambios a mano, dichos en su cabecera: `import type`, parámetros sin uso, y **`up()` rellena las filas existentes (y las versiones) con «Ver en Instagram»**: sin eso, un sitio de Sabrina ya copiado perdería el enlace de sus reels hasta que alguien lo escribiera. Probada con una fila de por medio: `up` rellena, `down` suelta las columnas, `up` de nuevo vuelve a rellenar. Test propio (`migracion-textos-de-reels.test.ts`): la columna en las dos tablas, y el relleno de las secciones y de las versiones (visto fallar sacando cada `UPDATE`). `mudanza-de-contenido.test.ts` revierte la migración de `sitios` y ahora revierte antes ésta y la vuelve a aplicar después: sin eso la base quedaba sin la columna. `payload-types.ts` regenerado (4 líneas). El orden de despliegue del README no cambia: una migración más que solo suma.
- **Portada sin ninguna foto:** dibuja la portada estática con el texto de la primera escena y los dos botones, sin figura, en lugar de nada. Es obligatoria (regla 3): no pierde su único `<h1>` ni su llamada a la acción. Con alguna foto, nada cambia. D83 decía «no se dibuja»: queda reemplazado.
- **Reel sin portada:** el video lleva `#t=0.001` en su `src` para que el navegador pinte un primer cuadro (con movimiento reducido no hay reproducción automática y en iOS `preload="metadata"` no lo pinta).
- **El script de capturas entra al repositorio** (`pruebas/capturas/capturar.mjs`): contexto con el viewport exacto, `deviceScaleFactor` 1, movimiento reducido, se detiene si `innerWidth` no es el pedido. `playwright-core` no es dependencia: la carpeta sale de la variable `PLAYWRIGHT_CORE` (versión fijada en el script y en el paso 5: 1.59.1, la que trae la caché de `npx -y -p playwright-core@1.59.1` con su Chromium). **Deja un marcador por captura** (`marcador.txt`: cuántas secciones con `id` tiene la página, cuáles, y una huella de sus archivos de JavaScript): el punto de partida dio 3 secciones con `id` y la rama 12, y las dos del punto de partida la misma huella, las dos de la rama otra: queda probado qué build se capturó (la revisión señalaba que las capturas, idénticas byte a byte, no lo mostraban). El paso 5 de «Cómo se comparan las capturas» de `tareas.md` lo usa. Capturas de esta ronda: `.superpowers/sdd/capturas/tarea-13-ronda1/` (`base-a`, `base-b`, `rama-1`, `rama-2`); `--veredicto` a 1440 y 390: ruido 0, la rama idéntica al punto de partida, pasa. Con el texto del enlace ya leído del CMS.
- **Comentarios viejos** de `adaptadorViejo.ts` (la regla de D78 y «hasta que el sitio pase al contrato nuevo») puestos al día.
- **Despliegue (menor 5 de la revisión):** el sitio de `33552a6` (o posterior) tiene que salir junto con, o antes que, el CMS de `2de3b4f`: un sitio de Sabrina anterior sigue leyendo `/api/sitios/sabrina` y, con una sección oculta, el adaptador la sirve como un bloque vacío, que es lo que la regla de D78 impedía. Anotado en el paso 4 del orden de despliegue del README.
- **No se hizo:** el detector de textos no ve un texto escrito dentro de un condicional o guardado en una constante (menor 3 de la revisión; hoy ningún componente lo hace) y los tests que no se vieron en rojo uno por uno (menor 8; las roturas a mano de D83 y de esta ronda los cubren).

## D85: Lo que la tarea 14 resolvió al mudar las secciones de catálogo a `packages/secciones` (2026-12-17)

Delegadas, a revisar por Fabricio. Es una mudanza: el público ve lo mismo (capturas idénticas píxel a píxel, abajo).

- **Qué se mudó** (con `git mv`, historia conservada): `Faq`, `Testimonios`, `SobreMi`, `Contacto`, `Marcas`, `ComoTrabajo` y `Proposito` pasan a `packages/secciones/src/catalogo/<tipo>/<Variante>.tsx` (`Acordeon`, `DestacadoYLista`, `FotoAlCostado`, `Formulario`, `Franja`, `Pasos`, `Frase`), `Icono` y `Reveal` a `src/basicos/`, y `catalogo/registro.ts` exporta `REGISTRO_DE_CATALOGO` (los 7 tipos con su primera variante; la variante `faq.abierta` sigue reservada, DP2). `REGISTRO_DE_SABRINA` es `combinarRegistros(REGISTRO_DE_CATALOGO, <las 5 exclusivas>)`.
- **Una ruta nueva `@axs/secciones/basicos` (`Icono`, `Reveal`).** El plan los exporta «desde `@axs/secciones`», y se exportan también de ahí, pero las exclusivas de Sabrina que son `"use client"` (portada, cabecera, pasarela, botón flotante) los usan, y la regla de D84 les prohíbe la entrada principal (arrastra el renderizador y las paletas). Los componentes de cliente importan `Icono` y `Reveal` de `@axs/secciones/basicos`, que solo trae React y Framer Motion.
- **Las funciones livianas que los componentes mudados necesitaban se mudaron con ellos:** `lib/enlaces.ts`, `lib/formulario.ts` y `lib/archivos.ts` del sitio pasan al paquete (`src/enlaces.ts`, `formulario.ts`, `archivos.ts`) y `@axs/secciones/acciones` pasa a ser un archivo que las reexporta (`enlaceDeAccion`, `atributosDeEnlace`, `atributosDeAccion`, `iconoDeAccion`, `mensajeDelFormulario`, `enlaceDelFormulario`, `hayArchivo`). El sitio importa de ahí (`lib/reels.ts` incluido). El test del formulario se mudó con ellas; se sumaron los de `atributosDeAccion`, `iconoDeAccion` y `hayArchivo`, que no tenían.
- **Fuentes:** las secciones de catálogo piden `var(--fuente-titulos)` (títulos, antes `className="serif"`) y cada sección lleva `var(--fuente-texto)` en su raíz; ninguna nombra una fuente ni usa una clase del sitio. `layout.tsx` carga Cormorant Garamond y Mulish con `next/font` y las deja en esas dos variables (antes `--fuente-serif` y `--fuente-sans`); `globals.css` renombra lo que las leía. Las exclusivas siguen con su clase `.serif`. Los respaldos genéricos (`serif`, `sans-serif`) los pone `next/font` dentro de la variable.
- **El CSS de «Sobre mí» baja a la sección.** `.sobremi-figura` (la figura baja al final y se contiene en mobile) vivía en `globals.css` del sitio, y el paquete no puede importar CSS (`"sideEffects": false`, D84): la regla va en un `<style href precedence>` dentro de la sección (React 19 lo sube al `<head>` una sola vez; el HTML lo muestra como `<style data-precedence="default" data-href="axs-sobre-mi-figura">`) y solo se dibuja si hay foto. Se quitó el bloque de `globals.css`. Se quitó también la clase `sobremi` del contenedor, que ninguna regla usaba. **El CSS de Phosphor (`@phosphor-icons/web`) sigue en `globals.css` del sitio**: `Icono` solo escribe las clases `ph-<peso> ph-<nombre>`, así que todo sitio que use el paquete tiene que cargar esa hoja (queda dicho acá). Los radios (`--radio-sm`, `--radio-lg`, `--radio-pill`) que usan Sobre mí y Contacto siguen siendo tokens del sitio en `:root` de su `globals.css`, igual que antes: un sitio nuevo tiene que definirlos. **A decidir por Fabricio** si pasan a las paletas o al paquete cuando entre el segundo sitio.
- **Los tests de guardia se repartieron, no se perdieron.** El sitio ya no tiene en `components/` las siete secciones, así que sus tests de «ningún texto escrito» y «cliente liviano» no las ven. El paquete tiene los suyos: `sinTextosEscritos.test.ts` (el mismo analizador de TypeScript, sobre todo `src/`), `clienteLiviano.test.ts` (todo archivo `"use client"` del paquete y lo que importa: ni `@axs/cms-client`, ni `zod`, ni la entrada principal del paquete, el renderizador, las paletas o el registro) y `sinColoresEscritos.test.ts` (todo `src/` salvo `src/paletas/`, DP12). Los del sitio siguen con lo que queda. La aserción de `clienteLiviano.test.ts` del sitio que miraba `lib/enlaces.ts` ahora mira `lib/reels.ts`. El `include` de vitest del paquete ya traía `*.test.{ts,tsx}` desde la tarea 13: los `.tsx` corren (se vio con 50 tests).
- **Tests nuevos** (`packages/secciones/tests/`): `catalogo.test.tsx` (cada tipo y variante de cada molde de catálogo tiene componente, y el registro no trae de más; cada sección de catálogo se arma con el contenido de Sabrina, dibuja su ancla y muestra sus textos; la regla mobile de Sobre mí; `Icono` y `Reveal`; ninguna sección nombra una fuente), `archivos.test.ts`, y los de `acciones` y `formulario`. Roturas a mano, cada una vista fallar y restaurada: un color escrito en `Franja`, una fuente nombrada (`Georgia, serif`) y una variable del sitio (`--fuente-serif`) en `Frase`, la variante `proposito.frase` fuera del registro, el renderizador y `@axs/cms-client` importados desde `Acordeon` (cliente), un texto escrito en `Franja`, el `<style>` de Sobre mí quitado, `rel` cambiado en `atributosDeEnlace` y `hayArchivo` siempre verdadero. La rotura «`<style>` con otro atributo» no falló (el texto sigue en el HTML): la que importa es quitarlo, y esa sí falla.
- **Capturas (D80):** base vacía con `cms:seed` del código de la rama, CMS en 3101, el punto de partida (`4fc7b4e`, `git worktree` fuera del repo con su `pnpm install --frozen-lockfile --offline` y su `next build`) capturado dos veces y la rama (`next build` + `next start` en 3102) dos veces, en la misma tanda. `PLAYWRIGHT_CORE` apuntó al `playwright-core` 1.59.1 de la caché de `npx`. `compararCapturas.mjs --veredicto` a 1440 y a 390: ruido 0 píxeles entre las dos bases, las dos de la rama idénticas a la primera base, **pasa**, exit 0. Los marcadores difieren entre bases y rama (3 secciones con `id` y huella `8da28142f3a7` contra 12 y `6328da6b7005`) y coinciden entre las dos bases. Peso de la portada (`pesoDeLaPagina.mjs`): 7 archivos, 738,6 KB, 228,8 KB comprimidos, 0 apariciones de `ZodError`; el punto de partida, 736,2 KB y 228,1 KB: el cliente sigue sin Zod. Capturas en `.superpowers/sdd/capturas/tarea-14/` (no se versionan). Los cuadros con movimiento no se tomaron (los recorre Fabricio, en el cierre).
- **Se tocaron:** ninguna base fuera de `axs_verif_capturas14` (borrada), ni los puertos 3001, 3002, 4001 y 4002, ni los contenedores `axs-vista-previa-*`. Los dos procesos (3101 y 3102, cortados por su PID), el `git worktree` y la carpeta temporal se borraron; `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó. Ninguna dependencia nueva: el lockfile no cambió y `pnpm install --frozen-lockfile` pasa.
- **Sin diferencia con el plan salvo:** la ruta `@axs/secciones/basicos` y las funciones livianas que se mudaron (arriba), que el plan no nombra y la mudanza necesitaba.

## D86: Ronda 1 de la tarea 14: lo que un sitio le pone al paquete, las entradas livianas vigiladas y los detectores en un solo lugar (2026-12-17)

Precisa D85 (que queda como está). Delegadas, a revisar por Fabricio. La revisión aprobó la mudanza con tres puntos importantes y los resolvió esta ronda.

- **I1: la guardia de «cliente liviano» del paquete miraba solo los archivos `"use client"`.** Las entradas que los sitios importan (`src/acciones.ts`, `src/archivos.ts`, `src/basicos/index.ts`) no las miraba nadie: un `export * from "./paletas"` en `acciones.ts` pasaba las dos suites. Ahora `clienteLiviano.test.ts` del paquete siembra también `src/acciones.ts` y `src/basicos/index.ts` (y por lo que importan, `archivos.ts`, `enlaces.ts` y `formulario.ts`) y afirma que `archivos.ts` está entre lo alcanzado. Un test más exige que toda ruta del `package.json` esté clasificada (liviana y sembrada, o pesada o de tests): una ruta nueva sin clasificar hace fallar la suite. Visto fallar con un import de `@axs/cms-client` en `archivos.ts` y con `export * from "./paletas"` en `acciones.ts`. El comentario de `acciones.ts` ya dice lo que es cierto.
- **I2: el contrato con el sitio.** `TOKENS_QUE_PONE_EL_SITIO` (`--fuente-titulos`, `--fuente-texto`, `--radio-sm`, `--radio-lg`, `--radio-pill`) y `RESPALDO_DE_LOS_RADIOS` (12px, 20px, 999px, lo de hoy de Sabrina) se exportan de `@axs/secciones` (`src/tokensDelSitio.ts`). `tokensDelSitio.test.ts` exige que todo `var(--x)` de `catalogo/` y `basicos/` sea de la paleta o esté en la lista, que ningún token de la lista sobre ni sea de la paleta, que cada radio lleve su respaldo exacto y que las fuentes no lleven ninguno. **Resolución del coordinador:** cada uso de un radio escribe `var(--radio-sm, 12px)` (y `lg`, `pill`), así un sitio que lo olvide no queda con esquinas cuadradas sin aviso; Sabrina no cambia porque su `:root` gana. Las fuentes no llevan respaldo (sin variable, el navegador hereda). El sitio de Sabrina comprueba lo suyo (`tests/tokensDelPaquete.test.ts`): cada token está definido por el `variable` de `next/font` en `layout.tsx` o en `:root` de `globals.css`, y sus radios valen lo que el respaldo. Visto fallar con una variable desconocida, un radio sin respaldo, un respaldo distinto, una fuente con respaldo, y en el sitio con la fuente renombrada y un radio cambiado. El margen de los saltos de ancla (`scroll-margin-top`) no es una variable: queda escrito en el README. **`packages/secciones/README.md`** (nuevo) dice qué tiene que poner un sitio: las dos fuentes, los tres radios, la paleta, `@phosphor-icons/web` con la hoja de cada peso (`light`, `regular`, `fill`), React 19 por el `<style precedence>`, el margen de los anclas y `transpilePackages`, más qué ruta importar. Se sumó al paso 1 del ADR-005 de la tarea 20 (`tareas.md`); el plan del proyecto 4 (`2027-01-feat-molde-marca-personal/tareas.md`) dice `@phosphor-icons/web` (decía `@phosphor-icons/react`, que no está en el lockfile y no sirve para las clases que escribe `Icono`), suma que el molde define los radios y usa las guardias; su `diseño.md` dice quién define los radios.
- **I3: los detectores, una sola vez.** `packages/secciones/tests/soporte/guardias.ts` (`archivosDe`, `COLOR_ESCRITO` y `coloresEscritosEn`, `textosDe`, `leer`, `fuenteDe`, `importacionesDeValor`, `esDeCliente`, `resolutorLocal`, `alcanzadosDesde`, `archivosDeCliente`), exportado como `@axs/secciones/guardias` (el paquete es privado: solo lo usan tests; `typescript` ya era dependencia de desarrollo de los dos). Los seis tests de guardia (`sinTextosEscritos`, `sinColoresEscritos` y `clienteLiviano`, del paquete y del sitio) lo importan; las copias se borraron. Los moldes 4 y 4b escriben su `describe` con estas funciones.
- **Menores de la misma ronda.** Un test renderiza `<html><head/><body><FotoAlCostado/></body></html>` y exige que el `<style data-href="axs-sobre-mi-figura">` quede en `<head>` y no en el cuerpo (visto fallar sin `href` ni `precedence`). El mínimo de `sinTextosEscritos` del sitio pasa de `> 10` a `>= 13`, los `.tsx` que tiene hoy (constante `COMPONENTES_DEL_SITIO`); el test del detector, que estaba duplicado, queda solo en el paquete.
- **No se hizo (queda como estaba):** el nombre de las rutas livianas (`./acciones` y `./basicos`, menor 4: se dejó escrito en el README cuál es cuál), el `\bInter\b` con `i` de `FUENTE_NOMBRADA` (menor 6), un archivo base de CSS exportado por el paquete (opción b de la revisión: se revisa cuando aparezca una cuarta familia de tokens).
- **Capturas:** no se volvieron a tomar. Nada visible puede moverse: los respaldos de los radios son los valores de `:root` de Sabrina (un test del sitio lo ata) y el resto es solo tests, README y documentos. Se corrió el `next build` del sitio.

## D87: Lo que la tarea 15 resolvió al sumar los estilos de animación (2026-12-17)

Delegadas, a revisar por Fabricio. Con `suave` (el estilo de hoy) el público ve lo mismo: capturas idénticas píxel a píxel a las del punto de partida (abajo).

- **DP2 ejecutada:** el molde de Sabrina suma `sin-animacion` (`estilos: ["suave", "sin-animacion"]`) recién cuando el sitio ya lo respeta, con todo lo de abajo en verde. `abierta` y `sabrinaAlternativa` siguen reservadas hasta la tarea 17.
- **Una sola función pregunta si algo se mueve:** `useSeMueve()` (`packages/secciones/src/movimiento/seMueve.ts`, exportada de `@axs/secciones/basicos`: la ruta liviana de los componentes de cliente). Es falso con el estilo `sin-animacion` o si el dispositivo pide menos movimiento; la parte pura es `seMueveSegun(estilo, dispositivoPideMenos)`. `ProveedorDeMovimiento` pone el estilo en un contexto y en `data-movimiento` de un `<div style="display: contents">` (no ocupa lugar: con `suave` el sitio es idéntico píxel a píxel). Sin proveedor el estilo vale `suave`, así un sitio que no lo monta no cambia. El layout de Sabrina lo monta con `ajustes.estiloDeAnimacion`, por encima de `LenisProvider`.
- **Resolución de quien implementó: `useSeMueve` no usa `useReducedMotion` de Framer Motion** (la interfaz del plan lo nombra entre paréntesis) **sino `useSyncExternalStore` sobre `matchMedia`**, con el servidor y la primera pasada del cliente en «el dispositivo no pide menos». Es lo que ya hacía `PasarelaReels` (D84: la hidratación no choca con el HTML del servidor), y `useReducedMotion` en el navegador vale `true` desde el primer render, lo que hace chocar la hidratación de `Reveal` y del acordeón. Con `sin-animacion` el HTML del servidor ya sale quieto (el estilo viene del servidor), sin esperar a hidratar. Consecuencia que se midió: un dispositivo que pide menos movimiento monta y desmonta Lenis una vez en la hidratación; `destroy()` quita sus clases y la página queda sin la clase `lenis` (comprobado en el navegador).
- **`seMueve.ts` también lleva `"use client"`** (el plan nombra solo `ProveedorDeMovimiento`): el barril `basicos/index.ts` lo reexporta y `createContext` se ejecutaría en un componente de servidor que importe `@axs/secciones`.
- **El acordeón muestra su respuesta en `RespuestaDelAcordeon`** (exportada del archivo, no del paquete): sin eso no había forma de probar con `renderToStaticMarkup` el estado inicial de una respuesta abierta (el acordeón arranca cerrado y `AnimatePresence initial={false}` salta la entrada). El comportamiento es el de antes con `useSeMueve` en lugar de `useReducedMotion`.
- **CSS:** el bloque de `@media (prefers-reduced-motion: reduce)` de `globals.css` tiene su par `[data-movimiento="sin-animacion"] *`, `*::before` y `*::after` con las mismas tres declaraciones (`animation`, `transition` y `scroll-behavior`, todas `!important`; esa regla apaga también el `@keyframes` `flotarBlob`). `tests/movimiento.test.ts` del sitio lee la hoja (llaves balanceadas, sin comentarios) y exige que cada selector de la media tenga su par con las mismas declaraciones; el detector se prueba con una regla sin par, una con otras declaraciones y una completa.
- **Qué cambia con `sin-animacion`** (lo mismo que con el pedido de menos movimiento, por diseño): no se monta Lenis (scroll nativo), la portada de escritorio es la escena estática en lugar del crossfade pegajoso (525 vh pasa a 107 vh), las secciones y el acordeón aparecen sin entrada, las animaciones y transiciones de CSS se apagan, y la pasarela de reels no reproduce sola y cambia de reel al instante. La persona puede reproducir a mano.
- **Pruebas unitarias del estilo fuera del molde:** el molde de Sabrina ya ofrece los dos estilos, así que los dos tests que usaban `sin-animacion` como «un estilo que el molde no ofrece» (`reglasDeCadaGuardado.test.ts` y `reglas-de-cada-guardado.test.ts`) usan `conElEstiloFueraDelMolde` (`tests/soporte/moldeSinTipo.ts`): arma con `armarMolde` un molde de Sabrina sin ese estilo, lo pone en `MOLDES` y lo deja como estaba, igual que `conElTipoFueraDelMolde`. El plan dice «una clave de un molde de prueba»; un documento no puede nombrar un molde de prueba (`molde` es una lista cerrada), por eso el molde se cambia en `MOLDES`. Un test nuevo guarda un borrador con cada estilo y exige 200.
- **Medición del JavaScript de `/`** (`pesoDeLaPagina.mjs`, mismo CMS, tres builds): punto de partida `4fc7b4e` 7 archivos, 736,2 KB, 228,1 KB comprimidos; `72a46ad` (antes de esta tarea) 738,6 KB, 228,8 KB; esta tarea 739,1 KB, 229,0 KB. 0 apariciones de `ZodError` e `invalid_type` en los tres. Los componentes de cliente importan solo `@axs/secciones/basicos`; las guardias de cliente liviano del paquete y del sitio siguen en verde.
- **Capturas (D80), 1440 y 390 reales, en la misma tanda, base vacía con `cms:seed`:** punto de partida (`4fc7b4e`, `git worktree` fuera del repo) dos veces; rama con `suave` y movimiento reducido emulado, tres veces (`rama-1`, `rama-2`, `rama-3`). `compararCapturas.mjs --veredicto`: a los dos anchos el ruido entre las bases es 0 píxeles y las capturas de la rama son idénticas a la primera base, **pasa**, exit 0; los marcadores de las bases y de la rama difieren (3 secciones con `id` contra 12, otro build). **Con `sin-animacion` y sin emular menos movimiento** (`capturar.mjs --movimiento`, opción nueva: deja el navegador como lo tiene cualquier persona), dos capturas de la rama con el CMS en `sin-animacion` son idénticas, a los dos anchos, a la primera base con movimiento reducido: **0 píxeles de diferencia**, exit 0. Es lo que el estilo promete. Una sonda del navegador (fuera del repo) midió además, sin emular menos movimiento: con `suave` el `<html>` lleva la clase `lenis`, la portada mide 525 vh y tiene un hijo `sticky` y hay 33 elementos con `opacity:0` en línea, **igual que el punto de partida**; con `sin-animacion` no hay clase `lenis`, 107 vh, sin `sticky`, 5 elementos con `opacity:0` (las capas de la pasarela) y 0 animaciones de CSS en curso. Sin errores de consola en ninguno de los casos.
- **Aprendizaje del procedimiento:** el sitio se prerenderiza en `next build` y Next guarda la respuesta del CMS en `.next/cache`: después de cambiar el estilo en la base hay que borrar `.next` antes de volver a construir (la primera vez el HTML seguía diciendo `suave`).
- **Roturas a mano, cada una vista fallar y restaurada** (16): `Reveal` y el acordeón con `useReducedMotion` o sin mirar `useSeMueve`, `seMueveSegun` sin mirar el estilo o sin mirar el dispositivo, el proveedor sin `data-movimiento` o sin `display: contents`, `Hero` y `PasarelaReels` que vuelven a preguntar al dispositivo, Lenis sin la salida o con `seMueve` fijo en `true`, el layout sin el proveedor o con el estilo escrito, la hoja sin el par de un selector, con otras declaraciones o con una regla nueva de menos movimiento sin par, y el molde sin `sin-animacion` (rompe el test del molde, el unitario y el de integración).
- **Lo que las pruebas no ven:** no hay `jsdom` (el plan prohíbe sumarlo), así que `useSyncExternalStore` solo se ejerce con el snapshot del servidor: el camino «el dispositivo pide menos movimiento» de `useSeMueve` y el efecto de Lenis no tienen test unitario; los cubren las capturas con movimiento reducido emulado (la portada pegajosa o un Lenis montado las harían diferir) y la sonda del navegador de arriba. El test del sitio sobre Lenis lee el código fuente (que el efecto salga antes de `new Lenis` si `!seMueve`).
- **Para la tarea 16b:** `PaginaDelSitio` no monta el proveedor (lo hace el layout, porque Lenis está por encima): la vista al costado, que dibuja `PaginaDelSitio` en el navegador del panel, tiene que envolverla en `ProveedorDeMovimiento` con el estilo de los datos que recibe, o ahí se verá siempre `suave`.
- **Se tocaron:** ninguna base fuera de `axs_verif_capturas15` (borrada), ni los puertos 3001, 3002, 4001 y 4002, ni los contenedores `axs-vista-previa-*`. Los procesos de 3101 y 3102, los dos `git worktree` (`4fc7b4e` y `72a46ad`, este para medir el peso) y las carpetas temporales se borraron; `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó; se borró `sites/influencers/sabrina/.next`.

## D88: Lo que la tarea 16 resolvió en la vista previa del borrador en una pestaña (2026-12-17)

Delegadas, a revisar por Fabricio. Riesgo 1 del diseño: quién obtiene un token, para qué sitio, por cuánto tiempo y qué ve con él. Lo publicado se ve igual: capturas idénticas píxel a píxel (abajo).

- **DP14 se ejecutó como estaba.** `base64url(JSON {sitio, persona, vence})`, un punto y HMAC-SHA256 con `timingSafeEqual`; la clave se deriva del secreto con la etiqueta `"vista-previa"` (un valor firmado con el secreto a secas no vale). **El secreto es `payload.secret`** (el SHA-256 de `PAYLOAD_SECRET` que Payload ya calcula), no `process.env`: así el token no depende de una variable que los tests no fijan y el CMS tiene una sola fuente del secreto. Un token de más de 512 caracteres, con ids que no son enteros positivos o con un vencimiento que no es un número se lee como `null`. Firmar sin secreto lanza (no firma con una clave vacía). Vidas: 10 minutos (pestaña) y 120 (la vista al costado, que usa la 16b).
- **Un solo veredicto para todo rechazo.** `GET /api/sitios/<slug>/contenido` con la cabecera `X-Vista-Previa` (presente aunque esté vacía: nunca cae a lo publicado) responde 401 `{ error: "Vista previa no válida" }` ante firma, vencimiento, otro sitio, persona que no existe, persona sin `sitio.ver`, persona de otro cliente, la marca de la contraseña provisoria y un cliente que no existe (no un 404: quien pregunta no se entera de si el sitio existe). El límite de peticiones corre antes, como en lo publicado. Todo se vuelve a decidir en cada uso: quien pierde el permiso pierde la vista previa que ya tenía. Responde con `Cache-Control: private, no-store`.
- **Dos barreras, cada una con su test.** (1) `puedeVerElSitioDe` (`vistaPrevia/acceso.ts`: `puede(persona, "sitio.ver")` y `cubreClientas`; la usan también `admin.preview` y el endpoint): `accesoVistaPrevia.test.ts` la prueba como función. (2) El borrador se lee **con el acceso de la persona del token** (`overrideAccess: false` con una petición armada con `createLocalReq` para esa persona, no la del pedido): `vista-previa-acceso.test.ts` deja abierta la primera con un `vi.mock` y comprueba que la regla de lectura de `sitios` rechaza sola. Ese test mostró un defecto real: con la primera abierta, Payload niega la lectura **lanzando `Forbidden`**, y eso era un 500; ahora es el mismo 401. La marca de la contraseña provisoria no pide una llamada aparte: `resolverPersona` da `null` con la marca (D8 del panel) y las dos barreras niegan; hay un test por barrera. Lo único que se lee sin acceso es lo mínimo para saber de quién es el token: el cliente por su `slug` (público) y la persona por su id.
- **Los archivos del borrador siguen el acceso de la persona.** Con `depth: 1` y el acceso de la persona, una foto que ella no puede leer (le falta `fotos.ver`) llega como id suelto y el armado la trata como ausente (D74): la vista previa de esa persona sale sin esa foto en lugar de mostrarle con otro acceso lo que no podría ver. Un archivo cuyo dueño cambió después de guardar sale ausente (test). Decidido por Axs, a confirmar por Fabricio: el caso normal (quien ve el sitio ve sus fotos) no se nota.
- **`admin.preview` (DP15, con una precisión).** Da `<base>/vista-previa?token=<token propio>` solo a quien `puedeVerElSitioDe` sobre el cliente del documento, nunca con el token de sesión (que ni recibe), y `null` sin sesión, con la marca, sin `id` o sin base. La base es `URL_BASE_DE_VISTA_PREVIA` si está definida y tiene forma de dirección (`http://` o `https://`, sin barra final); si no, **el dominio del cliente pasado por `urlDelSitioDe`, que exige `https://`**. DP15 decía `direccionPublicaDelSitio`, que deja pasar `http://`: el token viaja en la dirección y no sale por una conexión sin cifrar. Un cliente con dominio `http://...` o sin dominio no tiene botón (con la variable, sí: en desarrollo es `http://localhost:3100`). El dominio se lee con `overrideAccess: true` y `select: { dominio }`, solo después de comprobar el permiso: es público. **No se tocó `compose.local.yaml`:** quien despliega define `URL_BASE_DE_VISTA_PREVIA`.
- **Los avisos (DP21).** `avisosDeVistaPrevia` junta los mensajes de `incumplimientosDePublicacion` y uno por campo obligatorio vacío (`Falta completar «<campo>» en «<sección o grupo>».`, sin repetidos). Se miran **todas** las secciones, también las ocultas: Payload exige los obligatorios de toda fila, se vea o no. Un número en cero y una casilla sin tildar no están vacíos; una lista obligatoria sin `minRows` pide una fila. Un campo con `admin.condition` (la dirección de una acción que no es un enlace) solo se pide si su condición se cumple, con los mismos hermanos que ve el panel. Para eso `recorrerCampos` suma dos cosas sin cambiar lo que daba: `hermanos` en cada resultado y la opción `ausentes` (campos que no llegaron). Una sección visible que no cumple su esquema, o cuyo armado falla (un borrador puede no traer una lista), queda afuera y se nombra: `«<etiqueta>» está incompleta y no se muestra todavía.` Cada sección se arma sola, así una mala no tira las demás. `bloquesQueSeMuestran` se sacó de `armarContenidoDeSitio` para que armado y vista previa decidan lo mismo qué se muestra.
- **Lo que el plan no decía: ajustes que el contrato no admite.** Si lo que falla es `ajustes` (no hay página sin ellos; se alcanza con una acción de la cabecera sin elegir, `accion: { tipo: null }`), responde **422** `{ error: "El borrador todavía no se puede mostrar", avisos }`. El sitio lo trata como cualquier error que no es 401: `/vista-previa` no enciende nada y redirige, y en modo borrador la página falla en lugar de dibujar lo publicado en nombre del borrador. Con las reglas de cada guardado es difícil llegar ahí, pero se llega. Si se prefiere mostrar el último aviso en una página de error, es un cambio de la 16b o posterior.
- **El sitio.** `contenidoParaMostrar()` (`lib/contenido.ts`) es la única función que decide entre lo publicado y el borrador: la usan `generateMetadata`, `generateViewport`, el layout y la página, así `<html>` toma la paleta del borrador, `ProveedorDeMovimiento` su estilo de animación (la nota de la tarea 15: `PaginaDelSitio` no lo monta, lo monta el layout) y los metadatos su SEO. Con el modo borrador apagado no lee la cookie. Con el encendido pide con el token y **solo un 401** cae a lo publicado; cualquier otro error se muestra (no se disfraza). `GET /vista-previa?token=` le pregunta al CMS pidiendo el contenido con el token; si responde enciende `draftMode()` y guarda la cookie `vista-previa` (`httpOnly`, `sameSite: "lax"`, `secure` en producción, `path: "/"`) y redirige siempre a `/`, nunca a una dirección del pedido. Un token vacío o de más de 1024 caracteres ni se pregunta. **La vida de la cookie** sale del `vence` del propio token (la primera parte, sin verificar: el CMS lo juzga en cada pedido), con tope de 24 horas y 10 minutos si no se puede leer.
- **Next 16.4.6, lo que se pidió confirmar.** La documentación (Context7) no es concluyente: el glosario lista `draftMode()` entre las APIs de pedido, la guía de draft mode lo usa en páginas estáticas. Se comprobó en el build: con `draftMode()` en el layout y la página, `/` sigue siendo `○` (estática, revalidación 1 m) y `/vista-previa` es `ƒ`; lo publicado se arma como hoy. `cookies()` solo se lee con el modo encendido.
- **`AvisosDeVistaPrevia`** (`@axs/secciones/basicos`, componente de servidor, sin `"use client"`): lista los avisos tal como llegan; no escribe ningún texto visible (el detector del paquete lo exige), así que **no tiene título**: lo que dicen los avisos es el contenido y el ícono de advertencia indica qué son. Sin avisos no dibuja nada. Va en el flujo (ni fija ni flotante), con `--fondo-alterno`, `--borde`, `--acento` y `--acento-texto`. La cabecera del sitio es fija (93 px a 1440): la página envuelve la franja en un `paddingTop: 6rem` para que no quede debajo. **A decidir por Fabricio con las capturas:** el aspecto de la franja y si quiere un título (pide un campo de texto en el contrato, que el CMS escribiría).
- **Un defecto que ya estaba, sin tocar:** `Icono` con `peso="regular"` escribe la clase `ph-regular`, que Phosphor no define (el peso regular es la clase `ph`): el ícono no se ve. La franja usa `light`, el peso del sitio. Es de la tarea 14; nadie usaba `regular`.
- **Capturas (D80)** con base vacía `cms:seed`, CMS en 3101 y sitio en 3102 (`next build` + `next start`): contra las dos capturas del punto de partida `4fc7b4e` de la tarea 15 (mismo contenido de `cms:seed`; el ruido entre ellas es 0), lo publicado a 1440 y 390 con movimiento reducido es **idéntico** (0 píxeles, exit 0), antes y después del último cambio de la franja; los marcadores difieren (3 secciones con `id` contra 12). Se verificó de punta a punta contra servidores reales: token firmado por `direccionDeLaVistaPrevia` para la Titular de un cliente de verificación, `/vista-previa` responde 307 a `/` con las cookies, `/` con ellas muestra el borrador (nombre, `data-movimiento="sin-animacion"`, franja con avisos), sin ellas lo publicado, y un token malo no enciende nada. Capturas de la franja con tres avisos a 1440 y 390 en `.superpowers/sdd/capturas/tarea-16/vista-previa-avisos/` (no se versionan), para que Fabricio las apruebe.
- **Roturas a mano, cada una vista fallar y restaurada** (18): token sin comparar la firma (4 tests), sin mirar el vencimiento (2), con la clave sin etiqueta (2), sin el id del sitio en la búsqueda (1); la primera barrera abierta (7) y la segunda abierta con `overrideAccess: true` (4); ocultas servidas (1); cabecera vacía tratada como ausente (1); sin `Cache-Control` (1); `admin.preview` con el token de sesión (4); en el sitio, cookie sin `httpOnly` (2), modo borrador encendido sin preguntar (2), pedido sin el token (1), sin mirar `draftMode` (1), un error cualquiera que cae a lo publicado (1, **no fallaba**: el simulacro rechazaba también el pedido publicado; se corrigió el test y falla), layout con `obtenerSitio` (4), estilo de animación escrito (1) y página sin franja (2).
- **Lo que las pruebas no ven / pendiente:** el botón «Vista previa» del panel no se abrió en un navegador (se probó `admin.preview` llamado como lo llama Payload, `handlePreview`, y el token que da contra servidores reales). La pestaña no se invalida al restablecer la contraseña más allá de la marca: un token ya abierto vive hasta su vencimiento (10 minutos) si la persona conserva el permiso; es lo que pide DP14. El token viaja en la dirección de `/vista-previa` (en el historial y los registros del servidor) hasta que la redirección lo pasa a la cookie.

## D89: `happy-dom` como dependencia de desarrollo del paquete de secciones y del sitio de Sabrina (2026-12-17)

La revisión de la tarea 15 señaló que el único lugar que lee el dispositivo (`useSeMueve`: la consulta `prefers-reduced-motion`, el snapshot del servidor y la suscripción) y el efecto de Lenis no tenían ninguna prueba automática; el test de Lenis leía el código fuente con una expresión regular. D87 lo había declarado como límite, porque el plan prohíbe sumar `jsdom`. Se decidió sumar `happy-dom` en la versión exacta 21.0.4 como dependencia de desarrollo de `packages/secciones` y de `sites/influencers/sabrina`. No entra ninguna versión nueva al lockfile: la 21.0.4 ya estaba por la anulación de la raíz (`happy-dom@<21.0.4`) y como dependencia indirecta de `@lexical/headless`, y el lockfile solo suma las dos entradas de importadores. Quedan un archivo de pruebas con DOM por proyecto, que usan `react-dom/client` con `act`, un `matchMedia` que se puede encender y apagar (`@axs/secciones/dispositivo`) y `vi.mock("lenis")`; la prueba de Lenis por lectura del código fuente se quitó. Con eso están probados: un dispositivo que pide menos movimiento gana sobre `suave`, un cambio del pedido con la página abierta se nota en los dos sentidos, la hidratación con `matches: true` no levanta errores y `new Lenis` no se llama sin movimiento y se destruye al desmontar. Alcance: solo tests; ninguna versión de producción cambia y `pnpm audit` no muestra avisos nuevos. De yapa: `seMueveSegun` y sus constantes viven en un archivo sin `"use client"` (un componente de servidor puede llamarla), la lista de la consulta se comparte entre todos los componentes y la pasarela de reels nombra `sinMovimiento` a lo que antes llamaba `reducido`.

## D90: Ronda 1 de la tarea 16: la vista previa no muestra lo publicado en silencio (2026-12-17)

Precisa D88. Las resoluciones 1 a 3 las decidió Axs el 2026-12-17, a confirmar por Fabricio. La revisión halló el token y el aislamiento correctos y dos puntos importantes.

1. **El token se firma al hacer clic (Importante 1a).** Payload 3.93.0 calcula `admin.preview` cuando dibuja la vista del documento y después de cada guardado, no al hacer clic: un token firmado ahí envejece mientras la persona escribe. Ahora `admin.preview` devuelve la dirección de una ruta del CMS, `/api/sitios/<slug>/abrir-vista-previa` (por el `slug` del cliente, como `contenido`, y no por el id: Next no deja dos segmentos dinámicos con nombres distintos en el mismo nivel). Esa ruta (`vistaPrevia/abrir.ts`) mira la sesión con `payload.auth`, aplica las mismas reglas del endpoint (`puedeVerElSitioDe`, que con la marca de la contraseña provisoria da `false`; lectura del sitio con el acceso de la persona; cliente con sitio; adónde mandarla), firma un token nuevo y redirige (307) a `/vista-previa` del sitio. El HTML del panel nunca lleva un token. Todo rechazo es el mismo 401 `{ error: "Vista previa no válida" }` sin redirigir, con `Cache-Control: private, no-store` y `Referrer-Policy: no-referrer`. `admin.preview` conserva sus comprobaciones para ocultar el botón (sin permiso, sin marca, sin base). Dos barreras, cada una con su test: la primera (`puedeVerElSitioDe`) como función; la segunda (la lectura con el acceso de la persona) con la primera abierta por `vi.mock` en `vista-previa-acceso.test.ts`. **Hallazgo de la verificación real:** con la cookie de sesión de Payload y la configuración de `csrf`, `extractJWT` solo acepta la cookie si el pedido trae `Origin` de la lista o `Sec-Fetch-Site` de `same-origin`, `same-site` o `none`. El clic en el botón (un `<a target="_blank">` del panel) lo cumple; una navegación desde otro sitio da 401 (comprobado con `curl`, con y sin la cabecera). Es una barrera contra el pedido forzado desde otro sitio que no hubo que escribir. Los tests usan `Authorization: JWT`, que no pasa por esa regla.
2. **Si el sitio no puede abrir ni mantener la vista previa, no muestra lo publicado en silencio (Importante 1b).** La entrada `/vista-previa?token=` ante un token vacío, enorme, rechazado o un CMS que no responde apaga el modo borrador, borra la cookie y redirige a `/vista-previa/no-disponible`. En modo borrador, `contenidoParaMostrar` sin cookie (la cookie vive lo que el token y se va antes que la cookie `__prerender_bypass`) o con un 401 del CMS redirige a `/vista-previa/cerrar`: una ruta que apaga el modo borrador, borra la cookie y redirige a la misma página (una página no puede apagar el modo: solo una ruta o una acción). Cualquier otro error del CMS sigue sin disfrazarse. La página `no-disponible` es estática (`○` en el build), con `noindex`, la paleta y las fuentes del sitio y sus textos en `lib/textosDeLaVistaPrevia.ts` (los del propio sitio y no del paquete: «La vista previa venció o no se pudo abrir» y «Por seguridad, la vista previa dura pocos minutos. Volvé al panel y abrila de nuevo con el botón «Vista previa».»; sin raya larga ni «clienta»). Verificado con `next start` contra un CMS real: sin cookie del token y con el modo borrador, `/` redirige a `/vista-previa/cerrar`, que borra las dos cookies y lleva a la página; un token malo hace lo mismo.
3. **Los ajustes que el contrato no admite se muestran con reemplazo y avisos (Importante 1c).** Se quitó el 422. Cada grupo de `ajustes` se juzga con su propio esquema (`AjustesSchema.shape`): el que sirve sale como está y el que no, con un reemplazo neutro que conserva los textos que sí llegaron (la acción de WhatsApp sin mensaje para la cabecera y el botón flotante, `null` para la bandera, la dirección y las imágenes, textos vacíos si no hay otros) y un aviso `Hay algo sin completar en «<grupo>»: se muestra con valores de reemplazo.`, además del aviso de obligatorio vacío que ya había. Un reemplazo que el contrato rechazara haría fallar la lectura: un test lo ata (un borrador con la cabecera a medias, y otro donde solo falla ella y el SEO se conserva) y el resultado final pasa por `AjustesSchema.parse`. Si el armado de los ajustes entero falla (un defecto), todos los grupos salen con reemplazo y el error se registra. Ya no hay estado `incompleto`.
4. **Franja sin borde lateral (Importante 2).** Se sacó el `borderLeft` de 3 px de `AvisosDeVistaPrevia`: el skill de diseño lo prohíbe sin excepciones. Queda el fondo `--fondo-alterno`, el borde inferior de 1 px y el ícono. Un test lo ata (`border-left`, `border-right` y sus formas lógicas). Capturas nuevas con `capturar.mjs` a 1440 y 390 (con el token de la ruta `abrir-vista-previa`, sobre un borrador con cinco avisos): `.superpowers/sdd/capturas/tarea-16/vista-previa-avisos-2/` (no se versionan). Lo publicado sigue idéntico al punto de partida (`rama-3`, 0 píxeles a los dos anchos).
5. **`URL_BASE_DE_VISTA_PREVIA` (Menor 1).** Se acepta `https://` y `http://` solo de `localhost` y `127.0.0.1` (se parsea con `URL`: no valen `http://localhost.otro.test`, `http://localhost@otro.test` ni una con usuario, parámetros o fragmento). Una variable que no sirve se ignora con un aviso en el registro que no repite su valor, y vale el dominio `https://` del cliente; sin él, no hay botón.
6. **Menores.** El error que se tragaba en `leerBorrador.ts` (el armado de una sección y el de los ajustes) se registra con el tipo de sección y el tipo del error (`TypeError`), sin el mensaje, que podría traer lo que escribió la persona; un test lo ata. Un error que no es `Forbidden` llega al 500 genérico `{ error: "No se pudo obtener el sitio" }`, con test (el `find` de `sitios` falla con un error cualquiera). Toda respuesta de `/contenido` declara `Vary: X-Vista-Previa` (publicada, con token, rechazada, 404 y 500), con test. `Icono` con `peso="regular"` escribe la clase `ph` (la única que define ese peso en Phosphor web) en lugar de `ph-regular`, con test. `tieneFormaDeSlug` pasó a `secciones/contrato/slug.ts` para las dos rutas.
- **Roturas a mano, cada una vista fallar y restaurada (16):** `admin.preview` con un token en la dirección (5 tests), firmar con una hora vieja (3), `abrir` sin las dos barreras (6) y con solo la lectura abierta (3), `http://` de cualquier host (2), sin reemplazos en los ajustes (2), sin el registro del mapeador (1), todo error como 401 (1), sin `Vary` (1); en el sitio, un 401 que cae a lo publicado (1), sin cookie que cae a lo publicado (1), la entrada rechazada que vuelve a la portada (3), `cerrar` sin apagar (1), la página sin `noindex` (1); en el paquete, el borde lateral de vuelta (1) y `Icono` con `ph-regular` (1).
- **Un tropiezo del procedimiento, sin consecuencia:** al guardar copias para restaurar las roturas, dos archivos se llamaban `route.ts` y el de una carpeta pisó al de la otra; se vio en el arranque del CMS, se reconstruyó desde `HEAD` con las ediciones de esta ronda y la suite lo confirma. También falló una vez `next build` del sitio por no poder bajar las fuentes de Google (red intermitente); repetido, pasó.
- **Pendiente:** el botón del panel no se abrió en un navegador (se probó el clic con la cookie real y con `Sec-Fetch-Site`, no el botón dibujado por Payload). Si Fabricio prefiere que una vista previa vencida abra una página del panel en lugar de una del sitio, cambia solo `cerrar` y `no-disponible`.

## D91: Lo que la tarea 16b resolvió en la vista del sitio al costado del editor (2026-12-17)

Delegadas, a revisar por Fabricio. Riesgo 1 del diseño y Foco 6. Lo publicado se ve igual: capturas idénticas píxel a píxel (abajo). Ejecuta DP26.

- **Lo que se confirmó en Payload 3.93.0** (`@payloadcms/ui/dist`): (a) el apretón de manos es el que dice DP26: el marco manda `{ type: "payload-live-preview", ready: true }` y Payload acepta la señal solo si `url.startsWith(event.origin)` (`providers/LivePreview/index.js:154-170`); después manda `{ type, data, ... }` con `postMessage(mensaje, url)` en cada cambio del formulario y también apenas el marco está listo (`elements/LivePreview/Window/index.js:46-72`). (b) **La `url` se vuelve a calcular en cada guardado**: `Edit/index.js:299-329` pide `getFormState({ returnLivePreviewURL })` y llama a `setLivePreviewURL`; como el token cambia, la `url` cambia, Payload recarga el marco y vuelve a hacer el apretón de manos. Así el token de 120 minutos se renueva con cada guardado (comprobado en el navegador: el `src` del marco cambió al guardar). Sin guardar, la vista se detiene a los 120 minutos hasta recargar el editor (el POST da 401 y la vista deja lo último que dibujó). (c) La vista en vivo **no se abre sola**: el botón es el «Previsualizar» (`#live-preview-toggler`) del encabezado del documento; `openByDefault` queda apagado. (d) `livePreview.url` **no se llama al crear** (`handleLivePreview`, `operation !== 'create'`): un documento sin guardar no tiene vista (y la función además da `null` sin `id`). (e) El botón de Payload también puede abrir la vista en su propia ventana (`popup`): ahí la página no está en un marco, así que el aviso de «lista» va a `window.opener` y no a `window.parent` (`avisarQueEstaLista`).
- **Mientras carga el marco** (el paso de diseño chico): lo dibuja Payload (`IframeLoader`, un brillo que aparece si tarda más de un segundo). La página ya llega armada del servidor con lo guardado, así que no hay un estado de carga propio ni un texto que escribir.
- **El token de la vista en vivo viaja en la dirección del marco** (`src`), es decir, queda en el HTML y en el estado del panel de esa persona: es la única forma de dárselo a un marco sin cookies de terceros. Lo distingue de D90 (el botón de la pestaña nunca lleva token en el HTML). Se acota con la vida (120 minutos, renovada en cada guardado), con que lo juzga el CMS en cada pedido (D88) y con `Referrer-Policy: no-referrer` y `Cache-Control: private, no-store` en la página del marco.
- **Una sola lectura del token para las dos vistas previas** (`sitioDeLaVistaPrevia`, en `vistaPrevia/leerBorrador.ts` y no en `token.ts`, que no usa Payload): sitio del `slug`, persona que existe, `puedeVerElSitioDe` y lectura del sitio con el acceso de la persona, y la usan `GET /contenido` y `POST /vista-previa`. Las dos barreras siguen separadas y con su test para la ruta nueva (`vista-previa-acceso.test.ts`). **Diferencia con D88:** la pestaña lee con `depth: 1` y el acceso de la persona; la vista al costado lee el sitio con `depth: 0` y busca ella misma los archivos del cliente con `overrideAccess: true` (así lo pide el plan): quien no tiene `fotos.ver` ve en la vista al costado las fotos de su propio cliente que nombran sus datos. Nunca las de otro.
- **`POST /api/sitios/<slug>/vista-previa`.** Orden: cabecera y forma del `slug`, firma y vencimiento del token (sin base), límite por persona (`consultarRateLimit("vista-en-vivo:<persona>")`, 60 por minuto como el del público), quién es la persona y qué ve, y recién entonces se lee el cuerpo. Un pedido sin permiso con un cuerpo enorme da 401, no 413, y no hace leer nada. Todo rechazo del token es el 401 de siempre; 429 con `Retry-After`; 413 con el mensaje de la tabla; 400 si no es JSON o no trae `datos`; 500 sin el mensaje del error (puede traer lo escrito). **Toda respuesta lleva `Cache-Control: no-store`** (el plan lo dice así; la pestaña usa `private, no-store`).
- **El tope del cuerpo se cuenta, no se confía** (`leerCuerpoConTope`, en `@axs/cms-client`, la usan el CMS y el sitio): mira el `Content-Length` (si ya pasa el tope no lee nada) y además cuenta lo que llega y corta en cuanto pasa (un pedido por partes no dice cuánto pesa y uno puede mentir). `TOPE_DEL_CUERPO_EN_VIVO` (512 KB) vive en `@axs/cms-client` y `enVivo.ts` lo reexporta: el sitio lo necesita para no reenviar lo que el CMS rechazaría.
- **Qué entra de lo que manda el navegador** (`datosParaLaVistaEnVivo`): solo los campos de ajustes (de `CAMPOS_DE_AJUSTES`, así uno nuevo entra solo) y `secciones`; cada uno con la forma de su campo (un grupo es un objeto, la lista una lista, el resto un valor simple) o se queda lo guardado; un campo enviado reemplaza al guardado entero; `id`, `clienta` y `molde` son siempre los guardados. De las secciones se toman solo los objetos y **a lo sumo 50** (`MAXIMO_DE_SECCIONES_EN_VIVO`, decisión mía: cada sección que no se puede armar deja una línea en el registro y 512 KB caben miles de filas mínimas; un sitio tiene una docena). Un test en la colección entera exige que cada campo de `sitios` esté en la lista o sea identidad o dato de Payload: un campo nuevo no puede quedar afuera sin que alguien lo decida.
- **Los archivos** (`poblarArchivosDeLaClienta`): los ids salen de `referenciasDe` (la misma lectura de la configuración que usa la regla de archivos de cada guardado; se movió a `reglas/referencias.ts` para compartirla sin traer los hooks), se buscan en `medios` y `videos` con `clienta = <la del sitio>` y como mucho 200 por biblioteca; el que no se encuentra queda en `null` y su ruta se nombra: `Un archivo de «<etiqueta de la sección>» no es de este cliente y no se muestra.` (en un grupo, la etiqueta del grupo). Uno que no existe, uno de otro cliente y un valor que no es un id dan el mismo aviso: no se distingue qué ids existen. `armarContenidoDeSitio` sigue comparando el dueño de cada archivo poblado (D74): hay dos barreras.
- **Datos con otra forma** no rompen la vista: las secciones que no se pueden armar o no cumplen su esquema quedan afuera y se nombran (D88), y el cálculo de los avisos de lo que impediría publicar ya no puede tirar la respuesta (si falla, sin avisos y un registro con el tipo del error). Un test manda basura de varias formas y exige 200 con un contrato válido.
- **El sitio.** `/vista-previa/en-vivo?token=` (`notFound()` sin `URL_DEL_PANEL` que valga, sin token, con uno de más de 1024 caracteres o repetido, o con un 401 del CMS; **otro error del CMS no se disfraza**, como en D88). `URL_DEL_PANEL` vale solo `https://` o `http://` de `localhost`/`127.0.0.1` y sin usuario (`lib/panel.ts`, la misma regla que D90 puso a `URL_BASE_DE_VISTA_PREVIA`) y se reduce a su origen: es lo que va en `frame-ancestors` y lo que compara cada mensaje. **`frame-ancestors` se pone en `proxy.ts`** (Next 16: el nombre nuevo de `middleware`) con `matcher: "/vista-previa/en-vivo"`, no en `headers()` de `next.config.ts`: esa lista se calcula al construir y la variable se lee al arrancar. Sin panel que valga: `frame-ancestors 'none'`. Comprobado con `curl` contra el servidor real. `POST /vista-previa/en-vivo/contenido` (`{ token, datos }`) corta lo que pasa del tope y le pasa lo demás al CMS desde el servidor; 401 si el CMS rechaza, 413 y 429 con su estado, el resto 502 sin detalles; sin cookies y sin caché. El navegador pide con `credentials: "omit"`.
- **Los dos orígenes, en los dos sentidos** (`packages/secciones/src/vistaPrevia/mensajes.ts`, ruta nueva `@axs/secciones/vista-previa`): `avisarQueEstaLista` manda `{ type, ready: true }` solo a `origenDelPanel`, nunca a `*`; `datosDelMensaje` solo acepta mensajes con `event.origin` igual a ese origen; los dos exigen que sea un origen (sin ruta, sin `*`, sin `null`) y si no, ni hablan ni escuchan. `VistaEnVivo` espera 300 ms sin cambios, dibuja solo la respuesta si no llegó otro mensaje después de pedirla, y con `null` o un error deja lo último. Si un pedido falla (por ejemplo el límite de 60 por minuto) la vista queda con lo último hasta el próximo cambio: no reintenta sola. A decidir por Fabricio si hace falta un reintento o un límite más alto para esta ruta.
- **Ruta liviana propia y no el barril `basicos`.** Exportar `VistaEnVivo` desde `@axs/secciones/basicos` subió el JavaScript de la portada (los componentes de cliente de la portada importan ese barril); se probó. Quedó en `@axs/secciones/vista-previa`, clasificada como liviana en la guardia del paquete.
- **La guardia del sitio tiene una excepción, escrita y acotada** (`clienteLiviano.test.ts`): la vista al costado dibuja la página entera en el navegador del panel, así que `VistaEnVivoDeSabrina` trae `@axs/secciones` (renderizador y registro). Es la única excepción y solo a esa entrada: ni `@axs/cms-client` ni Zod; y un test exige que ni el layout, ni la portada, ni la página de «venció» importen ese componente (así el JavaScript de la portada no puede crecer con él). Medición (`pesoDeLaPagina.mjs`, mismo CMS, `next build`): punto de partida `dd0c625` 7 archivos, 739,2 KB, 229,1 KB comprimidos; esta tarea 739,6 KB y 229,0 KB; 0 apariciones de `ZodError` en los dos.
- **`PaginaDelSitio` no monta el proveedor de movimiento** (nota de D87): `VistaDelBorrador` envuelve la página en un contenedor con las variables de `variablesDePaleta(paletaDe(ajustes))` (y su fondo y su texto) y en `ProveedorDeMovimiento` con el estilo del borrador, porque `<html>` y el movimiento de afuera son los guardados. Un test exige `data-movimiento` igual al estilo del borrador y las variables de la paleta en el contenedor. `PaginaConAvisos` (la franja de avisos y `PaginaDelSitio`) la usan la portada y la vista al costado. **Límite conocido:** el layout pide lo publicado para `<html>` y el movimiento de afuera (Lenis incluido), así que la vista al costado de un sitio que nunca se publicó falla en el layout (igual que `/vista-previa/no-disponible`); el scroll suave de afuera sigue el estilo guardado, no el del borrador.
- **De la revisión de la tarea 16.** Un test fija que la ruta que firma el token no acepta una sesión por cookie de otro sitio: `payload-token` con `Sec-Fetch-Site: cross-site`, sin cabecera de origen, o con un `Origin` ajeno, da 401 sin `Location`, y con `Sec-Fetch-Site: same-origin` abre (control). Visto fallar con `PAYLOAD_SERVER_URL=` vacío (sin lista de `csrf`, Payload acepta la cookie): fallan los tres de rechazo. Se quitaron los espacios al final de `app/vista-previa/no-disponible/page.tsx`.
- **Verificado en un navegador** (CMS en 3101 con `PAYLOAD_SERVER_URL` y `URL_BASE_DE_VISTA_PREVIA`, sitio en 3102 con `URL_DEL_PANEL`, base `axs_verif_vivo16b`, la Titular de Sabrina): el botón «Previsualizar» abre el marco; escribir en «Nombre del sitio» cambia la cabecera del marco sin guardar (POST al sitio, ninguno al CMS desde el navegador); elegir «Sin animación» pone `data-movimiento="sin-animacion"` en el contenedor del marco; «Celular» da un marco de 390x844; recargar sin guardar muestra lo guardado; «Guardar borrador» renueva el token del marco. Capturas en `.superpowers/sdd/capturas/aprobar-tarea-16b/` (no se versionan). Los 5 errores de consola del panel (HTML anidado en el layout raíz y la hidratación) están también en la pantalla de ingreso y no son de esta tarea.
- **Capturas (D80)**, base con `cms:seed`, el punto de partida `dd0c625` (`git worktree` fuera del repo) dos veces y la rama una, 1440 y 390 reales con movimiento reducido: ruido entre las bases 0 píxeles; la rama idéntica; `--veredicto` sale 0 a los dos anchos; los marcadores difieren (otro build). **Aprendizaje del procedimiento:** la primera construcción del punto de partida salió con otras fuentes de Google (la descarga había fallado y se repitió): las capturas daban 158 mil píxeles de diferencia solo en el texto. Hay que comparar los `.woff2` de `.next/static/media` de las dos construcciones antes de creerle a una diferencia; se reconstruyó y quedó idéntico.
- **Roturas a mano, cada una vista fallar y restaurada (16):** aceptar mensajes de cualquier origen (2 tests), hablarle a `*` (1), poblar sin filtrar por el cliente (3), tomar `id`, `clienta` y `molde` de lo enviado (1), sin tope del cuerpo en el CMS (2) y en el sitio (1), sin límite por persona (1), límite por dirección en lugar de por persona (1), dibujar la respuesta vieja (2), `frame-ancestors *` (3), el contenedor sin proveedor de movimiento (1) o sin las variables de la paleta (1), una página que existe con un token rechazado (1), la dirección en vivo con la vida de la pestaña (1) o sin mirar `sitio.ver` (2), la lectura del sitio con `overrideAccess: true` (6 en las dos rutas) y la cookie de sesión sin lista de `csrf` (3).
- **No se hizo:** una prueba en un navegador de que otro origen no puede mandar mensajes al marco (lo cubren los tests de `datosDelMensaje` y de `VistaEnVivo`, con eventos de otro origen) ni de que un sitio ajeno no puede enmarcar la página (se comprobó la cabecera, no el bloqueo del navegador); una paleta distinta de `sabrinaRosa` en la vista (no hay otra hasta la tarea 17; el test del contenedor usa la que hay y cubrirá `sabrinaAlternativa` cuando tenga valores); el reintento de un pedido que falló.
- **Se tocaron:** ninguna base fuera de `axs_verif_vivo16b` (borrada), ni los puertos 3001, 3002, 4001 y 4002, ni los contenedores `axs-vista-previa-*`. Los procesos de 3101 y 3102, el `git worktree`, `.playwright-mcp` y las carpetas temporales se borraron; `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó. Ninguna dependencia nueva.

## D92: Ronda 1 de la tarea 16b: lo que el molde no ofrece no rompe la vista, y los archivos siguen el acceso de la persona (2026-12-17)

Precisa D91. La revisión halló el aislamiento sólido y dos puntos importantes.

- **I1: la vista al costado no recibe lo que el molde no ofrece.** El panel le muestra a quien edita todas las claves del catálogo (la paleta `sabrinaAlternativa`, la variante `abierta` de las preguntas) y guardarlas se rechaza por la regla 1, pero la vista las recibe sin guardar: el sitio lanzaba al dibujar (una paleta sin valores, una variante sin componente) y el marco quedaba muerto hasta recargar el editor. Ahora, en el armado en vivo del CMS (`aplicarLaOfertaDelMolde`, que usa la misma `reglaDelMolde` de cada guardado, exportada), una paleta o un estilo de animación que el molde no lista **conserva el valor guardado** y una sección de un tipo o con una variante que no lista **se deja afuera**; cada cosa se nombra en `avisos` con el mensaje de la regla («Esa paleta no está disponible para este sitio.», «Esa variante no está disponible para «<etiqueta>».», ««<etiqueta>» no se puede usar en este sitio.», «Ese estilo de animación no está disponible para este sitio.»). Se aplica antes de buscar los archivos, así las rutas de los avisos de archivos son las de las secciones que sí se dibujan. Lo que todavía no se eligió (`null`) no cuenta. Segunda barrera, en el navegador: `VistaEnVivo` envuelve el dibujo en un límite de errores (`DibujoSeguro`): si `dibujar` falla con un contenido, deja lo último que dibujó bien, sigue escuchando y el siguiente mensaje se dibuja; si falla lo primero que se dibuja, el error sigue de largo. Tests: integración (paleta, estilo con `conElEstiloFueraDelMolde`, variante, tipo con `conElTipoFueraDelMolde`, control con lo que sí ofrece, rutas de archivos tras sacar una sección), unitarios de `aplicarLaOfertaDelMolde` y happy-dom con un `dibujar` que lanza una vez.
- **I2 (decidido por Axs el 2026-12-17, a confirmar por Fabricio; reemplaza lo que dice DP26 y la línea de D91 sobre `overrideAccess: true`):** los archivos de la vista al costado se leen con el acceso de la persona (`overrideAccess: false` y su petición), con la cláusula del cliente en el `where` (dos barreras, como D88 para la pestaña). Si la regla de lectura niega con `Forbidden` cuenta como «no se encontró» y cae en el mismo aviso que un id desconocido. Con eso, quien tiene `sitio.ver` y no tiene `fotos.ver` o `videos.ver` no recibe un archivo de su cliente por esta vía ni puede recorrer la biblioteca por id. Tests: una persona con `sitio.ver` sin `fotos.ver` manda la foto de su cliente y recibe el mismo aviso que con un id desconocido (y lo mismo con un video); con `fotos.ver` la recibe. Visto fallar con `overrideAccess: true`.
- **Menor 1:** `direccionDeLaVistaEnVivo` toma de `doc` solo el `id` (Payload arma ese `data` con el estado del formulario del navegador), lee el sitio de la base con el acceso de la persona y de ahí saca el cliente. Un id de otro cliente, o uno que no existe, no da dirección; un `clienta` falso no cambia nada. Se corrigió el texto que decía «es de ese sitio» (el token es siempre de un sitio que esa persona puede leer).
- **Menor 2:** `sin-animacion` en CSS ya no gana sobre un proveedor más cercano de otro estilo. Cada selector del par excluye lo que está dentro de un proveedor de otro estilo (`*:not([data-movimiento]:not([data-movimiento="sin-animacion"]) *)`, con el pseudoelemento al final). El test de pares (`movimiento.test.ts`) ahora exige el selector con alcance, y comprobé el efecto en Chromium con una página mínima: dentro de `suave` anidado en `sin-animacion` la transición vale 1 s, y fuera 0 s. Límite: un `sin-animacion` anidado dos niveles adentro de un `suave` también queda con movimiento (no hay tres niveles en el sitio: el layout y la vista al costado son dos). Lenis de afuera sigue siendo el estilo guardado (D91).
- **Menor 3:** el 429 del CMS conserva `Retry-After` hasta el navegador (`ErrorCms.reintentarEnSegundos`, el POST del sitio lo repite en su respuesta, y `pedirElContenidoEnVivo` lanza `DemasiadosPedidos` con los segundos o con 5 si no vienen). `VistaEnVivo` reintenta **una vez** con los últimos datos cuando pasa ese tiempo (como mucho 60 s), y no lo hace si antes llegaron datos nuevos, si se desmontó o si el error es otro. Si el reintento también falla, queda lo último.
- **Menor 4:** el test «un token de vida larga vale hasta que vence y no antes» ya no promete nada de la pestaña (el token de la pestaña tiene sus tests en `token.test.ts`).
- **No se hizo, a conciencia:** el aviso con «este sitio» entre comillas para una ruta sin lugar (menor 5: ningún campo llega ahí hoy); la nota sobre `Buffer` en `@axs/cms-client` (menor 6: es código de servidor y el paquete no corre en un borde); para el token en el registro de accesos (menor 7) queda anotado para el despliegue: no registrar las cadenas de consulta de `/vista-previa/*`.

## D93: Ronda 2 de la tarea 16b: el alcance del CSS de `sin-animacion` (2026-12-17)

Corrige el menor 2 de D92. El selector de D92 excluía lo que está dentro de **cualquier** proveedor de otro estilo, también el que envuelve al de `sin-animacion`: con el estilo guardado en `suave` (el de siempre) y el borrador en `sin-animacion`, la vista al costado conservaba el movimiento de CSS. Ahora cada selector del par es `[data-movimiento="sin-animacion"] *:not([data-movimiento="sin-animacion"] [data-movimiento]:not([data-movimiento="sin-animacion"]) *)` (y sus `::before` y `::after`): excluye solo lo que está dentro de un proveedor de otro estilo que a su vez está dentro de uno de `sin-animacion`. `movimiento.test.ts` exige ese selector. Comprobado en Chromium (`chromium_headless_shell` de la caché de Playwright, con la regla real de `globals.css` y una transición de 1 s en todo; pagina fuera del repo), duración de la transición del `<p>`, de su `::before` y de su `::after`:

| Anidado | Transición | Resultado |
|---|---|---|
| `sin-animacion` > `suave` > `p` | 1 s | con movimiento (gana el más cercano) |
| `suave` > `sin-animacion` > `p` | 0 s | sin movimiento (el caso que D92 rompía) |
| solo `sin-animacion` > `p` | 0 s | sin movimiento |
| solo `suave` > `p` | 1 s | con movimiento |

El límite de D92 («dos niveles») queda en tres niveles alternados: `sin-animacion` > `suave` > `sin-animacion` > `p` queda con movimiento (1 s; con CSS de descendientes no se puede decir «el más cercano» sin una clase por nivel). El sitio tiene dos proveedores anidados como mucho (el layout y la vista al costado).

## D94: Lo que la tarea 17 resolvió en las preguntas abiertas y la paleta alternativa (2026-12-17)

Delegadas, a revisar por Fabricio con las capturas (D41). Lo publicado se ve igual: capturas idénticas píxel a píxel al punto de partida (abajo). Ejecuta DP2 para `abierta` y `sabrinaAlternativa`.

- **DP2 ejecutada:** el molde de Sabrina lista `faq: ["acordeon", "abierta"]` y `paletas: ["sabrinaRosa", "sabrinaAlternativa"]` recién con el componente registrado y la paleta con valores. No hace falta migración: las claves estaban en los tipos enumerados desde la tarea 4. El panel ya las mostraba (lista las claves del catálogo); ahora guardarlas pasa la regla 1, la vista al costado (`aplicarLaOfertaDelMolde`) las deja llegar y el sitio las dibuja, en la pestaña y al costado, porque `REGISTRO_DE_SABRINA` combina el registro de catálogo.
- **La variante `abierta`** (`packages/secciones/src/catalogo/faq/Abierta.tsx`, familia `preguntas`): todas las respuestas a la vista, sin botones ni estado. En escritorio, el título a la izquierda (5 de 12 columnas) y quieto mientras se leen las respuestas (`position: sticky`, no es animación: con `sin-animacion` también se queda); las preguntas a la derecha, en una lista de definición (`<dl>`, `<dt>`, `<dd>`) separada por líneas finas de `--borde-tenue`, sin tarjetas ni números. En mobile, una columna. Respuestas de hasta 62 caracteres de ancho, `text-wrap: pretty`; el título con `balance`. Es un componente de servidor (no lleva `"use client"`: no tiene estado), así no suma JavaScript a la portada. La grilla y el `sticky` van en un `<style href="axs-faq-abierta" precedence>`, el mismo recurso que «Sobre mí» (D85): los estilos en línea no admiten media queries y el paquete no importa CSS. Etiqueta del panel: queda «Abierta».
- **La paleta alternativa** (`PALETA_SABRINA_ALTERNATIVA`, escrita por su base con `armarPaleta`, D61): **frambuesa y cacao**. Los mismos dos colores de la marca con más carácter: el rosa pasa a ser el color de la página (`fondo` `#FEEEF0`, un rosado claro con matiz real, OKLCH L 0,96 C 0,018 H 9: fuera de la franja crema de las reglas anti-IA, sección 1), el acento es una frambuesa profunda (`#AE3E65`), los marrones son un cacao que tira al mismo rosa (los neutros teñidos hacia el matiz de la marca) y la banda de los pilares y el pie son vino y cacao. Las tarjetas siguen blancas para despegarse del fondo. Un solo acento: el rosa del texto chico (`#963055`) es el mismo matiz, apenas más oscuro. `tinteDeSombra` `#66383D` (sombras tintadas, nunca negras). `flechaFondo` es el fondo de la página con la transparencia de la rosa. Los valores se eligieron en OKLCH y se escriben en hexadecimal.
- **Contraste WCAG medido** (luminancia relativa de WCAG 2.1; el test exige 4,5:1 a `acentoTexto` y `textoSecundario` sobre `fondo` y `superficie` en cada paleta de cada molde):

| Par | Rosa | Frambuesa |
|---|---|---|
| `texto` sobre `fondo` | 15,03 | 14,56 |
| `textoSecundario` sobre `fondo` | 7,34 | 7,89 |
| `textoSecundario` sobre `superficie` | 7,69 | 8,86 |
| `acentoTexto` sobre `fondo` | 5,35 | 6,56 |
| `acentoTexto` sobre `superficie` | 5,60 | 7,37 |
| `textoTenue` sobre `fondo` | 4,65 | 5,34 |
| `textoTenue` sobre `superficie` | 4,87 | 6,00 |
| `textoTenue` sobre `fondoTenido` | 4,29 | 4,90 |
| `acentoTexto` sobre `fondoTenidoIntenso` | 4,73 | 5,66 |
| `textoSobreAcento` sobre `acento` (botones) | 2,58 | 5,71 |
| `acento` sobre `superficie` (números de «Cómo trabajo», nota de un pilar) | 2,58 | 5,71 |
| `bandaTexto` sobre `bandaFin` | 3,57 | 6,82 |
| `bandaTitulo` sobre `bandaFin` | 4,41 | 8,84 |
| `bandaAcento` sobre `bandaFin` | 3,66 | 6,77 |
| `pieTexto` sobre `pieFondo` | 7,22 | 8,61 |
| `pieTextoTenue` sobre `pieFondo` | 4,90 | 5,98 |
| `acentoSuave` sobre `pieFondo` | 11,83 | 11,37 |
| Marcas: `textoTenue` al 75 % sobre `fondoAlterno` (texto grande) | 2,93 | 3,22 |

  **Hallazgo sobre la rosa, sin tocar** (lo publicado no puede cambiar en este proyecto): el texto blanco de los botones sobre el acento da 2,58:1, la banda de los pilares hacia su final 3,57:1, `textoTenue` sobre los fondos teñidos 4,29:1 y los nombres de «Marcas» 2,93:1 (no llegan a 3:1 de texto grande). La frambuesa pasa todos. A decidir por Fabricio si la rosa se corrige en un cambio aparte (mueve píxeles de lo publicado).
- **Nombre en el panel, propuesta para Fabricio:** «Frambuesa» (`ETIQUETAS_DE_PALETA.sabrinaAlternativa`). «Alternativa» no decía cómo se ve (D59); el nombre de un color de todos los días sí, y al lado de «Rosa» se entiende cuál es la intensa. Alternativa, si prefiere describir las dos: «Rosa claro» y «Frambuesa».
- **Las pruebas de «fuera del molde» usan un molde de prueba** (paso 4 del plan): `conLaPaletaFueraDelMolde` y `conLaVarianteFueraDelMolde` en `tests/soporte/moldeSinTipo.ts`, con un ayudante común (`conOtroMolde`, armado con `armarMolde`) que también usa `conElEstiloFueraDelMolde`, como resolvió D87. Las usan los tests de la regla 1 (unitario e integración) y de la vista al costado (unitario e integración). Donde la prueba es de una paleta **sin valores** (el adaptador del contrato viejo, `paletaDe` del sitio y `paletaDelAcento` de la copia) se usa una clave inventada, porque hoy toda paleta del catálogo tiene valores. Tests nuevos de aceptación: un borrador se guarda con cada paleta y cada variante de preguntas (200), y la vista al costado deja llegar las dos sin avisos.
- **Lo que cambió en otros mensajes y tests por tener dos paletas:** el «detenido» de la copia ahora lista las dos (`sabrinaRosa (#D98BA0), sabrinaAlternativa (#AE3E65)`), y un test ata que cada paleta del molde tiene su propio acento (si dos lo compartieran, la copia no sabría cuál elegir). El adaptador del contrato viejo con la alternativa da su acento y su acento suave (test). `vistaPreviaDeLaPagina.test.tsx` deja de simular una paleta: usa la real.
- **Tests nuevos del plan:** `la vista en vivo con sabrinaAlternativa lleva sus variables` (sitio), `la variante abierta muestra todas las respuestas` (paquete, y la plegada no las muestra al abrir), `cada sección de cada molde se arma con cada paleta de su molde` (en el paquete para las de catálogo; en el sitio, `registro.test.ts`, para todo `REGISTRO_DE_SABRINA`: cada variable CSS que pide el HTML de cada sección la define la paleta o el sitio) y `el contraste del texto chico pasa AA en cada paleta`. Además, la prueba de cada sección de catálogo corre por cada variante del catálogo, no solo por la del contenido de referencia.
- **Capturas (D80)**, base `axs_verif_t17` con `cms:seed`, CMS en 3101, el punto de partida `4fc7b4e` (`git worktree` fuera del repo, su `pnpm install --frozen-lockfile --offline` y su `next build`) dos veces y la rama dos veces en 3102, 1440 y 390 reales con movimiento reducido: ruido entre las bases 0 píxeles, las dos de la rama idénticas a la primera base, `--veredicto` sale 0 a los dos anchos. Marcadores: bases 3 secciones con `id` y huella `8da28142f3a7`, rama 12 y `a9f0e6849395`. Los `.woff2` de los dos builds son los mismos (D91). En `.superpowers/sdd/capturas/tarea-17/`.
- **Capturas para aprobar:** con la misma base, cambiando la paleta y la variante de las preguntas del sitio publicado por SQL y esperando la revalidación (60 s), las cuatro combinaciones a 1440 y 390, con movimiento reducido y sin él (`--movimiento`): `.superpowers/sdd/capturas/aprobar-tarea-17/{rosa,frambuesa}-{acordeon,abierta}[-con-movimiento]/` (no se versionan).
- **Roturas a mano, cada una vista fallar y restaurada:** un token de la base que falta en la alternativa (uno que otros derivan, `acentoTexto`: 6 archivos del paquete no cargan, «La base "acentoTexto" tiene que ser...»; uno que no, `pieTextoTenue`: `los valores son colores válidos` en el paquete y la vista en vivo en el sitio); la variante sin registrar (5 tests del paquete y 3 del sitio); el `acentoTexto` de la alternativa claro (`#D98BA0`: el test de contraste da 2,29:1 y 2,58:1). Antes de cambiar el molde, los 4 tests de aceptación del CMS fallaban; con el molde cambiado y sin valores, fallaban el contraste y «cada paleta de cada molde tiene valores» con «sabrinaAlternativa no tiene valores».
- **Se tocaron:** ninguna base fuera de `axs_verif_t17` (borrada), ni los puertos 3001, 3002, 4001 y 4002, ni los contenedores `axs-vista-previa-*`. Los procesos de 3101 y 3102, el `git worktree` y las carpetas temporales se borraron; `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó. Ninguna dependencia nueva.

## D95: Corrección de D94 y seguimiento de accesibilidad de la paleta rosa (2026-12-17)

- **«Marcas» no pasa en ninguna paleta.** `Franja.tsx` pinta `--texto-tenue` con opacidad 0,75: compuesto da 3,11:1 en la frambuesa (no 3,22) y 2,86:1 en la rosa (no 2,93). A 390 px el texto mide 22 px, que no es texto grande, así que corresponde 4,5:1 y fallan las dos. No se arregla desde la paleta: la causa es la opacidad del componente. D94 decía que la frambuesa pasaba todo; no es así en ese punto.
- **Seguimiento propuesto para Fabricio, fuera de este proyecto** (cambia lo publicado): la paleta rosa de hoy tiene el blanco sobre el acento a 2,58:1 en todos los botones principales («Trabajemos juntas», «Enviar mensaje», «Charlemos» y el flotante), la banda de pilares a 3,57:1, `textoTenue` sobre los fondos teñidos a 4,29:1 y «Marcas». Además `Pack.tsx` tiene un borde lateral de color, prohibido por el skill de diseño. Se juntan en un cambio aparte, con capturas de antes y después.

## D96: Lo que la tarea 17b resolvió en las paletas y los íconos que se eligen viéndolos (2026-12-17)

Delegadas, a revisar por Fabricio con las capturas (D41). Parte 2 del panel por espacios. Lo publicado de Sabrina no cambia (solo suma una variable CSS que ninguna sección publicada usa, abajo).

- **Cómo se registran.** `paleta` (`secciones/ajustes.ts`) y todo `campoIcono` (`secciones/bloques/comunes.ts`: propósito, pilares, «También organizo» de experiencias y `pie.enlaces`, DP25) siguen siendo `select` con sus mismas opciones y su tipo enumerado; solo suman `admin.components.Field` con la ruta del componente (`/src/panel/campos/ElegirPaleta#ElegirPaleta`, `ElegirIcono#ElegirIcono`). El mapa de importaciones se regeneró con `payload generate:importmap` contra `axs_verif_t17b`. Lo que se guarda no cambia: la clave de la paleta y el nombre del ícono.
- **Contenedor y presentación**, como la tabla de permisos: `ElegirPaleta` y `ElegirIcono` (cliente, `useField` con `potentiallyStalePath`, que sigue a la fila cuando se reordena una lista; `FieldError` y `FieldDescription` de Payload) y `GrupoDePaletas` y `GrillaDeIconos`, que solo dibujan y se prueban sin navegador (`elegir-paleta-e-icono.test.ts`). Lo puro está en `panel/campos/opcionesVisuales.ts` (`paletasParaElegir`, `iconosParaElegir`, `buscarIconos`, `llevaBuscador`, `UMBRAL_DEL_BUSCADOR = 24`).
- **Radios nativos.** Cada opción es un `<input type="radio">` invisible del tamaño de su caja, con el `name` del camino del campo (único aunque haya un ícono por pilar), dentro de un `fieldset` con su `legend`. Tab entra al grupo y las flechas cambian la opción (comprobado en Chromium a 1280 y 390: Tab cae en la elegida, la flecha mueve y marca). El foco se ve en la caja con el anillo del panel. La elegida se distingue por la forma (borde de 2 px y el tilde en la paleta; borde y fondo del acento en el ícono), no solo por el color; en colores forzados el borde toma `Highlight`.
- **Leerse sin ver el color.** La paleta se nombra con su etiqueta (`ETIQUETAS_DE_PALETA`: «Rosa», «Frambuesa»), que es el texto del radio; las tres muestras (`acento`, `acentoSuave`, `fondo`) son decoración (`aria-hidden`) con un borde fino que deja ver la clara sobre el blanco. Cada ícono tiene un nombre en castellano (`TEXTOS_DEL_PANEL.axs.elegir.nombresDeIconos`, decisión mía: «Corazón», «Cámara de video», «Lamparita»): es su nombre accesible, su `title` y lo que encuentra el buscador, y debajo de la leyenda se lee «Elegido: <nombre>». Un ícono nuevo en `ICONOS` sin su nombre no compila (`Record<Icono, string>` en `opcionesVisuales.ts`). **Diferencia con el plan:** `iconosParaElegir()` devuelve además `etiqueta` (el plan pedía `{ nombre, clase }`): hace falta para nombrar y buscar.
- **El buscador** (49 íconos, más de 24) busca por el nombre en castellano o por la clave de Phosphor, sin mirar tildes ni mayúsculas. Enter en el buscador no hace nada: enviaría el formulario de Payload (comprobado: la cantidad de versiones no cambió). Sin coincidencias, «Ningún ícono se llama así. Probá con otra palabra.». En solo lectura no hay buscador y los radios están deshabilitados.
- **El alto de la grilla de íconos (decisión mía).** Con el campo ancho entran todos en cuatro filas. Con el campo angosto (un celular, o el editor con la vista al costado abierta, donde el formulario de un pilar mide unos 245 px y la lista ocupaba 17 filas) la grilla tiene el alto de cuatro filas y media y se recorre adentro (`overscroll-behavior: contain`); al abrir se desplaza (solo ella, no la página) hasta el elegido. A 390 px los botones bajan a 48 px (más de 44 de blanco para el dedo).
- **Sin molde no hay paletas:** `paletasParaElegir` da `[]` y el grupo dice «Elegí primero el molde del sitio: las paletas salen de ahí.». El componente lee `molde` del formulario (la clienta lo puede leer, no cambiar), así que al crear un sitio las paletas aparecen al elegir el molde. Una paleta del molde sin valores queda afuera (no se puede mostrar).
- **El navegador no recibe Zod.** `opcionesVisuales.ts` importa las rutas livianas: `@axs/cms-client/claves`, `@axs/secciones/paletas` y una ruta nueva, **`@axs/cms-client/moldes`** (`src/catalogo/moldes.ts`, que no importa Zod), porque `MOLDES` solo estaba en la entrada completa. `importaciones-del-cliente.test.ts` ahora sigue las importaciones también dentro de los paquetes del workspace (`@axs/*`, por los `exports` de su `package.json`) y prohíbe `zod` además de `payload`; un test fija que ve Zod detrás de `@axs/cms-client` y no detrás de las tres rutas livianas. En el build del CMS los selectores quedaron en el chunk grande del panel de Payload (1,14 MB, 360 KB comprimidos) y ningún archivo estático del panel contiene `ZodError`.
- **Textos** en `TEXTOS_DEL_PANEL.axs.elegir`: «Elegí la paleta de tu sitio», «Todas están pensadas para tu diseño, así que cualquiera va a quedar bien.» (la de la maqueta), «Buscar un ícono», «Elegido: {{icono}}», el aviso sin molde y el sin resultados. La etiqueta del campo («Paleta de colores») queda para los mensajes y las versiones; el grupo muestra la leyenda de la maqueta. El asterisco de obligatorio de la leyenda copia el de Payload (que solo lo pinta en un `label`).
- **De la revisión de la tarea 17:** el `sticky` de «Preguntas abiertas» (`Abierta.tsx`) pasa a `top: var(--alto-de-cabecera, 7.5rem)`; `--alto-de-cabecera` entra en `TOKENS_QUE_PONE_EL_SITIO`, con `RESPALDO_DEL_ALTO_DE_CABECERA = "7.5rem"` y el punto 6 del README del paquete; un test del paquete exige que cada uso lleve ese respaldo y el del sitio que Sabrina lo defina en `:root` con ese valor (`globals.css`, `--alto-de-cabecera: 7.5rem`: el mismo lugar de hoy). Se corrigió el comentario de `DEL_SITIO` en `registro.test.ts` del sitio (toma toda variable de `globals.css`, no solo las de `:root`). No se corrió la comparación de capturas del sitio publicado: ninguna sección publicada usa la variable nueva y el valor es el que estaba escrito.
- **Verificado en un navegador** (build de producción del CMS en 3101 con `PAYLOAD_SERVER_URL=http://localhost:3101` y `URL_BASE_DE_VISTA_PREVIA`, el sitio en 3102 con `URL_DEL_PANEL`, base `axs_verif_t17b` con `cms:seed`, `permisos:adoptar` y una Titular de Sabrina creada por la API; Chromium de Playwright 1.59.1 con viewport exacto y movimiento reducido): los nueve campos de ícono del sitio de Sabrina usan la grilla; elegir «Frambuesa» con la vista al costado abierta cambia los colores del marco sin guardar; «Guardar borrador» guarda `sabrinaAlternativa` y el ícono elegido de un pilar. Los errores de hidratación de React (#418) de la consola salen también en la pantalla de ingreso (D91): no son de esta tarea. Payload dibuja los campos de una fila recién cuando entran en pantalla: para capturarlos hay que bajar la página entera antes. Capturas en `.superpowers/sdd/capturas/tarea-17b/` (no se versionan).
- **Roturas a mano, cada una vista fallar y restaurada:** ofrecer las paletas del catálogo y no las del molde (1 test), un ícono que no está en Phosphor (1), `ElegirIcono` importando `payload` (1), `opcionesVisuales.ts` importando la entrada completa de `@axs/cms-client` (3 componentes), un ícono sin nombre accesible (1), las muestras sin `aria-hidden` (1), el buscador siempre (1), el buscador que mira tildes (1), `Abierta` sin respaldo (1), Sabrina sin `--alto-de-cabecera` (2).
- **No se hizo:** `PRODUCT.md` del panel (el skill de diseño lo pide y no existe; el contexto salió de la maqueta, `panel.css` y las reglas anti-IA); la prueba con un lector de pantalla real; mostrar una paleta guardada que el molde ya no ofrece (queda sin marcar y la regla 1 rechaza el guardado). Ninguna dependencia nueva.

## D97: Lo que la tarea 17c resolvió en el editor del sitio en pestañas y los atajos del resumen (2026-12-17)

Delegadas, a revisar por Fabricio con las capturas (D41). Parte 2 del panel por espacios. Ejecuta DP28. Lo publicado de Sabrina no cambia (ningún archivo del sitio ni del paquete de secciones se tocó).

- **DP28 ejecutada, con la propuesta de pestañas por parte del documento** (ruling del preflight, P1): «Secciones» (`secciones`), «Contacto y enlaces» (`datosDeContacto`, `cabecera`, `pie`, `botonFlotante`), «Colores y movimiento» (`paleta`, `estiloDeAnimacion`), «Bandera» y «Buscadores» (`seo`), en un `tabs` sin `name`. `clienta`, `molde` y `nombre` quedan arriba. **La forma del dato no cambia:** `payload migrate:create` contra una base `axs_verif_*` migrada dice «No schema changes detected» (no se creó archivo) y `payload generate:types` da las mismas líneas que antes, en otro orden (las secciones ahora van primero): comparadas ordenadas, idénticas. Se commitea el `payload-types.ts` regenerado. Los campos se ubican por nombre en `Sitios.ts` (`CAMPOS_DE_CADA_PARTE`); un ajuste nuevo de `CAMPOS_DE_AJUSTES` sin lugar en el editor hace fallar el arranque, y un test exige que fuera de las pestañas solo queden `clienta`, `molde` y `nombre`. `CAMPOS_DE_AJUSTES` sigue plano: la vista al costado (`enVivo.ts`) no cambió.
- **El orden de los campos cambió y con él el orden de algunas listas.** Los incumplimientos de cada guardado, los de forma y las rutas de archivos en uso salen en el orden de la configuración: ahora las secciones antes que los ajustes, y «Contacto y enlaces» antes que «Bandera». Cuatro tests fijaban el orden viejo y se actualizaron (sin cambiar qué se detecta). «en uso en …» de la biblioteca ya ordenaba secciones primero.
- **Lo que recorre la configuración entra a las pestañas.** `recorrerCampos` y `rutasDeArchivo` ya lo hacían. `lugarDe` (el «en «<grupo>»» de los avisos de la vista previa) buscaba el grupo solo en el primer nivel y dejó de encontrarlo: ahora usa `camposDeArriba` (nuevo, en `reglas/recorrer.ts`: sube lo que está en pestañas sin nombre, filas y plegables). `recorrer` saltea los campos `ui` (no guardan nada). En los tests, `listasDe` de `reglasDePublicacion.test.ts` (Task 7 review) y `arraysDe` de `etiquetas-de-arrays.test.ts` entran a las pestañas; el segundo pasaba en verde sin ver `pie.enlaces` y ahora exige encontrarla. `sitios.test.ts` busca `clienta`, `molde` y `secciones` con `camposDeArriba`.
- **Una sola fuente para «Buscadores» y «Bandera».** Los nombres de las partes viven en `TEXTOS_DEL_PANEL.axs.editor.partes`; la pestaña, la etiqueta del grupo `seo` (antes «Buscadores y redes») y la línea «en uso en Buscadores» de la biblioteca leen de ahí. Cambia un aviso de la vista previa: «Falta completar «Título» en «Buscadores».» (test actualizado).
- **Cómo se elige una pestaña desde el código (confirmado en Payload 3.93.0).** `Tabs` guarda la elegida en las preferencias del documento, `fields["_index-<lugar>"].tabIndex` para un `tabs` sin nombre, y la lee una sola vez, al dibujarse, con `getPreference` (`@payloadcms/ui/dist/fields/Tabs/index.js:76-126`); no hay una prop ni una consulta para elegirla. `setPreference` sin mezclar escribe en la memoria de las preferencias en el momento, antes de su `await` (`providers/Preferences/index.js:72-79`). `AbrirLaParte` (cliente) lo usa en un `useLayoutEffect`, que corre antes que los efectos de `Tabs`, dibujado en la misma pasada (el mismo `RenderFields`). No toca el DOM de Payload. Necesita las preferencias completas del documento para no perder las filas plegadas: Payload se las pasa a un componente de servidor de un campo (`serverProps.preferences`, `forms/fieldSchemasToFormState/renderField.js:63-81`), no a uno de cliente. **Diferencia con el plan:** en lugar de dos campos `ui`, uno solo, `arribaDeLasPestanas`, justo arriba de las pestañas, con el componente de servidor `ArribaDeLasPestanas` (en `AvisoDelEspacioDelSitio.tsx`), que dibuja el aviso del espacio si hace falta y `AbrirLaParte`, que dibuja «Elegí una parte, cambiá lo que quieras y guardá.» y abre la parte pedida. Después de abrirla saca `?parte=` de la dirección (`history.replaceState`), así recargar no la vuelve a forzar. Comprobado en el navegador: `?parte=colores` y `?parte=bandera` abren su pestaña, y la elegida queda en las preferencias.
- **El encabezado de la maqueta («Mi sitio» o «Sitio de <cliente>»):** el título de la edición en Payload 3.93.0 es el del documento (`useAsTitle`, el nombre del sitio) y `DocumentTitleProvider` lo vuelve a calcular en cada cambio de datos (`providers/DocumentTitle/index.js`): cambiarlo pide tocar la vista de Payload. Queda el nombre del sitio como título y la línea de la maqueta arriba de las pestañas.
- **El cajón de elegir una foto aplica el `baseFilter` del espacio (confirmado):** `render-list` arma la lista con `renderListView` (`@payloadcms/next/dist/views/List/index.js:115-124`), que combina el filtro del campo (`filterOptions`, el cliente del sitio, `ListDrawer/DrawerContent.js:86-92`) con el del espacio. Por eso el aviso hace falta. Comprobado en el navegador como el Dueño de Axs en «Buscadores», «Elegir de los existentes»: desde el espacio de otro cliente, «No hay resultados»; desde el espacio Axs y desde el de Sabrina, las fotos de Sabrina. **Hallazgo:** desde el espacio Axs el cajón sí muestra las fotos del cliente del sitio (no filtra por espacio); el aviso sigue ahí como pide la interfaz del plan (`hayQueAvisarDelEspacio` da `true` desde Axs), porque lo que se sube desde el cajón toma el cliente del espacio, que en Axs no hay. A confirmar por Fabricio si desde Axs se quita. Sin espacio no avisa (no hay a cuál pasar). El botón «Pasar al espacio de <cliente>» guarda la preferencia con `cambiarDeEspacio` y recarga el editor; comprobado: el aviso desaparece y el menú queda en el espacio de Sabrina.
- **La fila de cada sección** (`FilaDeSeccion`, `admin.components.Label` de todos los bloques, puesto en `bloqueDe`): lee la fila del formulario con `useRowLabel` (lo que se cambia sin guardar se ve enseguida), muestra la primera foto (`primeraFotoEn`, la misma lectura que la tarjeta del resumen, que se movió a `editorDelSitio.ts`) pedida a `/api/medios/<id>` con la sesión de quien mira (sin `fotos.ver`, el ícono), o el ícono del tipo (`ICONOS_DE_TIPO`, decisión mía, como los plegables de la maqueta), y el nombre con «(oculta)». Una sección oculta se ve atenuada. La presentación (`VistaDeLaFila`) va aparte, sin `@payloadcms/ui`, para probarla sin navegador. **Decisión mía:** las secciones abren plegadas (`initCollapsed`), así la lista se lee como la de la maqueta; Payload recuerda las que la persona deja abiertas.
- **La vista al costado se abre sola (ruling del preflight, P4):** Payload 3.93.0 tiene `livePreview.openByDefault` (`payload/dist/config/types.d.ts:93-99`; `@payloadcms/next/dist/views/Document/index.js:354`): abre la vista la primera vez y desde que la persona la cierra o la abre manda lo que eligió. Reemplaza la línea de D91 «`openByDefault` queda apagado». **Dos ajustes de CSS a la vista de Payload, no a su código:** hasta 1024 px Payload le da al sitio todo el ancho y el formulario queda sin lugar (`.live-preview-window` al 100 % en `mid-break`): ahí el formulario va primero y el sitio debajo, a 85 % del alto; desde 1025 px el formulario usa el 48 % (Payload deja el 40 %, menos de 300 px de campos con el menú abierto).
- **Diseño (skill de diseño, registro `product`, la maqueta):** las pestañas de Payload pintadas como las de la maqueta (`.pestanas`: el nombre apagado entero, sin la opacidad 0,5 de Payload que dejaba el texto bajo 4,5:1; la elegida en el acento, más gruesa y con una línea de 3 px; error en el color de alerta). **Decisión mía:** cuando no entran en una línea (con el sitio al costado, en un celular) bajan a una segunda en lugar de deslizarse de costado como en la maqueta: deslizadas, la parte que abre un atajo quedaba fuera de la vista (se vio en la captura de «Bandera»). La descripción de cada pestaña dice qué hay adentro; el título repetido «Secciones» de la lista queda solo para lectores de pantalla. El aviso del espacio es el `.aviso` de la maqueta con la acción a la derecha.
- **Los atajos** (`atajosDelSitio`, `atajoDeSubir`): «Cambiar la portada» y «Ordenar las secciones» abren «Secciones», «Actualizar WhatsApp y enlaces» abre «Contacto y enlaces», «Cambiar los colores» abre «Colores y movimiento», y «Subir fotos» va a la biblioteca. El resumen los ofrece con `sitio.editar` (y el sitio visible); sin él, solo «Subir fotos» si puede subir. **Cambio:** «Subir fotos» se ofrecía solo con `fotos.subir`; ahora también con `videos.subir`, como pide el plan y como el buscador. Las descripciones no dicen «tu» (las ve también Axs en el espacio del cliente). El buscador los suma como acciones con `sitio.editar` (`AccionesDelBuscador.editarSitio`) y solo si el sitio está en el menú; el de subir no se repite: queda «Subir fotos o videos».
- **De la revisión de la tarea 17b, arreglado acá:** la grilla de íconos se posiciona en el elegido la primera vez que tiene alto (`alHacerseVisible` con `ResizeObserver`: una fila plegada se dibuja con alto cero); comprobado en el navegador al abrir «Lo que hago» con la vista al costado (el elegido queda a la vista dentro de la grilla). El buscador de íconos depende solo de `readOnly`: `disabled` (que vale mientras se guarda) solo deshabilita los radios (`deshabilitada`). El `role="status"` de la búsqueda queda siempre en la página, vacío mientras hay resultados. Una paleta guardada que el molde ya no ofrece (`paletaRetirada`) se ve al final, marcada y deshabilitada, con «Ya no está disponible: elegí otra.».
- **Restaurar una versión (Task 7 review):** el botón «Restaurar esta versión» de Payload 3.93.0 no ofrece «restaurar como borrador» para una versión en borrador y manda `?draft=false` (`@payloadcms/next/dist/views/Version/Restore/index.js:46,53`), y la vista de versiones no tiene dónde cambiar ese botón. Como desde D70 eso se rechaza para toda persona, nadie podía restaurar un borrador desde el panel. **Decidido por Axs el 2026-12-17, a confirmar por Fabricio:** `sitios` tiene su propio `POST /versions/:id` (`secciones/restaurarVersion.ts`, antes que el de Payload en la lista de la colección), igual al de Payload salvo que **una versión en borrador se restaura siempre como borrador**: solo escribe una versión nueva y no toca lo publicado. El acceso es el mismo (para una versión en borrador Payload autoriza `draft` con y sin el modo, `restoreVersion.js:63-84`). La API local sigue rechazándolo (D70, test `(f)`). Cambian dos tests `(d)` de `efecto-de-publicar.test.ts` (de 400 a 200 con efecto `ninguno`), con uno que manda `?draft=false` como el botón; uno nuevo en `sitios.test.ts` fija que otro cliente recibe la misma respuesta con y sin el modo. Comprobado en el navegador como la Editora: restaurar la versión 2 (borrador) desde su vista crea la versión 5 en borrador y el sitio sigue publicado. Una versión publicada sigue igual: sin el modo publica (pide `sitio.publicar`).
- **Hallazgo y arreglo: restaurar como borrador le sacaba el cliente al sitio.** Al restaurar, el acceso de campo de `clienta` y `molde` (solo Axs) los quita de lo que se restaura y Payload 3.93.0 no los vuelve a completar (`fields/hooks/beforeValidate/promise.js:219-240`, por `req.context.isRestoringVersion`): la versión nueva quedaba con `clienta` y `molde` en `null`, y como las versiones se leen por `version.clienta`, el sitio desaparecía para su propio cliente («No se encontró el documento con ID 1» al abrir el editor y sin «Mi sitio» en el menú). Pasaba ya con «Restaurar como borrador» de Payload (`?draft=true`) para quien no es de Axs (visto en el navegador con la Editora) y el punto anterior lo habría hecho el camino de siempre. Arreglo: `conservarDuenoAlRestaurar` (`beforeChange` de `sitios`, antes de `soloAxsCambiaMoldeYClienta`) completa los dos con los del documento guardado solo cuando faltan; quien sí puede escribirlos restaura los de la versión, como antes. Test nuevo en `efecto-de-publicar.test.ts` (visto fallar con `expected null to be 1`). La base de verificación quedó con dos versiones sin cliente de antes del arreglo; después, restaurar como la Editora guarda el cliente.
- **«Volver a lo publicado» (Task 8 review):** `sitios` usa su propio estado de la barra de guardar (`admin.components.edit.Status`, `EstadoDelSitio`), igual al `Status` de Payload salvo que la acción se ofrece solo con `hasPublishPermission` (que Payload calcula con la regla de `update` y `_status: "published"`, es decir `sitio.publicar`) y que no lleva la raya larga entre el estado y la acción. Comprobado: con un perfil sin `sitio.publicar` no aparece; la Titular la ve y vuelve a «Publicado».
- **Textos:** todo en `TEXTOS_DEL_PANEL.axs.editor` (partes, descripciones de cada pestaña, introducción, «(oculta)», aviso del espacio, atajos) y `elegir.paleta.retirada`; `collapseAll` y `showAll` de Payload pasan a «Plegar todo» y «Abrir todo». Salieron `resumen.subirFotos`, `subirFotosDetalle` y `subirFotosDetalleDeAxs` (los reemplaza el atajo).
- **`apps/cms/PRODUCT.md`** (lo pide el skill de diseño; D96 lo dejó pendiente): registro `product`, las dos clases de personas, propósito, personalidad, anti-referencias, principios y accesibilidad, salido de la maqueta, `panel.css`, el modelo de negocio y las reglas anti-IA. Escrito sin la ronda de preguntas del skill: el despacho dio el contenido.
- **Hallazgo ajeno a la tarea, sin tocar:** la vista al costado da 404 al Dueño de Axs (en cualquier espacio): `GET /api/sitios/sabrina/contenido` con su token responde 401 («Vista previa no válida»), y con el de la Titular, 200. Este cambio no toca el token ni su lectura (`vistaPrevia/`, salvo el nombre del grupo en un aviso), así que viene de antes; queda para revisar si `sitioDeLaVistaPrevia` debe dejar pasar a Axs.
- **No se hizo:** la búsqueda en `modern-web-guidance` (el comando quedó denegado en este entorno); las pestañas de Payload son botones sin roles de pestaña (`role="tab"`, `aria-selected`) y la elegida se distingue por el color, el peso y la línea de 3 px: cambiarlo pide tocar su componente; la línea «Restaurar esta versión» de Payload, después de restaurar, puede volver a la lista y no al documento (lo hace su componente).

## D98: Ronda 1 de la tarea 17c: quien no publica sabe qué pasa con sus cambios, el sitio al pie en el celular y la vista del Dueño de Axs (2026-12-17)

Precisa D97. La revisión halló correctos el `POST /versions/:id` propio y `conservarDuenoAlRestaurar`, y un punto importante.

- **Quien edita sin poder publicar (Importante).** Con cambios sin publicar (estado «Modificado» o «Borrador») y sin `sitio.publicar`, la barra de guardar dice debajo del estado «Tus cambios quedan guardados. Los publica quien tiene permiso para publicar.» (`TEXTOS_DEL_PANEL.axs.editor.esperaPublicar`, `avisaQueEsperaPublicar` en `editorDelSitio.ts`, `EstadoDelSitio`). Sin eso, «Modificado» y solo «Guardar borrador» se leían como «no funcionó». Tests puros (lo dice y cuándo no) y captura con un perfil sin `sitio.publicar` (`sin-publicar-{1280,390}.png`).
- **El sitio al pie en el celular no estaba vacío.** Con la base nueva, a 390 px el marco mide 390 × 684, carga la página `/vista-previa/en-vivo` y dibuja el sitio (lo leí desde el marco: «Sabrina Báez, Charlemos, Formosa, Argentina…»), para la Titular y para el Dueño de Axs. El bloque blanco de las capturas es de la captura de página entera, que no dibuja un marco que está fuera de la ventana. Queda abierta por defecto también en el celular; las capturas a 390 suman `<nombre>-390-sitio-al-pie.png`, tomada con el marco a la vista.
- **La vista del Dueño de Axs (404 de D97).** Era la base de verificación, no el código: con una base `axs_verif_*` nueva, la vista al costado del Dueño desde el espacio de otro cliente dibuja el sitio (en el navegador, a 1280 y a 390). Test nuevo en `vista-en-vivo.test.ts`: la dirección que arma `livePreview.url` para `crearAdministradorAxs()` con el espacio de otro cliente elegido da un token con el que `GET /contenido` responde 200 con el sitio. Lo que D97 proponía (revisar `sitioDeLaVistaPrevia`) queda descartado.
- **Menores:**
  - El comentario de las pestañas vuelve a `CAMPOS_DE_CADA_PARTE`.
  - Test de que `conservarDuenoAlRestaurar` no completa nada fuera de una restauración.
  - Los dos tests `(d)` afirman que la tabla principal sigue con `_status: "published"`.
  - Las fotos de las filas se piden con `pedidoDeFotos` (`panel/campos/fotosDeLasFilas.ts`, para probarlo sin navegador), que guarda solo las que llegaron y lleva a la persona en la clave (tres tests).
  - El diálogo de volver a lo publicado en voseo y sin «documento» (`version.revertToPublished` «Volver a lo publicado», `confirmRevertToSaved` «¿Volver a lo publicado?», `aboutToRevertToPublished`, `reverting`). Solo `sitios` tiene versiones, así que el texto que nombra al sitio no aparece en otro lado.
  - El atajo de subir dice qué se puede subir: «Subir fotos», «Subir videos» o «Subir fotos o videos» (`atajoDeSubir(ruta, queSube)`; `atajosDelSitio` acepta además `{ fotos, videos }` en lugar de un booleano, que sigue valiendo como solo fotos).
- **Excepción de accesibilidad conocida (WCAG 4.1.2):** las pestañas del editor son el campo `tabs` de Payload 3.93.0, botones sin `role="tab"`, `tablist` ni `aria-selected`; un lector de pantalla no oye cuál está abierta. Arreglarlo pide reemplazar ese componente de Payload. Anotado en `apps/cms/PRODUCT.md`.
- **Para Fabricio, sin cambio:** el título de la edición sigue siendo el nombre del sitio y no «Mi sitio» (se aparta de la maqueta, D97); el aviso del espacio sigue desde Axs aunque desde ahí el cajón muestra las fotos del cliente; las pestañas bajan a una segunda línea con el sitio al costado a 1280; «Cambiar la portada» abre «Secciones» con las filas plegadas; la pestaña «API» y la barra de tamaños de la vista al costado de Payload siguen a la vista de la clienta (`admin.hideAPIURL`, para una tarea siguiente).

## D99: Lo que la tarea 18 resolvió en la bandera de descuento y el botón del pack (2026-12-17)

Delegadas, a revisar por Fabricio con las capturas (D41). Lo publicado se ve igual: sin bandera y sin botón del pack, las capturas son idénticas píxel a píxel al punto de partida (abajo).

- **DP7 ejecutada: se quitó la regla del botón del pack** (`reglaDelBotonDelPack` y `botonConDatos` de `secciones/reglas/publicacion.ts`, su caso «DP7» de `reglas-de-publicacion.test.ts` y su `describe` de `reglasDePublicacion.test.ts`). Tests nuevos, vistos fallar antes con «El botón del pack todavía no está disponible.»: `un pack con botón se publica` (integración: se publica y lo publicado guarda el botón) y, en el unitario, con texto y acción, con solo el texto, con solo la acción y sin botón. Se quitó también de la vista previa (sus avisos reusan las reglas de publicación). **Un botón a medio completar** (texto sin acción o al revés) se publica y no se dibuja: el armado lo deja en `null` (D71, sin cambios). Para que la clienta no lo descubra en el sitio, el grupo «Botón» del pack lleva una ayuda en el panel: «Es opcional: aparece debajo de la cita cuando le ponés el texto y elegís a dónde lleva.» (`TEXTOS_DEL_PANEL.axs.editor.botonDelPack`; `payload-types.ts` suma ese comentario, sin cambio de forma). No hace falta migración: el campo ya existía desde la tarea 4.
- **La bandera** (`Bandera`, `packages/secciones/src/basicos/Bandera.tsx`, exportada de `@axs/secciones/basicos`): una franja de lado a lado, en el flujo de la página, antes de la cabecera y después de `#top`, que la página dibuja solo si el contrato la trae (el CMS ya dejó afuera la vencida con `banderaVigente`, tarea 9: no hay una segunda regla de fechas). Texto en Mulish (la `--fuente-texto` del sitio) a 14 px, seminegrita, centrado, con `text-wrap: balance`; 12 px arriba y abajo (44 px de alto con un renglón: alcanza para el dedo). Con acción, la franja entera es un enlace (`atributosDeAccion`, es decir `enlaceDeAccion`: WhatsApp y los enlaces en otra pestaña, una sección en la misma) con el ícono de lo que hace al final del texto (`iconoDeAccion`: el de WhatsApp o una flecha, como los botones); al pasar el puntero o con el foco del teclado, el texto se subraya, y el foco lleva un contorno. Sin acción es un párrafo, sin ícono. Sin movimiento: se ve al cargar, arriba, y no hay nada que revelar. El ancho del renglón (130ch) deja entrar en un renglón a 1440 px el texto más largo que admite el panel (120 caracteres); en el celular baja a dos o tres renglones.
- **El color de la bandera: `--acento-texto` de fondo y `--texto-sobre-acento` de texto, no el acento.** Medido con WCAG 2.1: el blanco sobre `--acento-texto` da **5,60:1 en la rosa y 7,37:1 en la frambuesa**; sobre `--acento`, la rosa da 2,58:1 (D94, D95). `--acento-texto` es el mismo matiz del acento, apenas más oscuro (el rosa del texto chico): la página sigue con un solo acento y no hace falta un token nuevo en la paleta. Un test (`packages/secciones/tests/bandera.test.tsx`) lee las variables que pide el HTML de la franja y mide el contraste en cada paleta de cada molde, con acción y sin ella.
- **La cabecera se corre solo mientras la franja se ve, sin JavaScript.** Con bandera, la cabecera (`components/Header.tsx`) cuelga de un contenedor `position: sticky; top: 0; height: 0` que va justo después de la franja, y ella pasa de `fixed` a `absolute` dentro de él: mientras la franja se ve, el contenedor queda debajo; cuando la franja se va, se pega arriba y la cabecera queda donde siempre. No escucha el scroll ni usa `IntersectionObserver`. Medido en el navegador (con movimiento): a 1440 la franja mide 44 px y la cabecera está a 44 px de arriba, a 22 con la mitad de la franja bajada y a 0 en el pack; a 390, 64,6 px, 32,6 y 0 (con el texto de 75 caracteres en dos renglones). **Sin bandera, el HTML de la cabecera es el de antes, carácter por carácter:** un test lo compara con un archivo escrito con el código anterior a esta tarea (`sites/influencers/sabrina/tests/__snapshots__/antesDeLasSeccionesSinBandera.html`, lo que la página dibuja desde su raíz hasta `<main>`). Con bandera, al principio de la página la portada baja lo que mide la franja (44 a 85 px): su borde de abajo queda fuera de la primera pantalla hasta que se baja un poco. No se cambió la portada.
- **El botón de una acción** (`BotonDeAccion`, `packages/secciones/src/basicos/BotonDeAccion.tsx`): la forma de los botones de la portada (píldora, 15 px, seminegrita, `--radio-pill` con su respaldo). `principal`: lleno, con el ícono de lo que hace, sobre `--acento-texto` con `--texto-sobre-acento` y la `--sombra-acento` de siempre (mismo contraste que la franja). `secundario`: el de la portada, un borde fino sobre el velo de la superficie, `--texto-secundario` (7,08:1 a 8,86:1 sobre el fondo, el fondo alterno y la superficie, en las dos paletas), sin ícono. El foco del teclado lleva un contorno. **El pack usa `principal`, debajo de la cita** (el cierre del pack: qué incluye, una frase, y la acción).
- **Para Fabricio:** en la rosa, el botón del pack y la franja son de un rosa más profundo que los botones llenos de la portada, la cabecera y el contacto (que siguen en el acento con el blanco a 2,58:1, D95). Es el mismo matiz; la diferencia se nota en las capturas. Si el seguimiento de accesibilidad de D95 corrige el acento de la rosa, el botón y la franja pueden pasar a `--acento` sin otro cambio.
- **Los ayudantes de contraste** (`luminancia`, `contraste`) pasaron de `paletas.test.ts` a `tests/soporte/contraste.ts` del paquete: los usan los dos tests.
- **El navegador no recibe nada nuevo.** `Bandera`, `BotonDeAccion`, `Header`, `Pack` y `PaginaDelSitio` son componentes de servidor; los estados de puntero y foco van en un `<style href precedence>` (el recurso de «Sobre mí», D85). `pesoDeLaPagina.mjs`: el punto de partida `4fc7b4e` 7 archivos, 736,2 KB, 228,1 KB comprimidos; la rama 7 archivos, 739,6 KB, 229,0 KB, con la misma huella de scripts que la rama de la tarea 17 (`a9f0e6849395`, la del marcador de las capturas): esta tarea no suma JavaScript. 0 apariciones de `ZodError` e `invalid_type`.
- **Capturas (D80)**, base `axs_verif_t18` con `cms:seed`, CMS en 3101, el punto de partida `4fc7b4e` (`git worktree` fuera del repo, su `pnpm install --frozen-lockfile --offline` y su `next build`) dos veces y la rama dos veces en 3102, en la misma tanda, 1440 y 390 reales con movimiento reducido: ruido entre las bases 0 píxeles, las dos de la rama idénticas a la primera base, `--veredicto` sale 0 a los dos anchos. Marcadores: bases 3 secciones con `id` y huella `8da28142f3a7`, rama 12 y `a9f0e6849395`. En `.superpowers/sdd/capturas/tarea-18/`. **Aprendizaje del procedimiento (el mismo de D91):** la primera tanda dio 182122 píxeles de diferencia a 1440 y 159790 a 390, todos en el texto: el `.next/cache` del sitio de la rama guardaba fuentes de Google de una descarga vieja y el punto de partida, recién construido, las bajó de nuevo. Se borró el `.next` de la rama, se reconstruyó y los `.woff2` de los dos builds quedaron iguales: idéntico. Después del último ajuste de la franja (su ancho) se repitió la tanda entera con el build final, con el contenido de referencia restaurado: mismo resultado (`.superpowers/sdd/capturas/tarea-18-final/`).
- **Capturas para aprobar:** con la misma base, cambiando por SQL el sitio publicado (la paleta, la bandera y el botón del pack «Quiero el pack para mi local», que abre WhatsApp) y esperando la revalidación: con cada paleta, la bandera con acción («Hasta el viernes 19, el Pack de Contenido sale $38.500 en lugar de $46.000.», abre WhatsApp), sin acción («Del 23 al 27 de diciembre no tomo producciones nuevas. Las consultas las respondo desde el lunes 29.») y con el texto largo hasta su máximo (120 caracteres, lleva al pack). Por cada una, a 1440 y 390: arriba de todo, con la mitad de la franja bajada, en el pack (la cabecera ya arriba y el botón) con movimiento, y la página entera con movimiento reducido. En `.superpowers/sdd/capturas/aprobar-tarea-18/{rosa,frambuesa}-{con-accion,sin-accion,texto-largo}/` (no se versionan).
- **Roturas a mano, cada una vista fallar y restaurada:** la bandera vencida dibujada (`banderaVigente` sin cortar por la hora: 5 tests de la tarea 9, entre ellos «no se ve el 15 a las 00:00 de Argentina» y «una bandera vencida no llega»); la cabecera corrida sin bandera (2 tests, entre ellos el del HTML de antes); la cabecera fija con bandera (1); la página sin dibujar la franja (1); la franja con acción que no es enlace (1); la franja sobre `--acento` («sabrinaRosa: textoSobreAcento sobre acento: expected 2.576 to be greater than or equal to 4.5»); el principal sobre `--acento` (lo mismo); el secundario lleno y sin borde (1); el pack sin su botón (1); y la regla de DP7 de vuelta (3 tests del CMS).
- **Un descuido mío durante las capturas para aprobar, sin daño:** levanté el sitio de la rama con `next start` sin `CMS_URL` en la línea (solo lo tenía el build). Al revalidar, el cliente usó su dirección por omisión, `http://localhost:3001`, el CMS local de Fabricio: unos `GET /api/sitios/sabrina/contenido` respondieron 404 y el sitio siguió con lo que tenía. Solo lecturas, ninguna escritura. Se volvió a levantar con `CMS_URL=http://localhost:3101`. El sitio del punto de partida también corrió sin `CMS_URL` mientras se capturaba: sus capturas son las del build (las de la rama, que no pudo revalidar, dieron idénticas). Para quien siga: `next start` lleva `CMS_URL` en la misma línea.
- **Se tocaron:** ninguna base fuera de `axs_verif_t18` (borrada al terminar), los puertos 3101 y 3102 (los procesos se cortaron por su PID), el `git worktree` y las carpetas temporales (borrados); `apps/cms/next-env.d.ts` se restauró y `apps/cms/AGENTS.md` se quitó. Ninguna dependencia nueva, ninguna migración.

## D100: Lo que la tarea 18b resolvió en las miniaturas de los videos (2026-12-17)

Delegada, a revisar por Fabricio con las capturas (D41). **DP27 y D55 ejecutadas como estaban propuestas** (siguen esperando el visto bueno de Fabricio; la alternativa descartada es pedir una foto de portada al subir). El diseño (sección 16, «Miniaturas de los videos») y el plan coinciden; no hubo que elegir entre los dos.

- **El campo `miniatura` de `videos`**: texto opcional, `validate` con `esMiniaturaValida` (`panel/miniaturas.ts`, puro, sin Payload ni React: lo usan el servidor y los componentes) y el mensaje de la tabla, «La miniatura del video no es válida.». Constantes `ANCHO_DE_LA_MINIATURA = 320`, `LARGO_MAXIMO_DE_LA_MINIATURA = 60000` (prefijo incluido), `PREFIJO_DE_LA_MINIATURA = "data:image/jpeg;base64,"`. Vacío, `null` y ausente valen (video sin miniatura). **Más estricta que el plan, sin cambiar lo que pide:** además del prefijo y los caracteres de base64 (con su relleno `=` solo al final), el contenido tiene que empezar como un JPEG (`/9j/`, los bytes FF D8 FF). Un valor que no es texto (número, objeto, lista, booleano) es un 400 con el mismo mensaje y nunca un 500 (el patrón de la tarea 6), por la API local y por HTTP.
- **Entrada no confiable, tres barreras con un test cada una:** el servidor (el `validate`), la biblioteca (`archivosDelEspacio` vuelve a mirar la miniatura antes de entregarla a la grilla: un valor escrito directo en la base con otro formato sale `null`) y la celda de la lista (`CeldaDeMiniatura` solo dibuja un JPEG válido). Nunca se dibuja un `data:` cualquiera ni un SVG.
- **Decisión mía, no está en el plan: la lectura pública no trae la miniatura.** `videos` se lee sin sesión (el sitio y el navegador piden el archivo, y la ficha viaja con él). Con el acceso del video, tal cual pedía el plan, cada listado público habría llevado hasta 60000 caracteres por video que ningún sitio usa. El campo lleva `access.read: ({ req }) => Boolean(req.user)` (como `clienta`): con sesión se lee con el acceso del video, es decir, quien no ve los videos de ese cliente no ve su miniatura, y sin sesión el video llega igual pero sin ella. El contrato del sitio nunca la tuvo (arma `{ url }` a mano) y un test lo ata (`/api/sitios/sabrina` y `/contenido` no llevan «base64»).
- **Confirmado en las fuentes de Payload 3.93.0** (lo que pedía el plan): (1) un campo propio lee el archivo elegido como el valor del campo `file` del formulario (`useFormFields(([campos]) => campos["file"]?.value)`, un `File`): lo escribe `Upload` con `useField({ path: "file" })` (`elements/Upload/index.js:174-204`), y en la subida en lote cada archivo tiene su propio `<Form>` cuyo estado inicial trae `file: { value: File }` (`BulkUpload/FormsManager/reducer.js`, `ADD_FORMS`), así que el mismo campo sirve en la ficha y en cada archivo del lote. (2) `admin.components.Cell` sí se usa en la lista del cajón de «elegir uno existente»: el cajón pide `render-list` (`ListDrawer/DrawerContent.js:95`), que arma la tabla con `renderTable` y `buildColumnState`, y esa llama a `renderCell`, que usa el `Cell` propio (`buildColumnState/renderCell.js`). **Un hallazgo que cambia el diseño de la celda:** el vínculo de la fila y la elección en el cajón (`onSelect`) los pone `RenderDefaultCell` solo sobre la celda por defecto, así que una celda propia en la primera columna los perdería. `CeldaDeMiniatura` los repite: en la lista es el vínculo que abre el video, en el cajón (`useListDrawerContext`) es un botón que elige el video, con el nombre del video como nombre accesible (la celda no tiene texto). Probado en el navegador: elegir un video desde el reel por su miniatura funciona.
- **Otro hallazgo, de la subida en lote:** Payload arma ese formulario sin permisos y le pasa `readOnly: true` a todo campo propio, aunque la persona pueda guardar (se vio en el navegador: la miniatura no se tomaba). El campo no mira `readOnly` sino `useDocumentInfo().hasSavePermission`: quien no puede guardar el video no toma ningún cuadro (no habría dónde guardarlo y el formulario quedaría con cambios sin guardar).
- **`MiniaturaDelVideo`** (campo, de cliente): al elegir el archivo carga el video en un `<video muted playsInline>` desde la URL local (`blob:`), va a 0,1 s (a la mitad si el video dura menos), lo dibuja en un `canvas` de `medidaDeLaMiniatura` y guarda `toDataURL("image/jpeg", 0.7)`; si no es válido, 0,5; si tampoco, o si el navegador no puede decodificar el video o tarda más de 10 s, no guarda nada y dice «No se pudo tomar un cuadro de este video. Se guarda igual, sin miniatura.» (`tomarMiniatura.ts`, nunca lanza). Quitar el archivo elegido devuelve la miniatura que tenía el video. En la ficha de un video ya subido sin miniatura, la toma del archivo servido (misma dirección relativa, mismo origen). Lo que se ve debajo del cuadro vive en `TEXTOS_DEL_PANEL.axs.miniatura`.
- **Consecuencia que conviene saber:** tomar el cuadro de un video viejo al abrir su ficha cambia el formulario, así que si la persona sale sin guardar Payload le pregunta «Salir sin guardar» aunque no haya tocado nada. Es lo que pide el plan («la deja lista para guardar»); se probó la alternativa de no marcar el formulario y deja el botón Guardar apagado, sin forma de guardar la miniatura. Por eso el campo lo dice al lado del cuadro: «Se tomó un cuadro del video. Guardá para conservarlo.». Alternativa si Fabricio prefiere que no pregunte: guardarla sola al abrir (una escritura al mirar), que no se hizo.
- **Lista y grilla.** `defaultColumns: ["miniatura", "nombre", "clienta", "updatedAt"]` (un test fija que va primera); `disableListFilter` (filtrar por el texto de una imagen no tiene sentido; Payload sigue dibujando las flechas de orden de la columna y no hay forma de quitarlas por campo, ordenar por ese texto no sirve y es inofensivo). La grilla de Fotos y videos dibuja el cuadro con la misma caja cuadrada de una foto (`.axs-archivo__medio--cuadro`) y deja la ficha neutra con el ícono para un video sin miniatura. En la ficha, el cuadro se ve entero (`object-fit: contain`), también uno vertical.
- **Peso.** Una miniatura de 320 px ronda 5 a 16 mil caracteres (4819 un cuadro horizontal de barras, 16087 uno vertical de 720x1280). Un video vertical con mucho detalle podría pasar de 60000 con calidad 0,7 y 0,5: en ese caso queda sin miniatura (el plan no pide reducir más). La biblioteca entrega la miniatura de cada video en el HTML de la página; con muchos videos son cientos de KB, y se paginará con el resto de la biblioteca si hace falta.
- **Migración** `20261217_222736_miniatura_de_videos`, generada con `payload migrate:create` contra una base `axs_verif_*` con las anteriores aplicadas: un `ALTER TABLE "videos" ADD COLUMN "miniatura" varchar` nullable, sin identificadores de 64 caracteres o más. Cambios a mano: `import type`, parámetros sin uso, cabecera. Se probó subir, bajar y volver a subir por el CLI (`payload migrate`, `migrate:down`, `migrate`: la columna pasa de 0 a 1, a 0 y a 1) y con el test de la migración; después `migrate:create` dice «No schema changes detected». `payload-types.ts` y el mapa de importaciones, regenerados.
- **Roturas a mano, cada una vista fallar y restaurada:** aceptar cualquier `data:` (7 tests), sin el tope de largo (2), sin el control de base64 (2), la columna que no va primera (1), sin el `validate` del campo (2), la lectura pública con la miniatura (1), la biblioteca sin volver a validar (1) y la celda que dibuja cualquier texto (1).
- **Safari no se pudo probar:** esta máquina solo tiene Chromium de Playwright (sin WebKit) y no se habilitó `safaridriver`. Lo que queda por mirar en Safari: que el `<video>` fuera de la página dispare `loadedmetadata` y `seeked` con una URL `blob:` y el archivo servido (se hizo con `muted` y `playsInline`, y hay un plazo de 10 s: si no dispara, el video se guarda sin miniatura, sin error). Chromium: ficha de un video nuevo, subida en lote de dos videos (uno vertical), ficha de un video subido antes (cuadro tomado y guardado), lista de videos, grilla de Fotos y videos y cajón de elegir desde un reel, todo con el CMS de producción en 3101 (las capturas de la subida en lote y del cajón, con el mismo código en modo desarrollo).
- **Capturas** en `.superpowers/sdd/capturas/tarea-18b/` (no se versionan).
- **Se tocaron:** la base `axs_verif_t18b` (borrada al terminar), los puertos 3101 y 3103 (procesos cortados por su PID), carpetas de `MEDIA_DIR` de `mktemp -d` (borradas); `apps/cms/next-env.d.ts` restaurado y `apps/cms/AGENTS.md` quitado. Ninguna dependencia nueva.

## D101: Ronda de la revisión de la tarea 18 (2026-12-17)

- El foco de la franja va hacia adentro (`outline-offset: -4px`), la página y la cabecera deciden si hay bandera con el mismo `hayBandera` (la ausente cuenta como nula), y se renombraron dos tests del CMS que prometían más de lo que comprobaban. Commit `c0ea7a4`.

## D102: Lo que la tarea 19 resolvió al quitar el global de Sabrina, su ruta y el contrato viejo (2026-12-17)

Delegadas, a revisar por Fabricio. El público ve lo mismo (capturas idénticas píxel a píxel, abajo).

- **El plan se ejecutó como estaba, salvo donde se dice.** Se van el global `sitio-sabrina` (`globals/SitioSabrina.ts`), su armado (`globals/contratoDelGlobal.ts`), la ruta `/api/sitios/sabrina`, el adaptador (`secciones/contrato/adaptadorViejo.ts`, con `SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO` y `DESCARTADOS_DEL_CONTRATO_VIEJO`), la copia (`scripts/copiar.ts`, `scripts/copiarSitioDeSabrina.ts` con `TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO`, y el comando `sitios:copiar`), `clientas.theme`, `reglaDeGlobal`, `globalDelSitio`, `etiquetaDeSeccion`, `seccionesQueUsan` (sin uso: la guardia ya no mira el global), y en `cms-client` `SitioSabrinaSchema`, `ConfigSitioSchema`, los `Seccion*Schema`, `PilarSchema`, `ReelSchema`, `RedSocialSchema`, sus tipos, `obtenerSitioSabrina` y el fixture `sitioSabrina`. Quedan los esquemas de elementos de DP3 y `ErrorCms`. `globals` queda con `Parametros` (lo que dijo el preflight). El `package.json` de `cms-client` no necesitó cambios: ninguna ruta de `exports` nombraba lo que se fue.
- **La copia se va también, y producción la corre con el código anterior.** La copia lee el global con la API local de Payload, que deja de conocerlo cuando sale de la configuración: mantenerla pedía reescribirla en SQL crudo sobre tablas que nadie más mira, para un paso que corre una sola vez. En su lugar, la migración se niega mientras el global tenga contenido y Sabrina no tenga sitio, y su mensaje dice qué hacer (correr `sitios:copiar` con el código anterior); el orden de despliegue del README lo pone como condición previa y como camino si la migración se niega. Se probó ese camino entero sobre una base `axs_verif_*` con el global cargado y sin sitio: `payload migrate` con este código salió con 1 y el mensaje, sin soltar ninguna tabla (las 3 escenas de la portada seguían); `sitios:copiar` con el código anterior (`27b29aa`) dijo «Copiado»; `payload migrate` otra vez aplicó la migración. Se fue también `scripts/baseDeLaLinea.ts` con su test: solo lo usaba la copia (D76; si se endurecen `permisos:adoptar` y `permisos:quitar-modelo-anterior`, está en la historia).
- **La migración `20261217_230302_quitar_sitio_sabrina`.** Generada con `payload migrate:create` contra una base `axs_verif_*` con todas las anteriores aplicadas; el SQL se revisó a mano: `up()` suelta las 13 tablas del global con `CASCADE`, la columna `theme` y el tipo enumerado de los pilares; `down()` crea el tipo, las tablas, sus claves foráneas a `medios` y `videos`, sus índices y la columna. Sin identificadores de 64 caracteres o más. A mano: `import type`, parámetros sin uso, la cabecera y la negativa, un bloque `DO` que va primero y lanza con el mensaje del plan si `sitio_sabrina` tiene una fila con `config_nombre` y no hay ningún sitio cuyo cliente tenga el slug `sabrina` (un borrador alcanza: quiere decir que la copia se hizo). **`down()` rearma todo vacío:** el contenido del global y lo que guardara `theme` no vuelven, lo dice la cabecera. Comparado con `pg_dump --schema-only` antes de aplicarla y después de aplicarla y revertirla, la única diferencia es el orden de columnas (`theme` al final de `clientas`, y las columnas del global en el orden del CLI): restricciones, índices y claves foráneas, iguales. El tipo enumerado se crea en la misma transacción que las tablas que lo usan, que Postgres permite (lo de D70 y D84 es usar un valor recién agregado a un tipo que ya existía). Lo de D70 sigue igual: el `down()` de la migración base no suelta este tipo, así que revertir todo y volver a aplicar falla como antes.
- **Hallazgo para volver atrás: `payload migrate:down` revierte la tanda entera.** Sobre una base migrada de una sola vez, revertir quitó las 18 migraciones (también las que guardan las miniaturas y el texto del enlace de los reels). Migrada en dos tandas (el código anterior primero, este después), revirtió solo esta. El README pide mirar `migrate:status` antes y, si la tanda no es solo esta, restaurar el respaldo. El orden de despliegue deja esta migración sola en su tanda en los dos caminos (con la copia hecha antes, o después de que se negó).
- **El código anterior y la base.** Sobre la base migrada no arranca: toda lectura de clientes falla con `column "theme" does not exist` (probado con la carga inicial del código anterior). Sobre la base revertida sí: el CMS de `27b29aa` en producción respondió `/api/sitios/sabrina` con 200 desde `sitios` y el global, vacío, con 403 sin sesión. Lo usaron las capturas.
- **`push` en la base local** (probado sobre una copia con el global cargado por el código anterior): el código nuevo pregunta «DATA LOSS WARNING» con una línea por tabla del global y una por `theme`, y con «y» suelta todo; sin respuesta (o Ctrl+C) no cambia nada. `push` no corre la negativa: el README pide aceptar solo con el sitio de Sabrina ya en `sitios`.
- **`cms:seed` reinicia el sitio de Sabrina** (lo que el plan dejó para esta tarea): `seedSabrina` es `cargarContenidoDeSabrina`, que crea el sitio o lo vuelve a publicar con el contenido de referencia por los mismos hooks, aun sobre un borrador más nuevo. Para que reiniciar sea reiniciar, lo que la referencia deja en `null` en los ajustes (la bandera, la foto para compartir, el mensaje de WhatsApp de la cabecera y del botón flotante) ya no se omite si el sitio tenía algo ahí: va vacío con la forma de lo guardado (un grupo sigue siendo un grupo, D69). Las secciones se escriben enteras (filas nuevas), así que no lo necesitan. Lo guardado se lee del último borrador, que es lo que Payload toma como base al escribir. Sigue poniéndole `sabrinabaez.com.ar` al cliente si no tiene dominio (antes la carga lo dejaba vacío). `asegurarMedio` y `asegurarVideo` se mudaron a `seed/contenidoDeSabrina.ts` (las importaba solo ella, y así no hay un ciclo de importaciones). Test: `carga-inicial.test.ts`, «repetirla devuelve el sitio de Sabrina al contenido de referencia, publicado» (con un nombre y una bandera publicados y un borrador más nuevo encima), visto fallar sacando el vaciado.
- **`/api/sitios/sabrina` es ahora la API de Payload**: un sitio con id «sabrina», que sin sesión responde 403 sin contenido. Lo fija un test en `endpoint-contenido.test.ts`.
- **Tests que cambiaron, y por qué.** Borrados: `endpoint-sitio.test.ts` (su ruta no existe; sus dos tests del límite por IP que no tenían par, «sin IP comparten la clave» y «varias direcciones en x-forwarded-for», pasaron a `endpoint-contenido.test.ts`, que ya tenía «no filtra ningún dato interno»), `carga-inicial-detenida.test.ts` (la carga ya no copia), `unitarios/secciones/adaptadorViejo.test.ts`, `unitarios/secciones/datosDesdeElGlobal.test.ts`, `soporte/globalDeSabrina.ts`, `unitarios/scripts/baseDeLaLinea.test.ts` y `unitarios/panel/donde-se-usa.test.ts` (lo que probaban se fue). `mudanza-de-contenido.test.ts`: pierde la copia, el adaptador y DP20 y gana los del paso 4 (se niega sin sitio, también si el único sitio es de otro cliente; pasa con sitio, con solo un borrador y sin contenido; revertirla rearma 13 tablas, el tipo y `theme`); conserva los dos del paso 1 que no dependían del global (revertir y volver a aplicar `sitios`). `carga-inicial.test.ts` compara el sitio en lugar del global y el segundo test pasa a pedir el reinicio. `aislamiento.test.ts`: el bloque del global se va (leer y editar entre clientes, sin sesión y como Axs lo prueba `sitios.test.ts`; los archivos de otro cliente, `reglas-de-cada-guardado.test.ts`) y quedan dos sobre `sitios` que no tenían par: la editora sin cliente y el `PATCH` sin sesión. `archivos-por-clienta.test.ts` lee el sitio por `/api/sitios/<id>` (otro cliente: 404, que es lo que Payload responde a lo que el filtro deja afuera). `clave-obligatoria.test.ts` (con la marca, `GET /api/sitios/<id>` da 403), `archivos-en-uso.test.ts`, `medios.test.ts`, `videos.test.ts` y `miniaturas-de-videos.test.ts` leen el sitio de `sitios` o `/contenido`. `etiquetas-del-panel.test.ts` pierde las etiquetas del global (las de los bloques las vigilan `etiquetas-de-arrays.test.ts` y `ETIQUETAS_DE_TIPO`), `etiquetas-de-arrays.test.ts` pierde `SitioSabrina` de su lista, `sitio-del-panel.test.ts` pierde `globalDelSitio` y `etiquetaDeSeccion`, `persona.test.ts` el test de `reglaDeGlobal`. En `cms-client`, «el contenido de referencia tiene los mismos textos que el viejo» se va con el fixture viejo (cumplió su parte en la mudanza) y el de los íconos mira el contenido de referencia.
- **`cargarGlobalConElEsquemaAnterior` tiene un compañero en `fabricas.ts`, `esquemaDelGlobalAnterior()`** (cuántas tablas del global hay, si está el tipo enumerado y si `clientas` tiene `theme`): así el test de la migración no escribe nombres de tablas viejas. La búsqueda del paso 5 encuentra además comentarios que cuentan la historia (en `Sitios.ts`, `seed/sabrina.ts` y tres tests) y el sufijo de la migración en `mudanza-de-contenido.test.ts`; ninguno es código que use el global.
- **Roturas a mano** (cada una vista fallar y restaurada): la negativa cambiada por un aviso (2 tests), la negativa que mira cualquier sitio y no el de `sabrina` (1), la guardia leyendo todavía el global (11 tests de `archivos-en-uso` y `medios`) y la carga inicial sin vaciar los ajustes (1).
- **Capturas (D80 y D82).** Base `axs_verif_capturas` migrada en dos tandas y sembrada con la carga nueva; el CMS de esta rama en 3101 (producción) y el sitio de la rama en 3100; para el punto de partida (`4fc7b4e`, que lee la ruta vieja), una copia de esa base con esta migración revertida, el CMS de `27b29aa` en 3103 y el sitio de `4fc7b4e` en 3102, los dos en `git worktree` fuera del repo. `capturar.mjs` con `playwright-core` 1.59.1, a 1440 y 390 exactos: dos capturas del punto de partida (3 secciones con `id`, la misma huella) y dos de la rama (12, otra huella); `compararCapturas.mjs --veredicto`: ruido 0 y las dos de la rama idénticas a la del punto de partida, a 1440 y a 390. Pasa. En `.superpowers/sdd/capturas/tarea-19/` (no se versionan).
- **Para la tarea 20:** el ADR-001, el ADR-002 y `overview.md` todavía nombran lo que se fue (nota en su sección de `tareas.md`). `stack.md`, `config/modulos-transversales.yaml`, `docs/esquema.sql` (sin `theme`) y el `LEEME.md` de los assets del sitio se pusieron al día acá.
- **Se tocaron:** las bases `axs_verif_t19`, `axs_verif_t19_datos`, `axs_verif_t19_sincopia`, `axs_verif_t19_push`, `axs_verif_capturas` y `axs_verif_capturas_base` (todas borradas), los puertos 3100 a 3103 (procesos cortados por su PID), dos `git worktree` en la carpeta temporal (quitados) y carpetas de `MEDIA_DIR` de `mktemp -d` (borradas). Ninguna dependencia nueva. `apps/cms/next-env.d.ts` no cambió y no quedó `apps/cms/AGENTS.md`.

**Por qué:** cada punto es lo que el plan dejó a quien implementa, lo que Payload obligó o lo que mostraron las pruebas sobre las bases de verificación.

## D103: Lo que cambió de D100 en la ronda de la tarea 18b (2026-12-17)

D100 se escribió antes de la ronda `60ece82`. Cuatro puntos suyos ya no valen como están escritos; el resto sigue igual. A revisar por Fabricio con las capturas.

- **Un video viejo guarda su miniatura solo.** Reemplaza el punto «Consecuencia que conviene saber» de D100. Al abrir la ficha de un video sin miniatura, el campo toma el cuadro y lo guarda con un `PATCH` que solo lleva `miniatura`, con la sesión de la persona (`panel/campos/guardarMiniaturaEnElVideo.ts`). El formulario queda sin marcar, así que salir no pregunta «Salir sin guardar». Es la alternativa que D100 dejaba abierta: una escritura al mirar, que respeta los permisos de quien abre (sin permiso de guardar no se toma ningún cuadro, como antes).
- **El cuadro mide 320 por el lado mayor**, no por el ancho: uno horizontal queda de 320 de ancho y uno vertical, de 180x320. Baja el peso de los verticales, que D100 calculaba en unos 16 mil caracteres.
- **La lectura solo con sesión tiene nombre:** `soloConSesion` en `collections/archivosDeClienta.ts`, que usan `miniatura` y `clienta`. Lo que decide es lo mismo que D100 describe.
- **La dirección local del archivo (`blob:`) se suelta cuando termina la búsqueda del cuadro**, no al limpiar el efecto: soltarla antes hacía que el navegador marcara un error de recurso en la consola.

**Queda para la revisión final** (minors de la ronda): restaurar una versión anterior del video después del guardado solo vuelve la miniatura a `null`, y falta un test de que se guarda una vez por apertura.

## D104: Ronda 1 de la tarea 19: la migración sola en su tanda y lo que la negativa no ve (2026-12-17)

Corrige D102 (que queda como está). Delegadas, a revisar por Fabricio.

- **Corrección a D102 sobre la tanda.** D102 dice que el orden de despliegue deja esta migración sola en su tanda «en los dos caminos». No era cierto con la condición previa que escribí («el código de la fase 1, o posterior»): `textos_de_reels` (`b41e1db`) y `miniatura_de_videos` (`f8191ae`) son posteriores al cierre de la fase 1, así que con producción en la fase 1 y la copia hecha, el paso 3 aplicaba las tres en una tanda y `migrate:down` se habría llevado las dos primeras. Ahora la condición previa exige, en los dos caminos, el código anterior a esta tarea (`60ece82`) desplegado y migrado, y se comprueba con `payload migrate:status` (la única pendiente es `quitar_sitio_sabrina`). Si la migración se niega, la copia se corre con `60ece82`.
- **La negativa mira si Sabrina tiene un sitio, no qué contiene** (la condición es la del plan y no cambió). El README pide confirmar antes del paso 3 que ese sitio tiene el contenido real (comparando `/contenido` con el sitio público) y avisa que no se corre `cms:seed` con este código antes de migrar: crearía el sitio con el contenido de referencia, la negativa lo dejaría pasar y el contenido del global quedaría solo en el respaldo.
- **La ventana entre migrar y levantar el código nuevo:** con la migración aplicada, el CMS anterior falla en toda lectura de clientes (`theme`), `/contenido` incluido. El README dice cómo achicarla (frenar el anterior, migrar y arrancar el nuevo uno detrás del otro, o migrar como primer paso del arranque del nuevo) y que, si la migración se niega, el anterior vuelve a arrancar sobre la base sin cambios. No se probó qué ve el público durante la ventana.
- **Test:** «la migración que quita el global se niega si Sabrina no tiene sitio» ahora crea el cliente `sabrina` sin sitio (antes no lo creaba, y probaba otra cosa); el caso sin cliente pasa a su propio test, «se niega también si todavía no existe el cliente sabrina». Con la negativa cambiada por un aviso fallan los tres de la negativa.
- **Comentarios:** el de la ruta de `/contenido` ya no nombra `/api/sitios/sabrina` como si existiera, y el de `seed/index.ts` dice que la carga reinicia el sitio de Sabrina y lo vuelve a publicar.

## D105: Lo que mostró la verificación de punta a punta de la tarea 21 (2026-12-18)

Delegadas, a revisar por Fabricio. El detalle, con cada comando y su salida, está en el informe de la tarea 21.

- **El camino `push` sobre una copia de `axs_cms`** (sacada con `pg_dump`, solo lectura). `axs_cms` sigue con el modelo anterior, así
  que primero corrieron los pasos de la cabecera de `quitar.ts`. Con el código de la fase 1 (`c0bafbd`) `push` creó todo sin preguntar,
  `sitios:copiar` copió, el dominio estaba vacío y se cargó, y no había perfiles con `sitio.editar` sin `sitio.publicar`. Con el código
  final, `push` preguntó exactamente por las 12 tablas `sitio_sabrina*` y la columna `theme` (la lista del README) y por nada de lo que
  sumaron las tareas 13 a 18b. `/contenido` quedó igual campo por campo y el sitio de la fase 1 contra el de HEAD dio 0 píxeles distintos.
- **El camino de las migraciones**, con el orden del README (D102, D104): historial con la receta de `2026-11-chore-actualizar-dependencias`,
  `migrate` con `c0bafbd`, `migrate` con `60ece82`, y con HEAD la única pendiente es la que quita el global. Sin copia se niega; la copia
  se corrió con `60ece82`, como dice el README, y en una copia aparte también con `c0bafbd` (lo que decía el plan): las dos copian y
  después `migrate` pasa, sola en su tanda. `migrate:down` revierte solo esa migración y, con el global con contenido y sin sitio, la
  negativa vuelve a negarse. **Dos agregados al README:** cargar el dominio de Sabrina antes de levantar el código de la fase 1 (la copia
  no lo pone y sin él `urlDelSitio` sale `null`), y que «Rolling back batch N consisting of 18 migration(s)» de Payload cuenta archivos,
  no la tanda.
- **Capturas:** lo publicado es idéntico al punto de partida (D80, 1440 y 390); las variantes de la tarea 17 son idénticas a las que
  aprobó Fabricio; `sin-animacion` sin pedir menos movimiento es idéntico a la página con movimiento reducido. **DP22:** con los 121
  campos de texto llenos hasta su máximo, con las dos paletas, nada se sale de la ventana ni queda recortado: no se bajó ningún máximo.
  A confirmar por Fabricio si quiere bajar alguno por cómo se ve: a 390, el botón de la cabecera con sus 20 caracteres ocupa tres
  renglones, y en la portada el texto largo tapa la foto.
- **El panel en el navegador** (Chromium de Playwright; Safari no está en esta máquina y no se probó): todo lo del paso 4 del plan
  anduvo. La vista al costado no se puede enmarcar desde otro origen (`frame-ancestors`) e ignora un `postMessage` de otro origen
  (el mismo mensaje desde el panel sí la cambia). `/` (adonde lleva la vista previa en una pestaña) se puede enmarcar, pero el marco de
  otro sitio no recibe la cookie de la vista previa (`SameSite=Lax`) y muestra lo publicado. **Paso de despliegue sin código** (README):
  los registros de acceso no guardan el query string de `/vista-previa/*` ni la cabecera `Location` de `abrir-vista-previa`.
- **Reglas rotas** (139 roturas de las tareas 0 y 4 a 19, en un `git worktree` aparte). Las de las tareas 10 y 11 (la copia y el adaptador)
  ya no se pueden romper: la tarea 19 quitó ese código (se rompieron en la tarea 12, D79 y D81). **Dos barreras sin test que las aislara,
  ahora con su test visto fallar:** el filtro por el cliente del sitio de la vista al costado (para Axs, que ve los archivos de todos,
  es la única barrera que pone el aviso) y el prefijo de la miniatura (`data:image/webp;base64,` mide lo mismo que el de JPEG). Seis roturas
  más sobreviven porque detrás hay otra barrera que da el mismo resultado: la pregunta por `sitio.ver` antes de leer en el resumen, en la
  vista previa y al abrirla (la regla de lectura de `sitios` niega igual), las dos reasignaciones de `clienta` y `molde` en la vista al
  costado (la lista de campos que llegan del navegador ya no los deja pasar; rota la lista, falla), y `espacio.tipo === "axs"` en el aviso
  del espacio (el espacio Axs no tiene cliente). No se les sumó test: quitar la primera barrera no cambia nada observable.

## D106: Ronda 1 de la tarea 21: una barrera, un test, y lo que queda en la consola (2026-12-18)

Corrige y completa D105 (que queda como está). Delegadas, a revisar por Fabricio.

- **Las seis barreras repetidas tienen su test, salvo una.** Cada test se vio fallar con su barrera rota y la de atrás intacta:
  - La pregunta por `sitio.ver` antes de leer el sitio, en el resumen del inicio (`panel/datos/inicio.ts`), en la vista previa con
    token (`vistaPrevia/leerBorrador.ts`) y en el clic en «Vista previa» (`vistaPrevia/abrir.ts`):
    `tests/integracion/barreras-de-sitio-ver.test.ts`. Sin la pregunta la respuesta es la misma (la regla de lectura de `sitios` niega
    igual), así que el test mira lo que sí cambia: quien no tiene `sitio.ver` no hace que se lea el sitio (cero lecturas de `sitios` en la
    API local); con el permiso sí se lee (control).
  - La identidad del documento en la vista al costado: `datosParaLaVistaEnVivo` recibe ahora, opcional, la lista de campos que llegan del
    navegador (el código usa siempre `CAMPOS_QUE_LLEGAN_EN_VIVO`). Dos tests en `unitarios/secciones/enVivo.test.ts` pasan una lista que
    deja pasar `clienta` o `molde` y ven que vuelven a lo guardado; sin la reasignación de cada uno, falla su test.
  - **Excepción: `espacio.tipo === "axs"` del aviso del espacio** (`panel/editorDelSitio.ts`). El tipo `Espacio` dice que el espacio Axs no
    tiene cliente: sin esa parte, `espacio.clienta !== idClienta` da verdadero igual y ninguna llamada puede distinguirlas. La rotura la nota
    `pnpm typecheck` (`Property 'clienta' does not exist on type 'Espacio'`), que corre en el job `verificacion` del CI, y no Vitest.
- **El error de React #418 del panel ya estaba en el punto de partida.** Con el mismo recorrido (crear el primer usuario, inicio, fotos y
  videos, cuenta, salir, ingresar) sobre dos bases `axs_verif_*`, el CMS de `4fc7b4e` y el de la rama dan los mismos errores en cada página. En
  modo desarrollo React lo explica: «In HTML, <html> cannot be a child of <body>. This will cause a hydration error.». La causa es
  `apps/cms/src/app/layout.tsx`, que existe desde el primer commit del CMS (`32fe21f`) y envuelve en `<html><body>` el layout de Payload, que
  trae su propio `<html>`. Arreglarlo es sacar ese layout raíz (Payload pide que `(payload)/layout.tsx` sea la raíz); toca la estructura de
  rutas de todo el CMS y no es de este cambio: queda propuesto.
- **El 404 de `favicon.ico`** también sale en el punto de partida: el panel declara su ícono como SVG en línea y el navegador igual pide
  `/favicon.ico`, que no existe. Es inofensivo. **Los 500 de `/api/medios/file/*`** son del entorno de prueba: la copia de `axs_cms` trae las
  filas de las fotos pero no sus archivos (quedan en `apps/cms/media`, que no se copia); con los archivos en la carpeta de medios de la
  verificación respondieron 200. Que un archivo ausente dé 500 y no 404 es de Payload.
- **Corrección a D105 sobre `migrate:down`:** el número de «Rolling back batch N consisting of M migration(s)» es la cantidad de migraciones
  aplicadas en todas las tandas (`existingMigrations.length` en `migrateDown.js` de Payload 3.93), no la de archivos. El README lo dice así.
- **A confirmar por Fabricio:**
  - `/` (la portada pública del sitio) se puede enmarcar desde cualquier sitio: no manda `frame-ancestors` ni `X-Frame-Options`. El borrador
    no se filtra por ahí (la cookie de la vista previa es `SameSite=Lax`), pero la portada queda expuesta a clickjacking.
  - DP22 a 390: con 20 caracteres, el botón de la cabecera ocupa tres renglones; y en la portada el texto largo tapa la foto. Nada se rompe;
    si se baja algún máximo es decisión suya.
  - Textos de Payload en el panel: «Successfully saved 1 files» (en inglés, subida en lote), «Está a punto de restaurar...» (de usted, al
    restaurar una versión) y «Sin publicar exitosamente.» (al despublicar).
  - Safari sin probar: en la máquina de la verificación solo está el Chromium de Playwright.
  - El error #418 del panel (previo, con la causa de arriba): si se saca el layout raíz del CMS en un cambio aparte.

## D107: La imagen del sitio copia `packages/secciones`, y un test lo exige (2026-12-18)

Tanda única de arreglos de la revisión final (C1 del frente). Delegada, a revisar por Fabricio.

- **El arreglo es el del revisor:** el `Dockerfile` del sitio copia `packages/secciones/package.json` en `deps` y `packages/secciones` en
  `builder`, igual que el del CMS (`9a4c837`).
- **Test:** `sites/influencers/sabrina/tests/dockerfile.test.ts` lee el `Dockerfile` y exige cada paquete del monorepo del que depende el
  sitio en producción, también los que piden ellos (hoy `packages/cms-client` y `packages/secciones`). Con el `Dockerfile` anterior falla
  nombrando las dos líneas que faltan. Es lo que el CI puede ver: no construye la imagen del sitio (D8).
- **Comprobado con Docker:** con el `Dockerfile` anterior, `docker build` falla en `pnpm --filter @axs/sabrina build` con «Module not
  found: Can't resolve '@axs/secciones'»; con el arreglo construye (`axs-verif-sitio:fase2`, contra el CMS de la rama en 3101 para
  la portada), y el contenedor sirvió la portada con las 12 secciones y el mismo tamaño que el `next start` de la rama. La imagen se
  borró; la construcción que falló no dejó imagen.

## D108: La vista previa tiene su propio layout raíz (2026-12-18)

Tanda única de arreglos de la revisión final (I1 del frente). Delegada, a revisar por Fabricio.

- **Dos grupos de rutas con su layout raíz** (`0f1e08c`): `app/(sitio)/` (la portada y el layout de siempre, con
  `contenidoParaMostrar`) y `app/(vista-previa)/` (las cinco rutas de `/vista-previa`, que mudaron enteras, también las tres que no son
  páginas). Las direcciones no cambian. `robots.ts`, `sitemap.ts`, `icon.svg` y `globals.css` quedan en `app/`. Las fuentes pasan a
  `lib/fuentes.ts` (`CLASES_DE_LAS_FUENTES`), que usan los dos layouts.
- **El layout de la vista previa no le pide nada al CMS ni mira el modo borrador ni las cookies.** Pone las fuentes, la hoja de estilos y
  la paleta Rosa de Sabrina en `<html>` (para `body` y para la página que explica que la vista previa venció, que antes tomaba la paleta
  de lo publicado). La vista al costado trae encima la paleta de su contenido, como antes. **A confirmar por Fabricio:** la página
  «venció» se ve siempre con la paleta Rosa, aunque el sitio publique otra.
- **`VistaDelBorrador` monta `LenisProvider`** dentro de su proveedor de movimiento: el scroll suave le llegaba del layout raíz, que ya no
  la envuelve. Es el arreglo que el revisor ligaba a I1; de paso cierra M1 (el scroll suave sigue al estilo que se está eligiendo).
- **Tests:** `tests/layoutDeLaVistaPrevia.test.tsx` busca la página de cada dirección y los layouts que la envuelven: ninguno de los de
  `/vista-previa/en-vivo` y `/vista-previa/no-disponible` importa `lib/contenido`, `@axs/cms-client` ni `next/headers` (con el árbol
  anterior falla con `app/layout.tsx`; se vio fallar también con cada import metido a mano en el layout nuevo), el de la portada sí usa
  `contenidoParaMostrar`, y el layout de la vista previa no llama a `draftMode`, `cookies` ni `obtenerSitio`. `movimiento.test.ts` exige
  Lenis dentro del proveedor de `VistaDelBorrador` (visto fallar sacándolo). Los tests que importaban las rutas viejas siguen igual con la
  ruta nueva.
- **En un navegador** (Chromium de `playwright-core` 1.59.1, el sitio y el CMS con `next build` + `next start`): con el sitio sin publicar
  (Axs lo despublicó desde el panel) y sin la caché de datos del sitio (como uno que nunca se publicó), el marco del editor con el código
  de `87c9aa2` muestra «This page couldn't load», y con el de la rama dibuja el borrador (12 secciones). **Las cookies entre marco y
  pestaña no se pudieron observar en el navegador:** ahí panel y sitio son `http://localhost`, el mismo sitio, y el Chromium de la prueba
  no mandó al marco la cookie del modo borrador puesta a mano. Se probó el pedido que haría ese marco, con `curl`: con solo
  `__prerender_bypass` (sin `vista-previa`), `87c9aa2` responde 307 a `/vista-previa/cerrar` y termina en «La vista previa venció o no se
  pudo abrir»; la rama responde 200 con la página. Con el CMS caído, `/vista-previa/no-disponible` de la rama responde 200 (ahora es
  estática).
- **Lo publicado no cambió** (D80, D82): base `axs_verif_fase2` migrada en dos tandas y sembrada; punto de partida `4fc7b4e` (sitio) con el
  CMS de `60ece82` sobre una copia con la última migración revertida; rama con su CMS. Dos capturas de cada uno a 1440 y 390 reales:
  `compararCapturas.mjs --veredicto` da ruido 0 y las dos de la rama idénticas al punto de partida, a los dos anchos: **Pasa**. Las
  fuentes de los dos builds eran las mismas (misma huella de los `.woff2`).
- **Consecuencia que conviene saber, a confirmar por Fabricio: el 404 de una dirección que no existe.** Sin un layout raíz común, Next
  dibuja su 404 propio, sin el layout del sitio: el mismo texto («404 / This page could not be found.»), pero con el título de Next en
  lugar del del sitio y sin la hoja de estilos (1340 píxeles distintos, el suavizado de esa línea, a 1440 y a 390). Antes ese 404 pasaba
  por el layout del sitio, que le pedía el contenido al CMS: con el sitio sin publicar daba 500. Si se lo quiere igual que antes hay dos
  caminos: `app/global-not-found.tsx` (pide `experimental.globalNotFound` en `next.config.ts`) o una ruta `app/(sitio)/[...resto]` que
  llame a `notFound()` (vuelve a pedirle el contenido al CMS en cada 404). No se tomó ninguno.

## D109: Los datos estructurados escapan lo que cerraría su script (2026-12-18)

Tanda única de arreglos de la revisión final (I2 del frente). Delegada, a revisar por Fabricio.

- `datosEstructuradosParaElScript` (`lib/metadatos.ts`) escribe el JSON y cambia `<`, `>`, `&`, U+2028 y U+2029 por su escape de JSON
  (`<` y compañía): sigue siendo el mismo JSON para los buscadores. `PaginaDelSitio` lo usa en lugar de `JSON.stringify` (`c621f09`).
- **Test:** `tests/metadatos.test.ts`, una descripción del pie con `</script><script>alert("hola")</script> <!-- &` y los dos separadores:
  el HTML no tiene `</script><script>`, el script no tiene ninguno de esos caracteres y `JSON.parse` devuelve los mismos datos. Falló antes
  del arreglo (el texto cerraba el script). Otro test fija que sin esos caracteres el script es el JSON de siempre (lo publicado no los
  tiene: el HTML de la portada no cambió).

## D110: «Despublicar» solo a quien puede bajar el sitio, y un mensaje para la persona (2026-12-18)

Tanda única de arreglos de la revisión final (I1 del CMS). Delegada, a revisar por Fabricio.

- **Lo que se vio en el navegador corrige el escenario del revisor.** Payload 3.93.0 dibuja el menú «…» del documento solo a quien puede
  crear o borrar (`showDotMenu`, `DocumentControls/index.js:145`), y en `sitios` eso pide `clientas.crear` o `clientas.borrar`, de
  plataforma: **la Titular y la Editora nunca vieron «Despublicar»** (con el código de `87c9aa2` la Titular no tiene el menú; la Editora
  no se pudo crear en la base de prueba por el tope de personas del plan, y su perfil es de cliente, sin esos permisos). Quien sí lo
  veía y recibía el 403 con la clave es una persona de Axs con un perfil que publica y da de alta clientes sin editarlos (se armó uno:
  `clientas.ver`, `clientas.crear`, `sitio.*`): con `87c9aa2` ve «Crear» y «Despublicar», y al confirmar el panel muestra «Hace falta el
  permiso "clientas.editar".».
- **El arreglo** (`5334fdc`): `sitios` declara `admin.components.edit.UnpublishButton` (confirmado en las fuentes:
  `renderDocumentSlots.js:97-103` lo dibuja como componente de servidor con `payload` y `user`, sin `req`, y `RenderCustomComponent` usa
  `null` sin caer al de Payload). `DespublicarElSitio` arma una petición local con ese usuario (como `vistaPrevia/abrir.ts`) y dibuja el
  `UnpublishButton` de Payload solo si `puedeBajarElSitio`, la misma función que usa ahora `exigirPermisoDePublicar`. Con la rama, esa
  persona ve solo «Crear»; Axs ve «Crear», «Eliminar» y «Despublicar», y despublicar responde 200.
- **El mensaje del 403** de una baja sin permiso es «Solo Axs puede bajar el sitio.» (`MENSAJE_SOLO_AXS_BAJA_EL_SITIO`). La tabla de
  mensajes del plan no tiene uno para la baja; sigue la forma del de «Molde o clienta» («Solo Axs cambia el molde o el cliente de un
  sitio.»), que pide el mismo permiso. **A confirmar por Fabricio:** para la persona de Axs sin `clientas.editar` el texto es inexacto
  (es de Axs), igual que el del molde.
- **Tests:** `tests/integracion/despublicar-desde-el-panel.test.ts` (Axs recibe el botón de Payload; la Titular, la Editora y sin sesión,
  nada; `sitios` lo declara y está en `importMap.js`) y `publicar.test.ts` (el 403 de la Titular y el de la API local dicen el mensaje nuevo
  y no la clave). Fallaron antes del arreglo; con el botón dibujado siempre falla el de la Titular y la Editora, y con `puedeBajarElSitio`
  preguntando por `sitio.publicar` fallan cuatro (panel y servidor).

## D111: GraphQL apagado (2026-12-18)

Tanda única de arreglos de la revisión final. Delegada, a revisar por Fabricio.

- `graphQL: { disable: true }` en `payload.config.ts` (`99bbef5`). Cierra el hueco de D66 que solo dependía de que nadie sumara la ruta.
- **Test:** `tests/integracion/graphql-apagado.test.ts`: la configuración lo dice; la ruta de GraphQL de Payload (`GRAPHQL_POST`, la que
  trae la plantilla), llamada con la sesión de Axs y una consulta a `Sitios`, responde 404 sin datos (antes del arreglo respondía 200); y
  `/api/graphql` por la API REST no responde datos.

## D112: `cms:seed` se niega en producción salvo con `--forzar` (2026-12-18)

Tanda única de arreglos de la revisión final. Delegada, a revisar por Fabricio.

- `seed/barreraDeProduccion.ts` (`motivoParaNoSembrar`, `MENSAJE_EN_PRODUCCION`): con `NODE_ENV=production`, sin `--forzar`, el comando
  escribe por qué no corre y cómo forzarlo, y sale con 1 **antes de conectarse a la base** (`5f78646`). Fuera de producción corre como
  siempre. La opción va después de un `--` (`pnpm --filter @axs/cms cms:seed -- --forzar`), por cómo `payload run` arma `process.argv`.
  El comentario de `seed/index.ts` y el README del expediente lo dicen.
- **Tests:** `tests/unitarios/seed/barrera-de-produccion.test.ts`: la función en los tres casos y el comando de verdad con
  `NODE_ENV=production` y una base a la que no se puede llegar: sale con 1 y el mensaje. Antes de cablearlo, ese test falló con «Error en el
  seed: ... cannot connect to Postgres»: el comando intentaba conectarse.
- **Sobre una base `axs_verif_*`:** sin `--forzar` salió con 1 y el mensaje y `sitios` quedó vacía; con `-- --forzar` sembró y publicó el
  sitio de Sabrina. **La receta de capturas de la tarea 21** (`cms:seed` con `NODE_ENV=production`) ahora lleva `-- --forzar`.

**Lo que se levantó para esta tanda** (todo borrado al terminar): las bases `axs_verif_fase2` y `axs_verif_fase2_base`; cuatro `git worktree`
en la carpeta temporal de la sesión (`4fc7b4e`, `60ece82`, `87c9aa2` y la rama); los CMS y sitios en 3100 a 3103, cortados por su PID; la
imagen `axs-verif-sitio:fase2`; la carpeta de medios temporal. No se tocaron `axs_cms`, `axs_cms_baseline`, `axs_vista_previa`, sus
contenedores ni los puertos de Fabricio. Las capturas quedan en `.superpowers/sdd/capturas/fase2-revision-final/` (no se versionan).

## D113: Las decisiones del plan (DP1 a DP30) y dónde se resolvió cada una (2026-12-18)

Cierre documental del proyecto. El plan pedía que este registro tuviera las decisiones del plan que se usaron y lo que la ejecución cambió.
Las 30 están referidas por su número en las entradas D57 a D106, salvo DP29, que D57 registra sin nombrarla (es la tarea 0, la contraseña de
10 caracteres por todos los caminos). No falta ninguna. La tabla dice en qué entrada se ejecutó cada una y, cuando la ejecución la movió,
cuál fue el cambio; entre paréntesis, la entrada que lo registra.

| DP | Qué es | Entradas | Lo que la ejecución cambió |
|---|---|---|---|
| DP1 | Nombres de variantes | D59 | Nada. |
| DP2 | Claves reservadas desde el principio (`abierta`, `sabrinaAlternativa`) | D59, D63, D85, D87, D94 | El molde de Sabrina las lista al diseñarlas (tareas 15 y 17); la etiqueta «Alternativa» pasó a «Frambuesa» (D94). |
| DP3 | Nombres del contrato (`ContenidoDeSitio`, `SeccionDe<Tipo>`) | D62, D102 | Los esquemas del contrato viejo se quitaron en la tarea 19. |
| DP4 | `lugar` y `accion` | D62, D63, D73, D75, D84 | Nada. |
| DP5 | El formulario de contacto abre el WhatsApp del sitio | D62, D63, D73, D83 | Nada. |
| DP6 | Botón flotante solo con acción `whatsapp` | D62, D63 | Nada. |
| DP7 | `boton` del pack, no publicable hasta la tarea 18 | D62, D63, D78, D83, D99 | La regla se quitó en la tarea 18 (D99). D78 usó el mismo patrón para la regla transitoria del sitio viejo. |
| DP8 | Qué es publicar y qué es despublicar (`beforeOperation`) | D68, D70 | Despublicar sin pedirlo se rechaza para toda persona (D70, a confirmar). |
| DP9 | Dos barreras para publicar | D68, D70, D72 | `exigirPermisoDePublicar` pasó a `beforeChange`, después del acceso (D72). |
| DP10 | Las reglas miran el efecto de la operación | D68 | Nada. |
| DP11 | Errores: 400 con `path` y 403 | D67, D68, D70 | Nada. |
| DP12 | Paletas en `packages/secciones/src/paletas/` | D60, D85 | Se escriben por su base y `armarPaleta` deriva 36 tokens (D61). |
| DP13 | Los textos que escribía el sitio los pone la copia | D62, D73 | La tarea 13 los quitó del sitio; «Ver en Instagram» necesitó un campo nuevo (D84). |
| DP14 | Token de vista previa firmado con HMAC | D62, D88 | El formato no cambió; se firma al hacer clic y no al cargar la página (D90). |
| DP15 | `urlDelSitio` y `URL_BASE_DE_VISTA_PREVIA` | D62, D71, D88 | Solo se acepta `https://` o `http://` de `localhost` y `127.0.0.1` (D90). |
| DP16 | La bandera vence al terminar el día, hora de Argentina | D71 | Nada. |
| DP17 | La guardia de archivos busca por la configuración | D65, D77 | Un `blockReferences` desconocido lanza en lugar de saltarse (tarea 12, D79). |
| DP18 | `sitio.publicar` le llega a todo perfil con `sitio.editar` | D70 | Nada; `push` no corre la migración de datos y el README lo explica (D79, D81). |
| DP19 | El endpoint viejo sin sitio publicado responde 404 | D75 | La ruta vieja se quitó en la tarea 19 (D102). |
| DP20 | El global queda oculto y de solo lectura | D75, D81, D102 | El global se quitó en la tarea 19 (D102). |
| DP21 | Vista previa de un borrador incompleto, con avisos | D71, D88 | Los ajustes que el contrato no admite se muestran con reemplazo y aviso, sin 422 (D90). |
| DP22 | Largos máximos | D67, D105, D106 | No se bajó ningún máximo; queda a confirmar el de la cabecera a 390 (D105). |
| DP23 | Reels sin elementos | D68, D73, D78 | Nada. |
| DP24 | `SLUG_DEL_SITIO` en el sitio | D75, D78 | Nada. |
| DP25 | Enlaces libres del pie | D62, D63, D73, D75, D96 | Nada; el selector de íconos llegó en la tarea 17b (D96). |
| DP26 | La vista al costado usa la vista en vivo de Payload, sin su paquete | D91, D92 | Los archivos se leen con el acceso de la persona, no con `overrideAccess: true` (D92, a confirmar). |
| DP27 | Miniaturas de video que toma el navegador | D100, D103 | La miniatura se lee solo con sesión, mide 320 por el lado mayor y un video viejo la guarda solo al abrir su ficha (D103, a confirmar). |
| DP28 | El editor del sitio en pestañas por parte del documento | D97, D98 | Nada; las pestañas de Payload no traen roles de accesibilidad (excepción en D98). |
| DP29 | La contraseña de 10 caracteres por todos los caminos | D57 | Nada. D57 la registra sin su número; la tarea 0 la ejecutó. |
| DP30 | Cómo se edita una sección exclusiva de un sitio a medida | D58, D63 | Quedó escrito en el ADR-005 (tarea 20), sección «Cómo se suma y se edita una sección exclusiva de un sitio a medida». |

**Por qué:** el plan pedía este cierre y la tabla evita buscar cada DP entre más de cincuenta entradas. Lo que la ejecución cambió ya está registrado en
las entradas citadas; esta entrada no decide nada nuevo. Quién: el orquestador, a revisar por Fabricio junto con el resto de lo delegado.
