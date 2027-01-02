# Decisiones — Actualización de dependencias

**Cambio:** `2026-11-chore-actualizar-dependencias`

Registro append-only. Cada entrada: fecha, qué se decidió y por qué.

---

## D1 — Payload 3.93.0 y Next 16.4.6, juntos (2026-11-25)

Son las versiones más nuevas con al menos dos semanas de publicadas, sin avisos de seguridad
conocidos y dentro de la misma versión mayor. Suben en el mismo cambio.

**Por qué:** Payload 3.93.0 exige Next 16.3.3 o superior, así que no se puede subir uno sin el
otro. Los avisos críticos de Next se cierran recién en 16.4.1 y los moderados en 16.4.5; ninguna
16.2.x ni 16.3.x los cierra todos.

## D2 — Lo que arrastran otros paquetes se fuerza con `pnpm.overrides` (2026-11-25)

Para cada dependencia vulnerable que no se arregla al subir las directas se agrega una versión
forzada, exacta y con al menos dos semanas de publicada. Los dos forzados que ya había se
revisan: el de `undici` deja de hacer falta y el de `postcss` tenía un piso que ya es vulnerable.

**Por qué:** 62 de los 138 avisos están en paquetes que el repo no elige directamente, y el
paquete que los trae fija una versión vieja.

## D3 — Dos avisos se aceptan, declarados uno por uno (2026-11-25)

- `minimatch` (moderado): solo se arregla con un salto mayor, y lo trae el linter.
- `esbuild` bajo `@esbuild-kit` (moderado): lo trae `drizzle-kit`, que solo se usa para el
  atajo de esquema en desarrollo. Forzarlo salta de la 0.18 a la 0.25 y puede romper ese atajo.

Se declaran en `pnpm.auditConfig` con su identificador, para que `pnpm audit` pase y cualquier
aviso nuevo lo haga fallar.

**Por qué:** los dos son de herramientas de desarrollo, no llegan a producción, y arreglarlos
arriesga más de lo que protege. Declararlos por identificador es más honesto que bajar el nivel
de exigencia de la auditoría, que escondería también los avisos nuevos de esa gravedad.

## D4 — La migración se comprueba sobre una copia de la base con contenido (2026-11-25)

Además de la suite, la migración nueva se corre sobre una copia de la base de desarrollo y se
compara lo que devuelve el endpoint público antes y después.

**Por qué:** la suite arma bases vacías (D23 de `2026-11-test-cms-suite`). Una migración puede
funcionar en vacío y fallar o perder datos con contenido cargado.

## D5 — La base de desarrollo y los contenedores en marcha no se tocan (2026-11-25)

Las pruebas con Docker usan un proyecto de compose aparte, en otros puertos, contra la copia de
la base. Aplicar la migración a `axs_cms` y reconstruir los contenedores locales queda como un
comando documentado que corre Fabricio.

**Por qué:** es su entorno de trabajo y tiene datos que no se regeneran solos.

## D6 — La carga inicial indica quién opera al guardar el contenido (2026-11-25)

Con Payload 3.93.0 la carga inicial del sitio dejó de funcionar. Desde la 3.90.0, al guardar un
global por la API interna Payload valida el filtro de los campos de imagen con el control de
acceso encendido, porque la operación de globals no le pasa el indicador de "operación interna"
(las colecciones sí). Sin usuario, la regla que impide filtrar medios por clienta rechaza la
consulta.

La carga inicial ahora pasa un usuario de sistema al guardar el contenido. Está en una constante
con nombre dentro de `apps/cms/src/seed/sabrina.ts`, con el motivo explicado.

Se descartó parchear Payload por dentro: un parche propio sobre una dependencia crítica de
seguridad complica cada actualización. Se descartó crear una administradora real durante la
carga: cambia lo que la carga hace.

**Por qué importa para lo que sigue:** no es un problema de seguridad (el CMS rechaza algo
válido, no acepta nada indebido) y ninguna regla de acceso cambió. Pero toda operación interna
que guarde contenido sin usuario va a chocar con lo mismo. El alta automática de sitios
(proyecto 6) y el motor de permisos (proyecto 2) tienen que prever un actor de sistema. Sigue
igual en Payload 3.94.2; conviene revisarlo en cada actualización.

## D7 — Qué quedó forzado y qué se sacó (2026-11-25)

Quedaron 11 versiones forzadas, cada una para un aviso concreto que seguía abierto después de
subir las dependencias directas. Se quitaron las dos que había: la de `undici` (Payload 3.93.0
ya trae una versión sana) y la de `postcss` (ya no coincidía con nada). `baseline-browser-mapping`
va en 2.11.35 y no en 2.11.36, que todavía no cumplía las dos semanas.

La auditoría pasó de 140 avisos (9 críticos, 61 altos, 57 moderados, 13 bajos) a 2 moderados,
los dos de D3, declarados por identificador: `GHSA-67mh-4wv8-2f99` (esbuild) y
`GHSA-g3hv-75wg-m249` (minimatch).

**Por qué:** un forzado que no coincide con nada es ruido que después nadie se anima a sacar.

## D8 — La migración agrega una sola columna (2026-11-25)

La migración `20261125_150942_payload_3_90` agrega `usuarios.reset_password_requested_at`, que
admite vacío. No toca `medios`: el relevamiento había supuesto una segunda columna que no
existe. Se generó con el comando de Payload; el archivo que genera no carga en Node hasta que
la importación de tipos se marca como tal, y eso se corrigió a mano.

Probada sobre una copia de la base de desarrollo con contenido: aplicar, revertir y volver a
aplicar deja las mismas filas y el mismo contenido en las 21 tablas.

## D9 — La carga inicial no cargaba nada y avisaba éxito (2026-11-25)

`pnpm --filter @axs/cms cms:seed` terminaba con éxito sin hacer nada. El comando de Payload que corre el script
cierra el proceso apenas termina de leerlo, y `apps/cms/src/seed/index.ts` no esperaba a que la
carga terminara. Se corrigió para que espere.

Esto corrige un diagnóstico anterior: D8 de `2026-11-feat-cms-subida-imagenes` atribuía el
fallo a una herramienta que no funcionaba en Node 26. Estaba mal: la carga nunca llegaba a
correr. El comando de Payload funciona en Node 26 con la 3.93.0.

Comprobado sobre una base descartable: la primera corrida carga 1 clienta y 5 medios, la
segunda no cambia nada, y una corrida sin Postgres termina con error.

**Dato para tener presente:** fuera de producción, Payload crea la base si no existe. Un nombre
de base mal escrito no hace fallar la carga: crea una base nueva y carga ahí.

## D10 — Los rodeos del arnés de tests, revisados con Payload 3.93.0 (2026-11-25)

- **Cierre de conexiones (D11 de tests):** sigue haciendo falta. `destroy()` deja una conexión
  tomada. Se mantiene.
- **Error interno al superar el tope de subida (D17 y D24 de tests):** en macOS ya no aparece.
  La captura se mantiene, porque en el Linux del CI se había visto con otro mensaje y no se
  puede observar en local. La espera de ese test bajó de 10 segundos a 1: la captura queda
  activa durante todo el archivo, así que un error tardío se sigue detectando.
- **Alta de usuarios (D18 de tests):** igual que antes. Las dos defensas se evalúan por HTTP y
  cualquiera de las dos alcanza. Se corrigieron los comentarios de `Usuarios.ts`.
- **Dos tests nuevos** fijan las protecciones en las que se apoya D6: no se puede guardar el
  contenido sin usuario con el control de acceso encendido, y un anónimo no puede filtrar medios
  por clienta. La suite queda en 99.

## D11 — A los 17 días la auditoría volvió a fallar; segunda pasada (2026-12-12)

El 25 de noviembre la auditoría quedó limpia. El 12 de diciembre, sin haber tocado nada,
reporta 7 avisos nuevos, publicados en el medio: `cross-spawn` (1 crítico y 2 altos, solo
afectan a Windows), `ws` (alto), `dompurify` (alto y moderado) y `minimatch` (moderado). Ninguno
está en Payload ni en Next: todos vienen en dependencias arrastradas.

Se hace una segunda pasada de versiones forzadas antes de cerrar el cambio, con las mismas
reglas: versión exacta, con dos semanas de publicada, y el rango vulnerable como selector.

El aviso nuevo de `minimatch` se acepta igual que el anterior (D3): solo se arregla con un salto
de versión mayor y lo trae el linter. Se declara por su identificador.

Si el parche de algún aviso tiene menos de dos semanas de publicado, no se saltea la regla: se
anota cuál es y desde qué día se puede instalar.

**Por qué importa:** es exactamente para esto que la auditoría tiene que bloquear. Y muestra lo
que va a pasar seguido: un aviso nuevo en un paquete ajeno frena todos los PR hasta que se
actualice o se declare. Conviene revisar la auditoría cada dos semanas, no solo al tocar
dependencias.

## D12 — Segunda pasada cerrada: 13 versiones forzadas y 3 avisos aceptados (2026-12-13)

Quedaron forzados `cross-spawn` 7.1.1, `ws` 8.23.1 y `dompurify` 3.5.0 (este reemplaza al
forzado anterior, que ya era vulnerable). El aviso nuevo de `minimatch` se declaró por su
identificador, `GHSA-c859-jr93-m5j4`. `pnpm audit` sale limpio.

El parche de `cross-spawn` se había publicado el 28 de noviembre a las 23:09 UTC. El 12 de
diciembre a la tarde todavía no cumplía las dos semanas, así que el aviso quedó abierto unas
horas y se cerró recién cuando la regla lo permitió.

**Dato para tener presente:** la regla de las dos semanas cuenta horas y minutos, no días.

También se commitearon los dos `next-env.d.ts`, que Next 16.4.6 reescribe con una línea nueva.
Se versionan tal como los genera Next: el CI corre el chequeo de tipos antes de construir, y
sin ese archivo perdería las referencias de tipos de Next.

## D13 — El panel funciona con las versiones nuevas, probado en el navegador (2026-12-13)

Se probó el panel con sesión iniciada, en un navegador real, contra una copia de la base:
ingreso, editor de JSON, edición del contenido del sitio, selector de imágenes (muestra solo las
de esa clienta), subida de una imagen válida, rechazo de un SVG, borrado, bloqueo de borrar una
foto en uso con su mensaje en español, usuarios y salida. Los nueve chequeos pasaron.

El CMS no tiene ningún campo de texto enriquecido, así que la versión forzada de `happy-dom`
(que llega por el paquete de texto enriquecido de Payload) hoy no tiene dónde manifestarse.

Ningún error del navegador viene de la actualización. Hay uno de hidratación de React y un
ícono que no se encuentra, y los dos ya estaban en el despliegue anterior.

## D14 — El panel se ve sin estilos, y ya era así antes de este cambio (2026-12-13)

La prueba del panel mostró que el panel de administración se dibuja sin su hoja de estilos: el
logo ocupa toda la primera pantalla, los campos son los del navegador y el menú de tres puntos
de la vista de edición no se puede clicar. Todo funciona, pero es difícil de usar. Pasa igual
en el despliegue local anterior, con Payload 3.85.1.

Causa probable: el archivo de diseño del panel (`apps/cms/src/app/(payload)/layout.tsx`)
importa solo la base de estilos de Payload y no la hoja completa, que el paquete
`@payloadcms/next` publica aparte.

Se corrige en este mismo cambio, en un commit propio y comprobado en el navegador.

**Por qué acá y no aparte:** es un arreglo de una línea, lo encontró la verificación de este
cambio y es lo primero que ve una clienta. **Por qué nadie lo había visto:** los tests no abren
un navegador. Es el hueco que el cierre de los tests ya había dejado anotado.

## D15 — El filtro de imagen se prueba con quien puede leer todos los medios (2026-12-13)

La revisión final encontró un test que la actualización había dejado más débil. El test de "no
se puede poner una foto de otra clienta" seguía pasando aunque se rompiera el filtro del campo
de imagen. Se agregó un test que hace lo mismo como administradora de Axs.

**Por qué pasó:** hasta Payload 3.85 la validación buscaba los medios sin control de acceso, así
que solo decidía el filtro. Desde la 3.90 busca con el acceso de quien guarda, y a la editora ya
la frena su propia regla de lectura. Las dos defensas se tapaban. Para la administradora y para
la carga inicial, que leen todos los medios, el filtro es la única defensa.

**Por qué importa:** los proyectos 2 y 3 van a reescribir justo esa regla.

## D16 — Los avisos de `dompurify` quedan aceptados, no cerrados (2026-12-13)

Corrige lo que dicen D7 y D13. La versión forzada de `dompurify` deja limpia la auditoría, pero
no cambia el código que corre:

- El editor de JSON del panel (Monaco) trae su propia copia de ese saneador, en la versión
  3.2.7, y no usa el paquete que se fuerza.
- Además el panel no usa el Monaco instalado: lo descarga del servicio público jsDelivr al
  abrir un campo de JSON. Es comportamiento de Payload.

La exposición es baja. El único campo con ese editor es `theme` de `clientas`, que solo edita la
administradora de Axs, y no hay camino por el que contenido de terceros llegue a ese saneador.

El forzado se mantiene, porque refleja lo que se instala. Quitar esa copia del árbol de
dependencias exige instalar y probar; queda para la revisión quincenal.

**Dato para el proyecto de publicación:** el panel carga código desde un servicio externo. Hay
que tenerlo en cuenta al definir la política de contenido del sitio.

## D17 — Qué se hace cuando el parche de un aviso tiene menos de dos semanas (2026-12-13)

Con la auditoría bloqueando y la regla de las dos semanas, lo normal va a ser que un aviso y su
parche se publiquen el mismo día y todos los PR queden en rojo hasta 14 días. Un control que
pasa días en rojo se termina salteando. La regla queda así: [Propuesta, a confirmar por Fabricio]

1. El aviso se declara en `pnpm.auditConfig.ignoreGhsas` de forma temporal.
2. Se anota en el expediente del cambio en curso, o en este, con el día desde el que el parche
   se puede instalar.
3. Ese día se instala el parche y el aviso se saca de la lista.
4. `minimumReleaseAge` no se baja ni se quita.
5. Si el aviso es crítico y se puede explotar en producción, se evalúa exceptuar ese paquete de
   la regla. Lo decide Fabricio.

Al cierre de este cambio la lista tiene tres avisos, todos permanentes: `GHSA-67mh-4wv8-2f99`
(esbuild), `GHSA-g3hv-75wg-m249` y `GHSA-c859-jr93-m5j4` (minimatch). Próxima revisión de la
auditoría: 2026-12-27.

**Para mirar primero en esa revisión:** `ws` y `js-yaml` publicaron versiones nuevas en todas
sus ramas el 9 y el 6 de diciembre. Suele ser una corrección de seguridad, aunque hoy la
auditoría no reporta nada sobre ellos.

## D18 — Precisiones y lo que se deja como está (2026-12-13)

- **D3, sobre `esbuild`:** decía que no llega a producción. Lo preciso es que cuelga de una
  dependencia de producción, pero no entra en la imagen que se construye, y el aviso es sobre un
  servidor de desarrollo que acá no se levanta.
- **D14:** la causa quedó confirmada. Con la hoja completa, los estilos que baja el ingreso
  pasaron de 48 KB a 326 KB y el panel muestra su diseño.
- **README, riesgos:** el salto de versión mayor en una dependencia arrastrada es uno solo,
  `happy-dom`. El otro forzado que sale del rango de su dependiente es `dompurify`.
- **Se queda en Payload 3.93.0.** Al cierre, las 3.94.0 a 3.94.2 ya cumplen las dos semanas,
  pero no cierran ningún aviso abierto. Volver a subir sin motivo repetiría toda la verificación.
- **`@payloadcms/ui` sigue como dependencia directa**, aunque el panel ya no la importa. La van
  a usar los componentes propios del panel. Se corrigió el motivo en ADR-003 y en `stack.md`.
- **`next-env.d.ts`:** `pnpm dev` los vuelve a escribir, así que quedan modificados después de
  desarrollar. Ya pasaba antes. La alternativa es generarlos en el CI y dejar de versionarlos.
- **No hay regla para retirar una versión forzada.** Hoy la lista solo crece. Se revisa en la
  revisión quincenal.

## D19 — Aviso nuevo de `semver` (2026-12-15)

- **Qué pasó:** el 2026-12-15 se publicó GHSA-rfgr-cjwv-66j6 (expresión regular lenta en
  `semver`, moderado) y el job `auditoria` empezó a fallar en todos los PR, como prevé D11.
- **Por dónde entra:** dos copias arrastradas por `eslint-config-next`, solo en desarrollo:
  `semver` 7 por `is-bun-module` y `semver` 6 por `node-exports-info`.
- **Qué se hizo:** los parches, 7.8.6 y 6.3.2, se publicaron el 2026-11-02, así que ya cumplen
  las dos semanas de D17 y se instalan, no se ignoran. Se forzaron con dos entradas en
  `pnpm.overrides`, como los demás forzados de este expediente.
- **Por qué no `pnpm update`:** `pnpm update -r --depth Infinity semver` también movía `tslib`,
  `postcss`, `lib0` y otras dependencias arrastradas. El forzado toca solo `semver`.

## D20 — Avisos nuevos de `ws` y `js-yaml`, y más tiempo para el job de verificación (2027-01-01)

- **Qué pasó:** el job `auditoria` empezó a fallar en todos los PR, como prevé D11, por cinco
  avisos altos nuevos: cuatro de `ws` (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr,
  GHSA-8862-65x6-997w y GHSA-25qv-j4h4-x525, consumo de memoria y bloqueos al leer
  WebSocket; corregidos en 8.23.2 y 8.23.4) y uno de `js-yaml` (GHSA-2xrw-5p2q-h55j,
  consumo de recursos; corregido en 4.3.3).
- **Por dónde entran:** `ws` por `payload` y `happy-dom`; `js-yaml` por
  `@apidevtools/json-schema-ref-parser`, `@eslint/eslintrc` y `json-schema-to-typescript`.
- **Qué se hizo:** `ws` 8.23.4 se publicó el 2026-12-18 y `js-yaml` 4.3.3 el 2026-12-06, así
  que ya cumplen las dos semanas de D17 y se instalan, no se ignoran. Se subieron los dos
  forzados que ya existían en `pnpm.overrides` (`ws@>=8.0.0 <8.23.4` → 8.23.4 y
  `js-yaml@>=4.0.0 <4.3.3` → 4.3.3). El lockfile solo cambia en esos dos paquetes.
- **Tiempo del job `verificacion`:** pasa de 20 a 35 minutos. Con la suite de las ramas de
  arriba de la cadena (cobros, alta, sitio de Axs, molde de comercios) la corrida ya tardaba
  unos 16 minutos y en #15 y #16 GitHub la cortó a los 20, sin que fallara ninguna prueba.
- **Dónde va:** en esta rama, que es la de las dependencias y la primera con los forzados; de
  acá se pasa por merge a cada rama de arriba de la cadena.
