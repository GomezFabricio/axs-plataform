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
