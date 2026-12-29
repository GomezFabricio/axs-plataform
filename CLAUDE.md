# CLAUDE.md — Plataforma Axs

CMS headless compartido (Payload + PostgreSQL) que sirve contenido por API con DTOs tipados, y
sitios por clienta que consumen esa API. Hay dos planes: genérico (molde por rubro) y a medida
(diseño propio). Sabrina es el primer sitio y el ejemplo del plan a medida.

Documentos fuente (leerlos, son la especificación; este archivo no los duplica):

- `docs/modelo-de-negocio.md` — qué se vende, cómo se cobra y en qué orden se construye. **Manda
  sobre el PRD en todo lo que sea negocio** (planes, qué edita la clienta, cobro, alta).
- `docs/PRD-DEFINITIVO-sabrina.md` — diseño del sitio de Sabrina, stack y decisiones técnicas.
- `docs/anti-ia-principios.md` — reglas de diseño anti-IA. **Aplican a todo el frontend.**
- `docs/convenciones.md` — nomenclatura y estándar de código.
- `docs/esquema.sql` — modelo de datos del CMS.

---

## Principio rector

El contenido vive en el CMS y la clienta lo edita sola desde el panel. Además de contenido, la
clienta **elige entre opciones ya diseñadas** (variante de cada sección, orden, paleta, estilo de
animación); nunca diseña desde cero, y toda combinación que el panel permita tiene que verse bien.
Diseñar esas opciones es código (trabajo de Axs). **Si algo de contenido obliga a hardcodear, está
mal:** todo el contenido visible llega desde la API del CMS (vía `packages/cms-client`), nunca se
escribe en el componente.

**Parámetros:** las decisiones de negocio que cambian sin que cambie el producto (precios,
plazos, límites, textos de correos) no se escriben en el código: son parámetros editables desde
el panel de Axs. Cada cambio declara los suyos.

**Permisos:** el panel usa perfiles basados en permisos (`docs/modelo-de-negocio.md`, sección
3.1). Desde que exista ese motor, ninguna comprobación nueva pregunta por un rol fijo. El
aislamiento entre clientas va aparte y ningún perfil lo saltea.

## Stack (cerrado, no se cambia sin discutir)

- **Next.js (App Router) + TypeScript estricto** en CMS y sitios.
- **Payload** como CMS headless sobre **PostgreSQL**.
- **Tailwind + Framer Motion + Lenis** en los sitios. Sin otras libs de animación.
- **Frame-sequence, canvas scrubbing y video por tramos: solo en las secciones de lujo del plan a
  medida** (`docs/modelo-de-negocio.md`, sección 2.4), que arma Axs. Nunca en los moldes
  genéricos.
- **Zod** para validar DTOs en endpoints custom (pagos, mantenimientos).

## Paquetes

- **pnpm**, nunca npm. `.npmrc` fuerza `save-exact=true`: **versiones pineadas exactas** (sin `^`/`~`).
- Lockfile commiteado. Revisar cada dependencia nueva antes de sumarla; correr `pnpm audit`.
- `pnpm audit` se revisa cada dos semanas, no solo cuando cambian las dependencias: un aviso nuevo
  en un paquete ajeno hace fallar el job `auditoria` en todos los PR (decisión D11 de
  `docs/auditoria/cambios/2026-11-chore-actualizar-dependencias`).
- Si el parche de un aviso tiene menos de dos semanas de publicado, el aviso se declara en
  `pnpm.auditConfig.ignoreGhsas` de forma temporal, con una entrada fechada en el expediente que
  diga desde qué día se instala. Ese día se instala y se saca de la lista. `minimumReleaseAge`
  no se baja ni se quita (decisión D17 del mismo expediente).

## Nomenclatura (resumen de `docs/convenciones.md`)

- DB: snake_case español, tablas en plural, sin tildes ni ñ en identificadores.
- TS: `camelCase` español para variables/funciones (`obtenerSecciones`), `PascalCase` español para
  tipos/componentes (`TarjetaServicio`), `UPPER_SNAKE_CASE` para constantes.
- DTOs / JSON de la API: propiedades en **camelCase español** (`{ descripcion, foto, fechaCreacion }`).
- El contenido visible al usuario sí lleva tildes y ñ; la restricción es solo para identificadores.

## Reglas anti-IA que siempre aplican (resumen de `docs/anti-ia-principios.md`)

- **CERO em-dash (—)** en todo el contenido visible. Usar punto, coma, paréntesis o dos puntos.
- Un solo acento de color, bloqueado para toda la página. Sombras tintadas y suaves, nunca negro puro.
- Tipografía: prohibido Inter, Fraunces e Instrument Serif. En el sitio de Sabrina: Cormorant
  Garamond + Mulish.
- Motion sutil y motivado, curvas ease-out, solo `transform`/`opacity`, `prefers-reduced-motion`
  obligatorio. Entradas por `IntersectionObserver`/`whileInView`, nunca `addEventListener('scroll')`.
- Sin "tells": cues de scroll, tiras de hora/clima, numeritos de sección, tres cards iguales en fila,
  pills sobre fotos, SVG dibujados a mano (usar Phosphor).
- Copy: nombres locales realistas (Formosa), números orgánicos, sin verbos de relleno.
- Tokens de diseño como **CSS variables**.

## Estructura del monorepo

```
apps/cms/                       el motor: Payload + Postgres (compartido por todas las clientas)
sites/genericos/                la aplicación de los sitios del plan genérico: dibuja cada sitio por su subdominio
sites/<rubro>/<clienta>/        un sitio a medida por clienta (diseño propio, deploy y dominio propios):
                                sites/influencers/sabrina/ y sites/perfumerias/decants/ (un negocio de
                                decants; su lujo ya está en el molde: la portada con giro y la pasarela de
                                giros, con el material de Higgsfield; la pasarela por tramos y el producto
                                estrella se ven estáticos hasta que se filme). El material de lujo va en
                                public/lujo/, fuera de git: ADR-007. Construir decants en local pide traerlo
                                antes con `pnpm --filter @axs/decants lujo:traer <carpeta>`
packages/cms-client/            capa fina compartida: fetch a la API + tipos de DTO (sin diseño)
packages/secciones/             las secciones, el renderizador y las paletas; el lujo sale aparte (@axs/secciones/lujo)
packages/ui/                    (opcional) primitivas comunes, sin diseño
```

## Forma de trabajo: expedientes forge

Este repo documenta cada cambio con el formato de forge, aunque los comandos `/fg-*` no estén
instalados. **Esta regla tiene prioridad sobre cualquier workflow global** (por ejemplo, los
documentos `odd/tasks/` de gentle-ai): en este repo no se crean.

- Cada cambio no trivial tiene su carpeta `docs/auditoria/cambios/<AAAA-MM>-<tipo>-<tema>/`:
  - `README.md`: portada para humanos (tipo, estado, áreas afectadas, qué, por qué, alcance y, al
    terminar, la sección `## Cierre` con lo verificado y lo diferido).
  - `diseño.md`: solo si hay diseño técnico que explicar.
  - `decisiones.md`: registro append-only, cada entrada con fecha + qué se decidió + por qué.
  - `tareas.md`: checklist; se tacha una tarea solo cuando se observó su resultado.
- Los cambios chicos (un ajuste puntual) no necesitan expediente.
- La configuración de referencia está en `docs/auditoria/config.yaml` (TDD encendido: el CMS ya
  tiene suite de tests) y los guardrails en `docs/auditoria/guardrails.yaml`.
- El overview (`docs/arquitectura/overview.md`) se actualiza cuando el cambio toca arquitectura,
  modelo de datos o roadmap.
- La revisión de gentle-ai sigue activa para los cambios de riesgo; no reemplaza al expediente.

## Tests

- Se corren con `pnpm test` desde la raíz (Vitest, en `apps/cms`). Necesitan el Postgres local
  levantado: `docker compose -f apps/cms/docker-compose.yml up -d`. Por defecto lo buscan en
  `postgres://axs:axsdev@localhost:5432`; se cambia con `TEST_POSTGRES_URL`.
- Los tests describen comportamiento. Los nombres de rol (`super_admin`, `tenant_editor`) aparecen
  solo en `apps/cms/tests/soporte/fabricas.ts`; el resto de los tests usa las fábricas.
- El trabajo nuevo se hace con test primero: se ve fallar el test, se escribe el código, se
  refactoriza con los tests en verde.
- Un test nuevo se valida rompiendo a mano la regla que nombra y viéndolo fallar. Los tests que
  editan o borran crean sus propios datos; los datos compartidos son solo de lectura.
- Antes de cerrar un cambio que toque permisos o el contenido que ve el público, se rompen a
  propósito las reglas afectadas sobre una copia y se comprueba que la suite lo note.
- No se suma ninguna dependencia con una versión publicada hace menos de dos semanas. Lo hace
  cumplir `minimumReleaseAge` en `pnpm-workspace.yaml`.
- Si una corrida murió sin limpiar, el comando de limpieza manual está al principio de
  `apps/cms/tests/soporte/preparacionGlobal.ts`.

## Git

- `main` = producción, `develop` = staging, ramas cortas `feat/`, `fix/`, `chore/` desde develop.
- Conventional commits. PRs con CI (`.github/workflows/ci.yml`): typecheck, lint, tests y build del
  CMS van en el job `verificacion`; `pnpm audit` corre en un job aparte (`auditoria`) que también
  falla ante un aviso nuevo, con los avisos aceptados declarados en `pnpm.auditConfig.ignoreGhsas`
  del `package.json` de la raíz. Un job que falla solo impide fusionar si está marcado como
  requerido en la protección de ramas: hay que marcar los dos (`verificacion` y `auditoria`). El
  build del sitio de Sabrina no está en el CI (D8). Sin push directo a main/develop.
- No hay rama por clienta.

## Autoría

Los artefactos del proyecto (commits, PRs, docs, código) no se atribuyen a ninguna herramienta de
asistencia. Sin footers de co-autoría ni firmas de IA.
