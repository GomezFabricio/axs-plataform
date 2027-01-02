import type { Ajustes } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { accionDeConsulta, atributosDeAccion, enlaceDeAccion, iconoDeAccion, mensajeDeConsultaDeCombo, mensajeDeConsultaPara } from "../src/acciones";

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

describe("la consulta por un producto (DP5 y DP6)", () => {
  it("el mensaje lleva el producto y la presentación donde dicen sus marcadores", () => {
    expect(mensajeDeConsultaPara("Hola, ¿tienen {producto} en {presentacion}?", { producto: "Lapacho", casa: "Atelier Pirané", presentacion: "50 ml" })).toBe(
      "Hola, ¿tienen Lapacho en 50 ml?",
    );
    // Cada marcador, todas las veces que aparece; sin marcadores, el texto tal cual.
    expect(mensajeDeConsultaPara("{producto}, {producto} ({presentacion})", { producto: "Estero", casa: "Atelier Pirané", presentacion: "Decant 10 ml" })).toBe(
      "Estero, Estero (Decant 10 ml)",
    );
    expect(mensajeDeConsultaPara("Hola, quiero consultar.", { producto: "Estero", casa: "Atelier Pirané", presentacion: "50 ml" })).toBe("Hola, quiero consultar.");
  });

  it("el mensaje con {casa} dice la casa: Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.", () => {
    expect(
      mensajeDeConsultaPara("Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.", {
        producto: "9pm",
        casa: "Afnan",
        presentacion: "decant de 10 ml",
      }),
    ).toBe("Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.");
    // Cada vez que aparece, no solo la primera.
    expect(mensajeDeConsultaPara("{casa} y {casa}", { producto: "9pm", casa: "Afnan", presentacion: "10 ml" })).toBe("Afnan y Afnan");
  });

  it("un mensaje sin {casa} da el mismo texto que antes de que existiera el marcador", () => {
    const plantilla = "Hola, ¿tienen {producto} en {presentacion}?";
    expect(mensajeDeConsultaPara(plantilla, { producto: "Nordeste Rosé", casa: "Nordeste", presentacion: "100 ml" })).toBe("Hola, ¿tienen Nordeste Rosé en 100 ml?");
  });

  it("con WhatsApp, la acción abre el chat con ese mensaje; un enlace o una sección quedan como están", () => {
    const valores = { producto: "Nordeste Rosé", casa: "Nordeste", presentacion: "100 ml" };
    const whatsapp = accionDeConsulta({ tipo: "whatsapp", mensaje: null }, "Hola, ¿tienen {producto} en {presentacion}?", valores);
    expect(enlaceDeAccion(whatsapp, AJUSTES).href).toBe(`https://wa.me/5493704000000?text=${encodeURIComponent("Hola, ¿tienen Nordeste Rosé en 100 ml?")}`);
    const conCasa = accionDeConsulta({ tipo: "whatsapp", mensaje: null }, "{producto} de {casa}", valores);
    expect(enlaceDeAccion(conCasa, AJUSTES).href).toBe(`https://wa.me/5493704000000?text=${encodeURIComponent("Nordeste Rosé de Nordeste")}`);

    const enlace = { tipo: "enlace", url: "https://ejemplo.com/tienda" } as const;
    expect(accionDeConsulta(enlace, "{producto}", { producto: "Estero", casa: "Atelier Pirané", presentacion: "50 ml" })).toEqual(enlace);
    const seccion = { tipo: "seccion", destino: "contacto" } as const;
    expect(accionDeConsulta(seccion, "{producto}", { producto: "Estero", casa: "Atelier Pirané", presentacion: "50 ml" })).toEqual(seccion);
  });
});

describe("la consulta por un producto de un comercio (diseño del molde de comercios, 5.2 y 5.3)", () => {
  const REMERA = { producto: "Remera Siesta Larga", casa: "Costanera", presentacion: "" };

  it("«Hola, quiero consultar por {producto} ({presentacion}).» con la opción vacía da «Hola, quiero consultar por Remera Siesta Larga.»", () => {
    expect(mensajeDeConsultaPara("Hola, quiero consultar por {producto} ({presentacion}).", REMERA)).toBe("Hola, quiero consultar por Remera Siesta Larga.");
    // Sin paréntesis, el marcador se va con el espacio de antes; una opción en blanco es una opción sin nombre.
    expect(mensajeDeConsultaPara("Hola, ¿tienen {producto} {presentacion}?", { ...REMERA, presentacion: "  " })).toBe("Hola, ¿tienen Remera Siesta Larga?");
    // Todas las veces que aparece, y el marcador solo, sin espacio antes, también se va.
    expect(mensajeDeConsultaPara("{producto} ({presentacion}), {producto} ({presentacion}) y {presentacion}.", REMERA)).toBe(
      "Remera Siesta Larga, Remera Siesta Larga y.",
    );
    expect(mensajeDeConsultaPara("{presentacion}: {producto}", REMERA)).toBe(": Remera Siesta Larga");
  });

  it("{marca} se cambia por la marca", () => {
    expect(mensajeDeConsultaPara("Hola, quiero la {producto} de {marca} ({presentacion}).", { ...REMERA, presentacion: "Talle M" })).toBe(
      "Hola, quiero la Remera Siesta Larga de Costanera (Talle M).",
    );
    // Todas las veces que aparece, y junto a {casa}, que dice lo mismo.
    expect(mensajeDeConsultaPara("{marca}, {casa} y {marca}", REMERA)).toBe("Costanera, Costanera y Costanera");
  });

  it("con presentación da lo de siempre", () => {
    expect(mensajeDeConsultaPara("Hola, quiero consultar por {producto} ({presentacion}).", { ...REMERA, presentacion: "Talle M" })).toBe(
      "Hola, quiero consultar por Remera Siesta Larga (Talle M).",
    );
    expect(mensajeDeConsultaPara("Hola, ¿tienen {producto} en {presentacion}?", { producto: "Lapacho", casa: "Atelier Pirané", presentacion: "50 ml" })).toBe(
      "Hola, ¿tienen Lapacho en 50 ml?",
    );
  });
});

describe("la consulta por un combo (DP6 del sitio de decants)", () => {
  it("el mensaje dice el nombre del combo en {combo}, todas las veces que aparece", () => {
    expect(mensajeDeConsultaDeCombo("Hola, vi el sitio y quiero consultar por el combo {combo}.", "Primer perfume árabe")).toBe(
      "Hola, vi el sitio y quiero consultar por el combo Primer perfume árabe.",
    );
    expect(mensajeDeConsultaDeCombo("{combo}, {combo}", "Noches de invierno")).toBe("Noches de invierno, Noches de invierno");
  });

  it("un mensaje sin {combo} queda como está y no toca los marcadores de un perfume", () => {
    expect(mensajeDeConsultaDeCombo("Hola, quiero consultar.", "Noches de invierno")).toBe("Hola, quiero consultar.");
    expect(mensajeDeConsultaDeCombo("{producto} en {presentacion} ({combo})", "Regalo")).toBe("{producto} en {presentacion} (Regalo)");
  });
});
