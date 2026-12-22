import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETA_SABRINA_ALTERNATIVA, PALETA_SABRINA_CACAO, PALETA_SABRINA_ROSA } from "@axs/secciones/paletas";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/Footer";

describe("el pie", () => {
  it("escribe sus enlaces en el acento de las bandas, no en el acento suave", () => {
    // El acento suave pinta la selección, el halo de la portada y el marco de los reels: en la paleta oscura (Cacao) es un rosa
    // hondo, y sobre el pie oscuro no se leería. El acento de las bandas es el rosa claro de lo que va sobre un fondo oscuro, la
    // banda de los pilares y el pie (D89 del molde de marca personal).
    const html = renderToStaticMarkup(<Footer ajustes={contenidoDeSabrina.ajustes} />);

    expect(html).toContain("color:var(--banda-acento)");
    expect(html).not.toContain("var(--acento-suave)");
  });

  it("en la Rosa y en Frambuesa el acento de las bandas es el acento suave: el pie se ve igual que antes", () => {
    for (const paleta of [PALETA_SABRINA_ROSA, PALETA_SABRINA_ALTERNATIVA]) {
      expect(paleta.bandaAcento).toBe(paleta.acentoSuave);
      expect(paleta.pieBordeEnlace).toBe(paleta.acentoSuave.replace(/^#(..)(..)(..)$/, (_, r, g, b) => `rgba(${[r, g, b].map((canal: string) => parseInt(canal, 16)).join(",")},.3)`));
    }
    // En la oscura, no: el acento suave es hondo y el de las bandas, claro.
    expect(PALETA_SABRINA_CACAO.bandaAcento).not.toBe(PALETA_SABRINA_CACAO.acentoSuave);
  });
});
