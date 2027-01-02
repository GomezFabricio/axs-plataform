import type { Ajustes } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { accionDeConsulta, atributosDeAccion, enlaceDeAccion, iconoDeAccion, mensajeDeConsultaPara } from "../src/acciones";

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

describe("atributos de un enlace", () => {
  it("lo que se abre en otra pestaña lleva target y rel; el salto a una sección de la misma página, no", () => {
    expect(atributosDeAccion({ tipo: "whatsapp", mensaje: null }, AJUSTES)).toEqual({
      href: "https://wa.me/5493704000000",
      target: "_blank",
      rel: "noopener",
    });
    expect(atributosDeAccion({ tipo: "seccion", destino: "contacto" }, AJUSTES)).toEqual({ href: "#contacto" });
  });

  it("WhatsApp lleva su ícono; el resto, una flecha", () => {
    expect(iconoDeAccion({ tipo: "whatsapp", mensaje: null })).toBe("whatsapp-logo");
    expect(iconoDeAccion({ tipo: "enlace", url: "https://ejemplo.com" })).toBe("arrow-right");
    expect(iconoDeAccion({ tipo: "seccion", destino: "contacto" })).toBe("arrow-right");
  });
});

describe("la consulta por un producto (DP5)", () => {
  it("el mensaje lleva el producto y la presentación donde dicen sus marcadores", () => {
    expect(mensajeDeConsultaPara("Hola, ¿tienen {producto} en {presentacion}?", "Lapacho", "50 ml")).toBe("Hola, ¿tienen Lapacho en 50 ml?");
    // Cada marcador, todas las veces que aparece; sin marcadores, el texto tal cual.
    expect(mensajeDeConsultaPara("{producto}, {producto} ({presentacion})", "Estero", "Decant 10 ml")).toBe("Estero, Estero (Decant 10 ml)");
    expect(mensajeDeConsultaPara("Hola, quiero consultar.", "Estero", "50 ml")).toBe("Hola, quiero consultar.");
  });

  it("con WhatsApp, la acción abre el chat con ese mensaje; un enlace o una sección quedan como están", () => {
    const whatsapp = accionDeConsulta({ tipo: "whatsapp", mensaje: null }, "Hola, ¿tienen {producto} en {presentacion}?", "Nordeste Rosé", "100 ml");
    expect(enlaceDeAccion(whatsapp, AJUSTES).href).toBe(`https://wa.me/5493704000000?text=${encodeURIComponent("Hola, ¿tienen Nordeste Rosé en 100 ml?")}`);

    const enlace = { tipo: "enlace", url: "https://ejemplo.com/tienda" } as const;
    expect(accionDeConsulta(enlace, "{producto}", "Estero", "50 ml")).toEqual(enlace);
    const seccion = { tipo: "seccion", destino: "contacto" } as const;
    expect(accionDeConsulta(seccion, "{producto}", "Estero", "50 ml")).toEqual(seccion);
  });
});
