import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import type { MensajeDeCorreo } from "@/cobros/puertos";
import { mandarResumenes } from "@/cobros/servicios/reportes";
import { CORREOS_INICIALES, lineaDelResumenMensual, lineaDelResumenSemanal } from "@/cobros/textos";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, Suscripcion } from "@/payload-types";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearClienta, crearCortesia, crearDuena, crearProducto, crearSitio, crearSuscripcion, obtenerPayloadDeTest } from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";

/**
 * Los reportes automáticos (diseño de suscripciones y cobros, sección 15, D16): el día 1 de cada mes, en Argentina, un correo a la clienta
 * con el estado de su suscripción, el próximo cobro, cuántas veces publicó su sitio en el mes que terminó, cuántos productos cambió y la
 * fecha de su última publicación; los lunes, uno a Axs con las revisiones abiertas y las suscripciones que cambiaron de estado. Cada uno
 * sale una sola vez por mes o por semana. Visitas y disponibilidad no entran: hoy no se miden.
 */

const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";

let payload: Payload;
let deps: DependenciasDePrueba;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(async () => {
  deps = dependenciasDePrueba({ ahora: "2027-04-01T08:00:00-03:00" });
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  for (const collection of ["sucesos-pendientes", "revisiones-de-cobros", "cobros", "suscripciones", "avisos-enviados"] as const) {
    await payload.db.deleteMany({ collection, where: { id: { exists: true } } });
  }
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
}

async function unCaso(datos: Partial<Suscripcion> = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Norma Insfrán ${contador}`, dominio: `norma-${contador}.ejemplo.invalid` });
  const titular = await crearDuena(clienta);
  const suscripcion = await crearSuscripcion(clienta, {
    estado: "activa",
    inicioDelServicio: new Date("2027-01-10T15:00:00.000-03:00").toISOString(),
    pagadoHasta: new Date("2027-04-10T15:00:00.000-03:00").toISOString(),
    correoDelPagador: `pagadora-${contador}@ejemplo.invalid`,
    ...datos,
  });
  return { clienta, suscripcion, titular };
}

function recibidos(para: string, asunto: string): MensajeDeCorreo[] {
  return deps.correo.enviados.filter((mensaje) => mensaje.para === para && mensaje.asunto === asunto);
}

/** Fija cuándo se guardó cada versión publicada del sitio, de la más vieja a la más nueva. */
async function publicadoEn(clienta: Clienta, instantes: string[]): Promise<void> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT id FROM _sitios_v WHERE version_clienta_id = ${clienta.id} AND version__status = 'published' ORDER BY id`);
  expect(rows).toHaveLength(instantes.length);
  for (const [indice, fila] of rows.entries()) {
    await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET created_at = ${new Date(instantes[indice]!).toISOString()} WHERE id = ${fila["id"]}`);
  }
}

async function productoCambiadoEl(clienta: Clienta, instante: string): Promise<void> {
  const producto = await crearProducto(clienta, { imagen: null, activo: false });
  await payload.db.drizzle.execute(sql`UPDATE productos SET updated_at = ${new Date(instante).toISOString()} WHERE id = ${producto.id}`);
}

async function publicarOtraVez(sitioId: number): Promise<void> {
  await payload.update({ collection: "sitios", id: sitioId, data: { _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

describe("el resumen mensual de la clienta", () => {
  it("el resumen mensual dice cuántas veces publicó y cuántos productos cambió en el mes", async () => {
    const caso = await unCaso();
    const sitio = await crearSitio(caso.clienta);
    await publicarOtraVez(sitio.id);
    await publicarOtraVez(sitio.id);
    await publicadoEn(caso.clienta, ["2027-02-20T10:00:00-03:00", "2027-03-02T10:00:00-03:00", "2027-03-28T18:00:00-03:00"]);
    await productoCambiadoEl(caso.clienta, "2027-03-05T10:00:00-03:00");
    await productoCambiadoEl(caso.clienta, "2027-03-31T23:30:00-03:00");
    await productoCambiadoEl(caso.clienta, "2027-02-27T10:00:00-03:00");

    const resumen = await mandarResumenes(payload, deps);

    expect(resumen.mensuales).toBe(1);
    const [correo, ...otros] = recibidos(caso.titular.email, CORREOS_INICIALES.resumenMensual.asunto);
    expect(otros).toEqual([]);
    expect(correo?.texto).toContain("está pagado hasta el 10 de abril de 2027 y el próximo cobro es de $29.900");
    expect(correo?.texto).toContain(lineaDelResumenMensual({ publicaciones: 2, productos: 2, ultimaPublicacion: "28 de marzo de 2027" }));
    expect(recibidos(caso.suscripcion.correoDelPagador!, CORREOS_INICIALES.resumenMensual.asunto)).toHaveLength(1);
  });

  it("el resumen de una clienta no cuenta nada de otra", async () => {
    const caso = await unCaso();
    const otra = await unCaso();
    const sitio = await crearSitio(otra.clienta);
    await publicarOtraVez(sitio.id);
    await publicadoEn(otra.clienta, ["2027-03-03T10:00:00-03:00", "2027-03-20T10:00:00-03:00"]);
    await productoCambiadoEl(otra.clienta, "2027-03-05T10:00:00-03:00");
    await productoCambiadoEl(caso.clienta, "2027-03-06T10:00:00-03:00");

    await mandarResumenes(payload, deps);

    const [deUna] = recibidos(caso.titular.email, CORREOS_INICIALES.resumenMensual.asunto);
    expect(deUna?.texto).toContain(lineaDelResumenMensual({ publicaciones: 0, productos: 1, ultimaPublicacion: null }));
    expect(deUna?.texto).not.toContain(otra.clienta.nombre);
    expect(deUna?.texto).not.toContain(otra.clienta.dominio!);
    const [deOtra] = recibidos(otra.titular.email, CORREOS_INICIALES.resumenMensual.asunto);
    expect(deOtra?.texto).toContain(lineaDelResumenMensual({ publicaciones: 2, productos: 1, ultimaPublicacion: "20 de marzo de 2027" }));
  });

  it("sale una sola vez en el mes, y solo el día 1 de Argentina", async () => {
    const caso = await unCaso();

    deps.reloj.fijarEn("2027-03-31T23:59:00-03:00");
    expect((await mandarResumenes(payload, deps)).mensuales).toBe(0);
    deps.reloj.fijarEn("2027-04-01T00:00:00-03:00");
    await mandarResumenes(payload, deps);
    deps.reloj.fijarEn("2027-04-01T20:00:00-03:00");
    await mandarResumenes(payload, deps);
    deps.reloj.fijarEn("2027-04-02T08:00:00-03:00");
    await mandarResumenes(payload, deps);

    const [correo, ...otros] = recibidos(caso.titular.email, CORREOS_INICIALES.resumenMensual.asunto);
    expect(otros).toEqual([]);
    expect(correo?.texto).toContain(lineaDelResumenMensual({ publicaciones: 0, productos: 0, ultimaPublicacion: null }));
  });

  it("una cortesía no recibe el resumen: no tiene un próximo cobro", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const titular = await crearDuena(clienta);
    await crearCortesia(clienta);

    await mandarResumenes(payload, deps);

    expect(recibidos(titular.email, CORREOS_INICIALES.resumenMensual.asunto)).toEqual([]);
  });
});

describe("el resumen semanal de Axs", () => {
  it("los lunes manda a Axs cuántas revisiones hay abiertas y cuántas suscripciones cambiaron de estado en la semana, una vez", async () => {
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: CORREO_DE_AXS } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const cambio = (en: string) => ({ en: new Date(en).toISOString(), de: "activa" as const, a: "enGracia" as const, porque: "Prueba.", quien: "sistema" });
    const reciente = await unCaso({ historial: [cambio("2027-03-18T10:00:00-03:00")] });
    await unCaso({ historial: [cambio("2027-03-10T10:00:00-03:00")] });
    await unCaso({ historial: [cambio("2027-03-21T23:00:00-03:00"), cambio("2027-03-20T10:00:00-03:00")] });
    for (const resuelta of [false, false, true]) {
      await payload.create({
        collection: "revisiones-de-cobros",
        data: { tipo: "montoDistinto", detalle: "Prueba.", clienta: reciente.clienta.id, ...(resuelta ? { resueltaEn: new Date().toISOString() } : {}) },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    }

    deps.reloj.fijarEn("2027-03-21T10:00:00-03:00");
    expect((await mandarResumenes(payload, deps)).semanal).toBe(false);
    deps.reloj.fijarEn("2027-03-22T08:00:00-03:00");
    expect((await mandarResumenes(payload, deps)).semanal).toBe(true);
    deps.reloj.fijarEn("2027-03-22T18:00:00-03:00");
    await mandarResumenes(payload, deps);

    const [correo, ...otros] = recibidos(CORREO_DE_AXS, CORREOS_INICIALES.resumenSemanal.asunto);
    expect(otros).toEqual([]);
    expect(correo?.texto).toContain(lineaDelResumenSemanal({ revisionesAbiertas: 2, cambiosDeEstado: 2 }));
  });

  it("sin el correo de avisos de Axs no se manda", async () => {
    deps.reloj.fijarEn("2027-03-22T08:00:00-03:00");
    expect((await mandarResumenes(payload, deps)).semanal).toBe(false);
    expect(deps.correo.enviados).toEqual([]);
  });
});
