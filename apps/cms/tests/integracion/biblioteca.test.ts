import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { archivosDelEspacio } from "@/panel/datos/archivosDelEspacio";
import type { ArchivoDeLaBiblioteca } from "@/panel/datos/archivosDelEspacio";
import { seedSabrina } from "@/seed/sabrina";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, Sitio } from "@/payload-types";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
  subirVideo,
} from "../soporte/fabricas";
import { elegirEspacioDe } from "../soporte/http";

/**
 * La lista de la biblioteca de fotos y videos del espacio (DP19): lo que lee la vista `fotosYVideos`
 * con el acceso de quien mira, en el espacio de una clienta. Es presentación: lo que cada persona
 * puede ver lo siguen decidiendo las reglas de acceso de `medios` y `videos`.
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

/** La clave de un archivo en la lista: los ids de `medios` y de `videos` se pueden repetir entre sí. */
function claveDe(archivo: Pick<ArchivoDeLaBiblioteca, "coleccion" | "id">): string {
  return `${archivo.coleccion}:${archivo.id}`;
}

/** Fija cuándo se creó un archivo, para que el orden de la lista no dependa del reloj. */
async function creadoEl(coleccion: "medios" | "videos", id: number, fecha: string): Promise<void> {
  await payload.update({ collection: coleccion, id, data: { createdAt: fecha }, overrideAccess: true });
}

/** El sitio sembrado de Sabrina, tal como se publicó (`depth: 0`). */
async function sitioDeSabrina(): Promise<Sitio> {
  const { docs } = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: sabrina.id } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  });
  return docs[0]!;
}

/** La foto de la primera escena de la portada de un sitio, tal como se guardó. */
function fotoDeLaPortada(sitio: Sitio): number {
  const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
  const foto = portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : undefined;
  if (typeof foto !== "number") throw new Error("El sitio no tiene la foto de la portada");
  return foto;
}

/** Lo que el sitio sembrado de Sabrina usa: la foto de la primera portada y el video del primer reel. */
async function archivosEnUsoDelSitio(): Promise<{ foto: number; video: number }> {
  const sitio = await sitioDeSabrina();
  const reels = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaReels");
  const video = reels?.blockType === "sabrinaReels" ? reels.reels?.[0]?.video : undefined;
  if (typeof video !== "number") throw new Error("El sitio de Sabrina no tiene un video en los reels");
  return { foto: fotoDeLaPortada(sitio), video };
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

describe("archivosDelEspacio", () => {
  it("lista las fotos y los videos de la clienta del espacio, más nuevos primero, cada uno con dónde está en uso", async () => {
    const { foto, video } = await archivosEnUsoDelSitio();
    const fotoNueva = await subirMedio(sabrina, "Foto nueva de la biblioteca");
    const videoNuevo = await subirVideo(sabrina, "Video nuevo de la biblioteca");
    await creadoEl("medios", fotoNueva.id, "2099-01-02T00:00:00.000Z");
    await creadoEl("videos", videoNuevo.id, "2099-01-01T00:00:00.000Z");
    const duena = await crearDuena(sabrina);

    const archivos = await archivosDelEspacio(await peticionDe(duena));

    expect(archivos).not.toBeNull();
    const lista = archivos!;
    // Más nuevos primero, con fotos y videos mezclados.
    expect(lista.slice(0, 2).map(claveDe)).toEqual([claveDe({ coleccion: "medios", id: fotoNueva.id }), claveDe({ coleccion: "videos", id: videoNuevo.id })]);
    expect(lista.map((archivo) => archivo.creado)).toEqual([...lista.map((archivo) => archivo.creado)].sort().reverse());
    // Cada archivo trae su título, su dirección y dónde se usa.
    expect(lista[0]).toMatchObject({ coleccion: "medios", titulo: "Foto nueva de la biblioteca", enUso: [] });
    expect(lista[1]).toMatchObject({ coleccion: "videos", titulo: "Video nuevo de la biblioteca", enUso: [] });
    expect(lista[0]!.url).toMatch(/^\/api\/medios\/file\//);
    expect(lista[1]!.url).toMatch(/^\/api\/videos\/file\//);
    expect(lista.find((archivo) => claveDe(archivo) === claveDe({ coleccion: "medios", id: foto }))?.enUso).toContain("Portada");
    expect(lista.find((archivo) => claveDe(archivo) === claveDe({ coleccion: "videos", id: video }))?.enUso).toContain("Reels");
  });

  it("cada foto dice si está marcada como ilustrativa, y un video nunca", async () => {
    const clienta = await crearClienta();
    const ilustrativa = await subirMedio(clienta, "Frasco ilustrativo", { esIlustrativa: true });
    const real = await subirMedio(clienta, "Foto real");
    const video = await subirVideo(clienta, "Video de la biblioteca");
    const duena = await crearDuena(clienta);

    const archivos = await archivosDelEspacio(await peticionDe(duena));

    const de = (coleccion: "medios" | "videos", id: number) => archivos!.find((archivo) => claveDe(archivo) === claveDe({ coleccion, id }));
    expect(de("medios", ilustrativa.id)?.esIlustrativa).toBe(true);
    expect(de("medios", real.id)?.esIlustrativa).toBe(false);
    expect(de("videos", video.id)?.esIlustrativa).toBe(false);
  });

  it("una foto que usa el último borrador dice en uso en la sección que la usa", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const delBorrador = await subirMedio(clienta, "Foto solo en el borrador");
    const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
    if (portada?.blockType !== "sabrinaHero") throw new Error("El sitio de prueba no tiene portada");
    // La portada del borrador usa la foto nueva; lo publicado sigue con la anterior.
    const escenas = (portada.escenas ?? []).map((escena, indice) => (indice === 0 ? { ...escena, imagen: delBorrador.id } : escena));
    await guardarBorrador(sitio, { secciones: (sitio.secciones ?? []).map((seccion) => (seccion === portada ? { ...portada, escenas } : seccion)) });
    const duena = await crearDuena(clienta);

    const archivos = await archivosDelEspacio(await peticionDe(duena));

    expect(archivos!.find((archivo) => claveDe(archivo) === claveDe({ coleccion: "medios", id: delBorrador.id }))?.enUso).toEqual(["Portada"]);
  });

  it("la imagen de los buscadores dice en uso en Buscadores", async () => {
    const clienta = await crearClienta();
    const alCompartir = await subirMedio(clienta, "Imagen al compartir");
    await crearSitio(clienta, { datos: { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: alCompartir.id } } });
    const duena = await crearDuena(clienta);

    const archivos = await archivosDelEspacio(await peticionDe(duena));

    expect(archivos!.find((archivo) => claveDe(archivo) === claveDe({ coleccion: "medios", id: alCompartir.id }))?.enUso).toEqual(["Buscadores"]);
  });

  it("un video de un reel dice en uso en Reels", async () => {
    const { video } = await archivosEnUsoDelSitio();
    const duena = await crearDuena(sabrina);

    const archivos = await archivosDelEspacio(await peticionDe(duena));

    expect(archivos!.find((archivo) => claveDe(archivo) === claveDe({ coleccion: "videos", id: video }))?.enUso).toEqual(["Reels"]);
  });

  it("no lista lo de otra clienta aunque quien mira sea de Axs", async () => {
    const otra = await crearClienta();
    const fotoDeOtra = await subirMedio(otra, "Foto de otra clienta");
    const videoDeOtra = await subirVideo(otra, "Video de otra clienta");
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: sabrina.id });

    const archivos = await archivosDelEspacio(await peticionDe(duenoDeAxs));

    const claves = archivos!.map(claveDe);
    expect(claves).not.toContain(claveDe({ coleccion: "medios", id: fotoDeOtra.id }));
    expect(claves).not.toContain(claveDe({ coleccion: "videos", id: videoDeOtra.id }));
    expect(archivos!.length).toBeGreaterThan(0);
  });

  it("sin fotos.ver no lista fotos, y sí videos con videos.ver", async () => {
    await subirMedio(sabrina, "Foto que no se ve");
    await subirVideo(sabrina, "Video que se ve");
    const soloVideos = await crearPerfil({ tipo: "clienta", permisos: ["videos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloVideos] });

    const archivos = await archivosDelEspacio(await peticionDe(persona));

    expect(archivos).not.toBeNull();
    expect(archivos!.length).toBeGreaterThan(0);
    expect(archivos!.every((archivo) => archivo.coleccion === "videos")).toBe(true);
  });

  it("sin videos.ver no lista videos, y sí fotos con fotos.ver", async () => {
    const soloFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloFotos] });

    const archivos = await archivosDelEspacio(await peticionDe(persona));

    expect(archivos!.length).toBeGreaterThan(0);
    expect(archivos!.every((archivo) => archivo.coleccion === "medios")).toBe(true);
  });

  it("quien ve fotos pero no el sitio ve la biblioteca con la línea de uso vacía, no un 403", async () => {
    const { foto } = await archivosEnUsoDelSitio();
    const soloFotos = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [soloFotos] });

    const archivos = await archivosDelEspacio(await peticionDe(persona));

    const delSitio = archivos!.find((archivo) => archivo.id === foto);
    expect(delSitio).toBeDefined();
    expect(archivos!.flatMap((archivo) => archivo.enUso)).toEqual([]);
  });

  it("en el espacio Axs devuelve null", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    expect(await archivosDelEspacio(await peticionDe(duenoDeAxs))).toBeNull();
  });

  it("sin sesión devuelve null", async () => {
    const peticion = await peticionDe(await crearAdministradorAxs());
    peticion.user = null;

    expect(await archivosDelEspacio(peticion)).toBeNull();
  });
});
