import type { ReelDeSabrina } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { reelsParaLaPasarela } from "@/lib/reels";

const FOTO = { url: "/assets/reel-1.jpg", textoAlternativo: "" };

function reel(cambio: Partial<ReelDeSabrina> = {}): ReelDeSabrina {
  return {
    titulo: "Un reel",
    descripcion: "",
    video: { url: "/assets/reel-1.mp4" },
    imagen: FOTO,
    accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
    ...cambio,
  };
}

describe("reelsParaLaPasarela", () => {
  it("el enlace de la acción llega a la pasarela", () => {
    expect(reelsParaLaPasarela([reel()])[0]?.enlace).toBe("https://instagram.com/sabrinabaezj");
  });

  it("un reel sin acción no lleva enlace", () => {
    expect(reelsParaLaPasarela([reel({ accion: null })])[0]?.enlace).toBe("");
  });

  it("un enlace que no es https no llega a la pasarela, aunque el contrato ya lo rechace", () => {
    const insegura = { tipo: "enlace", url: "javascript:alert(1)" } as const;

    expect(reelsParaLaPasarela([reel({ accion: insegura })])[0]?.enlace).toBe("");
  });

  it("un reel sin video no llega: sin video no hay reel", () => {
    const lista = reelsParaLaPasarela([reel({ titulo: "Sin video", video: { url: "" } }), reel({ titulo: "Con video" })]);

    expect(lista.map((r) => r.titulo)).toEqual(["Con video"]);
  });
});
