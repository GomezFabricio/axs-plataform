import { describe, expect, it } from "vitest";
import {
  DERIVACIONES_DE_PALETA,
  PALETA_SABRINA_ROSA,
  TOKENS_DEL_CATALOGO,
  TOKENS_DE_PALETA,
  armarPaleta,
  armarPaletaDelCatalogo,
  type BaseDePaleta,
  type BaseDelCatalogo,
  type TokenDerivado,
} from "../src/paletas";

/**
 * Los 76 valores que el sitio de Sabrina tenía escritos antes de las paletas (tarea 2), carácter
 * por carácter. `armarPaleta` tiene que reproducirlos: un cambio acá es un cambio visible.
 */
const PALETA_SABRINA_ROSA_DE_HOY = {
  fondo: "#FCF9F8",
  fondoAlterno: "#FBF4F2",
  superficie: "#FFFFFF",
  acento: "#D98BA0",
  acentoSuave: "#F3D9DD",
  acentoTexto: "#A8466A",
  texto: "#2A211D",
  textoSecundario: "#6E4B3A",
  textoTenue: "#8C6A55",
  borde: "#F0E6E1",
  bordeTenue: "#EFE3DE",
  sombraCard: "0 24px 56px -34px rgba(110, 75, 58, 0.4)",
  sombraFigura: "0 30px 70px -38px rgba(110, 75, 58, 0.45)",
  sombraAcento: "0 16px 34px -14px rgba(217, 139, 160, 0.85)",
  textoSobreAcento: "#FFFFFF",
  textoDeTarjeta: "#3A2E27",
  fondoTenido: "#FCEDED",
  fondoTenidoIntenso: "#FBE7EA",
  fondoProposito: "#FBEFF0",
  fondoReels: "#FBF0F0",
  portadaBrillo: "#FDF4F3",
  portadaOrilla: "#FBF7F4",
  haloCentro: "#F7DCE0",
  haloMedio: "rgba(243,217,221,.55)",
  haloOrilla: "rgba(243,217,221,0)",
  veloFuerte: "rgba(252,249,248,.93)",
  veloMedio: "rgba(252,249,248,.6)",
  veloTransparente: "rgba(252,249,248,0)",
  tarjetaDeTextoFondo: "rgba(252,249,248,.96)",
  tarjetaDeTextoBrillo: "rgba(252,249,248,.9)",
  tarjetaDeTextoMedio: "rgba(252,249,248,.55)",
  aroPortada: "rgba(217,139,160,.45)",
  flechaFondo: "rgba(253,250,249,.72)",
  puntoInactivo: "rgba(110,75,58,.28)",
  barraInactiva: "rgba(110,75,58,.22)",
  sombraFlecha: "0 6px 16px -10px rgba(110,75,58,.5)",
  sombraFotoCarrusel: "0 24px 36px rgba(110,75,58,.2)",
  sombraFotoPortada: "0 34px 44px rgba(110,75,58,.24)",
  sombraFotoPortadaCelular: "0 20px 28px rgba(110,75,58,.22)",
  sombraTarjetaDeTexto: "0 4px 24px rgba(110,75,58,.08)",
  botonSecundarioBorde: "#E7D8D2",
  botonSecundarioFondo: "rgba(255,255,255,.6)",
  botonSecundarioFondoTenue: "rgba(255,255,255,.5)",
  marcoFotoFin: "#F6EDE8",
  aroSobreMi: "rgba(217,139,160,.5)",
  sombraFotoSobreMi: "0 18px 26px rgba(110,75,58,.18)",
  bandaInicio: "#6E4B3A",
  bandaFin: "#8C6A55",
  bandaTitulo: "#FCF1F1",
  bandaTexto: "#EBD9CF",
  bandaAcento: "#F3D9DD",
  sombraBanda: "0 28px 60px -34px rgba(110,75,58,.6)",
  botonReproducirFondo: "rgba(252,249,248,.88)",
  subrayadoDeEnlace: "rgba(168,70,106,.35)",
  pistaDeProgreso: "rgba(110,75,58,.24)",
  sombraBotonReproducir: "0 6px 8px -4px rgba(110,75,58,.28)",
  packFotoInicio: "#F6E7DE",
  packFotoFin: "#FBEFE9",
  sombraFotoPack: "0 16px 22px rgba(110,75,58,.16)",
  chipBorde: "#F0E0DA",
  sombraFotoExperiencia: "0 28px 60px -36px rgba(110,75,58,.5)",
  destacadoInicio: "#FBE9EC",
  destacadoFin: "#FBF2EE",
  sombraDestacado: "0 26px 58px -38px rgba(110,75,58,.45)",
  sombraTestimonio: "0 22px 50px -36px rgba(110,75,58,.4)",
  franjaBorde: "#F2E7E2",
  campoFondo: "#FDFAF9",
  campoBorde: "#EAD9D2",
  sombraFormulario: "0 30px 70px -40px rgba(110,75,58,.5)",
  pieFondo: "#2A211D",
  pieTitulo: "#FCF1F1",
  pieTexto: "#C9A99B",
  pieTextoTenue: "#A8897C",
  pieBordeEnlace: "rgba(243,217,221,.3)",
  pieDivisor: "rgba(243,217,221,.16)",
  sombraBotonFlotante: "0 16px 34px -10px rgba(217,139,160,.9)",
} as const;

/** La base de Sabrina, leída de la paleta armada: los tokens que no se derivan y el tinte de sombra. */
function baseDeSabrina(): BaseDePaleta {
  const base: Record<string, string> = { tinteDeSombra: "#6E4B3A" };
  for (const token of TOKENS_DE_PALETA) {
    if (!(token in DERIVACIONES_DE_PALETA)) base[token] = PALETA_SABRINA_ROSA[token];
  }
  return base as BaseDePaleta;
}

describe("armarPaleta", () => {
  it("reproduce la paleta de hoy de Sabrina carácter por carácter", () => {
    expect(Object.keys(PALETA_SABRINA_ROSA).sort()).toEqual(Object.keys(PALETA_SABRINA_ROSA_DE_HOY).sort());
    for (const [token, valor] of Object.entries(PALETA_SABRINA_ROSA_DE_HOY)) {
      expect(PALETA_SABRINA_ROSA[token as keyof typeof PALETA_SABRINA_ROSA], token).toBe(valor);
    }
  });

  it("cada token derivado sigue a su base y a ninguna otra", () => {
    const original = armarPaleta(baseDeSabrina());
    for (const [token, { de }] of Object.entries(DERIVACIONES_DE_PALETA)) {
      const cambiada = armarPaleta({ ...baseDeSabrina(), [de]: "#010203" });
      expect(cambiada[token as TokenDerivado], `${token} sigue a ${de}`).toMatch(/rgba\(1,\s?2,\s?3,/);
      for (const [otro, derivacion] of Object.entries(DERIVACIONES_DE_PALETA)) {
        if (derivacion.de !== de) {
          expect(cambiada[otro as TokenDerivado], `${otro} no sigue a ${de}`).toBe(original[otro as TokenDerivado]);
        }
      }
    }
  });

  it("las sombras toman su color del tinte de sombra, no del texto", () => {
    const paleta = armarPaleta({ ...baseDeSabrina(), textoSecundario: "#EEEEEE", tinteDeSombra: "#102030" });
    expect(paleta.sombraCard).toBe("0 24px 56px -34px rgba(16, 32, 48, 0.4)");
    expect(paleta.sombraFormulario).toBe("0 30px 70px -40px rgba(16,32,48,.5)");
    expect(paleta.puntoInactivo).toBe("rgba(238,238,238,.28)");
  });

  it("rechaza una base que no está en hexadecimal de 6 dígitos", () => {
    expect(() => armarPaleta({ ...baseDeSabrina(), fondo: "rgba(252,249,248,1)" })).toThrow(
      'La base "fondo" tiene que ser un color hexadecimal de 6 dígitos en mayúsculas: rgba(252,249,248,1)',
    );
    expect(() => armarPaleta({ ...baseDeSabrina(), tinteDeSombra: "#6e4b3a" })).toThrow(/"tinteDeSombra"/);
  });
});

/** La base del catálogo de la Rosa: los 23 tokens del catálogo que no se derivan y el tinte de sombra (24 valores). */
function baseDelCatalogoDeLaRosa(): BaseDelCatalogo {
  const base: Record<string, string> = { tinteDeSombra: "#6E4B3A" };
  for (const token of TOKENS_DEL_CATALOGO) {
    if (!(token in DERIVACIONES_DE_PALETA)) base[token] = PALETA_SABRINA_ROSA[token];
  }
  return base as BaseDelCatalogo;
}

describe("armarPaletaDelCatalogo", () => {
  it("una paleta del catálogo se arma con su base", () => {
    const base = baseDelCatalogoDeLaRosa();
    expect(Object.keys(base)).toHaveLength(24);

    const paleta = armarPaletaDelCatalogo(base);

    expect(Object.keys(paleta)).toEqual([...TOKENS_DEL_CATALOGO]);
    // Todo igual que en la Rosa salvo la sombra de los botones, que en el catálogo sale del tinte de las sombras (D70).
    for (const token of TOKENS_DEL_CATALOGO.filter((token) => token !== "sombraAcento")) expect(paleta[token], token).toBe(PALETA_SABRINA_ROSA[token]);
    expect(paleta.sombraAcento).not.toBe(PALETA_SABRINA_ROSA.sombraAcento);
  });

  it("deriva los mismos 9 tokens que armarPaleta, de la misma base; la sombra de los botones, del tinte de las sombras", () => {
    const derivados = TOKENS_DEL_CATALOGO.filter((token) => token in DERIVACIONES_DE_PALETA);
    expect(derivados).toEqual([
      "sombraCard",
      "sombraFigura",
      "sombraAcento",
      "botonSecundarioFondo",
      "aroSobreMi",
      "sombraFotoSobreMi",
      "sombraDestacado",
      "sombraTestimonio",
      "sombraFormulario",
    ]);

    const paleta = armarPaletaDelCatalogo({ ...baseDelCatalogoDeLaRosa(), tinteDeSombra: "#102030", acento: "#010203" });
    expect(paleta.sombraCard).toBe("0 24px 56px -34px rgba(16, 32, 48, 0.4)");
    // La geometría de siempre, con el tinte de las sombras y no con el acento: un acento claro sobre un fondo oscuro, o uno
    // violeta, dejaba un halo de luz bajo cada botón (D70). El aro de la foto sigue siendo del acento.
    expect(paleta.sombraAcento).toBe("0 16px 34px -14px rgba(16, 32, 48, 0.35)");
    expect(paleta.aroSobreMi).toBe("rgba(1,2,3,.5)");
    // El armado de Sabrina no cambia: sus botones siguen con la sombra del acento.
    expect(armarPaleta({ ...PALETA_SABRINA_ROSA, tinteDeSombra: "#102030", acento: "#010203" } as BaseDePaleta).sombraAcento).toBe(
      "0 16px 34px -14px rgba(1, 2, 3, 0.85)",
    );
  });

  it("rechaza una base que no está en hexadecimal de 6 dígitos", () => {
    expect(() => armarPaletaDelCatalogo({ ...baseDelCatalogoDeLaRosa(), superficie: "#fff" })).toThrow('La base "superficie" tiene que ser un color hexadecimal');
  });

  it("rechaza una base a la que le falta un token, con su nombre", () => {
    // Un token base que no se deriva y que ninguna derivación lee: sin la comprobación, la paleta saldría con él vacío.
    const { campoFondo: _campoFondo, ...sinCampoFondo } = baseDelCatalogoDeLaRosa();
    expect(() => armarPaletaDelCatalogo(sinCampoFondo as BaseDelCatalogo)).toThrow('La base de la paleta no tiene el token "campoFondo".');

    const { tinteDeSombra: _tinte, ...sinTinte } = baseDelCatalogoDeLaRosa();
    expect(() => armarPaletaDelCatalogo(sinTinte as BaseDelCatalogo)).toThrow('La base de la paleta no tiene el token "tinteDeSombra".');
  });
});
