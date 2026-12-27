# Sitio a medida de un negocio de decants

**Tipo:** feat
**Estado:** construido y verificado de punta a punta (2026-12-27), sin la pasarela con el video de la apertura (tarea 18, diferida
por falta de material filmado); falta el visto bueno de Fabricio a las capturas y a las decisiones «a confirmar» (ver `## Cierre`).
Diseño del 2026-12-20, plan de tareas en `tareas.md`
**Nivel de ceremonia:** Completo
**Estructural:** true (suma campos a la colección compartida `productos` y a `medios`, vuelve opcionales el
género y la familia, extiende la sección compartida `catalogo`, suma un molde a medida con tres secciones
exclusivas y una aplicación nueva)
**Rama:** la que fija `tareas.md` (encabezado y «Orden con los proyectos 4 y 4b»): la misma línea de commits que los
proyectos 4 y 4b, de los que depende el código.
**Áreas afectadas:**
- `packages/cms-client/src/catalogo/` (vocabulario de producto, claves, molde `decants` y sus exclusivas,
  plantilla) y `src/contrato.ts`;
- `packages/secciones/` (catálogo con grupos de filtros y ficha extendida, la marca de foto ilustrativa en
  toda sección que dibuja un producto, el marcador `{casa}` y un detalle del material de la pasarela);
- `apps/cms/src/collections/Productos.ts` y `Medios.ts`, `apps/cms/src/secciones/` (bloques, armado,
  reglas, ajustes) y `apps/cms/src/migrations/`;
- `sites/perfumerias/decants/` (nueva);
- `docs/arquitectura/overview.md` (al construir).

**Autoridad:** Fabricio aprobó el 2026-12-20 el enfoque, los campos nuevos del producto, las secciones
propias, los filtros, la ficha, las opiniones ocultas, el lujo opcional con video filmado, los choques del
brief ya resueltos y el uso provisorio de fotos generadas con IA. El resto lo decidió Axs y lleva la marca
**[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**.

---

## Qué

El sitio a medida de un negocio de Formosa que vende decants de 5 y 10 ml de perfumes, mayormente
árabes, y frascos cerrados cuando hay stock. Es el primer cliente real a medida del rubro perfumerías.

- **Una aplicación propia** en `sites/perfumerias/decants`, sobre `packages/secciones` y la colección
  `productos`, como Casa Benítez. El nombre del negocio está pendiente: la carpeta, el molde y el slug son
  neutros, y el nombre y el logo se cargan desde el panel.
- **El producto suma**, en la colección compartida: «para cuándo» (momento y estación), el número de
  botella, una segunda foto (el decant junto a la botella) y las notas simples.
- **Tres secciones propias:** «Qué es un decant», «Cómo pedir» y «Combos» (nace oculta).
- **El catálogo** con filtros por casa, momento y estación, y una ficha con las dos fotos, las notas, para
  cuándo, el número de botella, las presentaciones con precio y la consulta por WhatsApp.
- **Las fotos generadas con IA**, provisorias, con una regla que las marca y las deja fuera de toda prueba.
- **El lujo, opcional:** la pasarela con el video filmado de la apertura y el fraccionado de una botella.

## Por qué

- El ángulo del negocio es «la botella a la vista»: cada decant sale de una botella identificada que el
  cliente puede ver. El sitio existe para mostrar esa prueba, y la plataforma necesita los campos para
  guardarla.
- Es el primer cliente a medida que vende productos. Lo que se sume al producto sirve a los demás sitios
  del rubro (Acosta, Casa Benítez y los que vengan).
- El plan a medida justifica su precio con diseño propio, secciones exclusivas y el lujo (modelo de
  negocio, secciones 2.2 y 2.4).

## Alcance

**Entra:** los campos nuevos de producto y su migración; el campo «Generada con IA» de las fotos y sus
reglas; género y familia opcionales; el catálogo compartido con grupos de filtros configurables, la ficha
extendida y el ocultado de presentaciones sin precio; el marcador `{casa}`; el molde `decants` con sus tres
exclusivas, su plantilla, sus paletas y su tipografía; la aplicación del sitio con su cabecera de
logotipo; la especificación del video de lujo y el lugar donde va; tests y documentos.

**No entra:** tienda, carrito, stock y cobro a los visitantes; envíos; la publicación con dominio propio
(proyecto 8); la carga del catálogo real (la hacen los socios con Axs desde el panel); el rodaje y la
edición del video (lo produce Axs con los socios); una dirección propia por perfume (pregunta abierta);
detectar en el archivo si una foto fue generada.

## Datos pendientes del cliente

Nombre, dominio, WhatsApp e Instagram; precios de 10 ml, de los frascos y de los combos; los combos; género
y familia olfativa; medios de pago y zona de entrega; fotos reales y el video de apertura; «para cuándo» de
Amber Oud Gold Edition; confirmar Khamrah Waha. El diseño funciona sin ellos (`diseño.md`, sección 20) y el
sitio no se publica hasta tener los que piden las reglas de publicación.

## Dependencias

- **Del proyecto 4b** (molde de perfumerías, `2027-01-feat-molde-perfumerias`): la colección `productos`,
  `campoPrecio` con promoción, las secciones de catálogo, promociones y lujo, el armado de productos en
  el endpoint, el manifiesto del material y la aplicación de Casa Benítez como modelo de sitio a medida
  que vende.
- **Del proyecto 4** (molde de marca personal): la plantilla y la regla del texto de ejemplo, la matriz de
  contraste de D83, `ImagenOSilueta`, `Precio` y la cabecera genérica.
- **Del proyecto 8** (publicación): dominio propio, despliegue, almacenamiento del material de lujo y la
  base de la vista previa por cliente (`diseño.md`, sección 19).

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan de implementación, 19 tareas, con el orden respecto de los proyectos 4 y 4b.

## Parámetros

Ninguno nuevo. El umbral de los filtros (sección 9 del diseño) y el máximo de notas simples son reglas del
diseño, no decisiones de negocio que cambien sin cambiar el producto. Los textos (el de la foto
ilustrativa, los mensajes de WhatsApp) son contenido del sitio y se editan en el panel.

## Riesgos

- **Una foto generada se sube sin marcar.** El sistema no la detecta solo. Las sube Axs, el cliente no
  puede desmarcarla y la regla deja la marca a la vista donde se use.
- **El cambio compartido rompe Acosta o Casa Benítez.** Género y familia opcionales y el catálogo
  extendido tocan su contrato. Un test compara su contenido publicado antes y después.
- **La prueba queda vieja:** se termina la botella B07, se abre la B12 y la foto de prueba sigue siendo
  la de la anterior. Una regla pide cambiar la foto al cambiar el número.
- **El sitio se parece a la demo de Casa Benítez** (verde botella y Hanken Grotesk en las dos). Se separan
  por el fondo, el serif y la composición; se mira en las capturas.

## Cierre

Cerrado del lado de Axs el 2026-12-27 en `feat/sitio-decants` (desde `5772c41`, la cabeza del PR #9, sin subir), con la tarea 18 diferida: el molde `decants` no ofrece todavía la pasarela. Falta el visto bueno de Fabricio a las capturas y a las decisiones marcadas «a confirmar» (lista abajo). El detalle de lo decidido está en `decisiones.md` (D43 a D63) y el de lo hecho por tarea, en `tareas.md`.

### Lo verificado

**Las revisiones.** Cada tarea de la 1 a la 17 y la 19 tuvo su revisión (la 18 no se construyó), y diez de ellas (1, 2, 4, 8, 10, 11, 13, 15, 16 y 17) una segunda ronda limitada a lo que la revisión pidió arreglar. Después, tres revisores leyeron la rama entera por áreas (CMS, paquetes compartidos, sitios y documentos): ningún defecto crítico. Sus hallazgos importantes y los diferidos «a arreglar antes de fusionar» se corrigieron en la tanda de D62 (cada arreglo, en su commit); los demás quedan abajo como diferidos.

**El camino completo** (tarea 19, D61, base `axs_verif_decants_punta`, CMS de producción en 3101 y el sitio con `next start` en `http://127.0.0.1:3105`): Axs crea el cliente y su sitio desde el panel, sube una foto marcada, el titular carga perfumes con notas simples, para cuándo y presentaciones y se le rechaza repetir una nota, desmarcar la foto, usarla de prueba y cambiar el número sin cambiar la foto; publicar con la plantilla se rechaza, y con una foto real se publica. El sitio muestra los filtros, la ficha con la foto 1 y su leyenda, la prueba con «Botella B08» y la consulta de WhatsApp con «Hola, vi el sitio…», la casa y la presentación. La consola, sin errores ni avisos a 1440 y a 390 px.

**Las reglas, rotas a propósito.** 27 roturas a mano de D61 (R01 a R15, con el `down()` de cada migración) y 5 más de D62 (R16 a R20: la bandera `imagenIlustrativa`, la foto de prueba del producto, juzgar la marca antes de reemplazar el archivo, el nombre provisorio y la segunda barrera de la foto del combo), cada una sobre un `git worktree` temporal fuera del repo. La suite notó las 32. Ningún test nuevo hizo falta para que cayeran; los tests de la tanda se vieron fallar antes del arreglo.

**Lo que no cambia.** Sabrina, píxel por píxel contra `5772c41` a 1440 y a 390 en las tareas 9, 16 y 17 y otra vez al cierre de la tanda (`compararCapturas.mjs --veredicto` da «Pasa» a 1440 y a 390, con ruido 0 entre las capturas del punto de partida y las dos capturas de la rama idénticas a la primera, con el CMS de la rama sobre la base migrada). Acosta y Casa Benítez, capturas contra `5772c41` en las tareas 9 y 16 (las doce del muestrario de perfumes, el sitio real y las fichas abiertas). El JSON publicado de Sabrina, Casa Benítez, Acosta y Rocío Villalba, leído con la función del endpoint antes y después de las migraciones, es igual al de `5772c41` salvo las claves nuevas del contrato, que se nombran en D62.

**La suite al cierre.** `pnpm test` completo y solo, `pnpm typecheck` y `pnpm lint` salen con 0 en el último commit de la tanda: cms-client 9 archivos y 229 tests, secciones 40 y 723, cms 159 y 3.056, genéricos 24 y 212, Sabrina 22 y 166, Casa Benítez 20 y 129 y decants 25 y 194, sin «Unhandled» ni «Errors»; `pnpm typecheck` con los 7 `Done` y `pnpm lint` con los 5 `Done`.

**El peso** (Lighthouse 13.7.0, modo celular, build de producción, nueve perfumes activos de diez cargados, tres corridas por modo). Estrangulamiento simulado: LCP 4,7 s, FCP 1,2 s, CLS 0,017. Estrangulamiento real (Slow 4G y CPU x4): LCP 3,3 s (igual al FCP). Peso total 1.145 KiB en 34 pedidos (fuentes 494, imágenes 380, JavaScript 214, estilos 40). **La causa es la de los demás sitios del paquete:** el LCP es la foto de portada, cargada con prioridad, y lo atrasa el FCP, por las dos hojas de estilo que bloquean el pintado y las tres fuentes de íconos (unas 435 KiB), que son iguales en todos. Casa Benítez, en la misma máquina, da 971 KiB y 1,8 s simulado. No se cambió nada: bajarlo es un cambio compartido aparte.

**El cuadro de inicio y la red** (D60 y D61; la corrección de D60 remite a capturas que no están en git, estos son los números que valen). Con «Fast 4G» (9 Mb/s, 165 ms), a 1440 y a 390 px, la pasarela pasa al video, el cuadro de inicio se ve en la entrada (llega en unos 150 a 300 ms), el giro corre una vez y queda el póster. Con «Slow 3G» (400 kb/s, 2000 ms) Chromium informa `effectiveType` `2g` y la pasarela se queda en la versión estática con el póster, sin pedir ningún video. Sin la API de conexión (como Safari), «Slow 3G» y un video que llega tarde, el cuadro de inicio se ve desde que carga (9,6 s) hasta que a los 4 s de pasar al video la pasarela cae al póster (11,3 s): no es un defecto, el límite de 5 s se cumple. Con los clips de prueba de 5 KB el video llega junto con los cuadros y el cuadro de inicio se ve unos 0,45 s antes de que la entrada corra encima.

### Lo que no se verificó

- **Safari y un iPhone.** Todo se miró en Chromium (Playwright) y en el navegador del asistente. La pasarela sin la API de conexión (que Safari no tiene) se probó en Chromium con la API apagada, no en Safari.
- **El video real y el rodaje de la tarea 18.** Los clips de prueba pesan 5 KB: no prueban que el primer video no llegue en 4 s (lo cubre un test con tiempo falso), ni el cuadro de inicio sobre el material filmado, ni el peso real del material.
- **La corrida del CI en GitHub.** La rama no se subió: ni `verificacion` ni `auditoria` corrieron sobre estos commits. Todo se corrió a mano y solo, en la máquina local (`pnpm test`, `typecheck`, `lint`); el build del CMS se hizo en la verificación, no el de la imagen de Docker.
- **La imagen de Docker de decants** (y la de Casa Benítez): no se armó; se probó `pnpm --filter @axs/decants build` y el script `build` con un `next` de mentira.
- **Fotos reales.** Todo se vio con las fotos provisorias del fabricante o las de respaldo: la ficha con la prueba a 390 px, el corte entre la leyenda y la prueba, las filas mezcladas de la grilla y el aspecto de la tira y el protagonista con fotos marcadas y sin marcar esperan las fotos reales.
- **Un navegador con otro ICU** (la conjunción de las notas simples, «e» frente a «y», dibujada en el servidor).
- **El panel tipeado por una persona:** los pasos del titular se hicieron por la API con su sesión; el panel se usó para lo de Axs y dos rechazos.
- **Las capturas de las tareas 2, 6 a 8 y 14 a 17**, que Fabricio todavía no aprobó.
- **Reglas del sitio y de los paquetes que nunca se rompieron a mano** (lista abajo): tienen test, pero no se vio caer ninguno al romper la regla.

**Reglas nunca rotas a mano** (CLAUDE.md pide romperlas antes de cerrar un cambio que toque contenido público; estas quedaron sin esa prueba):

- **Sitio, sin rotura a mano:** `noindex, nofollow` y `Disallow: /` mientras no haya dominio (`lib/metadatos.ts`, `app/robots.ts`); los pisos de 28 px del serif de `app/globals.css` (portada, cita, título de casa y el cambio a Hanken en tarjeta y FAQ); que «decant» no aparezca antes de su explicación (`paginaDelSitio.test.tsx:40`); que la vista previa nunca caiga a lo publicado (`lib/contenido.ts`) y las cabeceras de `proxy.ts` (copiados de Casa Benítez y probados, pero no rotos aquí). Cada uno tiene un test que lo nombra (`metadatos.test.ts:48-50`, `robots.test.ts`, `hojaDelSitio.test.tsx`), y es probable que una rotura cayera, pero no se vio caer.
- **Paquetes, sin rotura a mano:** la combinación de filtros entre grupos y el mínimo que llega en la sección (`partes.tsx`, `filtrar` y `filtrosDe`); la casa comparada con `claveDeComparacion` en los filtros y en la lista agrupada; el detalle de la leyenda suprimido con prueba (D51); la leyenda solo con una foto real que se ve (no silueta, no archivo faltante, no texto vacío); `aria-describedby` de las tarjetas; el cuadro de inicio solo en la entrada y nunca en la versión estática (`Escenario.tsx:288`); la nota fuera del escenario; la leyenda de la pasarela solo con la foto del CMS; la validación de `minimoParaFiltros` en `armarMolde`; y la leyenda fuera de la caja en la lista, la ficha, las promociones, la pasarela, la estrella, la vitrina y el protagonista (R13 rompió solo la tarjeta de grilla y la franja).
- **Migraciones:** el `down()` de cada migración de decants se rompió a mano (R15), pero no el orden de `NEGATIVAS` ni la guarda de cada negativa por tabla o columna.

### Lo diferido

Cada ítem, una línea, con adónde va. Destinos: **Proyecto 8** (publicación y despliegue), **TANDA** (la próxima tanda de arreglos de decants), **PAQ** (cambio compartido en `packages/` que obliga a comparar Sabrina, Casa Benítez, Acosta y Rocío), **FOTOS** (se mira cuando lleguen las fotos reales), **FAB** (decide Fabricio), **DOCS** (una pasada de documentos) y **DROP** (la revisión final lo descartó, se deja asentado). Los ítems vienen de los tres informes de la revisión final de la rama y del libro de la ejecución.

**El CMS: la carga y los datos del cliente**

- La carga del sitio de decants (`cms:seed`) apaga y pisa los productos cargados a mano por el cliente `decants`, sin dejar registro (`apps/cms/src/seed/decants.ts:190-221`). Solo la frena `--forzar` en producción, pero es la primera carga que apunta al slug de un negocio real. Va a: TANDA, antes de cargar el catálogo real: negarse o registrar si el cliente tiene productos que la carga no creó.
- La carga no es atómica al cambiar de fuente sobre un sitio publicado (`seed/decants.ts:208-219` y `:278-304`). Va a: TANDA.
- El número de WhatsApp de prueba `5493704551234` tiene forma de número real de Formosa (lo usa la plantilla y `plantilla.test.ts`). Va a: TANDA, cambiarlo por uno claramente inválido, como el `5493704000004` de la carga.
- `git status --porcelain` entrecomilla las rutas con caracteres no ASCII y el filtro del test no las ve (`carga-de-decants.test.ts:140`). Va a: TANDA, usar `-z`.
- El test de rayas y palabras prohibidas no recorre los ajustes de la plantilla y tiene una raya literal (`plantilla-de-decants.test.ts:38-41` y `:197`). Va a: TANDA.
- La comparación del nombre provisorio no colapsa los espacios internos: «Nombre  del  negocio» se publicaría (`reglaDelNombreProvisorio`). Va a: TANDA.
- Dos comentarios dicen «los perfumes primero» (la carga arma el sitio antes) y `diseño.md:661` dice que el nombre es `reemplazar(...)` (D56 documenta el desvío). Va a: DOCS.

**El CMS: las fotos y la marca**

- El camino de reemplazar el archivo de una foto borra el archivo viejo antes de rechazar: el pre-chequeo de `beforeOperation` compara `_payload` sin convertir, así que un `"true"` como texto con archivo nuevo lo saltea y el rechazo de `beforeChange` llega con el archivo ya cambiado (`Medios.ts`, `juzgarLaMarcaAntesDeReemplazarElArchivo`). Solo se alcanza con un pedido armado a mano y sobre la foto propia. Va a: TANDA, convertir el valor antes de comparar.
- `Medios.ts:117` tiene `.catch(() => null)`, que traga cualquier error, también los de la base, y salta el pre-chequeo. Va a: TANDA, atrapar solo «no encontrado».
- `es_ilustrativa` admite nulo, contra el diseño 6.5 que la pide `NOT NULL` (todo lector pregunta por `=== true`; D44 dice mal que no se puede). Va a: FAB.
- `lugaresDondeSeUsaLaFoto` lee todos los sitios y todos los productos de todos los clientes, dos veces por intento de marcar, y no se acota al cliente de la foto (`secciones/archivosEnUso.ts:137-160`). Si Axs cambia una foto de dueño (D74), una persona del nuevo cliente puede leer el nombre de un producto del anterior. Va a: TANDA, filtrar por el cliente de la foto.
- `fotos-ilustrativas.test.ts:387` y `:407` no comprueban que no se creó el producto ni el camino `imagenDePrueba`; `celda-de-foto.test.ts:161-164` no distingue si `onClick` usa los argumentos o el cierre. Va a: TANDA.
- El comentario de `ROTULO_DE_LA_MARCA` (`Medios.ts:59`) dice que lo usan las reglas. Va a: TANDA.
- `contexto.ts:44-45` dice que hay una segunda barrera en el endpoint para las fotos de las secciones; no la hay: la barrera es la regla de publicación más la guarda de marcar. Va a: TANDA, corregir el comentario.
- `publicacion.ts:288`: el respaldo `?? etiqueta` no tiene test; `publicar-sin-fotos-ilustrativas.test.ts:126` usa `rejects.toThrow()` sin mensaje. Va a: TANDA.
- Solo los combos tienen segunda barrera contra una foto ilustrativa en el armado; «Qué es un decant» se apoya en la regla de publicación y la guarda de marcar (`queEs.ts:40`). Va a: TANDA, si Fabricio lo pide.

**El CMS: productos, combos y sitios**

- Un combo con un perfume repetido, `[A, A, B]`, se guarda y se entrega (`cadaGuardado.ts:167`, `combos.ts:81`). Va a: TANDA, unicidad en `cantidadExacta`.
- El aviso de combos y la descripción dicen «inactivo» para cualquier causa, y el aviso sale con la lista vacía (`leerBorrador.ts:236-239`, `combos.ts:43`); el aviso se calcula sobre bloques crudos y el caso mezclado (sin precio e inactivo) no tiene test (`leerBorrador.ts:233-241` y `:273-275`). Va a: TANDA.
- El panel ofrece una foto en cada combo y solo la del primero se dibuja (`combos.ts:66`). Va a: FAB (decidir si se quita el campo o se dibujan todas).
- El combo «Noches de invierno» de los datos de prueba lleva «Dulce Sultán», que no tiene presentación con precio: con D22 el combo no se entrega nunca. Va a: FAB (combo sin monto «a consultar» aunque el sitio oculte lo que no tiene precio).
- «No guarda dos ni cuatro pasos» quedó como «no se publica»; al pie de la letra pide `cantidadExacta` en los pasos. Va a: FAB.
- Cambiar solo el cliente de un sitio (solo Axs) hacia uno con productos sin género, en un molde que los pide, no se revisa; falta sumar `data.clienta` a la condición. Tampoco hay test de restaurar una versión con otro molde. Va a: TANDA.
- `aMedioDePrueba` repite la condición de `esFotoIlustrativa` (`contrato/comunes.ts:78-90`) y `claveConEtiqueta` (`contrato/productos.ts:45`) comparte nombre con otra función de `contrato.ts`. Va a: TANDA.
- `LISTAS_DE_OPCIONES` reconoce la lista por nombre (`formaDePayload.ts:41` y `:77`): el próximo select múltiple de una plantilla falla igual. Y `minimoParaFiltros` se escribe en la plantilla y los fixtures donde Payload lo descarta (`plantilla.ts:98`). Va a: TANDA.
- Faltan tests de la vista al costado con `ocultar` y del aviso con `ocultar` y sin precios. Va a: TANDA.
- El número de botella: el tope de 8 es inalcanzable con el formato (máximo 7) y el test de topes usa un valor inválido; borrar el número con la misma foto de prueba da el mensaje de «cambiaste el número»; con foto de prueba, un número mal formado muestra el mensaje de cambio de botella y no el de formato; la descripción de la foto de prueba y del número se repite en el panel y la foto de prueba pierde la línea de formatos de `campoImagen`. Nada llega al público. Va a: TANDA.
- `sinLosIdsDeFila` (soporte de tests) borra todo `id`, incluido el numérico de `ProductoSchema` (`contrato.ts:228`); el filtro `includes("/perfumes")` del soporte y dos comentarios de unos 190 caracteres (`casaBenitez.ts:43`, `muestra.ts:157`). Va a: TANDA.
- El `es_ilustrativa DEFAULT false` no se suelta ni se reaplica en el test de «no cambian», el helper oculta `imagenIlustrativa` y «y nada más» se prueba débil (`toMatchObject`); ese test compara contra sí mismo salvo la migración del catálogo (lo cubre el JSON de D62). Va a: TANDA.
- La negativa de la migración de la nota cuenta filas publicadas más versiones como «pasarelas» (una da 2); los límites de duración de las herramientas no toleran 29,97 fps; `armarManifiesto.mjs:28` escribe «sección 12» y `lib/lujo/manifiesto.ts` dice «sección 18»; tres comentarios y nombres de tests de migraciones desactualizados; el encabezado de `_decants_catalogo` lista solo parte de las migraciones que le siguen. Va a: TANDA.
- En los `finally` de las cargas marcadas, `olvidarLasFotos` corre antes de `rmSync(sinFotos)`: si lanza, la carpeta temporal queda y el error tapa el del test (`carga-de-muestra.test.ts`, `carga-de-casa-benitez.test.ts`). El test del build necesita un `sh` POSIX. Va a: TANDA, cambiar el orden o un `try` anidado.
- Los tests de la tarea 1 (migración), 7 (tarjeta) y 11 (CMS) se escribieron junto al código o sin RED previo; lo cubren las roturas de D61 (R15 y las demás). Va a: DROP, descartado por la revisión final.

**Los paquetes compartidos (`cms-client`, `secciones`)**

- Las claves nuevas obligatorias del contrato no tienen valor por defecto (`notasSimples`, `paraCuando`, `numeroDeBotella`, `imagenIlustrativa`, `imagenDePrueba`, `nota`, `gruposDeFiltros`, `minimoParaFiltros` y los tres textos del catálogo, en `cms-client/src/catalogo/producto.ts` y `contrato.ts`): una respuesta en caché de antes de migrar tira la página de esa primera visita, hasta que revalida. Va a: TANDA, `default` en cada clave, o purgar la caché de datos de los sitios en el orden de despliegue (P8).
- `unirLista` corre en el servidor dentro de la tarjeta de la grilla (`TarjetaDeProducto.tsx:56`): un navegador con otro ICU puede dar «y» donde Node da «e» y React avisa del desajuste al hidratar. Va a: PAQ, `suppressHydrationWarning` o armar la conjunción en el CMS.
- `datosDeLaPrueba` escribe `"{numero}"` a mano en vez de usar `MARCADOR_DEL_NUMERO_DE_BOTELLA` (`DatosDelProducto.tsx:103`). Va a: PAQ.
- El README de `packages/secciones` (`:112`) omite los destacados «tira» entre los lugares de la leyenda y no dice que con foto de prueba la ficha muestra solo la leyenda corta; `docs/anti-ia-principios.md:113` dice que la ficha siempre suma la línea de detalle y el código la suma solo sin prueba (`FichaDeProducto.tsx:98`). Va a: DOCS.
- `enlaces.ts:56`: `replaceAll` con texto interpreta `$&` y `$$` (ahora también con `{casa}`). Va a: PAQ, `replaceAll(m, () => valor)`.
- La leyenda de la pasarela va después del precio (`Escenario.tsx:175`, a unos 340 px de la foto a 390); solo sale en la versión estática y el molde de decants no ofrece la pasarela (D48). Va a: FAB, y la tarea 18.
- Con fotos marcadas y sin marcar en la misma fila, la grilla y la vitrina quedan dentadas 26 px (`TarjetaDeProducto.tsx:65-66`, `Vitrina.tsx:67`); en la lista la leyenda se confunde con las notas (`Lista.tsx:83`). Va a: FOTOS, con subgrid si molesta.
- El test de «debajo» de la leyenda mide solo el orden del DOM y el respaldo `querySelector` puede tomar otra foto (`leyendaIlustrativa.test.tsx:130-132`); R13 rompió solo la tarjeta de grilla y la franja, no la lista, la ficha, las promociones, la pasarela ni la estrella. Va a: TANDA.
- Una casa con doble espacio interno da dos botones iguales (`partes.tsx:527-530`; `claveDeComparacion` solo recorta los lados, y cambiarla toca también la regla de notas repetidas del CMS); con la casa elegida desaparecida en la vista al costado la grilla queda vacía sin botón marcado (`partes.tsx:626`). Va a: TANDA, con su test.
- Acosta y Casa Benítez ya no dibujan el grupo «Género» vacío cuando hay un solo género (`Filtros.tsx:213-222`): corrección sin anotar en D49 ni test. Va a: DOCS, anotar en una entrada nueva.
- A 390 px la fila de casas queda con tres grupos «Todos» (pendiente de aprobación visual); `filtrosPorGrupo.test.tsx:1203-1214` lee el texto del CSS. Va a: FAB, y TANDA el test.
- La ficha con prueba: la foto 1 no es 1:1 en el celular (`FichaDeProducto.tsx:534-537`), el nombre queda a unos 1100 px y las dos fotos se tocan, a 1440 la columna de texto se angosta (1.55fr) y el botón del frasco de 100 ml baja de línea; el corte entre la leyenda y la prueba a 390 depende de un cambio de tono leve. Va a: FOTOS.
- Un rótulo `paraCuando` vacío dibuja un `<dt>` vacío (`DatosDelProducto.tsx:181`); una prueba con los dos textos en blanco y sin número queda sin leyenda (`FichaDeProducto.tsx:411`). Va a: TANDA.
- `SeccionConFicha` deja opcionales los tres textos nuevos (`DatosDelProducto.tsx:153`): para el catálogo el contrato los exige, así que no desaparecen en silencio. Va a: DROP, descartado por la revisión final.
- `lineaDelPerfume` devuelve `ReactNode` y no sirve como `aria-label`; `.estrella-foto-con-leyenda` repite `grid-column` y `grid-row`; `paletas.test.ts:482-508` repite el test general. Va a: DROP, descartado por la revisión final.
- `paletas/decants.ts:11` cita «D58» y es D55; `molde-decants.test.ts:60` y `:160` toman secciones de la fábrica por posición. Va a: TANDA.
- `guardias.ts:66-72` deja pasar un `aria-label` escrito en el componente (viene de antes). Va a: TANDA.
- `Combos.tsx`: la fecha de vigencia sale con el mismo peso que el precio (`:83-89`) y tres «Consultar» comparten el nombre accesible (`:71-80`); se prefiere `aria-describedby` al `h3`. Va a: FOTOS.
- El botón flotante de WhatsApp tapa texto de los combos a 390 px (componente compartido); se puede resolver desde la hoja del sitio. Va a: FAB.
- Los pisos de 28 px del serif van por `style` con `!important` y dependen de cadenas del paquete (`tamanoDelTitulo`, la cita) y de un atributo interno para la fecha del combo; el piso del título de casa de la lista va por clase y, si el paquete cambia, ningún test avisa. La solución de fondo es un piso en `packages/secciones`. Va a: PAQ, cambio compartido que obliga a comparar los demás sitios.

**El sitio de decants**

- El 404 dibuja el serif de cartel a 26 px por debajo de unos 875 px de ancho: `clamp(26px, 3.2vw, 36px)` en `app/global-not-found.tsx:31`, contra el piso de 28 px (D59 no lo lista como excepción). Va a: TANDA, `clamp(28px,…)` y medirlo en `hojaDelSitio.test.tsx`.
- El logotipo baja a 18 px en serif con nombres de más de 18 caracteres (`components/Cabecera.tsx:13`), y `PRODUCT.md:55` y D59 dicen 24 y 26 px. Va a: FAB (la excepción) y DOCS.
- El botón del error global es una píldora: `var(--radio-pill, 999px)` en `app/global-error.tsx:25` cae al 999 px porque ese archivo no importa `globals.css`; el sitio pide 6 px (Casa Benítez tiene el mismo patrón). Va a: TANDA.
- El foco del botón flotante se prueba solo contra el texto de la hoja (`hojaDelSitio.test.tsx:165`): si el paquete renombra la clase, el sitio cae al anillo del navegador sin aviso. Va a: TANDA, dibujar `BotonFlotante` en el test.
- `app/icon.tsx` depende de que el CMS responda (cae a la paleta Botella) y tiene un `catch` sin registro (`:15`). Va a: TANDA.
- A 390 px el descriptor del logotipo parte con el punto colgando (`textWrap: balance`). Va a: FOTOS.
- `PRODUCT.md:71` describe la raya larga como «dos guiones juntos» (es un solo carácter, U+2014) y `:53-55` deja afuera dos de los pisos de serif; `docs/arquitectura/overview.md:212` dice «Misma rama» donde quiere decir «Rama»; `.gitignore:1` dice que el material «entra en la tarea 17» (llega con la 18). Va a: DOCS.
- `.superpowers/` no figura en el `.gitignore` ni en el `.dockerignore` de la raíz: lo que mantiene fuera de git las fotos del fabricante y las capturas es un `.gitignore` interno sin versionar, y el contexto de Docker las sube (ninguna imagen las copia). Faltan también `.playwright-mcp/` y `.codegraph/` en `.dockerignore`. Va a: P8.
- Un archivo de más en `public/lujo/` viaja a la imagen y se sirve: `verificar.mjs` solo comprueba que estén los del manifiesto (`Dockerfile:36` copia todo `public/`). Va a: P8.
- Los pisos de 28 px con `!important` se atan a las cadenas que el sitio conoce: una variante nueva del paquete que escriba `--fuente-titulos` por debajo de 28 px no la ve ningún test. Va a: PAQ (ver el piso de fondo de arriba).

**Del plan y del expediente**

- **La tarea 18:** el video de la apertura y la pasarela en el molde. Falta el material filmado; la tarea 17 dejó las herramientas, el registro, el cuadro de inicio y la nota (DP12). Va a: Cuando haya rodaje.
- **La mudanza de la vista previa (D18):** es la cuarta copia del mismo código de seguridad (Sabrina, la aplicación genérica, Casa Benítez y este sitio). Va a: Cambio aparte, antes de la quinta copia.
- **Una dirección propia por perfume (D24):** la ficha es un diálogo del catálogo y no tiene URL para compartir. Va a: FAB, pregunta abierta.
- **La publicación:** dominio propio, despliegue, almacenamiento del material de lujo y la base de la vista previa por cliente; mientras no haya dominio el sitio responde `noindex` y `Disallow: /`. Va a: Proyecto 8.
- **El piso de 28 px del serif** como regla de `packages/secciones` (ver arriba). Va a: PAQ.
- La verificación de punta a punta se hizo con el contenido de referencia y no tipeado en el panel, y Lighthouse con 9 de los 10 perfumes activos (D61). Va a: Con el catálogo real, antes de publicar (P8).
- La captura de Slow 3G con cuadro de inicio de la tarea 17 mostraba el póster por una espera de Playwright (D61 lo explica); la viñeta «Probado a mano» de D60 cita números de una corrida sin registro en disco, y la corrección de D60 remite a un informe fuera de git (los números que valen están en el README, en «Lo verificado»). Va a: DOCS.
- `tareas.md` lista solo dos de los cuatro «a confirmar» de D60 (el README tiene los cuatro); la tabla de D61 corta los nombres de los tests con «...»; `tareas.md` tiene una nota del paso 1 de la tarea 8 a mitad de frase, casillas de las tareas 3 y 5 que no dicen lo hecho y un Step 2 tachado sin RED de integración (declarado); `diseño.md` dice todavía `esGenerada` (`:684-685`) y «Opcional.» (`:223-224`); la cuenta del RED de la tarea 16 en su informe no coincide; secciones ocultas no vistas en un borrador del panel. Va a: DOCS.
- D55 dice que los campos del formulario quedaron «oscurecidos» y el de Noche se aclaró; D62 no dice que el fallo de `git check-ignore` también aparece en la corrida de R16 (se corrigen con notas nuevas en `decisiones.md`). Va a: Hecho en este cierre, como nota al final de `decisiones.md`.
- El commit de la tarea 4 lleva el prefijo `feat(cms):` en vez de `feat:`, y los endpoints de contenido, vista previa y vista en vivo del brief de esa tarea quedaron sin tocar porque los cubre el test nuevo. Va a: DROP, descartado por la revisión final.
### El entorno local

1. **La base:** `docker compose -f apps/cms/docker-compose.yml up -d` (Postgres en `localhost:5432`).
2. **Las migraciones:** `pnpm --filter @axs/cms migrate`, con `DATABASE_URI` y `PAYLOAD_SECRET` en el entorno. Son ocho y van después de las del 4 y el 4b: productos, medios, género y familia, catálogo, secciones (valores y bloques), el molde y las paletas, y la nota de la pasarela (`20261227_174309_decants_pasarela_nota`, la última). Cada `down()` se niega, sin cambiar nada, si hay datos que se perderían.
3. **La carga:** `pnpm --filter @axs/cms cms:seed` carga Sabrina, los sitios de muestra, Casa Benítez y el sitio de decants. **Con la carpeta provisoria** `.superpowers/sdd/decants/fotos-provisorias/` (fuera de git, con su `catalogo.json` y las fotos del fabricante) carga los diez perfumes con sus fotos marcadas como ilustrativas; **sin ella** carga el contenido de muestra con las fotos de respaldo.
4. **`-- --forzar`:** con `NODE_ENV=production` el seed se niega y sale con 1; para una base de verificación con el CMS de producción se pide a propósito: `NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar`.
5. **El sitio:** `pnpm --filter @axs/decants build` (empieza por `verificar.mjs`) y `next start` en el puerto **3105**. Para que la vista previa ande en local, el CMS en `http://localhost:3101` con `URL_BASE_DE_VISTA_PREVIA=http://127.0.0.1:3105` y `PAYLOAD_SERVER_URL=http://localhost:3101`, y el sitio en `http://127.0.0.1:3105` (otro nombre de host) con `CMS_URL=http://localhost:3101` y `URL_DEL_PANEL=http://localhost:3101` (D59 y `sites/perfumerias/decants/PRODUCT.md`).
6. **El orden:** el CMS sale antes que los sitios. El sitio prerrenderiza la portada al construir y lee el contenido al arrancar, así que sin el CMS arriba el build falla.

### Decisiones que esperan a Fabricio

Una línea por cada entrada de `decisiones.md` marcada «a confirmar por Fabricio» (D7 a D63, con D28 y cada parte de D62 y D63), más las tres sueltas que la ejecución dejó para él. Siguen en pie hasta que las responda.

- **D7:** la regla de las fotos con IA (hoy «ilustrativas»): solo como foto 1 de un producto, siempre marcadas, nunca de prueba ni junto al número de botella, y el sitio no se publica con una sin marcar.
- **D8:** la foto generada es un frasco sin etiqueta ni marca, en el mismo estudio para los diez.
- **D9:** la regla de D7 vale para toda la plataforma y toda sección que dibuja la foto de un producto.
- **D11:** el catálogo compartido se extiende (filtros, ficha, ocultar lo que no tiene precio) y no se copia en una sección exclusiva.
- **D13:** cambiar el número de botella pide cambiar la foto de prueba.
- **D14:** género y familia pasan a opcionales (desde D36, solo en el molde de decants).
- **D16:** la clave del molde y el slug son neutros: `decants`.
- **D17:** «Qué es un decant» es obligatoria y va segunda.
- **D19:** qué secciones del catálogo entran al molde.
- **D20:** el umbral de los filtros (los filtros mismos los decidió Fabricio).
- **D21:** las palabras prohibidas van en el `PRODUCT.md` y no en el panel.
- **D22:** una presentación sin precio no se ve en este sitio (y desde D54, en todo el sitio, acotado por molde); cómo se aplica es propuesta.
- **D23:** sin foto real de prueba no se muestra el número de botella.
- **D24:** la ficha no tiene dirección propia (queda como pregunta abierta).
- **D26:** la forma de los combos (que nazcan ocultos lo decidió Fabricio).
- **D27:** los valores de la paleta `decantsBotella` y las secciones sin invertir (los colores los decidió Fabricio).
- **D28:** una segunda paleta oscura: su línea dice «a confirmar», pero la resolvió Fabricio en D37 (`decantsNoche` entra); se lista para que el recuento sea completo.
- **D30:** el logotipo se dibuja con el nombre y la gota va en verde (`ofreceLogo` es propuesta).
- **D31:** el video filmado entra en la pasarela con cuatro ajustes (el cuadro de inicio es propuesta).
- **D32:** la portada pide una foto real para publicar.
- **D33:** el catálogo real se carga en el panel y no en el repo.
- **D35:** las fotos provisorias son del fabricante y solo van en la vista previa local.
- **D38:** la vista previa local usa los diez perfumes del brief desde un archivo fuera de git.
- **D39:** las fotos del fabricante se cargan marcadas como ilustrativas.
- **D40:** las fotos generadas de Acosta y Casa Benítez se marcan.
- **D41:** el límite de 5 segundos de la pasarela se mantiene con el video filmado.
- **D42:** la marca es «foto ilustrativa» y no «generada con IA».
- **D46:** el mensaje de la vuelta atrás de la migración de género y familia («elegilos a mano antes de revertir»).
- **D50:** el orden de la ficha de grilla queda como hoy.
- **D51:** con foto de prueba, la foto 1 lleva solo la leyenda corta; el detalle sale solo sin prueba.
- **D53:** la carpeta propia en los tests de la carga y, del orquestador, que la marca se ponga solo al crear.
- **D54:** D22 vale para todo el sitio en los moldes que lo declaran; el aviso de `leerBorrador.ts`; la etiqueta «frasco de 100 ml».
- **D55:** `campoBorde` cambia de valor para pasar la matriz de contraste (el molde no dibuja formulario).
- **D56:** los combos sin combos, el sitio antes que los perfumes en la carga, los inactivos y el valor «Nombre del negocio».
- **D57:** el descriptor, los radios y el ícono de la aplicación.
- **D58:** el diseño de las tres secciones, el fondo alterno de «Cómo pedir», y los dos desvíos (sin leyenda ilustrativa en esas secciones; solo se dibuja la foto del primer combo).
- **D59:** las dos excepciones del serif (el logotipo y el título de la portada de más de 40 caracteres), el filete de la ficha y no tocar el botón flotante.
- **D60 (1):** la nota de la pasarela la edita el cliente y no solo Axs.
- **D60 (2):** la versión estática de la pasarela muestra siempre el póster y no el cuadro de inicio.
- **D60 (3):** las duraciones de la sección 18 en las herramientas de decants, con el mínimo de 1,5 s del tramo central.
- **D60 (4):** la verificación del material como guardia del build (hoy dentro de `build`; ver la corrección).
- **D61 (1):** el nombre «4c» del proyecto en el roadmap.
- **D61 (2):** la redacción de la regla de la leyenda en `docs/anti-ia-principios.md`.
- **D61 (3):** hacer el recorrido del titular por la API y no por cada formulario.
- **D61 (4):** no tocar el peso del sitio en esta rama.
- **Corrección a D60 y D68:** mover la guardia de `prebuild` a `build` aunque la causa que dio la revisión no se reprodujo.
- **D62 (1):** `disableDuplicate` en las fotos (la otra salida era que la copia heredara la marca).
- **D62 (2):** una nota de la pasarela de solo espacios no llega al sitio ni como texto.
- **D63:** es una compilación [Propuesta] de DP1 a DP13: no suma decisiones nuevas, pero repite tres que esperan a Fabricio (DP12, la pasarela diferida; DP13, la etiqueta «frasco de 100 ml» y el sitio antes que los perfumes; DP4, la descripción sin «Opcional.»), que ya están en D54, D56 y D46.

Sueltas que no tienen entrada propia de «a confirmar»:

- D48: dónde va la leyenda en la pasarela (después del precio).
- T2: que `es_ilustrativa` admita nulo (diseño 6.5).
- T11: «no guarda dos ni cuatro pasos» (hoy «no se publica»).
