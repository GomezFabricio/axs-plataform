import { CLAVES_DE_MOLDE_GENERICO, RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { describe, expect, it } from "vitest";
import { RUTA_DE_DOCUMENTO, documentoDeLaRuta, rutaDelDocumento } from "@/lib/legales";
import { RUTA_DE_RUBRO, casosDelRubro, rubroDeLaRuta, rubrosDelInicio, rubrosQueSeOfrecen, rutaDelRubro } from "@/lib/rubros";
import { comoElContenidoDeAntes, conPerfumeriasComoCasoDeComercios, contenidoDeLaVidriera, sinSecciones } from "./soporte/vidriera";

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
    expect(rubrosQueSeOfrecen(contenido, { altaSolaAbierta: true, rubros: ["perfumes", "comercios", "marcaPersonal"] })).toEqual([
      { rubro: expect.objectContaining({ rubro: "marcaPersonal" }), conPagina: true },
      { rubro: expect.objectContaining({ rubro: "comercios" }), conPagina: true },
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
      ["comercios", false],
      ["perfumes", false],
    ]);
  });

  it("con las opciones nulas, todos los del contenido, con su página", () => {
    expect(rubrosQueSeOfrecen(contenido, null).map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([
      ["marcaPersonal", true],
      ["comercios", true],
      ["perfumes", true],
    ]);
  });

  it("sin la sección de rubros, ninguno", () => {
    expect(rubrosQueSeOfrecen(contenidoDeLaVidriera({ secciones: sinSecciones("axsRubros") }), null)).toEqual([]);
  });
});

describe("los casos de un rubro (molde de comercios, 5.7)", () => {
  /** Marca personal, comercios y perfumerías, con perfumerías como un caso de comercios: lo arma el test, sin la plantilla ni el CMS. */
  const contenido = conPerfumeriasComoCasoDeComercios(contenidoDeLaVidriera());
  const claves = (rubros: Array<{ rubro: { rubro: string } }>) => rubros.map(({ rubro }) => rubro.rubro);
  const todosAbiertos = { altaSolaAbierta: true, rubros: ["marcaPersonal", "comercios", "perfumes"] } as const;

  it("un caso se muestra en la página de su rubro si ese rubro se ofrece", () => {
    expect(casosDelRubro(contenido, todosAbiertos, "comercios").map(({ rubro }) => rubro)).toEqual(["perfumes"]);
    expect(claves(rubrosDelInicio(contenido, todosAbiertos))).toEqual(["marcaPersonal", "comercios"]);
    // Los demás rubros no tienen casos.
    expect(casosDelRubro(contenido, todosAbiertos, "marcaPersonal")).toEqual([]);
    expect(casosDelRubro(contenido, todosAbiertos, "perfumes")).toEqual([]);
  });

  it("si su rubro no se ofrece, el caso vuelve al inicio", () => {
    const sinComercios = { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] } as const;

    expect(claves(rubrosDelInicio(contenido, sinComercios))).toEqual(["marcaPersonal", "perfumes"]);
    expect(casosDelRubro(contenido, sinComercios, "comercios")).toEqual([]);
  });

  it("si el caso no se ofrece, no se muestra en ningún lado", () => {
    const sinPerfumes = { altaSolaAbierta: true, rubros: ["marcaPersonal", "comercios"] } as const;

    expect(claves(rubrosDelInicio(contenido, sinPerfumes))).toEqual(["marcaPersonal", "comercios"]);
    expect(casosDelRubro(contenido, sinPerfumes, "comercios")).toEqual([]);
  });

  it("un caso conserva su página: rubrosQueSeOfrecen lo ofrece con ella, y lo único que cambia es dónde se lo muestra", () => {
    const ofrecidos = rubrosQueSeOfrecen(contenido, todosAbiertos);

    expect(ofrecidos.map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([
      ["marcaPersonal", true],
      ["comercios", true],
      ["perfumes", true],
    ]);
    expect(rubrosDelInicio(contenido, todosAbiertos).map(({ conPagina }) => conPagina)).toEqual([true, true]);
  });

  it("sin opciones del alta, el caso va en la página de su rubro", () => {
    expect(claves(rubrosDelInicio(contenido, null))).toEqual(["marcaPersonal", "comercios"]);
    expect(casosDelRubro(contenido, null, "comercios").map(({ rubro }) => rubro)).toEqual(["perfumes"]);
  });

  it("con ningún rubro abierto, ninguno tiene página y el caso se queda en el inicio (D45)", () => {
    const ninguno = { altaSolaAbierta: true, rubros: [] } as const;

    expect(rubrosDelInicio(contenido, ninguno).map(({ rubro, conPagina }) => [rubro.rubro, conPagina])).toEqual([
      ["marcaPersonal", false],
      ["comercios", false],
      ["perfumes", false],
    ]);
    expect(casosDelRubro(contenido, ninguno, "comercios")).toEqual([]);
  });

  it("un caso de un rubro que no está en el contenido vuelve al inicio", () => {
    const sinComercios = {
      ...contenido,
      secciones: contenido.secciones.map((seccion) => (seccion.tipo === "axsRubros" ? { ...seccion, rubros: seccion.rubros.filter(({ rubro }) => rubro !== "comercios") } : seccion)),
    };

    expect(claves(rubrosDelInicio(sinComercios, null))).toEqual(["marcaPersonal", "perfumes"]);
  });

  it("los casos de un rubro van en el orden del documento", () => {
    const dosCasos = {
      ...contenido,
      secciones: contenido.secciones.map((seccion) =>
        seccion.tipo === "axsRubros"
          ? { ...seccion, rubros: [{ ...seccion.rubros[2]!, esUnCasoDe: "comercios" as const }, seccion.rubros[1]!, { ...seccion.rubros[0]!, esUnCasoDe: "comercios" as const }] }
          : seccion,
      ),
    };

    expect(casosDelRubro(dosCasos, null, "comercios").map(({ rubro }) => rubro)).toEqual(["perfumes", "marcaPersonal"]);
    expect(claves(rubrosDelInicio(dosCasos, null))).toEqual(["comercios"]);
  });

  it("un contenido de antes (sin «Es un caso de» en ningún rubro) muestra todos en el inicio, como siempre", () => {
    const deAntes = comoElContenidoDeAntes(contenidoDeLaVidriera());

    expect(claves(rubrosDelInicio(deAntes, null))).toEqual(["marcaPersonal", "perfumes"]);
    expect(rubrosDelInicio(deAntes, null)).toEqual(rubrosQueSeOfrecen(deAntes, null));
    expect(casosDelRubro(deAntes, null, "perfumes")).toEqual([]);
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
