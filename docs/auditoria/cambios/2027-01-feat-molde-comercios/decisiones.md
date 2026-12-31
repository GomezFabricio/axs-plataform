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
