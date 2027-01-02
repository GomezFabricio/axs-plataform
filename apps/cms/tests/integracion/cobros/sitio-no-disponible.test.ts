import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import { leerContenidoPublicado } from "@/secciones/contrato/contenidoPublicado";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { Clienta, Sitio, Suscripcion } from "@/payload-types";
import { crearClienta, crearDuena, crearSitio, crearSuscripcion, obtenerPayloadDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * El sitio no disponible (diseño de suscripciones y cobros, sección 18, D61; foco 6 del plan): `GET /api/sitios/<slug>/contenido` de un
 * cliente sin servicio disponible responde 200 con `{ estado: "noDisponible", mensaje }`, con la misma caché que lo publicado, y nunca un
 * campo del contenido. Con el token de vista previa sigue sirviendo el borrador: el cliente pausado ve su sitio en el panel (D11).
 *
 * El servicio se calcula con el reloj (`servicioDisponible`): los períodos de estos tests se cuentan desde ahora, con los siete días de
 * gracia y los sesenta de conservación iniciales.
 */

const DIA = 86_400_000;
const TEXTO_INICIAL = "Este sitio no está disponible por ahora.";

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Una IP de documentación (RFC 5737) distinta en cada llamada: cada pedido tiene su propio contador del límite. */
function ipNueva(): string {
  contador += 1;
  return `192.0.2.${contador % 250}`;
}

function pedirPublicado(slug: string): Promise<Response> {
  return pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
}

/** El instante `dias` días después de ahora (antes, si es negativo). */
function enDias(dias: number): string {
  return new Date(Date.now() + dias * DIA).toISOString();
}

/** Un cliente sin cortesía, con la suscripción de pago que diga el caso (o ninguna), y su sitio publicado. */
async function sitioPublicadoCon(suscripcion: Partial<Omit<Suscripcion, "clienta">> | null): Promise<{ clienta: Clienta; sitio: Sitio }> {
  const clienta = await crearClienta({ sinSuscripcion: true });
  if (suscripcion !== null) await crearSuscripcion(clienta, suscripcion);
  const sitio = await crearSitio(clienta, { datos: { nombre: "Nombre publicado" } });
  return { clienta, sitio };
}

/** Pagada hasta hace veinte días: pasó la gracia de siete y no llegó a los sesenta de conservación. */
const PAUSADA = { pagadoHasta: enDias(-20) } as const;

describe("el contenido de un sitio sin servicio", () => {
  it("un sitio pausado responde 200 con { estado: \"noDisponible\", mensaje } y ningún campo del contenido", async () => {
    const { clienta } = await sitioPublicadoCon(PAUSADA);

    const respuesta = await pedirPublicado(clienta.slug);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ estado: "noDisponible", mensaje: TEXTO_INICIAL });
  });

  it("un cliente sin ninguna suscripción tampoco sale al público", async () => {
    const { clienta } = await sitioPublicadoCon(null);

    expect(await (await pedirPublicado(clienta.slug)).json()).toEqual({ estado: "noDisponible", mensaje: TEXTO_INICIAL });
  });

  it("vencida o dada de baja, tampoco", async () => {
    const vencida = await sitioPublicadoCon({ pagadoHasta: enDias(-100) });
    const dadaDeBaja = await sitioPublicadoCon({ estado: "dadaDeBaja", pagadoHasta: enDias(10), terminadaEn: enDias(-1) });

    for (const { clienta } of [vencida, dadaDeBaja]) {
      expect(await (await pedirPublicado(clienta.slug)).json()).toEqual({ estado: "noDisponible", mensaje: TEXTO_INICIAL });
    }
  });

  it("lleva la misma caché que lo publicado: las mismas cabeceras de caché y el mismo Vary", async () => {
    const { clienta: pausada } = await sitioPublicadoCon(PAUSADA);
    const { clienta: pagada } = await sitioPublicadoCon({ pagadoHasta: enDias(10) });

    const noDisponible = await pedirPublicado(pausada.slug);
    const publicado = await pedirPublicado(pagada.slug);

    expect(publicado.status).toBe(200);
    expect(noDisponible.headers.get("Cache-Control")).toBe(publicado.headers.get("Cache-Control"));
    expect(noDisponible.headers.get("Vary")).toBe("X-Vista-Previa");
    expect(noDisponible.headers.get("Vary")).toBe(publicado.headers.get("Vary"));
  });

  it("un sitio pagado nunca responde noDisponible: activa y en gracia", async () => {
    const activa = await sitioPublicadoCon({ pagadoHasta: enDias(10) });
    const enGracia = await sitioPublicadoCon({ pagadoHasta: enDias(-3) });

    for (const { clienta } of [activa, enGracia]) {
      const respuesta = await pedirPublicado(clienta.slug);
      expect(respuesta.status).toBe(200);
      expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.nombre).toBe("Nombre publicado");
    }
  });

  it("uno de cortesía tampoco", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { datos: { nombre: "Nombre publicado" } });

    const respuesta = await pedirPublicado(clienta.slug);

    expect(respuesta.status).toBe(200);
    expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.nombre).toBe("Nombre publicado");
  });

  it("un cliente sin servicio y sin nada publicado sigue respondiendo 404: el estado no dice que el cliente existe", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSitio(clienta, { publicado: false });

    const respuesta = await pedirPublicado(clienta.slug);

    expect(respuesta.status).toBe(404);
    expect(await respuesta.json()).toEqual({ error: "Sitio no encontrado" });
  });

  it("la vista previa con token sirve el borrador de un sitio pausado", async () => {
    const { clienta, sitio } = await sitioPublicadoCon(PAUSADA);
    await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Nombre del borrador" } as never,
      draft: true,
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const titular = await crearDuena(clienta);
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
      cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token },
    });

    expect(respuesta.status).toBe(200);
    expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.nombre).toBe("Nombre del borrador");
  });

  it("cambiar el parámetro cambia el texto de la página neutra", async () => {
    const { clienta } = await sitioPublicadoCon(PAUSADA);
    const otroTexto = "Volvemos en unos días, gracias por la paciencia.";
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { textoDelSitioNoDisponible: otroTexto } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    try {
      expect(await (await pedirPublicado(clienta.slug)).json()).toEqual({ estado: "noDisponible", mensaje: otroTexto });
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { cobros: { textoDelSitioNoDisponible: TEXTO_INICIAL } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }
  });

  it("la lectura de lo publicado da el estado noDisponible con el mensaje, sin contenido", async () => {
    const { clienta } = await sitioPublicadoCon(PAUSADA);

    expect(await leerContenidoPublicado(payload, clienta.slug)).toEqual({ estado: "noDisponible", mensaje: TEXTO_INICIAL });
  });
});
