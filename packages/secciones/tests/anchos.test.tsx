import { type Ajustes, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeAcosta, contenidoDeRocio, contenidoDeSabrina, seccionesDeMuestra, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO, type ComponenteDeSeccion } from "../src";
import { variantesDelRegistroComun } from "./soporte/variantesDelRediseno";

/**
 * El ancho de las secciones alineadas a la izquierda (P7 de la revisión final de los moldes, D101): la galería, los contenidos y las
 * del catálogo de productos (el catálogo, los destacados, las promociones y el local) miden 1160 px como las propuestas, las
 * preguntas, los testimonios y «Sobre mí», así su borde izquierdo cae en x=140 a 1440 px. Las que dibuja la página publicada de
 * Sabrina no se mueven: cambiar su ancho cambiaría su página. Las angostas y centradas a propósito (los enlaces, las cifras) tampoco.
 */

const ANCHO_DE_LA_PAGINA = 1160;

/** Los tipos que pasan a 1160, con el contenido y los ajustes de su molde. */
const MOVIDOS: ReadonlyArray<{ tipo: TipoDeSeccion; secciones: Readonly<Partial<Record<string, Seccion>>>; ajustes: Ajustes }> = [
  { tipo: "galeria", secciones: seccionesDeMuestra, ajustes: contenidoDeRocio.ajustes },
  { tipo: "contenidos", secciones: seccionesDeMuestra, ajustes: contenidoDeRocio.ajustes },
  { tipo: "catalogo", secciones: seccionesDeMuestraDePerfumes, ajustes: contenidoDeAcosta.ajustes },
  { tipo: "destacados", secciones: seccionesDeMuestraDePerfumes, ajustes: contenidoDeAcosta.ajustes },
  { tipo: "promociones", secciones: seccionesDeMuestraDePerfumes, ajustes: contenidoDeAcosta.ajustes },
  { tipo: "local", secciones: seccionesDeMuestraDePerfumes, ajustes: contenidoDeAcosta.ajustes },
];

/**
 * Las variantes con el ancho de su propia maqueta. El catálogo «vitrina» (tarea 10 del rediseño de los sitios) mide 1232 px, el
 * contenedor de 1360 de `direccion-a-v5.html` menos sus márgenes, como la cabecera y las secciones de lujo de la misma página: lo
 * fija `vitrina.test.tsx`. Solo la ofrece el molde de decants, así que ninguna página de los moldes genéricos la ve.
 */
const ANCHO_PROPIO: ReadonlySet<string> = new Set(["catalogo.vitrina"]);

/** El ancho de cada sección que dibuja la página de Sabrina (con su variante), tal como estaba en 5beace3: no cambia. */
const DE_SABRINA: Readonly<Partial<Record<TipoDeSeccion, number>>> = {
  comoTrabajo: 980,
  proposito: 980,
  marcas: 1100,
  faq: 820,
  testimonios: 1160,
  contacto: 760,
  sobreMi: 1160,
};

function dibujar(seccion: Seccion, ajustes: Ajustes): string {
  const Componente = (REGISTRO_DE_CATALOGO[seccion.tipo as keyof typeof REGISTRO_DE_CATALOGO] as Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined)?.[
    seccion.variante
  ];
  if (!Componente) throw new Error(`${seccion.tipo}.${seccion.variante} no tiene componente`);
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={ajustes} />);
}

/** El ancho del contenedor centrado de la sección: el primer elemento con `max-width` y `margin: 0 auto`, de afuera hacia adentro. */
function anchoDelContenedor(html: string): number | null {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  for (const elemento of ventana.document.querySelectorAll("section [style]")) {
    const estilo = elemento.getAttribute("style") ?? "";
    const ancho = /max-width:\s*(\d+)px/.exec(estilo);
    if (ancho && /margin:\s*0(px)? auto/.test(estilo)) return Number(ancho[1]);
  }
  return null;
}

describe("el ancho de las secciones alineadas a la izquierda", () => {
  for (const { tipo, secciones, ajustes } of MOVIDOS) {
    for (const variante of variantesDelRegistroComun(tipo as TipoDeSeccion).filter((candidata) => !ANCHO_PROPIO.has(`${tipo}.${candidata}`))) {
      it(`${tipo}.${variante} mide ${ANCHO_DE_LA_PAGINA} px, como las demás`, () => {
        const seccion = { ...secciones[tipo]!, variante } as Seccion;
        expect(anchoDelContenedor(dibujar(seccion, ajustes))).toBe(ANCHO_DE_LA_PAGINA);
      });
    }
  }

  it("las secciones que dibuja la página de Sabrina conservan su ancho", () => {
    const anchos = Object.fromEntries(
      contenidoDeSabrina.secciones.filter((seccion) => Object.hasOwn(DE_SABRINA, seccion.tipo)).map((seccion) => [seccion.tipo, anchoDelContenedor(dibujar(seccion, contenidoDeSabrina.ajustes))]),
    );
    expect(anchos).toEqual(DE_SABRINA);
  });
});
