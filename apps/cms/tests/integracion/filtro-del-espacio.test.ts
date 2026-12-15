import type { Payload, Where } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Medio, Usuario, Video } from "@/payload-types";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPersona,
  imagenDePrueba,
  obtenerPayloadDeTest,
  perfilEditora,
  peticionDe,
  subirMedio,
  subirVideo,
  videoDePrueba,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../soporte/http";

/**
 * El filtro del espacio (DP14) y la clienta por defecto de un archivo nuevo (DP15). Los dos son
 * presentación: el filtro solo lo aplica el panel (`admin.baseFilter`), y lo que cada persona ve
 * lo siguen decidiendo las reglas de acceso; la clienta del espacio es un valor por defecto, y
 * quien decide la clienta de un archivo sigue siendo `asignarClientaDelArchivo` (regla 12).
 */

const MENSAJE_FALTA_CLIENTA = "Hay que elegir de qué clienta es este archivo.";

type ColeccionDelEspacio = "medios" | "videos" | "usuarios";

let payload: Payload;
let clientaA: Clienta;
let clientaB: Clienta;
let medioA: Medio;
let medioB: Medio;
let videoA: Video;
let videoB: Video;
let duenaDeA: UsuarioDeTest;
let duenaDeB: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta();
  clientaB = await crearClienta();
  medioA = await subirMedio(clientaA, "Foto de A");
  medioB = await subirMedio(clientaB, "Foto de B");
  videoA = await subirVideo(clientaA, "Video de A");
  videoB = await subirVideo(clientaB, "Video de B");
  duenaDeA = await crearDuena(clientaA);
  duenaDeB = await crearDuena(clientaB);
});

/** El `baseFilter` de la colección tal como lo llama el panel al armar la lista. */
async function filtroDe(slug: ColeccionDelEspacio, usuario: Usuario): Promise<Where | null> {
  const baseFilter = payload.collections[slug].config.admin.baseFilter;
  if (!baseFilter) throw new Error(`${slug} no tiene baseFilter`);
  return baseFilter({ req: await peticionDe(usuario), limit: 10, page: 1, sort: "-createdAt" });
}

/** Los ids que la colección le devuelve por la API a esa persona, sin filtro del espacio. */
async function idsPorLaApi(slug: "medios" | "videos", como: UsuarioDeTest): Promise<number[]> {
  const respuesta = await pedir("GET", `/api/${slug}?depth=0&limit=100`, { como });
  expect(respuesta.status).toBe(200);
  const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
  return docs.map((doc) => doc.id);
}

/** Lo que Payload lista de la colección con ese filtro, con el acceso de esa persona. */
async function idsConElFiltro(slug: ColeccionDelEspacio, usuario: Usuario, where: Where): Promise<number[]> {
  const { docs } = await payload.find({
    collection: slug,
    where,
    req: await peticionDe(usuario),
    overrideAccess: false,
    depth: 0,
    pagination: false,
  });
  return docs.map((doc) => doc.id);
}

function enElEspacioDe(clienta: Clienta) {
  return { tipo: "clienta", clienta: clienta.id } as const;
}

function idDe(relacion: number | { id: number } | null | undefined): number | undefined {
  return typeof relacion === "object" && relacion !== null ? relacion.id : (relacion ?? undefined);
}

/** Sube una foto por HTTP, como lo hace el panel. Sin `clienta`, el pedido no la nombra. */
function subirFoto(como: UsuarioDeTest, clienta?: Clienta): Promise<Response> {
  return pedir("POST", "/api/medios", {
    como,
    archivo: imagenDePrueba(),
    campos: { textoAlternativo: "Subida en el espacio", ...(clienta ? { clienta: clienta.id } : {}) },
  });
}

/** La clienta con la que quedó guardado el archivo que creó la respuesta. */
async function clientaGuardada(slug: "medios" | "videos", respuesta: Response): Promise<number | undefined> {
  expect(respuesta.status).toBe(201);
  const { doc } = (await respuesta.json()) as { doc: { id: number } };
  const guardado = await payload.findByID({ collection: slug, id: doc.id, depth: 0, overrideAccess: true });
  return idDe(guardado.clienta);
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => [
    error.message ?? "",
    ...(error.data?.errors ?? []).map((delCampo) => delCampo.message ?? ""),
  ]);
}

describe("el filtro de las listas del panel", () => {
  it("en el espacio de una clienta, el filtro de medios deja solo sus fotos", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    const filtro = await filtroDe("medios", duenoDeAxs);

    expect(filtro).toEqual({ clienta: { equals: clientaA.id } });
    const ids = await idsConElFiltro("medios", duenoDeAxs, filtro as Where);
    expect(ids).toContain(medioA.id);
    expect(ids).not.toContain(medioB.id);
  });

  it("videos usa el mismo filtro", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    const filtro = await filtroDe("videos", duenoDeAxs);

    expect(filtro).toEqual({ clienta: { equals: clientaA.id } });
    const ids = await idsConElFiltro("videos", duenoDeAxs, filtro as Where);
    expect(ids).toContain(videoA.id);
    expect(ids).not.toContain(videoB.id);
  });

  it("usuarios filtra por clientas para el Equipo", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    const filtro = await filtroDe("usuarios", duenoDeAxs);

    expect(filtro).toEqual({ clientas: { equals: clientaA.id } });
    const ids = await idsConElFiltro("usuarios", duenoDeAxs, filtro as Where);
    expect(ids).toContain(duenaDeA.id);
    expect(ids).not.toContain(duenaDeB.id);
  });

  it("en el espacio Axs el filtro no restringe", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    expect(await filtroDe("medios", duenoDeAxs)).toBeNull();
    expect(await filtroDe("videos", duenoDeAxs)).toBeNull();
    expect(await filtroDe("usuarios", duenoDeAxs)).toBeNull();
  });

  // Test de fijación (ruling L16 del preflight): la API nunca aplica `baseFilter`, así que este
  // test pasa con o sin el filtro. Lo pide el diseño (sección 4): el aislamiento no depende de él.
  it("el filtro no reemplaza al acceso: con el filtro apagado, la Dueña de A sigue sin ver lo de B", async () => {
    const medios = await idsPorLaApi("medios", duenaDeA);
    const videos = await idsPorLaApi("videos", duenaDeA);

    expect(medios).toContain(medioA.id);
    expect(medios).not.toContain(medioB.id);
    expect(videos).toContain(videoA.id);
    expect(videos).not.toContain(videoB.id);
  });

  it("elegir en la preferencia la clienta de otra no cambia nada", async () => {
    const duena = await crearDuena(clientaA);
    await elegirEspacioDe(duena, enElEspacioDe(clientaB));

    expect(await filtroDe("medios", duena)).toEqual({ clienta: { equals: clientaA.id } });
    expect(await idsPorLaApi("medios", duena)).not.toContain(medioB.id);
  });

  it("la API no usa el espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    const ids = await idsPorLaApi("medios", duenoDeAxs);

    expect(ids).toContain(medioA.id);
    expect(ids).toContain(medioB.id);
  });

  it("sin espacio el filtro no agrega nada y el acceso sigue negando", async () => {
    const inactiva = await crearEditora();

    expect(await filtroDe("medios", inactiva)).toBeNull();
    const respuesta = await pedir("GET", "/api/medios?depth=0", { como: inactiva });
    expect(respuesta.status).toBe(403);
  });
});

describe("la clienta de un archivo nuevo", () => {
  it("quien es de Axs y sube sin clienta dentro del espacio de una clienta la deja en esa clienta", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    expect(await clientaGuardada("medios", await subirFoto(duenoDeAxs))).toBe(clientaA.id);
  });

  it("un video nuevo también queda en la clienta del espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    const respuesta = await pedir("POST", "/api/videos", {
      como: duenoDeAxs,
      archivo: videoDePrueba(),
      campos: { nombre: "Subido en el espacio" },
    });

    expect(await clientaGuardada("videos", respuesta)).toBe(clientaA.id);
  });

  it("en el espacio Axs, subir sin clienta pide elegirla", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    const respuesta = await subirFoto(duenoDeAxs);

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FALTA_CLIENTA);
  });

  it("quien tiene una sola clienta sube a la suya, aunque la preferencia diga otra", async () => {
    const duena = await crearDuena(clientaA);
    await elegirEspacioDe(duena, enElEspacioDe(clientaB));

    expect(await clientaGuardada("medios", await subirFoto(duena))).toBe(clientaA.id);
  });

  // Por HTTP, a quien tiene una sola clienta el acceso de campo le descarta la clienta que pide y la
  // del espacio ya es la suya: el test de arriba pasaría aunque `asignarClientaDelArchivo` no la
  // fijara. Este aísla esa barrera: con `overrideAccess` no corre el acceso de campo (hazard
  // «Field access does not run with `overrideAccess: true`») y la clienta pedida llega al hook.
  it("quien tiene una sola clienta sube a la suya aunque la otra llegue al hook sin pasar por el acceso de campo", async () => {
    const duena = await crearDuena(clientaA);
    const imagen = imagenDePrueba();

    const medio = await payload.create({
      collection: "medios",
      data: { textoAlternativo: "Sin acceso de campo", clienta: clientaB.id },
      file: { data: imagen.contenido, mimetype: imagen.tipo, name: imagen.nombre, size: imagen.contenido.length },
      overrideAccess: true,
      user: { ...duena, collection: "usuarios" },
    });

    expect(idDe(medio.clienta)).toBe(clientaA.id);
  });

  it("quien trabaja para dos clientas y tiene en la preferencia una tercera sube a la primera de las suyas", async () => {
    const clientaC = await crearClienta();
    const conDos = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaB], perfiles: [await perfilEditora()] });
    await elegirEspacioDe(conDos, enElEspacioDe(clientaC));

    expect(await clientaGuardada("medios", await subirFoto(conDos))).toBe(clientaA.id);
  });

  it("elegir la clienta a mano gana sobre la del espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));

    expect(await clientaGuardada("medios", await subirFoto(duenoDeAxs, clientaB))).toBe(clientaB.id);
  });
});

/**
 * Las acciones en lote del panel ("seleccionar todo") arman su `where` con los parámetros de la URL,
 * sin el `baseFilter`: en el espacio de una clienta actuarían sobre todas las que la persona ve (D14).
 * Por eso `medios`, `videos` y `usuarios` no editan ni borran en lote por la API: Payload responde
 * 403 a todo `PATCH` o `DELETE` con `where` que no pase `overrideAccess`. Editar y borrar por id
 * sigue igual, y la subida en lote es un `POST` por archivo.
 */
describe("las acciones en lote", () => {
  const COLECCIONES = [
    { slug: "medios", cambio: { textoAlternativo: "Cambiada en lote" } },
    { slug: "videos", cambio: { nombre: "Cambiado en lote" } },
    { slug: "usuarios", cambio: { nombre: "Cambiada en lote" } },
  ] as const;

  /** Un documento de cada clienta, creado para este test (se intenta editarlos y borrarlos). */
  async function unoDeCadaClienta(slug: ColeccionDelEspacio): Promise<number[]> {
    if (slug === "medios") return [(await subirMedio(clientaA)).id, (await subirMedio(clientaB)).id];
    if (slug === "videos") return [(await subirVideo(clientaA)).id, (await subirVideo(clientaB)).id];
    return [(await crearDuena(clientaA)).id, (await crearDuena(clientaB)).id];
  }

  async function guardados(slug: ColeccionDelEspacio, ids: number[]) {
    const { docs } = await payload.find({
      collection: slug,
      where: { id: { in: ids } },
      depth: 0,
      sort: "id",
      pagination: false,
      overrideAccess: true,
    });
    return docs;
  }

  it.each(COLECCIONES)("$slug no se edita en lote por la API, ni con acceso a todas las clientas", async ({ slug, cambio }) => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));
    const ids = await unoDeCadaClienta(slug);
    const antes = await guardados(slug, ids);

    const respuesta = await pedir("PATCH", `/api/${slug}?where[id][in]=${ids.join(",")}`, { como: duenoDeAxs, json: cambio });

    expect(respuesta.status).toBe(403);
    expect(await guardados(slug, ids)).toEqual(antes);
  });

  it.each(COLECCIONES)("$slug no se borra en lote por la API, ni con acceso a todas las clientas", async ({ slug }) => {
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, enElEspacioDe(clientaA));
    const ids = await unoDeCadaClienta(slug);
    const antes = await guardados(slug, ids);

    const respuesta = await pedir("DELETE", `/api/${slug}?where[id][in]=${ids.join(",")}`, { como: duenoDeAxs });

    expect(respuesta.status).toBe(403);
    expect(await guardados(slug, ids)).toEqual(antes);
  });
});
