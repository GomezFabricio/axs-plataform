import { describe, expect, it } from "vitest";
import { PALETAS, PALETA_NEUTRA, TOKENS_DEL_CATALOGO, esquemaDeColorDe, variablesDePaleta, type TokenDelCatalogo } from "../src/paletas";
import { contraste, oklchDe } from "./soporte/contraste";

/**
 * La paleta neutra: la de la página de un sitio sin servicio (diseño de suscripciones y cobros, sección 18; G5 del preflight). Es de
 * grises, sin la marca del cliente ni la de Axs, y se pinta con variables CSS como cualquier otra. No es una paleta que el panel
 * ofrezca: no está en `PALETAS`.
 */

/** Los colores con que se escribe texto de tamaño normal. */
const TEXTOS = ["texto", "textoSecundario", "textoTenue", "acentoTexto", "textoDeTarjeta"] as const satisfies readonly TokenDelCatalogo[];

/** Todo lo que puede pintar el fondo detrás de un texto. */
const FONDOS = [
  "fondo",
  "fondoAlterno",
  "superficie",
  "fondoTenido",
  "fondoTenidoIntenso",
  "fondoProposito",
  "destacadoInicio",
  "destacadoFin",
  "campoFondo",
  "acentoSuave",
] as const satisfies readonly TokenDelCatalogo[];

/** Lo más que se aparta de un gris: con más croma (OKLCH) ya es un color, y un color puede ser la marca de alguien. */
const CROMA_DE_UN_GRIS = 0.02;

describe("la paleta neutra", () => {
  it("el contraste pasa AA: todo texto sobre todo fondo, el texto sobre el acento y el borde de un campo", () => {
    const insuficientes: string[] = [];
    function exigir(texto: TokenDelCatalogo, fondo: TokenDelCatalogo, minimo: number): void {
      const razon = contraste(PALETA_NEUTRA[texto], PALETA_NEUTRA[fondo]);
      if (razon < minimo) insuficientes.push(`${texto} sobre ${fondo} da ${razon.toFixed(2)}:1 (pide ${minimo}:1)`);
    }
    for (const texto of TEXTOS) for (const fondo of FONDOS) exigir(texto, fondo, 4.5);
    exigir("textoSobreAcento", "acento", 4.5);
    exigir("campoBorde", "campoFondo", 3);

    expect(insuficientes).toEqual([]);
    // El par que dibuja la página neutra, con margen.
    expect(contraste(PALETA_NEUTRA.texto, PALETA_NEUTRA.fondo)).toBeGreaterThan(12);
  });

  it("es de grises: ningún color opaco tiene el croma de un color", () => {
    const opacos = TOKENS_DEL_CATALOGO.map((token) => [token, PALETA_NEUTRA[token]] as const).filter(([, valor]) => /^#[0-9A-F]{6}$/.test(valor));
    expect(opacos.length).toBeGreaterThan(15);
    const conColor = opacos.filter(([, valor]) => oklchDe(valor).c > CROMA_DE_UN_GRIS).map(([token, valor]) => `${token}: ${valor}`);

    expect(conColor).toEqual([]);
  });

  it("tiene los tokens del catálogo y es clara (no pide color-scheme dark)", () => {
    expect(Object.keys(PALETA_NEUTRA).sort()).toEqual([...TOKENS_DEL_CATALOGO].sort());
    expect(esquemaDeColorDe(PALETA_NEUTRA)).toBeNull();
  });

  it("llega como variables CSS: el fondo y el texto que pinta la página", () => {
    const variables = variablesDePaleta(PALETA_NEUTRA);

    expect(variables["--fondo"]).toBe(PALETA_NEUTRA.fondo);
    expect(variables["--texto"]).toBe(PALETA_NEUTRA.texto);
  });

  it("no es una paleta que el panel ofrezca: no está entre las del catálogo", () => {
    expect(Object.values(PALETAS)).not.toContain(PALETA_NEUTRA);
  });
});
