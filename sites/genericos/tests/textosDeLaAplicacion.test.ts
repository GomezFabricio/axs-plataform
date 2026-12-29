import { describe, expect, it } from "vitest";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * Los textos que escribe la aplicación porque no hay CMS del cual leerlos (DP13, D37): el 404 y los dos de la página de la
 * vista previa que venció, iguales a los del sitio de Sabrina (`lib/textosDeLaVistaPrevia.ts`). Son solo esos: un texto
 * nuevo que se cuele acá en lugar de venir del CMS tiene que cambiar este test.
 */

describe("los textos de la aplicación genérica", () => {
  it("son solo el 404, los dos de la vista previa que venció, los dos de la vista del alta y los dos del error de todo el sitio (D104)", () => {
    expect(Object.keys(TEXTOS_DE_LA_APLICACION).sort()).toEqual(["errorGlobal", "explicacionDeLaVistaDelAlta", "explicacionDeLaVistaPrevia", "noEncontrado", "tituloDeLaVistaDelAlta", "tituloDeLaVistaPrevia", "volverAIntentar"]);
  });

  it("los de la vista del alta no mandan al panel: la persona vuelve a la página donde empezó, y no llevan em-dash", () => {
    expect(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta).toBe("Esta vista previa ya no está disponible");
    expect(TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaDelAlta).toBe(
      "Por seguridad, la vista previa dura pocos minutos. Volvé a la página donde armaste tu sitio y abrila de nuevo desde ahí.",
    );
    for (const texto of [TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta, TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaDelAlta]) {
      expect(texto).not.toMatch(/panel|—/i);
    }
  });

  it("el 404 dice que no encontramos el sitio", () => {
    expect(TEXTOS_DE_LA_APLICACION.noEncontrado).toBe("No encontramos este sitio.");
  });

  it("los de la vista previa que venció son los de Sabrina", () => {
    expect(TEXTOS_DE_LA_APLICACION.tituloDeLaVistaPrevia).toBe("La vista previa venció o no se pudo abrir");
    expect(TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaPrevia).toBe(
      "Por seguridad, la vista previa dura pocos minutos. Volvé al panel y abrila de nuevo con el botón «Vista previa».",
    );
  });

  it("ninguno lleva raya larga", () => {
    expect(Object.values(TEXTOS_DE_LA_APLICACION).filter((texto) => texto.includes("\u2014"))).toEqual([]);
  });
});
