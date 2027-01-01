import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaSuscripcionTengaElDisenoEmpezado } from "@/migrations/20261228_181500_diseno_empezado";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración del diseño empezado (ronda 1 de la tarea 21 del proyecto de suscripciones y cobros, D14, D87): una columna
 * `diseno_empezado_en` en `suscripciones`, vacía por defecto, que dice desde cuándo Axs trabaja en el diseño a medida (desde entonces el
 * arrepentimiento ya no lo devuelve). Fue la última registrada hasta la de los pedidos de arrepentimiento: su `down()` corre las negativas de toda la tanda (que
 * trae la suya primera) y después la propia, y se niega, sin tocar nada, si alguna suscripción tiene la fecha (D52). La negativa propia, sin
 * la de la tanda, se prueba en `migracion-diseno-empezado-sin-la-tanda.test.ts`.
 */

const DISENO = migracionDelTramo(migracionesEntre("_diseno_empezado", "_diseno_empezado"), "_diseno_empezado");
const MENSAJE = "No se puede revertir el diseño empezado: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.";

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
    WHERE table_schema = 'public' AND table_name = 'suscripciones' AND column_name = 'diseno_empezado_en'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Una suscripción a medida con esa fecha, escrita como sistema. Devuelve cómo quitarla. */
async function conElDiseno(disenoEmpezadoEn: string | null): Promise<() => Promise<void>> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearSuscripcion(clienta, { plan: "aMedida", disenoEmpezadoEn });
  return async () => {
    await quitarCobrosYSuscripcionesDe(clienta);
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  };
}

describe("la migración del diseño empezado", () => {
  it("va después de los intentos de cancelar y antes de los pedidos de arrepentimiento y el registro del contenido borrado", () => {
    expect(migrations.at(-19)?.name).toBe(DISENO.name);
    expect(migrations.at(-20)?.name.endsWith("_intentos_de_cancelar")).toBe(true);
    expect(migrations.at(-18)?.name.endsWith("_pedidos_de_arrepentimiento")).toBe(true);
    expect(migrations.at(-17)?.name.endsWith("_registro_contenido_borrado")).toBe(true);
    expect(migrations.at(-16)?.name.endsWith("_franja_del_debito_sin_autorizar")).toBe(true);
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

  it("la columna es un instante que queda vacío: las suscripciones que ya estaban no tienen el diseño empezado", async () => {
    expect(await laColumna()).toEqual({ udt_name: "timestamptz", column_default: null, is_nullable: "YES" });
  });

  it("revertir sin datos suelta la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await DISENO.down(argumentos);
    let sinColumna: unknown;
    try {
      sinColumna = await laColumna();
    } finally {
      await DISENO.up(argumentos);
    }

    expect(sinColumna).toBeUndefined();
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con una suscripción que tiene el diseño empezado se niega sin cambiar nada (D52)", async () => {
    const quitar = await conElDiseno(new Date("2027-03-08T09:00:00-03:00").toISOString());
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(DISENO.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(quitar);
    }
  });

  it("la comprobación sola no cuenta una suscripción sin la fecha", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const sinFecha = await conElDiseno(null);
    try {
      await expect(comprobarQueNingunaSuscripcionTengaElDisenoEmpezado(db)).resolves.toBeUndefined();
    } finally {
      await sinFecha();
    }
  });
});
