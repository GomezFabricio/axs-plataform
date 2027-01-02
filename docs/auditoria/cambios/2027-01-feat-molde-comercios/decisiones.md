# Decisiones: molde de comercios

Registro append-only. Cada entrada: fecha, qué se decidió y por qué. Las decisiones de producto que
tomó el diseño llevan la marca **[a confirmar por Fabricio]**.

---

## D1: comercios en lugar de renombrar perfumerías (2026-12-30)

Fabricio, el 2026-12-30: "perfumeria es muy nicho, se podria poner otra cosa? Vidriera o algo asi? o
implicaria agregar un nuevo rubro y molde?". Ante la respuesta de que el producto está armado para
perfumes y que un nombre nuevo prometería algo que no existe: "si, encaralo así con el molde
Comercios". **Qué:** se suma el rubro y molde `comercios`; perfumerías queda intacto y en el sitio de
Axs pasa a leerse como un caso de comercios. **Por qué:** renombrar dejaría a una tienda de ropa
cargando notas olfativas.

## D2: la vidriera primero y la tienda por capas (2026-12-31)

Fabricio, el 2026-12-30: "Opino que es un poco innecesaria una vidriera sin un carrito real, y creo que
ya es momento de crear el modulo de carrito y que se pueda integrar en los sitios como un plugin o algo
asi". Sobre hasta dónde llega la tienda: "las 3. que pueda elegir el dueno"; "tambien la posibilidad de
poder agregar codigos promocionales, descuentos, etc."; y al orden propuesto, el 2026-12-31: "Si".
**Qué:** el orden es 9 molde de comercios, 10 carrito con pedido por WhatsApp, entregas y bandeja, 11
códigos y descuentos, 12 pago en el sitio con el Mercado Pago del negocio y arrepentimiento, 13 stock y
variantes. Registrado en `docs/modelo-de-negocio.md`, secciones 4, 8 y 9. **Por qué:** la vidriera es
donde vive el carrito; cada capa sirve sola y decants estrena cada una.

## D3: el producto de comercios lleva opciones con precio, sin stock (2026-12-31)

**Qué:** las presentaciones de hoy, como "Opciones", de una a seis, con nombre y precio. Las variantes
con stock son la capa 4 de la tienda (proyecto 13). **Por qué:** Fabricio aprobó ese orden (D2), que
deja el stock y las variantes para el final.

## D4: reusar las paletas de marca personal (2026-12-31) [a confirmar por Fabricio]

**Qué:** comercios ofrece Lapacho, Bañado, Laguna y Noche, las cuatro de marca personal (corregido el
mismo día tras la revisión del diseño, que dejaba afuera a Bañado). **Por qué:** son nombres de Formosa, no de perfume,
incluyen una oscura y evitan una migración de paletas. Las de perfumerías (Azahar, Iris, Oud) tienen
nombres de perfume.

## D5: categoría opcional en los productos de comercios (2026-12-31) [a confirmar por Fabricio]

**Qué:** un campo de texto corto, solo en comercios, que suma el filtro "Categoría" al catálogo.
**Por qué:** una tienda de ropa con cuarenta productos necesita separar remeras de calzado; los filtros
de perfume no le sirven.

## D6: perfumerías como caso de comercios en el sitio de Axs (2026-12-31) [a confirmar por Fabricio]

**Qué:** el inicio muestra marca personal y comercios; perfumerías conserva su página y su alta, y
aparece dentro de la página de comercios. Un rubro se marca como caso de otro desde el panel. **Por
qué:** es lo que pidió Fabricio en D1 sin borrar un molde que tiene un cliente real.

## D7: el alta ofrece tres rubros (2026-12-31) [a confirmar por Fabricio]

**Qué:** Marca personal, Comercio y Perfumería. **Por qué:** una perfumería que llega desde su página
tiene que poder elegir su molde.

## D8: el negocio de ejemplo es una tienda de ropa (2026-12-31) [a confirmar por Fabricio]

**Qué:** la plantilla y la muestra de comercios son de una tienda de ropa de Formosa. **Por qué:** es el
comercio más común y muestra bien las opciones de talle y las categorías.

## D9: la rama sale del sitio de Axs (2026-12-31)

**Qué:** `feat/molde-comercios` sale de `feat/sitio-de-axs` (`6a85092`, PR #14). **Por qué:** el
proyecto cambia los rubros del sitio de Axs, que todavía no está en `develop`.

## D10: lo que resolvió la revisión del diseño (2026-12-31)

Un revisor leyó el diseño como quien lo tiene que construir y dejó siete preguntas. Ninguna necesitaba a
Fabricio; el diseño las resuelve así (ver `diseño.md`, 5.2, 5.3, 5.7 y 5.8):

- **Categoría:** es un grupo nuevo de "Filtros que se ofrecen", elegido por el dueño; en comercios el
  panel ofrece solo Categoría y Marca. Las etiquetas de filtros llegan por molde. Perfumes no cambia.
- **Sin palabras de perfume en todo el panel de comercios**, no solo en el producto: se ocultan los
  textos de sección que solo usan datos de perfume y el mensaje de consulta acepta `{marca}`.
- **Pasar de perfumes o decants a comercios no borra nada:** los datos de perfume quedan guardados,
  ocultos y fuera del DTO. Se rechaza solo un valor no vacío nuevo. **Por qué:** tocar datos guardados
  es lo más caro de deshacer.
- **"Es un caso de"** elige otro rubro; si ese rubro no se ofrece, el caso vuelve al inicio. Antes de
  publicar se abre comercios y recién después se marca perfumerías.
- **Opción sin nombre** solo en comercios, con su control en el servidor.
- **Bañado** entra (D4).
- **La ficha** de comercios usa `#producto/` y la reserva "producto"; perfumes y decants siguen con
  `#perfume/`.

## D11: Fabricio aprueba el diseño (2026-12-31)

Ante la pregunta de si aprobaba el diseño, con la lista de lo decidido por el diseño (paletas, categoría,
perfumerías como caso de comercios, tres rubros en el alta, la tienda de ropa de ejemplo): "Si".
**Qué:** el diseño queda aprobado y se arma el plan. Las marcas `[a confirmar por Fabricio]` de D4 a D8
quedan aprobadas en esta respuesta. **Por qué:** se le mostraron una por una antes de preguntar.

## D12: Fabricio aprueba el plan (2026-12-31)

Ante el plan de nueve tareas y sus decisiones DP7 (Archivo y Libre Franklin), DP8 (Tienda Costanera) y
los productos de ejemplo sin fotos: "si". **Qué:** el plan queda aprobado, con esas tres decisiones, y
se ejecuta con sub-agentes (implementador, revisión por tarea, revisión final de la rama).

## D13: los productos de ejemplo de comercios, buscados en la web (2026-12-31)

Antes de escribirlos se buscaron en la web, como los de perfumerías (D71 de ese proyecto): las tres marcas (Taller Guaicurú, Paso
Formoseño, Algodonera Clorinda) y los seis nombres no dan ningún negocio ni producto. **Qué:** un nombre se cambió:
«Bermuda Estero Bellaco» pasó a **«Bermuda Cañada Seca»**, porque Bellaco Adventure es una marca de ropa que vende una bermuda, y
«Bellaco» a secas es el nombre de esa marca. Los otros cinco quedan como los pedía el plan. **Por qué:** un producto con nombre de
ejemplo no se publica, así que ningún cliente puede llamar así a uno suyo; mejor que no se parezca a una marca que existe.

## D14: lo que el sitio de comercios hace con el molde de un sitio que todavía no existe (2026-12-31)

**Qué:** los seis productos de ejemplo se crean antes de que se guarde el sitio, en su misma transacción, y las reglas de `productos`
que dependen del molde (la marca, el nombre de las opciones, el género y la familia, los datos de perfume) leen el molde del sitio del
cliente **de la base**: para esa lectura el cliente todavía no tiene sitio y sus productos se juzgaban como los de perfumes (la gorra
sin marca y sin nombre de opción, y todos sin género, se rechazaban). El hook de la plantilla le anota a la petición el molde del
sitio que va a guardar (`secciones/moldeDelSitioQueNace.ts`, en `req.context`) mientras crea los productos, y lo saca al terminar. Lo
lee solo `moldeDelSitioDelCliente`, solo para el cliente del sitio que nace y solo mientras dura esa creación. **Por qué:** `req.context`
lo llena únicamente el código del servidor: un pedido HTTP no puede escribirlo, así que «el molde de las reglas sale siempre de la
base» sigue valiendo para todo lo que viene de afuera. La alternativa, crear los productos después de guardar el sitio, obligaba a
guardarlo dos veces (y a crear una versión de más) para poner los destacados.

## D15: las fotos de los diez productos de demostración de comercios (2026-12-31)

**Qué:** WebP de 1200 px de lado mayor y hasta 150 KB, una por producto, de Wikimedia Commons, en
`sites/genericos/public/muestrario/comercios/<slug>.webp`. Todas son de licencia libre para uso comercial; las de CC BY y CC BY-SA piden
nombrar al autor y la licencia, y esta tabla es esa mención. Ninguna muestra personas. Se redimensionaron y se pasaron a WebP; no se
retocaron. **Por qué estas:** las pidió el plan con licencia libre y sin personas, y estas son fotos de producto sobre fondo liso o
sobre el piso; el resto de los resultados eran fotos de gente o con la marca de un fabricante a toda pantalla. El producto de
demostración toma el nombre de lo que muestra la foto (una remera amarilla, un pantalón azul con pinzas): la foto manda.

| Producto | Archivo de Commons | Autoría | Licencia |
|---|---|---|---|
| Remera Lapacho Amarillo | [T-shirt (AM 2002.94.1.1-1).jpg](https://commons.wikimedia.org/wiki/File:T-shirt_(AM_2002.94.1.1-1).jpg) | Auckland Museum | CC BY 4.0 |
| Remera Manga Larga Oliva | [Onderhemd, legergroen, lange mouw - Vrijheidsmuseum Groesbeek 3.1.244.jpg](https://commons.wikimedia.org/wiki/File:Onderhemd,_legergroen,_lange_mouw_-_Vrijheidsmuseum_Groesbeek_3.1.244.jpg) | Chris Booms (Vrijheidsmuseum Groesbeek) | CC BY 4.0 |
| Remera Básica Blanca | [T-shirt, netball (AM 2017.66.37-4).jpg](https://commons.wikimedia.org/wiki/File:T-shirt,_netball_(AM_2017.66.37-4).jpg) | Auckland Museum | CC BY 4.0 |
| Pantalón de Gabardina | [Broek , U.S. khaki - Vrijheidsmuseum Groesbeek 3.1.383.jpg](https://commons.wikimedia.org/wiki/File:Broek_,_U.S._khaki_-_Vrijheidsmuseum_Groesbeek_3.1.383.jpg) | Chris Booms (Vrijheidsmuseum Groesbeek) | CC BY 4.0 |
| Pantalón Azul con Pinzas | [Broek, donker blauw - Vrijheidsmuseum Groesbeek 3.1.275.jpg](https://commons.wikimedia.org/wiki/File:Broek,_donker_blauw_-_Vrijheidsmuseum_Groesbeek_3.1.275.jpg) | Chris Booms (Vrijheidsmuseum Groesbeek) | CC BY 4.0 |
| Zapatilla de Lona Azul | [Dr Martens Delray shoes.jpg](https://commons.wikimedia.org/wiki/File:Dr_Martens_Delray_shoes.jpg) | Nick-D | CC BY-SA 4.0 |
| Sandalia de Cuero Negra | [02018 0149 Herren-Leder-Trekkingsandalen.jpg](https://commons.wikimedia.org/wiki/File:02018_0149_Herren-Leder-Trekkingsandalen.jpg) | Silar | CC BY-SA 4.0 |
| Botín de Cuero | [AustralianElasticSidedBoots.JPG](https://commons.wikimedia.org/wiki/File:AustralianElasticSidedBoots.JPG) | User AYArktos (Wikipedia en inglés) | Dominio público |
| Cinto de Cuero Oscuro | [Cinturón de cuero y hebilla Londres, 2015.JPG](https://commons.wikimedia.org/wiki/File:Cintur%C3%B3n_de_cuero_y_hebilla_Londres,_2015.JPG) | Benjamín Núñez González | CC BY-SA 4.0 |
| Gorra de Visera Plana | [Blue baseball cap on wooden table.jpg](https://commons.wikimedia.org/wiki/File:Blue_baseball_cap_on_wooden_table.jpg) | Will Daan | CC BY-SA 3.0 |

Quedan dos cosas para Fabricio: las remeras y los pantalones son fotos de objetos de museo (la remera amarilla lleva un emblema
chico y una cinta métrica al borde), y la gorra y la zapatilla traen un fondo que no es de estudio. Si prefiere otras, se
cambian por el archivo sin tocar nada más (el nombre del archivo es el `slug` del producto).

## D16: las fotos de los productos de demostración pasan a ser de dominio público o CC0 (2026-12-31)

**Qué:** la revisión de la tarea 5 marcó que nueve de las diez fotos de D15 eran CC BY o CC BY-SA, que piden un crédito visible, y que
el sitio las sirve públicamente sin ninguno. Se reemplazaron esas nueve por fotos CC0 o de dominio público, que no piden crédito; la
décima (el botín, dominio público) se queda. Esta entrada reemplaza la tabla de D15. **Por qué no un crédito visible:** Fabricio pidió
sacar los pies de foto de los sitios, y un crédito por foto en el sitio de muestra va en contra. **También:** la zapatilla de D15 era
un Dr. Martens y el sitio de muestra la mostraba como «Calzados Pilcomayo»; ninguna foto nueva muestra la marca de un fabricante.
Se buscó solo entre archivos con la etiqueta CC0 o dominio público de Wikimedia Commons (sus subidas de Unsplash anteriores a 2017, el
acceso abierto del Metropolitan Museum y fotos subidas por su autor); no se usó nada CC BY ni CC BY-SA. Mismas reglas: WebP de 1200 px
de lado mayor y hasta 150 KB, sin personas, nombre del archivo igual al `slug`.

Como la foto manda (D15), los productos se renombraron a lo que muestran; las categorías, las marcas inventadas y los tamaños de la
lista siguen (tres remeras, dos pantalones, tres de calzado y dos accesorios; dos sin marca, uno con una sola opción sin nombre, dos en
promoción). La gorra pasó a ser un sombrero de paja y el cinto, un bolso de cuero, porque no se encontró una foto de gorra ni de cinto
sin personas ni texto con esa licencia.

| Producto (slug) | Archivo de Commons | Autoría | Licencia |
|---|---|---|---|
| Remera Gris Claro (`remera-gris-claro`) | [Clothing flatlay (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Clothing_flatlay_(Unsplash).jpg), recortada | NordWood Themes | CC0 |
| Pantalón Gris de Vestir (`pantalon-gris-de-vestir`) | la misma, otro recorte | NordWood Themes | CC0 |
| Botín Marrón con Cordones (`botin-marron-con-cordones`) | la misma, otro recorte | NordWood Themes | CC0 |
| Remera Azul Estampada (`remera-azul-estampada`) | [Maglia rione Bregoglio.jpg](https://commons.wikimedia.org/wiki/File:Maglia_rione_Bregoglio.jpg) | CervoThePres | CC0 |
| Remera Naranja Degradé (`remera-naranja-degrade`) | [02123jfClothes shirts pants in Philippinesfvf 05.jpg](https://commons.wikimedia.org/wiki/File:02123jfClothes_shirts_pants_in_Philippinesfvf_05.jpg), recortada para sacar la etiqueta del cuello | Judgefloro | CC0 |
| Pantalón Marrón de Gabardina (`pantalon-marron-de-gabardina`) | [Jeans MET 1978.175.3 F.jpg](https://commons.wikimedia.org/wiki/File:Jeans_MET_1978.175.3_F.jpg) | The Metropolitan Museum of Art (acceso abierto) | CC0 |
| Botín de Cuero con Elástico (`botin-de-cuero-con-elastico`, antes `botin-de-cuero`) | [AustralianElasticSidedBoots.JPG](https://commons.wikimedia.org/wiki/File:AustralianElasticSidedBoots.JPG) | User AYArktos (Wikipedia en inglés) | Dominio público |
| Sandalia de Cuero Negra (`sandalia-de-cuero-negra`) | [Italian shoes summer 2010.jpg](https://commons.wikimedia.org/wiki/File:Italian_shoes_summer_2010.jpg) | Jeanne boleyn | Dominio público |
| Sombrero de Paja (`sombrero-de-paja`) | [Farmer's Hat in a Cornfield (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Farmer%27s_Hat_in_a_Cornfield_(Unsplash).jpg), recortada | Alex Blăjan | CC0 |
| Bolso de Cuero Marrón (`bolso-de-cuero-marron`) | [Leather duffel bag on the ground (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Leather_duffel_bag_on_the_ground_(Unsplash).jpg) | Harsh Jadav | CC0 |

Quedan dos cosas para Fabricio, que son de gusto y no de licencia: la remera gris conserva la etiqueta genérica del cuello («The
Basics»), y la remera azul lleva una estampa en italiano de un barrio de Génova; la sandalia está sobre una alfombra. Cambiar una foto
es reemplazar el archivo.

## D17: corrección de D16: dos fotos todavía mostraban una marca (2026-12-31)

**Qué:** D16 decía que ninguna foto mostraba la marca de un fabricante y llamaba «genérica» a la etiqueta de la remera gris. Era falso
en dos fotos, y la revisión lo encontró:
- **Botín de Cuero con Elástico** (`botin-de-cuero-con-elastico`): es una bota Blundstone (la descripción del archivo en Commons dice
  «Blundstone brand») y la lengüeta lleva el texto en relieve y un número de modelo.
- **Remera Gris Claro** (`remera-gris-claro`): la etiqueta del cuello decía «THE BASICS» con el logo de C&A, una marca propia de una
  cadena, no una etiqueta genérica.

**Qué se hizo:** la remera gris sigue con la misma foto (NordWood Themes, CC0, la de D16) pero con otro recorte, de debajo del cuello
para abajo, de modo que la etiqueta no se ve; el resto de la foto no se toca. El botín se reemplazó por otra foto, que cambió el
producto: **Zapato de Cuero Marrón** (`zapato-de-cuero-marron`), una foto CC0 sin personas ni texto, y se borró
`botin-de-cuero-con-elastico.webp`. Los demás productos y fotos de D16 quedan como estaban; se miraron de nuevo a 1200 px y ninguna
muestra una marca ni un logo. En el mismo
paso se corrigió el texto alternativo de la galería, que todavía decía «Cintos» (el cinto se había reemplazado por un bolso).

| Producto (slug) | Archivo de Commons | Autoría | Licencia |
|---|---|---|---|
| Zapato de Cuero Marrón (`zapato-de-cuero-marron`) | [Brown leather boots on a wood floor (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Brown_leather_boots_on_a_wood_floor_(Unsplash).jpg) | Radek Skrzypczak | CC0 |
| Remera Gris Claro (`remera-gris-claro`) | la misma de D16 ([Clothing flatlay (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Clothing_flatlay_(Unsplash).jpg)), otro recorte | NordWood Themes | CC0 |

La remera gris queda como una foto del tejido plegado, sin la forma completa de la prenda: es lo que deja un recorte limpio. Si
Fabricio prefiere una foto entera de una remera sin marca, hay que buscar otra.

## D18: las decisiones del plan, DP1 a DP9, y lo que la ejecución les cambió (2026-12-31)

Fabricio aprobó el plan con sus decisiones (D12). Se anotan acá como quedaron en el código, tarea por tarea:

- **DP1, la bandera.** `Molde.productoSinDatosDePerfume?: true` y `elMoldeTieneDatosDePerfume(clave)` en
  `packages/cms-client/src/catalogo/moldes.ts`, como pedía el plan. Solo comercios la declara; un molde desconocido, `undefined` o
  un cliente sin sitio dan `true`, lo de antes.
- **DP2, el vocabulario.** `vocabularioDeProducto(clave)` vive en `catalogo/moldes.ts` y no en `catalogo/productos.ts`: desde
  `productos.ts` importaba `moldes.ts`, que ya importa `productos.ts`, y el ciclo rompía la carga. Las dos tablas del plan
  (`VOCABULARIO_CON_DATOS_DE_PERFUME` y `VOCABULARIO_SIN_DATOS_DE_PERFUME`) sí están en `productos.ts`. Los valores son los del plan.
- **DP3, los textos que solo usan datos de perfume.** `TEXTOS_DE_DATOS_DE_PERFUME`, con los catorce del plan; el armado del contrato
  los manda vacíos en comercios (`aTextos`, en `secciones/bloques/deProductos.ts`) y el panel no los muestra.
- **DP4, el molde en el panel del producto.** El campo virtual `moldeDelCliente`, como pedía el plan. La ejecución le sumó
  `MOLDE_AL_GUARDAR` (tarea 2): antes de validar, el servidor reemplaza el valor que manda el pedido por uno propio, porque Payload
  no valida un campo cuya condición del panel da falso, y así valida todos los campos al guardar. El servidor sigue sin leerlo para
  ninguna regla.
- **DP5, rótulos según el molde.** `TextoSegunElMolde` con `textoSegunElMolde` y `elegirTexto`, como pedía el plan. La tarea 4 sumó
  `SelectSegunElMolde` (`apps/cms/src/panel/campos/SelectSegunElMolde.tsx`) para los grupos de filtros del catálogo: Payload toma los
  rótulos de un select de sus `options`, y `filterOptions` solo filtra, así que el panel de comercios seguía diciendo «Casa».
- **DP6, el molde del espacio.** `moldeDelSitioDelEspacio(req)` en `apps/cms/src/panel/filtroDelEspacio.ts`. Solo alimenta valores
  por defecto. Ver D19 por su límite.
- **DP7, la tipografía de comercios** [a confirmar por Fabricio]. Archivo para los títulos y Libre Franklin para el texto, en
  `sites/genericos/lib/tipografias.ts`.
- **DP8, el negocio de muestra** [a confirmar por Fabricio]. Tienda Costanera, `tienda-costanera`, con seis productos de ejemplo sin
  foto en la plantilla y diez de demostración con fotos reales en el sitio de muestra (D13, D16 y D17).
- **DP9, el orden de los rubros.** `comercios` va al final de `CLAVES_DE_MOLDE_GENERICO` y `ORDEN_DE_LOS_RUBROS` es marca personal,
  comercios y perfumes; las opciones del alta (`/api/altas/opciones`) ordenan los rubros con esa lista.

Lo que la ejecución cambió de las reglas del plan:

- **Los filtros que ofrece el molde también los exige el servidor** (tarea 1, enmienda a la regla F2 del preflight). Al guardar, una
  regla de cada guardado (`reglaDeLosFiltrosDelMolde`, en `secciones/reglas/cadaGuardado.ts`) rechaza un grupo de filtros que el molde
  del sitio no ofrece, salvo los que el mismo bloque ya tenía guardados. El panel ofrece los del molde más los guardados. **Por qué:**
  sin la regla, un catálogo de perfumes aceptaba `categoria` por la API; con la excepción, cambiar el molde de un sitio con catálogo
  no falla.
- **El mensaje del cambio de molde por la etiqueta** [a confirmar por Fabricio]. El plan pedía «Este molde pide la etiqueta de cada
  presentación, y {quienes} una sin etiqueta.», con `{quienes}` igual al del mensaje de la casa («1 producto del cliente no tiene»).
  Con ese `{quienes}` la frase dice «no tiene una sin etiqueta». Quedó «1 producto del cliente tiene una sin etiqueta» y «<n> productos
  del cliente tienen una sin etiqueta».

## D19: lo que Axs ve desde su propio espacio en un sitio de comercios (2026-12-31)

**Qué:** el panel sabe el molde por el espacio en el que se trabaja (DP6). Desde el espacio de Axs no hay cliente elegido y el panel
muestra lo de siempre, que es lo de perfumes. Eso deja tres límites conocidos, que se aceptan:

- Un catálogo que Axs suma desde su propio espacio a un sitio de comercios arranca con los textos de partida de perfumes (por ejemplo,
  «Se ven {n} perfumes»), porque el valor por defecto sale del molde del espacio y no del sitio. Se corrigen a mano en el sitio, o se
  suma el catálogo desde el espacio del cliente. La plantilla de comercios no tiene este problema: escribe sus propios textos y grupos
  de filtros (tarea 5).
- Un producto que Axs crea desde su espacio no ve el campo de la categoría al crearlo (el panel no sabe todavía de qué cliente es). Al
  guardarlo y volver a abrirlo, el panel ya sabe el molde del sitio del cliente y la muestra.
- En el panel de un sitio de comercios quedan textos fijos de Payload que no dependen del molde: el botón «Agregar Presentación», el
  aviso de mínimo de la lista y la columna «Casa» de la lista de productos. Ninguno es una palabra de perfume.

**Por qué:** el servidor nunca usa el molde del espacio para una regla (sale siempre de la base), así que estos límites son de
presentación, no de datos: guardar sin marca, rechazar un dato de perfume y vaciar los textos de perfume en el contrato valen igual
desde cualquier espacio (lo prueban los tests de la tarea 2).

## D20: las elecciones de la tarea 6, el sitio de muestra de comercios (2026-12-31)

- **Tienda Costanera se carga aparte de los otros sitios de muestra**, con `cargarElSitioDeCostanera`, que `seed/index.ts` llama
  después de `cargarSitiosDeMuestra`. **Por qué:** cargarla dentro de `cargarSitiosDeMuestra` rompía seis tests de
  `acosta-sin-cambios.test.ts`, que vuelven a llamar esa función después de bajar las migraciones del catálogo (el tipo de los grupos de
  filtros, sin `categoria`). Así ese test, y todo el que llame a `cargarSitiosDeMuestra`, sigue igual sin tocar un test de perfumes.
- **Las fotos de los productos de comercios no se marcan como ilustrativas** (`FOTOS_ILUSTRATIVAS_DEL_MUESTRARIO`, en `seed/muestra.ts`).
  **Por qué:** son fotos reales de dominio público o CC0 (D16 y D17), no generadas con IA; las de perfumes siguen marcadas como antes.
- **El mensaje de consulta del fixture de comercios pasó a «Hola, ¿tienen {producto} ({presentacion})?»** (antes «… {producto} en
  {presentacion}?»). **Por qué:** con una sola opción sin nombre, el armado saca « ({presentacion})» pero no «en», y el sombrero de paja
  abría WhatsApp con «Hola, ¿tienen Sombrero de Paja en?». Ahora dice «Hola, ¿tienen Sombrero de Paja?» y, con una opción con nombre,
  «Hola, ¿tienen Remera Gris Claro (M)?». La plantilla de comercios ya usaba la forma con paréntesis («Hola, quiero consultar por
  {producto} ({presentacion}).»).

## D21: las elecciones de la tarea 8, comercios en el sitio de Axs (2026-12-31)

- **La descripción del pie** pasó a «Sitios para marcas personales y comercios de Formosa.». La descripción del SEO no nombraba
  perfumerías y quedó igual.
- **El orden de las muestras**: en `MUESTRAS_DE_LOS_RUBROS` (la carga) y en `ejemplos.mjs` (el script de las capturas), comercios va
  entre marca personal y perfumes, el orden de la plantilla. El plan decía «suma» sin fijar el lugar.
- **El arreglo de `vidriera.ts`** (soporte de los tests del sitio de Axs): `conPerfumeriasComoCasoDeComercios` armaba Comercios
  copiando Perfumerías, que ahora ya trae `esUnCasoDe: "comercios"`, y Comercios quedaba como caso de sí mismo. La copia lleva
  `esUnCasoDe: null`.

## D22: perfumes, decants y marca personal antes y después del molde de comercios (tarea 9, 2026-12-31)

Verificación del diseño (5.9) en dos copias fuera del repositorio: la base del cambio (`1fbd254`) y la rama (`4e60914`), cada una
con `pnpm install --frozen-lockfile --offline`, su base (`axs_verif_comercios_antes` y `axs_verif_comercios_despues`) migrada y cargada
con `cms:seed -- --forzar` (`NODE_ENV=production`), y su CMS, su aplicación genérica y su sitio de decants construidos y en
`next start`: la base en 3131, 3122 y 3125, la rama en 3101, 3102 y 3105. El CMS de la base fue en 3131 y no en 3121, que estaba
ocupado. Decants corrió con su material de lujo, el mismo en los dos lados (40 archivos, con `lujo:traer`).

- **El contenido publicado** (`/api/sitios/<slug>/contenido`, con `jq -S`). Perfumería Acosta y decants dan lo mismo después de
  quitar solo `prefijoDeLaFicha`, `etiquetasDeLosFiltros`, `categoria` y `esUnCasoDe`, y de igualar los identificadores, que cambian
  entre dos cargas cualesquiera: los de cada bloque y cada fila, y en decants los de sus productos y sus fotos, que se corren diez
  porque la carga crea los diez productos de Costanera antes que los de decants. Los cuatro campos llegan con los valores de hoy:
  `prefijoDeLaFicha` es `#perfume/`, `etiquetasDeLosFiltros` trae solo los grupos de cada catálogo con las etiquetas de siempre
  (Acosta «Género» y «Familia olfativa»; decants «Casa», «Momento» y «Estación»), `categoria` es nula en cada producto y `esUnCasoDe`
  no aparece (estos sitios no tienen sección de rubros). Sabrina y Rocío Villalba, que no tienen catálogo, dan lo mismo sin quitar
  nada.
- **El HTML de la portada.** El marcado (sin los `<script>`) de Acosta y de Rocío Villalba es igual byte a byte, salvo los nombres de
  los archivos del build y el puerto del CMS en la dirección de las fotos. El de decants también, una vez igualados los mismos
  identificadores de producto. Lo que sí cambia está dentro de los `<script>`: el contenido serializado para React lleva los campos
  nuevos del contrato (`categoria: null`, `etiquetasDeLosFiltros`, `prefijoDeLaFicha`); sacándolos, junto con los identificadores y el
  del build, es igual. No se dibuja nada distinto.
- **Las capturas** de las dos portadas a 1440 y a 390, dos de cada lado alternadas, con `compararCapturas.mjs --veredicto`: las cuatro
  «Pasa.», con ruido cero y las dos de la rama idénticas a la de la base. `capturar.mjs` se colgaba en decants, porque espera que cada
  imagen termine de decodificarse y las de las fichas ocultas no cargan nunca; para decants se usó una copia que espera cada imagen
  hasta 8 segundos, en los dos lados.
- **El panel**, en el navegador a 1440, con un usuario dueño de cada base. El sitio de Acosta y el de decants, con todas las secciones
  abiertas, se ven y dicen lo mismo. El producto de Acosta y el de decants dicen lo mismo, salvo un campo oculto nuevo
  (`moldeDelCliente`, que no se ve), pero **se ven distinto en un lugar**: el título de la lista «Presentaciones». Antes era el título
  grande de la lista de Payload, con el asterisco negro al lado («Presentaciones*»); ahora es un rótulo chico de campo, con el
  asterisco rojo, y lo de abajo baja un píxel. Lo causa el rótulo según el molde de esa lista (`segunElMolde("rotulo",
  "Presentaciones", "Opciones")`, en `collections/Productos.ts`), que reemplaza el título de la lista por `TextoSegunElMolde`. Los
  tests de caracterización del panel comparan textos y no lo ven. No se corrigió en esta tarea: queda para la revisión de la rama.

## D23: las reglas del molde de comercios, rotas a propósito (tarea 9, 2026-12-31)

En una copia aparte de la rama (`4e60914`), cada regla se rompió sola, se corrieron los tests que la cubren y se restauró. Sin romper
nada, esos tests pasan (CMS 196 en 9 archivos, la aplicación genérica 16). Al final la copia quedó sin cambios.

| # | Regla | Cómo se rompió | Lo notó |
|---|---|---|---|
| R1 | La marca obligatoria en perfumes | `marcaSegunElMolde` no rechaza | 4 tests de `marca-y-etiqueta-segun-el-molde` |
| R2 | La etiqueta obligatoria en decants | `etiquetaSegunElMolde` no marca ninguna fila en un molde con datos de perfume | 3 tests de `marca-y-etiqueta-segun-el-molde` |
| R3 | Los datos de perfume rechazados en comercios | `datosDePerfumeSegunElMolde` deja pasar todo | 8 tests de `productos-de-comercios` |
| R4 | Los vacíos del panel no cuentan | `""` deja de contar como vacío en `datosDePerfume.ts` | 3 tests de `productos-de-comercios` |
| R5 | El cambio de molde frenado por la marca | el mensaje de la casa sale siempre | 4 tests de `productos-de-comercios` |
| R6 | El contrato vacía los datos de perfume del producto | el armado manda en comercios lo que el producto conserva | 1 test de `producto-extendido-en-el-contrato` (no lo ven `productos-de-comercios` ni `armarContenido`) |
| R7 | El contrato vacía los textos de perfume (DP3) | `aTextos` no vacía nunca | 1 test de `armarContenido` |
| R8 | Ninguna palabra de perfume en el sitio de comercios: la ficha | la tarjeta de la vitrina lleva a `#perfume/` fijo | 1 test de `vitrina` (`@axs/secciones`) |
| R8b | Lo mismo: los textos del molde | el contador de comercios dice «Se ven {n} perfumes» | el test del sitio de muestra de comercios (`sitio.test.tsx`, la aplicación genérica) |
| R9 | Ninguna palabra de perfume en el panel de comercios | la ayuda de la marca dice «La marca del perfume.» | 1 test de `panel-de-un-sitio-de-comercios` |
| R10 | El `down()` de `comercios_valores` con su comprobación | se quita la llamada | 1 test de `migracion-comercios-valores-sin-la-tanda` |
| R11 | El `down()` de `comercios_columnas` con su comprobación | se quita la llamada | **ninguno** (ver abajo) |
| R11b | Lo mismo, y su negativa en la tanda | se quita también su entrada de `NEGATIVAS` | 5 tests de `migracion-comercios-columnas` y 1 de `migracion-tanda-de-los-moldes` |
| R12 | Un rubro no es caso de otro caso | se quita esa comprobación | 1 test de `reglas-de-axs` |

R8 no lo nota el test del sitio de muestra de comercios, porque Costanera usa el catálogo en grilla y la vitrina no se dibuja; lo
nota el de la vitrina. **R11 no lo nota la suite:** el `down()` de las columnas empieza por `comprobarQueLaTandaPuedeBajar`, que corre
la misma comprobación como primera negativa de la tanda, así que sin su propia llamada sigue negándose igual. La llamada propia solo
cuenta si la tanda no corre, y para esta migración no hay un test que lo pruebe, como sí lo hay para la de los valores
(`migracion-comercios-valores-sin-la-tanda.test.ts`). Queda para la revisión de la rama.

## D24: los dos problemas de la verificación, arreglados (tarea 9, 2026-12-31)

**El título de «Presentaciones» en el panel del producto** (D22). Payload dibuja el título de una lista dentro de su `h3`, con el rótulo
como `span` (`FieldLabel` con `as: "span"`), y así se ve grande y con el asterisco negro. El rótulo según el molde lo reemplazaba por
un `FieldLabel` sin `as`, que es el `label` chico de un campo, con el asterisco rojo. **Qué:** `textoSegunElMolde` suma la forma
`titulo`, para el título de una lista: el mismo `Label`, que `TextoSegunElMolde` dibuja como lo hace Payload (`as="span"`). La lista de
presentaciones la usa; los rótulos de los campos siguen con `rotulo`. **Comprobado:** `tests/unitarios/panel/titulo-de-una-lista.test.ts`
mira con qué llama el componente a `FieldLabel` (simulado: sin navegador no hay `h3` que medir) en perfumes, decants y comercios, que
«Casa» sigue siendo un rótulo de campo, y que toda lista del producto y de los bloques con rótulo según el molde lo pide como título y
ningún otro campo lo hace; falla con el código de antes y al sacar el `as="span"`. Y a mano, como en D22: con la base y la rama
cargadas de nuevo, el producto de Acosta y el de decants, y el sitio de los dos, dan las mismas medidas y los mismos píxeles salvo la
hora de «Última modificación» y «Creado» (las dos cargas se hicieron con un minuto de diferencia); el recorte de «Presentaciones» es
idéntico byte a byte. En comercios dice «Opciones», con la misma forma de título. Capturas en `.superpowers/sdd/capturas/comercios/9/`
(`panel-presentaciones-base.png`, `panel-presentaciones-rama.png` y `panel-opciones-comercios.png`).

**La comprobación propia del `down()` de las columnas** (D23, R11). **Qué:** `migracion-comercios-columnas-sin-la-tanda.test.ts`, como
el de los valores: deja en blanco las negativas de la tanda y mira que, sin ellas, la migración baja y vuelve a subir igual cuando nada
la frena, y que con un producto sin marca se niega con su propio mensaje sin cambiar el esquema. **Comprobado:** en una copia aparte, con
la llamada propia quitada (R11), el test nuevo falla.

**Corrección de la tabla de D23:** R11 ahora lo nota la suite (1 test de `migracion-comercios-columnas-sin-la-tanda`). Las catorce
roturas las notó la suite.

**La suite del CMS** después de los dos arreglos: 310 archivos, 5742 tests, en verde; `typecheck` y `lint` del CMS, sin errores.

## D25: la revisión de la rama y su tanda de arreglos; corrección de D19 (2026-12-31)

La revisión de la rama completa (`6a85092..823f8f4`) dio «lista con arreglos»: ningún problema crítico, dos importantes y dos menores
para arreglar antes de fusionar. Se arreglaron en una sola tanda; queda la segunda revisión, limitada a esa tanda.

**Corrección de D19 (y del Ruling F4 del preflight), el catálogo que Axs suma desde su espacio.** D19 lo aceptó como un límite de
presentación, y no lo era: el contador «Se ven {n} perfumes» llegaba al sitio publicado (el contrato no lo vacía, no es un texto de datos
de perfume), y antes de eso el guardado se rechazaba con «El filtro «Familia olfativa» no se ofrece…», una palabra de perfume en el panel
de un comercio. Los dos son antiobjetivos del diseño (sección 2). **Qué:** un hook de `sitios`, `catalogosNuevosConLaPartidaDelMolde`
(`apps/cms/src/secciones/catalogosConLaPartidaDelMolde.ts`), justo antes de las reglas de cada guardado: en un sitio cuyo molde no tiene
datos de perfume (comercios), cada catálogo nuevo (uno que lo guardado no tiene con ese id) que todavía trae los grupos de filtros de
partida de siempre (género y familia, en ese orden) recibe los de su molde (categoría y marca), y cada texto que sigue igual a su texto
de partida de siempre recibe el de su molde («Se ven {n} productos», «Se ve 1 producto», «Opción»). Sale de `vocabularioDeProducto`, la
misma fuente de la plantilla, de los fixtures y del contrato. **Por qué así:**

- Solo se cambia lo que sigue igual a la partida de perfumes: un texto o unos filtros que alguien cambió quedan como llegaron.
- Solo en un catálogo nuevo: uno que ya estaba (el de un sitio que pasa de perfumes a comercios) conserva sus grupos, como pide el cambio
  de molde (F2; lo fija `filtros-segun-el-molde.test.ts`).
- Los textos que solo usan datos de perfume (`TEXTOS_DE_DATOS_DE_PERFUME`) no se tocan: el panel de un comercio no los muestra y el
  contrato los manda vacíos. Vaciarlos al guardar haría que un sitio de comercios que pasa a perfumes no se pudiera publicar, porque allí
  son obligatorios (lo vio la suite: «Línea de «para cuándo»» y «Leyenda de la foto de prueba» quedaban vacías).
- En perfumes y decants el vocabulario es el de siempre y el hook no cambia nada.

El otro límite de D19 que tocaba al catálogo no cambia: lo que Axs ve en el formulario antes de guardar sigue siendo lo de su espacio; el
servidor lo corrige al guardar. **Comprobado:** `catalogo-sumado-desde-el-espacio-de-axs.test.ts` (Axs, desde su espacio, suma un
catálogo por REST a un sitio de comercios recién creado con la plantilla: quedan los filtros y los textos de comercios y la vista previa
no dice ninguna palabra de perfume; un texto y unos filtros cambiados se guardan como llegaron; en una perfumería queda lo de siempre).
Los tres fallaban antes del arreglo con el rechazo de «Género» y «Familia olfativa», y cada uno falla al romper su regla a mano (cambiar
aunque el valor se haya editado, usar el vocabulario de comercios en cualquier molde, quitar el hook); quitar la condición del catálogo
nuevo rompe el test del cambio de molde.

**El mensaje de un filtro que el molde no ofrece.** `reglaDeLosFiltrosDelMolde` nombraba el grupo con el rótulo de perfumes. **Qué:** lo
nombra con el rótulo del molde del sitio; un grupo que el molde no nombra (en comercios, los de perfume) no se nombra: «Uno de los
filtros elegidos no se ofrece en el molde Comercio. Sacalo de los filtros que se ofrecen.», una vez por catálogo. En perfumes el mensaje
es el de siempre («El filtro «Categoría» no se ofrece en el molde Perfumería…»). Lo fijan los tests de `filtros-segun-el-molde.test.ts`;
el del bloque nuevo sin id pasa a usar los mismos dos grupos en otro orden, porque con los de partida el hook de arriba ya los cambia.

**«Nueva alta» en el panel** lista los rubros en el orden del alta (`ORDEN_DE_LOS_RUBROS`: Marca personal, Comercio, Perfumería; diseño
5.5), como ya lo hacía la ruta de opciones del alta. Lo fija un test de `altas/panel.test.ts`.

**El expediente:** las casillas de `tareas.md` se tacharon con la evidencia del registro de la ejecución; quedan dos sin tachar: la
segunda revisión, limitada a esta tanda, y la aprobación de Fabricio.

**Siguen diferidos, a confirmar por Fabricio:** los textos fijos de Payload en el panel de comercios que D19 anotó: el botón «Agregar
Presentación», el aviso de filas mínimas de la lista y la columna «Casa» en la lista de productos. No son palabras de perfume, pero se
apartan del diseño 5.2 («Casa» se llama «Marca», «Presentaciones» se llama «Opciones»), y cambiarlos pide tocar componentes de Payload.
Los demás menores de las revisiones siguen diferidos.

## D26: la segunda revisión de la tanda de arreglos (2026-12-31)

**Qué:** la revisión limitada a la tanda de D25 dio por resueltos los cuatro hallazgos de la revisión de la rama (el catálogo sumado
desde el espacio de Axs, el mensaje del filtro que no ofrece el molde, el orden de «Nueva alta» y el cierre del expediente) y no
encontró problemas nuevos graves ni importantes. **Por qué:** cierra la única tanda de arreglos que pide el plan. Queda diferido un
detalle menor: un catálogo que solo existe en un borrador sin publicar se trata como nuevo al publicar, así que un texto de perfume
dejado a propósito en ese borrador de un sitio de comercios se cambiaría por el de comercios.

## D27: la portada de Tienda Costanera lleva una foto real (2026-12-31)

**Qué:** la portada del sitio de muestra de comercios deja la foto de prueba del muestrario (`/muestrario/foto-2.png`, un degradé
liso) y pasa a una foto real de licencia libre, en `sites/genericos/public/muestrario/comercios/secciones/perchero-de-la-tienda.webp`.
**Por qué:** Fabricio pidió «Que el hero no sea ese color solido». Las seis fotos de prueba del muestrario las comparten todos los sitios
de muestra, así que se cambia solo la de Costanera y no el archivo compartido: perfumes no cambia. La carpeta `secciones/` queda aparte
de las fotos de los productos, que la carga busca por `slug`. Mismas reglas que D16: solo CC0 o dominio público de Wikimedia Commons,
sin personas ni marcas; WebP de 2000 px de ancho (la portada ocupa todo el ancho) y 185 KB.

| Sección | Archivo de Commons | Autoría | Licencia |
|---|---|---|---|
| Portada (`perchero-de-la-tienda`) | [Women's clothes store (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Women%27s_clothes_store_(Unsplash).jpg) | Hannah Morgan | CC0 |

**Sigue igual:** la foto del local («Vení a probártelo») y las de la tienda y la galería siguen con las fotos de prueba del muestrario,
a confirmar por Fabricio. Las 8 capturas de comercios para el sitio de Axs (tarea 8) muestran la portada vieja y hay que rehacerlas.

## D28: «Vení a probártelo» de Tienda Costanera lleva una foto real (2027-01-01)

**Qué:** la sección `local` del sitio de muestra de comercios deja la foto de prueba del muestrario (`/muestrario/foto-3.png`, un degradé
liso) y pasa a una foto real de licencia libre, en `sites/genericos/public/muestrario/comercios/secciones/local-de-la-tienda.webp`, junto
a la de la portada. **Por qué:** era el último diferido de D27 («a confirmar por Fabricio»): con la portada ya real, el degradé de esta
sección desentonaba en el sitio que se ve en la vidriera de Axs. Mismas reglas que D16 y D27: solo CC0 de Wikimedia Commons, sin personas,
marcas ni carteles legibles ni precios. La foto elegida es un salón de ropa con piedra, madera y luz de ventana, en tonos que van con los
crudos y marrones de la portada. Se recortó a 3:2 (la proporción con que la sección dibuja el local) y se sacó de ahí todo lo que mostraba
marca: las zapatillas del pie del encuadre y las cajas del estante de la derecha. WebP de 1600 px de ancho y 189 KB (se dibuja a media
pantalla, no hace falta más).

| Sección | Archivo de Commons | Autoría | Licencia |
|---|---|---|---|
| «Vení a probártelo» (`local-de-la-tienda`) | [Clothing store downtown Boston 5.jpg](https://commons.wikimedia.org/wiki/File:Clothing_store_downtown_Boston_5.jpg) | Kurt Kaiser | CC0 |

**Se descartó:** una tienda de trajes de Białystok (toda en azul marino, sin relación con la portada), un perchero de madera desenfocado
(con una persona al fondo) y varias fachadas y tiendas de cadena con logotipo legible.

**Sigue igual:** la foto de la tienda y las de la galería siguen con las fotos de prueba del muestrario. Las capturas de comercios para el
sitio de Axs son del catálogo, que no lleva ni la portada ni este local, así que no cambian (D6 de `2027-01-fix-cierre-sitio-de-axs`).
