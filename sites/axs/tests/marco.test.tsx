import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { archivosDe } from "@axs/secciones/guardias";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { Window } from "happy-dom";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CabeceraDeAxs } from "@/components/CabeceraDeAxs";
import { PieDeAxs } from "@/components/PieDeAxs";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El marco común del sitio de Axs (D61): un layout raíz por grupo de rutas, sin `app/layout.tsx`; la cabecera y el pie llevan siempre
 * el enlace del botón de arrepentimiento (Resolución 424/2020), fuera del hueco que llena el proyecto 7 (D56, D61).
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

// Las familias que se piden a `next/font/google`, con sus opciones: la mira el test de las fuentes prohibidas.
const fuentes = vi.hoisted(() => ({ pedidas: [] as Array<{ familia: string; opciones: { variable: string } }> }));
vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (opciones: { variable: string }) => {
    fuentes.pedidas.push({ familia: "Bricolage_Grotesque", opciones });
    return { variable: `clase-de${opciones.variable}` };
  },
}));
// La hoja de estilos la procesa PostCSS (Tailwind) dentro de Next: acá no hace falta.
vi.mock("@/app/globals.css", () => ({}));

type Pagina = { default: (props: { children?: ReactNode }) => ReactElement };

/** El HTML de un árbol, leído como lo lee un navegador (happy-dom, solo para consultar; los tests corren en node). */
function documentoDe(arbol: ReactElement): Document {
  const { DOMParser } = new Window();
  return new DOMParser().parseFromString(renderToStaticMarkup(arbol), "text/html") as unknown as Document;
}

/** Los enlaces de un documento hacia una dirección. */
function enlacesA(documento: Document, direccion: string): HTMLAnchorElement[] {
  return [...documento.querySelectorAll<HTMLAnchorElement>("a")].filter((enlace) => enlace.getAttribute("href") === direccion);
}

describe("la cabecera", () => {
  it("dibuja lo que recibe en children", () => {
    const documento = documentoDe(
      <CabeceraDeAxs>
        <nav data-hueco="">menú de prueba</nav>
      </CabeceraDeAxs>,
    );

    expect(documento.querySelector("[data-hueco]")?.textContent).toBe("menú de prueba");
  });

  it("enlaza el botón de arrepentimiento aunque no reciba children", () => {
    const enlaces = enlacesA(documentoDe(<CabeceraDeAxs />), RUTA_DEL_ARREPENTIMIENTO);

    expect(enlaces).toHaveLength(1);
    expect(enlaces[0]?.textContent).toBe(TEXTOS_DEL_SITIO.arrepentimiento);
  });

  it("el enlace de arrepentimiento está fuera del hueco: con children el 7 no puede quitarlo", () => {
    const documento = documentoDe(
      <CabeceraDeAxs>
        <nav data-hueco="">menú de prueba</nav>
      </CabeceraDeAxs>,
    );
    const [enlace] = enlacesA(documento, RUTA_DEL_ARREPENTIMIENTO);

    expect(enlace).toBeDefined();
    expect(enlace?.closest("[data-hueco]")).toBeNull();
  });
});

describe("el pie", () => {
  it("enlaza /alta/condiciones y el botón de arrepentimiento aunque no reciba children", () => {
    const documento = documentoDe(<PieDeAxs />);

    expect(enlacesA(documento, "/alta/condiciones")).toHaveLength(1);
    expect(enlacesA(documento, RUTA_DEL_ARREPENTIMIENTO)).toHaveLength(1);
  });

  it("los dos enlaces fijos están fuera del hueco, y el hueco dibuja lo que recibe", () => {
    const documento = documentoDe(
      <PieDeAxs>
        <ul data-hueco="">enlaces de prueba</ul>
      </PieDeAxs>,
    );

    expect(documento.querySelector("[data-hueco]")?.textContent).toBe("enlaces de prueba");
    for (const direccion of ["/alta/condiciones", RUTA_DEL_ARREPENTIMIENTO]) {
      const [enlace] = enlacesA(documento, direccion);
      expect(enlace, direccion).toBeDefined();
      expect(enlace?.closest("[data-hueco]"), direccion).toBeNull();
    }
  });
});

describe("el layout raíz del marco", () => {
  async function layout(): Promise<ReactElement> {
    const modulo = (await import("@/app/(marco)/layout")) as Pagina;
    return modulo.default({ children: <p data-contenido="">contenido de prueba</p> });
  }

  it("el layout pone las dos variables de fuente y las de la paleta en html", async () => {
    const arbol = await layout();
    const props = arbol.props as { lang: string; className: string; style: Record<string, string> };

    expect(arbol.type).toBe("html");
    expect(props.lang).toBe("es-AR");
    expect(props.className).toBe("clase-de--fuente-titulos clase-de--fuente-texto");
    expect(props.style).toEqual(estiloDeLaRaiz(PALETA_DE_AXS));
  });

  it("dibuja la cabecera, el contenido y el pie, con el arrepentimiento en los dos", async () => {
    const documento = documentoDe(await layout());

    expect(documento.querySelector("[data-contenido]")?.textContent).toBe("contenido de prueba");
    expect(documento.querySelector("header")).not.toBeNull();
    expect(documento.querySelector("footer")).not.toBeNull();
    expect(documento.querySelector("header")?.querySelector(`a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)).not.toBeNull();
    expect(documento.querySelector("footer")?.querySelector(`a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)).not.toBeNull();
  });
});

describe("las fuentes", () => {
  it("ninguna fuente prohibida: una sola familia, Bricolage Grotesque, como --fuente-titulos y --fuente-texto", async () => {
    await import("@/lib/fuentes");

    expect(fuentes.pedidas.map(({ familia }) => familia)).toEqual(["Bricolage_Grotesque", "Bricolage_Grotesque"]);
    expect(fuentes.pedidas.map(({ opciones }) => opciones.variable)).toEqual(["--fuente-titulos", "--fuente-texto"]);
  });

  it("ningún archivo del sitio nombra Inter, Fraunces ni Instrument Serif", () => {
    const prohibidas = /\b(?:Inter|Fraunces|Instrument[ _]Serif)\b/;
    const hallados = ["app", "components", "lib"]
      .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx", ".css"]))
      .filter((archivo) => prohibidas.test(readFileSync(archivo, "utf8")))
      .map((archivo) => relative(RAIZ, archivo));

    expect(hallados).toEqual([]);
  });

  it("no hay ninguna fuente de otro servidor: ni @import url ni link a una hoja externa", () => {
    const hallados = ["app", "components", "lib"]
      .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx", ".css"]))
      .filter((archivo) => /@import\s+url\(|fonts\.(?:googleapis|gstatic)\.com/.test(readFileSync(archivo, "utf8")))
      .map((archivo) => relative(RAIZ, archivo));

    expect(hallados).toEqual([]);
  });
});

describe("el 404", () => {
  it("no hay app/layout.tsx y el 404 sale de global-not-found", () => {
    expect(existsSync(join(RAIZ, "app", "layout.tsx"))).toBe(false);
    expect(existsSync(join(RAIZ, "app", "not-found.tsx"))).toBe(false);
    expect(existsSync(join(RAIZ, "app", "global-not-found.tsx"))).toBe(true);
    expect(existsSync(join(RAIZ, "app", "(marco)", "layout.tsx"))).toBe(true);
  });

  it("el 404 responde con su frase, dentro del marco", async () => {
    const modulo = (await import("@/app/global-not-found")) as Pagina;
    const arbol = modulo.default({});
    const documento = documentoDe(arbol);

    expect(arbol.type).toBe("html");
    expect(documento.querySelector("main")?.textContent).toContain(TEXTOS_DEL_SITIO.noEncontrado);
    expect(documento.querySelector("header")?.querySelector(`a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)).not.toBeNull();
    expect(documento.querySelector("footer")?.querySelector(`a[href="/alta/condiciones"]`)).not.toBeNull();
  });
});
