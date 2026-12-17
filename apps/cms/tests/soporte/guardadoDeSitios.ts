import { expect } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { efectoDeLaOperacion, type EfectoSobreLoPublicado } from "@/secciones/publicacion";
import { crearClienta, crearDuena, crearSitio, obtenerPayloadDeTest, publicadoDe, ultimaVersionDe } from "./fabricas";
import type { UsuarioDeTest } from "./fabricas";
import { pedir } from "./http";

/**
 * Lo que comparten los tests de guardado y publicación de `sitios`: un cliente con su sitio publicado, leer lo
 * guardado, guardar un borrador o publicar por REST y comprobar un rechazo. El sitio de prueba tiene, en orden,
 * la portada (0), el propósito (1), las marcas (2) y las preguntas (3).
 */

export type Seccion = Record<string, unknown>;
export type ErrorDeCampo = { message: string; path: string; label?: string };

/** Las versiones de un sitio, de la más vieja a la más nueva. */
export async function versionesDe(sitio: Pick<Sitio, "id">) {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.findVersions({
    collection: "sitios",
    where: { parent: { equals: sitio.id } },
    sort: "createdAt",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

/** Restaura una versión por REST, como esa persona, con o sin el modo borrador. */
export function restaurar(persona: UsuarioDeTest, version: { id: number | string }, comoBorrador = false) {
  return pedir("POST", `/api/sitios/versions/${version.id}${comoBorrador ? "?draft=true" : ""}`, { como: persona });
}

/** Un cliente con su sitio publicado y su Titular. */
export async function clienteConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await crearSitio(clienta), titular: await crearDuena(clienta) };
}

/** Las secciones del último borrador, para armar un cambio sobre ellas. */
export async function seccionesDe(sitio: Pick<Sitio, "id">): Promise<Seccion[]> {
  return structuredClone((await ultimaVersionDe(sitio)).secciones ?? []) as unknown as Seccion[];
}

/** Lo guardado de un sitio que cambiaría si alguien lo tocara: lo publicado, el último borrador y las versiones. */
export async function estadoDe(sitio: Pick<Sitio, "id">) {
  const payload = await obtenerPayloadDeTest();
  const ultima = await ultimaVersionDe(sitio);
  const { totalDocs } = await payload.countVersions({
    collection: "sitios",
    where: { parent: { equals: sitio.id } },
    overrideAccess: true,
  });
  return {
    actualizado: ultima.updatedAt,
    versiones: totalDocs,
    contenido: JSON.stringify(ultima),
    publicado: JSON.stringify(await publicadoDe(sitio)),
  };
}

/** Guarda un borrador por la API REST como esa persona. */
export function guardarBorrador(persona: UsuarioDeTest, sitio: Pick<Sitio, "id">, datos: Record<string, unknown>) {
  return pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: persona, json: datos });
}

/** Publica por la API REST como esa persona: guardar con `_status: "published"`, sin modo borrador. */
export function publicar(persona: UsuarioDeTest, sitio: Pick<Sitio, "id">, datos: Record<string, unknown> = {}) {
  return pedir("PATCH", `/api/sitios/${sitio.id}`, { como: persona, json: { ...datos, _status: "published" } });
}

/** Lo que dice Payload de cada campo inválido. */
export async function erroresDe(respuesta: Response): Promise<ErrorDeCampo[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: ErrorDeCampo[] } }> };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

/** Espera un 400 con exactamente esos errores y comprueba que el sitio quedó como estaba. */
export async function esperarRechazo(
  sitio: Pick<Sitio, "id">,
  pedido: () => Promise<Response>,
  esperados: ErrorDeCampo[],
): Promise<void> {
  const antes = await estadoDe(sitio);

  const respuesta = await pedido();

  expect(respuesta.status).toBe(400);
  expect(await erroresDe(respuesta)).toEqual(esperados);
  expect(await estadoDe(sitio)).toEqual(antes);
}

/** Lo que anotó `anotarEfecto` en una operación de `sitios`, con su nombre interno (`updateByID`, `restoreVersion`, `create`). */
export interface EfectoRegistrado {
  operacion: string;
  efecto: EfectoSobreLoPublicado | undefined;
}

/**
 * Corre `accion` y devuelve el efecto que cada operación de `sitios` tenía anotado cuando terminó (se lee
 * en un `afterOperation` de prueba, que se quita al terminar). Solo para tests, y de a uno por archivo: la
 * configuración es compartida.
 */
export async function conLosEfectosAnotados<T>(accion: () => Promise<T>): Promise<{ resultado: T; efectos: EfectoRegistrado[] }> {
  const payload = await obtenerPayloadDeTest();
  const hooks = payload.collections["sitios"].config.hooks;
  const efectos: EfectoRegistrado[] = [];
  const registrar: NonNullable<typeof hooks.afterOperation>[number] = ({ operation, req, result }) => {
    if (operation === "updateByID" || operation === "restoreVersion" || operation === "create" || operation === "update") {
      efectos.push({ operacion: operation, efecto: efectoDeLaOperacion(req) });
    }
    return result;
  };
  hooks.afterOperation = [...(hooks.afterOperation ?? []), registrar];
  try {
    const resultado = await accion();
    return { resultado, efectos };
  } finally {
    hooks.afterOperation = (hooks.afterOperation ?? []).filter((hook) => hook !== registrar);
  }
}
