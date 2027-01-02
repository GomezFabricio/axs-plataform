import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { Forbidden, NotFound } from "payload";
import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta, Medio, Video } from "@/payload-types";
import {
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  imagenDePrueba,
  obtenerPayloadDeTest,
  subirVideo,
  videoDePrueba,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import {
  RECHAZOS_CONOCIDOS_DEL_TOPE,
  dejarDeCapturarRechazosSinManejar,
  empezarACapturarRechazosSinManejar,
  esperarCierreDelParser,
  rechazosSinManejar,
} from "../soporte/rechazosDelTope";

/**
 * Biblioteca de videos. Las subidas, la entrega del archivo y las escrituras sin sesión van por
 * HTTP con `pedir`, que es por donde llegan de verdad y donde corren el filtro de formatos y el
 * tope de tamaño. El aislamiento entre clientas va por la API local con las reglas de acceso
 * activas (`overrideAccess: false`), como en aislamiento.test.ts. El estado se comprueba después
 * con `overrideAccess: true` y mirando la carpeta de medios del archivo de test.
 */

/** Tiempo de sobra para las subidas de ~10 MB, que pasan por multipart, validación y escritura. */
const TIEMPO_SUBIDA_GRANDE = 120_000;

const MENSAJE_EN_USO =
  "Este video está en uso en el sitio. Primero hay que reemplazarlo en el contenido.";

let payload: Payload;

function carpetaDeVideos(): string {
  return path.join(process.env["MEDIA_DIR"]!, "videos");
}

/** Todo lo que hay guardado en la carpeta de medios del archivo, subcarpetas incluidas. */
function archivosGuardados(): string[] {
  return readdirSync(process.env["MEDIA_DIR"]!, { recursive: true }).map(String).sort();
}

function archivoDe(video: Video): string {
  return path.join(carpetaDeVideos(), video.filename!);
}

async function contarVideos(): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "videos", overrideAccess: true });
  return totalDocs;
}

/** El id de una relación puede venir como número o como documento poblado. */
function idDe(relacion: number | { id: number } | null | undefined): number | undefined {
  return typeof relacion === "object" && relacion !== null ? relacion.id : (relacion ?? undefined);
}

/** Opciones que hacen correr las reglas de acceso reales como ese usuario (o sin sesión). */
function como(usuario?: UsuarioDeTest) {
  return {
    overrideAccess: false as const,
    ...(usuario ? { user: { ...usuario, collection: "usuarios" as const } } : {}),
  };
}

/** Mensajes de error de una respuesta de Payload ({ errors: [{ message }] }). */
async function mensajesDeError(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string }> };
  return (cuerpo.errors ?? []).map((error) => error.message);
}

/** Video subido por HTTP, como lo hace una editora desde el panel. */
function subir(
  archivo: { nombre: string; tipo: string; contenido: Buffer },
  como?: UsuarioDeTest,
): Promise<Response> {
  return pedir("POST", "/api/videos", {
    ...(como ? { como } : {}),
    archivo,
    campos: { nombre: "Reel de prueba" },
  });
}

// Va primero a propósito: tiene que correr antes de que el archivo suba ningún video.
describe("carpeta de videos", () => {
  it("una foto llamada videos, subida antes que cualquier video, no impide subir videos", async () => {
    payload = await obtenerPayloadDeTest();
    const clienta = await crearClienta({ slug: "carpeta-de-videos" });
    const editora = await crearEditora(clienta);

    const foto = await pedir("POST", "/api/medios", {
      como: editora,
      archivo: { ...imagenDePrueba({ tipo: "png" }), nombre: "videos" },
      campos: { textoAlternativo: "Foto llamada videos" },
    });
    expect(foto.status).toBe(201);
    const { doc: medio } = (await foto.json()) as { doc: Medio };
    // La foto se guarda con otro nombre: el lugar de la carpeta de videos no se ocupa.
    expect.soft(medio.filename, "nombre del archivo de la foto").not.toBe("videos");
    expect.soft(statSync(carpetaDeVideos()).isDirectory(), "la carpeta de videos es una carpeta").toBe(true);

    const respuesta = await subir(videoDePrueba(), editora);

    expect(respuesta.status).toBe(201);
    const { doc: video } = (await respuesta.json()) as { doc: Video };
    expect(existsSync(archivoDe(video))).toBe(true);
  });
});

describe("videos por HTTP", () => {
  let clienta: Clienta;
  let editora: UsuarioDeTest;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    clienta = await crearClienta({ nombre: "Clienta de videos", slug: "clienta-videos" });
    editora = await crearEditora(clienta);
  });

  beforeAll(empezarACapturarRechazosSinManejar);

  afterAll(() => {
    dejarDeCapturarRechazosSinManejar();
    expect(rechazosSinManejar.filter((mensaje) => !RECHAZOS_CONOCIDOS_DEL_TOPE.includes(mensaje))).toEqual([]);
  });

  describe("subida", () => {
    it("acepta un MP4 y guarda el archivo", async () => {
      const respuesta = await subir(videoDePrueba(), editora);

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: Video };
      expect(doc.mimeType).toBe("video/mp4");
      expect(existsSync(archivoDe(doc))).toBe(true);
    });
  });

  describe("subida rechazada", () => {
    /**
     * Sube el archivo (con sesión, salvo `sinSesion`) y comprueba que no quedó ni documento ni
     * archivo nuevo. `esperarAntesDeContar` deja terminar trabajo posterior a la respuesta antes
     * de mirar la base y el disco.
     */
    async function subirYVerificarRechazo(
      archivo: { nombre: string; tipo: string; contenido: Buffer },
      opciones?: { sinSesion?: boolean; esperarAntesDeContar?: () => Promise<void> },
    ): Promise<Response> {
      const documentosAntes = await contarVideos();
      const archivosAntes = archivosGuardados();

      const respuesta = await subir(archivo, opciones?.sinSesion ? undefined : editora);
      await opciones?.esperarAntesDeContar?.();

      expect(respuesta.status).not.toBe(201);
      expect(await contarVideos()).toBe(documentosAntes);
      expect(archivosGuardados()).toEqual(archivosAntes);
      return respuesta;
    }

    it("rechaza un archivo de texto enviado como video/mp4", async () => {
      const texto = {
        nombre: "reel.mp4",
        tipo: "video/mp4",
        contenido: Buffer.from("Esto es un texto con nombre de video, no un video."),
      };
      const respuesta = await subirYVerificarRechazo(texto);
      expect(respuesta.status).toBe(400);
    });

    it("rechaza un MOV", async () => {
      const respuesta = await subirYVerificarRechazo(videoDePrueba({ formato: "mov" }));
      expect(respuesta.status).toBe(400);
    });

    it("rechaza un MOV aunque se declare como video/mp4", async () => {
      const disfrazado = videoDePrueba({ formato: "mov", nombre: "reel.mp4", tipo: "video/mp4" });
      const respuesta = await subirYVerificarRechazo(disfrazado);
      expect(respuesta.status).toBe(400);
    });

    it("rechaza una foto PNG en la biblioteca de videos", async () => {
      const respuesta = await subirYVerificarRechazo(imagenDePrueba({ tipo: "png" }));
      expect(respuesta.status).toBe(400);
    });

    it(
      "rechaza un MP4 de 10.000.001 bytes",
      async () => {
        const demasiadoGrande = videoDePrueba({ bytes: 10_000_001 });
        expect(demasiadoGrande.contenido.length).toBe(10_000_001);
        const rechazosPrevios = rechazosSinManejar.length;

        const respuesta = await subirYVerificarRechazo(demasiadoGrande, {
          esperarAntesDeContar: () => esperarCierreDelParser(rechazosPrevios),
        });

        expect(respuesta.status).toBe(413);
      },
      TIEMPO_SUBIDA_GRANDE,
    );

    it("rechaza la subida sin sesión", async () => {
      const respuesta = await subirYVerificarRechazo(videoDePrueba(), { sinSesion: true });
      expect(respuesta.status).toBe(403);
    });

    it("rechaza con 400 un video sin nombre y no guarda nada", async () => {
      const documentosAntes = await contarVideos();
      const archivosAntes = archivosGuardados();

      const respuesta = await pedir("POST", "/api/videos", { como: editora, archivo: videoDePrueba(), campos: {} });

      expect(respuesta.status).toBe(400);
      const cuerpo = (await respuesta.json()) as {
        errors?: Array<{ data?: { errors?: Array<{ path: string; message: string }> } }>;
      };
      expect(cuerpo.errors?.[0]?.data?.errors).toEqual([
        expect.objectContaining({ path: "nombre", message: "Este campo es obligatorio." }),
      ]);
      expect(await contarVideos()).toBe(documentosAntes);
      expect(archivosGuardados()).toEqual(archivosAntes);
    });
  });

  describe("tope de tamaño", () => {
    it(
      "acepta un MP4 de 9.999.000 bytes",
      async () => {
        const casiElTope = videoDePrueba({ bytes: 9_999_000 });
        expect(casiElTope.contenido.length).toBe(9_999_000);

        const respuesta = await subir(casiElTope, editora);

        expect(respuesta.status).toBe(201);
        const { doc } = (await respuesta.json()) as { doc: Video };
        expect(statSync(archivoDe(doc)).size).toBe(9_999_000);
      },
      TIEMPO_SUBIDA_GRANDE,
    );
  });

  describe("entrega del archivo", () => {
    const clip = videoDePrueba();
    let video: Video;

    beforeAll(async () => {
      const subida = await subir(clip, editora);
      expect(subida.status).toBe(201);
      ({ doc: video } = (await subida.json()) as { doc: Video });
    });

    it("sirve el archivo sin sesión con content-type video/mp4", async () => {
      const respuesta = await pedir("GET", `/api/videos/file/${video.filename}`);

      expect(respuesta.status).toBe(200);
      expect(respuesta.headers.get("content-type")).toBe("video/mp4");
      expect(Buffer.from(await respuesta.arrayBuffer()).equals(clip.contenido)).toBe(true);
    });

    it("entrega una parte del archivo cuando se pide un rango", async () => {
      const respuesta = await pedir("GET", `/api/videos/file/${video.filename}`, {
        cabeceras: { Range: "bytes=0-99" },
      });

      expect(respuesta.status).toBe(206);
      expect(respuesta.headers.get("content-range")).toBe(`bytes 0-99/${clip.contenido.length}`);
      const cuerpo = Buffer.from(await respuesta.arrayBuffer());
      expect(cuerpo.length).toBe(100);
      expect(cuerpo.equals(clip.contenido.subarray(0, 100))).toBe(true);
    });

    it("responde 416 a un rango que no existe", async () => {
      const tamano = clip.contenido.length;
      const respuesta = await pedir("GET", `/api/videos/file/${video.filename}`, {
        cabeceras: { Range: `bytes=${tamano + 1_000}-${tamano + 2_000}` },
      });

      expect(respuesta.status).toBe(416);
      expect(respuesta.headers.get("content-range")).toBe(`bytes */${tamano}`);
    });
  });
});

describe("aislamiento de videos entre clientas", () => {
  let clientaA: Clienta;
  let clientaB: Clienta;
  let editoraA: UsuarioDeTest;
  let editoraSinClienta: UsuarioDeTest;
  let administradora: UsuarioDeTest;
  let videoA: Video;
  let videoB: Video;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    clientaA = await crearClienta({ nombre: "Clienta A de videos", slug: "videos-a" });
    clientaB = await crearClienta({ nombre: "Clienta B de videos", slug: "videos-b" });
    editoraA = await crearEditora(clientaA);
    editoraSinClienta = await crearEditora();
    administradora = await crearAdministradorAxs();
    videoA = await subirVideo(clientaA, "Reel de A");
    videoB = await subirVideo(clientaB, "Reel de B");
  });

  it("una editora no encuentra el video de otra clienta", async () => {
    await expect(
      payload.findByID({ collection: "videos", id: videoB.id, ...como(editoraA) }),
    ).rejects.toBeInstanceOf(NotFound);

    const { docs } = await payload.find({ collection: "videos", limit: 100, ...como(editoraA) });
    const ids = docs.map((d) => d.id);
    expect(ids).toContain(videoA.id);
    expect(ids).not.toContain(videoB.id);
  });

  it("una editora no puede editar el video de otra clienta", async () => {
    const ajeno = await subirVideo(clientaB, "Reel ajeno para editar");
    await expect(
      payload.update({
        collection: "videos",
        id: ajeno.id,
        data: { nombre: "Nombre cambiado" },
        ...como(editoraA),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    const actual = await payload.findByID({ collection: "videos", id: ajeno.id, overrideAccess: true });
    expect(actual.nombre).toBe("Reel ajeno para editar");
  });

  it("una editora no puede borrar el video de otra clienta", async () => {
    const ajeno = await subirVideo(clientaB, "Reel ajeno para borrar");
    await expect(
      payload.delete({ collection: "videos", id: ajeno.id, ...como(editoraA) }),
    ).rejects.toBeInstanceOf(Forbidden);
    const sigue = await payload.findByID({ collection: "videos", id: ajeno.id, overrideAccess: true });
    expect(sigue.id).toBe(ajeno.id);
    expect(existsSync(archivoDe(ajeno))).toBe(true);
  });

  it("el video que sube una editora queda en su clienta aunque pida otra", async () => {
    const clip = videoDePrueba();
    const video = await payload.create({
      collection: "videos",
      data: { nombre: "Reel con clienta ajena", clienta: clientaB.id },
      file: {
        data: clip.contenido,
        mimetype: clip.tipo,
        name: clip.nombre,
        size: clip.contenido.length,
      },
      ...como(editoraA),
    });
    const guardado = await payload.findByID({ collection: "videos", id: video.id, overrideAccess: true });
    expect(idDe(guardado.clienta)).toBe(clientaA.id);
  });

  it("una editora no puede pasar un video a otra clienta", async () => {
    const propio = await subirVideo(clientaA, "Reel propio");
    await payload.update({
      collection: "videos",
      id: propio.id,
      data: { nombre: "Reel propio editado", clienta: clientaB.id },
      ...como(editoraA),
    });
    const guardado = await payload.findByID({ collection: "videos", id: propio.id, overrideAccess: true });
    // El nombre cambió: la edición se hizo, y solo se descartó el cambio de clienta.
    expect(guardado.nombre).toBe("Reel propio editado");
    expect(idDe(guardado.clienta)).toBe(clientaA.id);
  });

  it("sin sesión no se puede editar ni borrar un video", async () => {
    const video = await subirVideo(clientaA, "Reel sin sesión");

    const edicion = await pedir("PATCH", `/api/videos/${video.id}`, {
      json: { nombre: "Nombre cambiado sin sesión" },
    });
    const borrado = await pedir("DELETE", `/api/videos/${video.id}`);

    expect(edicion.status).toBe(403);
    expect(borrado.status).toBe(403);
    const sigue = await payload.findByID({ collection: "videos", id: video.id, overrideAccess: true });
    expect(sigue.nombre).toBe("Reel sin sesión");
    expect(existsSync(archivoDe(video))).toBe(true);
  });

  it("una editora sin clienta no puede subir un video y no se guarda nada", async () => {
    const documentosAntes = await contarVideos();
    const archivosAntes = archivosGuardados();
    const clip = videoDePrueba();
    await expect(
      payload.create({
        collection: "videos",
        data: { nombre: "Subido sin clienta" },
        file: {
          data: clip.contenido,
          mimetype: clip.tipo,
          name: clip.nombre,
          size: clip.contenido.length,
        },
        ...como(editoraSinClienta),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await contarVideos()).toBe(documentosAntes);
    expect(archivosGuardados()).toEqual(archivosAntes);
  });

  it("sin sesión se pueden listar los videos, pero ninguno revela a qué clienta pertenece", async () => {
    const { docs } = await payload.find({ collection: "videos", limit: 100, ...como() });
    expect(docs.map((d) => d.id)).toEqual(expect.arrayContaining([videoA.id, videoB.id]));
    for (const doc of docs) {
      expect(doc).not.toHaveProperty("clienta");
    }
  });

  it("quien administra todas las clientas ve los videos de todas", async () => {
    const { docs } = await payload.find({ collection: "videos", limit: 100, ...como(administradora) });
    const ids = docs.map((d) => d.id);
    expect(ids).toContain(videoA.id);
    expect(ids).toContain(videoB.id);
  });
});

/** Los videos de los reels del sitio de Sabrina que dejó la carga inicial, poblados. */
async function videosDelSitioDeSabrina(): Promise<Video[]> {
  const { docs } = await payload.find({ collection: "sitios", where: { "clienta.slug": { equals: "sabrina" } }, limit: 1, depth: 1, overrideAccess: true });
  const reels = docs[0]?.secciones?.find((seccion) => seccion.blockType === "sabrinaReels");
  return reels?.blockType === "sabrinaReels" ? (reels.reels ?? []).map((reel) => reel.video as Video) : [];
}

describe("borrado de videos", () => {
  let editoraSabrina: UsuarioDeTest;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    await seedSabrina(payload);
    const { docs } = await payload.find({
      collection: "clientas",
      where: { slug: { equals: "sabrina" } },
      limit: 1,
      overrideAccess: true,
    });
    editoraSabrina = await crearEditora(docs[0]!);
  }, 120_000);

  it("no borra un video que el sitio está usando", async () => {
    // Los videos en uso salen del contenido sembrado: no de una lista fija.
    const enUso = await videosDelSitioDeSabrina();
    // Si el contenido no trajera los cinco reels poblados, el test pasaría sin haber probado nada.
    expect(enUso).toHaveLength(5);
    expect(enUso.every((video) => typeof video.filename === "string")).toBe(true);

    for (const video of enUso) {
      const archivo = archivoDe(video);
      expect(existsSync(archivo), `archivo de ${video.filename} antes de borrar`).toBe(true);

      const respuesta = await pedir("DELETE", `/api/videos/${video.id}`, { como: editoraSabrina });

      // `soft`: si un video queda sin proteger, el fallo nombra todos los que quedaron así.
      expect.soft(respuesta.status, `borrado de ${video.filename}`).toBe(400);
      expect.soft(await mensajesDeError(respuesta), `mensaje para ${video.filename}`).toContain(MENSAJE_EN_USO);
      const { totalDocs } = await payload.count({
        collection: "videos",
        where: { id: { equals: video.id } },
        overrideAccess: true,
      });
      expect.soft(totalDocs, `documento de ${video.filename}`).toBe(1);
      expect.soft(existsSync(archivo), `archivo de ${video.filename} después de borrar`).toBe(true);
    }
  });

  it("borra un video que no está en uso", async () => {
    const subida = await subir(videoDePrueba(), editoraSabrina);
    expect(subida.status).toBe(201);
    const { doc } = (await subida.json()) as { doc: Video };
    const archivo = archivoDe(doc);
    expect(existsSync(archivo)).toBe(true);

    const respuesta = await pedir("DELETE", `/api/videos/${doc.id}`, { como: editoraSabrina });

    expect(respuesta.status).toBe(200);
    const { totalDocs } = await payload.count({
      collection: "videos",
      where: { id: { equals: doc.id } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
    expect(existsSync(archivo)).toBe(false);
  });
});

describe("reemplazo del archivo de un video", () => {
  const MENSAJE_TIPO_NO_PERMITIDO = "El archivo tiene que ser un video MP4.";
  let sabrina: Clienta;
  let editoraSabrina: UsuarioDeTest;
  let enUso: Video[];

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
    editoraSabrina = await crearEditora(sabrina);
    enUso = await videosDelSitioDeSabrina();
    // Un video distinto por caso: si un rechazo borrara el archivo, no arrastra a los demás casos.
    expect(enUso.length).toBeGreaterThanOrEqual(5);
  }, 120_000);

  /** Los mensajes de un rechazo por HTTP, que tiene que responder 400. */
  async function rechazoPorHttp(pedido: Promise<Response>): Promise<string[]> {
    const respuesta = await pedido;
    expect.soft(respuesta.status, "estado de la respuesta").toBe(400);
    return mensajesDeError(respuesta);
  }

  /** El mensaje de un rechazo de la API local; vacío si no se rechazó. */
  async function rechazoLocal(intento: Promise<unknown>): Promise<string[]> {
    const error = await intento.then(
      () => undefined,
      (causa: unknown) => causa,
    );
    expect.soft(error, "la llamada tendría que haberse rechazado").toBeInstanceOf(Error);
    return error instanceof Error ? [error.message] : [];
  }

  /**
   * Manda el reemplazo y comprueba que no cambió nada: el documento sigue igual, el archivo
   * publicado sigue en disco y se sigue sirviendo, no quedó ningún archivo suelto y el sitio sigue
   * recibiendo la misma dirección.
   */
  async function reemplazarYVerificarRechazo(
    video: Video,
    enviar: (archivo: { nombre: string; tipo: string; contenido: Buffer }) => Promise<string[]>,
    tipo: string,
    ip: string,
  ): Promise<void> {
    const documentoAntes = await payload.findByID({ collection: "videos", id: video.id, overrideAccess: true });
    const servidoAntes = await pedir("GET", `/api/videos/file/${video.filename}`);
    expect(servidoAntes.status).toBe(200);
    const bytesAntes = Buffer.from(await servidoAntes.arrayBuffer());
    const archivosAntes = archivosGuardados();

    const mensajes = await enviar({ nombre: "reemplazo.mp4", tipo, contenido: videoDePrueba().contenido });

    // `soft`: si el rechazo deja algo roto, el fallo nombra todo lo que quedó así.
    expect.soft(mensajes, "mensaje").toContain(MENSAJE_TIPO_NO_PERMITIDO);
    expect
      .soft(await payload.findByID({ collection: "videos", id: video.id, overrideAccess: true }), "documento")
      .toEqual(documentoAntes);
    expect.soft(existsSync(archivoDe(video)), "archivo publicado en disco").toBe(true);
    expect.soft(archivosGuardados(), "archivos de la carpeta de medios").toEqual(archivosAntes);
    const servidoDespues = await pedir("GET", `/api/videos/file/${video.filename}`);
    expect.soft(servidoDespues.status, "archivo publicado servido").toBe(200);
    if (servidoDespues.status === 200) {
      expect.soft(Buffer.from(await servidoDespues.arrayBuffer()).equals(bytesAntes), "bytes servidos").toBe(true);
    }
    const sitio = (await (await pedir("GET", "/api/sitios/sabrina/contenido", { cabeceras: { "x-forwarded-for": ip } })).json()) as {
      secciones: Array<{ tipo: string; reels?: Array<{ video: { url: string } }> }>;
    };
    const reels = sitio.secciones.find((seccion) => seccion.tipo === "sabrinaReels")?.reels ?? [];
    expect.soft(reels.map((reel) => path.basename(reel.video.url)), "videos del sitio").toContain(video.filename);
  }

  // El contenido es un MP4 válido: lo único que no corresponde es el tipo que declara el navegador.
  it.each([
    { indice: 0, tipo: "application/octet-stream" },
    { indice: 1, tipo: "" },
    { indice: 2, tipo: "video/quicktime" },
    { indice: 3, tipo: "text/html" },
  ])(
    "rechaza con 400 reemplazar el archivo de un video en uso por un MP4 declarado como '$tipo' y no cambia nada",
    async ({ indice, tipo }) => {
      const video = enUso[indice]!;
      await reemplazarYVerificarRechazo(
        video,
        (archivo) => rechazoPorHttp(pedir("PATCH", `/api/videos/${video.id}`, { como: editoraSabrina, archivo, campos: {} })),
        tipo,
        `203.0.113.${140 + indice}`,
      );
    },
  );

  // Por la API, la edición en lote de videos responde 403 (D14 del panel por espacios); el código
  // del servidor todavía puede hacerla con `overrideAccess: true`, y ahí corre el mismo rechazo.
  it("rechaza el mismo reemplazo hecho en lote desde el servidor y no cambia nada", async () => {
    const video = enUso[4]!;
    await reemplazarYVerificarRechazo(
      video,
      (archivo) =>
        rechazoLocal(
          payload.update({
            collection: "videos",
            where: { id: { equals: video.id } },
            data: {},
            file: { data: archivo.contenido, mimetype: archivo.tipo, name: archivo.nombre, size: archivo.contenido.length },
            overrideAccess: true,
            user: { ...editoraSabrina, collection: "usuarios" },
          }),
        ),
      "application/octet-stream",
      "203.0.113.145",
    );
  });

  it("reemplaza el archivo por un MP4 declarado como video/mp4", async () => {
    const video = await subirVideo(sabrina, "Video con el archivo reemplazado");
    const nuevo = videoDePrueba({ bytes: 5_000, nombre: "reemplazo-valido.mp4" });

    const respuesta = await pedir("PATCH", `/api/videos/${video.id}`, {
      como: editoraSabrina,
      archivo: nuevo,
      campos: {},
    });

    expect(respuesta.status).toBe(200);
    const actual = await payload.findByID({ collection: "videos", id: video.id, overrideAccess: true });
    expect(actual.filename).toBe("reemplazo-valido.mp4");
    expect(actual.mimeType).toBe("video/mp4");
    expect(actual.filesize).toBe(5_000);
    expect(statSync(archivoDe(actual)).size).toBe(5_000);
    const servido = await pedir("GET", `/api/videos/file/${actual.filename}`);
    expect(servido.status).toBe(200);
    expect(Buffer.from(await servido.arrayBuffer()).equals(nuevo.contenido)).toBe(true);
  });
});
