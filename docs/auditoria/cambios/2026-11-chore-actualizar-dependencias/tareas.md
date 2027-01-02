# Tareas — Actualización de dependencias

**Cambio:** `2026-11-chore-actualizar-dependencias`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes el `README.md` y `decisiones.md` de esta carpeta, y `CLAUDE.md`.

**Objetivo:** `pnpm audit` limpio, la suite en verde con las versiones nuevas y el job de
auditoría del CI bloqueando.

**Diseño:** `README.md` y `decisiones.md` de esta carpeta.

## Restricciones globales

- pnpm, nunca npm. Versiones exactas. `pnpm-workspace.yaml` exige dos semanas de publicadas
  (`minimumReleaseAge`); no se baja ni se quita esa regla.
- `payload` y todos los `@payloadcms/*` en la misma versión. `graphql` sigue en 16.14.2 y React
  en 19.2.7 (ADR-003).
- Ningún salto de versión mayor en dependencias directas.
- No se lee ningún archivo `.env`.
- No se escribe en la base de desarrollo `axs_cms` ni en `axs_cms_baseline`, ni en
  `apps/cms/media`. No se detienen ni se reconstruyen los contenedores `axs-local-cms-1` y
  `axs-local-sabrina-1`.
- Test primero donde haya comportamiento nuevo. Un test no se debilita para que pase: si una
  versión nueva cambia un comportamiento, se entiende el cambio, se anota en `decisiones.md` y
  recién entonces se ajusta el test.
- Los nombres de rol aparecen solo en `apps/cms/tests/soporte/fabricas.ts`.
- Commits convencionales en español, sin firmas ni co-autoría.

## Foco de revisión

1. Una base que ya tiene contenido conserva todo después de la migración (T2).
2. Un SVG disfrazado de PNG y un archivo de más de 10 MB siguen rechazados (T1).
3. El alta de usuarios sin sesión sigue rechazada, con cada defensa por separado (T1).
4. El panel de administración carga con las versiones forzadas (T4).
5. `pnpm install --frozen-lockfile` funciona en una copia limpia (T1).

---

### Task 1: Subir versiones y forzar las arrastradas

**Archivos:** `package.json` (raíz), `apps/cms/package.json`,
`sites/influencers/sabrina/package.json`, `packages/cms-client/package.json`, `pnpm-lock.yaml`.

- [x] **Paso 1.** Antes de tocar nada, guardar la línea de base: `pnpm audit --json` (conteo
  por gravedad) y el resultado de `pnpm test` (97 tests).
- [x] **Paso 2.** Subir las directas a las versiones de la tabla del README. Confirmar la fecha
  de publicación de cada una con `pnpm view <paquete> time`.
- [x] **Paso 3.** Forzados (D2). Punto de partida, a confirmar uno por uno contra `pnpm audit`
  y contra la fecha de publicación: `dompurify` 3.4.17, `brace-expansion` 1.1.21 y 5.0.12,
  `fast-uri` 3.1.9, `js-yaml` 4.3.2, `happy-dom` 21.0.4, `postcss` (piso 8.5.23), `nanoid`
  3.3.20, `browserslist` 4.28.9, `immutable` 4.3.9, `source-map-js` 1.2.2,
  `baseline-browser-mapping` 2.11.36, `fast-copy` 3.1.0. Cada forzado lleva el rango vulnerable
  como selector, no un nombre pelado. Quitar el de `undici` si ya no hace falta y reemplazar el
  de `postcss`.
- [x] **Paso 4.** `pnpm install`. Si `minimumReleaseAge` rechaza una versión, elegir la
  anterior que cierre el aviso; si no existe, frenar y reportar.
- [x] **Paso 5.** `pnpm audit`: tienen que quedar solo los dos avisos de D3. Declararlos en
  `pnpm.auditConfig.ignoreGhsas` con su identificador y volver a correr: salida 0. Si queda
  cualquier otro aviso, frenar y reportar cuál y por qué no se pudo cerrar.
- [x] **Paso 6.** `pnpm typecheck`, `pnpm lint`, `pnpm test`. Los tests corren todavía sin la
  migración nueva; si fallan por columnas que faltan, anotarlo y seguir a la tarea 2 antes de
  dar esta por cerrada. Cualquier otro fallo se investiga según la regla de las restricciones.
- [x] **Paso 7.** En una copia limpia del repo (`git worktree` o `git archive` fuera del
  repo), `pnpm install --frozen-lockfile` sale con 0.
- [x] **Paso 8.** Commit: `chore(deps): actualiza Payload, Next y dependencias vulnerables`.

**Hecho.** Commit `9902926`. Revisión aprobada. Auditoría de 140 avisos a 2 declarados.

### Task 2: Migración de Payload 3.90

**Archivos:** `apps/cms/src/migrations/` (migración nueva con su snapshot e `index.ts`),
`apps/cms/src/payload-types.ts`.

- [x] **Paso 1.** Generar la migración con `payload migrate:create` (las notas de Payload dicen
  que el CLI ya funciona en Node 26; comprobarlo y anotar el resultado). Si el CLI no funciona,
  escribirla a mano siguiendo `20261123_000000_imagenes_upload` y reportarlo. Nombre con el
  formato de las existentes. Tiene `up()` y `down()`.
- [x] **Paso 2.** Registrarla en `index.ts`. Regenerar `payload-types.ts`.
- [x] **Paso 3.** `pnpm test`: los 97 en verde. El test del arnés que compara las migraciones
  aplicadas con el arreglo `migrations` tiene que pasar con la nueva incluida.
- [x] **Paso 4.** Copia de la base de desarrollo (D4): crear `axs_verif_migracion` con
  `pg_dump` de `axs_cms` (solo lectura sobre `axs_cms`), guardar el contenido de las tablas de
  contenido y la cantidad de filas de cada tabla, correr `up()`, comparar que no cambió ningún
  dato existente, correr `down()` y `up()` de nuevo. Borrar la copia al terminar.
- [x] **Paso 5.** Commit: `chore(cms): migración de Payload 3.90`.

**Hecho.** Commit `8f7fb6c`, más `f4730a0` (la carga inicial indica quién opera, D6). Revisión aprobada.

### Task 3: Revisar los rodeos del arnés y los comentarios desactualizados

**Archivos:** `apps/cms/tests/soporte/entorno.ts`, `apps/cms/tests/integracion/medios.test.ts`,
`apps/cms/src/collections/Usuarios.ts` (solo comentarios).

- [x] **Paso 1.** D11 de tests: comprobar si en Payload 3.93.0 `payload.db.destroy()` cierra el
  pool. Si lo cierra, quitar el corte manual de conexiones; si no, dejarlo y actualizar el
  comentario con la versión comprobada.
- [x] **Paso 2.** D17 de tests: comprobar si al superar el tope de subida sigue quedando una
  promesa rechazada sin manejar. Si ya no queda, quitar la captura y la espera; si queda,
  actualizar la lista de mensajes conocidos con lo observado.
- [x] **Paso 3.** D18 de tests: corregir el comentario de cabecera de `Usuarios.ts` y los
  comentarios internos que dicen que el alta por HTTP saltea `access.create`. Antes, volver a
  comprobar el comportamiento en 3.93.0 con los dos ciclos (quitar solo el hook, abrir solo
  `access.create`). Solo cambian comentarios.
- [x] **Paso 4.** Comprobar si `pnpm --filter @axs/cms cms:seed` funciona ahora en Node 26, contra una base
  descartable. Anotar el resultado.
- [x] **Paso 5.** `pnpm test`, typecheck y lint en verde. Commit:
  `test(cms): ajusta los rodeos del arnés a Payload 3.93`.

**Hecho.** Commits `cef687b`, `e1331b1` y `dceae8d`. Revisión aprobada. La suite queda en 99 tests.

### Task 4: Imágenes Docker con las versiones nuevas

**Archivos:** ninguno del repo, salvo que el build obligue a ajustar un Dockerfile o
`next.config.ts`.

- [x] **Paso 1.** Crear `axs_verif_docker` como copia de `axs_cms` y aplicarle la migración.
- [x] **Paso 2.** Levantar un proyecto de compose aparte (`-p axs-verif`), con un archivo de
  compose temporal fuera del repo basado en `compose.local.yaml`: CMS en el puerto 3101 contra
  `axs_verif_docker`, la carpeta de medios montada en solo lectura, y el sitio en el 3102
  construido contra ese CMS.
- [x] **Paso 3.** Comprobar: `GET /admin/login` del CMS responde 200; `GET /api/sitios/sabrina`
  responde 200 y el cuerpo cumple `SitioSabrinaSchema`; la portada del sitio responde 200 y
  contiene el nombre del sitio; una imagen del contenido se descarga con 200.
- [x] **Paso 4.** Con el servidor levantado, subir sin sesión un archivo de más de 10 MB a
  `/api/medios`: responde 413 y el contenedor sigue en marcha y respondiendo (cierra la duda de
  D17 de tests). Revisar el registro del contenedor.
- [x] **Paso 5.** Bajar el proyecto de compose, borrar sus imágenes y la base
  `axs_verif_docker`. Confirmar que `axs-local-cms-1` y `axs-local-sabrina-1` siguen en marcha.
- [x] **Paso 6.** Si hubo que tocar algún archivo del repo, commit:
  `chore(deploy): ajusta el build a Next 16.4`.

**Hecho, sin cambios en el repo.** Las imágenes compilan, el endpoint devuelve lo mismo y la subida de más de 10 MB sin sesión no tumba el servidor. El panel con sesión se probó después en el navegador: los nueve chequeos pasaron (D13).

### Task 5: Auditoría que bloquea y cierre

**Archivos:** `.github/workflows/ci.yml`, `CLAUDE.md`,
`docs/arquitectura/decisions/003-versiones-pineadas-payload.md`.

- [x] **Paso 1.** `ci.yml`: quitar `continue-on-error` del job de auditoría y actualizar su
  nombre y comentarios. El job sigue separado.
- [x] **Paso 2.** ADR-003: actualizar la tabla de versiones, con una nota fechada. `CLAUDE.md`:
  la línea de CI de la sección Git dice que la auditoría bloquea.
- [x] **Paso 3.** Correr en local, en el orden del CI: instalación congelada, typecheck, lint,
  tests, build del CMS, `pnpm audit`. Todos con salida 0.
- [x] **Paso 4.** Commit: `ci: la auditoría de dependencias pasa a bloquear`.

**Hecho.** Commits `7972f75` y `e172161`. Revisión aprobada.

### Task 6: Segunda pasada por los avisos nuevos

**Archivos:** `package.json` (raíz), `pnpm-lock.yaml`, `apps/cms/next-env.d.ts`,
`sites/influencers/sabrina/next-env.d.ts`, `.github/workflows/ci.yml` (solo comentarios),
`CLAUDE.md`, `docs/arquitectura/decisions/003-versiones-pineadas-payload.md`.

- [x] **Paso 1.** Línea de base: `pnpm audit --json`, con la lista de avisos que no están
  declarados (al 2026-12-12: `cross-spawn`, `ws`, `dompurify` y `minimatch`).
- [x] **Paso 2.** Para cada aviso de `cross-spawn`, `ws` y `dompurify`: buscar la versión que lo
  cierra, confirmar su fecha de publicación (tiene que ser del 2026-11-28 o anterior) y forzarla
  con el rango vulnerable como selector. El forzado que ya existe para `dompurify` se reemplaza,
  no se duplica.
- [x] **Paso 3.** El aviso nuevo de `minimatch` se declara por su identificador en
  `pnpm.auditConfig.ignoreGhsas` (D11).
- [x] **Paso 4.** `pnpm install` y `pnpm audit`: salida 0. Si el parche de algún aviso tiene
  menos de dos semanas, frenar y reportar cuál y desde qué fecha se puede instalar.
- [x] **Paso 5.** `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint` y `pnpm test`
  (99 tests): todos con salida 0. Commit:
  `chore(deps): fuerza versiones por los avisos publicados después del 25 de noviembre`.
- [x] **Paso 6.** `next-env.d.ts` del CMS y del sitio: regenerarlos con Next 16.4.6 y
  commitearlos tal como los genera, sin editarlos a mano. Commit:
  `chore: next-env.d.ts generado por Next 16.4.6`.
- [x] **Paso 7.** Aclaraciones de documentación que pidió la revisión de la tarea 5: en el
  ADR-003, una frase al principio de la sección del 2026-11-25 que diga que reemplaza los pines
  viejos de "Consecuencias"; en `CLAUDE.md` y en el encabezado de `ci.yml`, que un job solo
  impide fusionar si está marcado como requerido en la protección de ramas, y que hay que marcar
  los dos. Commit: `docs: aclara qué controles hay que marcar como requeridos`.

**Hecho.** Commits `369394f`, `abbb49c`, `831e750` y `74030e3` (este último cierra el aviso de `cross-spawn` cuando su parche cumplió las dos semanas). Revisión aprobada. `pnpm audit` sale limpio.

### Task 7: El panel carga su hoja de estilos

**Archivos:** `apps/cms/src/app/(payload)/layout.tsx`.

- [x] **Paso 1.** Confirmar la causa (D14): comparar el archivo con el que trae la plantilla
  oficial de Payload para la versión instalada, y ver qué hoja de estilos importa cada uno.
- [x] **Paso 2.** Antes de cambiar nada, levantar el CMS construido en modo producción contra
  una copia de la base, en otro puerto, y guardar una captura del ingreso y otra de una vista de
  edición: son el "antes".
- [x] **Paso 3.** Corregir la importación de estilos según la plantilla oficial.
- [x] **Paso 4.** Reconstruir, levantar de nuevo y guardar las mismas dos capturas: el ingreso
  muestra el formulario centrado y el logo a su tamaño, la vista de edición muestra la barra
  lateral y el menú de tres puntos se puede abrir.
- [x] **Paso 5.** `pnpm typecheck`, `pnpm lint` y `pnpm test` con salida 0. Commit:
  `fix(cms): el panel carga la hoja de estilos de Payload`.

**Hecho.** Commit `5b91350`. Causa confirmada: el panel pasó de bajar 48 KB de estilos a 326 KB y muestra su diseño (D14, D18).

---

## Revisión final de la rama

- [x] Revisión de la rama completa (`75e0ebb..5b91350`): "con arreglos", sin críticos. Rompió 20
  reglas sobre una copia y la suite detectó 18.
- [x] Tanda única de arreglos de código: commits `22a616c` (el test del filtro de imagen y su
  control positivo, D15) y `b6b6b02` (dos comentarios). La suite queda en 101 tests.
- [x] Segunda revisión, limitada a esa tanda: los cuatro puntos resueltos, sin problemas nuevos
  de importancia.
- [x] Documentos al día: D15 a D18, el cierre con los pasos del entorno local, ADR-003, ADR-004,
  `stack.md`, `overview.md` y `CLAUDE.md`.
- [ ] Subir la rama, abrir el PR y mirar la primera corrida del CI. Decisión de Fabricio.
