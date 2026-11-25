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

- [ ] **Paso 1.** Antes de tocar nada, guardar la línea de base: `pnpm audit --json` (conteo
  por gravedad) y el resultado de `pnpm test` (97 tests).
- [ ] **Paso 2.** Subir las directas a las versiones de la tabla del README. Confirmar la fecha
  de publicación de cada una con `pnpm view <paquete> time`.
- [ ] **Paso 3.** Forzados (D2). Punto de partida, a confirmar uno por uno contra `pnpm audit`
  y contra la fecha de publicación: `dompurify` 3.4.17, `brace-expansion` 1.1.21 y 5.0.12,
  `fast-uri` 3.1.9, `js-yaml` 4.3.2, `happy-dom` 21.0.4, `postcss` (piso 8.5.23), `nanoid`
  3.3.20, `browserslist` 4.28.9, `immutable` 4.3.9, `source-map-js` 1.2.2,
  `baseline-browser-mapping` 2.11.36, `fast-copy` 3.1.0. Cada forzado lleva el rango vulnerable
  como selector, no un nombre pelado. Quitar el de `undici` si ya no hace falta y reemplazar el
  de `postcss`.
- [ ] **Paso 4.** `pnpm install`. Si `minimumReleaseAge` rechaza una versión, elegir la
  anterior que cierre el aviso; si no existe, frenar y reportar.
- [ ] **Paso 5.** `pnpm audit`: tienen que quedar solo los dos avisos de D3. Declararlos en
  `pnpm.auditConfig.ignoreGhsas` con su identificador y volver a correr: salida 0. Si queda
  cualquier otro aviso, frenar y reportar cuál y por qué no se pudo cerrar.
- [ ] **Paso 6.** `pnpm typecheck`, `pnpm lint`, `pnpm test`. Los tests corren todavía sin la
  migración nueva; si fallan por columnas que faltan, anotarlo y seguir a la tarea 2 antes de
  dar esta por cerrada. Cualquier otro fallo se investiga según la regla de las restricciones.
- [ ] **Paso 7.** En una copia limpia del repo (`git worktree` o `git archive` fuera del
  repo), `pnpm install --frozen-lockfile` sale con 0.
- [ ] **Paso 8.** Commit: `chore(deps): actualiza Payload, Next y dependencias vulnerables`.

### Task 2: Migración de Payload 3.90

**Archivos:** `apps/cms/src/migrations/` (migración nueva con su snapshot e `index.ts`),
`apps/cms/src/payload-types.ts`.

- [ ] **Paso 1.** Generar la migración con `payload migrate:create` (las notas de Payload dicen
  que el CLI ya funciona en Node 26; comprobarlo y anotar el resultado). Si el CLI no funciona,
  escribirla a mano siguiendo `20261123_000000_imagenes_upload` y reportarlo. Nombre con el
  formato de las existentes. Tiene `up()` y `down()`.
- [ ] **Paso 2.** Registrarla en `index.ts`. Regenerar `payload-types.ts`.
- [ ] **Paso 3.** `pnpm test`: los 97 en verde. El test del arnés que compara las migraciones
  aplicadas con el arreglo `migrations` tiene que pasar con la nueva incluida.
- [ ] **Paso 4.** Copia de la base de desarrollo (D4): crear `axs_verif_migracion` con
  `pg_dump` de `axs_cms` (solo lectura sobre `axs_cms`), guardar el contenido de las tablas de
  contenido y la cantidad de filas de cada tabla, correr `up()`, comparar que no cambió ningún
  dato existente, correr `down()` y `up()` de nuevo. Borrar la copia al terminar.
- [ ] **Paso 5.** Commit: `chore(cms): migración de Payload 3.90`.

### Task 3: Revisar los rodeos del arnés y los comentarios desactualizados

**Archivos:** `apps/cms/tests/soporte/entorno.ts`, `apps/cms/tests/integracion/medios.test.ts`,
`apps/cms/src/collections/Usuarios.ts` (solo comentarios).

- [ ] **Paso 1.** D11 de tests: comprobar si en Payload 3.93.0 `payload.db.destroy()` cierra el
  pool. Si lo cierra, quitar el corte manual de conexiones; si no, dejarlo y actualizar el
  comentario con la versión comprobada.
- [ ] **Paso 2.** D17 de tests: comprobar si al superar el tope de subida sigue quedando una
  promesa rechazada sin manejar. Si ya no queda, quitar la captura y la espera; si queda,
  actualizar la lista de mensajes conocidos con lo observado.
- [ ] **Paso 3.** D18 de tests: corregir el comentario de cabecera de `Usuarios.ts` y los
  comentarios internos que dicen que el alta por HTTP saltea `access.create`. Antes, volver a
  comprobar el comportamiento en 3.93.0 con los dos ciclos (quitar solo el hook, abrir solo
  `access.create`). Solo cambian comentarios.
- [ ] **Paso 4.** Comprobar si `pnpm cms:seed` funciona ahora en Node 26, contra una base
  descartable. Anotar el resultado.
- [ ] **Paso 5.** `pnpm test`, typecheck y lint en verde. Commit:
  `test(cms): ajusta los rodeos del arnés a Payload 3.93`.

### Task 4: Imágenes Docker con las versiones nuevas

**Archivos:** ninguno del repo, salvo que el build obligue a ajustar un Dockerfile o
`next.config.ts`.

- [ ] **Paso 1.** Crear `axs_verif_docker` como copia de `axs_cms` y aplicarle la migración.
- [ ] **Paso 2.** Levantar un proyecto de compose aparte (`-p axs-verif`), con un archivo de
  compose temporal fuera del repo basado en `compose.local.yaml`: CMS en el puerto 3101 contra
  `axs_verif_docker`, la carpeta de medios montada en solo lectura, y el sitio en el 3102
  construido contra ese CMS.
- [ ] **Paso 3.** Comprobar: `GET /admin/login` del CMS responde 200; `GET /api/sitios/sabrina`
  responde 200 y el cuerpo cumple `SitioSabrinaSchema`; la portada del sitio responde 200 y
  contiene el nombre del sitio; una imagen del contenido se descarga con 200.
- [ ] **Paso 4.** Con el servidor levantado, subir sin sesión un archivo de más de 10 MB a
  `/api/medios`: responde 413 y el contenedor sigue en marcha y respondiendo (cierra la duda de
  D17 de tests). Revisar el registro del contenedor.
- [ ] **Paso 5.** Bajar el proyecto de compose, borrar sus imágenes y la base
  `axs_verif_docker`. Confirmar que `axs-local-cms-1` y `axs-local-sabrina-1` siguen en marcha.
- [ ] **Paso 6.** Si hubo que tocar algún archivo del repo, commit:
  `chore(deploy): ajusta el build a Next 16.4`.

### Task 5: Auditoría que bloquea y cierre

**Archivos:** `.github/workflows/ci.yml`, `CLAUDE.md`,
`docs/arquitectura/decisions/003-versiones-pineadas-payload.md`.

- [ ] **Paso 1.** `ci.yml`: quitar `continue-on-error` del job de auditoría y actualizar su
  nombre y comentarios. El job sigue separado.
- [ ] **Paso 2.** ADR-003: actualizar la tabla de versiones, con una nota fechada. `CLAUDE.md`:
  la línea de CI de la sección Git dice que la auditoría bloquea.
- [ ] **Paso 3.** Correr en local, en el orden del CI: instalación congelada, typecheck, lint,
  tests, build del CMS, `pnpm audit`. Todos con salida 0.
- [ ] **Paso 4.** Commit: `ci: la auditoría de dependencias pasa a bloquear`.
