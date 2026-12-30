import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO } from "@axs/secciones";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { PRECIOS, contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Qué componente dibuja cada sección de la vidriera (D39): el catálogo y, desde las tareas 8 a 12, las exclusivas con los precios, los
 * textos de precio y las opciones del alta atados. La tarea 8 suma la portada, el panel y el cierre (los mismos en toda página) y los
 * resúmenes del inicio.
 */

const planes = contenidoDeLaVidriera().secciones.find((seccion) => seccion.tipo === "axsPlanes");
const TEXTOS = planes?.tipo === "axsPlanes" ? planes.textos : undefined;

describe("el registro de la vidriera", () => {
  it("dibuja con el catálogo el contacto y los testimonios, con y sin precios, en las dos páginas (el propósito, los pasos y las preguntas son de Axs, D96)", () => {
    for (const pagina of ["inicio", "completa"] as const) {
      for (const precios of [PRECIOS, null]) {
        const registro = crearRegistroDeLaVidriera({ precios, textosDePrecio: TEXTOS!, opciones: null, textoDelBotonSinAlta: null, destinosConPagina: ["planes"] }, pagina);
        for (const tipo of ["contacto", "testimonios"] as const) {
          expect(registro[tipo], `${pagina} ${tipo}`).toEqual(REGISTRO_DE_CATALOGO[tipo]);
        }
      }
    }
  });

  it("el inicio dibuja la portada, el panel, el cierre y los resúmenes; la página completa, sin los resúmenes y con los planes y los rubros enteros", () => {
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
    expect(completa.axsAMedida, "axsAMedida").toBeUndefined();
    // Los planes enteros son de la tarea 9 y los rubros enteros de la 10: otros componentes que los resúmenes.
    for (const [tipo, variante] of [["axsPlanes", "dosPlanes"], ["axsRubros", "filas"]] as const) {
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
