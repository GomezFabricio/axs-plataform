# Tareas — Pasarela de reels en el sitio de Sabrina

**Cambio:** `2026-12-feat-sabrina-pasarela-reels`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes el `README.md` y `decisiones.md` de esta carpeta, y `CLAUDE.md`.

**Objetivo:** el sitio de Sabrina muestra sus reels de a uno, en una sección nueva, con videos
que se cargan desde el panel.

**Arquitectura:** una colección `videos` en el CMS, separada de `medios` y con las mismas reglas
de aislamiento. Un bloque `reels` en el global `sitio-sabrina`, que el endpoint público entrega
como parte del DTO. Un componente nuevo en el sitio que lo dibuja.

**Stack:** Payload 3.93.0 sobre PostgreSQL, Next 16, Zod, Framer Motion, Vitest.

**Diseño:** `README.md` y `decisiones.md` de esta carpeta.

## Restricciones globales

- pnpm, nunca npm. **No se suma ninguna dependencia.**
- TypeScript estricto. Identificadores en español sin tildes ni ñ: `camelCase` para variables y
  funciones, `PascalCase` para tipos y componentes, `UPPER_SNAKE_CASE` para constantes.
- CERO em-dash en el contenido visible. El contenido visible llega del CMS, no se escribe en el
  componente (los textos de botones y los nombres accesibles sí son del componente).
- Test primero en todo lo del CMS. Cada test nuevo se valida rompiendo a mano la regla que
  nombra, viéndolo fallar y restaurando. Una regla por ciclo. Los tests que editan o borran
  crean sus propios datos, o restauran lo que cambian dentro de un `try/finally`.
- Los tests describen comportamiento. `super_admin` y `tenant_editor` aparecen solo en
  `apps/cms/tests/soporte/fabricas.ts`.
- No se lee ningún archivo `.env`. Las variables que haga falta pasar van en la línea de comando.
- No se escribe en las bases `axs_cms` ni `axs_cms_baseline`, ni en `apps/cms/media`. No se tocan
  los contenedores `cms-postgres-1` (solo se usa), `axs-local-cms-1` ni `axs-local-sabrina-1`.
- Toda base de verificación se llama `axs_verif_*` y se borra al terminar.
- Las migraciones se generan con `payload migrate:create`. El archivo generado necesita un
  arreglo a mano: la importación de tipos pasa a `import type`. Se registran en
  `apps/cms/src/migrations/index.ts` y se regenera `apps/cms/src/payload-types.ts` con
  `payload generate:types`.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`.

## Foco de revisión

Entradas que el diseño implica y que hay que ver funcionar:

1. **Un enlace con un esquema peligroso** (`javascript:...`). El CMS lo rechaza y el sitio no lo
   dibuja. Tareas 2 y 3.
2. **Un sitio sin reels cargados**, o un CMS viejo que no manda la sección. El endpoint entrega
   la sección vacía, el DTO valida y el sitio no muestra nada. Tareas 2 y 3.
3. **Un video que no es MP4** (el MOV de un iPhone, un texto disfrazado). Se rechaza con 400 y no
   queda ni registro ni archivo. Tarea 1.
4. **El navegador no deja arrancar el video solo** (ahorro de batería, o la persona pidió menos
   movimiento). Se ve la portada con un botón de reproducir. Tareas 3 y 4.
5. **Borrar un video o una portada que el sitio usa.** Se rechaza con un mensaje en español y el
   archivo sigue en su lugar. Tarea 2.

---

### Task 1: Biblioteca de videos en el CMS

**Files:**
- Create: `apps/cms/src/collections/Videos.ts`
- Create: `apps/cms/src/collections/archivosDeClienta.ts`
- Modify: `apps/cms/src/collections/Medios.ts`
- Modify: `apps/cms/payload.config.ts`
- Create: `apps/cms/src/migrations/<fecha>_videos.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Create: `apps/cms/tests/soporte/archivos/clip.mp4`, `clip.mov`, `LEEME.md`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Test: `apps/cms/tests/integracion/videos.test.ts` (nuevo), `apps/cms/tests/integracion/medios.test.ts`

**Interfaces:**
- Produces: colección con slug `videos` y tipo `Video` en `payload-types.ts`. Campos: `nombre`
  (texto, obligatorio, título en el panel) y `clienta` (igual que en `medios`).
- Produces: `export const TIPOS_VIDEO_PERMITIDOS = ["video/mp4"]` en `Videos.ts`.
- Produces: en `fabricas.ts`,
  `videoDePrueba(opciones?: { formato?: "mp4" | "mov"; bytes?: number; nombre?: string; tipo?: string }): { nombre: string; tipo: string; contenido: Buffer }`
  y `subirVideo(clienta: Clienta, nombre?: string): Promise<Video>` (API local, sin control de
  acceso, como `subirMedio`).
- Produces: los archivos se guardan en `path.join(process.env["MEDIA_DIR"] || "media", "videos")`.

- [x] **Step 1: Archivos de muestra.** Generar con ffmpeg dos clips de un segundo, 64x114, sin
  audio: `clip.mp4` (H.264, `yuv420p`, `-movflags +faststart`) y `clip.mov` (contenedor MOV).
  Cada uno pesa pocos KB. `LEEME.md` guarda los dos comandos exactos. `videoDePrueba` los lee del
  disco; con `bytes` rellena el MP4 hasta ese tamaño con una caja `free` válida al final.

- [x] **Step 2: Tests de formatos y tamaño, en rojo.** Por HTTP, con
  `pedir("POST", "/api/videos", { como, archivo, campos: { nombre } })`. Cada rechazo comprueba
  también el efecto: no queda registro y no queda archivo.
  - `acepta un MP4 y guarda el archivo`: 201, `mimeType` `video/mp4`, el archivo existe en la
    carpeta de videos.
  - `rechaza un archivo de texto enviado como video/mp4`: 400.
  - `rechaza un MOV` y `rechaza un MOV aunque se declare como video/mp4`: 400.
  - `rechaza una foto PNG en la biblioteca de videos`: 400.
  - `rechaza un MP4 de 10.000.001 bytes`: 413. `acepta un MP4 de 9.999.000 bytes`: 201.
  - `rechaza la subida sin sesión`: 403.
  - En `medios.test.ts`: `rechaza un MP4 en la biblioteca de fotos`: 400.

- [x] **Step 3: Tests de entrega del archivo, en rojo.**
  - `sirve el archivo sin sesión con content-type video/mp4`: 200.
  - `entrega una parte del archivo cuando se pide un rango`: con `Range: bytes=0-99` responde
    206, `Content-Range: bytes 0-99/<tamaño>` y un cuerpo de 100 bytes.
  - `responde 416 a un rango que no existe`.

- [x] **Step 4: Tests de aislamiento, en rojo.** Con dos clientas y un video de cada una. Leer un
  video oculto da `NotFound`; editar o borrar da `Forbidden`.
  - `una editora no encuentra el video de otra clienta`, por id y en el listado.
  - `una editora no puede editar el video de otra clienta`: el `nombre` no cambia.
  - `una editora no puede borrar el video de otra clienta`: el registro y el archivo siguen.
  - `el video que sube una editora queda en su clienta aunque pida otra`.
  - `una editora no puede pasar un video a otra clienta`: la `clienta` no cambia.
  - `sin sesión no se puede editar ni borrar un video`: 403 y sin efecto.
  - `quien administra todas las clientas ve los videos de todas`.

- [x] **Step 5: Correr los tests nuevos y verlos fallar** porque la colección no existe.
  Run: `pnpm --filter @axs/cms exec vitest run tests/integracion/videos.test.ts`

- [x] **Step 6: Implementar.** `archivosDeClienta.ts` recibe lo que hoy `Medios.ts` tiene de
  aislamiento (el campo `clienta`, el hook que le asigna a la editora su propia clienta y las
  reglas de acceso), y las dos colecciones lo importan: ninguna regla queda escrita dos veces.
  `Medios.ts` conserva su comportamiento exacto. `Videos.ts` usa `mimeTypes:
  TIPOS_VIDEO_PERMITIDOS`, las mismas reglas de acceso que `medios` y
  `labels: { singular: "Video", plural: "Videos" }`. Se registra en `payload.config.ts`.

- [x] **Step 7: Migración.** Generarla con `payload migrate:create videos` contra una base
  `axs_verif_*` propia, aplicar el arreglo de `import type`, registrarla y regenerar los tipos.
  Borrar la base de verificación.

- [x] **Step 8: Suite completa en verde.** Run: `pnpm test`. Los 101 tests de antes siguen
  pasando sin haber cambiado ninguna de sus comprobaciones. Si algún test existente lista la
  carpeta de medios y ahora encuentra la subcarpeta `videos`, se ajusta para que compare solo
  archivos y se informa cuál fue.

- [x] **Step 9: Validar cada regla rompiéndola.** Un ciclo por regla, restaurando después: la
  lista de formatos, la lectura por clienta, la edición, el borrado, el hook que asigna la
  clienta y el control de la clienta al editar. Anotar qué tests fallaron en cada ciclo. Repetir
  un ciclo sobre `Medios.ts` para comprobar que mover las reglas no dejó sin vigilancia a las
  fotos.

- [x] **Step 10: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): biblioteca de videos con aislamiento por clienta`

**Hecho.** Commits `a80527d` y `bf24f17`. 120 tests. La revisión comparó las reglas de aislamiento de las fotos contra la versión anterior: son las mismas. Pidió un arreglo (un bloque de los tests copiado en dos archivos), ya resuelto y verificado.

---

### Task 2: El bloque de reels: panel, contrato, endpoint y carga inicial

**Files:**
- Modify: `packages/cms-client/src/esquemas.ts`, `tipos.ts`, `fixtures/sabrina.ts`
- Create: `sites/influencers/sabrina/public/assets/reel-1.mp4` a `reel-5.mp4` y `reel-1.jpg` a
  `reel-5.jpg`
- Modify: `sites/influencers/sabrina/public/assets/LEEME.md`
- Modify: `apps/cms/src/globals/SitioSabrina.ts`, `apps/cms/src/collections/Videos.ts`,
  `apps/cms/src/collections/Medios.ts` o `archivosDeClienta.ts`,
  `apps/cms/src/app/api/sitios/sabrina/route.ts`, `apps/cms/src/seed/sabrina.ts`
- Create: `apps/cms/src/migrations/<fecha>_seccion_reels.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Test: `apps/cms/tests/integracion/endpoint-sitio.test.ts`, `carga-inicial.test.ts`,
  `medios.test.ts`, `videos.test.ts`, `aislamiento.test.ts`

**Interfaces:**
- Consumes: de la tarea 1, la colección `videos`, `subirVideo` y `videoDePrueba`.
- Produces: en `esquemas.ts`,
  ```ts
  export const VideoSchema = z.object({ url: z.string() });
  export const ReelSchema = z.object({
    titulo: z.string(),
    descripcion: z.string(),
    video: VideoSchema,
    imagen: MedioSchema, // la portada
    enlace: z.string(),
  });
  export const SeccionReelsSchema = z.object({
    titulo: z.string(),
    copete: z.string(),
    reels: z.array(ReelSchema),
  });
  // en SitioSabrinaSchema:
  reels: SeccionReelsSchema.default({ titulo: "", copete: "", reels: [] }),
  ```
- Produces: en `tipos.ts`, los tipos `Video`, `Reel` y `SeccionReels`.
- Produces: en el global, el grupo `reels`, ubicado entre `pilares` y `pack`: `titulo` y `copete`
  (texto, no obligatorios) y la lista `reels` (`maxRows: 8`, no obligatoria) con `titulo`
  (obligatorio), `descripcion`, `video` (obligatorio), `imagen` (obligatorio) y `enlace`.

- [x] **Step 1: Contenido de ejemplo.** Generar con ffmpeg cinco clips de relleno: 720x1280, 6
  segundos, 24 cuadros por segundo, un degradé en movimiento lento (filtro `gradients`), H.264
  `yuv420p`, pista de audio en silencio (`anullsrc`, AAC), `-movflags +faststart`, menos de 1 MB
  cada uno. Pares de colores, en orden: `f3d9dd/d98ba0`, `fcf9f8/a8466a`, `d98ba0/6e4b3a`,
  `f3d9dd/8c6a55`, `a08573/f3d9dd`. La portada de cada uno es su primer cuadro en JPG. Los
  comandos exactos quedan en `LEEME.md`, que además dice que son de relleno.

- [x] **Step 2: Contrato y contenido de referencia.** Sumar los esquemas y los tipos, y el bloque
  al fixture con este contenido:
  - `titulo`: "Mi contenido, en movimiento"
  - `copete`: "Algunos de los reels que más disfruté hacer, para marcas, encuentros y días comunes."
  - Reels (título, descripción):
    1. "La Tarde Creativa, edición Florecer". "Una tarde entera de mesas, flores y emprendedoras, contada en quince segundos."
    2. "Un sábado de feria en la costanera". "Recorrí los puestos del Movimiento Emprendedor y me traje más de lo que pensaba."
    3. "Detrás de un pack de contenido". "Lo que no se ve: la luz, las pruebas y las tomas que quedaron afuera."
    4. "Coffee Date de marzo". "Doce mujeres, una mesa larga y muchas ideas dando vueltas."
    5. "Tres looks para el otoño formoseño". "Prendas livianas, porque acá el otoño dura poco."
  - En cada reel: `video: { url: "/assets/reel-N.mp4" }`,
    `imagen: { url: "/assets/reel-N.jpg", textoAlternativo: "Portada del reel: <título>" }` y
    `enlace: "https://instagram.com/sabrinabaezj"`.

- [x] **Step 3: Tests del endpoint y del contrato, en rojo.**
  - La comparación completa contra el contenido de referencia sigue siendo una sola igualdad. Los
    ayudantes del test dejan de lado la `url` de los videos igual que la de las fotos.
  - `entrega cada video del sitio desde el CMS como video/mp4`: la URL termina con el nombre del
    archivo de referencia, su origen es el del CMS, y pedirla da 200 con `content-type`
    `video/mp4`.
  - `un sitio sin reels cargados entrega la sección vacía`: con el bloque sin datos, la respuesta
    trae `reels` igual a `{ titulo: "", copete: "", reels: [] }` y valida contra el esquema.
  - `un contenido sin la sección de reels sigue siendo válido`: el contenido de referencia sin la
    clave `reels` pasa `SitioSabrinaSchema.parse` y queda con la sección vacía.

- [x] **Step 4: Tests de las reglas del bloque, en rojo.** Cada rechazo comprueba que el
  contenido quedó igual.
  - `rechaza un reel cuyo enlace no empieza con https://`, con `it.each` sobre
    `"javascript:alert(1)"`, `"http://instagram.com/x"` e `"instagram.com/x"`: `ValidationError`
    con `path` `reels.reels.0.enlace`.
  - `acepta un reel sin enlace`.
  - `no se pueden cargar más de 8 reels`: `ValidationError`.
  - `quien administra todas las clientas no puede poner en un reel el video de otra clienta`:
    `ValidationError` con `path` `reels.reels.0.video`. Y su control: con un video de la clienta
    del sitio se guarda.
  - En `videos.test.ts`: `no borra un video que el sitio está usando` (400, mensaje en español,
    el registro y el archivo siguen) y `borra un video que no está en uso`.
  - En `medios.test.ts`: el test de las fotos en uso pasa a esperar 12 referencias y 10 archivos.
  - En `carga-inicial.test.ts`: correr la carga dos veces no cambia nada, y deja 5 videos.

- [x] **Step 5: Implementar.**
  - `SitioSabrina.ts`: `campoVideo` (subida a `videos`, obligatorio, con el mismo filtro por
    clienta que `campoImagen`), la portada como `{ ...campoImagen, label: "Portada" }` con su
    descripción, y `enlace` con una validación que acepta vacío o un texto que empieza con
    `https://` y es una URL válida. Mensaje: "El enlace tiene que empezar con https://".
  - La función que busca si un archivo está en uso recibe el nombre del campo. `medios` busca
    `imagen` y `videos` busca `video`. Se reutiliza la misma función, no se escribe otra.
  - `route.ts`: el bloque `reels` en el DTO. Lo que falte se entrega como texto vacío o lista
    vacía.
  - `seed/sabrina.ts`: sube los cinco videos sin duplicar en una segunda corrida, igual que hace
    con las fotos, y llena el bloque. El `nombre` de cada video es el título de su reel.
  - El comentario de cabecera de `SitioSabrina.ts` pasa de 13 a 14 bloques.

- [x] **Step 6: Migración**, igual que en la tarea 1: `payload migrate:create seccion_reels`.

- [x] **Step 7: Suite completa en verde.** Run: `pnpm test`.

- [x] **Step 8: Validar cada regla rompiéndola**, un ciclo por regla: la validación del enlace,
  el filtro del video por clienta, el tope de 8, la protección de borrado del video, el valor por
  defecto del esquema y los valores vacíos del endpoint.

- [x] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): bloque de reels en el sitio de Sabrina`

**Hecho.** Commit `139fdad`. 132 tests. La revisión aprobó sin pedir arreglos: la validación del enlace solo deja pasar `https://`, la protección de borrado de las fotos es la misma de antes y la vuelta atrás de la migración deshace exactamente lo que aplica.

---

### Task 3: La sección en el sitio

**Files:**
- Create: `sites/influencers/sabrina/PRODUCT.md`
- Create: `sites/influencers/sabrina/components/Reels.tsx`
- Create: `sites/influencers/sabrina/components/PasarelaReels.tsx`
- Create: `sites/influencers/sabrina/lib/reels.ts`
- Modify: `sites/influencers/sabrina/app/page.tsx`

**Interfaces:**
- Consumes: `SeccionReels` y `Reel` de `@axs/cms-client`.
- Produces: `export function Reels({ reels }: { reels: SeccionReels })`, componente de servidor
  que no dibuja nada si `reels.reels` está vacío. `PasarelaReels` es el componente de cliente.
- Produces: en `lib/reels.ts`, `indiceCircular(actual: number, paso: 1 | -1, total: number): number`
  y `esEnlaceSeguro(url: string): boolean` (verdadero solo si empieza con `https://`).

- [x] **Step 1: Contexto de diseño.** Escribir `PRODUCT.md` a partir de
  `docs/PRD-DEFINITIVO-sabrina.md` y `docs/anti-ia-principios.md`, sin inventar nada que esos
  documentos no digan. Registro: marca.

- [x] **Step 2: Estructura y contenido.** `<section id="reels">` entre `Pilares` y `Pack`. Título
  y copete de la sección arriba. Un reel visible por vez: el video vertical (`aspect-ratio:
  9/16`, alto máximo cercano a 82svh en escritorio y 74svh en celular) y, fuera del video, el
  título en la tipografía serif, la descripción y el enlace "Ver en Instagram". El enlace se
  dibuja solo si `esEnlaceSeguro`, con `target="_blank"` y `rel="noopener noreferrer"`. En
  escritorio el texto va al lado; hasta 860px de ancho va debajo. Estilos en línea con las
  variables de `app/globals.css`, como el resto de los componentes.

- [x] **Step 3: Navegación.** Botones de anterior y siguiente de 44px como mínimo, con nombres
  accesibles "Reel anterior" y "Reel siguiente". Flechas izquierda y derecha del teclado cuando
  el foco está dentro de la sección. Deslizar con el dedo en horizontal, sin bloquear el scroll
  vertical (`touch-action: pan-y`). Después del último vuelve al primero. Una fila de botones
  finos marca la posición, cada uno con el nombre "Ver reel N de M" y `aria-current` en el
  activo. Un texto oculto con `aria-live="polite"` anuncia "Reel N de M: título".

- [x] **Step 4: Reproducción.** `<video>` con `muted`, `playsInline`, `loop`, `poster` y sin
  `controls`. Solo el clip activo se reproduce, y solo mientras la sección está en pantalla
  (`IntersectionObserver` o `useInView`, nunca un listener de scroll). Al salir de pantalla o
  cambiar de reel, el que estaba se pausa. Los clips no activos usan `preload="none"`. Un botón
  de sonido con `aria-pressed`; lo que la persona eligió se mantiene al cambiar de reel.

- [x] **Step 5: Versión estática.** Con `prefers-reduced-motion`, o si `play()` es rechazado por
  el navegador, no hay reproducción automática: se ve la portada con un botón "Reproducir". El
  cambio de reel es instantáneo.

- [x] **Step 6: Movimiento.** El paso de un reel a otro anima solo `transform` y `opacity`, con
  la curva `--ease-suave` y no más de 500 ms. Sin rebote. Comprobar la regla de no repetir la
  misma familia de layout con las secciones vecinas, y decir en el informe qué se encontró.

- [x] **Step 7: Verificar.** `pnpm typecheck`, `pnpm lint` y el build del sitio
  (`pnpm sabrina:build`) contra un CMS con la carga inicial. Revisar la sección en un navegador
  a 1440px y a 390px de ancho, con capturas.

- [x] **Step 8: Commit.** `feat(sabrina): pasarela de reels`

**Hecho.** Commits `4fbfe7d` y `e4c8ca6`. La revisión encontró dos defectos, ya corregidos y verificados: con el modo de menos movimiento el video no se pausaba al salir de pantalla, y el botón flotante de WhatsApp tapaba el control de sonido en pantallas de notebook. Se sumó un botón de pausa, que el plan no pedía: un video que arranca solo y se repite tiene que poder pausarse.

---

### Task 4: Verificación de punta a punta

**Files:** ninguno del repo, salvo arreglos que la verificación destape.

- [x] **Step 1: Migraciones sobre una copia con contenido.** Copiar `axs_cms` a una base
  `axs_verif_*` con `pg_dump`, pasarla a historial de migraciones con la receta del cierre de
  `2026-11-chore-actualizar-dependencias`, y aplicar, revertir y volver a aplicar las dos
  migraciones nuevas. El contenido que ya estaba queda igual, y el endpoint entrega la sección
  de reels vacía.

- [x] **Step 2: La imagen Docker del CMS.** Construirla en un proyecto de compose aparte, con
  una carpeta de medios propia. Subir un video por la API, comprobar que el archivo queda en
  `media/videos`, que sobrevive a recrear el contenedor y que se entrega con 206 a un pedido por
  rango.

- [x] **Step 3: La sección en el navegador**, con el CMS y el sitio en modo producción y la
  carga inicial hecha, a 1440px y a 390px:
  - arranca sola y sin sonido al entrar en pantalla, y se pausa al salir;
  - siguiente, anterior, teclado y deslizar;
  - nunca hay dos videos reproduciéndose;
  - el botón de sonido;
  - con `prefers-reduced-motion`, la portada y el botón de reproducir;
  - con `play()` rechazado, lo mismo;
  - sin reels cargados, la sección no está;
  - un reel sin enlace no muestra "Ver en Instagram";
  - sin errores en la consola.

- [x] **Step 4: Desmontar** todo lo creado y comprobar que el entorno quedó como estaba.

**Hecho.** Los tres pasos de verificación pasaron. Durante el desmontaje Docker Desktop se cayó por un error propio; se volvió a levantar y se comprobó que el entorno quedó como estaba. Encontró dos detalles menores que van a la tanda final (D14 de `decisiones.md`).

---

## Cierre

- [x] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia:
  57 reglas, 45 detectadas. Sin críticos, cuatro importantes (D15).
- [x] Una sola tanda de arreglos (commits `52390d4`, `b40ce7e` y `4486a82`, 152 tests) y una
  segunda revisión limitada a esa tanda.
- [x] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido y los
  pasos para el entorno local.
- [x] `docs/arquitectura/overview.md` y ADR-002 al día (14 bloques, la colección `videos`).
- [ ] Subir la rama, abrir el PR y mirar la primera corrida del CI. Decisión de Fabricio.
