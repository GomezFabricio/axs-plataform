import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { seedSabrina } from "@/seed/sabrina";
import { crearClienta, crearSitio, obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La mudanza del contenido de Sabrina al modelo nuevo, paso 1: sumar la colección `sitios` a una base
 * que ya tiene contenido (D23 de `2026-11-test-cms-suite`). La suite arma su base corriendo todas las
 * migraciones; acá se carga el contenido de Sabrina, se revierte la migración que suma `sitios` y se
 * vuelve a aplicar sobre esa base con contenido. El endpoint y el global tienen que quedar como
 * estaban. Los pasos siguientes de la mudanza (copiar, comprobar, quitar) los suman las tareas 10, 11 y 19.
 */

const RUTA = "/api/sitios/sabrina";

/** La migración de este paso, por el final de su nombre. */
const MIGRACION = migracionDelTramo(migracionesEntre("_sitios", "_sitios"), "_sitios");

let payload: Payload;
let cuerpoAntes: unknown;
let globalAntes: unknown;
let tablasDeSitiosTrasRevertir: number;
let tablasDeSitiosTrasAplicar: number;

/** Cuántas tablas de la colección `sitios` y de sus versiones tiene la base. */
async function tablasDeSitios(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.tables
    WHERE table_schema = 'public' AND (table_name LIKE 'sitios%' OR table_name LIKE '\\_sitios%')`);
  return Number(rows[0]?.["total"]);
}

async function leerElEndpoint(ip: string): Promise<unknown> {
  const respuesta = await pedir("GET", RUTA, { cabeceras: { "x-forwarded-for": ip } });
  expect(respuesta.status).toBe(200);
  return respuesta.json();
}

async function leerElGlobal(): Promise<unknown> {
  return payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  cuerpoAntes = await leerElEndpoint("203.0.113.80");
  globalAntes = await leerElGlobal();

  const argumentos = await argumentosDeMigracion(payload);
  await MIGRACION.down(argumentos);
  tablasDeSitiosTrasRevertir = await tablasDeSitios();
  await MIGRACION.up(argumentos);
  tablasDeSitiosTrasAplicar = await tablasDeSitios();
});

describe("sumar la colección de sitios a una base con contenido", () => {
  it("no cambia lo que responde el endpoint del sitio", async () => {
    expect(await leerElEndpoint("203.0.113.81")).toEqual(cuerpoAntes);
  });

  it("no toca el global del contenido", async () => {
    expect(await leerElGlobal()).toEqual(globalAntes);
  });

  it("revertir la migración quita las tablas de sitios y aplicarla las vuelve a crear", () => {
    expect(tablasDeSitiosTrasRevertir).toBe(0);
    expect(tablasDeSitiosTrasAplicar).toBeGreaterThan(0);
  });

  it("revertir y volver a aplicar deja la base lista para guardar un sitio", async () => {
    const sitio = await crearSitio(await crearClienta());

    expect((await publicadoDe(sitio))?.id).toBe(sitio.id);
  });
});
