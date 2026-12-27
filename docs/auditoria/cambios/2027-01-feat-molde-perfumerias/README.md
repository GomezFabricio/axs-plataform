# Molde de perfumerías

**Tipo:** feat
**Estado:** cerrado en su versión estática (2026-12-21): implementado, verificado de punta a punta y con la revisión de la rama completa cerrada. La tarea 14 (el material de lujo) queda en pausa hasta que llegue el material, y falta el visto bueno de Fabricio antes de fusionar (ver `## Cierre`). Sin subir.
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

## Cierre

Cerrado del lado de Axs el 2026-12-21, en su versión estática, en `4184303` de `feat/molde-marca-personal`, sin subir. Comparte
la rama, las suites y la revisión final con el molde de marca personal: lo común está en el `## Cierre` de
`2027-01-feat-molde-marca-personal/README.md` y acá va lo propio. La tarea 14 (el material de lujo) está en pausa: falta el
material que produce Fabricio (los frascos, los clips de Higgsfield y las fotos de los 13 productos), y el proyecto cierra con la
versión estática, como prevé la propia tarea.

### Lo verificado

**Las suites.** `pnpm test` desde la raíz pasa en los seis paquetes: cms-client 181, secciones 580, cms 2710, genéricos 212,
Sabrina 166 y Casa Benítez 128. `pnpm typecheck` y `pnpm lint` salen con 0 en `4184303`. La comparación de Sabrina contra `5beace3`
da «Pasa» a 1440 y a 390 en la tarea 15 y después de los arreglos de la revisión final.

**El camino completo** (tarea 15, D77), con el CMS, la aplicación genérica, Sabrina y Casa Benítez en builds de producción y la
carga inicial, por el panel y con Playwright:

- Axs crea la clienta `perfumeria-yolanda` y su sitio de perfumes. Nace en borrador con seis secciones visibles, la paleta Azahar
  y los seis productos de ejemplo sin foto, y la vista al costado se abre sola con sus avisos.
- La Titular no puede publicar (27 campos: textos de ejemplo, productos de ejemplo activos, un catálogo sin productos propios
  activos y dos fotos que faltan).
- Desde el panel carga tres productos propios con foto, uno con promoción, y borra los seis de ejemplo. Los textos del sitio los
  cambia por la API con su sesión (ver «Lo que no se verificó»). Publica desde el panel.
- El sitio responde 200, muestra la promoción vigente («$ 58.400 $ 51.900 Hasta el 31 de enero») y, abierto en un navegador
  limpio, la consola da 0 errores y 0 avisos.
- Un precio cambiado en su ficha, sin publicar el sitio, se ve en la página a los 47 segundos.

**El aislamiento, a mano.** Con dos perfumerías (Yolanda y Acosta, cada una con su Titular): cada panel lista solo sus productos,
abrir por su id un producto de la otra da «No se encontró el documento», el selector de destacados ofrece solo los propios, y por
REST un producto ajeno da 404 al leerlo y 403 al cambiarlo o borrarlo. Sin sesión, `GET /api/productos` da 403.

**Peso (Lighthouse 13.7.0, modo celular, D77):**

- Casa Benítez sin material: LCP 1,30 s, 808 KiB, 0 bytes de `/lujo/`.
- Un sitio genérico de perfumes con 100 productos con foto: LCP de 1,43 a 1,44 s y 1300 KiB con una portada liviana. Con una
  portada PNG de 447 KiB subida tal cual, 6,91 s; desde D92 el CMS la achica a 2000 píxeles de ancho, pero los sitios siguen sin
  medidas por ancho (D97) y esa medición no se repitió.
- Las fuentes: Perfumería Acosta 1,44 s y Rocío Villalba 2,19 s de mediana, con precarga. En la revisión final se sacó la
  precarga y las dos quedaron en 1,81 s (D104 del molde de marca personal).

**Capturas y desbordes.** 528 capturas del muestrario de perfumes: los 14 tipos, sus 22 variantes, las 3 paletas y los 4
contenidos, a 1440 y a 390. La sonda de desbordes no encontró nada fuera de la ventana ni ningún texto cortado. Están en
`.superpowers/sdd/capturas/perfumerias/`, fuera de git.

**Las reglas rotas a propósito.** 46 roturas sobre un `git worktree` temporal fuera del repo, cada barrera sola donde hay dos:
el acceso a `productos`, la regla de relaciones, el filtro del endpoint y el de la vista al costado, las de promoción y su hora de
Argentina, los productos de ejemplo, el lujo solo de Axs, el material del sitio, el lujo en un molde genérico, la aplicación
genérica importando el lujo, la foto del local por variante, cada `down()` y `debeSerEstatica`. La suite notó las 46 (la tabla
entera es D78).

**La revisión final** (la misma que la del molde de marca personal): lo propio de este proyecto que arregló:

- La fecha de una promoción y la de la bandera se escriben día/mes/año, y el sitio saca las promociones vencidas al dibujar, con
  el día de Argentina (D79). Cada regla se vio fallar antes y se rompió a mano después.
- Las diez migraciones de este proyecto entran en la tanda que baja entera o no baja (D91 del molde de marca personal).
- En las secciones de perfumes: el borde de los campos a 3:1, el velo de la ficha, «Todos» fuera de los grupos de filtros, la
  tabla de horarios en el celular y el precio en `<del>` y `<ins>` (D102 del molde de marca personal).
- En Casa Benítez: la portada con el borrador lleva los encabezados de D71 y el optimizador de imágenes queda apagado (D104 del
  molde de marca personal).

### Las secciones de lujo y el lanzamiento

Por D26, el lujo se ofrece en el lanzamiento solo si pasa la prueba del material. La prueba es la tarea 14, que no se hizo. Así
que, por ahora, las secciones de lujo no se ofrecen: Casa Benítez las muestra en su versión estática y la decisión se toma cuando
la tarea 14 mida el material.

### Lo que no se verificó

- **El visto bueno de Fabricio:** las capturas de las tareas 7 a 13, la demo con material (no hay), la pasarela y el producto
  estrella en Safari y en un iPhone (no se probaron) y las decisiones marcadas. Esa casilla de `tareas.md` queda sin tachar.
- **`decisiones.md` completo:** no tiene la tabla de la tarea 14 (la tarea está en pausa) y nadie cotejó DP1 a DP12 contra sus
  entradas. Esa casilla también queda sin tachar.
- **Todo lo que pide el material:** el Lighthouse con material, el peso de `/lujo/`, la memoria del producto estrella con cuadros
  reales y el costo del extra «Producto nuevo en una sección de lujo».
- **Los 25 textos del sitio escritos en el formulario:** en el camino de la tarea 15 se cambiaron por la API, con la sesión de la
  Titular y las mismas reglas del servidor (el molde de marca personal sí los escribió en el formulario).
- **Elegir la fecha en el calendario del panel**, y escribirla a mano después de D79: el arreglo se comprobó con la librería del
  selector, no tipeando en el panel.
- **Que el `Dockerfile` de Casa Benítez corra la verificación del material:** ADR-007 lo dice por D68 (hoy va dentro del script `build`); no se armó la imagen.
- **La tabla de horarios desbordada:** no se pudo reproducir ni antes del arreglo; se apiló igual, como pidió la revisión.

### Lo diferido y adónde va

- **La tarea 14**, cuando Fabricio entregue el material: con ella, la tabla de la tarea 14, el Lighthouse con material, Safari y
  el iPhone, y la decisión del lujo para el lanzamiento (D26).
- La revalidación por etiquetas desde el CMS (que un producto desmarcado, un precio o la bandera no se vean viejos una visita
  más): proyecto 8 (D79).
- La casilla del precio sin monto: a confirmar por Fabricio (D80).
- Las medidas por ancho de las fotos, que pesan sobre todo en la portada: el proyecto de rendimiento de D97 del molde de marca
  personal.
- La columna «Activo» de la lista de productos dice «verdadero» en letra de código: a confirmar por Fabricio.

Menores de la segunda revisión, sin proyecto asignado (a confirmar por Fabricio):

- **Las promociones de los fixtures de perfumes vencen el 2027-01-31**
  (`packages/cms-client/src/fixtures/perfumes.ts`). Hoy ningún test las pasa por `obtenerSitio`, pero uno que lo haga va a fallar
  después de esa fecha. Conviene pasarlas a fechas relativas antes.
- La vista al costado no pasa por el filtro de promociones vencidas: una vencida se sigue viendo tachada ahí, y solo ahí.
- La tabla de horarios con `display:block` debajo de 480 px puede perder la semántica de tabla en algunos lectores de pantalla.

### Para el entorno local

Lo mismo que el molde de marca personal (Postgres, migraciones, carga inicial, CMS en 3001 y aplicación genérica en 3102, ver su
cierre), más:

1. **Las migraciones** suman las diez de este proyecto (de `20261219_195242_perfumes_valores` a `20261220_014227_lujo_bloques`).
   `lugaresPorMolde.perfumes` nace en 6 y `maximoDeProductos` en 300.
2. **Los permisos nuevos en los perfiles:** `20261219_202151_productos_permisos_datos` da `productos.ver` y `productos.editar` a
   todo perfil que tenga `sitio.editar`. Un perfil que se cree después los necesita desde el panel.
3. **La carga inicial** (`pnpm --filter @axs/cms cms:seed`) carga Perfumería Acosta, con sus 18 productos, y Casa Benítez,
   publicada. Con `NODE_ENV=production` se niega, salvo con `pnpm --filter @axs/cms cms:seed -- --forzar`. Acosta queda en
   `http://perfumeria-acosta.localhost:3102/`.
4. **Casa Benítez, en el puerto 3104:**
   `CMS_URL=http://localhost:3001 URL_DEL_PANEL=http://localhost:3001 pnpm --filter @axs/casa-benitez exec next dev --port 3104`.
   Para su vista previa, el CMS lleva `URL_BASE_DE_VISTA_PREVIA=http://localhost:3104` mientras se mira la demo: es una sola
   variable para los dos sitios a medida (D36).
5. **El material de lujo:** cuando exista, `pnpm --filter @axs/casa-benitez lujo:traer <carpeta>` lo copia a `public/lujo/`, que
   está fuera de git, y el script `build` frena si no coincide con las sumas (ADR-007). Hoy el manifiesto está vacío: el build
   pasa y las dos secciones se dibujan estáticas.

El CMS sale antes que los sitios: migrado y cargado primero, y después la aplicación genérica, Sabrina y Casa Benítez.

### Decisiones a confirmar por Fabricio

Todas llevan la marca en `decisiones.md` y las del ADR-006 y el ADR-007 están listadas al final de cada uno. Las que más conviene
mirar primero:

- D26: el lujo en el lanzamiento depende de la prueba de la tarea 14.
- D72 y D73: ningún texto de un producto de ejemplo llega al público (quien quiera una frase de ejemplo tal cual la tiene que
  reescribir; los precios de ejemplo no se comparan).
- D64: la pasarela no gira sin fin, lo que arranca solo dura 5 segundos o menos.
- D66: el tope de memoria del producto estrella y los cuadros grandes en el iPad horizontal.
- D79: el «hoy» de Argentina y sacar de la sección de promociones un producto sin promoción vigente.
- D70: la sombra de los botones del catálogo, que cambia también en Rocío, Acosta y Casa Benítez.
- D34 y D21: el sitio de muestra Perfumería Acosta y la demo Casa Benítez; D11: «Presentación» como etiqueta de `sobreMi` en todos
  los moldes; D52: «Productos» en el menú de todo cliente con el permiso; D69: los valores de Iris y Oud, con las capturas (Oud se
  parece a Noche).
