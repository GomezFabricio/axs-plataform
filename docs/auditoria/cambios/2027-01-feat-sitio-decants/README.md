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

### Lo que no se verificó

- **Safari y un iPhone.** Todo se miró en Chromium (Playwright) y en el navegador del asistente; la pasarela sin la API de conexión (que Safari no tiene) se probó sola, pero no en Safari.
- **El video real.** Los clips de prueba pesan 5 KB: no prueban que el primer video no llegue en 4 s (lo cubre un test con tiempo falso), ni el cuadro de inicio sobre el material filmado.
- **Fotos reales.** Todo se vio con las fotos provisorias del fabricante o con las de respaldo; la composición de la ficha con la prueba a 390 px, el corte entre la leyenda y la prueba y las filas mezcladas de la grilla (con fotos marcadas y sin marcar) esperan las fotos reales.
- **Un navegador con otro ICU** y la conjunción de las notas simples («e» frente a «y») en el servidor.
- **La publicación** con dominio propio y la imagen de Docker: se probó `pnpm --filter @axs/decants build`, pero la imagen no se armó.
- **Las capturas de las tareas 2, 6 a 8 y 14 a 17**, que Fabricio todavía no aprobó.

### Lo diferido

- **La tarea 18 (el video de la apertura y la pasarela en el molde):** falta el material filmado. La tarea 17 dejó las herramientas, el registro, el cuadro de inicio y la nota; entra con el rodaje y cuando Fabricio decida las botellas (DP12).
- **La mudanza de la vista previa (D18):** el sitio copió por cuarta vez el código de la vista previa (Sabrina, la aplicación genérica, Casa Benítez y este) y D18 recomienda hacer aparte la mudanza que D36 del 4b dejó anotada.
- **Una dirección propia por perfume (D24):** hoy la ficha se abre sobre el catálogo y no tiene URL.
- **La publicación (proyecto 8):** dominio propio, despliegue, almacenamiento del material de lujo y la base de la vista previa por cliente. Mientras no haya dominio, el sitio responde `noindex` y `Disallow: /`.
- **El piso de 28 px del serif en `packages/secciones`:** los sitios de decants lo cumplen con reglas propias en su hoja de estilo; la solución de fondo es un piso en el paquete (`tamanoDelTitulo` y la cita), que cambia la tipografía de los demás sitios y obliga a compararlos. Quedan dos excepciones declaradas a confirmar (el logotipo y el título de la portada cuando pasa de 40 caracteres).
- **Lo menor de las revisiones, a arreglar después** (los informes tienen cada ítem con su línea): las claves nuevas del contrato sin valor por defecto para una respuesta en caché de antes de migrar; `unirLista` dibujado en el servidor; `lugaresDondeSeUsaLaFoto` sin acotar al cliente de la foto; el logotipo largo y el 404 por debajo de 28 px; el botón de error con forma de píldora; `.superpowers/` sin listar en `.gitignore` y `.dockerignore`; `es_ilustrativa` que admite nulo contra el diseño 6.5; y los diferidos de UX de la tarea 1 y de las tareas 6 a 8.

### El entorno local

1. **La base:** `docker compose -f apps/cms/docker-compose.yml up -d` (Postgres en `localhost:5432`).
2. **Las migraciones:** `pnpm --filter @axs/cms migrate`, con `DATABASE_URI` y `PAYLOAD_SECRET` en el entorno. Son ocho y van después de las del 4 y el 4b: productos, medios, género y familia, catálogo, secciones (valores y bloques), el molde y las paletas, y la nota de la pasarela (`20261227_174309_decants_pasarela_nota`, la última). Cada `down()` se niega, sin cambiar nada, si hay datos que se perderían.
3. **La carga:** `pnpm --filter @axs/cms cms:seed` carga Sabrina, los sitios de muestra, Casa Benítez y el sitio de decants. **Con la carpeta provisoria** `.superpowers/sdd/decants/fotos-provisorias/` (fuera de git, con su `catalogo.json` y las fotos del fabricante) carga los diez perfumes con sus fotos marcadas como ilustrativas; **sin ella** carga el contenido de muestra con las fotos de respaldo.
4. **`-- --forzar`:** con `NODE_ENV=production` el seed se niega y sale con 1; para una base de verificación con el CMS de producción se pide a propósito: `NODE_ENV=production pnpm --filter @axs/cms cms:seed -- --forzar`.
5. **El sitio:** `pnpm --filter @axs/decants build` (empieza por `verificar.mjs`) y `next start` en el puerto **3105**. Para que la vista previa ande en local, el CMS en `http://localhost:3101` con `URL_BASE_DE_VISTA_PREVIA=http://127.0.0.1:3105` y `PAYLOAD_SERVER_URL=http://localhost:3101`, y el sitio en `http://127.0.0.1:3105` (otro nombre de host) con `CMS_URL=http://localhost:3101` y `URL_DEL_PANEL=http://localhost:3101` (D59 y `sites/perfumerias/decants/PRODUCT.md`).
6. **El orden:** el CMS sale antes que los sitios. El sitio prerrenderiza la portada al construir y lee el contenido al arrancar, así que sin el CMS arriba el build falla.

### Decisiones que esperan a Fabricio

Todas las que llevan «a confirmar por Fabricio» en `decisiones.md`; quedan en pie hasta que las responda:

- **De la plataforma:** D7 a D9 (la regla de las fotos con IA, el frasco sin etiqueta, que valga para toda la plataforma), D11 (el catálogo compartido se extiende), D13 (cambiar de botella pide otra foto de prueba), D14 (género y familia opcionales) y D46 (el mensaje de la vuelta atrás de esa migración).
- **Del molde y del sitio:** D16 (clave `decants`), D17 («Qué es un decant» obligatoria y segunda), D19 (qué secciones entran), D20 (el umbral de los filtros), D21 (las palabras prohibidas en `PRODUCT.md`), D22 (una presentación sin precio no se ve, y desde D54 en todo el sitio), D23 (sin foto real de prueba no se muestra el número), D24 (la ficha sin dirección propia), D26 (la forma de los combos), D27 (los valores de la paleta Botella y las secciones sin invertir), D30 (el logotipo con el nombre y la gota verde), D31 (el video filmado, y el cuadro de inicio), D32 (la portada pide foto real), D33 (el catálogo real se carga desde el panel), D35 (las fotos provisorias del fabricante solo en la vista previa local), D38 a D42 (los diez perfumes del brief, las fotos marcadas, el límite de 5 s y «foto ilustrativa» y no «generada con IA»).
- **De las tareas:** D50 (el orden de la ficha con la prueba) y D51 (la leyenda de la foto 1 con prueba), D53 (la carpeta propia de los tests y la marca solo al crear), D54 (D22 en todo el sitio, el aviso de `leerBorrador.ts`, la etiqueta «frasco de 100 ml»), D55 (`campoBorde`, oscurecido para pasar la matriz de contraste), D56 (los combos sin combos, el sitio antes que los perfumes, los inactivos y el valor «Nombre del negocio»), D57 (el descriptor, los radios y el ícono), D58 (el diseño de las tres secciones, el fondo alterno de «Cómo pedir» y los dos desvíos: sin `LeyendaIlustrativa` en esas secciones y solo la foto del primer combo) y D59 (las dos excepciones del serif, el filete de la ficha y no tocar el botón flotante).
- **De D60, los cuatro a confirmar:** (1) la nota de la pasarela la edita el cliente y no solo Axs; (2) la versión estática muestra siempre el póster y no el cuadro de inicio; (3) las duraciones de la sección 18 en las herramientas de decants, con el mínimo de 1,5 s del tramo central; (4) la verificación del material como parte del build (hoy dentro de `build`, no un `prebuild`; ver la corrección a D60).
- **De D61 y D62:** el nombre «4c» del proyecto en el roadmap, la redacción de la regla de la leyenda en `docs/anti-ia-principios.md`, el recorrido del titular por la API, no tocar el peso aquí, y `disableDuplicate` en las fotos.
- **Sueltas que la ejecución dejó para él:** dónde va la leyenda en la pasarela (después del precio, D48), que `es_ilustrativa` admita nulo (diseño 6.5) y «no guarda dos ni cuatro pasos» (hoy «no se publica»).
