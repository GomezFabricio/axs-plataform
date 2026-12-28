import { describe, expect, it } from "vitest";
import { SeccionDePortadaSchema, TEXTOS_DE_PARTIDA_DE_LA_PORTADA } from "@axs/cms-client";
import type { Portada, Producto } from "@/payload-types";
import { aContratoPortada } from "@/secciones/bloques/portada";
import type { ContextoDeArmado } from "@/secciones/contrato/comunes";

/**
 * El armado de la portada con su giro (tarea 3 del rediseño de los sitios, DP8), sin la base. El contrato lleva el giro solo con la
 * variante `giro`, con un producto que el sitio pueda mostrar y con material; si no, nulo. Hay dos barreras: el endpoint no busca el
 * producto de una portada que no es `giro` (`productosDelSitio.ts`) y el armado tampoco lo mira. Este test aísla la del armado.
 */

const ID_DE_LA_CLIENTA = 4242;

function producto(id: number, datos: Partial<Producto> = {}): Producto {
  return {
    id,
    nombre: `Perfume ${id}`,
    casa: "Velarde",
    genero: "unisex",
    familia: "citrica",
    presentaciones: [{ etiqueta: "100 ml", precio: { monto: 87300, desde: false, promocional: null, promocionHasta: null } }],
    imagen: { id: 1000 + id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Frasco ${id}`, clienta: ID_DE_LA_CLIENTA },
    activo: true,
    deEjemplo: false,
    clienta: ID_DE_LA_CLIENTA,
    updatedAt: "2026-12-01T00:00:00.000Z",
    createdAt: "2026-12-01T00:00:00.000Z",
    ...datos,
  } as Producto;
}

function contexto(productos: Producto[]): ContextoDeArmado {
  return { ahora: new Date("2026-12-28T12:00:00Z"), vistaPrevia: false, clientaId: ID_DE_LA_CLIENTA, productos };
}

function portada(cambio: Partial<Portada> = {}): Portada {
  return {
    id: "p1",
    blockType: "portada",
    variante: "giro",
    visible: true,
    titulo: "Hola, soy de Formosa.",
    bajada: "Perfumes en decant.",
    botonPrincipal: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola" } },
    imagen: { id: 1, url: "/api/medios/file/portada.png", textoAlternativo: "Portada", clienta: ID_DE_LA_CLIENTA },
    producto: 7,
    material: "clave",
    enfasis: "Formosa",
    textos: { pausar: "Detener", seguir: "Retomar", verElGiro: "Mirar" },
    ...cambio,
  } as Portada;
}

describe("aContratoPortada: el giro", () => {
  it("la variante giro con un producto disponible y su material lleva el giro, y el contrato lo acepta", () => {
    const armada = aContratoPortada(portada(), contexto([producto(7)]));

    expect(armada.giro).toMatchObject({ material: "clave", producto: { id: 7, nombre: "Perfume 7" } });
    expect(armada.enfasis).toBe("Formosa");
    expect(armada.textos).toEqual({ pausar: "Detener", seguir: "Retomar", verElGiro: "Mirar" });
    expect(SeccionDePortadaSchema.safeParse(armada).success).toBe(true);
  });

  it("con cualquier otra variante, el giro es nulo aunque tenga material y el producto esté disponible", () => {
    for (const variante of ["retratoAlCostado", "fotoCompleta"] as const) {
      expect(aContratoPortada(portada({ variante }), contexto([producto(7)])).giro, variante).toBeNull();
    }
  });

  it("sin material, o con el material vacío, el giro es nulo", () => {
    for (const material of [undefined, null, ""]) {
      expect(aContratoPortada(portada({ material }), contexto([producto(7)])).giro, String(material)).toBeNull();
    }
  });

  it("sin producto, con un producto que no está entre los disponibles, inactivo o de otro cliente, el giro es nulo", () => {
    expect(aContratoPortada(portada({ producto: null }), contexto([producto(7)])).giro).toBeNull();
    expect(aContratoPortada(portada({ producto: 8 }), contexto([producto(7)])).giro).toBeNull();
    expect(aContratoPortada(portada(), contexto([producto(7, { activo: false })])).giro).toBeNull();
    expect(aContratoPortada(portada(), contexto([producto(7, { clienta: ID_DE_LA_CLIENTA + 1 })])).giro).toBeNull();
    expect(aContratoPortada(portada(), contexto([])).giro).toBeNull();
  });
});

describe("aContratoPortada: el énfasis y los textos", () => {
  it("el énfasis solo llega con la variante giro: con otra es nulo aunque esté guardado", () => {
    expect(aContratoPortada(portada(), contexto([])).enfasis).toBe("Formosa");
    for (const variante of ["retratoAlCostado", "fotoCompleta"] as const) {
      expect(aContratoPortada(portada({ variante }), contexto([])).enfasis, variante).toBeNull();
    }
  });

  it("un énfasis vacío o ausente llega nulo", () => {
    for (const enfasis of [undefined, null, ""]) expect(aContratoPortada(portada({ enfasis }), contexto([])).enfasis, String(enfasis)).toBeNull();
  });

  it("los textos que faltan salen con el de partida: la portada de una persona que nunca los tuvo se arma igual", () => {
    expect(aContratoPortada(portada({ textos: undefined }), contexto([])).textos).toEqual(TEXTOS_DE_PARTIDA_DE_LA_PORTADA);
    expect(aContratoPortada(portada({ textos: { pausar: "", seguir: "Retomar", verElGiro: null as unknown as string } }), contexto([])).textos).toEqual({
      pausar: TEXTOS_DE_PARTIDA_DE_LA_PORTADA.pausar,
      seguir: "Retomar",
      verElGiro: TEXTOS_DE_PARTIDA_DE_LA_PORTADA.verElGiro,
    });
  });
});
