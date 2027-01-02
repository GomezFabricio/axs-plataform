import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { archivosDe } from "@axs/secciones/guardias";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";
import { estadoDelBuild, siElBuildNoEstaListo } from "./soporte/build";
import { RAIZ_DEL_SITIO } from "./soporte/vidriera";

/**
 * Nada de terceros (sección 19 del diseño, D13): ninguna página del build le pide nada a otro origen. Las únicas peticiones van al propio
 * sitio y al CMS (sus fotos y el video del lujo). Se mira el HTML que deja `next build` en `.next/server/app/` (cada página armada al
 * construir) y las hojas de estilos que piden, que pueden traer fuentes o `@import` de otro lado.
 *
 * Necesita un build fresco (`tests/soporte/build.ts`, D123): sin build, o con uno más viejo que el código, se salta con un aviso fuerte, y con
 * `EXIGIR_BUILD_DE_AXS=1` falla. Se corre a mano después de `next build`; el CI no construye el sitio (D8).
 */

const NEXT = join(RAIZ_DEL_SITIO, ".next");
const PAGINAS = join(NEXT, "server", "app");
const BUILD = estadoDelBuild();

/** Las relaciones de `<link>` que no piden nada al cargar la página: dicen dónde está otra cosa (la canónica, otro idioma). */
const LINKS_QUE_NO_PIDEN = new Set(["canonical", "alternate", "author", "license", "next", "prev"]);

/**
 * El origen del CMS con que se construyó: el de `images.remotePatterns` (D42), que el build guarda en `required-server-files.json`. Es el
 * mismo de `NEXT_PUBLIC_URL_DEL_CMS` con que llegan las fotos y el video.
 */
function origenesDelCms(): Set<string> {
  const { config } = JSON.parse(readFileSync(join(NEXT, "required-server-files.json"), "utf8")) as {
    config: { images: { remotePatterns: Array<{ protocol: string; hostname: string; port?: string }> } };
  };
  return new Set(config.images.remotePatterns.map(({ protocol, hostname, port }) => `${protocol}://${hostname}${port ? `:${port}` : ""}`));
}

/** Las direcciones que pide un documento: todo `src` y `srcset` (scripts, imágenes, fuentes del `<picture>`, video, iframes), el póster de un video y el `href` de cada `<link>` que pide algo. */
function pedidosDelHtml(html: string): string[] {
  const { DOMParser } = new Window();
  const documento = new DOMParser().parseFromString(html, "text/html");
  const deUnSrcset = (valor: string) => valor.split(",").map((parte) => parte.trim().split(/\s+/)[0] ?? "").filter((direccion) => direccion !== "");
  const pedidos: string[] = [];
  for (const elemento of documento.querySelectorAll("[src], [srcset], [imagesrcset], video[poster]")) {
    const src = elemento.getAttribute("src");
    if (src) pedidos.push(src);
    for (const atributo of ["srcset", "imagesrcset"]) {
      const valor = elemento.getAttribute(atributo);
      if (valor) pedidos.push(...deUnSrcset(valor));
    }
    const poster = elemento.getAttribute("poster");
    if (poster) pedidos.push(poster);
  }
  for (const link of documento.querySelectorAll("link[href]")) {
    const relaciones = (link.getAttribute("rel") ?? "").toLowerCase().split(/\s+/);
    if (relaciones.every((relacion) => LINKS_QUE_NO_PIDEN.has(relacion))) continue;
    pedidos.push(link.getAttribute("href") ?? "");
  }
  return pedidos;
}

/** Lo que pide una hoja de estilos: cada `url(...)` y cada `@import`. */
function pedidosDeLaHoja(css: string): string[] {
  const urls = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((coincidencia) => coincidencia[2] ?? "");
  const imports = [...css.matchAll(/@import\s+(['"])([^'"]+)\1/g)].map((coincidencia) => coincidencia[2] ?? "");
  return [...urls, ...imports];
}

/** El origen de una dirección, o `null` si es del propio sitio (relativa, `data:` o un ancla). */
function origenAjeno(direccion: string): string | null {
  if (/^(data|blob):/i.test(direccion) || direccion.startsWith("#")) return null;
  if (direccion.startsWith("//")) return new URL(`https:${direccion}`).origin;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(direccion)) return null;
  return new URL(direccion).origin;
}

describe("sin terceros", () => {
  it("el detector ve una dirección de otro origen y deja pasar las del propio sitio", () => {
    const html =
      '<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2"><link rel="canonical" href="https://axs.com.ar/"></head>' +
      '<body><script src="/_next/static/chunks/a.js"></script><img src="/_next/image?url=x" srcset="/a.png 1x, https://cdn.example/b.png 2x">' +
      '<iframe src="https://www.youtube.com/embed/x"></iframe><video poster="https://cms.axs.example/p.webp" src="https://cms.axs.example/v.mp4"></video></body></html>';
    const ajenos = pedidosDelHtml(html).map(origenAjeno).filter((origen) => origen !== null);

    expect(ajenos).toEqual(["https://cdn.example", "https://www.youtube.com", "https://cms.axs.example", "https://cms.axs.example", "https://fonts.googleapis.com"]);
    expect(pedidosDeLaHoja('@import "https://x.example/a.css"; .a { background: url(/_next/static/media/b.woff2) } .b { src: url("https://y.example/c.woff2") }')).toEqual([
      "/_next/static/media/b.woff2",
      "https://y.example/c.woff2",
      "https://x.example/a.css",
    ]);
  });

  siElBuildNoEstaListo(BUILD, "sinTerceros (el HTML del build)");

  describe.skipIf(!BUILD.listo)("en el build", () => {
    const paginas = BUILD.listo ? archivosDe(PAGINAS, [".html"]) : [];

    it("hay páginas armadas que mirar, entre ellas el inicio", () => {
      expect(paginas.map((pagina) => relative(PAGINAS, pagina))).toContain("index.html");
    });

    it("el HTML del build no pide nada de otro origen: solo el propio sitio y el CMS", () => {
      const permitidos = origenesDelCms();
      const ajenos: string[] = [];
      const hojas = new Set<string>();
      for (const pagina of paginas) {
        const html = readFileSync(pagina, "utf8");
        for (const direccion of pedidosDelHtml(html)) {
          const origen = origenAjeno(direccion);
          if (origen !== null && !permitidos.has(origen)) ajenos.push(`${relative(PAGINAS, pagina)}: ${direccion}`);
          if (origen === null && direccion.startsWith("/_next/static/") && direccion.endsWith(".css")) hojas.add(direccion);
        }
      }
      for (const hoja of hojas) {
        for (const direccion of pedidosDeLaHoja(readFileSync(join(NEXT, hoja.replace("/_next/", "")), "utf8"))) {
          const origen = origenAjeno(direccion);
          if (origen !== null && !permitidos.has(origen)) ajenos.push(`${hoja}: ${direccion}`);
        }
      }

      expect(hojas.size).toBeGreaterThan(0);
      expect(ajenos).toEqual([]);
    });
  });
});
