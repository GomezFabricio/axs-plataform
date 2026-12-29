import { describe, expect, it } from "vitest";
import { CLAVES_DE_MOLDE_GENERICO } from "@axs/cms-client/claves";
import { generacionPara } from "@/altas/dominio/generacion";

describe("generacionPara", () => {
  it("tiene una entrada por cada molde genérico, ni una más", () => {
    expect(Object.keys(generacionPara).sort()).toEqual([...CLAVES_DE_MOLDE_GENERICO].sort());
  });

  it("en marca personal el nombre del sitio es la persona", () => {
    expect(generacionPara.marcaPersonal({ nombre: "Lucía", marca: "Fotos de Lucía" })).toEqual({
      nombreDelSitio: "Lucía",
      generacion: { nombre: "Lucía", marca: "Fotos de Lucía" },
    });
  });

  it("en perfumes es la marca", () => {
    expect(generacionPara.perfumes({ nombre: "Lucía", marca: "Perfumería Acosta" })).toEqual({
      nombreDelSitio: "Perfumería Acosta",
      generacion: { nombre: "Perfumería Acosta", marca: "Perfumería Acosta" },
    });
  });

  it("la marca vacía toma el nombre, en los dos moldes", () => {
    for (const marca of ["", "   "]) {
      expect(generacionPara.marcaPersonal({ nombre: "Lucía", marca })).toEqual({
        nombreDelSitio: "Lucía",
        generacion: { nombre: "Lucía", marca: "Lucía" },
      });
      expect(generacionPara.perfumes({ nombre: "Lucía", marca })).toEqual({
        nombreDelSitio: "Lucía",
        generacion: { nombre: "Lucía", marca: "Lucía" },
      });
    }
  });
});
