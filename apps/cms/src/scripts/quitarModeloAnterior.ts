import pg from "pg";

/**
 * `permisos:quitar-modelo-anterior`: la contracción para una base que maneja `push` (la del
 * desarrollador), que nunca corre migraciones. Quita de `usuarios` las columnas `rol` y `clienta_id`,
 * su clave foránea y su índice, y el tipo `enum_usuarios_rol`: lo mismo que el `up()` de
 * `20261214_053036_quitar_rol_y_clienta`. Se corre antes de arrancar el código nuevo. Si `push` encuentra
 * esas columnas y ese tipo, pregunta por cada tipo y cada columna nueva si se crea o si se renombra de
 * una vieja, y una flecha de más renombra una columna vieja en una nueva. Sin nada viejo que emparejar,
 * no pregunta nada (probado sobre una copia, ver `decisiones.md`, tarea 9).
 *
 * Habla con la base directo, con `pg`: arrancar Payload es lo que corre `push`. Recibe la URL de la
 * base, la misma `DATABASE_URI` que usa la aplicación. Se niega en una base que manejan las migraciones
 * (ahí lo hace la migración) y en una sin `payload_migrations`, donde no se sabe. Todo va en una sola
 * transacción, con la tabla `usuarios` bloqueada: primero lee a las personas con su rol y su clienta,
 * después quita, y si algo falla no queda nada a medias. Sin `confirmar` hace las mismas lecturas,
 * no quita nada y deshace la transacción. Correrlo otra vez no encuentra nada que quitar.
 *
 * No escribe en el registro de cambios: cambia columnas en SQL, como una migración.
 */

export interface PersonaDelModeloAnterior {
  correo: string;
  /** El rol tal como estaba guardado; `null` si la columna ya no existía. */
  rol: string | null;
  /** El nombre de su clienta; `null` si no tenía o si la columna ya no existía. */
  clienta: string | null;
  /** No tiene ningún perfil en el modelo nuevo (en una base de `push`, nadie lo tiene todavía). */
  sinPerfil: boolean;
}

export interface ResultadoDeQuitar {
  /** La base y el servidor, sin usuario ni clave. */
  base: string;
  /** Cada persona como estaba antes de quitar, ordenadas por correo. Vacío si no había nada que quitar. */
  personas: PersonaDelModeloAnterior[];
  /** Lo que encontró del modelo anterior, en el orden en que se quita. */
  porQuitar: string[];
  /** Si lo quitó (solo con `confirmar` y si había algo). */
  quitado: boolean;
}

const MIGRACION_DE_LA_CONTRACCION = "20261214_053036_quitar_rol_y_clienta";

/** Cada pieza del modelo anterior: cómo saber si está y cómo se quita. En el orden del `up()` de la migración. */
const PIEZAS: ReadonlyArray<{ descripcion: string; existe: string; quitar: string }> = [
  {
    descripcion: 'la restricción "usuarios_clienta_id_clientas_id_fk"',
    existe: `SELECT 1 FROM pg_constraint WHERE conname = 'usuarios_clienta_id_clientas_id_fk'`,
    quitar: `ALTER TABLE "usuarios" DROP CONSTRAINT "usuarios_clienta_id_clientas_id_fk"`,
  },
  {
    descripcion: 'el índice "usuarios_clienta_idx"',
    existe: `SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'usuarios_clienta_idx'`,
    quitar: `DROP INDEX "usuarios_clienta_idx"`,
  },
  {
    descripcion: 'la columna "rol" de usuarios',
    existe: columnaExiste("rol"),
    quitar: `ALTER TABLE "usuarios" DROP COLUMN "rol"`,
  },
  {
    descripcion: 'la columna "clienta_id" de usuarios',
    existe: columnaExiste("clienta_id"),
    quitar: `ALTER TABLE "usuarios" DROP COLUMN "clienta_id"`,
  },
  {
    descripcion: 'el tipo "enum_usuarios_rol"',
    existe: `SELECT 1 FROM pg_type WHERE typname = 'enum_usuarios_rol'`,
    quitar: `DROP TYPE "public"."enum_usuarios_rol"`,
  },
];

function columnaExiste(columna: string): string {
  return `SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'usuarios' AND column_name = '${columna}'`;
}

async function hay(cliente: pg.ClientBase, consulta: string): Promise<boolean> {
  return (await cliente.query(consulta)).rowCount !== 0;
}

/**
 * Quién maneja la base, según `payload_migrations`: `push` deja una fila `dev` con `batch` -1
 * (@payloadcms/drizzle/dist/utilities/pushDevSchema.js:62-80) y cada migración aplicada deja una
 * con `batch` positivo. Solo sigue si hay la de `push` y ninguna migración.
 */
async function exigirQueLaManejePush(cliente: pg.ClientBase): Promise<void> {
  const tabla = await cliente.query(`SELECT to_regclass('public.payload_migrations') AS tabla`);
  if (tabla.rows[0]?.["tabla"] === null) {
    throw new Error(
      "Esta base no tiene la tabla payload_migrations: no se sabe si la maneja push o las migraciones. No se cambió nada.",
    );
  }
  const { rows } = await cliente.query(`
    SELECT count(*) FILTER (WHERE batch > 0)::int AS migraciones, count(*) FILTER (WHERE batch = -1)::int AS push
    FROM payload_migrations`);
  const migraciones = Number(rows[0]?.["migraciones"]);
  if (migraciones > 0) {
    throw new Error(
      `Esta base la manejan las migraciones (tiene ${migraciones} aplicada${migraciones === 1 ? "" : "s"}): ahí quita rol y clienta la migración ${MIGRACION_DE_LA_CONTRACCION}, con \`pnpm --filter @axs/cms migrate\`. No se cambió nada.`,
    );
  }
  if (Number(rows[0]?.["push"]) === 0) {
    throw new Error("Esta base no tiene ninguna marca de push en payload_migrations: no se sabe quién la maneja. No se cambió nada.");
  }
}

/** Las personas con su rol y su clienta, leídas antes de quitar nada. */
async function personas(cliente: pg.ClientBase): Promise<PersonaDelModeloAnterior[]> {
  const conRol = await hay(cliente, columnaExiste("rol"));
  const conClienta = await hay(cliente, columnaExiste("clienta_id"));
  const conPerfiles =
    (await cliente.query(`SELECT to_regclass('public.usuarios_rels') AS tabla`)).rows[0]?.["tabla"] !== null &&
    (await hay(
      cliente,
      `SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'usuarios_rels' AND column_name = 'perfiles_id'`,
    ));
  const { rows } = await cliente.query(`
    SELECT u.email AS correo,
      ${conRol ? `u.rol::text` : `NULL`} AS rol,
      ${conClienta ? `c.nombre` : `NULL`} AS clienta,
      ${
        conPerfiles
          ? `NOT EXISTS (SELECT 1 FROM usuarios_rels r WHERE r.parent_id = u.id AND r.path = 'perfiles' AND r.perfiles_id IS NOT NULL)`
          : `true`
      } AS sin_perfil
    FROM usuarios u
    ${conClienta ? `LEFT JOIN clientas c ON c.id = u.clienta_id` : ``}
    ORDER BY u.email`);
  return rows.map((fila) => ({
    correo: String(fila["correo"]),
    rol: fila["rol"] === null ? null : String(fila["rol"]),
    clienta: fila["clienta"] === null ? null : String(fila["clienta"]),
    sinPerfil: fila["sin_perfil"] === true,
  }));
}

function nombreDeLaBase(url: string): string {
  const direccion = new URL(url);
  return `${direccion.pathname.slice(1)} en ${direccion.hostname}:${direccion.port || "5432"}`;
}

export async function quitarModeloAnterior(url: string, opciones: { confirmar: boolean }): Promise<ResultadoDeQuitar> {
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    await cliente.query("BEGIN");
    try {
      // Si alguien tiene la tabla tomada, no se espera para siempre.
      await cliente.query("SET LOCAL lock_timeout = '10s'");
      await exigirQueLaManejePush(cliente);
      await cliente.query(`LOCK TABLE "usuarios" IN ACCESS EXCLUSIVE MODE`);
      const porQuitar: typeof PIEZAS[number][] = [];
      for (const pieza of PIEZAS) {
        if (await hay(cliente, pieza.existe)) porQuitar.push(pieza);
      }
      const resultado: ResultadoDeQuitar = {
        base: nombreDeLaBase(url),
        personas: porQuitar.length > 0 ? await personas(cliente) : [],
        porQuitar: porQuitar.map((pieza) => pieza.descripcion),
        quitado: false,
      };
      if (!opciones.confirmar || porQuitar.length === 0) {
        await cliente.query("ROLLBACK");
        return resultado;
      }
      for (const pieza of porQuitar) await cliente.query(pieza.quitar);
      await cliente.query("COMMIT");
      return { ...resultado, quitado: true };
    } catch (error) {
      await cliente.query("ROLLBACK");
      throw error;
    }
  } finally {
    await cliente.end();
  }
}
