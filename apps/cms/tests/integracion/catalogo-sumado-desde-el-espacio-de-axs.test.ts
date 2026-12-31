import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, TEXTOS_DE_DATOS_DE_PERFUME, vocabularioDeProducto, type ContenidoDeSitio } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { crearAdministradorAxs, crearClienta, crearDuena, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe } from "../soporte/guardadoDeSitios";
import { elegirEspacioDe, pedir } from "../soporte/http";
import { PALABRAS_DE_PERFUME } from "../soporte/palabrasDePerfume";

/**
 * Un catálogo que Axs suma desde su propio espacio al sitio de una clienta (revisión final del molde de comercios, Important 1; D25). En
 * el espacio de Axs no hay molde, así que el bloque nuevo nace con lo de partida de siempre: los filtros de género y familia y el contador
 * «Se ven {n} perfumes». Al guardarlo en un sitio de comercios, el servidor le pone lo de partida de su molde, con el molde del documento:
 * solo a lo que sigue igual a la partida de perfumes, y nunca en un sitio de perfumes o de decants. Los textos que solo usan datos de
 * perfume no se tocan: el contrato los manda vacíos.
 */

let payload: Payload;
let axs: UsuarioDeTest;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
  // Axs trabaja desde su espacio: el bloque nuevo toma de ahí sus valores de partida.
  await elegirEspacioDe(axs, { tipo: "axs" });
});

type Registro = Record<string, unknown>;
type Molde = "comercios" | "perfumes";

/** Un cliente y su sitio de ese molde recién creado por Axs con la plantilla, en borrador. */
async function sitioRecienCreado(molde: Molde): Promise<{ clienta: Clienta; sitio: Sitio }> {
  const clienta = await crearClienta();
  const respuesta = await pedir("POST", "/api/sitios?draft=true", { como: axs, json: { clienta: clienta.id, molde, nombre: "Tienda Gómez" } });
  expect(await erroresDe(respuesta.clone())).toEqual([]);
  const { doc } = (await respuesta.json()) as { doc: Sitio };
  return { clienta, sitio: doc };
}

async function leido(sitio: Pick<Sitio, "id">): Promise<Sitio> {
  return payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
}

function indiceDelCatalogo(secciones: readonly Registro[]): number {
  const indice = secciones.findIndex((seccion) => seccion["blockType"] === "catalogo");
  if (indice < 0) throw new Error("El sitio no tiene catálogo");
  return indice;
}

/**
 * Cambia el catálogo de la plantilla por uno nuevo, como lo suma Axs desde el panel: sin id, y sin los filtros ni los textos que tienen
 * valor de partida (los pone Payload, con el espacio de quien guarda). `textos` y `grupos` son lo que la persona escribió o eligió.
 */
async function sumarUnCatalogo(sitio: Sitio, cambios: { textos?: Registro; grupos?: string[] } = {}): Promise<Response> {
  const secciones = structuredClone((await leido(sitio)).secciones ?? []) as unknown as Registro[];
  const indice = indiceDelCatalogo(secciones);
  const { id: _id, gruposDeFiltros: _grupos, textos, ...resto } = secciones[indice]!;
  const guardados = textos as Registro;
  const sinPartida = Object.fromEntries(["todos", "verMas", "sinResultados", "consultar", "salida", "corazon", "fondo", "cerrar"].filter((nombre) => typeof guardados[nombre] === "string").map((nombre) => [nombre, guardados[nombre]]));
  secciones[indice] = {
    ...resto,
    textos: { ...sinPartida, ...cambios.textos },
    ...(cambios.grupos ? { gruposDeFiltros: cambios.grupos } : {}),
  };
  return pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: axs, json: { secciones } });
}

async function catalogoGuardado(sitio: Sitio): Promise<Registro> {
  const secciones = ((await leido(sitio)).secciones ?? []) as unknown as Registro[];
  return secciones[indiceDelCatalogo(secciones)]!;
}

/** Una IP de documentación (RFC 2544) distinta en cada llamada: cada pedido tiene su propio contador del límite. */
function ipNueva(): string {
  contador += 1;
  return `198.18.3.${contador % 250}`;
}

/** El contenido del borrador del sitio, como lo lee su vista previa. */
async function vistaPreviaDe(clienta: Clienta, sitio: Sitio): Promise<ContenidoDeSitio> {
  const titular = await crearDuena(clienta);
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Cada texto de un valor, sin las claves. */
function textosDe(valor: unknown, salida: string[] = []): string[] {
  if (typeof valor === "string") salida.push(valor);
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, salida));
  else if (typeof valor === "object" && valor !== null) Object.values(valor).forEach((hijo) => textosDe(hijo, salida));
  return salida;
}

const DE_PERFUMES = vocabularioDeProducto("perfumes");
const DE_COMERCIOS = vocabularioDeProducto("comercios");

describe("un catálogo que Axs suma desde su espacio", () => {
  it("en un comercio queda con los filtros y los textos de partida de comercios, y el sitio no dice ninguna palabra de perfume", async () => {
    const { clienta, sitio } = await sitioRecienCreado("comercios");

    const respuesta = await sumarUnCatalogo(sitio);
    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);

    const catalogo = await catalogoGuardado(sitio);
    expect(catalogo["gruposDeFiltros"]).toEqual([...DE_COMERCIOS.gruposDeFiltrosDePartida]);
    // Los que cambian con el molde, con el de comercios; los que solo usan datos de perfume quedan, ocultos, y el contrato los manda vacíos.
    expect(catalogo["textos"]).toMatchObject({ presentacion: "Opción", contador: "Se ven {n} productos", contadorDeUno: "Se ve 1 producto" });
    expect(catalogo["textos"]).toMatchObject(Object.fromEntries(TEXTOS_DE_DATOS_DE_PERFUME.filter((nombre) => Object.hasOwn(DE_PERFUMES.textosDePartidaDelCatalogo, nombre)).map((nombre) => [nombre, DE_PERFUMES.textosDePartidaDelCatalogo[nombre as keyof typeof DE_PERFUMES.textosDePartidaDelCatalogo]])));

    const contenido = await vistaPreviaDe(clienta, sitio);
    const delCatalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    if (delCatalogo?.tipo !== "catalogo") throw new Error("sin catálogo");
    expect(delCatalogo.textos.contador).toBe("Se ven {n} productos");
    expect(delCatalogo.textos.contadorDeUno).toBe("Se ve 1 producto");
    for (const texto of textosDe(contenido)) expect(texto, texto).not.toMatch(PALABRAS_DE_PERFUME);
  });

  it("en un comercio, un texto o unos filtros que alguien cambió se guardan como llegaron", async () => {
    const { sitio } = await sitioRecienCreado("comercios");

    const respuesta = await sumarUnCatalogo(sitio, { textos: { contador: "Hay {n} a la vista", presentacion: "Talle" }, grupos: ["casa", "categoria"] });
    expect(await erroresDe(respuesta.clone())).toEqual([]);

    const catalogo = await catalogoGuardado(sitio);
    expect(catalogo["gruposDeFiltros"]).toEqual(["casa", "categoria"]);
    expect(catalogo["textos"]).toMatchObject({ contador: "Hay {n} a la vista", presentacion: "Talle", contadorDeUno: "Se ve 1 producto" });
  });

  it("en una perfumería el mismo catálogo queda como hoy, con lo de partida de perfumes", async () => {
    const { sitio } = await sitioRecienCreado("perfumes");

    const respuesta = await sumarUnCatalogo(sitio);
    expect(await erroresDe(respuesta.clone())).toEqual([]);

    const catalogo = await catalogoGuardado(sitio);
    expect(catalogo["gruposDeFiltros"]).toEqual([...DE_PERFUMES.gruposDeFiltrosDePartida]);
    expect(catalogo["textos"]).toMatchObject(DE_PERFUMES.textosDePartidaDelCatalogo);
  });
});
