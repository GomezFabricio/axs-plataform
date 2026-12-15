import { ValidationError, createLocalReq } from "payload";
import { describe, expect, it } from "vitest";
import { crearClienta, crearDuena, obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * La marca del primer usuario (regla 11) vale para esa alta y nada más. Este archivo empieza con la
 * base vacía, como `primer-registro.test.ts`: lo necesita para que haya un primer registro.
 */

describe("después del primer registro, la misma petición", () => {
  it("juzga la alta siguiente como cualquier otra: el tope vale", async () => {
    const payload = await obtenerPayloadDeTest();
    expect((await payload.count({ collection: "usuarios", overrideAccess: true })).totalDocs).toBe(0);
    const req = await createLocalReq({}, payload);
    await payload.create({
      collection: "usuarios",
      data: { email: "primera-de-dos@prueba.test", password: "clave-de-prueba-2026" } as never,
      overrideAccess: true,
      req,
    });
    const clienta = await crearClienta();
    const duena = await crearDuena(clienta);

    // La misma petición, ahora con una persona: su alta pasa por las reglas 3 y 10.
    req.user = { ...duena, collection: "usuarios" } as never;
    const error = await payload
      .create({
        collection: "usuarios",
        data: {
          email: "segunda-de-dos@prueba.test",
          password: "clave-de-prueba-2026",
          tipo: "clienta",
          alcance: "asignadas",
          clientas: [clienta.id],
        } as never,
        overrideAccess: true,
        req,
      })
      .then(
        () => undefined,
        (causa: unknown) => causa,
      );

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).data.errors.map((campo) => campo.message)).toEqual([
      `El cliente ${clienta.nombre} ya tiene la persona que incluye su plan.`,
    ]);
    const { totalDocs } = await payload.count({
      collection: "usuarios",
      where: { email: { equals: "segunda-de-dos@prueba.test" } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
  });
});
