# @axs/secciones

El catálogo compartido de secciones, el renderizador, las paletas (como variables CSS) y los componentes básicos
(`Icono`, `Reveal`). Lo usan todos los sitios; un sitio a medida le suma sus exclusivas con `combinarRegistros`.
El paquete no importa CSS (`"sideEffects": false`) ni escribe un color, un texto visible ni una fuente: todo eso
lo pone el sitio. Los tests lo hacen cumplir.

## Qué tiene que poner un sitio que use el paquete

1. **Las fuentes.** Dos variables CSS en `<html>`: `--fuente-titulos` y `--fuente-texto`. Con `next/font` es el
   `variable` de cada fuente. Si falta una, el navegador hereda la del documento (no se rompe, se ve distinto).
2. **Los radios.** `--radio-sm`, `--radio-lg` y `--radio-pill` en `:root`. Si falta alguno, la sección usa el
   respaldo de hoy (`RESPALDO_DE_LOS_RADIOS`: 12px, 20px y 999px), nunca esquinas cuadradas. Un sitio con otro
   carácter los define distinto.
3. **La paleta.** `variablesDePaleta(paleta)` en el `style` de `<html>` (`@axs/secciones/paletas`). Un sitio de un
   molde genérico toma la paleta de `PALETAS[ajustes.paleta]`: trae solo los tokens del catálogo
   (`TOKENS_DEL_CATALOGO`, los que piden las secciones de catálogo y los básicos) y sale de una base de 24 valores con
   `armarPaletaDelCatalogo`; si la clave no tiene valores, no dibuja. El sitio de Sabrina toma la suya de
   `PALETAS_DE_SABRINA`, con los 76 tokens, porque sus exclusivas pintan con el resto. Todo molde ofrece al menos una
   paleta oscura (en marca personal, `noche`; en Sabrina, `sabrinaCacao`) y un test lo exige: ninguna sección puede
   suponer un fondo claro.
4. **Los íconos.** `Icono` solo escribe las clases `ph-<peso> ph-<nombre>`: el sitio instala `@phosphor-icons/web`
   (no `@phosphor-icons/react`) y carga la hoja de cada peso que use: `@phosphor-icons/web/light`, `/regular` y
   `/fill` (`Icono` acepta los tres).
5. **React 19.** La regla de mobile de «Sobre mí» va en un `<style href precedence>`, que React 19 sube al `<head>`
   una sola vez.
6. **El margen de los saltos y el alto de la cabecera.** Cada sección tiene `id` (su ancla). Si el sitio tiene una
   cabecera fija, el salto la tapa a menos que el sitio ponga, por ejemplo, `:where(section[id]) { scroll-margin-top:
   5.5rem; }`. Además, lo que se queda quieto al bajar (el título de las preguntas abiertas) se para a
   `--alto-de-cabecera` del borde de arriba: el sitio lo define en `:root` con lo que tapa su cabecera y su aire. Si
   falta, vale `RESPALDO_DEL_ALTO_DE_CABECERA` (7.5rem).
7. **`transpilePackages`** con `@axs/secciones` y `@axs/cms-client` (se distribuyen como TypeScript).
8. **El estilo de animación.** `ProveedorDeMovimiento` (`@axs/secciones/basicos`) envuelve la página con el estilo
   del sitio (`ajustes.estiloDeAnimacion`) y pone `data-movimiento` en un contenedor que no ocupa lugar. Las secciones
   y los componentes del sitio preguntan si algo se mueve con `useSeMueve()` y con nada más (falso con `sin-animacion`
   o si el dispositivo pide menos movimiento); un sitio con smooth scroll no lo monta si es falso. En CSS, cada regla
   bajo `@media (prefers-reduced-motion: reduce)` vale también bajo `[data-movimiento="sin-animacion"]`. Sin
   proveedor, todo se mueve (estilo `suave`). `sin-animacion` también detiene la reproducción automática de los videos
   (la pasarela de reels de Sabrina no arranca sola y cambia de reel al instante): la persona puede reproducirlos a mano.

9. **La bandera.** `Bandera` (`@axs/secciones/basicos`) dibuja la franja de `ajustes.bandera` (el CMS ya dejó afuera la
   vencida): el sitio la pone arriba de todo, en el flujo de la página, solo si viene. Si el sitio tiene una cabecera fija,
   la corre mientras la franja se ve, sin escuchar el scroll: el de Sabrina la cuelga de un contenedor `sticky` de alto
   cero que va después de la franja (`components/Header.tsx`). La franja y el `principal` de `BotonDeAccion` van sobre
   `--acento-texto` con `--texto-sobre-acento`, que pasa AA en cada paleta (un test lo mide).

`TOKENS_QUE_PONE_EL_SITIO` lista las variables de los puntos 1, 2 y 6. El test `tokensDelSitio.test.ts` exige que
todo `var(--x)` de las secciones de catálogo y los básicos sea un token del catálogo o esté en esa lista; cada sitio comprueba que define las suyas
(el de Sabrina: `tests/tokensDelPaquete.test.ts`).

## Lo que pone un sitio genérico

La aplicación `sites/genericos/` dibuja todos los sitios de los moldes genéricos con una sola instalación. Pone lo
mismo que la lista de arriba, una vez para todos:

- **Las fuentes del molde.** `lib/tipografias.ts` declara con `next/font/google` una pareja por molde genérico
  (marca personal: Newsreader y Schibsted Grotesk; perfumes: Bodoni Moda y Jost) y el layout pone sus clases en `<html>`. El cliente no la elige y un
  molde genérico nuevo sin su tipografía no compila.
- **Los radios y el alto de la cabecera,** en `app/globals.css` (6px, 14px y 999px; la cabecera va en el flujo de la
  página, así que `--alto-de-cabecera` es solo el aire: 2rem). El margen de los saltos es de 1.5rem.
- **La paleta del sitio,** `PALETAS[ajustes.paleta]` en el `style` de `<html>`, también en la vista previa y en el
  contenedor de la vista al costado. Solo trae los tokens del catálogo.
- **Los íconos** con las tres hojas de `@phosphor-icons/web`, en `app/globals.css`.
- **El movimiento:** `ProveedorDeMovimiento` con `ajustes.estiloDeAnimacion`, y Lenis solo si algo se mueve.
- **La página entera** con los básicos del paquete, sin nada propio: `Bandera` (si viene), `CabeceraGenerica`, las
  secciones con el `Renderizador`, `PieGenerico` y `BotonFlotante` (`components/PaginaGenerica.tsx`). Las fotos que
  faltan las dibuja `ImagenOSilueta` con la silueta, que pinta con la paleta; el sitio no pone nada para eso.
- **`transpilePackages`** con los dos paquetes, como cualquier sitio.

`tests/tokensDelPaquete.test.ts` de la aplicación comprueba que define los tokens de `TOKENS_QUE_PONE_EL_SITIO`.

La aplicación genérica **no importa las secciones de lujo**: `tests/sinLujo.test.ts` falla si un archivo suyo importa
`@axs/secciones/lujo` o si `REGISTRO_GENERICO` tiene un tipo de lujo.

## Las secciones de lujo

La pasarela de productos (`pasarelaDeProductos`, variante `escenario`: video por tramos, entrada, giro y salida de cada
producto) y el producto estrella (`productoEstrella`, variante `secuencia`: cuadros que avanzan con el scroll) viven en
`src/lujo/` y son solo del plan a medida. **Salen por su propia entrada, `@axs/secciones/lujo`**, fuera de la entrada
principal y de `REGISTRO_DE_CATALOGO`: un molde genérico no las puede usar (`armarMolde`) y la aplicación genérica no las
puede importar. Un sitio a medida que las muestra pone, además de la lista de arriba:

- **El registro,** con `crearRegistroDeLujo(manifiesto)` sumado al del catálogo con `combinarRegistros` (en decants,
  `lib/registro.ts`).
- **El manifiesto del material** (`ManifiestoDeLujo`, una entrada por clave de material, `MaterialDePasarela` o
  `MaterialDeSecuencia`, con rutas relativas a `/lujo/`) y el material en `public/lujo/`, fuera de git. El CMS guarda
  solo la clave; el manifiesto dice dónde está cada archivo (ADR-007 y `sites/perfumerias/decants/pruebas/lujo/`).
- **Nada para la versión estática:** `debeSerEstatica` decide sola, con `useSeMueve`, el ahorro de datos, el tipo de
  conexión (`CONEXIONES_LENTAS`) y si la clave tiene material, y el componente le suma la espera de
  `ESPERA_DEL_PRIMER_VIDEO` (4 segundos). Lo que arranca solo dura `LIMITE_DEL_MOVIMIENTO_SOLO` (5 segundos) o menos.
- **Un sticky que funcione** para el producto estrella: ningún contenedor de la sección hasta `<html>` puede tener un
  `overflow` que haga scroll (decants usa `overflow-x: clip` en `body`).
- **Los textos de los controles** llegan en los `textos` de la sección (`consultar`, `anterior`, `siguiente`); el sitio
  no escribe ninguno.

## El catálogo de productos: filtros, ficha y leyenda ilustrativa

La sección `catalogo` (y toda sección que dibuja un producto) suma tres cosas que un sitio no tiene que escribir:

- **Los grupos de filtros.** `seccion.gruposDeFiltros` lista, en orden, hasta tres de `GRUPOS_DE_FILTROS` (`genero`, `familia`,
  `casa`, `momento`, `estacion`); sin clave elegida un grupo es «Todos». Se ven desde `seccion.minimoParaFiltros` productos
  (`MINIMO_PARA_FILTROS`, 9, salvo que el molde declare otro: decants usa 6). Filtran en el navegador, sin pedir nada, y los botones se ven sin JavaScript. La casa se compara con
  `claveDeComparacion` (sin tildes, mayúsculas ni espacios a los lados): «Lattafa» y «lattafa » son una sola. `Filtros.tsx` pide las
  etiquetas de los grupos a `ETIQUETAS_DE_LOS_FILTROS`, que sale de `@axs/cms-client/claves`.
- **La ficha.** Abre las dos fotos (la del producto y, si la hay, la de prueba junto a su número de botella), las notas simples, «para
  cuándo», las presentaciones y la consulta por WhatsApp. El mensaje de la consulta lleva `{producto}`, `{casa}` y `{presentacion}`;
  sin `{casa}` el texto es el de siempre. La opción de ocultar las presentaciones sin monto no viaja al componente: la aplica el CMS antes de armar el contrato.
- **La leyenda ilustrativa.** `LeyendaIlustrativa` (`@axs/secciones/basicos`) dibuja `ajustes.textosDeFotos.ilustrativa` en
  tono tenue **debajo de la foto, como hermana de su caja y nunca adentro**, para toda foto que el contrato marca con
  `imagenIlustrativa`. `conDetalle` suma el detalle (`ilustrativaDetalle`) en la ficha; dentro de una tarjeta que es un botón
  se pide `como="span"` con un `id` y el botón la nombra con `aria-describedby`. Sin foto, o con el texto vacío, no se dibuja
  nada: así el sitio de decants, que deja vacíos sus textos, no muestra ninguna leyenda (D8 del rediseño de los sitios). La dibujan el catálogo (grilla, lista y ficha), los destacados «protagonista», las promociones, la pasarela y el producto estrella; nunca va junto a la foto de prueba.

La pasarela de lujo suma, opcional, el **cuadro de inicio** (`MaterialDePasarela.inicio`, dos tamaños): la botella antes de que
arranque el video. Se ve solo mientras entra el producto, encima del póster, que sigue debajo; en el giro, la salida y al quedar quieta
se ve el póster, y la versión estática muestra siempre el póster. Sin `inicio`, la pasarela es la de siempre. También suma la
`nota` (una línea, `seccion.nota`, nula si no hay), en un `<p data-nota>` hermano del escenario, nunca encima del video.

## Qué ruta importar

- `@axs/secciones/acciones` y `@axs/secciones/basicos`: las rutas **livianas**, para componentes `"use client"`
  (enlaces, formulario, `hayArchivo`; `Icono`, `Reveal`, `Bandera`, `BotonDeAccion` y el movimiento: `ProveedorDeMovimiento`,
  `useSeMueve`). No arrastran Zod ni el renderizador.
- `@axs/secciones`: la entrada completa (renderizador, registro de catálogo, paletas), solo en el servidor.
- `@axs/secciones/paletas`: las paletas, sin React.
- `@axs/secciones/lujo`: las secciones de lujo, su registro y los tipos del manifiesto. Solo un sitio a medida.
- `@axs/secciones/guardias`: los detectores de los tests de cada sitio (texto escrito, color escrito, lo que llega
  al navegador). Un sitio nuevo escribe su `describe` con ellos y no copia ninguno.
- `@axs/secciones/dispositivo`: un `matchMedia` de mentira para los tests con DOM (`happy-dom`) de un sitio: el test
  enciende y apaga el pedido de menos movimiento y avisa del cambio.
