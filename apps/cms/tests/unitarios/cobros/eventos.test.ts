import { commitTransaction, initTransaction, killTransaction } from "payload";
import type { Payload } from "payload";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ESPERA_INICIAL_DE_UN_SUCESO_MS, INTENTOS_DE_UN_SUCESO, alSuceder, anotarSuceso, entregarSucesos, olvidarOyentes } from "@/cobros/eventos";
import type { SucesoDeCobro } from "@/cobros/eventos";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { dependenciasDePrueba } from "../../soporte/cobros";
import { crearClienta, crearEditora, crearSuscripcion, obtenerPayloadDeTest, peticionDe, peticionDeSistema } from "../../soporte/fabricas";

/**
 * Los sucesos de cobro (diseño de suscripciones y cobros, sección 19, D53): se anotan en la misma transacción que el cambio y se
 * entregan después, al menos una vez. Cada test crea su clienta y su suscripción y mira solo las filas de ella.
 */

async function clientaConSuscripcion() {
  const clienta = await crearClienta({ sinSuscripcion: true });
  const suscripcion = await crearSuscripcion(clienta);
  return { clienta, suscripcion };
}

function activada(clientaId: number, suscripcionId: number): SucesoDeCobro {
  return { tipo: "suscripcionActivada", clientaId, suscripcionId, primeraVez: true };
}

async function filasDe(payload: Payload, clientaId: number) {
  const { docs } = await payload.find({
    collection: "sucesos-pendientes",
    where: { clienta: { equals: clientaId } },
    sort: "id",
    depth: 0,
    pagination: false,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return docs;
}

/**
 * `entregarSucesos` entrega todo lo pendiente de la base: cada test parte de una bandeja vacía y sin oyentes. Las filas se quitan
 * directo de la base, sin hooks: por la API un suceso no se borra.
 */
beforeEach(async () => {
  olvidarOyentes();
  const payload = await obtenerPayloadDeTest();
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
});
afterEach(() => olvidarOyentes());

describe("anotar un suceso", () => {
  it("escribe la fila con su clienta, su suscripción, el suceso entero y sin entregar", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba({ ahora: "2027-03-10T21:30:00-03:00" });

    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    const [fila, ...otras] = await filasDe(payload, clienta.id);
    expect(otras).toEqual([]);
    expect(fila).toMatchObject({
      tipo: "suscripcionActivada",
      clienta: clienta.id,
      suscripcion: suscripcion.id,
      datos: { tipo: "suscripcionActivada", clientaId: clienta.id, suscripcionId: suscripcion.id, primeraVez: true },
      intentos: 0,
    });
    expect(fila?.entregadoEn ?? null).toBeNull();
    expect(fila?.creadoEn).toBe("2027-03-11T00:30:00.000Z");
  });

  it("un suceso no queda si la transacción se deshizo", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const req = await peticionDeSistema();
    await initTransaction(req);
    await anotarSuceso(req, activada(clienta.id, suscripcion.id));
    await killTransaction(req);

    expect(await filasDe(payload, clienta.id)).toEqual([]);
  });

  it("lo escribe como sistema aunque quien opera sea una persona sin permiso, y su petición sigue siendo de ella", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const editora = await crearEditora(clienta);
    const req = await peticionDe(editora);
    await anotarSuceso(req, {
      tipo: "suscripcionPausada",
      clientaId: clienta.id,
      suscripcionId: suscripcion.id,
      periodo: "2027-03-10T18:00:00.000Z",
      conservadoHasta: "2027-05-17T02:59:59.999Z",
    });
    expect((await filasDe(payload, clienta.id))[0]?.tipo).toBe("suscripcionPausada");
    expect((req.user as { id?: number } | null)?.id).toBe(editora.id);
  });

  it("no se entrega antes de confirmar: con la transacción de la anotación abierta no se entrega nada, y confirmada, sí", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    const vistos: string[] = [];
    alSuceder(async (suceso) => {
      vistos.push(suceso.tipo);
    });

    const req = await peticionDeSistema();
    await initTransaction(req);
    await anotarSuceso(req, activada(clienta.id, suscripcion.id), deps.reloj);
    // Anotado, sin confirmar: nadie lo oyó y la entrega no lo ve.
    expect(vistos).toEqual([]);
    expect(await entregarSucesos(payload, deps)).toBe(0);
    expect(vistos).toEqual([]);

    await commitTransaction(req);
    expect(await entregarSucesos(payload, deps)).toBe(1);
    expect(vistos).toEqual(["suscripcionActivada"]);
  });
});

describe("entregar los sucesos", () => {
  it("corre cada oyente con el suceso y una petición de sistema, y marca la fila entregada", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba({ ahora: "2027-03-10T21:30:00-03:00" });
    const vistos: Array<{ suceso: SucesoDeCobro; usuario: unknown }> = [];
    alSuceder(async (suceso, req) => {
      vistos.push({ suceso, usuario: req.user });
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    expect(await entregarSucesos(payload, deps)).toBe(1);

    expect(vistos).toEqual([{ suceso: activada(clienta.id, suscripcion.id), usuario: ACTOR_DE_SISTEMA }]);
    expect((await filasDe(payload, clienta.id))[0]?.entregadoEn).toBe("2027-03-11T00:30:00.000Z");
  });

  it("un suceso entregado no se entrega otra vez", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let veces = 0;
    alSuceder(async () => {
      veces += 1;
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    await entregarSucesos(payload, deps);
    await entregarSucesos(payload, deps);

    expect(veces).toBe(1);
  });

  it("un suceso anotado y no entregado (el proceso «muere»: la entrega no se llama) se entrega en la corrida siguiente", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    const vistos: string[] = [];
    alSuceder(async (suceso) => {
      vistos.push(suceso.tipo);
    });

    // Se confirma la anotación y el proceso muere antes de entregar.
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);
    expect(vistos).toEqual([]);
    expect((await filasDe(payload, clienta.id))[0]?.entregadoEn ?? null).toBeNull();

    // La corrida siguiente (la conciliación) lo entrega.
    await entregarSucesos(payload, deps);
    expect(vistos).toEqual(["suscripcionActivada"]);
  });

  it("un oyente que falla no impide los otros: la fila queda sin entregar con un intento más y su error", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    const corrieron: string[] = [];
    alSuceder(async () => {
      corrieron.push("primero");
      throw new Error("el primero se cayó");
    });
    alSuceder(async () => {
      corrieron.push("segundo");
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    await entregarSucesos(payload, deps);

    expect(corrieron).toEqual(["primero", "segundo"]);
    const fila = (await filasDe(payload, clienta.id))[0];
    expect(fila?.entregadoEn ?? null).toBeNull();
    expect(fila?.intentos).toBe(1);
    expect(fila?.ultimoError).toBe("el primero se cayó");
  });

  it("una fila que falló se vuelve a entregar y, si entonces todos terminan, queda entregada", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let falla = true;
    alSuceder(async () => {
      if (falla) throw new Error("todavía no");
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    await entregarSucesos(payload, deps);
    expect((await filasDe(payload, clienta.id))[0]?.intentos).toBe(1);

    falla = false;
    deps.reloj.avanzar(ESPERA_INICIAL_DE_UN_SUCESO_MS);
    await entregarSucesos(payload, deps);
    const fila = (await filasDe(payload, clienta.id))[0];
    expect(fila?.entregadoEn).toBeTruthy();
    expect(fila?.intentos).toBe(1);
  });

  it("después de fallar espera cada vez más antes de volver a probar: 5, 10, 20 y 40 minutos desde que se anotó, contados juntos", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let llamadas = 0;
    alSuceder(async () => {
      llamadas += 1;
      throw new Error("el correo no anda");
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);
    const minuto = 60_000;

    // Minutos desde que se anotó en que se vuelve a probar (después del primero, inmediato): 5, 15, 35 y 75.
    const intentosEn: number[] = [];
    for (let minutos = 0; minutos <= 120; minutos += 1) {
      const antes = llamadas;
      await entregarSucesos(payload, deps);
      if (llamadas > antes) intentosEn.push(minutos);
      deps.reloj.avanzar(minuto);
    }

    expect(intentosEn).toEqual([0, 5, 15, 35, 75]);
  });

  it("al quinto intento fallido deja de probar: la fila queda sin entregar, con sus intentos y su error, para que la vea Axs", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let llamadas = 0;
    alSuceder(async () => {
      llamadas += 1;
      throw new Error("la clienta ya no existe");
    });
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    for (let vuelta = 0; vuelta < 10; vuelta += 1) {
      await entregarSucesos(payload, deps);
      deps.reloj.avanzar(24 * 60 * 60_000);
    }

    expect(llamadas).toBe(INTENTOS_DE_UN_SUCESO);
    const fila = (await filasDe(payload, clienta.id))[0];
    expect(fila).toMatchObject({ intentos: 5, ultimoError: "la clienta ya no existe" });
    expect(fila?.entregadoEn ?? null).toBeNull();
  });

  it("sin ningún oyente registrado la fila queda pendiente: no se pierde un suceso por no haber quién lo escuche", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    await entregarSucesos(payload, deps);
    expect((await filasDe(payload, clienta.id))[0]?.entregadoEn ?? null).toBeNull();

    let visto = false;
    alSuceder(async () => {
      visto = true;
    });
    await entregarSucesos(payload, deps);
    expect(visto).toBe(true);
  });

  it("un rechazo de transferencia de un cobro sin suscripción se anota sin ella y se entrega con su cobro (D81)", async () => {
    const payload = await obtenerPayloadDeTest();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const deps = dependenciasDePrueba();
    const recibidos: SucesoDeCobro[] = [];
    alSuceder(async (suceso) => {
      recibidos.push(suceso);
    });
    const rechazo: SucesoDeCobro = { tipo: "transferenciaRechazada", clientaId: clienta.id, suscripcionId: null, cobroId: 4321 };

    await anotarSuceso(await peticionDeSistema(), rechazo, deps.reloj);
    expect(await entregarSucesos(payload, deps)).toBe(1);

    expect(recibidos).toEqual([rechazo]);
    const [fila] = await filasDe(payload, clienta.id);
    expect(fila).toMatchObject({ tipo: "transferenciaRechazada", suscripcion: null, intentos: 0 });
    expect(fila?.entregadoEn).toBeTruthy();
  });

  it("registrar el mismo oyente dos veces lo corre una vez por suceso", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let vistos = 0;
    const oyente = async (): Promise<void> => {
      vistos += 1;
    };
    alSuceder(oyente);
    alSuceder(oyente);
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);

    await entregarSucesos(payload, deps);
    expect(vistos).toBe(1);
  });

  it("los sucesos de los correos (tarea 17) se guardan y se entregan con todos sus campos", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    const base = { clientaId: clienta.id, suscripcionId: suscripcion.id };
    const sucesos: SucesoDeCobro[] = [
      { tipo: "pagoAprobado", ...base, cobroId: 11 },
      { tipo: "cobroRechazado", ...base, cobroId: 12, periodo: "2027-03-10T18:00:00.000Z", finDeLaGracia: "2027-03-18T02:59:59.999Z" },
      { tipo: "transferenciaInformada", ...base, suscripcionId: null, cobroId: 13 },
      { tipo: "renovacionPedida", ...base, cobroId: 14 },
      { tipo: "suscripcionEnGracia", ...base, periodo: "2027-03-10T18:00:00.000Z", finDeLaGracia: "2027-03-18T02:59:59.999Z" },
      { tipo: "suscripcionPausada", ...base, periodo: "2027-03-10T18:00:00.000Z", conservadoHasta: "2027-05-17T02:59:59.999Z" },
      { tipo: "suscripcionDadaDeBaja", ...base, causa: "arrepentimiento" },
      { tipo: "bajaPedida", ...base, terminaEn: "2027-03-10T18:00:00.000Z" },
      { tipo: "borradoProximo", ...base, seBorraDesde: "2027-05-16T02:59:59.999Z" },
    ];
    const vistos: SucesoDeCobro[] = [];
    alSuceder(async (suceso) => {
      vistos.push(suceso);
    });
    for (const suceso of sucesos) await anotarSuceso(await peticionDeSistema(), suceso, deps.reloj);
    // Uno al que le falta un campo de su tipo, o con una causa que no existe, no se entiende: no se entrega.
    await anotarSuceso(await peticionDeSistema(), { tipo: "borradoProximo", ...base } as unknown as SucesoDeCobro, deps.reloj);
    await anotarSuceso(await peticionDeSistema(), { tipo: "suscripcionDadaDeBaja", ...base, causa: "arrepentimiento!" } as unknown as SucesoDeCobro, deps.reloj);

    expect(await entregarSucesos(payload, deps)).toBe(sucesos.length);
    expect(vistos).toEqual(sucesos);
    expect((await filasDe(payload, clienta.id)).filter((fila) => fila.entregadoEn == null).map((fila) => fila.ultimoError)).toEqual([
      "El suceso guardado no se entiende.",
      "El suceso guardado no se entiende.",
    ]);
  });

  it("devuelve cuántas filas entregó", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    alSuceder(async () => undefined);
    await anotarSuceso(await peticionDeSistema(), activada(clienta.id, suscripcion.id), deps.reloj);
    await anotarSuceso(await peticionDeSistema(), { tipo: "suscripcionDadaDeBaja", clientaId: clienta.id, suscripcionId: suscripcion.id, causa: "baja" }, deps.reloj);
    expect(await entregarSucesos(payload, deps)).toBe(2);
  });

  it("una fila cuyo contenido no se entiende no se entrega a nadie y anota su error", async () => {
    const payload = await obtenerPayloadDeTest();
    const { clienta, suscripcion } = await clientaConSuscripcion();
    const deps = dependenciasDePrueba();
    let visto = false;
    alSuceder(async () => {
      visto = true;
    });
    await payload.create({
      collection: "sucesos-pendientes",
      data: { tipo: "algoRaro", clienta: clienta.id, suscripcion: suscripcion.id, datos: { tipo: "algoRaro" }, creadoEn: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await entregarSucesos(payload, deps);

    expect(visto).toBe(false);
    const fila = (await filasDe(payload, clienta.id))[0];
    expect(fila?.entregadoEn ?? null).toBeNull();
    expect(fila?.intentos).toBe(1);
    expect(fila?.ultimoError).toBeTruthy();
  });
});
