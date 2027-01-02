import { beforeAll, describe, expect, it } from "vitest";
import type { Payload } from "payload";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { crearClienta, crearEditora, obtenerPayloadDeTest, videoDePrueba } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El idioma del panel: español como único idioma, con las sobrescrituras en voseo. Lo que decide el
 * idioma de una respuesta es la configuración, no el encabezado `Accept-Language` de quien pide.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("idioma del panel", () => {
  it("el español es el único idioma y el de respaldo", () => {
    expect(Object.keys(payload.config.i18n.supportedLanguages ?? {})).toEqual(["es"]);
    expect(payload.config.i18n.fallbackLanguage).toBe("es");
  });

  it("la configuración lleva las sobrescrituras en voseo del panel", () => {
    // Payload suma a lo suyo las traducciones del editor de texto: lo propio tiene que estar entero.
    expect(payload.config.i18n.translations?.["es"]).toMatchObject(TEXTOS_DEL_PANEL);
  });

  it("las fechas se leen «15 de diciembre 2026, 14:30»: sin ordinal ni AM/PM", () => {
    expect(payload.config.admin.dateFormat).toBe("d 'de' MMMM yyyy, HH:mm");
  });

  it("Payload responde en español", async () => {
    const editora = await crearEditora(await crearClienta());

    const respuesta = await pedir("POST", "/api/videos", {
      como: editora,
      archivo: videoDePrueba(),
      campos: {},
    });

    expect(respuesta.status).toBe(400);
    const cuerpo = (await respuesta.json()) as {
      errors?: Array<{ data?: { errors?: Array<{ path: string; message: string }> } }>;
    };
    expect(cuerpo.errors?.[0]?.data?.errors).toEqual([
      expect.objectContaining({ path: "nombre", message: "Este campo es obligatorio." }),
    ]);
  });

  it("pedir en inglés no cambia el idioma de la respuesta", async () => {
    const editora = await crearEditora(await crearClienta());

    const respuesta = await pedir("POST", "/api/videos", {
      como: editora,
      archivo: videoDePrueba(),
      campos: {},
      cabeceras: { "Accept-Language": "en" },
    });

    const cuerpo = (await respuesta.json()) as {
      errors?: Array<{ data?: { errors?: Array<{ message: string }> } }>;
    };
    expect(cuerpo.errors?.[0]?.data?.errors?.[0]?.message).toBe("Este campo es obligatorio.");
  });
});
