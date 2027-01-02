import { describe, expect, it } from "vitest";
import { MOLDE_AXS } from "@axs/cms-client";
import { REGISTRO_DE_CATALOGO } from "@axs/secciones";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { PRECIOS, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Qué componente dibuja cada sección de la vidriera (D39): el catálogo y, desde las tareas 8 a 12, las exclusivas con los precios, los
 * textos de precio y las opciones del alta atados. La tarea 8 suma la portada, el panel y el cierre (los mismos en toda página) y los
 * resúmenes del inicio. Desde D96 y D106 las secciones del catálogo del molde tienen componentes de Axs, y desde D117 el registro del
 * catálogo ya no entra.
 */

const planes = contenidoDeLaVidriera().secciones.find((seccion) => seccion.tipo === "axsPlanes");
const TEXTOS = planes?.tipo === "axsPlanes" ? planes.textos : undefined;

describe("el registro de la vidriera", () => {
  it("ninguna variante del molde axs la dibuja un componente del catálogo, con y sin precios, en las dos páginas (D96, D106)", () => {
    const delCatalogo = new Set(Object.values(REGISTRO_DE_CATALOGO).flatMap((variantes) => Object.values(variantes ?? {})));
    for (const pagina of ["inicio", "completa"] as const) {
      for (const precios of [PRECIOS, null]) {
        const registro = crearRegistroDeLaVidriera({ precios, textosDePrecio: TEXTOS!, opciones: null, textoDelBotonSinAlta: null, destinosConPagina: ["planes"] }, pagina);
        for (const [tipo, variantes] of Object.entries(MOLDE_AXS.tipos)) {
          for (const variante of variantes as readonly string[]) {
            const componente = (registro as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
            expect(delCatalogo.has(componente as never), `${pagina} ${tipo}.${variante}`).toBe(false);
          }
        }
      }
    }
  });

  it("no trae el catálogo: solo variantes del molde axs, así sus componentes de cliente no llegan al JavaScript de cada página (D117)", () => {
    const delMolde = new Set(Object.entries(MOLDE_AXS.tipos).flatMap(([tipo, variantes]) => (variantes as readonly string[]).map((variante) => `${tipo}.${variante}`)));
    for (const pagina of ["inicio", "completa"] as const) {
      const registro = crearRegistroDeLaVidriera({ precios: PRECIOS, textosDePrecio: TEXTOS!, opciones: null, textoDelBotonSinAlta: null, destinosConPagina: ["planes"] }, pagina);
      const dibujadas = Object.entries(registro).flatMap(([tipo, variantes]) => Object.keys(variantes ?? {}).map((variante) => `${tipo}.${variante}`));

      expect(dibujadas.filter((variante) => !delMolde.has(variante)), pagina).toEqual([]);
    }
    // La página completa (y la vista previa, que la usa) dibuja todas las del molde.
    const completa = crearRegistroDeLaVidriera({ precios: PRECIOS, textosDePrecio: TEXTOS!, opciones: null, textoDelBotonSinAlta: null, destinosConPagina: ["planes"] }, "completa");
    for (const variante of delMolde) {
      const [tipo, nombre] = variante.split(".") as [string, string];
      expect((completa as Record<string, Record<string, unknown> | undefined>)[tipo]?.[nombre], variante).toBeTypeOf("function");
    }
  });

  it("el inicio dibuja la portada, el panel, el cierre y los resúmenes; la página completa, sin los resúmenes y con los planes, los rubros, el a medida y el lujo enteros", () => {
    const datos = datosDelRegistroDe(contenidoDeLaVidriera(), PRECIOS, null);
    const inicio = crearRegistroDeLaVidriera(datos, "inicio");
    const completa = crearRegistroDeLaVidriera(datos, "completa");

    for (const [tipo, variante] of [["axsPortada", "muestrario"], ["axsPanel", "celulares"], ["axsCierre", "llamado"]] as const) {
      expect((inicio[tipo] as Record<string, unknown> | undefined)?.[variante], tipo).toBeTypeOf("function");
      expect((completa[tipo] as Record<string, unknown> | undefined)?.[variante], tipo).toBeTypeOf("function");
    }
    for (const [tipo, variante] of [["axsRubros", "filas"], ["axsPlanes", "dosPlanes"], ["axsAMedida", "encargo"]] as const) {
      expect((inicio[tipo] as Record<string, unknown> | undefined)?.[variante], tipo).toBeTypeOf("function");
    }
    // El lujo no va al inicio: solo en la página del a medida y en la vista previa (tarea 11).
    expect(inicio.axsLujo, "axsLujo").toBeUndefined();
    expect(completa.axsLujo?.grabacion, "axsLujo").toBeTypeOf("function");
    // Los planes enteros son de la tarea 9, los rubros enteros de la 10 y el a medida entero de la 11: otros componentes que los resúmenes.
    for (const [tipo, variante] of [["axsPlanes", "dosPlanes"], ["axsRubros", "filas"], ["axsAMedida", "encargo"]] as const) {
      expect((completa[tipo] as Record<string, unknown> | undefined)?.[variante], tipo).toBeTypeOf("function");
      expect((completa[tipo] as Record<string, unknown> | undefined)?.[variante], tipo).not.toBe((inicio[tipo] as Record<string, unknown> | undefined)?.[variante]);
    }
  });

  it("los datos salen del contenido: los textos de precio de axsPlanes y el texto sin alta de la portada", () => {
    const contenido = contenidoDeLaVidriera();
    const portada = contenido.secciones.find((seccion) => seccion.tipo === "axsPortada");

    expect(datosDelRegistroDe(contenido, null, null)).toEqual({
      precios: null,
      textosDePrecio: TEXTOS,
      opciones: null,
      textoDelBotonSinAlta: portada?.tipo === "axsPortada" ? portada.textoDelBotonSinAlta : undefined,
      destinosConPagina: ["planes", "aMedida"],
    });
    expect(datosDelRegistroDe({ ...contenido, secciones: contenido.secciones.filter((seccion) => seccion.tipo !== "axsAMedida") }, null, null).destinosConPagina).toEqual(["planes"]);
  });
});
