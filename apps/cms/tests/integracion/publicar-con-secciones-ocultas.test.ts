import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import { crearDuena, obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";

/**
 * Desde que el sitio de Sabrina lee el contrato nuevo (tarea 13) respeta lo que la clienta hace con su lista:
 * ocultar una sección, quitarla o cambiarla de lugar se publica y lo que sirve `/contenido` lo refleja. Antes
 * (D78) una regla transitoria lo impedía para este cliente porque la página de hoy dibujaba siempre las mismas
 * doce secciones. Esta es la prueba de que esa regla ya no está.
 */

let payload: Payload;
let sabrina: Clienta;
let sitio: Sitio;
let titular: UsuarioDeTest;
let original: Seccion[];
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  sabrina = (await payload.find({ collection: "clientas", where: { slug: { equals: "sabrina" } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]!;
  sitio = (await payload.find({ collection: "sitios", where: { clienta: { equals: sabrina.id } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]!;
  titular = await crearDuena(sabrina);
  original = await seccionesDe(sitio);
}, 120_000);

function lugarDe(secciones: Seccion[], tipo: string): number {
  const lugar = secciones.findIndex((seccion) => seccion["blockType"] === tipo);
  if (lugar < 0) throw new Error(`El sitio de Sabrina no tiene la sección ${tipo}`);
  return lugar;
}

function conCambio(cambio: (copia: Seccion[]) => void): Seccion[] {
  const copia = structuredClone(original);
  cambio(copia);
  return copia;
}

/** Deja lo publicado como estaba al empezar: el sitio es compartido con los demás archivos de tests. */
async function restablecer(): Promise<void> {
  await payload.update({
    collection: "sitios",
    id: sitio.id,
    data: { secciones: original, _status: "published" } as never,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Los tipos que sirve el contrato nuevo, en orden. Cada llamada manda una IP propia: el límite de peticiones es por IP. */
async function tiposServidos(): Promise<string[]> {
  contador += 1;
  const respuesta = await pedir("GET", "/api/sitios/sabrina/contenido", { cabeceras: { "x-forwarded-for": `198.51.100.${200 + contador}` } });
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json()).secciones.map((seccion) => seccion.tipo);
}

describe("sitio de Sabrina: lo que la clienta hace con su lista se publica", () => {
  it("ocultar una sección y publicar funciona, y el contenido servido no la trae", async () => {
    const secciones = conCambio((copia) => {
      copia[lugarDe(copia, "sobreMi")]!["visible"] = false;
    });
    try {
      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status).toBe(200);
      const tipos = await tiposServidos();
      expect(tipos).not.toContain("sobreMi");
      expect(tipos).toContain("proposito");
    } finally {
      await restablecer();
    }
  });

  it("cambiar dos secciones de lugar y publicar funciona, y el contenido servido sigue el orden guardado", async () => {
    const lugar = lugarDe(original, "sobreMi");
    const secciones = conCambio((copia) => {
      [copia[lugar], copia[lugar + 1]] = [copia[lugar + 1]!, copia[lugar]!];
    });
    try {
      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status).toBe(200);
      const tipos = await tiposServidos();
      expect(tipos.indexOf("proposito")).toBeLessThan(tipos.indexOf("sobreMi"));
    } finally {
      await restablecer();
    }
  });

  it("quitar una sección y publicar funciona", async () => {
    const secciones = conCambio((copia) => {
      copia.splice(lugarDe(copia, "marcas"), 1);
    });
    try {
      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status).toBe(200);
      expect(await tiposServidos()).not.toContain("marcas");
    } finally {
      await restablecer();
    }
  });

  it("también lo hace el sistema con overrideAccess: lo publicado queda como se pidió", async () => {
    const secciones = conCambio((copia) => {
      copia[lugarDe(copia, "marcas")]!["visible"] = false;
    });
    try {
      await payload.update({ collection: "sitios", id: sitio.id, data: { secciones, _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      const publicado = await publicadoDe(sitio);
      const marcas = (publicado?.secciones ?? []).find((seccion) => seccion.blockType === "marcas");
      expect(marcas?.visible).toBe(false);
    } finally {
      await restablecer();
    }
  });
});
