import { sql } from "@payloadcms/db-postgres";
import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { archivosDelEspacio } from "@/panel/datos/archivosDelEspacio";
import { PREFIJO_DE_LA_MINIATURA } from "@/panel/miniaturas";
import type { Clienta, Sitio, Video } from "@/payload-types";
import { seedSabrina } from "@/seed/sabrina";
import { crearClienta, crearDuena, crearEditora, crearPerfil, crearPersona, obtenerPayloadDeTest, peticionDe, subirVideo, videoDePrueba } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { MINIATURA_DE_PRUEBA } from "../soporte/miniaturaDePrueba";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La miniatura de un video (tarea 18b, DP27): un JPEG que toma el navegador y se guarda como texto en el video. El
 * servidor solo acepta ese formato y ese largo; la biblioteca la entrega con cada video y la ve quien ve el video.
 */

const MENSAJE_INVALIDA = "La miniatura del video no es válida.";

let payload: Payload;
let clienta: Clienta;
let editora: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clienta = await crearClienta({ nombre: "Clienta de miniaturas", slug: "clienta-de-miniaturas" });
  editora = await crearEditora(clienta);
});

async function videoGuardado(id: number): Promise<Video> {
  return payload.findByID({ collection: "videos", id, depth: 0, overrideAccess: true });
}

/** Los errores por campo de una respuesta de Payload ({ errors: [{ data: { errors: [{ path, message }] } }] }). */
async function erroresDeCampo(respuesta: Response): Promise<Array<{ path: string; message: string }>> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: Array<{ path: string; message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

describe("la miniatura de un video", () => {
  it("un video guarda su miniatura", async () => {
    const video = await subirVideo(clienta, "Video con miniatura");

    await payload.update({ collection: "videos", id: video.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });

    expect((await videoGuardado(video.id)).miniatura).toBe(MINIATURA_DE_PRUEBA);
  });

  it("un video se sube con su miniatura", async () => {
    const respuesta = await pedir("POST", "/api/videos", {
      como: editora,
      archivo: { nombre: "con-miniatura.mp4", tipo: "video/mp4", contenido: videoDePrueba().contenido },
      campos: { nombre: "Subido con miniatura", miniatura: MINIATURA_DE_PRUEBA },
    });

    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Video };
    expect((await videoGuardado(doc.id)).miniatura).toBe(MINIATURA_DE_PRUEBA);
  });

  it("un video sin miniatura sigue funcionando: se guarda vacía y se puede quitar", async () => {
    const video = await subirVideo(clienta, "Video sin miniatura");
    expect((await videoGuardado(video.id)).miniatura ?? null).toBeNull();

    await payload.update({ collection: "videos", id: video.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });
    await payload.update({ collection: "videos", id: video.id, data: { miniatura: null }, overrideAccess: true });

    expect((await videoGuardado(video.id)).miniatura ?? null).toBeNull();
  });

  it("una miniatura inválida se rechaza y el video no cambia", async () => {
    const video = await subirVideo(clienta, "Video que no cambia");
    await payload.update({ collection: "videos", id: video.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });
    const invalidas = [
      "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIi8+",
      "http://ejemplo.com/miniatura.jpg",
      `${PREFIJO_DE_LA_MINIATURA}/9j/${"A".repeat(60000)}`,
      `${PREFIJO_DE_LA_MINIATURA}/9j/"onerror="alert(1)`,
    ];

    for (const invalida of invalidas) {
      const intento = payload.update({ collection: "videos", id: video.id, data: { miniatura: invalida }, overrideAccess: true });
      await expect(intento, invalida.slice(0, 40)).rejects.toBeInstanceOf(ValidationError);
      await expect(intento, invalida.slice(0, 40)).rejects.toMatchObject({ data: { errors: [{ path: "miniatura", message: MENSAJE_INVALIDA }] } });
    }

    expect((await videoGuardado(video.id)).miniatura).toBe(MINIATURA_DE_PRUEBA);
  });

  it("por HTTP, una miniatura inválida (aunque no sea texto) es un 400 con su mensaje, nunca un 500", async () => {
    const video = await subirVideo(clienta, "Video por HTTP");

    for (const invalida of ["data:image/svg+xml,<svg/>", 123, { a: 1 }, ["x"], true]) {
      const respuesta = await pedir("PATCH", `/api/videos/${video.id}`, { como: editora, json: { miniatura: invalida } });
      expect(respuesta.status, JSON.stringify(invalida)).toBe(400);
      expect(await erroresDeCampo(respuesta)).toMatchObject([{ path: "miniatura", message: MENSAJE_INVALIDA }]);
    }

    expect((await videoGuardado(video.id)).miniatura ?? null).toBeNull();
  });

  it("la biblioteca da la miniatura de cada video, y null a quien no la tiene y a las fotos", async () => {
    const otraClienta = await crearClienta();
    const con = await subirVideo(otraClienta, "Con miniatura");
    const sin = await subirVideo(otraClienta, "Sin miniatura");
    await payload.update({ collection: "videos", id: con.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });
    const duena = await crearDuena(otraClienta);

    const archivos = (await archivosDelEspacio(await peticionDe(duena)))!;

    expect(archivos.find((archivo) => archivo.coleccion === "videos" && archivo.id === con.id)?.miniatura).toBe(MINIATURA_DE_PRUEBA);
    expect(archivos.find((archivo) => archivo.coleccion === "videos" && archivo.id === sin.id)?.miniatura).toBeNull();
  });

  it("la biblioteca no entrega una miniatura guardada con otro formato (por ejemplo, escrita directo en la base)", async () => {
    const otraClienta = await crearClienta();
    const video = await subirVideo(otraClienta, "Con una miniatura mala");
    await payload.db.drizzle.execute(sql`UPDATE videos SET miniatura = 'data:image/svg+xml,<svg onload=alert(1)/>' WHERE id = ${video.id}`);
    const duena = await crearDuena(otraClienta);

    const archivos = (await archivosDelEspacio(await peticionDe(duena)))!;

    expect(archivos.find((archivo) => archivo.coleccion === "videos" && archivo.id === video.id)?.miniatura).toBeNull();
  });

  it("quien no ve los videos de ese cliente no ve su miniatura", async () => {
    const delOtro = await crearClienta();
    const video = await subirVideo(delOtro, "Video del otro cliente");
    await payload.update({ collection: "videos", id: video.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });

    // Por la API local con las reglas de acceso, y por HTTP: ni el listado ni la ficha traen la miniatura.
    const { docs } = await payload.find({
      collection: "videos",
      where: { id: { equals: video.id } },
      overrideAccess: false,
      user: { ...editora, collection: "usuarios" as const },
    });
    expect(docs).toEqual([]);
    const porHttp = await pedir("GET", `/api/videos/${video.id}`, { como: editora });
    expect(porHttp.status).toBe(404);
    expect(JSON.stringify(await porHttp.json())).not.toContain("base64");
    const lista = await pedir("GET", `/api/videos?where[id][equals]=${video.id}`, { como: editora });
    expect(JSON.stringify(await lista.json())).not.toContain("base64");
  });

  it("la lectura pública del video (sin sesión) no trae la miniatura, pero sí el video", async () => {
    const video = await subirVideo(clienta, "Video de lectura pública");
    await payload.update({ collection: "videos", id: video.id, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });

    const ficha = await pedir("GET", `/api/videos/${video.id}`);
    const lista = await pedir("GET", `/api/videos?where[id][equals]=${video.id}`);

    expect(ficha.status).toBe(200);
    const cuerpo = (await ficha.json()) as Video;
    expect(cuerpo.nombre).toBe("Video de lectura pública");
    expect(cuerpo.url).toBeTruthy();
    expect(cuerpo).not.toHaveProperty("miniatura");
    expect(JSON.stringify(await lista.json())).not.toContain("base64");
  });

  it("quien puede ver los videos de su cliente pero no editarlos no puede guardarles la miniatura", async () => {
    const video = await subirVideo(clienta, "Video que solo se mira");
    const soloVe = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["videos.ver"] })] });

    const respuesta = await pedir("PATCH", `/api/videos/${video.id}`, { como: soloVe, json: { miniatura: MINIATURA_DE_PRUEBA } });

    expect(respuesta.status).toBe(403);
    expect((await videoGuardado(video.id)).miniatura ?? null).toBeNull();
  });

  it("un PATCH que solo lleva la miniatura (como el que hace el panel al abrir un video viejo) no cambia nada más", async () => {
    const video = await subirVideo(clienta, "Video viejo que se abre");
    const antes = await videoGuardado(video.id);

    const respuesta = await pedir("PATCH", `/api/videos/${video.id}`, { como: editora, json: { miniatura: MINIATURA_DE_PRUEBA } });

    expect(respuesta.status).toBe(200);
    const despues = await videoGuardado(video.id);
    expect(despues.miniatura).toBe(MINIATURA_DE_PRUEBA);
    expect({ ...despues, miniatura: undefined, updatedAt: undefined }).toEqual({ ...antes, miniatura: undefined, updatedAt: undefined });
  });

  it("quien edita los videos de su cliente ve y cambia su miniatura por HTTP", async () => {
    const video = await subirVideo(clienta, "Video de la editora");

    const cambio = await pedir("PATCH", `/api/videos/${video.id}`, { como: editora, json: { miniatura: MINIATURA_DE_PRUEBA } });
    expect(cambio.status).toBe(200);
    const ficha = await pedir("GET", `/api/videos/${video.id}`, { como: editora });

    expect(((await ficha.json()) as Video).miniatura).toBe(MINIATURA_DE_PRUEBA);
  });
});

describe("lo que ve el público", () => {
  it("el contenido del sitio no lleva la miniatura de los videos que usa", async () => {
    await seedSabrina(payload);
    const { docs } = await payload.find({ collection: "sitios", where: { "clienta.slug": { equals: "sabrina" } }, depth: 0, limit: 1, overrideAccess: true });
    const reels = (docs[0] as Sitio).secciones?.find((seccion) => seccion.blockType === "sabrinaReels");
    const idDelVideo = reels?.blockType === "sabrinaReels" ? reels.reels?.[0]?.video : undefined;
    if (typeof idDelVideo !== "number") throw new Error("El sitio de Sabrina no tiene un video en los reels");
    // El video del reel es un dato compartido de la base del archivo: se deja como estaba.
    await payload.update({ collection: "videos", id: idDelVideo, data: { miniatura: MINIATURA_DE_PRUEBA }, overrideAccess: true });
    try {
      for (const ruta of ["/api/sitios/sabrina", "/api/sitios/sabrina/contenido"]) {
        const cuerpo = await (await pedir("GET", ruta)).text();
        expect(cuerpo, ruta).toContain("/api/videos/file/");
        expect(cuerpo, ruta).not.toContain("base64");
      }
    } finally {
      await payload.update({ collection: "videos", id: idDelVideo, data: { miniatura: null }, overrideAccess: true });
    }
  });
});

describe("migración de la miniatura de los videos", () => {
  async function columnas(): Promise<string[]> {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'videos' AND column_name = 'miniatura'`);
    return rows.map((fila) => String(fila["column_name"]));
  }

  it("la migración sube, baja y vuelve a subir", async () => {
    const MIGRACION = migracionDelTramo(migracionesEntre("_miniatura_de_videos", "_miniatura_de_videos"), "_miniatura_de_videos");
    expect(await columnas()).toEqual(["miniatura"]);
    const argumentos = await argumentosDeMigracion(payload);
    await MIGRACION.down(argumentos);
    try {
      expect(await columnas()).toEqual([]);
    } finally {
      if ((await columnas()).length === 0) await MIGRACION.up(argumentos);
    }
    expect(await columnas()).toEqual(["miniatura"]);
  });
});
