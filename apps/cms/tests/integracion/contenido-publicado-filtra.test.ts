import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { contenidoMinimoDeAxs } from "../soporte/seccionesDeAxs";

/**
 * Lo que sale por la lectura pública pasa por el esquema del contrato: un campo que el armado dejara pasar sin que
 * el esquema lo nombre (un dato privado del documento) no llega a quien pide el contenido. Hoy el armado copia cada
 * campo por su nombre y no deja pasar ninguno; este test ata la segunda barrera aparte de la primera.
 */

vi.mock("@/secciones/contrato/armarContenido", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/secciones/contrato/armarContenido")>();
  return {
    ...original,
    armarContenidoDeSitio: (...argumentos: Parameters<typeof original.armarContenidoDeSitio>) => {
      const contenido = original.armarContenidoDeSitio(...argumentos);
      return { ...contenido, datoPrivado: "no sale", ajustes: { ...contenido.ajustes, otroDatoPrivado: "no sale" } };
    },
  };
});

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("leerContenidoPublicado", () => {
  it("devuelve solo lo que nombra el esquema del contrato, también si el armado deja pasar un campo de más", async () => {
    const { leerContenidoPublicado } = await import("@/secciones/contrato/contenidoPublicado");
    const clienta = await crearClienta();
    await crearSitio(clienta);

    const lectura = await leerContenidoPublicado(payload, clienta.slug);

    expect(lectura.estado).toBe("encontrado");
    if (lectura.estado !== "encontrado") return;
    expect(JSON.stringify(lectura.contenido)).not.toContain("no sale");
    expect(Object.keys(lectura.contenido)).toEqual(["slug", "ajustes", "secciones"]);
  });

  it("también con los rubros de Axs: los lugares de cada rubro salen porque el esquema los nombra, y ningún campo de más", async () => {
    const { leerContenidoPublicado } = await import("@/secciones/contrato/contenidoPublicado");
    const clienta = await crearClienta();
    await crearSitio(clienta, { datos: await contenidoMinimoDeAxs(clienta) });

    const lectura = await leerContenidoPublicado(payload, clienta.slug);

    expect(lectura.estado).toBe("encontrado");
    if (lectura.estado !== "encontrado") return;
    expect(JSON.stringify(lectura.contenido)).not.toContain("no sale");
    const rubros = lectura.contenido.secciones.find((seccion) => seccion.tipo === "axsRubros");
    expect(rubros?.tipo === "axsRubros" ? rubros.rubros.map((rubro) => Object.keys(rubro).sort()) : []).toEqual([
      ["ejemplos", "esUnCasoDe", "frase", "loQueTrae", "lugares", "muestras", "nombre", "rubro", "seo", "textoDeLugares", "textoDelBoton", "textoDelBotonAMedida", "textoDelEnlace"],
      ["ejemplos", "esUnCasoDe", "frase", "loQueTrae", "lugares", "muestras", "nombre", "rubro", "seo", "textoDeLugares", "textoDelBoton", "textoDelBotonAMedida", "textoDelEnlace"],
    ]);
  });
});
