import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaTransferenciaTengaResolucion } from "@/migrations/20261228_121500_resolucion_de_las_transferencias";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearCobro, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la resolución de las transferencias (tarea 16 del proyecto de suscripciones y cobros, D81): dos columnas de texto
 * opcionales en el grupo `transferencia` de `cobros`, el correo de quien la confirmó o la rechazó y el motivo de un rechazo. Baja
 * después de la de los intentos de cancelar y la de los avisos que no salieron: su `down()` corre las negativas de toda la tanda y después la
 * propia, y se niega, sin tocar nada, si algún cobro tiene alguno de los dos datos (D52). La negativa propia, sin la de la tanda, se
 * prueba en `migracion-resolucion-de-las-transferencias-sin-la-tanda.test.ts`.
 */

const RESOLUCION = migracionDelTramo(
  migracionesEntre("_resolucion_de_las_transferencias", "_resolucion_de_las_transferencias"),
  "_resolucion_de_las_transferencias",
);
const MENSAJE = "No se puede revertir la resolución de las transferencias: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.";
const COLUMNAS = ["transferencia_correo_de_quien_resolvio", "transferencia_motivo_del_rechazo"] as const;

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

async function laColumna(columna: string): Promise<{ udt_name: string; column_default: string | null; is_nullable: string } | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cobros' AND column_name = ${columna}`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Un cobro por transferencia de una mitad del diseño con lo que se pida de su resolución, escrito como sistema. Devuelve cómo quitarlo. */
async function conDatos(datos: { correoDeQuienResolvio?: string | null; motivoDelRechazo?: string | null }): Promise<() => Promise<void>> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearCobro(clienta, { concepto: "mitadDelDiseno", medio: "transferencia", monto: 150000, transferencia: datos });
  return async () => {
    await quitarCobrosYSuscripcionesDe(clienta);
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  };
}

describe("la migración de la resolución de las transferencias", () => {
  it("va después del link de los cobros y antes de los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado, que bajan antes", () => {
    expect(migrations.at(-22)?.name).toBe(RESOLUCION.name);
    expect(migrations.at(-23)?.name.endsWith("_link_de_los_cobros")).toBe(true);
    expect(migrations.at(-21)?.name.endsWith("_avisos_que_no_salieron")).toBe(true);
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

  it("las dos columnas son texto que admite nulo y no tienen valor por defecto: los cobros que ya estaban no cambian", async () => {
    for (const columna of COLUMNAS) expect(await laColumna(columna), columna).toEqual({ udt_name: "varchar", column_default: null, is_nullable: "YES" });
  });

  it("revertir sin datos suelta las dos columnas, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await RESOLUCION.down(argumentos);
    let sinColumnas: unknown[];
    try {
      sinColumnas = [await laColumna(COLUMNAS[0]), await laColumna(COLUMNAS[1])];
    } finally {
      await RESOLUCION.up(argumentos);
    }

    expect(sinColumnas).toEqual([undefined, undefined]);
    expect(await esquema()).toEqual(antes);
  });

  for (const [cual, datos] of [
    ["el correo de quien la resolvió", { correoDeQuienResolvio: "confirma@axs.invalid" }],
    ["el motivo de un rechazo", { motivoDelRechazo: "No encontramos la transferencia en la cuenta." }],
  ] as const) {
    it(`revertir con ${cual} de un cobro se niega sin cambiar nada (D52)`, async () => {
      const quitar = await conDatos(datos);
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      try {
        await expect(RESOLUCION.down(argumentos)).rejects.toThrow(MENSAJE);
        expect(await esquema()).toEqual(antes);
      } finally {
        await limpiarSinTaparElFallo(quitar);
      }
    });
  }

  it("la comprobación sola no cuenta un dato vacío o de espacios", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const vacio = await conDatos({ correoDeQuienResolvio: "", motivoDelRechazo: "   " });
    try {
      await expect(comprobarQueNingunaTransferenciaTengaResolucion(db)).resolves.toBeUndefined();
    } finally {
      await vacio();
    }
  });
});
