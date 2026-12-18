# Decisiones: molde de perfumerías

Registro append-only. Cada entrada: fecha, qué se decidió y por qué. Las decisiones de producto que
Fabricio delegó el 2026-12-17 llevan la marca **[Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las que más conviene revisar están en
`.superpowers/sdd/preguntas-4-y-4b.md`.

---

## D1: Fabricio delega las decisiones de producto (2026-12-17)

Fabricio, el 2026-12-17: "Tienes libertad de desicion, luego corregimos si es necesario, avanza
tambien con la 4 y 4b." **Qué:** el diseño decide toda pregunta de producto abierta y la marca.
**Por qué:** que ninguna tarea quede frenada esperando una respuesta.

## D2: Los productos son una colección propia (2026-12-17)

Una fila por producto, con su cliente, y no una lista dentro de una sección. **Por qué:** una
perfumería maneja cientos de referencias; varias secciones muestran los mismos productos; cada
versión del sitio copiaría el catálogo; y la tienda futura necesita esta abstracción (modelo,
sección 4). [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D3: Un producto se ve al guardarlo, sin pasar por publicar (2026-12-17)

Para sacarlo del sitio se desmarca `activo`. **Por qué:** los precios cambian todos los meses y
publicar el sitio por cada uno sería un trámite; la estructura de la página sí sigue con borrador.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D4: Género y familia olfativa, listas cerradas (2026-12-17)

Tres géneros y nueve familias, con etiquetas en `cms-client` que viajan en el contrato. **Por qué:**
los filtros necesitan valores fijos, y así ningún componente escribe la etiqueta. [Decidido por Axs
el 2026-12-17, a confirmar por Fabricio]

## D5: Máximo de 300 productos por cliente, como parámetro (2026-12-17)

**Por qué:** protege el peso del catálogo y la base; es más de lo que tiene una perfumería grande de
la ciudad. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D6: Permisos `productos.ver` y `productos.editar`, normales, de nivel cliente (2026-12-17)

La migración los suma a todo perfil con `sitio.editar`. **Por qué:** quien hoy edita el sitio tiene
que poder cargar productos; el mismo criterio que `sitio.publicar` en el proyecto 3. [Propuesta]

## D7: La consulta es la acción de la sección, con mensaje armado (2026-12-17)

`accion` y `mensajeDeConsulta` con `{producto}` y `{presentacion}` en cada sección que muestra
productos. **Por qué:** es "una sección muestra algo y tiene una acción" (modelo, sección 4); cuando
exista la tienda, cambia la acción y no los productos. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D8: Promoción con fecha opcional, que vence en hora de Argentina (2026-12-17)

Sin fecha, vale hasta que se quita. La vigencia la decide el endpoint con la función de la bandera.
**Por qué:** la mayoría tienen fecha, algunas son "hasta agotar". [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D9: Sin porcentaje de descuento en una etiqueta (2026-12-17)

Precio anterior tachado y precio de promoción, debajo de la foto. **Por qué:** el "-20 %" sobre la
foto es la pill que prohíben las reglas anti-IA. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D10: Catorce tipos en el molde, seis lugares, seis visibles al nacer (2026-12-17)

Portada, destacados, catálogo, promociones, local y contacto visibles; afuera cifras, propuestas y
contenidos. **Por qué:** es lo que una perfumería necesita mostrar primero, en el tope del rango del
modelo. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D11: "Presentación" como etiqueta de `sobreMi` (2026-12-17)

Para todos los moldes. **Por qué:** Payload tiene una etiqueta por tipo de bloque, y "Sobre mí" no le
sirve a un negocio. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D12: Paletas Azahar, Iris y Oud; Bodoni Moda y Jost (2026-12-17)

**Por qué:** tres climas distintos para el alta, lejos del dorado sobre crema; un didone es el
lenguaje de la perfumería y no se parece a marca personal. Los valores los cierra la tarea de diseño.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D13: Productos sin marco de tarjeta (2026-12-17)

Foto sobre `--superficie` y texto debajo, agrupados por espacio. **Por qué:** una grilla de productos
es lo esperado en un catálogo; sin borde ni sombra no cae en "tres tarjetas iguales en fila".
[Propuesta]

## D14: Filtros solo con 9 productos o más y dos valores distintos (2026-12-17)

**Por qué:** con pocos productos los filtros estorban. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D15: Promociones automáticas; sin vigentes, la sección no se dibuja ni frena (2026-12-17)

**Por qué:** la promoción se carga una vez en el producto; frenar una publicación o mostrar una
sección vacía porque se terminó una promoción es peor. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D16: Local sin mapa incrustado (2026-12-17)

Un botón abre el mapa del teléfono. **Por qué:** un mapa de terceros pesa, trae seguimiento y atrapa
el scroll en el celular. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D17: Seis productos de ejemplo al crear un sitio de perfumes (2026-12-17)

Activos, sin foto, marcados; no se publica con ellos activos y el endpoint público nunca los entrega.
**Por qué:** una perfumería que ve su sitio con el catálogo vacío no entiende lo que compra.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D18: Las secciones de lujo: Axs arma, el cliente muestra, mueve y edita textos (2026-12-17)

Sumar o quitar la sección y armar sus diapositivas pide `clientas.editar`; el cliente la oculta, la
mueve y edita títulos, textos y sus productos. **Por qué:** es la división del modelo (2.4): la
animación la toca solo Axs, el contenido no. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D19: La clave de material es texto validado contra el molde (2026-12-17)

**Por qué:** sumar un producto al lujo es un extra pago que no debería pedir una migración de la base.
[Propuesta]

## D20: El escenario es material con fondo horneado, no transparencia (2026-12-17)

**Por qué:** el vidrio de un frasco no se recorta limpio, y la transparencia en video necesita dos
formatos; el escenario se trata como una foto de borde a borde, con el texto siempre afuera.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D21: La demo es Casa Benítez, perfumería inventada, a medida, sin exclusivas (2026-12-17)

**Por qué:** un apellido común de Formosa la hace creíble; lo propio de la demo son las paletas, la
tipografía y el lujo, que es lo que se quiere vender. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D22: La demo dice que es una demo, sin dirección con número (2026-12-17)

Nota en el pie, WhatsApp de Axs, "Centro de Formosa". **Por qué:** que nadie la confunda con un
negocio real. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D23: Casas y productos inventados en la demo, con frascos propios (2026-12-17)

Cinco frascos de vidrio comprados por mayor, con etiquetas de las casas inventadas; los otros 13
productos con fotos fijas generadas con IA. La prueba con un producto real se hace en privado.
**Por qué:** usar marcas y frascos ajenos en publicidad de Axs es un riesgo innecesario; una
etiqueta propia es además la mejor prueba de que no se deforma. [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D24: El material de lujo vive fuera de git (2026-12-17)

El repo guarda el manifiesto y las sumas; los archivos se traen con un comando que las verifica.
**Por qué:** unos 30 MB por demo que quedarían para siempre en la historia con cada clip rehecho; el
almacenamiento de producción lo decide el proyecto 8. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D25: Un solo encuadre cuadrado para todo el material (2026-12-17)

1440 px con el producto en la mitad central. **Por qué:** el mismo archivo sirve recortado en
escritorio y en el celular, y se produce una sola vez. [Propuesta]

## D26: El lujo se ofrece en el lanzamiento solo si pasa la prueba (2026-12-17)

El código y la demo se construyen igual. **Por qué:** el modelo pide la prueba antes de prometerlo y
deja abierto si entra en el lanzamiento. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D27: Lo que este proyecto le extiende al proyecto 3 (2026-12-17)

La guardia de archivos mira los productos; la regla de archivos del cliente del sitio cubre las
relaciones a productos; el endpoint arma los productos filtrando siempre por el cliente del sitio (campo `clienta`);
`armarMolde` rechaza el lujo en un molde genérico. **Por qué:** son los puntos donde un rubro que
vende necesita algo que la biblioteca no tenía, sin cambiar su arquitectura. [Propuesta]

## D28: El plan se pone al día con el cierre del proyecto 3 y el estado del proyecto 4 (2026-12-18)

El diseño y el plan se escribieron el 2026-12-17, a mitad de la fase 2 del proyecto 3. Se compararon con
el código de `41ccb53` (el cierre del proyecto 3 más las tareas 0 y 1 del proyecto 4) y con el plan del
proyecto 4 puesto al día ese mismo día (`2027-01-feat-molde-marca-personal`, D29 a D54), con el mismo
método: cada nombre comprobado en el código o en el plan que lo crea. Se corrigieron `diseño.md`,
`tareas.md` y `README.md`. **Lo que cambió de nombre o de lugar:** los esquemas de las secciones viven en
`packages/cms-client/src/contrato.ts`; el texto sobre el acento es `--texto-sobre-acento` (D29); las
paletas se escriben con `armarPaletaDelCatalogo` y los tokens del catálogo; `textosDeEjemploSinCambiar`
es `textosQueSiguenDeEjemplo` (pura, en `cms-client`) más `reglaDelTextoDeEjemplo` (en el CMS, D49 del
proyecto 4); `enlaceDeAccion` vive en `packages/secciones/src/enlaces.ts`; la función de vencimiento de
la bandera es `banderaVigente`, con `finDelDia` privada; la guardia de archivos pregunta a
`secciones/archivosEnUso.ts`; el menú del panel es `panel/menu.ts`; los íconos van en kebab; la persona
dueña tiene el perfil «Titular» y los textos dicen «cliente». **Lo que la fase 2 del proyecto 3
contradice:** la vista previa tiene su propio layout raíz (D108), la vista al costado se abre por
defecto (D97), la carga inicial con `NODE_ENV=production` pide `-- --forzar` (D112), las capturas se
comparan con `compararCapturas.mjs --veredicto` y no «en cero diferencias» (D80, D82). **Lo que ya
estaba resuelto:** Payload 3.93.0 trae `orderable` (comprobado en sus tipos), y los íconos que el diseño
nombraba en PascalCase existen en Phosphor web 2.1.2 en kebab (`drop`, `storefront`, `arrow-left`,
`arrow-right`). El plan sigue con 15 tareas, en otro orden (D35). **Por qué:** con los nombres viejos
cada tarea se habría detenido en su primer paso; es lo que hizo el proyecto 4 con su D29. [Propuesta]

## D29: El acento, los botones y las paletas, como en el proyecto 4 (2026-12-18)

No existe `--sobre-acento`: el diseño lo heredaba del diseño del proyecto 4 de antes de su puesta al
día, que lo sumaba «a todas las paletas de todos los moldes». El texto sobre el acento es
`--texto-sobre-acento`, y los botones llenos (consulta, local, pasarela) son `BotonDeAccion`
`principal`, sobre `--acento-texto`; ninguno va sobre `--acento` con blanco. Las paletas Azahar, Iris y
Oud escriben solo la base del catálogo (24 valores) y las cubre el test de contraste de los moldes
genéricos de la tarea 10 del proyecto 4 (`textoSobreAcento` sobre `acento` y sobre `acentoTexto`,
`textoTenue`, y los pares de hoy). `azahar` nace en la tarea 1 con sus 24 valores, medidos (los valores
están en el plan; el par más justo es `textoTenue` sobre `fondoAlterno`, 5,10:1). **Por qué:** D94 del
proyecto 3 pasó los botones a `--acento-texto` porque el blanco sobre el acento de Sabrina daba 2,58:1, y
D30 y D31 del proyecto 4 (`2027-01-feat-molde-marca-personal`) separaron los tokens del catálogo para
que un molde genérico no invente los colores de las exclusivas de Sabrina. [Propuesta]

## D30: Las claves de cada tipo nacen con su contrato y su bloque (2026-12-18)

La tarea 1 ya no suma los cuatro tipos de perfumes ni los dos de lujo: los suman la 4 y la 6, cada una
con sus esquemas, sus bloques y sus migraciones, en un solo commit. La tarea 1 queda con el molde (con
las secciones que ya existen), la clave `perfumes`, sus lugares, su tipografía, la paleta `azahar` y el
vocabulario de producto. Los lugares pasan de la tarea 5 a la 1 y la tipografía de la 7 a la 1, porque
`LUGARES_INICIALES` y `TIPOGRAFIAS` son `Record<ClaveMoldeGenerico>` y la clave no compila sin ellos.
`armarMolde` mira el lujo antes que las exclusivas, así el mensaje dice «sección de lujo» y lleva el
prefijo `Molde «<clave>»: ` de los demás. **Por qué:** es el hallazgo H1 del escaneo previo del proyecto 4
(su D48): `BLOQUE_POR_TIPO`, `MAPEADORES`, `ICONOS_DE_TIPO` y `SeccionesDelMolde` recorren todos los
tipos, y con las claves solas ni la suite ni el tipado de la tarea 1 podían pasar. [Propuesta]

## D31: `Precio` nace en la tarea 3 de este proyecto (2026-12-18)

El componente `packages/secciones/src/basicos/Precio.tsx` lo creaba la tarea 14 del proyecto 4 y la
tarea 3 de este le sumaba la promoción. Con el orden de D35, la 3 de este proyecto corre antes que la 14
del 4: la 3 lo crea con la promoción, con los dos tests que traía la 14 (pesos sin decimales, «A
consultar» del sitio), y la 14 del 4 lo usa. **Hay que corregir una línea del plan del proyecto 4**
(`2027-01-feat-molde-marca-personal/tareas.md`, tarea 14: `Precio.tsx` pasa de «Create» a «usa el de la
tarea 3 del proyecto 4b», y sus dos tests de precio ya existen). No se tocó acá porque esa carpeta estaba
en revisión. **Por qué:** el catálogo (tarea 8) necesita el precio, y sin esto la 14 del 4 (y con ella la
12 y la 13) entraría al camino corto. [Propuesta]

## D32: Los textos de los precios se ven donde el sitio muestra precios (2026-12-18)

`textosDePrecios` se ve y se pide en el editor si el molde ofrece una sección con precio:
`propuestas`, `catalogo`, `destacados`, `promociones` o una de lujo (`TIPOS_CON_PRECIO`), y suma
`promocionHasta` («Hasta el {fecha}»). Sabrina sigue sin verlos. Precisa D40 del proyecto 4, que los
mostraba solo con `propuestas`. **Por qué:** un molde de perfumes no ofrece propuestas y muestra precios
en todas sus secciones de productos; con la condición de hoy, la perfumería no podría cambiar «Desde» ni
«A consultar». [Decidido por Axs el 2026-12-18, a confirmar por Fabricio]

## D33: Los productos se buscan antes de armar el contenido (2026-12-18)

`armarContenidoDeSitio` es síncrona y la llaman tres caminos: el endpoint de lo publicado, la vista
previa en una pestaña (`leerBorrador.ts`) y la vista al costado (`enVivo.ts`). Cada uno llama antes a
`productosDelSitio` con el cliente del sitio leído de la base, y el resultado viaja en
`ContextoDeArmado.productos`; los mapeadores siguen síncronos. En la vista al costado, los ids de
productos que manda el navegador solo eligen entre los del cliente del sitio. **Por qué:** el plan
decía que `armarContenidoDeSitio` buscaba los productos, pero no puede (no es asíncrona y no tiene la
`req`), y la vista al costado es el camino donde el dato viene del navegador: sin esto, un id ajeno
podría colarse por ahí (el Foco 2 suma ese caso). [Propuesta]

## D34: Un sitio de muestra de perfumes en la aplicación genérica (2026-12-18)

La carga inicial suma Perfumería Acosta (`perfumeria-acosta`), una perfumería inventada del centro de
Formosa, publicada con el molde `perfumes` y la paleta `azahar`, con los 18 productos inventados de la
sección 11 del diseño (un fixture compartido con Casa Benítez, `PRODUCTOS_DE_DEMOSTRACION`) y las fotos
de prueba del proyecto 4 hasta tener fotos fijas de los productos. Crece con las tareas 8 a 10 hasta
las seis secciones de D10, que son sus seis lugares. Dice que es una muestra, como la demo (D22). La
búsqueda en la web de los nombres inventados pasa de la tarea 13 a la 8, que los carga primero.
**Por qué:** Fabricio quiere ver un sitio de perfumería cuanto antes; Casa Benítez es a medida y llega al
final, después del lujo, y el plan no tenía una muestra del molde genérico como la de Rocío Villalba
(sección 13 del diseño del proyecto 4). Un apellido común de la región la hace creíble; si la búsqueda
encuentra una perfumería real con ese nombre, se cambia. [Decidido por Axs el 2026-12-18, a confirmar
por Fabricio]

## D35: El orden con el proyecto 4 y una sola línea de commits (2026-12-18)

Las tareas de este proyecto que llevan al sitio de muestra (1, 2, 3, 4, 8, 9 y 10) van después de las
tareas 4, 5, 6, 8, 11 y 12 del proyecto 4 y antes de sus tareas 7, 9, 9b, 10, 13, 14, 15 y 16; el resto
de este proyecto va al final, en el orden 7, 5, 6, 11, 12, 13, 14 y 15. Todo en una sola línea de
commits: la rama de este proyecto sale de la del 4 en su tarea 12 y lo que le queda al 4 se hace encima.
Al entregar, los PR se cortan en tramos encadenados. El detalle, tarea por tarea, está al principio de
`tareas.md`. Hito 1 (portada, presentación, catálogo y contacto): 11 tareas, unas 15 horas; hito 2 (las
seis de D10): 13 tareas, unas 18. **Por qué:** es el conjunto más chico de tareas del 4 que el sitio de
muestra necesita: lugares (4), reglas (5, que la 6 necesita), plantilla (6, que la 8 necesita para el
sitio en blanco), la aplicación (8), la silueta (11) y la portada (12). La 7 (dirección por subdominio en
el CMS), la 9 y la 9b (vistas previas), la 10 (sus paletas), la 13 y la 14 (sus secciones) no hacen falta
para ver un sitio publicado. Con dos ramas que se rebasan, la 14 del 4 y la 3 de este crearían el mismo
archivo. Cambia cuándo se puede fusionar el 4: su último tramo queda encima del primero de este
proyecto. [Propuesta; subir, abrir PR y fusionar lo decide Fabricio, a confirmar por Fabricio]

## D36: Casa Benítez copia lo de Sabrina, con su propio puerto (2026-12-18)

La demo tiene la estructura que el proyecto 3 dejó en el sitio de Sabrina: `proxy.ts`, los grupos
`(sitio)` y `(vista-previa)` con su layout raíz (D108 del proyecto 3), la vista previa en una pestaña y
la vista al costado (el panel la abre por defecto, D97 del proyecto 3), `robots.ts` y `sitemap.ts` en la
raíz. Usa la cabecera, el pie y el botón flotante genéricos del paquete, `jsonParaUnScript` y
`origenDelPanel` (`@axs/secciones/panel`). `LenisProvider`, `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts` y
los handlers se copian por tercera vez, con sus tests y el comentario de dónde salieron. Se verifica en
el puerto 3104. En desarrollo, `URL_BASE_DE_VISTA_PREVIA` apunta a un sitio a medida por vez. **Por
qué:** D50 del proyecto 4 (`2027-01-feat-molde-marca-personal`) decía que con un tercer sitio esas
piezas se mudaban al paquete, pero usan `next/headers` y Lenis, que `packages/secciones` no tiene:
mudarlas suma dependencias al paquete, contra la restricción de este plan; queda como un cambio aparte.
El 3103 lo usa la comparación de Sabrina (D44 del proyecto 4). Y `URL_BASE_DE_VISTA_PREVIA` es una sola
variable para todos los sitios a medida (D34 del proyecto 4); una base por cliente es otro cambio.
[Propuesta]

## D37: Detalles del plan que cambió la puesta al día (2026-12-18)

- **La foto del local** es obligatoria solo en `fotoYDatos`: la regla de foto faltante del proyecto 4
  mira los campos `required`, así que la tarea 4 le suma la condición por variante.
- **Los fixtures son por molde:** `SeccionesDelMolde` de marca personal recorre todo `TipoDeCatalogo` y
  pasa a `SeccionesDe<T>`; los de perfumes viven en `fixtures/perfumes.ts`, y el muestrario suma el
  parámetro `molde` (por omisión `marcaPersonal`, así las líneas de captura del 4 siguen valiendo).
- **`ContextoDePublicacion`** suma `productosActivos` (tarea 4) y `productosDeEjemplo` (tarea 5): las
  reglas de publicación siguen puras.
- **Los productos de ejemplo** se crean en `afterChange` del sitio, con la misma `req` (la misma
  transacción), y solo si el cliente no tiene productos: un sitio que se rehace no duplica el catálogo.
- **El aviso de promociones vacías** lo arma el CMS (`avisosDeVistaPrevia`); el componente
  `AvisosDeVistaPrevia` solo lo muestra.
- **`mensajeDeConsultaPara`** va en `packages/secciones/src/enlaces.ts`, junto a `enlaceDeAccion`, y sale
  por `@axs/secciones/acciones`.
- **Íconos del panel** para las secciones nuevas (`ICONOS_DE_TIPO`): `squares-four`, `sparkle`,
  `seal-percent`, `storefront`, `film-strip` y `star-four`, comprobados en Phosphor web 2.1.2.
- **Los radios del molde de perfumes** son los de la aplicación genérica hasta la tarea 7, que puede
  proponer otros con capturas (diseño, sección 5). [Decidido por Axs el 2026-12-18, a confirmar por
  Fabricio]
- **Safari y el iPhone** de las tareas 11 y 12 los prueba Fabricio: la máquina de verificación solo
  tiene el Chromium de Playwright (cierre del proyecto 3, «Lo no verificado»).
- **La tarea 5 va después de la 7:** la plantilla nace con el molde completo y no hay que agrandarla
  tarea por tarea.

**Por qué:** cada uno es lo que hacía falta para que la tarea se pueda ejecutar leyendo solo su texto y
termine en verde. [Propuesta, salvo lo marcado «a confirmar»]
