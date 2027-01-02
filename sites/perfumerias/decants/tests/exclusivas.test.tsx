// @vitest-environment happy-dom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { anclaDe, MAXIMO_DE_COMBOS, type Ajustes, type Seccion, type SeccionDe } from "@axs/cms-client";
import {
  contenidoDeDecants,
  seccionesDeMuestraDeDecants,
  seccionesMaximasDeDecants,
  seccionesMinimasDeDecants,
  seccionesSinFotosDeDecants,
} from "@axs/cms-client/fixtures";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_DECANTS_EXCLUSIVAS } from "@/components/exclusivas";

/**
 * Las tres secciones propias del sitio de decants (sección 8 del diseño): «Qué es un decant» (dos variantes), «Cómo pedir» y
 * «Combos». Se dibujan con los fixtures del paquete y se miran en un DOM de mentira: lo que se afirma es lo que el visitante ve y
 * lo que decide el diseño, no el nombre de una clase.
 */

const AJUSTES: Ajustes = contenidoDeDecants.ajustes;
const WHATSAPP = AJUSTES.datosDeContacto.whatsapp;

type Tipo = "decantsQueEs" | "decantsComoPedir" | "decantsCombos";

function componenteDe(tipo: Tipo, variante: string) {
  const componente = (REGISTRO_DE_DECANTS_EXCLUSIVAS as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
  expect(componente, `${tipo}.${variante} tiene componente`).toBeTypeOf("function");
  return componente as (props: { seccion: Seccion; ajustes: Ajustes }) => React.ReactNode;
}

/** Dibuja la sección con su componente del registro y deja el resultado en `document.body`. */
function dibujar(seccion: Seccion, ajustes: Ajustes = AJUSTES): { html: string; raiz: Element } {
  const html = renderToStaticMarkup(createElement(componenteDe(seccion.tipo as Tipo, seccion.variante), { seccion, ajustes }));
  document.body.innerHTML = html;
  return { html, raiz: document.body };
}

function texto(elemento: Element | null): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Todas las hojas que la sección sube al `<head>` (la suya y la del botón), una detrás de otra. */
function hojaDe(html: string): string {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((hoja) => hoja[1]).join("\n");
}

/** El cuerpo de la regla de CSS de ese selector en la hoja (sin la consulta de medios que la envuelva): lo que se afirma es una propiedad, no el formato. */
function reglaDe(hoja: string, selector: string): string {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [...hoja.matchAll(new RegExp(`(?:^|[}\\s])${escapado}\\s*\\{([^}]*)\\}`, "g"))].map((regla) => regla[1]).join(" ");
}

/** La hoja sin los bloques `@media` ni `@supports` (con lo que hay adentro): lo que vale siempre, en cualquier pantalla. */
function sinCondiciones(hoja: string): string {
  let salida = "";
  let nivel = 0;
  let adentro = false;
  for (let i = 0; i < hoja.length; i += 1) {
    const caracter = hoja[i]!;
    if (nivel === 0 && !adentro && hoja.startsWith("@media", i)) adentro = true;
    if (nivel === 0 && !adentro && hoja.startsWith("@supports", i)) adentro = true;
    if (caracter === "{") nivel += adentro ? 1 : 0;
    if (!adentro) salida += caracter;
    if (caracter === "}" && adentro) {
      nivel -= 1;
      if (nivel === 0) adentro = false;
    }
  }
  return salida;
}

function propios<T extends Element>(lista: NodeListOf<T>): T[] {
  return [...lista];
}

const QUE_ES = seccionesDeMuestraDeDecants.decantsQueEs;
const DEFINICION: SeccionDe<"decantsQueEs"> = { ...QUE_ES, variante: "definicion", imagen: null };
const COMO_PEDIR = seccionesDeMuestraDeDecants.decantsComoPedir;
const COMBOS = seccionesDeMuestraDeDecants.decantsCombos;

describe("«Qué es un decant»", () => {
  it("definicion sigue sin foto y centra la explicación en una columna angosta", () => {
    // Aunque el contrato trajera una foto, esta variante no la dibuja: es la que sale sin fotos reales.
    const { raiz } = dibujar({ ...DEFINICION, imagen: QUE_ES.imagen });
    const explicacion = raiz.querySelector<HTMLElement>("[data-explicacion]");

    expect(raiz.querySelector("img")).toBeNull();
    expect(raiz.querySelector("figure")).toBeNull();
    expect(texto(explicacion)).toBe(QUE_ES.explicacion);
    expect(explicacion?.style.textAlign).toBe("center");
    const ancho = /^(\d+)ch$/.exec(explicacion?.style.maxWidth ?? "");
    expect(ancho, "el ancho de la columna está en caracteres").not.toBeNull();
    expect(Number(ancho![1])).toBeGreaterThanOrEqual(26);
    expect(Number(ancho![1])).toBeLessThanOrEqual(36);
    expect(explicacion?.style.fontFamily).toBe("var(--fuente-titulos)");
  });

  it("fotoYExplicacion pone el texto a la izquierda y la foto 4:5 a la derecha; en el celular, la foto arriba; el texto va primero en el documento", () => {
    const { html, raiz } = dibujar(QUE_ES);
    const foto = raiz.querySelector("img");
    const caja = foto?.closest<HTMLElement>("[data-foto]");
    const titulo = raiz.querySelector("h2")!;
    const explicacion = raiz.querySelector("[data-explicacion]")!;
    const despues = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const hoja = hojaDe(html);

    expect(foto?.getAttribute("src")).toBe(QUE_ES.imagen?.url);
    expect(foto?.getAttribute("alt")).toBe(QUE_ES.imagen?.textoAlternativo);
    expect(reglaDe(hoja, ".que-es-caja").replace(/\s/g, "")).toContain("aspect-ratio:4/5");
    expect(caja?.className).toBe("que-es-caja");
    // «decant» se explica la primera vez que aparece: ni la foto ni su `alt` se leen antes que el título y la explicación.
    expect(despues(titulo, explicacion)).toBe(true);
    expect(despues(explicacion, foto!)).toBe(true);
    // En escritorio, dos columnas (el texto 6 partes y la foto 5) con el texto a la izquierda: la foto no cambia de lugar con `order`.
    expect(reglaDe(hoja, ".que-es-con-foto")).toMatch(/grid-template-columns:\s*minmax\(0,\s*6fr\)\s*minmax\(0,\s*5fr\)/);
    expect(reglaDe(sinCondiciones(hoja), ".que-es-foto")).not.toMatch(/order/);
    // Debajo de 900 px, una sola columna con la foto arriba.
    const celular = /@media \(max-width: 899px\)\s*\{([\s\S]*?)\n\}\n@media/.exec(hoja)?.[1] ?? "";
    expect(celular).toMatch(/\.que-es-con-foto\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(celular).toMatch(/\.que-es-foto\s*\{[^}]*order:\s*-1/);
  });

  it("las medidas se dibujan en su orden y sin medidas no hay lista", () => {
    for (const variante of ["fotoYExplicacion", "definicion"] as const) {
      const { raiz } = dibujar({ ...QUE_ES, variante });
      const lista = raiz.querySelector("dl");
      const medidas = propios(raiz.querySelectorAll<HTMLElement>("dl > div"));

      expect(lista, variante).not.toBeNull();
      expect(medidas.map((medida) => texto(medida.querySelector("dt"))), variante).toEqual(QUE_ES.medidas.map((medida) => medida.cifra));
      expect(medidas.map((medida) => texto(medida.querySelector("dd"))), variante).toEqual(QUE_ES.medidas.map((medida) => medida.rotulo));
      // La cifra es una cifra del sitio (`data-cifra`, angosta y gruesa) y la lista va entre la explicación y la línea del frasco.
      expect(medidas.every((medida) => medida.querySelector("dt")?.hasAttribute("data-cifra")), variante).toBe(true);
      expect(raiz.querySelector("[data-explicacion]")?.nextElementSibling, variante).toBe(lista);
      expect(lista?.nextElementSibling?.hasAttribute("data-frasco"), variante).toBe(true);

      for (const sin of [[], [QUE_ES.medidas[0]!]]) {
        const { raiz: otra } = dibujar({ ...QUE_ES, variante, medidas: sin });
        expect(otra.querySelectorAll("dl > div"), `${variante} con ${sin.length}`).toHaveLength(sin.length);
        if (sin.length === 0) expect(otra.querySelector("dl"), variante).toBeNull();
      }
    }
  });

  it("en la variante centrada, el filete de las medidas no es más ancho que la columna de lectura", () => {
    const { html } = dibujar(DEFINICION);

    expect(reglaDe(hojaDe(html), "[data-centrado] .que-es-medidas")).toMatch(/max-width:\s*680px/);
    expect(reglaDe(hojaDe(html), ".que-es-sin-foto")).toMatch(/max-width:\s*680px/);
  });

  it("la medida del frasco cerrado (la tercera) va aparte, en otro color; las de los decants no", () => {
    const { html, raiz } = dibujar(QUE_ES);
    const medidas = propios(raiz.querySelectorAll("dl > div"));
    const hoja = hojaDe(html);

    expect(medidas.map((medida) => medida.hasAttribute("data-medida-frasco"))).toEqual([false, false, true]);
    expect(reglaDe(hoja, ".que-es-medida dt")).toContain("var(--acento-texto)");
    expect(reglaDe(hoja, ".que-es-medida[data-medida-frasco] dt")).toContain("var(--texto-secundario)");
    // Con solo las dos de los decants, ninguna es la del frasco.
    const dos = dibujar({ ...QUE_ES, medidas: QUE_ES.medidas.slice(0, 2) }).raiz;
    expect(dos.querySelector("[data-medida-frasco]")).toBeNull();
  });

  it("la foto se acerca al entrar con view() y se ve quieta y entera donde no hay líneas de tiempo o con menos movimiento", () => {
    const { html, raiz } = dibujar(QUE_ES);
    const hoja = hojaDe(html);
    const imagen = raiz.querySelector("img")!;

    expect(imagen.classList.contains("que-es-imagen")).toBe(true);
    expect(imagen.getAttribute("loading")).toBe("lazy");
    // La animación vive dentro de la consulta de quien no pidió menos movimiento y de `@supports`; fuera de ellas no hay `animation`.
    const animada = /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*@supports \(\(animation-timeline: view\(\)\) and \(animation-range: entry\)\)\s*\{([\s\S]*?)\n  \}\n\}/.exec(hoja)?.[1] ?? "";
    expect(animada).toMatch(/animation-timeline:\s*view\(\)/);
    expect(animada).toMatch(/animation-range:\s*entry 0% cover 45%/);
    expect(sinCondiciones(hoja)).not.toMatch(/animation/);
    // Con menos movimiento pedido, sin animación. Solo cambia `scale`: nada de layout.
    expect(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.que-es-imagen\s*\{\s*animation:\s*none/.test(hoja)).toBe(true);
    const cuadros = /@keyframes que-es-acercar\s*\{([\s\S]*?)\n\}/.exec(hoja)?.[1] ?? "";
    expect(cuadros.replace(/\s/g, "")).toBe("from{scale:1.12;}");
  });

  it("ningún ancestro de la foto recorta con overflow hidden, auto o scroll: la caja recorta con clip, así view() mide la foto y no la caja", () => {
    const { html, raiz } = dibujar(QUE_ES);
    const hoja = hojaDe(html);
    const caja = raiz.querySelector<HTMLElement>("[data-foto]")!;

    expect(reglaDe(hoja, ".que-es-caja")).toMatch(/overflow:\s*clip/);
    expect(hoja).not.toMatch(/overflow(-[xy])?:\s*(hidden|auto|scroll)/);
    for (let elemento: HTMLElement | null = caja; elemento !== null && elemento !== document.body; elemento = elemento.parentElement) {
      expect(elemento.style.overflow, elemento.tagName).not.toMatch(/hidden|auto|scroll/);
    }
  });

  it("la sección no escribe la leyenda de las ilustrativas: ni en decants (sus dos textos vacíos) ni en un sitio que los escribió", () => {
    const conLosTextos: Ajustes = { ...AJUSTES, textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella." } };
    const sinLeyenda = { ...QUE_ES, leyenda: null };

    expect(AJUSTES.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    for (const ajustes of [AJUSTES, conLosTextos]) {
      // La foto de una sección no trae la marca de ilustrativa en el contrato (la regla de publicación decide dónde se acepta), así que la
      // sección no tiene qué leyenda escribir: con o sin el texto del sitio, no hay leyenda ni su detalle.
      const { html, raiz } = dibujar(sinLeyenda, ajustes);
      expect(raiz.querySelector("img")).not.toBeNull();
      expect(raiz.querySelector("[data-leyenda-ilustrativa]")).toBeNull();
      expect(raiz.querySelector("figcaption")).toBeNull();
      expect(html).not.toContain(conLosTextos.textosDeFotos.ilustrativa);
      expect(html).not.toContain(conLosTextos.textosDeFotos.ilustrativaDetalle);
    }
  });

  it("el botón es de borde (secundario) y sin sombra, y se llena al pasar el puntero solo donde hay puntero", () => {
    const { html, raiz } = dibujar(QUE_ES);
    const boton = raiz.querySelector<HTMLElement>("[data-boton-de-accion]")!;
    const hoja = hojaDe(html);

    expect(boton.getAttribute("style")).toContain("border:1px solid var(--boton-secundario-borde)");
    expect(boton.querySelector("i")).toBeNull();
    expect(reglaDe(hoja, ".que-es-boton")).toMatch(/--boton-secundario-borde:\s*var\(--acento-texto\)/);
    expect(reglaDe(hoja, ".que-es-boton")).toMatch(/--sombra-acento:\s*none/);
    expect(/@media \(hover: hover\)\s*\{\s*\.que-es-boton:hover\s*\{[^}]*--boton-secundario-fondo:\s*var\(--acento-texto\)/.test(hoja)).toBe(true);
  });

  it("la leyenda va debajo de la foto, fuera de su caja, y sin leyenda no queda un epígrafe vacío", () => {
    const { raiz } = dibujar(QUE_ES);
    const leyenda = raiz.querySelector("figcaption");

    expect(texto(leyenda)).toBe(QUE_ES.leyenda);
    expect(raiz.querySelector("[data-foto]")?.contains(leyenda)).toBe(false);
    expect(leyenda?.previousElementSibling?.hasAttribute("data-foto")).toBe(true);

    const sin = dibujar({ ...QUE_ES, leyenda: null });
    expect(sin.raiz.querySelector("figcaption")).toBeNull();
    expect(dibujar({ ...QUE_ES, leyenda: "  " }).raiz.querySelector("figcaption")).toBeNull();
  });

  it("sin la línea del frasco no deja hueco", () => {
    for (const variante of ["fotoYExplicacion", "definicion"] as const) {
      const con = dibujar({ ...QUE_ES, variante, frasco: "Si te gustó, también vendemos el frasco cerrado." });
      expect(texto(con.raiz.querySelector("[data-frasco]")), variante).toBe("Si te gustó, también vendemos el frasco cerrado.");

      for (const vacio of [null, "", "   "]) {
        const { raiz } = dibujar({ ...QUE_ES, variante, frasco: vacio });
        const medidas = raiz.querySelector("dl")!;
        expect(raiz.querySelector("[data-frasco]"), `${variante} con ${JSON.stringify(vacio)}`).toBeNull();
        // Lo que sigue a las medidas es el botón, sin un párrafo ni un espacio vacío en el medio.
        expect(medidas.nextElementSibling?.hasAttribute("data-boton-de-accion") || medidas.nextElementSibling?.querySelector("[data-boton-de-accion]")).toBeTruthy();
      }
    }
  });

  it("el botón es el del contrato, hacia el catálogo, y sin botón no se dibuja ninguno", () => {
    const { raiz } = dibujar(QUE_ES);
    const boton = raiz.querySelector<HTMLAnchorElement>("[data-boton-de-accion]");

    expect(texto(boton)).toBe(QUE_ES.boton?.texto);
    expect(boton?.getAttribute("href")).toBe("#catalogo");
    expect(dibujar({ ...QUE_ES, boton: null }).raiz.querySelector("[data-boton-de-accion]")).toBeNull();
    expect(dibujar({ ...DEFINICION, boton: null }).raiz.querySelector("[data-boton-de-accion]")).toBeNull();
  });

  it("sin foto en fotoYExplicacion dibuja la silueta (vista previa), y un archivo que ya no está saca la figura entera", () => {
    const silueta = dibujar(seccionesSinFotosDeDecants.decantsQueEs);
    expect(silueta.raiz.querySelector("[data-foto]")).not.toBeNull();
    expect(silueta.raiz.querySelector("img")).toBeNull();

    const sinArchivo = dibujar({ ...QUE_ES, imagen: { ...QUE_ES.imagen!, url: "" } });
    expect(sinArchivo.raiz.querySelector("figure")).toBeNull();
    expect(texto(sinArchivo.raiz.querySelector("[data-explicacion]"))).toBe(QUE_ES.explicacion);
  });

  it("el título es el encabezado de la sección y lo nombra", () => {
    for (const seccion of [QUE_ES, DEFINICION]) {
      const { raiz } = dibujar(seccion);
      const titulo = raiz.querySelector("h2");

      expect(texto(titulo)).toBe(QUE_ES.titulo);
      expect(raiz.querySelector("section")?.getAttribute("aria-labelledby")).toBe(titulo?.id);
    }
  });

  it("con el contenido mínimo y el máximo se dibuja entero, con el texto del contrato", () => {
    const minima = dibujar(seccionesMinimasDeDecants.decantsQueEs);
    expect(texto(minima.raiz.querySelector("[data-explicacion]"))).toBe(seccionesMinimasDeDecants.decantsQueEs.explicacion);
    expect(minima.raiz.querySelector("[data-frasco]")).toBeNull();

    const maxima = dibujar(seccionesMaximasDeDecants.decantsQueEs);
    expect(texto(maxima.raiz.querySelector("h2"))).toBe(seccionesMaximasDeDecants.decantsQueEs.titulo);
    expect(texto(maxima.raiz.querySelector("[data-frasco]"))).toBe(seccionesMaximasDeDecants.decantsQueEs.frasco);
  });
});

describe("«Cómo pedir»", () => {
  it("cómo pedir dibuja los tres pasos numerados, en orden, con la cifra del sitio", () => {
    const { raiz } = dibujar(COMO_PEDIR);
    const pasos = propios(raiz.querySelectorAll("[data-paso]"));

    expect(pasos).toHaveLength(3);
    pasos.forEach((paso, posicion) => {
      const numero = paso.querySelector<HTMLElement>("[data-numero]");
      expect(texto(numero)).toBe(String(posicion + 1));
      expect(numero?.hasAttribute("data-cifra")).toBe(true);
      expect(texto(paso.querySelector("h3"))).toBe(COMO_PEDIR.pasos[posicion]!.titulo);
      expect(texto(paso.querySelector("p"))).toBe(COMO_PEDIR.pasos[posicion]!.texto);
    });
    // Una lista ordenada: el lector de pantalla lee «uno de tres», y el número dibujado no se repite.
    expect(raiz.querySelector("ol")?.getAttribute("role")).toBe("list");
    expect(raiz.querySelector("[data-numero]")?.getAttribute("aria-hidden")).toBe("true");
    expect(texto(raiz.querySelector("h2"))).toBe(COMO_PEDIR.titulo);
    expect(raiz.querySelector("section")?.getAttribute("aria-labelledby")).toBe(raiz.querySelector("h2")?.id);
  });

  it("los pasos no son tarjetas: sin fondo, sombra ni radio, unidos por un filete fino que los números tapan", () => {
    const { html, raiz } = dibujar(COMO_PEDIR);
    const hoja = hojaDe(html);

    for (const paso of propios(raiz.querySelectorAll<HTMLElement>("[data-paso]"))) {
      expect(`${paso.getAttribute("style") ?? ""} ${paso.parentElement?.getAttribute("style") ?? ""}`).not.toMatch(/background|box-shadow|border-radius/);
    }
    expect(reglaDe(hoja, ".como-pedir-paso")).not.toMatch(/background|box-shadow|border-radius/);
    expect(hoja).not.toMatch(/box-shadow|border-radius/);
    // El filete: una línea de 1 px que cruza los tres pasos (en horizontal desde 900 px, en vertical al costado debajo) y que el número
    // tapa con el fondo de la página: el único fondo de la sección.
    expect(reglaDe(hoja, ".como-pedir-pasos::before")).toMatch(/border-top:\s*1px solid var\(--borde\)/);
    expect(/@media \(max-width: 899px\)[\s\S]*\.como-pedir-pasos::before\s*\{[^}]*border-left:\s*1px solid var\(--borde\)/.test(hoja)).toBe(true);
    expect(reglaDe(hoja, ".como-pedir-numero")).toMatch(/background:\s*var\(--fondo\)/);
    expect([...hoja.matchAll(/background:/g)]).toHaveLength(1);
    // La sección se apoya en un filete arriba, como en la maqueta.
    expect(reglaDe(hoja, ".como-pedir")).toMatch(/border-top:\s*1px solid var\(--borde\)/);
  });

  it("cada paso sube al entrar con view(); sin la línea de tiempo o con menos movimiento está quieto, y sin JavaScript se ve entero", () => {
    const { html, raiz } = dibujar(COMO_PEDIR);
    const hoja = hojaDe(html);
    const animada = /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*@supports \(\(animation-timeline: view\(\)\) and \(animation-range: entry\)\)\s*\{([\s\S]*?)\n  \}\n\}/.exec(hoja)?.[1] ?? "";

    expect(animada).toMatch(/\.como-pedir-paso\s*\{[^}]*animation-timeline:\s*view\(\)/);
    expect(sinCondiciones(hoja)).not.toMatch(/animation/);
    expect(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.como-pedir-paso\s*\{\s*animation:\s*none/.test(hoja)).toBe(true);
    // Solo `opacity` y `translate`.
    const cuadros = /@keyframes como-pedir-subir\s*\{([\s\S]*?)\n\}/.exec(hoja)?.[1] ?? "";
    expect([...cuadros.matchAll(/([a-z-]+):/g)].map((propiedad) => propiedad[1]).filter((propiedad) => propiedad !== "from")).toEqual(["opacity", "translate"]);
    // Nada arranca invisible en el HTML: la entrada es de CSS, no de una librería que hay que hidratar.
    expect(raiz.querySelectorAll("[style*=opacity]")).toHaveLength(0);
  });

  it("sin medios de pago ni zona no dibuja esa fila; con uno solo, solo ese; con los dos, cada uno con su rótulo", () => {
    const ninguno = dibujar({ ...COMO_PEDIR, mediosDePago: null, zonaDeEntrega: null }).raiz;
    expect(ninguno.querySelector("dl")).toBeNull();
    expect(ninguno.textContent).not.toContain(COMO_PEDIR.textos.mediosDePago);
    expect(ninguno.textContent).not.toContain(COMO_PEDIR.textos.zonaDeEntrega);
    // Un texto en blanco es como no tenerlo.
    expect(dibujar({ ...COMO_PEDIR, mediosDePago: "  ", zonaDeEntrega: "" }).raiz.querySelector("dl")).toBeNull();

    const soloPago = dibujar({ ...COMO_PEDIR, zonaDeEntrega: null }).raiz;
    expect(propios(soloPago.querySelectorAll("dt")).map(texto)).toEqual([COMO_PEDIR.textos.mediosDePago]);
    expect(propios(soloPago.querySelectorAll("dd")).map(texto)).toEqual([COMO_PEDIR.mediosDePago]);

    const soloZona = dibujar({ ...COMO_PEDIR, mediosDePago: null }).raiz;
    expect(propios(soloZona.querySelectorAll("dt")).map(texto)).toEqual([COMO_PEDIR.textos.zonaDeEntrega]);
    expect(propios(soloZona.querySelectorAll("dd")).map(texto)).toEqual([COMO_PEDIR.zonaDeEntrega]);

    const ambos = dibujar(COMO_PEDIR).raiz;
    expect(propios(ambos.querySelectorAll("dt")).map(texto)).toEqual([COMO_PEDIR.textos.mediosDePago, COMO_PEDIR.textos.zonaDeEntrega]);
    expect(propios(ambos.querySelectorAll("dd")).map(texto)).toEqual([COMO_PEDIR.mediosDePago, COMO_PEDIR.zonaDeEntrega]);
  });

  it("el botón es el del contrato (WhatsApp, con el número del sitio), lleno y con el logo de WhatsApp, y sin botón no se dibuja", () => {
    const { html, raiz } = dibujar(COMO_PEDIR);
    const boton = raiz.querySelector<HTMLAnchorElement>("[data-boton-de-accion]");

    expect(texto(boton)).toBe(COMO_PEDIR.boton?.texto);
    expect(boton?.getAttribute("href")).toBe(`https://wa.me/${WHATSAPP}`);
    expect(boton?.style.background).toBe("var(--acento-texto)");
    expect(boton?.querySelectorAll("i.ph-whatsapp-logo")).toHaveLength(1);
    expect(reglaDe(hojaDe(html), ".como-pedir-boton")).toMatch(/--sombra-acento:\s*none/);
    // El logo es de la acción de WhatsApp: un botón que lleva a una sección no lleva ícono.
    const aLaSeccion = dibujar({ ...COMO_PEDIR, boton: { texto: "Ver los perfumes", accion: { tipo: "seccion", destino: "catalogo" } } }).raiz;
    expect(aLaSeccion.querySelector("[data-boton-de-accion]")?.querySelector("i")).toBeNull();
    expect(dibujar({ ...COMO_PEDIR, boton: null }).raiz.querySelector("[data-boton-de-accion]")).toBeNull();
  });

  it("con los textos al tope y con los mínimos se dibuja entera", () => {
    const maxima = seccionesMaximasDeDecants.decantsComoPedir;
    const { raiz } = dibujar(maxima);
    expect(propios(raiz.querySelectorAll("h3")).map(texto)).toEqual(maxima.pasos.map((paso) => paso.titulo));

    const minima = dibujar(seccionesMinimasDeDecants.decantsComoPedir).raiz;
    expect(minima.querySelectorAll("[data-paso]")).toHaveLength(3);
    expect(minima.querySelector("dl")).toBeNull();
    expect(minima.querySelector("[data-boton-de-accion]")).toBeNull();
  });
});

describe("«Combos»", () => {
  it("dibuja el primero grande y los demás en filas, nunca tres tarjetas iguales", () => {
    const maxima = seccionesMaximasDeDecants.decantsCombos;
    const { html, raiz } = dibujar(maxima);
    const principal = propios(raiz.querySelectorAll<HTMLElement>("[data-combo-principal]"));
    const filas = propios(raiz.querySelectorAll<HTMLElement>("[data-combo-fila]"));

    expect(maxima.combos).toHaveLength(MAXIMO_DE_COMBOS);
    expect(principal).toHaveLength(1);
    expect(texto(principal[0]!.querySelector("h3"))).toBe(maxima.combos[0]!.nombre);
    expect(filas.map((fila) => texto(fila.querySelector("h3")))).toEqual(maxima.combos.slice(1).map((combo) => combo.nombre));
    // Las filas son items de una lista y no están dentro del panel grande.
    expect(filas.every((fila) => fila.tagName === "LI" && fila.parentElement?.tagName === "UL")).toBe(true);
    expect(filas.some((fila) => principal[0]!.contains(fila))).toBe(false);
    // Ninguna fila es una tarjeta: sin fondo, sin sombra ni radio, y la lista no es una grilla de columnas iguales.
    for (const fila of filas) expect(fila.getAttribute("style") ?? "").not.toMatch(/background|box-shadow|border-radius/);
    expect(raiz.querySelector("[data-combo-filas]")?.getAttribute("style") ?? "").not.toMatch(/grid|flex-direction:\s*row/);
    expect(html).not.toMatch(/repeat\(\s*3/);
  });

  it("con un solo combo no hay lista de filas, con dos hay una fila", () => {
    expect(dibujar({ ...COMBOS, combos: [COMBOS.combos[0]!] }).raiz.querySelector("[data-combo-filas]")).toBeNull();
    expect(dibujar(COMBOS).raiz.querySelectorAll("[data-combo-fila]")).toHaveLength(1);
  });

  it("el primero lista sus tres perfumes con su casa y su precio", () => {
    const combo = COMBOS.combos[0]!;
    const principal = dibujar(COMBOS).raiz.querySelector("[data-combo-principal]")!;
    const perfumes = propios(principal.querySelectorAll("[data-perfume]"));

    expect(perfumes.map(texto)).toEqual(combo.productos.map((producto) => `${producto.nombre} ${producto.casa}`));
    expect(principal.querySelector("[data-precio-monto]")?.textContent).toMatch(/26\.500/);
  });

  it("cada fila nombra sus perfumes en una frase y lleva su precio", () => {
    const combo = COMBOS.combos[1]!;
    const fila = dibujar(COMBOS).raiz.querySelector("[data-combo-fila]")!;
    const nombres = combo.productos.map((producto) => producto.nombre);

    expect(texto(fila.querySelector("[data-perfumes]"))).toBe(new Intl.ListFormat("es-AR", { type: "conjunction" }).format(nombres));
    // El de «Noches de invierno» está en promoción: el precio anterior tachado y el vigente, sin porcentaje.
    expect(fila.querySelector("del")?.textContent).toMatch(/38\.900/);
    expect(fila.querySelector("ins")?.textContent).toMatch(/34\.900/);
    expect(fila.textContent).not.toContain("%");
  });

  it("sin foto, la ocasión va en la fuente de títulos; con foto, el nombre", () => {
    const sinFoto = dibujar({ ...COMBOS, combos: [{ ...COMBOS.combos[0]!, imagen: null }] }).raiz.querySelector<HTMLElement>("[data-combo-principal]")!;
    expect(sinFoto.querySelector("img")).toBeNull();
    expect(sinFoto.querySelector("[data-foto]")).toBeNull();
    expect(sinFoto.querySelector<HTMLElement>("[data-ocasion]")?.style.fontFamily).toBe("var(--fuente-titulos)");
    expect(texto(sinFoto.querySelector("[data-ocasion]"))).toBe(COMBOS.combos[0]!.ocasion);

    const conFoto = dibujar(COMBOS).raiz.querySelector<HTMLElement>("[data-combo-principal]")!;
    expect(conFoto.querySelector("img")?.getAttribute("src")).toBe(COMBOS.combos[0]!.imagen?.url);
    expect(conFoto.querySelector<HTMLElement>("[data-ocasion]")?.style.fontFamily).not.toBe("var(--fuente-titulos)");
    expect(conFoto.querySelector<HTMLElement>("h3")?.style.fontFamily).toBe("var(--fuente-titulos)");
    expect(texto(conFoto.querySelector("[data-ocasion]"))).toBe(COMBOS.combos[0]!.ocasion);
  });

  it("todo combo sin foto se ve entero: con la silueta de la vista previa y con las fotos al tope", () => {
    const { raiz } = dibujar(seccionesSinFotosDeDecants.decantsCombos);
    expect(raiz.querySelectorAll("[data-combo-principal], [data-combo-fila]")).toHaveLength(2);
    expect(raiz.querySelector("img")).toBeNull();

    const maxima = dibujar(seccionesMaximasDeDecants.decantsCombos).raiz;
    expect(texto(maxima.querySelector("h2"))).toBe(seccionesMaximasDeDecants.decantsCombos.titulo);
    expect(texto(maxima.querySelector("[data-combo-principal] h3"))).toBe(seccionesMaximasDeDecants.decantsCombos.combos[0]!.nombre);
  });

  it("cada combo consulta con su nombre", () => {
    const { raiz } = dibujar(COMBOS);
    const enlaces = propios(raiz.querySelectorAll<HTMLAnchorElement>("[data-boton-de-accion]"));

    expect(enlaces.map(texto)).toEqual(COMBOS.combos.map(() => COMBOS.textos.consultar));
    expect(enlaces.map((enlace) => enlace.getAttribute("href"))).toEqual(
      COMBOS.combos.map((combo) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, vi el sitio y quiero consultar por el combo ${combo.nombre}.`)}`),
    );
  });

  it("el botón del primero es el principal y el de las filas, el secundario", () => {
    const { raiz } = dibujar(COMBOS);
    const principal = raiz.querySelector<HTMLElement>("[data-combo-principal] [data-boton-de-accion]")!;
    const fila = raiz.querySelector<HTMLElement>("[data-combo-fila] [data-boton-de-accion]")!;

    expect(principal.style.background).toBe("var(--acento-texto)");
    expect(fila.style.background).not.toBe("var(--acento-texto)");
  });

  it("una acción que no es WhatsApp queda como está, sin mensaje", () => {
    const enlace = { tipo: "enlace", url: "https://ejemplo.com.ar/combos" } as const;
    const { raiz } = dibujar({ ...COMBOS, accion: enlace });

    for (const boton of propios(raiz.querySelectorAll("[data-boton-de-accion]"))) expect(boton.getAttribute("href")).toBe(enlace.url);
  });

  it("el combo grande sin foto es una sola columna con un solo hijo; con foto, dos columnas y dos hijos", () => {
    const sinFoto = dibujar({ ...COMBOS, combos: [{ ...COMBOS.combos[0]!, imagen: null }] });
    const articuloSinFoto = sinFoto.raiz.querySelector("[data-combo-principal]")!;
    const hoja = /<style[^>]*>([\s\S]*?)<\/style>/.exec(sinFoto.html)?.[1] ?? "";

    expect(articuloSinFoto.children).toHaveLength(1);
    expect(articuloSinFoto.hasAttribute("data-con-foto")).toBe(false);
    // Sin foto vale la regla base, de una columna; las dos columnas son solo de `[data-con-foto]`.
    expect(hoja).toMatch(/\.combos-principal \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(hoja).toMatch(/\.combos-principal:not\(\[data-con-foto\]\) \{[^}]*max-width:\s*\d+px/);
    expect(hoja).toMatch(/\.combos-principal\[data-con-foto\] \{[^}]*grid-template-columns:\s*minmax\(0,\s*5fr\)\s*minmax\(0,\s*6fr\)/);

    const articuloConFoto = dibujar(COMBOS).raiz.querySelector("[data-combo-principal]")!;
    expect(articuloConFoto.children).toHaveLength(2);
    expect(articuloConFoto.hasAttribute("data-con-foto")).toBe(true);
  });

  it("sin combos no se dibuja", () => {
    const { html } = dibujar({ ...COMBOS, combos: [] });

    expect(html).toBe("");
  });

  it("la bajada, si la hay, va bajo el título; sin bajada no queda un párrafo vacío", () => {
    const con = dibujar(COMBOS).raiz;
    expect(texto(con.querySelector("[data-bajada]"))).toBe(COMBOS.bajada);

    const sin = dibujar({ ...COMBOS, bajada: null }).raiz;
    expect(sin.querySelector("[data-bajada]")).toBeNull();
  });

  it("un combo sin monto que llega (el CMS lo entrega solo si el sitio no oculta lo que no tiene precio) se lee «A consultar», con el texto del sitio", () => {
    const { raiz } = dibujar(seccionesMinimasDeDecants.decantsCombos);

    expect(texto(raiz.querySelector("[data-precio-a-consultar]"))).toBe(AJUSTES.textosDePrecios.aConsultar);
  });
});

describe("«Combos»: precio y accesibilidad", () => {
  it("la fecha de vigencia de la promoción no lleva el peso del precio", () => {
    const { html, raiz } = dibujar(COMBOS);
    const hasta = raiz.querySelector("[data-precio-hasta]");

    expect(hasta?.textContent).toMatch(/28 de febrero/);
    // La hoja de «Combos» la devuelve a peso normal; el monto sigue en seminegrita porque el peso va en su propio contenedor.
    expect(html).toMatch(/\[data-precio-hasta\]\s*\{[^}]*font-weight:\s*400/);
    // Y de 15 px: `Precio` le pone el 85 % del tamaño del monto en línea, y solo un `!important` le gana.
    expect(html).toMatch(/\[data-precio-hasta\]\s*\{[^}]*font-size:\s*15px\s*!important/);
  });

  it("cada «Consultar» está descrito por el nombre de su combo, así los tres no suenan igual", () => {
    const { raiz } = dibujar(COMBOS);
    const botones = [...raiz.querySelectorAll<HTMLAnchorElement>("a[data-boton-de-accion]")];

    expect(botones).toHaveLength(COMBOS.combos.length);
    const ids = botones.map((boton) => boton.getAttribute("aria-describedby"));
    expect(new Set(ids).size).toBe(botones.length);
    ids.forEach((id, posicion) => {
      expect(id).toBeTruthy();
      const titulo = raiz.querySelector(`[id="${id}"]`);
      expect(titulo?.tagName).toBe("H3");
      expect(texto(titulo)).toBe(COMBOS.combos[posicion]!.nombre);
    });
  });
});

describe("las anclas y el registro", () => {
  it("cada sección tiene el ancla de D16 (`queEs`, `comoPedir` y `combos`)", () => {
    const casos: [Seccion, string][] = [
      [QUE_ES, "queEs"],
      [DEFINICION, "queEs"],
      [COMO_PEDIR, "comoPedir"],
      [COMBOS, "combos"],
    ];

    for (const [seccion, ancla] of casos) {
      expect(anclaDe(seccion.tipo), seccion.tipo).toBe(ancla);
      const { raiz } = dibujar(seccion);
      expect(raiz.querySelector("section")?.id, `${seccion.tipo}.${seccion.variante}`).toBe(ancla);
    }
  });

  it("el registro tiene exactamente las tres exclusivas y sus variantes", () => {
    expect(Object.keys(REGISTRO_DE_DECANTS_EXCLUSIVAS).sort()).toEqual(["decantsCombos", "decantsComoPedir", "decantsQueEs"]);
    expect(Object.keys(REGISTRO_DE_DECANTS_EXCLUSIVAS.decantsQueEs ?? {}).sort()).toEqual(["definicion", "fotoYExplicacion"]);
  });
});
