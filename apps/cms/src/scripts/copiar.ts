import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { copiarSitioDeSabrina } from "./copiarSitioDeSabrina.js";
import { manejoDeLaBase, motivoParaNoArrancar, pushActivo } from "./manejoDeLaBase.js";

/**
 * Punto de entrada de `sitios:copiar` (paso 2 de la mudanza, sección 14 del diseño): copia el contenido del
 * global `sitio-sabrina` a un documento de la colección `sitios` y lo deja publicado (ver
 * `copiarSitioDeSabrina.ts`). Es un comando de servidor: no lo importa ningún archivo de `src/app` ni
 * `payload.config.ts`, así que no tiene ruta HTTP. Se corre desde la raíz del repo, sin nadie usando el panel.
 * No cambia el global ni sube ni mueve ningún archivo; si el cliente ya tiene su sitio, no hace nada, así que
 * se puede volver a correr. Hay dos líneas, según quién maneje la base:
 *
 * - Una base que manejan las migraciones (producción, o cualquier otra que no sea la local), con
 *   `NODE_ENV=production` para que Payload no le haga `push`. La base tiene que tener ya las tablas de
 *   `sitios` (la migración del paso 1):
 *
 *     NODE_ENV=production DATABASE_URI=postgres://<usuario>:<clave>@<host>:5432/<base> PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar
 *
 * - La base local, que maneja `push` (la de desarrollo, `axs_cms`): primero se levanta el código del paso 1
 *   (`pnpm --filter @axs/cms dev`), se abre el panel una vez para que `push` cree las tablas de `sitios` y se
 *   corta. Después, con la misma `DATABASE_URI` y el mismo `PAYLOAD_SECRET` que usa el panel:
 *
 *     DATABASE_URI=postgres://<usuario>:<clave>@localhost:5432/<base> PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar
 *
 * Antes de arrancar Payload, el comando lee `payload_migrations` con `pg` (`manejoDeLaBase.ts`, el mismo
 * lector que usan `permisos:adoptar` y `permisos:quitar-modelo-anterior`) y no arranca si eso dañaría la base:
 * sin la tabla, nunca; con migraciones aplicadas (o con la tabla vacía) solo con `push` apagado. En esos casos
 * dice por qué, la línea exacta que hay que escribir, y sale con 1 sin haber cambiado nada.
 *
 * - `payload run` carga los `.env` de `apps/cms`, la carpeta desde la que corre (payload/dist/bin/loadEnv.js,
 *   con @next/env); lo que se pasa en la línea de comando gana sobre el `.env`. Sin `DATABASE_URI` ni
 *   `PAYLOAD_SECRET` en la línea, valen los del `.env`. El comando dice a qué base se conectó antes de arrancar.
 * - `MEDIA_DIR` apunta a una carpeta temporal porque el CMS crea `media/videos` al arrancar (`onInit`).
 *
 * Termina con 0 si copió o el sitio ya existía, y con 1 si se detuvo (dice por qué y "No se copió nada.": un
 * texto más largo que el máximo de su campo, algo obligatorio vacío, un ícono fuera de la lista, un acento
 * que no es el de ninguna paleta) o si falló. Para una detención se corrige el contenido de Sabrina en el
 * panel (el global sigue siendo la fuente hasta que se quita) y se vuelve a correr. Como `seed/index.ts`,
 * espera a `main()` con `await`: `payload run` termina el proceso apenas se resuelve la importación del
 * script (payload/dist/bin/index.js:91 y :68).
 */

/** La base y el servidor de una `DATABASE_URI`, sin usuario ni clave. */
function describirLaBase(url: string): string {
  try {
    const { hostname, port, pathname } = new URL(url);
    return `${pathname.replace(/^\//, "")} en ${hostname}${port ? `:${port}` : ""}`;
  } catch {
    return "una base cuya dirección no se puede leer";
  }
}

async function main(): Promise<number> {
  const url = process.env["DATABASE_URI"];
  if (!url) {
    console.error("Falta DATABASE_URI: la base a la que se copia el sitio.");
    return 1;
  }
  const conProduccion = "NODE_ENV=production pnpm --filter @axs/cms sitios:copiar";
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), conProduccion);
  if (motivo) {
    console.error(motivo);
    return 1;
  }
  console.log(`Base: ${describirLaBase(url)}.`);
  if (pushActivo()) {
    console.log(
      "Si Payload pregunta algo sobre el esquema («created or renamed» o «Accept warnings»), apretá Ctrl+C: no cambia nada.",
    );
  }
  const payload = await getPayload({ config: configPromise });
  try {
    const resultado = await copiarSitioDeSabrina(payload);
    switch (resultado.estado) {
      case "copiado":
        console.log(`Copiado: el sitio de Sabrina quedó publicado (sitio ${resultado.idDelSitio}).`);
        return 0;
      case "yaExistia":
        console.log(`El cliente sabrina ya tiene su sitio (sitio ${resultado.idDelSitio}). No se copió nada.`);
        return 0;
      case "detenido":
        console.error("No se copió nada.");
        for (const motivoDeLaDetencion of resultado.motivos) console.error(`- ${motivoDeLaDetencion}`);
        return 1;
    }
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error(mensaje);
    if (/relation "_?sitios\w*" does not exist/.test(mensaje)) {
      console.error("La base no tiene las tablas de sitios: falta el paso 1 (las migraciones, o abrir el panel una vez con `push`). No se copió nada.");
    }
    return 1;
  }
}

await main().then(
  (codigo) => process.exit(codigo),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
