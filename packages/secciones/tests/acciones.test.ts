import type { Ajustes } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { enlaceDeAccion } from "../src/acciones";

const AJUSTES: Pick<Ajustes, "datosDeContacto"> = {
  datosDeContacto: { whatsapp: "+54 9 370 400-0000", ubicacion: "Formosa, Argentina", localidad: "Formosa", codigoDePais: "AR" },
};

describe("enlaceDeAccion", () => {
  it("WhatsApp arma el enlace con solo dígitos", () => {
    expect(enlaceDeAccion({ tipo: "whatsapp", mensaje: null }, AJUSTES)).toEqual({
      href: "https://wa.me/5493704000000",
      abreEnOtraPestana: true,
    });
  });

  it("con mensaje lo codifica", () => {
    const { href } = enlaceDeAccion({ tipo: "whatsapp", mensaje: "Hola, quiero más info & precios" }, AJUSTES);

    expect(href).toBe("https://wa.me/5493704000000?text=Hola%2C%20quiero%20m%C3%A1s%20info%20%26%20precios");
  });

  it("una sección lleva a su ancla sin prefijo", () => {
    expect(enlaceDeAccion({ tipo: "seccion", destino: "sabrinaPilares" }, AJUSTES)).toEqual({
      href: "#pilares",
      abreEnOtraPestana: false,
    });
    expect(enlaceDeAccion({ tipo: "seccion", destino: "contacto" }, AJUSTES).href).toBe("#contacto");
  });

  it("un enlace se abre en otra pestaña", () => {
    expect(enlaceDeAccion({ tipo: "enlace", url: "https://instagram.com/sabrinabaezj" }, AJUSTES)).toEqual({
      href: "https://instagram.com/sabrinabaezj",
      abreEnOtraPestana: true,
    });
  });
});
