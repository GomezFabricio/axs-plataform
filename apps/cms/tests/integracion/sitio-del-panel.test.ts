import type { Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { rutasDeArchivo } from "@/secciones/archivosEnUso";
import { seedSabrina } from "@/seed/sabrina";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, Sitio } from "@/payload-types";
import {
  etiquetaDeSeccion,
  etiquetaDelUso,
  globalDelSitio,
  primeraFotoDelSitio,
  rutaDelEditorDelSitio,
  sitioDeLaClienta,
  usosEnElSitio,
} from "@/panel/sitio";
import { direccionPublicaDelSitio } from "@/secciones/contrato/armarContenido";
import {
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";

/**
 * Cómo el panel encuentra el sitio de una clienta y dice dónde se usa un archivo: qué documento de `sitios`
 * es, cómo se llama cada sección y qué secciones usan un archivo, leído con el acceso de quien mira. Las
 * funciones del global (`globalDelSitio`, `etiquetaDeSeccion`) siguen hasta que se quite con él (tarea 19).
 */

// La búsqueda de rutas se cuenta sin cambiarla: `rutasQueUsan` llama a la suya por dentro, así que solo
// se cuentan las llamadas que hace el panel.
vi.mock("@/secciones/archivosEnUso", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/secciones/archivosEnUso")>();
  return { ...original, rutasDeArchivo: vi.fn(original.rutasDeArchivo) };
});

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

/** El sitio publicado de una clienta, leído sin acceso. */
async function sitioPublicadoDe(clienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta.id } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  });
  return docs[0]!;
}

/** Guarda un borrador sin publicar nada. */
async function guardarBorrador(sitio: Pick<Sitio, "id">, data: Record<string, unknown>): Promise<void> {
  await payload.update({
    collection: "sitios",
    id: sitio.id,
    data: data as never,
    draft: true,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Los datos de un sitio con su SEO apuntando a esta foto. */
function seoConFoto(foto: { id: number }): Record<string, unknown> {
  return { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto.id } };
}

/** El id de la foto de la primera escena de la portada, tal como se guardó (`depth: 0`). */
function fotoDeLaPortada(sitio: Sitio): number {
  const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
  const foto = portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : undefined;
  if (typeof foto !== "number") throw new Error("El sitio no tiene la foto de la portada");
  return foto;
}

describe("sitioDeLaClienta", () => {
  it("da el sitio de la clienta", async () => {
    const sitio = await sitioPublicadoDe(sabrina);
    const editora = await crearEditora(sabrina);

    const delPanel = await sitioDeLaClienta(await peticionDe(editora), sabrina.id);

    expect(delPanel?.id).toBe(sitio.id);
    expect(delPanel?.contenido.clienta).toBe(sabrina.id);
  });

  it("su última edición es la del último borrador, no la de lo publicado", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    await new Promise((resolver) => setTimeout(resolver, 20));
    await guardarBorrador(sitio, { nombre: "Nombre cambiado en el borrador" });
    const editora = await crearEditora(clienta);

    const delPanel = await sitioDeLaClienta(await peticionDe(editora), clienta.id);

    expect(delPanel?.actualizado).toBe((await ultimaVersionDe(sitio)).updatedAt);
    expect(delPanel?.actualizado).not.toBe((await sitioPublicadoDe(clienta)).updatedAt);
  });

  it("sin sitio da null", async () => {
    const sinSitio = await crearClienta();
    const editora = await crearEditora(sinSitio);

    expect(await sitioDeLaClienta(await peticionDe(editora), sinSitio.id)).toBeNull();
  });

  it("quien no tiene sitio.ver recibe null y no un error", async () => {
    const soloFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloFotos] });

    expect(await sitioDeLaClienta(await peticionDe(persona), sabrina.id)).toBeNull();
  });

  it("de otra clienta da null", async () => {
    const editoraDeOtra = await crearEditora(await crearClienta());

    expect(await sitioDeLaClienta(await peticionDe(editoraDeOtra), sabrina.id)).toBeNull();
  });

  it("un error que no es Forbidden se propaga, no se toma por falta de permiso", async () => {
    const falla = new Error("la base no responde");
    const req = {
      payload: {
        find: async () => {
          throw falla;
        },
      },
    } as unknown as PayloadRequest;

    await expect(sitioDeLaClienta(req, sabrina.id)).rejects.toBe(falla);
  });
});

describe("rutaDelEditorDelSitio", () => {
  it("es el documento del sitio en la colección, bajo la ruta del panel", () => {
    expect(rutaDelEditorDelSitio("/admin", { id: 7 })).toBe("/admin/collections/sitios/7");
    expect(rutaDelEditorDelSitio("/panel", { id: 7 })).toBe("/panel/collections/sitios/7");
  });
});

describe("etiquetaDelUso", () => {
  it("una sección dice la etiqueta de su tipo", () => {
    expect(etiquetaDelUso("secciones[sabrinaHero].escenas[].imagen")).toBe("Portada");
    expect(etiquetaDelUso("secciones[sabrinaReels].reels[].video")).toBe("Reels");
    expect(etiquetaDelUso("secciones[sobreMi].imagen")).toBe("Sobre mí");
  });

  it("la imagen de los buscadores dice Buscadores", () => {
    expect(etiquetaDelUso("seo.imagen")).toBe("Buscadores");
  });

  it("un grupo de ajustes sin texto propio, o un tipo que no está en el catálogo, cae a su clave con mayúscula inicial", () => {
    expect(etiquetaDelUso("logo.imagen")).toBe("Logo");
    expect(etiquetaDelUso("secciones[otraCosa].imagen")).toBe("OtraCosa");
  });
});

describe("usosEnElSitio", () => {
  /** El id de una foto que usa el sitio sembrado, y el de una recién subida que ninguna sección usa. */
  async function fotoEnUsoYFotoLibre(): Promise<{ enUso: number; libre: number }> {
    const libre = await subirMedio(sabrina, "Foto sin usar");
    return { enUso: fotoDeLaPortada(await sitioPublicadoDe(sabrina)), libre: libre.id };
  }

  it("quien puede ver el sitio recibe las secciones que usan el archivo, con su etiqueta", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);

    const usos = await usosEnElSitio(await peticionDe(editora), sabrina.id);

    expect(usos("medios", enUso)).toContain("Portada");
  });

  it("ordena las rutas de campos una vez por biblioteca, no una por archivo", async () => {
    const { enUso, libre } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);
    const usos = await usosEnElSitio(await peticionDe(editora), sabrina.id);
    vi.mocked(rutasDeArchivo).mockClear();

    for (const id of [enUso, libre, enUso, libre, enUso]) usos("medios", id);
    usos("videos", 1);
    usos("videos", 2);

    expect(vi.mocked(rutasDeArchivo).mock.calls.map(([, , biblioteca]) => biblioteca)).toEqual(["medios", "videos"]);
    expect(usos("medios", enUso)).toContain("Portada");
  });

  it("un video de un reel dice Reels", async () => {
    const reels = (await sitioPublicadoDe(sabrina)).secciones?.find((seccion) => seccion.blockType === "sabrinaReels");
    const video = reels?.blockType === "sabrinaReels" ? reels.reels?.[0]?.video : undefined;
    if (typeof video !== "number") throw new Error("El sitio de Sabrina no tiene un video en los reels");
    const editora = await crearEditora(sabrina);

    const usos = await usosEnElSitio(await peticionDe(editora), sabrina.id);

    expect(usos("videos", video)).toEqual(["Reels"]);
    // El id de un video no es el de una foto: las bibliotecas se miran por separado.
    expect(usos("medios", video)).not.toContain("Reels");
  });

  it("un archivo que ninguna sección usa no tiene usos", async () => {
    const { libre } = await fotoEnUsoYFotoLibre();
    const editora = await crearEditora(sabrina);

    const usos = await usosEnElSitio(await peticionDe(editora), sabrina.id);

    expect(usos("medios", libre)).toEqual([]);
  });

  it("la imagen de los buscadores dice Buscadores", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const soloSeo = await subirMedio(clienta, "Solo en los buscadores");
    await guardarBorrador(sitio, seoConFoto(soloSeo));
    const editora = await crearEditora(clienta);

    const usos = await usosEnElSitio(await peticionDe(editora), clienta.id);

    expect(usos("medios", soloSeo.id)).toEqual(["Buscadores"]);
  });

  it("una foto de la portada que también está en los buscadores dice los dos, las secciones primero", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const portada = fotoDeLaPortada(sitio);
    await guardarBorrador(sitio, seoConFoto({ id: portada }));
    const editora = await crearEditora(clienta);

    const usos = await usosEnElSitio(await peticionDe(editora), clienta.id);

    expect(usos("medios", portada)).toEqual(["Portada", "Buscadores"]);
  });

  it("cuenta lo publicado y el último borrador", async () => {
    const clienta = await crearClienta();
    const publicada = await subirMedio(clienta, "La publicada");
    const sitio = await crearSitio(clienta, { datos: seoConFoto(publicada) });
    const delBorrador = await subirMedio(clienta, "La del borrador");
    await guardarBorrador(sitio, seoConFoto(delBorrador));
    const editora = await crearEditora(clienta);

    const usos = await usosEnElSitio(await peticionDe(editora), clienta.id);

    // La publicada ya no está en el borrador y el borrador todavía no está publicado: las dos cuentan.
    expect(usos("medios", publicada.id)).toEqual(["Buscadores"]);
    expect(usos("medios", delBorrador.id)).toEqual(["Buscadores"]);
  });

  it("quien ve fotos pero no el sitio recibe usos vacíos, sin error", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const soloFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloFotos] });

    const usos = await usosEnElSitio(await peticionDe(persona), sabrina.id);

    expect(usos("medios", enUso)).toEqual([]);
  });

  it("quien tiene el permiso pero es de otra clienta recibe usos vacíos, sin error", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const editoraDeOtra = await crearEditora(await crearClienta());

    const usos = await usosEnElSitio(await peticionDe(editoraDeOtra), sabrina.id);

    expect(usos("medios", enUso)).toEqual([]);
  });

  it("una clienta sin sitio, o sin clienta, no tiene usos", async () => {
    const { enUso } = await fotoEnUsoYFotoLibre();
    const sinSitio = await crearClienta();
    const editora = await crearEditora(sinSitio);

    expect((await usosEnElSitio(await peticionDe(editora), sinSitio.id))("medios", enUso)).toEqual([]);
    expect((await usosEnElSitio(await peticionDe(editora), null))("medios", enUso)).toEqual([]);
  });

  it("un error que no es Forbidden se propaga, no se toma por falta de permiso", async () => {
    // Un `req` cuyo `payload` conoce las colecciones reales, pero cuyo `find` falla con un error común.
    const falla = new Error("la base no responde");
    const req = {
      payload: {
        collections: payload.collections,
        find: async () => {
          throw falla;
        },
      },
    } as unknown as PayloadRequest;

    await expect(usosEnElSitio(req, sabrina.id)).rejects.toBe(falla);
  });
});

describe("primeraFotoDelSitio", () => {
  it("es la foto de la primera sección visible, en el orden de la lista", () => {
    const sitio = {
      secciones: [
        { blockType: "sabrinaHero", visible: true, escenas: [{ titulo: "Uno", imagen: 7 }, { titulo: "Dos", imagen: 8 }] },
        { blockType: "sobreMi", visible: true, imagen: 9 },
      ],
    };

    expect(primeraFotoDelSitio(sitio)).toBe(7);
  });

  it("con la portada oculta, la de la siguiente sección visible", () => {
    const sitio = {
      secciones: [
        { blockType: "sabrinaHero", visible: false, escenas: [{ imagen: 7 }] },
        { blockType: "sobreMi", visible: true, imagen: 9 },
      ],
    };

    expect(primeraFotoDelSitio(sitio)).toBe(9);
  });

  it("una sección oculta no cuenta: sin otra foto visible se usa la de los buscadores, y sin ella, ninguna", () => {
    const oculta = { blockType: "sobreMi", visible: false, imagen: 9 };

    expect(primeraFotoDelSitio({ secciones: [oculta], seo: { imagen: 30 } })).toBe(30);
    expect(primeraFotoDelSitio({ secciones: [oculta], seo: { imagen: null } })).toBeNull();
    expect(primeraFotoDelSitio({ secciones: [oculta] })).toBeNull();
  });

  it("la foto de una sección visible gana sobre la de los buscadores", () => {
    expect(primeraFotoDelSitio({ secciones: [{ blockType: "sobreMi", visible: true, imagen: 9 }], seo: { imagen: 30 } })).toBe(9);
  });

  it("salta lo que no es un id de foto y las secciones sin foto", () => {
    const sitio = {
      secciones: [
        { blockType: "faq", visible: true, items: [{ pregunta: "¿Cómo?", respuesta: "Así." }] },
        { blockType: "sabrinaReels", visible: true, reels: [{ video: 4, imagen: null }, { video: 5, imagen: 12 }] },
        { blockType: "sabrinaPack", visible: true, imagen: 13 },
      ],
    };

    expect(primeraFotoDelSitio(sitio)).toBe(12);
  });

  it("una foto que llegó poblada (con su id) se lee igual", () => {
    const sitio = { secciones: [{ blockType: "sabrinaHero", visible: true, escenas: [{ imagen: { id: 21, url: "/x" } }] }] };

    expect(primeraFotoDelSitio(sitio)).toBe(21);
  });

  it("un sitio sin fotos, o algo que no es un sitio, da null", () => {
    expect(primeraFotoDelSitio({ secciones: [{ blockType: "sabrinaReels", visible: true, reels: [{ video: 4 }] }] })).toBeNull();
    expect(primeraFotoDelSitio({ secciones: null })).toBeNull();
    expect(primeraFotoDelSitio({})).toBeNull();
    expect(primeraFotoDelSitio(null)).toBeNull();
    expect(primeraFotoDelSitio("sitio")).toBeNull();
  });

  it("con el sitio sembrado de Sabrina es la foto de la primera escena de la portada", async () => {
    expect(primeraFotoDelSitio(await sitioPublicadoDe(sabrina))).toBe(fotoDeLaPortada(await sitioPublicadoDe(sabrina)));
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
