# Rediseño de los sitios de muestra y de decants

- **Tipo:** feat
- **Estado:** en curso (tareas 1 a 17 hechas y revisadas, la 18 es este cierre; faltan la revisión de la rama completa y la juntura con cobros)
- **Áreas:** `sites/perfumerias/decants`, `sites/genericos`, `apps/cms/src/seed`, `packages/secciones`, se quita `sites/perfumerias/casa-benitez`

## Qué

1. Se quita el sitio de demostración Casa Benítez. Quedan cuatro sitios: Rocío (genérico de marca personal), Sabrina (a medida de marca personal), Perfumería Acosta (genérico de perfumes) y decants (a medida de perfumes).
2. Los sitios de muestra y decants se ven con fotos reales: bancos de fotos con licencia libre para ambientes y personas, y fotos del fabricante para los frascos (solo para mirar en local, nunca se publican).
3. Una pasada de diseño por sitio, con dirección visual propia, tipografías que no sean las genéricas ni las típicas de IA, y la guía de `modern-web-guidance` para la parte técnica. Cada dirección se aprueba como maqueta antes del código.
4. Decants suma una sección de lujo que no necesita video: una entrada animada por scroll con las fotos de los frascos. Cuando exista el rodaje, la pasarela con video toma su lugar.

## Por qué

Fabricio, el 2026-12-28: «Usa imagenes reales descargadas de intenert para los sitios, porque sin imagenes es dificil entenderlo. Tambien pasalas por el modern skill, usa fuentes que no sean genericas ni tipicas de inteligencia artificial. Haz que el sitio de decants tenga la seccion de lujo. […] Solo necesitamos 4 sitios, 2 de marca personal y dos de perfumes. Una de cada generico y 2 personalizadas». Y sobre Casa Benítez: «si, quitá casa benitez y dejá decants».

Decants, tal como quedó en el PR #10, reusa casi todas las secciones genéricas del molde de perfumerías con otra paleta: no se distingue de un sitio genérico.

## Alcance

Sabrina conserva su diseño y sus fuentes (Cormorant Garamond y Mulish, de su marca); solo recibe lo que la pasada técnica encuentre. Cobros (proyecto 5) sigue en su propia rama, que todavía tiene Casa Benítez: al juntar las ramas hay que resolver lo que dice D6.

## Cierre

Lo que sigue lo escribió la tarea 18 (los documentos) a partir del registro de la ejecución y de los informes de cada tarea. Todo lo
que dice «se midió» o «pasa» está en el expediente: la tabla y las medidas, en `decisiones.md` D27 y sus notas.

### Qué quedó hecho

- **Casa Benítez se quitó** (D1 y D4) y sus dos secciones de lujo pasaron al molde de decants. Quedan cuatro sitios: Rocío, Sabrina,
  Perfumería Acosta y decants.
- **Decants con la dirección A, la v5 de la maqueta** (D5, D7 y D8): banda verde de estudio en la portada y en la sección de lujo,
  Piazzolla y Archivo (D24), nombre provisorio «Decants» y ninguna leyenda de imagen ilustrativa.
- **Cuatro variantes nuevas:** `portada.giro`, `pasarelaDeProductos.giros`, `catalogo.vitrina` (con su ficha y la pirámide olfativa) y
  `enlaces.conFoto`. La foto del decant en el producto (`imagenDelDecant`) y cinco migraciones, fechadas en la juntura con cobros y
  el alta (D12 y D30): `20261229_063105_rediseno_productos`, `20261229_065427_rediseno_valores`, `20261229_073647_rediseno_portada`,
  `20261229_081710_rediseno_secciones` y `20261229_121654_rediseno_contador` (antes, `20261228_053105`, `_055427`, `_063647`,
  `_071710` y `_111654`).
- **El material de giro** (D17 y D26): cinco giros de Higgsfield reencodados, 40 archivos, fuera de git (ADR-007), con sus
  herramientas de armado y verificación.
- **Los documentos** de esta tarea: este cierre, D28, `overview.md`, la nota del ADR-007, el README de `packages/secciones`, la línea
  de decants de `CLAUDE.md` y el expediente del proyecto 7 (`2027-01-feat-sitio-de-axs/`, D54), que usaba Casa Benítez como ejemplo del
  plan a medida y ahora usa decants (D6). `PRODUCT.md` de decants ya quedó alineado en las tareas 14 y 16 (D7, `lujo:traer`).
- Los commits van de `9075a83` (D8) a `0ee3860` (ronda 1 de la tarea 17), más el de esta tarea.

### Lo verificado

- **Suite completa**, corrida sola al cerrar la tarea 17: 5115 tests (`cms-client` 264, `secciones` 927, CMS 3270, genéricos 212,
  Sabrina 166, decants 276), exit 0, sin «Errors» ni «Unhandled» y sin caídas por tiempo; `pnpm typecheck` y `pnpm lint` limpios. La
  ronda 1 de la tarea 17 (`0ee3860`) corrió solo lo enfocado: `secciones` 934 y decants 276, sus `typecheck` y `pnpm lint`.
- **Sabrina y Acosta «Pasa»**, a 1440 y a 390, con `compararCapturas.mjs --veredicto` contra `db28d98`: idénticas píxel a píxel, primero
  con el código de la tarea 16 y otra vez después de los arreglos de la tarea 17. Antes, la comparación de Sabrina contra `9075a83` dio
  «Pasa» al cerrar la fase de datos (tarea 4) y la de secciones (tarea 12, ruido de 0 píxeles). `acosta-sin-cambios.test.ts` está en
  verde dentro de la suite. La ronda 1 de la tarea 17 no repitió la comparación: solo tocó el lujo, que Sabrina no importa.
- **Lighthouse en modo celular** (`lighthouse@13.7.0`, la portada con su video, build final): con estrangulamiento simulado, LCP 2,71 s,
  TBT 7 ms, CLS 0,014, 2,73 MB, rendimiento 0,96 y accesibilidad 1,00; en real, LCP 3,05 s, CLS 0,0001, 1,59 MB (sin video: la conexión
  emulada es lenta), rendimiento 0,91 y accesibilidad 1,00. El elemento del LCP es el cuadro de inicio, no el video, con un solo video
  pedido en la primera pantalla, y el LCP es mejor que el de D61 del sitio de decants (4,7 s simulado y 3,3 s real).
- **La tabla de D27:** cada estado de la maqueta v5 contra el sitio armado, en Chromium a 1440 y 390 (la portada a los 2,4 s, los cinco
  tramos del lujo, el catálogo con el puntero sobre el 9pm y las fichas del 9pm, del Amber Oud y del Hawas Ice, la del 9pm bajada hasta
  la botella). Sin desborde horizontal, sin raya larga, la consola sin errores; todas las diferencias aceptadas llevan su porqué.
- **Los defectos que solo aparecían en el navegador se arreglaron, cada uno con su test:** la tarjeta de la vitrina con borde de opción,
  la foto de «Escribinos.» que nunca se acercaba (una constante de un archivo `"use client"` en un componente de servidor), la espera de
  400 ms antes de dar fuente a un giro (M2), el foco que volvía a «Ver la ficha» (N1), entrar por `/#catalogo` 4122 px corrido (M5) y,
  en la ronda 1, una dirección mal escrita (`/#%E0%A4%A`) que tiraba el sitio entero.
- **Quince reglas rotas a propósito** sobre una copia, una por vez: la suite notó las quince (foto del decant ajena, guardia de borrar,
  material y producto de Axs, énfasis, fotos ilustrativas, DP15, cada `down()`, la pausa compartida, el giro fuera de pantalla, la
  fuente con menos movimiento y la dirección sin perfume).
- **Comportamientos (Chromium):** con menos movimiento y con `sin-animacion`, cero pedidos de `.mp4` y `.webm` al recorrer la página y
  la página idéntica píxel a píxel; con 3g emulado y con ahorro de datos, la pista sin video; sin JavaScript, la fila quieta y la
  vitrina; Escape cierra la ficha y limpia la dirección, y entrar por `#perfume/<ancla>` abre la ficha con la página arriba.
- **Los pendientes de navegador de las tareas 7, 9, 11, 12 y 16**, recorridos en Chromium: el índice abierto en el celular (N2), el
  texto sobre el índice en notebooks bajas, la contención del scroll de la ficha, el `overflow` de los ancestros de `view()`, el
  empalme y el fundido del bucle y la costura del Amber Oud.
- **Los giros reales pasan el verificador** sin tocar sus presupuestos (H.264 sin audio con `+faststart`, 10,32 s, unos 2,07 Mb/s a
  1080); los cinco van de ida y vuelta porque ninguno empalma su último cuadro con el primero (D26).

### Lo no verificado

- **Safari/WebKit.** No se pudo: `playwright-core` no es dependencia del repositorio y Safari tiene apagada la automatización remota.
  Para probarlo hay que prender **«Permitir automatización remota»** en el menú Desarrollo de Safari; con eso los scripts de
  comportamientos se pasan a WebDriver. Quedan sin mirar el traspaso del foco cuando un tramo pasa a `inert`, el ancla tras la
  hidratación (M5) y la contención del scroll de la ficha (m6).
- **Firefox.** Ningún informe de la ejecución registra una prueba en Firefox.
- **El panel en un navegador real** con el filtro de variantes por molde (D13), que solo se probó con tests.
- **El detector de impeccable sobre una dirección:** pide `puppeteer`; se corrió sobre las carpetas de código y dio `[]`.
- **En un teléfono real:** no se probó.
- **La revisión de la rama completa con las reglas afectadas rotas** y la tanda única de arreglos (ver los pendientes de abajo).

### Lo que se difirió

Son los menores del registro que siguen abiertos, agrupados.

- **Juntura con cobros (D6 y D12).** Las cinco migraciones llevan fecha provisoria: al juntar hay que fijar su fecha después de
  la última migración de cobros en el árbol junto (el 2026-12-28 es `20261228_201500_pedidos_de_arrepentimiento`, y cobros sigue
  sumando), renombrar cada una de las cinco (el `.ts`, el `.json`, `index.ts`, los imports de `tandaDeMigraciones.ts`, cada
  constante `NOMBRE` y las listas de los tests de migraciones), renombrar su fila en `payload_migrations` de toda base que ya las
  aplicó, listar los seis lugares que la migración de la tarea 1 renombra, poner las negativas del rediseño primero en `NEGATIVAS`, regenerar `payload-types.ts` y sumar las listas de
  los tests de migraciones de las dos ramas. Los comentarios de `mudanza-de-contenido` y `migracion-marca-personal` dan una razón
  falsa para listar la migración de productos (esas pruebas no revierten `_productos`), y la columna de la foto del decant se
  comprueba dos veces (`tandaDeMigraciones.ts:283`). El plan del proyecto 7 sigue nombrando rutas de cobros.
- **Restos de Casa Benítez.** Un prefijo de `asegurarProductos` sin uso (`seed/muestra.ts:232`); unos 40 comentarios «Copiado de
  casa-benitez» con rutas borradas; el test que bajaba y subía la nota de la pasarela se borró en vez de pasarlo a decants; la Titular
  de decants ve los dos bloques de lujo y recibe 403 al agregarlos (conforme a D18).
- **Cobertura de tests.** Sin test del temporizador de la fuente al desmontar; la guarda de `"use client"` no ve `export * from`,
  `import * as` ni `default`, y un nombre como `UI` se marcaría por error; ningún test fija `aria-hidden` ni `currentColor` con
  `icono="soloWhatsApp"`; `LAS_ULTIMAS` de `migracion-rediseno-secciones.test.ts` no cubre la negativa del contador, y no hay test
  de «sin filtros, sin contador»; sin test de «Atrás» del usuario cuando la ficha no abrió con su propio `back`; sin test del efecto de
  `avisos.ts` en la vitrina y la pasarela; los tests de animación están atados a la sangría del CSS; el test de la migración de las
  variantes no tuvo RED propio y su comentario describe mal lo que suelta el tramo; el test de la tarea 2 quita `giro` con un texto fijo.
- **Código y CSS.** Un molde que lista `portada` sin la variante `giro` puede declarar `material.portada` sin error, también uno
  genérico (`moldes.ts:1574`); `[hidden]` solo le gana a la regla `:where` del archivo del giro; el giro escribe una ref durante el
  render (`VideoDelGiro.tsx:198`); `sizes` fijo en 20vw en la fila de cinco (M7) y sin `srcset` en los enlaces con foto; la hoja de
  `conFoto` depende de la regla `sin-animacion` de la hoja del sitio (falta un comentario o un test); `pruebas/lujo/pagina.tsx` no
  recibe las variables `--estudio*`; el docblock de `molde.ts` dice que la primera variante es la de partida.
- **Diferencias medidas con la maqueta, aceptadas.** Botones de 15 px y 600 contra 1,0625rem y 580; el botón de «Escribinos» de 58 px
  contra 66 px; «Sin resultados» por el tope de 24 caracteres; el menú dice «Los perfumes» (D23); los márgenes finos de los pares más
  justos de la paleta Botella.
- **El panel.** No avisa que la medida del frasco cerrado se reconoce por su posición (la tercera); no avisa que un título largo hace
  caer el menú de la cabecera (D23); `esIlustrativa` cambió su descripción en Medios para todos los clientes y
  `lugaresDondeSeUsaLaFoto` devuelve `[]` para una foto usada en las secciones de decants sin que su nombre lo diga; el botón flotante
  cambia solo de línea en un caso (menor 3 de la tarea 14, con los menores 5, 8, 9 y 10 de esa revisión).
- **La ficha.** Entrar directo por `#perfume/x` devuelve el foco, con `preventScroll`, a una tarjeta fuera de pantalla; una dirección
  escrita a mano con una ficha abierta; dos vitrinas en una página (m3). Un mínimo de 150 KB a 720 podría rechazar un bucle muy quieto
  y comprimido (D17 dice cómo bajarlo). Falta medir en el Lighthouse simulado los cuadros de inicio de los otros cuatro perfumes.

### Para armar el entorno local

Nada de esto está en git (ADR-007, D35 del sitio de decants):

1. **La carpeta provisoria.** `.superpowers/sdd/rediseno/decants-provisorio/` de la copia principal (`axs-plataform`): `catalogo.json`,
   `piramides.json`, `fuentes.md` y las fotos (`<slug>.webp`, `<slug>-decant.webp`, `que-es.webp` y `contacto.webp`). Desde otra copia
   del repositorio la carga se corre con `CARPETA_PROVISORIA_DE_DECANTS=<ruta absoluta>`; una ruta que no existe o sin `catalogo.json`
   frena `cms:seed` antes de conectarse (D26).
2. **El material de los giros.** `.superpowers/sdd/rediseno/material-decants/<clave>/`, cinco carpetas de ocho archivos. Se trae con
   `pnpm --filter @axs/decants lujo:traer <carpeta>`, que copia a `sites/perfumerias/decants/public/lujo/` solo si cada suma coincide con
   `lib/lujo/material.sha256`. **Sin esto `pnpm build` se frena** (`verificar.mjs`) y `dev`/`start` dan 404 en los videos sin avisar.
3. **La carga.** `pnpm --filter @axs/cms cms:seed` sobre una base descartable `axs_verif_*` (nunca `axs_cms`), con
   `CARPETA_PROVISORIA_DE_DECANTS` si hace falta; para las bases de verificación, los comandos de Payload con `NODE_ENV=test`, porque
   sin eso `cms:seed` deja la fila `dev` en `payload_migrations` y el `migrate` siguiente pregunta por pérdida de datos.
4. **Los puertos.** CMS en 3101 y decants en 3105 (`CMS_URL=http://localhost:3101`), con `next start`; para probar la vista previa del
   panel el sitio va por `127.0.0.1` (`PRODUCT.md`, «La vista previa en local»). Los puertos 3110 y 3111, con la base
   `axs_verif_vista_decants`, son la vista previa que dejó la tarea 16: los apaga quien la pidió, junto con su base y su carpeta de medios.
5. **Cuidado al comparar Sabrina.** `next/font/google` baja las fuentes en cada build y Google sirvió dos tandas distintas de Mulish:
   la base y la rama se arman en el mismo momento y se comparan las sumas de `.next/static/media` antes de leer un veredicto. Y se
   despliega el CMS antes que los sitios que leen `ancla`, que es una clave obligatoria del contrato (D15).

### Decisiones a confirmar por Fabricio

- **D23, los títulos del menú.** El menú usa el título de cada sección: «Los perfumes» donde la maqueta dice «Perfumes», y se oculta si
  los títulos suman más de 36 caracteres. La alternativa es un rótulo corto por sección, con un campo y una migración.
- **D24, la cabecera.** Es clara y opaca (el fondo del sitio, entero) y no al 94 % con desenfoque como la maqueta, y cambia de color
  según lo que tiene justo debajo, con una línea de 1 px bajo la cabecera.
- **D26, la carga.** El énfasis «antes» de la portada y «Pirámide según Fragrantica.» (decisiones de contenido tomadas de la v5), y
  la leyenda de la plantilla de «Qué es» que se queda. El número de botella `B07` del 9pm que traía esta carga se quitó (D29): ningún
  sitio muestra ya el número.
- **D28, el bucle de ida y vuelta de los giros.** Ninguno de los cinco empalma, así que cada giro invierte su sentido cada unos 5 s.
  Alternativas: (b) frenar cerca de la vuelta, (c) un fundido, (d) regenerar los giros en Higgsfield con el último cuadro igual al
  primero, que cuesta créditos y no se gasta sin preguntar.
- **`imagenDePrueba`.** La ficha de la vitrina no muestra la foto de prueba (DP5, la maqueta no la usa); `PRODUCT.md` lo dice y queda
  a confirmar. Si se quiere, se suma.
- **La medida del frasco cerrado por posición.** La tercera medida se reconoce como el frasco; un campo propio pediría una migración
  (D25).
- **Las claves de material.** D4 las dejó provisorias, a confirmar; D16 las reemplazó por las de los cinco giros (los slugs de los
  perfumes, DP18). «Escenario» en el panel de decants ya lo confirmó Fabricio (D10).
- **DP14** la reemplaza D8: no hay leyendas de imagen ilustrativa en ninguna sección de decants.
- **Capturas.** Las de las tareas 8 a 12, 14 y 15 están en el scratchpad de la sesión de cada tarea (un reinicio las borra) y las de la
  17 en `.superpowers/sdd/capturas/decants/rediseno/tarea-17/`; Fabricio las aprueba o pide cambios.

### Pendiente de decisión: `payload-types.ts`

`apps/cms/src/payload-types.ts` está modificado y sin commitear en la copia `axs-rediseno`, desde antes de la tarea 17: parece un
reordenamiento de `generate:types`. No se descarta ni se commitea; se decide en la revisión final (los tests del CMS lo regeneran, y
en la juntura con cobros se regenera de todas formas).
