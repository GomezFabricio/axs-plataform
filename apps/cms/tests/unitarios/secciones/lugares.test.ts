import { describe, expect, it } from "vitest";
import { MOLDES } from "@axs/cms-client";
import { contarLugaresUsados } from "@/secciones/lugares";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import { sinLaRegla } from "../../soporte/sinLaRegla";

/**
 * La regla de los lugares (diseño, sección 4): un lugar es una sección visible. Las ocultas no ocupan lugar y un sitio
 * no puede publicar más secciones visibles que sus lugares. Son funciones puras: el parámetro, el cliente y los hooks
 * se prueban en `tests/integracion/lugares.test.ts`.
 */

const MOLDE = MOLDES.marcaPersonal;

function contexto(lugares: number | null): ContextoDePublicacion {
  return { lugares, plantilla: null, generacion: null };
}

function seccion(blockType: string, visible: boolean): Record<string, unknown> {
  return { blockType, variante: "x", visible };
}

/** Solo lo que dice la regla de los lugares: lo demás de un documento de prueba a medias no es de este test. */
function mensajesDeLugares(secciones: Array<Record<string, unknown>>, lugares: number | null): string[] {
  return incumplimientosDePublicacion({ molde: "marcaPersonal", secciones }, MOLDE, contexto(lugares))
    .filter(({ mensaje }) => mensaje.startsWith("Tu plan incluye"))
    .map(({ mensaje }) => mensaje);
}

const SEIS_VISIBLES = [
  seccion("portada", true),
  seccion("sobreMi", true),
  seccion("marcas", true),
  seccion("testimonios", true),
  seccion("faq", true),
  seccion("proposito", true),
];

describe("contarLugaresUsados", () => {
  it("una sección oculta no ocupa lugar", () => {
    expect(contarLugaresUsados([{ visible: true }, { visible: false }, { visible: true }, {}, { visible: null }])).toBe(2);
  });

  it("sin secciones no se usa ningún lugar", () => {
    expect(contarLugaresUsados([])).toBe(0);
  });
});

describe("la regla de los lugares", () => {
  it("la portada ocupa lugar", () => {
    expect(mensajesDeLugares(SEIS_VISIBLES, 5)).toHaveLength(1);
    // Con la portada oculta quedan cinco visibles y entran.
    expect(mensajesDeLugares([seccion("portada", false), ...SEIS_VISIBLES.slice(1)], 5)).toEqual([]);
  });

  it("con 5 lugares, 6 visibles es un incumplimiento con el mensaje de la tabla", () => {
    const incumplimientos = sinLaRegla(incumplimientosDePublicacion({ molde: "marcaPersonal", secciones: SEIS_VISIBLES }, MOLDE, contexto(5)))
      .filter(({ mensaje }) => mensaje.startsWith("Tu plan incluye"));

    expect(incumplimientos).toEqual([
      { ruta: "secciones", mensaje: "Tu plan incluye 5 lugares y el sitio muestra 6 secciones. Ocultá 1 para publicar." },
    ]);
  });

  it("el mensaje dice cuántas ocultar", () => {
    expect(mensajesDeLugares(SEIS_VISIBLES, 3)).toEqual([
      "Tu plan incluye 3 lugares y el sitio muestra 6 secciones. Ocultá 3 para publicar.",
    ]);
  });

  it("con tantos visibles como lugares, entra", () => {
    expect(mensajesDeLugares(SEIS_VISIBLES, 6)).toEqual([]);
  });

  it("con lugares null no hay límite", () => {
    expect(mensajesDeLugares(SEIS_VISIBLES, null)).toEqual([]);
  });
});
