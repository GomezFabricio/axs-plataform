import type { Medio } from "@axs/cms-client";
import { contenidoDeRocio, contenidoDeSabrina, seccionesSinFotos, seccionesSinFotosDePerfumes } from "@axs/cms-client/fixtures";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO, type ComponenteDeSeccion } from "../src";
import { ImagenOSilueta, Silueta, type FormaDeFoto, type MotivoDeSilueta } from "../src/basicos";
import { archivosDe } from "./soporte/guardias";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const FOTO: Medio = { url: "/muestrario/foto-1.png", textoAlternativo: "Rocío en el Bañado La Estrella" };

const PROPORCIONES: Record<FormaDeFoto, string> = {
  retrato: "4/5",
  vertical: "9/16",
  cuadrada: "1/1",
  paisaje: "3/2",
  panoramica: "16/9",
};
const ICONOS: Record<MotivoDeSilueta, string> = { persona: "ph-user", foto: "ph-image", video: "ph-play", producto: "ph-drop", lugar: "ph-storefront" };

/** El marcado sin los espacios que React no escribe de todos modos: `aspect-ratio:4/5` y `aspect-ratio: 4 / 5` son lo mismo. */
function sinEspacios(html: string): string {
  return html.replace(/\s+/g, "");
}

describe("ImagenOSilueta", () => {
  it("con foto dibuja la foto con su texto alternativo", () => {
    const html = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" />);

    expect(html).toContain("<img");
    expect(html).toContain(`src="${FOTO.url}"`);
    expect(html).toContain(`alt="${FOTO.textoAlternativo}"`);
    expect(html).not.toContain("aria-hidden");
  });

  it("sin foto dibuja la silueta con la forma pedida y aria-hidden", () => {
    for (const forma of Object.keys(PROPORCIONES) as FormaDeFoto[]) {
      for (const motivo of Object.keys(ICONOS) as MotivoDeSilueta[]) {
        const html = renderToStaticMarkup(<ImagenOSilueta medio={null} forma={forma} motivo={motivo} />);

        expect(html, `${forma} ${motivo}`).not.toContain("<img");
        // La raíz, no solo el ícono de adentro (que también lo lleva): lo que no tiene que leer un lector de pantalla es toda la caja.
        expect(html, `${forma} ${motivo}`).toMatch(/^<div aria-hidden="true"/);
        expect(sinEspacios(html), `${forma} ${motivo}`).toContain(`aspect-ratio:${PROPORCIONES[forma]}`);
        expect(html, `${forma} ${motivo}`).toContain(`ph-light ${ICONOS[motivo]}`);
      }
    }
  });

  it("la silueta lleva el mismo radio que tendría la foto y se pinta con tokens: superficie y acento suave", () => {
    const html = renderToStaticMarkup(<Silueta forma="retrato" motivo="persona" />);

    expect(html).toContain("border-radius:var(--radio-lg");
    expect(html).toContain("var(--superficie)");
    expect(html).toContain("var(--acento-suave)");
    expect(html).toContain("color-mix(");
    expect(html).toContain("var(--acento-texto)");
  });

  it("un archivo ausente (url vacía, D74) no dibuja ni foto ni silueta: la silueta solo sale de un null", () => {
    const html = renderToStaticMarkup(<ImagenOSilueta medio={{ url: "", textoAlternativo: "" }} forma="retrato" motivo="persona" />);

    expect(html).toBe("");
  });

  it("sin pedir nada, la foto sale solo con src, alt y su ancho; la prioridad y la carga se piden", () => {
    const comun = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" />);
    const urgente = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" prioridad />);
    const diferida = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" carga="lazy" />);

    // React 19 sube un `<link rel="preload">` por cada `<img>` que no es perezosa; con un documento completo va al head.
    expect(comun.slice(comun.indexOf("<img"))).toBe(`<img src="${FOTO.url}" alt="${FOTO.textoAlternativo}" style="width:100%;height:auto"/>`);
    expect(urgente).toContain('loading="eager"');
    expect(urgente).toContain("fetchPriority");
    expect(diferida).toContain('loading="lazy"');
    expect(diferida).not.toContain("fetchPriority");
  });

  it("con recorte, la foto llena la caja que pone la sección, recortada, y la silueta también, con el radio de la caja", () => {
    const foto = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" recorte />);
    const silueta = renderToStaticMarkup(<ImagenOSilueta medio={null} forma="retrato" motivo="persona" recorte />);

    expect(foto.slice(foto.indexOf("<img"))).toBe(
      `<img src="${FOTO.url}" alt="${FOTO.textoAlternativo}" style="display:block;width:100%;height:100%;object-fit:cover"/>`,
    );
    // La caja (su proporción, su radio) es de la sección: la silueta la llena sin imponer la suya.
    expect(silueta).toMatch(/^<div aria-hidden="true"/);
    expect(sinEspacios(silueta)).toContain("height:100%");
    expect(silueta).toContain("border-radius:inherit");
    expect(silueta).not.toContain("aspect-ratio");
    expect(silueta).toContain("ph-light ph-user");
  });

  it("sin recorte, la foto y la silueta salen como siempre", () => {
    // Sin pedirlo: es lo que dibuja «Sobre mí», también en el sitio de Sabrina.
    const foto = renderToStaticMarkup(<ImagenOSilueta medio={FOTO} forma="retrato" motivo="persona" />);
    const silueta = renderToStaticMarkup(<ImagenOSilueta medio={null} forma="retrato" motivo="persona" />);

    expect(foto.slice(foto.indexOf("<img"))).toBe(`<img src="${FOTO.url}" alt="${FOTO.textoAlternativo}" style="width:100%;height:auto"/>`);
    // La caja de la silueta de antes de la tarea 12, escrita tal cual (revisión, M3): un cambio del relleno o del radio por
    // omisión también lo ve.
    expect(silueta.slice(0, silueta.indexOf("><i"))).toBe(
      '<div aria-hidden="true" style="box-sizing:border-box;width:100%;aspect-ratio:4 / 5;container-type:inline-size;display:flex;align-items:center;justify-content:center;border-radius:var(--radio-lg, 20px);border:1px solid var(--borde-tenue);background:color-mix(in srgb, var(--acento-suave) 55%, var(--superficie))"',
    );
  });

  it("la silueta puede ir en la superficie sola, para alternar con la de siempre en una grilla de fotos", () => {
    const deSiempre = renderToStaticMarkup(<ImagenOSilueta medio={null} forma="cuadrada" motivo="foto" />);
    const superficie = renderToStaticMarkup(<ImagenOSilueta medio={null} forma="cuadrada" motivo="foto" tono="superficie" />);

    expect(deSiempre).toContain("background:color-mix(in srgb, var(--acento-suave) 55%, var(--superficie))");
    expect(superficie).toContain("background:var(--superficie)");
    expect(superficie).not.toContain("color-mix");
  });

  it("un producto sin foto dibuja la gota de Phosphor, la que el visitante asocia con un perfume", () => {
    const html = renderToStaticMarkup(<ImagenOSilueta medio={null} forma="cuadrada" motivo="producto" />);

    expect(html).toContain("ph-light ph-drop");
    expect(sinEspacios(html)).toContain("aspect-ratio:1/1");
  });

  it("la silueta no tiene animación", () => {
    const html = renderToStaticMarkup(<Silueta forma="paisaje" motivo="foto" />);
    const codigo = readFileSync(join(RAIZ, "src", "basicos", "Silueta.tsx"), "utf8");

    // No es una carga: es un lugar que espera su foto (diseño, sección 6).
    for (const texto of [html, codigo]) {
      expect(texto).not.toMatch(/animation|transition|keyframes|transform|<style|framer-motion|Reveal/i);
    }
  });
});

describe("la silueta en las secciones de catálogo", () => {
  const ajustes = contenidoDeRocio.ajustes;

  it("cada sección de catálogo se dibuja con el fixture sinFotos sin lanzar", () => {
    // Cada tipo con el fixture del molde que lo trajo: las secciones de productos son de perfumes y el resto, de marca personal
    // (H10 del escaneo del molde de perfumerías).
    const sinFotos: Record<string, unknown> = { ...seccionesSinFotosDePerfumes, ...seccionesSinFotos };
    const dibujadas: string[] = [];
    for (const [tipo, variantes] of Object.entries(REGISTRO_DE_CATALOGO)) {
      for (const [variante, Componente] of Object.entries(variantes as Record<string, ComponenteDeSeccion<never>>)) {
        expect(sinFotos[tipo], tipo).toBeDefined();
        const seccion = { ...(sinFotos[tipo] as object), variante };
        expect(() => renderToStaticMarkup(<Componente seccion={seccion as never} ajustes={ajustes} />), `${tipo}.${variante}`).not.toThrow();
        dibujadas.push(`${tipo}.${variante}`);
      }
    }

    expect(dibujadas.length).toBeGreaterThanOrEqual(7);
  });

  it("«Sobre mí» sin foto dibuja la silueta de una persona, en la figura de siempre", () => {
    const FotoAlCostado = REGISTRO_DE_CATALOGO.sobreMi!.fotoAlCostado!;
    const seccion = seccionesSinFotos.sobreMi;
    const html = renderToStaticMarkup(<FotoAlCostado seccion={seccion} ajustes={ajustes} />);

    expect(html).toContain("sobremi-figura");
    expect(html).toMatch(/<div aria-hidden="true"[^>]*aspect-ratio/);
    expect(html).toContain("ph-light ph-user");
    expect(sinEspacios(html)).toContain("aspect-ratio:4/5");
    expect(html).not.toContain("<img");
  });

  it("la foto de «Sobre mí» de Sabrina sale con los mismos atributos que antes: sin loading, sin decoding y sin sizes", () => {
    const FotoAlCostado = REGISTRO_DE_CATALOGO.sobreMi!.fotoAlCostado!;
    const seccion = contenidoDeSabrina.secciones.find((candidata) => candidata.tipo === "sobreMi")!;
    const html = renderToStaticMarkup(<FotoAlCostado seccion={seccion as never} ajustes={contenidoDeSabrina.ajustes} />);

    // Antes de la silueta: `<img src alt style="position:relative;width:100%;height:auto;filter:..."/>`. Hoy el filtro y la
    // posición están en el div que la envuelve; el `<img>` no suma ningún atributo.
    expect(html).toContain('<img src="/assets/hero-1.png" alt="Sabrina Báez" style="width:100%;height:auto"/>');
    expect(html).not.toMatch(/loading=|decoding=|sizes=/);
  });

  it("solo basicos/ dibuja una silueta: ninguna sección la dibuja por su cuenta", () => {
    const fuera = archivosDe(join(RAIZ, "src"), [".ts", ".tsx"]).filter((archivo) => !archivo.startsWith(join(RAIZ, "src", "basicos") + "/"));

    // `Silueta` solo, no `ImagenOSilueta`: las secciones piden la imagen y el básico decide qué dibujar.
    const hallados = fuera.filter((archivo) => /\bSilueta\b|basicos\/Silueta/.test(readFileSync(archivo, "utf8"))).map((archivo) => relative(RAIZ, archivo));
    const dibujan = fuera.filter((archivo) => /<ImagenOSilueta\b/.test(readFileSync(archivo, "utf8"))).map((archivo) => relative(RAIZ, archivo));

    expect(fuera.length).toBeGreaterThan(10);
    expect(hallados).toEqual([]);
    // Las secciones con foto: «Sobre mí»; desde la tarea 12 del molde de marca personal, las dos portadas y las dos galerías; y
    // desde la tarea 8 del molde de perfumerías, el catálogo en sus dos variantes, su ficha y la tarjeta de producto que comparten la
    // grilla y la tira de destacados; y desde la tarea 9, los destacados con protagonista y las promociones en sus dos variantes; la tarea 10 suma la foto del local
    // (`fotoYDatos`: la variante `datos` no dibuja foto, y por eso no figura). La tarea 11 suma la versión estática de la pasarela de
    // productos, que sin póster dibuja la foto del producto del CMS (H10 del escaneo). La tarea 12 suma la versión estática del
    // producto estrella, que hace lo mismo. La tarea 14 suma la portada de cada pieza de los contenidos (`PiezaDeContenido`, que
    // comparten la tira y la cuadrícula). La tarea 9 del rediseño de los sitios suma la pasarela de giros, que sin el material de todos
    // dibuja la fila con las fotos del CMS, la tarea 10 la tarjeta de la vitrina y la tarea 11 su ficha; la tarea 12, los enlaces con foto (la silueta de su figura).
    expect(dibujan.sort()).toEqual([
      "src/catalogo/catalogo/FichaDeProducto.tsx",
      "src/catalogo/catalogo/Lista.tsx",
      "src/catalogo/catalogo/TarjetaDeProducto.tsx",
      "src/catalogo/contenidos/partes.tsx",
      "src/catalogo/destacados/Protagonista.tsx",
      "src/catalogo/enlaces/ConFoto.tsx",
      "src/catalogo/galeria/Mosaico.tsx",
      "src/catalogo/galeria/Tira.tsx",
      "src/catalogo/local/FotoYDatos.tsx",
      "src/catalogo/portada/FotoCompleta.tsx",
      "src/catalogo/portada/RetratoAlCostado.tsx",
      "src/catalogo/promociones/Precios.tsx",
      "src/catalogo/promociones/Vitrina.tsx",
      "src/catalogo/sobreMi/FotoAlCostado.tsx",
      "src/catalogo/vitrina/FichaDeVitrina.tsx",
      "src/catalogo/vitrina/TarjetaDeVitrina.tsx",
      "src/lujo/estrella/SecuenciaEstatica.tsx",
      "src/lujo/pasarela/Giros.tsx",
      "src/lujo/pasarela/PasarelaEstatica.tsx",
    ]);
  });
});
