import { describe, expect, it } from "vitest";
import { TOKENS_DEL_CATALOGO, variablesDePaleta } from "@axs/secciones/paletas";
import { PALETA_DE_AXS } from "@/lib/paleta";

/**
 * La paleta del sitio de Axs (D30): azul cobalto sobre gris frío, escrita con `armarPaletaDelCatalogo` para que el proyecto 7 pueda
 * usar secciones de la biblioteca. Los pares de contraste son los que el paquete exige a cada paleta de un molde genérico
 * (`packages/secciones/tests/paletas.test.ts`): todo texto sobre todo fondo, el texto del botón sobre el acento y el borde de un campo.
 */

/** Los colores con que las secciones y los básicos escriben texto de tamaño normal. */
const TEXTOS = ["texto", "textoSecundario", "textoTenue", "acentoTexto", "textoDeTarjeta"] as const;

/** Todo lo que pinta el fondo detrás de un texto: la página, las bandas, las tarjetas, los tenidos, el campo y la selección. */
const FONDOS_CON_TEXTO = [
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
] as const;

/** Los fondos del cliché «cálido» de IA y sus acentos (`docs/anti-ia-principios.md`, sección 1). */
const FONDOS_PROHIBIDOS = ["#F5F1EA", "#FAF7F1", "#EFEAE0"] as const;
const ACENTOS_PROHIBIDOS = ["#B08947", "#B6553A", "#9C6E2A"] as const;

type Token = (typeof TOKENS_DEL_CATALOGO)[number];
const paleta: Readonly<Record<Token, string>> = PALETA_DE_AXS;

/** La luminancia relativa de un color hexadecimal de 6 dígitos (WCAG 2.1). */
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}

describe("la paleta de Axs", () => {
  it("la paleta pasa AA en los pares de los moldes genéricos", () => {
    const insuficientes: string[] = [];
    function exigir(texto: Token, fondo: Token, minimo: number): void {
      const razon = contraste(paleta[texto], paleta[fondo]);
      if (razon < minimo) insuficientes.push(`${texto} sobre ${fondo} da ${razon.toFixed(2)}:1 (pide ${minimo}:1)`);
    }

    for (const texto of TEXTOS) for (const fondo of FONDOS_CON_TEXTO) exigir(texto, fondo, 4.5);
    exigir("textoSobreAcento", "acento", 4.5);
    exigir("textoSobreAcento", "acentoTexto", 4.5);
    // WCAG 1.4.11: el borde de un campo del formulario se distingue de su fondo.
    exigir("campoBorde", "campoFondo", 3);

    expect(insuficientes).toEqual([]);
  });

  it("tiene los tokens del catálogo y ninguno de más", () => {
    expect(Object.keys(PALETA_DE_AXS).sort()).toEqual([...TOKENS_DEL_CATALOGO].sort());
    expect(Object.entries(variablesDePaleta(PALETA_DE_AXS))).toHaveLength(TOKENS_DEL_CATALOGO.length);
  });

  it("los valores de partida de D30: fondo, superficie, texto y acento", () => {
    expect(paleta.fondo).toBe("#F4F5F7");
    expect(paleta.superficie).toBe("#FFFFFF");
    expect(paleta.texto).toBe("#151A22");
    expect(paleta.acento).toBe("#2346B8");
  });

  it("ningún fondo ni acento es el crema con bronce de las webs de IA", () => {
    const fondos = ["fondo", "fondoAlterno", "superficie", "fondoTenido", "fondoTenidoIntenso", "fondoProposito", "acentoSuave"] as const;
    expect(fondos.filter((token) => (FONDOS_PROHIBIDOS as readonly string[]).includes(paleta[token]))).toEqual([]);
    expect([paleta.acento, paleta.acentoTexto].filter((acento) => (ACENTOS_PROHIBIDOS as readonly string[]).includes(acento))).toEqual([]);
  });

  it("las sombras salen de un tinte, nunca del negro puro", () => {
    const sombras = TOKENS_DEL_CATALOGO.filter((token) => token.startsWith("sombra")).map((token) => paleta[token]);

    expect(sombras.length).toBeGreaterThan(0);
    expect(sombras.filter((sombra) => /rgba\(0,\s*0,\s*0,/.test(sombra))).toEqual([]);
  });
});
