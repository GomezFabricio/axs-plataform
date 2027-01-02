import type { SeccionDeLocal } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes, seccionesMaximasDePerfumes, seccionesMinimasDePerfumes, seccionesSinFotosDePerfumes } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO } from "../src";

/**
 * El local tal como lo dibuja el servidor (diseño del molde de perfumerías, sección 6.4, y D47): lo que se ve antes de que cargue
 * JavaScript. Sin mapa incrustado: el botón abre el mapa del teléfono.
 */

const AJUSTES = contenidoDeAcosta.ajustes;
const LOCAL = seccionesDeMuestraDePerfumes.local;
const VARIANTES: readonly SeccionDeLocal["variante"][] = ["fotoYDatos", "datos"];

function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

function local(cambios: Partial<SeccionDeLocal> = {}): SeccionDeLocal {
  return { ...structuredClone(LOCAL), ...cambios };
}

function htmlDe(seccion: SeccionDeLocal): string {
  const Componente = REGISTRO_DE_CATALOGO.local![seccion.variante]!;
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={AJUSTES} />);
}

function de(variante: SeccionDeLocal["variante"], cambios: Partial<SeccionDeLocal> = {}): Document {
  return documentoDe(htmlDe(local({ variante, ...cambios })));
}

function estiloDe(elemento: Element): string {
  return (elemento.getAttribute("style") ?? "").replace(/\s+/g, "");
}

describe("las dos variantes del local", () => {
  it.each(VARIANTES)("%s dibuja su ancla, su título, la dirección y la referencia", (variante) => {
    const documento = de(variante);

    expect(documento.querySelector("section")?.getAttribute("id")).toBe("local");
    expect(documento.querySelector("h2")?.textContent).toBe(LOCAL.titulo);
    expect(documento.querySelector("address")?.textContent).toBe(LOCAL.direccion);
    expect(documento.querySelector("[data-referencia]")?.textContent).toBe(LOCAL.referencia);
  });

  it.each(VARIANTES)("%s: el botón abre el mapa en otra pestaña", (variante) => {
    const documento = de(variante);

    const botones = documento.querySelectorAll("a[data-boton-de-accion]");
    expect(botones).toHaveLength(1);
    const mapa = botones[0]!;
    expect(mapa.getAttribute("href")).toBe(LOCAL.boton.accion.tipo === "enlace" ? LOCAL.boton.accion.url : null);
    expect(mapa.getAttribute("target")).toBe("_blank");
    expect(mapa.getAttribute("rel")).toContain("noopener");
    expect(mapa.textContent).toBe(LOCAL.boton.texto);
  });

  it.each(VARIANTES)("%s: no hay ningún iframe ni nada incrustado", (variante) => {
    const html = htmlDe(local({ variante }));

    expect(html).not.toMatch(/<(iframe|embed|object|script)\b/i);
    expect(documentoDe(html).querySelector("iframe, embed, object, script")).toBeNull();
  });

  it.each(VARIANTES)("%s: sin referencia no deja un hueco", (variante) => {
    const documento = de(variante, { referencia: null });

    expect(documento.querySelector("[data-referencia]")).toBeNull();
    // Ningún párrafo ni la dirección queda vacío, y el contenido sigue siendo el mismo menos la referencia.
    for (const elemento of documento.querySelectorAll("p, address, h2")) expect(elemento.textContent?.trim(), elemento.outerHTML).not.toBe("");
    expect(documento.body.textContent).not.toContain(LOCAL.referencia!);
    expect(documento.querySelector("address")?.textContent).toBe(LOCAL.direccion);
    expect(documento.querySelectorAll("tr")).toHaveLength(LOCAL.horarios.length);
  });

  it.each(VARIANTES)("%s: los horarios van en una tabla con encabezados accesibles", (variante) => {
    const documento = de(variante);

    const tablas = documento.querySelectorAll("table");
    expect(tablas).toHaveLength(1);
    const filas = [...tablas[0]!.querySelectorAll("tr")];
    expect(filas).toHaveLength(LOCAL.horarios.length);
    filas.forEach((fila, posicion) => {
      // El día es el encabezado de su fila (un lector de pantalla dice «Sábados, 9 a 13») y las horas, su celda.
      const encabezado = fila.querySelector("th");
      expect(encabezado?.getAttribute("scope"), `fila ${posicion}`).toBe("row");
      expect(encabezado?.textContent).toBe(LOCAL.horarios[posicion]!.dias);
      expect(fila.querySelector("td")?.textContent).toBe(LOCAL.horarios[posicion]!.horas);
    });
    // La tabla se nombra con el título de la sección: sin ningún texto escrito en el componente.
    const nombre = tablas[0]!.getAttribute("aria-labelledby");
    expect(nombre).toBeTruthy();
    expect(documento.getElementById(nombre!)?.tagName).toBe("H2");
  });

  it.each(VARIANTES)("%s: cada uno de los siete horarios del máximo tiene su fila y nada se sale de la pantalla", (variante) => {
    const maximo = seccionesMaximasDePerfumes.local;
    const documento = documentoDe(htmlDe({ ...maximo, variante }));

    expect(maximo.horarios).toHaveLength(7);
    expect(documento.querySelectorAll("tbody tr")).toHaveLength(7);
    // Los topes (dirección de 120, referencia de 80) se parten donde haga falta: ningún texto largo ensancha la página.
    for (const largo of documento.querySelectorAll("address, [data-referencia]")) expect(estiloDe(largo), largo.tagName).toContain("overflow-wrap:anywhere");
  });

  it("debajo de 480 px cada horario pone el día encima de las horas: el máximo no se sale de un celular de 390 px", () => {
    // Revisión final de los moldes: a 390 px, con los textos en su tope, la tabla de dos columnas se salía de la pantalla.
    const hoja = [...htmlDe({ ...seccionesMaximasDePerfumes.local, variante: "datos" }).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]!).join("\n");
    const celular = /@media \(max-width: 479px\)\s*\{([\s\S]*?)\n\}/.exec(hoja);

    expect(celular).not.toBeNull();
    expect(celular![1]).toMatch(/\.local-horarios tr,\s*\.local-horarios th,\s*\.local-horarios td\s*\{[^}]*display:\s*block/);
    expect(celular![1]).toMatch(/\.local-horarios td\s*\{[^}]*text-align:\s*left/);
  });

  it.each(VARIANTES)("%s: el mínimo y sin fotos se dibujan completos", (variante) => {
    for (const contenido of [seccionesMinimasDePerfumes.local, seccionesSinFotosDePerfumes.local]) {
      const documento = documentoDe(htmlDe({ ...contenido, variante }));

      expect(documento.querySelector("h2")?.textContent).toBe(contenido.titulo);
      expect(documento.querySelector("address")?.textContent).toBe(contenido.direccion);
      expect(documento.querySelectorAll("tbody tr")).toHaveLength(contenido.horarios.length);
      expect(documento.querySelectorAll("a[data-boton-de-accion]")).toHaveLength(1);
    }
  });

  it.each(VARIANTES)("%s: lo que busca el visitante se ve sin JavaScript, solo el título entra con Reveal", (variante) => {
    const documento = de(variante);

    for (const dato of documento.querySelectorAll("address, table, a[data-boton-de-accion]")) {
      for (let ancestro: Element | null = dato; ancestro !== null; ancestro = ancestro.parentElement) {
        expect(estiloDe(ancestro), `${variante} ${dato.tagName} dentro de ${ancestro.tagName}`).not.toContain("opacity:0");
      }
    }
    expect(estiloDe(documento.querySelector("h2")!.parentElement!)).toContain("opacity:0");
  });

  it.each(VARIANTES)("%s: el botón es el principal de la paleta, el de los demás (texto sobre el acento)", (variante) => {
    const boton = de(variante).querySelector("a[data-boton-de-accion]")!;

    expect(estiloDe(boton)).toContain("background:var(--acento-texto)");
    expect(estiloDe(boton)).toContain("color:var(--texto-sobre-acento)");
  });
});

describe("el local con foto y datos", () => {
  it("la foto de fotoYDatos llena su caja 3:2", () => {
    const documento = de("fotoYDatos");

    const caja = documento.querySelector("[data-foto]")!;
    expect(caja).not.toBeNull();
    expect(estiloDe(caja)).toContain("aspect-ratio:3/2");
    expect(estiloDe(caja)).toContain("overflow:hidden");
    expect(estiloDe(caja)).toMatch(/border-radius:var\(--radio-lg,\d+px\)/);
    const imagen = caja.querySelector("img")!;
    expect(imagen.getAttribute("src")).toBe(LOCAL.imagen!.url);
    expect(imagen.getAttribute("alt")).toBe(LOCAL.imagen!.textoAlternativo);
    // Recortada para llenar la caja y perezosa: la caja ya tiene su alto, así que no mueve lo que viene abajo.
    expect(estiloDe(imagen)).toContain("object-fit:cover");
    expect(estiloDe(imagen)).toContain("height:100%");
    expect(imagen.getAttribute("loading")).toBe("lazy");
  });

  it("la foto y los datos comparten la fila y la tabla queda junto a la dirección", () => {
    const documento = de("fotoYDatos");

    const foto = documento.querySelector("[data-foto]")!;
    const datos = documento.querySelector("[data-datos]")!;
    expect(datos.querySelector("address")).not.toBeNull();
    expect(datos.querySelector("table")).not.toBeNull();
    expect(datos.querySelector("a[data-boton-de-accion]")).not.toBeNull();
    expect(foto.parentElement).toBe(datos.parentElement);
  });

  it("sin foto (la vista previa) dibuja la silueta de un local en la misma caja 3:2", () => {
    const html = htmlDe(local({ variante: "fotoYDatos", imagen: null }));
    const documento = documentoDe(html);

    const caja = documento.querySelector("[data-foto]")!;
    expect(estiloDe(caja)).toContain("aspect-ratio:3/2");
    expect(caja.querySelector("img")).toBeNull();
    expect(caja.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(html).toContain("ph-light ph-storefront");
  });

  it("un archivo ausente (url vacía) saca la foto entera y los datos siguen", () => {
    const documento = de("fotoYDatos", { imagen: { url: "", textoAlternativo: "" } });

    expect(documento.querySelector("[data-foto]")).toBeNull();
    expect(documento.querySelector("img")).toBeNull();
    expect(documento.querySelector("address")?.textContent).toBe(LOCAL.direccion);
    expect(documento.querySelectorAll("tbody tr")).toHaveLength(LOCAL.horarios.length);
  });
});

describe("el local con solo datos", () => {
  it("con imagen nula en lo publicado no dibuja ninguna silueta ni ninguna foto", () => {
    // El contrato publicado trae `imagen: null` en `datos` (el CMS no la arma en esta variante, D56): el componente nunca puede
    // mostrar una silueta al público por eso.
    const html = htmlDe(local({ variante: "datos", imagen: null }));
    const documento = documentoDe(html);

    expect(html).not.toContain("ph-storefront");
    // La raíz de una silueta es un `<div aria-hidden>`; el ícono del botón, un `<i aria-hidden>`, sí está.
    expect(html).not.toContain("<div aria-hidden");
    expect(documento.querySelector("div[aria-hidden]")).toBeNull();
    expect(html).not.toContain("<img");
    expect(documento.querySelector("[data-foto]")).toBeNull();
    expect(documento.querySelector("address")?.textContent).toBe(LOCAL.direccion);
  });

  it("aunque el contrato traiga una foto, en datos no se dibuja", () => {
    const html = htmlDe(local({ variante: "datos" }));

    expect(LOCAL.imagen).not.toBeNull();
    expect(html).not.toContain("<img");
    expect(html).not.toContain("ph-storefront");
  });

  it("la dirección va grande, en la tipografía de los títulos", () => {
    const direccion = de("datos").querySelector("address")!;

    expect(estiloDe(direccion)).toContain("font-family:var(--fuente-titulos)");
    expect(estiloDe(direccion)).toMatch(/font-size:clamp\(/);
    // La dirección es la protagonista: mayor que el título de la sección.
    const tamano = (elemento: Element) => Number(/clamp\((\d+)px,[^,]+,(\d+)px\)/.exec(estiloDe(elemento))?.[2]);
    expect(tamano(direccion)).toBeGreaterThan(tamano(de("datos").querySelector("h2")!));
  });

  it("los horarios van debajo de la dirección", () => {
    const documento = de("datos");

    const direccion = documento.querySelector("address")!;
    const tabla = documento.querySelector("table")!;
    // 4 es DOCUMENT_POSITION_FOLLOWING: la tabla viene después de la dirección.
    expect(direccion.compareDocumentPosition(tabla) & 4).toBeTruthy();
  });
});

describe("las reglas del diseño", () => {
  it("no hay pills sobre la foto, tarjetas con sombra ni rayas laterales", () => {
    const html = htmlDe(local({ variante: "fotoYDatos" }));

    const caja = documentoDe(html).querySelector("[data-foto]")!;
    // Nada dentro de la caja de la foto más que la foto.
    expect([...caja.children].map((hijo) => hijo.tagName)).toEqual(["IMG"]);
    // Ni la caja de la foto ni la de los datos son tarjetas: sin sombra, y sin una raya de color en un costado.
    for (const elemento of documentoDe(html).querySelectorAll("[data-foto], [data-datos]")) expect(estiloDe(elemento)).not.toContain("box-shadow");
    expect(html).not.toMatch(/border-(left|right):\s*[2-9]/);
  });
});
