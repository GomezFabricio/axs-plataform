# Cierre del sitio de Axs

**Tipo:** fix · **Estado:** terminado, esperando el PR de Fabricio · **Rama:** `feat/cierre-sitio-de-axs`, sobre `feat/molde-comercios` (PR #15)

**Áreas afectadas:** `sites/axs`, `apps/cms` (bloques de la vidriera, semilla y una migración), `packages/cms-client`,
`sites/genericos` (una foto de la muestra de comercios y las fotos de las muestras de Rocío y Acosta).

## Qué

Cierra lo que el expediente `2027-01-feat-sitio-de-axs` dejó diferido y que no depende de nadie de afuera:

- los Minor de la revisión final de la rama (M1, M2, M4, M6; M3 como comprobación a mano; M5 con su decisión);
- los textos de la maqueta aprobada que no tenían campo en el CMS (D87 a, D92 g, D114 k, D115 b);
- el `Dockerfile` del sitio sin copiar un archivo de la semilla para que compile;
- las capturas de los sitios de muestra que muestra la vidriera, sacadas de nuevo con las fotos actuales (la portada nueva de Tienda
  Costanera, D27 del molde de comercios) y la foto real de «Vení a probártelo»;
- las fotos reales de licencia libre de Rocío Villalba y Perfumería Acosta en lugar de los degradés de prueba (D7).

## Por qué

Fabricio, el 2027-01-01: «Si, subilo Y continua hasta terminar el sitio de axs».

## Fuera de alcance

Lo que depende de otros sigue en el `## Cierre` del expediente del sitio de Axs: los textos legales revisados por un abogado, los permisos
de Sabrina y de los dueños de decants, las fotos propias de cada clienta, el correo y el WhatsApp reales de Axs, el material del lujo subido
desde el panel real y todo lo del proyecto 8 (dominio, despliegue, mediciones contra el sitio publicado).

## Cierre

- **Capturas de las muestras:** `.superpowers/sdd/capturas/cierre/muestras/` (fuera de git). Es la carpeta que toma la carga de la semilla
  con `CARPETA_DE_CAPTURAS_DE_AXS`, **solo en una base que todavía no tiene esas capturas**: cada una se guarda con un nombre fijo
  (`sitio-de-axs-<nombre>`) y una base que ya tiene una del mismo nombre la reusa sin subir el archivo (`apps/cms/src/seed/muestra.ts`), y una
  vidriera ya publicada no se toca (D3 y tarea 3). Para cambiar las capturas de una base que ya las tiene: reemplazarlas desde el panel,
  o cargar la semilla en una base nueva. Salieron iguales a las anteriores, porque no muestran la portada ni el local de Costanera (D6).
- **Fotos de Rocío y Acosta (D7):** commit `0ade40c`. 33 fotos de Unsplash en `sites/genericos/public/muestrario/` con su `FUENTES.md`. Las capturas
  de marca personal y perfumes de esa carpeta se sacaron de nuevo con ellas y ninguna muestra un degradé. Diferido: las tres fotos de «estilo
  de vida» de Rocío no tienen sección en el molde.
- **Verificado por tarea:**
  - Tarea 1 (`4938fd1`, `3588b35`): toda ruta fuera de `/alta` y `/vista-previa` lleva `frame-ancestors 'none'` y el token ya no sale en el registro.
    Con `next start` (3122) una sola política por ruta; la regla por tramo, con `next dev` (3106): `/altair` con una, `/alta` y `/vista-previa?token=x` con la del proxy (D10).
  - Tarea 2 (`35f0ddf`): el muestrario cambia de captura sin demora con menos movimiento; M4 ya estaba resuelto en D114 (e) (D4).
  - Tarea 3 (`1406251`): volver a cargar la semilla no toca una vidriera con una versión publicada (sus secciones, su borrador ni sus versiones) y lo dice en el registro.
  - Tarea 4 (`2a0f61a`): la garantía, la nota de los extras y los cierres de `/planes` y `/a-medida` llegan del CMS. La migración sube (22 columnas nulables)
    y baja con su negativa, y una vidriera cargada antes se dibuja igual que antes (D5).
  - Tarea 5 (`71eab40`): `pnpm --filter @axs/sitio-axs build` y `docker build` pasan sin el `COPY` de la semilla; `pnpm typecheck` sigue revisando `tests/`.
  - Tareas 6 y 6b (`1ee9111`, `0ade40c`, `7691f0e`): «Vení a probártelo» de Costanera, Rocío y Acosta con fotos reales de licencia libre y `FUENTES.md`; leyendas atadas a su foto (D7, D9).
  - Tarea 7 (`e479601`): el formulario de contacto sin JavaScript responde bien en Sabrina, decants y los genéricos (D8).
  - Ola final (`29970d8`, `3588b35`): un cierre de `/a-medida` sin botón deja el llamado de D108 después del lujo; un texto de solo espacios cuenta como vacío; el marco por tramo (D10).
- **Suite completa de la ola** (`pnpm test` desde la raíz, exit 0, sin «Errors» ni «Unhandled»): `@axs/cms-client` 504, `@axs/secciones` 977, `@axs/cms` 5779,
  `@axs/sitio-axs` 836 (5 omitidos que ya existían), genéricos 254, Sabrina 177, decants 283. `pnpm typecheck` y `pnpm lint` limpios en los cuatro paquetes.
- **Diferido (Minor de la revisión final que quedan):**
  - T1 M-3: `FUENTE_DEL_MARCO` se declara después de su primer `describe` en `configuracion.test.ts` (cosmético).
  - T3: falta un test de «publicado y después despublicado»; el criterio por `_sitios_v` lo cubre y la rotura a mano lo vio.
  - T3: el mensaje del registro («lo que se escribió en el panel») es cosmético.
  - T4 m4 a m6: «como antes» pone `null` en vez de sacar las claves (`cms-client` ya prueba que falten); un `finally` con `molde = 'sabrina'` copiado en el test de la tanda; ningún test fija que la semilla guarde la garantía, la nota y los cierres.
  - T6b m2, m4, m5: el texto alternativo se decide por `esIlustrativa` y no por la ruta; `FUENTES.md` se comprueba solo por el nombre del archivo; líneas de más de 150 caracteres.
  - N2: ninguna vista previa dibuja los cierres (dicho en D10).
  - N4: dos leyendas de Rocío (`packages/cms-client/src/fixtures/marcaPersonal.ts`, «Bañado La Estrella» y «Laguna Oca») nombran un lugar sobre una foto de banco, aunque la escena es verosímil; se corrigen como D9 si Fabricio quiere.
  - M5 (`dynamicParams`): pasa al proyecto 8 (D2). Las fotos de «estilo de vida» de Rocío no tienen sección en el molde (D7).

## A confirmar por Fabricio

- **La garantía de arrepentimiento en el inicio (D3):** «Tenés {plazo} desde tu primer pago para arrepentirte, sin explicar nada.» con su enlace
  «Cómo arrepentirte», visible en el inicio público. Muestra un derecho del cliente; se vacía desde el panel sin código si no la querés.
- **«Imagen ilustrativa» en los productos de Acosta (D7 / 6b):** las fotos de los productos de Acosta se repartieron por color y forma, no por producto, y
  llevan esa aclaración en el texto alternativo.
- **Las leyendas nuevas de las galerías de Rocío y Acosta (D9):** describen lo que muestra cada foto, sin nombrar un lugar que la foto no es.
- **`productos_notas_simples.nota` sigue `NOT NULL` en la base** aunque el código la trata como opcional: es una deriva del generador de
  migraciones que viene de antes (hallazgo de la tarea 4, fuera de alcance). Hoy no rompe nada porque el campo es `required: true` en
  `Productos.ts`; se arregla con una migración aparte cuando convenga.
