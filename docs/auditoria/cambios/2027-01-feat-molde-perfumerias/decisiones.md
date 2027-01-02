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

## D38: El plan se corrige con el escaneo previo antes de la tarea 1 (2026-12-19)

El escaneo previo del plan (`.superpowers/sdd/tareas-2027-01-feat-molde-perfumerias/preflight.md`, sobre `ab3346b`: 55 filas, H1 a
H10 y M1 a M11) encontró lo que habría hecho detener o salir mal a varias tareas, sobre todo las del hito 1. El coordinador decidió
aplicar todas sus resoluciones tal como están; se aplicaron en `tareas.md` y `diseño.md`, y las que deciden algo están en D39 a D50.
Además, el plan se puso al estado del proyecto 4: ya están hechas sus tareas 0, 1, 4 a 8, 11 y 12 (D29 a D69 de
`2027-01-feat-molde-marca-personal`), así que este plan arranca por su tarea 1, y todo va en la misma rama
`feat/molde-marca-personal` desde `ab3346b` (precisa D35: no hay una rama aparte que salga de la del 4). Ninguna tarea tuvo que juntarse
con otra: cada una compila sola con lo que lista. Las 15 tareas conservan su número. **Por qué:** cada tarea tiene que poder ejecutarse
leyendo solo su texto y terminar en verde, como pidió el proyecto 4 con su escaneo (su D48). [Propuesta, decidida por el coordinador]

## D39: Las migraciones se parten y cada tarea deja en verde los tests de migraciones (2026-12-19)

- **Valores, datos y tablas, por separado.** Postgres no deja usar un valor nuevo de un tipo enumerado en la transacción que lo agrega
  (D54 del proyecto 4). La tarea 2 tiene tres migraciones: `productos_permisos_valores` (solo el `ADD VALUE`, con el `down()` de
  `permiso_sitio_publicar`), `productos_permisos_datos` (el alta en los perfiles, como `datos_sitio_publicar`) y `productos` (las tablas
  y el campo del parámetro). Las tareas 1, 4 y 6 separan sus valores de sus tablas.
- **Revertir no borra filas:** toda migración que agrega valores escribe su `down()` con el patrón de D55 del proyecto 4
  (`comprobarQueNingunaFilaUsaLosValoresNuevos` y su `COLUMNAS_CON_VALORES_NUEVOS`, con su test contra la base). Un sitio con el molde
  `perfumes` o la paleta `azahar` impide revertir la tanda.
- **Los tests de migraciones del proyecto 4 asumían que nada posterior tocaba `sitios` ni sus tipos.** Cada tarea con migración (1, 3, 4
  y 6) suma las suyas a la lista que revierten y vuelven a aplicar `mudanza-de-contenido.test.ts` y `migracion-marca-personal.test.ts`, en
  orden inverso antes y directo después, y amplía `TABLAS_DE_LOS_BLOQUES` con sus bloques; la 2 suma `productos.*` a lo que reconstruyen
  `migracion-del-panel.test.ts` y `migracion-sitio-publicar.test.ts`.

**Por qué:** sin esto, la primera tarea con migración deja rojos tests que ya estaban verdes (H1 y H2 del escaneo). [Propuesta,
decidida por el coordinador]

## D40: Los permisos de productos llegan a todo lo que cuenta o clasifica permisos (2026-12-19)

La tarea 2 suma, además de la colección: la fila «Productos» en `MODULOS` de `panel/tablaDePermisos.ts` (sin ella los dos permisos no
aparecen en el editor de perfiles y nadie lo nota); `productos.*` al perfil que `scripts/adoptarPermisos.ts` crea con `sitio.editar`,
como hace la migración (D6); la colección en `CON_DATOS_DE_CLIENTA` de `reglas-de-aislamiento.test.ts`, con `admin.baseFilter`
(`filtroDelEspacio("clienta")`), `disableBulkEdit` y `disableBulkDelete`; el ítem del menú en `RUTAS_ASOCIADAS`; y los conteos de
permisos de `catalogo.test.ts` y `motor.test.ts` pasan a derivarse de `CATALOGO` en lugar de los números 27 y 18. **Por qué:** es lo que
el escaneo encontró roto o mudo con un módulo de permisos nuevo (H3). [Propuesta, decidida por el coordinador]

## D41: La fecha de una promoción es un día de calendario (2026-12-19)

El contrato lleva `promocionHasta` como `AAAA-MM-DD`, la fecha UTC del valor guardado (la que lee `finDelDia`), y `Precio` la escribe con
`Intl.DateTimeFormat("es-AR", { timeZone: "UTC" })`. Corrige el diseño, que la formateaba con la zona de Buenos Aires. **Por qué:**
Payload guarda una fecha de solo día a las 12:00 UTC desde el panel y a las 00:00 UTC desde la API (`contrato/bandera.ts`): con la zona
de Buenos Aires, la segunda se lee un día antes y el cartel «Hasta el 31 de enero» diría 30 (H9). La vigencia no cambia: la sigue
decidiendo `finDelDia`. Un test dibuja las dos formas guardadas con el mismo día. [Propuesta, decidida por el coordinador]

## D42: Cómo se carga el sitio de muestra de perfumes (2026-12-19)

- **Productos primero, sitio después.** La carga crea o actualiza los 18 productos del cliente (idempotente por cliente, nombre y casa),
  y recién después arma las secciones con una función propia, `seccionParaPayload`: quita los `productos` armados del catálogo y las
  promociones y pasa los destacados a los ids creados; el resto va por `enFormaDePayload`. **Por qué:** `enFormaDePayload` sube como
  archivo todo objeto con `url` y `textoAlternativo` y deja lo demás tal cual, y un bloque no guarda productos armados (H5).
- **Acosta lleva `generacion`,** como Rocío (D64 del proyecto 4), así la regla del texto de ejemplo también lo mira.
- **Cada producto tiene un `slug` explícito** en `PRODUCTOS_DE_DEMOSTRACION`, con un test de que es una etiqueta de subdominio y único.
  **Por qué:** `fotoDeProducto` vuelve al respaldo en silencio si el slug no lo es, y un slug sacado del nombre con tilde nunca tomaría
  la foto real (M2).
- **Un medio por producto, con su texto alternativo:** la foto de prueba se sube con el nombre del producto (`<slug>.<extensión>`) y el
  texto alternativo `Frasco de {nombre}, de {casa}` (el de `.superpowers/sdd/fotos-perfumeria/prompts.md`). **Por qué:** `asegurarMedio`
  busca por nombre de archivo, y con seis archivos para 18 productos el texto alternativo sería el del primero que la subió (M2).
  [El texto alternativo: Decidido por Axs el 2026-12-19, a confirmar por Fabricio]

## D43: El muestrario elige el molde y los fixtures de perfumes llevan sufijo (2026-12-19)

- **El muestrario tiene una tabla por molde genérico** en `sites/genericos/lib/muestrario.ts` (`{ molde, contenidos, ajustes }`), con el
  parámetro `molde` (por omisión `marcaPersonal`, así las líneas de captura del 4 siguen valiendo); un molde que no es genérico da 404.
  La tipografía la pone la página en un `div` con `TIPOGRAFIAS[molde].clases`: un layout no recibe los parámetros de la consulta (D64 del
  proyecto 4), y las variables pasan a toda sección de adentro (H6).
- **Los fixtures de perfumes llevan sufijo** (`seccionesDeMuestraDePerfumes`, ...): `fixtures/index.ts` ya exporta esos nombres desde
  marca personal y el barril no compila con dos. `SeccionesDelMolde` pasa a `SeccionesDe<T extends TipoDeCatalogo>` y los de perfumes
  crecen tarea a tarea: los cuatro nuevos en la 4, los nueve que ya tienen componente en la 8 (con voz de perfumería, para que el
  muestrario no capture «Soy Rocío» en un molde de perfumes), `enlaces` en la 7 (M5).

**Por qué:** con el muestrario fijo a marca personal, `molde=perfumes` saldría con la tipografía, la paleta y los textos de Rocío.
[Propuesta, decidida por el coordinador]

## D44: Las listas que vigila el test y la foto del local por variante (2026-12-19)

- **`listasDe` reconoce una relación `hasMany` como lista**, así `destacados.productos` puede tener su mínimo en `LISTAS_CON_MINIMO` sin
  que el test de listas falle; `productoEstrella.momentos` (de 2 a 4) entra a `LISTAS_CON_MINIMO` en la tarea 6 (H7).
- **La foto del local** es `campoImagen("imagen", false)` con la marca `custom.soloEnLaVariante: "fotoYDatos"`, y la regla de foto
  faltante la sigue con el mismo mensaje; una sección oculta no la pide en ninguna variante y la vista previa no la avisa dos veces (D57
  del proyecto 4). Precisa D37. **Por qué:** `campoFotoDeCatalogo` es obligatoria en toda variante (D58 del proyecto 4) y la regla mira
  justo ese `required`: con él, `datos` no podría publicarse sin foto; sin él, la regla no la vería (M6).

[Propuesta, decidida por el coordinador]

## D45: Las paletas de Casa Benítez nacen con valores de partida en la tarea 6 (2026-12-19)

`paletas/casaBenitez.ts` entra en la tarea 6, junto con el molde que las lista, con dos bases de 24 valores medidas (todos los pares de
D29 pasan AA; el más justo, `textoTenue` sobre `fondoAlterno`, da 5,51:1 en Piedra y 6,61:1 en Noche; los valores están en el plan). La
tarea 13 las cierra con capturas. Corrige el plan, que las dejaba sin valores hasta la 13. **Por qué:** el proyecto 4 fijó que ningún
molde lista una paleta sin valores y cuatro tests lo exigen (`paletas.test.ts`, `catalogo.test.tsx` y `bandera.test.tsx`, que lanza al
cargar el archivo); es el mismo defecto que tuvo el 4 (H8). [Propuesta, decidida por el coordinador]

## D46: El lujo sale por su propia entrada y la aplicación genérica no puede importarla (2026-12-19)

Las secciones de lujo viven en `packages/secciones/src/lujo/` y salen por `@axs/secciones/lujo` (`"./lujo"` en `package.json`,
clasificada en `clienteLiviano.test.ts`), fuera de `src/index.ts` y de `REGISTRO_DE_CATALOGO`. Un test de `sites/genericos`
(`sinLujo.test.ts`) falla si un archivo de la aplicación la importa o si `REGISTRO_GENERICO` tiene un tipo de lujo. La tarea 12 suma
`lujo/registro.ts` y `lujo/tipos.ts` a sus archivos (sin eso el producto estrella no se registraba). **Por qué:** CLAUDE.md y las reglas
anti-IA (sección 5) dicen que el frame-sequence, el canvas y el video por tramos nunca van en un molde genérico; del lado del CMS lo
cubre `armarMolde`, y del lado del paquete solo lo cuidaba la convención (M4). [Propuesta, decidida por el coordinador]

## D47: Las fotos de los productos, lo que se ve sin JavaScript y la ficha (2026-12-19)

- **Cada foto de producto va con `recorte`,** en una caja con su proporción (1:1 en la grilla, 4:5 en los destacados, 3:2 en el local), y
  con `carga="lazy"` fuera de lo que se ve al abrir (después de los primeros 12 en el catálogo). **Por qué:** `ImagenOSilueta` ya no pone
  `loading` ni tamaño por su cuenta (D67 y D68 del proyecto 4), y una foto perezosa sin caja mueve la página (M1).
- **Los productos y sus precios se ven sin JavaScript:** no entran con `Reveal` desde opacidad 0; `Reveal` va solo en los títulos o con
  `opacidadInicial` mayor que 0. Es lo mismo que la portada (D69 del proyecto 4): lo que el visitante busca no puede depender de un
  script (M1).
- **La ficha maneja Escape y el foco de vuelta de forma explícita** (`onCancel` y el foco al producto que la abrió), y el test prueba eso
  despachando `cancel`; el comportamiento nativo se mira en Chromium al mirar el sitio de muestra. **Por qué:** happy-dom no traduce
  Escape en `cancel` ni devuelve el foco, así que el test del plan no podía ponerse en rojo por la conducta (M3). Se suma el test de
  `mostrarFiltros` apagado con 9 productos o más.

[Propuesta, decidida por el coordinador]

## D48: Detalles del CMS que corrigió el escaneo (2026-12-19)

- **`ContextoDeArmado.productos`, `ContextoDePublicacion.productosActivos` y `productosDeEjemplo` son opcionales,** vacíos por omisión:
  obligatorios, rompían los literales de cuatro archivos de tests (M11).
- **El aviso de promociones sin vigentes lo suma `leerBorrador.ts` después del armado,** mirando si la sección del contenido armado
  trae productos; `avisosDeVistaPrevia` sigue pura y sin productos. Corrige D37, que lo ponía en `avisosDeVistaPrevia`: esa función no
  sabe qué promoción está vigente (M8).
- **La guardia de fotos en uso cuenta los productos con una consulta propia** dentro de `impedirBorrarArchivoEnUso`: `archivosEnUso.ts`
  es puro sobre un documento de sitio y sumarle `productos` no alcanzaba (M7). La colección fija `typescript.interface: "Producto"`, y el
  `Producto` de Payload y el del contrato se importan con alias.
- **Íconos del panel:** `destacados` usa `medal` y `local` usa `map-pin`. Corrige D37 (`sparkle` y `storefront`), que repetían los de
  `proposito` y `marcas`, dos secciones que el molde de perfumes ofrece en la misma lista del editor (M11).
- **`aPrecio` recibe `ahora`** y su llamador, `bloques/propuestas.ts`, entra a la tarea 3; los `precio` de los fixtures de propuestas
  suman `promocional: null` y `promocionHasta: null` (H9).
- **La tarea 1 suma `NOMBRES_PARA_LOS_LUGARES.perfumes` («perfumería»)** y las cuatro fuentes a los dos tests que simulan
  `next/font/google` (`muestrario.test.tsx` y `sitio.test.tsx`), que sin eso caen enteros (H4). Las fuentes de los dos moldes quedan
  declaradas juntas en `tipografias.ts` y todo sitio genérico las precarga: se mide en la tarea 15, no se resuelve ahora.

[Propuesta, decidida por el coordinador]

## D49: Los productos de ejemplo los crea el hook de la plantilla y nacen destacados (2026-12-19)

`llenarConLaPlantilla` crea los seis productos de ejemplo de un sitio de perfumes, con la misma `req` (la misma transacción),
`overrideAccess: true` y `user: ACTOR_DE_SISTEMA`, solo si el cliente no tiene productos, y pone los tres primeros en
`destacados.productos` antes de que corran las reglas de cada guardado. Si el cliente ya tiene productos, no crea nada y los destacados
nacen ocultos. La plantilla trae `productos: []` en el catálogo y las promociones, y `textosDePrecios.promocionHasta` como texto
aceptable. Un test ata que la plantilla no repite ningún texto visible de `contenidoDeAcosta`. Corrige D37, que los creaba en
`afterChange`. **Por qué:** en `afterChange` nadie los destacaba y la vista previa del alta mostraba los destacados vacíos (M9); creados
antes de guardar, entran en el mismo sitio y en la misma transacción, y si el alta falla no queda ningún producto. Los hooks de
`productos` ven al usuario de la `req`, por eso el actor de sistema. [Decidido por Axs el 2026-12-19, a confirmar por Fabricio]

## D50: Los textos de los controles, el lockfile y el orden de despliegue (2026-12-19)

- **Ningún `aria-label` escrito en un componente:** los `textos` del catálogo y de los destacados suman `cerrar` (el botón de la ficha) y
  los de la pasarela, `anterior` y `siguiente`. El botón flotante genérico, que el 4 dejó con su `aria-label` escrito (D64 del proyecto
  4), no se toca acá. **Por qué:** CLAUDE.md pide que todo texto llegue del CMS, y el detector de textos escritos deja pasar los
  `aria-label` (M10). [Decidido por Axs el 2026-12-19, a confirmar por Fabricio]
- **El lockfile de Casa Benítez:** si `pnpm install --offline` no resuelve sin red, el importador nuevo se suma a mano con las versiones
  de Sabrina, como hizo D64 del proyecto 4, y `pnpm install --frozen-lockfile --offline` tiene que pasar.
- **El CMS sale antes que los sitios:** el contrato pasa a pedir `textosDePrecios.promocionHasta`, y un sitio nuevo contra un CMS viejo
  no lo encontraría (M10).

[Propuesta, salvo lo marcado «a confirmar»]

## D51: Lo que la tarea 1 resolvió al sumar el molde, sus lugares, su tipografía y el vocabulario de producto (2026-12-19)

- **Dos migraciones en un lote propio:** `20261219_195242_perfumes_valores` (los `ADD VALUE` del molde `perfumes` y de las paletas
  `azahar`, `iris` y `oud`, en `sitios` y en `_sitios_v`) y `20261219_195243_perfumes_lugares` (`parametros.lugares_por_molde_perfumes`,
  `NOT NULL DEFAULT 6`). El CLI generó una sola con las dos cosas; se partió a mano (D39). Los dos `down()` empiezan con
  `comprobarQueNingunaFilaUsaLosValoresNuevos` (D55 del proyecto 4), con `COLUMNAS_CON_VALORES_NUEVOS` (el molde y la paleta de las dos
  tablas) y su test contra la base, y lanzan `No se puede revertir el molde de perfumes: la tabla «<tabla>» usa el valor «<valor>» en
  «<columna>», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no borra nada.` Ninguna borra filas.
- **Los tests de migraciones del 4 revierten solo la de valores de perfumes.** La de lugares toca `parametros`, no `sitios` ni sus tipos.
  `mudanza-de-contenido.test.ts` usa una lista aparte, `MIGRACIONES_DE_PERFUMES`, en lugar de estirar `MIGRACIONES_DE_MARCA_PERSONAL`
  hasta `_perfumes_valores`: con `migracionesEntre` eso habría revertido también `_lugares` del proyecto 4, que no toca `sitios`. Las
  tareas 3, 4 y 6 suman las suyas a esa lista. Suma un test de que el molde y las paletas de después siguen en sus tipos tras revertir y
  volver a aplicar, porque sin él el test pasaba igual con `perfumes` perdido.
- **«Presentación» cambia lo que se lee en todos los moldes,** también en el panel de Sabrina: la etiqueta del bloque y los mensajes que
  nombran la sección (`Falta la foto en «Presentación».`, `«Presentación» todavía tiene el texto de ejemplo en «Título».`). Los ocho
  tests que la nombraban pasan a la etiqueta nueva. El copete «Sobre mí» de los fixtures y de la plantilla de marca personal es
  contenido y no cambia. Sabrina no dibuja la etiqueta del tipo.
- **Tipografía:** Bodoni Moda con su itálica (como Newsreader en marca personal, para un título en itálica sin itálica falsa) y Jost
  normal, sin el eje `opsz` de Bodoni (Newsreader tampoco lo pide). Si con capturas el didone pide el corte óptico de los títulos
  grandes, lo suma la tarea 7. Las cuatro fuentes quedan declaradas en `tipografias.ts` y todo sitio genérico las precarga: el costo en
  el LCP se mide en la tarea 15. Los dos tests que simulan `next/font/google` suman `Bodoni_Moda` y `Jost` (H4), y `sitio.test.tsx` suma
  que un sitio de perfumes lleva la tipografía y la paleta de su molde.
- **El vocabulario de producto sale por la entrada principal** (`@axs/cms-client`), no por `@axs/cms-client/claves`: lo usan el CMS
  (tarea 2) y las secciones de productos, que ya importan de ahí. Los tipos son `Genero` y `FamiliaOlfativa` (`Familia` ya es la familia
  de una variante).

**Por qué:** son los detalles que la tarea 1 dejaba abiertos. [Propuesta, decidida por el implementador]

## D52: Lo que la tarea 2 resolvió al sumar la colección de productos y sus permisos (2026-12-19)

- **Tres migraciones en un lote propio** (D39): `20261219_202150_productos_permisos_valores` (los dos `ADD VALUE` de
  `enum_perfiles_permisos`, antes de `registro.ver`), `20261219_202151_productos_permisos_datos` (`productos.ver` y
  `productos.editar` a todo perfil con `sitio.editar`, renumerado en orden alfabético, como `datos_sitio_publicar`) y
  `20261219_202152_productos` (las tablas, los tipos `enum_productos_genero` y `enum_productos_familia`, y
  `parametros.maximo_de_productos`, `NOT NULL DEFAULT 300`). El CLI generó una sola; se partió a mano. Bajan en orden inverso:
  la de tablas suelta las tablas con sus productos, como las de bloques de marca personal; la de datos borra todas las filas
  `productos.*`, como `datos_sitio_publicar` (sin eso la de valores no podría bajar nunca); la de valores sigue el patrón de
  D55 del proyecto 4: `comprobarQueNingunaFilaUsaLosValoresNuevos` con su `COLUMNAS_CON_VALORES_NUEVOS`
  (`perfiles_permisos.value`) y su test contra la base, y lanza `No se puede revertir la colección de productos: la tabla
  «perfiles_permisos» usa el valor «productos.ver» en «value», que agregó esta tanda. Cambiá esas filas a mano antes de
  revertir: la migración no borra nada.` si se la revierte sola con un perfil que los guarda.
- **Los tests de migraciones:** `migracion-del-panel.test.ts` y `migracion-sitio-publicar.test.ts` revierten antes las dos de
  permisos de productos y las vuelven a aplicar al final (H1); el test del orden de `sitio.publicar` lee las filas antes de que
  vuelvan, porque la de datos de productos les suma las suyas. `migracion-de-perfiles.test.ts` descuenta `productos.*` de lo
  que espera de la Editora, como ya hacía con `sitio.publicar`. `mudanza-de-contenido.test.ts` (`MIGRACIONES_DE_PERFUMES`) y
  `migracion-marca-personal.test.ts` (`POSTERIORES_DE_LOS_TIPOS`) no cambian: estas migraciones no tocan `sitios` ni sus tipos,
  y los dos siguen en verde.
- **El cliente del producto** usa los mismos hooks que las fotos, que pasan a recibir sus textos:
  `asignarClientaAlCrear(mensajes)` y `rechazarClienteAjenoAlEditar(mensajes)` en `archivosDeClienta.ts`; las fotos y los
  videos siguen con los suyos (`asignarClientaDelArchivo` y `rechazarClientaFueraDelAlcance`, sin cambios), y los productos
  dicen `Esta persona no tiene un cliente al que cargarle productos.` y `Hay que elegir de qué cliente es este producto.`
  El campo es `campoClientaDelArchivo`, no obligatorio, con la clave foránea en `set null`: **borrar un cliente deja sus
  productos sin cliente, como hoy deja sus fotos** (`medios_clienta_id_clientas_id_fk ... ON DELETE set null`, en la base
  inicial). Nadie de un cliente los alcanza y Axs los ve sin cliente.
- **La foto del producto** es `campoImagen("imagen", false)` (su `filterOptions` ofrece las fotos del cliente del documento) y
  un hook, `fotoDelClienteDelProducto`, la juzga en cada guardado y para todos, sobre el producto resultante: una foto de otro
  cliente y una que no existe dan `Esa foto no es del cliente de este producto.` (mensaje nuevo, en `imagen`). Al ser sobre el
  resultado, también impide que Axs pase un producto a otro cliente con la foto del primero.
- **El máximo** cuenta todos los productos del cliente (activos o no, de ejemplo incluidos) y solo al crear, con
  `ReglaIncumplida` (400). No cubre dos altas a la vez ni que Axs mude productos a un cliente que ya está en su tope.
- **`deEjemplo`** tiene un acceso de campo que da `false` siempre y va oculto en el panel; lo escriben la carga y los hooks
  con `overrideAccess`.
- **El menú:** el ítem «Productos» (ícono `package`, `/collections/productos`) va después del sitio en el espacio de un cliente,
  con `productos.ver`, aunque el cliente todavía no tenga sitio. No va en `RUTAS_ASOCIADAS`: su ruta ya es la de la colección y
  la ficha y el alta cuelgan de ella, como Perfiles; un test lo fija. Lo ve todo cliente cuyo perfil tenga el permiso, también
  Sabrina y los de marca personal, que todavía no muestran productos. [A confirmar por Fabricio]
- **El editor de perfiles** muestra la fila «Productos» después de «Contenido del sitio», con Ver y Editar. Los conteos de
  `catalogo.test.ts` y `motor.test.ts` salen de la tabla del diseño y de `CATALOGO` (D40).
- **La descripción guardada de la Editora no cambia** («Edita el contenido del sitio, las fotos y los videos.»): la escribe la
  migración de datos de perfiles y `permisos:adoptar` tiene que crearla igual.

**Por qué:** son los detalles que la tarea 2 dejaba abiertos. [Propuesta, decidida por el implementador, salvo lo marcado]

## D53: La vuelta atrás no borra el catálogo y el máximo también se mira al mudar un producto (2026-12-19)

Corrige dos puntos de D52, después de la revisión de la tarea 2.

- **El `down()` de `20261219_202152_productos` se niega sin tocar nada si `productos` tiene filas**
  (`comprobarQueNoHayProductos`): `No se puede revertir la colección de productos: la tabla «productos» tiene <n> productos.
  Pasalos a mano a otro lado o borralos antes de revertir: la migración no borra productos.` (en singular con uno). Corrige D52,
  que la dejaba soltar las tablas con lo cargado. **Por qué:** Payload revierte cada migración en su propia transacción y corta en
  la primera que falla; con las de la tarea 1 en el mismo lote y un sitio de molde `perfumes`, revertir borraba el catálogo y recién
  después se negaba `20261219_195242_perfumes_valores`. Como es la primera en bajar, la tanda entera queda como estaba.
- **El máximo de productos se mira al crear y al cambiar el cliente de un producto**, con el mismo mensaje. Editar un producto sin
  mudarlo no se mira: un cliente que ya está en su tope sigue editando lo suyo. Corrige D52, que lo miraba solo al crear y decía
  que solo Axs podía mudar productos: también los muda quien trabaja para varios clientes, dentro de su alcance.
- **Queda como está:** dos altas a la vez leen el mismo conteo y las dos pasan, así que el tope se puede pasar en tantas altas
  simultáneas como haya. Es un tope blando que cuida el peso de la página, no un límite de seguridad ni de cobro.

[Propuesta, decidida por el coordinador tras la revisión]

## D54: Lo que la tarea 3 resolvió al sumar el precio promocional y el componente `Precio` (2026-12-19)

- **Una migración, la última de la tanda:** `20261219_210146_precio_promocional` suma `precio_promocional` (numérico) y
  `precio_promocion_hasta` (fecha con hora) a las tres tablas con un precio (`sitios_blocks_propuestas_propuestas`, su versión
  y `productos_presentaciones`) y `textos_de_precios_promocion_hasta` a `sitios` y a `_sitios_v`. No suma valores a tipos
  enumerados, así que no hace falta partirla (D39). Su `down()` empieza con `comprobarQueNingunPrecioTengaPromocion` (D55 del
  proyecto 4): si alguna fila de esas tres tablas tiene un monto de promoción o un día, lanza `No se puede revertir el precio
  promocional: la tabla «<tabla>» tiene <n> precios con promoción. Quitá esas promociones a mano antes de revertir: la
  migración no borra promociones.` sin tocar nada. Como baja primero, la tanda no queda a medio revertir. **El texto de la
  fecha de los ajustes sí se pierde al revertir:** es un rótulo del sitio y no un dato del cliente, y vuelve a nacer con la
  plantilla; si se prefiere que también frene, es una línea más en la comprobación. Un test compara la lista de tablas con las
  columnas de la base.
- **Los tests de migraciones que revierten esas tablas la bajan antes y la vuelven a subir después:** `mudanza-de-contenido`
  (su lista `MIGRACIONES_DE_PERFUMES` pasa a ser `perfumes_valores` y esta, no un tramo seguido: entre las dos están las de los
  lugares y los productos, que no tocan `sitios`), `migracion-marca-personal` (`POSTERIORES_DE_LOS_TIPOS`, porque soltar las
  tablas de las propuestas se lleva las columnas nuevas) y `migracion-productos` (soltar `productos_presentaciones`). Sin eso
  el esquema de después no es el de antes (H2).
- **`finDelDia` vive en `contrato/promocion.ts` y `bandera.ts` la reexporta.** El plan la dejaba en `bandera.ts`, pero
  `comunes.ts` (`aPrecio`) la necesita y `bandera.ts` importa `comunes.ts`: era un ciclo. La bandera y la promoción usan la
  misma función, con el mismo comentario de cómo guarda Payload una fecha de solo día (D41).
- **`aPrecio(precio, ahora)` deja salir la promoción solo si vale y es menor que el precio.** Vigente: con monto de promoción y,
  si tiene día, antes del fin de ese día en hora de Argentina; sin día, vale. Una promoción mayor o igual que el precio, o sin
  precio, solo llega de un dato guardado saltando la regla de cada guardado: no sale, así el sitio nunca tacha un precio menor.
  El día sale como `AAAA-MM-DD` (la fecha UTC del valor guardado) solo si la promoción sale; el esquema del contrato lo exige
  con `z.iso.date()`, que rechaza un día que no existe.
- **Las reglas de cada guardado leen una marca, no el nombre de un campo:** `campoPrecio` pone `custom.esPrecio` en su grupo, y
  `incumplimientosDeLasPromociones` (en `reglas/cadaGuardado.ts`) juzga todo grupo marcado, dentro de las propuestas de un
  borrador y de las presentaciones de un producto. El producto las juzga en un hook propio, `promocionesDelProducto`, sobre el
  producto resultante (lo guardado con el cambio encima), así que cambiar el precio de una presentación se mira contra la
  promoción que ya tenía. La ruta del error es `…precio.promocional`, con el número de la presentación o de la propuesta.
- **El precio de promoción es un entero positivo** (`validarPromocional`, con su mensaje) y el día, una fecha de solo día. Una
  promoción con día pero sin monto de promoción no es una promoción: no sale ni se juzga.
- **`textosDePrecios.promocionHasta` es obligatorio donde se piden los textos** (campo de hasta 40 caracteres; «Hasta el
  {fecha}» entra) y la plantilla de marca personal lo trae. `{fecha}` no es un marcador de la plantilla (esos son `{nombre}` y
  `{marca}`): lo cambia el sitio por el día. Un sitio de marca personal que ya existía sin ese texto no publica hasta que lo
  complete, y el contrato lo arma vacío mientras tanto. `TIPOS_CON_PRECIO` (`ajustes.ts`) reemplaza a
  `soloSiElMoldeOfrecePropuestas`; por ahora solo `propuestas`.
- **`Precio` escribe `$ 85.000`** (`Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" })` sin decimales), el día
  como «31 de enero» (día y mes, en UTC) y no escribe ningún texto: sin precio (`null`) no dibuja nada; con promoción y sin el
  texto de la fecha del sitio, no dibuja la fecha; con «desde» y promoción, el texto va antes de los dos montos. Los fixtures de
  las propuestas de marca personal llevan `promocional: null` y `promocionHasta: null`: ninguna se ve en promoción todavía.

**Por qué:** son los detalles que la tarea 3 dejaba abiertos. [Propuesta, decidida por el implementador]

## D55: La vuelta atrás del precio promocional tampoco borra el texto de la fecha que el cliente cambió (2026-12-19)

Corrige D54 y precisa tres detalles que dejó la revisión de la tarea 3.

- **El `down()` de `20261219_210146_precio_promocional` también se niega, sin tocar nada,** si `sitios.textos_de_precios_promocion_hasta`
  o su versión (`_sitios_v.version_textos_de_precios_promocion_hasta`) tiene un texto distinto del que pone la plantilla («Hasta el
  {fecha}», `TEXTO_DE_LA_PLANTILLA`). Vacío, nulo o igual al de la plantilla baja como antes. El mensaje dice cuántos sitios (cuenta
  cada sitio una vez aunque lo tenga cambiado en lo publicado y en varias versiones): `No se puede revertir el precio promocional:
  <n> sitios tienen cambiado el texto de la fecha de la promoción («Hasta el {fecha}» es el de la plantilla), en la tabla «sitios» o
  en sus versiones. Dejá esos textos vacíos o como los de la plantilla a mano antes de revertir: la migración no borra textos.` (en
  singular con uno). **Por qué:** ese texto es un campo que el cliente edita; D54 lo daba por perdible porque la plantilla lo vuelve a
  poner, pero la plantilla solo corre al crear el sitio. Frenar con cualquier texto no vacío trabaría a todo sitio nacido de la
  plantilla, que ya lo trae; por eso se frena solo con uno distinto. Un test ata la constante al texto de la plantilla de marca personal.
- **El texto de la fecha tiene que llevar `{fecha}`:** el campo lo valida al publicar (`Tiene que incluir {fecha}, el lugar donde va
  el día en que vence la promoción. Por ejemplo: Hasta el {fecha}`); sin el marcador se dibujaba sin día. En un borrador no se mira,
  como el resto de los obligatorios.
- **`Precio` pide `minimumFractionDigits: 0` además del máximo:** el mínimo por defecto de una moneda es 2 y un motor que no relajó esa
  regla tira `RangeError` al importar, lo que rompería todos los básicos.

[Propuesta, decidida por el coordinador tras la revisión]

## D56: Lo que la tarea 4 resolvió al sumar las secciones de productos y su armado (2026-12-19)

- **Dos migraciones en un lote propio** (D39): `20261219_214626_perfumes_secciones_valores` (los cuatro `ADD VALUE` de
  `enum_accion_destino`: `catalogo`, `destacados`, `promociones` y `local`) y `20261219_214627_perfumes_secciones_bloques` (las tablas
  de los cuatro bloques y sus versiones, sus variantes y `sitios_rels` y `_sitios_v_rels`, donde Payload guarda los destacados). El CLI
  generó una sola; se partió a mano. La de valores sigue el patrón de D55 del proyecto 4 (`comprobarQueNingunaFilaUsaLosValoresNuevos`
  con su `COLUMNAS_CON_VALORES_NUEVOS`, las 18 columnas que rearma su `down()`, y un test contra la base). La de bloques baja primero y,
  antes de tocar nada, hace la misma comprobación y se niega si alguna de las ocho tablas de las secciones (con sus versiones) tiene
  filas: `No se pueden revertir las secciones de productos: la tabla «<tabla>» tiene <n> secciones guardadas. Quitalas a mano de los
  sitios y de sus versiones antes de revertir: la migración no borra secciones.` (en singular con una). La de valores dice `No se
  pueden revertir las secciones de productos: la tabla «<tabla>» usa el valor «<valor>» en «<columna>», que agregó esta tanda. Cambiá
  esas filas a mano antes de revertir: la migración no borra nada.` Ninguna borra filas.
- **Los tests de migraciones las suman a sus listas** (H2): `MIGRACIONES_DE_PERFUMES` (`mudanza-de-contenido`) y
  `POSTERIORES_DE_LOS_TIPOS` (`migracion-marca-personal`, que además amplía `TABLAS_DE_LOS_BLOQUES` con las cuatro), en orden inverso
  antes y directo después; y `migracion-productos` baja la de bloques antes de soltar `productos` y la vuelve a subir después: las
  relaciones de los destacados tienen su clave foránea hacia esa tabla y el `DROP ... CASCADE` se la llevaría.
- **Un solo mensaje para un producto ajeno, uno que no existe y algo que no es un id:** `Ese producto no es del cliente de este
  sitio.` (diseño, sección 10), en la ruta del campo (`secciones.<n>.productos`). El plan ponía `Ese producto no existe.` para un id que
  no existe; con dos mensajes la respuesta diría qué ids existen en otros clientes, y la regla de archivos ya usa uno solo por la misma
  razón. [A confirmar por Fabricio]
- **`productosDelSitio(req, sitio, opciones)` corta sin cliente:** recibe `sitio.clienta` como id, cliente poblado o `null`, y sin uno
  devuelve una lista vacía sin preguntar nada a la base (un filtro con `null` entregaría los huérfanos de otros clientes). Siempre filtra
  por ese cliente y por activo (un producto sin `activo` guardado cuenta como activo, como en la regla de la foto de la colección); con
  `publico`, además sin los de ejemplo, con foto y con una foto del mismo cliente (una foto que se mudó a otro cliente deja al producto
  sin foto). Con `ids`, solo esos, en ese orden, sin repetir y sin lo que no es un id posible (hasta 50). Lee con `overrideAccess` y la
  petición de quien llama; el endpoint de lo publicado arma una con `createLocalReq`, porque recibe la instancia y no una petición.
  `productosParaLasSecciones` decide qué buscar: todos si se muestran un catálogo o unas promociones, solo los elegidos si se muestran
  solo destacados, nada si no hay ninguna sección de productos.
- **Dos barreras, cada una con su test:** la búsqueda filtra, y el armado (`contrato/productos.ts`, `aProducto`) vuelve a descartar un
  producto de otro cliente, uno inactivo y, en lo publicado, uno de ejemplo o sin una foto del cliente; en la vista previa sale con la
  foto nula (silueta). Cada precio pasa por `aPrecio(precio, contexto.ahora)`. Un producto que el contrato no acepta (un dato guardado
  saltando las reglas) se descarta solo: los productos se publican al guardarse, sin la publicación del sitio, y uno roto no puede dejar
  al sitio entero sin contenido. Los destacados eligen entre los del contexto: un id ajeno o desactivado simplemente no está.
- **El cliente de los productos en las vistas previas** es el leído de la base (`acceso.clienta`, el del `slug` que `sitioDeLaVistaPrevia`
  ya comprobó contra el sitio), nunca el de lo que manda el navegador.
- **Los textos de cada sección:** el catálogo, los ocho del diseño (`todos`, `verMas`, `sinResultados`, `consultar`, `salida`, `corazon`,
  `fondo`, `cerrar`); los destacados, los de la ficha (`consultar`, `salida`, `corazon`, `fondo`, `cerrar`: no tienen filtros ni «ver
  más»); las promociones, solo `consultar` (no abren ficha, D50). El diseño dice «como en el catálogo»: pedirle al cliente textos que la
  sección no dibuja sería un trámite. Todos de hasta 24 caracteres y obligatorios. [A confirmar por Fabricio]
- **La acción de consulta** es la de siempre (`campoAccion`, con WhatsApp, enlace o sección; la plantilla la hará nacer con WhatsApp en la
  tarea 5) y obligatoria, con `mensajeDeConsulta` de hasta 160. El «Mensaje inicial» de la acción de WhatsApp queda al lado del mensaje de
  consulta: el componente usa el de consulta para cada producto (tarea 8). [A confirmar por Fabricio]
- **La foto del local** es `campoFotoDeLaVariante("fotoYDatos")` (`campoImagen("imagen", false)` con la marca `custom.soloEnLaVariante`);
  la regla de la foto faltante la pide en esa variante y solo si la sección se ve, con `Falta la foto en «Local».`, y la vista previa no
  la avisa dos veces. En `datos` el contrato la trae nula también en lo publicado: esa variante no dibuja foto. Es la única foto de
  catálogo que lo publicado puede traer nula.
- **La regla del catálogo** (`El catálogo necesita al menos un producto activo.`, en `secciones.<n>`) mira `productosActivos` del
  contexto de publicación: los que vería el público (las mismas condiciones que la búsqueda, `condicionesDeLosProductos`). Sin el dato
  cuenta como ninguno: falla cerrada.
- **Los destacados** son una relación `hasMany` con `productos`, de hasta 4 (`maxRows`), con `maxDepth: 0` (guarda solo ids) y el
  `filterOptions` del cliente del sitio, que además Payload valida al publicar. Las promociones son hasta 8 (`MAXIMO_DE_PROMOCIONES`).
- **Los fixtures de perfumes** (DP10, M5): `TIPOS_CON_FIXTURE_DE_PERFUMES` y `TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL` dicen qué tipos tiene
  cada uno, `SeccionesDe<T>` es el tipo, y `PRODUCTOS_DE_DEMOSTRACION` son `ProductoDeDemostracion` (el producto del contrato sin id ni
  foto, con su `slug`). Las notas y las descripciones de los 18 se escribieron acá; la búsqueda en la web de las casas y los nombres
  sigue en la tarea 8 (D34). Los máximos llevan un producto con cada texto en el tope de la colección de productos, y un test lo ata.
- **`GET /api/productos` no es público:** lo prueba el test de la tarea 2 (`nadie sin sesión lee productos por la API de Payload`), que
  sigue en verde.

**Por qué:** son los detalles que la tarea 4 dejaba abiertos y lo que pidieron las revisiones de las tareas 2 y 3. [Propuesta,
decidida por el implementador, salvo lo marcado]

## D57: La cuenta del catálogo mira la foto, todo el molde se niega a bajar con productos y borrar un producto toca las versiones (2026-12-19)

Precisa D56, después de la revisión de la tarea 4.

- **La cuenta del catálogo decide lo mismo que la búsqueda pública.** `condicionesDeLosProductos` suma, con `publico`, que la foto sea
  del cliente del producto (`"imagen.clienta": { equals: <cliente> }`). Sin eso, un catálogo cuyo único producto activo tenía una foto
  mudada a otro cliente pasaba la regla de publicación y salía vacío. La búsqueda sigue mirando el cliente del producto y el de la foto
  sobre lo que trajo la base, como segunda barrera. Corrige D56, que decía que la cuenta usaba las mismas condiciones sin esa.
- **La primera migración del molde de perfumes que baja también se niega si hay productos.** `down()` de
  `20261219_214627_perfumes_secciones_bloques` llama primero a `comprobarQueNoHayProductos` (la de `20261219_202152_productos`). En
  producción todas las migraciones del 4b pueden caer en un solo lote de Payload, y `migrate:down` bajaba las secciones, sus valores y el
  precio promocional antes de negarse recién en la de productos: el lote quedaba a medio revertir. La garantía depende de que esa sea la
  última registrada en `migrations/index.ts`: un test fija el orden de las ocho del 4b. Una tarea que sume una migración después (la 6)
  tiene que mover esta comprobación a la suya.
- **Borrar un producto lo saca también de las versiones guardadas del sitio.** La clave foránea de `sitios_rels` y `_sitios_v_rels`
  hacia `productos` es `ON DELETE cascade` (la que genera Payload para una relación): el producto desaparece de los destacados de lo
  publicado, del borrador y de cada versión, y restaurar una versión vieja no lo trae de vuelta. Queda así: un producto borrado no se
  puede mostrar igual, y para sacarlo del sitio sin perderlo está `activo`. [A confirmar por Fabricio]

[Propuesta, decidida por el coordinador tras la revisión]

## D58: Lo que la tarea 8 resolvió al sumar el catálogo y el sitio de muestra de perfumes (2026-12-19)

- **Seis nombres de productos cambiaron porque ya existían** (búsqueda en la web del 2026-12-19, paso 1): «Rimal Ámbar» pasa a
  **Ámbar Zarqa** (`ambar-zarqa`; Rimal de The Spirit of Dubai es un ámbar oriental), «Layali Noir» a **Midad Noir** (`midad-noir`;
  Swiss Arabian vende un aceite Layali Noir), «Oud Qamar» a **Oud Sahili** (`oud-sahili`; Oudh Al Qamar de Anfar), «Siesta» a
  **Patio de Azahar** (`patio-de-azahar`; Siesta de Ramón Monegal), «Tabaco y Miel» a **Tabaco Criollo** (`tabaco-criollo`; aparece
  como réplica de Tobacco Honey de Guerlain) y «Palo Santo» a **Monte Adentro** (`monte-adentro`; Palo Santo de Carner Barcelona).
  Las cuatro casas (Dar Al Rimal, Velarde, Atelier Pirané, Nordeste), los otros doce productos y «Perfumería Acosta» en Formosa no
  aparecieron. Cambian el fixture, la tabla y el lujo de la sección 11 del diseño y la hoja de fotos (`prompts.md`, con sus nombres
  de archivo). Fabricio todavía no dejó ninguna foto fija en `public/muestrario/perfumes/`. [A confirmar por Fabricio]
- **La grilla muestra el precio de la primera presentación con su etiqueta** («$ 82.400 100 ml»), sin «Desde». El diseño pedía
  «Desde» si hay varias, pero en los productos de demostración la primera es el frasco y la segunda el decant: «Desde $ 82.400» para
  un perfume con un decant de $ 10.900 dice algo falso, y «Desde $ 10.900» esconde el precio del frasco. La ficha y la lista muestran
  todas. Si la primera tiene promoción, la grilla la muestra tachada con su día. [A confirmar por Fabricio]
- **La lista también filtra y suma de a 12,** con las mismas reglas que la grilla (las dos leen `mostrarFiltros`); agrupa por casa en
  el orden en que aparece cada una. No abre ficha: ya muestra las notas en una línea y cada presentación. La consulta de cada
  presentación es un enlace redondo con el ícono de la acción y un `aria-label` armado con el texto `consultar` de la sección, el
  producto y la presentación («Consultar: Lapacho, 50 ml»); el componente no escribe palabras, solo los separadores (D50). Los
  botones llenos de consulta (`BotonDeAccion` `principal`) quedan para la ficha. [Propuesta]
- **Los filtros** son una sola línea de botones de texto con `aria-pressed`: «Todos», los géneros y, después de un filete, las
  familias, cada grupo solo si tiene dos valores distintos. Un género y una familia se combinan; tocar el elegido lo suelta y «Todos»
  suelta los dos; cambiar el filtro vuelve a los primeros 12. Sin ningún resultado se lee `sinResultados`. Después de «Ver más», el
  foco pasa al primer producto que llegó. [Propuesta]
- **La ficha** es un `<dialog>` modal que se monta al abrir un producto: Escape (`cancel`), el botón de cerrar y el fondo la cierran
  por el mismo camino, que la cierra antes de devolver el foco (mientras está modal, el resto de la página no lo recibe). El botón de
  cerrar va primero en el orden, así el navegador lo enfoca al abrir y no la primera consulta. En Chromium, Escape la cierra y el
  foco vuelve al producto, a 1440 y a 390, sin errores en la consola. La página de atrás no se mueve mientras está abierta
  (`html:has(...)` y `data-lenis-prevent`). [Propuesta]
- **El movimiento del catálogo lo decide `useSeMueve`:** el zoom de la foto al pasar el mouse (`data-zoom`) y la entrada de la ficha
  (`data-entra`) se ponen solo si se mueve. El paquete no escribe `prefers-reduced-motion` fuera de `movimiento/seMueve.ts` (lo vigila
  `movimiento.test.tsx`). Solo el título del catálogo entra con `Reveal`.
- **El muestrario** acepta `molde` (por omisión `marcaPersonal`; uno repetido, inexistente o a medida da 404), con una tabla por
  molde genérico en `lib/muestrario.ts` (`MUESTRARIO_POR_MOLDE`: los fixtures, los ajustes y el slug del sitio de muestra de cada uno),
  y la página envuelve todo en un `div` con `TIPOGRAFIAS[molde].clases` (D43). El layout deja la de marca personal para el 404.
- **Los fixtures de perfumes** suman las nueve secciones que el molde ya ofrecía (portada, presentación, galería, testimonios, cómo
  comprar, casas, propósito, preguntas y contacto) en sus cuatro estados, con voz de perfumería, y `contenidoDeAcosta` (portada,
  presentación, catálogo y contacto). El WhatsApp de Acosta es `5493704000002`, un número de ejemplo que no es de nadie, porque el de
  Axs no está en ningún documento. Un test ata que ningún texto de Acosta repite uno a reemplazar de una plantilla (M9). [El número y
  los textos: a confirmar por Fabricio]
- **La carga de Acosta** (`cargarElSitioDeAcosta`): productos primero, idempotentes por cliente, nombre y casa (la segunda carga
  vuelve sus datos a los del fixture y no los reordena); después el sitio con `seccionParaPayload` (H5) y `generacion`. Cada día de
  promoción se corre desde el día de la carga lo mismo que distaba del 1 de diciembre de 2026 (el 31 de enero queda 61 días después),
  guardado a las 12:00 UTC como desde el panel. **Las fotos de Acosta llevan un nombre propio** (`<slug>.png` en los productos,
  `perfumeria-acosta-<sección>-foto-<n>.png` en las secciones): Payload le cambia el nombre a un archivo que ya existe en la
  colección, de cualquier cliente, y con `foto-2.png` de Rocío la carga no habría vuelto a encontrar el suyo (cada carga habría
  subido otro). Cuando Fabricio deje una foto fija, la carga sube `<slug>.webp` y el producto pasa a usarla; el PNG de prueba queda
  sin usar en la biblioteca del cliente.
- **El peso con 300 productos:** el HTML del catálogo es el mismo que con 18 (24 KB la grilla y 31 KB la lista, porque el servidor
  dibuja 12) y el contenido de los productos que viaja para filtrar y ver más pasa de 11 KB a 189 KB sin comprimir. Es el costo
  de filtrar sin pedir nada; si con fotos reales pesa, la alternativa es pedir de a 12 al CMS (otra tarea).

**Por qué:** son los detalles que la tarea 8 dejaba abiertos. [Propuesta, decidida por el implementador, salvo lo marcado]

## D59: Lo que cambió la revisión de la tarea 8, y tres arreglos de la primera pantalla de los sitios genéricos (2026-12-19)

Precisa D58, después de la revisión de la tarea 8.

- **La carga toma la foto fija de un producto apenas está en la carpeta.** El test que pedía `<slug>.png` acepta `.png` o `.webp`,
  y un test nuevo carga con una carpeta temporal que tiene `lapacho.webp`: Lapacho queda con `lapacho.webp` (`image/webp`) y los
  demás siguen con la de prueba. `cargarSitiosDeMuestra(payload, { ahora, carpetaDeLosProductos })` recibe esa carpeta solo para
  los tests; por omisión sigue siendo `sites/genericos/public`.
- **Después de «Ver más», el foco va al primer producto que llegó, por su id.** Por posición caía en otro en la lista, que agrupa
  por casa.
- **Los grupos de filtros se llaman «Género» y «Familia olfativa»,** los nombres de esos campos en el panel. Salen de
  `ETIQUETAS_DE_LOS_FILTROS` (`catalogo/productos.ts`, también por `@axs/cms-client/claves`), que usan a la vez el campo de la
  colección de productos y el `aria-label` de cada grupo. Son textos del catálogo, como `ETIQUETAS_DE_TIPO` para la tira de la
  galería, y no de la sección. Como textos de la sección (que el cliente edita), harían falta dos campos más, su migración y su
  plantilla. [A confirmar por Fabricio si los quiere editables]
- **Las presentaciones usan su posición como clave** (el contrato no pide etiquetas distintas) y **el título de la ficha, `useId`**.
- **El peso con 300 productos** (corrige D58): los 189 KB son parte del documento y no algo aparte, porque la grilla y la lista son
  componentes de cliente y Next los manda dentro del HTML. Con el tope de 2000 serían unos 1,2 MB sin comprimir. Se mide comprimido
  en la tarea 15 y, si pesa, se piden de a 12 o se manda solo lo que dibuja la grilla.
- **Las capturas de esta tarea están en `.superpowers/sdd/capturas/perfumes/tarea-8/`,** la carpeta que pidió el despacho, y no en
  `capturas/perfumerias/`, la del plan.
- **La cabecera genérica no corta el nombre.** Pasa a dos líneas como mucho, con el botón sin achicarse. Un nombre de más de 18
  caracteres baja en el celular hasta 16 px, como el título de la portada cambia con su largo; uno corto queda como estaba. Medido en
  Chromium a 390 px: «Perfumería Acosta» y el más largo que acepta el campo (30, «Perfumería Acosta de la Plaza.») entran enteros en
  dos líneas, con la cabecera en 69,5 px. Rocío no cambia.
- **Los datos estructurados dicen qué es el sitio según su molde:** `Person` en marca personal y `Store` en perfumes
  (`TIPO_DE_DATOS_ESTRUCTURADOS`, en `sites/genericos/lib/metadatos.ts`). El diseño no nombra un tipo: `Store` es el de schema.org
  para una tienda que atiende al público. [Propuesta]
- **El botón flotante de WhatsApp aparece cuando la portada sale de la vista.** A 390 px tapaba el botón de la portada. Lo decide un
  `IntersectionObserver` sobre la portada, sin escuchar el scroll. Escondido va con `inert` (no se alcanza con el teclado). Sin
  JavaScript, sin portada o sin `IntersectionObserver`, se ve siempre. Entra con `opacity` y `transform`, y sin movimiento
  (`useSeMueve`) aparece sin transición. Vale para todo sitio genérico: en Rocío, el único cambio en las capturas es ese botón, que
  arriba de todo ya no está. Sabrina tiene el suyo y no cambió. `BotonDeAccion` suma `estilo`, opcional, para lo que pide su lugar
  (la cabecera le pide que no se achique); sin él, dibuja lo mismo que antes. [Propuesta, decidida por el implementador]

[Propuesta, decidida por el coordinador tras la revisión, salvo lo marcado]

## D60: Lo que la tarea 9 resolvió al sumar los destacados y las promociones (2026-12-19)

- **Los destacados con protagonista no abren ficha; los de la fila y los de la tira, sí.** El protagonista ya dice todo del producto
  (casa, descripción, notas y cada presentación con su precio y su botón), así que una ficha sería repetirlo. Los de la fila y los
  de la tira abren la misma `FichaDeProducto` del catálogo, con los cinco textos que trae `destacados.textos`. Las promociones no
  abren ficha: su `textos` es solo `consultar` (D56), sin rótulos de notas ni texto de cerrar.
- **La fila de abajo no es una fila de tarjetas.** Son hasta tres productos con su foto 4:5 chica a la izquierda y la casa, el nombre
  y el precio al lado, separados por filetes de 1 px y sin borde ni sombra; en el celular pasan a una lista. Así «hasta tres en una
  fila compacta» no cae en las tres tarjetas iguales de `anti-ia-principios.md`.
- **La tira usa la pista de la galería** (`PistaDeLaTira`: desplazamiento nativo, `scroll-snap`, botones solo para el mouse) y no una
  propia. Con cuatro destacados entran en el ancho de una pantalla desde 1024 px (la tira de la galería mide un ancho fijo y se
  recorre); en el celular se arrastra y se ve el borde del siguiente. Desde 720 px, un producto sí y otro no baja un poco
  (`padding` de la figura, que la pista no recorta), para que no sea una regla de cuatro fotos iguales. [Propuesta]
- **Las promociones solo muestran las presentaciones que tienen la promoción,** no el frasco que sigue a su precio de siempre (el
  decant de Midad Noir no sale). Si un dato roto dejara a un producto sin ninguna, se muestran todas antes que una fila sin precio.
  El armado solo entrega productos con alguna vigente, así que no pasa en la práctica.
- **La lista de precios (`precios`) va alineada a la izquierda y mide como mucho 980 px dentro del ancho de la sección,** no
  centrada en 1080 como la lista del catálogo: así su título cae en la misma línea que el de las secciones de arriba y de abajo de
  la página de Acosta. La presentación, el precio (tachado, de ahora y el día) y la consulta van pegados a la derecha de cada fila.
- **La vitrina:** la primera promoción con su foto 4:5 en cinco de doce columnas y, de la séptima en adelante, las demás en una
  grilla que arranca más abajo y ocupa todo su ancho (dos o tres columnas según cuántas entren a 160 px o más). Con una sola
  promoción queda sola y centrada. La grande trae un botón de consulta lleno (`BotonDeAccion` `principal`) por presentación en
  promoción; las chicas, el enlace con el ícono, como la lista del catálogo. En ningún caso hay un porcentaje ni nada sobre la foto.
- **La primera foto de cada sección no carga tarde y las demás, sí,** como pedía el plan, aunque estas secciones casi nunca estén en
  la primera pantalla (la portada va primero). Pedirle la foto a una imagen que está lejos es un costo chico; si Fabricio prefiere
  que todas esperen, es borrar un argumento. [A confirmar por Fabricio]
- **Código compartido en lugar de copiado** (`packages/secciones/src/catalogo/catalogo/`): `TarjetaDeProducto` (la grilla y la tira),
  `DatosDelProducto` (las notas y las presentaciones con su consulta: la ficha y el protagonista; `presentacionesEnPromocion`, las
  promociones), `useFicha` (quién abrió la ficha y a quién se le devuelve el foco) y `EnlaceDeConsulta` (la lista y las
  promociones). `Encabezado` aprende `id` y `sinAire` para la pista de la tira. La grilla y la lista dibujan lo mismo que antes
  (los tests de la tarea 8 pasan sin cambios).
- **`piezas.tsx` separa lo que no usa ningún hook** (`SECCION`, `ANCHO`, `Encabezado`, `EnlaceDeConsulta`, la hoja de estilos) de
  `partes.tsx`, que sí los usa. Las promociones son componentes de servidor: si importaran `partes.tsx`, Next rechazaría el
  `useState` dentro del árbol del servidor. Los destacados son de cliente (la ficha).
- **El `aria-label` de la consulta en la lista y en las promociones** se arma con `textos.consultar`, el producto y la presentación,
  y el componente solo escribe «: » y «, » (el mismo Minor de la tarea 8, que sigue anotado para la revisión final).
- **El aviso de promociones sin vigentes (M8, D48)** lo calcula `armarVistaPrevia` (`leerBorrador.ts`) a partir de las secciones ya
  armadas: una de promociones visible con `productos.length === 0` suma `«Promociones» no muestra nada: ningún producto tiene una
  promoción vigente.` (el nombre sale de `ETIQUETAS_DE_TIPO`). Lo comparten la vista previa de la pestaña y la vista al costado del
  editor, porque las dos arman por ahí; lo publicado no lleva avisos. `avisosDeVistaPrevia` no cambió y sigue siendo pura.
- **Perfumería Acosta suma destacados (protagonista) y promociones (precios) y queda con seis secciones visibles,** las del lugar
  inicial del molde: portada, presentación, destacados, catálogo, promociones y contacto. La presentación sigue visible hasta que la
  tarea 10 sume el local y la oculte, así que todavía no son las seis de D10. Sin lugares adicionales (el test de la carga lo ata).
  Ningún texto nuevo repite uno de una plantilla (el test de M9 sigue verde). Si prefiere la vitrina a la lista para las promociones
  de la muestra, es cambiar la `variante` del fixture. [A confirmar por Fabricio]
- **El muestrario ya tiene las cuatro variantes nuevas** con los cuatro contenidos (`muestra`, `minimo`, `maximo`, `sinFotos`):
  `/muestrario?molde=perfumes&tipo=destacados|promociones&variante=protagonista|tira|precios|vitrina&contenido=...`. No hizo falta
  tocar `lib/muestrario.ts`: lee el molde, que ahora las lista.

## D61: Lo que la tarea 10 resolvió al sumar el local y cerrar el hito 2 (2026-12-19)

- **Las dos variantes del local** (`packages/secciones/src/catalogo/local/`): `fotoYDatos` pone la foto del local en una caja 3:2 (con
  `recorte`, `carga="lazy"` y el radio `--radio-lg` con su respaldo) y al lado la dirección en la tipografía de los títulos, la
  referencia, los horarios y el botón; `datos` no tiene foto: la dirección grande (hasta 72 px) y debajo, en una columna de 640 px
  como mucho, los horarios y el botón. Las dos van sobre `--superficie`, la banda que separa al local de las promociones (que van sobre
  `--fondo`) y del contacto (que va sobre un velo del acento), y el diseño de las paletas pide AA de `--texto-secundario` y `--acento-texto` sobre `--superficie` (sección 5).
  Sin tarjeta, sombra, raya lateral ni pill sobre la foto. Lo común vive en `local/partes.tsx` (`Direccion`, `Referencia`,
  `TablaDeHorarios` y la hoja de estilos). Los dos son componentes de servidor; solo el título entra con `Reveal` (D47).
- **Sin mapa incrustado:** el botón es el `BotonDeAccion` `principal` de siempre con la acción `enlace` al mapa, que abre en otra
  pestaña con `rel="noopener"` y lleva la flecha. Un test impide `iframe`, `embed`, `object` y `script`.
- **Los horarios son una tabla con encabezado de fila:** el día es un `<th scope="row">` y las horas su `<td>`. No hay encabezados de
  columna (`Días`, `Horas`) porque ningún componente escribe un texto (D50), y con el día como encabezado de su fila un lector de
  pantalla lee cada renglón completo. La tabla se nombra con el título de la sección (`aria-labelledby` con un `useId`). La dirección
  es una `<address>`.
- **`datos` nunca dibuja una foto ni una silueta,** venga lo que venga en `imagen`: lo publicado trae `imagen: null` (D56) y
  dibujar la silueta por eso sería mostrar al público un lugar que espera una foto; una foto que llegara igual también se ignora.
  Dos tests lo atan. En `fotoYDatos`, `imagen: null` (solo la vista previa) dibuja la silueta de un local, y un archivo ausente (D74)
  saca la caja entera y los datos quedan en una columna.
- **Silueta nueva:** `MotivoDeSilueta` suma `lugar`, que dibuja `storefront` (ya estaba en `ICONOS_FIJOS` desde la tarea 8; M10).
- **La foto del local por variante (M6)** ya estaba hecha en la tarea 4 (D44 y D56: `campoFotoDeLaVariante`, la marca
  `soloEnLaVariante` y la regla de la foto faltante, que conserva «oculta, sí»). Esta tarea no tocó el CMS: sus tests siguen verdes
  (`fotoYDatos` visible sin foto no publica, oculta sí, `datos` sin foto sí, y el aviso no se duplica).
- **Perfumería Acosta queda con las seis secciones de D10 y sin la presentación,** en este orden: portada, destacados, catálogo,
  promociones, local y contacto (el local en `fotoYDatos`). «Ocultar» la presentación es sacarla del fixture: el contrato solo trae
  lo visible y la carga solo guarda lo visible, así que no hubo que tocar `seed/muestra.ts`. Las seis son los seis lugares del molde,
  sin lugares adicionales, y el test de los textos de la plantilla sigue verde (el local no repite ninguno). La presentación sigue
  siendo un tipo del molde: el cliente puede mostrarla desde el panel.
- **`MOLDE_PERFUMES` llega a 13 tipos** (con `local`); le falta `enlaces` (tarea 7).
- **El muestrario ya tiene el local:** `/muestrario?molde=perfumes&tipo=local&variante=fotoYDatos|datos&contenido=muestra|minimo|maximo|sinFotos`.
- **Hito 2:** Acosta con las seis secciones de D10 en `http://perfumeria-acosta.localhost:3102/`.

**Por qué:** son los detalles que el plan dejaba abiertos para el local. [Propuesta, decidida por el implementador]

## D62: Lo que la tarea 6 resolvió al sumar las secciones de lujo y el molde de Casa Benítez (2026-12-19)

- **Dónde van las claves:** `TIPOS_DE_LUJO = ["pasarelaDeProductos", "productoEstrella"]` en `catalogo/claves.ts`, al final de
  `TIPOS_DE_SECCION` (después de las exclusivas de Sabrina), no en `TIPOS_DE_CATALOGO`: los bloques, el contrato y el destino de una
  acción (`enum_accion_destino`) suman las dos al final, sin mover nada de lo que había. Variantes `escenario` y `secuencia` (DP1),
  familia `escenario` para las dos (DP2), etiquetas «Pasarela de productos» y «Producto estrella»; `esTipoDeLujo` acepta cualquier valor
  (el `blockType` de un documento llega sin tipar).
- **El material del molde es por sección de lujo:** `Molde.material?: MaterialDeLujo`, con una lista de claves para la pasarela y otra
  para el producto estrella. Un video de la pasarela y una secuencia del producto estrella son materiales distintos, así que una clave de
  una lista no sirve en la otra; y las claves no se repiten entre las dos, porque el manifiesto del sitio es un solo registro por clave
  (DP7). `armarMolde` mira, en este orden, el lujo en un molde genérico (`Molde «<clave>»: un molde genérico no puede usar la sección de
  lujo «<tipo>».`), una sección de lujo sin material (`la sección de lujo «<tipo>» no tiene material.`), material de una sección que el
  molde no lista y una clave repetida.
- **`MATERIAL_DE_LUJO_CASA_BENITEZ`:** la pasarela con `ambar-zarqa`, `midad-noir`, `patio-de-azahar`, `lapacho` y `monte-adentro` (el
  `slug` de cada producto de demostración, sección 11) y el producto estrella con `lapacho-secuencia` (`lapacho` ya es la clave del
  video de la pasarela). La tarea 13 arma el manifiesto con estas claves. [Propuesta, decidida por el implementador]
- **`MOLDE_CASA_BENITEZ`:** los once tipos de la sección 11, en ese orden, cada uno con todas sus variantes como los otros moldes; la
  portada obligatoria y primera; `minimoDeVisibles: 4`, como Sabrina; las dos paletas (`casaBenitezPiedra`, `casaBenitezNoche`, con los
  valores de partida del plan, D45, y las etiquetas «Piedra» y «Noche»); `suave` y `sin-animacion`. El mínimo y que se ofrezcan todas
  las variantes son del implementador. [A confirmar por Fabricio]
- **El contrato:** la pasarela trae `titulo` (o nulo), `diapositivas` (`{ producto, material }`, con el producto armado como en el
  catálogo), la acción de consulta con su mensaje y `textos` con `consultar`, `anterior` y `siguiente` (los `aria-label` de los
  controles, D50; el diseño dice «como en el catálogo», pero la pasarela no tiene filtros ni ficha: los mismos criterios que las
  promociones en D56). El producto estrella trae `titulo`, `producto` (o nulo), `material`, `momentos` (`{ titulo, texto }`) y `boton`.
  Una diapositiva cuyo producto no puede salir (desactivado, de otro cliente y, en lo publicado, sin foto o de ejemplo) no llega; un
  producto estrella así llega con `producto: null` y el sitio no dibuja la sección, como unas promociones sin vigentes: un producto
  desactivado no puede tirar abajo el contrato del sitio entero. [Propuesta, decidida por el implementador]
- **Los productos del lujo se buscan como los destacados:** `productosParaLasSecciones` junta los ids que nombran los destacados, las
  diapositivas y el producto estrella, y los busca con el cliente del sitio leído de la base (DP9). La regla de los productos de cada
  guardado (`productosQueNombra`) ya cubría las relaciones nuevas: mira todo campo `relationship` con `productos`.
- **Los bloques:** la pasarela lleva `dbName: "sitios_pasarela"`: con el nombre del tipo, cuatro identificadores pasaban de 63
  caracteres (las claves foráneas de las diapositivas hacia `productos`). El producto estrella entra sin `dbName`. Las dos guardan solo el
  id de cada producto (`maxDepth: 0`) y el `filterOptions` del cliente del sitio; el material es un texto de hasta 60 marcado con
  `custom.esMaterialDeLujo`. De 2 a 6 diapositivas y de 2 a 4 momentos (`maxRows`; el mínimo lo pide `LISTAS_CON_MINIMO`, H7).
- **Quién arma qué:** `diapositivas` (la lista entera) y `producto` y `material` del producto estrella llevan `ACCESO_DE_AXS`
  (`create`/`update` con `reglaDeCampo("clientas.editar")`); `CAMPOS_QUE_ARMA_AXS` los nombra y un test ata la lista a la configuración.
  Comprobado en Payload 3.93.0: el acceso de campo corre en cada nivel, también dentro de un bloque y de una lista
  (`fields/hooks/beforeValidate/promise.js:219-246`); sin acceso, Payload borra lo que llegó y pone lo guardado de la misma fila, que
  busca por su `id` (`beforeValidate/promise.js:238-245` y `:275`/`:289` con `beforeChange/getExistingRowDoc.js`). Por eso mover la
  pasarela a otro lugar la conserva, y un `PATCH` de una persona del cliente que reordena, cambia o suma diapositivas responde 200 y
  las deja como estaban: la lista es un solo campo y vuelve entera.
- **La regla `soloAxsSumaOQuitaElLujo`** (`secciones/reglas/lujo.ts`, en `beforeChange` de `sitios`, justo después de
  `soloAxsCambiaMoldeYClienta`) compara lo guardado (`originalDoc`) con el resultado: qué secciones de lujo hay (tipo e `id`: la misma
  pasarela sin su `id` es otra sección para Payload y nacería sin lo que armó Axs) y lo que arma Axs en cada una. Si cambia y la
  persona no tiene `clientas.editar`, `PermisoDenegado` (403): `Solo Axs suma o quita una sección de lujo.` y, si solo cambia lo que
  arma Axs, `Solo Axs cambia los productos y el material de una sección de lujo.` (este segundo mensaje no está en el diseño: por la API
  nunca se ve, porque el acceso de campo ya deja lo guardado; es la barrera de la API local con `overrideAccess: true`, donde el acceso
  de campo no corre). Corre siempre, también con `overrideAccess`; el actor de sistema pasa porque el motor lo resuelve como una
  persona de Axs. [El segundo mensaje, a confirmar por Fabricio]
- **Restaurar una versión no borra lo que armó Axs** (`conservarElLujoAlRestaurar`, antes de la regla): al restaurar, el acceso de campo
  quita las diapositivas de lo que se restaura y Payload no las vuelve a completar (`beforeValidate/promise.js:183` y `:238`, por
  `req.context.isRestoringVersion`), así que una Titular que restauraba una versión dejaba la pasarela vacía. Se completan con las de la
  misma sección guardada, como `conservarDuenoAlRestaurar` hace con el cliente y el molde. Lo encontró el test: el plan no lo preveía.
- **La regla del material** (`reglaDelMaterial`, pura, llamada desde `incumplimientosDeCadaGuardado`): en cada guardado, también en un
  borrador, una clave que no está en el material del molde del sitio para ese tipo da `Ese material no existe para este sitio.` en la
  ruta del campo (400). Vacía no incumple (al publicar la pide Payload).
- **`TIPOS_CON_PRECIO`** suma las dos (D32): una pasarela o un producto estrella muestran precios, y un molde a medida con una sola de
  ellas pide los textos de los precios.
- **Íconos del editor:** `film-strip` y `star-four`; existen en Phosphor 2.1.2 y no repiten otro del molde de Casa Benítez (test).
- **Migraciones (D39, H2):** `20261220_014226_lujo_valores` (el molde, las dos paletas, en la tabla y en las versiones, y los dos
  destinos) y `20261220_014227_lujo_bloques` (las tablas). El CLI generó una sola; se partió a mano, como en D56. Las dos siguen el
  patrón de D55 del proyecto 4: la de valores con `comprobarQueNingunaFilaUsaLosValoresNuevos` y sus 30 columnas; la de bloques, la
  primera que baja, con `comprobarQueNoHayProductos`, la misma comprobación de valores y `comprobarQueNoHaySeccionesDeLujo`, sin borrar
  filas. Como la de bloques de lujo es la última registrada, la comprobación de productos pasa a ella (el test del orden lo fija); la de
  bloques de las secciones de productos la conserva, porque si las del 4b quedaron en dos lotes la primera del lote más viejo también
  tiene que negarse. Los tests de migraciones que revierten lo de antes las suman a sus listas: `mudanza-de-contenido`
  (`MIGRACIONES_DE_PERFUMES`; el test de los valores de los tipos pasa de la lista entera a `toContain`), `migracion-marca-personal`
  (`POSTERIORES_DE_LOS_TIPOS` y `TABLAS_DE_LOS_BLOQUES`), `migracion-productos` (las diapositivas y el producto estrella tienen su clave
  foránea hacia `productos`), `migracion-secciones-de-productos` y `migracion-perfumes` (sus `down()` rearman tipos que la de valores de
  lujo amplía). Un ayudante nuevo de los tests, `conElMoldeCambiado`, pone un molde de prueba con solo unos tipos y su material.
- **El lujo nunca llega a un molde genérico, por tres lados:** `armarMolde` lo rechaza (y un test recorre los moldes genéricos), la
  regla 1 de cada guardado no deja sumar una pasarela a un sitio de perfumes (ni a Axs), y un test del paquete fija que
  `REGISTRO_DE_CATALOGO` no tiene ninguna sección de lujo. La entrada `@axs/secciones/lujo` y `sinLujo.test.ts` de la aplicación
  genérica (D46) son de la tarea 11.

**Por qué:** son los detalles que la tarea 6 dejaba abiertos (H2, H7 y H8 del escaneo previo, ya en el plan) y lo que apareció al
probar el Foco 5. [Propuesta, decidida por el implementador, salvo lo marcado]

## D63: Lo que la tarea 11 resolvió al sumar la pasarela de productos (2026-12-20)

- **La entrada `@axs/secciones/lujo` es liviana** (`clienteLiviano.test.ts` la vigila como las demás): su registro y sus componentes
  no traen Zod, el cliente del CMS ni el renderizador. Un test nuevo del paquete fija que ninguna otra entrada (`.`, `./basicos`,
  `./paletas`...) alcanza un archivo de `src/lujo/`, y `sinLujo.test.ts` de la aplicación genérica mira lo mismo desde las entradas que
  la aplicación importa, además de que ningún archivo suyo nombra `./lujo` (también con `import type`, `import()` o `require()`).
- **Una sección de lujo en el contenido de un sitio genérico no se dibuja:** `PaginaGenerica` la deja afuera antes del
  `Renderizador` y el resto del sitio se ve. Solo puede venir de un dato corrupto (la regla 1 del CMS no la deja sumar); sin el
  filtro, el `Renderizador` lanzaba `Sin componente para pasarelaDeProductos.escenario` y se caía la página entera. El `Renderizador`
  sigue lanzando ante un tipo de catálogo sin componente (eso es un defecto del registro). [A confirmar por Fabricio]
- **El manifiesto (DP7):** `MaterialDePasarela` lleva `tipo: "pasarela"`, el póster (1440 y 720) y la entrada, el giro y la salida (1080
  y 720), con rutas relativas a `/lujo/` (`rutaDelMaterial`). `ManifiestoDeLujo` es por ahora un `Record` de material de pasarela: la
  tarea 12 suma `MaterialDeSecuencia` a la unión, y el `tipo` los separa. `materialDePasarela` devuelve nulo para una clave que no está.
- **`usarTramos(diapositivas, manifiesto, conVideo)`:** el plan lo nombraba con dos parámetros; el tercero dice si corre el video o la
  versión estática, que puede cambiar con la página abierta. Sin video no hay tramos: «siguiente» cambia la diapositiva de una vez.
  Con video, solo se sale de un giro (el bloqueo de la transición), y el estado se corrige en el mismo render al empezar o dejar el
  video. Devuelve también `destino` y `ocupado`.
- **Cuándo corre el video:** lo del servidor y la primera pasada del cliente son siempre la versión estática (la hidratación
  coincide y todo se ve sin JavaScript). Pasa al video cuando la sección entra en pantalla (`IntersectionObserver` con 200 px de
  margen), se mueve, la conexión no es `slow-2g`, `2g` ni `3g`, no hay ahorro de datos y el manifiesto tiene el material de **todas**
  las diapositivas: si falta el de una, toda la pasarela queda estática y esa diapositiva usa la foto del CMS (una pasarela que
  mezcla video y fotos no empalma). La espera de 4 segundos cuenta desde que se monta el video; un `error` de un video o un `play()`
  que el navegador no deja (`NotAllowedError`, el iPhone en ahorro de energía) también dejan la estática, y no se vuelve a intentar.
- **Lo que baja:** los tres tramos del producto que se ve y la entrada del siguiente mientras gira (o la del destino mientras sale),
  con `preload="auto"`; la salida pide solo los metadatos mientras corre la entrada. El póster del siguiente se pide con `preload` de
  React. El tamaño del video sale de `(min-width: 768px)` en el cliente (1080 o 720); el del póster lo elige el navegador
  (`srcset` y `sizes`). Debajo de los videos queda el póster: es lo que se ve mientras el video no llegó.
- **Cómo se ve:** dos columnas 3:2 que llenan la pantalla; el escenario de borde a borde y sin radio (es una imagen grande); la
  información con el título de la sección arriba (en la fuente de títulos, chico y en `--texto-secundario`), el producto al medio
  (la casa, el nombre grande, la familia y el género, la descripción y el precio de la primera presentación con su etiqueta) y abajo,
  sobre un filete fino, el botón de consulta y los controles. Una tira de rayas finas, `aria-hidden`, dice cuál de todas se ve (no se
  muestra en el celular). En el celular, el escenario arriba con el 70 % del alto y la información debajo, también el título.
  El título no entra con `Reveal`: el movimiento de la sección es el video. [A confirmar por Fabricio]
- **Accesibilidad:** los controles quedan `aria-disabled` durante la transición (no `disabled`, que les quitaría el foco); las flechas
  del teclado responden con el foco en cualquier parte de la sección; el bloque del producto es una región `aria-live="polite"`. Los
  videos son `aria-hidden` y sin controles: el póster y el texto dicen lo mismo.
- **La página de prueba** (`packages/secciones/pruebas/lujo/`): `servir.mjs` la levanta con el Vite que trae vitest (sin dependencia
  nueva), con `?paleta=noche`, `?material=no` y `?estilo=sin-animacion`; `--construida` la arma con `vite build`, porque con «Slow 3G» el
  servidor de desarrollo (un pedido por módulo) no llega a cargarla. El material de prueba son tres clips de 1 s hechos con `ffmpeg`
  (un frasco de rectángulos que sube, gira y se va) en 1080 y 720 y el póster en 1440 y 720, de menos de 7 KB cada uno: entran a git.
- **Probado en Chromium:** con «Fast 4G» corre el video, diez «siguiente» seguidos pasan de uno en uno (unos 2 s cada uno con los clips
  de 1 s) y diez toques sin esperar avanzan uno solo; con «Slow 3G» Chromium dice `2g` y la pasarela queda estática y responde a los
  controles. Sin errores en la consola.

**Por qué:** son los detalles que la tarea 11 dejaba abiertos y lo que pidió la revisión de la tarea 6 (`sinLujo.test.ts`, la
pasarela con menos de dos diapositivas). [Propuesta, decidida por el implementador, salvo lo marcado]

## D64: La pasarela no gira sin fin: lo que arranca solo dura 5 segundos o menos (2026-12-20)

- **Se aparta del «giro en bucle» del diseño (sección 8.1) por WCAG 2.2.2** (Pausar, detener, ocultar; nivel A), que pidió la revisión
  de la tarea 11. El giro sin fin arrancaba solo, no terminaba nunca, corría al lado de otro contenido y no había cómo pararlo. Que
  con menos movimiento quede estático no alcanza, porque la pauta pide un mecanismo dentro de la página.
- **Lo que arranca solo dura 5 segundos o menos en total** (`LIMITE_DEL_MOVIMIENTO_SOLO`, en `lujo/estatica.ts`), contados desde que el
  primer video pudo correr (`canplay`). Al llegar, los videos se pausan y se funden al póster en 400 ms (`FUNDIDO_AL_DETENERSE`), y el
  fundido termina justo en el límite. Si la entrada tarda, el corte cae en medio de la entrada. Nada vuelve a arrancar solo: ni con
  el tiempo, ni al salir y volver a la pantalla.
- **Se detiene en el póster y no en el último cuadro que se vio.** El póster es el primer cuadro del giro, es decir, el frasco de
  frente con la etiqueta derecha. Un cuadro donde cae el corte, a mitad del giro, puede mostrar el dorso o la etiqueta torcida. Como
  el giro se produce como bucle sin salto, su último cuadro también es el póster, así que terminar un giro y cortarlo dejan la misma
  imagen.
- **El giro no va en bucle:** corre una vez y la pasarela queda quieta en el póster, en el mismo tramo (`girando`), con los controles
  activos.
- **Lo que pide la persona no cuenta para el límite.** Un «anterior» o «siguiente», con un control o con las flechas, saca a la pasarela
  de su quietud y apaga el límite para siempre. La salida, la entrada y un giro entero corren completos y terminan en el póster.
- **Con menos movimiento, `sin-animacion`, ahorro de datos o una conexión lenta,** sigue la versión estática, como en D63.
- **Lo prueban tests con tiempo falso:** a los 5 s no queda ningún video corriendo ni visible, y no vuelve a arrancar en 60 s ni al
  volver a la pantalla. Un «siguiente» vuelve a reproducir y lo que pidió corre aunque pasen 10 s. El giro termina sin bucle.
- **La alternativa** es un botón de pausa y reproducción con sus textos en el contrato (`pausar` y `reproducir`, D50), que deje el
  giro sin fin del diseño. Pide cambiar el CMS y cms-client. [A confirmar por Fabricio]

Además, de la misma revisión:

- **El póster y la foto de la versión estática son perezosos** (`loading="lazy"`, también el póster que va debajo del video). El
  `preload()` del siguiente corre solo con la sección en pantalla. La caja del escenario ya tiene su tamaño, así que una imagen
  perezosa no mueve nada al llegar. Con «Slow 3G» sigue quedando la estática.
- **`PaginaGenerica` deja rastro de la sección de lujo que saltea.** En el servidor (no en la vista al costado, que corre en el
  navegador) escribe un `console.error` con el tipo salteado y nada más: ni el nombre del sitio ni sus datos de contacto ni el `id`
  de la sección. Un test lo espía.

**Por qué:** el Important y dos Minor de la revisión de la tarea 11. El camino lo eligió el coordinador. [Propuesta, decidida por el
coordinador; el apartamiento del giro sin fin, a confirmar por Fabricio]

**Agregado (2026-12-20, re-revisión de la tarea 11):**

- **Si el corte cae en plena entrada, el tramo pasa a `girando`** (la acción `reposar` de `usarTramos`). Antes la entrada quedaba
  pausada, un video pausado no dispara `ended`, y como los controles solo andan en un giro, quedaban con `aria-disabled` para
  siempre. Una salida no se toca: solo la dispara la persona, y desde ahí el límite ya no corre, así que termina sola y la pasarela
  queda quieta sin bloquear nada.
- **El límite cuenta solo con la sección en pantalla.** El temporizador se corta al salir de pantalla y guarda lo que le queda
  (`restante`), y al volver sigue desde ahí. **Por qué:** fuera de pantalla los videos ya están pausados y nadie ve nada moverse, así
  que ese tiempo no es movimiento que la pauta tenga que contar. Además, con el temporizador corriendo afuera, quien pasaba de largo
  la sección y volvía la encontraba ya quieta, a veces en medio de la entrada. Lo que se ve moverse solo sigue sumando 5 segundos o
  menos.
- **Queda abierto un Minor de la re-revisión:** si cambian el estilo de movimiento, el ahorro de datos o la conexión, y la pasarela pasa
  a estática y vuelve, el video se monta de nuevo y empieza otra ventana de 5 segundos. Lo dispara la persona, no el tiempo.


## D65: Lo que la tarea 12 resolvió al sumar el producto estrella (2026-12-20)

- **El manifiesto (DP7):** `MaterialDeSecuencia` lleva `tipo: "secuencia"`, el póster (1440 y 720, el primer cuadro) y los cuadros en
  orden, `cuadros.grande` (1080, unos 120) y `cuadros.chico` (720, unos 90), con rutas relativas a `/lujo/`. Las dos listas cubren el
  mismo recorrido y pueden tener distinta cantidad: el cuadro de un avance sale de la lista que se usa. `ManifiestoDeLujo` es la unión
  de los dos materiales; `materialDeSecuencia` y `materialDePasarela` miran el `tipo`, así una clave con el material de la otra sección
  cuenta como una clave sin material (un test lo pincha desde los dos lados). `srcSetDelPoster` pasó a `lujo/tipos.ts` y recibe el
  póster: lo usan las dos secciones.
- **`useNavegador` y `useEnPantalla` pasaron de `Escenario.tsx` a `lujo/navegador.ts`,** con el corte de 768 px. `useEnPantalla` suma
  el margen como parámetro (200 px por omisión, el de la pasarela).
- **Producto nulo:** si el producto llega en `null` (desactivado, de otro cliente o, en lo publicado, sin foto o de ejemplo), la sección
  no se dibuja, ni en el servidor ni al hidratar, y no pide nada.
- **La carga (`cargarCuadros`):** cuatro cuadros a la vez, en el orden de `ordenDeCarga`, cada uno avisado recién decodificado
  (`decode()`), así dibujarlo no traba el scroll. Se empieza cuando la sección está a una pantalla (`IntersectionObserver` con
  `100% 0px`) y el póster ya llegó, y sigue aunque la sección salga de la pantalla. A la misma distancia de dos cuadros cargados se
  dibuja el de antes.
- **El dibujo:** el avance es `useScroll` sobre la sección con `offset: ["start start", "end end"]` (0 cuando la sección llega arriba,
  1 cuando su final llega abajo); cada cambio pide un `requestAnimationFrame`, y varios cambios en el mismo cuadro dejan un solo
  dibujo. Se dibuja el cuadro del avance o el más cercano que llegó, y se vuelve a dibujar solo si cambia el cuadro o el tamaño de la
  caja (`ResizeObserver`). El lienzo lleva `data-cuadro` con el que dibujó (lo miran los tests y la prueba en Chromium). Sin callbacks de
  `ref` con efectos: todo va en efectos y refs, por lo que se vio en la tarea 11.
- **Cuándo pasa a la secuencia.** Lo del servidor y la primera pasada son la estática. Pasa a la secuencia con las condiciones de
  `debeSerEstatica` (movimiento, sin ahorro de datos, sin conexión lenta, con material) **y solo si la sección está todavía abajo de la
  pantalla.** La secuencia mide unas cuatro pantallas y la estática lo que su contenido: el cambio cambia el alto de la sección, y
  arriba o a la vista movería lo que la persona está mirando (Safari no tiene anclaje del scroll). Si la página abre con la sección
  ya a la vista o pasada (un enlace a una sección de más abajo, o el navegador que vuelve a la posición de antes), queda estática.
  [A confirmar por Fabricio]
- **La espera de 4 segundos (DP6), adaptada:** si en 4 s desde que se empiezan a pedir no llegó ningún cuadro, o falla el primero, no
  se piden más y no se vuelve a intentar. Con la sección todavía abajo, vuelve a la estática. **Si ya está a la vista, se queda en el
  póster, con el lienzo vacío y el mismo alto**, en vez de achicarse delante de la persona; los momentos siguen pasando al costado. Se
  aparta de DP6 («la versión estática») solo en ese caso. [A confirmar por Fabricio]
- **WCAG 2.2.2 no aplica a la secuencia:** no arranca sola. El cuadro lo elige el scroll de la persona; cuando deja de bajar, nada se
  mueve (con Lenis, la inercia del scroll que ella empezó dura menos de un segundo). Las entradas de los momentos (`Reveal`,
  `whileInView`) duran 0,9 s, menos que los 5 s de la pauta.
- **Cómo se ve.** Las columnas son las de la pasarela al revés: el texto a la izquierda (dos quintos) y la imagen a la derecha (tres
  quintos), así las dos secciones de lujo no se repiten. La imagen va de borde a borde y sin radio.
  - **La secuencia:** el lienzo fijo del alto de la pantalla. El recorrido tiene el título (más grande que en la estática, solo en su
    pantalla), cada momento en la suya, con su entrada por `Reveal`, y el cierre: la casa, el nombre, la primera presentación con su
    precio y el botón principal con la acción del CMS. Con tres momentos, la sección mide 4,5 pantallas.
  - **En el celular,** el lienzo ocupa el 62 % de arriba y el recorrido pasa por debajo de él. Cada paso mide la franja que queda (42 %),
    así en ella se lee un momento por vez.
  - **La estática:** el póster, o sin material la foto del CMS con `ImagenOSilueta` y `recorte`, del alto del texto (en el celular,
    cuadrado), y el título, los momentos en una lista (`ol`) con un filete fino entre uno y otro, y el cierre. Nada se anima.
  - Ningún texto escrito, un solo acento (el botón), sin `color-mix`, sin radio y sin aviso de bajar. [A confirmar por Fabricio con
    las capturas]
- **La página de prueba** (`pruebas/lujo/`) suma `?seccion=estrella` y `?lenis=si`. Pone el producto estrella entre dos espacios del alto
  de la pantalla. La secuencia de prueba la genera `servir.mjs` al pedirla, en SVG: 24 cuadros grandes y 18 chicos, cada uno de un color
  que cambia de a poco, con un frasco de rectángulos que gira. No hay archivos nuevos en git.
- **Probado en Chromium:**
  - Con Fast 4G pasa a la secuencia y pide los cuadros en el orden de carga.
  - Con la rueda, con y sin Lenis, el lienzo sigue al scroll. En escritorio no salta más de un cuadro entre dos cuadros de animación
    seguidos. En el celular, mientras llegaban los cuadros, el dibujado quedó a lo sumo a 2 del pedido.
  - Con Slow 3G Chromium dice `2g`: queda la estática y no pide ningún cuadro.
  - El dedo en un iPhone y Safari de macOS (que no tiene `navigator.connection`, así que decide la espera), pendientes de Fabricio.

**Por qué:** son los detalles que la tarea 12 dejaba abiertos, lo que pidieron las revisiones de las tareas 6 y 11 (el producto nulo,
el test del `tipo` del material, nada de callbacks de `ref` con efectos) y la pauta 2.2.2. [Propuesta, decidida por el implementador,
salvo lo marcado]

## D66: El producto estrella tiene un tope de memoria y suelta los cuadros que no usa (2026-12-20)

- **El tope: 40 cuadros decodificados a la vez por secuencia** (`TOPE_DE_CUADROS_DECODIFICADOS`, `estrella/cargarCuadros.ts`). Un
  cuadro decodificado ocupa ancho × alto × 4 B.

  | Cuadros | Uno | La secuencia entera (antes) | Con el tope de 40 |
  |---|---|---|---|
  | 1080 × 1080 (120) | unos 4,7 MB | 120 × 4,7 MB, unos 560 MB | unos 187 MB |
  | 720 × 720 (90) | unos 2,1 MB | 90 × 2,1 MB, unos 187 MB | unos 83 MB |

  Lo que se descarga no cambia: unos 7,2 MB con los grandes y unos 2,25 MB con los chicos. Cuenta lo que está decodificado o bajando,
  así nunca se pasa del tope.
- **Qué entra en el tope.** La primera pasada (el 0 y uno de cada ocho: 15 de 120 y 12 de 90) se pide primero y queda siempre: así hay
  un cuadro cerca de cualquier avance. El resto del tope (25 o 28) es una ventana con los cuadros más cercanos al que se ve, que se
  piden del más cercano al más lejano (a la misma distancia, el de antes). Al empezar, la ventana está en el 0: si entra la secuencia
  entera (la de prueba, de 24), el orden es el de `ordenDeCarga`.
- **Lo que sale de la ventana se suelta:** `src = ""` y sin referencias, también si estaba bajando. Si vuelve a hacer falta se pide
  otra vez, y llega de la caché del navegador. Mientras tanto se dibuja el más cercano que haya, como antes. Un cuadro que falla no se
  vuelve a pedir.
- **Con la sección fuera de pantalla** (más de una pantalla lejos) se suelta todo salvo la primera pasada. Al volver, la ventana se
  rearma alrededor del avance.
- **Cancelar corta las descargas en curso:** pone `src = ""` a las que están bajando.
- **Los cuadros grandes, solo desde 1024 px de ancho o con un puntero fino** (`CONSULTA_DE_CUADROS_GRANDES`, en `navegador.ts`:
  `(min-width: 1024px), (pointer: fine)`). Con el dedo y menos de 1024 px (un celular, un iPad en vertical) van los chicos. El corte
  de 768 px sigue siendo el de las columnas y el del video de la pasarela. Un iPad en horizontal (1024 px o más) toma los grandes,
  que con el tope son unos 187 MB. [A confirmar por Fabricio]
- **La espera de 4 segundos corre desde que la sección se acerca** (entra al margen de carga), haya llegado o no el póster. Antes
  empezaba con el póster, y con un póster lento el corte caía con la sección ya a la vista. Los cuadros se siguen pidiendo después
  del póster.
- **Si falla el cuadro 0 y ya llegaron otros, la carga sigue** y se dibuja el más cercano que llegó. Solo se corta si falla el 0 sin
  ningún cuadro llegado, igual que la espera.
- **El tamaño del lienzo lo da el `ResizeObserver`:** se mide una vez al montar y después lo avisa el observador, que pide el
  redibujo. Ya no se lee `getBoundingClientRect()` en cada cuadro de animación.
- **WCAG 2.4.11 (foco no tapado) en el celular.** El alto del lienzo fijo es una variable (`--alto-del-lienzo: 62svh`). Lo que recibe
  el foco dentro del recorrido (el botón del cierre, y cualquier enlace o control) lleva ese alto como `scroll-margin-top`: al llegar
  con Shift+Tab desde la sección siguiente, el navegador lo deja debajo del lienzo y no tapado.
- **Corrección de D65:** con el lienzo en el 62 % de arriba, la franja que queda es el **38 %**, no el 42 %. El CSS pone cada paso en
  `min-height: 42svh`, un poco más alto que la franja, así dos momentos no se tocan dentro de ella. El título y el cierre miden el
  38 %.
- **Probado en Chromium** con la página armada y Fast 4G, bajando y subiendo con la rueda, con y sin Lenis:
  - Con la secuencia de prueba (24 cuadros), el lienzo no salta más de un cuadro, como antes.
  - Con una secuencia de 120 (`?cuadros=120`), en la primera bajada rápida el salto mayor es de 8 cuadros (16 en el celular) mientras
    los cuadros llegan. El código de `bdea5c0`, con la misma página, saltaba lo mismo (8, y 15 en el celular), y dibujaba más veces
    un cuadro lejos del pedido (248 contra 145 muestras en escritorio): la ventana pide primero los cercanos.
  - Con Slow 3G queda la estática. La memoria con el material real la mide la tarea 14.

**Por qué:** el Important (I1) y los Minor 1, 2, 3, 5, 6 y 7 de la revisión de la tarea 12. El tope y la regla de los cuadros grandes
los propuso el revisor y los eligió el coordinador. [Propuesta, decidida por el coordinador; la regla del iPad en horizontal, a
confirmar por Fabricio]

## D67: Lo que la tarea 13 resolvió al sumar el sitio de Casa Benítez y cerrar sus paletas (2026-12-20)

- **La aplicación** (`sites/perfumerias/casa-benitez/`, `@axs/casa-benitez`) tiene la estructura de Sabrina: dos grupos de rutas con
  su layout raíz, el proxy con `frame-ancestors` solo para `/vista-previa/en-vivo`, `robots.ts` y `sitemap.ts` en la raíz. Lo copiado
  lleva el comentario de dónde salió (D36). Tres diferencias con Sabrina:
  - `origenDelPanel` se importa directo de `@axs/secciones/panel`, sin el `lib/panel.ts` que Sabrina conserva por compatibilidad.
  - `LenisProvider` y `PaginaConAvisos` son los de la aplicación genérica: la cabecera genérica va en el flujo y no tapa nada.
  - `next.config.ts` suma, como la aplicación genérica, que el servidor no escriba en la terminal la dirección de la vista previa
    (lleva el token), y la caché del material (más abajo).
  - `paletaDe` dibuja solo las dos paletas del molde (`casaBenitezPiedra` y `casaBenitezNoche`): una de otro molde, aunque tenga
    valores, lanza. El JSON-LD es una tienda (`Store`, como los sitios de perfumes de la aplicación genérica, D59) con la ciudad.
  - `public/.gitkeep`: el `Dockerfile` copia `public/`, y sin material la carpeta no existiría.
- **El contenido** vive en `@axs/cms-client/fixtures` (`contenidoDeCasaBenitez`), como el de Acosta: lo carga el CMS y lo dibujan los
  tests del sitio. Muestra los once tipos del molde, una vez y en su orden, con la paleta Piedra. El WhatsApp es `5493704000003`, un
  número que no es de nadie y distinto de los de las otras muestras. La historia de la casa (Teresa Benítez, 1987) es inventada,
  como los nombres de los testimonios. [Textos y número: Decidido por Axs el 2026-12-20, a confirmar por Fabricio; el número, a
  cambiar por el de Axs]
- **La carga** (`seed/casaBenitez.ts`, última de `cms:seed`) sigue el orden de Acosta (D42): el cliente, los 18 productos y el sitio
  publicado, con las secciones de lujo y sus productos pasados a ids. Reusa las ayudas de `seed/muestra.ts`, que ahora las exporta.
  **Las fotos de los productos llevan el slug del cliente delante** (`casa-benitez-lapacho.png`): `asegurarProductos` suma el
  parámetro `prefijo`. Sin él, Payload renombraba las fotos de Casa Benítez (ya existía `lapacho.png`, de Acosta), la búsqueda por
  nombre no las encontraba y cada carga subía 18 medios más (el test lo mostró en rojo: 65 medios donde había 47). Acosta sigue sin
  prefijo: sus fotos ya se cargaron con ese nombre y cambiarlo las volvería a subir en las bases que ya las tienen. Las fotos de las
  secciones llevan `casa-benitez-<tipo>` delante, como las de Acosta. Reusar las fotos de Acosta no se puede: un medio es de un solo
  cliente.
- **El arranque del producto estrella** (`MARGEN_DEL_ARRANQUE = 40`, en `estrella/Secuencia.tsx`): la sección pasa a la secuencia si
  su `top` está a 40 px o menos por encima del borde de abajo de la pantalla, no solo si está entera abajo. Pegada a una portada que
  mide la pantalla, `top` vale justo `innerHeight` con la página arriba, y un píxel de scroll antes de hidratar la dejaba estática para
  siempre. En esos 40 px las dos versiones muestran lo mismo: el aire de arriba del texto (al menos 44 px en escritorio, un test lo
  ata) y el póster (en el celular va arriba de todo). Además, en el contenido de la demo el producto estrella no va pegado a la
  portada: entre los dos van la pasarela y el catálogo. Con la sección más adentro de la pantalla sigue quedando estática (D65).
- **El sticky:** ningún contenedor, desde la sección hasta `<html>`, tiene un `overflow` que haga scroll. El sitio usa
  `overflow-x: clip` en `body` (recorta sin volverse una caja de scroll), no el `hidden` de Sabrina y de la aplicación genérica.
  `tests/sticky.test.tsx` mira las hojas del sitio, sus componentes, los ancestros de la sección en la página dibujada y el layout.
- **La caché del material** (D66): `next.config.ts` sirve `/lujo/:ruta*` con `Cache-Control: public, max-age=31536000, immutable`,
  comprobado con `next start` (`curl -I` de un archivo de `public/lujo/`; la página sigue con `s-maxage=60`). Para que un año no sirva
  un archivo viejo, cada ruta del manifiesto lleva los primeros 12 caracteres de su suma (`lapacho/giro-1080.mp4?v=3f2a...`): un
  archivo rehecho tiene otra dirección.
- **El material y sus scripts** (`pruebas/lujo/`): `material.mjs` lee la carpeta del material sin dependencias (los encabezados de
  WebP y de MP4 a mano). Una subcarpeta por clave: la pasarela con `poster-1440.webp`, `poster-720.webp` y `entrada`, `giro` y
  `salida` en `-1080.mp4` y `-720.mp4`; la secuencia con los dos pósters, `grande/001.webp` a `grande/120.webp` y `chico/001.webp` a
  `chico/090.webp`. Comprueba nombres (lo que falta y lo que sobra), cantidad de cuadros, tamaño en píxeles, duración de cada tramo,
  H.264 (`avc1`), sin audio, el índice adelante (`+faststart`), los Mb/s de cada video, el peso de cada póster y cada cuadro y el total
  de la secuencia en el celular, con 1 KB = 1000 bytes. No comprueba `yuv420p`, la calidad del WebP ni que el giro empalme: los mira
  Axs en la tarea 14. `armarManifiesto.mjs` escribe el manifiesto y `material.sha256` solo si todo cumple; `traer.mjs` verifica todas
  las sumas antes de copiar y, con una que no coincide, no copia nada. Los dos leen una ruta relativa desde donde se escribió el
  comando (`INIT_CWD` de pnpm). Que cada clave del manifiesto sea del molde y del tipo de su sección lo prueba
  `tests/manifiesto.test.ts`. El manifiesto y las sumas nacen vacíos.
- **Las paletas, cerradas con capturas:** Piedra baja el fondo a una piedra más honda (`fondo` `#E6E9E7`, `fondoAlterno` `#DCE1DE`,
  `superficie` `#F3F5F4`, `textoTenue` `#505A57`, y los bordes, tintes y campos que los acompañan): con el fondo casi blanco del plan,
  el fondo y la superficie se leían como un solo blanco. Noche queda como nació. El test de AA suma los pares de la sección 5 del
  diseño (`texto` sobre el fondo, la superficie y el fondo alterno, y `acentoTexto` sobre el fondo alterno); el más justo sigue siendo
  `textoTenue` sobre `fondoAlterno`: 5,40:1 en Piedra y 6,61:1 en Noche. [A confirmar por Fabricio con las capturas]
- **La tipografía:** Libre Caslon Display (un solo peso, 400) para los títulos y Hanken Grotesk para el texto. Las secciones del
  paquete piden 500 y 600 en algunos títulos: `font-synthesis: none` en `<html>` evita la negrita y la itálica que inventaría el
  navegador con una fuente de un solo peso.
- **Los radios:** 2 px en `--radio-sm`, `--radio-lg` y `--radio-pill`, también en los botones: esquinas secas que acompañan al
  Caslon y a la etiqueta impresa. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]
- **La accesibilidad de la pasarela** («2 de 5» para lectores de pantalla y `aria-roledescription`) pide textos nuevos en el contrato
  y una migración; esta tarea no toca el contrato de la pasarela, así que queda para el cierre.

**Por qué:** son los detalles que la tarea 13 dejaba abiertos y los pendientes de las tareas 8 (los medios sin prefijo), 11 (la
accesibilidad de la pasarela) y 12 (el sticky, el arranque y la caché de los cuadros). [Propuesta, decidida por el implementador,
salvo lo marcado]

## D68: El build verifica el material, la caché va archivo por archivo y la demo tiene su 404 (2026-12-20)

- **Antes de cada build, `public/lujo/` tiene que ser el material del manifiesto.** `pruebas/lujo/verificar.mjs` corre como
  `prebuild` del sitio (pnpm lo corre también con `--filter`, que es lo que hace el `Dockerfile`): cada archivo de
  `lib/lujo/material.sha256` tiene que estar en `public/lujo/` con su suma. Si falta uno o tiene otra suma, sale con 1, lista las faltas,
  dice que se corra `lujo:traer` y el build no sigue. **Por qué:** el manifiesto le da a cada dirección la versión de su contenido y la
  caché dura un año; un build hecho después de `armarManifiesto` y antes de `traer` serviría los bytes viejos con la dirección nueva, y
  esa dirección quedaría envenenada en cada navegador. Sin material en el manifiesto (hasta la tarea 14) pasa sin comprobar nada.
  `traer.mjs` usa la misma comparación (`compararConLasSumas`, en `material.mjs`).
- **La caché del material va archivo por archivo** (`lib/lujo/cache.ts`): `headers()` de `next.config.ts` lleva una regla por cada
  archivo que nombra el manifiesto, sin comodines, en lugar de una para toda la carpeta `/lujo/:ruta*` (D67). Con `next start` en
  `4a774c5`, `curl -I /lujo/no-existe.webp?v=abc` respondió 404 con `Cache-Control: private, no-cache, no-store, max-age=0,
  must-revalidate`: Next no le pone al 404 la cabecera de la regla. Igual se pasó a la regla por archivo, para no depender de esa
  conducta de Next en una actualización: ahora la dirección de un archivo que el manifiesto no nombra no tiene ninguna regla, y la de
  uno que sí lo nombra está comprobada antes del build. Con el manifiesto vacío, `headers()` no devuelve ninguna regla.
- **El 404 propio de la demo** (`app/global-not-found.tsx`, con `experimental.globalNotFound`, como la aplicación genérica, DP14 y
  D65 del proyecto 4): en español, con la paleta Piedra y las fuentes del sitio, sin pedirle nada al CMS. Antes, con dos layouts raíz y
  ninguno común, se veía la página de Next («This page could not be found.»). Su frase, «No encontramos esta página.», vive en
  `lib/textosDelSitio.ts`, como `TEXTOS_DE_LA_APLICACION` de la genérica (D24 del proyecto 4); no usa «No encontramos este sitio.»,
  la de la genérica, porque acá el sitio existe y lo que falta es la página. [La frase: Decidido por Axs el 2026-12-20, a confirmar
  por Fabricio]
- **Corrige D67 («Los radios»):** los 2 px no llegan a todo. Las tarjetas de las opiniones y del contacto tienen el radio escrito en
  el paquete (20 y 22 px) y el botón flotante es redondo. Corregirlo cambia también Acosta y Rocío, así que queda para la revisión
  final; `PRODUCT.md` y `globals.css` lo dicen.

**Por qué:** el Important y dos Minor de la revisión de la tarea 13, y lo que el coordinador pidió comprobar del 404. [Propuesta,
decidida por el coordinador, salvo lo marcado]

## D69: Lo que la tarea 7 resolvió al cerrar las paletas y completar el molde de perfumes (2026-12-20)

- **Las tres paletas, con capturas.** Azahar queda como nació (D29): con las capturas de cada sección no pidió cambios. Iris y Oud
  escriben su base de 24 valores sobre los de partida del diseño (sección 5), sin moverlos: Iris, un violeta tinta (`#5B4A8B`)
  sobre un gris lila de croma 0,005 (`#F5F4F8`), la superficie blanca y las sombras de un violeta hondo; Oud, un rosa empolvado de
  croma 0,04 (`#D9B8C4`) sobre un negro azulado (`#121316`), la superficie un paso más clara, `textoSobreAcento` oscuro (`#1A1418`,
  10,03:1 sobre el acento y 11,29:1 sobre `acentoTexto`) y el acento suave un ciruela apagado (`#352A31`), como Noche. Las dos entran
  en la matriz de contraste de la tarea 10 del proyecto 4 (todo texto sobre todo fondo, 4,5:1; los números de «Cómo trabajo», 3:1):
  el par más justo es `textoTenue` sobre `acentoSuave`, 4,72:1 en Azahar, 5,14:1 en Iris y 4,80:1 en Oud. No hay test aparte.
  [Valores: Decidido por Axs el 2026-12-20, a confirmar por Fabricio con las capturas]
- **La familia prohibida mira también los acentos.** `ningún acento es dorado sobre un fondo crema` mide `acento` y `acentoTexto` de
  cada paleta del catálogo, las oscuras incluidas, contra los tres acentos de la sección 1 de `docs/anti-ia-principios.md`
  (`#B08947`, `#B6553A`, `#9C6E2A`) en OKLCH: cae si el tono está a 25° o menos de uno de ellos (la banda de 11° a 104°: cobre,
  terracota, oro viejo, amarillo dorado) y el croma pasa de 0,04 (con menos es un gris cálido). Sin límite de claridad: un dorado
  claro sobre negro es el mismo cliché. El rosa de Oud (354°) y el de Lapacho (357°) quedan a 38° o más de la arcilla. La regla del
  fondo crema suma `acentoSuave`, que llena la silueta, el marco de la foto y la selección. Los umbrales están anotados en el test.
- **El molde queda completo:** 14 tipos con `enlaces` (`lista` y `columnas`) y las tres paletas; el parámetro de lugares de perfumes
  admite de 3 a 14 (sus topes salen del molde, `topesDeLugares`). Los enlaces de la perfumería tienen sus cuatro contenidos (muestra,
  mínimo, máximo y sin fotos, que es la muestra). Acosta no los muestra: sigue con las seis secciones de D10 y sus seis lugares.
- **Los tests de la paleta sin valores** (`sites/genericos`: el layout del sitio, `paletaDe` y el muestrario) buscaban una clave sin
  valores con `CLAVES_DE_PALETA.find(...)`; con Iris y Oud ya no queda ninguna y fallaron con su mensaje. Ahora usan una paleta de
  prueba sin valores (`tests/soporte/paletaSinValores.ts`): la clave `oud` fuera de `PALETAS` mientras corre la prueba, y de vuelta
  al terminar. El del muestrario, además, la suma a un molde de prueba.
- **Lo que se precarga queda para la tarea 15.** Next decide qué fuentes precarga por cada archivo de ruta al construir (el
  manifiesto `next-font-manifest.json` tiene una lista por entrada), no por pedido. Las rutas de los sitios son las mismas para todos
  los moldes y el molde se sabe recién al leer el sitio del CMS, así que con `next/font` no se puede precargar solo las del molde sin
  separar las rutas por molde. Comprobado con `next start`: la portada de Acosta manda en `Link` nueve archivos `.woff2` con
  `rel=preload`, los de las cuatro familias. La otra salida, `preload: false` en las cuatro, deja que cada navegador baje solo las
  fuentes que usa la página, pero sin precarga; cuál conviene lo dice la medida del LCP de la tarea 15.
- **Sin migraciones:** `iris` y `oud` ya estaban en los enumerados desde `20261219_195242_perfumes_valores`, y `enlaces` es un tipo
  del catálogo que ya tenía su bloque. Las listas de migraciones posteriores no cambian.
- **La banda del local** va sobre `--superficie`: en Iris es blanca contra el gris lila de las vecinas y en Oud un paso más clara que
  el negro; las dos se leen como una banda, como en Azahar (capturas de Acosta entera con cada paleta).

**Por qué:** es la tarea 7 y los pendientes de las tareas 1, 8 y 10 de este plan (Azahar cerrada, las cuatro fuentes, la banda del
local) y de la 10 del proyecto 4 (la familia prohibida solo miraba fondos). [Propuesta, decidida por el implementador, salvo lo
marcado]

## D70: La sombra de los botones del catálogo sale del tinte de las sombras, y la decisión de las fuentes tiene umbral (2026-12-20)

- **La sombra de los botones no sale del acento** en las paletas del catálogo (las que arma `armarPaletaDelCatalogo`: marca
  personal, perfumes y Casa Benítez). `--sombra-acento` (los botones llenos, el enlace destacado, el botón del formulario de contacto
  y el botón flotante) salía del acento con alfa 0,85: en Oud y en Noche, un rosa claro sobre casi negro, se veía como luz bajo cada
  botón, y en Iris era violeta intenso, el «glow violeta» de `docs/anti-ia-principios.md` (sección 3). Ahora sale de
  `tinteDeSombra`, el tono del fondo oscurecido que ya tiñe las demás sombras, con la misma geometría (`0 16px 34px -14px`) y alfa
  0,35. `DERIVACIONES_DEL_CATALOGO` (`paletas/armarPaleta.ts`) cambia solo ese token; `armarPaleta`, el armado de Sabrina, no cambia
  (el test de sus 76 valores sigue igual y la comparación con `5beace3` da «Pasa»). `sombraBotonFlotante` no es token del catálogo:
  el botón flotante del paquete pinta con `--sombra-acento`. Un test exige, en cada paleta del catálogo, que la sombra de los botones
  tenga el color de las otras sombras, no el del acento ni el de `acentoTexto`, que no sea negro puro y que sea oscura (claridad
  OKLCH menor que 0,4). **Cambia lo que ya se veía** en Rocío, Acosta y Casa Benítez: con cualquier paleta, la sombra de sus botones
  llenos y del flotante pasa de un halo del color del acento a una sombra oscura y suave del tono del fondo. [A confirmar por Fabricio
  con las capturas de `tarea-7/ronda-1/`]
- **El rojo puro cae en la familia del bronce** (`#FF0000`, 29°): queda escrito en el test. Un rojo ladrillo es una arcilla.
- **Las fuentes, con umbral** (paso 4 de la tarea 15): se mide el LCP de Acosta y de Rocío en modo celular, tres corridas, la
  mediana. Con 2,5 s o menos en las dos (el umbral «bueno» de Core Web Vitals) se deja como está. Si alguna pasa de 2,5 s, se pone
  `preload: false` en las cuatro familias y se vuelve a medir; queda la opción con el LCP más bajo. Si las dos opciones siguen
  arriba de 2,5 s, se separan las rutas por molde en una tarea propia. **Por qué:** `preload: false` es un cambio de una línea por
  familia y se revierte igual; separar las rutas toca el proxy y los layouts, y solo vale si lo barato no alcanza. [Umbral y acción:
  Decidido por el implementador, a confirmar por Fabricio]

**Por qué:** el Important y dos Minor de la revisión de la tarea 7. [Decidido por el coordinador, a confirmar por Fabricio]

## D71: Lo que la tarea 5 resolvió al sumar la plantilla de perfumes y sus productos de ejemplo (2026-12-20)

- **La plantilla** (`PLANTILLA_PERFUMES`, `catalogo/perfumes/plantilla.ts`) trae las 14 secciones del molde. Nacen visibles las seis
  de D10, en su orden: portada (`fotoCompleta`), destacados (`protagonista`), catálogo (`grilla`), promociones (`precios`), local
  (`fotoYDatos`) y contacto; son los seis lugares con que empieza el molde y no hay tres seguidas de la misma familia. Las otras
  ocho nacen ocultas. Ajustes: Azahar, `suave`, el pie sin enlaces, ninguna foto. El catálogo, las promociones y los destacados
  traen `productos: []`: Payload descarta el campo en el catálogo y las promociones, que no lo tienen (se comprobó rompiéndolo: no
  hace falta quitarlo a mano), y en los destacados lo llena el hook.
- **Qué es a reemplazar:** lo que habla del cliente, como en la de marca personal (D59 y D60 del proyecto 4): títulos, bajadas,
  la dirección, la referencia, las horas, la dirección del mapa del botón del local, testimonios, preguntas, casas, el WhatsApp y
  dónde está, lo que dice de él en los buscadores y el pie. Aceptables: los textos de los botones y de la ficha, los mensajes de
  consulta (`Hola, quiero consultar por {producto} ({presentacion}).`, el del diseño, sección 3) y de WhatsApp, los días de los
  horarios, los números de los pasos, los rótulos del formulario y de su confirmación, los textos de los precios
  (`promocionHasta` es `Hasta el {fecha}`, P11 del escaneo) y lo que es solo el nombre del sitio.
- **Datos inventados, comprobados en la web el 2026-12-20.** El WhatsApp `5493704000000` y el paraje «Paraje Laguna Mbiguá» son
  los de la plantilla de marca personal (D60 del proyecto 4). La dirección es «Paraje Laguna Mbiguá, local 3» y la referencia
  «Frente a la cancha del paraje». Las horas van con minutos poco comunes («8:45 a 12:15 y 16:45 a 20:15», «9:15 a 12:45»), así las
  de un cliente de verdad no coinciden por casualidad; los días («Lunes a viernes», «Sábados») son aceptables por lo mismo. Las dos
  casas (Taller Ñandutí, Destilería Pindó) y los seis perfumes se buscaron uno por uno con «"<nombre>" perfume»: ninguno apareció
  como marca o producto. Se descartaron «Patio Mojado» (Patio es una casa de perfumes española) y «Siesta Blanca» (Siesta es un
  perfume de Ramón Monegal). «Durazno al Sol» y «Brasa Lenta» no existen, aunque hay un «Durazno» de Fueguia 1833 y un «A Fuego
  Lento» de Frassaï. Las búsquedas no prueban que no existan. [Decidido por el implementador, a confirmar por Fabricio]
- **Un test ata la plantilla y Acosta** (M9): ningún texto a reemplazar, con los marcadores puestos con la generación de Acosta,
  repite un texto de `contenidoDeAcosta`. Otro carga el sitio de muestra y comprueba que la regla del texto de ejemplo lo sigue
  mirando con la plantilla de perfumes.
- **Los productos de ejemplo** (`PRODUCTOS_DE_EJEMPLO_PERFUMES`, `catalogo/perfumes/productosDeEjemplo.ts`) son seis, sin foto, con
  dos promociones sin fecha (Noche de Riacho y Lluvia en el Alero). Los tres primeros nacen destacados. Ninguno repite un nombre o
  una casa de los 18 de demostración. Viajan en la plantilla (`Plantilla.productosDeEjemplo`, opcional), así el hook no sabe de
  perfumes: crea los de la plantilla que los tenga.
- **La transacción es la del alta, comprobado en las fuentes de Payload 3.93.0** (`collections/operations/create.js`): `createOperation`
  abre la transacción con `initTransaction(args.req)` (línea 30), corre los `beforeChange` de la colección con ese mismo `req`
  (198) y guarda con `payload.db.create({ req })` (291); confirma al final (421) y, ante cualquier error, `killTransaction` (435).
  `initTransaction` no abre otra si el `req` ya tiene `transactionID`, y el adaptador (`@payloadcms/drizzle`, `getTransaction`)
  elige la sesión por `req.transactionID`. Los productos se crean con `peticionDelSistema(req)`, que aísla solo `user`
  (`isolateObjectProperty`) y comparte `transactionID`: comparten la transacción del sitio y `req.user` sigue siendo la persona
  (regla de los implementadores: nunca `user` con la petición compartida). Si después falla el guardado del sitio (una regla de
  publicación, una validación), no queda ningún producto: lo prueba un test que crea publicando. Un error en la creación de un
  producto deshace también la transacción del alta (`killTransaction` sobre la derivada): el hook no lo ataja, lo deja subir.
- **Crearlos con la persona en lugar del sistema no lo nota ningún test.** Con `overrideAccess`, el único hook de `productos` que mira
  al usuario es `asignarClientaAlCrear`, y acepta a cualquier persona que puede crear el sitio (Axs elige cliente). Se crean como
  sistema por la regla de los implementadores y por el alta futura (proyecto 6), no por una conducta que hoy cambie. Crearlos con
  otra petición (sin la del alta) sí lo nota: dos tests ven productos que quedaron de un alta fallida.
- **El máximo de productos cuenta los de ejemplo** (los hooks de `productos` corren igual, como sistema). Si el máximo del cliente
  es menor que seis, el sexto no entra y el alta entera falla con el mensaje del máximo, sin dejar nada. [Decidido por el
  implementador, a confirmar por Fabricio: la alternativa es crear solo los que entran]
- **Si el cliente ya tiene productos, o el sitio no tiene cliente,** no se crea ninguno y los destacados nacen ocultos (D49).
- **Regla de publicación** (`reglaDeLosProductosDeEjemplo`): un sitio no se publica mientras su cliente tenga un producto de ejemplo
  activo, se muestre o no en una sección. Mensaje en `secciones`, con todos los nombres en el orden del panel: `Hay productos de
  ejemplo activos: «Rocío de Monte», «Noche de Riacho». Cambialos por los tuyos o borralos.` Uno desactivado no cuenta.
  `ContextoDePublicacion.productosDeEjemplo` es opcional y sin el dato no pide nada: la barrera que no falla es la del endpoint, que
  nunca entrega un producto de ejemplo (Foco 4). Dos tests de `secciones-de-perfumes.test.ts` publicaban un sitio con un producto de
  ejemplo activo: uno lo crea ahora después de publicar y el otro espera también este mensaje.
- **Un producto deja de ser de ejemplo** (`dejarDeSerDeEjemplo`, hook de `productos`) cuando, en un cambio, queda con foto y con un
  nombre que no es el de ningún producto de ejemplo de ninguna plantilla (`esNombreDeEjemplo`, en `cms-client`, sin mirar los
  espacios de las puntas, como los textos de ejemplo). Solo apaga la marca, nunca la enciende, y vale para todos. Cambiar solo el
  nombre, solo la foto, o pasar al nombre de otro de ejemplo no alcanza.

**Por qué:** la tarea 5 del plan, D49 y M9 del escaneo previo. [Decidido por el implementador salvo lo marcado, a confirmar por
Fabricio]

## D72: Ningún texto de un producto de ejemplo llega al público, el máximo crea los que entran y las preguntas son aceptables (2026-12-20)

Corrige D71 en tres puntos, por la revisión de la tarea 5.

- **Los textos de un producto de ejemplo tampoco se publican en un producto que dejó de serlo.** Con foto y otro nombre, un producto
  deja de ser de ejemplo (D71), pero conservaba la casa, la descripción y las notas inventadas, que llegaban al público. Ahora la
  regla de publicación del sitio (`reglaDeLosTextosDeEjemploDeLosProductos`) frena todo producto activo del cliente que ya no es
  de ejemplo y conserva la casa, la descripción o una nota de cualquier producto de ejemplo de cualquier plantilla
  (`textosDeEjemploDelProducto`, en `cms-client`). Compara por igualdad y sin los espacios de las puntas, como los textos del
  sitio. Las casas se comparan con las casas, las descripciones con las descripciones y cada nota con cualquier nota de ejemplo.
  Hay un mensaje por producto y texto, en `secciones`: `El producto «Agua de Tilo» todavía tiene el texto de ejemplo en «Casa».`
  (también «Descripción», «Notas de salida», «Notas de corazón» y «Notas de fondo»). Los que siguen siendo de ejemplo ya los frena
  la regla de D71, así que no se repiten. Los precios y las etiquetas de las presentaciones («100 ml») no se comparan: son números
  y rótulos que cualquier producto puede tener.
- **Las notas de ejemplo son combinaciones poco probables** («Cedro, cuero y hoja de mburucuyá»), nunca una nota suelta que lleva un
  perfume de verdad («Cedro»), por el mismo precio de la igualdad (D59 y D60 del proyecto 4). Las descripciones ya no dicen
  «Cambialo por uno de tus perfumes.»: eran una instrucción dentro de un producto.
- **Con un máximo de productos menor que seis se crean los que entran** (los primeros, hasta el máximo menos los que ya tiene el
  cliente) y se destacan los que haya, hasta tres. Si no entra ninguno, el sitio se crea igual, sin productos de ejemplo y con los
  destacados ocultos. Hoy eso pasa solo con el parámetro roto en la base, porque el panel no deja un máximo menor que 1 y el hook
  crea solo si el cliente no tiene productos. Cuando faltan productos, el aviso es para Axs y va al registro del servidor
  (`logger.warn`, con el slug del cliente). El mensaje de la colección («Llegaste al máximo…») le habla al cliente y no se usa. El
  panel no tiene dónde mostrar un aviso al crear. [Decidido por el coordinador; el canal del aviso, por el implementador, a confirmar
  por Fabricio]
- **Las preguntas frecuentes y los títulos de los pasos son aceptables** («¿Cómo se paga?», «Probalo»): un cliente tiene que poder
  conservarlos tal cual. Las respuestas, las descripciones de los pasos, las citas y los nombres de las personas de los
  testimonios («Marta L.») siguen siendo a reemplazar.
- **Un test ata el actor de sistema:** llama al hook con la petición de la Titular de un cliente y un sitio de otro, y los seis
  productos quedan del cliente del sitio. Con la petición de la persona, `asignarClientaAlCrear` los pasa al cliente de ella. Así
  deja de valer lo que decía D71 («crearlos con la persona no lo nota ningún test»).

**Por qué:** el Important y los tres Minor de la revisión de la tarea 5. [Decidido por el coordinador, a confirmar por Fabricio]

## D73: El armado público vuelve a mirar los textos de ejemplo, y lo que queda anotado de D72 (2026-12-20)

- **Una barrera en vivo.** Los productos no pasan por el borrador del sitio: lo que se guarda se ve al momento (diseño, sección 3).
  La regla de publicación de D72 solo frena al publicar el sitio. Con el sitio ya publicado, un ejemplo desactivado que el cliente
  renombra con foto (deja de ser de ejemplo) o reactiva salía al público con la casa, la descripción y las notas de ejemplo, sin
  que nadie volviera a publicar. Ahora el armado (`aProducto`, `contrato/productos.ts`) descarta en lo publicado todo producto con
  `textosDeEjemploDelProducto` no vacío, como ya hacía con los de ejemplo y los sin foto. Va en el armado y no en la consulta
  (`condicionesDeLosProductos`) porque la comparación no distingue los espacios de las puntas y una consulta por igualdad sí. La
  vista previa lo sigue mostrando, con el aviso de la regla de D72. Lo ata un test que publica, después renombra un ejemplo y
  reactiva otro, y recorre el JSON público.
- **Riesgo conocido:** la cuenta de la regla del catálogo (`productosActivos`) no mira los textos. Un catálogo cuyos únicos
  productos activos quedaron con textos de ejemplo después de publicar se ve vacío, igual que si se desactivaran.
- **Los precios y las etiquetas de las presentaciones de ejemplo no se comparan.** Un número no se puede declarar «de ejemplo» sin
  frenar precios reales del cliente, y el cliente los tiene a la vista en el mismo formulario donde cambió el nombre. El peor caso
  es una oferta inventada: dos de los seis traen `promocional`. La salida, si se quiere cerrar más adelante, es frenar solo cuando
  **todas** las presentaciones de un producto son idénticas (etiqueta, monto y promocional) a las de un ejemplo. Con montos como
  47200 o 63700, la coincidencia legítima es muy improbable. [Anotado por el implementador, a confirmar por Fabricio]
- **El aviso a Axs por `logger.warn`** (cuando faltan productos de ejemplo por el máximo, D72) queda aceptado hasta que el panel
  tenga dónde mostrar avisos. [A confirmar por Fabricio]
- **Corrección de D72:** dice «Corrige D71 en tres puntos» y enumera cinco viñetas. Corrige D71 en cuatro: los textos de un
  producto que dejó de ser de ejemplo, el máximo, las preguntas aceptables y el test del actor de sistema. La viñeta de las notas
  poco probables es parte de la primera.
- De paso, `ponerLosProductosDeEjemplo` ya no resta los productos que tiene el cliente al calcular cuántos entran: en esa rama son
  siempre cero.

**Por qué:** el camino que encontró la re-revisión de la tarea 5. [Decidido por el coordinador, a confirmar por Fabricio]

## D74: Las bases de los tests del CMS se borran al cerrar la corrida, no al terminar cada archivo (2026-12-20)

- **Qué fallaba.** Con `pnpm --filter @axs/cms exec vitest run`, dos de dos corridas cayeron en el `afterAll` de
  `quitar-modelo-anterior.test.ts` («Hook timed out in 30000ms»), que borraba en fila las doce bases que arman sus tests. Desde
  la raíz pasó una de una, con el mismo patrón a 14 s por borrado.
- **La causa.** Postgres 17, en `dropdb`, pide un checkpoint inmediato y espera a que termine (`RequestCheckpoint(CHECKPOINT_IMMEDIATE
  | CHECKPOINT_FORCE | CHECKPOINT_WAIT)`, `src/backend/commands/dbcommands.c`). Ese checkpoint escribe y sincroniza todo lo que
  los otros nueve procesos de la suite tienen sin escribir, y en el Postgres de Docker de una Mac sincronizar es lento. En una
  corrida se pidieron unos 100 checkpoints que pasaron 136 s sincronizando; un solo `DROP DATABASE` esperó 19 s. Sin la suite
  corriendo, el mismo borrado tarda 10 ms. No era falta de conexiones: el pico fue de 26 de 100.
- **Qué cambia.** Ni los archivos ni los tests borran bases durante la corrida: el cierre de la corrida
  (`preparacionGlobal.ts`) ya encontraba todas las de la corrida por su prefijo y ahora es quien las borra, con la suite parada.
  Cada archivo sigue cerrando su Payload y borrando su carpeta de medios. `BaseDeTest` deja de tener `borrar()`, y los tres
  archivos que lo llamaban (`quitar-modelo-anterior`, `comando-clave-provisoria`, `adoptar-permisos`) dejan de juntar bases.
  Medido con la suite entera: cero checkpoints pedidos durante la corrida, la misma duración total, y el cierre tarda unos 18 s
  (el primer borrado escribe lo pendiente de toda la corrida; los demás, milisegundos). Vitest espera al cierre de la corrida
  sin límite de tiempo en `vitest run` (`startVitest` espera a `close()` antes de `exit()`).
- **Lo que cuesta.** Mientras corre la suite quedan todas sus bases a la vez en vez de unas pocas: medido, un pico de 159 bases
  y 2,3 GB en el disco del Postgres de los tests, que se liberan al cerrar. Si la corrida muere sin limpiar, quedan las mismas que antes: las
  borra el comando de limpieza manual de `preparacionGlobal.ts`.
- **Alternativas descartadas.** Subir el `hookTimeout`: el tiempo es real, pero depende de cuánto escriben los otros archivos en
  ese momento y no tiene techo. Borrar cada base al terminar su test: deja un checkpoint completo por hook. Clonar con
  `STRATEGY FILE_COPY`: suma dos checkpoints por cada base creada.
- **Los cuelgues de unos 238 s y 900 s** que se vieron con el CMS corrido solo no los causa el código: coinciden con la Mac
  dormida con la tapa cerrada (`pmset -g log`: «Clamshell Sleep» de 239 s a las 09:56 y de 901 s a las 05:00 del 2026-12-20,
  durante las corridas de la tarea 7). Al despertar, los tests en curso salen con esa duración; el «Connection terminated
  unexpectedly» de esas corridas es, con toda probabilidad, la conexión al Postgres de Docker cortada por el sueño (no se pudo
  reproducir sin dormir la Mac). No se arregla en el código: las corridas largas van con la tapa
  abierta o con `caffeinate -s` enchufada. [Decidido por el implementador, a confirmar por Fabricio]

**Por qué:** la tarea de estabilización antes de la verificación final y del CI.

## D75: El test de la vista en vivo de genéricos importa el componente fuera de los tests (2026-12-20)

- **Qué fallaba.** `vistaEnVivoEnElNavegador.test.tsx > al montarse avisa al panel, y solo a su origen, que está lista` se cortaba a
  los 5 s cuando corría junto a la suite del CMS (`pnpm -r test` corre los paquetes en paralelo), y así frenaba la corrida.
- **La causa.** El componente se importaba dentro de `montar()`, así que el primer test pagaba la carga entera de su árbol (todas
  las secciones, framer-motion, Lenis) dentro de sus 5 s. Sin carga ese primer test tarda 250 ms y los otros 30 a 50 ms; con el
  CMS corriendo al lado, 1,4 a 3,6 s y los otros 0,2 a 1 s. Con los otros sitios corriendo también, pasa los 5 s. No hay espera
  real: con temporizadores falsos, el test no avanza ningún reloj.
- **Qué cambia.** Un import fijo arriba del archivo. La carga pasa a la etapa de importación del archivo, que no tiene el límite de
  5 s de cada test. Los `vi.mock` siguen aplicándose porque Vitest los sube antes de los imports. Ningún test cambia lo que mira:
  con el aviso mandado a `"*"` en vez del origen del panel, el primero sigue fallando.
- **Lo que queda.** Otros tests de los sitios importan dentro del test (`muestrario`, `sitio`, `vistaEnVivo`, `proxy`), con más
  margen: el más lento bajo carga fue de 2,7 s. No se tocan en esta tarea. [Decidido por el implementador, a confirmar por Fabricio]

**Por qué:** la tarea de estabilización antes de la verificación final y del CI.

## D76: `pnpm test` corre los paquetes de a uno (2026-12-20)

- **Qué apareció.** La corrida de CI simulada (un `git worktree` limpio, `pnpm install --frozen-lockfile` y un Postgres 17.5 propio,
  sin cachés de Vitest, como en CI) cayó en `sites/genericos` con otros dos tests cortados a los 5 s:
  `muestrario.test.tsx > sin MUESTRARIO el muestrario da 404` y `vistaEnVivo.test.tsx > sin URL_DEL_PANEL la página no existe, y
  ni se le pregunta al CMS`. Corrige lo que D75 dejaba como «con más margen»: sin la caché de transformación, ese margen no alcanza.
- **La causa, la misma de D75.** `pnpm -r test` corría hasta cuatro paquetes a la vez, y cada Vitest arranca un proceso por núcleo
  menos uno (nueve en esta Mac): la suite del CMS, que levanta Payload en cada proceso, y los tres sitios competían por la CPU. Los
  tests de los sitios que importan páginas de Next dentro del test pagan esa competencia dentro de sus 5 s. Medido sin cachés y de a
  un paquete, sin el CMS al lado: el test más lento de los sitios tardó 1,7 s.
- **Qué cambia.** El script `test` de la raíz pasa a `pnpm -r --workspace-concurrency=1 test`: un paquete por vez, en el mismo orden
  topológico, y cada uno con todos los núcleos. Se para en el primer paquete que falla, igual que antes. Cuesta unos segundos: los
  paquetes chicos tardan entre 0,5 y 9 s y el CMS ya era la mayor parte de la corrida.
- **Alternativas descartadas.** Pasar a import fijo cada import dentro de un test: son 15 archivos y algunos importan por una ruta
  que arma el test, así que no se puede en todos. Subir el `testTimeout` de los sitios: el tiempo es real (transformar y cargar
  páginas enteras), pero depende de lo que corra al lado y no tiene techo. El cambio de D75 queda: saca la carga del presupuesto del
  test más justo. [Decidido por el implementador, a confirmar por Fabricio]

**Por qué:** la tarea de estabilización antes de la verificación final y del CI.

## D77: Lo que midió y comprobó la verificación de punta a punta de la tarea 15 (2026-12-21)

- **Lighthouse sin material.** La tarea 14 está en pausa (faltan los frascos, los clips y las fotos de los 13 productos), así que «la
  demo con material» se midió sobre Casa Benítez en su versión estática y se anota así: **sin material (tarea 14 pendiente)**.
  Lighthouse 13.7.0, modo celular, con el estrangulamiento simulado de siempre, sobre los builds de producción del entorno de
  verificación (puertos 3101 a 3104). Casa Benítez: LCP 1,30 s, peso total 808 KiB, 0 bytes de `/lujo/` (no hay material; la
  pasarela dibuja las fotos de los productos, de unos 5 KiB cada una). El genérico con 100 productos (un cliente de prueba con 100
  productos, cada uno con su foto): LCP 1,43 s y 1300 KiB con una portada liviana como la de Acosta. Con una portada PNG de 447 KiB
  subida tal cual, el LCP fue de 6,91 s: la aplicación sirve la foto original del CMS, sin tamaños.
- **Las fuentes se dejan como están.** Tres corridas de cada sitio de muestra, la mediana: Perfumería Acosta 1,44 s (1,45, 1,44 y
  1,43) y Rocío Villalba 2,19 s (4,99, 1,43 y 2,19). Las dos dan 2,5 s o menos, así que no se pasa a `preload: false` (D69, D70). Cada
  sitio genérico baja 12 `.woff2` (968 KiB): las nueve de las dos parejas tipográficas y las tres hojas de Phosphor (425 KiB). La
  corrida de 4,99 s de Rocío fue una sola, sin repetirse en las otras dos.
- **Las reglas rotas a propósito** (36 roturas, cada barrera sola donde hay dos) las notó la suite. Una prueba no estaba en la lista
  que se corría la primera vez (la de la vista al costado con el cliente del navegador vive en `secciones-de-perfumes.test.ts`, no en
  `vista-en-vivo.test.ts`); con ese archivo, las dos roturas fallan.

**Por qué:** el paso 4 de la tarea 15 pide anotar los números y decidir las fuentes con el umbral de D70. [Medido por el
implementador; la medición con material queda para cuando la tarea 14 lo produzca]

## D78: La tabla de las reglas rotas a propósito de la tarea 15, completa (2026-12-21)

Agrega a D77 la tabla entera, para que quede en git. Las filas 0 a 35 son la primera tanda; la revisión de la tarea pidió romper
solas las barreras que la primera tanda rompía juntas o no rompía (`debeSerEstatica` con el ahorro de datos y con la falta de
material, y cada comprobación del `down()` de `perfumes_lugares`, `perfumes_secciones_bloques`, `lujo_bloques` y `productos`), y
son las filas 36 a 45. Cada rotura se hizo en un `git worktree` temporal fuera del repo, una por vez, con un reemplazo exacto y
`git checkout` después; el worktree quedó limpio. Las 46 las notó la suite: ninguna pidió un test nuevo. «Los seis `migracion-*`
del 4b» son `migracion-perfumes`, `migracion-productos`, `migracion-secciones-de-productos`, `migracion-lujo`,
`migracion-paleta-oscura-de-sabrina` y `migracion-precio-promocional`.

| # | Rotura | Paquete y tests corridos | Resultado | Test que la nota | Línea del fallo |
|---|---|---|---|---|---|
| 0 | productos: read sin campoClienta | `@axs/cms`: productos.test.ts | 6 failed, 31 passed (37) | «GET /api/productos trae solo los del propio cliente» | `AssertionError: expected [ 1, 2 ] to not include 2` |
| 1 | productos: update sin campoClienta | `@axs/cms`: productos.test.ts | 3 failed, 34 passed (37) | «PATCH de un producto de otro cliente se rechaza sin cambiarlo» | `AssertionError: expected [ 403, 404 ] to include 400` |
| 2 | productos: delete sin campoClienta | `@axs/cms`: productos.test.ts | 2 failed, 35 passed (37) | «DELETE de un producto de otro cliente se rechaza y el producto sigue» | `AssertionError: expected [ 403, 404 ] to include 200` |
| 3 | productos: create sin asignar el cliente de la persona | `@axs/cms`: productos.test.ts | 1 failed, 36 passed (37) | «elige el cliente del producto, solo entre los suyos, y tiene que elegir uno» | `AssertionError: expected [ …(3) ] to include 'Ese cliente no está entre los asignad…'` |
| 4 | productos: el cliente se puede cambiar fuera del alcance (sin rechazarClienteAjenoAlEditar) | `@axs/cms`: productos.test.ts | 1 failed, 36 passed (37) | «no pasa un producto a un cliente que no es suyo» | `AssertionError: expected [ …(2) ] to include 'Ese cliente no está entre los asignad…'` |
| 5 | productos: la foto puede ser de otro cliente | `@axs/cms`: productos.test.ts | 2 failed, 35 passed (37) | «un producto no usa una foto de otro cliente, ni al crearlo ni al cambiarlo» | `AssertionError: expected [ …(2) ] to include 'Esa foto no es del cliente de este pr…'` |
| 6 | relaciones: un bloque puede nombrar un producto ajeno | `@axs/cms`: secciones-de-perfumes.test.ts, secciones-de-lujo.test.ts | 2 failed, 47 passed (49) | «un borrador no puede destacar un producto de otro cliente, ni uno que no existe, ni algo que no es un id» | `AssertionError: expected 200 to be 400 // Object.is equality` |
| 7 | endpoint: la búsqueda no filtra por el cliente del sitio (barrera 1 sola) | `@axs/cms`: endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-en-vivo.test.ts, vista-previa.test.ts, armarContenido.test.ts | 21 failed, 210 passed (231) | «una foto que se mudó a otro cliente no se sirve: lo publicado no entrega el producto y la vista previa lo muestra con silueta» | `AssertionError: expected [ { …(2) }, { …(2) } ] to deeply equal [ ObjectContaining{…}, …(1) ]` |
| 8 | endpoint: el armado no descarta un producto ajeno (barrera 2 sola) | `@axs/cms`: endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-en-vivo.test.ts, vista-previa.test.ts, armarContenido.test.ts | 2 failed, 229 passed (231) | «un producto de otro cliente no sale, aunque llegue en el contexto» | `AssertionError: expected { id: 1, nombre: 'Perfume 1', …(7) } to be null` |
| 9 | vista al costado: los productos se buscan con el cliente que manda el navegador | `@axs/cms`: secciones-de-perfumes.test.ts, vista-en-vivo.test.ts, enVivo.test.ts | 1 failed, 105 passed (106) | «en la vista al costado, con el id ajeno y el otro cliente en lo que manda el navegador» | `AssertionError: expected [] to deeply equal [ 'Propio' ]` |
| 10 | vista al costado: cliente del navegador y sin la barrera del armado | `@axs/cms`: secciones-de-perfumes.test.ts, vista-en-vivo.test.ts, enVivo.test.ts | 1 failed, 105 passed (106) | «en la vista al costado, con el id ajeno y el otro cliente en lo que manda el navegador» | `AssertionError: expected [ 'Ajeno' ] to deeply equal [ 'Propio' ]` |
| 11 | promoción: puede ser mayor o igual que el precio | `@axs/cms`: precio-promocional.test.ts, productos.test.ts, promocion.test.ts, reglasDeCadaGuardado.test.ts | 6 failed, 112 passed (118) | «la promoción tiene que ser menor que el precio» | `AssertionError: 48500: expected 201 to be 400 // Object.is equality` |
| 12 | promoción: puede no tener precio | `@axs/cms`: precio-promocional.test.ts, productos.test.ts, promocion.test.ts, reglasDeCadaGuardado.test.ts | 3 failed, 115 passed (118) | «una promoción necesita un precio» | `AssertionError: {"desde":false,"promocional":30000}: expected 201 to be 400 // Object.is equality` |
| 13 | fecha de la promoción en hora UTC y no de Argentina | `@axs/cms`: promocion.test.ts, bandera.test.ts, precio-promocional.test.ts | 6 failed, 33 passed (39) | «se ve el 14 a las 23:59 de Argentina» | `AssertionError: expected null to deeply equal { texto: 'Envío gratis', …(1) }` |
| 14 | productos de ejemplo: la regla de publicación no los mira | `@axs/cms`: plantilla-de-perfumes.test.ts, endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-previa.test.ts, reglasDePublicacion.test.ts, armarContenido.test.ts | 4 failed, 299 passed (303) | «un catálogo visible sin productos activos no se publica» | `AssertionError: expected [ { …(2) }, { …(2) }, { …(2) }, …(23) ] to deep equally contain { path: 'secciones', …(1) }` |
| 15 | productos de ejemplo: la regla de los textos de ejemplo no los mira | `@axs/cms`: plantilla-de-perfumes.test.ts, endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-previa.test.ts, reglasDePublicacion.test.ts, armarContenido.test.ts | 2 failed, 301 passed (303) | «cambiando solo la foto y el nombre, el sitio no se publica: dice qué producto y qué texto sigue siendo de ejemplo» | `AssertionError: expected 200 to be 400 // Object.is equality` |
| 16 | productos de ejemplo: la búsqueda pública los trae | `@axs/cms`: plantilla-de-perfumes.test.ts, endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-previa.test.ts, reglasDePublicacion.test.ts, armarContenido.test.ts | 1 failed, 302 passed (303) | «trae los activos del cliente en orden; para el público, sin los de ejemplo, sin los sin foto ni los de una foto mudada» | `AssertionError: expected [ 'Con foto', 'De ejemplo con foto' ] to deeply equal [ 'Con foto' ]` |
| 17 | productos de ejemplo: el armado público no descarta uno de ejemplo | `@axs/cms`: plantilla-de-perfumes.test.ts, endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-previa.test.ts, reglasDePublicacion.test.ts, armarContenido.test.ts | 1 failed, 302 passed (303) | «en lo publicado, uno de ejemplo o sin foto no sale; en la vista previa sí, con la foto nula si falta» | `AssertionError: expected { id: 1, nombre: 'Perfume 1', …(7) } to be null` |
| 18 | productos de ejemplo: el armado público no mira los textos de ejemplo | `@axs/cms`: plantilla-de-perfumes.test.ts, endpoint-contenido.test.ts, secciones-de-perfumes.test.ts, vista-previa.test.ts, reglasDePublicacion.test.ts, armarContenido.test.ts | 1 failed, 302 passed (303) | «en vivo: un ejemplo renombrado con foto o reactivado después de publicar no saca sus textos al público; la vista previa sí, con su aviso» | `AssertionError: expected [ Array(2) ] to deeply equal [ 'Agua de Tilo' ]` |
| 19 | lujo solo de Axs: el acceso de campo deja a cualquiera | `@axs/cms`: secciones-de-lujo.test.ts, reglasDeCadaGuardado.test.ts | 1 failed, 76 passed (77) | «una Titular que manda otras diapositivas no las cambia: Payload deja las que armó Axs» | `AssertionError: {"errors":[{"message":"Solo Axs cambia los productos y el material de una sección de lujo."}]}: expected 403 to be 200 // Object.is equality` |
| 20 | lujo solo de Axs: la regla soloAxsSumaOQuitaElLujo deja pasar a cualquiera | `@axs/cms`: secciones-de-lujo.test.ts, reglasDeCadaGuardado.test.ts | 5 failed, 72 passed (77) | «una Titular no quita la pasarela: 403 con el mensaje y el sitio sin cambio» | `AssertionError: expected 200 to be 403 // Object.is equality` |
| 21 | material del sitio: cualquier clave vale | `@axs/cms`: secciones-de-lujo.test.ts, reglasDeCadaGuardado.test.ts | 1 failed, 76 passed (77) | «un material de otro sitio no se guarda: 400 con el mensaje en el campo, también en un borrador» | `AssertionError: expected 200 to be 400 // Object.is equality` |
| 22 | lujo en un molde genérico: armarMolde lo acepta | `@axs/cms-client`: catalogo.test.ts | 1 failed, 54 passed (55) | «un molde genérico no puede usar una sección de lujo» | `AssertionError: pasarelaDeProductos: expected [Function] to throw error including 'Molde «perfumes»: un molde genérico n…' but got 'Molde «perfumes»: un molde genérico n…` |
| 23 | lujo en un molde genérico: la regla 1 deja sumarlo a un sitio | `@axs/cms`: secciones-de-lujo.test.ts, reglasDeCadaGuardado.test.ts | 1 failed, 76 passed (77) | «un sitio genérico no suma una pasarela (regla 1)» | `AssertionError: expected [ { …(2) }, { …(2) } ] to deep equally contain ObjectContaining{…}` |
| 24 | la aplicación genérica importa el lujo | `@axs/genericos`: sinLujo.test.ts | 2 failed, 6 passed (8) | «ningún archivo de la aplicación importa la entrada ./lujo del paquete» | `AssertionError: expected [ Array(1) ] to deeply equal []` |
| 25 | foto del local: se pide también en «datos» | `@axs/cms`: secciones-de-perfumes.test.ts, reglasDePublicacion.test.ts, avisos.test.ts, armarContenido.test.ts | 4 failed, 207 passed (211) | «oculto, o en datos, no avisa nada de la foto» | `AssertionError: expected 400 to be 200 // Object.is equality` |
| 26 | foto del local: no se pide en «fotoYDatos» | `@axs/cms`: secciones-de-perfumes.test.ts, reglasDePublicacion.test.ts, avisos.test.ts, armarContenido.test.ts | 3 failed, 208 passed (211) | «en fotoYDatos sin foto, el aviso de la foto va una sola vez y no se suma el del campo obligatorio» | `AssertionError: expected 200 to be 400 // Object.is equality` |
| 27 | down() de perfumes_valores sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «revertir la tanda de perfumes con un sitio de molde perfumes se niega sin cambiar nada» | `AssertionError: expected [Function] to throw error including 'la tabla «sitios» usa el valor «perfu…' but got 'Failed query:     ALTER TABLE "sitio…'` |
| 28 | down() de productos_permisos_valores sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b, `migracion-del-panel` y `migracion-sitio-publicar` | 1 failed, 49 passed (50) | «revertir los valores con un perfil que usa un permiso de productos se niega sin cambiar nada» | `AssertionError: expected [Function] to throw error matching /^No se puede revertir la colección de…/ but got 'Failed query:     ALTER TABLE "perfi…'` |
| 29 | down() de perfumes_secciones_valores sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 2 failed, 37 passed (39) | «revertir la tanda con una acción que lleva a «catalogo» se niega sin cambiar nada» | `AssertionError: expected [Function] to throw error including 'la tabla «sitios» usa el valor «catal…' but got 'Failed query:    ALTER TABLE "sitios…'` |
| 30 | down() de lujo_valores sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 2 failed, 37 passed (39) | «con un sitio de Casa Benítez, las dos se niegan y no cambian nada» | `AssertionError: expected [Function] to throw error including 'la tabla «sitios» usa el valor «casaB…' but got 'Failed query:    ALTER TABLE "sitios…'` |
| 31 | down() de paleta_oscura_de_sabrina sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 2 failed, 37 passed (39) | «con un sitio con la paleta oscura, se niega sin cambiar nada» | `AssertionError: expected [Function] to throw error including 'No se puede revertir la paleta oscura…' but got 'Failed query:     ALTER TABLE "sitio…'` |
| 32 | down() de paleta_oscura_de_sabrina (la última) sin comprobarQueNoHayProductos | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir» | `AssertionError: promise resolved "undefined" instead of rejecting` |
| 33 | debeSerEstatica: ignora el ahorro de datos y la falta de material | `@axs/secciones`: estatica.test.ts, pasarela.test.tsx, estrella.test.tsx | 10 failed, 65 passed (75) | «con ahorro de datos, sí, aunque la conexión sea rápida» | `AssertionError: expected false to be true // Object.is equality` |
| 34 | debeSerEstatica: ignora la conexión lenta | `@axs/secciones`: estatica.test.ts, pasarela.test.tsx, estrella.test.tsx | 5 failed, 70 passed (75) | «con una conexión slow-2g, sí» | `AssertionError: expected false to be true // Object.is equality` |
| 35 | debeSerEstatica: ignora el pedido de menos movimiento | `@axs/secciones`: estatica.test.ts, pasarela.test.tsx, estrella.test.tsx | 5 failed, 70 passed (75) | «con menos movimiento, sí» | `AssertionError: expected false to be true // Object.is equality` |
| 36 | debeSerEstatica: ignora el ahorro de datos (solo) | `@axs/secciones`: estatica.test.ts, pasarela.test.tsx, estrella.test.tsx | 3 failed, 72 passed (75) | «con ahorro de datos, sí, aunque la conexión sea rápida» | `AssertionError: expected false to be true // Object.is equality` |
| 37 | debeSerEstatica: ignora la falta de material (solo) | `@axs/secciones`: estatica.test.ts, pasarela.test.tsx, estrella.test.tsx | 7 failed, 68 passed (75) | «sin material, sí» | `AssertionError: expected false to be true // Object.is equality` |
| 38 | down() de perfumes_lugares sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «revertir la tanda de perfumes con un sitio de molde perfumes se niega sin cambiar nada» | `AssertionError: promise resolved "undefined" instead of rejecting` |
| 39 | down() de perfumes_secciones_bloques sin comprobarQueNoHayProductos | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir» | `AssertionError: expected [Function] to throw error including 'No se puede revertir la colección de …' but got 'No se pueden revertir las secciones d…'` |
| 40 | down() de perfumes_secciones_bloques sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 2 failed, 37 passed (39) | «revertir la tanda con una acción que lleva a «catalogo» se niega sin cambiar nada» | `AssertionError: promise resolved "undefined" instead of rejecting` |
| 41 | down() de perfumes_secciones_bloques sin comprobarQueNoHaySeccionesDeProductos | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «con una sección de productos guardada, la de bloques se niega sin borrar nada» | `AssertionError: promise resolved "undefined" instead of rejecting` |
| 42 | down() de lujo_bloques sin comprobarQueNoHayProductos | `@axs/cms`: los seis `migracion-*` del 4b | 1 failed, 38 passed (39) | «con un producto cargado, la primera que baja se niega antes de tocar nada: un lote con todo el molde no queda a medio revertir» | `AssertionError: promise resolved "undefined" instead of rejecting` |
| 43 | down() de lujo_bloques sin la comprobación de valores en uso | `@axs/cms`: los seis `migracion-*` del 4b | 2 failed, 37 passed (39) | «con un sitio de Casa Benítez, las dos se niegan y no cambian nada» | `Error: Failed query: select ... (42P01: una tabla que el test vuelve a leer ya no existe, porque la vuelta atrás no se negó)` |
| 44 | down() de lujo_bloques sin comprobarQueNoHaySeccionesDeLujo | `@axs/cms`: los seis `migracion-*` del 4b | 3 failed, 36 passed (39) | «con una sección de lujo guardada, la de bloques se niega sin borrar nada» | `Error: Failed query: select ... (42P01: una tabla que el test vuelve a leer ya no existe, porque la vuelta atrás no se negó)` |
| 45 | down() de productos sin comprobarQueNoHayProductos | `@axs/cms`: los seis `migracion-*` del 4b | 3 failed, 36 passed (39) | «revertir las tablas con un producto cargado se niega sin cambiar nada, y la tanda no empieza a bajar» | `Error: Failed query: select ... (42P01: una tabla que el test vuelve a leer ya no existe, porque la vuelta atrás no se negó)` |

- La 9 y la 10 (la vista al costado con el cliente del navegador) las nota `secciones-de-perfumes.test.ts`, que la primera tanda
  no corría para ellas; corridas con ese archivo, fallan.
- En la 22, `armarMolde` igual rechaza el molde por la comprobación de exclusivas (una de lujo también es exclusiva): el test lo
  nota porque el mensaje ya no es el del lujo. En la 39, otra comprobación de la misma migración frena igual la vuelta atrás,
  con el mensaje de las secciones de productos y no el de los productos, y el test lo nota por el mensaje.
- «El material del sitio» se rompió en la regla del CMS (21): el manifiesto de Casa Benítez está vacío hasta la tarea 14.

**Por qué:** la revisión de la tarea 15 pidió la tabla en el expediente y cada barrera rota sola. [Medido por el implementador]

## D79: La fecha de la promoción se escribe día/mes/año, y el sitio saca las promociones vencidas al dibujar (2026-12-21)

**Qué:**

1. Las dos fechas que carga el cliente (el vencimiento de una promoción, en `campoPrecio`, y el de la bandera, en los ajustes)
   llevan `admin.date.displayFormat: "dd/MM/yyyy"`. Sin eso, Payload 3.93 muestra `dayOnly` como «MMM dd» y lee lo que se escribe
   con ese formato (P5 y el ítem barato del CMS de la revisión final). Lo fija `apps/cms/tests/unitarios/secciones/fechas.test.ts`,
   que recorre todos los bloques, los ajustes y los productos.
2. `obtenerSitio` (`packages/cms-client`) pasa el contenido por `sinPromocionesVencidas` con el día de hoy en
   `America/Argentina/Buenos_Aires`, en cada lectura: un precio cuya promoción venció antes de hoy queda con su monto de siempre,
   y la sección de promociones pierde los productos que ya no tienen ninguna vigente. El último día la promoción vale.
3. Se corrigieron el ADR-006 (punto 2) y la sección «Se publican al guardar» de este `diseño.md`: decían que un producto se ve
   «al minuto» por la caché de 60 segundos del endpoint, y no es así.

**Por qué:** el sitio pide el contenido con `revalidate: 60` y Next sirve la copia vencida al primero que entra después de un rato
sin visitas, sin tope (S1). Una promoción que el CMS mandó vigente podía verse tachada después de su último día. Es un arreglo
parcial: lo demás que cambia con la hora (la bandera, un producto desmarcado, un precio nuevo) sigue con esa demora, y en las
páginas que Next arma por adelantado la guarda corre cuando la página se vuelve a armar.

**Queda para el proyecto 8:** la revalidación por etiquetas desde el CMS (que el CMS avise al sitio cuando cambia un producto o
se publica), que es la solución entera de S1.

**Costo si está mal:** una promoción que vence se sigue viendo hasta que se renueve la caché o la página; ningún dato se pierde.

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (la zona de Argentina para el «hoy» y sacar el producto de la
sección de promociones)

## D80: El precio sin monto sigue sin una casilla propia (D54) (2026-12-21)

**Qué:** no hay una casilla «precio sin precio» en `campoPrecio`: un precio vacío se publica como «A consultar», como dice D54.
**Por qué:** sumar la casilla cambia el bloque y el contrato (migración); no entra en el lote de arreglos de la revisión final.
**Dónde va:** una decisión de Fabricio; si se suma, con el proyecto que retome el catálogo.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

**Nota a D68 (2026-12-27, rama `feat/sitio-decants`).** La verificación del material de Casa Benítez ya no es un `prebuild`: el script `build` es `node pruebas/lujo/verificar.mjs && next build`, para no depender del ajuste `enable-pre-post-scripts` de pnpm. El comportamiento es el mismo (con material que no coincide, el build no sigue); ver «Corrección a D60 y a D68 de la 4b» en `docs/auditoria/cambios/2027-01-feat-sitio-decants/decisiones.md`.
