# ADR-007: El material de las secciones de lujo vive fuera del CMS y de git, con un manifiesto en el sitio

**Fecha:** 2026-12-21
**Estado:** aceptado. Las decisiones que Fabricio todavía tiene que confirmar están al final.
**Nota del 2026-12-28:** se quitó Casa Benítez; la decisión sigue igual y hoy la usa el sitio de decants (nota al final).
**Cambio origen:** `2027-01-feat-molde-perfumerias`
**Extiende a:** ADR-005 (las secciones de lujo son bloques del sitio como las demás; lo que no entra en el CMS es su
material).

## Contexto

Las secciones de lujo del plan a medida (sección 2.4 de `docs/modelo-de-negocio.md`) son la pasarela de productos
(video por tramos: entrada, giro y salida de cada producto) y el producto estrella (una secuencia de cuadros que avanza
con el scroll). Las arma Axs; el cliente las muestra, las mueve y edita sus textos y sus productos.

Su material son clips MP4 en dos tamaños, pósters WebP y, para el producto estrella, 120 cuadros grandes y 90 chicos.
Son unos 30 MB por demo y cientos de archivos. Lo produce Axs con IA a partir de fotos de los frascos, y cada clip se
rehace varias veces hasta que sale parejo.

El CMS acepta fotos y videos MP4 de hasta 10 MB, uno por uno, con una lista cerrada de formatos que es la única barrera
contra archivos no válidos (overview, «Formatos de archivo»). Una secuencia de cuadros no es una foto de la biblioteca
del cliente: no tiene texto alternativo propio, no se elige en un formulario y no la edita el cliente.

## Decisión

1. **El material no entra al CMS.** El bloque guarda una **clave de material** (texto de hasta 60 caracteres), no un
   archivo. La clave tiene que estar en la lista del molde del sitio para ese tipo de sección (`Molde.material`,
   `MATERIAL_DE_LUJO_CASA_BENITEZ` en `packages/cms-client/src/catalogo/casaBenitez/`): en cada guardado, también en
   un borrador, una clave que no está da `Ese material no existe para este sitio.`. Es texto y no un tipo enumerado
   para que sumar un producto al lujo (un extra pago) no pida una migración.

2. **El material no entra a git.** Vive en una carpeta compartida de Axs y se copia a
   `sites/perfumerias/casa-benitez/public/lujo/`, que está en `.gitignore`, con
   `pnpm --filter @axs/casa-benitez lujo:traer <carpeta>`. El repo guarda dos cosas: el manifiesto
   (`lib/lujo/manifiesto.ts`, `ManifiestoDeLujo`, una entrada por clave con las rutas relativas a `/lujo/`) y las
   sumas de control (`lib/lujo/material.sha256`). `pruebas/lujo/armarManifiesto.mjs` los escribe solo si el material
   cumple los nombres, la cantidad de cuadros, los tamaños, las duraciones y los presupuestos de peso; `traer.mjs`
   verifica todas las sumas antes de copiar y, con una que no coincide, no copia nada.

3. **El build verifica el material.** `pruebas/lujo/verificar.mjs` es el primer paso del script `build` del sitio (`node pruebas/lujo/verificar.mjs && next build`): cada archivo de
   `material.sha256` tiene que estar en `public/lujo/` con su suma, o el build no sigue. Cada ruta del manifiesto lleva
   los primeros 12 caracteres de su suma (`?v=...`) y se sirve con una regla de caché de un año (`immutable`) por
   archivo, sin comodines: un archivo rehecho tiene otra dirección, y una dirección que el manifiesto no nombra no
   tiene ninguna regla.

4. **Sin material, la sección es estática.** `debeSerEstatica` (`packages/secciones/src/lujo/estatica.ts`, pura y
   probada) elige la versión estática si el dispositivo pide menos movimiento, si el estilo del sitio es
   `sin-animacion`, con ahorro de datos, con una conexión lenta o si no hay material para la clave; el componente le
   suma una espera de 4 segundos. La versión estática dibuja las fotos de los productos que llegan del CMS. Un sitio
   funciona igual sin el material, y así funciona hoy Casa Benítez: el manifiesto y las sumas están vacíos hasta que
   Axs produzca el material (tarea 14 del 4b).

5. **El lujo nunca llega a un molde genérico, por construcción.** Las secciones salen por su propia entrada,
   `@axs/secciones/lujo`, fuera de `src/index.ts` y de `REGISTRO_DE_CATALOGO`, y un sitio a medida las registra con
   `crearRegistroDeLujo(manifiesto)`. Del lado del CMS, `armarMolde` falla si un molde genérico lista una sección de
   lujo, y la regla 1 de cada guardado no deja sumarla a un sitio de un molde genérico, tampoco a Axs. Del lado de la
   aplicación genérica, `sinLujo.test.ts` falla si algún archivo suyo importa esa entrada o si su registro tiene un
   tipo de lujo.

6. **Axs arma, el cliente muestra.** Sumar o quitar una sección de lujo y cambiar sus diapositivas, su producto y su
   material piden `clientas.editar` (acceso de campo y la regla `soloAxsSumaOQuitaElLujo`, que corre también con
   `overrideAccess`). Una persona del cliente con el perfil Titular la oculta y la mueve (200), no cambia sus
   diapositivas (la respuesta es 200 y quedan como estaban) ni la quita (403). Restaurar una versión no borra lo que
   armó Axs.

## Alternativas consideradas

- **Fuera del CMS y de git, con manifiesto y sumas en el repo** (elegida). El repo no crece con cada clip rehecho, el
  build no sale con un material distinto del que dice el manifiesto y la caché de un año es segura. A cambio, hay un
  paso más para levantar el sitio con material (`lujo:traer`) y el almacenamiento de producción queda para el
  proyecto 8.
- **En git.** Simple, pero cada versión de cada clip queda para siempre en la historia del repo.
- **En el CMS, como videos y fotos del cliente.** Pediría subir el tope de 10 MB y sumar formatos a la lista que es la
  única barrera contra archivos no válidos, que es justo lo que el modelo pide hacer con cuidado. Además una secuencia
  son cientos de archivos que nadie elige en un formulario, y el cliente no edita el material.
- **Video con transparencia en lugar de un fondo horneado.** Dejaría ver la paleta detrás del frasco, pero el vidrio no
  se recorta limpio y hacen falta dos formatos. El material lleva el fondo del estudio y se trata como una foto de borde
  a borde, con el texto siempre afuera.

## Consecuencias

- Sumar un producto al lujo de un sitio es producir su material, sumar su clave a la lista del molde y volver a armar
  el manifiesto. No hay migración.
- Un sitio a medida con lujo tiene su propio material y su propio manifiesto; dos sitios no comparten una clave.
- Desplegar un sitio con lujo pide traer el material antes del build. El `Dockerfile` corre el `build`, que empieza por la verificación, así que un
  build sin el material que dice el manifiesto falla en lugar de salir con direcciones envenenadas.
- La prueba del material que pide el modelo (la etiqueta no se deforma, el dorso no se inventa, los clips quedan
  parejos) se mide con el material real. Hasta entonces las secciones de lujo se construyen y se muestran en su versión
  estática, y se ofrecen en el lanzamiento solo si la prueba pasa.
- El peso de la página con material se mide con Lighthouse cuando exista el material; la verificación del 4b midió la
  demo en su versión estática.

## Decisiones que Fabricio todavía tiene que confirmar

Las tomó Axs por delegación del 2026-12-17. Entre paréntesis, la decisión del expediente
(`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/decisiones.md`).

- La división de quién edita qué en las secciones de lujo (D18) y el segundo mensaje de la regla
  (`Solo Axs cambia los productos y el material de una sección de lujo.`, D62).
- El fondo horneado en lugar de la transparencia (D20) y el encuadre cuadrado único (D25).
- Que el material viva fuera de git (D24).
- Que el lujo se ofrezca en el lanzamiento solo si pasa la prueba (D26).
- Que la pasarela no gire sin fin: lo que arranca solo dura 5 segundos o menos y se pausa en el póster (D64).
- El tope de memoria del producto estrella (40 cuadros decodificados) y que la espera de 4 segundos cuente desde que la
  sección entra al margen de carga (D66).

## Nota del 2026-12-28: sin Casa Benítez, el lujo es del sitio de decants

El texto de arriba se escribió con Casa Benítez, la demo a medida de una perfumería, y no se reescribe. Ese sitio se quitó
(`docs/auditoria/cambios/2027-01-feat-rediseno-de-sitios/`, D1 y D4): ya no existen `sites/perfumerias/casa-benitez/`,
su molde ni `MATERIAL_DE_LUJO_CASA_BENITEZ`. Las decisiones valen igual, con estos nombres:

- Las claves de material son las del molde de decants: `MATERIAL_DE_LUJO_DECANTS` en
  `packages/cms-client/src/catalogo/decants/material.ts`, provisorias hasta que se filme el material.
- El material se copia a `sites/perfumerias/decants/public/lujo/` con `pnpm --filter @axs/decants lujo:traer <carpeta>`,
  y el sitio guarda `lib/lujo/manifiesto.ts` y `lib/lujo/material.sha256`. Desde la tarea 16 del rediseño
  (`docs/auditoria/cambios/2027-01-feat-rediseno-de-sitios/`, D26) los dos nombran los cinco giros de Higgsfield (cinco claves, 40
  archivos), que usan la portada con giro y la pasarela de giros. La pasarela por tramos y el producto estrella siguen sin
  material y se dibujan en su versión estática, como hacía Casa Benítez.
- Las herramientas del sitio de decants arman solo el material de la pasarela: la secuencia del producto estrella no
  tiene todavía un script que la arme, así que el producto estrella de decants queda en su versión estática.
- El molde `casaBenitez` y sus dos paletas siguen como valores en la base (las migraciones no se editan), sin molde y
  sin uso.
