import type { Ajustes, Seccion } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Cabecera, LARGO_MAXIMO_DEL_MENU } from "@/components/Cabecera";

/**
 * La cabecera del sitio (sección 14 del diseño, D30, y la de la maqueta v5 del rediseño): pegada arriba, con el logotipo propio (sin
 * logo cargado, el nombre en la fuente de los títulos con la gota y el descriptor del pie; con logo, la imagen), el menú del molde
 * (`menuDeLaCabecera`, con el título de cada sección: D23 del rediseño) y el botón de la cabecera. Lo que hace sobre la banda de estudio
 * en el navegador se prueba en `cabeceraSobreElEstudio.test.tsx`.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;
const SECCIONES: readonly Seccion[] = contenidoDeDecants.secciones;
const CON_LOGO: Ajustes = {
  ...AJUSTES,
  cabecera: { ...AJUSTES.cabecera, logo: { url: "http://cms.test/media/logo.png", textoAlternativo: "Logo del negocio" } },
};

const dibujar = (ajustes: Ajustes, secciones: readonly Seccion[] = SECCIONES): string => renderToStaticMarkup(<Cabecera ajustes={ajustes} secciones={secciones} />);
/** El HTML sin la hoja de la cabecera, que nombra los atributos en sus selectores. */
const sinHoja = (html: string): string => html.replace(/<style[\s\S]*?<\/style>/g, "");
const sinEtiquetas = (html: string): string => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
/** La hoja de la cabecera, que va en su `<style>`. */
const hojaDe = (html: string): string => /<style[^>]*>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? "";
/** Los enlaces del menú, en orden: a dónde llevan y qué dicen. */
const enlacesDelMenu = (html: string): [string, string][] =>
  [...(/<nav[\s\S]*?<\/nav>/.exec(html)?.[0] ?? "").matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((enlace) => [enlace[1]!, enlace[2]!]);
const sinLaDe = (tipo: Seccion["tipo"]): readonly Seccion[] => SECCIONES.filter((seccion) => seccion.tipo !== tipo);
const tituloDe = (tipo: Seccion["tipo"]): string => (SECCIONES.find((seccion) => seccion.tipo === tipo) as { titulo: string }).titulo;

describe("la cabecera del sitio de decants", () => {
  it("sin logo, escribe el nombre con la gota y el descriptor del pie", () => {
    const html = dibujar(AJUSTES);

    expect(html).not.toContain("<img");
    expect(html).toContain(AJUSTES.nombre);
    expect(html).toMatch(/data-gota=""[^>]*aria-hidden="true"/);
    expect(html).toMatch(/data-descriptor=""[^>]*>[^<]*Perfumes para probar/);
    expect(html).toContain(AJUSTES.pie.descripcion);
    expect(html).toMatch(/data-logotipo=""/);
  });

  it("el logotipo lleva al principio de la página, a la portada", () => {
    expect(dibujar(AJUSTES)).toMatch(/<a [^>]*href="#portada"[^>]*data-logotipo=""/);
    expect(dibujar(CON_LOGO)).toMatch(/<a [^>]*href="#portada"[^>]*data-logotipo=""/);
  });

  it("el nombre va en la fuente de los títulos y en el acento de texto; el descriptor, en la secundaria y en mayúsculas", () => {
    const html = dibujar(AJUSTES);
    const hoja = hojaDe(html);

    expect(html).toMatch(/data-nombre=""/);
    expect(hoja).toMatch(/\[data-nombre\]\s*\{[^}]*font-family:\s*var\(--fuente-titulos\)/);
    expect(hoja).toMatch(/\[data-nombre\]\s*\{[^}]*color:\s*var\(--acento-texto\)/);
    expect(hoja).toMatch(/\[data-gota\]\s*\{[^}]*background:\s*currentColor/);
    expect(hoja).toMatch(/\[data-descriptor\]\s*\{[^}]*color:\s*var\(--texto-secundario\)/);
    expect(hoja).toMatch(/\[data-descriptor\]\s*\{[^}]*text-transform:\s*uppercase/);
  });

  it("el descriptor parte sus líneas balanceadas: a 390 px no deja el punto medio colgando al final de la primera línea", () => {
    expect(hojaDe(dibujar(AJUSTES))).toMatch(/\[data-descriptor\]\s*\{[^}]*text-wrap:\s*balance/);
  });

  it("con logo, dibuja la imagen con su texto alternativo y no el nombre ni la gota", () => {
    const html = sinHoja(dibujar(CON_LOGO));

    expect(html).toContain('src="http://cms.test/media/logo.png"');
    expect(html).toContain('alt="Logo del negocio"');
    expect(html).not.toContain("data-gota");
    expect(html).not.toContain("data-descriptor");
    expect(sinEtiquetas(html)).not.toContain(AJUSTES.nombre);
  });

  it("cambiar el nombre en los ajustes cambia el logotipo", () => {
    const otro = dibujar({ ...AJUSTES, nombre: "Otro Nombre" });

    expect(otro).toContain("Otro Nombre");
    expect(otro).not.toContain(AJUSTES.nombre);
  });

  it("cambiar el descriptor del pie cambia lo que va debajo del nombre", () => {
    const otro = dibujar({ ...AJUSTES, pie: { ...AJUSTES.pie, descripcion: "Una frase del pie" } });

    expect(otro).toMatch(/data-descriptor=""[^>]*>Una frase del pie</);
  });

  it("lleva el botón de la cabecera, con el logo de WhatsApp, y va pegada arriba de la página", () => {
    const html = dibujar(AJUSTES);

    expect(html).toContain("<header");
    expect(html).toContain(AJUSTES.cabecera.boton.texto);
    expect(html).toContain("wa.me/");
    expect(html).toContain("ph-whatsapp-logo");
    expect(hojaDe(html)).toMatch(/\[data-cabecera-decants\]\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0/);
    // Sin la sombra del acento, como el de la maqueta.
    expect(hojaDe(html)).toMatch(/\[data-cabecera-decants\]\s*\{[^}]*--sombra-acento:\s*none/);
  });

  it("mide como mínimo el alto de la hoja (`--alto-minimo-de-cabecera`), no el que escribe al crecer: así puede volver a achicarse", () => {
    const hoja = hojaDe(dibujar(AJUSTES));

    expect(hoja).toMatch(/\[data-cabecera-decants\] \.cabecera-decants-fila\s*\{[^}]*min-height:\s*var\(--alto-minimo-de-cabecera\)/);
    expect(hoja).not.toContain("var(--alto-de-cabecera)");
  });

  it("un nombre largo no se corta con puntos suspensivos ni con overflow: baja de tamaño", () => {
    const largo = dibujar({ ...AJUSTES, nombre: "N".repeat(30) });
    const corto = dibujar(AJUSTES);

    expect(sinHoja(largo)).toMatch(/data-nombre=""[^>]*data-largo=""/);
    expect(sinHoja(corto)).not.toContain("data-largo");
    expect(hojaDe(largo)).toMatch(/\[data-nombre\]\[data-largo\]\s*\{[^}]*font-size:/);
    expect(hojaDe(largo)).not.toContain("ellipsis");
    expect(hojaDe(largo)).not.toMatch(/overflow:\s*(hidden|auto|scroll)/);
  });
});

describe("la cabecera en el celular", () => {
  it("debajo de 480 px el botón se achica hasta la mitad de la fila, pero nunca por debajo de su palabra más larga: «Escribinos» no se sale", () => {
    const angosta = /@media \(max-width: 479px\)\s*\{\s*\[data-cabecera-decants\] \[data-boton-de-accion\]\s*\{([^}]*)\}/.exec(hojaDe(dibujar(AJUSTES)))?.[1] ?? "";

    expect(angosta).toMatch(/max-width:\s*50%/);
    expect(angosta).toMatch(/min-width:\s*min-content/);
  });

  it("debajo de 480 px un nombre largo baja a 16 px, así deja lugar al botón sin ir en tres líneas", () => {
    expect(hojaDe(dibujar(AJUSTES))).toMatch(/@media \(max-width: 479px\)\s*\{[\s\S]*?\[data-cabecera-decants\] \[data-nombre\]\[data-largo\]\s*\{[^}]*font-size:\s*1rem/);
  });
});

describe("el menú de la cabecera", () => {
  it("el menú lleva a catálogo, cómo pedir y preguntas con el título de cada una", () => {
    expect(enlacesDelMenu(dibujar(AJUSTES))).toEqual([
      ["#catalogo", tituloDe("catalogo")],
      ["#comoPedir", tituloDe("decantsComoPedir")],
      ["#faq", tituloDe("faq")],
    ]);
  });

  it("el texto de cada enlace es el título que escribió el cliente: cambiarlo cambia el menú", () => {
    const secciones = SECCIONES.map((seccion) => (seccion.tipo === "catalogo" ? { ...seccion, titulo: "Perfumes" } : seccion));

    expect(enlacesDelMenu(dibujar(AJUSTES, secciones))[0]).toEqual(["#catalogo", "Perfumes"]);
  });

  it("una sección oculta no está en el menú", () => {
    const enlaces = enlacesDelMenu(dibujar(AJUSTES, sinLaDe("faq")));

    expect(enlaces.map(([destino]) => destino)).toEqual(["#catalogo", "#comoPedir"]);
  });

  it("sin ninguna de las tres secciones del menú, la cabecera no lleva menú", () => {
    const secciones = SECCIONES.filter((seccion) => !["catalogo", "decantsComoPedir", "faq"].includes(seccion.tipo));

    expect(dibujar(AJUSTES, secciones)).not.toContain("<nav");
  });

  it("una sección del menú sin título no lleva enlace (no hay texto que mostrar)", () => {
    const secciones = SECCIONES.map((seccion) => (seccion.tipo === "catalogo" ? { ...seccion, titulo: null } : seccion)) as Seccion[];

    expect(enlacesDelMenu(dibujar(AJUSTES, secciones)).map(([destino]) => destino)).toEqual(["#comoPedir", "#faq"]);
  });

  it("un menú que no entra en una línea (títulos largos, que el panel permite) no se dibuja: la cabecera queda como en el celular", () => {
    const conTitulo = (titulo: string) => SECCIONES.map((seccion) => (seccion.tipo === "catalogo" ? { ...seccion, titulo } : seccion));
    const resto = tituloDe("decantsComoPedir").length + tituloDe("faq").length;
    const justo = "P".repeat(LARGO_MAXIMO_DEL_MENU - resto);

    expect(enlacesDelMenu(dibujar(AJUSTES, conTitulo(justo)))).toHaveLength(3);
    expect(dibujar(AJUSTES, conTitulo(`${justo}s`))).not.toContain("<nav");
    // Los de la maqueta y los del sitio de muestra entran.
    expect(["Perfumes", "Cómo pedir", "Preguntas"].join("").length).toBeLessThanOrEqual(LARGO_MAXIMO_DEL_MENU);
    expect(enlacesDelMenu(dibujar(AJUSTES))).toHaveLength(3);
  });

  it("los enlaces del menú no parten su texto en dos líneas", () => {
    expect(hojaDe(dibujar(AJUSTES))).toMatch(/\[data-cabecera-decants\] nav a\s*\{[^}]*white-space:\s*nowrap/);
  });

  it("el menú sigue el orden del molde, no el de la página", () => {
    const alReves = [...SECCIONES].reverse();

    expect(enlacesDelMenu(dibujar(AJUSTES, alReves)).map(([destino]) => destino)).toEqual(["#catalogo", "#comoPedir", "#faq"]);
  });

  it("en el celular el menú no se ve (la maqueta v5 lo deja para la pantalla ancha)", () => {
    expect(hojaDe(dibujar(AJUSTES))).toMatch(/@media \(max-width: 899px\)\s*\{[\s\S]*?\[data-cabecera-decants\] nav\s*\{[^}]*display:\s*none/);
  });
});

describe("la cabecera sobre la banda de estudio", () => {
  const hoja = hojaDe(dibujar(AJUSTES));
  const sobreElEstudio = [...hoja.matchAll(/html\[data-sobre-estudio\] \[data-cabecera-decants\]\s*\{([^}]*)\}/g)].map((regla) => regla[1]!).join("\n");

  it("toma el color del estudio: el fondo, el texto claro y el botón invertido con el texto en --estudio, nunca en --acento (M3)", () => {
    expect(sobreElEstudio).toMatch(/--acento-texto:\s*var\(--texto-sobre-estudio\)/);
    expect(sobreElEstudio).toMatch(/--texto-sobre-acento:\s*var\(--estudio\)/);
    expect(sobreElEstudio).toMatch(/--texto-secundario:\s*var\(--texto-sobre-estudio-secundario\)/);
    expect(sobreElEstudio).not.toMatch(/var\(--acento\)/);
    expect(hoja).toMatch(/html\[data-sobre-estudio\] \[data-cabecera-decants\]::after\s*\{[^}]*opacity:\s*1/);
    expect(hoja).toMatch(/\[data-cabecera-decants\]::after\s*\{[^}]*background:\s*var\(--estudio\)/);
  });

  it("el cambio es de color, sin movimiento: solo transiciona la opacidad y los colores", () => {
    const transiciones = [...hoja.matchAll(/transition:\s*([^;]+);/g)].map((transicion) => transicion[1]!);

    expect(transiciones.length).toBeGreaterThan(0);
    for (const transicion of transiciones) {
      // Las comas de adentro de una curva (`cubic-bezier(…)`) no separan transiciones.
      for (const propiedad of transicion.split(/,(?![^(]*\))/).map((parte) => parte.trim().split(/\s+/)[0]!)) {
        expect(["opacity", "color", "background-color"], transicion).toContain(propiedad);
      }
    }
  });
});
