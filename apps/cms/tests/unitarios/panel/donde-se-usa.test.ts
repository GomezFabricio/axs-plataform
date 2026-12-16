import { describe, expect, it } from "vitest";
import { seccionesQueUsan } from "../../../src/collections/archivosDeClienta";

/**
 * En qué secciones del sitio se usa un archivo. Las secciones son las claves de primer nivel del
 * global; el archivo se busca en cualquier campo con el nombre que usa su biblioteca (`imagen` en
 * las fotos, `video` en los videos), a cualquier profundidad.
 */

describe("seccionesQueUsan", () => {
  it("una foto usada en una sección dice esa sección", () => {
    const sitio = { config: { nombre: "Sabrina" }, hero: { imagen: 7 }, sobreMi: { imagen: 9 } };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual(["hero"]);
  });

  it("en dos secciones dice las dos, en el orden del global", () => {
    const sitio = { sobreMi: { imagen: 7 }, config: {}, hero: { imagen: 7 } };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual(["sobreMi", "hero"]);
  });

  it("dos veces en la misma sección la dice una vez", () => {
    const sitio = { hero: { escenas: [{ imagen: 7 }, { imagen: 7 }] } };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual(["hero"]);
  });

  it("encuentra el archivo dentro de listas y grupos", () => {
    const sitio = {
      hero: { escenas: [{ imagen: 1 }, { imagen: 7 }] },
      reels: { reels: [{ portada: { imagen: 7 } }] },
      galeria: [[{ imagen: 7 }]],
    };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual(["hero", "reels", "galeria"]);
  });

  it("compara el id como número o como texto", () => {
    const sitio = { hero: { imagen: "7" }, sobreMi: { imagen: 7 } };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual(["hero", "sobreMi"]);
    expect(seccionesQueUsan(sitio, "imagen", "7")).toEqual(["hero", "sobreMi"]);
  });

  it("un campo con otro nombre no cuenta", () => {
    const sitio = { reels: { reels: [{ video: 7, portada: 7 }] } };

    expect(seccionesQueUsan(sitio, "imagen", 7)).toEqual([]);
    expect(seccionesQueUsan(sitio, "video", 7)).toEqual(["reels"]);
  });

  it("sin uso, ninguna", () => {
    expect(seccionesQueUsan({ hero: { imagen: 1 } }, "imagen", 7)).toEqual([]);
    expect(seccionesQueUsan({}, "imagen", 7)).toEqual([]);
    expect(seccionesQueUsan(null, "imagen", 7)).toEqual([]);
    expect(seccionesQueUsan(undefined, "imagen", 7)).toEqual([]);
  });
});
