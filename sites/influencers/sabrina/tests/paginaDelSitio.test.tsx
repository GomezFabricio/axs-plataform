import { anclaDe, type ContenidoDeSitio, type Seccion, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";

/** La página entera con el contenido que se le da: lo que el contrato manda, en su orden. */
function paginaCon(contenido: ContenidoDeSitio): string {
  return renderToStaticMarkup(<PaginaDelSitio sitio={contenido} />);
}

/** Una copia del contenido de referencia sin esos tipos: el original no se toca, lo comparten todos los tests. */
function sinTipos(...tipos: TipoDeSeccion[]): ContenidoDeSitio {
  const copia = structuredClone(contenidoDeSabrina);
  return { ...copia, secciones: copia.secciones.filter((seccion) => !tipos.includes(seccion.tipo)) };
}

/** Los `id` de las secciones, en el orden en que aparecen en la página. */
function idsDeSecciones(html: string): string[] {
  return [...html.matchAll(/<section[^>]*?\sid="([^"]+)"/g)].map((coincidencia) => coincidencia[1]!);
}

const ANCLAS_DE_HOY = ["pilares", "contacto", "reels"];

describe("la página dibuja lo que manda el contrato", () => {
  it("cada sección lleva el ancla de su tipo, en el orden del contrato; los anclas de hoy no cambian", () => {
    const html = paginaCon(contenidoDeSabrina);

    expect(idsDeSecciones(html)).toEqual(contenidoDeSabrina.secciones.map((seccion) => anclaDe(seccion.tipo)));
    for (const ancla of ANCLAS_DE_HOY) expect(html).toContain(`id="${ancla}"`);
  });

  it("el orden de la página es el de la lista, no uno escrito en el código", () => {
    const invertido: ContenidoDeSitio = { ...contenidoDeSabrina, secciones: [...contenidoDeSabrina.secciones].reverse() };

    expect(idsDeSecciones(paginaCon(invertido))).toEqual(invertido.secciones.map((seccion) => anclaDe(seccion.tipo)));
  });

  it("una sección que el contrato no manda (oculta) no se dibuja ni deja su ancla", () => {
    const secundario = { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: null } } as const;
    const oculta = sinTipos("sabrinaPilares");
    const hero = oculta.secciones.find((seccion) => seccion.tipo === "sabrinaHero")!;
    // Un botón que apuntara a la sección oculta no se publica (el CMS lo rechaza): acá el botón lleva a otro lado.
    (hero as Extract<Seccion, { tipo: "sabrinaHero" }>).botonSecundario = secundario;

    const html = paginaCon(oculta);

    expect(html).not.toContain('id="pilares"');
    expect(html).not.toContain('href="#pilares"');
    expect(idsDeSecciones(html)).not.toContain("pilares");
    // Las demás conservan su ancla.
    expect(html).toContain('id="contacto"');
    expect(html).toContain('id="reels"');
  });

  it("un botón hacia una sección visible lleva a su ancla", () => {
    expect(paginaCon(contenidoDeSabrina)).toContain('href="#pilares"');
  });

  it("sin secciones dibuja la cabecera, el pie y el botón de WhatsApp", () => {
    const html = paginaCon({ ...contenidoDeSabrina, secciones: [] });

    expect(html).toContain("<header");
    expect(html).toContain("<footer");
    expect(html).toContain('aria-label="Escribir por WhatsApp"');
    expect(html).not.toContain("<section");
  });
});

describe("la página no escribe textos propios", () => {
  it("el botón de la cabecera dice lo que dicen los ajustes", () => {
    const html = paginaCon({
      ...contenidoDeSabrina,
      ajustes: { ...contenidoDeSabrina.ajustes, cabecera: { boton: { texto: "Hablemos", accion: { tipo: "whatsapp", mensaje: null } }, logo: null } },
    });

    expect(html).toContain("Hablemos");
    expect(html).not.toContain("Charlemos");
  });

  it("la sección de experiencias usa su título de «también organizo»", () => {
    const experiencias = contenidoDeSabrina.secciones.map((seccion) =>
      seccion.tipo === "sabrinaExperiencias" ? { ...seccion, tituloTambienOrganizo: "Y además hago" } : seccion,
    );

    const html = paginaCon({ ...contenidoDeSabrina, secciones: experiencias });

    expect(html).toContain("Y además hago");
    expect(html).not.toContain("También organizo");
  });

  it("el formulario usa sus etiquetas", () => {
    const contacto = contenidoDeSabrina.secciones.map((seccion) =>
      seccion.tipo === "contacto"
        ? { ...seccion, formulario: { etiquetaNombre: "Nombre y apellido", etiquetaContacto: "Teléfono", etiquetaMensaje: "Tu consulta", textoDelBoton: "Mandar" } }
        : seccion,
    );

    const html = paginaCon({ ...contenidoDeSabrina, secciones: contacto });

    for (const texto of ["Nombre y apellido", "Teléfono", "Tu consulta", "Mandar"]) expect(html).toContain(texto);
    expect(html).not.toContain("Tu nombre");
    expect(html).not.toContain("Enviar mensaje");
  });

  it("el pie muestra los enlaces libres, la ubicación y la nota", () => {
    const html = paginaCon(contenidoDeSabrina);
    const { pie, datosDeContacto } = contenidoDeSabrina.ajustes;

    for (const enlace of pie.enlaces) {
      expect(html).toContain(`href="${enlace.url}"`);
      expect(html).toContain(enlace.texto);
      expect(html).toContain(`ph-${enlace.icono}`);
    }
    expect(html).toContain(datosDeContacto.ubicacion);
    expect(html).toContain(pie.nota);
  });

  it("los datos estructurados salen de los ajustes y no escriben el lugar", () => {
    const html = paginaCon({
      ...contenidoDeSabrina,
      ajustes: { ...contenidoDeSabrina.ajustes, datosDeContacto: { ...contenidoDeSabrina.ajustes.datosDeContacto, ubicacion: "Clorinda, Argentina", localidad: "Clorinda" } },
    });

    expect(html).toContain("Clorinda, Argentina");
    expect(html).toContain('"addressLocality":"Clorinda"');
    expect(html).not.toContain('"addressLocality":"Formosa"');
  });
});
