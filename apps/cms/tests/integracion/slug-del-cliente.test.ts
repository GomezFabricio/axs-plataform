import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { SLUGS_RESERVADOS } from "@axs/cms-client";
import { crearAdministradorAxs, crearClienta, obtenerPayloadDeTest } from "../soporte/fabricas";
import { erroresDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * El slug de un cliente es la dirección de su sitio (`<slug>.<dominio de sitios>`, DP17): una etiqueta de nombre de
 * dominio (minúsculas sin tildes, números y guion, de 1 a 63 caracteres, sin guion al principio ni al final). La forma
 * se juzga antes que los nombres reservados, así lo que parece reservado pero no es ASCII (una `а` cirílica, el ancho
 * completo, un espacio) no se cuela.
 */

const MENSAJE_DE_FORMA =
  "Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del sitio.";
const MENSAJE_DE_RESERVADO = "Ese nombre está reservado. Elegí otro.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function crearPorLaApi(slug: string): Promise<Response> {
  return pedir("POST", "/api/clientas", { como: await crearAdministradorAxs(), json: { nombre: `Cliente ${slug.length}`, slug, maximoDePersonas: 1 } });
}

async function existe(slug: string): Promise<boolean> {
  const { totalDocs } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
  return totalDocs > 0;
}

async function esperarQueNoSirva(slug: string, mensaje: string = MENSAJE_DE_FORMA): Promise<void> {
  const respuesta = await crearPorLaApi(slug);

  expect(respuesta.status, JSON.stringify(slug)).toBe(400);
  expect(await erroresDe(respuesta), JSON.stringify(slug)).toEqual([expect.objectContaining({ path: "slug", message: mensaje })]);
  expect(await existe(slug), JSON.stringify(slug)).toBe(false);
}

describe("el slug de un cliente es una etiqueta de nombre de dominio", () => {
  it("un slug con mayúsculas, tildes, espacios, guion bajo o punto no se guarda", async () => {
    for (const slug of ["Ana", "josé", "ana gauna", "ana_gauna", "ana.gauna"]) await esperarQueNoSirva(slug);
  });

  it("un guion al principio o al final tampoco", async () => {
    for (const slug of ["-ana", "ana-"]) await esperarQueNoSirva(slug);
  });

  it("uno de 64 caracteres tampoco, y uno de 63 sí", async () => {
    await esperarQueNoSirva("a".repeat(64));

    const respuesta = await crearPorLaApi("a".repeat(63));

    expect(respuesta.status).toBe(201);
    expect(await existe("a".repeat(63))).toBe(true);
  });

  it("ana-gauna y r2d2 sí", async () => {
    for (const slug of ["ana-gauna", "r2d2", "x", "7", "a-b-c"]) {
      const respuesta = await crearPorLaApi(slug);

      expect(respuesta.status, slug).toBe(201);
      expect(await existe(slug), slug).toBe(true);
    }
  });

  it("el vacío, los saltos de línea y los caracteres de control tampoco", async () => {
    for (const slug of ["", " ", "ana\n", "\nana", "ana\t"]) {
      const respuesta = await crearPorLaApi(slug);

      expect(respuesta.status, JSON.stringify(slug)).toBe(400);
      expect(await existe(slug), JSON.stringify(slug)).toBe(false);
    }
  });

  it("un carácter nulo se rechaza antes de llegar a la base", async () => {
    // Postgres no guarda un NUL en un texto: sin la regla de forma sería un error 500 y no un rechazo del campo.
    const respuesta = await crearPorLaApi("ana\u0000");

    expect(respuesta.status).toBe(400);
  });

  it("un cliente que ya existe no puede pasar a llamarse con una forma que no sirve", async () => {
    const clienta = await crearClienta();

    const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: await crearAdministradorAxs(), json: { slug: "Ana_Gauna" } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "slug", message: MENSAJE_DE_FORMA })]);
    expect((await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true })).slug).toBe(clienta.slug);
  });

  it("un cliente se puede editar sin tocar su slug", async () => {
    const clienta = await crearClienta();

    const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: await crearAdministradorAxs(), json: { nombre: "Otro nombre" } });

    expect(respuesta.status).toBe(200);
  });
});

describe("la forma del slug se juzga antes que los nombres reservados", () => {
  it("un reservado escrito en mayúsculas se rechaza por su forma", async () => {
    for (const reservado of SLUGS_RESERVADOS) await esperarQueNoSirva(reservado.toUpperCase());
  });

  it("un reservado en su forma de subdominio sigue rechazado como reservado", async () => {
    for (const reservado of SLUGS_RESERVADOS) await esperarQueNoSirva(reservado, MENSAJE_DE_RESERVADO);
  });

  it("los que parecen un reservado pero no son ASCII se rechazan, sin dejar uno reservado a medias", async () => {
    const parecidos = [
      " www", // espacio al principio
      "www ", // espacio al final
      "www.", // punto al final
      "ｗｗｗ", // ancho completo
      "аpi", // la primera letra es una «а» cirílica
      "www​", // espacio de ancho cero
      "ａｐｉ", // ancho completo
    ];

    for (const slug of parecidos) await esperarQueNoSirva(slug);
  });
});
