import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { comprobarQueNingunaCortesiaTengaCobros } from "@/migrations/20261228_061500_cortesia_de_las_clientas";
import { MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION } from "@/migrations/20261228_041500_suscripciones_y_cobros";
import { migrations } from "@/migrations";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearCobro,
  crearCortesia,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  quitarCobrosYSuscripcionesDe,
} from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de la cortesía de las clientas (tarea 7 del proyecto de suscripciones y cobros, D18 y D33): una suscripción
 * `cortesia`, `activa` y con el motivo «Clienta anterior a los cobros» para cada clienta sin suscripción viva. Es la última
 * registrada, la primera que baja, y entra en la tanda de D91 del molde de marca personal: su `down()` empieza por las negativas de
 * toda la tanda y después por la suya, y se niega, antes de tocar nada, si alguna de sus cortesías tiene un cobro (D52). La negativa
 * propia, sin la de la tanda, se prueba aparte en `migracion-cortesia-de-las-clientas-sin-la-tanda.test.ts`.
 *
 * Las clientas de estos tests nacen con `sinSuscripcion: true` salvo que el caso pida otra cosa: la migración mira a todas las del
 * archivo, así que cada test limpia las suyas y los casos no se pisan.
 */

const CORTESIA = migracionDelTramo(migracionesEntre("_cortesia_de_las_clientas", "_cortesia_de_las_clientas"), "_cortesia_de_las_clientas");
const MENSAJE_DE_LA_TANDA_POR_SUSCRIPCIONES =
  "No se puede revertir las suscripciones y los cobros: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.";

let payload: Payload;
let creadas: Clienta[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(async () => {
  for (const clienta of creadas.splice(0)) {
    await quitarCobrosYSuscripcionesDe(clienta);
    // El sitio primero (con su molde, que la tanda mira al bajar), después sus fotos, y al final la clienta.
    const suyo = { clienta: { equals: clienta.id } };
    await payload.delete({ collection: "sitios", where: suyo, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.delete({ collection: "medios", where: suyo, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  }
});

async function clienta(datos?: Parameters<typeof crearClienta>[0]): Promise<Clienta> {
  const creada = await crearClienta({ sinSuscripcion: true, ...datos });
  creadas.push(creada);
  return creada;
}

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado, en su orden, y los índices. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: valores } = await db.execute(sql`
    SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    ORDER BY t.typname, e.enumsortorder`);
  const { rows: indices } = await db.execute(sql`
    SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname`);
  return JSON.stringify({ columnas, valores, indices });
}

/** Lo que dice cada suscripción, sin lo que cambia en cada corrida (ids, referencias, fechas), con su historial. */
async function suscripcionesGuardadas(): Promise<unknown[]> {
  const { docs } = await payload.find({ collection: "suscripciones", limit: 1000, depth: 0, sort: "clienta", overrideAccess: true });
  return docs.map((s) => ({
    clienta: s.clienta,
    plan: s.plan,
    periodicidad: s.periodicidad,
    medio: s.medio,
    estado: s.estado,
    monto: s.monto,
    montoSinCupon: s.montoSinCupon,
    motivoDeCortesia: s.motivoDeCortesia ?? null,
    historial: (s.historial ?? []).map(({ de, a, porque, quien }) => ({ de: de ?? null, a, porque, quien })),
  }));
}

async function suscripcionesDe(clientaId: number) {
  return (await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, limit: 10, depth: 0, overrideAccess: true })).docs;
}

async function clientasSinSuscripcionViva(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM "clientas" AS "c"
    WHERE NOT EXISTS (SELECT 1 FROM "suscripciones" AS "x" WHERE "x"."clienta_id" = "c"."id" AND "x"."estado" NOT IN ('dadaDeBaja', 'borrada'))`);
  return Number(rows[0]?.["total"]);
}

describe("la migración de la cortesía de las clientas", () => {
  it("va antes de las de los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado, que bajan antes", () => {
    expect(migrations.at(-25)?.name).toBe(CORTESIA.name);
    expect(migrations.at(-26)?.name.endsWith("_suscripciones_y_cobros")).toBe(true);
    expect(migrations.at(-24)?.name.endsWith("_datos_del_pagador")).toBe(true);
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

  it("le da cortesía a cada clienta sin suscripción viva y a ninguna dos veces", async () => {
    const sinSitio = await clienta();
    const generica = await clienta();
    await crearSitio(generica, { datos: await contenidoMinimoDeMarcaPersonal(generica) });
    const aMedida = await clienta();
    await crearSitio(aMedida);
    const queYaPaga = await clienta();
    const paga = await crearSuscripcion(queYaPaga);
    const dadaDeBaja = await clienta();
    await crearSuscripcion(dadaDeBaja, { estado: "dadaDeBaja", terminadaEn: new Date(Date.now() - 86_400_000).toISOString() });
    const argumentos = await argumentosDeMigracion(payload);

    await CORTESIA.up(argumentos);

    for (const [cual, esperado] of [
      [sinSitio, "generico"],
      [generica, "generico"],
      [aMedida, "aMedida"],
    ] as const) {
      const [cortesia, ...resto] = await suscripcionesDe(cual.id);
      expect(resto, cual.slug).toEqual([]);
      expect(cortesia, cual.slug).toMatchObject({ medio: "cortesia", estado: "activa", periodicidad: "mensual", plan: esperado, monto: 0, montoSinCupon: 0 });
      expect(cortesia?.motivoDeCortesia).toBe(MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION);
      expect(cortesia?.referencia).toMatch(/^[a-z2-7]{24}$/);
      expect(cortesia?.historial).toHaveLength(1);
      expect(cortesia?.historial?.[0]).toMatchObject({ a: "activa", porque: MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION, quien: "sistema" });
    }
    // La que ya pagaba no cambia, y la que solo tenía una terminada recibe una cortesía aparte de la terminada.
    expect(await suscripcionesDe(queYaPaga.id)).toMatchObject([{ id: paga.id, medio: "automatico" }]);
    expect((await suscripcionesDe(dadaDeBaja.id)).map(({ medio, estado }) => `${medio}/${estado}`).sort()).toEqual(["automatico/dadaDeBaja", "cortesia/activa"]);
    expect(await clientasSinSuscripcionViva()).toBe(0);

    const antes = await suscripcionesGuardadas();
    await CORTESIA.up(argumentos);
    expect(await suscripcionesGuardadas()).toEqual(antes);
  });

  it("subir, bajar y volver a subir deja lo mismo", async () => {
    // Tres clientas y ninguna otra suscripción: con una real, el `down()` se niega (G2 del preflight).
    // Sin un sitio de un molde genérico: la tanda se niega a bajar con uno (`valoresDeMarcaPersonal`), como con las secciones de Sabrina.
    await clienta();
    const conSitio = await clienta();
    await crearSitio(conSitio);
    await clienta();
    const argumentos = await argumentosDeMigracion(payload);

    await CORTESIA.up(argumentos);
    const subida = await suscripcionesGuardadas();
    const esquemaSubido = await esquema();
    expect(subida).toHaveLength(3);

    await CORTESIA.down(argumentos);
    expect(await suscripcionesGuardadas()).toEqual([]);
    expect(await clientasSinSuscripcionViva()).toBe(3);

    await CORTESIA.up(argumentos);
    expect(await suscripcionesGuardadas()).toEqual(subida);
    expect(await esquema()).toEqual(esquemaSubido);
  });

  it("bajarla quita solo las cortesías de la migración: las tres de las clientas, no las clientas ni sus sitios", async () => {
    const conSitio = await clienta();
    const sitio = await crearSitio(conSitio);
    const argumentos = await argumentosDeMigracion(payload);
    await CORTESIA.up(argumentos);

    await CORTESIA.down(argumentos);

    expect(await suscripcionesDe(conSitio.id)).toEqual([]);
    expect((await payload.findByID({ collection: "clientas", id: conSitio.id, overrideAccess: true, depth: 0 })).id).toBe(conSitio.id);
    expect((await payload.findByID({ collection: "sitios", id: sitio.id, overrideAccess: true, depth: 0 })).id).toBe(sitio.id);
    expect((await payload.count({ collection: "suscripciones", where: { id: { exists: true } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("con una suscripción real se niega sin cambiar nada, y deja sus cortesías", async () => {
    const conCortesia = await clienta();
    await crearCortesia(conCortesia);
    const real = await clienta();
    await crearSuscripcion(real);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { suscripciones: await suscripcionesGuardadas(), esquema: await esquema() };

    await expect(CORTESIA.down(argumentos)).rejects.toThrow(MENSAJE_DE_LA_TANDA_POR_SUSCRIPCIONES);

    expect({ suscripciones: await suscripcionesGuardadas(), esquema: await esquema() }).toEqual(antes);
  });

  it("una cortesía con otro motivo no es la de la migración: no la quita, y la tanda la cuenta como real", async () => {
    const otra = await clienta();
    await crearCortesia(otra, { motivoDeCortesia: "Una demostración" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await suscripcionesGuardadas();

    await expect(CORTESIA.down(argumentos)).rejects.toThrow(MENSAJE_DE_LA_TANDA_POR_SUSCRIPCIONES);

    expect(await suscripcionesGuardadas()).toEqual(antes);
  });

  it("revertir con una cortesía que ya tiene un cobro se niega sin cambiar nada (D52)", async () => {
    const conCobro = await clienta();
    const cortesia = await crearCortesia(conCobro);
    await crearCobro(conCobro, { suscripcion: cortesia.id });
    const sinCobro = await clienta();
    await crearCortesia(sinCobro);
    const argumentos = await argumentosDeMigracion(payload);
    const antes = { suscripciones: await suscripcionesGuardadas(), esquema: await esquema() };

    await expect(CORTESIA.down(argumentos)).rejects.toThrow(
      "No se puede revertir la cortesía de las clientas: 1 cortesía tiene cobros. Revertir dejaría cobros sin su suscripción.",
    );

    expect({ suscripciones: await suscripcionesGuardadas(), esquema: await esquema() }).toEqual(antes);
    expect((await payload.count({ collection: "cobros", where: { suscripcion: { equals: cortesia.id } }, overrideAccess: true })).totalDocs).toBe(1);
  });

  it("la comprobación sola cuenta las cortesías de la migración con un cobro y nada más", async () => {
    const { db } = await argumentosDeMigracion(payload);
    const sola = await clienta();
    await crearCortesia(sola);
    await expect(comprobarQueNingunaCortesiaTengaCobros(db)).resolves.toBeUndefined();

    // El cobro de una suscripción de pago, o de una cortesía con otro motivo, no es de la migración: no lo mira.
    const deUnaPaga = await clienta();
    const paga = await crearSuscripcion(deUnaPaga);
    await crearCobro(deUnaPaga, { suscripcion: paga.id });
    const deOtroMotivo = await clienta();
    const otra = await crearCortesia(deOtroMotivo, { motivoDeCortesia: "Una demostración" });
    await crearCobro(deOtroMotivo, { suscripcion: otra.id });
    // Un cobro suelto de la clienta con cortesía, sin suscripción, tampoco: quitar la cortesía no lo deja sin nada.
    await crearCobro(sola);
    await expect(comprobarQueNingunaCortesiaTengaCobros(db)).resolves.toBeUndefined();

    const dos = await clienta();
    const cortesia = await crearCortesia(dos);
    await crearCobro(dos, { suscripcion: cortesia.id });
    const tres = await clienta();
    await crearCobro(tres, { suscripcion: (await crearCortesia(tres)).id });
    await expect(comprobarQueNingunaCortesiaTengaCobros(db)).rejects.toThrow("2 cortesías tienen cobros");
  });

  it("se detiene si una clienta se queda sin su cortesía: cuenta las que quedan y lanza", async () => {
    const salteada = await clienta();
    const argumentos = await argumentosDeMigracion(payload);
    // Un disparador que descarta, sin avisar, la fila de esa clienta: la migración tiene que notarlo al contar.
    await payload.db.drizzle.execute(sql.raw(`
      CREATE FUNCTION "salta_una_clienta"() RETURNS trigger AS $$ BEGIN IF NEW."clienta_id" = ${salteada.id} THEN RETURN NULL; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;
      CREATE TRIGGER "salta_una_clienta" BEFORE INSERT ON "suscripciones" FOR EACH ROW EXECUTE FUNCTION "salta_una_clienta"();`));

    try {
      await expect(CORTESIA.up(argumentos)).rejects.toThrow(`1 siguen sin suscripción y sus sitios quedarían fuera del aire (ids: ${salteada.id})`);
    } finally {
      await limpiarSinTaparElFallo(() =>
        payload.db.drizzle.execute(sql.raw(`DROP TRIGGER "salta_una_clienta" ON "suscripciones"; DROP FUNCTION "salta_una_clienta"();`)),
      );
    }
    expect(await suscripcionesDe(salteada.id)).toEqual([]);
  });

  it("la cortesía de la migración y la de las fábricas llevan el mismo motivo", async () => {
    const deLaFabrica = await crearClienta();
    creadas.push(deLaFabrica);

    expect((await suscripcionesDe(deLaFabrica.id))[0]?.motivoDeCortesia).toBe("Clienta anterior a los cobros");
  });
});
