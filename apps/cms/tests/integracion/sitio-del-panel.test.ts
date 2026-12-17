import type { Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta } from "@/payload-types";
import { etiquetaDeSeccion, globalDelSitio, primeraFotoDelSitio, usosEnElSitio } from "@/panel/sitio";
import { direccionPublicaDelSitio } from "@/secciones/contrato/armarContenido";
import {
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
} from "../soporte/fabricas";

/**
 * Cómo el panel encuentra el sitio de una clienta y dice dónde se usa un archivo: qué global es, cómo
 * se llama cada sección y qué secciones usan un archivo, leído con el acceso de quien mira.
 */

let payload: Payload;
let sabrina: Clienta;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  const { docs } = await payload.find({
    collection: "clientas",
    where: { slug: { equals: "sabrina" } },
    limit: 1,
    overrideAccess: true,
  });
  sabrina = docs[0]!;
});

describe("globalDelSitio", () => {
  it("el slug de una clienta con sitio da el global de su sitio", () => {
    expect(globalDelSitio(payload, "sabrina")).toBe("sitio-sabrina");
  });

  it("el slug de una clienta sin sitio da null", () => {
    expect(globalDelSitio(payload, "sin-sitio-todavia")).toBeNull();
  });

  it("sin slug da null", () => {
    expect(globalDelSitio(payload, null)).toBeNull();
  });

  it("un slug que nombra otro global no se toma por un sitio", () => {
    // `parametros` es un global, pero no es `sitio-<slug>`.
    expect(globalDelSitio(payload, "parametros")).toBeNull();
  });
});

describe("etiquetaDeSeccion", () => {
  /** Un `payload` con solo la configuración que lee la función: dos globales con campos rotulados. */
  const configurado = {
    config: {
      globals: [
        {
          slug: "sitio-de-prueba",
          fields: [
            { name: "portada", type: "group", label: "La portada", fields: [] },
            { name: "sobreMi", type: "group", fields: [] },
            { name: "traducida", type: "group", label: { es: "Traducida", en: "Translated" }, fields: [] },
            { name: "calculada", type: "group", label: () => "Calculada", fields: [] },
          ],
        },
      ],
    },
  } as unknown as Payload;

  it("usa la etiqueta de texto del campo de primer nivel", () => {
    expect(etiquetaDeSeccion(configurado, "sitio-de-prueba", "portada")).toBe("La portada");
  });

  it("sin etiqueta, la clave con mayúscula inicial", () => {
    expect(etiquetaDeSeccion(configurado, "sitio-de-prueba", "sobreMi")).toBe("SobreMi");
  });

  it("una etiqueta que no es texto cae a la clave con mayúscula inicial", () => {
    expect(etiquetaDeSeccion(configurado, "sitio-de-prueba", "traducida")).toBe("Traducida");
    expect(etiquetaDeSeccion(configurado, "sitio-de-prueba", "calculada")).toBe("Calculada");
  });

  it("una clave que el global no tiene, o un global que no existe, cae a la clave con mayúscula inicial", () => {
    expect(etiquetaDeSeccion(configurado, "sitio-de-prueba", "reels")).toBe("Reels");
    expect(etiquetaDeSeccion(configurado, "sitio-que-no-existe", "reels")).toBe("Reels");
  });

  it("con el global real de Sabrina, una sección dice su etiqueta y no su clave", () => {
    expect(etiquetaDeSeccion(payload, "sitio-sabrina", "hero")).toBe("Portada");
  });
});

describe("usosEnElSitio", () => {
  /** El id de una foto que usa el sitio sembrado, y el de una recién subida que ninguna sección usa. */
  async function fotoEnUsoYFotoLibre(): Promise<{ enUso: number; libre: number }> {
    const sitio = await payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
    const libre = await subirMedio(sabrina, "Foto sin usar");
    return { enUso: sitio.hero.escenas[0]!.imagen as number, libre: libre.id };
  }

  it("quien puede ver el sitio recibe las secciones que usan el archivo, con su etiqueta", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);

    const usos = await usosEnElSitio(await peticionDe(editora), "sabrina");

    expect(usos("imagen", enUso)).toContain("Portada");
  });

  it("un archivo que ninguna sección usa no tiene usos", async () => {
    const { libre } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);

    const usos = await usosEnElSitio(await peticionDe(editora), "sabrina");

    expect(usos("imagen", libre)).toEqual([]);
  });

  it("quien ve fotos pero no el sitio recibe usos vacíos, sin error", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const soloFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloFotos] });

    const usos = await usosEnElSitio(await peticionDe(persona), "sabrina");

    expect(usos("imagen", enUso)).toEqual([]);
  });

  it("quien tiene el permiso pero es de otra clienta recibe usos vacíos, sin error", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const otra = await crearClienta();
    const editoraDeOtra = await crearEditora(otra);

    const usos = await usosEnElSitio(await peticionDe(editoraDeOtra), "sabrina");

    expect(usos("imagen", enUso)).toEqual([]);
  });

  it("una clienta sin sitio, o sin clienta, no tiene usos", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);

    expect((await usosEnElSitio(await peticionDe(editora), "sin-sitio-todavia"))("imagen", enUso)).toEqual([]);
    expect((await usosEnElSitio(await peticionDe(editora), null))("imagen", enUso)).toEqual([]);
  });

  it("un error que no es Forbidden se propaga, no se toma por falta de permiso", async () => {
    // Un `req` cuyo `payload` conoce el global real, pero cuyo `findGlobal` falla con un error común.
    const falla = new Error("la base no responde");
    const req = {
      payload: {
        config: payload.config,
        findGlobal: async () => {
          throw falla;
        },
      },
    } as unknown as PayloadRequest;

    await expect(usosEnElSitio(req, "sabrina")).rejects.toBe(falla);
  });
});

describe("primeraFotoDelSitio", () => {
  it("es la primera foto que aparece en el sitio, en el orden de sus secciones", () => {
    const sitio = {
      config: { nombre: "Sitio", acento: "#fff" },
      hero: { escenas: [{ titulo: "Uno", imagen: 7 }, { titulo: "Dos", imagen: 8 }] },
      sobreMi: { imagen: 9 },
    };

    expect(primeraFotoDelSitio(sitio)).toBe(7);
  });

  it("salta lo que no es un id de foto y las secciones sin foto", () => {
    const sitio = { config: {}, reels: { reels: [{ video: 4, imagen: null }, { video: 5, imagen: 12 }] }, pack: { imagen: 13 } };

    expect(primeraFotoDelSitio(sitio)).toBe(12);
  });

  it("una foto que llegó poblada (con su id) se lee igual", () => {
    expect(primeraFotoDelSitio({ hero: { escenas: [{ imagen: { id: 21, url: "/x" } }] } })).toBe(21);
  });

  it("un sitio sin fotos, o algo que no es un sitio, da null", () => {
    expect(primeraFotoDelSitio({ config: { nombre: "Sitio" }, reels: { reels: [{ video: 4 }] } })).toBeNull();
    expect(primeraFotoDelSitio(null)).toBeNull();
    expect(primeraFotoDelSitio("sitio")).toBeNull();
  });

  it("con el sitio sembrado de Sabrina es la foto de la primera escena de la portada", async () => {
    const sitio = await payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });

    expect(primeraFotoDelSitio(sitio)).toBe(sitio.hero.escenas[0]!.imagen);
  });
});

describe("direccionPublicaDelSitio", () => {
  it("arma la dirección con https desde el dominio", () => {
    expect(direccionPublicaDelSitio("sabrinabaez.com")).toBe("https://sabrinabaez.com");
  });

  it("no repite el protocolo si el dominio ya lo trae", () => {
    expect(direccionPublicaDelSitio("https://sabrinabaez.com")).toBe("https://sabrinabaez.com");
  });

  it("sin dominio no hay dirección", () => {
    expect(direccionPublicaDelSitio(null)).toBeNull();
    expect(direccionPublicaDelSitio("  ")).toBeNull();
  });
});
