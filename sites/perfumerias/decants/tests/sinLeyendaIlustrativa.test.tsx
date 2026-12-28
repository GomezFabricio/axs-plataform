import { TEXTOS_DE_LAS_FOTOS_DE_PARTIDA, type ContenidoDeSitio } from "@axs/cms-client";
import { seccionesDeMuestraDeDecants } from "@axs/cms-client/fixtures";
import { contenidoDibujableDeDecants as contenidoDeDecants } from "./soporte/contenidoDibujable";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { estrellaDeDecants, pasarelaDeDecants } from "./soporte/lujo";

/**
 * Decants no muestra la leyenda «Imagen ilustrativa» ni el aviso «Todavía no tenemos la foto…» (D8 del rediseño de los sitios): los
 * dos textos del sitio vienen vacíos, y una leyenda solo se dibuja con su texto cargado. Se prueba la página entera con todas las
 * fotos de producto marcadas como ilustrativas (el catálogo, los combos, la pasarela y el producto estrella en su versión estática,
 * que dibuja la foto del CMS), junto a la portada y «Qué es un decant». Con el texto cargado la leyenda vuelve: así el caso sin texto
 * no pasa por no tener nada marcado.
 */

/** El mismo valor con toda foto de producto marcada como ilustrativa, a cualquier profundidad. */
function conTodoMarcado<T>(valor: T): T {
  if (Array.isArray(valor)) return valor.map(conTodoMarcado) as T;
  if (valor === null || typeof valor !== "object") return valor;
  return Object.fromEntries(
    Object.entries(valor).map(([clave, hijo]) => [clave, clave === "imagenIlustrativa" ? true : conTodoMarcado(hijo)]),
  ) as T;
}

/** El sitio de muestra con las dos de lujo, todas las fotos de producto marcadas y los textos de las fotos que se pidan. */
function sitioMarcado(textosDeFotos: ContenidoDeSitio["ajustes"]["textosDeFotos"]): ContenidoDeSitio {
  const secciones = [...contenidoDeDecants.secciones];
  secciones.splice(2, 0, pasarelaDeDecants());
  secciones.splice(4, 0, estrellaDeDecants());
  // El sitio de muestra no lleva combos (la maqueta no los tiene): se suman para probar que su foto tampoco lleva leyenda.
  secciones.push(seccionesDeMuestraDeDecants.decantsCombos);
  return conTodoMarcado({ ...contenidoDeDecants, ajustes: { ...contenidoDeDecants.ajustes, textosDeFotos }, secciones });
}

const leyendasDe = (html: string) => [...html.matchAll(/data-leyenda-ilustrativa=""/g)].length;

describe("decants sin la leyenda de las fotos ilustrativas (D8)", () => {
  it("con los textos vacíos del sitio no dibuja ninguna leyenda ni el aviso de la botella, en ninguna sección", () => {
    const sitio = sitioMarcado(contenidoDeDecants.ajustes.textosDeFotos);
    const html = renderToStaticMarkup(<PaginaDelSitio sitio={sitio} />);

    expect(sitio.secciones.map((seccion) => seccion.tipo)).toEqual(
      expect.arrayContaining(["portada", "decantsQueEs", "catalogo", "decantsCombos", "pasarelaDeProductos", "productoEstrella"]),
    );
    expect(leyendasDe(html)).toBe(0);
    expect(html).not.toContain(TEXTOS_DE_LAS_FOTOS_DE_PARTIDA.ilustrativa);
    expect(html).not.toContain("Todavía no tenemos la foto");
  });

  it("con el texto cargado en el panel la leyenda vuelve a dibujarse", () => {
    const html = renderToStaticMarkup(<PaginaDelSitio sitio={sitioMarcado({ ...TEXTOS_DE_LAS_FOTOS_DE_PARTIDA })} />);

    expect(leyendasDe(html)).toBeGreaterThan(0);
    expect(html).toContain(TEXTOS_DE_LAS_FOTOS_DE_PARTIDA.ilustrativa);
  });
});
