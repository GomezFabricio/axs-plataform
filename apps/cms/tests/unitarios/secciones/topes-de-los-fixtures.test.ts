import type { Block } from "payload";
import { describe, expect, it } from "vitest";
import { TIPOS_DE_CATALOGO } from "@axs/cms-client";
import { seccionesMaximas } from "@axs/cms-client/fixtures";
import { BLOQUES } from "@/secciones/bloques";
import { aFormaDePayload, conTopes, type ConTope } from "../../soporte/formaDePayload";

/**
 * Los fixtures máximos del molde de marca personal (`seccionesMaximas`, en `@axs/cms-client`) prueban cada sección
 * llena hasta su tope, y los topes viven en los bloques del CMS (`maxLength` y `maxRows`). Este test los ata: si uno
 * cambia y el otro no, el muestrario dejaría de probar el caso más largo (hallazgo H23 del escaneo previo).
 */

/** Las seis secciones que suma el molde de marca personal: sus listas tienen tope (diseño, sección 8). */
const TIPOS_NUEVOS = ["portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos"] as const;

function bloqueDe(tipo: string): Block {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

async function topesDe(tipo: (typeof TIPOS_DE_CATALOGO)[number]): Promise<ConTope[]> {
  const { id: _id, tipo: _tipo, ...datos } = seccionesMaximas[tipo];
  return conTopes(bloqueDe(tipo).fields, await aFormaDePayload(datos, () => 1), tipo);
}

describe("los fixtures máximos y los topes de los bloques", () => {
  it("los fixtures máximos están en los topes de los bloques", async () => {
    const distintos: string[] = [];
    for (const tipo of TIPOS_DE_CATALOGO) {
      for (const tope of await topesDe(tipo)) {
        if (tope.clase === "texto") {
          // Un texto sin tope aceptaría cualquier largo en un borrador (regla 9 del proyecto 3).
          if (tope.maximo === undefined) {
            distintos.push(`${tope.ruta}: sin maxLength`);
            continue;
          }
          const largo = typeof tope.valor === "string" ? tope.valor.length : "nada";
          if (largo !== tope.maximo) distintos.push(`${tope.ruta}: ${largo} en lugar de ${tope.maximo}`);
        } else if (tope.maximo !== undefined) {
          const filas = Array.isArray(tope.filas) ? tope.filas.length : "nada";
          if (filas !== tope.maximo) distintos.push(`${tope.ruta}: ${filas} filas en lugar de ${tope.maximo}`);
        }
      }
    }

    expect(distintos).toEqual([]);
  });

  it("cada lista de las secciones nuevas tiene su tope", async () => {
    const sinTope: string[] = [];
    for (const tipo of TIPOS_NUEVOS) {
      for (const tope of await topesDe(tipo)) if (tope.clase === "lista" && tope.maximo === undefined) sinTope.push(tope.ruta);
    }

    expect(sinTope).toEqual([]);
  });

  it("el recorrido ve los textos de adentro de las listas y de los grupos, y no los de las acciones", async () => {
    const rutas = (await topesDe("propuestas")).map((tope) => tope.ruta);

    expect(rutas).toContain("propuestas.propuestas.0.incluye.0.texto");
    expect(rutas).toContain("propuestas.propuestas.0.boton.texto");
    expect(rutas.some((ruta) => ruta.includes(".accion."))).toBe(false);
  });
});
