import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearPerfil, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * El `down()` de la migración de los permisos de altas tiene dos barreras contra lo guardado: las negativas de la tanda
 * (`comprobarQueLaTandaPuedeBajar`, que trae la suya primera) y la propia, que es la que protege los tipos cuando la tanda no la corre.
 * `migracion-permisos-de-altas.test.ts` prueba las dos juntas; este archivo deja la de la tanda en blanco para que se vea la propia:
 * sin ella, el `down()` fallaría a medias con un valor puesto, o bajaría solo cuando no hay nada que lo frene.
 */

// Sin `importarOriginal`: la tanda importa todas las migraciones y ellas la importan a ella, y con el círculo el mock no llega a las
// migraciones. Las migraciones solo usan estos tres nombres al bajar, y acá baja una sola.
vi.mock("@/lib/tandaDeMigraciones", () => ({
  comprobarQueLaTandaPuedeBajar: async () => undefined,
  existeLaTabla: async () => true,
  existeLaColumna: async () => true,
}));

const ALTAS = migracionDelTramo(migracionesEntre("_permisos_de_altas_valores", "_permisos_de_altas_valores"), "_permisos_de_altas_valores");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function valoresDe(tipo: string): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
    WHERE pg_type.typname = ${tipo} ORDER BY enumsortorder`);
  return rows.map((fila) => String(fila["enumlabel"]));
}

describe("el down de los permisos de altas sin las negativas de la tanda", () => {
  it("con un perfil que usa altas.ver se niega por su propia comprobación y deja el tipo como estaba", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await valoresDe("enum_perfiles_permisos");
    try {
      await expect(ALTAS.down(argumentos)).rejects.toThrow("la tabla «perfiles_permisos» usa el valor «altas.ver» en «value»");
      expect(await valoresDe("enum_perfiles_permisos")).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("con una entrada correoDePersona en el registro se niega por su propia comprobación y deja el tipo como estaba", async () => {
    const entrada = await payload.db.create({
      collection: "cambios-de-acceso",
      data: { accion: "correoDePersona", correoDelAutor: "lucia@ejemplo.invalid", antes: null, despues: null, porSistema: false },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await valoresDe("enum_cambios_de_acceso_accion");
    try {
      await expect(ALTAS.down(argumentos)).rejects.toThrow("la tabla «cambios_de_acceso» usa el valor «correoDePersona» en «accion»");
      expect(await valoresDe("enum_cambios_de_acceso_accion")).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteMany({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } }));
    }
  });

  it("sin la tanda, la migración baja sola cuando nada usa sus valores, y vuelve a subir", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { permisos: await valoresDe("enum_perfiles_permisos"), acciones: await valoresDe("enum_cambios_de_acceso_accion") };

    await ALTAS.down(argumentos);
    let revertido: { permisos: string[]; acciones: string[] };
    try {
      revertido = { permisos: await valoresDe("enum_perfiles_permisos"), acciones: await valoresDe("enum_cambios_de_acceso_accion") };
    } finally {
      await ALTAS.up(argumentos);
    }

    expect(revertido.permisos).toEqual(antes.permisos.filter((valor) => !valor.startsWith("altas.")));
    expect(revertido.acciones).toEqual(antes.acciones.filter((valor) => valor !== "correoDePersona"));
    expect({ permisos: await valoresDe("enum_perfiles_permisos"), acciones: await valoresDe("enum_cambios_de_acceso_accion") }).toEqual(antes);
  });
});
