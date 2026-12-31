import { CLAVES_DE_MOLDE_GENERICO, RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { describe, expect, it } from "vitest";
import { RUTA_DE_DOCUMENTO, documentoDeLaRuta, rutaDelDocumento } from "@/lib/legales";
import { RUTA_DE_RUBRO, rubroDeLaRuta, rubrosQueSeOfrecen, rutaDelRubro } from "@/lib/rubros";
import { contenidoDeLaVidriera, sinSecciones } from "./soporte/vidriera";

/**
 * Las rutas de los rubros y de los documentos legales (diseño, sección 6): las arma el sitio, nunca el CMS. Una ruta que no es de la
 * lista no es de nadie: ni la clave interna del molde ni otra forma de escribirla.
 */

describe("las rutas de los rubros", () => {
  it("hay una ruta por cada clave de CLAVES_DE_MOLDE_GENERICO y no se repiten", () => {
    expect(Object.keys(RUTA_DE_RUBRO).sort()).toEqual([...CLAVES_DE_MOLDE_GENERICO].sort());
    const rutas = Object.values(RUTA_DE_RUBRO);
    expect(new Set(rutas).size).toBe(rutas.length);
  });

  it("cada ruta vuelve a su rubro", () => {
    for (const rubro of CLAVES_DE_MOLDE_GENERICO) expect(rubroDeLaRuta(RUTA_DE_RUBRO[rubro])).toBe(rubro);
    expect(rutaDelRubro("perfumes")).toBe(`/rubros/${RUTA_DE_RUBRO.perfumes}`);
  });

  it("la página de comercios es /rubros/comercios", () => {
    expect(rutaDelRubro("comercios")).toBe("/rubros/comercios");
    expect(rubroDeLaRuta("comercios")).toBe("comercios");
  });

  it('rubroDeLaRuta("perfumes") es null (la clave interna no es una ruta)', () => {
    expect(rubroDeLaRuta("perfumes")).toBeNull();
    expect(rubroDeLaRuta("marcaPersonal")).toBeNull();
  });

  it('rubroDeLaRuta("Perfumerias") es null', () => {
    expect(rubroDeLaRuta("Perfumerias")).toBeNull();
    expect(rubroDeLaRuta("%2e%2e")).toBeNull();
    expect(rubroDeLaRuta("constructor")).toBeNull();
    expect(rubroDeLaRuta("")).toBeNull();
  });
});

describe("los rubros que se ofrecen", () => {
  const contenido = contenidoDeLaVidriera();

  it("con todos abiertos, los del contenido, cada uno con su página", () => {
    expect(rubrosQueSeOfrecen(contenido, { altaSolaAbierta: true, rubros: ["perfumes", "marcaPersonal"] })).toEqual([
      { rubro: expect.objectContaining({ rubro: "marcaPersonal" }), conPagina: true },
      { rubro: expect.objectContaining({ rubro: "perfumes" }), conPagina: true },
    ]);
  });

  it("con uno cerrado, ese no está: ni su resumen ni su página (D21)", () => {
    const ofrecidos = rubrosQueSeOfrecen(contenido, { altaSolaAbierta: true, rubros: ["perfumes"] });

    expect(ofrecidos.map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([["perfumes", true]]);
  });

  it("con ninguno abierto, los del contenido sin página (D45)", () => {
    const ofrecidos = rubrosQueSeOfrecen(contenido, { altaSolaAbierta: true, rubros: [] });

    expect(ofrecidos.map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([
      ["marcaPersonal", false],
      ["perfumes", false],
    ]);
  });

  it("con las opciones nulas, todos los del contenido, con su página", () => {
    expect(rubrosQueSeOfrecen(contenido, null).map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([
      ["marcaPersonal", true],
      ["perfumes", true],
    ]);
  });

  it("sin la sección de rubros, ninguno", () => {
    expect(rubrosQueSeOfrecen(contenidoDeLaVidriera({ secciones: sinSecciones("axsRubros") }), null)).toEqual([]);
  });
});

describe("las rutas de los documentos legales", () => {
  it("solo privacidad tiene ruta en la vidriera: el arrepentimiento es la página del marco", () => {
    expect(RUTA_DE_DOCUMENTO).toEqual({ privacidad: "privacidad" });
    expect(rutaDelDocumento("privacidad")).toBe("/legales/privacidad");
    expect(documentoDeLaRuta("privacidad")).toBe("privacidad");
    expect(documentoDeLaRuta("arrepentimiento")).toBeNull();
    expect(RUTA_DEL_ARREPENTIMIENTO).toBe("/legales/arrepentimiento");
  });

  it("una ruta que no es de la lista no es un documento", () => {
    for (const ruta of ["otro", "terminos", "Privacidad", "constructor", "%2e%2e", ""]) expect(documentoDeLaRuta(ruta), ruta).toBeNull();
  });
});
