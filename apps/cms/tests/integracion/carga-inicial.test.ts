import path from "node:path";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import { obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * Carga inicial del contenido de Sabrina. Repetirla no debe duplicar clientas, fotos, videos ni
 * contenido: es lo que permite volver a correr el seed sin ensuciar una base ya cargada.
 */

/** Nombres de archivo distintos entre las fotos del contenido de referencia (hero-1 y hero-2 se repiten). */
function archivosDelFixture(): Set<string> {
  const archivos = new Set<string>();
  const recorrer = (valor: unknown): void => {
    if (Array.isArray(valor)) valor.forEach(recorrer);
    else if (typeof valor === "object" && valor !== null) {
      const objeto = valor as Record<string, unknown>;
      if (typeof objeto["textoAlternativo"] === "string" && typeof objeto["url"] === "string") {
        archivos.add(path.basename(objeto["url"]));
      } else {
        Object.values(objeto).forEach(recorrer);
      }
    }
  };
  recorrer(contenidoDeSabrina);
  return archivos;
}

async function contar(payload: Payload): Promise<{ clientas: number; medios: number; videos: number; sitios: number }> {
  const clientas = await payload.count({ collection: "clientas", overrideAccess: true });
  const medios = await payload.count({ collection: "medios", overrideAccess: true });
  const videos = await payload.count({ collection: "videos", overrideAccess: true });
  const sitios = await payload.count({ collection: "sitios", overrideAccess: true });
  return { clientas: clientas.totalDocs, medios: medios.totalDocs, videos: videos.totalDocs, sitios: sitios.totalDocs };
}

/**
 * Lo publicado del sitio de Sabrina sin lo que Payload regenera en cada guardado: las fechas y los ids de las
 * filas de cada lista y de cada sección. Lo que queda es el contenido y los ids de las fotos y los videos.
 */
async function contenidoDelSitio(payload: Payload): Promise<unknown> {
  const { docs } = await payload.find({
    collection: "sitios",
    where: { "clienta.slug": { equals: "sabrina" } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const limpiar = (valor: unknown): unknown => {
    if (Array.isArray(valor)) return valor.map(limpiar);
    if (typeof valor === "object" && valor !== null) {
      return Object.fromEntries(
        Object.entries(valor)
          .filter(([clave]) => !["id", "createdAt", "updatedAt"].includes(clave))
          .map(([clave, resto]) => [clave, limpiar(resto)]),
      );
    }
    return valor;
  };
  return limpiar(docs[0]);
}

describe("carga inicial de Sabrina", () => {
  let payload: Payload;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
  });

  it("carga el contenido de Sabrina y repetirla no duplica nada", async () => {
    await seedSabrina(payload);
    const antes = await contar(payload);
    const contenidoAntes = await contenidoDelSitio(payload);

    await seedSabrina(payload);

    expect(await contar(payload)).toEqual(antes);
    expect(await contenidoDelSitio(payload)).toEqual(contenidoAntes);
    expect(antes.clientas).toBe(1);
    // El sitio, en la colección de sitios: es de donde sale lo que sirve el endpoint.
    expect(antes.sitios).toBe(1);
    // Una foto por archivo distinto del contenido de referencia: las que se repiten entre secciones se reusan.
    expect(antes.medios).toBe(archivosDelFixture().size);
    expect(antes.medios).toBeGreaterThan(0);
    // Un video por reel del contenido de referencia.
    expect(antes.videos).toBe(5);
  });

  // Hasta la tarea 19 la carga inicial copiaba el global y no pisaba un sitio que ya existiera. Desde entonces lo
  // vuelve a dejar con el contenido de referencia, también lo que la referencia deja vacío (la bandera) y lo que
  // está guardado solo en un borrador.
  it("repetirla devuelve el sitio de Sabrina al contenido de referencia, publicado", async () => {
    await seedSabrina(payload);
    const referencia = await contenidoDelSitio(payload);
    const { docs } = await payload.find({ collection: "sitios", where: { "clienta.slug": { equals: "sabrina" } }, limit: 1, depth: 0, overrideAccess: true });
    const sitio = docs[0]!;
    const opciones = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;
    await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Editado en el panel", bandera: { texto: "Bandera puesta en el panel" } },
      ...opciones,
    });
    await payload.update({ collection: "sitios", id: sitio.id, draft: true, data: { nombre: "Borrador del panel" }, ...opciones });

    await seedSabrina(payload);

    const despues = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
    expect(despues._status).toBe("published");
    expect(despues.nombre).toBe(contenidoDeSabrina.ajustes.nombre);
    expect(await contenidoDelSitio(payload)).toEqual(referencia);
    expect((await contar(payload)).sitios).toBe(1);
  });
});
