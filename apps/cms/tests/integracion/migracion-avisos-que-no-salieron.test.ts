import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunAvisoQuedeSinSalir } from "@/migrations/20261228_141500_avisos_que_no_salieron";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los avisos que no salieron (tarea 18 del proyecto de suscripciones y cobros, ruling de la revisión de la tarea 17): una
 * columna `no_salio` en `avisos_enviados`, falsa por defecto, que marca un correo que no salió porque el CMS no tenía un adaptador de
 * correo. Baja después de la de los intentos de cancelar: su `down()` corre las negativas de toda la tanda y
 * después la propia, y se niega, sin tocar nada, si algún aviso quedó sin salir (D52). La negativa propia, sin la de la tanda, se prueba en
 * `migracion-avisos-que-no-salieron-sin-la-tanda.test.ts`.
 */

const AVISOS = migracionDelTramo(migracionesEntre("_avisos_que_no_salieron", "_avisos_que_no_salieron"), "_avisos_que_no_salieron");
const MENSAJE = "No se puede revertir los avisos que no salieron: la tabla «avisos_enviados» tiene datos. Revertir borraría cobros o registros.";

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
    WHERE table_schema = 'public' AND table_name = 'avisos_enviados' AND column_name = 'no_salio'`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Un aviso enviado de prueba, escrito como sistema. Devuelve cómo quitarlo (directo de la base: el libro no se borra por la API). */
async function unAviso(noSalio: boolean): Promise<() => Promise<void>> {
  contador += 1;
  const fila = await payload.create({
    collection: "avisos-enviados",
    data: { tipo: "aumento", objeto: `suscripcion:${contador}`, momento: `lista:${contador}`, noSalio },
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return async () => {
    await payload.db.deleteOne({ collection: "avisos-enviados", where: { id: { equals: fila.id } } });
  };
}

describe("la migración de los avisos que no salieron", () => {
  it("va después de la resolución de las transferencias y antes de los intentos de cancelar, que baja antes", () => {
    expect(migrations.at(-21)?.name).toBe(AVISOS.name);
    expect(migrations.at(-22)?.name.endsWith("_resolucion_de_las_transferencias")).toBe(true);
    expect(migrations.at(-20)?.name.endsWith("_intentos_de_cancelar")).toBe(true);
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

  it("la columna es un booleano falso por defecto: los avisos que ya estaban quedan como envíos intentados", async () => {
    expect(await laColumna()).toEqual({ udt_name: "bool", column_default: "false", is_nullable: "YES" });
  });

  it("revertir sin datos suelta la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await AVISOS.down(argumentos);
    let sinColumna: unknown;
    try {
      sinColumna = await laColumna();
    } finally {
      await AVISOS.up(argumentos);
    }

    expect(sinColumna).toBeUndefined();
    expect(await esquema()).toEqual(antes);
  });

  it("revertir con un aviso que no salió se niega sin cambiar nada (D52)", async () => {
    const quitar = await unAviso(true);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(AVISOS.down(argumentos)).rejects.toThrow(MENSAJE);
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(quitar);
    }
  });

  it("la comprobación sola no cuenta un aviso que salió o que el adaptador rechazó", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const quitar = await unAviso(false);
    try {
      await expect(comprobarQueNingunAvisoQuedeSinSalir(db)).resolves.toBeUndefined();
    } finally {
      await quitar();
    }
  });
});
