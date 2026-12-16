# Actualización de dependencias

**Tipo:** chore
**Estado:** cerrado (2026-12-13). Subido el 2026-12-14 como PR #3 (base `feat/cms-tests`); los dos
jobs del CI (`verificacion` y `auditoria`) pasaron en la primera corrida.
**Nivel de ceremonia:** Completo
**Estructural:** false
**Rama:** `chore/actualizar-dependencias`, sale de `feat/cms-tests` (PR #2).
**Áreas afectadas:** `package.json` de la raíz y de los tres paquetes, `pnpm-lock.yaml`,
`apps/cms/src/migrations/`, `apps/cms/src/payload-types.ts`, `apps/cms/src/seed/`,
`apps/cms/src/app/(payload)/layout.tsx`, `apps/cms/src/collections/Usuarios.ts` (comentarios),
`apps/cms/tests/`, los dos `next-env.d.ts`, `.github/workflows/ci.yml`, `CLAUDE.md`,
`docs/arquitectura/`

---

## Qué

Se actualizan Payload, Next y el resto de las dependencias vulnerables hasta que `pnpm audit`
quede limpio, y el job de auditoría del CI pasa a bloquear.

## Por qué

`pnpm audit` reporta 140 vulnerabilidades, 9 críticas (D13 de `2026-11-test-cms-suite`). Las de
Payload incluyen inyección de SQL en el adaptador de Postgres, salto del control de acceso en
colecciones de autenticación y ejecución de código en el primer registro. Las de Next incluyen
ejecución de código en la optimización de imágenes. El sistema todavía no está publicado, pero
el proyecto de permisos y la publicación no pueden arrancar sobre esta base.

Ahora hay 97 tests que avisan si la actualización rompe el aislamiento entre clientas o lo que
ve el público.

## Alcance

**Entra:**

| Paquete | De | A | Publicada |
|---|---|---|---|
| `payload` y los cuatro `@payloadcms/*` | 3.85.1 | 3.93.0 | 2026-11-04 |
| `next` y `eslint-config-next` (CMS y sitio) | 16.2.9 | 16.4.6 | 2026-11-09 |
| `sharp` | 0.35.2 | 0.35.5 | 2026-09-27 |
| `zod` | 4.4.3 | 4.6.7 | 2026-10-12 |
| `tailwindcss` y `@tailwindcss/postcss` | 4.3.1 | 4.3.5 | 2026-11-06 |

- Versiones forzadas (`pnpm.overrides`) para las dependencias que traen otros paquetes y no se
  arreglan solas.
- La migración de base de datos que Payload exige desde la 3.90.0.
- Revisar los rodeos que el arnés de tests tiene por comportamientos de Payload 3.85.1 (D11 y
  D17 de `2026-11-test-cms-suite`) y el comentario incorrecto de `Usuarios.ts` (D18).
- Comprobar las imágenes Docker con las versiones nuevas, sobre una copia de la base.
- El job de auditoría del CI pasa a bloquear.

**No entra:**

- Saltos de versión mayor. Next sigue en 16, Payload en 3, React en 19.2.7, `graphql` en 16.
- Aplicar la migración a la base de desarrollo `axs_cms` y reconstruir los contenedores locales
  que están corriendo. Se deja el comando listo; lo decide Fabricio.
- Payload 3.94.x: al empezar tenía menos de dos semanas de publicada. Al cierre ya las cumple,
  pero no cierra ningún aviso abierto (D18).

## Enfoques considerados

- **Subir a la versión más nueva que tenga dos semanas y cierre todos los avisos** (elegido).
  Payload y Next suben juntos porque Payload 3.93.0 exige Next 16.3.3 o superior.
- **Subir solo al mínimo que cierra los avisos** (Payload 3.90.2, Next 16.4.5). Descartado: no
  reduce el riesgo del salto, porque la migración y los cambios de subida de archivos entran
  igual en la 3.90.0, y deja afuera arreglos posteriores.
- **Forzar versiones sin tocar las dependencias directas.** Descartado: los avisos críticos
  están en el código de Payload y de Next, no en lo que arrastran.

## Riesgos

- **Migración obligatoria** de Payload 3.90.0: agrega columnas en las colecciones de
  autenticación y de subida. Se prueba con la suite (que arma la base con las migraciones) y
  sobre una copia de la base de desarrollo con contenido.
- **Subida de archivos:** Payload cambió el manejo de formularios y endureció SVG y XML. Los
  tests de medios lo cubren; puede cambiar el código de respuesta de algún rechazo.
- **Autenticación:** la 3.90.0 corrige saltos de acceso. Los tests de usuarios y de aislamiento
  lo cubren.
- **Una versión forzada con salto mayor en una dependencia arrastrada** (`happy-dom`, que usa el
  paquete de texto enriquecido). Se comprueba que el panel cargue.
- **Build de la imagen** con Next 16.4: el repo usa salida `standalone` y módulos ES.

## Cierre

### Qué quedó

- **Auditoría limpia.** De 140 avisos (9 críticos) a 3 aceptados, los tres moderados y de
  herramientas de desarrollo, declarados uno por uno. `pnpm audit` sale con 0.
- **Versiones:** Payload 3.93.0, Next 16.4.6, sharp 0.35.5, zod 4.6.7 y Tailwind 4.3.5. Más 13
  versiones forzadas en dependencias arrastradas.
- **Migración** `20261125_150942_payload_3_90`: agrega una columna en `usuarios`.
- **La carga inicial funciona.** Tenía dos defectos: no cargaba nada y avisaba éxito (D9), y con
  el Payload nuevo además fallaba (D6).
- **El panel carga su hoja de estilos** (D14). Antes se veía sin diseño.
- **La auditoría bloquea en el CI**, y hay una regla para cuando el parche es muy nuevo (D17).
- **101 tests.** Cuatro son nuevos de este cambio: dos de las protecciones en las que se apoya
  la carga inicial y dos del filtro de imagen (D15).

### Qué se verificó

- Auditoría, 101 tests, chequeo de tipos y lint, todos con salida 0. El chequeo de tipos
  también pasa sin ninguna carpeta de build, que es como corre en el CI.
- Las 13 versiones forzadas: selector igual al rango vulnerable, versión exacta y con dos semanas
  o más de publicada.
- La migración sobre una copia de la base con contenido: aplicar, revertir y volver a aplicar
  deja las mismas filas y el mismo contenido en las 21 tablas.
- Las imágenes Docker se construyen. Lo que devuelve el endpoint público con las versiones
  nuevas es idéntico, byte por byte, a lo que devuelve el despliegue anterior.
- Subir sin sesión un archivo de más de 10 MB, tres veces, contra un servidor real: lo rechaza
  y no se cae.
- El panel en un navegador con sesión: nueve chequeos, todos bien.
- La revisión final rompió a propósito 20 reglas sobre una copia: la suite detectó 18. Las dos
  que no detectaba eran del filtro de imagen, y ahora tienen su test (D15).

### Qué no se verificó

- **El CI corrió el 2026-12-14**, al subir la rama como PR #3, y los dos jobs (`verificacion` y
  `auditoria`) pasaron en la primera corrida. Eso cubre el chequeo de tipos antes del build, el test
  del tope de subida en Linux y el job de auditoría, que eran lo que había que mirar.
- **La imagen Docker con el arreglo de estilos**, y el modo desarrollo. El arreglo se probó con
  un build local de producción.
- **Los nueve chequeos del panel con la hoja de estilos nueva.** Con ella se abrieron el ingreso
  y la edición de una clienta.
- **El aviso de "cambios sin guardar"** que mostró el panel al salir de "Sitio Sabrina" sin
  haber cambiado nada. No se comparó contra la versión anterior.
- **El atajo de esquema de desarrollo de Payload 3.93** sobre una base con contenido.
- **El primer registro de usuario sobre una base vacía** con Payload 3.93.

### Qué queda diferido

- **Cómo corren las migraciones en el deploy.** La imagen no trae el comando ni las migraciones.
  Es la tarea 7 de `2026-11-chore-deploy-docker`.
- **Un error de React al dibujar el panel** (hidratación), que ya estaba antes. Causa probable:
  hay dos archivos de diseño que dibujan cada uno su propia etiqueta `<html>`.
- **Un test de regresión para el arranque de la carga inicial.**
- **Dos tests del contenido del sitio no restauran la imagen si fallan a mitad de camino.** Hoy
  no afecta a ningún otro test. Lo marcó la segunda revisión como detalle menor.
- **Regla para retirar versiones forzadas** (D18).
- **Los avisos de `dompurify`** quedan aceptados (D16).
- **Documentos que se contradicen sobre animaciones:** `CLAUDE.md` y el modelo de negocio
  permiten la secuencia de imágenes en las secciones de lujo; el PRD de Sabrina todavía la
  prohíbe del todo. Manda el modelo de negocio.

### Cómo pasar el entorno local a las versiones nuevas

La base de desarrollo `axs_cms` la arma el atajo de desarrollo de Payload y no tiene historial
de migraciones. Por eso no se le corre `payload migrate`: se le agrega la columna a mano, que es
exactamente lo que hace la migración. Son pasos para Fabricio; no se ejecutaron.

0. Antes de tocar nada, con el despliegue actual en `http://localhost:3001/admin`: abrir "Sitio
   Sabrina", guardar sin cambios, recargar y salir. Anotar si el navegador avisa que hay cambios
   sin guardar. Después ya no hay versión anterior con la que comparar.
1. Con la rama ya fusionada: `pnpm install --frozen-lockfile`.
2. Respaldo:
   `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-payload-3.93.dump`
3. Agregar la columna, justo antes de reconstruir. Se puede repetir sin riesgo:
   `docker exec cms-postgres-1 psql -U axs -d axs_cms -v ON_ERROR_STOP=1 -c 'ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "reset_password_requested_at" timestamp(3) with time zone;'`
4. Comprobar que devuelve 1:
   `docker exec cms-postgres-1 psql -U axs -d axs_cms -Atc "select count(*) from information_schema.columns where table_name='usuarios' and column_name='reset_password_requested_at'"`
5. `docker compose -f compose.local.yaml up -d --build cms`. Esperar que
   `http://localhost:3001/api/sitios/sabrina` responda 200 **e iniciar sesión en el panel**: si
   faltara la columna, lo que falla es el ingreso, no el endpoint público. Confirmar que el
   panel se ve con su diseño.
6. `docker compose -f compose.local.yaml up -d --build sabrina`. Esperar que
   `http://localhost:3002/` responda 200.
7. Para volver atrás: volver al commit anterior y repetir los pasos 5 y 6. La columna puede
   quedarse. Los datos se recuperan restaurando el respaldo sobre una base nueva.

No hacer sobre `axs_cms`: correr `payload migrate` (pregunta por pérdida de datos y, si se
acepta, intenta la primera migración y falla), ni reemplazar a mano su fila de historial (el
próximo `pnpm dev` la vuelve a crear).

Para un entorno manejado por migraciones que nazca de una copia de `axs_cms` (staging o
producción) el camino es otro: en una transacción, borrar la fila `dev` de
`payload_migrations` e insertar `20260624_000000_baseline` y `20261123_000000_imagenes_upload`;
después `payload migrate` con `NODE_ENV=production` y comprobar con `migrate:status` que las
tres figuran aplicadas.

### Orden para fusionar

Esta rama sale de `feat/cms-tests` (PR #2), que sale de `feat/cms-docker-e-imagenes` (PR #1).
Ninguna de las dos está todavía en `develop`. Su PR va contra `feat/cms-tests`, o espera a que
las otras dos entren.
