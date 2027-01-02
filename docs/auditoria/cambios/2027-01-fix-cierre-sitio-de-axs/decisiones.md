# Decisiones: cierre del sitio de Axs

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y qué cuesta si está mal.

## D1. El alcance del cierre (2027-01-01)

**Qué:** entran los diferidos del expediente `2027-01-feat-sitio-de-axs` que se pueden hacer sin nadie de afuera, en siete tareas
(`tareas.md`). Lo que depende de otros queda donde está (ver `README.md`, «Fuera de alcance»). La rama sale de `feat/molde-comercios`
y su PR va encima del #15, siguiendo la cadena de un PR por proyecto.

**Por qué:** Fabricio pidió «continua hasta terminar el sitio de axs» el 2027-01-01. El sitio ya está completo en código; lo que falta
es lo que la revisión final y las tareas dejaron anotado.

**Si está mal:** se saca la tarea que sobre; cada una va en su propio commit.

## D2. M5 no se toca: `dynamicParams` sigue encendido (2027-01-01)

**Qué:** las rutas `/rubros/[rubro]` y `/legales/[documento]` siguen armando un parámetro nuevo a pedido. El riesgo de llenar la caché del
disco con direcciones al azar se resuelve en el proyecto 8, con un tope en el proxy inverso.

**Por qué:** la sección 16 del diseño del sitio pide que un rubro nuevo aparezca sin compilar, y `dynamicParams = false` lo impide. La
revisión final ofrecía las dos salidas.

**Si está mal:** `dynamicParams = false` y revalidar los parámetros con el contenido, dos líneas por página.

## D3. Los textos de la maqueta sin campo pasan a ser campos opcionales (2027-01-01)

**Qué:**

- `axsPlanes.textos` suma tres textos: la garantía debajo de los planes del inicio, con la marca `{plazo}` («Tenés {plazo} desde tu primer
  pago para arrepentirte, sin explicar nada.»), el texto de su enlace («Cómo arrepentirte», siempre a `/legales/arrepentimiento`) y la
  nota de cada extra («una sola vez»).
- `axsPlanes` suma un grupo `cierre` (título, texto, texto del botón y del secundario) que dibuja solo `/planes`: «Miralo antes de pagar.»
- `axsAMedida` suma el mismo grupo `cierre`, que dibuja solo `/a-medida`: «Contanos qué vendés.»
- Son opcionales: si el título del cierre o la garantía están vacíos, no se dibujan. La plantilla de partida los trae con los textos de la
  maqueta aprobada; una vidriera ya cargada los recibe vacíos hasta que Axs los escriba en el panel. Volver a cargar la semilla los trae
  solo si la vidriera nunca se publicó: desde la tarea 3, la semilla no toca una vidriera con una versión publicada.
- El plazo sale de `plazoDeArrepentimiento()`, el mismo que usan los documentos legales, así que nunca se escribe «10 días» en el texto.

**Por qué:** la maqueta que Fabricio aprobó los tiene (D87 a, D92 g, D114 k del sitio de Axs) y la regla del proyecto no deja escribir
contenido visible en el código. D115 b dejó la garantía «a decidir por Fabricio»: se suma porque muestra un derecho del cliente y se puede
vaciar desde el panel. **[A confirmar por Fabricio]**

**Si está mal:** vaciar el campo desde el panel lo esconde sin código; sacarlo del todo es una migración más.

## D4. M4 ya estaba resuelto en D114 (e); la tarea 2 solo fija lo que faltaba (2027-01-01)

**Qué:** `vidriera.css` ya deja las capturas no elegidas del muestrario con `visibility: hidden` y la transición de `visibility` retrasada
260 ms (D114 e, commit c4a4752, anterior a la revisión final). No se toca el código. Se comprobó en Chromium headless con la hoja real:
el árbol de accesibilidad tiene solo la captura elegida, al inicio y después de cambiar de botón, y con `prefers-reduced-motion: reduce`
el cambio es inmediato. Lo que el test de D114 no fijaba era ese último punto; se suma un test que exige que ninguna transición del
muestrario quede fuera del bloque `prefers-reduced-motion: no-preference`.

**Por qué:** hacer el arreglo otra vez habría duplicado reglas. El Minor M4 se escribió sobre una lectura de `MuestrarioDePaletas.tsx`, que
no lleva estilos, y no sobre la hoja.

**Si está mal:** el test se saca sin tocar el código.

## D5. Cómo entran los textos de D3 al contrato y a las páginas (2027-01-01)

**Qué:**

- Los tres textos nuevos van en `axsPlanes.textos`, como dice D3: `garantia`, `textoDelEnlaceDeLaGarantia` y `notaDeLosExtras`. En el
  contrato son `string | null` con valor por defecto `null` (como `esUnCasoDe`), así un CMS de antes sigue pasando el esquema. El único
  consumidor de `TextosDePreciosDeAxsSchema` es el sitio de Axs (el registro de D39 le pasa el objeto entero a `/a-medida` y al lujo, que
  leen solo los suyos), así que sumar al mismo objeto no rompe a nadie. La garantía admite solo `{plazo}` (`MARCAS_DE_AXS`).
- El cierre de cada página es un grupo `cierre` con los campos y topes del cierre del inicio, todos opcionales. El contrato lo entrega
  nulo si el título está vacío; con el título, lo que falta sale vacío y el sitio no dibuja esa pieza.
- Los cierres los dibuja la página (`/planes` después de las preguntas, `/a-medida` después del lujo), con la composición del cierre del
  inicio, que pasa a ser un componente compartido (`Llamado`). No salen en la vista al costado del panel, igual que `LlamadoDelEncargo`.
- En `/a-medida`, con el cierre, el llamado de D108 no se dibuja: el cierre ya termina con el botón al alta del a medida y la página no
  termina en el enlace a la demo. Sin el cierre, sigue como D108.
- El secundario de los dos cierres lleva a `/contacto` solo si la vidriera tiene la sección de contacto; sin ella, la página daría 404.
- La garantía se dibuja también sin precios: es un derecho, no un precio, y sin el dato dice «al menos 10 días corridos».

**Por qué:** lo pide D3 sin hardcodear ningún texto, y cada decisión deja una vidriera cargada antes de la migración igual que hoy.

**Si está mal:** la garantía sin precios se esconde con una condición en `AxsPlanesResumen`; el cierre en la vista al costado es pasarlo
al componente de la sección, con el orden de `/planes` resuelto de otra forma.

## D6. Las capturas de las muestras no cambian con las fotos de la portada y del local (2027-01-01)

**Qué:** la foto de «Vení a probártelo» es `local-de-la-tienda.webp` (D28 del molde de comercios). Las capturas de las muestras se sacaron
de nuevo con `ejemplos.mjs` contra `sites/genericos` (`next build` y `next start` con `MUESTRARIO=1` en 3123) y salieron byte por byte
iguales a las de la tarea 8 de comercios. Son 22 JPEG y 2 PNG. **Por qué:** `ejemplos.mjs` captura de Tienda Costanera su catálogo, no su
portada ni su local (`MUESTRAS`, molde `comercios`, tipo `catalogo`), y la primera pantalla de ese catálogo no lleva ninguna de las dos
fotos. La premisa de D27 («las 8 capturas muestran la portada vieja») era errónea. Para comprobar que las fotos nuevas se dibujan, se
sacaron dos capturas aparte de la portada y del local a 1440 (`.superpowers/sdd/capturas/cierre/verificacion/`, fuera de la carga): las dos
fotos se ven y cargan.

**Carpeta para la carga:** `.superpowers/sdd/capturas/cierre/muestras/`, la que toma la carga de la semilla con `CARPETA_DE_CAPTURAS_DE_AXS`.

**Si está mal:** si Fabricio quiere que la vidriera muestre la portada o el local de Costanera, hace falta una captura nueva en `MUESTRAS`
y en `CAPTURAS_DE_LOS_EJEMPLOS` de la semilla, con su texto en la plantilla; no es parte de este cierre.

## D7. Las fotos descargadas de Rocío Villalba y Perfumería Acosta pasan a la muestra (2027-01-01)

**Qué:** las 10 fotos de Rocío y las 26 de Acosta que eligió el rediseño (D2 y D3 de `2027-01-feat-rediseno-de-sitios`, con su fuente en
`.superpowers/sdd/rediseno/fotos/fuentes.md` y su lugar en `slots.json`) reemplazan los degradés de prueba en los datos de partida de los
dos sitios de muestra, como las de Tienda Costanera (D27 y D28 de comercios). Van a git, en `sites/genericos/public/muestrario/`, con un
archivo de fuentes al lado. Después se sacan de nuevo las capturas de las muestras.

**Por qué:** la tarea 6 encontró que las capturas de marca personal y perfumes que muestra la vidriera de Axs siguen con degradés, que D58 y
D59 del sitio de Axs no dejan mostrar. Las fotos existen desde el rediseño pero nunca se conectaron a la muestra. Son todas de Unsplash,
cuya licencia deja usarlas y publicarlas, y sin marcas legibles (las botellas con marca de decants son otras y no entran). Fabricio pidió
«Usa imagenes reales descargadas de intenert para los sitios».

**Si está mal:** volver a `foto(n)` en los datos de partida y borrar la carpeta; las fotos propias de cada clienta las reemplazan igual
desde el panel.

**Resultado (2027-01-01):** commit `0ade40c`. Quedaron conectadas 7 fotos de Rocío (`muestrario/marca-personal/rocio-<lugar>.webp`: portada, sobre
mí, las cuatro de la galería y la del atardecer) y las 26 de Acosta (18 de productos en `muestrario/perfumes/<slug>.webp`, la carpeta que la
semilla ya leía con `fotoDeProducto`, y 8 de secciones en `perfumes/secciones/`). WebP de 1200 px de ancho (la del camino entre palmares tiene
1120 px de origen y no se agranda), 2 MB en total, con `FUENTES.md` al lado. El texto alternativo de cada producto describe la foto y sale de
`TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES`; la semilla lo usa cuando la foto es la de la carpeta, y sigue con `Frasco de {nombre}, de {casa}`
con la de respaldo. La semilla sigue marcando esas fotos como ilustrativas (D40): son reales pero no son del producto, así que la leyenda
«Imagen ilustrativa» es verdad. El proxy de `sites/genericos` deja pasar `muestrario/marca-personal/` como ya hacía con las de perfumes y comercios.
**No se tocaron:** los seis `foto-N.png` compartidos, los datos mínimos y máximos de los dos moldes (son para probar límites; el muestrario los
muestra con `contenido=minimo|maximo`, y la vidriera y las capturas solo toman `contenido=muestra`) y los de decants. Las tres fotos de
«estilo de vida» de Rocío (`estilo-cafe-trabajo`, `estilo-cafe-pausa`, `estilo-camara-colina`) no entraron: el molde de marca personal no tiene
una sección para ellas. En la galería de Acosta, la última foto pasó a ser la de los estantes curvos y su leyenda cambió de «La vidriera en
diciembre» a «Los estantes del local», para que diga lo que se ve.

**Capturas:** sacadas de nuevo con `ejemplos.mjs` (`next build` y `next start` con `MUESTRARIO=1` en 3123, parado por PID) a
`.superpowers/sdd/capturas/cierre/muestras/`: 22 JPEG y 2 PNG (el script termina con `ERR_CONNECTION_REFUSED` en 3105, decants, como se esperaba).
Leídas sin abrir ninguna pantalla: las de marca personal muestran el retrato de Rocío con la cámara en sus cuatro paletas; las de perfumes, el
catálogo con las fotos reales de Ámbar Zarqa, Midad Noir, Ward Saffron y Oud Sahili en sus tres paletas; el abanico (`portada-abanico.png`) lleva
el retrato de Rocío y la portada de Acosta (estantes verdes). Ninguna muestra un degradé. Las de comercios no cambiaron (D6).

## D8. El `method="post"` del contacto sin JavaScript en Sabrina, decants y los genéricos (2027-01-01)

**Qué:** comprobado el M3 de la revisión final, que pedía repetir lo de D110 en los otros tres sitios. Con `next build` y `next start`
(Next 16.4.6, puertos 3124 a 3126) y un CMS de mentira en 3127 que sirve los fixtures de `@axs/cms-client` (sin base ni servicios reales),
`curl -L -X POST` con `Content-Type: application/x-www-form-urlencoded` a la página que dibuja el sitio, una vez con los tres campos que manda
el navegador (`nombre`, `contacto`, `mensaje`, los `name` del HTML servido, con espacios, `@`, `&` y tildes) y otra sin ningún campo.

| Sitio | Página | Con campos | Sin campos | A dónde termina | Acción de servidor |
|---|---|---|---|---|---|
| Sabrina | `/` (prerenderizada, `revalidate` de 1 minuto) | 200 | 200 | `/`, sin redirecciones ni dirección con datos | ninguna |
| Decants | `/` (prerenderizada) | 200 | 200 | `/`, igual | ninguna |
| Genéricos | `/s/<slug>` por el host `<slug>.lvh.me` (`DOMINIO_DE_SITIOS=lvh.me`) con `rocio-villalba`, `perfumeria-acosta` y `tienda-costanera` | 200 | 200 | `/` del mismo host, igual | ninguna |

**Lo observado:** (a) la página es la de siempre: quitados los `<script>` y los `<link>` (donde Next mete los datos de la respuesta y las
sugerencias de carga, que cambian con cómo se arma la respuesta), el HTML de cada POST mide lo mismo que el del GET y es idéntico en los
tres sitios, con el formulario dibujado (`id="contacto"`, un `<form method="post">`, un `<noscript>`); la única diferencia sin scripts es el
orden de un `<meta name="next-size-adjust">` en Sabrina y decants, que no lleva texto. (b) La salida de `next start` de los tres quedó sin
nada más que el aviso conocido de `output: standalone`: ningún `Failed to find Server Action`, ni `Invalid Server Actions request`, ni 500.
(c) Nada de lo escrito aparece en la respuesta ni en la dirección final, y el CMS de mentira no recibió más pedidos que los `GET` del contenido:
el POST no llega al CMS. (d) Sabrina y decants prerenderizan `/`: el POST responde con `x-nextjs-cache: HIT` y `x-nextjs-prerender: 1`, y el contenido es el de
la página prerenderizada; los genéricos la arman en cada pedido (`Cache-Control: private, no-cache, no-store`).

**Una salvedad que importa:** **decants no dibuja un formulario de contacto.** Su molde no admite la sección `contacto` (su diseño lo resuelve con
`enlaces`: el WhatsApp sale de los enlaces) y el HTML servido no trae ningún `<form>`. El POST a `/` se probó igual, porque
cualquier página puede recibirlo, y responde bien; pero el `method="post"` del catálogo no está en ese sitio hoy. Si un día el molde
admitiera `contacto`, la comprobación de arriba ya vale para él.

**Por qué:** D110 lo había comprobado solo en `/contacto` del sitio de Axs. Next trata un POST urlencoded a una página como una posible
acción de servidor, y en una página prerenderizada o en una que vive detrás de un proxy por host podía haber respondido 404, 500 o perder la
página; no pasa en ninguno. **Si está mal:** si una versión nueva de Next lo cambiara, el formulario volvería a perder lo escrito sin
avisar, que es lo que D110 ya acepta (el mensaje no se lee, el WhatsApp del `<noscript>` es el camino sin JavaScript).

**Proceso:** no hubo código que tocar, así que no hay commit de código. Los `next start` y el CMS de mentira se pararon por su PID; no se
creó ninguna base; los puertos 3124 a 3127 quedaron libres. Los builds escriben en `.next` de cada sitio (fuera de git).

## D9. Las leyendas de las galerías de Rocío y Acosta dicen lo que muestra la foto (2027-01-01)

**Qué:** al conectar las fotos (D7) quedaron leyendas de antes sobre fotos que no las muestran: «Decants listos para mandar a Clorinda»
sobre un frasco con su caja, «Costanera de Clorinda» sobre un atardecer y «Ruta 28, llegando a Las Lomitas» sobre un camino entre palmares.
Pasan a «Decants de 10 ml, listos para probar» (sobre la foto de los decants), «El frasco para regalar, con su caja», «El último sol sobre el
agua» y «Un camino de tierra entre palmares» (commit `7691f0e`, con un test que ata cada leyenda a su foto).

**Por qué:** revisión de la tarea 6b. Una leyenda que nombra un lugar que la foto no es se lee como falsa en una muestra que se vende.

**Si está mal:** son cuatro textos de los datos de partida; la clienta los cambia desde el panel.

## D10. La ola final de la revisión: el llamado de `/a-medida`, los espacios, el marco por tramo y lo que la vista previa no dibuja (2027-01-01)

**Qué:**

- **El llamado de D108 se omite solo si el cierre dibuja su botón.** En `/a-medida`, un cierre con título pero sin texto de botón es una
  combinación que el panel deja armar (los cuatro campos son opcionales): con el lujo a la vista, la página terminaba sin ningún botón al
  alta, en el enlace a la demo. Ahora el llamado va después del lujo y el cierre después del llamado. Sin el lujo no hay llamado: el
  botón del precio es el único. Commit `29970d8`.
- **Botón doble.** Con el cierre, «Pedí tu sitio a medida» sale dos veces: el del precio y el del cierre. Es lo que muestra la maqueta
  (`maquetas/axs/index.html`, líneas 474 y 507) y ahora lo fija un test también sin el lujo. Corrige lo que D5 decía sin aclarar esto.
- **Un texto de solo espacios cuenta como vacío** en el mapeo al contrato (garantía, enlace de la garantía, nota de los extras y los cuatro
  textos de los cierres), igual que lo cuenta la negativa de la migración con `btrim`. Antes, un título de solo espacios dibujaba un `h2`
  en blanco. Lo que tiene texto sale recortado. Mismo commit.
- **El marco por tramo, no por prefijo.** La regla de `headers()` pasó de `/((?!alta|vista-previa).*)` a `/((?!(?:alta|vista-previa)(?:/|$)).*)`:
  `/altair` y `/vista-previa-x` también llevan `frame-ancestors 'none'`. Next 16 acepta la expresión y se comprobó con `curl -sI` contra
  `next dev` (3106): `/altair` y `/vista-previa-x` con una política (la de la regla); `/alta` y `/vista-previa?token=x`, con una sola, la del
  proxy. Commit `3588b35`.
- **Ninguna vista previa dibuja los cierres.** No salen en la vista al costado del panel (D5) ni en la pestaña de la vista previa
  (`app/(vista-previa)/vista-previa/borrador`), que dibuja solo secciones: Axs edita el cierre en el panel y lo ve recién publicado. La
  garantía y la nota sí se ven, porque están dentro de la sección. El «Si está mal» de D5 describe el camino si se quiere verlos.

**Por qué:** la revisión final de la rama los dejó como Important y Minor; los dos primeros deshacían D108 o dejaban un `h2` vacío, y el
tercero un borde de seguridad que hoy da 404.

**Si está mal:** el llamado vuelve a depender solo de que haya cierre con una condición; el recorte es quitar `textoOpcional`; la regla del
marco vuelve a la expresión anterior.
