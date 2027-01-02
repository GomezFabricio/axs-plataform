import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { adoptarPermisos, describirAcceso } from "./adoptarPermisos.js";
import { manejoDeLaBase, pushActivo } from "./manejoDeLaBase.js";
import type { ManejoDeLaBase } from "./manejoDeLaBase.js";

/**
 * Punto de entrada de `permisos:adoptar` (DP18): le da a la persona de un correo el perfil dueño de
 * Axs y asegura los perfiles iniciales (ver `adoptarPermisos.ts`). Es un comando de servidor: no lo
 * importa ningún archivo de `src/app` ni `payload.config.ts`, así que no tiene ruta HTTP. Se corre
 * desde la raíz del repo, sin nadie usando el panel. Hay dos líneas, según quién maneje la base:
 *
 * - Una base que manejan las migraciones (producción, o cualquier otra que no sea la local), con
 *   `NODE_ENV=production` para que Payload no le haga `push`:
 *
 *     NODE_ENV=production DATABASE_URI=postgres://<usuario>:<clave>@<host>:5432/<base> PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>
 *
 * - La base local, que maneja `push`: los pasos completos están en la cabecera de
 *   `src/scripts/quitar.ts` (el paso 4 es este comando, con `NODE_ENV=development`).
 *
 * Antes de arrancar Payload, el comando lee `payload_migrations` con `pg` (`manejoDeLaBase.ts`, el mismo
 * lector que usa `permisos:quitar-modelo-anterior`) y no arranca si eso dañaría la base: sin la tabla,
 * nunca; con migraciones aplicadas (o con la tabla vacía) solo con `push` apagado. Ver
 * `motivoParaNoArrancar`. En esos casos dice por qué, la línea exacta que hay que escribir, y sale con 1
 * sin haber cambiado nada.
 *
 * - El `--` antes de `--dueno` hace falta. `payload run` le pasa al script solo los argumentos sueltos:
 *   arma `process.argv` con `args._` de minimist (payload/dist/bin/index.js:41 y :85-89), y minimist
 *   toma `--dueno <correo>` como una opción suya y lo saca de `args._`; lo que viene después de un
 *   `--` queda en `args._` tal cual. pnpm (10.33.0) deja pasar ese `--` hasta el script. Sin el `--`, el
 *   script no recibe el correo y responde "Falta --dueno <correo>." sin tocar nada.
 * - `payload run` carga los `.env` de `apps/cms`, la carpeta desde la que corre (payload/dist/bin/loadEnv.js,
 *   con @next/env); lo que se pasa en la línea de comando gana sobre el `.env`. Sin `DATABASE_URI` ni
 *   `PAYLOAD_SECRET` en la línea, valen los del `.env`.
 * - `MEDIA_DIR` apunta a una carpeta temporal porque el CMS crea `media/videos` al arrancar (`onInit`).
 * - Fuera de `NODE_ENV=production` (y de `test`), Payload hace `push` del esquema al conectarse,
 *   antes de que corra el comando (@payloadcms/db-postgres/dist/connect.js:110). En la base local, que
 *   maneja `push`, antes de este comando se corre `permisos:quitar-modelo-anterior`: los pasos, línea
 *   por línea, están en la cabecera de `src/scripts/quitar.ts`. Sin las columnas viejas, `push` no
 *   pregunta nada. Si las encuentra, pregunta por cada tipo y cada columna nueva si se crea o si se
 *   renombra de una vieja ("... created or renamed ..."), y después si acepta borrar las viejas
 *   ("Accept warnings ..."). Ahí se aprieta Ctrl+C: el proceso termina (con 1 en las preguntas "created
 *   or renamed"; con 0 en "Accept warnings", porque Payload sale así al cancelar,
 *   @payloadcms/drizzle/dist/utilities/pushDevSchema.js:51-53) y la base queda como estaba. Las dos
 *   cosas se probaron; lo que pasa con cada respuesta está en `decisiones.md` (tarea 9).
 *
 * Imprime cómo estaba la persona y cómo quedó ("Antes: ..." y "Después: ...", con su correo, tipo,
 * alcance, perfiles y clientas: un correo mal escrito que da con otra persona se ve en el acto), los
 * perfiles que creó, el dueño y las personas que quedan sin perfiles, y sale con 0. Si la
 * persona era la única Dueña de alguna clienta, el registro de Payload lo dice en una línea por clienta
 * ("La clienta <nombre> queda sin ninguna persona con el perfil ..."). Sin
 * `--dueno`, o si `adoptarPermisos` falla, imprime el motivo y sale con 1. Como `seed/index.ts`, espera
 * a `main()` con `await`: `payload run` termina el proceso apenas se resuelve la importación del script
 * (payload/dist/bin/index.js:91 y :68).
 */

/** El correo de `--dueno <correo>` o `--dueno=<correo>`; `undefined` si no está o viene vacío. */
function correoDelDueno(argumentos: readonly string[]): string | undefined {
  for (const [indice, argumento] of argumentos.entries()) {
    if (argumento.startsWith("--dueno=")) return argumento.slice("--dueno=".length).trim() || undefined;
    if (argumento === "--dueno") {
      const valor = argumentos[indice + 1]?.trim();
      return valor && !valor.startsWith("--") ? valor : undefined;
    }
  }
  return undefined;
}

/**
 * Por qué no arrancar Payload con esta base, o `null` si se puede. Se decide antes de arrancarlo, con
 * `pg`: fuera de producción Payload hace `push` al conectarse, y en una base que manejan las migraciones
 * eso le aplica el esquema de desarrollo y le deja la fila `dev` de `push`, con la que `payload migrate`
 * se detiene a preguntar ("It looks like you've run Payload in dev mode ... data loss will occur"). Así:
 * - sin `payload_migrations`: no se arranca nunca. No es una base de este CMS ya armada (las dos formas
 *   la crean), y la persona del correo no puede estar ahí;
 * - con migraciones aplicadas, o con la tabla vacía (no se sabe quién la maneja), solo con `push`
 *   apagado (`NODE_ENV=production`);
 * - una base de `push` sigue como siempre.
 */
function motivoParaNoArrancar(manejo: ManejoDeLaBase, correo: string): string | null {
  const conProduccion = `NODE_ENV=production pnpm --filter @axs/cms permisos:adoptar -- --dueno ${correo}`;
  switch (manejo.quien) {
    case "push":
      return null;
    case "sin registro":
      return "Esta base no tiene la tabla payload_migrations: no es una base de este CMS ya armada (ni por push ni por las migraciones). No se cambió nada.";
    case "migraciones":
      if (!pushActivo()) return null;
      return [
        `Esta base la manejan las migraciones (tiene ${manejo.aplicadas} aplicada${manejo.aplicadas === 1 ? "" : "s"}). Sin NODE_ENV=production, Payload le haría push del esquema de desarrollo al arrancar y payload migrate dejaría de andar. No se cambió nada.`,
        "Volver a correrlo así, con la misma DATABASE_URI y el mismo PAYLOAD_SECRET:",
        conProduccion,
      ].join("\n");
    case "sin marca":
      if (!pushActivo()) return null;
      return [
        "La tabla payload_migrations de esta base está vacía: no se sabe quién la maneja, y sin NODE_ENV=production Payload le haría push al arrancar. No se cambió nada.",
        "Si la manejan las migraciones, correrlo así, con la misma DATABASE_URI y el mismo PAYLOAD_SECRET:",
        conProduccion,
      ].join("\n");
  }
}

function lista(valores: readonly string[], vacia: string): string {
  return valores.length > 0 ? valores.join(", ") : vacia;
}

async function main(): Promise<number> {
  const correo = correoDelDueno(process.argv.slice(2));
  if (!correo) {
    console.error("Falta --dueno <correo>.");
    return 1;
  }
  const url = process.env["DATABASE_URI"];
  if (!url) {
    console.error("Falta DATABASE_URI: la base en la que se da el perfil.");
    return 1;
  }
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), correo);
  if (motivo) {
    console.error(motivo);
    return 1;
  }
  if (pushActivo()) {
    console.log(
      "Si Payload pregunta algo sobre el esquema («created or renamed» o «Accept warnings»), apretá Ctrl+C: no cambia nada. Primero hay que correr permisos:quitar-modelo-anterior (ver src/scripts/quitar.ts).",
    );
  }
  const payload = await getPayload({ config: configPromise });
  try {
    const antes = await describirAcceso(payload, correo);
    if (antes) console.log(`Antes: ${antes}.`);
    const resultado = await adoptarPermisos(payload, correo);
    console.log(`Después: ${await describirAcceso(payload, correo)}.`);
    console.log(`Perfiles creados: ${lista(resultado.perfilesCreados, "ninguno")}.`);
    console.log(`Dueño: ${resultado.dueno}.`);
    console.log(`Personas sin perfiles: ${lista(resultado.sinPerfiles, "ninguna")}.`);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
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
