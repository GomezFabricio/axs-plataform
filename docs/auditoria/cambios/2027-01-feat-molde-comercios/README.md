# Molde de comercios

**Tipo:** feat
**Estado:** construido y verificado de punta a punta (2026-12-31, tareas 1 a 9), con la revisión de la rama completa hecha y su tanda
de arreglos (D25); faltan la segunda revisión, limitada a esa tanda, y el visto bueno de Fabricio (el `## Cierre`). Diseño aprobado
por Fabricio (D11) y plan aprobado (D12)
**Nivel de ceremonia:** Completo
**Estructural:** true (suma un molde genérico y un rubro, con su migración de valores; el producto
deja de exigir datos de perfume en los sitios de comercios)
**Rama:** `feat/molde-comercios`, desde `feat/sitio-de-axs` (`6a85092`, PR #14), porque toca los rubros
del sitio de Axs.
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (clave, molde, plantilla y productos de
ejemplo `comercios`; el sitio de Axs), `packages/cms-client/src/alta/`, `packages/secciones/src/catalogo/`
(la marca y los textos del producto), `apps/cms/src/collections/` (`Productos`, `Altas`, `Sitios`),
`apps/cms/src/globals/Parametros.ts`, `apps/cms/src/secciones/`, `apps/cms/src/altas/`,
`apps/cms/src/panel/`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`, `sites/genericos/`,
`sites/axs/`, `docs/arquitectura/overview.md`

**Autoridad:** Fabricio, el 2026-12-30 y el 2026-12-31 (ver `decisiones.md`, D1 a D3). Las decisiones de
producto que tomó el diseño llevan la marca `[a confirmar por Fabricio]`.

---

## Qué

Un tercer rubro del plan genérico, **comercios**, para cualquier comercio que vende productos u
ofrece servicios con precio: ropa, calzado, accesorios, barbería, regalería. Trae su molde, su
plantilla con productos de ejemplo, su lugar en el alta y su página en el sitio de Axs.

## Por qué

Fabricio, el 2026-12-30: perfumerías es demasiado nicho para ser uno de los dos rubros que muestra
el sitio de Axs. Cambiarle solo el nombre no alcanza: el producto está armado para perfumes (casa,
notas, familia olfativa, fotos del decant). Comercios es la vidriera de cualquier negocio y la base
sobre la que se monta el módulo de tienda (proyectos 10 a 13 de `docs/modelo-de-negocio.md`).

## Alcance

Entra: la clave y el molde `comercios`; el producto de un sitio de comercios sin datos de perfume y
con la marca opcional; la plantilla y sus productos de ejemplo; el alta; los sitios genéricos; el
sitio de Axs con comercios como rubro y perfumerías como un caso de comercios; la migración.

No entra: carrito, pago, stock, variantes, códigos de descuento y turnos (proyectos 10 a 13);
secciones nuevas; paletas nuevas; secciones de lujo. Perfumerías no cambia.

Diseño: `diseño.md`. Decisiones: `decisiones.md`.

---

## Cierre

Las nueve tareas del plan están hechas, en la rama `feat/molde-comercios` (de `23c9e0c` a `4e60914`, más los documentos y los
dos arreglos de la tarea 9), y también la revisión de la rama completa, con una sola tanda de arreglos (D25). Sin subir: push, PR y
merge los decide Fabricio.

### Lo verificado

- **Las suites sobre el código final**, después de la tanda de arreglos de la revisión de la rama (D25), que solo toca el CMS: el CMS
  5747 tests en 311 archivos, `cms-client` 500 y `secciones` 977, en verde, con `pnpm typecheck` y `pnpm lint` limpios. Las demás
  (el sitio de Axs 815, con 5 saltados que piden un build; la aplicación genérica 253, Sabrina 177 y decants 283) son de la corrida
  de la tarea 8: ni la tarea 9 ni la tanda tocaron lo que esos paquetes dibujan.
- **La revisión de la rama completa** (`6a85092..823f8f4`): ningún problema crítico; los dos importantes (un catálogo que Axs suma
  desde su espacio a un comercio llevaba «Se ven {n} perfumes» al sitio publicado y el rechazo de sus filtros decía «Familia
  olfativa»; el expediente sin cerrar) y los dos menores que pidió arreglar (el mensaje de la regla de los filtros y el orden de los
  rubros en «Nueva alta») están arreglados en D25, cada arreglo con su test visto en rojo y roto a mano.
- **Perfumes, decants y marca personal no cambian** (D22): el contenido publicado de Perfumería Acosta, decants, Sabrina y Rocío
  Villalba es el mismo antes y después, salvo los cuatro campos nuevos con los valores de hoy; el HTML de las portadas de Acosta,
  decants y Rocío es el mismo; las capturas de Acosta y de decants a 1440 y a 390 dan «Pasa.» con ruido cero; el panel del sitio de
  Acosta y el de decants se ve igual, y el del producto también, después del arreglo del título de «Presentaciones» (D24).
- **Las reglas rotas a propósito** (D23 y D24): catorce roturas, una por una; la suite notó las catorce (R11, después del test que
  sumó D24).
- **El panel de comercios en el navegador** (tarea 4), **el sitio de muestra de comercios** a 1440 y a 390 en sus cuatro paletas, con
  el WhatsApp de un producto con una sola opción (tarea 6) y **el sitio de Axs** con comercios, en el inicio, la página del rubro y el
  bloque de casos a 1440, 1080 y 390 (tarea 8). El bloque de casos se miró también con la paleta oscura (`axsNoche`) a 1440 y a 390
  (tarea 9): se lee bien sobre el fondo base, debajo de los ejemplos sobre el fondo alterno.
- **El inicio del sitio de Axs con los tres rubros ofrecidos** muestra Marca personal y Comercios, y no Perfumerías aparte
  (`sites/axs/tests/rubros.test.tsx`, «el inicio muestra Marca personal y Comercios, y no Perfumerías aparte», con las opciones del
  alta que abren los tres).
- **Las migraciones** se aplicaron, revirtieron y volvieron a aplicar sobre una base `axs_verif_comercios_*` (tarea 1), y una base
  nueva se migró y se cargó con `cms:seed -- --forzar` (tarea 9).

### Lo no verificado

- La segunda revisión, limitada a la tanda de arreglos de D25 (la despacha el controlador).
- El HTML y las capturas de Sabrina antes y después: se comparó su contenido publicado, que es lo que dibuja, y no su sitio.
- Rendimiento y accesibilidad medidos (Lighthouse) en el sitio de comercios: usa las mismas secciones que perfumes, no se midió aparte.

### Lo que queda abierto

Los dos problemas que encontró la verificación (el título de «Presentaciones» en el panel del producto y la comprobación propia del
`down()` de las columnas sin test) se arreglaron en D24.

- Los límites conocidos de D19 que siguen (D25 arregló el del catálogo): desde el espacio de Axs la categoría no se ve al crear un
  producto, y quedan los textos fijos de Payload en el panel de comercios («Agregar Presentación», el aviso de filas mínimas y la
  columna «Casa» de la lista de productos), diferidos y a confirmar por Fabricio.

### Lo diferido

- **La tienda, proyectos 10 a 13** de `docs/modelo-de-negocio.md`: carrito y pedido por WhatsApp, formas de entrega y bandeja de
  pedidos (10); códigos promocionales y descuentos (11); pago en el sitio con el Mercado Pago del negocio, y arrepentimiento (12); stock
  y variantes (13). Los turnos de un negocio de servicios (una barbería) tampoco entran.
- Los menores que dejaron las revisiones de cada tarea (están en el registro de la ejecución): dos hooks de producto que tiran uno tras
  otro (un producto sin marca y sin etiqueta ve un solo error), consultas de sitios repetidas por guardado y por lectura, separadores del mensaje de consulta que dejan puntuación colgando, ayudas de
  test copiadas entre archivos y comentarios largos. Ninguno cambia lo que ve un cliente.

### El entorno local

- Migrar antes de usar: `pnpm --filter @axs/cms migrate`, con `DATABASE_URI` y `PAYLOAD_SECRET` en la línea del comando. Suben
  `20261231_060619_comercios_valores` y `20261231_060620_comercios_columnas`.
- La carga inicial: `pnpm --filter @axs/cms cms:seed`; con `NODE_ENV=production` se niega salvo que se le pida
  `pnpm --filter @axs/cms cms:seed -- --forzar`. Carga Tienda Costanera después de los otros sitios de muestra.
- El CMS sale antes que los sitios: la aplicación genérica, decants y el sitio de Axs leen el contenido del CMS al construir y al
  servir.

### Antes de publicar, a mano en el sitio de Axs cargado en el CMS

Es contenido, no migración (diseño, 5.7). En este orden:

1. **Abrir comercios** en «Rubros abiertos» de los parámetros del alta. En una base que ya existe, la migración suma el valor pero el
   rubro nace cerrado.
2. **Cargar el rubro Comercios** en la sección de rubros del sitio de Axs: su frase, sus cuatro muestras, lo que trae, el ejemplo de
   Tienda Costanera y su SEO, como en la plantilla (`packages/cms-client/src/catalogo/axs/plantilla.ts`). Las muestras son las ocho
   capturas de comercios de la tarea 8, guardadas fuera de git en `.superpowers/sdd/capturas/comercios/8/muestras/`
   (`comercios-<paleta>-1440.jpg` y `-390.jpg`, de las paletas lapacho, bañado, laguna y noche): se suben a la biblioteca y se eligen
   en cada muestra. En el mismo paso se cambian los textos que nombran perfumerías como rubro principal, a los de la plantilla: el
   título del SEO («Axs · Sitios para marcas y comercios de Formosa»), la descripción del pie («Sitios para marcas personales y
   comercios de Formosa.»), el texto de la portada («Sitios para marcas personales y comercios de Formosa. Lo cambiás vos desde el
   celular y pagás por mes.») y el texto de los rubros («… Hoy hay dos rubros: marca personal y comercios.»).
3. **Recién después, marcar Perfumerías como caso de Comercios** («Es un caso de» en la fila de Perfumerías). Antes del paso 2 la
   regla lo rechaza: Comercios todavía no está en la sección.

### A confirmar por Fabricio

- Las capturas de las tareas 4 (el panel de comercios), 6 (el sitio de muestra y su muestrario), 8 (el sitio de Axs con comercios) y
  9 (el bloque de casos con la paleta oscura), en `.superpowers/sdd/capturas/comercios/`.
- **DP7**, la pareja tipográfica de comercios: Archivo y Libre Franklin.
- **DP8**, el negocio de muestra (Tienda Costanera) y los productos de ejemplo de la plantilla (D13).
- **El gusto de las fotos** de los productos de demostración (D16 y D17): tres son recortes de una misma foto de ropa doblada; la
  remera gris quedó como un primer plano de la tela, sin la prenda entera; la remera azul lleva una estampa de un barrio de Génova
  («BRE GÖI» en primer plano en las ocho muestras del sitio de Axs); la sandalia está sobre una alfombra.
- **La portada y las fotos del local de Tienda Costanera** son todavía los degradés de prueba del fixture.
- **D14**, el molde del sitio que nace en `req.context` mientras se crean sus productos de ejemplo.
- El mensaje del cambio de molde por la etiqueta, con «tiene/tienen» en lugar del `{quienes}` del plan (D18).
- Que los textos fijos de Payload en el panel de comercios («Agregar Presentación», el aviso de filas mínimas, la columna «Casa» de la
  lista de productos) queden para después de fusionar (D19 y D25).
- Las decisiones de diseño marcadas así: D4 (las paletas de marca personal), D5 (la categoría opcional), D6 (perfumerías como caso
  de comercios), D7 (tres rubros en el alta) y D8 (una tienda de ropa como ejemplo).
- **Que los proyectos 9 a 13 vayan antes de la publicación (8)** (`docs/modelo-de-negocio.md`, sección 9).
