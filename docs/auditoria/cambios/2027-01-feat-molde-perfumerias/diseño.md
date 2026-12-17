# Diseño: molde de perfumerías

**Estado:** diseño y plan escritos, sin implementar (2026-12-17)
**Proyecto:** 4b del orden de `docs/modelo-de-negocio.md` (sección 9). Va después del 4.
**Parte de:** el diseño de la biblioteca de secciones (proyecto 3) y el del molde de marca personal
(`docs/auditoria/cambios/2027-01-feat-molde-marca-personal/diseño.md`, en adelante "el diseño del
proyecto 4"). Este documento no los repite: los nombra.

Marcas: **[Decidido]** lo decidió Fabricio. **[Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]** decisión de producto delegada ese día, con su razón en una línea. **[Propuesta]**
decisión técnica de este diseño.

"Cliente" es la perfumería que contrata el sitio; en el código el campo sigue siendo `clienta`.

---

## 1. Qué se construye y por qué

Lo que pide el modelo: "Catálogo, destacados y promociones, y el sitio de demostración que necesitan
las secciones de lujo (sección 2.4)." [Decidido]. Las perfumerías venden: el modelo exige que sus
secciones puedan integrarse "a futuro con una tienda virtual" con "una sola abstracción: una sección
muestra algo y tiene una acción" (sección 4).

**Qué significa "logrado":**

- Una perfumería carga sus productos en el panel, con presentaciones, precios y promociones con
  vencimiento; su sitio genérico los muestra en el catálogo, los destacados y las promociones, y
  cada producto se consulta por WhatsApp con un mensaje armado.
- Un cambio de precio se ve en el sitio en menos de un minuto, sin pasar por publicar.
- Casa Benítez, el sitio a medida de demostración, muestra la pasarela de productos y el producto
  estrella, y cae a una versión estática con menos movimiento, con conexión lenta o sin material.
- El material de lujo está especificado al punto de que Axs lo puede producir y medir sin preguntar.

**Qué sería un fracaso aunque funcione:** que una perfumería vea o toque los productos de otra; que
salga al público un producto inventado; que la demo se confunda con un negocio real; que la página
de la demo pese tanto que en un celular no cargue; que la pasarela se trabe.

## 2. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Claves de producto | géneros, familias olfativas y sus etiquetas | `packages/cms-client/src/catalogo/productos.ts` |
| Claves de lujo | `TIPOS_DE_LUJO` y sus variantes | `packages/cms-client/src/catalogo/claves.ts` |
| Molde `perfumes` | molde genérico, plantilla, productos de ejemplo | `packages/cms-client/src/catalogo/perfumes/` |
| Molde `casaBenitez` | molde a medida de la demo y sus claves de material | `packages/cms-client/src/catalogo/casaBenitez/` |
| Colección `productos` | los productos de cada cliente | `apps/cms/src/collections/Productos.ts` |
| Permisos | `productos.ver`, `productos.editar` | `apps/cms/src/permisos/modulos/productos.ts` |
| Secciones de perfumes | catálogo, destacados, promociones, local | `packages/secciones/src/catalogo/` |
| Secciones de lujo | pasarela y producto estrella | `packages/secciones/src/lujo/` |
| Sitio de demostración | Casa Benítez | `sites/perfumerias/casa-benitez/` |
| Material de lujo | clips, cuadros y pósters | fuera de git (sección 12) |

## 3. Productos

### Por qué una colección

Los productos son una colección propia, una fila por producto con su cliente, y no una lista dentro
de una sección. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: una perfumería de
Formosa maneja de cien a trescientas referencias; dentro del sitio, cada versión copiaría todo el
catálogo; varias secciones (catálogo, destacados, promociones, lujo) muestran los mismos productos;
y una tienda futura necesita exactamente esto.

### Se publican al guardar

Un producto no pasa por el borrador del sitio: lo que se guarda se ve en el sitio publicado al
minuto (la caché de 60 segundos del endpoint). Para sacarlo del sitio sin borrarlo, se desmarca
`activo`. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: con precios que cambian
cada mes, tener que publicar el sitio para cada precio sería un trámite; el diseño de la página (qué
secciones, en qué orden) sí sigue pasando por borrador, vista previa y publicación.

### Campos

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `clienta` | relación | | la asigna el sistema, como en las fotos |
| `nombre` | texto | 60 | |
| `casa` | texto | 40 | la marca del perfume |
| `descripcion` | texto, opcional | 200 | |
| `genero` | lista cerrada | | `femenino`, `masculino`, `unisex` |
| `familia` | lista cerrada | | `floral`, `frutal`, `citrica`, `amaderada`, `oriental`, `gourmand`, `aromatica`, `acuatica`, `chipre` |
| `notas` | grupo, opcional | 80 c/u | `salida`, `corazon`, `fondo` |
| `presentaciones` | lista de 1 a 6 | | `etiqueta` (20: "100 ml", "Decant 10 ml") y `precio` (`campoPrecio`) |
| `imagen` | foto | | de la biblioteca del cliente |
| `activo` | casilla | | por defecto, encendida |
| `deEjemplo` | casilla oculta | | solo el sistema (sección 7) |

- **Género y familia son listas cerradas** con sus etiquetas en `cms-client` ("Femenino", "Cítrica"),
  que viajan en el contrato junto a la clave: el componente no las escribe. [Decidido por Axs el
  2026-12-17, a confirmar por Fabricio] Razón: los filtros del catálogo solo funcionan con valores
  fijos, y nueve familias cubren lo que se vende en Formosa.
- **Un producto activo necesita foto,** salvo los de ejemplo. Mensaje: `Un producto visible necesita
  foto. Subila o desmarcá «Activo».` Así la silueta nunca llega al público por un producto.
- **Orden:** el del panel, arrastrando, si Payload 3.93 trae colecciones ordenables (`orderable`);
  si no, un campo numérico `orden`. Se confirma en las fuentes. [Propuesta]
- **Máximo de productos por cliente:** parámetro `maximoDeProductos`, nace en 300. Al crear el
  número 301: `Llegaste al máximo de 300 productos. Desactivá o borrá alguno, o escribinos.`
  [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: protege el peso de la página del
  catálogo y la base, y 300 es más de lo que tiene una perfumería grande de la ciudad.

### Acceso y aislamiento

Todo por el motor de permisos y el aislamiento por cliente del proyecto 2.

- `read`: `regla("productos.ver", { campoClienta: "clienta" })`. Nadie sin sesión lee productos por
  la API de Payload: el público los ve solo a través del endpoint de contenido del sitio.
- `create`, `update`, `delete`: `productos.editar`, con `campoClienta`.
- `clienta` la asigna el sistema al crear y no se cambia (como `asignarClientaDelArchivo`).
- La foto de un producto es de la biblioteca del mismo cliente, también en cada guardado.
- **Dos permisos nuevos, normales, de nivel cliente:** `productos.ver` y `productos.editar` (que
  requiere `productos.ver` y `fotos.ver`). La migración que los da de alta los suma a todo perfil con
  `sitio.editar`, igual que hizo el proyecto 3 con `sitio.publicar`: nadie termina pudiendo menos.
  La dueña los tiene por ser de nivel cliente. [Propuesta]
- Borrar un cliente borra sus productos con el mismo criterio que hoy sigue con sus fotos (se
  confirma en el código).
- La guardia de archivos en uso mira también los productos: una foto de un producto no se borra.

### Acción de consulta

El producto no guarda una acción. La **sección** que lo muestra tiene una `accion` (al principio,
WhatsApp) y un `mensajeDeConsulta` con dos marcadores, `{producto}` y `{presentacion}`:
`Hola, quiero consultar por {producto} ({presentacion}).` Cuando exista la tienda, la acción de la
sección pasa a ser `modulo` y los productos no cambian. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio] Razón: es la abstracción del modelo (sección 4) y deja el texto del mensaje en manos
del cliente.

## 4. Precio promocional

`campoPrecio` del proyecto 4 suma dos campos: `promocional` (entero, opcional, menor que `monto`) y
`promocionHasta` (fecha de solo día, opcional). [Decidido, modelo sección 3: "un precio promocional
en los elementos que tienen precio"]

- **Vigencia:** la promoción vale hasta el final de `promocionHasta` en hora de Argentina, con la
  misma función de vencimiento que la bandera (proyecto 3). Sin fecha, vale hasta que el cliente la
  quite. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: la mayoría de las
  promociones de una perfumería tienen fecha, pero algunas son "hasta agotar".
- **El endpoint decide la vigencia:** el contrato trae `promocional` solo si está vigente, y
  `promocionHasta` para mostrar la fecha. El sitio no calcula fechas.
- **Reglas de cada guardado:** `El precio de promoción tiene que ser menor que el precio.` y `Una
  promoción necesita un precio.`
- **Cómo se ve:** el precio anterior tachado en `--texto-tenue`, el de promoción en `--acento-texto`,
  y debajo "Hasta el 31 de enero" con el texto de `ajustes.textosDePrecios.promocionHasta` ("Hasta el
  {fecha}"). Nunca encima de la foto. **Sin porcentaje de descuento** en una etiqueta. [Decidido por
  Axs el 2026-12-17, a confirmar por Fabricio] Razón: el "-20 %" en un círculo es la pill sobre la
  foto que prohíben las reglas anti-IA; el tachado ya dice lo mismo.
- Vale igual para las propuestas de marca personal, que usan el mismo campo.

## 5. El molde `perfumes`

| Campo | Valor |
|---|---|
| `clave` | `perfumes` |
| `plan` | `generico` |
| `tipos` | `portada`, `destacados`, `catalogo`, `promociones`, `local`, `sobreMi`, `galeria`, `testimonios`, `comoTrabajo`, `marcas`, `proposito`, `faq`, `enlaces`, `contacto` |
| `paletas` | `azahar`, `iris`, `oud` |
| `estilos` | `suave`, `sin-animacion` |
| `obligatorias`, `alPrincipio` | `portada` |
| `minimoDeVisibles` | 3 |

- **Catorce tipos:** los cuatro nuevos y diez del catálogo que sirven a una perfumería. `marcas` se
  usa como "Casas que trabajamos" y `comoTrabajo` como "Cómo comprar", con su texto. Quedan afuera
  `cifras`, `propuestas` y `contenidos`, que son de creadores. [Decidido por Axs el 2026-12-17, a
  confirmar por Fabricio] Razón: lo que una perfumería necesita mostrar, sin secciones que no le
  hablan a su cliente.
- **Seis lugares al empezar** (`lugaresPorMolde.perfumes`). [Decidido por Axs el 2026-12-17, a
  confirmar por Fabricio] Razón: el tope del rango del modelo; una perfumería necesita portada,
  destacados, catálogo, promociones, local y contacto antes que cualquier otra cosa.
- **Nace con esas seis visibles,** en ese orden; las demás, ocultas.
- **La etiqueta del panel de `sobreMi` pasa a "Presentación"** para todos los moldes. [Decidido por
  Axs el 2026-12-17, a confirmar por Fabricio] Razón: una etiqueta de bloque es una por tipo en
  Payload, y "Sobre mí" no le sirve a un negocio; "Presentación" sirve a los dos.

### Paletas

| Clave | Etiqueta | Dirección | Valores de partida |
|---|---|---|---|
| `azahar` | Azahar | verde hoja de naranjo sobre blanco verdoso | fondo `#F5F7F2`, acento `#3E5B2E`, acento suave `#E1EAD8`, texto `#1E241B` |
| `iris` | Iris | violeta tinta sobre gris lila claro | fondo `#F5F4F8`, acento `#5B4A8B`, acento suave `#E4DFF0`, texto `#211D2B` |
| `oud` | Oud | rosa empolvado sobre negro azulado, la oscura | fondo `#121316`, superficie `#1B1C21`, acento `#D9B8C4`, texto `#EDEBEF` |

[Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: tres climas distintos para el alta
(fresco, empolvado, nocturno); ninguna cae en el dorado sobre crema, que es el cliché de las
perfumerías hechas con IA. Los valores los cierra la tarea de diseño con capturas y el test AA.

### Tipografía

**Bodoni Moda** para títulos y **Jost** para el texto. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio] Razón: el contraste alto de un didone es el lenguaje de la perfumería, con una
geométrica limpia para precios y notas; ninguna está en la lista prohibida y no se parecen a las de
marca personal.

## 6. Las secciones nuevas

Valen las reglas comunes del diseño del proyecto 4 (sección 8): tokens, Phosphor, `Reveal`, leyendas
debajo de la foto, una columna a 390 px, mínimos que se comprueban al publicar. Los productos llegan
armados por el endpoint (sección 9).

**Ninguna sección de productos usa tarjetas con borde o sombra:** foto sobre `--superficie` y texto
debajo, agrupados por espacio. Una grilla de productos es la forma esperada de un catálogo; sin el
marco de tarjeta no cae en "tres tarjetas iguales en fila". [Propuesta]

### 6.1 `catalogo`

**Para qué:** que el visitante encuentre su perfume entre todos los productos activos y lo consulte.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `bajada` | texto, opcional | 140 | |
| `mostrarFiltros` | casilla | | por defecto, encendida |
| `accion` | acción | | WhatsApp al nacer |
| `mensajeDeConsulta` | texto | 160 | con `{producto}` y `{presentacion}` |
| `textos` | grupo | 24 c/u | `todos`, `verMas`, `sinResultados`, `consultar`, `salida`, `corazon`, `fondo` |

Muestra todos los productos activos del cliente, en el orden del panel.

**Variantes:**

- `grilla` (familia `productos`): foto 1:1, debajo la casa en `--texto-secundario`, el nombre en la
  tipografía de títulos, la familia, y el precio de la primera presentación ("Desde" si hay varias).
  Cuatro columnas en escritorio, dos en el celular. Tocar un producto abre su ficha en un `<dialog>`
  nativo: foto grande, notas de salida, corazón y fondo, cada presentación con su precio y su botón
  de consulta. Se cierra con Escape y devuelve el foco.
- `lista` (familia `listaDePrecios`): lista de precios editorial, agrupada por casa: miniatura de
  48 px, nombre, notas en una línea y cada presentación con su precio alineado a la derecha. Es la
  forma que ya usan las perfumerías de decants en sus historias.

**Filtros:** botones de género y de familia, solo si hay 9 productos o más y al menos dos valores
distintos. Filtran en el navegador, sin recargar. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio] Razón: con pocos productos los filtros estorban.

**Muchos productos:** el servidor dibuja los primeros 12; "Ver más" suma de a 12 con lo que ya llegó.
Las fotos cargan perezosas.

**Silueta:** `cuadrada` con el ícono `Drop` (motivo nuevo `producto`), solo en la vista previa.

**Con poco contenido:** con 4 productos o menos, una fila centrada con fotos más grandes y sin
filtros. Visible sin ningún producto activo no se publica: `El catálogo necesita al menos un
producto activo.`

### 6.2 `destacados`

**Para qué:** empujar los que el cliente elige (los más vendidos, una novedad). Es "elegir
destacados" del modelo (sección 3).

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `bajada` | texto, opcional | 140 | |
| `productos` | relación, de 1 a 4 | | productos del mismo cliente, activos |
| `accion`, `mensajeDeConsulta`, `textos` | | | como en el catálogo |

**Variantes:**

- `protagonista` (familia `imagenYTexto`): el primero grande (foto 4:5 a la izquierda; casa, nombre,
  descripción, notas y precios a la derecha, con su botón); los demás, hasta tres, en una fila
  compacta debajo. Asimétrico a propósito.
- `tira` (familia `tira`): fila horizontal de fotos 4:5 con nombre y precio debajo, como la galería
  en tira.

**Con poco contenido:** uno solo es el protagonista sin fila. Un producto desactivado después de
elegirlo deja de mostrarse; si no queda ninguno, la sección no se dibuja y la vista previa lo avisa.

### 6.3 `promociones`

**Para qué:** lo que está en promoción ahora. Es "una sección de promociones en los rubros que la
tengan" (modelo, sección 3).

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `bajada` | texto, opcional | 140 | |
| `accion`, `mensajeDeConsulta`, `textos` | | | como en el catálogo |

Se llena sola con los productos activos que tienen alguna presentación en promoción vigente, hasta 8,
en el orden del panel. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: el cliente
carga la promoción una vez, en el producto, y aparece en todos lados; elegir a mano cuáles mostrar
sería cargarla dos veces.

**Variantes:**

- `precios` (familia `listaDePrecios`): filas con miniatura, nombre y casa, presentación, precio
  tachado, precio de promoción y su fecha.
- `vitrina` (familia `galeria`): la primera promoción con foto grande y las demás más chicas en una
  grilla asimétrica; precios siempre debajo.

**Sin promociones vigentes,** la sección no se dibuja y no impide publicar; la vista previa avisa
`«Promociones» no muestra nada: ningún producto tiene una promoción vigente.` [Decidido por Axs el
2026-12-17, a confirmar por Fabricio] Razón: las promociones van y vienen; frenar una publicación por
eso, o mostrar una sección vacía, es peor.

### 6.4 `local`

**Para qué:** dónde queda y cuándo abre. Es de catálogo (sin prefijo) porque restaurantes y barberías
la van a necesitar.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `direccion` | texto | 120 | |
| `referencia` | texto, opcional | 80 | "frente a la plaza San Martín" |
| `horarios` | lista de 1 a 7 | | `dias` (40) y `horas` (40) |
| `boton` | botón | 28 | acción `enlace` al mapa |
| `imagen` | foto | | obligatoria solo en `fotoYDatos` |

**Variantes:**

- `fotoYDatos` (familia `imagenYTexto`): foto del local 3:2 y al lado la dirección, los horarios en
  una tabla con líneas finas y el botón.
- `datos` (familia `datos`): sin foto; la dirección grande en la tipografía de títulos y los horarios
  debajo.

**Sin mapa incrustado.** [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: un mapa de
terceros pesa, trae seguimiento y en el celular atrapa el scroll; el botón abre el mapa del teléfono.

**Silueta:** `paisaje` con `Storefront` (motivo nuevo `lugar`).

## 7. Plantilla y productos de ejemplo

- `PLANTILLA_PERFUMES` sigue el mecanismo del proyecto 4: textos `aReemplazar` y `aceptable`, con
  `{nombre}` y `{marca}`.
- **Al crear un sitio de perfumes, se crean seis productos de ejemplo** del cliente, activos, sin
  foto y con `deEjemplo` encendido, dos de ellos con promoción, para que la vista previa muestre un
  catálogo vivo con siluetas. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: una
  perfumería que ve su sitio con un catálogo vacío no entiende lo que compra.
- **Un producto deja de ser de ejemplo** cuando tiene foto y un nombre distinto del de ejemplo.
- **Regla de publicación:** un sitio no se publica con un producto de ejemplo activo. Mensaje: `Hay
  productos de ejemplo activos: «<nombre>». Cambialos por los tuyos o borralos.`
- **El endpoint público nunca entrega** un producto de ejemplo ni uno sin foto, aunque la regla
  fallara. La vista previa sí, con siluetas.

## 8. Las secciones de lujo

Solo en moldes `aMedida`. "La clienta no las edita, las hace solo Axs", pero "el nombre, el precio, la
descripción y el botón de cada producto llegan del CMS y los edita la clienta". [Decidido, modelo
2.4]

### Qué edita cada uno

- **Axs** (permiso `clientas.editar`): suma o quita la sección, y arma sus diapositivas (qué producto
  va con qué material). Regla de cada guardado: `Solo Axs suma o quita una sección de lujo.`
- **El cliente:** la muestra u oculta, la mueve de lugar, edita el título y los textos de la sección,
  y edita el producto (nombre, precio, descripción) en la colección de productos.
- Una diapositiva nombra un **producto** del cliente y una **clave de material** (texto). La clave
  tiene que estar en la lista del molde del sitio (`MATERIAL_DE_LUJO` del molde, en
  `cms-client`): regla de cada guardado `Ese material no existe para este sitio.` Es texto y no un
  enumerado para que sumar un producto (el extra pago) no pida una migración. [Propuesta]

### 8.1 `pasarelaDeProductos`, variante `escenario` (familia `escenario`)

Video por tramos para un grupo chico, por ejemplo los cinco más vendidos (modelo, 2.4).

| Campo | Quién | Notas |
|---|---|---|
| `titulo` | cliente | 60, opcional |
| `diapositivas` | Axs | de 2 a 6: `producto` y `material` |
| `accion`, `mensajeDeConsulta`, `textos` | cliente | como en el catálogo |

**Cómo se ve:** ocupa toda la pantalla (`100svh`). En escritorio, el escenario (el video) a la
izquierda en un 60 % del ancho, y a la derecha, sobre el fondo de la paleta, la casa, el nombre, la
descripción, el precio de la primera presentación, el botón de consulta y los controles (anterior y
siguiente, solo íconos `ArrowLeft` y `ArrowRight` con su `aria-label`). En el celular, el escenario
arriba (70 % del alto) y la información debajo. **El texto nunca va encima del video.**

**El escenario es material, no tema:** el fondo de estudio viene horneado en el video, como en una
foto de borde a borde. No es una sección "oscura" en una página clara (reglas anti-IA, sección 3):
es una imagen grande. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: el vidrio de
un frasco no se recorta limpio con transparencia, y un video con transparencia necesita dos formatos
(WebM para Chrome y HEVC para Safari); el fondo horneado es la forma confiable.

**Comportamiento:**

1. Al entrar en pantalla, el póster del primer producto; cuando el video puede reproducirse, su
   entrada y después el giro en bucle.
2. "Siguiente": se bloquean los controles, corre la salida del actual, después la entrada del
   siguiente, y el giro en bucle. La información cambia con un fundido de opacidad en el cambio de
   tramo. Las flechas del teclado hacen lo mismo cuando la sección tiene el foco.
3. Mientras corre un giro, se precargan el póster y la entrada del siguiente.
4. Videos `muted`, `playsInline`, sin controles nativos, `preload="metadata"` salvo el siguiente.
5. Fuera de pantalla, se pausa (`IntersectionObserver`).

**Versión estática** (siempre, modelo 2.4): con `useSeMueve()` falso, con `navigator.connection`
que dice `saveData` o una conexión `2g` o `3g`, o si el primer video no puede reproducirse en 4
segundos. Muestra el póster de cada producto con la misma información y los mismos controles, con un
fundido de opacidad (o sin nada, con menos movimiento). Sin póster, la foto del producto del CMS.

### 8.2 `productoEstrella`, variante `secuencia` (familia `escenario`)

Secuencia de imágenes que avanza con el scroll, "como en los sitios de Apple" (modelo, 2.4).

| Campo | Quién | Notas |
|---|---|---|
| `producto`, `material` | Axs | uno |
| `titulo` | cliente | 60 |
| `momentos` | cliente | de 2 a 4: `titulo` (40) y `texto` (160) |
| `boton` | cliente | consulta, con su acción |

**Cómo se ve:** la sección mide unas cuatro pantallas de alto. Un lienzo (`<canvas>`) queda fijo
(`position: sticky`) mientras se baja, y dibuja el cuadro que corresponde al avance del scroll dentro
de la sección. Los momentos (por ejemplo "Salida de bergamota", "Corazón de flor de lapacho") pasan
al costado en escritorio y debajo en el celular, cada uno con su entrada por `whileInView`. Al final,
nombre, precio y el botón. Sin aviso de "bajá" (reglas anti-IA, sección 7).

**Comportamiento:**

- El avance se lee con `useScroll` de Framer Motion sobre la sección y se dibuja en el siguiente
  cuadro de animación (`requestAnimationFrame`). Nunca `addEventListener("scroll")`. Lenis sigue
  como en el resto del sitio.
- Carga progresiva: el póster primero, después uno de cada ocho cuadros, después los demás. Si el
  cuadro pedido no llegó, se dibuja el más cercano que haya.
- El lienzo dibuja el cuadro cubriendo su caja (como `object-fit: cover`) y respeta la densidad de
  pantalla hasta 2x.
- Cuadros de celular en pantallas de menos de 768 px.

**Versión estática:** con las mismas condiciones que la pasarela. El póster y los momentos como una
lista normal, la sección del alto de su contenido.

## 9. El contrato y el endpoint

- `ProductoSchema`: `id`, `nombre`, `casa`, `descripcion` (o nulo), `genero` y `familia` como
  `{ clave, etiqueta }`, `notas` (cada una o nula), `presentaciones` (de 1 a 6, con `etiqueta` y
  `precio`), `imagen` (`MedioOSiluetaSchema`).
- `PrecioSchema` (del proyecto 4) suma `promocional` (nulo si no está vigente) y `promocionHasta`
  (fecha o nula).
- Las secciones `catalogo`, `destacados` y `promociones` traen sus `productos` ya armados; las de lujo
  traen cada diapositiva con su `producto` y su `material`.
- **Quién arma los productos:** `armarContenidoDeSitio` los busca con la API local, con
  `overrideAccess`, **siempre filtrando por el cliente del sitio** (campo `clienta`) (nunca por un id que venga en el
  bloque solo), activos, y en lo publicado sin los de ejemplo ni los sin foto. [Propuesta]
- `ajustes.textosDePrecios` suma `promocionHasta` ("Hasta el {fecha}").
- La fecha se formatea en el sitio con `Intl.DateTimeFormat("es-AR", { timeZone:
  "America/Argentina/Buenos_Aires" })`.

## 10. Reglas nuevas

| Regla | Cuándo | Mensaje |
|---|---|---|
| Promoción menor que el precio | cada guardado (productos y bloques con precio) | `El precio de promoción tiene que ser menor que el precio.` |
| Promoción sin precio | cada guardado | `Una promoción necesita un precio.` |
| Producto activo con foto | cada guardado de `productos` | `Un producto visible necesita foto. Subila o desmarcá «Activo».` |
| Máximo de productos | al crear un producto | `Llegaste al máximo de <n> productos. Desactivá o borrá alguno, o escribinos.` |
| Productos del cliente del sitio | cada guardado de `sitios` | `Ese producto no es del cliente de este sitio.` |
| Catálogo con productos | al publicar | `El catálogo necesita al menos un producto activo.` |
| Productos de ejemplo | al publicar | `Hay productos de ejemplo activos: «<nombre>». Cambialos por los tuyos o borralos.` |
| Lujo solo de Axs | cada guardado de `sitios` | `Solo Axs suma o quita una sección de lujo.` (403) |
| Material del sitio | cada guardado de `sitios` | `Ese material no existe para este sitio.` |
| Lujo en molde genérico | al cargar (`armarMolde`) | `Un molde genérico no puede usar la sección de lujo «<tipo>».` |
| Diapositivas | al publicar | `Esta lista necesita al menos 2 elementos.` (la regla de mínimos del proyecto 4) |

## 11. El sitio de demostración: Casa Benítez

Una perfumería inventada del centro de Formosa, hecha como sitio a medida, para mostrar lo que un
negocio que vende obtiene con el plan a medida y las secciones de lujo. [Decidido por Axs el
2026-12-17, a confirmar por Fabricio] Razón: el modelo pide un "sitio de demostración de una tienda";
un apellido común de la ciudad lo hace creíble.

- **Aplicación:** `sites/perfumerias/casa-benitez/` (`@axs/casa-benitez`), una aplicación a medida
  como la de Sabrina, con su molde `casaBenitez` (`plan: "aMedida"`).
- **Molde:** `portada`, `pasarelaDeProductos`, `catalogo`, `productoEstrella`, `promociones`,
  `local`, `sobreMi`, `testimonios`, `marcas`, `faq`, `contacto`; dos paletas propias; estilos
  `suave` y `sin-animacion`. Sin secciones exclusivas: lo propio son las paletas, la tipografía y el
  lujo. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: el trabajo de diseño va a
  lo que se quiere vender (el lujo); una exclusiva más no cambia la decisión de un comprador.
- **Paletas:** `casaBenitezPiedra` (gris piedra frío, acento verde botella) y `casaBenitezNoche`
  (oscura). Elegidas para convivir con el fondo de estudio del material (sección 12).
- **Tipografía:** Libre Caslon Display y Hanken Grotesk, distinta de los dos moldes genéricos.
- **Es una demo y lo dice:** la nota del pie dice "Sitio de demostración de Axs. Casa Benítez es una
  perfumería inventada." (texto del CMS); el WhatsApp va al de Axs; la dirección es "Centro de
  Formosa", sin número, y el botón del mapa abre la plaza San Martín. [Decidido por Axs el
  2026-12-17, a confirmar por Fabricio] Razón: el modelo no quiere confundir a nadie, y una dirección
  con número podría ser la de un negocio real.
- **Casas y productos inventados,** no marcas reales. [Decidido por Axs el 2026-12-17, a confirmar
  por Fabricio] Razón: la demo es publicidad de Axs; usar marcas y frascos ajenos en publicidad
  propia es un riesgo que no hace falta correr para mostrar la técnica. Antes de publicar se busca
  cada nombre en la web y se cambia el que exista.

### El catálogo de la demo (18 productos)

Cuatro casas: **Dar Al Rimal** (árabe), **Velarde** (argentina de autor), **Atelier Pirané** (nicho,
con nombre de un pueblo de Formosa) y **Nordeste** (nacional, accesible). Precios de diciembre de
2026, en pesos.

| Producto | Casa | Género | Familia | Presentaciones y precios |
|---|---|---|---|---|
| Rimal Ámbar | Dar Al Rimal | unisex | oriental | 100 ml $ 82.400; decant 10 ml $ 10.900 |
| Layali Noir | Dar Al Rimal | masculino | amaderada | 100 ml $ 89.900, promo $ 76.400 hasta el 31/1/2027; decant 10 ml $ 11.700 |
| Ward Saffron | Dar Al Rimal | femenino | oriental | 100 ml $ 79.300 |
| Oud Qamar | Dar Al Rimal | unisex | amaderada | 100 ml $ 96.400; decant 5 ml $ 6.200 |
| Sahra Blanc | Dar Al Rimal | femenino | floral | 100 ml $ 74.900 |
| Bakhoor Rouge | Dar Al Rimal | unisex | gourmand | 100 ml $ 91.800; decant 10 ml $ 12.300 |
| Velarde 17 | Velarde | unisex | citrica | 50 ml $ 58.700; 100 ml $ 87.300 |
| Siesta | Velarde | femenino | floral | 50 ml $ 61.200; 100 ml $ 92.600 |
| Tabaco y Miel | Velarde | masculino | gourmand | 100 ml $ 94.100 |
| Brisa de Junio | Velarde | masculino | acuatica | 100 ml $ 83.500, promo $ 71.900 sin fecha |
| Flor de Mburucuyá | Velarde | femenino | frutal | 50 ml $ 57.400 |
| Lapacho | Atelier Pirané | femenino | floral | 50 ml $ 112.500 |
| Palo Santo | Atelier Pirané | unisex | amaderada | 50 ml $ 118.900 |
| Estero | Atelier Pirané | unisex | aromatica | 50 ml $ 109.700 |
| Algarrobo | Atelier Pirané | unisex | chipre | 50 ml $ 115.200 |
| Nordeste Fresh | Nordeste | masculino | citrica | 100 ml $ 24.600 |
| Nordeste Rosé | Nordeste | femenino | frutal | 100 ml $ 26.300, promo $ 21.900 hasta el 15/2/2027 |
| Nordeste Sport | Nordeste | masculino | aromatica | 100 ml $ 23.900 |

Cada uno lleva notas plausibles de salida, corazón y fondo, y una descripción de una o dos frases,
con las reglas de copy (sección 6 de las reglas anti-IA). Las fechas de promoción se mueven al
cargar la demo para que siempre estén vigentes (la carga las calcula desde el día en que corre).

**Lo que muestra el lujo:** la pasarela con Rimal Ámbar, Layali Noir, Siesta, Lapacho y Palo Santo;
el producto estrella con Lapacho (la historia local: la flor del lapacho en el frasco de una casa de
Pirané).

## 12. El material de lujo: qué hace falta y cómo se produce

Este proyecto **no fabrica** el material: lo especifica, arma el lugar donde va y el código que lo
usa, y define la prueba. Lo produce Axs con IA a partir de fotos (modelo 2.4: "El material se genera
con IA a partir de fotos del producto, como primera opción", herramienta candidata Higgsfield, con su
conector oficial, pago por uso).

### Los frascos

Cinco frascos físicos para la demo: frascos de vidrio vacíos de los que se venden por mayor para
decants y perfumería artesanal, con líquido de color, tapa y una etiqueta impresa con la marca
inventada de cada casa. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: con marcas
inventadas no hay frascos reales que fotografiar; un frasco propio con etiqueta propia es además la
mejor prueba de que la etiqueta no se deforma, porque se conoce exacta. Las fotos de los otros 13
productos del catálogo se generan con IA como imágenes fijas en el mismo estudio.

### Fotos de partida, por frasco

Seis fotos sobre fondo continuo, con la misma luz suave: frente, tres cuartos, perfil, dorso, tapa y
detalle de la etiqueta a tamaño completo. Mínimo 4000 px del lado largo.

### Lo que se entrega

| Pieza | Por producto | Formato | Tamaños | Presupuesto |
|---|---|---|---|---|
| Entrada | 1,2 a 1,6 s | MP4 H.264, `yuv420p`, `+faststart`, sin audio | 1080 y 720 (cuadrado) | ≤ 2,5 Mb/s en 1080, ≤ 1,2 Mb/s en 720 |
| Giro | 4 a 6 s, en bucle sin salto | igual | igual | igual |
| Salida | 0,8 a 1,2 s | igual | igual | igual |
| Póster | primer cuadro del giro | WebP | 1440 y 720 | ≤ 180 KB y ≤ 70 KB |
| Secuencia (solo el producto estrella) | 120 cuadros (escritorio) y 90 (celular, tres de cada cuatro) | WebP, calidad 70 a 75 | 1080 y 720 | ≤ 60 KB y ≤ 25 KB por cuadro |

- **Encuadre único para todo el material:** cuadrado de 1440 px, el producto dentro del área segura
  central (la mitad del lado), para que el mismo archivo sirva en escritorio (se recorta arriba y
  abajo) y en el celular (se recorta a los lados).
- **Estudio común a los cinco productos:** el mismo fondo (gris carbón verdoso con una luz cenital
  suave), la misma dirección de luz y el mismo movimiento, porque en la pasarela van uno detrás del
  otro (modelo 2.4).
- **Peso por página:** la pasarela no baja más de dos productos antes de que el visitante toque
  "siguiente"; el producto estrella en el celular pesa a lo sumo 2,5 MB.

### Cómo se produce

1. Fotos de partida de cada frasco.
2. Generación con Higgsfield: un giro lento del frasco a partir de sus fotos, y para la entrada y la
   salida, un acercamiento y un alejamiento. Se registran los intentos y los créditos usados.
3. Edición con `ffmpeg` (herramienta de la computadora de Axs, no del repo): cortar los tramos,
   igualar el color con una sola curva para todos, escalar a 1440, cerrar el bucle del giro y
   codificar los tamaños. Cuadros de la secuencia con `ffmpeg` o `cwebp`.
4. Un script del sitio de demostración (`pruebas/lujo/armarManifiesto.mjs`) lee la carpeta del
   material, comprueba nombres, cantidad de cuadros, tamaños y presupuestos, y escribe el manifiesto
   (`lib/lujo/manifiesto.ts`) y las sumas de control (`lib/lujo/material.sha256`).

### Dónde vive

Fuera de git. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: son unos 30 MB por
demo, y cada vez que se rehace un clip quedarían para siempre en la historia del repo. El repo guarda
el manifiesto y las sumas; los archivos viven en una carpeta compartida de Axs y se copian a
`sites/perfumerias/casa-benitez/public/lujo/` (ignorada por git) con un comando del sitio
(`pnpm --filter @axs/casa-benitez lujo:traer <carpeta>`) que verifica las sumas. El proyecto 8 decide
el almacenamiento de producción. Sin el material, el sitio funciona con su versión estática y las
fotos del CMS.

### La prueba antes de prometerlo a un cliente

El modelo pide tres cosas (2.4). Se miden así, con un frasco **real** de un producto comercial, en
privado (no va a la demo):

1. **La etiqueta no se deforma:** se compara el cuadro de frente del giro con la foto de la etiqueta
   a tamaño completo; ningún texto de la etiqueta cambia de letras ni de forma.
2. **El dorso:** se genera una vez con solo la foto de frente y otra con las seis fotos. Si con las
   seis el dorso sigue inventado, se pasa a un giro parcial (de -60 a 60 grados) y se anota.
3. **Clips parejos:** con los cinco clips de la demo, el color del fondo en las cuatro esquinas no
   difiere entre clips más de lo que el ojo nota lado a lado (se mira en una captura con los cinco
   primeros cuadros juntos), y los giros duran lo mismo con una diferencia menor a medio segundo.

Resultado: una tabla en `decisiones.md` con lo que pasó, los intentos, los créditos y el costo por
producto. **Las secciones de lujo se ofrecen en el lanzamiento solo si la prueba pasa.** [Decidido
por Axs el 2026-12-17, a confirmar por Fabricio] Razón: el modelo pide la prueba antes de prometerlo,
y deja abierto si entran en el lanzamiento; el código se construye igual porque la demo la necesita.

## 13. Parámetros

- `lugaresPorMolde.perfumes`: nace en 6, de 3 a 14.
- `maximoDeProductos`: nace en 300, de 1 a 2000.

## 14. Permisos

`productos.ver` y `productos.editar`, normales, de nivel cliente (sección 3). Ningún otro.

## 15. Dependencias

**Del proyecto 3**, sin cambios: lo listado en la sección 17 del diseño del proyecto 4, más la función
de vencimiento de la bandera y `armarContenidoDeSitio`.

**Del proyecto 3, extendido acá:**

1. La guardia de archivos en uso (`impedirBorrarArchivoEnUso`) mira también los campos de foto de
   `productos`.
2. `archivosDeLaClientaDelSitio` pasa a cubrir las relaciones a `productos` de los bloques (o se suma
   una regla hermana, `productosDeLaClientaDelSitio`, en el mismo hook).
3. `armarContenidoDeSitio` arma los productos de las secciones que los muestran.
4. `armarMolde` rechaza una sección de lujo en un molde genérico.

**Del proyecto 4:** `Molde.plan`, la aplicación genérica y el muestrario, `ImagenOSilueta` (suma los
motivos `producto` y `lugar`), `campoPrecio`, `Precio`, `PrecioSchema`, `textosDePrecios`, la
plantilla y `textosDeEjemploSinCambiar`, los lugares y `ContextoDePublicacion`.

## 16. Tests

- **Productos:** acceso y aislamiento entre clientes por REST y API local (leer, crear, cambiar,
  borrar, cambiar `clienta`); nadie sin sesión los lee; foto de otro cliente; máximo; producto
  activo sin foto; los permisos nuevos en el arnés por permiso del proyecto 2 y la migración que los
  suma a los perfiles con `sitio.editar`.
- **Precios:** vigencia alrededor de la medianoche de Argentina con el servidor en UTC; reglas de
  promoción.
- **Endpoint:** los productos de un sitio son solo los de su cliente aunque un bloque nombre un id
  ajeno (guardado por la API local saltando el hook); lo publicado sin ejemplos ni sin foto; las
  promociones vigentes.
- **Lujo:** el molde genérico no las acepta; solo Axs las suma o las quita; material de otro sitio;
  la dueña oculta y mueve la sección pero no cambia las diapositivas.
- **Componentes:** cada sección con cada paleta y cada contenido del muestrario; la ficha del producto
  con teclado; la pasarela y el producto estrella eligen la versión estática con menos movimiento,
  `saveData` o sin material; ninguno escucha el evento de scroll; ningún color ni texto escrito.

## 17. Riesgos

1. **Una perfumería ve o edita productos de otra.** Detecta: tests entre clientes y el test del
   endpoint con un id ajeno.
2. **Sale al público un producto de ejemplo o una silueta.** Detecta: la regla de publicación, el
   filtro del endpoint y sus tests.
3. **El material no pasa la prueba.** Detecta: la tarea 14. Mitiga: la versión estática.
4. **La demo pesa demasiado.** Detecta: presupuestos que el script del manifiesto comprueba, y una
   medición de Lighthouse en el celular en la verificación final.
5. **La pasarela se traba en Safari de iPhone** al encadenar videos. Detecta: prueba a mano en un
   iPhone real en la tarea 11 (se anota el modelo y la versión). Mitiga: precarga del siguiente y
   versión estática si no arranca en 4 segundos.

## 18. Enfoques considerados

- **Productos como colección que se publica al guardar** (elegido) frente a **productos dentro del
  sitio, con borrador**: con la segunda, cada precio pasaría por publicar y cada versión copiaría el
  catálogo; con la primera, un producto no tiene vista previa antes de verse, y se compensa con
  `activo`.
- **Fondo horneado** (elegido) frente a **video con transparencia**: la transparencia deja ver la
  paleta detrás del frasco, pero el vidrio no se recorta limpio y hacen falta dos formatos.
- **Material fuera de git** (elegido) frente a **en git** (simple, pero el repo crece con cada clip)
  y **en el CMS** (el CMS solo acepta archivos de hasta 10 MB y una secuencia son cientos de
  archivos: ampliar sus formatos es justo lo que el modelo pide hacer con cuidado).
- **Promociones automáticas** (elegido) frente a **elegidas a mano**: lo segundo carga la promoción dos
  veces.

## 19. Fuera de alcance

Tienda, carrito, stock y cobro a los visitantes; aumento masivo de precios (pedido probable por la
inflación, queda anotado para después); importar desde planilla; publicar la demo y fotos reales de
un cliente; el almacenamiento de producción del material (proyecto 8); el precio del extra de lujo.

## 20. Qué queda para quien lo construya

- Los valores finales de las paletas (las tres del molde y las dos de la demo) y, con capturas, la
  tipografía, con la aprobación de Fabricio.
- El diseño fino de la ficha del producto, de la lista de precios y del escenario de la pasarela.
- Las notas y descripciones de los 18 productos y la búsqueda de que ningún nombre exista.
- Si Payload 3.93 trae colecciones ordenables, y si el acceso de campo funciona dentro de una lista
  de un bloque (se confirma en las fuentes).
