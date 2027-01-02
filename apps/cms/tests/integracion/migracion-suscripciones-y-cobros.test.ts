import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { comprobarQueNoHayDatosDeCobros } from "@/migrations/20261228_041500_suscripciones_y_cobros";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { crearAvisoDePago, crearClienta, crearCobro, crearProducto, crearSuscripcion, obtenerPayloadDeTest } from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración de las suscripciones y los cobros (tarea 6 del proyecto de suscripciones y cobros): las tablas de las seis
 * colecciones, sus tipos enumerados, la columna `clientas.anonimizada_en` y los dos índices únicos parciales. Es la última
 * registrada, la primera que baja: entra en la tanda de D91 del molde de marca personal, así que su `down()` empieza por las
 * negativas de toda la tanda y después por la suya, y se niega, antes de tocar nada, si alguna de sus tablas tiene una fila real
 * (D52). No cuenta la cortesía que da la migración de la tarea 7 (G2): `medio = cortesia` con el motivo «Clienta anterior a los
 * cobros». La negativa propia, sin la de la tanda, se prueba aparte en `migracion-suscripciones-y-cobros-sin-la-tanda.test.ts`.
 */

const COBROS = migracionDelTramo(migracionesEntre("_suscripciones_y_cobros", "_suscripciones_y_cobros"), "_suscripciones_y_cobros");
const DATOS_DEL_PAGADOR = migracionDelTramo(migracionesEntre("_datos_del_pagador", "_datos_del_pagador"), "_datos_del_pagador");
const LINK_DE_LOS_COBROS = migracionDelTramo(migracionesEntre("_link_de_los_cobros", "_link_de_los_cobros"), "_link_de_los_cobros");
const AVISOS_QUE_NO_SALIERON = migracionDelTramo(migracionesEntre("_avisos_que_no_salieron", "_avisos_que_no_salieron"), "_avisos_que_no_salieron");
const INTENTOS_DE_CANCELAR = migracionDelTramo(migracionesEntre("_intentos_de_cancelar", "_intentos_de_cancelar"), "_intentos_de_cancelar");
const DISENO_EMPEZADO = migracionDelTramo(migracionesEntre("_diseno_empezado", "_diseno_empezado"), "_diseno_empezado");
const PEDIDOS_DE_ARREPENTIMIENTO = migracionDelTramo(
  migracionesEntre("_pedidos_de_arrepentimiento", "_pedidos_de_arrepentimiento"),
  "_pedidos_de_arrepentimiento",
);
const RESOLUCION = migracionDelTramo(
  migracionesEntre("_resolucion_de_las_transferencias", "_resolucion_de_las_transferencias"),
  "_resolucion_de_las_transferencias",
);
const TABLAS = [
  "suscripciones",
  "suscripciones_debitos",
  "suscripciones_historial",
  "cobros",
  "cobros_historial",
  "avisos_de_pago",
  "revisiones_de_cobros",
  "avisos_enviados",
  "sucesos_pendientes",
];
const MOTIVO_DE_LA_MIGRACION = "Clienta anterior a los cobros";

function mensaje(tabla: string): string {
  return `No se puede revertir las suscripciones y los cobros: la tabla «${tabla}» tiene datos. Revertir borraría cobros o registros.`;
}

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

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

async function tablasQueExisten(): Promise<string[]> {
  const existentes: string[] = [];
  for (const tabla of [...TABLAS].sort()) {
    const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`);
    if (rows[0]?.["existe"] === true) existentes.push(tabla);
  }
  return existentes;
}

async function existeLaColumnaDeLaAnonimizacion(): Promise<boolean> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clientas' AND column_name = 'anonimizada_en'`);
  return Number(rows[0]?.["total"]) === 1;
}

async function indice(nombre: string): Promise<string | undefined> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = ${nombre}`);
  return rows[0] ? String(rows[0]["indexdef"]) : undefined;
}

/** Cuántas filas hay en una tabla de las del libro. */
async function filas(tabla: string): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`);
  return Number(rows[0]?.["total"]);
}

/** Una fila real de cada tabla de la negativa: crea la fila y devuelve cómo quitarla directo de la base. */
const FILA_REAL: Array<[string, () => Promise<() => Promise<unknown>>]> = [
  [
    "cobros",
    async () => {
      const cobro = await crearCobro(await crearClienta());
      return () => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } });
    },
  ],
  [
    "avisos_de_pago",
    async () => {
      const aviso = await crearAvisoDePago();
      return () => payload.db.deleteOne({ collection: "avisos-de-pago", where: { id: { equals: aviso.id } } });
    },
  ],
  [
    "suscripciones",
    async () => {
      const suscripcion = await crearSuscripcion(await crearClienta({ sinSuscripcion: true }));
      return () => payload.db.deleteOne({ collection: "suscripciones", where: { id: { equals: suscripcion.id } } });
    },
  ],
  [
    "revisiones_de_cobros",
    async () => {
      const revision = await payload.create({
        collection: "revisiones-de-cobros",
        data: { tipo: "pagoSinCobro" },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
      return () => payload.db.deleteOne({ collection: "revisiones-de-cobros", where: { id: { equals: revision.id } } });
    },
  ],
  [
    "avisos_enviados",
    async () => {
      const enviado = await payload.create({
        collection: "avisos-enviados",
        data: { tipo: "cobroFallido", objeto: `migracion-${Date.now()}`, momento: "2027-03-01" },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
      return () => payload.db.deleteOne({ collection: "avisos-enviados", where: { id: { equals: enviado.id } } });
    },
  ],
  [
    "sucesos_pendientes",
    async () => {
      const suceso = await payload.create({
        collection: "sucesos-pendientes",
        data: { tipo: "suscripcionActivada", creadoEn: new Date().toISOString() },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
      return () => payload.db.deleteOne({ collection: "sucesos-pendientes", where: { id: { equals: suceso.id } } });
    },
  ],
  [
    "clientas",
    async () => {
      const clienta = await crearClienta();
      await payload.update({ collection: "clientas", id: clienta.id, data: { anonimizadaEn: new Date().toISOString() }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      return () => payload.db.updateOne({ collection: "clientas", where: { id: { equals: clienta.id } }, data: { anonimizadaEn: null } });
    },
  ],
];

describe("la migración de las suscripciones y los cobros", () => {
  it("es la décima desde el final: la del registro del contenido borrado, la de los pedidos de arrepentimiento, la del diseño empezado, la de los intentos de cancelar, la de los avisos que no salieron, la de la resolución de las transferencias, la del link de los cobros, la de los datos del pagador y la de la cortesía de las clientas bajan antes", () => {
    expect(migrations.at(-26)?.name).toBe(COBROS.name);
    expect(migrations.at(-27)?.name.endsWith("_parametros_de_cobros")).toBe(true);
    expect(migrations.at(-25)?.name.endsWith("_cortesia_de_las_clientas")).toBe(true);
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

  it("crea las nueve tablas y la columna de la anonimización, todas vacías", async () => {
    expect(await tablasQueExisten()).toEqual([...TABLAS].sort());
    expect(await existeLaColumnaDeLaAnonimizacion()).toBe(true);
    for (const tabla of TABLAS) expect(await filas(tabla), tabla).toBe(0);
  });

  it("deja una sola suscripción viva por cliente y un solo débito vigente por suscripción como índices únicos parciales", async () => {
    expect(await indice("suscripciones_una_viva_por_clienta_idx")).toMatch(/CREATE UNIQUE INDEX .* \(clienta_id\) WHERE .*estado.*dadaDeBaja.*borrada/);
    expect(await indice("suscripciones_debitos_un_vigente_idx")).toMatch(/CREATE UNIQUE INDEX .* \(_parent_id\) WHERE .*vigente/);
  });

  it("revertir sin filas suelta las tablas y la columna, y volver a aplicar deja el esquema como estaba", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    // La de los datos del pagador suma columnas a `suscripciones`, la del link y la de la resolución de las transferencias, a `cobros`, la
    // de los avisos que no salieron, a `avisos_enviados`, la de los intentos de cancelar, a `suscripciones_debitos`, la del diseño empezado, a `suscripciones`, y la de los pedidos de arrepentimiento apunta a `suscripciones`: bajan antes y suben
    // después (su `up()` las vuelve a crear).
    await PEDIDOS_DE_ARREPENTIMIENTO.down(argumentos);
    await DISENO_EMPEZADO.down(argumentos);
    await INTENTOS_DE_CANCELAR.down(argumentos);
    await AVISOS_QUE_NO_SALIERON.down(argumentos);
    await RESOLUCION.down(argumentos);
    await LINK_DE_LOS_COBROS.down(argumentos);
    await DATOS_DEL_PAGADOR.down(argumentos);
    await COBROS.down(argumentos);
    let sinNada: [string[], boolean];
    try {
      sinNada = [await tablasQueExisten(), await existeLaColumnaDeLaAnonimizacion()];
    } finally {
      await COBROS.up(argumentos);
      await DATOS_DEL_PAGADOR.up(argumentos);
      await LINK_DE_LOS_COBROS.up(argumentos);
      await RESOLUCION.up(argumentos);
      await AVISOS_QUE_NO_SALIERON.up(argumentos);
      await INTENTOS_DE_CANCELAR.up(argumentos);
      await DISENO_EMPEZADO.up(argumentos);
      await PEDIDOS_DE_ARREPENTIMIENTO.up(argumentos);
    }

    expect(sinNada).toEqual([[], false]);
    expect(await esquema()).toEqual(antes);
  });

  for (const [tabla, crearFila] of FILA_REAL) {
    it(`revertir con una fila real en «${tabla}» se niega sin cambiar nada`, async () => {
      const quitar = await crearFila();
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      try {
        await expect(COBROS.down(argumentos)).rejects.toThrow(mensaje(tabla));

        expect(await esquema()).toEqual(antes);
        expect(await tablasQueExisten()).toEqual([...TABLAS].sort());
      } finally {
        await limpiarSinTaparElFallo(quitar);
      }
    });
  }

  it("una cortesía de la migración de cortesía no frena: se baja y al volver a subir las tablas quedan vacías", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: MOTIVO_DE_LA_MIGRACION });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await expect(comprobarQueNoHayDatosDeCobros(argumentos.db)).resolves.toBeUndefined();
    await PEDIDOS_DE_ARREPENTIMIENTO.down(argumentos);
    await DISENO_EMPEZADO.down(argumentos);
    await INTENTOS_DE_CANCELAR.down(argumentos);
    await AVISOS_QUE_NO_SALIERON.down(argumentos);
    await RESOLUCION.down(argumentos);
    await LINK_DE_LOS_COBROS.down(argumentos);
    await DATOS_DEL_PAGADOR.down(argumentos);
    await COBROS.down(argumentos);
    await COBROS.up(argumentos);
    await DATOS_DEL_PAGADOR.up(argumentos);
    await LINK_DE_LOS_COBROS.up(argumentos);
    await RESOLUCION.up(argumentos);
    await AVISOS_QUE_NO_SALIERON.up(argumentos);
    await INTENTOS_DE_CANCELAR.up(argumentos);
    await DISENO_EMPEZADO.up(argumentos);
    await PEDIDOS_DE_ARREPENTIMIENTO.up(argumentos);

    expect(await esquema()).toEqual(antes);
    expect(await filas("suscripciones")).toBe(0);
  });

  it("una cortesía con otro motivo sí frena, y una de la migración con un cobro también", async () => {
    const otraCortesia = await crearSuscripcion(await crearClienta({ sinSuscripcion: true }), { medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: "Una demostración" });
    const conCobro = await crearClienta({ sinSuscripcion: true });
    const cortesiaConCobro = await crearSuscripcion(conCobro, { medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: MOTIVO_DE_LA_MIGRACION });
    const { db } = await argumentosDeMigracion(payload);

    try {
      await expect(comprobarQueNoHayDatosDeCobros(db)).rejects.toThrow(mensaje("suscripciones"));
      await payload.db.deleteOne({ collection: "suscripciones", where: { id: { equals: otraCortesia.id } } });
      await expect(comprobarQueNoHayDatosDeCobros(db)).resolves.toBeUndefined();

      const cobro = await crearCobro(conCobro, { suscripcion: cortesiaConCobro.id });
      try {
        await expect(comprobarQueNoHayDatosDeCobros(db)).rejects.toThrow(mensaje("cobros"));
      } finally {
        await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
      }
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteMany({ collection: "suscripciones", where: { id: { in: [otraCortesia.id, cortesiaConCobro.id] } } }));
    }
  });

  it("una cortesía sin motivo (escrita directo en la base) no es la de la migración: frena", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const sinMotivo = await payload.db.create({
      collection: "suscripciones",
      data: { clienta: clienta.id, plan: "generico", periodicidad: "mensual", medio: "cortesia", estado: "activa", monto: 0, montoSinCupon: 0, referencia: "cccccccccccccccccccccccc" },
    });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(COBROS.down(argumentos)).rejects.toThrow(mensaje("suscripciones"));

      expect(await esquema()).toEqual(antes);
      expect(await filas("suscripciones")).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "suscripciones", where: { id: { equals: sinMotivo.id } } }));
    }
  });

  it("la comprobación sola deja pasar las tablas vacías y se niega con una fila", async () => {
    const { db } = await argumentosDeMigracion(payload);
    await expect(comprobarQueNoHayDatosDeCobros(db)).resolves.toBeUndefined();

    const cobro = await crearCobro(await crearClienta());
    try {
      await expect(comprobarQueNoHayDatosDeCobros(db)).rejects.toThrow(mensaje("cobros"));
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });

  it("empieza por las negativas de la tanda: con un producto cargado se niega por él, antes de soltar nada", async () => {
    const producto = await crearProducto(await crearClienta(), { nombre: "Cedrón de Formosa" });
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      // Sin filas de cobros, sin la comprobación de la tanda el `down()` soltaría las tablas.
      expect(await filas("cobros")).toBe(0);
      await expect(COBROS.down(argumentos)).rejects.toThrow("No se puede revertir la colección de productos");

      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });
});
