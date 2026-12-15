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
 * PASOS PARA LA BASE LOCAL (`axs_cms`, la que maneja `push`), una sola vez. Cada línea se escribe
 * tal cual, en una terminal abierta en la raíz del repo, salvo donde se dice otra cosa. Después de
 * cada línea está todo lo que se ve; las líneas que empiezan con `>` las escribe pnpm. Probados sobre
 * una copia de esa base (`decisiones.md`, tarea 9 y revisión final), salvo los comandos de los
 * contenedores.
 *
 * 0. Detener todo, ANTES de traer el código nuevo. Si el servidor de desarrollo (`pnpm --filter @axs/cms
 *    dev`, puerto 3001) está corriendo en alguna terminal, ir a esa terminal y apretar Ctrl+C. En la raíz
 *    del repo no hay un script `pnpm dev`: no escribirlo. Después, acá:
 *
 *      docker compose -f compose.local.yaml stop cms sabrina
 *
 *    Muestra que los dos contenedores, `axs-local-cms-1` y `axs-local-sabrina-1`, quedan detenidos
 *    ("Stopped"). Para comprobar que no queda nada sirviendo el panel ni el sitio:
 *
 *      lsof -nP -iTCP:3001 -iTCP:3002 -sTCP:LISTEN
 *
 *    No tiene que mostrar nada. Recién ahora, traer el código de este cambio (por ejemplo, `git pull`
 *    en la rama donde está). Si en algún momento aparecen preguntas en inglés que dicen "created or
 *    renamed" o "Accept warnings", es que algo arrancó el código nuevo antes de tiempo: apretar Ctrl+C
 *    (no cambia nada) y volver a empezar por este paso.
 *
 * 1. Copia de seguridad. Hace falta que el contenedor de la base esté corriendo (`cms-postgres-1`; se ve
 *    con `docker ps`). Si no lo está, se levanta con:
 *
 *      docker compose -f apps/cms/docker-compose.yml up -d
 *
 *    Y después:
 *
 *      docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-perfiles.dump
 *
 *    No muestra nada. Para comprobarla:
 *
 *      ls -l ~/axs_cms-antes-de-perfiles.dump
 *
 *    Muestra una sola línea con el archivo; el número antes de la fecha (su tamaño) tiene que ser mayor
 *    que 0.
 *
 * 2. Ver lo que se va a quitar, sin cambiar nada:
 *
 *      DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior
 *
 *    Muestra:
 *      > @axs/cms@0.1.0 permisos:quitar-modelo-anterior <carpeta del repo>/apps/cms
 *      > payload run src/scripts/quitar.ts
 *      Base: axs_cms en localhost:5432.
 *      Personas, con el rol y la clienta del modelo anterior:
 *      - <correo>: rol <rol>, <sin clienta o clienta y su nombre>.   (una línea por persona)
 *      Quedan sin perfil hasta que se les asigne uno: <los correos>.
 *      Al dueño se lo da permisos:adoptar; a los demás se lo asigna el dueño desde el panel.
 *      Se quitaría: la restricción "usuarios_clienta_id_clientas_id_fk", el índice
 *        "usuarios_clienta_idx", la columna "rol" de usuarios, la columna "clienta_id" de usuarios, el
 *        tipo "enum_usuarios_rol", la tabla "payload_locked_documents", la tabla
 *        "payload_locked_documents_rels".   (todo en una línea)
 *      No se cambió nada. Para quitarlo, volver a correrlo con -- --confirmar.
 *    Si en cambio dice "Esta base la manejan las migraciones" o "Esta base no tiene la tabla
 *    payload_migrations", parar: esta no es la base de `push`. Si dice "No queda nada del modelo
 *    anterior en esta base", el paso 3 ya se hizo: seguir con el 4. Si las líneas de las personas no
 *    aparecen y "Se quitaría" nombra solo las dos tablas "payload_locked_documents", el modelo
 *    anterior ya se había quitado con una versión anterior de este comando: falta quitar esas tablas,
 *    con el paso 3.
 *
 * 3. Quitarlo:
 *
 *      DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms pnpm --filter @axs/cms permisos:quitar-modelo-anterior -- --confirmar
 *
 *    Muestra lo mismo que el paso 2, con `> payload run src/scripts/quitar.ts -- --confirmar` en la
 *    segunda línea, y en lugar de las dos últimas líneas, una sola: "Hecho, en una sola transacción: se
 *    quitó la restricción ..." con las mismas siete cosas.
 *
 * 4. Darse el perfil dueño de Axs, con el correo con el que se entra al panel en lugar de <correo>:
 *
 *      NODE_ENV=development DATABASE_URI=postgres://axs:axsdev@localhost:5432/axs_cms MEDIA_DIR=$(mktemp -d) pnpm --filter @axs/cms permisos:adoptar -- --dueno <correo>
 *
 *    Muestra:
 *      > @axs/cms@0.1.0 permisos:adoptar <carpeta del repo>/apps/cms
 *      > payload run src/scripts/adoptar.ts -- --dueno <correo>
 *      Si Payload pregunta algo sobre el esquema (...), apretá Ctrl+C: no cambia nada. ...
 *      [✓] Pulling schema from database...   (antes, un momento, con otro símbolo en lugar de ✓)
 *      [<hora>] WARN: No email adapter provided. Email will be written to console. ...
 *      Antes: <correo>, tipo clienta, alcance asignadas, perfiles: ninguno, clientas: ninguna.
 *      Después: <correo>, tipo axs, alcance todas, perfiles: <el perfil dueño de Axs>, clientas: ninguna.
 *      Perfiles creados: <los tres perfiles iniciales, separados por comas>.
 *      Dueño: <correo>.
 *      Personas sin perfiles: <los correos de las demás personas, separados por comas, o "ninguna">.
 *    La última línea depende de quién más hay en la base. Si usted es la única persona, dice
 *    "Personas sin perfiles: ninguna.". Si hay otras (en la base local, por ejemplo, la editora de
 *    Sabrina), las nombra a todas, cada una por su correo: "Personas sin perfiles: <correo>, <correo>.".
 *    Eso también está bien, y no se arregla con este comando: esas personas no pueden hacer nada hasta
 *    que usted, ya como dueño, le asigne desde el panel a cada una su clienta y un perfil. Las dos
 *    cosas: el paso 3 quitó también su clienta (la columna "clienta_id"), sin pasarla al modelo nuevo.
 *    La primera línea (la que avisa de Ctrl+C) y el WARN del correo son normales. Si "Perfiles
 *    creados" dice otra cosa ("ninguno", o menos nombres), también está bien: esos perfiles ya
 *    existían. Si "Antes:" muestra a alguien que no es usted (otro correo, o perfiles y clientas que
 *    no son los suyos), el correo estaba mal escrito y esa persona quedó como dueña de Axs: ir a la
 *    vuelta atrás de abajo. Si en lugar de todo esto aparece una pregunta ("created or renamed" o "Accept
 *    warnings"), apretar Ctrl+C: el proceso termina y la base queda como estaba (termina con código 1 en
 *    las preguntas "created or renamed" y con 0 en "Accept warnings"; las dos cosas se probaron).
 *    Quiere decir que el paso 3 no se hizo: volver al paso 2.
 *    Si el correo no es el de nadie, escribe "No hay ninguna persona con el correo <correo>." (precedida del
 *    WARN del correo y seguida de las líneas de error de pnpm, "ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL ... Exit
 *    status 1") y termina con código 1 sin cambiar nada en la base (se probó: perfiles, personas y registro
 *    quedan iguales). Se puede repetir el paso con el correo bien escrito sin riesgo.
 *
 * 5. Reconstruir los contenedores con el código nuevo:
 *
 *      docker compose -f compose.local.yaml up -d --build cms
 *      docker compose -f compose.local.yaml up -d --build sabrina
 *
 *    Cada una construye la imagen (varios minutos, muchas líneas) y termina diciendo que el
 *    contenedor arrancó ("Started"). El servidor de desarrollo (`pnpm --filter @axs/cms dev`) también se puede
 *    volver a usar: ya no pregunta nada.
 *
 * VUELTA ATRÁS, si algo salió mal en cualquier paso. Primero, detener los contenedores con la línea
 * del paso 0 (si se llegó al paso 5, están corriendo el código nuevo). Después, volver a la copia del
 * paso 1 (borra la base y la arma de nuevo desde la copia; ninguna de las tres muestra nada):
 *
 *      docker exec cms-postgres-1 dropdb -U axs --force axs_cms
 *      docker exec cms-postgres-1 createdb -U axs axs_cms
 *      docker exec -i cms-postgres-1 pg_restore -U axs -d axs_cms --no-owner < ~/axs_cms-antes-de-perfiles.dump
 *
 * La base vuelve a tener el modelo anterior. Después, una de dos:
 * - Intentarlo otra vez con el código nuevo: volver al paso 2 (los contenedores ya están detenidos).
 * - Quedarse con el código de antes: volver a la rama en la que se estaba antes de este cambio
 *   (por ejemplo, `git switch develop`) y reconstruir los contenedores con las dos líneas del paso 5.
 *   Con el código de antes, la base restaurada y el servidor de desarrollo andan como antes.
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
    // Sin nada de `rol` ni de `clienta` (solo las tablas de los bloqueos) no se leen las personas.
    if (resultado.personas.length > 0) console.log("Personas, con el rol y la clienta del modelo anterior:");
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
