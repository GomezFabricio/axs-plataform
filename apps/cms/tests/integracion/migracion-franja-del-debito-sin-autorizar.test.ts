import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueLaFranjaDelDebitoSigueComoEmpezo } from "@/migrations/20261228_231500_franja_del_debito_sin_autorizar";
import { TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR } from "@/cobros/textos";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la franja del débito sin autorizar (ola final de la revisión de la rama del proyecto de suscripciones y cobros, I2): una
 * columna de texto en `parametros` con su valor inicial. Su `down()` corre las negativas de toda la tanda (desde la tarea 25 la primera que
 * baja es la de las credenciales de Mercado Pago, que trae las suyas primeras) y después la propia, y se niega, sin tocar nada, si el texto ya no es el inicial (D52). La
 * negativa propia, sin la de la tanda, se prueba en `migracion-franja-del-debito-sin-autorizar-sin-la-tanda.test.ts`.
 */

const REGISTRO = migracionDelTramo(migracionesEntre("_registro_contenido_borrado", "_registro_contenido_borrado"), "_registro_contenido_borrado");
const FRANJA = migracionDelTramo(migracionesEntre("_franja_del_debito_sin_autorizar", "_franja_del_debito_sin_autorizar"), "_franja_del_debito_sin_autorizar");
const MENSAJE = "No se puede revertir la franja del débito sin autorizar: la tabla «parametros» tiene datos. Revertir borraría cobros o registros.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function esquema(): Promise<string> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  return JSON.stringify(rows);
}

async function laColumna(): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name = 'cobros_textos_de_la_franja_debito_sin_autorizar'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Una fila del global con sus valores por defecto, quitada después: la base de cada archivo no trae ninguna hasta que alguien guarda. */
async function conUnaFilaDelGlobal(cambio: (id: number) => Promise<void>, prueba: () => Promise<void>): Promise<void> {
  const { rows } = await payload.db.drizzle.execute(sql`INSERT INTO "parametros" DEFAULT VALUES RETURNING "id"`);
  const id = Number(rows[0]?.["id"]);
  try {
    await cambio(id);
    await prueba();
  } finally {
    await limpiarSinTaparElFallo(async () => {
      await payload.db.drizzle.execute(sql`DELETE FROM "parametros" WHERE "id" = ${id}`);
    });
  }
}

describe("la migración de la franja del débito sin autorizar", () => {
  it("va después del registro del contenido borrado y antes de las credenciales de Mercado Pago, la última registrada, que baja antes", () => {
    expect(migrations.at(-16)?.name).toBe(FRANJA.name);
    expect(migrations.at(-17)?.name.endsWith("_registro_contenido_borrado")).toBe(true);
    expect(migrations.at(-15)?.name.endsWith("_credenciales_de_mercado_pago")).toBe(true);
    expect(migrations.at(-14)?.name.endsWith("_permisos_de_altas_valores")).toBe(true);
    expect(migrations.at(-13)?.name.endsWith("_parametros_de_altas")).toBe(true);
    expect(migrations.at(-12)?.name.endsWith("_coleccion_de_altas")).toBe(true);
    expect(migrations.at(-11)?.name.endsWith("_rediseno_productos")).toBe(true);
    expect(migrations.at(-10)?.name.endsWith("_rediseno_valores")).toBe(true);
    expect(migrations.at(-9)?.name.endsWith("_rediseno_portada")).toBe(true);
    expect(migrations.at(-8)?.name.endsWith("_rediseno_secciones")).toBe(true);
    expect(migrations.at(-7)?.name.endsWith("_rediseno_contador")).toBe(true);
    expect(migrations.at(-5)?.name.endsWith("_bloques_de_axs_1")).toBe(true);
    expect(migrations.at(-4)?.name.endsWith("_bloques_de_axs_2")).toBe(true);
    expect(migrations.at(-6)?.name.endsWith("_molde_axs_valores")).toBe(true);
  });

  it("la columna es un texto obligatorio con el texto inicial, el mismo que el del global", async () => {
    expect(await laColumna()).toEqual({
      udt_name: "varchar",
      column_default: `'${TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR}'::character varying`,
      is_nullable: "NO",
    });
  });

  it("revertir sin datos suelta la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await FRANJA.down(argumentos);
    let sinColumna: unknown;
    try {
      sinColumna = await laColumna();
    } finally {
      await FRANJA.up(argumentos);
    }

    expect(sinColumna).toBeUndefined();
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con el texto que Axs cambió se niega sin cambiar nada; con el inicial, la comprobación deja pasar", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    await conUnaFilaDelGlobal(
      async () => undefined,
      () => expect(comprobarQueLaFranjaDelDebitoSigueComoEmpezo(argumentos.db)).resolves.toBeUndefined(),
    );

    await conUnaFilaDelGlobal(
      async (id) => {
        await payload.db.drizzle.execute(sql`UPDATE "parametros" SET "cobros_textos_de_la_franja_debito_sin_autorizar" = 'Autorizá tu débito.' WHERE "id" = ${id}`);
      },
      async () => {
        const antes = await esquema();
        await expect(FRANJA.down(argumentos)).rejects.toThrow(MENSAJE);
        expect(await esquema()).toEqual(antes);
      },
    );
  });

  it("su negativa está en la tanda: con el texto cambiado, la anterior también se niega antes de soltar nada", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    await conUnaFilaDelGlobal(
      async (id) => {
        await payload.db.drizzle.execute(sql`UPDATE "parametros" SET "cobros_textos_de_la_franja_debito_sin_autorizar" = 'Autorizá tu débito.' WHERE "id" = ${id}`);
      },
      async () => {
        const antes = await esquema();
        await expect(REGISTRO.down(argumentos)).rejects.toThrow(MENSAJE);
        expect(await esquema()).toEqual(antes);
      },
    );
  });
});
