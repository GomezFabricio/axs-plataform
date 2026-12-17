import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { REGISTRO_DE_CATALOGO } from "@axs/secciones";
import type { Ajustes, Seccion, SeccionDe, TipoDeSeccion } from "@axs/cms-client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Experiencias } from "@/components/Experiencias";
import { Hero } from "@/components/Hero";
import { Pack } from "@/components/Pack";
import { Reels } from "@/components/Reels";

/**
 * Un archivo que no está (el CMS lo trata como ausente cuando es de otro cliente o ya no existe) llega con la
 * `url` vacía. El sitio no dibuja una caja en blanco: saca el elemento, la escena o el reel.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const AUSENTE = { url: "", textoAlternativo: "" };

/** Sobre mí es de catálogo: vive en `@axs/secciones` y el sitio solo lo registra. */
const SobreMi = REGISTRO_DE_CATALOGO.sobreMi!.fotoAlCostado!;

function seccionDe<T extends TipoDeSeccion>(tipo: T): SeccionDe<T> {
  const encontrada = contenidoDeSabrina.secciones.find((candidata: Seccion): candidata is SeccionDe<T> => candidata.tipo === tipo);
  if (!encontrada) throw new Error(`El contenido de referencia no tiene ${tipo}`);
  return structuredClone(encontrada);
}

function cantidadDe(html: string, texto: string): number {
  return html.split(texto).length - 1;
}

describe("Sobre mí sin foto", () => {
  it("con foto dibuja la figura", () => {
    expect(renderToStaticMarkup(<SobreMi seccion={seccionDe("sobreMi")} ajustes={AJUSTES} />)).toContain("<img");
  });

  it("sin foto no dibuja una caja en blanco: queda el texto", () => {
    const seccion = { ...seccionDe("sobreMi"), imagen: AUSENTE };

    const html = renderToStaticMarkup(<SobreMi seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain("<img");
    expect(html).not.toContain("sobremi-figura");
    expect(html).toContain(seccion.titulo);
  });
});

describe("Pack sin foto", () => {
  it("sin foto no dibuja la figura: queda el texto", () => {
    const seccion = { ...seccionDe("sabrinaPack"), imagen: AUSENTE };

    const html = renderToStaticMarkup(<Pack seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain("<img");
    expect(html).toContain(seccion.titulo);
  });

  it("con foto la dibuja", () => {
    expect(renderToStaticMarkup(<Pack seccion={seccionDe("sabrinaPack")} ajustes={AJUSTES} />)).toContain("<img");
  });
});

describe("Experiencias sin foto", () => {
  it("una experiencia sin foto se saca entera, con su texto; las demás siguen", () => {
    const seccion = seccionDe("sabrinaExperiencias");
    const [primera, segunda] = seccion.experiencias;
    seccion.experiencias[1] = { ...segunda!, imagen: AUSENTE };

    const html = renderToStaticMarkup(<Experiencias seccion={seccion} ajustes={AJUSTES} />);

    expect(html).toContain(primera!.titulo);
    expect(html).not.toContain(segunda!.titulo);
    expect(cantidadDe(html, "<img")).toBe(seccion.experiencias.length - 1);
  });

  it("si ninguna tiene foto queda el encabezado y lo que también organiza", () => {
    const seccion = seccionDe("sabrinaExperiencias");
    seccion.experiencias = seccion.experiencias.map((experiencia) => ({ ...experiencia, imagen: AUSENTE }));

    const html = renderToStaticMarkup(<Experiencias seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain("<img");
    expect(html).toContain(seccion.titulo);
    expect(html).toContain(seccion.tituloTambienOrganizo);
  });
});

describe("Portada sin foto", () => {
  it("una escena sin foto se saca: el alto de la portada cuenta solo las que quedan", () => {
    const seccion = seccionDe("sabrinaHero");
    const total = seccion.escenas.length;
    const sacada = seccion.escenas[1]!;
    seccion.escenas[1] = { ...sacada, imagen: AUSENTE };

    const html = renderToStaticMarkup(<Hero seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain(sacada.etiqueta);
    expect(html).toContain(seccion.escenas[0]!.etiqueta);
    expect(html).toContain(`height:${(total - 1) * 175}vh`);
  });

  it("si ninguna escena tiene foto la portada sigue, sin figura: el título, el texto y los dos botones", () => {
    const seccion = seccionDe("sabrinaHero");
    const primera = seccion.escenas[0]!;
    seccion.escenas = seccion.escenas.map((escena) => ({ ...escena, imagen: AUSENTE }));

    const html = renderToStaticMarkup(<Hero seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain("<img");
    expect(html).toContain("<h1");
    expect(html).toContain(primera.copete);
    expect(html).toContain(seccion.botonPrincipal.texto);
    expect(html).toContain(seccion.botonSecundario.texto);
    expect(html).toContain('id="hero"');
  });
});

describe("Reels sin archivos", () => {
  it("un reel sin video se saca; los demás siguen", () => {
    const seccion = seccionDe("sabrinaReels");
    const sacado = seccion.reels[1]!;
    seccion.reels[1] = { ...sacado, video: { url: "" } };

    const html = renderToStaticMarkup(<Reels seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain(sacado.titulo);
    expect(html).toContain(seccion.reels[0]!.titulo);
    expect(cantidadDe(html, "<video")).toBe(seccion.reels.length - 1);
  });

  it("si ningún reel tiene video no dibuja la sección", () => {
    const seccion = seccionDe("sabrinaReels");
    seccion.reels = seccion.reels.map((reel) => ({ ...reel, video: { url: "" } }));

    expect(renderToStaticMarkup(<Reels seccion={seccion} ajustes={AJUSTES} />)).toBe("");
  });

  it("un reel con video pero sin portada sigue: el video va sin póster", () => {
    const seccion = seccionDe("sabrinaReels");
    seccion.reels = [{ ...seccion.reels[0]!, imagen: AUSENTE }];

    const html = renderToStaticMarkup(<Reels seccion={seccion} ajustes={AJUSTES} />);

    expect(cantidadDe(html, "<video")).toBe(1);
    expect(html).not.toContain("poster=");
    // Sin póster el video pide su primer cuadro para no mostrar una caja negra hasta que arranque.
    expect(html).toContain(`src="${seccion.reels[0]!.video.url}#t=0.001"`);
  });
});

describe("Reels: el texto del enlace es del CMS", () => {
  it("cada reel con acción lleva el texto de la sección", () => {
    const seccion = { ...seccionDe("sabrinaReels"), textoDelEnlace: "Mirá el reel completo" };

    const html = renderToStaticMarkup(<Reels seccion={seccion} ajustes={AJUSTES} />);

    expect(html).toContain("Mirá el reel completo");
    expect(html).not.toContain("Ver en Instagram");
  });

  it("sin texto no hay enlace: un enlace sin nombre no se dibuja", () => {
    const seccion = { ...seccionDe("sabrinaReels"), textoDelEnlace: "" };

    const html = renderToStaticMarkup(<Reels seccion={seccion} ajustes={AJUSTES} />);

    expect(html).not.toContain("instagram.com");
  });
});
