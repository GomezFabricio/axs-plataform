import path from "node:path";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ContenidoDeSitioSchema } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import type { Sitio } from "@/payload-types";
import { cargarContenidoDeSabrina } from "@/seed/contenidoDeSabrina";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { imagenesDe, sinDatosDelArchivo, sinIdDeSecciones, videosDe } from "../soporte/contrato";
import {
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearClienta,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
  subirVideo,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Endpoint público `GET /api/sitios/<slug>/contenido`: lo publicado de un sitio en el contrato nuevo.
 * Cada test manda una IP propia para no compartir contador del límite de peticiones.
 */

const LIMITE_POR_VENTANA = 60;
let contador = 0;

/** Una IP de documentación (RFC 5737) distinta en cada llamada. */
function ipNueva(): string {
  contador += 1;
  return `198.51.100.${contador}`;
}

function desde(slug: string, ip: string = ipNueva()): Promise<Response> {
  return pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": ip } });
}

function restantes(respuesta: Response): number {
  return Number(respuesta.headers.get("X-RateLimit-Remaining"));
}

/** El cuerpo de la respuesta, ya validado como lo hace el sitio. */
async function contenidoDe(slug: string) {
  const respuesta = await desde(slug);
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Un sitio publicado de un cliente nuevo, con el contenido mínimo y los cambios que pida el test. */
async function sitioPublicadoCon(cambio: (datos: Record<string, unknown>) => void | Promise<void>, dominio?: string) {
  const clienta = await crearClienta(dominio === undefined ? {} : { dominio });
  const datos = await contenidoMinimoDeSitio(clienta);
  await cambio(datos);
  const sitio = await crearSitio(clienta, { datos });
  return { clienta, sitio };
}

type Seccion = Record<string, unknown>;
function seccionesDe(datos: Record<string, unknown>): Seccion[] {
  return datos["secciones"] as Seccion[];
}

describe("endpoint del contenido de un sitio", () => {
  let payload: Payload;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    await cargarContenidoDeSabrina(payload);
  });

  it("devuelve el contenido de referencia", async () => {
    const respuesta = await desde("sabrina");

    expect(respuesta.status).toBe(200);
    const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
    // Sin el `id` que Payload le puso a cada sección y sin lo que depende de dónde se guarda cada archivo.
    expect(sinDatosDelArchivo(sinIdDeSecciones(cuerpo))).toEqual(sinDatosDelArchivo(sinIdDeSecciones(contenidoDeSabrina)));
  });

  it("no devuelve ningún campo fuera del contrato", async () => {
    const cuerpoCrudo: unknown = await (await desde("sabrina")).json();

    // El esquema descarta las claves que no conoce: si el cuerpo trae alguna de más (el cliente de un
    // archivo, una fecha, el estado), deja de ser igual a su versión validada.
    expect(cuerpoCrudo).toEqual(ContenidoDeSitioSchema.parse(cuerpoCrudo));
  });

  it("no filtra ningún dato interno del cliente, del documento ni de los archivos", async () => {
    const texto = JSON.stringify(await (await desde("sabrina")).json());

    // `molde` no está en la lista: desde el molde de marca personal es parte de los ajustes del contrato.
    for (const interno of ["createdAt", "updatedAt", "_status", "blockType", "blockName", "filename", "mimeType", "filesize", "maximoDePersonas", "estaActiva", "generacion"]) {
      expect(texto, interno).not.toContain(`"${interno}"`);
    }
    // El `id` solo lo llevan las secciones: nada más del contrato tiene identificador.
    const cuerpo = (await (await desde("sabrina")).json()) as { ajustes: unknown; secciones: Array<Record<string, unknown>> };
    expect(JSON.stringify(cuerpo.ajustes)).not.toContain('"id"');
    for (const seccion of cuerpo.secciones) expect(typeof seccion["id"]).toBe("string");
  });

  it("solo trae las secciones visibles, en el orden guardado", async () => {
    const { clienta } = await sitioPublicadoCon((datos) => {
      const [portada, proposito, marcas, faq] = seccionesDe(datos) as [Seccion, Seccion, Seccion, Seccion];
      const sobreMi: Seccion = {
        blockType: "sobreMi",
        variante: "fotoAlCostado",
        visible: true,
        copete: "Hola",
        titulo: "Quién soy",
        parrafos: [{ texto: "Un párrafo." }],
        imagen: (portada["escenas"] as Array<{ imagen: number }>)[0]!.imagen,
      };
      // Visibles: portada, preguntas, propósito y sobre mí (el mínimo del molde); oculta: las marcas. La portada
      // lleva a «propósito», que tiene que seguir visible.
      datos["secciones"] = [portada, faq, { ...marcas, visible: false }, proposito, sobreMi];
    });

    const contenido = await contenidoDe(clienta.slug);

    expect(contenido.secciones.map((s) => s.tipo)).toEqual(["sabrinaHero", "faq", "proposito", "sobreMi"]);
  });

  it("una sección oculta que no cumple las reglas de lo visible no impide servir el sitio", async () => {
    // Las reglas 6 y 10 y la del pack juzgan solo lo visible (D68): se puede publicar con esto oculto.
    const { clienta } = await sitioPublicadoCon((datos) => {
      datos["secciones"] = [
        ...seccionesDe(datos),
        { blockType: "sabrinaReels", variante: "pasarela", visible: false, titulo: "Reels", copete: "", reels: [] },
        {
          blockType: "testimonios",
          variante: "destacadoYLista",
          visible: false,
          titulo: "Ellas",
          testimonios: [
            { cita: "Una", nombre: "Ana", rol: "Café", destacado: true },
            { cita: "Dos", nombre: "Eva", rol: "Hotel", destacado: true },
          ],
        },
      ];
    });

    const contenido = await contenidoDe(clienta.slug);

    expect(contenido.secciones.map((s) => s.tipo)).toEqual(["sabrinaHero", "proposito", "marcas", "faq"]);
  });

  it("un sitio sin versión publicada responde 404", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { publicado: false });

    const respuesta = await desde(clienta.slug);
    const texto = await respuesta.text();

    expect(respuesta.status).toBe(404);
    expect(JSON.parse(texto)).toEqual({ error: "Sitio no encontrado" });
    sinDetallesInternos(texto);
  });

  it("un cliente sin sitio responde 404", async () => {
    const clienta = await crearClienta();

    const respuesta = await desde(clienta.slug);

    expect(respuesta.status).toBe(404);
    expect(await respuesta.json()).toEqual({ error: "Sitio no encontrado" });
  });

  it("un slug que no existe responde 404, sin detalles internos", async () => {
    const respuesta = await desde("no-existe-este-slug");
    const texto = await respuesta.text();

    expect(respuesta.status).toBe(404);
    expect(JSON.parse(texto)).toEqual({ error: "Sitio no encontrado" });
    sinDetallesInternos(texto);
  });

  it("un pedazo del slug, o el slug con otras mayúsculas, no encuentra el sitio de otro cliente", async () => {
    // El slug es el identificador del cliente: tiene que coincidir entero.
    for (const slug of ["sabrin", "abrina", "sab", "SABRINA", "sabrina%", "%"]) {
      const respuesta = await desde(encodeURIComponent(slug));

      expect(respuesta.status, slug).toBe(404);
      expect(await respuesta.json(), slug).toEqual({ error: "Sitio no encontrado" });
    }
  });

  it("un slug con caracteres de control responde 404, no 500", async () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      for (const slug of ["%00", "sabrina%00", "a%0Ab", "%1F", "%7F", "x".repeat(5000)]) {
        const respuesta = await desde(slug);

        expect(respuesta.status, slug.slice(0, 20)).toBe(404);
        expect(await respuesta.json(), slug.slice(0, 20)).toEqual({ error: "Sitio no encontrado" });
      }
      // No es un error del servidor: no queda nada en el registro.
      expect(registro).not.toHaveBeenCalled();
    } finally {
      registro.mockRestore();
    }
  });

  it("sirve lo publicado aunque haya un borrador más nuevo", async () => {
    const { clienta, sitio } = await sitioPublicadoCon(() => undefined);
    await payload.update({
      collection: "sitios",
      id: sitio.id,
      draft: true,
      data: { nombre: "Nombre del borrador" },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const borrador = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
    // Precondición: sin ella el test serviría el único contenido que hay y no probaría nada.
    expect(borrador.nombre).toBe("Nombre del borrador");

    const contenido = await contenidoDe(clienta.slug);

    expect(contenido.ajustes.nombre).toBe(sitio.nombre);
  });

  describe("un archivo que cambió de dueño después de publicar", () => {
    /** Un sitio publicado con una portada, un reel con su video y una foto al compartir, todo del cliente. */
    async function sitioConArchivos() {
      const duenia = await crearClienta();
      const foto = await subirMedio(duenia, "Portada del reel");
      const compartir = await subirMedio(duenia, "Para compartir");
      const video = await subirVideo(duenia, "Un reel");
      const datos = await contenidoMinimoDeSitio(duenia);
      datos["seo"] = { ...(datos["seo"] as object), imagen: compartir.id };
      datos["secciones"] = [
        ...seccionesDe(datos),
        {
          blockType: "sabrinaReels",
          variante: "pasarela",
          visible: true,
          titulo: "Reels",
          copete: "",
          reels: [{ titulo: "Un reel", video: video.id, imagen: foto.id }],
        },
      ];
      await crearSitio(duenia, { datos });
      return { duenia, foto, compartir, video };
    }

    async function pasarA(coleccion: "medios" | "videos", id: number, duenio: number) {
      const payload = await obtenerPayloadDeTest();
      await payload.update({ collection: coleccion, id, data: { clienta: duenio }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }

    it("no se sirve: la foto sale sin url, el video sin url y la foto al compartir nula, y la respuesta sigue siendo válida", async () => {
      const { duenia, foto, compartir, video } = await sitioConArchivos();
      const antes = await contenidoDe(duenia.slug);
      // Precondición: antes de cambiar de dueño los tres se sirven.
      expect(antes.ajustes.seo.imagen?.url).toContain("/medios/file/");
      const reelsAntes = antes.secciones.find((s) => s.tipo === "sabrinaReels");
      expect(reelsAntes).toMatchObject({ reels: [{ video: { url: expect.stringContaining("/videos/file/") }, imagen: { url: expect.stringContaining("/medios/file/") } }] });

      const otra = await crearClienta();
      for (const [coleccion, id] of [["medios", foto.id], ["medios", compartir.id], ["videos", video.id]] as const) await pasarA(coleccion, id, otra.id);

      const despues = await contenidoDe(duenia.slug);

      expect(despues.ajustes.seo.imagen).toBeNull();
      expect(despues.secciones.find((s) => s.tipo === "sabrinaReels")).toMatchObject({
        reels: [{ video: { url: "" }, imagen: { url: "", textoAlternativo: "" } }],
      });
      // La portada, que no cambió de dueño, sigue sirviéndose: solo lo ajeno sale.
      expect(despues.secciones.find((s) => s.tipo === "sabrinaHero")).toMatchObject({
        escenas: [{ imagen: { url: expect.stringContaining("/medios/file/") } }],
      });
      expect(JSON.stringify(despues).match(/\/(medios|videos)\/file\//g)).toHaveLength(1);
    });

    it("lo publicado nunca trae una foto nula", async () => {
      // Una foto de una sección de catálogo puede ser nula en el contrato, pero solo la arma así la vista previa (DP11):
      // lo publicado con un archivo que cambió de dueño sale con la dirección vacía, como hoy (D74), nunca con `null`.
      const duenia = await crearClienta();
      const foto = await subirMedio(duenia, "Retrato");
      const datos = await contenidoMinimoDeSitio(duenia);
      datos["secciones"] = [
        ...seccionesDe(datos),
        {
          blockType: "sobreMi",
          variante: "fotoAlCostado",
          visible: true,
          copete: "Sobre mí",
          titulo: "Hola, soy Ana",
          parrafos: [{ texto: "Cuento lo que pasa en Formosa." }],
          imagen: foto.id,
        },
      ];
      await crearSitio(duenia, { datos });
      const sobreMiDe = async () => (await contenidoDe(duenia.slug)).secciones.find((s) => s.tipo === "sobreMi");
      expect(await sobreMiDe()).toMatchObject({ imagen: { url: expect.stringContaining("/medios/file/") } });

      await pasarA("medios", foto.id, (await crearClienta()).id);

      expect(await sobreMiDe()).toMatchObject({ imagen: { url: "", textoAlternativo: "" } });
    });

    it("los archivos que siguen siendo del cliente se sirven igual", async () => {
      const { duenia, foto, video } = await sitioConArchivos();
      const otra = await crearClienta();
      await pasarA("medios", foto.id, otra.id);

      const contenido = await contenidoDe(duenia.slug);

      expect(contenido.ajustes.seo.imagen?.url).toContain("/medios/file/");
      expect(contenido.secciones.find((s) => s.tipo === "sabrinaReels")).toMatchObject({
        reels: [{ video: { url: expect.stringContaining("/videos/file/") }, imagen: { url: "" } }],
      });
      void video;
    });
  });

  describe("la bandera", () => {
    it("una bandera vencida no llega", async () => {
      const { clienta } = await sitioPublicadoCon((datos) => {
        datos["bandera"] = { texto: "Envío gratis hasta el viernes", venceEl: "2020-01-10T12:00:00.000Z" };
      });

      expect((await contenidoDe(clienta.slug)).ajustes.bandera).toBeNull();
    });

    it("una bandera que todavía no venció llega con su texto y su acción", async () => {
      const { clienta } = await sitioPublicadoCon((datos) => {
        datos["bandera"] = {
          texto: "Pack con descuento",
          accion: { tipo: "seccion", destino: "proposito" },
          venceEl: "2099-01-10T12:00:00.000Z",
        };
      });

      expect((await contenidoDe(clienta.slug)).ajustes.bandera).toEqual({
        texto: "Pack con descuento",
        accion: { tipo: "seccion", destino: "proposito" },
      });
    });

    it("una bandera sin vencimiento se ve siempre, y sin texto no hay bandera", async () => {
      const sinVencimiento = await sitioPublicadoCon((datos) => {
        datos["bandera"] = { texto: "Siempre" };
      });
      const sinTexto = await sitioPublicadoCon((datos) => {
        datos["bandera"] = { venceEl: "2099-01-10T12:00:00.000Z" };
      });

      expect((await contenidoDe(sinVencimiento.clienta.slug)).ajustes.bandera).toEqual({ texto: "Siempre", accion: null });
      expect((await contenidoDe(sinTexto.clienta.slug)).ajustes.bandera).toBeNull();
    });

    it("Payload guarda una fecha mandada como día a la medianoche UTC de ese día", async () => {
      const { sitio } = await sitioPublicadoCon((datos) => {
        datos["bandera"] = { texto: "Hasta el 14", venceEl: "2026-12-14" };
      });

      // Es el valor que la bandera lee como el día 14 (el selector del panel la deja al mediodía UTC: mismo día).
      const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true });
      expect(guardado.bandera?.venceEl).toBe("2026-12-14T00:00:00.000Z");
    });
  });

  describe("la URL del sitio", () => {
    it("sale del dominio del cliente", async () => {
      const contenido = await contenidoDe("sabrina");

      expect(contenido.ajustes.urlDelSitio).toBe("https://sabrinabaez.com.ar");
    });

    it("sin dominio, la URL es nula", async () => {
      const { clienta } = await sitioPublicadoCon(() => undefined);
      expect(clienta.dominio ?? null).toBeNull();

      expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio).toBeNull();
    });

    it("un dominio que no forma una dirección https:// válida da una URL nula", async () => {
      for (const dominio of ["mi sitio.com", "http://sitio-sin-candado.com"]) {
        const { clienta } = await sitioPublicadoCon(() => undefined, dominio);

        expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio, dominio).toBeNull();
      }
    });

    describe("de un sitio genérico", () => {
      let n = 0;

      afterEach(() => {
        vi.unstubAllEnvs();
      });

      async function genericoPublicado(dominio?: string) {
        n += 1;
        const clienta = await crearClienta({ slug: `ana-gauna-${n}`, ...(dominio === undefined ? {} : { dominio }) });
        await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
        return clienta;
      }

      it("sin dominio es su subdominio", async () => {
        vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
        const clienta = await genericoPublicado();

        expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio).toBe(`https://${clienta.slug}.sitios.axs.test`);
      });

      it("con dominio propio es el dominio", async () => {
        vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
        const clienta = await genericoPublicado("anagauna.com.ar");

        expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio).toBe("https://anagauna.com.ar");
      });

      it("sin la variable de entorno ni dominio es nula", async () => {
        vi.stubEnv("DOMINIO_DE_SITIOS", "");
        const clienta = await genericoPublicado();

        expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio).toBeNull();
      });

      it("Sabrina sin dominio sigue sin dirección, aunque haya variable", async () => {
        vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
        const { clienta } = await sitioPublicadoCon(() => undefined);

        expect((await contenidoDe(clienta.slug)).ajustes.urlDelSitio).toBeNull();
      });
    });

    it("un dominio con el protocolo, o con un camino, es una URL que new URL lee", async () => {
      const { clienta } = await sitioPublicadoCon(() => undefined, "https://otra-marca.com.ar");

      const { urlDelSitio } = (await contenidoDe(clienta.slug)).ajustes;

      expect(urlDelSitio).toBe("https://otra-marca.com.ar");
      expect(() => new URL(urlDelSitio!)).not.toThrow();
    });
  });

  it("cada imagen apunta al CMS y sirve el archivo", async () => {
    const recibidas = imagenesDe(await contenidoDe("sabrina"));
    expect(recibidas.length).toBe(imagenesDe(contenidoDeSabrina).length);

    // El sitio usa `url` tal cual como `src`: tiene que llevar al archivo servido por este CMS.
    const origenDelCms = new URL(payload.config.serverURL).origin;
    for (const { ruta, imagen } of recibidas) {
      const url = new URL(String(imagen["url"]));
      expect(url.origin, `origen de ${ruta}: ${url.href}`).toBe(origenDelCms);
      expect(imagen["ancho"], `ancho de ${ruta}`).toBeGreaterThan(0);
      expect(imagen["alto"], `alto de ${ruta}`).toBeGreaterThan(0);

      const archivo = await pedir("GET", url.pathname);
      expect(archivo.status, `GET ${url.pathname} (${ruta})`).toBe(200);
      expect(archivo.headers.get("content-type"), `content-type de ${ruta}`).toMatch(/^image\//);
    }
  });

  it("cada video se entrega como video/mp4", async () => {
    const esperados = videosDe(contenidoDeSabrina);
    const recibidos = videosDe(await contenidoDe("sabrina"));
    expect(esperados.length).toBeGreaterThan(0);
    expect(recibidos.map((v) => v.ruta)).toEqual(esperados.map((v) => v.ruta));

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

  it("la API de Payload de sitios sigue respondiendo", async () => {
    const administrador = await crearAdministradorAxs();
    const { sitio } = await sitioPublicadoCon(() => undefined);

    const respuesta = await pedir("GET", `/api/sitios/${sitio.id}`, { como: administrador });

    expect(respuesta.status).toBe(200);
    expect(((await respuesta.json()) as { id: number }).id).toBe(sitio.id);
  });

  it("la ruta del contrato viejo ya no existe: /api/sitios/sabrina es la API de Payload y no sirve el contenido", async () => {
    // Se quitó en la tarea 19. Sin sesión, Payload niega leer un sitio por su id (acá, el texto «sabrina»).
    const respuesta = await pedir("GET", "/api/sitios/sabrina", { cabeceras: { "x-forwarded-for": ipNueva() } });

    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).not.toContain(contenidoDeSabrina.ajustes.nombre);
  });

  describe("cuando el contenido publicado no se puede servir", () => {
    it("responde 500 con un mensaje genérico si falla la lectura, sin el detalle del error", async () => {
      const lectura = vi
        .spyOn(payload, "find")
        .mockRejectedValueOnce(new Error('select "slug" from "clientas" falló en /app/src/x.ts'));
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
      try {
        const respuesta = await desde("sabrina");

        expect(lectura).toHaveBeenCalledTimes(1);
        expect(respuesta.status).toBe(500);
        expect(await respuesta.json()).toEqual({ error: "No se pudo obtener el sitio" });
      } finally {
        lectura.mockRestore();
        registro.mockRestore();
      }
    });

    it("responde 500 con un mensaje genérico si lo publicado no cumple el contrato, sin decir qué", async () => {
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
        const respuesta = await desde("sabrina");
        const texto = await respuesta.text();

        expect(respuesta.status).toBe(500);
        expect(JSON.parse(texto)).toEqual({ error: "No se pudo obtener el sitio" });
        sinDetallesInternos(texto);
        expect(texto).not.toContain("escenas");
        // Queda registrado dónde falló el contrato (la ruta del campo), nunca lo que decía.
        expect(registro).toHaveBeenCalledWith(expect.stringContaining("no cumple el contrato"), expect.stringContaining("escenas"));
      } finally {
        lectura.mockRestore();
        registro.mockRestore();
      }
    });
  });

  describe("límite de peticiones por IP", () => {
    it("atiende 60 peticiones desde la misma IP y la última avisa que no quedan", async () => {
      const ip = ipNueva();
      const respuestas: Response[] = [];
      for (let i = 0; i < LIMITE_POR_VENTANA; i += 1) respuestas.push(await desde("sabrina", ip));

      expect(respuestas.map((r) => r.status)).toEqual(Array(LIMITE_POR_VENTANA).fill(200));
      expect(restantes(respuestas[0]!)).toBe(LIMITE_POR_VENTANA - 1);
      expect(respuestas.at(-1)!.headers.get("X-RateLimit-Remaining")).toBe("0");
    });

    it("rechaza la petición 61 de esa IP con el mismo cuerpo que la ruta anterior, pero atiende a otra", async () => {
      const ip = ipNueva();
      for (let i = 0; i < LIMITE_POR_VENTANA; i += 1) await desde("sabrina", ip);

      const rechazada = await desde("sabrina", ip);
      expect(rechazada.status).toBe(429);
      expect(await rechazada.json()).toEqual({ error: "Demasiadas solicitudes" });
      const espera = Number(rechazada.headers.get("Retry-After"));
      expect(espera).toBeGreaterThanOrEqual(1);
      expect(espera).toBeLessThanOrEqual(60);
      expect(rechazada.headers.get("X-RateLimit-Remaining")).toBe("0");

      expect((await desde("sabrina", ipNueva())).status).toBe(200);
    });

    it("cuenta también las que no encuentran el sitio", async () => {
      const ip = ipNueva();
      for (let i = 0; i < LIMITE_POR_VENTANA; i += 1) expect((await desde("no-existe-este-slug", ip)).status).toBe(404);

      expect((await desde("no-existe-este-slug", ip)).status).toBe(429);
    });

    // Los dos que siguen venían de `endpoint-sitio.test.ts`, que se borró con la ruta vieja (tarea 19).
    it("cuenta juntas las peticiones sin IP, porque comparten una misma clave", async () => {
      // Es el único test de este archivo que no manda cabeceras de IP.
      const primera = await pedir("GET", "/api/sitios/sabrina/contenido");
      const segunda = await pedir("GET", "/api/sitios/sabrina/contenido");

      expect(primera.status).toBe(200);
      expect(segunda.status).toBe(200);
      expect(restantes(segunda)).toBe(restantes(primera) - 1);
    });

    it("con varias direcciones en x-forwarded-for cuenta sobre la dirección de confianza, la última con un proxy propio", async () => {
      // La corrida fija PROXIES_DE_CONFIANZA=1 (preparacionArchivo.ts). Direcciones de otro bloque de documentación que `ipNueva`.
      const ambas = await desde("sabrina", "203.0.113.40, 203.0.113.41");
      const sobreLaPrimeraSola = await desde("sabrina", "203.0.113.40");
      const sobreLaSegundaSola = await desde("sabrina", "203.0.113.41");

      expect(restantes(ambas)).toBe(LIMITE_POR_VENTANA - 1);
      // La primera la manda el cliente y nunca se contó: empieza de cero.
      expect(restantes(sobreLaPrimeraSola)).toBe(LIMITE_POR_VENTANA - 1);
      expect(restantes(sobreLaSegundaSola)).toBe(LIMITE_POR_VENTANA - 2);
    });

    it("sin PROXIES_DE_CONFIANZA todas las direcciones comparten una clave", async () => {
      vi.stubEnv("PROXIES_DE_CONFIANZA", undefined);
      try {
        const una = await desde("sabrina", "203.0.113.50");
        const otra = await desde("sabrina", "203.0.113.51");
        expect(restantes(otra)).toBe(restantes(una) - 1);
      } finally {
        vi.unstubAllEnvs();
      }
    });
  });
});

describe("la carga del contenido de Sabrina", () => {
  let payload: Payload;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    await cargarContenidoDeSabrina(payload);
  });

  it("deja el sitio publicado del cliente sabrina, con su molde y sus doce secciones", async () => {
    const { docs } = await payload.find({
      collection: "sitios",
      where: { "clienta.slug": { equals: "sabrina" } },
      depth: 0,
      overrideAccess: true,
    });

    expect(docs).toHaveLength(1);
    expect(docs[0]).toMatchObject({ molde: "sabrina", _status: "published", nombre: "Sabrina Báez" });
    expect(docs[0]!.secciones?.map((s) => s.blockType)).toEqual(contenidoDeSabrina.secciones.map((s) => s.tipo));
  });

  it("volver a cargarlo no duplica el sitio ni los archivos", async () => {
    const contar = async () => ({
      sitios: (await payload.count({ collection: "sitios", overrideAccess: true })).totalDocs,
      medios: (await payload.count({ collection: "medios", overrideAccess: true })).totalDocs,
      videos: (await payload.count({ collection: "videos", overrideAccess: true })).totalDocs,
    });
    const antes = await contar();

    await cargarContenidoDeSabrina(payload);

    expect(await contar()).toEqual(antes);
  });

  it("le pone el dominio al cliente solo si todavía no tiene uno", async () => {
    const buscar = async () =>
      (await payload.find({ collection: "clientas", where: { slug: { equals: "sabrina" } }, depth: 0, overrideAccess: true })).docs[0]!;
    expect((await buscar()).dominio).toBe("sabrinabaez.com.ar");

    await payload.update({ collection: "clientas", id: (await buscar()).id, data: { dominio: "otro.com.ar" }, overrideAccess: true });
    await cargarContenidoDeSabrina(payload);
    expect((await buscar()).dominio).toBe("otro.com.ar");

    await payload.update({ collection: "clientas", id: (await buscar()).id, data: { dominio: "" }, overrideAccess: true });
    await cargarContenidoDeSabrina(payload);
    expect((await buscar()).dominio).toBe("sabrinabaez.com.ar");
  });

  it("vuelve a publicar el contenido de referencia aunque alguien lo haya cambiado", async () => {
    const sitio = (
      await payload.find({ collection: "sitios", where: { "clienta.slug": { equals: "sabrina" } }, limit: 1, depth: 0, overrideAccess: true })
    ).docs[0]!;
    await payload.update({ collection: "sitios", id: sitio.id, data: { nombre: "Cambiado" }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const guardado = await cargarContenidoDeSabrina(payload);

    expect(guardado.id).toBe(sitio.id);
    expect(guardado.nombre).toBe("Sabrina Báez");
  });
});

/** La respuesta no deja ver ni el código ni la base. */
function sinDetallesInternos(texto: string): void {
  expect(texto).not.toMatch(/stack/i);
  expect(texto).not.toMatch(/\.(ts|js|tsx|mjs)\b/);
  expect(texto).not.toMatch(/\/(Users|home|node_modules|src)\//);
  expect(texto).not.toMatch(/\b(select|insert|update|from|where)\b/i);
}
