import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Payload } from "payload";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { MENSAJE_DEL_ARCHIVO_AJENO } from "@/secciones/reglas/referencias";
import { CAMPOS_QUE_LLEGAN_EN_VIVO, TOPE_DEL_CUERPO_EN_VIVO } from "@/secciones/vistaPrevia/enVivo";
import { VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS, firmarTokenDeVistaPrevia, leerTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
  subirVideo,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, estadoDe, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { conElEstiloFueraDelMolde, conElTipoFueraDelMolde, conLaPaletaFueraDelMolde, conLaVarianteFueraDelMolde } from "../soporte/moldeSinTipo";
import { elegirEspacioDe, pedir } from "../soporte/http";

/**
 * La vista al costado del editor (tarea 16b, DP26, Foco 6): `POST /api/sitios/<slug>/vista-previa` arma el contenido
 * con lo que la persona tiene escrito sin guardar. Usa el mismo token y las mismas reglas que la vista previa de la
 * pestaña, y nunca escribe nada. Lo que manda el navegador no es de fiar: los archivos solo son los del cliente del
 * sitio, y el cliente y el molde salen de lo guardado.
 */

const NO_VALIDA = { error: "Vista previa no válida" };
const MINUTO = 60_000;
const BASE = "https://vista.prueba.test";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function firmarPara(persona: Pick<UsuarioDeTest, "id">, sitio: Pick<Sitio, "id">, ahora: Date = new Date(), vidaEnMinutos: number = VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS): string {
  return firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, ahora, vidaEnMinutos);
}

/** Lo que manda el panel: los datos sin guardar, con el token de esa persona en la cabecera. */
function enviar(clienta: Pick<Clienta, "slug">, token: string, datos: unknown): Promise<Response> {
  return pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos } });
}

async function esperarRechazo(respuesta: Response): Promise<void> {
  expect(respuesta.status).toBe(401);
  expect(await respuesta.json()).toEqual(NO_VALIDA);
}

async function clienteConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await crearSitio(clienta, { datos: { nombre: "Nombre guardado" } }), titular: await crearDuena(clienta) };
}

async function contenidoDe(respuesta: Response) {
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** La escena de la portada con la foto indicada, sobre las secciones guardadas. */
async function conLaFotoDeLaPortada(sitio: Sitio, imagen: unknown): Promise<Seccion[]> {
  const secciones = await seccionesDe(sitio);
  const portada = secciones.find((seccion) => seccion["blockType"] === "sabrinaHero")!;
  (portada["escenas"] as Array<Record<string, unknown>>)[0]!["imagen"] = imagen;
  return secciones;
}

/** Los reels con un solo reel con el video indicado, sobre las secciones guardadas (suma la sección). */
async function conUnReel(sitio: Sitio, video: unknown): Promise<Seccion[]> {
  const secciones = await seccionesDe(sitio);
  secciones.push({
    blockType: "sabrinaReels",
    variante: "pasarela",
    visible: true,
    reels: [{ titulo: "Un reel", video, imagen: null }],
  });
  return secciones;
}

describe("con un token válido", () => {
  it("arma lo que se está escribiendo, sin guardarlo", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const antes = await estadoDe(sitio);

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { nombre: "Lo que se está escribiendo" }));

    expect(cuerpo.ajustes.nombre).toBe("Lo que se está escribiendo");
    // Lo que no se envió es lo guardado.
    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "proposito", "marcas", "faq"]);
    // Nada se guardó: ni el borrador, ni lo publicado, ni las versiones.
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("dibuja las secciones enviadas: una oculta no se ve y una nueva sí", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.find((seccion) => seccion["blockType"] === "marcas")!["visible"] = false;
    secciones.find((seccion) => seccion["blockType"] === "faq")!["titulo"] = "Preguntas escritas hace un segundo";

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones }));

    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "proposito", "faq"]);
    expect(JSON.stringify(cuerpo.secciones)).toContain("Preguntas escritas hace un segundo");
  });

  it("la paleta y el estilo enviados llegan en los ajustes", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { estiloDeAnimacion: "sin-animacion" }));

    expect(cuerpo.ajustes.estiloDeAnimacion).toBe("sin-animacion");
    expect(cuerpo.ajustes.paleta).toBe("sabrinaRosa");
  });

  it("un token de vida larga vale hasta que vence y no antes", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ahora = Date.now();

    const casiVencido = firmarPara(titular, sitio, new Date(ahora - (VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS - 5) * MINUTO));
    const vencido = firmarPara(titular, sitio, new Date(ahora - (VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS + 1) * MINUTO));

    expect((await enviar(clienta, casiVencido, {})).status).toBe(200);
    await esperarRechazo(await enviar(clienta, vencido, {}));
  });

  it("se sirve sin caché, también lo que rechaza", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    expect((await enviar(clienta, firmarPara(titular, sitio), {})).headers.get("Cache-Control")).toBe("no-store");
    expect((await enviar(clienta, "no.es.un.token", {})).headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("el límite de peticiones (sin cambios con el tope y la ventana por llamada, M4 del preflight de cobros)", () => {
  it("atiende 60 en un minuto por persona, la 61 da 429 y otra persona sigue entrando", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const token = firmarPara(titular, sitio);
    const estados: number[] = [];
    for (let i = 0; i < 60; i += 1) estados.push((await enviar(clienta, token, {})).status);
    expect(estados).toEqual(Array(60).fill(200));

    const rechazada = await enviar(clienta, token, {});
    expect(rechazada.status).toBe(429);
    expect(await rechazada.json()).toEqual({ error: "Demasiadas solicitudes" });
    expect(Number(rechazada.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(Number(rechazada.headers.get("Retry-After"))).toBeLessThanOrEqual(60);

    const otra = await crearDuena(clienta);
    expect((await enviar(clienta, firmarPara(otra, sitio), {})).status).toBe(200);
  });

  it("el límite de otra ruta no llena el de la vista en vivo: 60 pedidos de contenido con su clave no cambian nada", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    for (let i = 0; i < 60; i += 1) {
      await pedir("GET", "/api/sitios/no-existe-este-slug/contenido", { cabeceras: { "x-forwarded-for": `vista-en-vivo:${titular.id}` } });
    }
    expect((await enviar(clienta, firmarPara(titular, sitio), {})).status).toBe(200);
  });
});

describe("Foco 6: lo que manda el navegador no es de fiar", () => {
  it("una foto de otro cliente en los datos enviados no llega y se nombra en avisos", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto de otro cliente");

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortada(sitio, ajena.id) }));

    const texto = JSON.stringify(cuerpo);
    expect(texto).not.toContain(ajena.url ?? "sin-url");
    expect(texto).not.toContain("Foto de otro cliente");
    expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
  });

  it("un video de otro cliente tampoco", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ajeno = await subirVideo(await crearClienta(), "Video de otro cliente");

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conUnReel(sitio, ajeno.id) }));

    expect(JSON.stringify(cuerpo)).not.toContain(ajeno.url ?? "sin-url");
    expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Reels».`);
  });

  it("un id que no existe tampoco, y no se distingue de uno ajeno", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta());

    const deAjena = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortada(sitio, ajena.id) }));
    const inexistente = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortada(sitio, 2_000_000_000) }));
    const sinFormaDeId = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortada(sitio, "no es un id") }));

    for (const cuerpo of [inexistente, sinFormaDeId]) {
      expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
      expect(cuerpo.avisos).toEqual(deAjena.avisos);
    }
  });

  it("desde Axs, que puede ver los archivos de todos los clientes, una foto o un video de otro cliente tampoco llegan", async () => {
    // Para una persona de un cliente ya lo frena su acceso a la biblioteca; para Axs lo frena solo el filtro por el cliente
    // del sitio. Este caso aísla esa barrera (tarea 21).
    const { clienta, sitio } = await clienteConSitio();
    const axs = await crearAdministradorAxs();
    const otra = await crearClienta();
    const ajena = await subirMedio(otra, "Foto de otro cliente vista desde Axs");
    const ajeno = await subirVideo(otra, "Video de otro cliente visto desde Axs");

    const conFoto = await contenidoDe(await enviar(clienta, firmarPara(axs, sitio), { secciones: await conLaFotoDeLaPortada(sitio, ajena.id) }));
    const conVideo = await contenidoDe(await enviar(clienta, firmarPara(axs, sitio), { secciones: await conUnReel(sitio, ajeno.id) }));

    expect(JSON.stringify(conFoto)).not.toContain("Foto de otro cliente vista desde Axs");
    expect(conFoto.avisos ?? []).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
    expect(JSON.stringify(conVideo)).not.toContain(ajeno.url ?? "sin-url");
    expect(conVideo.avisos ?? []).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Reels».`);
  });

  it("una foto del cliente sí se muestra (control de que el filtro no saca todo)", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const propia = await subirMedio(clienta, "Foto recién subida por la clienta");

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortada(sitio, propia.id) }));

    expect(JSON.stringify(cuerpo)).toContain("Foto recién subida por la clienta");
    expect(cuerpo.avisos ?? []).toEqual([]);
  });

  it("un video del cliente sí se muestra", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const propio = await subirVideo(clienta, "Video del cliente");

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conUnReel(sitio, propio.id) }));

    expect(JSON.stringify(cuerpo)).toContain(propio.url ?? "sin-url");
    expect(cuerpo.avisos).not.toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Reels».`);
  });

  it("mandar otro cliente u otro molde no cambia nada: la respuesta sale del sitio del token", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const otra = await crearClienta();
    const sitioDeOtra = await crearSitio(otra, { datos: { nombre: "Sitio de otro cliente" } });

    const cuerpo = await contenidoDe(
      await enviar(clienta, firmarPara(titular, sitio), { id: sitioDeOtra.id, clienta: otra.id, molde: "otroMolde", nombre: "Mi nombre" }),
    );

    expect(cuerpo.slug).toBe(clienta.slug);
    expect(cuerpo.ajustes.nombre).toBe("Mi nombre");
    expect(JSON.stringify(cuerpo)).not.toContain("Sitio de otro cliente");
    // Y el sitio del otro cliente ni se tocó.
    expect((await payload.findByID({ collection: "sitios", id: sitioDeOtra.id, depth: 0, overrideAccess: true })).nombre).toBe("Sitio de otro cliente");
  });

  it("lo enviado fuera de los campos del sitio (el estado, las fechas) no se mira", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const respuesta = await enviar(clienta, firmarPara(titular, sitio), { _status: "published", updatedAt: "2030-01-01T00:00:00.000Z", nombre: "Solo esto" });

    expect((await contenidoDe(respuesta)).ajustes.nombre).toBe("Solo esto");
    expect((await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true })).nombre).toBe("Nombre guardado");
  });

  it("un cuerpo de más de 512 KB da 413, sin contenido", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const respuesta = await enviar(clienta, firmarPara(titular, sitio), { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) });

    expect(respuesta.status).toBe(413);
    expect(await respuesta.json()).toEqual({ error: "Los datos de la vista previa son demasiado grandes." });
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
  });

  it("un cuerpo un poco menor al tope se acepta", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const respuesta = await enviar(clienta, firmarPara(titular, sitio), { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO - 100) });

    expect(respuesta.status).toBe(200);
  });

  it("el tope se mira por lo que el pedido dice que pesa y por lo que de verdad llega", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const token = firmarPara(titular, sitio);
    const llamar = (texto: string, cabeceras: Record<string, string> = {}) =>
      pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token, ...cabeceras }, texto });

    // Dice pesar más que el tope: se rechaza sin leerlo.
    expect((await llamar(JSON.stringify({ datos: {} }), { "content-length": String(TOPE_DEL_CUERPO_EN_VIVO + 1) })).status).toBe(413);
    // No dice cuánto pesa (un pedido por partes) o miente: el CMS cuenta lo que lee.
    expect((await llamar(JSON.stringify({ datos: { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) } }))).status).toBe(413);
    expect((await llamar(JSON.stringify({ datos: { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO) } }), { "content-length": "20" })).status).toBe(413);
  });

  it("un cuerpo que no es JSON, o sin datos, da 400", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const token = firmarPara(titular, sitio);

    for (const texto of ["esto no es json", "", "{}", '{"otro":1}', "[]", "null"]) {
      const respuesta = await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, texto });
      expect(respuesta.status, texto).toBe(400);
      expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("una sección que no cumple su esquema queda afuera y se nombra", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.find((seccion) => seccion["blockType"] === "proposito")!["icono"] = null;

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones }));

    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "marcas", "faq"]);
    expect(cuerpo.avisos).toContain("«Propósito» está incompleta y no se muestra todavía.");
  });

  it("lo que impediría publicar llega en avisos", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    (secciones.find((seccion) => seccion["blockType"] === "faq")!["items"] as Array<Record<string, unknown>>)[0]!["respuesta"] = "";

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones }));

    expect(cuerpo.avisos).toContain("Falta completar «Respuesta» en «Preguntas frecuentes».");
  });

  it("datos con otra forma que la de un sitio no rompen la respuesta ni dejan pasar nada", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const token = firmarPara(titular, sitio);
    const basura = [
      { secciones: [null, 3, "x", { blockType: "faq", visible: true }, { blockType: "inventado", visible: true }] },
      { seo: null, cabecera: "x", pie: [], bandera: 7, datosDeContacto: { whatsapp: { a: 1 } } },
      { secciones: { 0: { blockType: "faq" } } },
      { secciones: [{ blockType: "sabrinaHero", visible: true, escenas: "no es una lista", botonPrincipal: null }] },
    ];

    for (const datos of basura) {
      const respuesta = await enviar(clienta, token, datos);
      expect(respuesta.status, JSON.stringify(datos)).toBe(200);
      ContenidoDeSitioSchema.parse(await respuesta.json());
    }
  });
});

describe("lo que el molde del sitio no ofrece no llega al sitio (regla 1)", () => {
  // El panel ofrece todas las claves del catálogo y guardarlas se rechaza; la vista al costado las recibe sin guardar.
  // Si llegaran al sitio, la paleta sin valores o la variante sin componente harían fallar el dibujo en el navegador.
  it("una paleta que el molde no ofrece deja la guardada y lo avisa", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const cuerpo = await conLaPaletaFueraDelMolde("sabrinaAlternativa", async () =>
      contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { paleta: "sabrinaAlternativa", nombre: "Lo demás sí llega" })),
    );

    expect(cuerpo.ajustes.paleta).toBe("sabrinaRosa");
    expect(cuerpo.ajustes.nombre).toBe("Lo demás sí llega");
    expect(cuerpo.avisos).toContain("Esa paleta no está disponible para este sitio.");
  });

  it("un estilo de animación que el molde no ofrece deja el guardado y lo avisa", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const cuerpo = await conElEstiloFueraDelMolde("sin-animacion", async () =>
      contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { estiloDeAnimacion: "sin-animacion" })),
    );

    expect(cuerpo.ajustes.estiloDeAnimacion).toBe("suave");
    expect(cuerpo.avisos).toContain("Ese estilo de animación no está disponible para este sitio.");
  });

  it("una sección con una variante que el molde no ofrece queda afuera y se nombra", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.find((seccion) => seccion["blockType"] === "faq")!["variante"] = "abierta";

    const cuerpo = await conLaVarianteFueraDelMolde("faq", "abierta", async () => contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones })));

    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "proposito", "marcas"]);
    expect(cuerpo.avisos).toContain("Esa variante no está disponible para «Preguntas frecuentes».");
  });

  it("una sección de un tipo que el molde no ofrece queda afuera y se nombra", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();

    const cuerpo = await conElTipoFueraDelMolde("marcas", async () =>
      contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await seccionesDe(sitio) })),
    );

    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "proposito", "faq"]);
    expect(cuerpo.avisos).toContain("«Marcas» no se puede usar en este sitio.");
  });

  it("lo que el molde ofrece pasa sin avisos de molde (control): otro estilo, la paleta alternativa y las preguntas abiertas", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = (await seccionesDe(sitio)).map((seccion) => (seccion["blockType"] === "faq" ? { ...seccion, variante: "abierta" } : seccion));

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { estiloDeAnimacion: "sin-animacion", paleta: "sabrinaAlternativa", secciones }));

    expect(cuerpo.ajustes.estiloDeAnimacion).toBe("sin-animacion");
    expect(cuerpo.ajustes.paleta).toBe("sabrinaAlternativa");
    expect(cuerpo.secciones.find((seccion) => seccion.tipo === "faq")).toMatchObject({ variante: "abierta" });
    expect(cuerpo.avisos ?? []).toEqual([]);
  });

  it("las rutas de los archivos que quedan afuera son las de las secciones que sí se dibujan", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta());
    const secciones = await seccionesDe(sitio);
    // La primera sección se va por su variante; la portada, que pasa a ser la primera, trae una foto ajena.
    secciones.unshift({ blockType: "faq", variante: "abierta", visible: true, titulo: "Fuera", items: [] });
    (secciones.find((seccion) => seccion["blockType"] === "sabrinaHero")!["escenas"] as Array<Record<string, unknown>>)[0]!["imagen"] = ajena.id;

    const cuerpo = await conLaVarianteFueraDelMolde("faq", "abierta", async () => contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones })));

    expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
  });
});

describe("los archivos siguen el acceso de la persona (barrera aparte de la del cliente)", () => {
  async function personaSinFotos(clienta: Clienta): Promise<UsuarioDeTest> {
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] });
    return crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });
  }

  it("una persona con sitio.ver y sin fotos.ver no recibe la foto de su cliente: el mismo aviso que un id desconocido", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const propia = await subirMedio(clienta, "Foto que no puede leer");
    const sinFotos = await personaSinFotos(clienta);

    const conLaFoto = await contenidoDe(await enviar(clienta, firmarPara(sinFotos, sitio), { secciones: await conLaFotoDeLaPortada(sitio, propia.id) }));
    const desconocido = await contenidoDe(await enviar(clienta, firmarPara(sinFotos, sitio), { secciones: await conLaFotoDeLaPortada(sitio, 2_000_000_000) }));

    expect(JSON.stringify(conLaFoto)).not.toContain("Foto que no puede leer");
    expect(JSON.stringify(conLaFoto)).not.toContain(propia.url ?? "sin-url");
    expect(conLaFoto.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
    expect(conLaFoto.avisos).toEqual(desconocido.avisos);
  });

  it("tampoco el video de su cliente sin videos.ver", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const propio = await subirVideo(clienta, "Video que no puede leer");
    const sinVideos = await personaSinFotos(clienta);

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(sinVideos, sitio), { secciones: await conUnReel(sitio, propio.id) }));

    expect(JSON.stringify(cuerpo)).not.toContain(propio.url ?? "sin-url");
    expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Reels».`);
  });

  it("con fotos.ver sí la recibe (control de que el acceso de la persona no saca todo)", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const propia = await subirMedio(clienta, "Foto que sí puede leer");
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver", "fotos.ver"] });
    const conFotos = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(conFotos, sitio), { secciones: await conLaFotoDeLaPortada(sitio, propia.id) }));

    expect(JSON.stringify(cuerpo)).toContain("Foto que sí puede leer");
  });
});

describe("cada rechazo es un 401 con el mismo cuerpo y sin contenido", () => {
  it("sin la cabecera del token, o con ella vacía", async () => {
    const { clienta } = await clienteConSitio();

    for (const cabeceras of [{} as Record<string, string>, { [CABECERA_DE_VISTA_PREVIA]: "" }]) {
      await esperarRechazo(await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras, json: { datos: {} } }));
    }
  });

  it("con un token vencido", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const haceMucho = new Date(Date.now() - (VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS + 1) * MINUTO);

    await esperarRechazo(await enviar(clienta, firmarPara(titular, sitio, haceMucho), {}));
  });

  it("con un token alterado o firmado con otro secreto", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const token = firmarPara(titular, sitio);
    const [datos, firma] = token.split(".") as [string, string];

    await esperarRechazo(await enviar(clienta, `${datos}.${firma.slice(0, -2)}AA`, {}));
    await esperarRechazo(await enviar(clienta, firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, "otro-secreto", new Date(), 120), {}));
  });

  it("con el token de otro sitio", async () => {
    const uno = await clienteConSitio();
    const otro = await clienteConSitio();
    const axs = await crearAdministradorAxs();

    expect((await enviar(otro.clienta, firmarPara(axs, otro.sitio), {})).status).toBe(200);
    await esperarRechazo(await enviar(uno.clienta, firmarPara(axs, otro.sitio), {}));
  });

  it("con el token de una persona sin sitio.ver sobre ese sitio", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

    await esperarRechazo(await enviar(clienta, firmarPara(persona, sitio), {}));
  });

  it("con el token de una persona de otro cliente", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const deOtro = await crearDuena(await crearClienta());

    await esperarRechazo(await enviar(clienta, firmarPara(deOtro, sitio), {}));
  });

  it("con el token de una persona que perdió el permiso después de firmarlo", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });
    const token = firmarPara(persona, sitio);
    expect((await enviar(clienta, token, {})).status).toBe(200);

    await payload.update({ collection: "perfiles", id: perfil.id, data: { permisos: ["fotos.ver"] }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    await esperarRechazo(await enviar(clienta, token, {}));
  });

  it("con el token de una persona con la marca de la contraseña provisoria", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    await marcarParaCambiarLaClave(titular);

    await esperarRechazo(await enviar(clienta, firmarPara(titular, sitio), {}));
  });

  it("para un cliente que no existe, igual que para uno sin permiso", async () => {
    const { sitio, titular } = await clienteConSitio();

    await esperarRechazo(await enviar({ slug: "cliente-que-no-existe" }, firmarPara(titular, sitio), {}));
  });

  it("antes de mirar el cuerpo: un pedido sin permiso con un cuerpo enorme da 401, no 413", async () => {
    const { clienta } = await clienteConSitio();

    await esperarRechazo(await enviar(clienta, "no.es.un.token", { nombre: "x".repeat(TOPE_DEL_CUERPO_EN_VIVO * 2) }));
  });

  it("ningún rechazo escribe nada", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const antes = await estadoDe(sitio);

    await enviar(clienta, "no.es.un.token", { nombre: "Cambio" });

    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("el límite de pedidos es por persona", () => {
  it("pasado el límite responde 429 a esa persona y no a otra, aunque lleguen desde la misma dirección", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const otra = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })] });
    const token = firmarPara(titular, sitio);
    const direccion = { "x-forwarded-for": "198.51.100.7" };
    const pedirDeNuevo = (como: string) =>
      pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: como, ...direccion }, json: { datos: {} } });

    // 60 pedidos por ventana (el límite de la plataforma): el 61 se frena.
    for (let n = 0; n < 60; n += 1) expect((await pedirDeNuevo(token)).status).toBe(200);
    const frenado = await pedirDeNuevo(token);

    expect(frenado.status).toBe(429);
    expect(frenado.headers.get("Retry-After")).not.toBeNull();
    expect(await frenado.json()).toEqual({ error: "Demasiadas solicitudes" });
    expect((await pedirDeNuevo(firmarPara(otra, sitio))).status).toBe(200);
  }, 120_000);
});

describe("admin.livePreview de sitios", () => {
  async function direccionPara(persona: UsuarioDeTest, datos: Record<string, unknown>): Promise<string | null | undefined> {
    const vivo = Sitios.admin?.livePreview;
    if (!vivo || typeof vivo.url !== "function") throw new Error("Sitios no declara admin.livePreview.url como función");
    const req = await peticionDe(persona);
    return vivo.url({ data: datos, req, payload, locale: { code: "es", label: "es" } }) as Promise<string | null | undefined>;
  }

  it("declara dos tamaños: celular y computadora", () => {
    expect(Sitios.admin?.livePreview?.breakpoints).toEqual([
      { label: "Celular", name: "celular", width: 390, height: 844 },
      { label: "Computadora", name: "computadora", width: 1440, height: 900 },
    ]);
  });

  it("da la dirección del sitio con un token de vida larga de esta persona y este sitio", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { sitio, titular } = await clienteConSitio();

    const direccion = await direccionPara(titular, sitio as unknown as Record<string, unknown>);

    expect(direccion).toMatch(new RegExp(`^${BASE}/vista-previa/en-vivo\\?token=`));
    const token = new URL(direccion!).searchParams.get("token")!;
    const datos = leerTokenDeVistaPrevia(token, payload.secret, new Date())!;
    expect(datos).toMatchObject({ sitio: sitio.id, persona: titular.id });
    // Vive lo que la vista al costado (dos horas): ni la de la pestaña ni mucho más.
    const minutos = (datos.vence - Date.now()) / MINUTO;
    expect(minutos).toBeGreaterThan(VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS - 1);
    expect(minutos).toBeLessThanOrEqual(VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);
  });

  it("cada vez que se calcula firma un token nuevo, así se renueva al guardar", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    vi.useFakeTimers({ toFake: ["Date"] });
    const { sitio, titular } = await clienteConSitio();

    vi.setSystemTime(new Date("2026-12-17T12:00:00.000Z"));
    const primera = await direccionPara(titular, sitio as unknown as Record<string, unknown>);
    vi.setSystemTime(new Date("2026-12-17T12:30:00.000Z"));
    const segunda = await direccionPara(titular, sitio as unknown as Record<string, unknown>);

    expect(primera).not.toBe(segunda);
  });

  it("el Dueño de Axs desde el espacio de otro cliente recibe una dirección cuyo token abre el contenido", async () => {
    // Tarea 17c: en la verificación la vista al costado del Dueño de Axs dio 404. Con datos limpios, el camino completo:
    // la dirección que arma `livePreview.url` en su petición y el `GET /contenido` con ese token.
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const dueno = await crearAdministradorAxs();
    await elegirEspacioDe(dueno, { tipo: "clienta", clienta: otra.id });

    const direccion = await direccionPara(dueno, sitio as unknown as Record<string, unknown>);
    expect(direccion).toMatch(new RegExp(`^${BASE}/vista-previa/en-vivo\\?token=`));
    const token = new URL(direccion!).searchParams.get("token")!;
    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token } });

    expect((await contenidoDe(respuesta)).ajustes.nombre).toBe("Nombre guardado");
  });

  it("es null sin sitio.ver sobre el cliente del documento", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio } = await clienteConSitio();
    const sinPermiso = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });
    const deOtro = await crearDuena(await crearClienta());

    expect(await direccionPara(sinPermiso, sitio as unknown as Record<string, unknown>)).toBeNull();
    expect(await direccionPara(deOtro, sitio as unknown as Record<string, unknown>)).toBeNull();
  });

  it("es null para quien tiene la marca de la contraseña provisoria", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { sitio, titular } = await clienteConSitio();
    await marcarParaCambiarLaClave(titular);

    expect(await direccionPara(titular, sitio as unknown as Record<string, unknown>)).toBeNull();
  });

  it("toma el cliente de la base y no de los datos: un id ajeno o un cliente falso no dan token", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio, titular } = await clienteConSitio();
    const otra = await clienteConSitio();

    // El id de un sitio de otro cliente: la persona no puede leerlo.
    expect(await direccionPara(titular, { id: otra.sitio.id, clienta: clienta.id })).toBeNull();
    // Un cliente falso con el id de su propio sitio: vale el de la base (el token es del sitio de esta persona).
    const conClienteFalso = await direccionPara(titular, { id: sitio.id, clienta: otra.clienta.id });
    expect(conClienteFalso).toMatch(/vista-previa\/en-vivo\?token=/);
    expect(leerTokenDeVistaPrevia(new URL(conClienteFalso!).searchParams.get("token")!, payload.secret, new Date())).toMatchObject({ sitio: sitio.id, persona: titular.id });
    // Un id que no existe.
    expect(await direccionPara(titular, { id: 2_000_000_000, clienta: clienta.id })).toBeNull();
  });

  it("es null para un documento sin guardar", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, titular } = await clienteConSitio();

    expect(await direccionPara(titular, { clienta: clienta.id })).toBeNull();
    expect(await direccionPara(titular, {})).toBeNull();
  });

  describe("un sitio genérico", () => {
    const GENERICOS = "URL_BASE_DE_VISTA_PREVIA_GENERICOS";
    let n = 0;

    /** Sin ninguna variable: lo que hay en la máquina de quien corre los tests no cuenta. */
    function sinVariables(): void {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
      vi.stubEnv(GENERICOS, "");
      vi.stubEnv("DOMINIO_DE_SITIOS", "");
    }

    async function genericoConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
      n += 1;
      const clienta = await crearClienta({ slug: `ana-gauna-${n}` });
      return { clienta, sitio: await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) }), titular: await crearDuena(clienta) };
    }

    it("abre en su subdominio con la base de los genéricos, y el token abre su contenido", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      const { clienta, sitio, titular } = await genericoConSitio();

      const direccion = await direccionPara(titular, { id: sitio.id });

      expect(direccion).toMatch(new RegExp(`^http://${clienta.slug}\\.localhost:3102/vista-previa/en-vivo\\?token=`));
      const token = new URL(direccion!).searchParams.get("token")!;
      expect(leerTokenDeVistaPrevia(token, payload.secret, new Date())).toMatchObject({ sitio: sitio.id, persona: titular.id });
      const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token } });
      expect((await contenidoDe(respuesta)).ajustes.molde).toBe("marcaPersonal");
    });

    it("sin la base de los genéricos abre en https://<slug>.<DOMINIO_DE_SITIOS>", async () => {
      sinVariables();
      vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
      const { clienta, sitio, titular } = await genericoConSitio();

      expect(await direccionPara(titular, { id: sitio.id })).toMatch(new RegExp(`^https://${clienta.slug}\\.sitios\\.axs\\.test/vista-previa/en-vivo\\?token=`));
    });

    it("sin las variables de entorno ni dominio no hay vista, y la de los sitios a medida no cuenta", async () => {
      sinVariables();
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { sitio, titular } = await genericoConSitio();

      expect(await direccionPara(titular, { id: sitio.id })).toBeNull();
    });

    it("la vista al costado usa el molde guardado aunque el navegador mande otro", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      const generico = await genericoConSitio();
      const aMedida = await clienteConSitio();

      // El navegador manda `molde: "sabrina"` de un sitio genérico: vale el guardado y tiene su subdominio.
      expect(await direccionPara(generico.titular, { id: generico.sitio.id, molde: "sabrina" })).toMatch(/^http:\/\/ana-gauna-\d+\.localhost:3102\/vista-previa\/en-vivo\?token=/);
      // Y al revés: Sabrina (sin dominio) que manda `molde: "marcaPersonal"` no recibe un subdominio que no tiene.
      expect(await direccionPara(aMedida.titular, { id: aMedida.sitio.id, molde: "marcaPersonal" })).toBeNull();
    });

    it("la variable de los genéricos no cambia la vista de un sitio a medida", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { sitio, titular } = await clienteConSitio();

      expect(await direccionPara(titular, { id: sitio.id })).toMatch(new RegExp(`^${BASE}/vista-previa/en-vivo\\?token=`));
    });
  });

  it("es null si no hay a dónde mandarla", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
    const { sitio, titular } = await clienteConSitio();

    expect(await direccionPara(titular, sitio as unknown as Record<string, unknown>)).toBeNull();
  });
});

describe("los campos que llegan en vivo son todos los de la colección", () => {
  /** Los nombres de los campos del documento, entrando a las pestañas y filas sin nombre. */
  function nombresDe(campos: ReadonlyArray<{ type: string; name?: string; fields?: unknown; tabs?: unknown }>): string[] {
    return campos.flatMap((campo) => {
      if (campo.type === "tabs") return (campo.tabs as Array<{ name?: string; fields: never }>).flatMap((pestana) => (pestana.name ? [pestana.name] : nombresDe(pestana.fields)));
      if ((campo.type === "row" || campo.type === "collapsible") && Array.isArray(campo.fields)) return nombresDe(campo.fields);
      // Un campo `ui` solo dibuja algo en el panel (el aviso de arriba de las pestañas del editor): no guarda nada.
      if (campo.type === "ui") return [];
      return campo.name ? [campo.name] : [];
    });
  }

  it("cada campo de sitios es un campo que llega o parte de la identidad: ninguno se queda afuera sin querer", () => {
    // La identidad del documento (de quién es y qué molde usa) y lo que pone Payload (fechas y estado): nunca vienen del navegador.
    // `generacion` (DP9) la escribe el hook de la plantilla al crear el sitio: tampoco viene del navegador.
    const identidad = ["clienta", "molde", "generacion", "updatedAt", "createdAt", "_status"];
    const todos = nombresDe(payload.collections["sitios"].config.fields as never);

    const sinDecidir = todos.filter((nombre) => !identidad.includes(nombre) && !CAMPOS_QUE_LLEGAN_EN_VIVO.includes(nombre));

    expect(sinDecidir).toEqual([]);
    expect(CAMPOS_QUE_LLEGAN_EN_VIVO.filter((nombre) => !todos.includes(nombre))).toEqual([]);
  });
});

describe("un sitio genérico: lo que manda el navegador tampoco es de fiar (tarea 9b, 16b.3 y 16b.4 del proyecto 3)", () => {
  let n = 0;

  async function genericoConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
    n += 1;
    const clienta = await crearClienta({ slug: `lola-ibarra-${n}` });
    return { clienta, sitio: await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) }), titular: await crearDuena(clienta) };
  }

  /** La portada del sitio con la foto indicada (en la forma de Payload: un id). */
  async function conLaFotoDeLaPortadaGenerica(sitio: Sitio, imagen: unknown): Promise<Seccion[]> {
    const secciones = await seccionesDe(sitio);
    secciones.find((seccion) => seccion["blockType"] === "portada")!["imagen"] = imagen;
    return secciones;
  }

  it("una foto de otro cliente en una sección de catálogo no llega, y el aviso es el del rechazo al publicar, no «Falta la foto»", async () => {
    const { clienta, sitio, titular } = await genericoConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto de otro cliente en un sitio genérico");

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortadaGenerica(sitio, ajena.id) }));

    expect(JSON.stringify(cuerpo)).not.toContain("Foto de otro cliente en un sitio genérico");
    expect(JSON.stringify(cuerpo)).not.toContain(ajena.url ?? "sin-url");
    expect(cuerpo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
    expect(cuerpo.avisos?.filter((aviso) => aviso.includes("Falta la foto")) ?? []).toEqual([]);
  });

  it("lo que dice al guardar, al publicar, es lo mismo que dice la vista al costado", async () => {
    const { clienta, sitio, titular } = await genericoConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto de otra");
    const secciones = await conLaFotoDeLaPortadaGenerica(sitio, ajena.id);

    const alPublicar = await erroresDe(await publicar(titular, sitio, { secciones }));
    const enVivo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones }));

    expect(alPublicar.map(({ message }) => message)).toContain(MENSAJE_DEL_ARCHIVO_AJENO);
    expect(enVivo.avisos).toContain(`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Portada».`);
  });

  it("una foto que falta de verdad, sin archivo ajeno de por medio, sigue siendo «Falta la foto»", async () => {
    const { clienta, sitio, titular } = await genericoConSitio();

    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { secciones: await conLaFotoDeLaPortadaGenerica(sitio, null) }));

    expect(cuerpo.avisos).toContain("Falta la foto en «Portada».");
    expect(cuerpo.avisos?.some((aviso) => aviso.includes(MENSAJE_DEL_ARCHIVO_AJENO)) ?? false).toBe(false);
  });

  it("mandar otro cliente, otro molde o otro slug no cambia nada: el sitio es el del token y el molde, el guardado", async () => {
    const { clienta, sitio, titular } = await genericoConSitio();
    const otra = await genericoConSitio();

    const cuerpo = await contenidoDe(
      await enviar(clienta, firmarPara(titular, sitio), { id: otra.sitio.id, clienta: otra.clienta.id, slug: otra.clienta.slug, molde: "sabrina", paleta: "sabrinaRosa", nombre: "Mi nombre" }),
    );

    expect(cuerpo.slug).toBe(clienta.slug);
    expect(cuerpo.ajustes.molde).toBe("marcaPersonal");
    // La paleta de Sabrina no es de un sitio de marca personal: queda la guardada.
    expect(cuerpo.ajustes.paleta).toBe("lapacho");
    expect(cuerpo.ajustes.nombre).toBe("Mi nombre");
    expect(cuerpo.avisos?.some((aviso) => aviso.includes("paleta")) ?? false).toBe(true);
    // Y el sitio del otro cliente ni se tocó.
    expect((await payload.findByID({ collection: "sitios", id: otra.sitio.id, depth: 0, overrideAccess: true })).clienta).toBe(otra.clienta.id);
  });

  it("una lista vacía que el formulario manda como 0 no hace fallar los ajustes: sin avisos de «algo sin completar»", async () => {
    const { clienta, sitio, titular } = await genericoConSitio();
    const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true });

    // Lo que manda el editor de un sitio recién publicado: el pie sin redes sale con `enlaces: 0`.
    const cuerpo = await contenidoDe(await enviar(clienta, firmarPara(titular, sitio), { pie: { ...guardado.pie, enlaces: 0 } }));

    expect(cuerpo.avisos?.filter((aviso) => aviso.includes("Hay algo sin completar")) ?? []).toEqual([]);
    expect(cuerpo.ajustes.pie.enlaces).toEqual([]);
  });

  it("el token de un sitio no abre el de otro: pedido al slug de otro cliente, da 401 sin contenido", async () => {
    const { sitio, titular } = await genericoConSitio();
    const otra = await genericoConSitio();

    await esperarRechazo(await enviar(otra.clienta, firmarPara(titular, sitio), { nombre: "Quiero ver el otro" }));
  });
});
