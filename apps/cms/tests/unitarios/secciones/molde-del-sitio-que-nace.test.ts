import type { PayloadRequest } from "payload";
import { describe, expect, it } from "vitest";
import { conElMoldeDelSitioQueNace, moldeDelSitioQueNace } from "@/secciones/moldeDelSitioQueNace";

/**
 * El molde que el hook de la plantilla le anota a la petición mientras crea los productos de ejemplo de un sitio que todavía no está en
 * la base (diseño del molde de comercios, 5.4). Es el único lugar donde una regla de `productos` no lee el molde de la base: solo cuenta
 * para el cliente del sitio que nace y solo mientras dura la creación.
 */

function peticion(context?: Record<string, unknown>): PayloadRequest {
  return { context } as unknown as PayloadRequest;
}

describe("el molde del sitio que nace", () => {
  it("sin anotar nada no hay molde: el molde sale de la base", () => {
    expect(moldeDelSitioQueNace(peticion(), 7)).toBeUndefined();
    expect(moldeDelSitioQueNace(peticion({}), 7)).toBeUndefined();
  });

  it("dentro de la acción cuenta para el cliente del sitio y para ningún otro", async () => {
    const req = peticion({});
    await conElMoldeDelSitioQueNace(req, 7, "comercios", async () => {
      expect(moldeDelSitioQueNace(req, 7)).toEqual({ molde: "comercios" });
      expect(moldeDelSitioQueNace(req, 8)).toBeUndefined();
    });
  });

  it("al terminar se saca, también si la acción falla, y lo demás del contexto queda", async () => {
    const req = peticion({ otro: 1 });
    await conElMoldeDelSitioQueNace(req, 7, "comercios", async () => {
      // `create` reemplaza el objeto del contexto por una copia: la clave se saca de la que haya quedado.
      req.context = { ...req.context, copiado: true };
    });
    expect(moldeDelSitioQueNace(req, 7)).toBeUndefined();
    expect(req.context).toEqual({ otro: 1, copiado: true });

    await expect(conElMoldeDelSitioQueNace(req, 7, "comercios", () => Promise.reject(new Error("falló")))).rejects.toThrow("falló");
    expect(moldeDelSitioQueNace(req, 7)).toBeUndefined();
  });

  it("un valor que no es el que anota el hook no cuenta", () => {
    for (const valor of ["comercios", null, { molde: "comercios" }, { clienta: "7", molde: "comercios" }, { clienta: 7 }]) {
      expect(moldeDelSitioQueNace(peticion({ moldeDelSitioQueNace: valor }), 7), JSON.stringify(valor)).toBeUndefined();
    }
  });
});
