# Diseño: molde de comercios

## 1. Intención

Comercios es el rubro del plan genérico para cualquier negocio que muestra productos o servicios con
precio y cierra la venta por WhatsApp: una tienda de ropa, una zapatería, una barbería, una
regalería. Es una vidriera: el visitante ve qué hay, cuánto sale y qué opciones tiene, y consulta.
El carrito, el pago y el stock llegan después con el módulo de tienda, que se monta sobre las mismas
secciones por su acción (`docs/modelo-de-negocio.md`, sección 4, "La acción de una sección"). Por eso
este molde no inventa secciones: reusa las de catálogo que ya existen.

Perfumerías sigue igual. En el sitio de Axs deja de ser uno de los dos rubros principales y se
presenta como un caso de comercios, con su molde pensado para perfumes.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**

- Un molde genérico `comercios`, elegible en el alta y en el panel de Axs, con plantilla y productos
  de ejemplo.
- Un producto que en un sitio de comercios se carga con lo que tiene cualquier comercio: nombre,
  marca (opcional), categoría (opcional), descripción, foto y de una a seis opciones con precio.
- Un sitio de comercios que no muestra ni una palabra de perfume.
- El sitio de Axs con dos rubros en el inicio: marca personal y comercios.

**No objetivos**

- Carrito, pedidos, pago, stock, variantes, descuentos y turnos (proyectos 10 a 13).
- Secciones nuevas, paletas nuevas y secciones de lujo.
- Cambiar algo de perfumerías, de decants o de marca personal.

**Antiobjetivos** (lo que haría fallar el proyecto aunque funcione)

- Que cualquier pantalla del panel de un sitio de comercios (el producto, los bloques de secciones,
  las opciones de filtros, las ayudas) muestre notas olfativas, familia, género, "para cuándo", la
  foto del decant, la de prueba u otra palabra de perfume.
- Que un sitio de comercios diga "perfume", "fragancia", "olfativa" o "decant" en cualquier texto, o
  use la dirección `#perfume/` en una ficha.
- Que un sitio de perfumerías o decants cambie en algo: datos, panel, dibujo o reglas.
- Que el producto deje de cumplir las reglas que hoy tiene en los moldes que ya existen.

## 3. Restricciones

- Las de `CLAUDE.md`: el contenido llega del CMS, los parámetros se editan en el panel, perfiles por
  permisos, reglas anti-IA, pnpm, sin dependencias nuevas, test primero.
- Agregar un valor a un enum de Postgres va en su propia migración, separada de la que lo usa (el
  modelo es el par `20261219_195242_perfumes_valores` y `20261219_195243_perfumes_lugares`), con su
  comprobación en `apps/cms/src/lib/tandaDeMigraciones.ts`.
- Los `Record<ClaveMoldeGenerico, …>` del código son la lista de lugares a completar: el compilador
  marca cada uno.

## 4. Enfoques

| Enfoque | Qué trae | Qué cuesta | Decisión |
|---|---|---|---|
| A. Molde nuevo sobre el producto que existe, con lo de perfume apagado por molde | Reusa la colección, las secciones y los filtros; el módulo de tienda trabaja sobre una sola colección | Banderas por molde en el producto y en el panel | **Elegido** |
| B. Una colección de productos genérica, aparte | Un modelo limpio | Duplica las secciones de catálogo o las hace hablar con dos colecciones; la tienda tendría que manejar las dos | Descartado |
| C. Renombrar perfumerías | Casi nada de código | El producto sigue siendo de perfume; un comercio vería campos de perfume | Descartado por Fabricio el 2026-12-30 |

Dentro de A, cómo se cargan las opciones: **A1, las presentaciones de hoy como "Opciones con precio",
sin stock** (elegido), o **A2, variantes de verdad con stock**, que es la capa 4 de la tienda
(proyecto 13). Fabricio eligió A1 al aprobar el orden de los proyectos el 2026-12-31.

## 5. El diseño

### 5.1 El molde

- Clave `comercios` en `CLAVES_DE_MOLDE` y `CLAVES_DE_MOLDE_GENERICO`
  (`packages/cms-client/src/catalogo/claves.ts`). Etiqueta del molde y del alta: "Comercio"; nombre
  del rubro en el sitio de Axs: "Comercios".
- Las mismas secciones y variantes que `MOLDE_PERFUMES`, con las mismas obligatorias, el mismo orden
  inicial y el mismo mínimo de visibles.
- Paletas: las cuatro de marca personal (Lapacho, Bañado, Laguna y Noche), que llevan nombres de
  Formosa y no de perfume. Noche es la oscura. Reusarlas evita una migración de paletas.
  [a confirmar por Fabricio]
- Estilos de animación: los mismos que perfumerías.
- `generoYFamiliaOpcionales: true`, como decants.

### 5.2 El producto en un sitio de comercios

El molde declara que su producto **no tiene datos de perfume**. La forma de la bandera queda al
plan; el comportamiento es este:

- **Panel:** en un producto de un sitio de comercios no aparecen notas simples, notas, "para cuándo",
  la foto del decant, la de prueba, el número de botella, género ni familia. El campo "Casa" se llama
  "Marca" y no es obligatorio. "Presentaciones" se llama "Opciones".
- **Guardado:** en comercios esos campos no se cargan. Un pedido que trae un valor no vacío distinto
  del guardado se rechaza con un mensaje que lo dice; no se descarta en silencio. Los valores vacíos
  que manda el panel por los campos ocultos no cuentan.
- **Un sitio que pasa de perfumes o decants a comercios** conserva esos datos guardados, sin
  borrarlos: el panel no los muestra, el DTO no los manda y guardar el producto no los exige ni los
  rechaza. Si el sitio vuelve a su molde, reaparecen. Nada borra datos que ya existen.
- **Marca:** en comercios puede quedar vacía. En perfumes y decants sigue siendo obligatoria, con un
  control en el servidor del mismo estilo que el de género y familia (`generoYFamilia.ts`), así ningún
  molde que ya existe pierde la regla. En el DTO, un producto sin marca llega con la marca vacía, sin
  cambiar el tipo que ya leen los sitios. Si la columna de la base exige un valor, la migración se lo
  saca. Toda sección que dibuja la marca (tarjeta, ficha, protagonista, precios, vitrina de
  promociones) la omite cuando está vacía, sin dejar una línea en blanco.
- **Opciones:** de una a seis, cada una con nombre y precio, como las presentaciones. Solo en
  comercios, si hay una sola, el nombre puede quedar vacío: la tarjeta y la ficha muestran solo el
  precio, y el mensaje de consulta omite la parte de la opción. En perfumes y decants el nombre sigue
  siendo obligatorio, con un control en el servidor como el de la marca.
- **Categoría:** campo nuevo, opcional, de texto corto, disponible solo en comercios ("Remeras",
  "Calzado", "Cortes"). [a confirmar por Fabricio]
- **Filtros:** "Categoría" es un grupo nuevo de los que el dueño elige en "Filtros que se ofrecen", con
  el máximo y el orden de siempre (un valor nuevo del enum de grupos de filtros y de su versión). En
  un catálogo de comercios el panel ofrece solo Categoría y Marca, y arranca con las dos; en perfumes
  y decants la lista y el valor de partida no cambian. Las etiquetas de los filtros pasan a llegar por
  molde en el contrato: comercios dice "Marca" donde perfumes dice "Casa".
- **Cambiar de molde:** pasar un sitio de comercios a perfumes con productos sin marca, sin género, sin
  familia o con una opción sin nombre se frena, como hoy se frena por género y familia (`Sitios.ts`,
  `productosSinGeneroSegunElMolde`).
- **La dirección de la ficha:** en comercios es `#producto/<ancla>`, y la palabra de reserva cuando el
  nombre no deja ancla es "producto". El prefijo y la palabra llegan por molde; en perfumes y decants
  siguen siendo `#perfume/` y "perfume", así ningún enlace compartido cambia.

### 5.3 Los textos

- La plantilla de comercios trae textos neutros, sin palabras de perfume.
- Los textos del catálogo que hoy dicen "perfumes" (el contador "Se ven {n} perfumes", los textos de
  partida, las etiquetas y ayudas del panel en `apps/cms/src/secciones/bloques/deProductos.ts` y
  `catalogo.ts`) pasan a depender del molde o a decir "productos". En perfumes y decants el texto que
  se ve no cambia.
- En comercios, los textos de sección que solo usan los datos de perfume ("Para cuándo", la prueba
  del decant) no aparecen en el panel. El mensaje de consulta acepta `{marca}` además de `{casa}`.
- Un test recorre el sitio de comercios de ejemplo dibujado, y otro las etiquetas, ayudas y opciones
  que el panel arma para un sitio de comercios. Fallan si aparece "perfum", "fragan", "olfat",
  "decant" o `#perfume/`.

### 5.4 La plantilla y los productos de ejemplo

- Un negocio de ejemplo: una tienda de ropa de Formosa, con nombre y textos realistas.
  [a confirmar por Fabricio]
- Seis productos de ejemplo, con categorías y opciones de talle, con fotos reales de licencia libre,
  guardadas en el repositorio como las demás fotos de ejemplo. Sin nombres que choquen con los de
  perfumerías: la detección de productos de ejemplo recorre todas las plantillas.
- Orden inicial visible: portada, destacados, catálogo, promociones, local y contacto. El resto,
  oculto. Igual que perfumerías.

### 5.5 El alta

- El alta ofrece tres rubros: Marca personal, Comercio y Perfumería. [a confirmar por Fabricio]
- En comercios el nombre del sitio es el de la marca, no el de la persona (`generacionPara`), y el
  paso de la marca no muestra el botón "Uso mi nombre".
- Las paletas del alta son las del molde. Los lugares por rubro son un parámetro nuevo,
  `lugaresPorMolde.comercios`, con el mismo valor inicial que perfumes.
- El rubro nace cerrado en la base que ya existe (la lista de rubros abiertos no lo tiene) y Axs lo
  abre desde su panel. En una base nueva nace abierto, como los otros.

### 5.6 Los sitios genéricos

- Una pareja tipográfica para comercios, sin las fuentes prohibidas de `docs/anti-ia-principios.md`.
  La elige el plan.
- Datos estructurados de tienda (`Store`), como perfumerías.
- Su muestrario, con las fotos de ejemplo.

### 5.7 El sitio de Axs

- El inicio muestra dos rubros: Marca personal y Comercios.
- Perfumerías sigue teniendo su página (`/rubros/perfumerias`) y su alta. Deja de aparecer como
  tarjeta propia en el inicio y aparece dentro de la página de Comercios como un caso: un bloque que
  dice que hay un molde pensado para perfumerías y lleva a su página.
- Para eso, un rubro de la sección de rubros tiene un campo opcional "Es un caso de", que elige otro
  rubro de la misma sección, desde el panel. Es contenido del CMS, no código. [a confirmar por
  Fabricio] Las reglas:
  - un caso se muestra dentro de la página del rubro elegido, si ese rubro se ofrece en el alta;
  - si el rubro elegido no se ofrece, el caso vuelve a listarse en el inicio como un rubro más, así
    nunca queda sin lugar;
  - si el caso mismo no se ofrece en el alta, no se muestra en ningún lado, como hoy;
  - un rubro no puede ser caso de sí mismo ni de otro caso.
- La página de Comercios: frase, muestras con las paletas del molde, qué trae, ejemplos (el sitio de
  muestra de comercios) y su SEO. La ruta es `/rubros/comercios`.
- Los textos de la plantilla del sitio de Axs que nombran perfumerías como rubro principal ("marcas y
  perfumerías de Formosa", "Hoy hay dos") pasan a nombrar comercios. Los mismos cambios se hacen a
  mano en el sitio de Axs cargado en el CMS: es contenido, no migración, y queda anotado como paso
  antes de publicar, en este orden: abrir comercios en el alta, cargar su rubro y después marcar
  perfumerías como caso de comercios.
- Un sitio de muestra de comercios en el seed (`seed/muestra.ts`), con sus capturas para el sitio de
  Axs.

### 5.8 Migraciones

- Una migración de valores: `comercios` en los enums del molde de sitios (y su versión), del rubro del
  alta, de los rubros abiertos y del rubro de la sección de rubros del sitio de Axs (y su versión), y
  `categoria` en el enum de grupos de filtros del catálogo (y su versión).
- Una migración que los usa: la columna `lugares_por_molde_comercios`, la categoría del producto, la
  marca y el nombre de la opción sin valor obligatorio si la base lo exige, y el campo "Es un caso de"
  en los rubros de la sección de rubros (con su enum de rubros).
- Ninguna toca datos que ya existen.

### 5.9 Verificación

- Los tests que hoy recorren los moldes suman el caso de comercios. Los de perfumerías, decants y marca
  personal no cambian; si alguno necesita cambiar, es una señal de que se rompió algo.
- Antes de cerrar: comparar el sitio de perfumerías de muestra y el de decants dibujados antes y
  después del cambio. Tienen que dar lo mismo.
- Romper a propósito las reglas nuevas (marca obligatoria en perfumes, campos de perfume rechazados en
  comercios, sin palabras de perfume en el sitio de comercios) y ver que la suite lo note.

## 6. Lo que queda para el plan

- La forma de la bandera del molde y en qué capa vive cada control.
- La pareja tipográfica, los textos exactos y las fotos de ejemplo.
- Cómo se dibuja el bloque de "casos" en la página de un rubro del sitio de Axs, dentro de su sistema de
  diseño y con la grilla simétrica (D120 del sitio de Axs).
- El reparto en tareas y commits.
