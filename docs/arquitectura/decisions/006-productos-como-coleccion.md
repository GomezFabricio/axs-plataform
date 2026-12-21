# ADR-006: Los productos son una colección por cliente que se publica al guardar

**Fecha:** 2026-12-21
**Estado:** aceptado. Las decisiones que Fabricio todavía tiene que confirmar están al final.
**Cambio origen:** `2027-01-feat-molde-perfumerias`
**Extiende a:** ADR-005 (el sitio sigue siendo un documento con secciones en bloques; algunas secciones ahora
muestran productos que viven fuera de él).

## Contexto

El molde de perfumerías (proyecto 4b de `docs/modelo-de-negocio.md`) es el primero de un rubro que vende. Una
perfumería de Formosa maneja de cien a trescientas referencias, con varias presentaciones cada una (100 ml, decant de
10 ml) y precios que cambian todos los meses. Varias secciones muestran los mismos productos: el catálogo, los
destacados, las promociones y las dos secciones de lujo. El modelo pide además que una sección «muestre algo y tenga
una acción», para que el día que exista una tienda la acción pase a ser la de la tienda sin rehacer el contenido
(sección 4 del modelo).

Hasta acá todo el contenido de un sitio vivía en el documento de `sitios` (ADR-005), con borrador, vista previa,
publicación y versiones. Esa forma sirve para el diseño de la página, que cambia poco y conviene mirar antes de
publicar. No sirve para trescientos precios que cambian cada mes.

## Decisión

1. **Una colección `productos`, una fila por producto con su cliente** (`apps/cms/src/collections/Productos.ts`), y no
   una lista dentro de una sección. Campos: `nombre`, `casa`, `descripcion`, `genero` y `familia` (listas cerradas,
   con sus etiquetas en `packages/cms-client/src/catalogo/productos.ts`), `notas` (salida, corazón y fondo),
   `presentaciones` (de 1 a 6, cada una con su etiqueta y su precio con `campoPrecio`), `imagen` (una foto de la
   biblioteca del mismo cliente), `activo` y `deEjemplo` (oculto, solo lo escribe el sistema). Es ordenable en el
   panel (`orderable: true`). Un producto activo necesita foto, salvo los de ejemplo.

2. **Un producto se ve al guardarlo, sin pasar por publicar.** El sitio lo muestra en cuanto renueva su caché del
   contenido, sin un tope fijo: el sitio pide el contenido con `revalidate: 60` y Next sirve la copia vencida al primero que
   entra después de un minuto sin visitas, mientras la renueva por detrás. Con pocas visitas, un precio nuevo o un producto
   desmarcado puede verse viejo más de un minuto. La revalidación por etiquetas desde el CMS queda para el proyecto 8 (D79 del
   molde de perfumerías); mientras tanto, el sitio saca al dibujar las promociones que ya vencieron, con el día de hoy en
   Argentina (`sinPromocionesVencidas`, `packages/cms-client`). Para sacarlo sin borrarlo se desmarca `activo`. El diseño de la página (qué secciones, en
   qué orden, con qué variante) sigue pasando por borrador, vista previa y publicación.

3. **Acceso y aislamiento por el motor de permisos.** Dos permisos nuevos, normales y de nivel cliente:
   `productos.ver` y `productos.editar` (que requiere `productos.ver` y `fotos.ver`). Toda regla de la colección pasa
   `campoClienta` y un test falla si se olvida. Nadie sin sesión lee `GET /api/productos`: el público ve los productos
   solo por el endpoint de contenido del sitio. El cliente de un producto lo asigna el sistema al crearlo y no lo
   cambia nadie fuera de su alcance. La migración que da de alta los permisos los suma a todo perfil con
   `sitio.editar`, como hizo el proyecto 3 con `sitio.publicar`: nadie termina pudiendo menos.

4. **El sitio nombra productos, no los copia.** Los destacados y las diapositivas de lujo guardan solo el id
   (`maxDepth: 0`) y en cada guardado una regla comprueba que cada id sea un producto del cliente del sitio
   (`Ese producto no es del cliente de este sitio.`, el mismo mensaje para uno ajeno, uno que no existe y algo que no
   es un id). El catálogo y las promociones no guardan ninguna lista: muestran los productos del cliente.

5. **Los productos se buscan antes de armar el contenido, siempre con el cliente leído de la base.**
   `productosDelSitio(req, sitio, opciones)` (`apps/cms/src/secciones/productosDelSitio.ts`) la llaman el endpoint de
   lo publicado, la vista previa en una pestaña y la vista al costado, con el sitio leído de la base y nunca con lo
   que mande el navegador. Sin cliente devuelve una lista vacía sin preguntarle nada a la base. En lo publicado,
   además, solo productos activos, que no sean de ejemplo y con una foto del mismo cliente. El resultado viaja en
   `ContextoDeArmado.productos` y los mapeadores siguen siendo síncronos. El armado (`contrato/productos.ts`) vuelve a
   descartar lo que no puede salir: son dos barreras, cada una con su test.

6. **El precio promocional va en el precio, no en el producto.** `campoPrecio` suma `promocional` (menor que el
   monto) y `promocionHasta` (un día de calendario). El endpoint decide la vigencia, hasta el fin de ese día en hora
   de Argentina con la misma función que la bandera (`finDelDia`), y el contrato trae la promoción solo si vale. El
   sitio no calcula fechas. Vale para todo precio de la plataforma, también para las propuestas de marca personal.

7. **El tope de productos es un parámetro.** `maximoDeProductos` (300, entre 1 y 2000) en el global `parametros`,
   contado al crear y al mudar un producto de cliente. Es un tope blando que cuida el peso de la página, no un límite
   de seguridad ni de cobro: dos altas a la vez pueden pasarlo.

8. **Los productos de ejemplo nunca llegan al público.** Un sitio de perfumes nace con seis productos inventados
   (`deEjemplo`), para que la vista previa no esté vacía. La regla de publicación frena un sitio con un producto que
   conserve un texto de un producto de ejemplo, y el endpoint público los descarta aunque el sitio ya esté publicado
   (los productos no tienen borrador, así que la regla de publicación sola no alcanza).

## Alternativas consideradas

- **Productos como colección que se publica al guardar** (elegida). Un precio se cambia en un solo lugar y se ve al
  minuto; varias secciones muestran los mismos productos; las versiones del sitio no copian el catálogo; y es la
  abstracción que necesita la tienda futura. A cambio, un producto no tiene vista previa antes de verse, y se compensa
  con `activo`.
- **Productos dentro de una sección del sitio, con borrador.** Cada precio pasaría por publicar el sitio entero, cada
  versión copiaría trescientos productos y dos secciones que muestran el mismo producto lo tendrían dos veces.
- **Un borrador propio para cada producto** (drafts de Payload en la colección). Resuelve la vista previa del
  producto, pero obliga a publicar cada precio y suma una segunda publicación que el cliente tendría que entender.

## Consecuencias

- Un rubro que vende suma secciones que leen la colección sin tocar el modelo del sitio. La tienda futura cambia la
  acción de la sección (`modulo` en lugar de WhatsApp) y los productos no cambian.
- El aislamiento tiene una puerta más que cuidar: la colección y cada sección que nombra productos. Lo sostienen los
  tests entre clientes por REST y por la API local (leer, crear, cambiar, borrar, cambiar el cliente), el test del
  endpoint con un id ajeno guardado saltando la regla, y las reglas rotas a propósito en la verificación.
- La guardia de archivos en uso cuenta también los productos: una foto de un producto no se borra.
- Borrar un cliente deja sus productos sin cliente, como hoy deja sus fotos (la clave foránea es `set null`). Nadie de
  un cliente los alcanza y Axs los ve sin cliente.
- Borrar un producto lo saca de los destacados del sitio también en sus versiones guardadas (`ON DELETE cascade` en
  `sitios_rels` y `_sitios_v_rels`): restaurar una versión vieja no lo trae de vuelta. En las secciones de lujo es
  distinto: la diapositiva de la pasarela y el producto estrella guardan el producto con `ON DELETE set null`
  (`20261220_014227_lujo_bloques`, también en sus tablas de versiones), así que la fila queda sin producto: esa
  diapositiva no llega al contrato y el producto estrella llega con `producto: null` (el sitio no dibuja la sección).
- Las migraciones del 4b que pueden bajar primero se niegan si hay productos (`comprobarQueNoHayProductos`), así un
  `migrate:down` no deja la tanda a medio revertir. La llaman `20261219_202152_productos` (la de las tablas),
  `20261219_214627_perfumes_secciones_bloques`, `20261220_014227_lujo_bloques` y la última registrada,
  `20261221_161718_paleta_oscura_de_sabrina`: si las del 4b quedaron en lotes distintos, la primera de cada lote
  también se niega.
- El público ve un cambio de precio sin que nadie lo apruebe. Es lo que se quiere para los precios; si un cliente
  necesitara aprobar sus productos antes de mostrarlos, sería otra decisión.

## Decisiones que Fabricio todavía tiene que confirmar

Las tomó Axs por delegación del 2026-12-17. Entre paréntesis, la decisión del expediente
(`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/decisiones.md`).

- Que los productos sean una colección propia y que se vean al guardarlos (D2, D3).
- Las listas cerradas de género y familia olfativa (D4) y el tope de 300 productos (D5).
- La promoción con fecha opcional que vence en hora de Argentina, y el tachado sin porcentaje (D8, D9).
- Un solo mensaje para un producto ajeno, uno que no existe y algo que no es un id (D56).
- Que borrar un producto lo saque de las versiones guardadas del sitio (D57).
- «Productos» en el menú de todo cliente cuyo perfil tenga el permiso, también Sabrina y los de marca personal, que
  todavía no muestran productos (D52; D90 del proyecto 4).
- Que los precios de los productos de ejemplo no se comparen en la regla de publicación (D73).
