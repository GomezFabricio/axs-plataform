import { createHash } from "node:crypto";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { paletaMasCercana } from "@axs/cms-client/claves";
import {
  ESPERA_MAXIMA_DEL_TOPE_MS,
  MAXIMO_EN_LA_COMPUERTA_DEL_TOPE,
  capacidadDelAltaSola,
  crearAlta,
  esAltaRechazada,
  huellaDeLaClave,
  nuevaClave,
  type DatosDelAlta,
  type OrigenDelAlta,
} from "@/altas/servicios/crearAlta";
import { sql } from "@payloadcms/db-postgres";
import { conCandado } from "@/cobros/servicios/candado";
import { emitirDesafio } from "@/altas/dominio/desafio";
import { ETIQUETA_DE_LA_DIRECCION, huellaConEtiqueta } from "@/altas/dominio/firma";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { relojFijo } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearFilaDeAlta,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  publicadoDe,
  ultimaVersionDe,
} from "../../soporte/fabricas";

/**
 * Crear un alta (tarea 6 del proyecto del alta con vista previa, secciones 5 y 7 del diseño, D45, D46, D59, D64, D72 y D77): el cliente,
 * su sitio en borrador con la plantilla de su molde y la fila de `altas`, todo en una transacción o nada. Es lo que llaman las rutas
 * públicas (el origen `sola`, que pasa por los topes) y el panel de Axs (el origen `axs`, que no).
 *
 * Los topes se cuentan dentro de la transacción, con el candado `altas:tope`: dos pedidos a la vez no se cruzan. Los datos salen de
 * `crearAlta` y de `crearFilaDeAlta`, nunca de `crearClienta`, que le da al cliente una cortesía (D76).
 */

/** El destino de la paleta que fuerza un test para romper el sitio; vacío, `paletaMasCercana` es la de verdad. */
const forzada = vi.hoisted(() => ({ paleta: undefined as string | undefined }));
vi.mock("@axs/cms-client/claves", async (importarOriginal) => {
  const original = await importarOriginal<typeof import("@axs/cms-client/claves")>();
  return {
    ...original,
    paletaMasCercana: (...argumentos: Parameters<typeof original.paletaMasCercana>) => forzada.paleta ?? original.paletaMasCercana(...argumentos),
  };
});

let payload: Payload;
let numero = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(async () => {
  forzada.paleta = undefined;
  await fijarParametros(PARAMETROS_INICIALES);
});

const PARAMETROS_INICIALES = {
  altaSolaAbierta: true,
  rubrosAbiertos: ["marcaPersonal", "perfumes"],
  altasPorDireccionPorDia: 5,
  vistasPreviasAbiertasMaximas: 300,
  horasDeUnaVistaPreviaNoReabierta: 24,
};

async function fijarParametros(altas: Record<string, unknown>): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { altas } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Una marca que ninguna otra prueba usó: su dirección (`marca-<n>`) es nueva. */
function marcaNueva(): string {
  numero += 1;
  return `Marca de Prueba ${numero}`;
}

function datos(extra?: Partial<DatosDelAlta>): DatosDelAlta {
  return { rubro: "marcaPersonal", nombre: "Ana", marca: marcaNueva(), colores: ["rosa"], prefiereOscuro: false, ...extra };
}

function huellaDeDireccion(texto?: string): string {
  numero += 1;
  return huellaConEtiqueta(texto ?? `192.0.2.${numero}`, payload.secret, ETIQUETA_DE_LA_DIRECCION);
}

/** Un desafío distinto cada vez: `crearAlta` no lo verifica (lo hace la ruta), solo guarda su huella y no deja usarlo dos veces. */
function desafioNuevo(): string {
  return emitirDesafio(payload.secret, 16, new Date());
}

function sola(huellaDeLaDireccion: string | null = huellaDeDireccion(), desafio: string = desafioNuevo()): OrigenDelAlta {
  return { origen: "sola", desafio, huellaDeLaDireccion };
}

const delSistema = async () => peticionDeSistema();

async function conteos(): Promise<{ clientas: number; sitios: number; productos: number; altas: number }> {
  const contar = async (collection: "clientas" | "sitios" | "productos" | "altas") => (await payload.count({ collection, overrideAccess: true })).totalDocs;
  return { clientas: await contar("clientas"), sitios: await contar("sitios"), productos: await contar("productos"), altas: await contar("altas") };
}

/** La fila como la guarda la base, con las huellas que la API no devuelve. */
async function filaDelAlta(altaId: number): Promise<Record<string, unknown>> {
  const fila = await payload.db.findOne<Record<string, unknown> & { id: number }>({ collection: "altas", where: { id: { equals: altaId } } });
  if (fila === null || fila === undefined) throw new Error(`No hay un alta ${altaId}.`);
  return fila;
}

async function vaciarLasAltas(): Promise<void> {
  await payload.db.deleteMany({ collection: "altas", where: { id: { exists: true } } });
}

/** `n` vistas previas del origen `sola` vivas, sin cliente: lo que ocupa el tope sin armar sitios. */
async function llenarElTope(n: number): Promise<void> {
  const venceEl = new Date(Date.now() + 3_600_000).toISOString();
  for (let i = 0; i < n; i++) await crearFilaDeAlta({ origen: "sola", plan: "generico", estado: "vistaPrevia", venceEl });
}

describe("crearAlta: lo que crea", () => {
  it("crea el cliente, el sitio en borrador con la plantilla y el alta", async () => {
    const entrada = datos({ nombre: "Ana", marca: marcaNueva(), colores: ["verde"], prefiereOscuro: false, correo: "Ana@Example.com" });
    const creada = await crearAlta(await delSistema(), entrada, sola());

    const alta = await payload.findByID({ collection: "altas", id: creada.altaId, depth: 0, overrideAccess: true });
    expect(alta).toMatchObject({
      referencia: creada.referencia,
      origen: "sola",
      plan: "generico",
      estado: "vistaPrevia",
      rubro: "marcaPersonal",
      nombre: "Ana",
      marca: entrada.marca,
      colores: ["verde"],
      prefiereOscuro: false,
      correo: "ana@example.com",
    });
    const clienta = await payload.findByID({ collection: "clientas", id: alta.clienta as number, depth: 0, overrideAccess: true });
    expect(clienta).toMatchObject({ nombre: entrada.marca, slug: creada.slug, estaActiva: true, enAlta: true });
    const sitio = await ultimaVersionDe({ id: alta.sitio as number });
    // La paleta es la más cercana a lo que eligió, y el sitio guarda con qué se generó.
    expect(sitio.paleta).toBe(paletaMasCercana("marcaPersonal", ["verde"], false));
    // El verde no es la primera de las claras: la paleta sale de lo que eligió, no del orden del molde.
    expect(sitio.paleta).toBe("banado");
    expect(sitio.generacion).toEqual({ nombre: "Ana", marca: entrada.marca });
    expect(sitio.molde).toBe("marcaPersonal");
    expect(sitio.clienta).toBe(clienta.id);
    // La plantilla llenó la portada con el nombre de la persona.
    const portada = (sitio.secciones ?? []).find((seccion) => seccion.blockType === "portada") as { titulo?: string } | undefined;
    expect(portada?.titulo).toBe("Hola, soy Ana.");
  });

  it("en perfumes crea los seis productos de ejemplo del cliente nuevo", async () => {
    const creada = await crearAlta(await delSistema(), datos({ rubro: "perfumes", nombre: "Sofía", marca: marcaNueva() }), sola());

    const alta = await payload.findByID({ collection: "altas", id: creada.altaId, depth: 0, overrideAccess: true });
    const productos = await payload.find({ collection: "productos", where: { clienta: { equals: alta.clienta } }, limit: 50, depth: 0, overrideAccess: true });
    expect(productos.totalDocs).toBe(6);
    expect(productos.docs.every((producto) => producto.deEjemplo === true)).toBe(true);
    const sitio = await ultimaVersionDe({ id: alta.sitio as number });
    expect(sitio.molde).toBe("perfumes");
    // En perfumes el sitio es el negocio: su nombre es la marca y la persona queda en el alta.
    expect(sitio.nombre).toBe(alta.marca);
    expect(alta.nombre).toBe("Sofía");
  });

  it("si falla el sitio, no queda ni el cliente, ni los productos ni el alta", async () => {
    const antes = await conteos();
    // Una paleta que el molde de perfumes no ofrece: el hook ya creó los productos de ejemplo cuando la regla del sitio la rechaza.
    forzada.paleta = "noche";

    await expect(crearAlta(await delSistema(), datos({ rubro: "perfumes" }), sola())).rejects.toThrow();

    expect(await conteos()).toEqual(antes);
  });

  it("el sitio no se publica y el cliente nace sin ninguna suscripción, tampoco una cortesía", async () => {
    const creada = await crearAlta(await delSistema(), datos(), sola());

    const alta = await payload.findByID({ collection: "altas", id: creada.altaId, depth: 0, overrideAccess: true });
    const sitio = await ultimaVersionDe({ id: alta.sitio as number });
    expect(sitio._status).toBe("draft");
    expect(await publicadoDe({ id: alta.sitio as number })).toBeNull();
    const suscripciones = await payload.count({ collection: "suscripciones", where: { clienta: { equals: alta.clienta } }, overrideAccess: true });
    expect(suscripciones.totalDocs).toBe(0);
  });

  it("dos altas con la misma marca dan dos direcciones", async () => {
    const marca = marcaNueva();

    const primera = await crearAlta(await delSistema(), datos({ marca }), sola());
    const segunda = await crearAlta(await delSistema(), datos({ marca }), sola());

    expect(primera.slug).toMatch(/^marca-de-prueba-\d+$/);
    expect(segunda.slug).toBe(`${primera.slug}-2`);
  });

  it("la clave no se guarda: solo su huella", async () => {
    const creada = await crearAlta(await delSistema(), datos(), sola());

    expect(creada.clave).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const fila = await filaDelAlta(creada.altaId);
    expect(fila["huellaDeLaClave"]).toBe(huellaDeLaClave(creada.clave, payload.secret));
    expect(JSON.stringify(fila)).not.toContain(creada.clave);
    expect(creada.referencia).toMatch(/^[a-z2-7]{24}$/);
  });

  it("un alta sola nace con venceEl a las 24 horas y guarda las huellas del desafío y de la dirección", async () => {
    const reloj = relojFijo("2027-03-10T12:00:00Z");
    const desafio = desafioNuevo();
    const huella = huellaDeDireccion();

    const creada = await crearAlta(await delSistema(), datos(), sola(huella, desafio), { reloj });

    const fila = await filaDelAlta(creada.altaId);
    expect(new Date(fila["venceEl"] as string).toISOString()).toBe("2027-03-11T12:00:00.000Z");
    expect(fila["huellaDelDesafio"]).toBe(createHash("sha256").update(desafio).digest("hex"));
    expect(fila["huellaDeLaDireccion"]).toBe(huella);
  });

  it("un alta sola no guarda el WhatsApp aunque llegue, y no falla por eso", async () => {
    const creada = await crearAlta(await delSistema(), datos({ correo: "ana@example.com", whatsapp: "5493704000000" }), sola());

    const fila = await filaDelAlta(creada.altaId);
    expect(fila["whatsapp"] ?? null).toBeNull();
    expect(fila["correo"]).toBe("ana@example.com");
  });

  it("el vencimiento sigue el parámetro de las horas de una vista previa que nadie reabrió", async () => {
    await fijarParametros({ horasDeUnaVistaPreviaNoReabierta: 6 });
    const reloj = relojFijo("2027-03-10T12:00:00Z");

    const creada = await crearAlta(await delSistema(), datos(), sola(), { reloj });

    expect(new Date((await filaDelAlta(creada.altaId))["venceEl"] as string).toISOString()).toBe("2027-03-10T18:00:00.000Z");
  });
});

describe("crearAlta: los topes del origen sola", () => {
  it("con el alta sola cerrada, un rubro cerrado, el tope total o el de la dirección, no crea nada", async () => {
    const direccionLlena = huellaDeDireccion();
    await vaciarLasAltas();
    for (let i = 0; i < 2; i++) await crearFilaDeAlta({ huellaDeLaDireccion: direccionLlena, origen: "sola", estado: "pagada" });

    const casos: Array<{ motivo: string; preparar: () => Promise<void>; origen: OrigenDelAlta; rubro?: DatosDelAlta["rubro"] }> = [
      { motivo: "cerrada", preparar: () => fijarParametros({ altaSolaAbierta: false }), origen: sola() },
      { motivo: "rubroCerrado", preparar: () => fijarParametros({ rubrosAbiertos: ["marcaPersonal"] }), origen: sola(), rubro: "perfumes" },
      { motivo: "topeTotal", preparar: () => fijarParametros({ vistasPreviasAbiertasMaximas: 10 }), origen: sola() },
      { motivo: "topeDeLaDireccion", preparar: () => fijarParametros({ altasPorDireccionPorDia: 2 }), origen: sola(direccionLlena) },
    ];
    await llenarElTope(10);
    for (const caso of casos) {
      await fijarParametros(PARAMETROS_INICIALES);
      await caso.preparar();
      const antes = await conteos();

      const error = await crearAlta(await delSistema(), datos(caso.rubro === undefined ? {} : { rubro: caso.rubro }), caso.origen).catch((e: unknown) => e);

      expect(esAltaRechazada(error), caso.motivo).toBe(true);
      expect((error as { motivo: string }).motivo, caso.motivo).toBe(caso.motivo);
      expect(await conteos(), caso.motivo).toEqual(antes);
    }
  });

  it("el diario cuenta solo las altas de esa dirección de las últimas 24 horas", async () => {
    await vaciarLasAltas();
    await fijarParametros({ altasPorDireccionPorDia: 2 });
    const direccion = huellaDeDireccion();
    const reloj = relojFijo("2027-03-10T12:00:00Z");
    // Una de hace 25 horas no cuenta; una de otra dirección tampoco; una consulta tampoco.
    await crearFilaDeAlta({ huellaDeLaDireccion: direccion, createdAt: "2027-03-09T10:00:00Z" });
    await crearFilaDeAlta({ huellaDeLaDireccion: huellaDeDireccion(), createdAt: "2027-03-10T11:00:00Z" });
    await crearFilaDeAlta({ huellaDeLaDireccion: direccion, createdAt: "2027-03-10T11:00:00Z", plan: "aMedida", estado: "consulta" });
    await crearFilaDeAlta({ huellaDeLaDireccion: direccion, createdAt: "2027-03-10T11:30:00Z", estado: "pagada" });

    const primera = await crearAlta(await delSistema(), datos(), sola(direccion), { reloj });
    expect(primera.altaId).toBeGreaterThan(0);

    const error = await crearAlta(await delSistema(), datos(), sola(direccion), { reloj }).catch((e: unknown) => e);
    expect((error as { motivo?: string }).motivo).toBe("topeDeLaDireccion");
  });

  it("sin huella de la dirección (sin PROXIES_DE_CONFIANZA) no mira el diario y sí el tope total", async () => {
    await vaciarLasAltas();
    await fijarParametros({ altasPorDireccionPorDia: 1, vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(8);

    // Cuatro seguidas sin dirección: el diario de 1 no se aplica. Las dos primeras entran (9 y 10); la tercera y la cuarta, no.
    const resultados = [];
    for (let i = 0; i < 4; i++) resultados.push(await crearAlta(await delSistema(), datos(), sola(null)).catch((e: unknown) => e));

    expect(resultados.map((r) => (esAltaRechazada(r) ? (r as { motivo: string }).motivo : "creada"))).toEqual(["creada", "creada", "topeTotal", "topeTotal"]);
    const filas = await payload.find({ collection: "altas", where: { origen: { equals: "sola" } }, limit: 50, depth: 0, overrideAccess: true });
    expect(filas.docs.filter((fila) => fila.estado === "vistaPrevia")).toHaveLength(10);
  });

  it("un desafío vale una vez: usado, no crea nada", async () => {
    const desafio = desafioNuevo();
    await crearAlta(await delSistema(), datos(), sola(huellaDeDireccion(), desafio));
    const antes = await conteos();

    const error = await crearAlta(await delSistema(), datos(), sola(huellaDeDireccion(), desafio)).catch((e: unknown) => e);

    expect((error as { motivo?: string }).motivo).toBe("desafioUsado");
    expect(await conteos()).toEqual(antes);
  });

  it("dos crear a la vez con el mismo desafío dejan una sola alta", async () => {
    const desafio = desafioNuevo();
    const antes = await conteos();

    const resultados = await Promise.allSettled([
      crearAlta(await delSistema(), datos(), sola(huellaDeDireccion(), desafio)),
      crearAlta(await delSistema(), datos(), sola(huellaDeDireccion(), desafio)),
    ]);

    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rechazada = resultados.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect((rechazada.reason as { motivo?: string }).motivo).toBe("desafioUsado");
    const despues = await conteos();
    expect(despues.altas).toBe(antes.altas + 1);
    expect(despues.clientas).toBe(antes.clientas + 1);
    expect(despues.sitios).toBe(antes.sitios + 1);
  });

  it("con 9 abiertas y el tope en 10 (su mínimo), dos crear a la vez dejan 10 y uno recibe el tope", async () => {
    await vaciarLasAltas();
    await fijarParametros({ vistasPreviasAbiertasMaximas: 10 });
    await llenarElTope(9);

    const resultados = await Promise.allSettled([
      crearAlta(await delSistema(), datos(), sola(huellaDeDireccion())),
      crearAlta(await delSistema(), datos(), sola(huellaDeDireccion())),
    ]);

    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rechazada = resultados.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect((rechazada.reason as { motivo?: string }).motivo).toBe("topeTotal");
    const vivas = await payload.count({ collection: "altas", where: { and: [{ origen: { equals: "sola" } }, { estado: { equals: "vistaPrevia" } }] }, overrideAccess: true });
    expect(vivas.totalDocs).toBe(10);
  });

  it("dos crear a la vez con la misma marca dan dos direcciones", async () => {
    const marca = marcaNueva();

    const resultados = await Promise.all([
      crearAlta(await delSistema(), datos({ marca }), sola(huellaDeDireccion())),
      crearAlta(await delSistema(), datos({ marca }), sola(huellaDeDireccion())),
    ]);

    const direcciones = resultados.map((r) => r.slug).sort();
    expect(direcciones).toEqual([direcciones[0]!, `${direcciones[0]!}-2`]);
  });
});

describe("crearAlta: la fila de las creaciones públicas (D64, pool de 10)", () => {
  /** Cuántas conexiones del pool están tomadas ahora. */
  const enUso = (): number => payload.db.pool.totalCount - payload.db.pool.idleCount;

  it("una ráfaga de creaciones sola, más larga que el pool, admite lo que cabe en la compuerta, rechaza el resto con ocupado, no toma el pool entero y otra consulta contesta enseguida", async () => {
    await vaciarLasAltas();
    // Una conexión ya está tomada antes de empezar (la deja el arranque de Payload): se mide lo que suma la ráfaga.
    const base = enUso();
    const tamanoDelPool = payload.db.pool.options.max ?? 10;
    const pedidos = tamanoDelPool + 5;
    expect(pedidos).toBeGreaterThan(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    // Las peticiones se arman antes: así todas llegan a la compuerta juntas y entran las primeras ocho.
    const peticiones = await Promise.all(Array.from({ length: pedidos }, () => delSistema()));
    let maximoEnUso = 0;
    let consultaAjena: number | undefined;
    const muestreo = setInterval(() => {
      maximoEnUso = Math.max(maximoEnUso, enUso());
    }, 5);
    const rafaga = Promise.allSettled(peticiones.map((peticion) => crearAlta(peticion, datos(), sola(huellaDeDireccion()))));
    let resultados: PromiseSettledResult<Awaited<ReturnType<typeof crearAlta>>>[];
    try {
      // Con la ráfaga en la cola, una consulta que no tiene que ver con las altas no espera a que se libere una conexión.
      await new Promise((resolver) => setTimeout(resolver, 150));
      const desde = Date.now();
      await payload.db.pool.query("select 1");
      consultaAjena = Date.now() - desde;
      resultados = await rafaga;
    } finally {
      clearInterval(muestreo);
      await rafaga;
    }

    // Se crean exactamente las que caben en la compuerta; las demás se rechazan con ocupado y no escriben nada.
    const creadas = resultados.flatMap((resultado) => (resultado.status === "fulfilled" ? [resultado.value] : []));
    const rechazadas = resultados.flatMap((resultado) => (resultado.status === "rejected" ? [resultado.reason as unknown] : []));
    expect(creadas).toHaveLength(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    expect(new Set(creadas.map((c) => c.slug)).size).toBe(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    expect(rechazadas).toHaveLength(pedidos - MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    for (const error of rechazadas) {
      expect(esAltaRechazada(error)).toBe(true);
      expect((error as { motivo?: string }).motivo).toBe("ocupado");
    }
    expect((await conteos()).altas).toBe(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);

    // La transacción de la que tiene el turno y, de a ratos, la del muestreo: nunca el pool entero.
    expect(maximoEnUso - base).toBeLessThanOrEqual(2);
    expect(consultaAjena).toBeLessThan(500);
    // Una conexión recién devuelta tarda un instante en figurar libre.
    for (let i = 0; i < 40 && enUso() > base; i++) await new Promise((resolver) => setTimeout(resolver, 25));
    expect(enUso()).toBe(base);
  });

  it("la compuerta acepta ocho a la vez: las de más se rechazan de inmediato con ocupado, antes de que termine ninguna, y las ocho terminan", async () => {
    await vaciarLasAltas();
    expect(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE).toBe(8);
    const pedidos = MAXIMO_EN_LA_COMPUERTA_DEL_TOPE + 4;
    // Las peticiones se arman antes: así todas llegan a la compuerta en el mismo instante y entran las primeras ocho.
    const peticiones = await Promise.all(Array.from({ length: pedidos }, () => delSistema()));
    const orden: Array<"creada" | "rechazada"> = [];
    const resultados = await Promise.allSettled(
      peticiones.map((peticion) =>
        crearAlta(peticion, datos(), sola()).then(
          (creada) => {
            orden.push("creada");
            return creada;
          },
          (error: unknown) => {
            orden.push("rechazada");
            throw error;
          },
        ),
      ),
    );

    const rechazadas = resultados.flatMap((resultado) => (resultado.status === "rejected" ? [resultado.reason as unknown] : []));
    expect(resultados.filter((resultado) => resultado.status === "fulfilled")).toHaveLength(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    expect(rechazadas).toHaveLength(pedidos - MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    for (const error of rechazadas) {
      expect(esAltaRechazada(error)).toBe(true);
      expect((error as { motivo?: string }).motivo).toBe("ocupado");
    }
    // Las que sobran no esperan el turno: se rechazan antes de que termine la primera creación.
    expect(orden.slice(0, pedidos - MAXIMO_EN_LA_COMPUERTA_DEL_TOPE)).toEqual(Array(pedidos - MAXIMO_EN_LA_COMPUERTA_DEL_TOPE).fill("rechazada"));
    expect((await conteos()).altas).toBe(MAXIMO_EN_LA_COMPUERTA_DEL_TOPE);
    // Pasada la ráfaga, la compuerta quedó libre: la siguiente entra.
    expect((await crearAlta(await delSistema(), datos(), sola())).altaId).toBeGreaterThan(0);
  });

  it("si otra sesión tiene altas:tope más que la espera máxima, responde ocupado, no crea nada y no deja la conexión tomada", async () => {
    const antes = await conteos();
    const ajena = await payload.db.pool.connect();
    await ajena.query("begin");
    await ajena.query("select pg_advisory_xact_lock(hashtext('altas:tope'))");
    let error: unknown;
    try {
      const desde = Date.now();
      error = await crearAlta(await delSistema(), datos(), sola(), { esperaDelTopeMs: 400 }).catch((e: unknown) => e);
      expect(Date.now() - desde).toBeLessThan(3_000);
    } finally {
      await ajena.query("rollback");
      ajena.release();
    }

    expect(esAltaRechazada(error)).toBe(true);
    expect((error as { motivo?: string }).motivo).toBe("ocupado");
    expect(await conteos()).toEqual(antes);
    // Pasado el bloqueo, la siguiente crea con normalidad, con la espera de siempre: 5 segundos.
    expect(ESPERA_MAXIMA_DEL_TOPE_MS).toBe(5_000);
    const creada = await crearAlta(await delSistema(), datos(), sola());
    expect(creada.altaId).toBeGreaterThan(0);
  });

  it("la espera del candado no queda puesta: lo que sigue en la transacción no corta por el tiempo del tope", async () => {
    // Con la espera de 1 ms, tomar `altas:tope` libre anda; si la espera quedara puesta, no habría forma de saberlo acá, así que se
    // mira directo: después de tomarlo, `lock_timeout` vuelve a lo que tenía.
    const valores: string[] = [];
    await conCandado(payload, "altas:prueba-de-la-espera", async (req) => {
      const sesion = (payload.db as unknown as { sessions: Record<string, { db: { execute: (consulta: unknown) => Promise<{ rows: Array<{ valor: string }> }> } }> }).sessions[String(await req.transactionID)]!;
      valores.push((await sesion.db.execute(sql`select current_setting('lock_timeout') as valor`)).rows[0]!.valor);
    }, { esperaMaximaMs: 1_234 });
    await conCandado(payload, "altas:prueba-de-la-espera-2", async (req) => {
      const sesion = (payload.db as unknown as { sessions: Record<string, { db: { execute: (consulta: unknown) => Promise<{ rows: Array<{ valor: string }> }> } }> }).sessions[String(await req.transactionID)]!;
      valores.push((await sesion.db.execute(sql`select current_setting('lock_timeout') as valor`)).rows[0]!.valor);
    });

    expect(valores).toEqual(["0", "0"]);
  });
});

describe("crearAlta: el origen axs", () => {
  it("no mira los topes ni vence, no cuenta para el tope total y guarda creadaPor", async () => {
    await vaciarLasAltas();
    await fijarParametros({ altaSolaAbierta: false, rubrosAbiertos: ["marcaPersonal"], vistasPreviasAbiertasMaximas: 10, altasPorDireccionPorDia: 1 });
    await llenarElTope(10);
    const axs = await crearAdministradorAxs();

    const creada = await crearAlta(await peticionDe(axs), datos({ rubro: "perfumes", correo: "ana@example.com", whatsapp: "5493704111111" }), { origen: "axs" });

    const alta = await payload.findByID({ collection: "altas", id: creada.altaId, depth: 0, overrideAccess: true });
    expect(alta).toMatchObject({ origen: "axs", plan: "generico", estado: "vistaPrevia", rubro: "perfumes", creadaPor: axs.id, correo: "ana@example.com", whatsapp: "5493704111111" });
    const fila = await filaDelAlta(creada.altaId);
    expect(fila["venceEl"] ?? null).toBeNull();
    expect(fila["huellaDelDesafio"] ?? null).toBeNull();
    expect(fila["huellaDeLaDireccion"] ?? null).toBeNull();
    // No ocupa un lugar del tope, ni aunque una acción del panel le haya puesto un vencimiento: el tope sigue en 10 vivas del origen sola.
    await crearFilaDeAlta({ origen: "axs", estado: "vistaPrevia", venceEl: new Date(Date.now() + 3_600_000).toISOString() });
    const capacidad = await capacidadDelAltaSola(await delSistema(), null, new Date());
    expect(capacidad.ocupacion).toBe(1);
  });

  it("lo da de alta solo quien puede: sin altas.administrar, no crea nada", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
    const quienSoloVe = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
    const antes = await conteos();

    await expect(crearAlta(await peticionDe(quienSoloVe), datos(), { origen: "axs" })).rejects.toThrow();

    expect(await conteos()).toEqual(antes);
  });

  it("dos crear a la vez con la misma marca dan dos direcciones: el que pierde el índice único reintenta con el sufijo siguiente", async () => {
    const axs = await crearAdministradorAxs();
    const marca = marcaNueva();

    const resultados = await Promise.all([
      crearAlta(await peticionDe(axs), datos({ marca }), { origen: "axs" }),
      crearAlta(await peticionDe(axs), datos({ marca }), { origen: "axs" }),
    ]);

    const direcciones = resultados.map((r) => r.slug).sort();
    expect(direcciones).toEqual([direcciones[0]!, `${direcciones[0]!}-2`]);
    // Sin cliente ni sitio colgados del intento que perdió.
    const clientas = await payload.count({ collection: "clientas", where: { slug: { in: direcciones } }, overrideAccess: true });
    expect(clientas.totalDocs).toBe(2);
  });
});

describe("capacidadDelAltaSola", () => {
  it("dice abierta, cerrada, topeTotal o topeDeLaDireccion, y cuánto del tope ocupan las vivas", async () => {
    await vaciarLasAltas();
    await fijarParametros({ vistasPreviasAbiertasMaximas: 10, altasPorDireccionPorDia: 2 });
    const ahora = new Date();
    const req = await delSistema();
    expect(await capacidadDelAltaSola(req, huellaDeDireccion(), ahora)).toEqual({ estado: "abierta", ocupacion: 0 });

    await llenarElTope(4);
    // Una vencida, una pagada y una de Axs no ocupan el tope.
    await crearFilaDeAlta({ origen: "sola", estado: "vistaPrevia", venceEl: new Date(ahora.getTime() - 60_000).toISOString() });
    await crearFilaDeAlta({ origen: "sola", estado: "pagada", venceEl: new Date(ahora.getTime() + 3_600_000).toISOString() });
    await crearFilaDeAlta({ origen: "axs", estado: "vistaPrevia", venceEl: new Date(ahora.getTime() + 3_600_000).toISOString() });
    expect(await capacidadDelAltaSola(req, huellaDeDireccion(), ahora)).toEqual({ estado: "abierta", ocupacion: 0.4 });

    const direccion = huellaDeDireccion();
    await crearFilaDeAlta({ origen: "sola", huellaDeLaDireccion: direccion, estado: "pagada" });
    await crearFilaDeAlta({ origen: "sola", huellaDeLaDireccion: direccion, estado: "pagada" });
    expect((await capacidadDelAltaSola(req, direccion, ahora)).estado).toBe("topeDeLaDireccion");

    await llenarElTope(6);
    expect(await capacidadDelAltaSola(req, huellaDeDireccion(), ahora)).toEqual({ estado: "topeTotal", ocupacion: 1 });

    await fijarParametros({ altaSolaAbierta: false });
    expect((await capacidadDelAltaSola(req, huellaDeDireccion(), ahora)).estado).toBe("cerrada");
  });
});

describe("nuevaClave y huellaDeLaClave", () => {
  it("la clave son 32 bytes al azar en base64url y su huella depende del secreto", () => {
    const a = nuevaClave("un-secreto");
    const b = nuevaClave("un-secreto");

    expect(a.clave).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a.clave).not.toBe(b.clave);
    expect(a.huella).toBe(huellaDeLaClave(a.clave, "un-secreto"));
    expect(a.huella).not.toBe(huellaDeLaClave(a.clave, "otro-secreto"));
    expect(a.huella).toMatch(/^[0-9a-f]{64}$/);
  });
});
