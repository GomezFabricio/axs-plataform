import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, type ContenidoDeSitio, type Medio, type SeccionDe } from "@axs/cms-client";
import { seccionesDeMuestra } from "@axs/cms-client/fixtures";
import { LUGARES_INICIALES, lugaresDeMolde } from "@/globals/Parametros";
import type { Clienta, Sitio } from "@/payload-types";
import { armarContenidoDeSitio } from "@/secciones/contrato/armarContenido";
import { leerContenidoPublicado } from "@/secciones/contrato/contenidoPublicado";
import { lugaresParaLasSecciones } from "@/secciones/lugaresDelArmado";
import { leerContenidoDeVistaPrevia, leerVistaPreviaDelAlta } from "@/secciones/vistaPrevia/leerBorrador";
import { VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS, firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
} from "../soporte/fabricas";
import { bloqueDesde } from "../soporte/formaDePayload";
import { contenidoMinimoDeAxs, rubros } from "../soporte/seccionesDeAxs";
import { pedir } from "../soporte/http";

/**
 * Los lugares de cada rubro en el armado (sección 11 del diseño del sitio de Axs, D9): el texto de cada rubro dice cuántas secciones
 * trae, y eso es el parámetro `lugaresPorMolde`. Los busca quien arma, solo si una sección visible es `axsRubros`, y los pasan las tres
 * entradas del armado: lo publicado, la vista previa de la pestaña y de la vista al costado, y la vista previa del alta.
 *
 * `lugaresDeMolde` está espiado (llama al original): es lo que lee el global de parámetros para los lugares. Otros lectores del global
 * (los días de los cobros del sitio publicado) no cuentan, y el aviso de lugares de la vista previa de un sitio genérico pide los de su
 * propio molde: lo que se afirma es que ningún otro sitio pide los lugares de más, es decir, los de un molde que no es el suyo.
 */

vi.mock("@/globals/Parametros", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/globals/Parametros")>();
  return { ...original, lugaresDeMolde: vi.fn(original.lugaresDeMolde) };
});

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.mocked(lugaresDeMolde).mockClear();
});

function ipNueva(): string {
  contador += 1;
  return `198.19.9.${contador % 250}`;
}

/** Un sitio del molde `axs` completo, publicado, con su cliente y su Titular. */
async function sitioDeAxs(): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>>; foto: number }> {
  const clienta = await crearClienta();
  const datos = await contenidoMinimoDeAxs(clienta);
  const sitio = await crearSitio(clienta, { datos });
  const foto = (await subirMedio(clienta, "Otra foto")).id;
  return { clienta, sitio, titular: await crearDuena(clienta), foto };
}

/** Cambia los lugares de un molde como lo hace Axs, por su API. Devuelve el valor de antes para dejarlo como estaba. */
async function fijarLosLugares(molde: "marcaPersonal" | "perfumes", cantidad: number): Promise<number> {
  const antes = await lugaresDeMolde(payload, molde);
  const respuesta = await pedir("POST", "/api/globals/parametros", { como: await crearAdministradorAxs(), json: { lugaresPorMolde: { [molde]: cantidad } } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  vi.mocked(lugaresDeMolde).mockClear();
  return antes;
}

/** Los moldes de los que se pidió los lugares desde el último `mockClear`, en el orden de los pedidos. */
function moldesPedidos(): string[] {
  return vi.mocked(lugaresDeMolde).mock.calls.map(([, molde]) => molde);
}

function rubrosDe(contenido: ContenidoDeSitio): SeccionDe<"axsRubros"> {
  const encontrada = contenido.secciones.find((seccion): seccion is SeccionDe<"axsRubros"> => seccion.tipo === "axsRubros");
  if (encontrada === undefined) throw new Error("El contenido no trae «axsRubros»");
  return encontrada;
}

const lugaresDelContenido = (contenido: ContenidoDeSitio) => rubrosDe(contenido).rubros.map((rubro) => [rubro.rubro, rubro.lugares]);

/** Lo publicado, como lo pide el sitio. */
async function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** La vista previa de la pestaña: el último borrador, con el token que firma el panel. */
async function enLaPestana(clienta: Clienta, sitio: Pick<Sitio, "id">, personaId: number): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: personaId }, payload.secret, new Date());
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** La vista al costado del editor: lo guardado con lo que la persona tiene escrito sin guardar. */
async function alCostado(clienta: Clienta, sitio: Pick<Sitio, "id">, personaId: number, secciones: unknown): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: personaId }, payload.secret, new Date(), VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);
  const respuesta = await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos: { secciones } } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

describe("los lugares de cada rubro", () => {
  it("el contenido publicado del sitio de Axs trae en cada rubro los lugares del parámetro", async () => {
    const { clienta } = await sitioDeAxs();

    const contenido = await publicado(clienta);

    expect(lugaresDelContenido(contenido)).toEqual([
      ["marcaPersonal", LUGARES_INICIALES.marcaPersonal],
      ["perfumes", LUGARES_INICIALES.perfumes],
    ]);
  });

  it("después de cambiar el parámetro a 7, trae 7: en lo publicado, en la pestaña de la vista previa y en la vista al costado", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const antes = await fijarLosLugares("marcaPersonal", 7);

    try {
      expect(lugaresDelContenido(await publicado(clienta))).toEqual([["marcaPersonal", 7], ["perfumes", LUGARES_INICIALES.perfumes]]);
      expect(lugaresDelContenido(await enLaPestana(clienta, sitio, titular.id))).toEqual([["marcaPersonal", 7], ["perfumes", LUGARES_INICIALES.perfumes]]);
      expect(lugaresDelContenido(await alCostado(clienta, sitio, titular.id, [rubros(foto)]))).toEqual([["marcaPersonal", 7], ["perfumes", LUGARES_INICIALES.perfumes]]);
    } finally {
      await fijarLosLugares("marcaPersonal", antes);
    }
    expect(lugaresDelContenido(await publicado(clienta))).toEqual([["marcaPersonal", antes], ["perfumes", LUGARES_INICIALES.perfumes]]);
  });

  it("la vista previa del alta también trae los lugares del parámetro", async () => {
    const { clienta, sitio } = await sitioDeAxs();
    const antes = await fijarLosLugares("perfumes", 8);

    try {
      const contenido = await leerVistaPreviaDelAlta(payload, sitio.id, clienta.id, new Date());

      expect(contenido).not.toBeNull();
      expect(lugaresDelContenido(contenido!)).toEqual([["marcaPersonal", LUGARES_INICIALES.marcaPersonal], ["perfumes", 8]]);
    } finally {
      await fijarLosLugares("perfumes", antes);
    }
  });

  it("los lugares son los del molde de cada rubro: un rubro no toma los del otro", async () => {
    const { clienta } = await sitioDeAxs();
    const antes = await fijarLosLugares("perfumes", 9);

    try {
      const contenido = await publicado(clienta);

      expect(rubrosDe(contenido).rubros.map((rubro) => rubro.lugares)).toEqual([LUGARES_INICIALES.marcaPersonal, 9]);
    } finally {
      await fijarLosLugares("perfumes", antes);
    }
  });

  it("solo los lugares del parámetro del molde, sin los adicionales de ningún cliente", async () => {
    const { clienta } = await sitioDeAxs();
    await payload.update({ collection: "clientas", id: clienta.id, data: { lugaresAdicionales: 3 }, overrideAccess: true });

    const contenido = await publicado(clienta);

    expect(lugaresDelContenido(contenido)).toEqual([["marcaPersonal", LUGARES_INICIALES.marcaPersonal], ["perfumes", LUGARES_INICIALES.perfumes]]);
  });
});

describe("lugaresParaLasSecciones", () => {
  it("sin una sección axsRubros no lee el global de parámetros ni pide ningún lugar", async () => {
    const buscar = vi.spyOn(payload, "findGlobal");
    try {
      const nada = await lugaresParaLasSecciones(payload, [{ blockType: "portada" }, { blockType: "faq" }, { blockType: "axsPlanes" }]);

      expect(nada).toBeUndefined();
      expect(buscar).not.toHaveBeenCalled();
      expect(moldesPedidos()).toEqual([]);
      expect(await lugaresParaLasSecciones(payload, [])).toBeUndefined();
    } finally {
      buscar.mockRestore();
    }
  });

  it("con una sección axsRubros lee el parámetro de cada molde genérico, una vez cada uno", async () => {
    const lugares = await lugaresParaLasSecciones(payload, [{ blockType: "faq" }, { blockType: "axsRubros" }]);

    expect(lugares).toEqual({ marcaPersonal: LUGARES_INICIALES.marcaPersonal, perfumes: LUGARES_INICIALES.perfumes, comercios: LUGARES_INICIALES.comercios });
    expect(moldesPedidos()).toEqual(["marcaPersonal", "perfumes", "comercios"]);
  });
});

/**
 * Un sitio publicado de ese molde, con lo mínimo que pide para publicarse: Sabrina, marca personal y perfumes (el contenido mínimo de
 * marca personal pasa con el molde y la paleta de perfumes), y decants con una sección más (el molde pide cuatro visibles).
 */
/** El contenido mínimo de decants más unos testimonios, que el molde ofrece: con ellos llega a las cuatro secciones visibles que pide. */
async function decantsPublicable(clienta: Clienta): Promise<Record<string, unknown>> {
  const base = await contenidoMinimoDeDecants(clienta);
  const foto = async (medio: Medio) => (await subirMedio(clienta, medio.textoAlternativo)).id;
  const testimonios = await bloqueDesde(seccionesDeMuestra.testimonios, foto);
  return { ...base, secciones: [...(base["secciones"] as unknown[]), testimonios] };
}

async function sitioDeOtroMolde(molde: "sabrina" | "marcaPersonal" | "perfumes" | "decants"): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>> }> {
  const clienta = await crearClienta();
  const datos: Record<string, unknown> =
    molde === "sabrina"
      ? await contenidoMinimoDeSitio(clienta)
      : molde === "decants"
        ? await decantsPublicable(clienta)
        : { ...(await contenidoMinimoDeMarcaPersonal(clienta)), ...(molde === "perfumes" ? { molde: "perfumes", paleta: "azahar" } : {}) };
  const sitio = await crearSitio(clienta, { publicado: true, datos });
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

describe("un sitio sin axsRubros no lee el global de parámetros para los lugares", () => {
  it.each(["sabrina", "marcaPersonal", "perfumes", "decants"] as const)("%s: ni lo publicado, ni la vista previa de la pestaña, ni la del alta, ni la vista al costado", async (molde) => {
    const { clienta, sitio, titular } = await sitioDeOtroMolde(molde);
    vi.mocked(lugaresDeMolde).mockClear();

    expect((await leerContenidoPublicado(payload, clienta.slug)).estado).toBe("encontrado");
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());
    expect((await leerContenidoDeVistaPrevia(payload, clienta.slug, token, new Date())).estado).toBe("encontrado");
    expect(await leerVistaPreviaDelAlta(payload, sitio.id, clienta.id, new Date())).not.toBeNull();
    await alCostado(clienta, sitio, titular.id, []);

    // El aviso de lugares de un sitio genérico pide los de su propio molde; nunca los de otro, y un sitio a medida no pide ninguno.
    const suyos = molde === "marcaPersonal" || molde === "perfumes" ? [molde] : [];
    expect(moldesPedidos().filter((pedido) => !suyos.includes(pedido as never))).toEqual([]);
  });

  it("y el control: el sitio de Axs sí lo lee, una vez por molde genérico en cada entrada del armado", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    vi.mocked(lugaresDeMolde).mockClear();

    await leerContenidoPublicado(payload, clienta.slug);
    expect(moldesPedidos()).toEqual(["marcaPersonal", "perfumes", "comercios"]);

    vi.mocked(lugaresDeMolde).mockClear();
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());
    await leerContenidoDeVistaPrevia(payload, clienta.slug, token, new Date());
    expect(moldesPedidos()).toEqual(["marcaPersonal", "perfumes", "comercios"]);

    vi.mocked(lugaresDeMolde).mockClear();
    await leerVistaPreviaDelAlta(payload, sitio.id, clienta.id, new Date());
    expect(moldesPedidos()).toEqual(["marcaPersonal", "perfumes", "comercios"]);

    vi.mocked(lugaresDeMolde).mockClear();
    await alCostado(clienta, sitio, titular.id, [rubros(foto)]);
    expect(moldesPedidos()).toEqual(["marcaPersonal", "perfumes", "comercios"]);

    // Con los rubros ocultos en la vista al costado, no la pide: lo que no se dibuja no se busca.
    vi.mocked(lugaresDeMolde).mockClear();
    await alCostado(clienta, sitio, titular.id, [rubros(foto, { visible: false })]);
    expect(moldesPedidos()).toEqual([]);
  });
});

describe("el contenido publicado de los sitios de hoy es el mismo con la lectura de los lugares", () => {
  it.each(["sabrina", "marcaPersonal", "perfumes", "decants"] as const)("%s: lo publicado es lo mismo que armar sin ningún dato de lugares, el JSON entero", async (molde) => {
    const { clienta, sitio } = await sitioDeOtroMolde(molde);
    const publicadoDelSitio = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 1, overrideAccess: true });
    const clientaDelSitio = await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true });

    const lectura = await leerContenidoPublicado(payload, clienta.slug);

    expect(lectura.estado).toBe("encontrado");
    if (lectura.estado !== "encontrado") return;
    const sinLugares = ContenidoDeSitioSchema.parse(armarContenidoDeSitio(publicadoDelSitio, clientaDelSitio, { ahora: new Date(), vistaPrevia: false, productos: [] }));
    expect(JSON.stringify(lectura.contenido)).toBe(JSON.stringify(sinLugares));
    expect(JSON.stringify(lectura.contenido)).not.toContain("lugares");
  });

  it.each(["perfumes", "decants"] as const)("%s: la vista previa no trae ningún dato de lugares", async (molde) => {
    const { clienta, sitio, titular } = await sitioDeOtroMolde(molde);
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    const lectura = await leerContenidoDeVistaPrevia(payload, clienta.slug, token, new Date());

    expect(lectura.estado).toBe("encontrado");
    if (lectura.estado !== "encontrado") return;
    expect(JSON.stringify(lectura.contenido)).not.toContain("lugares");
  });
});
