import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import { AdvertenciasDelSitio, ArribaDeLasPestanas, advertenciasDelSitioAbierto } from "@/panel/campos/AvisoDelEspacioDelSitio";
import { armarContextoDePublicacion } from "@/secciones/reglas/contexto";
import { ADVERTENCIA_SIN_SUSCRIPCION, advertenciasDePublicacion, incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import { MOLDES } from "@axs/cms-client";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  publicadoDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * D57 y M7 del preflight: publicar el sitio de un cliente sin suscripción lo publica (no lo impide) y avisa con su mensaje. El aviso es
 * una advertencia, no un incumplimiento: sale de `advertenciasDePublicacion`, la vista al costado y la vista previa la muestran aparte de
 * lo que impediría publicar (`advertencias` junto a `avisos`) y el editor del sitio la muestra en un aviso arriba de las pestañas.
 */

// El campo de arriba de las pestañas importa componentes de cliente que cargan hojas de estilo de node_modules, que Node no sabe leer:
// se reemplazan por componentes vacíos, que acá no se dibujan.
vi.mock("@/panel/campos/AbrirLaParte", () => ({ AbrirLaParte: () => null }));
vi.mock("@/panel/campos/PasarAlEspacio", () => ({ PasarAlEspacio: () => null }));

const MENSAJE = "Este cliente no tiene suscripción: el sitio queda guardado pero no sale al público hasta que tenga una.";

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function vistaPreviaDe(clienta: Awaited<ReturnType<typeof crearClienta>>, quien?: (sitioId: number) => Promise<UsuarioDeTest>) {
  const sitio = await crearSitio(clienta, { publicado: false });
  const persona = quien ? await quien(sitio.id) : await crearAdministradorAxs();
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  contador += 1;
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
    cabeceras: { "x-forwarded-for": `203.0.113.${(contador % 200) + 20}`, [CABECERA_DE_VISTA_PREVIA]: token },
  });
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Los elementos de un árbol de React, sin dibujarlo (los hijos de los componentes de cliente no se ejecutan). */
function elementosDe(nodo: unknown): React.ReactElement[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementosDe);
  if (!React.isValidElement(nodo)) return [];
  return [nodo, ...elementosDe((nodo.props as { children?: unknown }).children)];
}

describe("publicar el sitio de un cliente sin suscripción (D57)", () => {
  it("publicar el sitio de un cliente sin suscripción lo publica y avisa con su mensaje", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const sitio = await crearSitio(clienta);

    expect(await publicadoDe(sitio)).not.toBeNull();
    const contexto = await armarContextoDePublicacion(payload, sitio as unknown as Record<string, unknown>, await peticionDeSistema());
    expect(contexto.sinSuscripcion).toBe(true);
    expect(advertenciasDePublicacion(contexto)).toEqual([MENSAJE]);
    expect(ADVERTENCIA_SIN_SUSCRIPCION).toBe(MENSAJE);
  });

  it("con suscripción, no avisa: con una cortesía, con una de pago y también si es de pago y está en gracia", async () => {
    const conCortesia = await crearClienta();
    const dePago = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(dePago);

    for (const clienta of [conCortesia, dePago]) {
      const sitio = await crearSitio(clienta);
      const contexto = await armarContextoDePublicacion(payload, sitio as unknown as Record<string, unknown>, await peticionDeSistema());
      expect(contexto.sinSuscripcion, clienta.slug).toBe(false);
      expect(advertenciasDePublicacion(contexto), clienta.slug).toEqual([]);
    }
  });

  it("una suscripción terminada no cuenta como suscripción: avisa", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, { estado: "dadaDeBaja", terminadaEn: new Date(Date.now() - 86_400_000).toISOString() });
    const sitio = await crearSitio(clienta);

    const contexto = await armarContextoDePublicacion(payload, sitio as unknown as Record<string, unknown>, await peticionDeSistema());

    expect(advertenciasDePublicacion(contexto)).toEqual([MENSAJE]);
  });

  it("no es un incumplimiento: ninguna regla de publicación la devuelve, ni impide el guardado", () => {
    const contexto = { lugares: null, plantilla: null, generacion: null, sinSuscripcion: true };

    expect(incumplimientosDePublicacion({ molde: "sabrina", secciones: [] }, MOLDES.sabrina, contexto).map(({ mensaje }) => mensaje)).not.toContain(MENSAJE);
    expect(advertenciasDePublicacion(contexto)).toEqual([MENSAJE]);
  });

  it("sin el dato, no hay advertencia: un contexto armado a mano no avisa de lo que no sabe", () => {
    expect(advertenciasDePublicacion({})).toEqual([]);
    expect(advertenciasDePublicacion({ sinSuscripcion: false })).toEqual([]);
  });
});

describe("la vista al costado y la vista previa lo muestran aparte", () => {
  it("un cliente sin suscripción: la vista previa trae la advertencia en `advertencias` y no en `avisos`", async () => {
    const contenido = await vistaPreviaDe(await crearClienta({ sinSuscripcion: true }));

    expect(contenido.advertencias).toEqual([MENSAJE]);
    expect(contenido.avisos ?? []).not.toContain(MENSAJE);
  });

  it("con suscripción, la vista previa no trae advertencias", async () => {
    const contenido = await vistaPreviaDe(await crearClienta());

    expect(contenido.advertencias).toBeUndefined();
  });
});

describe("solo lo ve quien tiene cobros.ver (sección 11 del diseño: la Editora no ve nada de cobros)", () => {
  async function personaDeAxs(permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
    const perfil = await crearPerfil({ tipo: "axs", permisos });
    return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
  }

  it("en el editor: una persona de Axs con cobros.ver la ve y la Editora del cliente no", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const conCobros = await personaDeAxs(["clientas.ver", "sitio.ver", "cobros.ver"]);
    const sinCobros = await personaDeAxs(["clientas.ver", "sitio.ver"]);
    const editora = await crearEditora(clienta);

    expect(await advertenciasDelSitioAbierto(await peticionDe(conCobros), clienta.id)).toEqual([MENSAJE]);
    expect(await advertenciasDelSitioAbierto(await peticionDe(sinCobros), clienta.id)).toEqual([]);
    expect(await advertenciasDelSitioAbierto(await peticionDe(editora), clienta.id)).toEqual([]);
  });

  it("en el campo de arriba de las pestañas: la Editora no ve el aviso", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const editora = await crearEditora(clienta);

    const elementos = elementosDe(
      await ArribaDeLasPestanas({ data: { clienta: clienta.id }, preferences: undefined, req: await peticionDe(editora), rutaDeLasPestanas: "_index-1" } as unknown as Parameters<typeof ArribaDeLasPestanas>[0]),
    );

    expect(elementos.filter((elemento) => elemento.type === AdvertenciasDelSitio)).toHaveLength(0);
  });

  it("en la vista previa: con cobros.ver trae la advertencia; la Editora no la trae, ni vacía", async () => {
    const clientaDeAxs = await crearClienta({ sinSuscripcion: true });
    const conCobros = await vistaPreviaDe(clientaDeAxs, async () => personaDeAxs(["clientas.ver", "sitio.ver", "cobros.ver"]));
    const clientaDeLaEditora = await crearClienta({ sinSuscripcion: true });
    const deLaEditora = await vistaPreviaDe(clientaDeLaEditora, async () => crearEditora(clientaDeLaEditora));

    expect(conCobros.advertencias).toEqual([MENSAJE]);
    expect(deLaEditora.advertencias).toBeUndefined();
    expect(JSON.stringify(deLaEditora)).not.toContain("suscripción");
  });
});

describe("el editor del sitio lo muestra en un aviso arriba de las pestañas", () => {
  it("las advertencias del sitio abierto salen de la misma función", async () => {
    const sinSuscripcion = await crearClienta({ sinSuscripcion: true });
    const conCortesia = await crearClienta();
    const req = await peticionDeSistema();

    expect(await advertenciasDelSitioAbierto(req, sinSuscripcion.id)).toEqual([MENSAJE]);
    expect(await advertenciasDelSitioAbierto(req, conCortesia.id)).toEqual([]);
    expect(await advertenciasDelSitioAbierto(req, undefined)).toEqual([]);
  });

  it("el campo de arriba de las pestañas lleva el aviso si el cliente no tiene suscripción y no lo lleva si la tiene", async () => {
    const req = await peticionDeSistema();
    const armar = async (clienta: number) =>
      elementosDe(
        await ArribaDeLasPestanas({ data: { clienta }, preferences: undefined, req, rutaDeLasPestanas: "_index-1" } as unknown as Parameters<typeof ArribaDeLasPestanas>[0]),
      ).filter((elemento) => elemento.type === AdvertenciasDelSitio);

    const sin = await armar((await crearClienta({ sinSuscripcion: true })).id);
    const con = await armar((await crearClienta()).id);

    expect(sin).toHaveLength(1);
    expect(renderToStaticMarkup(sin[0]!)).toContain(MENSAJE);
    expect(con).toHaveLength(0);
  });
});
