import type { Ajustes } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { describe, expect, it } from "vitest";
import { enlaceDelFormulario, mensajeDelFormulario } from "../src/formulario";

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;

describe("formulario de contacto", () => {
  it("el mensaje es lo escrito, sin palabras fijas: nombre, contacto y mensaje en líneas", () => {
    expect(mensajeDelFormulario({ nombre: "Lucía", contacto: "3704 111111", mensaje: "Quiero armar un evento" })).toBe(
      "Lucía\n3704 111111\nQuiero armar un evento",
    );
  });

  it("un mensaje vacío no deja una línea en blanco", () => {
    expect(mensajeDelFormulario({ nombre: "Lucía", contacto: "3704 111111", mensaje: "  " })).toBe("Lucía\n3704 111111");
  });

  it("el enlace abre el WhatsApp del sitio con lo escrito", () => {
    const { href, abreEnOtraPestana } = enlaceDelFormulario({ nombre: "Lucía", contacto: "mail@ejemplo.com", mensaje: "" }, AJUSTES);

    expect(href).toBe("https://wa.me/5493704000000?text=Luc%C3%ADa%0Amail%40ejemplo.com");
    expect(abreEnOtraPestana).toBe(true);
  });
});
