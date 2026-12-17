# Tareas: Biblioteca de secciones

**Cambio:** `2026-12-feat-biblioteca-de-secciones`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, y `CLAUDE.md`.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.

**Objetivo:** el contenido de cada sitio pasa a ser un documento de la colección `sitios`, con
una lista ordenada de secciones con variante, paleta, estilo de animación, bandera, SEO, borrador,
vista previa, publicación y versiones; el sitio de Sabrina se arma con esa lista sobre un paquete
de secciones compartido, y el público ve exactamente el mismo sitio.

**Arquitectura:** las claves (tipos, variantes, familias, paletas, estilos, íconos, moldes) viven
en `packages/cms-client/src/catalogo/`, junto al contrato Zod nuevo. El CMS define un bloque por
tipo en `apps/cms/src/secciones/`, la colección `sitios` con drafts, y dos hooks que hacen cumplir
el molde: uno en cada guardado y otro solo cuando el resultado queda publicado. Los componentes
de catálogo, el renderizador, las paletas como variables CSS y la función de movimiento viven en
`packages/secciones`; el sitio de Sabrina le suma sus exclusivas. El contenido se muda en cuatro
pasos (sumar, copiar, comprobar, quitar) y la suite queda en verde después de cada tarea.

**Stack:** Payload 3.93.0 sobre PostgreSQL, Next 16.4.6, React 19.2.7, Framer Motion 12.40.0,
Lenis 1.3.23, Zod 4.6.7, Vitest 5.1.0, Node 26.

**Diseño:** `diseño.md` de esta carpeta (la especificación; gana sobre este plan cuando no
coinciden) y `decisiones.md`.

## Fases

- **Fase 1, tareas 1 a 12: el modelo nuevo junto al viejo.** Al terminar la 12, el CMS tiene la
  colección `sitios` con todas sus reglas, el permiso `sitio.publicar`, el endpoint nuevo y la
  copia; el endpoint viejo `/api/sitios/sabrina` se arma desde `sitios` con un adaptador; el
  global queda oculto y de solo lectura; el sitio de Sabrina no cambió de código salvo sus colores,
  que ya son variables. Es un sistema que funciona y se puede fusionar así.
- **Fase 2, tareas 13 a 21: el sitio sobre la biblioteca.** El sitio pasa al contrato nuevo, se
  extrae `packages/secciones`, entran los estilos de animación, la vista previa, el diseño nuevo
  (segunda variante de preguntas, paleta alternativa, bandera) y se quita lo viejo.

Cada tarea dice cuánto juicio pide: **mecánico** (seguir el plan y los patrones existentes),
**integración** (unir piezas de Payload, Next y el motor de permisos, con decisiones finas) o
**diseño** (requiere el criterio visual del skill de diseño del proyecto).

## Lo que este plan supone del proyecto de permisos

Este plan corre después de que termine `2026-12-feat-perfiles-y-permisos` (sus tareas 4 a 10). Usa
los nombres de los bloques "Interfaces" de ese plan: `regla`, `reglaDeCampo`, `exigir`,
`ocultarSinPermiso`, `resolverPersona`, `personaDe`, `ACTOR_DE_SISTEMA`, `esActorDeSistema`,
`PermisoDenegado`, `ReglaIncumplida` (en `apps/cms/src/permisos/`), `accesoArchivosDeClienta`,
`asignarClientaDelArchivo` (en `archivosDeClienta.ts`), el arnés `CASOS`/`CasoDePermiso` de
`permisos-por-clave.test.ts`, las fábricas `crearPersona`, `crearDuena`, `crearEditora`,
`crearAdministradorAxs`, `crearPerfil`, `perfilEditora`, `PERFILES_INICIALES_ESPERADOS`, y
`adoptarPermisos` (`apps/cms/src/scripts/adoptarPermisos.ts`). Toda tarea que dependa de un
detalle que ese proyecto todavía no construyó lo dice en "Confirmar en el código antes de empezar":
quien implementa lo comprueba primero y, si no coincide, se detiene y lo informa.

## Restricciones globales

- pnpm, nunca npm. **Ninguna dependencia nueva.** Las únicas que se suman a un `package.json` son
  versiones que ya están en el lockfile, con la misma versión exacta: `vitest` 5.1.0, `react` y
  `react-dom` 19.2.7, `@types/react` 19.2.17, `@types/react-dom` 19.2.3, `framer-motion` 12.40.0,
  `@types/node` 26.0.0, `typescript` 6.0.3, `zod` 4.6.7 y los paquetes del workspace. La razón es
  D25: el paquete y el sitio necesitan su suite. Si algo pide otra (por ejemplo
  `@vitejs/plugin-react`, `jsdom`, `@playwright/test`), se detiene y se informa. Después de cada
  `pnpm install`, `pnpm audit` sin avisos nuevos.
- TypeScript estricto. Identificadores en español sin tildes ni ñ: `camelCase` para variables,
  funciones y campos de Payload, `PascalCase` para tipos y componentes, `UPPER_SNAKE_CASE` para
  constantes. Propiedades del contrato en camelCase español.
- CERO em-dash en todo texto visible: mensajes de error, etiquetas del panel, contenido de los
  fixtures, textos del sitio. Mensajes de error en español.
- **Ningún componente escribe un color, un texto visible ni el orden de las secciones.** Las
  etiquetas de accesibilidad que describen un control (`aria-label="Escena siguiente"`) quedan en
  el componente (D36). Una sección de catálogo nunca nombra una fuente: usa `var(--fuente-titulos)`
  y `var(--fuente-texto)`.
- **Toda decisión de acceso pasa por `permisos/acceso.ts`** o, en los hooks, por
  `resolverPersona`/`personaDe` y las funciones del motor. Ninguna regla pregunta por un rol ni por
  el nombre de un perfil. Los nombres de perfil aparecen solo en `apps/cms/tests/soporte/fabricas.ts`
  y en las migraciones.
- **Las reglas de datos no tienen exentos:** las de cada guardado y las de publicación valen
  también para `ACTOR_DE_SISTEMA` y con `overrideAccess: true`. Las reglas de permiso (quién
  publica, quién cambia molde o clienta) exceptúan solo a `ACTOR_DE_SISTEMA`, reconocido por
  referencia, y corren también con `overrideAccess: true`.
- **Una barrera, un test:** donde una regla tiene dos barreras (una regla de acceso y un hook, un
  hook y la validación de Payload, un hook y `filterOptions`), hay un test que aísla cada una (por
  su mensaje, por el camino que solo una de las dos ve, o llamando la función directo).
- **Riesgos que encontraron las revisiones del proyecto de permisos** (valen acá):
  - Nunca pasar `user` junto con un `req` compartido a la API local: `createLocalReq` le pone ese
    `user` al `req` y el resto de la petición corre como él. Para escribir como el sistema dentro
    de una petición, usar el ayudante de `permisos/actorDeSistema.ts` si existe; si no existe y
    hace falta, se detiene y se informa.
  - "Es la misma persona" nunca se decide desde el `data` de un cambio: el id sale de
    `originalDoc` o del `id` de la operación.
  - El aislamiento es opcional por regla: toda regla sobre `sitios` o sus versiones pasa
    `campoClienta`, y un test falla si se olvida.
  - `puede` ya rechaza a la persona inactiva; donde no se llama a `puede`, la regla la rechaza ella.
  - Ningún hook de lectura de `perfiles` resuelve la persona.
  - Un `Where` de acceso nunca lleva un valor mal formado: una lista vacía es `false`, nunca
    `{ in: [] }`.
- Test primero en todo. Cada test nuevo se ve fallar antes del código. Cada regla se valida además
  rompiéndola a mano, viendo fallar al menos un test que la nombra y restaurando: una regla por
  ciclo. Los tests que editan o borran crean sus propios datos; los compartidos son de solo lectura.
- La suite se corre con `pnpm test` desde la raíz (recorre todos los paquetes con script `test`).
  Necesita `cms-postgres-1` levantado. La salida de Vitest se filtra con `grep -a`. Un archivo del
  CMS: `pnpm --filter @axs/cms exec vitest run tests/<ruta>`; del paquete:
  `pnpm --filter @axs/secciones exec vitest run tests/<ruta>`; del sitio:
  `pnpm --filter @axs/sabrina exec vitest run tests/<ruta>`; del contrato:
  `pnpm --filter @axs/cms-client exec vitest run tests/<ruta>`.
- **Después de cada tarea:** la suite está en verde y `endpoint-sitio.test.ts` pasa. Hasta la
  tarea 10 pasa sin cambiar ninguna comprobación; la 11 cambia las que nombra, con su porqué; la 19
  lo reemplaza. Una tarea que deje cualquiera de las dos cosas rota es un defecto del plan: se
  detiene y se informa.
- No se lee ningún archivo `.env` (`.env`, `.env.*`, `.env.example`) ni se imprimen variables de
  entorno. Lo que un comando necesita va en su línea de comando.
- No se escribe en las bases `axs_cms` ni `axs_cms_baseline`, ni en `apps/cms/media`. **La base del
  desarrollador no se migra nunca**: la maneja `push`. Toda base de verificación se llama
  `axs_verif_*` y se borra al terminar. No se tocan los contenedores `cms-postgres-1` (solo se usa),
  `axs-local-cms-1` ni `axs-local-sabrina-1`, ni sus puertos (3000 y 3001): las verificaciones usan
  3100 (sitio) y 3101 (CMS). Todo comando de Payload que corra `onInit` fuera de los tests lleva
  `MEDIA_DIR` apuntando a un directorio temporal de `mktemp -d`.
- Las migraciones de esquema se generan con `payload migrate:create <nombre>` contra una base
  `axs_verif_*` propia. Arreglos a mano conocidos: la importación de tipos pasa a `import type`; en
  una migración que crea tablas, `down()` suelta primero las columnas y restricciones que apuntan a
  ellas. Cada migración se registra en `apps/cms/src/migrations/index.ts`, su cabecera dice qué se
  arregló a mano, y se regenera `apps/cms/src/payload-types.ts` con `payload generate:types`. Se
  prueba aplicando, revirtiendo y volviendo a aplicar. **Postgres no deja usar un valor nuevo de un
  tipo enumerado en la misma transacción que lo agrega:** el valor se agrega en una migración y se
  usa en otra (Payload corre cada migración en su propia transacción,
  `@payloadcms/drizzle/dist/migrate.js:61-87`).
- **Identificadores de la base de hasta 63 caracteres.** Las versiones duplican las tablas
  (`_sitios_v_blocks_...`) y Postgres trunca en silencio los nombres de restricciones e índices
  largos, lo que puede hacer chocar dos. Toda migración generada se revisa con
  `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados; si hay, `dbName` corto en el bloque o el
  campo.
- Toda tarea que cambie lo que ve el público de Sabrina termina con la **comparación de capturas**
  de la sección siguiente. Toda tarea de diseño sigue además `.claude/skills/impeccable/SKILL.md` y
  `docs/anti-ia-principios.md`, y termina con capturas que Fabricio aprueba antes de fusionar la
  rama (D41): se guardan y se listan en el informe, no se esperan para seguir.
- Las reglas de `.superpowers/sdd/tareas/reglas-para-implementadores.md` siguen valiendo, con este
  diseño en lugar del de permisos como especificación.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos
  `odd/`. No se commitean `.atl/` ni los PNG de capturas.
- Parámetros de este cambio: ninguno (diseño, sección 16). El tope de 8 reels sigue como constante.

## Cómo se comparan las capturas

Es el mismo procedimiento en cada tarea que lo pide. Lo arma la tarea 2.

**Qué se compara.** La página entera de `http://localhost:3100/` a 1440x900 y a 390x844, con
movimiento reducido emulado, contra las capturas de referencia que la tarea 2 toma con el código
del punto de partida de la rama, antes de cambiar nada. Siempre contra la referencia, nunca contra
la tarea anterior. Con movimiento reducido la portada cae a `HeroEstatico` (D46).

**Cómo se arma.**
1. Base vacía: `docker exec cms-postgres-1 psql -U axs -d postgres -c 'CREATE DATABASE axs_verif_capturas'`.
2. Contenido de referencia, en un `MEDIA_DIR` de `mktemp -d` (la carga inicial crea el esquema con
   `push` porque `NODE_ENV` no es `production`):
   `DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_verif_capturas PAYLOAD_SECRET=capturas PAYLOAD_SERVER_URL=http://localhost:3101 MEDIA_DIR=<tmp> pnpm --filter @axs/cms cms:seed`.
3. CMS en segundo plano con las mismas variables: `pnpm --filter @axs/cms exec next dev --port 3101`.
4. Sitio: `CMS_URL=http://localhost:3101 pnpm --filter @axs/sabrina build`, después
   `pnpm --filter @axs/sabrina exec next start --port 3100` en segundo plano.
5. Con las herramientas de navegador Playwright (`mcp__playwright__browser_resize`,
   `browser_emulate_media` con `reducedMotion: "reduce"`, `browser_navigate`, `browser_evaluate`,
   `browser_take_screenshot` con `fullPage: true`), por cada ancho: navegar, correr el script de
   preparación (bajar la página de a un alto de ventana con pausas de 150 ms hasta el final, volver
   arriba, esperar `document.fonts.ready` y `decode()` de cada `img`), capturar. Los archivos van a
   `.superpowers/sdd/capturas/tarea-<N>/<ancho>.png` (la carpeta no se versiona).
6. Comparar:
   `node sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs .superpowers/sdd/capturas/referencia/1440.png .superpowers/sdd/capturas/tarea-<N>/1440.png --mascaras .superpowers/sdd/capturas/mascaras.json`,
   y lo mismo con 390.
7. Desmontar: cortar los dos procesos por su PID, borrar `axs_verif_capturas` y el `MEDIA_DIR`.

**Qué cuenta como diferencia.** Una diferencia es un tamaño de imagen distinto (otro alto de
página) o cualquier píxel con algún canal RGBA distinto, sin tolerancia, fuera de las máscaras. Las
máscaras salen solo de la tarea 2: zonas que ya difieren entre dos capturas del mismo código de
referencia (ruido), cada una con su porqué. Ninguna tarea de este plan cambia a propósito un píxel
del sitio publicado de Sabrina: una diferencia detiene la tarea hasta arreglarla, salvo que quien
implementa muestre que es ruido (aparece también entre dos capturas de la referencia), y entonces
se suma a las máscaras con su porqué y lo dice el informe.

**Con movimiento.** Además, sin emular movimiento reducido, por cada ancho cinco cuadros de la
portada (desplazamiento 0, 25 %, 50 %, 75 % y 100 % de su alto, con `window.scrollTo` y una espera
de 1,5 s), comparados a ojo con los mismos cuadros de la referencia, que la tarea 2 también toma.
La persona que recorre el sitio animado es Fabricio, en el cierre.

## Foco de revisión

Entradas que el diseño implica y que más daño harían si fallan; cada una tiene su test en la tarea
que se nombra.

1. **Una persona de otra clienta pide borradores o versiones por un camino lateral:**
   `GET /api/sitios/versions`, `GET /api/sitios/versions/<id>`, `GET /api/sitios/<id>?draft=true`,
   `POST /api/sitios/versions/<id>` (restaurar), y el endpoint con un token de vista previa de otro
   sitio. Recibe 403 o 404 y nada del contenido. Tareas 4 y 16.
2. **Los caminos de publicar que no se ven como publicar:** un `PATCH` con `draft=true` y
   `_status: "published"` publica (`utilities/update.js:41`); restaurar sin `draft=true` una versión
   guardada como borrador escribe la tabla principal como borrador y despublica
   (`restoreVersion.js:240-247`). Los dos piden su permiso. Tareas 7 y 8.
3. **Un global con lo opcional vacío al copiar y al adaptar:** sin reels (la sección se copia
   oculta y la página sigue sin dibujarla), un reel sin descripción ni enlace, un pilar sin nota,
   un título de reels vacío. La copia no se detiene y el endpoint viejo responde igual. Tareas 10
   y 11.
4. **La bandera alrededor de la medianoche de Argentina con el servidor en UTC:** vence el día D,
   se ve el D a las 23:59 de Argentina y no se ve el D+1 a las 00:00 de Argentina. Tarea 9.
5. **Un botón que lleva a una sección oculta o quitada, y la página con secciones ocultas:** no se
   publica; la página publicada no dibuja las ocultas ni sus anclas, y los anclas de hoy
   (`#pilares`, `#contacto`, `#reels`) siguen iguales. Tareas 7 y 13.

## Decisiones del plan

Lo que el diseño dejó a quien construye y el plan resolvió con la opción más chica. Se anotan en
`decisiones.md` al ejecutar la tarea que las usa.

- **DP1. Nombres de variantes.** `faq`: `acordeon` (la de hoy) y `abierta`; `testimonios`:
  `destacadoYLista`; `sobreMi`: `fotoAlCostado`; `contacto`: `formulario`; `marcas`: `franja`;
  `comoTrabajo`: `pasos`; `proposito`: `frase`; `sabrinaHero`: `escenas`; `sabrinaPilares`:
  `mosaico`; `sabrinaExperiencias`: `galeria`; `sabrinaPack`: `destacado`; `sabrinaReels`:
  `pasarela`.
- **DP2. Claves reservadas desde el principio.** `abierta` y la paleta `sabrinaAlternativa` existen
  en el catálogo desde la tarea 1, así los tipos enumerados de la base se migran una sola vez (tarea
  4). El molde `sabrina` las lista recién cuando están diseñadas (tarea 17), igual que el estilo
  `sin-animacion` (tarea 15). Ningún molde ofrece algo que no se ve bien.
- **DP3. Nombres del contrato.** El tipo del contrato es `ContenidoDeSitio` (no `Sitio`, que es el
  tipo de Payload de la colección), y cada sección es `SeccionDe<Tipo>` (`SeccionDeFaq`,
  `SeccionDeSabrinaHero`), para no chocar con los `Seccion*` del contrato viejo mientras conviven.
  Los esquemas de los elementos que no cambian se reusan: `MedioSchema`, `VideoSchema`,
  `ItemFaqSchema`, `TestimonioSchema`, `PasoTrabajoSchema`, `ExperienciaSchema`,
  `EtiquetaConIconoSchema`, `RedSocialSchema`, `EscenaHeroSchema`.
- **DP4. Dos campos de hoy cambian de nombre.** `pilares[].variante` pasa a `lugar` (no se confunde
  con la variante de la sección). `reels[].enlace` pasa a `accion`, una acción `enlace` o nula
  (hoy, texto vacío).
- **DP5. El formulario de contacto no lleva campo de acción:** siempre abre el WhatsApp del sitio.
  El mensaje se arma con lo escrito, sin palabras fijas: nombre, contacto y mensaje separados por
  saltos de línea. Sus etiquetas, el texto del botón y la confirmación pasan al CMS.
- **DP6. El botón flotante solo admite una acción `whatsapp`** (con mensaje opcional): el diseño
  dice que el sitio nunca pierde la forma de contacto.
- **DP7. El pack lleva un `boton` opcional, vacío al copiar** (hoy no tiene). Su aspecto se diseña
  en la tarea 18; hasta entonces un pack con botón no se puede publicar (regla en la tarea 7, se
  quita en la 18).
- **DP8. Qué es publicar y qué es despublicar.** Una operación sobre `sitios` **publica** si deja la
  tabla principal con `_status: "published"`, y **despublica** si la deja con `_status: "draft"`
  cuando estaba publicada. Se decide en un hook `beforeOperation`, que ve `args.draft` en
  `create`, `update` y `restoreVersion` y corre también con `overrideAccess`. Editar varios sitios
  de una vez (`update` con `where`) se rechaza para toda persona, porque cada uno tendría su efecto:
  "Los sitios se editan de a uno.".
- **DP9. Dos barreras para publicar.** La regla `update` pide `sitio.publicar` cuando el `data`
  trae `_status: "published"` (guardar como publicado y restaurar una versión publicada: en 3.93
  `restoreVersion` le pasa a `update` el estado que escribe, `restoreVersion.js:63-83`). El hook de
  DP8 lo pide en todos los caminos, incluido el `PATCH` sin `draft=true`, que la regla de acceso no
  distingue de un borrador (`updateByID.js:95-99` corre antes de que Payload decida,
  `utilities/update.js:41-43`). Despublicar pide `clientas.editar`, solo en el hook.
- **DP10. Las reglas de publicación miran el efecto de la operación, no el `data`.** Restaurar como
  borrador una versión publicada le pasa al `beforeChange` de la colección el `_status` de la
  versión (`restoreVersion.js:198-208`) aunque escriba un borrador. El hook de DP8 guarda el efecto
  en un `WeakMap<PayloadRequest, EfectoSobreLoPublicado>` privado de `secciones/publicacion.ts`; el
  `beforeChange` lo lee. Sin efecto anotado, corre las reglas de publicación (falla cerrado).
- **DP11. Errores.** Un dato que no puede quedar así: `ValidationError` de Payload (400) con `path`
  y uno de los mensajes de la tabla "Mensajes". Quien no puede: `PermisoDenegado` (403).
- **DP12. Los valores de las paletas viven en `packages/secciones/src/paletas/`**, que no importa
  React, y se exportan como `@axs/secciones/paletas`. El CMS los usa para la copia (comparar el
  acento) y para el adaptador (el acento del contrato viejo). Los tests de "ningún color escrito"
  excluyen esa carpeta y nada más.
- **DP13. Los textos que hoy escribe el sitio** ("Charlemos", "También organizo", las etiquetas y la
  confirmación del formulario, el SEO, la localidad y el país del JSON-LD) los escribe la copia
  desde una constante `TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO`, y la tarea 13 los quita del sitio.
- **DP14. Token de vista previa:** `base64url(JSON {sitio, persona, vence})` + `.` + HMAC-SHA256 con
  una clave derivada de `PAYLOAD_SECRET` y la etiqueta `"vista-previa"`, con `node:crypto` y
  `timingSafeEqual`. Vida: `VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS = 10`. Viaja en la cabecera
  `X-Vista-Previa`. Cualquier falla (firma, vencido, otro sitio, la persona ya no puede) responde
  401 con el mismo cuerpo `{ error: "Vista previa no válida" }`.
- **DP15. `urlDelSitio`** es `https://<dominio>` de la clienta, o `null` si `dominio` está vacío.
  La dirección base de la vista previa sale de `URL_BASE_DE_VISTA_PREVIA` si está definida, si no
  de `urlDelSitio`; si no hay ninguna, `admin.preview` devuelve `null` y el panel no muestra el
  botón.
- **DP16. La bandera vence** al terminar el día `venceEl` en `America/Argentina/Buenos_Aires`
  (UTC-3 fijo, sin horario de verano). La función recibe `ahora` para poder probarla.
- **DP17. La guardia de archivos busca por la configuración:** recorre los campos `upload` de la
  colección (dentro de grupos, listas y de cada bloque de `config.blocks`) que apuntan a la
  biblioteca, no por el nombre del campo.
- **DP18. `sitio.publicar` le llega también a lo que crea perfiles:** la migración lo suma a todo
  perfil con `sitio.editar`; Editora de `adoptarPermisos` y `PERFILES_INICIALES_ESPERADOS` lo
  suman; la Dueña lo tiene por clave. Nadie termina pudiendo menos que hoy.
- **DP19. El endpoint viejo sin sitio publicado responde 404** `{ error: "Sitio no encontrado" }`
  (la rama que ya tiene para un global ausente), en lugar del 422 de hoy con el global vacío.
- **DP20. Desde la tarea 11 el global queda oculto en el panel y de solo lectura** para toda
  persona: lo publicado ya sale de `sitios`, y una edición del global se perdería sin aviso.
- **DP21. Vista previa de un borrador incompleto:** el endpoint valida cada sección con su esquema;
  la que no lo cumple queda afuera de `secciones` y se nombra en `avisos`, junto con lo que
  impediría publicar (las reglas de publicación y los campos obligatorios vacíos).
- **DP22. Largos máximos:** cada campo de texto lleva `maxLength`; el valor inicial es el doble del
  largo del texto más largo de Sabrina en ese campo, redondeado a la decena, con un tope que quien
  implementa justifica leyendo el CSS del componente. La tarea 21 los prueba en capturas con cada
  campo lleno hasta su máximo y los corrige si algo se rompe.
- **DP23. Reels sin elementos:** una sección de reels visible necesita al menos un reel (regla 10);
  la copia de un global sin reels la deja oculta. La página sigue sin dibujarla.
- **DP24. El sitio conoce su slug** por una constante `SLUG_DEL_SITIO = "sabrina"` en
  `sites/influencers/sabrina/lib/sitio.ts`: es un identificador, no un texto visible.

### Mensajes

Los que piden los tests, exactos. `<etiqueta>` es la etiqueta singular del bloque en el panel
(`ETIQUETAS_DE_TIPO`), entre comillas angulares.

| Regla | `path` | Mensaje |
|---|---|---|
| 1, tipo | `secciones.<i>` | `«<etiqueta>» no se puede usar en este sitio.` |
| 1, variante | `secciones.<i>.variante` | `Esa variante no está disponible para «<etiqueta>».` |
| 1, paleta | `paleta` | `Esa paleta no está disponible para este sitio.` |
| 1, estilo | `estiloDeAnimacion` | `Ese estilo de animación no está disponible para este sitio.` |
| 2 | `secciones.<i>` (la segunda) | `«<etiqueta>» ya está en el sitio: cada sección va una sola vez.` |
| 3, obligatoria | `secciones` | `«<etiqueta>» no se puede quitar ni ocultar.` |
| 3, mínimo | `secciones` | `El sitio tiene que mostrar al menos <n> secciones.` |
| 4 | `secciones.<i>` | `«<etiqueta>» tiene que ir al principio.` |
| 5 | `secciones.<i>` (la tercera) | `No pueden ir más de dos secciones seguidas con el mismo diseño: «<a>», «<b>» y «<c>».` |
| 6, testimonios | `secciones.<i>.testimonios` | `Solo un testimonio puede ir destacado.` |
| 6, pilares | `secciones.<i>.pilares` | `Solo un pilar puede ocupar el lugar grande.` / `Solo un pilar puede ocupar la banda.` |
| 7 | ruta del campo | `Ese ícono no está en la lista.` |
| 8 | ruta del campo | `El enlace tiene que empezar con https://` (el de hoy, `MENSAJE_ENLACE_INVALIDO`) |
| 9 | ruta del campo | `Este texto admite hasta <n> caracteres.` |
| 10 | ruta de la lista | `Esta lista necesita al menos un elemento.` |
| Acción `seccion` | ruta de la acción | `El botón lleva a «<etiqueta>», que no está visible en el sitio.` |
| Archivos | ruta del campo | `Ese archivo no es de la clienta de este sitio.` |
| Pack con botón (DP7) | `secciones.<i>.boton` | `El botón del pack todavía no está disponible.` |
| Molde o clienta | n/a (403) | `Solo Axs cambia el molde o la clienta de un sitio.` |
| Varios a la vez | n/a (403) | `Los sitios se editan de a uno.` |

---

## Fase 1: el modelo nuevo junto al viejo

### Task 1: El catálogo de claves y los moldes

**Juicio:** integración, con una parte de diseño: las familias se asignan mirando cada componente.

**Files:**
- Create: `packages/cms-client/src/catalogo/claves.ts`, `moldes.ts`, `index.ts`
- Create: `packages/cms-client/src/catalogo/sabrina/claves.ts`, `sabrina/molde.ts`
- Create: `packages/cms-client/vitest.config.ts`, `packages/cms-client/tests/catalogo.test.ts`
- Modify: `packages/cms-client/src/index.ts` (exporta el catálogo), `packages/cms-client/package.json`
  (script `test`, `vitest` 5.1.0 en desarrollo), `packages/cms-client/tsconfig.json` (incluye
  `tests`), `pnpm-lock.yaml`

**Interfaces:**
- Produces, en `catalogo/claves.ts` y `catalogo/sabrina/claves.ts`:
  ```ts
  export const TIPOS_DE_CATALOGO = ["faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito"] as const;
  export const TIPOS_DE_SABRINA = ["sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels"] as const; // sabrina/claves.ts
  export const TIPOS_DE_SECCION: readonly TipoDeSeccion[]; // catálogo y después exclusivas, en ese orden
  export type TipoDeSeccion = (typeof TIPOS_DE_CATALOGO)[number] | (typeof TIPOS_DE_SABRINA)[number];
  export const VARIANTES: { readonly [T in TipoDeSeccion]: readonly string[] }; // DP1, con `as const`
  export type VarianteDe<T extends TipoDeSeccion> = (typeof VARIANTES)[T][number];
  export type Familia = "portada" | "imagenYTexto" | "frase" | "mosaico" | "video" | "pasos" | "galeria" | "citas" | "franja" | "preguntas" | "formulario";
  export const FAMILIAS: { readonly [T in TipoDeSeccion]: { readonly [V in VarianteDe<T>]: Familia } };
  export const CLAVES_DE_PALETA = ["sabrinaRosa", "sabrinaAlternativa"] as const; export type ClavePaleta;
  export const CLAVES_DE_ESTILO = ["suave", "sin-animacion"] as const; export type ClaveEstilo;
  export const ICONOS: readonly string[]; export type Icono; // nombres de Phosphor, `as const`
  export const ETIQUETAS_DE_TIPO: Readonly<Record<TipoDeSeccion, string>>; // "Preguntas frecuentes", "Portada"...
  export const ETIQUETAS_DE_PALETA: Readonly<Record<ClavePaleta, string>>;
  export const ETIQUETAS_DE_ESTILO: Readonly<Record<ClaveEstilo, string>>;
  export function anclaDe(tipo: TipoDeSeccion): string;          // sabrinaPilares -> "pilares"; faq -> "faq"
  export function esVarianteDe(tipo: TipoDeSeccion, variante: string): boolean;
  ```
- Produces, en `catalogo/moldes.ts` y `catalogo/sabrina/molde.ts`:
  ```ts
  export const CLAVES_DE_MOLDE = ["sabrina"] as const; export type ClaveMolde;
  export interface Molde {
    clave: ClaveMolde;
    tipos: { readonly [T in TipoDeSeccion]?: readonly VarianteDe<T>[] };
    paletas: readonly ClavePaleta[];
    estilos: readonly ClaveEstilo[];
    obligatorias: readonly TipoDeSeccion[];   // no se quitan ni se ocultan
    alPrincipio: readonly TipoDeSeccion[];    // si están, van primeras, en este orden
    minimoDeVisibles: number;                 // contando las obligatorias
  }
  export function armarMolde(molde: Molde): Molde; // valida; lanza Error
  export const MOLDE_SABRINA: Molde;               // sabrina/molde.ts
  export const MOLDES: Readonly<Record<ClaveMolde, Molde>>;
  ```
- `MOLDE_SABRINA`: los 12 tipos, cada uno con su primera variante de DP1 (`faq` solo con
  `acordeon`, DP2); `paletas: ["sabrinaRosa"]`; `estilos: ["suave"]`; `obligatorias` y `alPrincipio`:
  `["sabrinaHero"]`; `minimoDeVisibles: 4`.
- `anclaDe`: si el tipo empieza con una clave de molde seguida de mayúscula, la quita y pasa la
  primera letra a minúscula; si no, devuelve el tipo.
- `FAMILIAS`, propuesta inicial que quien implementa revisa mirando cada componente de
  `sites/influencers/sabrina/components/` (cambia la que no corresponda y lo anota en
  `decisiones.md` con su porqué): `sabrinaHero.escenas` portada, `sobreMi.fotoAlCostado`
  imagenYTexto, `proposito.frase` frase, `sabrinaPilares.mosaico` mosaico, `sabrinaReels.pasarela`
  video, `sabrinaPack.destacado` imagenYTexto, `comoTrabajo.pasos` pasos,
  `sabrinaExperiencias.galeria` galeria, `testimonios.destacadoYLista` citas, `marcas.franja`
  franja, `faq.acordeon` y `faq.abierta` preguntas, `contacto.formulario` formulario. Las familias
  se asignan por cómo se ve cada diseño, nunca para que pase el orden de Sabrina (diseño, sección 6,
  regla 5).
- `ICONOS`: todos los `icono` de `packages/cms-client/src/fixtures/sabrina.ts` y de las redes, más
  los que quien implementa considere razonables para una marca personal, en orden alfabético.

- [ ] **Step 1: Vitest en el contrato.** `vitest.config.ts` con `environment: "node"` e
  `include: ["tests/**/*.test.ts"]`; script `"test": "vitest run"`; `pnpm install` y `pnpm audit`.

- [ ] **Step 2: Tests, en rojo** (`tests/catalogo.test.ts`).
  - `cada tipo tiene variantes, familia por variante y etiqueta`.
  - `las variantes son las de DP1`: igualdad con la lista.
  - `anclaDe quita el prefijo del molde`: `sabrinaPilares` da `pilares`, `sabrinaReels` da `reels`,
    `contacto` da `contacto`, `faq` da `faq`.
  - `los anclas de hoy no cambian`: `anclaDe` de `sabrinaPilares`, `contacto` y `sabrinaReels` dan
    `pilares`, `contacto` y `reels`.
  - `todo ícono que usa hoy el contenido de Sabrina está en la lista`: recorre el fixture viejo.
  - `armarMolde falla con una obligatoria que no está entre sus tipos`, `con un tipo de alPrincipio
    que no está entre sus tipos`, `con una variante que el catálogo no tiene`, `con un mínimo menor
    que la cantidad de obligatorias`, `sin paletas` y `sin estilos`, cada uno con su mensaje.
  - `el molde de Sabrina es el del diseño`: portada única obligatoria y primera, mínimo 4, paleta
    `sabrinaRosa`, estilo `suave`, una variante por tipo.
  - `ninguna etiqueta tiene em-dash`.
- [ ] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts`. Expected: FAIL, los
  módulos no existen.
- [ ] **Step 4: Implementar** con las firmas de arriba. El catálogo no importa nada fuera de
  `cms-client` ni de React.
- [ ] **Step 5: El orden de hoy de Sabrina contra la regla de familias.** Con las familias
  revisadas, contar si en el orden fijo de `sites/influencers/sabrina/app/page.tsx` hay tres
  secciones seguidas de la misma familia. Si las hay, **detenerse con BLOCKED**: la copia de la
  tarea 10 se negaría (diseño, sección 14) y todo lo que sigue depende de ella; lo decide Fabricio.
  No se cambia una familia para que pase.
- [ ] **Step 6: Verde y suite completa.** Run: `pnpm test`.
- [ ] **Step 7: Validar rompiendo:** cada condición de `armarMolde`, `anclaDe` con y sin prefijo,
  la lista de íconos (quitar uno que usa el fixture).
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): catálogo de secciones y molde de Sabrina`

---

### Task 2: Las paletas como variables: los colores del sitio pasan a tokens

**Juicio:** diseño. Sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`.
Cambiar un color por otro "casi igual" es un cambio visible y no se permite en esta tarea.

Crea `packages/secciones` con solo las paletas, arma la comparación de capturas y deja el sitio de
Sabrina sin colores escritos: cerca de cien literales (93 según el relevamiento) pasan a variables
con nombres por función, y la paleta de hoy se inyecta desde el paquete.

**Files:**
- Create: `packages/secciones/package.json` (`@axs/secciones`, `exports`: `"."` a
  `./src/index.ts` y `"./paletas"` a `./src/paletas/index.ts`), `tsconfig.json`, `vitest.config.ts`,
  `src/index.ts`, `src/paletas/tipos.ts`, `src/paletas/sabrina.ts`, `src/paletas/index.ts`
- Create: `packages/secciones/tests/paletas.test.ts`
- Create: `sites/influencers/sabrina/vitest.config.ts`, `sites/influencers/sabrina/tests/lib/reels.test.ts`,
  `sites/influencers/sabrina/tests/sinColoresEscritos.test.ts`
- Create: `sites/influencers/sabrina/pruebas/capturas/compararCapturas.mjs`,
  `sites/influencers/sabrina/tests/compararCapturas.test.ts`
- Modify: `sites/influencers/sabrina/components/*.tsx` (los que tienen colores),
  `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `next.config.ts` (`transpilePackages` suma
  `@axs/secciones`), `package.json` (script `test`, `vitest`, `@axs/secciones`), `tsconfig.json` si
  hace falta incluir `tests`, `pnpm-lock.yaml`

**Interfaces:**
- Consumes: `ClavePaleta`, `CLAVES_DE_PALETA` (tarea 1).
- Produces, en `packages/secciones/src/paletas/`:
  ```ts
  export const TOKENS_DE_PALETA: readonly string[]; // los del diseño (sección 7) más los que haga falta, todos por función
  export type TokenDePaleta = (typeof TOKENS_DE_PALETA)[number];
  export type Paleta = Readonly<Record<TokenDePaleta, string>>;
  export const PALETAS: Readonly<Partial<Record<ClavePaleta, Paleta>>>; // por ahora solo sabrinaRosa
  export function variablesDePaleta(paleta: Paleta): Readonly<Record<`--${string}`, string>>; // textoSecundario -> --texto-secundario
  ```
  `TOKENS_DE_PALETA` incluye al menos `fondo`, `fondoAlterno`, `superficie`, `acento`,
  `acentoSuave`, `acentoTexto`, `texto`, `textoSecundario`, `textoTenue`, `borde`, `bordeTenue` y
  las sombras tintadas (`sombraCard`, `sombraFigura`, `sombraAcento`). Quien implementa suma los
  tokens que hagan falta para que la página quede idéntica (los degradados del destacado y del
  contacto, el pie oscuro, los fondos de los campos del formulario), siempre por función
  (`pieFondo`, `campoFondo`), nunca por color. `--marron`, `--marron-claro` y `--marron-tenue`
  desaparecen. Los valores de `sabrinaRosa` se escriben en hexadecimal en mayúsculas (`#D98BA0`,
  `#F3D9DD`), así el acento coincide con el del global sin depender de mayúsculas.
- Produces: `compararCapturas.mjs` sin dependencias (decodifica PNG con `node:zlib`: RGB y RGBA de 8
  bits sin entrelazar, que es lo que entrega Chromium). Uso:
  `node compararCapturas.mjs <antes.png> <despues.png> [--mascaras <json>] [--diferencias <salida.png>]`.
  Imprime si las dimensiones coinciden, la cantidad de píxeles distintos fuera de las máscaras y
  los rectángulos que los encierran; escribe la imagen de diferencias si se pide; sale con 0 si no
  hay diferencias y con 1 si las hay. Máscaras: `[{ "x", "y", "ancho", "alto", "porque" }]`.
- Produces: `.superpowers/sdd/capturas/referencia/` (1440.png, 390.png y los cinco cuadros con
  movimiento por ancho) y `.superpowers/sdd/capturas/mascaras.json`. No se versionan.

- [ ] **Step 1: Capturas de referencia, antes de tocar nada.** Con el código tal como está, seguir
  "Cómo se comparan las capturas" pasos 1 a 5 y 7, guardando en `referencia/`. Repetir la captura
  una segunda vez (desmontar y volver a armar) en `referencia-2/`.
- [ ] **Step 2: Test de la comparación, en rojo** (`tests/compararCapturas.test.ts`, en el sitio):
  arma en memoria dos PNG de 2x2 con `node:zlib` y comprueba `dos imágenes iguales dan 0 píxeles
  distintos`, `un píxel distinto da 1 y su rectángulo`, `otro alto cuenta como diferencia` y `una
  máscara deja afuera la zona`.
- [ ] **Step 3: Implementar `compararCapturas.mjs`** y verlo en verde. Comparar `referencia/` con
  `referencia-2/`: cada zona que difiera es ruido; se describe en `mascaras.json` con su porqué
  (por ejemplo, el primer cuadro de un video). Sin ruido, `mascaras.json` es `[]`.
- [ ] **Step 4: Tests del sitio y del paquete, en rojo.**
  - `tests/lib/reels.test.ts` (el primer test del sitio, sobre lo que ya existe):
    `indiceCircular vuelve al primero después del último`, `antes del primero va al último`,
    `sin reels da 0`, `esEnlaceSeguro acepta https:// y rechaza javascript:`.
  - `tests/sinColoresEscritos.test.ts`: `ningún archivo del sitio tiene un color escrito`: recorre
    `components/`, `app/` y `lib/` (`.ts`, `.tsx`, `.css`) buscando `#` seguido de 3, 4, 6 u 8
    dígitos hexadecimales, `rgb(`, `rgba(`, `hsl(` y `hsla(`, y lista archivo y línea de cada uno.
    Hoy falla con los cerca de cien literales.
  - `packages/secciones/tests/paletas.test.ts`: `cada paleta tiene todos los tokens`, `los valores
    son colores válidos`, `variablesDePaleta pasa los nombres a variables CSS`, `cada paleta de cada
    molde tiene valores` (recorre `MOLDES`).
- [ ] **Step 5: Correrlos y verlos fallar.**
- [ ] **Step 6: Implementar.** Vitest en el paquete y en el sitio con `environment: "node"`; el del
  sitio con el alias `@` a la carpeta del sitio. Reemplazar cada literal por su variable; quitar los
  colores de `:root` en `globals.css` (quedan radios, anchos y curvas, que no son color); el `layout`
  pone en `<html>` el `style` de `variablesDePaleta(PALETAS.sabrinaRosa)`, así `body` y
  `::selection` las ven; `page.tsx` deja de inyectar `--acento` y `--acento-suave` desde `config`
  (la paleta las trae con el mismo valor). `themeColor` sale de `PALETAS.sabrinaRosa.fondo`. Las
  reglas `@theme inline` de Tailwind apuntan a las variables nuevas. El paquete no importa React en
  `src/paletas/`.
- [ ] **Step 7: Verde y suite completa.** Run: `pnpm test` (corre también el sitio y el paquete).
- [ ] **Step 8: Comparar capturas** con el procedimiento del encabezado (carpeta `tarea-2/`). Cero
  píxeles distintos a 1440 y a 390, y los cinco cuadros con movimiento iguales a ojo.
- [ ] **Step 9: Validar rompiendo:** un color escrito de vuelta en un componente (falla
  `sinColoresEscritos`), un token que falta en la paleta, un valor inválido.
- [ ] **Step 10: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(sabrina): los colores del sitio pasan a variables de la paleta`

---

### Task 3: El contrato nuevo

**Juicio:** integración.

**Files:**
- Create: `packages/cms-client/src/catalogo/esquemas.ts`, `packages/cms-client/src/catalogo/sabrina/esquemas.ts`
- Create: `packages/cms-client/src/contrato.ts`
- Create: `packages/cms-client/src/fixtures/contenidoDeSabrina.ts`
- Modify: `packages/cms-client/src/cliente.ts`, `src/index.ts`, `src/tipos.ts`,
  `package.json` (`"./fixtures"` exporta también el contenido nuevo: un `src/fixtures/index.ts`
  que reexporta los dos)
- Test: `packages/cms-client/tests/contrato.test.ts`, `packages/cms-client/tests/cliente.test.ts`

**Interfaces:**
- Consumes: el catálogo (tarea 1); `MedioSchema`, `VideoSchema`, `ItemFaqSchema`,
  `TestimonioSchema`, `PasoTrabajoSchema`, `ExperienciaSchema`, `EtiquetaConIconoSchema`,
  `RedSocialSchema`, `EscenaHeroSchema` de `esquemas.ts` (DP3).
- Produces, en `catalogo/esquemas.ts`:
  ```ts
  export const TipoDeSeccionSchema: z.ZodEnum; IconoSchema: z.ZodEnum; ClavePaletaSchema; ClaveEstiloSchema;
  export const AccionWhatsappSchema = z.object({ tipo: z.literal("whatsapp"), mensaje: z.string().nullable() });
  export const AccionEnlaceSchema = z.object({ tipo: z.literal("enlace"), url: z.string() }); // refine: empieza con https:// y URL.canParse
  export const AccionSeccionSchema = z.object({ tipo: z.literal("seccion"), destino: TipoDeSeccionSchema });
  export const AccionSchema = z.discriminatedUnion("tipo", [AccionWhatsappSchema, AccionEnlaceSchema, AccionSeccionSchema]);
  export const BotonSchema = z.object({ texto: z.string(), accion: AccionSchema });
  ```
  Cada sección es `{ id: string, tipo: <literal>, variante: <enum de sus variantes>, ...campos }`:
  - `SeccionDeFaqSchema`: `titulo`, `items: ItemFaqSchema[]`.
  - `SeccionDeTestimoniosSchema`: `titulo`, `testimonios: TestimonioSchema[]`.
  - `SeccionDeSobreMiSchema`: `copete`, `titulo`, `parrafos: string[]`, `imagen: MedioSchema`.
  - `SeccionDeContactoSchema`: `titulo`, `descripcion`, `formulario: { etiquetaNombre,
    etiquetaContacto, etiquetaMensaje, textoDelBoton }`, `confirmacion: { titulo, texto,
    textoDelEnlace }` (DP5).
  - `SeccionDeMarcasSchema`: `copete`, `marcas: string[]`.
  - `SeccionDeComoTrabajoSchema`: `copete`, `titulo`, `pasos: PasoTrabajoSchema[]`.
  - `SeccionDePropositoSchema`: `icono: IconoSchema`, `texto`.
- Produces, en `catalogo/sabrina/esquemas.ts`:
  - `SeccionDeSabrinaHeroSchema`: `botonPrincipal: BotonSchema`, `botonSecundario: BotonSchema`,
    `escenas: EscenaHeroSchema[]` (mínimo 1).
  - `PilarDeSabrinaSchema`: `icono: IconoSchema`, `titulo`, `descripcion`, `nota: string | null`,
    `lugar: "grande" | "compacto" | "banda"` (DP4); `SeccionDeSabrinaPilaresSchema`: `titulo`,
    `copete`, `pilares`.
  - `SeccionDeSabrinaExperienciasSchema`: `titulo`, `copete`, `experiencias: ExperienciaSchema[]`,
    `tituloTambienOrganizo`, `tambienOrganizo: { icono: IconoSchema, texto }[]`.
  - `SeccionDeSabrinaPackSchema`: `etiqueta`, `titulo`, `descripcion`, `incluye: string[]`, `cita`,
    `imagen: MedioSchema`, `boton: BotonSchema | null` (DP7).
  - `ReelDeSabrinaSchema`: `titulo`, `descripcion`, `video: VideoSchema`, `imagen: MedioSchema`,
    `accion: AccionEnlaceSchema | null` (DP4); `SeccionDeSabrinaReelsSchema`: `titulo`, `copete`,
    `reels`.
- Produces, en `contrato.ts`:
  ```ts
  export const SeccionSchema = z.discriminatedUnion("tipo", [/* las 12 */]);
  export const AjustesSchema = z.object({
    nombre: z.string(), paleta: ClavePaletaSchema, estiloDeAnimacion: ClaveEstiloSchema,
    urlDelSitio: z.string().nullable(),                                         // DP15
    datosDeContacto: z.object({ whatsapp, ubicacion, localidad, codigoDePais }), // strings
    seo: z.object({ titulo, descripcion, descripcionAlCompartir: z.string().nullable(), imagen: MedioSchema.nullable() }),
    bandera: z.object({ texto: z.string(), accion: AccionSchema.nullable() }).nullable(),
    cabecera: z.object({ boton: BotonSchema }),
    pie: z.object({ nombre, descripcion, redes: z.array(RedSocialSchema), nota }),
    botonFlotante: z.object({ accion: AccionWhatsappSchema }),                  // DP6
  });
  export const ContenidoDeSitioSchema = z.object({ slug: z.string(), ajustes: AjustesSchema, secciones: z.array(SeccionSchema), avisos: z.array(z.string()).optional() });
  ```
  Y en `tipos.ts`, inferidos: `ContenidoDeSitio`, `Ajustes`, `Seccion`, `Accion`, `Boton`, un tipo
  por sección (`SeccionDeFaq`...), y `SeccionDe<T extends TipoDeSeccion>` (la sección cuyo `tipo` es
  `T`). Todo objeto del contrato es estricto en la salida del CMS: el endpoint no manda campos de
  más (lo prueba la tarea 9).
- Produces, en `cliente.ts` (lo viejo sigue igual):
  ```ts
  export const CABECERA_DE_VISTA_PREVIA = "X-Vista-Previa";
  export interface OpcionesDeObtenerSitio extends OpcionesCliente { tokenDeVistaPrevia?: string }
  export async function obtenerSitio(slug: string, opciones?: OpcionesDeObtenerSitio): Promise<ContenidoDeSitio>;
  ```
  Pide `${baseUrl}/api/sitios/${encodeURIComponent(slug)}/contenido`; sin token,
  `{ next: { revalidate: 60 } }`; con token, la cabecera y `cache: "no-store"`. Si no es `ok`,
  `ErrorCms(estado, "No se pudo obtener el sitio")`. Valida con `ContenidoDeSitioSchema`.
- Produces: `contenidoDeSabrina: ContenidoDeSitio` en `fixtures/contenidoDeSabrina.ts`: el
  contenido de hoy de Sabrina en la forma nueva, con el `slug` `sabrina`, las 12 secciones en el
  orden de `page.tsx`, todas visibles (solo las visibles viajan), `id` de cada sección igual a su
  `tipo`, `paleta: "sabrinaRosa"`, `estiloDeAnimacion: "suave"`, `bandera: null`,
  `urlDelSitio: "https://sabrinabaez.com.ar"`, los botones de la portada con la acción que tienen
  hoy (principal `whatsapp` sin mensaje, secundario `seccion` a `sabrinaPilares`), la cabecera con
  `"Charlemos"` y acción `whatsapp`, y los textos que hoy escribe el sitio (DP13) copiados letra por
  letra de `app/layout.tsx`, `app/page.tsx`, `components/Header.tsx`, `components/Experiencias.tsx`
  y `components/Contacto.tsx`. Es a la vez la entrada de la carga inicial (tarea 9) y la salida
  esperada del endpoint nuevo.

- [ ] **Step 1: Tests, en rojo** (`tests/contrato.test.ts`).
  - `el contenido de referencia cumple el contrato`.
  - `una variante desconocida falla en el borde`: `faq` con `variante: "carrusel"` lanza.
  - `un tipo desconocido falla en el borde`.
  - `un ícono fuera de la lista falla en el borde`.
  - `una acción de enlace que no es https:// falla`: `javascript:alert(1)` y `http://x` lanzan.
  - `el botón flotante solo admite WhatsApp`.
  - `la portada necesita al menos una escena`.
  - `los textos de referencia no tienen em-dash`: recorre todos los textos del fixture.
  - `el contenido de referencia tiene los mismos textos que el viejo`: cada texto del fixture viejo
    aparece en el nuevo (salvo `config.instagram` y `config.tiktok`, que se descartan, D36).
- [ ] **Step 2: Tests del cliente, en rojo** (`tests/cliente.test.ts`, con `fetch` reemplazado por
  `vi.stubGlobal`): `sin token pide con revalidate 60`, `con token manda la cabecera y no usa caché`,
  `una respuesta que no es ok lanza ErrorCms con su estado`, `valida la respuesta contra el
  contrato`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.** Ningún export viejo cambia; `SitioSabrinaSchema` y
  `obtenerSitioSabrina` siguen como están hasta la tarea 19.
- [ ] **Step 5: Verde y suite completa.** El CMS (que importa `cms-client`) pasa sin cambios.
- [ ] **Step 6: Validar rompiendo:** quitar el `refine` de https, aceptar cualquier variante,
  quitar el `no-store` del token.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): contrato de sitios con secciones, acciones y ajustes`

---

### Task 4: La colección `sitios` con sus bloques, el acceso y el aislamiento

**Juicio:** integración. Mucho de la tarea es mecánico (un bloque por tipo, espejo del contrato);
lo fino es el acceso a borradores y versiones.

Paso 1 de la mudanza (diseño, sección 14). El global no cambia. Hasta la tarea 8, publicar lo
permite `sitio.editar`, como hoy en el global.

**Confirmar en el código antes de empezar:** que `regla` acepta `campoClienta` con un camino
anidado (`"version.clienta"`), que `crearPersona` y `crearDuena` existen con las firmas del plan de
permisos, y que las fábricas operan como `ACTOR_DE_SISTEMA`.

**Files:**
- Create: `apps/cms/src/secciones/bloques/comunes.ts`, un archivo por tipo en
  `apps/cms/src/secciones/bloques/` (`faq.ts`, `testimonios.ts`, `sobreMi.ts`, `contacto.ts`,
  `marcas.ts`, `comoTrabajo.ts`, `proposito.ts`) y en `apps/cms/src/secciones/bloques/sabrina/`
  (`hero.ts`, `pilares.ts`, `experiencias.ts`, `pack.ts`, `reels.ts`), `bloques/index.ts`
- Create: `apps/cms/src/secciones/ajustes.ts`, `apps/cms/src/collections/Sitios.ts`
- Modify: `apps/cms/payload.config.ts` (`collections` suma `Sitios`; `blocks: BLOQUES`)
- Create: `apps/cms/src/migrations/<fecha>_sitios.ts` y `.json` (generada)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`
- Create: `apps/cms/tests/integracion/sitios.test.ts`,
  `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`

**Interfaces:**
- Consumes: el catálogo (tarea 1), `regla`, `reglaDeCampo`, `ocultarSinPermiso`,
  `resolverPersona`, `esActorDeSistema`, `exigir`, `PermisoDenegado`.
- Produces, en `bloques/comunes.ts`:
  ```ts
  export function campoVariante<T extends TipoDeSeccion>(tipo: T): SelectField;  // opciones: VARIANTES[tipo]; obligatorio; por defecto la primera
  export const campoVisible: CheckboxField;                                         // "visible", por defecto true
  export function campoIcono(nombre?: string): SelectField;                         // opciones: ICONOS
  export function campoImagen(nombre?: string, obligatorio?: boolean): UploadField; // medios; filterOptions: clienta del documento (data.clienta)
  export function campoVideo(nombre?: string): UploadField;                         // videos; mismo filterOptions
  export function campoEnlace(nombre: string): TextField;                           // validate: validarEnlace; custom: { esEnlace: true }
  export function campoAccion(nombre: string, tipos?: Array<Accion["tipo"]>): GroupField; // tipo (select) + mensaje / url (campoEnlace) / destino (select de TIPOS_DE_SECCION), con admin.condition
  export function campoBoton(nombre: string, opcional?: boolean): GroupField;       // texto + accion
  export const validarEnlace: (valor: unknown) => true | string;                    // la de SitioSabrina.ts, movida acá; el global la importa
  ```
- Produces, en cada archivo de bloque: `export const BLOQUE_<TIPO>: Block` (por ejemplo
  `BLOQUE_FAQ`, `BLOQUE_SABRINA_HERO`) con `slug` igual al tipo, `labels.singular` igual a
  `ETIQUETAS_DE_TIPO[tipo]`, `campoVariante(tipo)`, `campoVisible` y los campos del contrato de la
  tarea 3 con los mismos nombres. Listas como `array`; listas de textos como `array` de un campo
  `texto`. El `boton` del pack es opcional (DP7); la `accion` de cada reel es opcional y solo
  `enlace`; el máximo de 8 reels sigue (`MAXIMO_DE_REELS`, movido a `bloques/sabrina/reels.ts`).
- Produces, en `bloques/index.ts`: `export const BLOQUES: Block[]` (los 12, en el orden de
  `TIPOS_DE_SECCION`) y `export const SLUGS_DE_BLOQUE: readonly TipoDeSeccion[]`.
- Produces, en `ajustes.ts`: los campos de nivel superior del sitio salvo `clienta`, `molde` y
  `secciones`: `nombre` (texto, obligatorio, `useAsTitle`), `paleta` (select, opciones
  `CLAVES_DE_PALETA`, obligatorio), `estiloDeAnimacion` (select, `CLAVES_DE_ESTILO`, obligatorio,
  por defecto `suave`), `bandera` (grupo: `texto`, `accion` con `campoAccion`, `venceEl` fecha de
  solo día), `seo` (grupo: `titulo`, `descripcion`, `descripcionAlCompartir`, `imagen` con
  `campoImagen(..., false)`), `cabecera` (grupo: `boton`), `pie` (grupo: `nombre`, `descripcion`,
  `redes` con `icono`, `etiqueta` y `url` por `campoEnlace`, `nota`), `datosDeContacto` (grupo:
  `whatsapp`, `ubicacion`, `localidad`, `codigoDePais`), `botonFlotante` (grupo: `accion` solo
  `whatsapp`). Se pueden ordenar en pestañas sin nombre (`tabs` sin `name` no cambia la forma del
  dato).
- Produces, en `collections/Sitios.ts`: `slug: "sitios"`, `labels: { singular: "Sitio", plural:
  "Sitios" }`, `admin.useAsTitle: "nombre"`, `versions: { drafts: { autosave: false } }` (máximo por
  documento, el de Payload: 100). Campos: `clienta` (relación a `clientas`, obligatoria, única),
  `molde` (select `CLAVES_DE_MOLDE`, obligatorio), los de `ajustes.ts`, y `secciones` (`blocks`,
  `blocks: []`, `blockReferences: SLUGS_DE_BLOQUE`, `filterOptions` con los tipos del molde de
  `data.molde`). Acceso:
  ```ts
  read: regla("sitio.ver", { campoClienta: "clienta" }),
  readVersions: regla("sitio.ver", { campoClienta: "version.clienta" }),
  create: regla("clientas.crear"),
  update: regla("sitio.editar", { campoClienta: "clienta" }), // la tarea 8 le suma sitio.publicar
  delete: regla("clientas.borrar"),
  admin.hidden: ocultarSinPermiso("sitio.ver"),
  ```
  Campos `clienta` y `molde`: acceso de campo `create: reglaDeCampo("clientas.crear")`,
  `update: reglaDeCampo("clientas.editar")`. Hook `beforeChange` `soloAxsCambiaMoldeYClienta`, en
  `Sitios.ts`: en `update`, si cambió `clienta` o `molde` respecto de `originalDoc`, exige
  `clientas.editar` (con `exigir`; mensaje propio de la tabla "Mensajes"), salvo
  `ACTOR_DE_SISTEMA`; corre también con `overrideAccess`.
- Produces, en `fabricas.ts`:
  ```ts
  export async function contenidoMinimoDeSitio(clienta: Clienta): Promise<Record<string, unknown>>; // molde sabrina; portada con una escena y una foto de la clienta, y proposito, marcas y faq visibles: pasa todas las reglas
  export async function crearSitio(clienta: Clienta, opciones?: { publicado?: boolean; datos?: Record<string, unknown> }): Promise<Sitio>; // como ACTOR_DE_SISTEMA; por defecto publicado, con contenidoMinimoDeSitio
  export async function ultimaVersionDe(sitio: Pick<Sitio, "id">): Promise<Sitio>; // find draft: true
  export async function publicadoDe(sitio: Pick<Sitio, "id">): Promise<Sitio | null>; // la fila de la tabla principal, o null si está en borrador
  ```

- [ ] **Step 1: El test de una base con contenido, primero** (`mudanza-de-contenido.test.ts`,
  D23 de `2026-11-test-cms-suite`). `beforeAll`: corre la carga inicial (`seedSabrina`), guarda el
  cuerpo de `GET /api/sitios/sabrina` y las filas del global, corre el `down()` de la migración de
  esta tarea y después su `up()`, con `{ db: payload.db.drizzle, payload, req }`.
  - `sumar la colección de sitios a una base con contenido no cambia el endpoint`: el cuerpo es
    igual al de antes.
  - `sumar la colección de sitios no toca el global`: las filas son iguales.
  - `revertir y volver a aplicar deja la base lista`: después, `crearSitio` funciona.
- [ ] **Step 2: Tests del acceso, en rojo** (`sitios.test.ts`). Cada rechazo comprueba que nada
  cambió.
  - `una persona con sitio.ver lee el sitio de su clienta y no el de otra`, por REST (lista y por
    id) y con la API local con `overrideAccess: false`.
  - `nadie sin sesión lee un sitio por la API de Payload`: `GET /api/sitios` da 403.
  - Foco 1: `una persona de otra clienta no lee las versiones de un sitio`: `GET
    /api/sitios/versions` no trae ninguna del sitio ajeno; `GET /api/sitios/versions/<id>` da 403 o
    404; `GET /api/sitios/<id>?draft=true` da 403 o 404; con la API local `findVersions` con
    `overrideAccess: false` y ella como `user`, nada. El test fija los códigos que responde de
    verdad Payload 3.93.0.
  - `la regla de leer versiones filtra por la clienta del sitio`: `Sitios.access.readVersions`
    llamado directo da `{ "version.clienta": { in: [<sus clientas>] } }` para una dueña y `true`
    para el dueño de Axs (aísla `campoClienta` en versiones; sin él, falla).
  - `una persona de otra clienta no restaura una versión de un sitio ajeno`: `POST
    /api/sitios/versions/<id>` da 403 o 404 y el sitio sigue igual.
  - `con sitio.editar se guarda un borrador del sitio propio`: `PATCH /api/sitios/<id>?draft=true`
    da 200; `ultimaVersionDe` tiene el cambio; `publicadoDe` no.
  - `solo Axs crea y borra un sitio`: una dueña recibe 403 en `POST` y `DELETE`; el dueño de Axs,
    201 y 200.
  - `una dueña no cambia el molde ni la clienta de su sitio`: por REST, `PATCH` con `clienta` de
    otra da 200 con la clienta sin cambiar (acceso de campo); con la API local con
    `overrideAccess: true` y ella como `user`, `Forbidden` con el mensaje de la tabla (aísla el
    hook). El dueño de Axs sí lo cambia.
  - `un sitio por clienta`: crear un segundo sitio para la misma clienta da 400.
  - `el menú oculta Sitios a quien no tiene sitio.ver`: `admin.hidden` llamado directo.
  - `las fotos que se ofrecen en un bloque son las de la clienta del sitio`: el `filterOptions` de
    `campoImagen` llamado directo con `data: { clienta: 7 }` da `{ clienta: { equals: 7 } }`, aunque
    quien edita sea el dueño de Axs.
  - `el panel solo ofrece los tipos del molde`: el `filterOptions` del campo `secciones` llamado
    directo con `data: { molde: "sabrina" }` da los 12 tipos.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** bloques, ajustes y colección con las interfaces de arriba.
- [ ] **Step 5: Migración** (`payload migrate:create sitios`) contra una base `axs_verif_sitios`
  propia, con los arreglos de las restricciones globales. Revisar los identificadores de más de 63
  caracteres (restricciones globales) y anotar en la cabecera de la migración los `dbName` usados.
  Confirmar en la migración generada cómo nombra Payload las tablas de los bloques con
  `blockReferences` y anotarlo en `decisiones.md`. Regenerar `payload-types.ts`.
- [ ] **Step 6: Fábricas** con las interfaces de arriba.
- [ ] **Step 7: Verde y suite completa.** `arnes.test.ts` ve la migración nueva;
  `endpoint-sitio.test.ts` pasa sin cambios.
- [ ] **Step 8: Validar rompiendo:** cada regla de acceso de `Sitios` (y quitar `campoClienta` de
  `read` y de `readVersions`, una por vez), el acceso de campo de `clienta` y de `molde`, el hook
  `soloAxsCambiaMoldeYClienta` (y su excepción del actor de sistema), `unique` de `clienta`,
  `admin.hidden`, cada `filterOptions`.
- [ ] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): colección de sitios con secciones en bloques, junto al global`

---

### Task 5: La guardia de archivos en uso mira los sitios

**Juicio:** integración.

**Confirmar en el código antes de empezar:** la firma actual de `impedirBorrarArchivoEnUso` en
`archivosDeClienta.ts` y desde dónde la llaman `Medios.ts` y `Videos.ts` (al terminar el proyecto
de permisos).

**Files:**
- Modify: `apps/cms/src/collections/archivosDeClienta.ts`, `Medios.ts`, `Videos.ts`
- Create: `apps/cms/src/secciones/archivosEnUso.ts`
- Create: `apps/cms/tests/unitarios/secciones/archivosEnUso.test.ts`,
  `apps/cms/tests/integracion/archivos-en-uso.test.ts`

**Interfaces:**
- Consumes: `BLOQUES` y `Sitios` (tarea 4).
- Produces, en `secciones/archivosEnUso.ts` (sin Payload salvo tipos):
  ```ts
  export type Biblioteca = "medios" | "videos";
  export function rutasDeArchivo(campos: Field[], bloques: Block[], biblioteca: Biblioteca): string[]; // por ejemplo "seo.imagen", "secciones[sabrinaHero].escenas[].imagen"
  export function usaArchivo(datos: unknown, campos: Field[], bloques: Block[], biblioteca: Biblioteca, idArchivo: number): boolean; // datos con depth 0
  ```
- Modifies: `impedirBorrarArchivoEnUso(biblioteca: Biblioteca, mensaje: string): CollectionBeforeDeleteHook`.
  Mira, con `overrideAccess: true`, `depth: 0` y el `req` de la operación: el global
  `sitio-sabrina` (lo publicado, como hoy, hasta la tarea 19), y de cada sitio lo publicado
  (`find` sin `draft`) y el último borrador (`find` con `draft: true`). Las versiones viejas no
  cuentan (diseño, sección 15). Los mensajes de hoy no cambian.

- [ ] **Step 1: Tests, en rojo.**
  - Unitarios: `encuentra la imagen del SEO`, `encuentra las imágenes dentro de cada bloque y de
    sus listas`, `encuentra los videos de los reels`, `no confunde una red social con una imagen`.
  - Integración (cada uno con su clienta, su sitio y su archivo):
    `no se borra una foto que usa lo publicado de un sitio` (400 con el mensaje de hoy; la foto y su
    archivo siguen); `no se borra una foto que usa solo el último borrador`; `no se borra la imagen
    del SEO de un sitio`; `no se borra un video de un reel de un sitio`; `se borra una foto que solo
    usaba una versión vieja`; `el global sigue protegiendo sus fotos` (los tests de hoy de
    `medios.test.ts` y `videos.test.ts` pasan sin cambios).
  - Riesgo 8 del diseño: `restaurar una versión cuya foto se borró deja el campo vacío y publicarla
    falla por obligatorio`: restaurar como borrador (`POST /api/sitios/versions/<id>?draft=true`)
    da 200 con la foto vacía; publicar después da 400 con el error de obligatorio de Payload en la
    ruta de la foto. El test fija el mensaje que da Payload 3.93.0.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** no mirar el borrador, no mirar lo publicado, buscar por el
  nombre `imagen` en vez de por la configuración (falla el del SEO), no mirar el global.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): un archivo que usa un sitio, publicado o en borrador, no se borra`

---

### Task 6: Las reglas de cada guardado

**Juicio:** integración.

Reglas 1, 7, 8 y 9 de la sección 6 del diseño, y una que el diseño no lista entre las de cada
guardado pero que protege el aislamiento: **los archivos de un sitio son de su clienta**. El
`filterOptions` de las fotos y los videos es validación de Payload, que no corre en un borrador
(`fields/hooks/beforeChange/promise.js:121`): sin esta regla, un borrador podría apuntar a la foto
de otra clienta.

**Files:**
- Create: `apps/cms/src/secciones/reglas/cadaGuardado.ts`, `apps/cms/src/secciones/reglas/hooks.ts`,
  `apps/cms/src/secciones/reglas/recorrer.ts`
- Modify: `apps/cms/src/collections/Sitios.ts`, los archivos de `bloques/` (cada campo de texto con
  `maxLength`, DP22)
- Create: `apps/cms/tests/unitarios/secciones/reglasDeCadaGuardado.test.ts`,
  `apps/cms/tests/integracion/reglas-de-cada-guardado.test.ts`

**Interfaces:**
- Consumes: `MOLDES`, `esVarianteDe`, `ETIQUETAS_DE_TIPO` (tarea 1), `BLOQUES`, `Sitios` (tarea 4).
- Produces, en `reglas/recorrer.ts` (sin Payload salvo tipos):
  ```ts
  export interface CampoEncontrado { ruta: string; campo: Field; valor: unknown } // ruta como la del path de Payload: "secciones.2.items.0.pregunta"
  export function recorrerCampos(campos: Field[], bloques: Block[], datos: unknown): CampoEncontrado[];
  ```
- Produces, en `reglas/cadaGuardado.ts` (sin Payload salvo tipos):
  ```ts
  export interface Incumplimiento { ruta: string; mensaje: string }
  export function incumplimientosDeCadaGuardado(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Incumplimiento[];
  ```
  `datos` es el documento entero (`{ ...originalDoc, ...data }`). Cubre: regla 1 (cada tipo de
  `secciones` y su `variante`, `paleta` y `estiloDeAnimacion` contra `MOLDES[datos.molde]`); regla 7
  (todo campo `select` de íconos, por sus opciones); regla 8 (todo campo con `custom.esEnlace`:
  vacío o `validarEnlace`); regla 9 (todo texto con `maxLength`). Con los mensajes de la tabla.
- Produces, en `reglas/hooks.ts`:
  ```ts
  export const reglasDeCadaGuardado: CollectionBeforeChangeHook;     // lanza ValidationError con todos los incumplimientos
  export const archivosDeLaClientaDelSitio: CollectionBeforeChangeHook; // busca los ids de recorrerCampos en medios y videos con overrideAccess y el req; uno que no existe o es de otra clienta: ValidationError
  ```
  Los dos corren en `create` y `update`, borradores incluidos, para todos (también el actor de
  sistema y con `overrideAccess`), en `beforeChange` de `Sitios`, antes de
  `soloAxsCambiaMoldeYClienta`.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar:** qué `data` recibe el
`beforeChange` de la colección en un `PATCH` parcial (`collections/operations/utilities/update.js`)
y en `restoreVersion` (`restoreVersion.js:198-208`); la regla se evalúa siempre sobre
`{ ...originalDoc, ...data }`.

- [ ] **Step 1: Tests unitarios, en rojo:** uno por regla y por caso: tipo fuera del molde,
  variante fuera del molde (`faq` con `abierta`, que el molde de Sabrina todavía no ofrece, DP2),
  paleta y estilo fuera del molde (`sabrinaAlternativa`, `sin-animacion`), ícono fuera de la
  lista, enlace `javascript:` en el pie y en un reel y en una acción, texto de un carácter más que
  su máximo, `recorrerCampos` dentro de listas de bloques; y `un documento válido no tiene
  incumplimientos`.
- [ ] **Step 2: Tests de integración, en rojo.** Cada uno guarda **un borrador por REST**
  (`PATCH /api/sitios/<id>?draft=true` como la dueña de la clienta del sitio), espera 400 con la
  ruta y el mensaje de la tabla, y comprueba que `ultimaVersionDe` no cambió:
  - `un borrador no puede usar una sección que el molde no tiene`, `una variante que el molde no
    ofrece`, `una paleta que el molde no ofrece`, `un estilo que el molde no ofrece`.
  - `un borrador no puede usar un ícono fuera de la lista`.
  - `un borrador no puede guardar un enlace que no es https://` (pie, reel y acción).
  - `un borrador no puede pasar el largo máximo de un texto`.
  - `un borrador no puede usar una foto de otra clienta`, `ni un video de otra clienta`, `ni un
    archivo que no existe`.
  - `las reglas de cada guardado valen también para el sistema`: la API local con
    `user: ACTOR_DE_SISTEMA` y un tipo fuera del molde lanza `ValidationError`.
  - Una barrera, un test: `al publicar, Payload también rechaza un ícono fuera de la lista` y `un
    texto más largo que su máximo`, con el hook quitado por `vi.spyOn` sobre el arreglo de hooks
    (aísla la validación de Payload, con su mensaje); los de borrador de arriba aíslan el hook
    (Payload no valida borradores). Para la regla 1 la segunda barrera es el `filterOptions` del
    campo `secciones`, que la tarea 4 ya prueba directo.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** y poner los `maxLength` de DP22 en cada campo de texto. Anotar en
  `decisiones.md` la tabla de largos con su porqué.
- [ ] **Step 5: Verde y suite completa.** `contenidoMinimoDeSitio` y `contenidoDeSabrina` pasan
  todas las reglas.
- [ ] **Step 6: Validar rompiendo:** cada rama de `incumplimientosDeCadaGuardado`,
  `archivosDeLaClientaDelSitio` (el de otra clienta y el inexistente), que el hook mire solo `data`
  y no el documento entero (falla un `PATCH` parcial), y una exención para el actor de sistema.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): las reglas que protegen el dato corren en cada guardado, también en borrador`

---

### Task 7: Las reglas de publicación y el efecto de cada operación

**Juicio:** integración.

Reglas 2, 3 (obligatorias y mínimo), 4, 5, 6, 10, la validez de las acciones `seccion`, y el
botón del pack todavía no disponible (DP7). Corren solo cuando la operación publica (DP8, DP10).

**Files:**
- Create: `apps/cms/src/secciones/publicacion.ts`, `apps/cms/src/secciones/reglas/publicacion.ts`
- Modify: `apps/cms/src/secciones/reglas/hooks.ts`, `apps/cms/src/collections/Sitios.ts`
- Create: `apps/cms/tests/unitarios/secciones/reglasDePublicacion.test.ts`,
  `apps/cms/tests/integracion/reglas-de-publicacion.test.ts`,
  `apps/cms/tests/integracion/efecto-de-publicar.test.ts`

**Interfaces:**
- Consumes: `MOLDES`, `FAMILIAS`, `ETIQUETAS_DE_TIPO`, `Incumplimiento` (tarea 6).
- Produces, en `secciones/publicacion.ts`:
  ```ts
  export type EfectoSobreLoPublicado = "ninguno" | "publica" | "despublica";
  export const anotarEfecto: CollectionBeforeOperationHook;   // calcula el efecto y lo guarda por req (WeakMap privado)
  export function efectoDeLaOperacion(req: PayloadRequest): EfectoSobreLoPublicado | undefined;
  export function calcularEfecto(entrada: {
    operacion: "create" | "update" | "restoreVersion";
    draft: boolean;
    estadoPedido: "draft" | "published" | undefined;   // args.data._status, o el _status de la versión al restaurar
    estadoDeLaUltimaVersion: "draft" | "published" | undefined;
    estadoPublicado: "draft" | "published" | undefined; // el de la tabla principal antes de la operación
  }): EfectoSobreLoPublicado;
  ```
  `anotarEfecto` lee lo que necesita con `overrideAccess: true`, `depth: 0` y el `req`
  (`findByID` sin `draft` para la tabla principal; `findVersionByID` al restaurar). Un `update` con
  `where` (varios sitios) lanza `PermisoDenegado("Los sitios se editan de a uno.")` para toda
  persona, salvo `ACTOR_DE_SISTEMA` (DP8).
- Produces, en `reglas/publicacion.ts` (sin Payload salvo tipos):
  ```ts
  export function incumplimientosDePublicacion(datos: Record<string, unknown>, molde: Molde): Incumplimiento[];
  ```
  Solo mira las secciones visibles para las reglas 3, 4, 5 y la acción `seccion`. La regla 10 vale
  para `faq.items`, `testimonios.testimonios`, `sobreMi.parrafos`, `marcas.marcas`,
  `comoTrabajo.pasos`, `sabrinaPilares.pilares`, `sabrinaExperiencias.experiencias`,
  `sabrinaPack.incluye`, `sabrinaReels.reels` (DP23) y `pie.redes`; quien implementa revisa en cada
  componente si tiene versión vacía y anota en `decisiones.md` la lista final.
- Produces, en `reglas/hooks.ts`: `reglasDePublicacion: CollectionBeforeChangeHook`: si
  `efectoDeLaOperacion(req)` es `"publica"` o no hay efecto anotado (DP10), lanza `ValidationError`
  con los incumplimientos de `{ ...originalDoc, ...data }`. Sin exentos.

**Confirmar en las fuentes de Payload 3.93.0 antes de implementar**, y fijar cada caso con un test
de `efecto-de-publicar.test.ts`: (a) un `PATCH` sin `draft` y sin `_status` sobre un sitio
publicado sin borrador posterior (publica); (b) el mismo `PATCH` cuando hay un borrador más nuevo
que lo publicado: qué `_status` queda en la tabla principal (`utilities/update.js:41-43`, `190-235`);
si queda en borrador, el efecto es `despublica`; (c) `draft=true` con `_status: "published"`
(publica, `update.js:41`); (d) restaurar sin `draft` una versión publicada (publica) y una en
borrador (despublica si estaba publicada, `restoreVersion.js:240-247`); (e) restaurar con
`draft=true` (ninguno); (f) la API local `restoreVersion` no tiene `draft` en 3.93
(`collections/operations/local/restoreVersion.js`): restaura con el estado de la versión.

- [ ] **Step 1: Tests unitarios, en rojo:** `calcularEfecto` para cada combinación de arriba y para
  `create` (con y sin `_status: "published"`); `incumplimientosDePublicacion` para cada regla con un
  molde de prueba armado con `armarMolde` (tres secciones seguidas de la misma familia, ocultas que
  cortan la seguidilla, obligatoria oculta, obligatoria ausente, mínimo de visibles contando las
  obligatorias, al principio fuera de lugar, tipo repetido, dos testimonios destacados, dos pilares
  grandes, dos bandas, lista vacía, acción a una sección oculta y a una quitada, pack con botón); y
  `el contenido de referencia de Sabrina no tiene incumplimientos`.
- [ ] **Step 2: Tests de integración, en rojo** (`reglas-de-publicacion.test.ts`). Por cada regla,
  dos tests con su propio sitio: `un borrador que <incumple> se guarda` (200 con `draft=true`) y
  `publicarlo se rechaza` (400 con la ruta y el mensaje de la tabla; `publicadoDe` sin cambiar). La
  regla 5 se prueba en integración solo si el molde `sabrina` tiene tres tipos de la misma familia;
  si no, alcanza con la unitaria y se anota (un tipo de molde de prueba no cabe en el `select` de
  `molde`). Además:
  - Foco 5: `no se publica un botón que lleva a una sección oculta` (la portada con su botón
    secundario a `sabrinaPilares` y los pilares ocultos) `ni a una quitada`.
  - `publicar exige los obligatorios`: un borrador con la portada sin título se guarda; publicarlo da
    400 con el error de Payload.
  - `las reglas de publicación valen también para el sistema`.
- [ ] **Step 3: Tests del efecto, en rojo** (`efecto-de-publicar.test.ts`): los casos (a) a (f) de
  arriba por REST, cada uno con el efecto que anota `anotarEfecto` (leído con
  `efectoDeLaOperacion` desde un `afterOperation` de prueba o comprobando el estado resultante con
  `publicadoDe`), y Foco 2: `restaurar como borrador una versión publicada no corre las reglas de
  publicación`: con una regla de prueba que rechaza todo al publicar (`vi.spyOn`), la restauración
  con `draft=true` pasa y la que no lo lleva se rechaza. `editar varios sitios de una vez se
  rechaza`: `PATCH /api/sitios?where[id][in]=<a>,<b>` como el dueño de Axs da 403.
- [ ] **Step 4: Correrlos y verlos fallar.**
- [ ] **Step 5: Implementar.** `anotarEfecto` es el primer `beforeOperation` de `Sitios`;
  `reglasDePublicacion` va en `beforeChange` después de `reglasDeCadaGuardado`.
- [ ] **Step 6: Verde y suite completa.**
- [ ] **Step 7: Validar rompiendo:** cada regla de publicación; decidir desde `data._status` en vez
  del efecto (falla el de restaurar como borrador); no fallar cerrado sin efecto anotado; contar las
  ocultas en el mínimo; dejar pasar el `update` con `where`.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): reglas de publicación del molde, que corren solo cuando el sitio queda publicado`

---

### Task 8: Publicar y despublicar: el permiso `sitio.publicar`

**Juicio:** integración, de riesgo alto (riesgo 3 del diseño).

**Confirmar en el código antes de empezar:** cómo elige `migracion-de-perfiles.test.ts` las
migraciones que baja y sube (si toma "desde `perfiles_y_alcance` en adelante", las de este cambio
entran solas; si es una lista fija, se le suman las dos de esta tarea), la lista de permisos de
Editora en `adoptarPermisos.ts`, y la forma final de `CASOS` en `permisos-por-clave.test.ts`
(`Record<ClavePermiso, CasoDePermiso>` después de la tarea 8 de permisos).

**Files:**
- Modify: `apps/cms/src/permisos/modulos/sitio.ts`
- Modify: `apps/cms/src/secciones/publicacion.ts`, `apps/cms/src/collections/Sitios.ts`
- Create: `apps/cms/src/migrations/<fecha>_permiso_sitio_publicar.ts` y `.json` (generada: suma el
  valor al tipo enumerado de los permisos del perfil, DP3 de permisos)
- Create: `apps/cms/src/migrations/<fecha>_datos_sitio_publicar.ts` (en blanco con
  `payload migrate:create datos_sitio_publicar`, cuerpo en SQL a mano)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/src/scripts/adoptarPermisos.ts` (Editora suma `sitio.publicar`, DP18)
- Modify: `apps/cms/tests/soporte/fabricas.ts` (`PERFILES_INICIALES_ESPERADOS`)
- Modify: `apps/cms/tests/unitarios/permisos/catalogo.test.ts`, `motor.test.ts`,
  `apps/cms/tests/integracion/permisos-por-clave.test.ts`, `migracion-de-perfiles.test.ts`,
  `adoptar-permisos.test.ts`
- Create: `apps/cms/tests/integracion/publicar.test.ts`,
  `apps/cms/tests/integracion/migracion-sitio-publicar.test.ts`

**Interfaces:**
- Produces: en `PERMISOS_SITIO`, `{ clave: "sitio.publicar", etiqueta: "Publicar el sitio",
  descripcion: <a elección, sin em-dash>, nivel: "clienta", requiere: ["sitio.editar"], reservado:
  false }`. El catálogo pasa a 25 claves: 18 de nivel clienta y 7 de plataforma.
- Produces, en `publicacion.ts`: `exigirPermisoDePublicar: CollectionBeforeOperationHook`, después
  de `anotarEfecto`: con efecto `publica`, `exigir(req, "sitio.publicar")`; con `despublica`,
  `exigir(req, "clientas.editar")`; salvo `ACTOR_DE_SISTEMA`; sin persona, `PermisoDenegado`. Corre
  también con `overrideAccess` y en `create`. El filtro por clienta de esos permisos ya lo pone la
  regla de acceso (no se repite acá).
- Produces, en `Sitios.ts`: `update` pasa a ser una regla que combina `regla("sitio.editar", {
  campoClienta: "clienta" })` con `regla("sitio.publicar", { campoClienta: "clienta" })` cuando
  `data?._status === "published"` (DP9): si alguna da `false`, `false`; si las dos dan un `Where`,
  los dos unidos con `and`. La combinación vive en `permisos/acceso.ts` como
  `reglaConPermisoExtra(base: ClavePermiso, extra: ClavePermiso, cuando: (args: AccessArgs) => boolean, opciones?: OpcionesDeRegla): Access`.
- Produces: la migración de datos (`up`) inserta una fila `sitio.publicar` en los permisos de cada
  perfil que tiene `sitio.editar` y no la tiene; `down` borra todas las filas `sitio.publicar`. La
  cabecera dice por qué va aparte de la de esquema (restricciones globales).
- Produces, en `CASOS`: `sitio.publicar` (clienta): el caso crea un sitio publicado de su clienta;
  `intentar` hace `PATCH /api/sitios/<id>` sin `draft` cambiando `nombre`; `true` si la tabla
  principal cambió, `false` si respondió 403 y no cambió.

**Tests existentes que cambian, y por qué:**
- `catalogo.test.ts`: `tiene exactamente las 24 claves del diseño` pasa a 25 con `sitio.publicar`;
  el nivel y el `requiere` de la tabla suman la fila; los reservados no cambian.
- `motor.test.ts`: `el perfil dueña tiene los 17 de nivel clienta` pasa a 18; `el perfil dueño de
  Axs tiene los 24 permisos` pasa a 25.
- `PERFILES_INICIALES_ESPERADOS`: Editora suma `sitio.publicar` (12 permisos), porque así queda
  después de todas las migraciones; `adoptar-permisos.test.ts` lo compara campo por campo y pasa
  sin cambiar su comprobación.

- [ ] **Step 1: Tests de la migración, en rojo** (`migracion-sitio-publicar.test.ts`): baja las dos
  migraciones de esta tarea, crea por SQL un perfil de clienta con `sitio.editar` y otro sin él,
  las sube: `todo perfil con sitio.editar recibe sitio.publicar` (Editora incluida), `un perfil sin
  sitio.editar no lo recibe`, `los perfiles dueños no guardan permisos y la dueña lo tiene por su
  clave` (por el motor), `revertir y volver a aplicar deja lo mismo`.
- [ ] **Step 2: Tests de los caminos, en rojo** (`publicar.test.ts`), cada uno con su sitio
  publicado y una persona con `sitio.editar` y sin `sitio.publicar` (un perfil de la fábrica). Cada
  rechazo comprueba con `publicadoDe` que lo publicado no cambió:
  - `sin sitio.publicar se guarda un borrador`: 200, lo publicado igual.
  - Camino 1, `sin sitio.publicar no se publica guardando como publicado`: `PATCH ?draft=true` con
    `_status: "published"` da 403. Aísla la regla de acceso: `Sitios.access.update` llamado directo
    con `data: { _status: "published" }` da `false`. Aísla el hook: la API local con
    `overrideAccess: true`, `draft: true`, `_status: "published"` y la persona como `user` lanza
    `PermisoDenegado` con `Hace falta el permiso "sitio.publicar".`.
  - Camino 2, `sin sitio.publicar no se publica guardando sin modo borrador`: `PATCH` sin `draft`
    da 403 (solo lo ve el hook: la regla de acceso no lo distingue, DP9); con la API local y
    `overrideAccess: true`, `PermisoDenegado`.
  - Camino 3, `sin sitio.publicar no se restaura una versión publicada`: `POST
    /api/sitios/versions/<id>` sin `draft` da 403; la regla de acceso lo frena con el `data` que le
    pasa Payload (ver camino 1); con la API local `restoreVersion` y `overrideAccess: true`,
    `PermisoDenegado`.
  - `restaurar como borrador no pide sitio.publicar`: con `?draft=true`, 200 y lo publicado igual.
  - `con sitio.publicar se publica por los tres caminos`: 200 cada uno y lo publicado cambia.
  - Despublicar (D43): `con sitio.publicar no se despublica`: `PATCH` sin `draft` con
    `_status: "draft"` da 403 y sigue publicado; `restaurar sin modo borrador una versión en
    borrador tampoco` (Foco 2); con la API local y `overrideAccess: true`, `PermisoDenegado` con
    `Hace falta el permiso "clientas.editar".`. `el dueño de Axs despublica`: 200 y `publicadoDe`
    da `null`.
  - `una persona de otra clienta con sitio.publicar no publica el sitio ajeno`: 403 o 404.
  - `sin persona no se publica, ni con la API local sin reglas`: `PermisoDenegado`.
  - `el sistema publica sin permiso`: `ACTOR_DE_SISTEMA` con la API local, 200.
- [ ] **Step 3: Caso por permiso** `sitio.publicar` en `CASOS`, con la forma de arriba.
- [ ] **Step 4: Correrlos y verlos fallar.**
- [ ] **Step 5: Implementar** el permiso, `reglaConPermisoExtra`, el hook, las dos migraciones
  (`payload migrate:create permiso_sitio_publicar` contra una base `axs_verif_*`, y la de datos a
  mano), `adoptarPermisos` y las fábricas. Regenerar `payload-types.ts`.
- [ ] **Step 6: Suite completa.** El test de control del arnés ve las 25 claves con su caso.
- [ ] **Step 7: Validar rompiendo:** cada camino por separado en el hook (publica por estado
  pedido, por `draft` ausente, por restaurar, despublica por `PATCH` y por restaurar), la
  condición de la regla de acceso, el filtro por clienta del permiso extra, la excepción del actor
  de sistema, la fila de la migración de datos, y Editora sin `sitio.publicar` en `adoptarPermisos`.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): permiso sitio.publicar en los tres caminos, y despublicar solo para Axs`

---

### Task 9: El endpoint nuevo

**Juicio:** integración.

**Files:**
- Create: `apps/cms/src/secciones/contrato/armarContenido.ts`, `apps/cms/src/secciones/contrato/bandera.ts`
- Modify: cada archivo de `apps/cms/src/secciones/bloques/` (exporta su mapeador)
- Create: `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts`
- Create: `apps/cms/src/seed/contenidoDeSabrina.ts`
- Modify: `apps/cms/tests/soporte/http.ts` (enruta `/api/sitios/<slug>/contenido` a su handler con
  `params`)
- Create: `apps/cms/tests/unitarios/secciones/bandera.test.ts`,
  `apps/cms/tests/integracion/endpoint-contenido.test.ts`

**Interfaces:**
- Consumes: el contrato (tarea 3), `consultarRateLimit` (`apps/cms/src/lib/rateLimit.ts`),
  `asegurarMedio`, `asegurarVideo` (`seed/sabrina.ts`), `ACTOR_DE_SISTEMA`.
- Produces, en cada bloque: `export function aContrato<Tipo>(bloque: <bloque de payload-types>, contexto: ContextoDeArmado): SeccionDe<Tipo>`,
  y en `bloques/index.ts` `MAPEADORES: { [T in TipoDeSeccion]: (bloque: unknown, contexto: ContextoDeArmado) => SeccionDe<T> }`.
  Fotos a `{ url, textoAlternativo, ancho?, alto? }` y videos a `{ url }`, como hoy (`aMedioDto` y
  `aVideoDto` de la ruta vieja, movidas a `contrato/armarContenido.ts`).
- Produces, en `contrato/bandera.ts`:
  `export function banderaVigente(bandera: Sitio["bandera"], ahora: Date): Ajustes["bandera"]`
  (DP16; `null` sin texto o vencida).
- Produces, en `contrato/armarContenido.ts`:
  ```ts
  export interface ContextoDeArmado { ahora: Date; vistaPrevia: boolean }
  export function armarContenidoDeSitio(sitio: Sitio, clienta: Clienta, contexto: ContextoDeArmado): ContenidoDeSitio; // solo visibles, en orden
  ```
- Produces: `GET /api/sitios/[slug]/contenido`: límite de peticiones como la ruta vieja (respuesta
  429 igual); busca la clienta por `slug` y su sitio publicado (`_status: "published"`, sin `draft`,
  `overrideAccess: true`, profundidad que pueble los archivos); sin clienta o sin publicado, 404 con
  `{ error: "Sitio no encontrado" }`, sin detalles internos. Esta tarea no lee la cabecera de vista
  previa (la tarea 16).
- Produces, en `seed/contenidoDeSabrina.ts`:
  `export async function cargarContenidoDeSabrina(payload: Payload): Promise<Sitio>`: sube las
  fotos y los videos de `contenidoDeSabrina` con `asegurarMedio`/`asegurarVideo`, y crea o
  actualiza el sitio de la clienta `sabrina` publicado, como `ACTOR_DE_SISTEMA`. Le pone
  `dominio: "sabrinabaez.com.ar"` a la clienta si está vacío. La usan los tests desde esta tarea y
  la carga inicial desde la tarea 19.

- [ ] **Step 1: Tests de la bandera, en rojo** (Foco 4): con `venceEl` el 14 de diciembre,
  `se ve el 14 a las 23:59 de Argentina` (`2026-12-15T02:59:00Z`), `no se ve el 15 a las 00:00 de
  Argentina` (`2026-12-15T03:00:00Z`), `sin vencimiento se ve siempre`, `sin texto no hay bandera`.
  Quien implementa confirma cómo guarda Payload una fecha de solo día y lo anota.
- [ ] **Step 2: Tests del endpoint, en rojo** (`endpoint-contenido.test.ts`; `beforeAll` corre
  `cargarContenidoDeSabrina`):
  - `devuelve el contenido de referencia`: sin `id` de secciones y sin los datos del archivo (el
    `sinDatosDelArchivo` de `endpoint-sitio.test.ts`, movido a `tests/soporte/contrato.ts`), igual
    a `contenidoDeSabrina`.
  - `no devuelve ningún campo fuera del contrato`: el cuerpo es igual a
    `ContenidoDeSitioSchema.parse(cuerpo)`.
  - `solo trae las secciones visibles, en el orden guardado` (con un sitio propio).
  - `un sitio sin versión publicada responde 404` y `un slug que no existe responde 404`, con el
    cuerpo de arriba y sin detalles internos (las mismas comprobaciones de `endpoint-sitio.test.ts`).
  - `sirve lo publicado aunque haya un borrador más nuevo`.
  - `una bandera vencida no llega`.
  - `la URL del sitio sale del dominio de la clienta` y `sin dominio, la URL es nula`.
  - `cada imagen apunta al CMS y sirve el archivo` y `cada video se entrega como video/mp4`.
  - `respeta el límite de peticiones por IP`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.** La ruta nueva no choca con `/api/sitios/sabrina` (otra
  profundidad) ni con el `[...slug]` de Payload (un segmento dinámico le gana a uno de captura). Se
  comprueba con un test: `la API de Payload de sitios sigue respondiendo`: `GET /api/sitios/<id>`
  como el dueño de Axs da 200.
- [ ] **Step 5: Verde y suite completa.** `endpoint-sitio.test.ts` pasa sin cambios.
- [ ] **Step 6: Validar rompiendo:** dejar pasar las ocultas, servir el borrador, el filtro por
  `_status`, el corte de la bandera (un minuto antes y después), el 404 sin publicado.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): endpoint del contenido de un sitio por su slug`

---

### Task 10: La copia del global a `sitios`

**Juicio:** integración.

Paso 2 de la mudanza. Un script de `payload run`, no una migración (D34).

**Files:**
- Create: `apps/cms/src/scripts/copiarSitioDeSabrina.ts` (la función), `apps/cms/src/scripts/copiar.ts`
  (el punto de entrada)
- Modify: `apps/cms/package.json` (script `"sitios:copiar": "payload run src/scripts/copiar.ts"`)
- Modify: `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`
- Create: `apps/cms/tests/unitarios/secciones/datosDesdeElGlobal.test.ts`

**Interfaces:**
- Consumes: `PALETAS` de `@axs/secciones/paletas` (DP12, tarea 2), `MOLDES`, `ACTOR_DE_SISTEMA`,
  `armarContenidoDeSitio` (tarea 9).
- Produces, en `copiarSitioDeSabrina.ts`:
  ```ts
  export const TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO: { seo: { titulo: string; descripcion: string; descripcionAlCompartir: string }; botonDeLaCabecera: string; tituloTambienOrganizo: string; formulario: { etiquetaNombre: string; etiquetaContacto: string; etiquetaMensaje: string; textoDelBoton: string }; confirmacion: { titulo: string; texto: string; textoDelEnlace: string }; localidad: string; codigoDePais: string }; // DP13, letra por letra del sitio de hoy
  export function paletaDelAcento(acento: string, molde: Molde): ClavePaleta | undefined; // sin distinguir mayúsculas
  export function datosDelSitioDesdeElGlobal(global: SitioSabrinaGlobal, idClienta: number, paleta: ClavePaleta): Record<string, unknown>; // pura
  // SitioSabrinaGlobal: el tipo que genera payload-types.ts para el global, importado con ese alias (choca de nombre con el SitioSabrina del contrato viejo)
  export type ResultadoDeCopia =
    | { estado: "copiado"; idDelSitio: number }
    | { estado: "yaExistia"; idDelSitio: number }
    | { estado: "detenido"; motivos: string[] };
  export async function copiarSitioDeSabrina(payload: Payload): Promise<ResultadoDeCopia>;
  ```
  En este orden: (1) si la clienta `sabrina` ya tiene sitio, `yaExistia` y no escribe nada; (2) lee
  el global con `depth: 0` y `overrideAccess: true`; (3) si `paletaDelAcento` no encuentra paleta,
  `detenido` con `El acento guardado es <valor> y no coincide con ninguna paleta del molde sabrina: <clave> (<valor>), ...`;
  (4) crea el sitio publicado con `user: ACTOR_DE_SISTEMA` y los datos de
  `datosDelSitioDesdeElGlobal`; un `ValidationError` (un obligatorio vacío, una regla de
  publicación, entre ellas la 5) se devuelve como `detenido` con cada ruta y mensaje, y como la
  creación falló, no queda nada escrito.
  `datosDelSitioDesdeElGlobal`: molde `sabrina`, estilo `suave`, bandera vacía, secciones en el
  orden de `page.tsx` todas visibles salvo los reels sin elementos (DP23), los botones de la portada
  con su acción de hoy, cada reel con `accion` `enlace` si tiene enlace y nula si no (DP4), cada
  pilar con `lugar` y `nota` nula si no tiene (DP4), `pie` desde `redes`, `datosDeContacto` desde
  `config.whatsapp`, `redes.ubicacion` y los textos de hoy, y los textos de DP13.
- Produces: `copiar.ts`, como `adoptar.ts`: llama a `copiarSitioDeSabrina` con `getPayload`, imprime
  el resultado (con `detenido`, "No se copió nada." y los motivos) y sale con 0 si copió o ya
  existía, y con 1 si se detuvo o falló. Espera a `main()` con `await`. La cabecera deja la línea
  exacta que se escribe, por ejemplo
  `DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=<tmp> pnpm --filter @axs/cms sitios:copiar`.
  No lo importa ningún archivo de `src/app` ni `payload.config.ts`.

- [ ] **Step 1: Tests, en rojo**, en `mudanza-de-contenido.test.ts` (sigue el D23: base hasta el
  paso 1, global cargado, copia, comparación). Un `describe` nuevo que carga el global con
  `seedSabrina` y corre la copia:
  - `copiar el global de Sabrina crea su sitio publicado` y `el endpoint nuevo devuelve el contenido
    de referencia`: con el dominio de la clienta cargado antes (como el paso 4 del desarrollador,
    la copia no lo toca), sin ids ni datos del archivo, igual a `contenidoDeSabrina`.
  - `copiar el global no lo cambia`.
  - `copiar dos veces no cambia nada`: el segundo resultado es `yaExistia` y la cantidad de
    versiones no cambia.
  - `si el acento no coincide con ninguna paleta, no escribe nada y lo dice`: el global con
    `#123456` (escrito con `ACTOR_DE_SISTEMA`, por el riesgo de `filterOptions` en globales que
    explica `seed/sabrina.ts`); `detenido` con el valor y las opciones; ningún sitio.
  - `el acento se compara sin mayúsculas`: `#d98ba0` copia.
  - `si falta algo obligatorio, no escribe nada y dice qué`: la portada sin escenas; `detenido`
    con la ruta.
  - Foco 3: `un global sin reels copia la sección oculta y la página sigue sin dibujarla`, `un reel
    sin enlace copia la acción vacía`, `un reel sin descripción copia el texto vacío`, `un pilar sin
    nota copia la nota vacía`, cada uno con el endpoint nuevo cumpliendo el contrato.
- [ ] **Step 2: Tests unitarios, en rojo** (`datosDesdeElGlobal.test.ts`): `paletaDelAcento` con
  y sin coincidencia y sin mayúsculas; `cada campo del global tiene su lugar en los datos del sitio
  o está entre los descartados` (recorre los campos de `SitioSabrina` y exige que cada hoja la lea
  `datosDelSitioDesdeElGlobal` o figure en `["config.acento", "config.acentoSuave",
  "config.instagram", "config.tiktok"]`: los dos primeros los reemplaza la paleta, los otros dos no
  se muestran, D36).
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** la función, el punto de entrada y el script. Quien implementa
  comprueba en las fuentes de Payload 3.93.0 cómo `payload run` pasa los argumentos y si `payload
  run` resuelve `@axs/secciones/paletas` como resuelve `@axs/cms-client/fixtures` en la carga
  inicial.
- [ ] **Step 5: Verde y suite completa.**
- [ ] **Step 6: Validar rompiendo:** que escriba algo antes de detenerse, que compare con
  mayúsculas, que copie dos veces, que deje visibles los reels vacíos, cada mapeo de DP4.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): comando sitios:copiar que pasa el contenido de Sabrina a la colección de sitios`

---

### Task 11: El endpoint viejo sale de `sitios`

**Juicio:** integración. Toca lo que ve el público: termina con capturas.

Paso 3 de la mudanza: el endpoint viejo pasa al adaptador; el sitio todavía no cambia de código.

**Files:**
- Create: `apps/cms/src/globals/contratoDelGlobal.ts` (el armado de hoy, sacado de la ruta)
- Create: `apps/cms/src/secciones/contrato/adaptadorViejo.ts`
- Modify: `apps/cms/src/app/api/sitios/sabrina/route.ts`
- Modify: `apps/cms/src/globals/SitioSabrina.ts` (oculto y de solo lectura, DP20)
- Modify: `apps/cms/src/seed/sabrina.ts` (al final corre `copiarSitioDeSabrina`)
- Modify: `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`,
  `apps/cms/tests/integracion/endpoint-sitio.test.ts`, `permisos-por-clave.test.ts`,
  `carga-inicial.test.ts` (si cuenta documentos)

**Interfaces:**
- Consumes: `armarContenidoDeSitio` (tarea 9), `copiarSitioDeSabrina` (tarea 10), `PALETAS`.
- Produces, en `contratoDelGlobal.ts`:
  `export function armarContratoDesdeElGlobal(global: SitioSabrinaGlobal): SitioSabrina | { error: string; estado: number }`
  (el cuerpo de hoy de la ruta, sin cambiar una línea de lo que arma).
- Produces, en `adaptadorViejo.ts`:
  ```ts
  export const DESCARTADOS_DEL_CONTRATO_VIEJO = ["config.instagram", "config.tiktok"] as const;
  export function armarContratoViejo(contenido: ContenidoDeSitio): SitioSabrina; // pura: config.acento y acentoSuave desde PALETAS[ajustes.paleta]; pilares lugar -> variante; nota nula -> sin nota; reel accion -> enlace ("" si nula); redes desde pie y datosDeContacto
  ```
- Produces: `GET /api/sitios/sabrina` busca el sitio publicado de la clienta `sabrina`, arma
  `armarContratoViejo(armarContenidoDeSitio(...))`; sin sitio publicado, 404 (DP19). El límite de
  peticiones no cambia.
- Produces: el global con `admin.hidden: true` y `update: () => false` (la carga inicial escribe con
  `overrideAccess`, que no mira la regla).

**Tests existentes que cambian, y por qué:**
- `endpoint-sitio.test.ts`, `no filtra detalles internos cuando el contenido todavía no se cargó`:
  sin sitio publicado el endpoint responde 404 `{ error: "Sitio no encontrado" }` (DP19), no 422;
  las comprobaciones de que no filtra detalles siguen.
- `endpoint-sitio.test.ts`, `devuelve el mismo contenido que el fixture de referencia`: la
  referencia pasa a ser el fixture viejo sin `DESCARTADOS_DEL_CONTRATO_VIEJO`.
- `endpoint-sitio.test.ts`, `un reel guardado sin descripción llega como texto vacío...` y `un sitio
  sin reels cargados entrega la sección vacía`: editan el sitio (con la API local como
  `ACTOR_DE_SISTEMA`, publicado) en lugar del global, porque el endpoint ya no lo lee.
- `permisos-por-clave.test.ts`, casos `sitio.ver` y `sitio.editar`: pasan a `sitios` (`GET
  /api/sitios` incluye el sitio del caso; `PATCH /api/sitios/<id>?draft=true` guarda el borrador),
  cada caso con su sitio de `crearSitio`; `usaSitio` se quita de los casos que lo tenían.

- [ ] **Step 1: El test de contrato, en rojo** (`mudanza-de-contenido.test.ts`; con la carga
  inicial, que desde esta tarea también copia):
  - `la salida armada desde el global es igual a la del adaptador sobre la copia, salvo los
    descartados`: `sinDatosDelArchivo(armarContratoDesdeElGlobal(global))` sin los descartados es
    igual a `sinDatosDelArchivo(armarContratoViejo(...))`.
  - `lo único que el modelo nuevo no guarda es la lista exacta de descartados`: las rutas de hojas
    que tiene la salida del global y no tiene la del adaptador son exactamente
    `DESCARTADOS_DEL_CONTRATO_VIEJO`, ni una más ni una menos.
  - Foco 3: los cuatro casos de la tarea 10 (sin reels, reel sin enlace, reel sin descripción, pilar
    sin nota) dan la misma salida por los dos caminos.
- [ ] **Step 2: Tests del global, en rojo:** `el global no aparece en el menú`; `nadie edita el
  global por la API`: `POST /api/globals/sitio-sabrina` como el dueño de Axs da 403 y no cambia.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar** y cambiar los tests de la lista.
- [ ] **Step 5: Verde y suite completa.**
- [ ] **Step 6: Comparar capturas** con el procedimiento del encabezado (`tarea-11/`): el sitio,
  sin cambiar su código, lee el endpoint viejo armado desde `sitios`. Cero diferencias.
- [ ] **Step 7: Validar rompiendo:** cada mapeo del adaptador (sobre todo `nota` y `enlace`), un
  descartado de más o de menos en la lista, la ruta leyendo el global, el global editable.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): el endpoint de Sabrina se arma desde la colección de sitios`

---

### Task 12: Cierre de la fase 1

**Juicio:** integración. No cambia código salvo los arreglos que destape, cada uno con su test y su
commit.

**Files:** ninguno del repo, salvo arreglos.

- [ ] **Step 1: Los pasos del desarrollador sobre una copia, camino `push`.** Copiar `axs_cms` a
  `axs_verif_secciones_push` con `pg_dump`/`pg_restore` (sin escribir en el origen y sin pasarla a
  migraciones). Con el código de esta rama y `DATABASE_URI` en la línea de comando, repetir los
  pasos 2 a 5 de la sección 14 del diseño: levantar el CMS en desarrollo en el puerto 3101 para que
  `push` cree las tablas (anotar si `push` pregunta algo y qué), correr `sitios:copiar` con la línea
  de su cabecera, cargar el dominio de Sabrina si está vacío, mirar
  `/api/sitios/sabrina/contenido` y `/api/sitios/sabrina`. Si la copia se detiene, anotar por qué
  y no seguir: es un hallazgo para Fabricio. Anotar si hay perfiles con `sitio.editar` sin
  `sitio.publicar` (`push` no corre la migración de datos, DP18).
- [ ] **Step 2: Capturas** del sitio de esta rama contra esa copia, comparadas con la referencia.
  Una diferencia que venga de contenido que el desarrollador editó (distinto del fixture) no es un
  defecto: se explica mostrando el dato.
- [ ] **Step 3: Romper reglas sobre una copia del código** (un `git worktree` en un directorio
  temporal fuera del repo), una por una: cada regla de las tareas 4 a 11. La suite nota cada una.
  Anotar la tabla de reglas rotas y tests que fallaron.
- [ ] **Step 4: Anotar** en `decisiones.md` el SHA del último commit de la fase 1 (lo usa la tarea
  21 como "código del paso 1").
- [ ] **Step 5: Desmontar** las bases `axs_verif_*`, el worktree y lo levantado, y comprobar que el
  entorno quedó como estaba.

---

## Fase 2: el sitio sobre la biblioteca

### Task 13: El sitio de Sabrina lee el contrato nuevo

**Juicio:** integración. Toca lo que ve el público: termina con capturas.

El sitio cambia de contrato en un solo commit (diseño, sección 13). Los componentes siguen en el
sitio; los de catálogo se mudan en la tarea 14.

**Files:**
- Create: `packages/secciones/src/acciones.ts`, `packages/secciones/src/renderizador/Renderizador.tsx`,
  `packages/secciones/src/renderizador/registro.ts`
- Create: `packages/secciones/tests/acciones.test.ts`, `packages/secciones/tests/renderizador.test.tsx`
- Modify: `packages/secciones/package.json` (React y Framer Motion como dependencias de par y de
  desarrollo, misma versión), `packages/secciones/src/index.ts`
- Create: `sites/influencers/sabrina/lib/registro.ts`
- Modify: `sites/influencers/sabrina/app/page.tsx`, `app/layout.tsx`, `app/robots.ts`,
  `app/sitemap.ts`, `lib/sitio.ts`, y cada componente de `components/`
- Create: `sites/influencers/sabrina/tests/registro.test.ts`,
  `sites/influencers/sabrina/tests/sinTextosEscritos.test.ts`

**Interfaces:**
- Consumes: el contrato (tarea 3), `PALETAS`, `variablesDePaleta` (tarea 2), `obtenerSitio`.
- Produces, en `packages/secciones/src/acciones.ts`:
  ```ts
  export interface EnlaceDeAccion { href: string; abreEnOtraPestana: boolean }
  export function enlaceDeAccion(accion: Accion, ajustes: Pick<Ajustes, "datosDeContacto">): EnlaceDeAccion;
  // whatsapp: https://wa.me/<solo dígitos>[?text=<mensaje codificado>], otra pestaña; enlace: la url, otra pestaña; seccion: #<anclaDe(destino)>, misma pestaña
  ```
- Produces, en `packages/secciones/src/renderizador/`:
  ```ts
  export interface PropiedadesDeSeccion<S extends Seccion> { seccion: S; ajustes: Ajustes }
  export type ComponenteDeSeccion<S extends Seccion> = (props: PropiedadesDeSeccion<S>) => ReactNode;
  export type Registro = { readonly [T in TipoDeSeccion]?: { readonly [V in VarianteDe<T>]?: ComponenteDeSeccion<SeccionDe<T>> } };
  export function combinarRegistros(...registros: Registro[]): Registro; // lanza Error si dos registran el mismo tipo y variante
  export function Renderizador(props: { secciones: readonly Seccion[]; ajustes: Ajustes; registro: Registro }): ReactNode;
  // lanza Error(`Sin componente para ${tipo}.${variante}`) si falta
  ```
  Cada componente pone `id={anclaDe(seccion.tipo)}` en su elemento de sección.
- Produces, en `sites/influencers/sabrina/lib/`: `SLUG_DEL_SITIO = "sabrina"` (DP24) en `sitio.ts`
  (`enlaceWhatsapp` se va: lo reemplaza `enlaceDeAccion`), y `REGISTRO_DE_SABRINA: Registro` en
  `registro.ts` con los 12 componentes.
- El `layout` arma `generateMetadata` y `generateViewport` desde `obtenerSitio(SLUG_DEL_SITIO)`:
  título, plantilla `"%s · <nombre>"`, descripción, Open Graph y Twitter (`descripcionAlCompartir`),
  `metadataBase` y `canonical` desde `urlDelSitio` (si es nula, sin ellos), `themeColor` desde la
  paleta del sitio. Sin `keywords` (D36). La paleta en `<html>` pasa a ser la de `ajustes.paleta`.
  `robots` y `sitemap` usan `urlDelSitio`. La página arma el JSON-LD desde `ajustes` (`nombre`,
  `pie.descripcion`, `datosDeContacto.ubicacion`, `localidad`, `codigoDePais`, las URL de
  `pie.redes`), la cabecera, el pie y el botón flotante desde sus ajustes, y las secciones con
  `Renderizador`. El formulario de contacto abre WhatsApp con lo escrito (DP5) y después muestra la
  confirmación de hoy con sus textos del CMS.

- [ ] **Step 1: Tests, en rojo.**
  - Paquete (`acciones.test.ts`): `WhatsApp arma el enlace con solo dígitos`, `con mensaje lo
    codifica`, `una sección lleva a su ancla sin prefijo`, `un enlace se abre en otra pestaña`.
  - Paquete (`renderizador.test.tsx`, con `renderToStaticMarkup` de `react-dom/server`): `dibuja
    las secciones en el orden recibido`, `falla con un tipo sin componente`, `combinar dos registros
    que repiten un tipo falla`.
  - Sitio (`registro.test.ts`): `cada tipo y variante del molde de Sabrina tiene componente`.
  - Sitio (`sinTextosEscritos.test.ts`): `ningún componente escribe un texto visible`: busca en
    `components/` y `app/` texto entre `>` y `<` con letras, y los atributos `placeholder`, `title`
    y `alt` con texto literal. Las etiquetas `aria-label` quedan permitidas (D36). Hoy falla con
    "Charlemos", "También organizo" y el formulario.
- [ ] **Step 2: Correrlos y verlos fallar.** Quien implementa confirma en la documentación de
  Vitest 5.1.0 y Vite 8.3.8 cómo se activa el JSX automático de React sin `@vitejs/plugin-react`
  (no se suma).
- [ ] **Step 3: Implementar.** Cada componente recibe su `SeccionDe<Tipo>` y `ajustes`. Pilares
  lee `lugar`; los reels, su `accion`; la portada, sus botones; Experiencias,
  `tituloTambienOrganizo`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Comparar capturas** (`tarea-13/`): cero diferencias. Además, con un sitio propio
  en la base de capturas con los pilares ocultos (Foco 5), comprobar en el HTML que no hay
  `id="pilares"` ni un enlace a `#pilares`.
- [ ] **Step 6: Validar rompiendo:** un texto escrito de vuelta en un componente, una variante del
  molde sin componente, el ancla con prefijo.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(sabrina): el sitio se arma con la lista de secciones del contrato nuevo`

---

### Task 14: `packages/secciones`: el catálogo compartido

**Juicio:** mecánico. Es una mudanza: ningún cambio de comportamiento.

**Files:**
- Create: `packages/secciones/src/basicos/Icono.tsx`, `Reveal.tsx`
- Create: `packages/secciones/src/catalogo/` con un archivo por tipo y variante (`faq/Acordeon.tsx`,
  `testimonios/DestacadoYLista.tsx`, `sobreMi/FotoAlCostado.tsx`, `contacto/Formulario.tsx`,
  `marcas/Franja.tsx`, `comoTrabajo/Pasos.tsx`, `proposito/Frase.tsx`) y `catalogo/registro.ts`
- Create: `packages/secciones/tests/catalogo.test.tsx`, `packages/secciones/tests/sinColoresEscritos.test.ts`
- Delete: `sites/influencers/sabrina/components/Faq.tsx`, `Testimonios.tsx`, `SobreMi.tsx`,
  `Contacto.tsx`, `Marcas.tsx`, `ComoTrabajo.tsx`, `Proposito.tsx`, `Icono.tsx`, `Reveal.tsx`
- Modify: `sites/influencers/sabrina/lib/registro.ts`, los componentes exclusivos que importaban
  `Icono` o `Reveal`, `app/layout.tsx` y `app/globals.css` (variables de fuente)

**Interfaces:**
- Produces: `REGISTRO_DE_CATALOGO: Registro` (los 7 tipos con su primera variante), `Icono`,
  `Reveal`, exportados desde `@axs/secciones`. `REGISTRO_DE_SABRINA` pasa a ser
  `combinarRegistros(REGISTRO_DE_CATALOGO, <las 5 exclusivas>)`.
- Las secciones de catálogo usan `var(--fuente-titulos)` y `var(--fuente-texto)` y ninguna clase del
  sitio; el sitio define esas variables con Cormorant Garamond y Mulish (`--fuente-serif` y
  `--fuente-sans` cambian de nombre). Las exclusivas de Sabrina pueden seguir usando sus clases.

- [ ] **Step 1: Tests, en rojo** (en el paquete):
  - `cada tipo y variante de cada molde tiene componente` (recorre `MOLDES` contra
    `REGISTRO_DE_CATALOGO` más el registro de cada sitio a medida que se le pase; acá, solo los de
    catálogo).
  - `cada sección de catálogo se arma con el contenido de referencia` (`renderToStaticMarkup` de la
    sección de `contenidoDeSabrina`) `y muestra sus textos`.
  - `ningún archivo del paquete tiene un color escrito`, salvo `src/paletas/` (DP12).
  - `ninguna sección de catálogo nombra una fuente`: sin `font-family` con nombre ni las variables
    de fuente del sitio.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Mudar** los archivos sin cambiar lo que dibujan. `transpilePackages` del sitio ya
  incluye `@axs/secciones` (tarea 2).
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Comparar capturas** (`tarea-14/`): cero diferencias.
- [ ] **Step 6: Validar rompiendo:** un color escrito en el paquete, una fuente nombrada, una
  variante sin componente.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor(secciones): las secciones de catálogo pasan al paquete compartido`

---

### Task 15: Los estilos de animación

**Juicio:** integración.

`suave` es el movimiento de hoy; `sin-animacion` se comporta como quien pidió menos movimiento:
todo estático y Lenis apagado (diseño, sección 7).

**Files:**
- Create: `packages/secciones/src/movimiento/ProveedorDeMovimiento.tsx`, `movimiento/seMueve.ts`
- Create: `packages/secciones/tests/movimiento.test.tsx`
- Modify: `packages/secciones/src/basicos/Reveal.tsx`, `catalogo/faq/Acordeon.tsx` y todo componente
  que hoy llama a `useReducedMotion`
- Modify: `sites/influencers/sabrina/components/Hero.tsx`, `PasarelaReels.tsx`, `LenisProvider.tsx`,
  `app/layout.tsx`, `app/globals.css`
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`estilos: ["suave", "sin-animacion"]`)
- Create: `sites/influencers/sabrina/tests/movimiento.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function ProveedorDeMovimiento(props: { estilo: ClaveEstilo; children: ReactNode }): ReactNode; // pone data-movimiento en un contenedor
  export function useSeMueve(): boolean; // false si el estilo es sin-animacion o si el dispositivo pide menos movimiento (useReducedMotion)
  ```
  Es la única función que pregunta si se mueve. Toda regla CSS bajo
  `@media (prefers-reduced-motion: reduce)` vale también bajo `[data-movimiento="sin-animacion"]`
  (los `@keyframes` de `globals.css` incluidos). `LenisProvider` no monta Lenis si `useSeMueve()`
  es falso.

- [ ] **Step 1: Tests, en rojo.**
  - Paquete: `con sin-animacion no hay estados iniciales ocultos` (el HTML de `Reveal` y del
    acordeón no lleva `opacity:0` ni `transform`), `con suave sí`, `useSeMueve es falso con
    sin-animacion aunque el dispositivo no pida menos movimiento`.
  - Paquete y sitio: `nadie más pregunta al dispositivo`: `useReducedMotion` y
    `prefers-reduced-motion` en JavaScript aparecen solo en `movimiento/seMueve.ts`.
  - Sitio: `cada regla de menos movimiento vale también para sin-animacion`: cada selector dentro de
    `@media (prefers-reduced-motion: reduce)` de `globals.css` tiene su par con
    `[data-movimiento="sin-animacion"]`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** El molde de Sabrina suma `sin-animacion` recién cuando todo lo
  anterior pasa (DP2). El unitario de la tarea 6 que usaba `sin-animacion` como estilo fuera del
  molde pasa a usar una clave de un molde de prueba armado con `armarMolde`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Comparar capturas** (`tarea-15/`): con `suave`, cero diferencias. Además, con el
  sitio de la base de capturas en `sin-animacion` y **sin** emular menos movimiento, la página
  entera tiene que ser idéntica a la referencia con menos movimiento (es lo que el estilo promete).
- [ ] **Step 6: Validar rompiendo:** un componente que vuelva a llamar `useReducedMotion`, Lenis
  montado con `sin-animacion`, una regla CSS sin su par.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): estilos de animación suave y sin animación`

---

### Task 16: La vista previa

**Juicio:** integración, de riesgo alto (riesgo 1 del diseño). Tiene un paso de diseño chico: la
lista de avisos arriba de la página.

**Files:**
- Create: `apps/cms/src/secciones/vistaPrevia/token.ts`, `apps/cms/src/secciones/vistaPrevia/avisos.ts`
- Modify: `apps/cms/src/collections/Sitios.ts` (`admin.preview`),
  `apps/cms/src/app/api/sitios/[slug]/contenido/route.ts`
- Create: `apps/cms/tests/unitarios/secciones/token.test.ts`,
  `apps/cms/tests/integracion/vista-previa.test.ts`
- Create: `sites/influencers/sabrina/app/vista-previa/route.ts`
- Create: `packages/secciones/src/basicos/AvisosDeVistaPrevia.tsx`
- Modify: `sites/influencers/sabrina/app/page.tsx`, `app/layout.tsx`
- Create: `sites/influencers/sabrina/tests/vistaPrevia.test.ts`

**Interfaces:**
- Consumes: `puede`, `filtroDeClientas`, `personaDe` (motor y puerta de permisos),
  `incumplimientosDePublicacion`, `recorrerCampos`, `armarContenidoDeSitio`,
  `CABECERA_DE_VISTA_PREVIA`.
- Produces, en `vistaPrevia/token.ts` (DP14):
  ```ts
  export const VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS = 10;
  export interface DatosDelToken { sitio: number; persona: number; vence: number } // vence en milisegundos
  export function firmarTokenDeVistaPrevia(datos: { sitio: number; persona: number }, secreto: string, ahora: Date): string;
  export function leerTokenDeVistaPrevia(token: string, secreto: string, ahora: Date): DatosDelToken | null; // null si está mal formado, la firma no coincide o venció
  ```
- Produces, en `vistaPrevia/avisos.ts`:
  `export function avisosDeVistaPrevia(datos: Record<string, unknown>, molde: Molde, campos: Field[], bloques: Block[]): string[]`
  (los mensajes de `incumplimientosDePublicacion` y uno por campo obligatorio vacío, DP21).
- Produces: `admin.preview(doc, { req })` en `Sitios`: si la persona puede `sitio.ver` sobre la
  clienta del documento, `<base>/vista-previa?token=<token>` con la base de DP15; si no, o sin base,
  `null`. Nunca usa el `token` de sesión que Payload le pasa.
- Produces: el endpoint, con la cabecera `X-Vista-Previa`: valida el token (firma, vencimiento, que
  `sitio` sea el del slug, que la persona exista y siga pudiendo `sitio.ver` sobre esa clienta);
  cualquier falla, 401 `{ error: "Vista previa no válida" }`. Si vale, lee el último borrador
  (`draft: true`), sin caché, deja afuera las secciones ocultas y las que no cumplen su esquema
  (nombrándolas en `avisos`, DP21) y suma `avisos`. Sin cabecera, lo de la tarea 9.
- Produces: `GET /vista-previa?token=` en el sitio: `obtenerSitio(SLUG_DEL_SITIO, {
  tokenDeVistaPrevia })`; si responde, enciende `draftMode()`, guarda el token en la cookie
  `vista-previa` (`httpOnly`, `sameSite: "lax"`, `secure` en producción, vida del token) y redirige a
  `/`; si no, redirige a `/` sin encender nada (sin texto escrito en el sitio). La página, con
  `draftMode` encendido, pide con el token de la cookie y dibuja `AvisosDeVistaPrevia` arriba si
  hay avisos; si el CMS responde 401, dibuja lo publicado.

**Confirmar en la documentación de Next 16.4.6 antes de implementar** (Context7): que leer
`draftMode()` no vuelve dinámica la página para el público y que `cookies()` se lee solo con
`draftMode` encendido, así lo publicado sigue armándose como hoy.

- [ ] **Step 1: Tests del token, en rojo:** `un token recién firmado se lee`, `vencido da null`,
  `con la firma cambiada da null`, `con los datos cambiados y la firma vieja da null`, `mal formado
  da null`, `con otro secreto da null`.
- [ ] **Step 2: Tests de la vista previa, en rojo** (`vista-previa.test.ts`; cada rechazo
  comprueba que el cuerpo no trae contenido):
  - `con un token válido el endpoint devuelve el último borrador, sin las ocultas`.
  - `sin token devuelve lo publicado aunque haya borrador`.
  - Riesgo 1 y Foco 1: `un token vencido se rechaza`, `un token de otro sitio se rechaza`, `el token
    de una persona sin sitio.ver se rechaza`, `el token de una persona que perdió el permiso después
    de firmarlo se rechaza`, `el token de una persona de otra clienta se rechaza`, `un token
    alterado se rechaza`: todos 401 con el mismo cuerpo.
  - `la vista previa lista lo que impediría publicar`: un borrador con dos testimonios destacados
    trae ese mensaje en `avisos`; `una sección que no cumple su esquema queda afuera y se nombra`.
  - `admin.preview no da dirección a quien no puede ver el sitio` y `nunca lleva el token de
    sesión`: llamado directo, con y sin el permiso, y con `URL_BASE_DE_VISTA_PREVIA` y sin ella.
- [ ] **Step 3: Tests del sitio, en rojo** (`vistaPrevia.test.ts`, llamando al handler de la ruta
  con `obtenerSitio` reemplazado): `un token que el CMS acepta enciende el modo borrador y guarda la
  cookie`, `uno que rechaza redirige sin encender nada`.
- [ ] **Step 4: Correrlos y verlos fallar.**
- [ ] **Step 5: Implementar.** `AvisosDeVistaPrevia` sigue el skill de diseño: una franja sobria
  arriba, con los colores de la paleta, sin tapar la página.
- [ ] **Step 6: Verde y suite completa.**
- [ ] **Step 7: Comparar capturas** (`tarea-16/`): lo publicado, cero diferencias. Aparte, capturas
  de la vista previa con avisos a 1440 y 390, para que Fabricio apruebe la franja.
- [ ] **Step 8: Validar rompiendo:** cada comprobación del endpoint con token (firma, vencimiento,
  sitio, persona, permiso), `admin.preview` con el token de sesión, servir ocultas en la vista
  previa, la cookie sin `httpOnly`.
- [ ] **Step 9: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat: vista previa del borrador con un token propio de vida corta`

---

### Task 17: La segunda variante de preguntas y la paleta alternativa

**Juicio:** diseño. Sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`
(sección 1: nada de crema genérico con bronce). Las propone quien construye; Fabricio las aprueba
con capturas antes de fusionar la rama (D41). El sitio publicado de Sabrina sigue con la paleta y
la variante de hoy.

**Files:**
- Create: `packages/secciones/src/catalogo/faq/Abierta.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts`, `packages/secciones/src/paletas/sabrina.ts`
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`faq: ["acordeon", "abierta"]`,
  `paletas: ["sabrinaRosa", "sabrinaAlternativa"]`), `ETIQUETAS_DE_PALETA`
- Modify: `packages/secciones/tests/catalogo.test.tsx`, `paletas.test.ts`

**Interfaces:**
- Produces: `abierta`, con todas las respuestas a la vista, familia `preguntas`. `sabrinaAlternativa`
  con todos los `TOKENS_DE_PALETA`, dentro de la marca de Sabrina, con contraste AA del texto chico
  sobre su fondo (como hoy `acentoTexto`). Su etiqueta del panel la elige quien la diseña.

- [ ] **Step 1: Tests, en rojo:** `la variante abierta muestra todas las respuestas`, `cada sección
  de cada molde se arma con cada paleta de su molde` (cada componente del registro de catálogo y de
  Sabrina, con `contenidoDeSabrina`, bajo cada paleta), `el contraste del texto chico pasa AA en
  cada paleta` (`acentoTexto` y `textoSecundario` sobre `fondo` y `superficie`, 4,5:1).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar.**
- [ ] **Step 4: Verde y suite completa.** Las reglas de la tarea 6 ya aceptan `abierta` y la paleta
  nueva para el molde de Sabrina (lo comprueba el unitario de la tarea 6, que se ajusta: deja de
  usarlas como ejemplo de "fuera del molde" y usa una clave inventada en un molde de prueba).
- [ ] **Step 5: Comparar capturas** (`tarea-17/`): lo publicado, cero diferencias.
- [ ] **Step 6: Capturas para aprobar:** en la base de capturas, el sitio con cada combinación de
  paleta y variante de preguntas, la página entera a 1440 y 390, con y sin menos movimiento.
  Guardarlas en `.superpowers/sdd/capturas/aprobar-tarea-17/` y listarlas en el informe.
- [ ] **Step 7: Validar rompiendo:** un token que falta en la paleta nueva, la variante sin
  registrar.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): preguntas abiertas y paleta alternativa para Sabrina`

---

### Task 18: La bandera de descuento y el botón del pack

**Juicio:** diseño. Sigue el skill de diseño y las reglas anti-IA. Fabricio aprueba con capturas.

La bandera es una franja en el flujo de la página, arriba de todo y nunca encima de las fotos; la
cabecera fija se corre solo mientras la franja se ve; sin bandera el público no ve nada distinto
(diseño, sección 5). El pack recibe el aspecto de su botón (DP7).

**Files:**
- Create: `packages/secciones/src/basicos/Bandera.tsx`, `packages/secciones/src/basicos/BotonDeAccion.tsx`
- Modify: `sites/influencers/sabrina/app/page.tsx`, `components/Header.tsx`, `components/Pack.tsx`
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts` (se quita la regla del pack de DP7) y sus
  tests
- Create: `packages/secciones/tests/bandera.test.tsx`

**Interfaces:**
- Produces: `Bandera(props: { bandera: NonNullable<Ajustes["bandera"]>; ajustes: Ajustes }): ReactNode`
  y `BotonDeAccion(props: { boton: Boton; ajustes: Ajustes; variante: "principal" | "secundario" }): ReactNode`.
  El corrimiento de la cabecera no usa `addEventListener('scroll')`: CSS o `IntersectionObserver`.

- [ ] **Step 1: Tests, en rojo:** `sin bandera no se dibuja nada` (el HTML de la página es el
  mismo), `la bandera muestra su texto y su acción`, `una bandera sin acción no es un enlace`, `el
  pack con botón lo dibuja y sin botón no`; en el CMS, `un pack con botón se publica`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Comparar capturas** (`tarea-18/`): sin bandera y sin botón del pack, cero
  diferencias.
- [ ] **Step 6: Capturas para aprobar:** con bandera (con y sin acción, texto largo hasta su
  máximo) y con botón del pack, a 1440 y 390, arriba de todo y después de bajar, con cada paleta.
  En `.superpowers/sdd/capturas/aprobar-tarea-18/`.
- [ ] **Step 7: Validar rompiendo:** dibujar la bandera vencida (la filtra el CMS: falla el test de
  la tarea 9 si se quita), la cabecera corrida sin bandera.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): bandera de descuento y botón del pack`

---

### Task 19: Quitar lo viejo

**Juicio:** integración, de riesgo alto (riesgo 2 del diseño).

Paso 4 de la mudanza: se van el global, su endpoint, `SitioSabrinaSchema`, `obtenerSitioSabrina`,
el fixture viejo, el adaptador, la copia y `clientas.theme`.

**Files:**
- Delete: `apps/cms/src/globals/SitioSabrina.ts`, `apps/cms/src/globals/contratoDelGlobal.ts`,
  `apps/cms/src/app/api/sitios/sabrina/route.ts`, `apps/cms/src/secciones/contrato/adaptadorViejo.ts`,
  `apps/cms/src/scripts/copiarSitioDeSabrina.ts`, `apps/cms/src/scripts/copiar.ts`,
  `packages/cms-client/src/fixtures/sabrina.ts`, `apps/cms/tests/integracion/endpoint-sitio.test.ts`
- Modify: `apps/cms/payload.config.ts` (sin `globals`), `apps/cms/src/collections/Clientas.ts` (sin
  `theme`), `apps/cms/src/collections/archivosDeClienta.ts` (la guardia deja de mirar el global),
  `apps/cms/src/seed/sabrina.ts` (carga con `cargarContenidoDeSabrina`), `apps/cms/package.json` (sin
  `sitios:copiar`), `apps/cms/tests/soporte/http.ts`
- Modify: `packages/cms-client/src/esquemas.ts`, `tipos.ts`, `cliente.ts`, `index.ts`,
  `fixtures/index.ts`, `package.json`
- Modify: `apps/cms/src/permisos/acceso.ts` (sin `reglaDeGlobal` si nadie más la usa, con sus tests)
- Create: `apps/cms/src/migrations/<fecha>_quitar_sitio_sabrina.ts` y `.json`
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`
- Modify: `apps/cms/tests/soporte/fabricas.ts`, `apps/cms/tests/integracion/mudanza-de-contenido.test.ts`,
  `carga-inicial.test.ts`, y todo test que lea o escriba `sitio-sabrina`

**Interfaces:**
- Produces, en `fabricas.ts`: `cargarGlobalConElEsquemaAnterior(datos: { nombre: string }): Promise<void>`
  (SQL crudo: una fila del global con `config_nombre`; el único lugar de los tests que escribe las
  tablas viejas).
- Produces: la migración generada suelta las tablas del global y la columna `theme`; antes, a mano,
  si el global tiene contenido (`config_nombre` no nulo) y la clienta `sabrina` no tiene fila en
  `sitios`, `RAISE EXCEPTION` con
  `El contenido del sitio de Sabrina no se copió a la colección de sitios. Correr sitios:copiar con el código anterior antes de esta migración.`
  `down()` rearma las tablas vacías (el contenido no vuelve: lo dice la cabecera).
- Produces: en `cms-client` quedan los esquemas de elementos de DP3 y `ErrorCms`; se van
  `ConfigSitioSchema`, `SeccionHeroSchema` y los demás `Seccion*Schema`, `PilarSchema`,
  `ReelSchema`, `SitioSabrinaSchema`, sus tipos y `obtenerSitioSabrina`.

**Tests existentes que cambian, y por qué:** `endpoint-sitio.test.ts` se borra (su endpoint ya no
existe; lo cubre `endpoint-contenido.test.ts`, que suma `no filtra detalles internos` si le
faltaba). `carga-inicial.test.ts` compara el sitio en lugar del global. Los tests de la guardia que
usaban el global usan un sitio. Quien implementa nombra en su informe cada test tocado y por qué.

- [ ] **Step 1: El test que reemplaza al de D23, en rojo** (`mudanza-de-contenido.test.ts`, que
  pierde lo de la copia y el adaptador): baja la migración nueva, carga el global por SQL,
  `la migración que quita el global se niega si Sabrina no tiene sitio` (lanza con el mensaje de
  arriba y las tablas siguen), `pasa si Sabrina ya tiene sitio`, `pasa en una base sin contenido en
  el global` (una instalación nueva).
- [ ] **Step 2: Correrlo y verlo fallar.**
- [ ] **Step 3: Implementar.** Generar la migración con `payload migrate:create
  quitar_sitio_sabrina` contra una base `axs_verif_*` y escribir la negativa a mano; regenerar los
  tipos y seguir `pnpm typecheck` hasta que no quede referencia.
- [ ] **Step 4: Suite completa.**
- [ ] **Step 5: Comprobaciones** (comillas simples para que zsh no expanda):
  - `grep -rnE 'sitio-sabrina|sitio_sabrina|SitioSabrina|obtenerSitioSabrina' apps packages sites --include='*.ts' --include='*.tsx'`:
    solo en `apps/cms/src/migrations/` y en `cargarGlobalConElEsquemaAnterior`.
  - `grep -rn 'theme' apps/cms/src/collections`: sin resultados.
  - `grep -rn 'reglaDeGlobal' apps/cms/src apps/cms/tests`: sin resultados, o la razón de que siga.
- [ ] **Step 6: Comparar capturas** (`tarea-19/`): con la carga inicial nueva, cero diferencias.
- [ ] **Step 7: Validar rompiendo:** la negativa de la migración (sin ella, falla su test), la
  guardia mirando todavía el global.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `refactor: quitar el global de Sabrina, su endpoint y el contrato viejo`

---

### Task 20: ADR, overview y las reglas anti-IA separadas

**Juicio:** mecánico.

**Files:**
- Create: `docs/arquitectura/decisions/005-sitios-con-secciones-en-bloques.md`
- Modify: `docs/arquitectura/decisions/002-colecciones-tipadas-vs-modelo-generico.md` (estado:
  reemplazado por el ADR-005), `docs/arquitectura/overview.md`, `docs/anti-ia-principios.md`,
  `sites/influencers/sabrina/PRODUCT.md`

- [ ] **Step 1: El ADR-005**, con la forma del 001 y el 002: colección `sitios` con bloques
  tipados guardados en tablas y no el modelo genérico de `docs/esquema.sql`; catálogo y moldes en
  código; los sitios genéricos son una sola aplicación que resuelve el sitio por el host (proyecto
  4); los a medida, una aplicación cada uno que importa `packages/secciones`; los enfoques
  considerados de la sección 19 del diseño.
- [ ] **Step 2: Las reglas anti-IA separadas** (modelo de negocio, sección 10; D39):
  `docs/anti-ia-principios.md` queda con las reglas que valen para todos los sitios y dice cuáles
  hace cumplir el panel (un acento por paleta, familias seguidas, íconos de la lista, largos,
  movimiento); la calibración de Sabrina (diales, paleta rosa y marrón, Cormorant Garamond y
  Mulish) pasa a `PRODUCT.md` de su sitio. La regla de layout se escribe como "no más de dos
  secciones visibles seguidas de la misma familia" (diseño, sección 21). Sin em-dash.
- [ ] **Step 3: `overview.md` al día:** la colección `sitios`, `packages/secciones`, el contrato y
  el endpoint nuevos, el permiso `sitio.publicar`, el proyecto 3 cerrado en el roadmap.
- [ ] **Step 4: Commit.** `docs: ADR-005, overview y reglas anti-IA para todos los sitios`

---

### Task 21: Verificación de punta a punta

**Juicio:** integración.

**Files:** ninguno del repo, salvo arreglos que la verificación destape (cada uno con su test y su
commit).

- [ ] **Step 1: Los pasos del desarrollador, camino `push`, sobre una copia** (diseño, sección 14).
  Copiar `axs_cms` a `axs_verif_secciones_push` sin pasarla a migraciones. Con el código del SHA que
  anotó la tarea 12 (un `git worktree` fuera del repo), los pasos 1 a 5: respaldo, `push` crea las
  tablas, `sitios:copiar`, el dominio, mirar el endpoint y el sitio. Si hay perfiles con
  `sitio.editar` sin `sitio.publicar`, sumárselo desde el panel y anotarlo como paso para el
  desarrollador (DP18). Después, con el código final, el paso 6: `push` pregunta antes de borrar las
  tablas del global; aceptar, y comprobar que el endpoint y el sitio siguen iguales.
- [ ] **Step 2: El camino de las migraciones, sobre otra copia.** Copiar `axs_cms` a
  `axs_verif_secciones_migraciones`, pasarla a historial de migraciones con la receta del cierre de
  `2026-11-chore-actualizar-dependencias`, y aplicar las migraciones de este cambio hasta antes de
  quitar el global: `migrate` de la que quita se niega. Correr `sitios:copiar` con el código del SHA
  de la tarea 12, y `migrate` pasa. Revertir y volver a aplicar la última: la negativa vuelve a
  funcionar.
- [ ] **Step 3: La tanda de capturas** (diseño, sección 13), en la base de capturas, a 1440 y 390:
  lo publicado de Sabrina contra la referencia (cero diferencias); cada sección de catálogo con
  cada paleta del molde; las dos variantes de preguntas; `sin-animacion`; la bandera; y cada campo
  lleno hasta su largo máximo (DP22): si algo se rompe, se baja el máximo con su test. Guardar en
  `.superpowers/sdd/capturas/tarea-21/` y listar.
- [ ] **Step 4: El panel en el navegador**, con el CMS contra la copia del paso 1: como la dueña de
  Sabrina con un perfil sin `sitio.publicar`, guardar un borrador, ver la vista previa con sus
  avisos, no poder publicar; con `sitio.publicar`, publicar y volver a una versión anterior; como
  dueño de Axs, despublicar y volver a publicar. Capturas y consola sin errores.
- [ ] **Step 5: Romper las reglas a propósito sobre una copia del código** (un `git worktree`
  temporal fuera del repo), una por una: cada regla de las tareas 4 a 19. La suite nota cada una.
  Anotar la tabla de reglas rotas y tests que fallaron.
- [ ] **Step 6: Desmontar** las bases `axs_verif_*`, los worktrees y lo levantado, y comprobar que
  el entorno quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia (D22
  de `2026-11-test-cms-suite`).
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio recorre el sitio animado a 1440 y 390 (diseño, sección 13) y aprueba las capturas
  de las tareas 16, 17 y 18 antes de fusionar.
- [ ] `decisiones.md` con las decisiones del plan que se usaron (DP1 a DP24) y lo que la ejecución
  haya cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, lo que no
  se pudo construir como estaba escrito, y los pasos para el entorno local probados en la tarea 21:
  respaldo de `axs_cms`; con el código del SHA de la tarea 12, dejar que `push` cree las tablas,
  correr `sitios:copiar`, cargar el dominio de Sabrina si está vacío, sumar `sitio.publicar` a todo
  perfil que tenga `sitio.editar` y no lo tenga, mirar el endpoint y el sitio; con el código final,
  aceptar en `push` el borrado de las tablas del global solo después de mirar.
