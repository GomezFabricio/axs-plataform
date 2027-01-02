import path from "node:path";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SitioSabrinaSchema } from "@axs/cms-client";
import { sitioSabrina } from "@axs/cms-client/fixtures";
import type { Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { DESCARTADOS_DEL_CONTRATO_VIEJO } from "@/secciones/contrato/adaptadorViejo";
import { seedSabrina } from "@/seed/sabrina";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { imagenesDe, sinDatosDelArchivo, videosDe } from "../soporte/contrato";
import { pedir } from "../soporte/http";

/**
 * Endpoint público `GET /api/sitios/sabrina`, el que lee el sitio de Sabrina. Desde la tarea 11 sale de la
 * colección `sitios` por un adaptador al contrato de hoy. La comparación con el fixture es la red de seguridad
 * de cualquier cambio en cómo se guarda el contenido: si algo cambia en la respuesta, falla acá. Cada test manda
 * una IP propia para no compartir contador.
 */

const RUTA = "/api/sitios/sabrina";
const LIMITE_POR_VENTANA = 60;

function restantes(respuesta: Response): number {
  return Number(respuesta.headers.get("X-RateLimit-Remaining"));
}

function desde(ip: string): Promise<Response> {
  return pedir("GET", RUTA, { cabeceras: { "x-forwarded-for": ip } });
}

/** El cuerpo de un error no deja ver cómo está hecho el servidor: ni un rastro, ni un archivo, ni una consulta. */
function sinDetallesInternos(texto: string): void {
  expect(texto).not.toMatch(/stack/i);
  expect(texto).not.toMatch(/\.(ts|js|tsx|mjs)\b/);
  expect(texto).not.toMatch(/\/(Users|home|node_modules|src)\//);
  expect(texto).not.toMatch(/\b(select|insert|update|from|where)\b/i);
}

// Este describe va primero a propósito: la base del archivo nace vacía y el siguiente la carga.
describe("endpoint del sitio sin contenido cargado", () => {
  let payload: Payload;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
  });

  it("sin sitio publicado responde 404 con un mensaje genérico", async () => {
    // Precondición: sin ella el test correría contra contenido cargado y no probaría nada.
    const publicados = await payload.count({ collection: "sitios", where: { _status: { equals: "published" } }, overrideAccess: true });
    expect(publicados.totalDocs).toBe(0);

    const respuesta = await desde("203.0.113.10");

    // Sin sitio publicado no hay nada que servir: 404 (DP19), no el 422 de cuando el contenido vivía en el global.
    expect(respuesta.status).toBe(404);
    expect(await respuesta.json()).toEqual({ error: "Sitio no encontrado" });
  });
});

describe("endpoint del sitio con el contenido cargado", () => {
  beforeAll(async () => {
    await seedSabrina(await obtenerPayloadDeTest());
  });

  it("responde 200 y el cuerpo cumple el contrato del sitio", async () => {
    const respuesta = await desde("203.0.113.20");

    expect(respuesta.status).toBe(200);
    const cuerpo: unknown = await respuesta.json();
    expect(() => SitioSabrinaSchema.parse(cuerpo)).not.toThrow();
  });

  it("no devuelve ningún campo fuera del contrato", async () => {
    const respuesta = await desde("203.0.113.23");
    const cuerpoCrudo: unknown = await respuesta.json();

    // El esquema descarta las claves que no conoce: si el cuerpo crudo trae alguna de más (por
    // ejemplo la clienta de un medio o un campo interno), deja de ser igual a su versión validada.
    expect(cuerpoCrudo).toEqual(SitioSabrinaSchema.parse(cuerpoCrudo));
  });

  it("devuelve el mismo contenido que el fixture de referencia, menos lo que el modelo nuevo no guarda", async () => {
    const respuesta = await desde("203.0.113.21");
    const cuerpo = SitioSabrinaSchema.parse(await respuesta.json());
    const referencia = SitioSabrinaSchema.parse(sitioSabrina);
    // Lo descartado (D36): el Instagram y el TikTok de la configuración, que el sitio no muestra.
    const { instagram: _i, tiktok: _t, ...configSinDescartados } = referencia.config;

    expect(DESCARTADOS_DEL_CONTRATO_VIEJO).toEqual(["config.instagram", "config.tiktok"]);
    expect(sinDatosDelArchivo(cuerpo)).toEqual(sinDatosDelArchivo({ ...referencia, config: configSinDescartados }));
  });

  it("cada imagen conserva su archivo, su texto alternativo y sus medidas", async () => {
    const respuesta = await desde("203.0.113.22");
    const cuerpo = SitioSabrinaSchema.parse(await respuesta.json());
    const esperadas = imagenesDe(SitioSabrinaSchema.parse(sitioSabrina));
    const recibidas = imagenesDe(cuerpo);

    // El recorrido tiene que haber visitado todas las imágenes: si no, el test pasaría sin mirar nada.
    expect(esperadas.length).toBeGreaterThan(0);
    expect(recibidas.length).toBe(esperadas.length);
    expect(recibidas.map((i) => i.ruta)).toEqual(esperadas.map((i) => i.ruta));

    esperadas.forEach((esperada, indice) => {
      const { ruta, imagen } = recibidas[indice]!;
      const archivo = path.basename(esperada.imagen["url"] as string);
      expect(String(imagen["url"]).endsWith(`/${archivo}`), `url de ${ruta}: ${String(imagen["url"])}`).toBe(true);
      expect(imagen["textoAlternativo"], `textoAlternativo de ${ruta}`).toBe(esperada.imagen["textoAlternativo"]);
      expect(imagen["ancho"], `ancho de ${ruta}`).toBeGreaterThan(0);
      expect(imagen["alto"], `alto de ${ruta}`).toBeGreaterThan(0);
    });
  });

  it("la URL de cada imagen apunta al CMS y sirve el archivo", async () => {
    const payload = await obtenerPayloadDeTest();
    const respuesta = await desde("203.0.113.24");
    const recibidas = imagenesDe(SitioSabrinaSchema.parse(await respuesta.json()));
    expect(recibidas.length).toBe(imagenesDe(SitioSabrinaSchema.parse(sitioSabrina)).length);

    // El sitio usa `url` tal cual como `src`: tiene que llevar al archivo servido por este CMS.
    const origenDelCms = new URL(payload.config.serverURL).origin;
    for (const { ruta, imagen } of recibidas) {
      const url = new URL(String(imagen["url"]));
      expect(url.origin, `origen de ${ruta}: ${url.href}`).toBe(origenDelCms);

      const archivo = await pedir("GET", url.pathname);
      expect(archivo.status, `GET ${url.pathname} (${ruta})`).toBe(200);
      expect(archivo.headers.get("content-type"), `content-type de ${ruta}`).toMatch(/^image\//);
    }
  });

  it("entrega cada video del sitio desde el CMS como video/mp4", async () => {
    const payload = await obtenerPayloadDeTest();
    const respuesta = await desde("203.0.113.25");
    const esperados = videosDe(SitioSabrinaSchema.parse(sitioSabrina));
    const recibidos = videosDe(SitioSabrinaSchema.parse(await respuesta.json()));

    // El recorrido tiene que haber visitado todos los videos: si no, el test pasaría sin mirar nada.
    expect(esperados.length).toBeGreaterThan(0);
    expect(recibidos.map((v) => v.ruta)).toEqual(esperados.map((v) => v.ruta));

    // El sitio usa `url` tal cual como `src` del video: tiene que llevar al archivo servido por este CMS.
    const origenDelCms = new URL(payload.config.serverURL).origin;
    for (const [indice, { ruta, video }] of recibidos.entries()) {
      const archivo = path.basename(esperados[indice]!.video["url"] as string);
      expect(String(video["url"]).endsWith(`/${archivo}`), `url de ${ruta}: ${String(video["url"])}`).toBe(true);
      const url = new URL(String(video["url"]));
      expect(url.origin, `origen de ${ruta}: ${url.href}`).toBe(origenDelCms);

      const servido = await pedir("GET", url.pathname);
      expect(servido.status, `GET ${url.pathname} (${ruta})`).toBe(200);
      expect(servido.headers.get("content-type"), `content-type de ${ruta}`).toBe("video/mp4");
    }
  });

  /** El sitio publicado de Sabrina, tal como está guardado (sin poblar). */
  async function sitioPublicadoDeSabrina(): Promise<Sitio> {
    const payload = await obtenerPayloadDeTest();
    const clientas = await payload.find({ collection: "clientas", where: { slug: { equals: "sabrina" } }, limit: 1, depth: 0, overrideAccess: true });
    const sitios = await payload.find({
      collection: "sitios",
      where: { clienta: { equals: clientas.docs[0]!.id }, _status: { equals: "published" } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    return sitios.docs[0]!;
  }

  /**
   * Corre `accion` con la sección de reels del sitio cambiada por `cambio` (que recibe sus datos) y, al terminar,
   * deja las secciones como estaban. Guarda publicado como el sistema: es lo que lee el endpoint.
   */
  async function conLosReels<T>(cambio: (reels: Record<string, unknown>) => void, accion: () => Promise<T>): Promise<T> {
    const payload = await obtenerPayloadDeTest();
    const original = await sitioPublicadoDeSabrina();
    const secciones = structuredClone(original.secciones ?? []) as unknown as Array<Record<string, unknown>>;
    const guardar = (nuevas: unknown) =>
      payload.update({
        collection: "sitios",
        id: original.id,
        data: { secciones: nuevas, _status: "published" } as never,
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    cambio(secciones.find((seccion) => seccion["blockType"] === "sabrinaReels")!);
    await guardar(secciones);
    try {
      return await accion();
    } finally {
      await guardar(original.secciones);
    }
  }

  it("un reel guardado sin descripción llega como texto vacío y la respuesta cumple el contrato", async () => {
    const original = await sitioPublicadoDeSabrina();
    const reelsOriginales = (original.secciones ?? []).find((seccion) => seccion.blockType === "sabrinaReels");
    expect(reelsOriginales?.blockType === "sabrinaReels" && reelsOriginales.reels?.[0]?.descripcion).toBeTruthy();

    // Payload guarda la descripción vacía como null: el endpoint es quien la convierte en texto.
    await conLosReels(
      (reels) => {
        (reels["reels"] as Array<Record<string, unknown>>)[0]!["descripcion"] = null;
      },
      async () => {
        const guardado = (await sitioPublicadoDeSabrina()).secciones?.find((seccion) => seccion.blockType === "sabrinaReels");
        expect(guardado?.blockType === "sabrinaReels" && (guardado.reels?.[0]?.descripcion ?? null)).toBeNull();

        const respuesta = await desde("203.0.113.27");

        expect(respuesta.status).toBe(200);
        const cuerpo = (await respuesta.json()) as { reels: { reels: Array<Record<string, unknown>> } };
        expect(cuerpo.reels.reels[0]?.["descripcion"]).toBe("");
        expect(SitioSabrinaSchema.safeParse(cuerpo).success).toBe(true);
      },
    );
  });

  it("un reel guardado sin enlace llega como texto vacío y la respuesta cumple el contrato", async () => {
    await conLosReels(
      (reels) => {
        const reel = (reels["reels"] as Array<Record<string, unknown>>)[0]!;
        expect(reel["accion"]).toBeTruthy();
        // Sin el id Payload toma la fila como nueva: con el id, lo que falta se completa con lo guardado.
        delete reel["id"];
        delete reel["accion"];
      },
      async () => {
        const respuesta = await desde("203.0.113.28");

        expect(respuesta.status).toBe(200);
        const cuerpo = SitioSabrinaSchema.parse(await respuesta.json());
        expect(cuerpo.reels.reels[0]?.enlace).toBe("");
        expect(cuerpo.reels.reels[1]?.enlace).toMatch(/^https:\/\//);
      },
    );
  });

  it("un sitio sin reels cargados entrega la sección vacía", async () => {
    // Así queda una base que ya tenía contenido cuando llegó la sección: la sección oculta, sin título ni copete.
    await conLosReels(
      (reels) => {
        reels["visible"] = false;
        reels["titulo"] = null;
        reels["copete"] = null;
        reels["reels"] = [];
      },
      async () => {
        const respuesta = await desde("203.0.113.26");

        expect(respuesta.status).toBe(200);
        const cuerpo = (await respuesta.json()) as Record<string, unknown>;
        expect(cuerpo["reels"]).toEqual({ titulo: "", copete: "", reels: [] });
        expect(() => SitioSabrinaSchema.parse(cuerpo)).not.toThrow();
      },
    );
  });

  it("un borrador más nuevo no se sirve: el endpoint entrega lo publicado", async () => {
    const payload = await obtenerPayloadDeTest();
    const publicado = await sitioPublicadoDeSabrina();
    const antes = await (await desde("203.0.113.29")).json();
    const guardar = (datos: Record<string, unknown>, borrador: boolean) =>
      payload.update({
        collection: "sitios",
        id: publicado.id,
        data: datos as never,
        draft: borrador,
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    await guardar({ nombre: "Borrador" }, true);
    try {
      const respuesta = await desde("203.0.113.33");

      expect(respuesta.status).toBe(200);
      const cuerpo = (await respuesta.json()) as { config: { nombre: string } };
      expect(cuerpo).toEqual(antes);
      expect(cuerpo.config.nombre).not.toBe("Borrador");
    } finally {
      // Deja lo publicado como estaba y sin un borrador más nuevo encima.
      await guardar({ nombre: publicado.nombre, _status: "published" }, false);
    }
  });

  describe("límite de peticiones por IP", () => {
    it("atiende 60 peticiones desde la misma IP y la última avisa que no quedan", async () => {
      const ip = "203.0.113.30";
      const respuestas: Response[] = [];
      for (let i = 0; i < LIMITE_POR_VENTANA; i += 1) respuestas.push(await desde(ip));

      expect(respuestas.map((r) => r.status)).toEqual(Array(LIMITE_POR_VENTANA).fill(200));
      expect(restantes(respuestas[0]!)).toBe(LIMITE_POR_VENTANA - 1);
      expect(respuestas.at(-1)!.headers.get("X-RateLimit-Remaining")).toBe("0");
    });

    it("rechaza la petición 61 de esa IP, pero atiende a otra", async () => {
      const ip = "203.0.113.31";
      for (let i = 0; i < LIMITE_POR_VENTANA; i += 1) await desde(ip);

      const rechazada = await desde(ip);
      expect(rechazada.status).toBe(429);
      expect(await rechazada.json()).toEqual({ error: "Demasiadas solicitudes" });
      const espera = Number(rechazada.headers.get("Retry-After"));
      expect(espera).toBeGreaterThanOrEqual(1);
      expect(espera).toBeLessThanOrEqual(60);

      expect((await desde("203.0.113.32")).status).toBe(200);
    });

    it("cuenta juntas las peticiones sin IP, porque comparten una misma clave", async () => {
      // Es el único test de este archivo que no manda cabeceras de IP.
      const primera = await pedir("GET", RUTA);
      const segunda = await pedir("GET", RUTA);

      expect(primera.status).toBe(200);
      expect(segunda.status).toBe(200);
      expect(restantes(segunda)).toBe(restantes(primera) - 1);
    });

    it("con varias direcciones en x-forwarded-for cuenta sobre la primera", async () => {
      const primera = await desde("203.0.113.40, 203.0.113.41");
      const sobreLaPrimeraSola = await desde("203.0.113.40");
      const sobreLaSegundaSola = await desde("203.0.113.41");

      expect(restantes(primera)).toBe(LIMITE_POR_VENTANA - 1);
      expect(restantes(sobreLaPrimeraSola)).toBe(LIMITE_POR_VENTANA - 2);
      // La segunda dirección nunca se contó: empieza de cero.
      expect(restantes(sobreLaSegundaSola)).toBe(LIMITE_POR_VENTANA - 1);
    });
  });
});

describe("endpoint del sitio cuando falla la lectura del contenido", () => {
  it("responde 500 con un mensaje genérico, sin el detalle del error", async () => {
    const payload = await obtenerPayloadDeTest();
    // El handler usa la misma instancia de Payload que el test: el espía le hace fallar la lectura.
    const lectura = vi
      .spyOn(payload, "find")
      .mockRejectedValueOnce(new Error('select "nombre" from "sitios" falló en /app/src/x.ts'));
    // El handler registra el error: se lo silencia para que el detalle falso no ensucie la salida.
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const respuesta = await desde("203.0.113.50");
      const texto = await respuesta.text();

      expect(lectura).toHaveBeenCalledTimes(1);
      expect(respuesta.status).toBe(500);
      expect(JSON.parse(texto)).toEqual({ error: "No se pudo obtener el sitio" });
      // El error trae una consulta y una ruta de archivo: ninguna llega al cuerpo.
      sinDetallesInternos(texto);
    } finally {
      lectura.mockRestore();
      registro.mockRestore();
    }
  });

  it("responde 500 con un mensaje genérico si lo publicado no cumple el contrato, sin decir qué", async () => {
    const payload = await obtenerPayloadDeTest();
    await seedSabrina(payload);
    const original = payload.find.bind(payload) as (opciones: { collection: string }) => Promise<{ docs: Sitio[] }>;
    const lectura = vi.spyOn(payload, "find").mockImplementation((async (opciones: { collection: string }) => {
      const resultado = await original(opciones);
      if (opciones.collection !== "sitios") return resultado;
      // Un sitio guardado con una portada sin escenas, que ninguna regla dejaría publicar.
      const docs = resultado.docs.map((sitio) => ({
        ...sitio,
        secciones: (sitio.secciones ?? []).map((seccion) => (seccion.blockType === "sabrinaHero" ? { ...seccion, escenas: [] } : seccion)),
      }));
      return { ...resultado, docs };
    }) as never);
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const respuesta = await desde("203.0.113.51");
      const texto = await respuesta.text();

      expect(respuesta.status).toBe(500);
      expect(JSON.parse(texto)).toEqual({ error: "No se pudo obtener el sitio" });
      sinDetallesInternos(texto);
      expect(texto).not.toContain("escenas");
      // Queda registrado dónde falló el contrato (la ruta del campo), nunca lo que decía, con el nombre de esta ruta.
      expect(registro).toHaveBeenCalledWith("[GET /api/sitios/sabrina] el contenido publicado no cumple el contrato:", expect.stringContaining("escenas"));
    } finally {
      lectura.mockRestore();
      registro.mockRestore();
    }
  });
});

describe("contrato del sitio", () => {
  it("un contenido sin la sección de reels sigue siendo válido", () => {
    // Es lo que manda un CMS publicado antes que la sección: el sitio no puede caerse por eso.
    const { reels: _reels, ...sinReels } = sitioSabrina;

    const validado = SitioSabrinaSchema.parse(sinReels);

    expect(validado.reels).toEqual({ titulo: "", copete: "", reels: [] });
  });
});
