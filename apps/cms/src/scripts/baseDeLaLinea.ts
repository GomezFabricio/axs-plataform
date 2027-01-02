import { createRequire } from "node:module";

/**
 * De dónde sale la base de un comando de servidor. `payload run` carga los `.env` de `apps/cms` antes de
 * importar el script (payload/dist/bin/index.js:25 y bin/loadEnv.js), y lo que ya está en el entorno gana
 * sobre el `.env`: un `if (!process.env.DATABASE_URI)` dentro del script no se cumple nunca cuando hay un
 * `.env`, y un comando escrito sin `DATABASE_URI` correría sobre la base del `.env` (la local) sin avisar.
 *
 * `@next/env` guarda en `initialEnv` el entorno tal como estaba la primera vez que se cargó un `.env`, es
 * decir, el de la línea de comando (`@next/env/dist/index.js`: `if (!initialEnv) initialEnv = Object.assign({},
 * process.env)`, antes de leer ningún archivo). Es lo que se mira acá.
 */

type Entorno = Record<string, string | undefined>;

/**
 * El entorno de antes de cargar los `.env`, o `undefined` si no se pudo leer. `@next/env` no es una dependencia
 * de `apps/cms` sino de `payload`: se lo pide a `payload`, que es el que lo cargó, así es el mismo módulo y
 * el mismo `initialEnv`.
 */
export function entornoDeLaLineaDeComandos(): Entorno | undefined {
  try {
    // `import.meta.resolve` no existe bajo `payload run` (transforma el script): se resuelve con `require`.
    const desdePayload = createRequire(createRequire(import.meta.url).resolve("payload"));
    const inicial: unknown = (desdePayload("@next/env") as { initialEnv?: unknown }).initialEnv;
    return typeof inicial === "object" && inicial !== null ? (inicial as Entorno) : undefined;
  } catch {
    return undefined;
  }
}

export type BaseDeLaLinea = { url: string } | { motivo: string };

/**
 * La `DATABASE_URI` que vino en la línea de comando, o por qué se rechaza. `inicial` es el entorno de antes
 * de cargar los `.env` y `actual` el de ahora. Se rechaza si falta la de la línea (aunque haya una en el
 * `.env`), si no se pudo saber qué había antes, o si la de ahora no es la de la línea.
 */
export function baseDeLaLineaDeComandos(inicial: Entorno | undefined, actual: Entorno, comando: string): BaseDeLaLinea {
  if (inicial === undefined) {
    return {
      motivo: "No se pudo comprobar si DATABASE_URI vino en la línea de comando (no se encontró el entorno de antes de cargar el .env). No se cambió nada.",
    };
  }
  const url = inicial["DATABASE_URI"];
  if (!url) {
    return {
      motivo: [
        "Falta DATABASE_URI en la línea de comando. Este comando no usa la base del .env: sin ella correría sobre la base local sin avisar. No se cambió nada.",
        "Escribirla en la misma línea, por ejemplo:",
        `DATABASE_URI=postgres://<usuario>:<clave>@<host>:5432/<base> PAYLOAD_SECRET=<secreto> MEDIA_DIR=$(mktemp -d) ${comando}`,
      ].join("\n"),
    };
  }
  if (actual["DATABASE_URI"] !== url) {
    return { motivo: "La DATABASE_URI del entorno no es la de la línea de comando. No se cambió nada." };
  }
  return { url };
}
