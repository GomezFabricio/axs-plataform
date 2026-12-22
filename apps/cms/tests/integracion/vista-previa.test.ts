import { createLocalReq, type Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { MAPEADORES } from "@/secciones/bloques";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS,
  firmarTokenDeVistaPrevia,
} from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearProducto,
  crearSitio,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";

/**
 * La vista previa del borrador (tarea 16, riesgo 1 del diseño): `GET /api/sitios/<slug>/contenido` con la cabecera
 * `X-Vista-Previa` sirve el último borrador a quien trae un token firmado por el CMS para ese sitio. El token solo
 * dice sitio, persona y vencimiento: cada vez que se usa se vuelve a mirar que la persona exista, no tenga la marca
 * de la contraseña provisoria y siga pudiendo ver el sitio. Cada rechazo es un 401 con el mismo cuerpo, y ningún
 * rechazo trae contenido.
 */

/**
 * Para romper a propósito el armado entero de los ajustes (un defecto, no un dato): mientras `armado.falla` es `true`,
 * `armarContenidoDeSitio` lanza. Con `false`, el de siempre.
 */
const armado = vi.hoisted(() => ({ falla: false }));
vi.mock("@/secciones/contrato/armarContenido", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/secciones/contrato/armarContenido")>();
  return {
    ...original,
    armarContenidoDeSitio: (...argumentos: Parameters<typeof original.armarContenidoDeSitio>) => {
      if (armado.falla) throw new TypeError("el armado se rompió");
      return original.armarContenidoDeSitio(...argumentos);
    },
  };
});

const MENSAJE_NO_VALIDA = { error: "Vista previa no válida" };
const MINUTO = 60_000;

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.unstubAllEnvs();
  armado.falla = false;
});

/** Una IP de documentación (RFC 5737) distinta en cada llamada: cada pedido tiene su propio contador del límite. */
function ipNueva(): string {
  contador += 1;
  return `203.0.113.${contador % 250}`;
}

function firmarPara(persona: Pick<UsuarioDeTest, "id">, sitio: Pick<Sitio, "id">, ahora: Date = new Date(), vidaEnMinutos?: number): string {
  return firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, ahora, vidaEnMinutos);
}

function pedirConToken(slug: string, token: string): Promise<Response> {
  return pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } });
}

function pedirPublicado(slug: string): Promise<Response> {
  return pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
}

/** Guarda un borrador como el sistema: la última versión cambia, lo publicado no. */
async function guardarBorrador(sitio: Pick<Sitio, "id">, datos: Record<string, unknown>): Promise<void> {
  await payload.update({
    collection: "sitios",
    id: sitio.id,
    data: datos as never,
    draft: true,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Un cliente con su sitio publicado y, encima, un borrador con otro nombre. */
async function clienteConBorrador(dominio?: string): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta(dominio === undefined ? {} : { dominio });
  const sitio = await crearSitio(clienta, { datos: { nombre: "Nombre publicado" } });
  await guardarBorrador(sitio, { nombre: "Nombre del borrador" });
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** Una persona del cliente cuyo único permiso es el que se pide. */
async function personaConPermisos(clienta: Clienta, permisos: Array<"sitio.ver" | "fotos.ver">): Promise<{ persona: UsuarioDeTest; perfilId: number }> {
  const perfil = await crearPerfil({ tipo: "clienta", permisos });
  return { persona: await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] }), perfilId: perfil.id };
}

async function cuerpoDe(respuesta: Response): Promise<unknown> {
  return respuesta.json();
}

/** Un rechazo de la vista previa: 401, el cuerpo de siempre y nada del sitio. */
async function esperarRechazo(respuesta: Response): Promise<void> {
  expect(respuesta.status).toBe(401);
  expect(await cuerpoDe(respuesta)).toEqual(MENSAJE_NO_VALIDA);
}

describe("el endpoint con un token de vista previa", () => {
  it("con un token válido devuelve el último borrador, sin las secciones ocultas", async () => {
    const { clienta, sitio, titular } = await clienteConBorrador();
    const secciones = await seccionesDe(sitio);
    secciones.find((seccion) => seccion["blockType"] === "marcas")!["visible"] = false;
    await guardarBorrador(sitio, { secciones });

    const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

    expect(respuesta.status).toBe(200);
    const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(cuerpo.ajustes.nombre).toBe("Nombre del borrador");
    expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "proposito", "faq"]);
  });

  it("se sirve sin caché: lo comparte nadie y no se guarda en ningún intermediario", async () => {
    const { clienta, sitio, titular } = await clienteConBorrador();

    const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

    expect(respuesta.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("sin token devuelve lo publicado aunque haya borrador", async () => {
    const { clienta } = await clienteConBorrador();

    const respuesta = await pedirPublicado(clienta.slug);

    expect(respuesta.status).toBe(200);
    expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.nombre).toBe("Nombre publicado");
  });

  it("el borrador sin ninguna versión publicada se ve con el token, y para el público no existe", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false, datos: { nombre: "Solo borrador" } });
    const titular = await crearDuena(clienta);

    expect((await pedirPublicado(clienta.slug)).status).toBe(404);
    const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

    expect(respuesta.status).toBe(200);
    expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.nombre).toBe("Solo borrador");
  });

  it("una persona de Axs con todos los clientes ve el borrador de cualquiera", async () => {
    const { clienta, sitio } = await clienteConBorrador();
    const axs = await crearAdministradorAxs();

    expect((await pedirConToken(clienta.slug, firmarPara(axs, sitio))).status).toBe(200);
  });

  it("la bandera vigente y la de otro día se juzgan con la hora del pedido", async () => {
    const { clienta, sitio, titular } = await clienteConBorrador();
    await guardarBorrador(sitio, { bandera: { texto: "Envío gratis", accion: { tipo: "whatsapp", mensaje: "Hola" }, venceEl: "2020-01-01T12:00:00.000Z" } });

    const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

    expect(cuerpo.ajustes.bandera).toBeNull();
  });

  describe("cada rechazo es un 401 con el mismo cuerpo y sin contenido", () => {
    it("un token vencido se rechaza", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const haceUnRato = new Date(Date.now() - (VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS + 1) * MINUTO);

      await esperarRechazo(await pedirConToken(clienta.slug, firmarPara(titular, sitio, haceUnRato)));
    });

    it("un token de otro sitio se rechaza", async () => {
      const uno = await clienteConBorrador();
      const otro = await clienteConBorrador();
      // La persona es de Axs y puede ver los dos sitios: lo que falla es que el token es del otro.
      const axs = await crearAdministradorAxs();

      expect((await pedirConToken(otro.clienta.slug, firmarPara(axs, otro.sitio))).status).toBe(200);
      await esperarRechazo(await pedirConToken(uno.clienta.slug, firmarPara(axs, otro.sitio)));
    });

    it("el token de una persona sin sitio.ver se rechaza", async () => {
      const { clienta, sitio } = await clienteConBorrador();
      const { persona } = await personaConPermisos(clienta, ["fotos.ver"]);

      await esperarRechazo(await pedirConToken(clienta.slug, firmarPara(persona, sitio)));
    });

    it("el token de una persona que perdió el permiso después de firmarlo se rechaza", async () => {
      const { clienta, sitio } = await clienteConBorrador();
      const { persona, perfilId } = await personaConPermisos(clienta, ["sitio.ver"]);
      const token = firmarPara(persona, sitio);
      expect((await pedirConToken(clienta.slug, token)).status).toBe(200);

      await payload.update({ collection: "perfiles", id: perfilId, data: { permisos: ["fotos.ver"] }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      await esperarRechazo(await pedirConToken(clienta.slug, token));
    });

    it("el token de una persona que ya no es de ese cliente se rechaza", async () => {
      const { clienta, sitio } = await clienteConBorrador();
      const otraClienta = await crearClienta();
      const persona = await crearDuena(clienta);
      const token = firmarPara(persona, sitio);
      expect((await pedirConToken(clienta.slug, token)).status).toBe(200);

      await payload.update({ collection: "usuarios", id: persona.id, data: { clientas: [otraClienta.id] }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      await esperarRechazo(await pedirConToken(clienta.slug, token));
    });

    it("el token de una persona de otro cliente se rechaza", async () => {
      const { clienta, sitio } = await clienteConBorrador();
      const deOtro = await crearDuena(await crearClienta());

      await esperarRechazo(await pedirConToken(clienta.slug, firmarPara(deOtro, sitio)));
    });

    it("un token alterado se rechaza", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const token = firmarPara(titular, sitio);
      const [datos, firma] = token.split(".") as [string, string];
      const otrosDatos = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(datos, "base64url").toString("utf8")), persona: titular.id + 1 })).toString("base64url");

      await esperarRechazo(await pedirConToken(clienta.slug, `${otrosDatos}.${firma}`));
      await esperarRechazo(await pedirConToken(clienta.slug, `${datos}.${firma.slice(0, -2)}AA`));
    });

    it("un token firmado con otro secreto se rechaza", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();

      await esperarRechazo(
        await pedirConToken(clienta.slug, firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, "otro-secreto", new Date())),
      );
    });

    it("el token de una persona a la que le restablecieron la contraseña se rechaza", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const token = firmarPara(titular, sitio);
      expect((await pedirConToken(clienta.slug, token)).status).toBe(200);

      await marcarParaCambiarLaClave(titular);

      await esperarRechazo(await pedirConToken(clienta.slug, token));
    });

    it("el token de una persona que no existe se rechaza", async () => {
      const { clienta, sitio } = await clienteConBorrador();

      await esperarRechazo(await pedirConToken(clienta.slug, firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: 99_999_999 }, payload.secret, new Date())));
    });

    it("el id del actor de sistema no vale como persona", async () => {
      const { clienta, sitio } = await clienteConBorrador();

      // El actor de sistema es una referencia, no una fila: un token con su id no encuentra a nadie.
      await esperarRechazo(await pedirConToken(clienta.slug, firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: ACTOR_DE_SISTEMA.id + 1 }, payload.secret, new Date())));
    });

    it("una cabecera vacía o con basura se rechaza, no devuelve lo publicado", async () => {
      const { clienta } = await clienteConBorrador();

      await esperarRechazo(await pedirConToken(clienta.slug, ""));
      await esperarRechazo(await pedirConToken(clienta.slug, "basura"));
    });

    it("un cliente que no existe responde lo mismo que un token malo, no un 404", async () => {
      const { sitio, titular } = await clienteConBorrador();

      await esperarRechazo(await pedirConToken("cliente-que-no-existe", firmarPara(titular, sitio)));
    });

    it("un token válido de un sitio que se borró se rechaza", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const token = firmarPara(titular, sitio);
      await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      await esperarRechazo(await pedirConToken(clienta.slug, token));
    });
  });

  describe("lo que muestra es lo que la persona puede leer", () => {
    it("una foto del borrador que la persona no puede leer sale como ausente, no se muestra con otro acceso", async () => {
      const { clienta, sitio } = await clienteConBorrador();
      const conFotos = await personaConPermisos(clienta, ["sitio.ver", "fotos.ver"]);
      const sinFotos = await personaConPermisos(clienta, ["sitio.ver"]);
      const urlDeLaPortada = async (persona: UsuarioDeTest) => {
        const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(persona, sitio))).json());
        const hero = cuerpo.secciones.find((seccion) => seccion.tipo === "sabrinaHero");
        return hero?.tipo === "sabrinaHero" ? hero.escenas[0]!.imagen.url : undefined;
      };

      expect(await urlDeLaPortada(conFotos.persona)).not.toBe("");
      expect(await urlDeLaPortada(sinFotos.persona)).toBe("");
    });

    it("un archivo que ya no es del cliente del sitio sale como ausente", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const portada = (await seccionesDe(sitio)).find((seccion) => seccion["blockType"] === "sabrinaHero")!;
      const idDeLaFoto = (portada["escenas"] as Array<{ imagen: number }>)[0]!.imagen;
      const otraClienta = await crearClienta();
      await payload.update({ collection: "medios", id: idDeLaFoto, data: { clienta: otraClienta.id }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());
      const hero = cuerpo.secciones.find((seccion) => seccion.tipo === "sabrinaHero");

      expect(hero?.tipo === "sabrinaHero" ? hero.escenas[0]!.imagen.url : "no hay portada").toBe("");
    });
  });

  describe("avisos", () => {
    it("la vista previa lista lo que impediría publicar", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const secciones: Seccion[] = await seccionesDe(sitio);
      secciones.push({
        blockType: "testimonios",
        variante: "destacadoYLista",
        visible: true,
        titulo: "Ellas",
        testimonios: [
          { cita: "Una", nombre: "Ana", rol: "Café", destacado: true },
          { cita: "Dos", nombre: "Eva", rol: "Hotel", destacado: true },
        ],
      });
      await guardarBorrador(sitio, { secciones });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      expect(cuerpo.avisos).toContain("Solo un testimonio puede ir destacado.");
      // Se muestra tal cual, aunque no se pueda publicar.
      expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toContain("testimonios");
    });

    it("un campo obligatorio vacío se avisa", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const secciones = await seccionesDe(sitio);
      (secciones.find((seccion) => seccion["blockType"] === "faq")!["items"] as Array<Record<string, unknown>>)[0]!["respuesta"] = "";
      await guardarBorrador(sitio, { secciones });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      expect(cuerpo.avisos).toContain("Falta completar «Respuesta» en «Preguntas frecuentes».");
    });

    it("una sección que no cumple su esquema queda afuera y se nombra", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const secciones = await seccionesDe(sitio);
      // Sin ícono: un borrador puede quedar así (todavía no se eligió), pero el contrato no la dibuja.
      secciones.find((seccion) => seccion["blockType"] === "proposito")!["icono"] = null;
      await guardarBorrador(sitio, { secciones });

      const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

      expect(respuesta.status).toBe(200);
      const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
      expect(cuerpo.secciones.map((seccion) => seccion.tipo)).toEqual(["sabrinaHero", "marcas", "faq"]);
      expect(cuerpo.avisos).toContain("«Propósito» está incompleta y no se muestra todavía.");
    });

    it("un sitio completo no trae avisos", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      expect(cuerpo.avisos ?? []).toEqual([]);
    });

    it("lo publicado sin token no lleva avisos", async () => {
      const { clienta } = await clienteConBorrador();

      expect(await (await pedirPublicado(clienta.slug)).json()).not.toHaveProperty("avisos");
    });
  });

  describe("promociones sin ninguna vigente", () => {
    const AVISO = "«Promociones» no muestra nada: ningún producto tiene una promoción vigente.";
    const VIGENTE = "2099-01-31T00:00:00.000Z";
    const VENCIDA = "2020-01-31T00:00:00.000Z";

    /** Un sitio de perfumes con la sección de promociones (visible o no) después de las del contenido mínimo. */
    async function sitioConPromociones(clienta: Clienta, visible = true): Promise<Sitio> {
      const base = await contenidoMinimoDeMarcaPersonal(clienta);
      const [portada, proposito, , faq] = base["secciones"] as Seccion[];
      const promociones = {
        blockType: "promociones",
        variante: "precios",
        visible,
        titulo: "En promoción",
        accion: { tipo: "whatsapp", mensaje: null },
        mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
        textos: { consultar: "Consultar" },
      };
      return crearSitio(clienta, {
        datos: {
          ...base,
          molde: "perfumes",
          paleta: "azahar",
          textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
          secciones: [portada, proposito, faq, promociones],
        },
      });
    }

    /** Un producto con una presentación en promoción hasta ese día. */
    function conPromocion(promocionHasta: string): Partial<Producto> {
      return { presentaciones: [{ etiqueta: "100 ml", precio: { monto: 89900, desde: false, promocional: 76400, promocionHasta } }] };
    }

    async function avisosDeLaVistaPrevia(clienta: Clienta, sitio: Sitio, titular: UsuarioDeTest) {
      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());
      return { cuerpo, avisos: cuerpo.avisos ?? [] };
    }

    it("la vista previa avisa que promociones no muestra nada", async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const sitio = await sitioConPromociones(clienta);

      const { cuerpo, avisos } = await avisosDeLaVistaPrevia(clienta, sitio, titular);

      expect(avisos).toContain(AVISO);
      // La sección llega vacía y no impide nada: el aviso es lo único que la nombra.
      expect(cuerpo.secciones.find((seccion) => seccion.tipo === "promociones")).toMatchObject({ productos: [] });
    });

    it("una promoción vencida tampoco cuenta como vigente", async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta, { nombre: "Vencida", ...conPromocion(VENCIDA) });
      const sitio = await sitioConPromociones(clienta);

      expect((await avisosDeLaVistaPrevia(clienta, sitio, titular)).avisos).toContain(AVISO);
    });

    it("con un producto en promoción vigente no avisa nada", async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta, { nombre: "Vigente", ...conPromocion(VIGENTE) });
      const sitio = await sitioConPromociones(clienta);

      const { cuerpo, avisos } = await avisosDeLaVistaPrevia(clienta, sitio, titular);

      expect(avisos).not.toContain(AVISO);
      expect(cuerpo.secciones.find((seccion) => seccion.tipo === "promociones")).toMatchObject({ productos: [expect.objectContaining({ nombre: "Vigente" })] });
    });

    it("una sección de promociones oculta no avisa: no se muestra", async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const sitio = await sitioConPromociones(clienta, false);

      expect((await avisosDeLaVistaPrevia(clienta, sitio, titular)).avisos).not.toContain(AVISO);
    });

    it("la vista al costado del editor avisa lo mismo, y deja de avisar al mostrarla con un producto en promoción", async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const sitio = await sitioConPromociones(clienta);
      const enVivo = async () =>
        ContenidoDeSitioSchema.parse(
          await (
            await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, {
              cabeceras: { [CABECERA_DE_VISTA_PREVIA]: firmarPara(titular, sitio) },
              json: { datos: { secciones: await seccionesDe(sitio) } },
            })
          ).json(),
        );

      expect((await enVivo()).avisos).toContain(AVISO);

      await crearProducto(clienta, { nombre: "Vigente", ...conPromocion(VIGENTE) });
      expect((await enVivo()).avisos ?? []).not.toContain(AVISO);
    });

    it("lo publicado no lleva el aviso: es de la vista previa", async () => {
      const clienta = await crearClienta();
      await sitioConPromociones(clienta);

      const publicado = await (await pedirPublicado(clienta.slug)).json();

      expect(publicado).not.toHaveProperty("avisos");
    });
  });

  describe("un borrador con ajustes que el contrato no admite", () => {
    it("se muestra igual: los ajustes que no sirven salen con valores de reemplazo y los avisos lo dicen", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      // Una acción de la cabecera que todavía no se eligió: un borrador puede quedar así, pero el contrato no admite ese botón.
      await guardarBorrador(sitio, { cabecera: { boton: { texto: "Escribime", accion: { tipo: null } } } });

      const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

      expect(respuesta.status).toBe(200);
      const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
      // Lo que sí se podía mostrar del borrador se muestra; lo que no, con una acción de reemplazo.
      expect(cuerpo.ajustes.nombre).toBe("Nombre del borrador");
      expect(cuerpo.ajustes.cabecera.boton).toEqual({ texto: "Escribime", accion: { tipo: "whatsapp", mensaje: null } });
      expect(cuerpo.secciones.length).toBeGreaterThan(0);
      expect(cuerpo.avisos).toEqual(
        expect.arrayContaining(["Falta completar «Qué hace» en «Cabecera».", "Hay algo sin completar en «Cabecera»: se muestra con valores de reemplazo."]),
      );
    });

    it("cada grupo de ajustes se juzga aparte: uno malo no cambia a los demás", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      await guardarBorrador(sitio, {
        cabecera: { boton: { texto: "Escribime", accion: { tipo: null } } },
        seo: { titulo: "Título del borrador", descripcion: "Descripción del borrador" },
      });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      expect(cuerpo.ajustes.seo.titulo).toBe("Título del borrador");
      expect(cuerpo.avisos?.filter((aviso) => aviso.startsWith("Hay algo sin completar en"))).toEqual([
        "Hay algo sin completar en «Cabecera»: se muestra con valores de reemplazo.",
      ]);
    });
  });

  describe("los ajustes del molde de marca personal", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("la vista previa de un sobre mí sin foto trae null", async () => {
      // Antes la foto ausente salía con la dirección vacía; desde DP11 la vista previa la arma nula, para dibujar la silueta.
      const { clienta, sitio, titular } = await clienteConBorrador();
      const secciones = await seccionesDe(sitio);
      secciones.push({
        blockType: "sobreMi",
        variante: "fotoAlCostado",
        visible: true,
        copete: "Sobre mí",
        titulo: "Hola, soy Ana",
        parrafos: [{ texto: "Cuento lo que pasa en Formosa." }],
      });
      await guardarBorrador(sitio, { secciones });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      const sobreMi = cuerpo.secciones.find((seccion) => seccion.tipo === "sobreMi");
      expect(sobreMi).toBeDefined();
      expect(sobreMi?.tipo === "sobreMi" ? sobreMi.imagen : "no hay sobre mí").toBeNull();
      expect(cuerpo.avisos ?? []).not.toContain("«Presentación» está incompleta y no se muestra todavía.");
    });

    it("un borrador con la cabecera a medias sigue dando el molde del sitio, el logo nulo y los textos de precios que tiene guardados", async () => {
      const clienta = await crearClienta();
      const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
      const titular = await crearDuena(clienta);
      await guardarBorrador(sitio, { cabecera: { boton: { texto: "Escribime", accion: { tipo: null } } } });

      const cuerpo = ContenidoDeSitioSchema.parse(await (await pedirConToken(clienta.slug, firmarPara(titular, sitio))).json());

      expect(cuerpo.ajustes.molde).toBe("marcaPersonal");
      expect(cuerpo.ajustes.cabecera).toEqual({ boton: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: null } }, logo: null });
      // Los de la fábrica: el molde ofrece las propuestas y los pide (en el de Sabrina el contrato los trae vacíos).
      expect(cuerpo.ajustes.textosDePrecios).toEqual({ desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" });
      expect(cuerpo.avisos).toContain("Hay algo sin completar en «Cabecera»: se muestra con valores de reemplazo.");
    });

    it("si el armado de los ajustes falla entero, el molde de reemplazo es el del sitio, no uno inventado", async () => {
      const clienta = await crearClienta();
      const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
      const titular = await crearDuena(clienta);
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      armado.falla = true;

      const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

      expect(respuesta.status).toBe(200);
      const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
      expect(cuerpo.ajustes.molde).toBe("marcaPersonal");
      expect(cuerpo.ajustes.cabecera.logo).toBeNull();
      expect(cuerpo.ajustes.textosDePrecios).toEqual({ desde: "", aConsultar: "", promocionHasta: "" });
      // La paleta y el estilo de reemplazo son los del molde del sitio, no la Rosa de Sabrina.
      expect(cuerpo.ajustes.paleta).toBe("lapacho");
      expect(cuerpo.ajustes.estiloDeAnimacion).toBe("suave");
    });
  });

  describe("lo que no se puede armar no se traga en silencio", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("una sección cuyo armado falla queda afuera y el error se registra, sin contenido", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      // Un defecto del armado de la portada (no un dato que el contrato rechace): el mapeador lanza.
      vi.spyOn(MAPEADORES, "sabrinaHero").mockImplementation(() => {
        throw new TypeError("Nombre del borrador");
      });
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);

      const respuesta = await pedirConToken(clienta.slug, firmarPara(titular, sitio));

      expect(respuesta.status).toBe(200);
      const cuerpo = ContenidoDeSitioSchema.parse(await respuesta.json());
      expect(cuerpo.secciones.map((seccion) => seccion.tipo)).not.toContain("sabrinaHero");
      expect(cuerpo.avisos).toContain("«Portada» está incompleta y no se muestra todavía.");
      const dicho = registro.mock.calls.flat().map(String).join("\n");
      expect(dicho).toContain("sabrinaHero");
      expect(dicho).toContain("TypeError");
      // Lo que dijo el error (que podría traer lo que escribió la persona) no se registra: solo su tipo.
      expect(dicho).not.toContain("Nombre del borrador");
    });

    it("un error que no es de acceso llega al 500 genérico, no a un 401", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();
      const token = firmarPara(titular, sitio);
      const original = payload.find.bind(payload);
      vi.spyOn(payload, "find").mockImplementation(((argumentos: { collection: string }) => {
        if (argumentos.collection === "sitios") throw new Error("la base no responde");
        return original(argumentos as never);
      }) as never);
      vi.spyOn(console, "error").mockImplementation(() => undefined);

      const respuesta = await pedirConToken(clienta.slug, token);

      expect(respuesta.status).toBe(500);
      expect(await respuesta.json()).toEqual({ error: "No se pudo obtener el sitio" });
    });
  });

  describe("el contenido depende de la cabecera de vista previa", () => {
    it("toda respuesta de la ruta declara Vary: X-Vista-Previa, con y sin token y también al rechazar", async () => {
      const { clienta, sitio, titular } = await clienteConBorrador();

      const publicada = await pedirPublicado(clienta.slug);
      const borrador = await pedirConToken(clienta.slug, firmarPara(titular, sitio));
      const rechazada = await pedirConToken(clienta.slug, "basura");
      const sinSitio = await pedirPublicado("cliente-que-no-existe");

      for (const respuesta of [publicada, borrador, rechazada, sinSitio]) {
        expect(respuesta.headers.get("Vary"), String(respuesta.status)).toMatch(/X-Vista-Previa/i);
      }
    });
  });
});

describe("admin.preview de sitios", () => {
  type Preview = NonNullable<NonNullable<typeof Sitios.admin>["preview"]>;
  const preview = (): Preview => {
    const funcion = Sitios.admin?.preview;
    if (!funcion) throw new Error("Sitios no declara admin.preview");
    return funcion;
  };

  async function direccionPara(persona: UsuarioDeTest, sitio: Sitio, tokenDeSesion = "token-de-la-sesion-que-no-tiene-que-salir") {
    const req = await peticionDe(persona);
    return preview()(sitio as unknown as Record<string, unknown>, { locale: "es", req, token: tokenDeSesion });
  }

  /** La dirección del CMS que abre la vista previa y firma el token al hacer clic (`vista-previa-abrir.test.ts`). */
  const abrirDe = (clienta: Clienta) => `/api/sitios/${clienta.slug}/abrir-vista-previa`;

  it("da la dirección del CMS que abre la vista previa a quien puede ver el sitio, sin token", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { clienta, sitio, titular } = await clienteConBorrador();

    expect(await direccionPara(titular, sitio)).toBe(abrirDe(clienta));
  });

  it("nunca lleva el token de sesión que Payload le pasa", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { sitio, titular } = await clienteConBorrador();

    expect(await direccionPara(titular, sitio, "SESION-SECRETA")).not.toContain("SESION-SECRETA");
  });

  it("no da dirección a quien no puede ver el sitio", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { clienta, sitio } = await clienteConBorrador();
    const { persona: sinPermiso } = await personaConPermisos(clienta, ["fotos.ver"]);

    expect(await direccionPara(sinPermiso, sitio)).toBeNull();
  });

  it("no da dirección a una persona de otro cliente", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { sitio } = await clienteConBorrador();
    const deOtro = await crearDuena(await crearClienta());

    expect(await direccionPara(deOtro, sitio)).toBeNull();
  });

  it("no da dirección a quien tiene la marca de la contraseña provisoria", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { sitio, titular } = await clienteConBorrador();
    await marcarParaCambiarLaClave(titular);

    expect(await direccionPara(titular, sitio)).toBeNull();
  });

  it("sin sesión no da dirección", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { sitio } = await clienteConBorrador();

    const direccion = await preview()(sitio as unknown as Record<string, unknown>, {
      locale: "es",
      req: await createLocalReq({}, payload),
      token: null,
    });

    expect(direccion).toBeNull();
  });

  it("sin adónde mandarla no hay botón: ni variable ni dominio https", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
    const conDominio = await clienteConBorrador("marca-de-prueba.com.ar");
    const sinDominio = await clienteConBorrador();
    const conHttp = await clienteConBorrador("http://inseguro.test");

    expect(await direccionPara(conDominio.titular, conDominio.sitio)).toBe(abrirDe(conDominio.clienta));
    expect(await direccionPara(sinDominio.titular, sinDominio.sitio)).toBeNull();
    expect(await direccionPara(conHttp.titular, conHttp.sitio)).toBeNull();
  });

  it("una variable con http:// que no es de localhost no cuenta: sin dominio https no hay botón", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "http://vista.prueba.test");
    const sinDominio = await clienteConBorrador();
    const conDominio = await clienteConBorrador("marca-de-prueba.com.ar");

    expect(await direccionPara(sinDominio.titular, sinDominio.sitio)).toBeNull();
    expect(await direccionPara(conDominio.titular, conDominio.sitio)).toBe(abrirDe(conDominio.clienta));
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

    async function genericoConBorrador(dominio?: string): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
      n += 1;
      const clienta = await crearClienta({ slug: `ana-gauna-${n}`, ...(dominio === undefined ? {} : { dominio }) });
      const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
      return { clienta, sitio, titular: await crearDuena(clienta) };
    }

    it("tiene botón con la base de los genéricos, sin dominio propio", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      const { clienta, sitio, titular } = await genericoConBorrador();

      expect(await direccionPara(titular, sitio)).toBe(abrirDe(clienta));
    });

    it("tiene botón con DOMINIO_DE_SITIOS, sin dominio propio", async () => {
      sinVariables();
      vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
      const { clienta, sitio, titular } = await genericoConBorrador();

      expect(await direccionPara(titular, sitio)).toBe(abrirDe(clienta));
    });

    it("sin las variables de entorno ni dominio no hay botón, y la de los sitios a medida no cuenta", async () => {
      sinVariables();
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
      const { sitio, titular } = await genericoConBorrador();

      expect(await direccionPara(titular, sitio)).toBeNull();
    });

    it("el id de un sitio de otro cliente dentro de un documento del cliente propio no da botón", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      const propio = await genericoConBorrador();
      const ajeno = await genericoConBorrador();

      // El documento dice ser del cliente propio, pero su `id` es el del sitio de otro: el sitio guardado manda.
      expect(await direccionPara(propio.titular, { ...propio.sitio, id: ajeno.sitio.id })).toBeNull();
      // Control: con su propio id sí hay botón.
      expect(await direccionPara(propio.titular, propio.sitio)).toBe(abrirDe(propio.clienta));
    });

    it("el molde sale del sitio guardado: un documento que dice otro no cambia lo que se decide", async () => {
      sinVariables();
      vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
      const generico = await genericoConBorrador();
      const aMedida = await clienteConBorrador();

      // El genérico que se hace pasar por Sabrina: sigue teniendo botón (la variable de los genéricos vale).
      expect(await direccionPara(generico.titular, { ...generico.sitio, molde: "sabrina" })).toBe(abrirDe(generico.clienta));
      // Sabrina que se hace pasar por genérico: no se le abre un subdominio que no tiene.
      expect(await direccionPara(aMedida.titular, { ...aMedida.sitio, molde: "marcaPersonal" })).toBeNull();
    });
  });

  it("un sitio que todavía no se guardó no tiene vista previa", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { titular } = await clienteConBorrador();

    const direccion = await preview()({ nombre: "Nuevo" }, { locale: "es", req: await peticionDe(titular), token: null });

    expect(direccion).toBeNull();
  });
});
