# Actualización de dependencias

**Tipo:** chore
**Estado:** en curso (2026-11-25)
**Nivel de ceremonia:** Completo
**Estructural:** false
**Rama:** `chore/actualizar-dependencias`, sale de `feat/cms-tests` (PR #2).
**Áreas afectadas:** `package.json` de la raíz y de los tres paquetes, `pnpm-lock.yaml`,
`apps/cms/src/migrations/`, `apps/cms/src/payload-types.ts`, `.github/workflows/ci.yml`,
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
- Payload 3.94.x: se publicó hace menos de dos semanas.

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
- **Dos versiones forzadas con salto mayor en dependencias arrastradas** (`happy-dom` y la que
  usa el editor de texto enriquecido). Se comprueba que el panel cargue.
- **Build de la imagen** con Next 16.4: el repo usa salida `standalone` y módulos ES.
