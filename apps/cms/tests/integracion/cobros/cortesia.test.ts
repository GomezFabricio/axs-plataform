import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { contenidoDeAcosta, contenidoDeCasaBenitez, contenidoDeDecants, contenidoDeRocio, contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { asegurarCortesia, darCortesia } from "@/cobros/servicios/cortesia";
import { MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION } from "@/migrations/20261228_041500_suscripciones_y_cobros";
import type { Suscripcion } from "@/payload-types";
import { seedSabrina } from "@/seed/sabrina";
import { cargarElSitioDeCasaBenitez } from "@/seed/casaBenitez";
import { cargarElSitioDeDecants } from "@/seed/decants";
import { cargarSitiosDeMuestra } from "@/seed/muestra";
import {
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";

/**
 * La cortesía (tarea 7 del proyecto de suscripciones y cobros, D18): `darCortesia` la da quien tiene `cobros.administrar` o el actor
 * de sistema, con su motivo y su entrada en el historial; las cargas iniciales dejan a cada cliente que crean con la suya
 * (`asegurarCortesia`, M8 del preflight); y `crearClienta`, la fábrica de los tests, también (G4). La migración tiene su archivo.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function suscripcionesDe(clientaId: number): Promise<Suscripcion[]> {
  return (await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, limit: 10, depth: 0, overrideAccess: true })).docs;
}

async function personaDeAxs(permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos });
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
}

describe("darCortesia", () => {
  it("el actor de sistema le da una cortesía activa y sin monto, con su motivo y su entrada en el historial", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const cortesia = await darCortesia(await peticionDeSistema(), clienta.id, "  Sitio de demostración  ");

    expect(cortesia).toMatchObject({ medio: "cortesia", estado: "activa", periodicidad: "mensual", monto: 0, montoSinCupon: 0, motivoDeCortesia: "Sitio de demostración" });
    const [guardada] = await suscripcionesDe(clienta.id);
    expect(guardada?.id).toBe(cortesia.id);
    expect(guardada?.referencia).toMatch(/^[a-z2-7]{24}$/);
    expect(guardada?.historial).toHaveLength(1);
    expect(guardada?.historial?.[0]).toMatchObject({ a: "activa", porque: "Sitio de demostración", quien: "sistema" });
  });

  it("una persona con cobros.administrar la da y queda anotada en el historial", async () => {
    const administra = await personaDeAxs(["clientas.ver", "cobros.ver", "cobros.administrar"]);
    const clienta = await crearClienta({ sinSuscripcion: true });

    const cortesia = await darCortesia(await peticionDe(administra), clienta.id, "Demostración para una feria");

    expect(cortesia.medio).toBe("cortesia");
    expect((await suscripcionesDe(clienta.id))[0]?.historial?.[0]?.quien).toBe(`usuario ${administra.id}`);
  });

  it("una persona de cliente no da cortesía, tampoco la suya: 403 y no crea nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const titular = await crearDuena(clienta);

    await expect(darCortesia(await peticionDe(titular), clienta.id, "Quiero mi sitio gratis")).rejects.toMatchObject({ status: 403 });

    expect(await suscripcionesDe(clienta.id)).toEqual([]);
  });

  it("una persona de Axs con cobros.ver pero sin cobros.administrar tampoco: 403", async () => {
    const solo = await personaDeAxs(["clientas.ver", "cobros.ver"]);
    const clienta = await crearClienta({ sinSuscripcion: true });

    await expect(darCortesia(await peticionDe(solo), clienta.id, "Demostración para una feria")).rejects.toMatchObject({ status: 403 });

    expect(await suscripcionesDe(clienta.id)).toEqual([]);
  });

  it("el motivo lleva de 5 a 200 caracteres, sin contar los espacios de las puntas", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await peticionDeSistema();
    const mensaje = "Una cortesía lleva su motivo, de 5 a 200 caracteres.";

    for (const motivo of ["", "   ", "abcd", "  abcd  ", "x".repeat(201)]) {
      await expect(darCortesia(req, clienta.id, motivo), `«${motivo.slice(0, 10)}»`).rejects.toThrow(mensaje);
    }
    expect(await suscripcionesDe(clienta.id)).toEqual([]);

    expect((await darCortesia(req, clienta.id, "x".repeat(200))).motivoDeCortesia).toHaveLength(200);
  });

  it("a una clienta que ya tiene una suscripción viva no le da otra", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta);

    await expect(darCortesia(await peticionDeSistema(), clienta.id, "Demostración para una feria")).rejects.toThrow("Este cliente ya tiene una suscripción.");

    expect(await suscripcionesDe(clienta.id)).toHaveLength(1);
  });

  it("el plan sale del molde del sitio del cliente: genérico sin sitio y con uno genérico, a medida con uno a medida", async () => {
    const sinSitio = await crearClienta({ sinSuscripcion: true });
    const generico = await crearClienta({ sinSuscripcion: true });
    await crearSitio(generico, { datos: await contenidoMinimoDeMarcaPersonal(generico) });
    const aMedida = await crearClienta({ sinSuscripcion: true });
    await crearSitio(aMedida);
    const req = await peticionDeSistema();

    expect((await darCortesia(req, sinSitio.id, "Todavía sin sitio")).plan).toBe("generico");
    expect((await darCortesia(req, generico.id, "Sitio genérico")).plan).toBe("generico");
    expect((await darCortesia(req, aMedida.id, "Sitio a medida")).plan).toBe("aMedida");
  });

  it("un plan pedido por quien da la cortesía manda sobre el del sitio", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const cortesia = await darCortesia(await peticionDeSistema(), clienta.id, "Sitio a medida que se carga después", { plan: "aMedida" });

    expect(cortesia.plan).toBe("aMedida");
  });

  it("la persona que la da sigue siendo la misma después: el sistema escribe sin cambiarle el `user` a la petición", async () => {
    const administra = await personaDeAxs(["clientas.ver", "cobros.ver", "cobros.administrar"]);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await peticionDe(administra);

    await darCortesia(req, clienta.id, "Demostración para una feria");

    expect((req.user as { id?: unknown } | null)?.id).toBe(administra.id);
  });
});

describe("asegurarCortesia", () => {
  it("le da la cortesía a quien no tiene suscripción y no duplica nada al repetirla", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const primera = await asegurarCortesia(payload, clienta.id, "Sitio de muestra de Axs", { plan: "generico" });
    const segunda = await asegurarCortesia(payload, clienta.id, "Sitio de muestra de Axs", { plan: "generico" });

    expect(segunda.id).toBe(primera.id);
    expect(await suscripcionesDe(clienta.id)).toHaveLength(1);
  });

  it("no toca la suscripción de pago de una clienta que ya paga", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const paga = await crearSuscripcion(clienta);

    const devuelta = await asegurarCortesia(payload, clienta.id, "Sitio de muestra de Axs");

    expect(devuelta.id).toBe(paga.id);
    expect(await suscripcionesDe(clienta.id)).toMatchObject([{ id: paga.id, medio: "automatico" }]);
  });

  it("si la anterior terminó, da una nueva", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const vieja = await crearSuscripcion(clienta, { estado: "dadaDeBaja", terminadaEn: new Date(Date.now() - 86_400_000).toISOString() });

    const nueva = await asegurarCortesia(payload, clienta.id, "Vuelve como demostración");

    expect(nueva.id).not.toBe(vieja.id);
    expect(nueva.medio).toBe("cortesia");
  });
});

describe("crearClienta, la fábrica de los tests (G4)", () => {
  it("da una cortesía por defecto, con el motivo de la migración de cortesía", async () => {
    const clienta = await crearClienta();

    const [cortesia] = await suscripcionesDe(clienta.id);

    expect(cortesia).toMatchObject({ medio: "cortesia", estado: "activa", motivoDeCortesia: MOTIVO_DE_LA_CORTESIA_DE_LA_MIGRACION, monto: 0 });
    expect(await suscripcionesDe(clienta.id)).toHaveLength(1);
  });

  it("con `sinSuscripcion: true` no da ninguna", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    expect(await suscripcionesDe(clienta.id)).toEqual([]);
  });
});

describe("las cargas iniciales", () => {
  it("la carga inicial deja a Sabrina, a cada sitio de muestra, a Casa Benítez y al sitio de decants con cortesía", async () => {
    await seedSabrina(payload);
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    const cargas = [
      { slug: contenidoDeSabrina.slug, plan: "aMedida" },
      { slug: contenidoDeRocio.slug, plan: "generico" },
      { slug: "muestra-en-blanco", plan: "generico" },
      { slug: contenidoDeAcosta.slug, plan: "generico" },
      { slug: contenidoDeCasaBenitez.slug, plan: "aMedida" },
      { slug: contenidoDeDecants.slug, plan: "aMedida" },
    ] as const;
    for (const { slug, plan } of cargas) {
      const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
      const clienta = docs[0];
      expect(clienta, slug).toBeDefined();
      const suscripciones = await suscripcionesDe(clienta!.id);
      expect(suscripciones, slug).toHaveLength(1);
      expect(suscripciones[0], slug).toMatchObject({ medio: "cortesia", estado: "activa", plan, monto: 0 });
      expect(suscripciones[0]?.motivoDeCortesia?.length, slug).toBeGreaterThanOrEqual(5);
    }
  });

  it("repetir la carga no duplica ninguna cortesía", async () => {
    const antes = (await payload.count({ collection: "suscripciones", overrideAccess: true })).totalDocs;

    await seedSabrina(payload);
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);
    await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    expect((await payload.count({ collection: "suscripciones", overrideAccess: true })).totalDocs).toBe(antes);
  });
});
