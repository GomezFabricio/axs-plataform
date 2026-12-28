import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, ETIQUETAS_DE_TIPO, MOLDES as MOLDES_DEL_CATALOGO } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, esperarRechazo, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * Ninguna foto ilustrativa fuera de la foto de un producto, al publicar (diseño del sitio de decants, sección 16): un sitio no
 * se publica con una foto marcada en una sección (visible u oculta) ni en la imagen para compartir, en ningún molde salvo el de
 * decants, que las acepta en todo el sitio (D8 del rediseño), y la vista al costado lo avisa antes. Un borrador sí se guarda, y la
 * foto 1 de un producto no cuenta. Cada rechazo comprueba que lo guardado no cambió. Cada test crea sus propios datos.
 */

const ETIQUETA_DE_LA_PORTADA = ETIQUETAS_DE_TIPO.portada;
const ETIQUETA_DE_BUSCADORES = "Buscadores";

function mensajeDe(lugar: string): string {
  return `«${lugar}» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.`;
}

/**
 * Cómo es el sitio mínimo de cada molde: de qué contenido mínimo sale, qué paleta tiene y cuáles de sus secciones no lleva. El de
 * decants (el molde a medida) sale de su propio contenido mínimo, con tres visibles, y pide cuatro: sus tests bajan ese mínimo a tres
 * mientras corren, para no armar una sección más.
 */
const MOLDES = {
  marcaPersonal: { contenido: contenidoMinimoDeMarcaPersonal, paleta: "lapacho", sin: [] as string[], minimo: undefined },
  perfumes: { contenido: contenidoMinimoDeMarcaPersonal, paleta: "azahar", sin: ["marcas"], minimo: undefined },
  decants: { contenido: contenidoMinimoDeDecants, paleta: "decantsBotella", sin: [] as string[], minimo: 3 },
} as const;

/** Corre la acción con el mínimo de visibles que ese molde necesita para publicar este sitio mínimo. */
function conElMinimoDe<T>(molde: keyof typeof MOLDES, accion: () => Promise<T>): Promise<T> {
  const minimo = MOLDES[molde].minimo;
  return minimo === undefined ? accion() : conElMoldeCambiado(molde, { minimoDeVisibles: minimo }, accion);
}

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Un sitio del molde, en borrador, con la foto de la portada que se pida y las secciones extra al final. */
async function sitioDe(
  molde: keyof typeof MOLDES,
  clienta: Clienta,
  opciones: { portada?: number; extra?: Seccion[]; datos?: Record<string, unknown>; publicado?: boolean } = {},
): Promise<Sitio> {
  const base = await MOLDES[molde].contenido(clienta);
  const secciones = (base["secciones"] as Seccion[]).filter((seccion) => !(MOLDES[molde].sin as readonly string[]).includes(seccion["blockType"] as string));
  if (opciones.portada !== undefined) secciones[0] = { ...secciones[0], imagen: opciones.portada };
  return crearSitio(clienta, {
    publicado: opciones.publicado ?? false,
    datos: { ...base, molde, paleta: MOLDES[molde].paleta, secciones: [...secciones, ...(opciones.extra ?? [])], ...opciones.datos },
  });
}

/** Una galería oculta con tres fotos: la segunda es la que pide el test. */
function galeriaOculta(fotos: [number, number, number]): Seccion {
  return { blockType: "galeria", variante: "mosaico", visible: false, fotos: fotos.map((imagen) => ({ imagen })) };
}

/** Los moldes de la tabla que no aceptan las ilustrativas en todo el sitio: salen de la marca, así un molde nuevo entra solo. */
const MOLDES_QUE_LAS_RECHAZAN = (Object.keys(MOLDES) as Array<keyof typeof MOLDES>).filter((molde) => MOLDES_DEL_CATALOGO[molde].fotosIlustrativasEnTodoElSitio !== true);

describe.each(MOLDES_QUE_LAS_RECHAZAN)("el molde %s", (molde) => {
  it("un sitio con una foto ilustrativa en una sección no se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe(molde, clienta, { portada: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id });

    await esperarRechazo(sitio, () => conElMinimoDe(molde, () => publicar(titular, sitio)), [{ path: "secciones.0.imagen", message: mensajeDe(ETIQUETA_DE_LA_PORTADA) }]);
  });
});

describe("el molde sabrina", () => {
  it("un sitio con una foto ilustrativa en la portada no se publica, de punta a punta", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await crearSitio(clienta, { publicado: false });
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((seccion) => seccion["blockType"] === "sabrinaHero");
    const foto = ((secciones[lugar]!["escenas"] as Seccion[])[0]!["imagen"]) as number;
    await payload.db.drizzle.execute(sql`UPDATE medios SET es_ilustrativa = true WHERE id = ${foto}`);

    expect(sitio.molde).toBe("sabrina");
    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${lugar}.escenas.0.imagen`, message: mensajeDe(ETIQUETAS_DE_TIPO.sabrinaHero) }]);
  });
});

describe("el molde decants (D8 del rediseño)", () => {
  it("un sitio con una foto ilustrativa en la portada y en la imagen al compartir se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id;
    const sitio = await sitioDe("decants", clienta, { portada: marcada, datos: { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: marcada } } });

    const respuesta = await conElMinimoDe("decants", () => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe.each(Object.keys(MOLDES) as Array<keyof typeof MOLDES>)("el molde %s", (molde) => {
  it("un sitio sin fotos marcadas se publica como hoy", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe(molde, clienta, { portada: (await subirMedio(clienta, "Foto real", { esIlustrativa: false })).id });

    const respuesta = await conElMinimoDe(molde, () => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("lo que cuenta como usar una foto", () => {
  it("una sección oculta que la usa tampoco se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const real = await subirMedio(clienta, "Foto real");
    const sitio = await sitioDe("marcaPersonal", clienta, { extra: [galeriaOculta([real.id, marcada.id, real.id])] });

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${(await seccionesDe(sitio)).length - 1}.fotos.1.imagen`, message: mensajeDe("Galería") }]);
  });

  it("la imagen al compartir marcada tampoco se publica, con el nombre del grupo de los ajustes", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Foto real")).id, datos: { seo: { ...(base["seo"] as object), imagen: marcada.id } } });

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: "seo.imagen", message: mensajeDe(ETIQUETA_DE_BUSCADORES) }]);
  });

  it("el sistema, con overrideAccess, tampoco publica un sitio con una foto marcada", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id });

    await expect(
      payload.update({ collection: "sitios", id: sitio.id, data: { _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    ).rejects.toThrow();
  });

  it("una foto marcada en la base después de usarla frena la próxima publicación", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "Foto que después se marca");
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: foto.id, publicado: true });
    await payload.db.drizzle.execute(sql`UPDATE medios SET es_ilustrativa = true WHERE id = ${foto.id}`);

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: "secciones.0.imagen", message: mensajeDe(ETIQUETA_DE_LA_PORTADA) }]);
  });

  it("la foto 1 de un producto marcada no impide publicar el sitio del cliente", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const frasco = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    await crearProducto(clienta, { imagen: frasco.id });
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Foto real")).id });

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("un borrador con la foto marcada se guarda: la regla vale solo al publicar", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Foto real")).id });
    const secciones = await seccionesDe(sitio);
    secciones[0] = { ...secciones[0], imagen: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id };

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("publicar con una foto marcada y otro incumplimiento da los dos, sin perder ninguno", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id });
    const secciones = await seccionesDe(sitio);
    secciones[secciones.findIndex((seccion) => seccion["blockType"] === "faq")] = { blockType: "faq", variante: "acordeon", visible: true, titulo: "Preguntas", items: [] };

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores.map(({ message }) => message)).toContain(mensajeDe(ETIQUETA_DE_LA_PORTADA));
    expect(errores.length).toBeGreaterThan(1);
  });
});

describe("la vista al costado", () => {
  /** Lo que sirve la vista previa del último borrador, con el token de esa persona. */
  async function vistaPrevia(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest) {
    contador += 1;
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
      cabeceras: { "x-forwarded-for": `198.51.100.${contador % 250}`, [CABECERA_DE_VISTA_PREVIA]: token },
    });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    return ContenidoDeSitioSchema.parse(await respuesta.json());
  }

  it("avisa antes de publicar que una sección usa una foto ilustrativa", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id });

    const contenido = await vistaPrevia(clienta, sitio, titular);

    expect(contenido.avisos).toContain(mensajeDe(ETIQUETA_DE_LA_PORTADA));
  });

  it("un sitio de decants con una foto marcada en la portada no trae el aviso (D8 del rediseño)", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe("decants", clienta, { portada: (await subirMedio(clienta, "Frasco generado", { esIlustrativa: true })).id });

    const contenido = await vistaPrevia(clienta, sitio, titular);

    expect(contenido.avisos ?? []).not.toContain(mensajeDe(ETIQUETA_DE_LA_PORTADA));
  });

  it("un sitio sin fotos marcadas no trae el aviso", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDe("marcaPersonal", clienta, { portada: (await subirMedio(clienta, "Foto real")).id });

    const contenido = await vistaPrevia(clienta, sitio, titular);

    expect(contenido.avisos ?? []).toEqual([]);
  });
});
