import { describe, expect, it } from "vitest";
import { destinoDeLaSubida, filtrarArchivos, lineaDelArchivo } from "@/panel/biblioteca";

/**
 * Las decisiones de la biblioteca de fotos y videos que se toman sin navegador: qué se muestra con
 * cada filtro, a qué biblioteca va lo que se suelta y qué dice cada archivo de dónde se usa.
 */

const FOTO = { coleccion: "medios" as const };
const VIDEO = { coleccion: "videos" as const };

describe("filtrarArchivos", () => {
  const archivos = [FOTO, VIDEO, FOTO];

  it("«todo» deja todo, en el mismo orden", () => {
    expect(filtrarArchivos(archivos, "todo")).toEqual(archivos);
  });

  it("«fotos» deja solo las fotos", () => {
    expect(filtrarArchivos(archivos, "fotos")).toEqual([FOTO, FOTO]);
  });

  it("«videos» deja solo los videos", () => {
    expect(filtrarArchivos(archivos, "videos")).toEqual([VIDEO]);
  });
});

describe("destinoDeLaSubida", () => {
  it("fotos solas van a la biblioteca de fotos", () => {
    expect(destinoDeLaSubida(["image/jpeg", "image/png"])).toBe("medios");
  });

  it("videos solos van a la biblioteca de videos", () => {
    expect(destinoDeLaSubida(["video/mp4"])).toBe("videos");
  });

  it("fotos y videos juntos son una mezcla", () => {
    expect(destinoDeLaSubida(["image/jpeg", "video/mp4"])).toBe("mezcla");
  });

  it("una foto con un archivo que no es foto ni video va a fotos: el cajón descarta el otro", () => {
    expect(destinoDeLaSubida(["image/webp", "application/pdf"])).toBe("medios");
  });

  it("un archivo que no es foto ni video, o ninguno, no tiene destino", () => {
    expect(destinoDeLaSubida(["application/pdf"])).toBe("ninguno");
    expect(destinoDeLaSubida([])).toBe("ninguno");
    expect(destinoDeLaSubida([""])).toBe("ninguno");
  });
});

describe("lineaDelArchivo", () => {
  it("una foto sin usos dice «Foto, sin usar»", () => {
    expect(lineaDelArchivo({ coleccion: "medios", enUso: [] }, true)).toBe("Foto, sin usar");
  });

  it("un video usado en una sección la nombra", () => {
    expect(lineaDelArchivo({ coleccion: "videos", enUso: ["Reels"] }, true)).toBe("Video, en uso en Reels");
  });

  it("dos secciones se unen con «y»", () => {
    expect(lineaDelArchivo({ coleccion: "medios", enUso: ["Portada", "Reels"] }, true)).toBe("Foto, en uso en Portada y Reels");
  });

  it("tres o más se separan con coma y la última con «y»", () => {
    expect(lineaDelArchivo({ coleccion: "medios", enUso: ["Portada", "Reels", "Contacto"] }, true)).toBe(
      "Foto, en uso en Portada, Reels y Contacto",
    );
  });

  it("quien no ve el sitio solo ve qué es el archivo, sin decir que no se usa", () => {
    expect(lineaDelArchivo({ coleccion: "medios", enUso: [] }, false)).toBe("Foto");
    expect(lineaDelArchivo({ coleccion: "videos", enUso: ["Reels"] }, false)).toBe("Video");
  });
});
