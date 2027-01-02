import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { baseDeLaLineaDeComandos, entornoDeLaLineaDeComandos } from "./baseDeLaLinea.js";
import { copiarSitioDeSabrina } from "./copiarSitioDeSabrina.js";
import { manejoDeLaBase, motivoParaNoArrancar, pushActivo } from "./manejoDeLaBase.js";

/**
 * Punto de entrada de `sitios:copiar` (paso 2 de la mudanza, sección 14 del diseño): copia el contenido del
 * global `sitio-sabrina` a un documento de la colección `sitios` y lo deja publicado (ver
 * `copiarSitioDeSabrina.ts`). Es un comando de servidor: no lo importa ningún archivo de `src/app` ni
 * `payload.config.ts`, así que no tiene ruta HTTP. Se corre desde la raíz del repo, sin nadie usando el panel.
 * No cambia el global ni sube ni mueve ningún archivo; si el cliente ya tiene su sitio, no hace nada, así que
 * se puede volver a correr.
 *
 * LA BASE TIENE QUE ESTAR EN EL ENTORNO DEL COMANDO: escrita en la línea o exportada en la terminal, nunca solo
 * en el `.env`. `payload run` carga los `.env` de `apps/cms` antes de importar este archivo, así que un comando
 * escrito sin `DATABASE_URI` correría sobre la base del `.env` (la local) sin avisar. Por eso este comando compara
 * con el entorno de antes de cargar el `.env` (`baseDeLaLinea.ts`) y, si la base no estaba en ese entorno, se
 * niega sin arrancar Payload y sin tocar nada. Una base exportada hace mucho en la terminal también vale: por eso
 * hay que mirar la línea «Base: ...» que el comando imprime antes de seguir.
 *
 * Hay dos líneas, según quién maneje la base:
 *
 * - Una base que manejan las migraciones (producción, o cualquier otra que no sea la local), con
 *   `NODE_ENV=production` para que Payload no le haga `push`. La base tiene que tener ya las tablas de
 *   `sitios` (la migración del paso 1):
 *
 *     NODE_ENV=production DATABASE_URI=postgres://<usuario>:<clave>@<host>:5432/<base> PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar
 *
 * - La base local (`axs_cms`), que maneja `push`. **Antes de todo lo que sigue, esa base tiene que haber pasado
 *   por los proyectos anteriores.** `axs_cms` es anterior a los perfiles, los videos y los sitios: si todavía
 *   tiene el modelo anterior (la columna `rol` de `usuarios`, sin la tabla `perfiles`), arrancar Payload con
 *   `push` sobre ella le hace preguntas («enum_usuarios_tipo created or renamed from another enum», «Accept
 *   warnings») y una respuesta equivocada puede borrar datos. Primero hay que hacer los pasos 0 a 5 de la
 *   cabecera de `src/scripts/quitar.ts` (perfiles; con su respaldo y su detención de los contenedores) y los de
 *   «Para pasar tu entorno local» de `docs/auditoria/cambios/2026-12-feat-panel-espacios/README.md`. Recién con la
 *   base al día:
 *
 *   1. Respaldo, y comprobar que no está vacío (si algo sale mal, se vuelve a él como dice `quitar.ts`):
 *
 *        docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-secciones.dump
 *        ls -l ~/axs_cms-antes-de-secciones.dump
 *
 *   2. Levantar el código de este cambio para que `push` cree las tablas de `sitios`: `pnpm --filter @axs/cms dev`,
 *      abrir el panel una vez y cortarlo con Ctrl+C. **Si Payload pregunta algo sobre el esquema («created or
 *      renamed» o «Accept warnings»), apretar Ctrl+C y no responder nunca:** el proceso termina y la base queda como
 *      estaba. Quiere decir que falta un paso de los proyectos anteriores.
 *   3. Copiar, con la base en la línea:
 *
 *        DATABASE_URI=postgres://<usuario>:<clave>@localhost:5432/axs_cms PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms sitios:copiar
 *
 *      Lo que prueba que copió es el texto, no el código de salida: tiene que decir «Copiado: el sitio de Sabrina
 *      quedó publicado» (o «ya tiene su sitio»). Un `0` solo no alcanza: Payload sale con 0 cuando se aprieta Ctrl+C en
 *      «Accept warnings» (@payloadcms/drizzle/dist/utilities/pushDevSchema.js:51-53), y ese caso no copió nada.
 *
 * Antes de arrancar Payload, el comando lee `payload_migrations` con `pg` (`manejoDeLaBase.ts`, el mismo
 * lector que usan `permisos:adoptar` y `permisos:quitar-modelo-anterior`) y no arranca si eso dañaría la base:
 * sin la tabla, nunca; con migraciones aplicadas (o con la tabla vacía) solo con `push` apagado. En esos casos
 * dice por qué, la línea exacta que hay que escribir, y sale con 1 sin haber cambiado nada. Antes de eso dice a
 * qué base se va a conectar («Base: <base> en <servidor>»): mirarlo antes de seguir.
 *
 * - `payload run` carga los `.env` de `apps/cms`, pero este comando no usa la base ni de ahí (ver arriba).
 * - `MEDIA_DIR` apunta a una carpeta temporal porque el CMS crea `media/videos` al arrancar (`onInit`).
 *
 * Termina con 0 si copió o el sitio ya existía, y con 1 si se detuvo (dice por qué y "No se copió nada.": un
 * texto más largo que el máximo de su campo, algo obligatorio vacío, un ícono fuera de la lista, un acento
 * que no es el de ninguna paleta) o si falló. **Si se detuvo, no hay que seguir con el paso siguiente** (levantar
 * el código nuevo): no se escribió nada, y hay que corregir el contenido de Sabrina y volver a correr. Cómo se corrige
 * depende de dónde esté el código viejo:
 *
 * - En producción, durante este paso el código viejo sigue sirviendo y su panel todavía edita el global
 *   `sitio-sabrina`: se corrige el texto ahí y se vuelve a correr el comando.
 * - En la base local, con el código de esta rama el global está oculto y es de solo lectura (DP20), así que no
 *   se puede corregir desde el panel de esta rama. Y volver a levantar el código de `feat/panel-espacios` sobre una
 *   base que ya tiene las tablas de `sitios` no sirve: su `push` avisa de pérdida de datos («Accept warnings»; no
 *   aceptar nunca). Lo que sí funciona es la vuelta atrás de la cabecera de `quitar.ts`: restaurar el respaldo del
 *   paso 1, levantar `feat/panel-espacios`, corregir el texto en su panel, volver a esta rama y repetir los pasos.
 *
 * Como `seed/index.ts`, espera a `main()` con `await`: `payload run` termina el proceso apenas se resuelve
 * la importación del script (payload/dist/bin/index.js:91 y :68).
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
  const comando = "pnpm --filter @axs/cms sitios:copiar";
  const base = baseDeLaLineaDeComandos(entornoDeLaLineaDeComandos(), process.env, comando);
  if ("motivo" in base) {
    console.error(base.motivo);
    return 1;
  }
  const url = base.url;
  const conProduccion = `NODE_ENV=production DATABASE_URI=<la misma> PAYLOAD_SECRET=<el mismo> ${comando}`;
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
