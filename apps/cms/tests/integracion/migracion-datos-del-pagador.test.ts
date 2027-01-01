import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { migrations } from "@/migrations";
import { comprobarQueNingunaSuscripcionTengaDatosDelPagador } from "@/migrations/20261228_081500_datos_del_pagador";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearClienta, crearSuscripcion, obtenerPayloadDeTest, quitarCobrosYSuscripcionesDe } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de los datos del pagador (tarea 14 del proyecto de suscripciones y cobros, D79): dos columnas de texto opcionales en
 * `suscripciones`, `correo_del_pagador` y `url_de_retorno`. Su `down()` corre las negativas
 * de toda la tanda (que trae la suya primera) y después la propia, y se niega, sin tocar nada, si alguna suscripción tiene alguno de los
 * dos datos (D52). La negativa propia, sin la de la tanda, se prueba en `migracion-datos-del-pagador-sin-la-tanda.test.ts`.
 */

const DATOS = migracionDelTramo(migracionesEntre("_datos_del_pagador", "_datos_del_pagador"), "_datos_del_pagador");
const MENSAJE = "No se puede revertir los datos del pagador: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.";
const COLUMNAS = ["correo_del_pagador", "url_de_retorno"] as const;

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
    WHERE table_schema = 'public' AND table_name = 'suscripciones' AND column_name = ${columna}`);
  return rows[0] as { udt_name: string; column_default: string | null; is_nullable: string } | undefined;
}

/** Una suscripción de pago con los datos del pagador que se pidan, escrita como sistema. Devuelve cómo quitarla. */
async function conDatos(datos: { correoDelPagador?: string | null; urlDeRetorno?: string | null }): Promise<() => Promise<void>> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  await crearSuscripcion(clienta, { estado: "pendiente", pagadoHasta: null, inicioDelServicio: null, ...datos });
  return async () => {
    await quitarCobrosYSuscripcionesDe(clienta);
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  };
}

describe("la migración de los datos del pagador", () => {
  it("va después de la cortesía de las clientas y antes del link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado, que bajan antes", () => {
    expect(migrations.at(-24)?.name).toBe(DATOS.name);
    expect(migrations.at(-25)?.name.endsWith("_cortesia_de_las_clientas")).toBe(true);
    expect(migrations.at(-23)?.name.endsWith("_link_de_los_cobros")).toBe(true);
    expect(migrations.at(-22)?.name.endsWith("_resolucion_de_las_transferencias")).toBe(true);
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

  it("las dos columnas son texto que admite nulo y no tienen valor por defecto: las suscripciones que ya estaban no cambian", async () => {
    for (const columna of COLUMNAS) expect(await laColumna(columna), columna).toEqual({ udt_name: "varchar", column_default: null, is_nullable: "YES" });
  });

  it("revertir sin datos suelta las dos columnas, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await DATOS.down(argumentos);
    let sinColumnas: unknown[];
    try {
      sinColumnas = [await laColumna("correo_del_pagador"), await laColumna("url_de_retorno")];
    } finally {
      await DATOS.up(argumentos);
    }

    expect(sinColumnas).toEqual([undefined, undefined]);
    expect(await esquema()).toEqual(antes);
  });

  for (const [cual, datos] of [
    ["el correo", { correoDelPagador: "pagadora@ejemplo.invalid" }],
    ["la dirección de vuelta", { urlDeRetorno: "https://axs.ejemplo.invalid/alta/listo" }],
  ] as const) {
    it(`revertir con ${cual} de una suscripción se niega sin cambiar nada (D52)`, async () => {
      const quitar = await conDatos(datos);
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      try {
        await expect(DATOS.down(argumentos)).rejects.toThrow(MENSAJE);
        expect(await esquema()).toEqual(antes);
      } finally {
        await limpiarSinTaparElFallo(quitar);
      }
    });
  }

  it("la comprobación sola no cuenta un dato vacío o de espacios, y el mensaje no dice el correo", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const vacia = await conDatos({ correoDelPagador: "", urlDeRetorno: "   " });
    try {
      await expect(comprobarQueNingunaSuscripcionTengaDatosDelPagador(db)).resolves.toBeUndefined();

      const conCorreo = await conDatos({ correoDelPagador: "pagadora@ejemplo.invalid" });
      try {
        const error = await comprobarQueNingunaSuscripcionTengaDatosDelPagador(db).catch((motivo: unknown) => motivo);
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe(MENSAJE);
        expect((error as Error).message).not.toContain("pagadora");
      } finally {
        await conCorreo();
      }
    } finally {
      await vacia();
    }
  });
});
