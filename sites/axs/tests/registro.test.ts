import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO } from "@axs/secciones";
import { crearRegistroDeLaVidriera } from "@/lib/registro";
import { PRECIOS, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Qué componente dibuja cada sección de la vidriera (D39): el catálogo y, desde las tareas 8 a 12, las exclusivas con los precios, los
 * textos de precio y las opciones del alta atados. Esta tarea deja el registro con el catálogo.
 */

const planes = contenidoDeLaVidriera().secciones.find((seccion) => seccion.tipo === "axsPlanes");
const TEXTOS = planes?.tipo === "axsPlanes" ? planes.textos : undefined;

describe("el registro de la vidriera", () => {
  it("dibuja las secciones del catálogo, con y sin precios, en las dos páginas", () => {
    for (const pagina of ["inicio", "completa"] as const) {
      for (const precios of [PRECIOS, null]) {
        const registro = crearRegistroDeLaVidriera({ precios, textosDePrecio: TEXTOS!, opciones: null }, pagina);
        for (const tipo of ["proposito", "comoTrabajo", "faq", "contacto", "testimonios"] as const) {
          expect(registro[tipo], `${pagina} ${tipo}`).toEqual(REGISTRO_DE_CATALOGO[tipo]);
        }
      }
    }
  });
});
