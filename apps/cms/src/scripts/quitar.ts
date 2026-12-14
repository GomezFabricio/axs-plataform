import { quitarModeloAnterior } from "./quitarModeloAnterior.js";

/**
 * Punto de entrada de `permisos:quitar-modelo-anterior` (ver `quitarModeloAnterior.ts`). Es un comando
 * de servidor: no arranca Payload (`payload run` solo carga el `.env` de `apps/cms` e importa este
 * archivo, payload/dist/bin/index.js:76-101), no lo importa ningún archivo de `src/app` ni
 * `payload.config.ts`, y no tiene ruta HTTP. Toma la base de `DATABASE_URI`, como la aplicación. Sin
 * `--confirmar` solo muestra lo que haría. El `--` antes de `--confirmar` hace falta: sin él, `payload
 * run` se queda con la opción y el comando no la ve (ver la cabecera de `adoptar.ts`), así que muestra
 * lo que haría y no cambia nada.
 *
 * ============================================================================================
 * PASOS PARA LA BASE LOCAL (`axs_cms`, la que maneja `push`), una sola vez, después de traer el
 * código de esta rama. Cada línea se escribe tal cual, en una terminal abierta en la raíz del repo.
 * Probados sobre una copia de esa base (`decisiones.md`, tarea 9).
 *
 * 1. Copia de seguridad:
 *
 *      docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-perfiles.dump
 *
 *    No muestra nada. Para comprobarla:
 *
 *      ls -l ~/axs_cms-antes-de-perfiles.dump
 *
 *    Tiene que mostrar el archivo con un tamaño mayor que 0.
 *
 * 2. Ver lo que se va a quitar, sin cambiar nada:
 *
 *      DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior
 *
 *    Muestra "Base: axs_cms en localhost:5432.", cada persona con su rol y su clienta, quiénes quedan
 *    sin perfil, lo que se quita y al final "No se cambió nada. Para quitarlo, volver a correrlo con
 *    -- --confirmar.". Si dice "Esta base la manejan las migraciones" o "no tiene la tabla
 *    payload_migrations", parar: esta no es la base de `push`.
 *
 * 3. Quitarlo:
 *
 *      DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior -- --confirmar
 *
 *    Muestra lo mismo y al final "Hecho, en una sola transacción: se quitó ...". Correrlo otra vez
 *    dice "No queda nada del modelo anterior en esta base: no hay nada que hacer.".
 *
 * 4. Darse el perfil dueño de Axs, con el correo con el que se entra al panel:
 *
 *      DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>
 *
 *    Muestra "Pulling schema from database..." (Payload pone la base al día, sin preguntar nada) y
 *    después "Perfiles creados: Dueño de Axs, Dueña, Editora.", "Dueño: <correo>." y "Personas sin
 *    perfiles: ...". Si en cambio pregunta algo ("created or renamed" o "Accept warnings"), apretar
 *    Ctrl+C: así no cambia nada. Quiere decir que el paso 3 no se hizo; volver al paso 2.
 *
 * 5. Reconstruir los contenedores con el código nuevo:
 *
 *      docker compose -f compose.local.yaml up -d --build cms
 *      docker compose -f compose.local.yaml up -d --build sabrina
 *
 * Si algo salió mal en cualquier paso, volver a la copia del paso 1 (borra la base y la arma de nuevo
 * desde la copia):
 *
 *      docker exec cms-postgres-1 dropdb -U axs --force axs_cms
 *      docker exec cms-postgres-1 createdb -U axs axs_cms
 *      docker exec -i cms-postgres-1 pg_restore -U axs -d axs_cms --no-owner < ~/axs_cms-antes-de-perfiles.dump
 * ============================================================================================
 */

function lista(valores: readonly string[]): string {
  return valores.join(", ");
}

async function main(): Promise<number> {
  const url = process.env["DATABASE_URI"];
  if (!url) {
    console.error("Falta DATABASE_URI: la base en la que se quita el modelo anterior.");
    return 1;
  }
  const confirmar = process.argv.slice(2).includes("--confirmar");
  try {
    const resultado = await quitarModeloAnterior(url, { confirmar });
    console.log(`Base: ${resultado.base}.`);
    if (resultado.porQuitar.length === 0) {
      console.log("No queda nada del modelo anterior en esta base: no hay nada que hacer.");
      return 0;
    }
    console.log("Personas, con el rol y la clienta del modelo anterior:");
    for (const persona of resultado.personas) {
      const rol = persona.rol === null ? "sin rol" : `rol ${persona.rol}`;
      const clienta = persona.clienta === null ? "sin clienta" : `clienta ${persona.clienta}`;
      console.log(`- ${persona.correo}: ${rol}, ${clienta}.`);
    }
    const sinPerfil = resultado.personas.filter((persona) => persona.sinPerfil).map((persona) => persona.correo);
    if (sinPerfil.length > 0) {
      console.log(`Quedan sin perfil hasta que se les asigne uno: ${lista(sinPerfil)}.`);
      console.log("Al dueño se lo da permisos:adoptar; a los demás se lo asigna el dueño desde el panel.");
    }
    if (!resultado.quitado) {
      console.log(`Se quitaría: ${lista(resultado.porQuitar)}.`);
      console.log("No se cambió nada. Para quitarlo, volver a correrlo con -- --confirmar.");
      return 0;
    }
    console.log(`Hecho, en una sola transacción: se quitó ${lista(resultado.porQuitar)}.`);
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
