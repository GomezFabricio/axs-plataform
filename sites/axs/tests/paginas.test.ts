import { VAN_AL_INICIO, anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeAxsPortada } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { RUTAS, menuDe, seccionDe, seccionesDelInicio, textoDelBotonDelGenerico } from "@/lib/paginas";
import { contenidoDeLaVidriera, sinSecciones } from "./soporte/vidriera";

/**
 * Qué va en cada página de la vidriera y qué nombra el menú (diseño, sección 6): todo sale de las secciones del documento. Una sección
 * oculta no llega en lo publicado, así que no tiene página ni entrada en el menú.
 */

const ABIERTA = { altaSolaAbierta: true, rubros: ["marcaPersonal", "perfumes"] } as const;

describe("las secciones del inicio", () => {
  it("seccionesDelInicio deja las de VAN_AL_INICIO en el orden del documento", () => {
    const contenido = contenidoDeLaVidriera();
    // Un orden distinto del de VAN_AL_INICIO, con las de otras páginas en el medio: el inicio sigue el documento.
    const [portada, proposito, comoTrabajo, rubros, panel, planes, aMedida, cierre, faq, contacto, legales] = contenido.secciones;
    const desordenadas = [portada!, faq!, rubros!, contacto!, proposito!, cierre!, legales!, panel!, planes!, comoTrabajo!, aMedida!];

    expect(seccionesDelInicio(desordenadas).map((seccion) => seccion.tipo)).toEqual([
      "axsPortada",
      "axsRubros",
      "proposito",
      "axsCierre",
      "axsPanel",
      "axsPlanes",
      "comoTrabajo",
      "axsAMedida",
    ]);
    expect(seccionesDelInicio(contenido.secciones).every((seccion) => VAN_AL_INICIO.includes(seccion.tipo))).toBe(true);
  });

  it("seccionDe da la sección de ese tipo, o null si no está", () => {
    const contenido = contenidoDeLaVidriera({ secciones: sinSecciones("axsAMedida") });

    expect(seccionDe(contenido, "axsPlanes")?.tipo).toBe("axsPlanes");
    expect(seccionDe(contenido, "axsAMedida")).toBeNull();
  });
});

describe("el menú", () => {
  it("menuDe nombra rubros, planes y a medida con su etiquetaDelMenu", () => {
    const contenido = contenidoDeLaVidriera();

    expect(menuDe(contenido, ABIERTA)).toEqual([
      { etiqueta: seccionDe(contenido, "axsRubros")!.etiquetaDelMenu, ruta: `/#${anclaDe("axsRubros")}` },
      { etiqueta: seccionDe(contenido, "axsPlanes")!.etiquetaDelMenu, ruta: RUTAS.planes },
      { etiqueta: seccionDe(contenido, "axsAMedida")!.etiquetaDelMenu, ruta: RUTAS.aMedida },
    ]);
  });

  it("sin axsAMedida no la nombra", () => {
    const menu = menuDe(contenidoDeLaVidriera({ secciones: sinSecciones("axsAMedida") }), ABIERTA);

    expect(menu.map(({ ruta }) => ruta)).toEqual([`/#${anclaDe("axsRubros")}`, RUTAS.planes]);
  });

  it("«Rubros» lleva a /#<ancla de anclaDe> también desde /planes", () => {
    // La ruta empieza en «/»: desde cualquier página lleva al ancla del inicio, no a un ancla de la página en la que está.
    const [rubros] = menuDe(contenidoDeLaVidriera(), ABIERTA);

    expect(rubros?.ruta).toBe("/#rubros");
    expect(rubros?.ruta.startsWith("/#")).toBe(true);
  });

  it("sin rubros abiertos, «Rubros» no está", () => {
    const contenido = contenidoDeLaVidriera();

    expect(menuDe(contenido, { altaSolaAbierta: true, rubros: [] }).map(({ ruta }) => ruta)).toEqual([RUTAS.planes, RUTAS.aMedida]);
    // Si las opciones no llegan, se toma el alta como abierta: «Rubros» está (D21).
    expect(menuDe(contenido, null).map(({ ruta }) => ruta)).toEqual(["/#rubros", RUTAS.planes, RUTAS.aMedida]);
  });

  it("con los rubros abiertos que el contenido no trae, «Rubros» no lleva a un ancla vacía", () => {
    const contenido = contenidoDeLaVidriera({
      secciones: (secciones) =>
        secciones.map((seccion) => (seccion.tipo === "axsRubros" ? { ...seccion, rubros: seccion.rubros.filter((rubro) => rubro.rubro === "perfumes") } : seccion)),
    });

    expect(menuDe(contenido, { altaSolaAbierta: true, rubros: ["marcaPersonal"] }).map(({ ruta }) => ruta)).toEqual([RUTAS.planes, RUTAS.aMedida]);
  });
});

describe("el texto de los botones del genérico", () => {
  const portada = seccionDe(contenidoDeLaVidriera(), "axsPortada") as SeccionDeAxsPortada;

  it("con el alta abierta es textoDelBoton", () => {
    expect(textoDelBotonDelGenerico(portada, ABIERTA)).toBe(portada.textoDelBoton);
  });

  it("textoDelBotonDelGenerico con altaSolaAbierta falso da textoDelBotonSinAlta", () => {
    expect(textoDelBotonDelGenerico(portada, { altaSolaAbierta: false, rubros: ["perfumes"] })).toBe(portada.textoDelBotonSinAlta);
  });

  it("sin ningún rubro abierto también da textoDelBotonSinAlta (D37)", () => {
    expect(textoDelBotonDelGenerico(portada, { altaSolaAbierta: true, rubros: [] })).toBe(portada.textoDelBotonSinAlta);
  });

  it("si las opciones no llegan, el alta se toma como abierta", () => {
    expect(textoDelBotonDelGenerico(portada, null)).toBe(portada.textoDelBoton);
    expect(portada.textoDelBoton).not.toBe(portada.textoDelBotonSinAlta);
  });
});
