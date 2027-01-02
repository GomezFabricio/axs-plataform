import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { claveProvisoriaPorCorreo } from "./claveProvisoriaPorCorreo.js";
import { manejoDeLaBase, motivoParaNoArrancar } from "./manejoDeLaBase.js";

/**
 * Punto de entrada de `permisos:clave-provisoria` (diseño del panel por espacios, sección 6): le pone
 * una contraseña provisoria a la persona de un correo y la imprime, para el dueño que olvida la suya
 * (nadie puede más que él, así que nadie se la restablece desde el panel). Hace lo mismo que
 * restablecer (ver `claveProvisoriaPorCorreo.ts`). Es un comando de servidor: no lo importa ningún
 * archivo de `src/app` ni `payload.config.ts`, así que no tiene ruta HTTP. Se corre desde la raíz del
 * repo, en una base que manejan las migraciones (producción), con esta línea:
 *
 *     NODE_ENV=production DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:clave-provisoria -- --correo <correo>
 *
 * Los cuidados son los de `permisos:adoptar` (cabecera de `src/scripts/adoptar.ts`):
 * - El `--` antes de `--correo` hace falta: `payload run` le pasa al script solo los argumentos
 *   sueltos (payload/dist/bin/index.js:41 y :85-89), y sin el `--` minimist se queda con `--correo`.
 *   Sin él, el script no recibe el correo y responde "Falta --correo <correo>." sin tocar nada.
 * - `payload run` carga los `.env` de `apps/cms`; lo que va en la línea gana sobre el `.env`.
 * - `MEDIA_DIR` apunta a una carpeta temporal porque el CMS crea `media/videos` al arrancar (`onInit`).
 * - Fuera de `NODE_ENV=production` (y de `test`), Payload hace `push` del esquema al conectarse. Por
 *   eso, antes de arrancarlo, el comando lee `payload_migrations` con `pg` y no arranca si eso dañaría
 *   la base (`motivoParaNoArrancar` en `manejoDeLaBase.ts`): dice por qué, la línea con
 *   `NODE_ENV=production`, y sale con 1 sin haber cambiado nada. Una base de `push` (la local) sigue.
 *
 * Imprime la provisoria, cuándo vence (en ISO, UTC) y cuántas horas dura, y sale con 0. La provisoria
 * se muestra solo acá: no se guarda en ningún lado. Sin `--correo`: "Falta --correo <correo>." y 1;
 * con un correo que no es de nadie: "No hay ninguna persona con el correo <correo>." y 1. Como
 * `seed/index.ts`, espera a `main()` con `await`: `payload run` termina el proceso apenas se resuelve
 * la importación del script (payload/dist/bin/index.js:91 y :68).
 */

/** El correo de `--correo <correo>` o `--correo=<correo>`; `undefined` si no está o viene vacío. */
function correoPedido(argumentos: readonly string[]): string | undefined {
  for (const [indice, argumento] of argumentos.entries()) {
    if (argumento.startsWith("--correo=")) return argumento.slice("--correo=".length).trim() || undefined;
    if (argumento === "--correo") {
      const valor = argumentos[indice + 1]?.trim();
      return valor && !valor.startsWith("--") ? valor : undefined;
    }
  }
  return undefined;
}

async function main(): Promise<number> {
  const correo = correoPedido(process.argv.slice(2));
  if (!correo) {
    console.error("Falta --correo <correo>.");
    return 1;
  }
  const url = process.env["DATABASE_URI"];
  if (!url) {
    console.error("Falta DATABASE_URI: la base de la persona.");
    return 1;
  }
  const conProduccion = `NODE_ENV=production pnpm --filter @axs/cms permisos:clave-provisoria -- --correo ${correo}`;
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), conProduccion);
  if (motivo) {
    console.error(motivo);
    return 1;
  }
  const payload = await getPayload({ config: configPromise });
  try {
    const resultado = await claveProvisoriaPorCorreo(payload, correo);
    if (!resultado) {
      console.error(`No hay ninguna persona con el correo ${correo}.`);
      return 1;
    }
    console.log(`Contraseña provisoria de ${correo}: ${resultado.clave}`);
    console.log(`Vence el ${resultado.vence.toISOString()} (dura ${resultado.horas} horas).`);
    console.log("Al entrar con ella va a tener que elegir una nueva. No se guarda: anotala ahora.");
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
