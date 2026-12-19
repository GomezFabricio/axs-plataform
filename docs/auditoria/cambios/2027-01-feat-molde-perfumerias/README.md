# Molde de perfumerías

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-17), puestos al día con el código de `41ccb53` (2026-12-18, D28) y corregidos con el escaneo previo sobre `ab3346b` (2026-12-19, D38), sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma la colección `productos` con dos permisos, el precio promocional, un molde
genérico, las dos secciones de lujo y un sitio a medida de demostración)
**Rama:** la misma `feat/molde-marca-personal`, en una sola línea de commits con el proyecto 4, desde
`ab3346b`; lo que le queda al 4 se hace después del sitio de muestra (D35). Usa su aplicación genérica,
su silueta, su portada, su plantilla, sus lugares y su campo de precio.
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (molde `perfumes`, claves de producto y de
lujo, molde `casaBenitez`), `packages/secciones/` (secciones de perfumes, secciones de lujo, precio
promocional, paletas), `apps/cms/src/collections/Productos.ts` (nueva), `apps/cms/src/permisos/`,
`apps/cms/src/secciones/`, `apps/cms/src/globals/Parametros.ts`, `apps/cms/src/seed/`,
`apps/cms/src/migrations/`, `apps/cms/tests/`, `sites/genericos/`, `sites/perfumerias/casa-benitez/`
(nueva), `docs/arquitectura/`

**Autoridad:** Fabricio delegó las decisiones de producto el 2026-12-17 ("Tienes libertad de
desicion, luego corregimos si es necesario, avanza tambien con la 4 y 4b."). Cada decisión tomada
así lleva la marca `[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]`. Las que más conviene
que mire están en `.superpowers/sdd/preguntas-4-y-4b.md`.

---

## Qué

El segundo molde del plan genérico y la primera vidriera de las secciones de lujo. Es el proyecto 4b
de `docs/modelo-de-negocio.md` (sección 9): "Catálogo, destacados y promociones, y el sitio de
demostración que necesitan las secciones de lujo (sección 2.4)."

- **Productos:** una colección por cliente, con nombre, casa, género, familia olfativa, notas,
  presentaciones con precio y foto. Es la base que un módulo de tienda va a usar sin rehacer nada.
- **Precio promocional** con vencimiento, en todo precio de la plataforma (productos y las
  propuestas de marca personal).
- **El molde `perfumes`:** 14 tipos de sección (4 nuevos: catálogo, destacados, promociones y local),
  3 paletas y su tipografía.
- **Las dos secciones de lujo** del modelo (2.4): la pasarela de productos (video por tramos) y el
  producto estrella (secuencia de imágenes), solo para moldes a medida, con versión estática.
- **El sitio de muestra** del molde en la aplicación genérica, Perfumería Acosta, que es lo primero que
  se puede ver (D34).
- **El sitio de demostración** de una perfumería inventada de Formosa, Casa Benítez, hecho como un
  sitio a medida que muestra las dos secciones de lujo.
- **Qué material hace falta para el lujo y cómo se produce,** con la prueba que pide el modelo antes
  de prometerlo a un cliente. El material en sí lo produce Axs con la herramienta de IA: este
  proyecto no lo fabrica en el código.

## Por qué

- Las perfumerías entraron al lanzamiento el 2026-12-13. Venden: necesitan productos con precio,
  destacados y promociones, y una acción que algún día abra una tienda.
- Las secciones de lujo son lo que justifica el plan a medida para un negocio que vende, y "para
  ofrecerlas hay que mostrarlas" (modelo, 2.4). Sabrina no tiene productos.
- Una colección de productos, y no una lista dentro de la página, es la abstracción que el modelo
  pide para la tienda futura (sección 4).

## Alcance

**Entra:** la colección `productos` con su acceso, su aislamiento y dos permisos; el precio
promocional; las claves, el contrato, los bloques y los componentes de catálogo, destacados,
promociones y local; el molde `perfumes` con sus paletas, tipografía, plantilla, productos de ejemplo
y lugares; el sitio de muestra del molde; las secciones de lujo con sus reglas; el sitio de demostración con su molde a medida,
paletas, tipografía y catálogo de 18 productos; la especificación del material de lujo, su prueba y
el registro de su costo; tests y documentos.

**No entra:** la tienda y el carrito, el stock, el envío y el cobro de los visitantes (módulos,
sección 8); el aumento masivo de precios; importar productos desde una planilla; publicar la demo
(proyecto 8) y presentarla en la vidriera (proyecto 7); decidir si las secciones de lujo entran en el
lanzamiento (depende de la prueba del material, tarea 14); el costo del extra "Producto nuevo en una
sección de lujo" (se ajusta con el costo medido en la tarea 14).

## Dependencias

**Del proyecto 3** (biblioteca de secciones), por nombre: el molde y `armarMolde`, los bloques y sus
campos comunes, las reglas de cada guardado y de publicación, `archivosDeLaClientaDelSitio`, la
guardia de archivos en uso, `armarContenidoDeSitio` y el endpoint de contenido, el contrato, el
renderizador y los registros, las paletas, `useSeMueve`, `enlaceDeAccion`, la función de vencimiento
de la bandera, el token y la ruta de vista previa, y el procedimiento de capturas. Lo que este
proyecto les extiende (detalle en `diseño.md`, sección 15):

1. La guardia de archivos mira también los productos.
2. La regla "los archivos de un sitio son de su cliente" pasa a cubrir también los productos que un
   sitio nombra.
3. El endpoint de contenido arma los productos de las secciones que los muestran.
4. `armarMolde` rechaza una sección de lujo en un molde genérico.

**Del proyecto 4** (molde de marca personal, `2027-01-feat-molde-marca-personal`): `Molde.plan`, los
tokens del catálogo y `armarPaletaDelCatalogo`, la aplicación genérica y su muestrario,
`ImagenOSilueta`, la portada, `campoPrecio`, la plantilla y la regla de "nada de ejemplo"
(`textosQueSiguenDeEjemplo`), los lugares y `ContextoDePublicacion`. El componente `Precio` nace en
este proyecto y el 4 lo usa (D31). Qué tarea del 4 necesita cada tarea de este está al principio de
`tareas.md`.

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan de implementación (15 tareas), con su orden respecto del proyecto 4.

## Parámetros

- **`lugaresPorMolde.perfumes`**: nace en 6, de 3 a 14.
- **`maximoDeProductos`**: cuántos productos puede tener un cliente. Nace en 300.

## Riesgos

- **Aislamiento:** una colección nueva por cliente, y secciones que nombran productos. Un error
  mostraría productos de otra perfumería o dejaría editarlos. Tests entre clientes por REST y API
  local, y romper cada regla a propósito.
- **Productos de ejemplo al público:** el sitio nace con productos inventados. Una regla impide
  publicar con ellos activos y el endpoint público no los entrega nunca.
- **El material de lujo no sale bien:** la etiqueta se deforma, el dorso es inventado o los clips no
  quedan parejos. La prueba de la tarea 14 lo mide antes de prometerlo; mientras tanto, las secciones
  caen a su versión estática.
- **Peso de la página:** videos y secuencias de cuadros. Presupuestos de peso por producto, carga
  progresiva y versión estática en celulares lentos.
