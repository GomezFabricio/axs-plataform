import { existsSync } from "node:fs";
import path from "node:path";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta, Medio, Sitio, Video } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { archivosDeLaClientaDelSitio } from "@/secciones/reglas/hooks";
import {
  contenidoMinimoDeSitio,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  publicadoDe,
  subirMedio,
  subirVideo,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { sinElHook } from "../soporte/sinElHook";

/**
 * La guardia que impide borrar una foto o un video en uso mira los sitios: lo publicado y el último
 * borrador de cada uno, no las versiones viejas (diseño, sección 15). Cada test crea su cliente, su
 * sitio y sus archivos, y comprueba que el archivo siguió en la base y en el disco cuando se rechaza.
 */

const MENSAJE_FOTO_EN_USO = "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.";
const MENSAJE_VIDEO_EN_USO = "Este video está en uso en el sitio. Primero hay que reemplazarlo en el contenido.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function mensajesDeError(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string }> };
  return (cuerpo.errors ?? []).map((error) => error.message);
}

async function clienteConSitio(
  datos?: (clienta: Clienta) => Promise<Record<string, unknown>>,
): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  const sitio = await crearSitio(clienta, datos ? { datos: await datos(clienta) } : undefined);
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** Los datos de un sitio con su SEO apuntando a esta foto. */
function seoConFoto(foto: Pick<Medio, "id">): Record<string, unknown> {
  return { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto.id } };
}

/** El id de la foto de la primera escena de la portada, tal como se guardó (`depth: 0`). */
function fotoDeLaPortada(sitio: Sitio): number {
  const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
  const foto = portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : undefined;
  if (typeof foto !== "number") throw new Error("El sitio de prueba no tiene la foto de la portada");
  return foto;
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

/** Publica estos datos. */
async function publicar(sitio: Pick<Sitio, "id">, data: Record<string, unknown>): Promise<void> {
  await payload.update({
    collection: "sitios",
    id: sitio.id,
    data: data as never,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Dónde guarda Payload el archivo de una foto (la carpeta de medios) o de un video (su subcarpeta). */
function archivoEnDisco(archivo: Pick<Medio | Video, "filename">, carpeta = ""): string {
  return path.join(process.env["MEDIA_DIR"]!, carpeta, archivo.filename!);
}

async function cuantos(coleccion: "medios" | "videos", id: number): Promise<number> {
  const { totalDocs } = await payload.count({ collection: coleccion, where: { id: { equals: id } }, overrideAccess: true });
  return totalDocs;
}

/** Pide borrar la foto como la Titular y comprueba que se rechazó y que nada se perdió. */
async function seRechazaBorrarLaFoto(foto: Medio, titular: UsuarioDeTest): Promise<void> {
  expect(existsSync(archivoEnDisco(foto))).toBe(true);

  const respuesta = await pedir("DELETE", `/api/medios/${foto.id}`, { como: titular });

  expect(respuesta.status).toBe(400);
  expect(await mensajesDeError(respuesta)).toContain(MENSAJE_FOTO_EN_USO);
  expect(await cuantos("medios", foto.id)).toBe(1);
  expect(existsSync(archivoEnDisco(foto))).toBe(true);
}

describe("fotos que usa un sitio", () => {
  it("no se borra una foto que usa lo publicado de un sitio", async () => {
    const { sitio, titular } = await clienteConSitio();
    const foto = await payload.findByID({ collection: "medios", id: fotoDeLaPortada(sitio), overrideAccess: true });

    await seRechazaBorrarLaFoto(foto, titular);
  });

  it("no se borra una foto que usa solo el último borrador", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const foto = await subirMedio(clienta, "Foto solo en el borrador");
    await guardarBorrador(sitio, seoConFoto(foto));
    // La foto no está en lo publicado: solo la ve el borrador.
    expect((await publicadoDe(sitio))?.seo?.imagen ?? null).toBeNull();
    expect((await ultimaVersionDe(sitio)).seo?.imagen).toBe(foto.id);

    await seRechazaBorrarLaFoto(foto, titular);
  });

  it("no se borra una foto que usa lo publicado aunque el último borrador ya no la use", async () => {
    const { clienta, sitio, titular } = await clienteConSitio(async (clienta) => seoConFoto(await subirMedio(clienta, "La publicada")));
    const publicada = (await publicadoDe(sitio))?.seo?.imagen;
    if (typeof publicada !== "number") throw new Error("El sitio de prueba no tiene imagen del SEO");
    await guardarBorrador(sitio, seoConFoto(await subirMedio(clienta, "La del borrador")));
    expect((await ultimaVersionDe(sitio)).seo?.imagen).not.toBe(publicada);
    const foto = await payload.findByID({ collection: "medios", id: publicada, overrideAccess: true });

    await seRechazaBorrarLaFoto(foto, titular);
  });

  it("no se borra la imagen del SEO de un sitio", async () => {
    const { clienta, titular } = await clienteConSitio(async (clienta) => seoConFoto(await subirMedio(clienta)));
    const sitio = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
    const fotoDelSeo = sitio.docs[0]?.seo?.imagen;
    if (typeof fotoDelSeo !== "number") throw new Error("El sitio de prueba no tiene imagen del SEO");
    const foto = await payload.findByID({ collection: "medios", id: fotoDelSeo, overrideAccess: true });

    await seRechazaBorrarLaFoto(foto, titular);
  });

  it("no se borra una foto que usa el borrador de un sitio de otro cliente", async () => {
    const { clienta: duena } = await clienteConSitio();
    const foto = await subirMedio(duena, "Foto de otro cliente");
    const otro = await clienteConSitio();
    // La guardia mira todos los sitios, no solo los del cliente del archivo: hay datos de antes de que
    // `archivosDeLaClientaDelSitio` (tarea 6) impidiera guardar un archivo ajeno, y esta es la forma de
    // reproducirlos. Con la regla puesta, ese guardado se rechaza (lo prueba reglas-de-cada-guardado.test.ts).
    await sinElHook(archivosDeLaClientaDelSitio, () => guardarBorrador(otro.sitio, seoConFoto(foto)));

    await seRechazaBorrarLaFoto(foto, await crearDuena(duena));
  });

  it("se borra una foto que solo usaba una versión vieja", async () => {
    const { clienta, sitio, titular } = await clienteConSitio(async (clienta) => seoConFoto(await subirMedio(clienta, "La vieja")));
    const vieja = (await publicadoDe(sitio))?.seo?.imagen;
    if (typeof vieja !== "number") throw new Error("El sitio de prueba no tiene imagen del SEO");
    await publicar(sitio, seoConFoto(await subirMedio(clienta, "La nueva")));
    expect((await publicadoDe(sitio))?.seo?.imagen).not.toBe(vieja);
    const archivo = (await payload.findByID({ collection: "medios", id: vieja, overrideAccess: true })).filename!;

    const respuesta = await pedir("DELETE", `/api/medios/${vieja}`, { como: titular });

    expect(respuesta.status).toBe(200);
    expect(await cuantos("medios", vieja)).toBe(0);
    expect(existsSync(path.join(process.env["MEDIA_DIR"]!, archivo))).toBe(false);
  });

  it("restaurar una versión cuya foto se borró deja el campo vacío y publicarla falla por obligatorio", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const vieja = fotoDeLaPortada(sitio);
    const nueva = await subirMedio(clienta, "Foto nueva de la portada");
    const secciones = (await ultimaVersionDe(sitio)).secciones!.map((seccion) =>
      seccion.blockType === "sabrinaHero"
        ? { ...seccion, escenas: seccion.escenas!.map((escena) => ({ ...escena, imagen: nueva.id })) }
        : seccion,
    );
    await publicar(sitio, { secciones });
    expect((await pedir("DELETE", `/api/medios/${vieja}`, { como: titular })).status).toBe(200);
    const { docs } = await payload.findVersions({
      collection: "sitios",
      where: { parent: { equals: sitio.id } },
      sort: "createdAt",
      depth: 0,
      overrideAccess: true,
    });
    const versionVieja = docs[0];
    if (!versionVieja) throw new Error("El sitio no tiene versiones");

    // Restaurarla publicada falla por obligatorio: la foto ya no existe.
    const comoPublicada = await pedir("POST", `/api/sitios/versions/${versionVieja.id}`, { como: titular });
    expect(comoPublicada.status).toBe(400);
    expect(await cuantos("medios", vieja)).toBe(0);

    const restaurada = await pedir("POST", `/api/sitios/versions/${versionVieja.id}?draft=true`, { como: titular });

    expect(restaurada.status).toBe(200);
    const portada = (await ultimaVersionDe(sitio)).secciones!.find((seccion) => seccion.blockType === "sabrinaHero");
    expect(portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : "no es la portada").toBeNull();

    // Publicar el borrador restaurado, como lo manda el panel: con las secciones que tiene.
    const publicada = await pedir("PATCH", `/api/sitios/${sitio.id}`, {
      como: titular,
      json: { secciones: (await ultimaVersionDe(sitio)).secciones, _status: "published" },
    });

    expect(publicada.status).toBe(400);
    // El mensaje y la ruta que da Payload 3.93.0 para un campo obligatorio vacío.
    const cuerpo = (await publicada.json()) as { errors: Array<{ data: { errors: Array<{ message: string; path: string }> } }> };
    expect(cuerpo.errors[0]?.data.errors).toEqual([
      expect.objectContaining({ path: "secciones.0.escenas.0.imagen", message: "Este campo es obligatorio." }),
    ]);
  });
});

describe("videos que usa un sitio", () => {
  it("no se borra un video de un reel de un sitio", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Portada del reel");
    const video = await subirVideo(clienta, "Reel de prueba");
    const base = await contenidoMinimoDeSitio(clienta);
    const reels = {
      blockType: "sabrinaReels",
      variante: "pasarela",
      visible: true,
      reels: [{ titulo: "Un reel", video: video.id, imagen: foto.id }],
    };
    await crearSitio(clienta, { datos: { secciones: [...(base["secciones"] as unknown[]), reels] } });
    const titular = await crearDuena(clienta);
    expect(existsSync(archivoEnDisco(video, "videos"))).toBe(true);

    const respuesta = await pedir("DELETE", `/api/videos/${video.id}`, { como: titular });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDeError(respuesta)).toContain(MENSAJE_VIDEO_EN_USO);
    expect(await cuantos("videos", video.id)).toBe(1);
    expect(existsSync(archivoEnDisco(video, "videos"))).toBe(true);
  });
});

describe("el sitio que deja la carga inicial", () => {
  // Hasta la tarea 19 esto lo probaba el global `sitio-sabrina`; desde entonces la carga inicial escribe el sitio.
  it("protege la foto de su portada", async () => {
    await seedSabrina(payload);
    const { docs } = await payload.find({ collection: "sitios", where: { "clienta.slug": { equals: "sabrina" } }, limit: 1, depth: 0, overrideAccess: true });
    const portada = docs[0]?.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
    const foto = portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : undefined;
    if (typeof foto !== "number") throw new Error("El contenido sembrado no tiene la foto de la portada");

    await expect(payload.delete({ collection: "medios", id: foto, overrideAccess: true })).rejects.toThrow(MENSAJE_FOTO_EN_USO);
    expect(await cuantos("medios", foto)).toBe(1);
  });
});
