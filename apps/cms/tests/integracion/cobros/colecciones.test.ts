import type { Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import config from "@payload-config";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import type { Clienta, Cobro, RevisionDeCobro, Suscripcion } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearAdministradorAxs,
  crearAvisoDePago,
  crearClienta,
  crearCobro,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  quitarCobrosYSuscripcionesDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Las colecciones de suscripciones y cobros (tarea 6 del proyecto de suscripciones y cobros, secciones 6 y 16 del diseño):
 * `suscripciones`, `cobros`, `avisos-de-pago`, `revisiones-de-cobros`, `avisos-enviados` y `sucesos-pendientes`. Lo primero que
 * se prueba es el aislamiento entre clientes (foco 4 de la revisión): por REST y por la API local con `overrideAccess: false`.
 * Después, quién escribe, los libros que no se borran ni se reescriben, las claves únicas que protege la base y el borrado de un
 * cliente con cobros. La negativa de la migración está en `migracion-suscripciones-y-cobros.test.ts`.
 *
 * Las suscripciones y los cobros de un archivo de test no se quitan al terminar: cada archivo tiene su base. Los datos que se
 * leen se crean en `beforeAll` y ningún test los cambia; los tests que editan crean los suyos.
 */

let payload: Payload;

/** Dos clientes con su suscripción y su cobro, y una revisión de cada uno: lo que los demás tests solo leen. */
let clientaA: Clienta;
let clientaB: Clienta;
let suscripcionA: Suscripcion;
let suscripcionB: Suscripcion;
let cobroA: Cobro;
let cobroB: Cobro;
let revisionA: RevisionDeCobro;
let revisionB: RevisionDeCobro;
let titularA: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta({ sinSuscripcion: true });
  clientaB = await crearClienta({ sinSuscripcion: true });
  suscripcionA = await crearSuscripcion(clientaA);
  suscripcionB = await crearSuscripcion(clientaB);
  cobroA = await crearCobro(clientaA, { suscripcion: suscripcionA.id });
  cobroB = await crearCobro(clientaB, { suscripcion: suscripcionB.id });
  revisionA = await crearRevision(clientaA, { cobro: cobroA.id });
  revisionB = await crearRevision(clientaB, { cobro: cobroB.id });
  titularA = await crearDuena(clientaA);
});

/** Una revisión de prueba, escrita como sistema. */
async function crearRevision(clienta: Pick<Clienta, "id">, datos?: Partial<Omit<RevisionDeCobro, "clienta">>): Promise<RevisionDeCobro> {
  return payload.create({
    collection: "revisiones-de-cobros",
    data: { tipo: "cobroDuplicado", clienta: clienta.id, detalle: "Dos cobros aprobados del mismo período.", ...datos },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Los campos obligatorios de una suscripción y de un cobro nuevos (los tipos de Payload piden también los que tienen valor por defecto). */
const datosDeUnaSuscripcion = (clienta: number) =>
  ({ clienta, plan: "generico", periodicidad: "mensual", medio: "automatico", estado: "activa", monto: 1, montoSinCupon: 1, referencia: nuevaReferencia() }) as const;
const datosDeUnCobro = (clienta: number) =>
  ({ clienta, concepto: "periodo", monto: 1, medio: "transferencia", estado: "pendiente", referencia: nuevaReferencia() }) as const;

type EntradaDeCobro = NonNullable<Cobro["historial"]>[number];
type EntradaDeSuscripcion = NonNullable<Suscripcion["historial"]>[number];

async function personaDeAxs(permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos });
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
}

/** El mensaje con que se rechazó una operación, o «no se rechazó». Un error de validación deja el de cada campo. */
async function mensajeDe(operacion: Promise<unknown>): Promise<string> {
  try {
    await operacion;
  } catch (error) {
    const deCampos = (error as { data?: { errors?: Array<{ message?: string }> } }).data?.errors;
    if (Array.isArray(deCampos) && deCampos.length > 0) return deCampos.map((campo) => campo.message).join(" ");
    return error instanceof Error ? error.message : String(error);
  }
  return "no se rechazó";
}

async function idsDe(respuesta: Response): Promise<number[]> {
  expect(respuesta.status).toBe(200);
  return ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id);
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, overrideAccess: true, depth: 0 });
}

async function cobroGuardado(id: number): Promise<Cobro> {
  return payload.findByID({ collection: "cobros", id, overrideAccess: true, depth: 0 });
}

async function contar(coleccion: "suscripciones" | "cobros" | "avisos-de-pago" | "revisiones-de-cobros" | "clientas"): Promise<number> {
  return (await payload.count({ collection: coleccion, overrideAccess: true })).totalDocs;
}

describe("el aislamiento entre clientes", () => {
  it("una persona de un cliente lee su suscripción y sus cobros y no los de otro, por REST", async () => {
    const suscripciones = await idsDe(await pedir("GET", "/api/suscripciones?limit=100", { como: titularA }));
    const cobros = await idsDe(await pedir("GET", "/api/cobros?limit=100", { como: titularA }));

    expect(suscripciones).toContain(suscripcionA.id);
    expect(suscripciones).not.toContain(suscripcionB.id);
    expect(cobros).toContain(cobroA.id);
    expect(cobros).not.toContain(cobroB.id);
  });

  it("y lo mismo por la API local con overrideAccess: false", async () => {
    const suscripciones = await payload.find({ collection: "suscripciones", user: titularA, overrideAccess: false, limit: 100 });
    const cobros = await payload.find({ collection: "cobros", user: titularA, overrideAccess: false, limit: 100 });

    expect(suscripciones.docs.map((doc) => doc.id)).toContain(suscripcionA.id);
    expect(suscripciones.docs.map((doc) => doc.id)).not.toContain(suscripcionB.id);
    expect(cobros.docs.map((doc) => doc.id)).toContain(cobroA.id);
    expect(cobros.docs.map((doc) => doc.id)).not.toContain(cobroB.id);
  });

  it("pedir los de otro cliente con un filtro no trae nada", async () => {
    const suscripciones = await idsDe(await pedir("GET", `/api/suscripciones?where[clienta][equals]=${clientaB.id}`, { como: titularA }));
    const cobros = await idsDe(await pedir("GET", `/api/cobros?where[clienta][equals]=${clientaB.id}`, { como: titularA }));

    expect(suscripciones).toEqual([]);
    expect(cobros).toEqual([]);
  });

  it("pedir uno por su id, siendo de otro cliente, da 403 o 404, por REST y por la API local", async () => {
    for (const [ruta, id] of [
      ["suscripciones", suscripcionB.id],
      ["cobros", cobroB.id],
    ] as const) {
      const respuesta = await pedir("GET", `/api/${ruta}/${id}`, { como: titularA });
      expect([403, 404], `GET /api/${ruta}/${id}`).toContain(respuesta.status);
      await expect(payload.findByID({ collection: ruta, id, user: titularA, overrideAccess: false })).rejects.toThrow();
    }
  });

  it("la Editora no ve nada de cobros: sus pedidos dan 403", async () => {
    const editora = await crearEditora(clientaA);

    for (const ruta of ["suscripciones", "cobros", "avisos-de-pago", "revisiones-de-cobros", "sucesos-pendientes", "avisos-enviados"]) {
      expect((await pedir("GET", `/api/${ruta}`, { como: editora })).status, `GET /api/${ruta}`).toBe(403);
    }
    await expect(payload.find({ collection: "suscripciones", user: editora, overrideAccess: false })).rejects.toThrow();
    await expect(payload.find({ collection: "cobros", user: editora, overrideAccess: false })).rejects.toThrow();
  });

  it("una persona de un cliente no lee los avisos de pago, las revisiones, los sucesos ni los avisos enviados", async () => {
    for (const ruta of ["avisos-de-pago", "revisiones-de-cobros", "sucesos-pendientes", "avisos-enviados"]) {
      expect((await pedir("GET", `/api/${ruta}`, { como: titularA })).status, `GET /api/${ruta}`).toBe(403);
    }
  });

  it("nadie sin sesión lee suscripciones, cobros ni avisos", async () => {
    for (const ruta of ["suscripciones", "cobros", "avisos-de-pago", "revisiones-de-cobros", "sucesos-pendientes", "avisos-enviados"]) {
      expect((await pedir("GET", `/api/${ruta}`)).status, `GET /api/${ruta}`).toBe(403);
    }
  });

  it("la Titular de un cliente no ve las revisiones de otro aunque se las pida: no ve ninguna", async () => {
    expect((await pedir("GET", `/api/revisiones-de-cobros/${revisionB.id}`, { como: titularA })).status).toBe(403);
    expect(revisionA.id).not.toBe(revisionB.id);
  });
});

describe("quién escribe suscripciones y cobros", () => {
  it("ni el Dueño de Axs crea ni edita una suscripción por REST", async () => {
    const dueno = await crearAdministradorAxs();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const antes = await contar("suscripciones");

    const creada = await pedir("POST", "/api/suscripciones", {
      como: dueno,
      json: { clienta: clienta.id, plan: "generico", periodicidad: "mensual", medio: "automatico", estado: "activa", monto: 1, montoSinCupon: 1 },
    });
    const editada = await pedir("PATCH", `/api/suscripciones/${suscripcionA.id}`, { como: dueno, json: { estado: "pausada", monto: 1 } });

    expect(creada.status).toBe(403);
    expect(editada.status).toBe(403);
    expect(await contar("suscripciones")).toBe(antes);
    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ estado: "activa", monto: 29900 });
  });

  it("ni escribe el estado de un cobro ni lo borra", async () => {
    const dueno = await crearAdministradorAxs();

    const editado = await pedir("PATCH", `/api/cobros/${cobroA.id}`, { como: dueno, json: { estado: "aprobado", monto: 1 } });
    const borrado = await pedir("DELETE", `/api/cobros/${cobroA.id}`, { como: dueno });

    expect(editado.status).toBe(403);
    expect(borrado.status).toBe(403);
    expect(await cobroGuardado(cobroA.id)).toMatchObject({ estado: "pendiente", monto: 29900 });
  });

  it("la Titular de un cliente tampoco escribe su estado, su período pagado, su monto ni su historial", async () => {
    const cambios: Array<[string, Record<string, unknown>]> = [
      ["suscripciones", { estado: "activa" }],
      ["suscripciones", { pagadoHasta: "2099-01-01T00:00:00.000Z" }],
      ["suscripciones", { monto: 1 }],
      ["suscripciones", { historial: [{ en: "2027-01-01T00:00:00.000Z", a: "activa", porque: "yo" }] }],
      ["cobros", { estado: "aprobado" }],
      ["cobros", { monto: 1 }],
    ];
    for (const [coleccion, datos] of cambios) {
      const id = coleccion === "cobros" ? cobroA.id : suscripcionA.id;
      expect((await pedir("PATCH", `/api/${coleccion}/${id}`, { como: titularA, json: datos })).status, JSON.stringify(datos)).toBe(403);
    }
    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ estado: "activa", monto: 29900 });
    expect((await cobroGuardado(cobroA.id)).estado).toBe("pendiente");
  });

  it("por la API local con overrideAccess: false, ni una persona de Axs que lo ve todo cambia una suscripción ni un cobro", async () => {
    const dueno = await crearAdministradorAxs();

    await expect(payload.update({ collection: "suscripciones", id: suscripcionA.id, data: { monto: 1 }, user: dueno, overrideAccess: false })).rejects.toThrow();
    await expect(payload.update({ collection: "cobros", id: cobroA.id, data: { estado: "aprobado" }, user: dueno, overrideAccess: false })).rejects.toThrow();
    await expect(
      payload.create({ collection: "cobros", data: datosDeUnCobro(clientaA.id), user: dueno, overrideAccess: false }),
    ).rejects.toThrow();

    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ monto: 29900 });
    expect((await cobroGuardado(cobroA.id)).monto).toBe(29900);
  });

  it("la regla de acceso de la colección no deja escribir a nadie, ni al sistema, mientras no use overrideAccess", async () => {
    // Cada barrera sola: el hook deja pasar al actor de sistema, así que lo único que lo frena acá es el acceso de la colección.
    const intentos = await Promise.all([
      mensajeDe(payload.update({ collection: "suscripciones", id: suscripcionA.id, data: { monto: 1 }, user: ACTOR_DE_SISTEMA as never, overrideAccess: false })),
      mensajeDe(payload.update({ collection: "cobros", id: cobroA.id, data: { estado: "aprobado" }, user: ACTOR_DE_SISTEMA as never, overrideAccess: false })),
      mensajeDe(payload.create({ collection: "cobros", data: datosDeUnCobro(clientaA.id), user: ACTOR_DE_SISTEMA as never, overrideAccess: false })),
      mensajeDe(payload.delete({ collection: "cobros", id: cobroA.id, user: ACTOR_DE_SISTEMA as never, overrideAccess: false })),
    ]);

    for (const intento of intentos) expect(intento).not.toBe("no se rechazó");
    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ monto: 29900 });
    expect((await cobroGuardado(cobroA.id)).estado).toBe("pendiente");
  });

  it("con overrideAccess: true, una persona que no es el sistema tampoco crea ni cambia lo que es de los cobros", async () => {
    const dueno = await crearAdministradorAxs();
    const clienta = await crearClienta({ sinSuscripcion: true });

    const mensajes = await Promise.all([
      mensajeDe(payload.create({ collection: "suscripciones", data: datosDeUnaSuscripcion(clienta.id), user: dueno, overrideAccess: true })),
      mensajeDe(payload.update({ collection: "suscripciones", id: suscripcionA.id, data: { monto: 1 }, user: dueno, overrideAccess: true })),
      mensajeDe(payload.create({ collection: "cobros", data: datosDeUnCobro(clienta.id), user: dueno, overrideAccess: true })),
      mensajeDe(payload.update({ collection: "cobros", id: cobroA.id, data: { estado: "aprobado" }, user: dueno, overrideAccess: true })),
      mensajeDe(payload.create({ collection: "avisos-de-pago", data: { topico: "payment", idDeLaPeticion: "falso-1", recibidoEn: new Date().toISOString(), estado: "recibido" }, user: dueno, overrideAccess: true })),
      mensajeDe(payload.create({ collection: "revisiones-de-cobros", data: { tipo: "pagoSinCobro" }, user: dueno, overrideAccess: true })),
      mensajeDe(payload.create({ collection: "sucesos-pendientes", data: { tipo: "suscripcionActivada", creadoEn: new Date().toISOString() }, user: dueno, overrideAccess: true })),
      mensajeDe(payload.create({ collection: "avisos-enviados", data: { tipo: "cobroFallido", objeto: "1", momento: "2027-03-01" }, user: dueno, overrideAccess: true })),
    ]);

    expect(mensajes).toEqual([
      "Las suscripciones las escribe solo el sistema.",
      "Las suscripciones las escribe solo el sistema.",
      "Los cobros los escribe solo el sistema.",
      "Los cobros los escribe solo el sistema.",
      "Los avisos de pago los escribe solo el sistema.",
      "Las revisiones de cobros las escribe solo el sistema.",
      "Los sucesos pendientes los escribe solo el sistema.",
      "Los avisos enviados los escribe solo el sistema.",
    ]);
    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ monto: 29900 });
    expect((await cobroGuardado(cobroA.id)).estado).toBe("pendiente");
  });

  it("la clienta y la referencia de una suscripción y de un cobro no cambian, ni por el sistema", async () => {
    const otraClienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(otraClienta);
    const cobro = await crearCobro(otraClienta, { suscripcion: suscripcion.id });

    const mensajes = await Promise.all([
      mensajeDe(payload.update({ collection: "suscripciones", id: suscripcion.id, data: { clienta: clientaA.id }, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
      mensajeDe(payload.update({ collection: "suscripciones", id: suscripcion.id, data: { referencia: "abcdefghijklmnopqrstuvwx" }, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
      mensajeDe(payload.update({ collection: "cobros", id: cobro.id, data: { clienta: clientaA.id }, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
      mensajeDe(payload.update({ collection: "cobros", id: cobro.id, data: { referencia: "abcdefghijklmnopqrstuvwx" }, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
    ]);

    expect(mensajes).toEqual([
      "Una suscripción no cambia de cliente ni de referencia.",
      "Una suscripción no cambia de cliente ni de referencia.",
      "Un cobro no cambia de cliente ni de referencia.",
      "Un cobro no cambia de cliente ni de referencia.",
    ]);
    expect((await suscripcionGuardada(suscripcion.id)).referencia).toBe(suscripcion.referencia);
    expect((await cobroGuardado(cobro.id)).referencia).toBe(cobro.referencia);
  });

  it("el sistema sí cambia el estado de un cobro y de una suscripción, y la referencia queda como estaba", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta);
    const cobro = await crearCobro(clienta, { suscripcion: suscripcion.id });

    await payload.update({ collection: "cobros", id: cobro.id, data: { estado: "aprobado", aprobadoEn: new Date().toISOString() }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.update({ collection: "suscripciones", id: suscripcion.id, data: { estado: "enGracia" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(await cobroGuardado(cobro.id)).toMatchObject({ estado: "aprobado", referencia: cobro.referencia });
    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ estado: "enGracia", referencia: suscripcion.referencia });
  });

  it("cada suscripción y cada cobro nace con una referencia de 24 caracteres al azar, distinta de la de los demás", async () => {
    expect(suscripcionA.referencia).toMatch(/^[a-z2-7]{24}$/);
    expect(cobroA.referencia).toMatch(/^[a-z2-7]{24}$/);
    expect(new Set([suscripcionA.referencia, suscripcionB.referencia, cobroA.referencia, cobroB.referencia]).size).toBe(4);
  });
});

describe("los libros no se borran ni se reescriben", () => {
  it("un cobro no se borra, tampoco con overrideAccess ni por el sistema", async () => {
    const dueno = await crearAdministradorAxs();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta);
    const antes = await contar("cobros");

    const mensajes = await Promise.all([
      mensajeDe(payload.delete({ collection: "cobros", id: cobro.id, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
      mensajeDe(payload.delete({ collection: "cobros", id: cobro.id, overrideAccess: true, user: dueno })),
      mensajeDe(payload.delete({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
    ]);

    // El borrado por filtro junta el error de cada documento en el resultado: no lo lanza.
    expect(mensajes.slice(0, 2)).toEqual(["Los cobros no se borran.", "Los cobros no se borran."]);
    expect(await contar("cobros")).toBe(antes);
    expect(await cobroGuardado(cobro.id)).toMatchObject({ id: cobro.id });
  });

  it("un aviso de pago no se borra, tampoco con overrideAccess ni por el sistema", async () => {
    const aviso = await crearAvisoDePago({ idDelRecurso: "123", idDeLaPeticion: "borrado-1", cuerpo: { data: { id: "123" } } });
    const antes = await contar("avisos-de-pago");

    expect(await mensajeDe(payload.delete({ collection: "avisos-de-pago", id: aviso.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(
      "Los avisos de pago no se borran.",
    );
    expect(await contar("avisos-de-pago")).toBe(antes);
  });

  it("una revisión, un suceso y un aviso enviado tampoco se borran", async () => {
    const suceso = await payload.create({
      collection: "sucesos-pendientes",
      data: { tipo: "suscripcionActivada", clienta: clientaA.id, creadoEn: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const enviado = await payload.create({
      collection: "avisos-enviados",
      data: { tipo: "cobroFallido", objeto: "borrado", momento: "2027-03-01" },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect(await mensajeDe(payload.delete({ collection: "revisiones-de-cobros", id: revisionA.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(
      "Las revisiones de cobros no se borran.",
    );
    expect(await mensajeDe(payload.delete({ collection: "sucesos-pendientes", id: suceso.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(
      "Los sucesos pendientes no se borran.",
    );
    expect(await mensajeDe(payload.delete({ collection: "avisos-enviados", id: enviado.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(
      "Los avisos enviados no se borran.",
    );
  });

  it("una suscripción no se borra directo, con o sin cobros, con o sin overrideAccess y tampoco por el sistema", async () => {
    const conCobros = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(conCobros);
    await crearCobro(conCobros, { suscripcion: suscripcion.id });
    const sinCobros = await crearClienta({ sinSuscripcion: true });
    const sola = await crearSuscripcion(sinCobros);
    const dueno = await crearAdministradorAxs();
    const mensaje = "Las suscripciones no se borran.";

    expect(await mensajeDe(payload.delete({ collection: "suscripciones", id: suscripcion.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(mensaje);
    expect(await mensajeDe(payload.delete({ collection: "suscripciones", id: sola.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(mensaje);
    expect(await mensajeDe(payload.delete({ collection: "suscripciones", id: sola.id, overrideAccess: true, user: dueno }))).toBe(mensaje);
    expect(await mensajeDe(payload.delete({ collection: "suscripciones", id: sola.id, overrideAccess: false, user: dueno }))).not.toBe("no se rechazó");
    expect((await pedir("DELETE", `/api/suscripciones/${sola.id}`, { como: dueno })).status).toBe(403);

    expect(await suscripcionGuardada(suscripcion.id)).toMatchObject({ id: suscripcion.id });
    expect(await suscripcionGuardada(sola.id)).toMatchObject({ id: sola.id });
  });

  const entrada = <T extends { en: string; a: unknown }>(dia: number, a: T["a"], extra: Partial<T> = {}): T =>
    ({ en: `2027-01-0${dia}T12:00:00.000Z`, a, ...extra }) as T;

  it("el historial de un cobro solo crece: quitar o cambiar una entrada se rechaza", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, {
      estado: "aprobado",
      historial: [
        entrada<EntradaDeCobro>(1, "pendiente", { fuente: "aviso", quien: "sistema" }),
        entrada<EntradaDeCobro>(2, "aprobado", { de: "pendiente", fuente: "aviso", quien: "sistema" }),
      ],
    });
    const actualizar = (historial: unknown[]) =>
      mensajeDe(payload.update({ collection: "cobros", id: cobro.id, data: { historial: historial as Cobro["historial"] }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    const guardado = (await cobroGuardado(cobro.id)).historial ?? [];
    const sinIds = guardado.map(({ en, de, a, fuente, quien }) => ({ en, de, a, fuente, quien }));

    expect(await actualizar(sinIds.slice(0, 1))).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect(await actualizar([])).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect(await actualizar([{ ...sinIds[0], a: "rechazado" }, sinIds[1]])).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect(await actualizar([sinIds[1], sinIds[0]])).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect((await cobroGuardado(cobro.id)).historial).toHaveLength(2);

    expect(await actualizar([...sinIds, { en: "2027-01-03T12:00:00.000Z", de: "aprobado", a: "reembolsado", fuente: "panel", quien: "sistema" }])).toBe("no se rechazó");
    expect((await cobroGuardado(cobro.id)).historial).toHaveLength(3);
  });

  it("un cambio que no menciona el historial no lo toca", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, { historial: [entrada<EntradaDeCobro>(1, "pendiente", { fuente: "aviso" })] });

    await payload.update({ collection: "cobros", id: cobro.id, data: { factura: "A-0001" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await cobroGuardado(cobro.id)).historial).toHaveLength(1);
  });

  it("el historial de una suscripción solo crece", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { historial: [entrada<EntradaDeSuscripcion>(1, "activa", { porque: "primer pago", quien: "sistema" })] });
    const actualizar = (historial: unknown[]) =>
      mensajeDe(payload.update({ collection: "suscripciones", id: suscripcion.id, data: { historial: historial as Suscripcion["historial"] }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));

    expect(await actualizar([])).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect(await actualizar([entrada<EntradaDeSuscripcion>(1, "activa", { porque: "otra cosa", quien: "sistema" })])).toBe("El historial solo se agrega: no se quita ni se cambia una entrada.");
    expect(await actualizar([entrada<EntradaDeSuscripcion>(1, "activa", { porque: "primer pago", quien: "sistema" }), entrada<EntradaDeSuscripcion>(2, "enGracia", { de: "activa", porque: "no entró el pago" })])).toBe("no se rechazó");
    expect((await suscripcionGuardada(suscripcion.id)).historial).toHaveLength(2);
  });

  it("un aviso de pago guardado conserva lo que llegó: solo cambian su estado, sus intentos y su error", async () => {
    const aviso = await crearAvisoDePago({ idDelRecurso: "555", idDeLaPeticion: "conserva-1", cuerpo: { data: { id: "555" } } });
    const cambiar = (data: Record<string, unknown>) =>
      mensajeDe(payload.update({ collection: "avisos-de-pago", id: aviso.id, data, overrideAccess: true, user: ACTOR_DE_SISTEMA }));

    expect(await cambiar({ cuerpo: { data: { id: "999" } } })).toBe("Un aviso de pago guardado no cambia lo que llegó.");
    expect(await cambiar({ idDelRecurso: "999" })).toBe("Un aviso de pago guardado no cambia lo que llegó.");
    expect(await cambiar({ idDeLaPeticion: "otro" })).toBe("Un aviso de pago guardado no cambia lo que llegó.");
    expect(await cambiar({ estado: "procesado", procesadoEn: new Date().toISOString(), intentos: 1 })).toBe("no se rechazó");

    const guardado = await payload.findByID({ collection: "avisos-de-pago", id: aviso.id, overrideAccess: true });
    expect(guardado).toMatchObject({ estado: "procesado", intentos: 1, idDelRecurso: "555", cuerpo: { data: { id: "555" } } });
  });

  it("el cuerpo de un aviso pasa de 16 KB y se rechaza", async () => {
    const mensaje = await mensajeDe(
      crearAvisoDePago({ idDeLaPeticion: "grande-1", cuerpo: { relleno: "x".repeat(17_000) } }),
    );

    expect(mensaje).toBe("El cuerpo de un aviso no pasa de 16 KB.");
  });
});

describe("las claves únicas que protege la base", () => {
  it("una clienta no tiene dos suscripciones vivas, con el mensaje de siempre", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta);

    expect(await mensajeDe(crearSuscripcion(clienta))).toBe("Este cliente ya tiene una suscripción.");
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
  });

  it("la base la rechaza aunque se salte el hook", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const datos = { clienta: clienta.id, plan: "generico", periodicidad: "mensual", medio: "automatico", estado: "activa", monto: 29900, montoSinCupon: 29900 } as const;
    await payload.db.create({ collection: "suscripciones", data: { ...datos, referencia: "aaaaaaaaaaaaaaaaaaaaaaaa" } });

    await expect(payload.db.create({ collection: "suscripciones", data: { ...datos, referencia: "bbbbbbbbbbbbbbbbbbbbbbbb" } })).rejects.toThrow();
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
  });

  it("sí una dada de baja o borrada y una nueva", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { estado: "dadaDeBaja", terminadaEn: "2027-01-01T00:00:00.000Z" });
    await crearSuscripcion(clienta, { estado: "borrada", terminadaEn: "2027-01-02T00:00:00.000Z" });

    const nueva = await crearSuscripcion(clienta);

    expect(nueva.estado).toBe("activa");
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(3);
  });

  it("reactivar una dada de baja con otra viva en el cliente se rechaza", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const vieja = await crearSuscripcion(clienta, { estado: "dadaDeBaja", terminadaEn: "2027-01-01T00:00:00.000Z" });
    await crearSuscripcion(clienta);

    const mensaje = await mensajeDe(payload.update({ collection: "suscripciones", id: vieja.id, data: { estado: "activa" }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));

    expect(mensaje).toBe("Este cliente ya tiene una suscripción.");
  });

  it("la referencia de una suscripción se repite y se rechaza", async () => {
    const otra = await crearClienta({ sinSuscripcion: true });

    await expect(crearSuscripcion(otra, { referencia: suscripcionA.referencia })).rejects.toThrow();
  });

  it("idDelPago se repite y se rechaza; sin idDelPago, dos cobros conviven", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearCobro(clienta, { idDelPago: "pago-unico-1" });

    await expect(crearCobro(clienta, { idDelPago: "pago-unico-1" })).rejects.toThrow();
    await expect(crearCobro(clienta)).resolves.toMatchObject({ idDelPago: null });
    await expect(crearCobro(clienta)).resolves.toMatchObject({ idDelPago: null });
  });

  it("idDelCobroDelDebito se repite y se rechaza", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearCobro(clienta, { idDelCobroDelDebito: "cobro-del-debito-1" });

    await expect(crearCobro(clienta, { idDelCobroDelDebito: "cobro-del-debito-1" })).rejects.toThrow();
  });

  it("la referencia de un cobro se repite y se rechaza", async () => {
    await expect(crearCobro(clientaA, { referencia: cobroB.referencia })).rejects.toThrow();
  });

  it("idDeLaPeticion se repite y no inserta", async () => {
    const datos = { idDelRecurso: "777", idDeLaPeticion: "peticion-repetida-1" };
    await crearAvisoDePago(datos);
    const antes = await contar("avisos-de-pago");

    await expect(crearAvisoDePago(datos)).rejects.toThrow();

    expect(await contar("avisos-de-pago")).toBe(antes);
  });

  it("un aviso enviado con la misma clave (tipo, objeto, momento) no se inserta dos veces", async () => {
    const datos = { tipo: "cobroFallido", objeto: "suscripcion-12", momento: "2027-03-01" };
    await payload.create({ collection: "avisos-enviados", data: datos, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    await expect(payload.create({ collection: "avisos-enviados", data: datos, overrideAccess: true, user: ACTOR_DE_SISTEMA })).rejects.toThrow();
    await expect(payload.create({ collection: "avisos-enviados", data: { ...datos, momento: "2027-04-01" }, overrideAccess: true, user: ACTOR_DE_SISTEMA })).resolves.toBeTruthy();
  });

  const debito = (idDelDebito: string | null, vigente: boolean) => ({ idDelDebito, intento: 1, estado: "pendiente" as const, vigente });

  it("una suscripción no tiene dos débitos vigentes: la base lo rechaza", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    await expect(crearSuscripcion(clienta, { debitos: [debito("deb-1", true), debito("deb-2", true)] })).rejects.toThrow();
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("uno vigente y otros que no lo son conviven, y los débitos sin id todavía también", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const suscripcion = await crearSuscripcion(clienta, { debitos: [debito("deb-3", true), debito("deb-4", false), debito(null, false), debito(null, false)] });

    expect(suscripcion.debitos).toHaveLength(4);
  });

  it("el id de un débito no se repite entre suscripciones", async () => {
    const una = await crearClienta({ sinSuscripcion: true });
    const otra = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(una, { debitos: [debito("deb-5", true)] });

    await expect(crearSuscripcion(otra, { debitos: [debito("deb-5", true)] })).rejects.toThrow();
  });
});

describe("quién lee qué", () => {
  it("una persona de Axs con solo cobros.administrar lee todas las suscripciones y las revisiones", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);

    const suscripciones = await idsDe(await pedir("GET", "/api/suscripciones?limit=100", { como: administra }));
    const revisiones = await idsDe(await pedir("GET", "/api/revisiones-de-cobros?limit=100", { como: administra }));

    expect(suscripciones).toEqual(expect.arrayContaining([suscripcionA.id, suscripcionB.id]));
    expect(revisiones).toEqual(expect.arrayContaining([revisionA.id, revisionB.id]));
  });

  it("y los avisos de pago, los sucesos y los avisos enviados", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);

    for (const ruta of ["avisos-de-pago", "sucesos-pendientes", "avisos-enviados"]) {
      expect((await pedir("GET", `/api/${ruta}`, { como: administra })).status, `GET /api/${ruta}`).toBe(200);
    }
  });

  it("una con cobros.ver y alcance todas, sin administrar, también las lee pero no crea ni da cortesía", async () => {
    const solo = await personaDeAxs(["clientas.ver", "cobros.ver"]);
    const clienta = await crearClienta({ sinSuscripcion: true });

    const lista = await idsDe(await pedir("GET", "/api/suscripciones?limit=100", { como: solo }));
    const creada = await pedir("POST", "/api/suscripciones", {
      como: solo,
      json: { clienta: clienta.id, plan: "generico", periodicidad: "mensual", medio: "cortesia", motivoDeCortesia: "Una demostración", estado: "activa", monto: 0, montoSinCupon: 0 },
    });
    const editada = await pedir("PATCH", `/api/suscripciones/${suscripcionA.id}`, { como: solo, json: { medio: "cortesia", motivoDeCortesia: "Una demostración" } });

    expect(lista).toEqual(expect.arrayContaining([suscripcionA.id, suscripcionB.id]));
    expect(creada.status).toBe(403);
    expect(editada.status).toBe(403);
    expect((await suscripcionGuardada(suscripcionA.id)).medio).toBe("automatico");
    for (const ruta of ["avisos-de-pago", "revisiones-de-cobros", "sucesos-pendientes", "avisos-enviados"]) {
      expect((await pedir("GET", `/api/${ruta}`, { como: solo })).status, `GET /api/${ruta}`).toBe(403);
    }
  });

  it("quien administra resuelve una revisión por REST: solo cambia la resolución y la nota", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);
    const clienta = await crearClienta({ sinSuscripcion: true });
    const revision = await crearRevision(clienta);

    const resuelta = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, {
      como: administra,
      json: { resueltaEn: "2027-01-05T12:00:00.000Z", nota: "Se devolvió uno de los dos." },
    });
    const otroTipo = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: administra, json: { tipo: "pagoSinCobro" } });
    const otraClienta = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: administra, json: { clienta: clientaA.id } });

    expect(resuelta.status).toBe(200);
    expect(otroTipo.status).toBeGreaterThanOrEqual(400);
    expect(otraClienta.status).toBeGreaterThanOrEqual(400);
    const guardada = await payload.findByID({ collection: "revisiones-de-cobros", id: revision.id, overrideAccess: true, depth: 0 });
    expect(guardada).toMatchObject({ tipo: "cobroDuplicado", nota: "Se devolvió uno de los dos.", clienta: clienta.id, resueltaPor: administra.id });
    expect(guardada.resueltaEn).toBe("2027-01-05T12:00:00.000Z");
  });

  it("quien resuelve una revisión queda anotado como quien la resolvió, no como quien diga el pedido", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);
    const otra = await personaDeAxs(["cobros.administrar"]);
    const revision = await crearRevision(clientaA);

    await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: administra, json: { resueltaEn: "2027-01-05T12:00:00.000Z", resueltaPor: otra.id } });

    const guardada = await payload.findByID({ collection: "revisiones-de-cobros", id: revision.id, overrideAccess: true, depth: 0 });
    expect(guardada.resueltaPor).toBe(administra.id);
  });

  it("ni quien administra crea ni borra una revisión por REST", async () => {
    const administra = await personaDeAxs(["cobros.administrar"]);

    const creada = await pedir("POST", "/api/revisiones-de-cobros", { como: administra, json: { tipo: "pagoSinCobro" } });
    const borrada = await pedir("DELETE", `/api/revisiones-de-cobros/${revisionA.id}`, { como: administra });

    expect(creada.status).toBe(403);
    expect(borrada.status).toBe(403);
  });
});

describe("la cortesía", () => {
  const cortesia = (motivoDeCortesia?: string | null) => ({ medio: "cortesia" as const, monto: 0, montoSinCupon: 0, ...(motivoDeCortesia === undefined ? {} : { motivoDeCortesia }) });

  it("una cortesía sin motivoDeCortesia no se guarda", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    expect(await mensajeDe(crearSuscripcion(clienta, cortesia()))).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect(await mensajeDe(crearSuscripcion(clienta, cortesia("")))).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect(await mensajeDe(crearSuscripcion(clienta, cortesia("Demo")))).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect(await mensajeDe(crearSuscripcion(clienta, cortesia("x".repeat(201))))).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("con su motivo se guarda, y una suscripción que no es cortesía no lo necesita", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const otra = await crearClienta({ sinSuscripcion: true });

    const guardada = await crearSuscripcion(clienta, cortesia("Muestra para el rubro de perfumerías"));
    await crearSuscripcion(otra);

    expect(guardada).toMatchObject({ medio: "cortesia", motivoDeCortesia: "Muestra para el rubro de perfumerías" });
  });

  it("pasar una suscripción a cortesía sin motivo tampoco se guarda", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta);

    const mensaje = await mensajeDe(payload.update({ collection: "suscripciones", id: suscripcion.id, data: { medio: "cortesia" }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));

    expect(mensaje).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect((await suscripcionGuardada(suscripcion.id)).medio).toBe("automatico");
  });
});

describe("el cambio de plan pedido", () => {
  it("se guarda en cambioPendiente con el plan, la periodicidad, cuándo y quién lo pidió", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const axs = await crearAdministradorAxs();

    const suscripcion = await crearSuscripcion(clienta, {
      cambioPendiente: { plan: "aMedida", periodicidad: "anual", pedidoEn: "2027-01-10T15:00:00.000Z", pedidoPor: axs.id },
    });

    const guardada = await payload.findByID({ collection: "suscripciones", id: suscripcion.id, overrideAccess: true, depth: 0 });
    expect(guardada.cambioPendiente).toMatchObject({ plan: "aMedida", periodicidad: "anual", pedidoEn: "2027-01-10T15:00:00.000Z", pedidoPor: axs.id });
  });
});

describe("borrar un cliente", () => {
  it("una clienta con cobros no se borra desde clientas, tampoco por el sistema", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta);
    await crearCobro(clienta, { suscripcion: suscripcion.id });
    const dueno = await crearAdministradorAxs();
    const mensaje = "Este cliente tiene cobros: usá «Borrar el contenido» desde su suscripción.";

    expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(mensaje);
    expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, user: dueno, overrideAccess: false }))).toBe(mensaje);
    const porRest = await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: dueno });

    expect(porRest.status).toBeGreaterThanOrEqual(400);
    expect(await contar("clientas")).toBeGreaterThan(0);
    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
    expect((await payload.count({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
    expect((await payload.count({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
  });

  it("un cobro suelto, sin suscripción, también la frena", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearCobro(clienta, { concepto: "diseno" });

    expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(
      "Este cliente tiene cobros: usá «Borrar el contenido» desde su suscripción.",
    );
  });

  it("una clienta sin cobros se borra", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("una clienta con solo una cortesía se borra y su cortesía también (sin fallar por la relación)", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cortesia = await crearSuscripcion(clienta, { medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: "Clienta anterior a los cobros" });

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
    expect((await payload.count({ collection: "suscripciones", where: { id: { equals: cortesia.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  /** Todo lo que hay de un cliente en las tablas que un borrado tocaría, para comprobar que un rechazo no cambia nada. */
  async function loQueTieneEl(clienta: Pick<Clienta, "id">): Promise<unknown> {
    const suscripciones = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true, pagination: false });
    const sucesos = await payload.find({ collection: "sucesos-pendientes", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true, pagination: false });
    const guardada = await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true });
    return { clientas: guardada.totalDocs, suscripciones: suscripciones.docs, sucesos: sucesos.docs };
  }

  const MENSAJE_DEL_DEBITO = "Este cliente tiene un débito que sigue vivo en Mercado Pago: cancelalo antes de borrarlo.";
  const MENSAJE_DEL_SUCESO = "Este cliente tiene sucesos de cobro sin entregar: esperá a que se entreguen antes de borrarlo.";

  it("una con una suscripción pendiente sin débito vivo se borra, con sus débitos ya cancelados", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const pendiente = await crearSuscripcion(clienta, {
      estado: "pendiente",
      pagadoHasta: null,
      inicioDelServicio: null,
      debitos: [{ idDelDebito: "deb-borrado-1", intento: 1, estado: "cancelado", vigente: false }],
    });

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await payload.count({ collection: "suscripciones", where: { id: { equals: pendiente.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("con un débito vivo en Mercado Pago se rechaza y no cambia nada, sea cual sea su estado salvo cancelado", async () => {
    for (const estado of ["pendiente", "autorizado", "pausado", "cancelando"] as const) {
      const clienta = await crearClienta({ sinSuscripcion: true });
      await crearSuscripcion(clienta, {
        estado: "pendiente",
        pagadoHasta: null,
        inicioDelServicio: null,
        debitos: [
          { idDelDebito: `deb-viejo-${estado}-${clienta.id}`, intento: 1, estado: "cancelado", vigente: false },
          { idDelDebito: `deb-vivo-${estado}-${clienta.id}`, intento: 2, estado, vigente: estado !== "cancelando" },
        ],
      });
      const antes = await loQueTieneEl(clienta);

      expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA })), estado).toBe(MENSAJE_DEL_DEBITO);

      expect(await loQueTieneEl(clienta), estado).toEqual(antes);
    }
  });

  it("con un débito pedido sin id se rechaza y no cambia nada: Mercado Pago pudo haberlo creado y la respuesta perderse (D69, D79)", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, {
      estado: "pendiente",
      pagadoHasta: null,
      inicioDelServicio: null,
      debitos: [{ idDelDebito: null, intento: 1, estado: "pedido", vigente: true }],
    });
    const antes = await loQueTieneEl(clienta);

    expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(MENSAJE_DEL_DEBITO);

    expect(await loQueTieneEl(clienta)).toEqual(antes);
  });

  it("un débito ya cancelado, con o sin id, no frena el borrado", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, {
      estado: "pendiente",
      pagadoHasta: null,
      inicioDelServicio: null,
      debitos: [{ idDelDebito: null, intento: 1, estado: "cancelado", vigente: false }],
    });

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("con un suceso de cobro sin entregar se rechaza y no cambia nada; entregado, se borra", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { medio: "cortesia", monto: 0, montoSinCupon: 0, motivoDeCortesia: "Clienta anterior a los cobros" });
    const suceso = await payload.create({
      collection: "sucesos-pendientes",
      data: { tipo: "suscripcionActivada", clienta: clienta.id, creadoEn: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const antes = await loQueTieneEl(clienta);

    expect(await mensajeDe(payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toBe(MENSAJE_DEL_SUCESO);
    expect(await loQueTieneEl(clienta)).toEqual(antes);

    await payload.update({ collection: "sucesos-pendientes", id: suceso.id, data: { entregadoEn: new Date().toISOString() }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("una clienta anonimizada la fija solo el sistema", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const dueno = await crearAdministradorAxs();

    const porUnaPersona = await mensajeDe(
      payload.update({ collection: "clientas", id: clienta.id, data: { anonimizadaEn: new Date().toISOString() }, user: dueno, overrideAccess: true }),
    );
    const porRest = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: dueno, json: { anonimizadaEn: new Date().toISOString() } });
    await payload.update({ collection: "clientas", id: clienta.id, data: { anonimizadaEn: "2027-01-05T12:00:00.000Z" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(porUnaPersona).toBe("La anonimización de un cliente la fija solo el sistema.");
    expect(porRest.status).toBeLessThan(500);
    const guardada = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
    expect(guardada.anonimizadaEn).toBe("2027-01-05T12:00:00.000Z");
  });

  it("limpiar las suscripciones y los cobros de un cliente por la base no deja nada", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta);
    await crearCobro(clienta, { suscripcion: suscripcion.id });

    await quitarCobrosYSuscripcionesDe(clienta);

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect((await payload.count({ collection: "clientas", where: { id: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });
});

describe("la configuración de las colecciones", () => {
  const SEIS = ["suscripciones", "cobros", "avisos-de-pago", "revisiones-de-cobros", "avisos-enviados", "sucesos-pendientes"];

  it("las tres con cliente filtran por el espacio y no tienen edición ni borrado en masa", async () => {
    const sanitizada = await config;
    for (const slug of ["suscripciones", "cobros", "revisiones-de-cobros"]) {
      const coleccion = sanitizada.collections.find((registrada) => registrada.slug === slug);
      expect(coleccion?.admin.baseFilter, `el baseFilter de ${slug}`).toBeTypeOf("function");
      expect(coleccion?.disableBulkEdit, `disableBulkEdit de ${slug}`).toBe(true);
      expect(coleccion?.disableBulkDelete, `disableBulkDelete de ${slug}`).toBe(true);
    }
  });

  it("las seis no bloquean documentos ni editan ni borran en masa", async () => {
    const sanitizada = await config;
    for (const slug of SEIS) {
      const coleccion = sanitizada.collections.find((registrada) => registrada.slug === slug);
      expect(coleccion, slug).toBeDefined();
      expect(coleccion?.lockDocuments, `lockDocuments de ${slug}`).toBe(false);
      expect(coleccion?.disableBulkEdit, `disableBulkEdit de ${slug}`).toBe(true);
      expect(coleccion?.disableBulkDelete, `disableBulkDelete de ${slug}`).toBe(true);
    }
  });

  it("ningún campo de las colecciones del libro lo escribe una persona: el acceso de campo cierra el alta y la edición", async () => {
    // Es la barrera de campo, que no corre con `overrideAccess`: acá se la llama directo, sola, como una persona que lo ve todo.
    const sanitizada = await config;
    const dueno = await crearAdministradorAxs();
    const req = { user: { ...dueno, collection: "usuarios" }, payload } as unknown as PayloadRequest;
    for (const slug of ["suscripciones", "cobros", "avisos-de-pago", "avisos-enviados", "sucesos-pendientes"]) {
      const coleccion = sanitizada.collections.find((registrada) => registrada.slug === slug);
      for (const campo of (coleccion?.fields ?? []) as Array<{ name?: string; access?: Record<string, ((args: never) => unknown) | undefined> }>) {
        // `createdAt` y `updatedAt` los agrega Payload a toda colección.
        if (campo.name === undefined || ["createdAt", "updatedAt", "id"].includes(campo.name)) continue;
        for (const accion of ["create", "update"] as const) {
          const acceso = campo.access?.[accion];
          expect(acceso, `${slug}.${campo.name}.${accion}`).toBeTypeOf("function");
          expect(await acceso?.({ req, doc: {}, data: {}, siblingData: {}, id: 1 } as never), `${slug}.${campo.name}.${accion}`).toBe(false);
        }
      }
    }
    const clientas = sanitizada.collections.find((registrada) => registrada.slug === "clientas");
    const anonimizadaEn = clientas?.fields.find((campo) => "name" in campo && campo.name === "anonimizadaEn") as
      | { access?: Record<string, (args: never) => unknown> }
      | undefined;
    for (const accion of ["create", "update"] as const) {
      expect(await anonimizadaEn?.access?.[accion]?.({ req } as never), `clientas.anonimizadaEn.${accion}`).toBe(false);
    }
  });

  it("editar o borrar en masa por REST se rechaza", async () => {
    const dueno = await crearAdministradorAxs();

    const editada = await pedir("PATCH", `/api/suscripciones?where[estado][equals]=activa`, { como: dueno, json: { monto: 1 } });
    const borrada = await pedir("DELETE", `/api/cobros?where[estado][equals]=pendiente`, { como: dueno });

    expect(editada.status).toBe(403);
    expect(borrada.status).toBe(403);
    expect(await suscripcionGuardada(suscripcionA.id)).toMatchObject({ monto: 29900 });
  });
});
