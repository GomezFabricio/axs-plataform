import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import config from "@payload-config";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import type { Alta, Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearFilaDeAlta,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * La colección `altas` (tarea 5 del proyecto del alta con vista previa, sección 6 del diseño, D59, D64 y D69). Es de plataforma: la
 * lee solo quien tiene `altas.ver` (que exige alcance `todas`) y nadie la escribe por REST ni la borra: las filas las escriben los
 * servicios como sistema. Las tres huellas no salen por REST ni para quien la lee. `clientas.enAlta` y `venciendoDesde` no las
 * escribe ninguna persona. Los datos que se leen se crean en `beforeAll` y ningún test los cambia; los que editan crean los suyos.
 *
 * Las filas se arman con `crearFilaDeAlta`, no con `crearClienta`: esa le da al cliente una cortesía y el alta quedaría «tocada por
 * Axs» (D76).
 */

let payload: Payload;
let clienta: Clienta;
let titular: UsuarioDeTest;
let editora: UsuarioDeTest;
let dueno: UsuarioDeTest;
let quienVeLasAltas: UsuarioDeTest;
let leida: Alta;
let huellaDeLaClaveDeLaLeida: string;

/** Una huella de prueba: 64 caracteres hexadecimales al azar, como las que saca `firma.ts`. */
const huella = (): string => randomBytes(32).toString("hex");

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clienta = await crearClienta({ sinSuscripcion: true });
  titular = await crearDuena(clienta);
  editora = await crearEditora(clienta);
  dueno = await crearAdministradorAxs();
  const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
  quienVeLasAltas = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
  huellaDeLaClaveDeLaLeida = huella();
  leida = await crearFilaDeAlta({
    huellaDeLaClave: huellaDeLaClaveDeLaLeida,
    huellaDelDesafio: huella(),
    huellaDeLaDireccion: huella(),
    correo: "ana@example.com",
  });
});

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

async function guardada(id: number): Promise<Alta> {
  return payload.findByID({ collection: "altas", id, overrideAccess: true, depth: 0 });
}

async function total(): Promise<number> {
  return (await payload.count({ collection: "altas", overrideAccess: true })).totalDocs;
}

/** Cambia una fila como sistema, que es como lo hacen los servicios. */
async function cambiarComoSistema(id: number, data: Partial<Alta>): Promise<Alta> {
  return payload.update({ collection: "altas", id, data, overrideAccess: true, user: ACTOR_DE_SISTEMA, depth: 0 });
}

const ENTRADA = { en: "2027-01-10T15:00:00.000Z", de: "vistaPrevia", a: "pagando", porque: "pidió el pago", quien: "sistema" } as const;

describe("quién lee las altas", () => {
  it("solo quien tiene altas.ver las lee: la Titular, la Editora y sin sesión reciben 403", async () => {
    expect((await pedir("GET", "/api/altas", { como: titular })).status).toBe(403);
    expect((await pedir("GET", "/api/altas", { como: editora })).status).toBe(403);
    expect((await pedir("GET", "/api/altas")).status).toBe(403);
    expect((await pedir("GET", `/api/altas/${leida.id}`, { como: titular })).status).toBe(403);
    expect((await pedir("GET", `/api/altas/${leida.id}`)).status).toBe(403);
  });

  it("por la API local con overrideAccess: false, la Titular y la Editora no leen ninguna", async () => {
    for (const persona of [titular, editora]) {
      await expect(payload.find({ collection: "altas", user: persona, overrideAccess: false })).rejects.toThrow();
      await expect(payload.findByID({ collection: "altas", id: leida.id, user: persona, overrideAccess: false })).rejects.toThrow();
      await expect(payload.count({ collection: "altas", user: persona, overrideAccess: false })).rejects.toThrow();
    }
  });

  it("una persona de Axs con altas.ver pero de alcance asignadas tampoco las lee: el permiso es de plataforma", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["altas.ver"] });
    const acotada = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
    expect((await pedir("GET", "/api/altas", { como: acotada })).status).toBe(403);
    await expect(payload.find({ collection: "altas", user: acotada, overrideAccess: false })).rejects.toThrow();
  });

  it("una persona de Axs sin altas.ver, de alcance todas, recibe 403", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
    const sinPermiso = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
    expect((await pedir("GET", "/api/altas", { como: sinPermiso })).status).toBe(403);
  });

  it("quien tiene altas.ver las lee por REST y por la API local", async () => {
    const respuesta = await pedir("GET", "/api/altas?limit=100", { como: quienVeLasAltas });
    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(docs.map((doc) => doc.id)).toContain(leida.id);

    const local = await payload.findByID({ collection: "altas", id: leida.id, user: quienVeLasAltas, overrideAccess: false, depth: 0 });
    expect(local.referencia).toBe(leida.referencia);
  });

  it("GET /api/altas del REST de Payload responde la lista: ninguna ruta propia tapa ese camino (D69)", async () => {
    const respuesta = await pedir("GET", "/api/altas", { como: dueno });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toMatchObject({ docs: expect.any(Array), totalDocs: expect.any(Number) });
    // La ruta que crea es `POST /api/altas/nueva`: un `route.ts` en la carpeta misma taparía el REST de Payload.
    expect(existsSync(path.join(process.cwd(), "src/app/api/altas/route.ts"))).toBe(false);
  });
});

describe("las huellas no salen por REST", () => {
  it("el Dueño de Axs no lee huellaDeLaClave, huellaDelDesafio ni huellaDeLaDireccion, ni en la lista ni en la ficha (D59)", async () => {
    const lista = (await (await pedir("GET", "/api/altas?limit=100", { como: dueno })).json()) as { docs: Array<Record<string, unknown>> };
    const dePrueba = lista.docs.find((doc) => doc["id"] === leida.id);
    expect(dePrueba, "la fila está en la lista").toBeDefined();
    const ficha = (await (await pedir("GET", `/api/altas/${leida.id}`, { como: dueno })).json()) as Record<string, unknown>;

    for (const doc of [dePrueba!, ficha]) {
      expect(doc["referencia"]).toBe(leida.referencia);
      expect(doc["correo"]).toBe("ana@example.com");
      expect(Object.keys(doc)).not.toContain("huellaDeLaClave");
      expect(Object.keys(doc)).not.toContain("huellaDelDesafio");
      expect(Object.keys(doc)).not.toContain("huellaDeLaDireccion");
    }
  });

  it("tampoco por la API local con overrideAccess: false", async () => {
    const doc = await payload.findByID({ collection: "altas", id: leida.id, user: dueno, overrideAccess: false, depth: 0 });
    expect(doc.referencia).toBe(leida.referencia);
    expect(doc.huellaDeLaClave).toBeUndefined();
    expect(doc.huellaDelDesafio).toBeUndefined();
    expect(doc.huellaDeLaDireccion).toBeUndefined();
    // Con overrideAccess el sistema las lee: así las usan los servicios.
    expect((await guardada(leida.id)).huellaDeLaClave).toBe(huellaDeLaClaveDeLaLeida);
  });

  it("no se pueden usar para buscar: la huella de la clave no sirve de filtro por REST", async () => {
    const respuesta = await pedir("GET", `/api/altas?where[huellaDeLaClave][equals]=${huellaDeLaClaveDeLaLeida}`, { como: dueno });
    if (respuesta.status === 200) {
      const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
      expect(docs.map((doc) => doc.id)).not.toContain(leida.id);
    } else {
      expect([400, 403]).toContain(respuesta.status);
    }
  });
});

describe("quién escribe las altas", () => {
  it("nadie la crea, la cambia ni la borra por REST, tampoco el Dueño de Axs", async () => {
    const antes = await total();
    const datos = { referencia: nuevaReferencia(), origen: "sola", plan: "generico", estado: "vistaPrevia" };

    for (const persona of [dueno, quienVeLasAltas, titular]) {
      expect((await pedir("POST", "/api/altas", { como: persona, json: datos })).status).toBe(403);
      expect((await pedir("PATCH", `/api/altas/${leida.id}`, { como: persona, json: { correo: "otro@example.com" } })).status).toBe(403);
      expect((await pedir("DELETE", `/api/altas/${leida.id}`, { como: persona })).status).toBe(403);
    }
    expect((await pedir("POST", "/api/altas", { json: datos })).status).toBe(403);
    expect(await total()).toBe(antes);
    expect((await guardada(leida.id)).correo).toBe("ana@example.com");
  });

  it("ni por la API local con overrideAccess: false", async () => {
    await expect(
      payload.create({ collection: "altas", data: { referencia: nuevaReferencia(), origen: "sola", plan: "generico", estado: "vistaPrevia" }, user: dueno, overrideAccess: false }),
    ).rejects.toThrow();
    await expect(payload.update({ collection: "altas", id: leida.id, data: { correo: "otro@example.com" }, user: dueno, overrideAccess: false })).rejects.toThrow();
    await expect(payload.delete({ collection: "altas", id: leida.id, user: dueno, overrideAccess: false })).rejects.toThrow();
  });

  it("con overrideAccess, una persona tampoco escribe una alta: solo el sistema", async () => {
    const mensaje = "Las altas las escribe solo el sistema.";
    expect(
      await mensajeDe(payload.create({ collection: "altas", data: { referencia: nuevaReferencia(), origen: "sola", plan: "generico", estado: "vistaPrevia" }, user: dueno, overrideAccess: true })),
    ).toContain(mensaje);
    expect(await mensajeDe(payload.update({ collection: "altas", id: leida.id, data: { correo: "otro@example.com" }, user: dueno, overrideAccess: true }))).toContain(mensaje);
    expect((await guardada(leida.id)).correo).toBe("ana@example.com");
  });

  it("cada campo tiene cerrada la escritura por su acceso de campo: la segunda barrera, además de la de la colección", async () => {
    const sanitizada = await config;
    const coleccion = sanitizada.collections.find((candidata) => candidata.slug === "altas");
    expect(coleccion, "la colección altas está registrada").toBeDefined();
    // `createdAt` y `updatedAt` son del propio Payload y no se escriben a mano.
    const propios = coleccion!.fields.filter((campo) => "name" in campo && campo.name !== "createdAt" && campo.name !== "updatedAt");
    expect(propios.length).toBeGreaterThan(25);
    for (const campo of propios) {
      const acceso = (campo as { access?: { create?: () => unknown; update?: () => unknown } }).access;
      expect(acceso?.create?.(), `${"name" in campo ? campo.name : ""} al crear`).toBe(false);
      expect(acceso?.update?.(), `${"name" in campo ? campo.name : ""} al editar`).toBe(false);
    }
  });

  it("el sistema la crea y la cambia, y la referencia sale sola con su forma de 24 caracteres", async () => {
    const creada = await payload.create({
      collection: "altas",
      data: { origen: "sola", plan: "generico", estado: "vistaPrevia" } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    expect(creada.referencia).toMatch(/^[a-z2-7]{24}$/);
    const cambiada = await cambiarComoSistema(creada.id, { nombre: "Lucía" });
    expect(cambiada.nombre).toBe("Lucía");
  });

  it("la referencia no tiene otra forma", async () => {
    expect(await mensajeDe(crearFilaDeAlta({ referencia: "corta" }))).toContain("La referencia son 24 caracteres al azar.");
  });

  it("una alta no cambia de referencia, de origen ni de plan", async () => {
    const alta = await crearFilaDeAlta();
    for (const cambio of [{ referencia: nuevaReferencia() }, { origen: "axs" }, { plan: "aMedida" }] as const) {
      expect(await mensajeDe(cambiarComoSistema(alta.id, cambio)), JSON.stringify(cambio)).toContain("Un alta no cambia de referencia, de origen ni de plan.");
    }
    // Pasar el mismo valor no es un cambio.
    await expect(cambiarComoSistema(alta.id, { referencia: alta.referencia, origen: "sola", plan: "generico" })).resolves.toBeDefined();
  });

  it("el correo se guarda recortado y en minúsculas", async () => {
    const alta = await crearFilaDeAlta({ correo: "  Ana.Gómez@Example.COM " });
    expect(alta.correo).toBe("ana.gómez@example.com");
    expect((await cambiarComoSistema(alta.id, { correo: "BETO@Example.com" })).correo).toBe("beto@example.com");
  });

  it("los enumerados no aceptan otro valor: el estado, el origen, el plan, el rubro, el envío de los accesos y los colores", async () => {
    for (const data of [
      { estado: "inventado" },
      { origen: "inventado" },
      { plan: "inventado" },
      { rubro: "restaurantes" },
      { accesos: { envio: "inventado" } },
      { saltadaPorque: "inventado" },
      { colores: ["magenta"] },
    ]) {
      expect(await mensajeDe(crearFilaDeAlta(data as never)), JSON.stringify(data)).not.toBe("no se rechazó");
    }
  });

  it("guarda lo que contestó la persona y lo que sigue al pago", async () => {
    const alta = await crearFilaDeAlta({
      nombre: "Lucía",
      marca: "Perfumería Acosta",
      colores: ["rosa", "azul"],
      prefiereOscuro: true,
      whatsapp: "3704123456",
      condiciones: { aceptadasEn: "2027-01-10T15:00:00.000Z", version: "a1b2c3d4e5f6" },
      accesos: { envio: "pendiente", intentos: 0 },
      intentosDePago: 1,
      transferenciaRechazada: { avisadaEn: "2027-01-10T16:00:00.000Z" },
      saltadaPorque: "tocadaPorAxs",
      venciendoDesde: "2027-01-11T10:00:00.000Z",
    });
    const leidaDeNuevo = await guardada(alta.id);
    expect(leidaDeNuevo).toMatchObject({
      nombre: "Lucía",
      marca: "Perfumería Acosta",
      colores: ["rosa", "azul"],
      prefiereOscuro: true,
      accesos: { envio: "pendiente", intentos: 0 },
      intentosDePago: 1,
      saltadaPorque: "tocadaPorAxs",
    });
    expect(leidaDeNuevo.condiciones?.version).toBe("a1b2c3d4e5f6");
    expect(leidaDeNuevo.venciendoDesde).toBe("2027-01-11T10:00:00.000Z");
  });

  it("el mensaje de una consulta y su rubro libre tienen tope", async () => {
    expect(await mensajeDe(crearFilaDeAlta({ plan: "aMedida", estado: "consulta", mensaje: "a".repeat(1001) }))).not.toBe("no se rechazó");
    expect(await mensajeDe(crearFilaDeAlta({ plan: "aMedida", estado: "consulta", rubroLibre: "a".repeat(61) }))).not.toBe("no se rechazó");
    const alta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta", mensaje: "a".repeat(1000), rubroLibre: "b".repeat(60) });
    expect((await guardada(alta.id)).mensaje).toHaveLength(1000);
  });
});

describe("ni clientas.enAlta ni venciendoDesde los escribe una persona", () => {
  it("clientas.enAlta nace en falso y el sistema la fija", async () => {
    const nueva = await crearClienta({ sinSuscripcion: true });
    expect(nueva.enAlta).toBeFalsy();
    const fijada = await payload.update({ collection: "clientas", id: nueva.id, data: { enAlta: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA, depth: 0 });
    expect(fijada.enAlta).toBe(true);
  });

  it("ninguna persona la escribe por REST, tampoco el Dueño de Axs, que sí edita clientes", async () => {
    const otra = await crearClienta({ sinSuscripcion: true });
    const respuesta = await pedir("PATCH", `/api/clientas/${otra.id}`, { como: dueno, json: { nombre: "Cambiado", enAlta: true } });
    expect(respuesta.status).toBe(200);
    const guardadaOtra = await payload.findByID({ collection: "clientas", id: otra.id, overrideAccess: true, depth: 0 });
    expect(guardadaOtra.nombre).toBe("Cambiado");
    expect(guardadaOtra.enAlta).toBeFalsy();

    const alCrear = await pedir("POST", "/api/clientas", { como: dueno, json: { nombre: "Nueva", slug: `nueva-${Date.now()}`, maximoDePersonas: 1, enAlta: true } });
    expect(alCrear.status).toBe(201);
    const { doc } = (await alCrear.json()) as { doc: { id: number; enAlta?: boolean } };
    expect(doc.enAlta).toBeFalsy();
  });

  it("con overrideAccess, una persona tampoco la fija: solo el sistema", async () => {
    const otra = await crearClienta({ sinSuscripcion: true });
    expect(
      await mensajeDe(payload.update({ collection: "clientas", id: otra.id, data: { enAlta: true }, user: dueno, overrideAccess: true })),
    ).toContain("La marca de un cliente en alta la fija solo el sistema.");
    expect((await payload.findByID({ collection: "clientas", id: otra.id, overrideAccess: true, depth: 0 })).enAlta).toBeFalsy();
    // Pasar el valor que ya tiene no es un cambio.
    await expect(payload.update({ collection: "clientas", id: otra.id, data: { enAlta: false }, user: dueno, overrideAccess: true })).resolves.toBeDefined();
  });

  it("venciendoDesde: ninguna persona la escribe, ni por REST ni con overrideAccess", async () => {
    const alta = await crearFilaDeAlta();
    expect((await pedir("PATCH", `/api/altas/${alta.id}`, { como: dueno, json: { venciendoDesde: "2027-01-11T10:00:00.000Z" } })).status).toBe(403);
    expect(await mensajeDe(payload.update({ collection: "altas", id: alta.id, data: { venciendoDesde: "2027-01-11T10:00:00.000Z" }, user: dueno, overrideAccess: true }))).toContain(
      "Las altas las escribe solo el sistema.",
    );
    expect((await guardada(alta.id)).venciendoDesde).toBeFalsy();
    expect((await cambiarComoSistema(alta.id, { venciendoDesde: "2027-01-11T10:00:00.000Z" })).venciendoDesde).toBe("2027-01-11T10:00:00.000Z");
  });
});

describe("las claves únicas", () => {
  it("dos altas con la misma huella de desafío no se guardan: un desafío vale una vez", async () => {
    const repetida = huella();
    await crearFilaDeAlta({ huellaDelDesafio: repetida });
    const antes = await total();
    await expect(crearFilaDeAlta({ huellaDelDesafio: repetida })).rejects.toThrow();
    expect(await total()).toBe(antes);
  });

  it("dos altas con la misma huella de la clave o la misma referencia tampoco", async () => {
    const clave = huella();
    const alta = await crearFilaDeAlta({ huellaDeLaClave: clave });
    await expect(crearFilaDeAlta({ huellaDeLaClave: clave })).rejects.toThrow();
    await expect(crearFilaDeAlta({ referencia: alta.referencia })).rejects.toThrow();
  });

  it("sin huella de la clave ni del desafío caben todas las que se quiera (una consulta no tiene clave, una de Axs no tiene desafío)", async () => {
    const primera = await crearFilaDeAlta();
    const segunda = await crearFilaDeAlta();
    expect([primera.huellaDeLaClave ?? null, segunda.huellaDeLaClave ?? null]).toEqual([null, null]);
    expect(primera.id).not.toBe(segunda.id);
  });

  it("la huella de la dirección se repite: es la del límite diario", async () => {
    const direccion = huella();
    await crearFilaDeAlta({ huellaDeLaDireccion: direccion });
    await expect(crearFilaDeAlta({ huellaDeLaDireccion: direccion })).resolves.toBeDefined();
  });
});

describe("el historial", () => {
  it("el historial no se reescribe: se agrega, pero no se quita ni se cambia una entrada", async () => {
    const alta = await crearFilaDeAlta({ historial: [ENTRADA] });
    const mensaje = "El historial solo se agrega: no se quita ni se cambia una entrada.";

    expect(await mensajeDe(cambiarComoSistema(alta.id, { historial: [] })), "vaciarlo").toContain(mensaje);
    expect(await mensajeDe(cambiarComoSistema(alta.id, { historial: [{ ...ENTRADA, porque: "otra cosa" }] })), "cambiar una entrada").toContain(mensaje);
    expect(await mensajeDe(cambiarComoSistema(alta.id, { historial: [{ ...ENTRADA, a: "pagada" }, ENTRADA] })), "cambiar el orden").toContain(mensaje);
    expect((await guardada(alta.id)).historial).toHaveLength(1);

    const agregada = { en: "2027-01-10T16:00:00.000Z", de: "pagando", a: "pagada", porque: "entró el pago", quien: "sistema" } as const;
    await cambiarComoSistema(alta.id, { historial: [ENTRADA, agregada] });
    expect((await guardada(alta.id)).historial).toHaveLength(2);
  });

  it("un cambio que no menciona el historial lo deja como estaba", async () => {
    const alta = await crearFilaDeAlta({ historial: [ENTRADA] });
    await cambiarComoSistema(alta.id, { nombre: "Lucía" });
    expect((await guardada(alta.id)).historial).toHaveLength(1);
  });
});

describe("las transiciones del estado", () => {
  it("de pagada no se vuelve a vistaPrevia", async () => {
    const alta = await crearFilaDeAlta({ estado: "pagada" });
    expect(await mensajeDe(cambiarComoSistema(alta.id, { estado: "vistaPrevia" }))).toContain("Un alta en «pagada» no pasa a «vistaPrevia».");
    expect((await guardada(alta.id)).estado).toBe("pagada");
  });

  it("de consulta no se pasa a pagando", async () => {
    const alta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta" });
    expect(await mensajeDe(cambiarComoSistema(alta.id, { estado: "pagando" }))).toContain("Un alta en «consulta» no pasa a «pagando».");
  });

  it("de vencida no se vuelve a vistaPrevia", async () => {
    const alta = await crearFilaDeAlta({ estado: "vencida" });
    expect(await mensajeDe(cambiarComoSistema(alta.id, { estado: "vistaPrevia" }))).toContain("Un alta en «vencida» no pasa a «vistaPrevia».");
  });

  it("las transiciones que están pasan, una tras otra, y el estado queda guardado", async () => {
    const alta = await crearFilaDeAlta();
    expect((await cambiarComoSistema(alta.id, { estado: "pagando" })).estado).toBe("pagando");
    expect((await cambiarComoSistema(alta.id, { estado: "pagada" })).estado).toBe("pagada");
    const consulta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta" });
    expect((await cambiarComoSistema(consulta.id, { estado: "contactada" })).estado).toBe("contactada");
  });

  it("repetir el estado que ya tiene, junto con otros cambios, no es una transición", async () => {
    const alta = await crearFilaDeAlta({ estado: "pagada" });
    const cambiada = await cambiarComoSistema(alta.id, { estado: "pagada", nombre: "Lucía" });
    expect(cambiada.nombre).toBe("Lucía");
  });

  it("al crear, el estado inicial no pasa por las transiciones: una alta nace en el estado que le da quien la arma", async () => {
    expect((await crearFilaDeAlta({ estado: "consulta", plan: "aMedida" })).estado).toBe("consulta");
  });
});

describe("el borrado", () => {
  it("el sistema borra una consulta, y eso es lo único que se borra (`altas:avanzar` las limpia a los 180 días)", async () => {
    const consulta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta" });
    await payload.delete({ collection: "altas", id: consulta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect(await payload.count({ collection: "altas", where: { id: { equals: consulta.id } }, overrideAccess: true })).toMatchObject({ totalDocs: 0 });
  });

  it("una alta genérica no se borra, ni siquiera el sistema: se vence y queda para el embudo", async () => {
    const alta = await crearFilaDeAlta();
    expect(await mensajeDe(payload.delete({ collection: "altas", id: alta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }))).toContain(
      "Solo se borran las consultas viejas.",
    );
    expect(await guardada(alta.id)).toBeDefined();
  });

  it("una persona no borra ni una consulta, aunque salte el acceso", async () => {
    const consulta = await crearFilaDeAlta({ plan: "aMedida", estado: "consulta" });
    expect(await mensajeDe(payload.delete({ collection: "altas", id: consulta.id, overrideAccess: true, user: dueno }))).toContain(
      "Las altas las borra solo el sistema.",
    );
    expect(await guardada(consulta.id)).toBeDefined();
  });
});

describe("la configuración de la colección", () => {
  it("sin bloqueo de documentos ni edición o borrado en lote, y con la interfaz Alta", async () => {
    const sanitizada = await config;
    const coleccion = sanitizada.collections.find((candidata) => candidata.slug === "altas");
    expect(coleccion).toBeDefined();
    expect(coleccion!.lockDocuments).toBe(false);
    expect(coleccion!.disableBulkEdit).toBe(true);
    expect(coleccion!.disableBulkDelete).toBe(true);
    expect(coleccion!.typescript?.interface).toBe("Alta");
  });

  it("el acceso de la colección cierra crear, editar y borrar para toda persona, y deja la lectura a una regla", async () => {
    const sanitizada = await config;
    const coleccion = sanitizada.collections.find((candidata) => candidata.slug === "altas")!;
    const acceso = coleccion.access as unknown as Record<string, (argumentos: unknown) => unknown>;
    const comoElDueno = { req: { user: { ...dueno, collection: "usuarios" }, payload } };
    // Las tres barreras (el acceso, el de campo y el hook) se prueban por separado: un REST rechazado no dice cuál de las tres fue.
    for (const accion of ["create", "update", "delete"] as const) {
      expect(await acceso[accion]!(comoElDueno), accion).toBe(false);
    }
    expect(acceso["read"], "read es una regla, no un valor fijo").toBeTypeOf("function");
  });

  it("las tres huellas tienen lectura cerrada, por campo", async () => {
    const sanitizada = await config;
    const coleccion = sanitizada.collections.find((candidata) => candidata.slug === "altas")!;
    for (const nombre of ["huellaDeLaClave", "huellaDelDesafio", "huellaDeLaDireccion"]) {
      const campo = coleccion.fields.find((candidato) => "name" in candidato && candidato.name === nombre);
      expect(campo, nombre).toBeDefined();
      const lectura = (campo as { access?: { read?: () => unknown } }).access?.read;
      expect(lectura, `${nombre} tiene regla de lectura`).toBeTypeOf("function");
      expect(lectura!(), nombre).toBe(false);
    }
  });
});
