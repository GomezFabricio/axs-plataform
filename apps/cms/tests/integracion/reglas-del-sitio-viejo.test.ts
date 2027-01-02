import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import { crearAdministradorAxs, crearDuena, obtenerPayloadDeTest, publicadoDe, ultimaVersionDe } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { clienteConSitio, erroresDe, esperarRechazo, guardarBorrador, publicar, restaurar, seccionesDe, versionesDe, type Seccion } from "../soporte/guardadoDeSitios";

/**
 * REGLA TRANSITORIA, SE QUITA EN LA TAREA 13. Mientras `/api/sitios/sabrina` sirve el contrato de hoy y el sitio
 * de Sabrina dibuja siempre las mismas doce secciones en el mismo orden, el sitio de Sabrina solo se publica con
 * todas las secciones del molde, visibles y en su orden (la única excepción: los reels ocultos y sin reels, que es
 * lo que produce la copia y la página dibuja como nada). Un borrador puede tener cualquier arreglo. Sin esta
 * regla, ocultar una sección y publicar dejaría un bloque vacío en la página pública, y reordenar no tendría
 * efecto. Cuando el sitio pase al contrato nuevo (tarea 13) la regla y este archivo se borran.
 */

const MOTIVO = "ocultar, quitar o reordenar secciones llega con el sitio nuevo.";

let payload: Payload;
let sabrina: Clienta;
let sitio: Sitio;
let titular: UsuarioDeTest;
let original: Seccion[];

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

/** Las secciones guardadas con un cambio, para mandarlas completas. */
function conCambio(cambio: (copia: Seccion[]) => void): Seccion[] {
  const copia = structuredClone(original);
  cambio(copia);
  return copia;
}

/** Deja lo publicado como estaba al empezar (como el sistema, que cumple la regla). */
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

describe("sitio de Sabrina: lo que el sitio de hoy no puede mostrar no se publica (regla transitoria, se quita en la tarea 13)", () => {
  it("ocultar una sección y publicar se rechaza, nombrando su casilla de visible, y no cambia nada", async () => {
    const secciones = conCambio((copia) => {
      copia[lugarDe(copia, "sobreMi")]!["visible"] = false;
    });

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: `secciones.${lugarDe(original, "sobreMi")}.visible`, message: `«Sobre mí» no se puede ocultar todavía: ${MOTIVO}` },
    ]);
  });

  it("quitar una sección y publicar se rechaza y no cambia nada", async () => {
    const secciones = conCambio((copia) => {
      copia.splice(lugarDe(copia, "marcas"), 1);
    });

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: "secciones", message: `«Marcas» no se puede quitar todavía: ${MOTIVO}` },
    ]);
  });

  it("reordenar las secciones y publicar se rechaza y no cambia nada", async () => {
    const lugar = lugarDe(original, "sobreMi");
    const secciones = conCambio((copia) => {
      [copia[lugar], copia[lugar + 1]] = [copia[lugar + 1]!, copia[lugar]!];
    });

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: `secciones.${lugar + 1}`, message: `«Sobre mí» no puede cambiar de lugar todavía: ${MOTIVO}` },
    ]);
  });

  it("también se rechaza para el sistema y con overrideAccess: las reglas de datos no tienen exentos", async () => {
    const secciones = conCambio((copia) => {
      copia[lugarDe(copia, "marcas")]!["visible"] = false;
    });
    const antes = JSON.stringify(await publicadoDe(sitio));

    await expect(
      payload.update({ collection: "sitios", id: sitio.id, data: { secciones, _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    ).rejects.toMatchObject({ name: "ValidationError" });

    expect(JSON.stringify(await publicadoDe(sitio))).toBe(antes);
  });

  it("los reels ocultos y sin reels se publican: es lo que produce la copia", async () => {
    const secciones = conCambio((copia) => {
      const reels = copia[lugarDe(copia, "sabrinaReels")]!;
      reels["visible"] = false;
      reels["reels"] = [];
    });
    try {
      const respuesta = await publicar(titular, sitio, { secciones });

      expect(respuesta.status).toBe(200);
    } finally {
      await restablecer();
    }
  });

  it("el resultado de la copia se vuelve a publicar tal cual", async () => {
    const respuesta = await publicar(titular, sitio, { nombre: (await publicadoDe(sitio))!.nombre });

    expect(respuesta.status).toBe(200);
  });

  it("un borrador con otro arreglo se guarda, y lo publicado no cambia", async () => {
    const lugar = lugarDe(original, "sobreMi");
    const secciones = conCambio((copia) => {
      copia[lugarDe(copia, "marcas")]!["visible"] = false;
      [copia[lugar], copia[lugar + 1]] = [copia[lugar + 1]!, copia[lugar]!];
    });
    const publicadoAntes = JSON.stringify(await publicadoDe(sitio));

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    try {
      expect(respuesta.status).toBe(200);
      expect((await ultimaVersionDe(sitio)).secciones?.[lugar]?.blockType).toBe("proposito");
      expect(JSON.stringify(await publicadoDe(sitio))).toBe(publicadoAntes);
    } finally {
      await restablecer();
    }
  });

  it("restaurar una versión que publica también se rechaza (el efecto de la operación es publicar)", async () => {
    // Una versión publicada que la regla no habría dejado pasar: se arma escribiendo la versión a mano, porque
    // por la API nunca se publica.
    const [primera] = await versionesDe(sitio);
    const { version } = primera!;
    const secciones = structuredClone(version.secciones ?? []) as unknown as Seccion[];
    secciones[lugarDe(secciones, "marcas")]!["visible"] = false;
    await payload.db.updateVersion({
      collection: "sitios",
      id: primera!.id,
      versionData: { ...primera, version: { ...version, secciones, _status: "published" } } as never,
      req: undefined as never,
    });
    const axs = await crearAdministradorAxs();
    const publicadoAntes = JSON.stringify(await publicadoDe(sitio));

    try {
      const respuesta = await restaurar(axs, primera!);

      expect(respuesta.status).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([
        { path: `secciones.${lugarDe(original, "marcas")}.visible`, message: `«Marcas» no se puede ocultar todavía: ${MOTIVO}` },
      ]);
      expect(JSON.stringify(await publicadoDe(sitio))).toBe(publicadoAntes);
    } finally {
      // La versión es de un sitio compartido: vuelve a como estaba.
      await payload.db.updateVersion({ collection: "sitios", id: primera!.id, versionData: primera as never, req: undefined as never });
      await restablecer();
    }
  });

  it("el sitio de otro cliente no tiene esta regla: la ruta vieja solo sirve a Sabrina", async () => {
    const { sitio: otro, titular: suTitular } = await clienteConSitio();
    const secciones = await seccionesDe(otro);
    [secciones[1], secciones[2]] = [secciones[2]!, secciones[1]!];

    const respuesta = await publicar(suTitular, otro, { secciones });

    expect(respuesta.status).toBe(200);
  });
});
