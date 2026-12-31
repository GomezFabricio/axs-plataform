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
