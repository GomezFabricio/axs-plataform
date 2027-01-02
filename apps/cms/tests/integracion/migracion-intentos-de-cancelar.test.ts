import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron } from "@/migrations/20261228_161500_intentos_de_cancelar";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los intentos de cancelar (tarea 19 del proyecto de suscripciones y cobros, D47): una columna `intentos_de_cancelar` en
 * `suscripciones_debitos`, vacía por defecto, que cuenta cuántas veces la conciliación le pidió a Mercado Pago cancelar un débito sin que
 * entrara. Baja después de la del diseño empezado: su `down()` corre las negativas de toda la tanda y
 * después la propia, y se niega, sin tocar nada, si algún débito tiene alguna cancelación que no entró (D52). La negativa propia, sin la
 * de la tanda, se prueba en `migracion-intentos-de-cancelar-sin-la-tanda.test.ts`.
 */

const INTENTOS = migracionDelTramo(migracionesEntre("_intentos_de_cancelar", "_intentos_de_cancelar"), "_intentos_de_cancelar");
const MENSAJE = "No se puede revertir los intentos de cancelar: la tabla «suscripciones_debitos» tiene datos. Revertir borraría cobros o registros.";

let payload: Payload;
let contador = 0;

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
    WHERE table_schema = 'public' AND table_name = 'suscripciones_debitos' AND column_name = 'intentos_de_cancelar'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Una suscripción con un débito `cancelando` que lleva esos intentos, escrita como sistema. Devuelve cómo quitarla. */
async function conIntentos(intentosDeCancelar: number | null): Promise<() => Promise<void>> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearSuscripcion(clienta, {
    debitos: [{ idDelDebito: `debito-de-la-migracion-${contador}`, intento: 1, estado: "cancelando", vigente: false, intentosDeCancelar }],
  });
  return async () => {
    await quitarCobrosYSuscripcionesDe(clienta);
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  };
}

describe("la migración de los intentos de cancelar", () => {
  it("va después de los avisos que no salieron y antes del diseño empezado, de los pedidos de arrepentimiento y del registro del contenido borrado, que bajan antes", () => {
    expect(migrations.at(-20)?.name).toBe(INTENTOS.name);
    expect(migrations.at(-21)?.name.endsWith("_avisos_que_no_salieron")).toBe(true);
    expect(migrations.at(-19)?.name.endsWith("_diseno_empezado")).toBe(true);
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

  it("la columna es un número que queda vacío: los débitos que ya estaban no llevan ningún intento", async () => {
    expect(await laColumna()).toEqual({ udt_name: "numeric", column_default: null, is_nullable: "YES" });
  });

  it("revertir sin datos suelta la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await INTENTOS.down(argumentos);
    let sinColumna: unknown;
    try {
      sinColumna = await laColumna();
    } finally {
      await INTENTOS.up(argumentos);
    }

    expect(sinColumna).toBeUndefined();
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un débito que lleva cancelaciones que no entraron se niega sin cambiar nada (D52)", async () => {
    const quitar = await conIntentos(2);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(INTENTOS.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(quitar);
    }
  });

  it("la comprobación sola no cuenta un débito sin intentos o con cero", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const sinIntentos = await conIntentos(null);
    const conCero = await conIntentos(0);
    try {
      await expect(comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron(db)).resolves.toBeUndefined();
    } finally {
      await sinIntentos();
      await conCero();
    }
  });
});
