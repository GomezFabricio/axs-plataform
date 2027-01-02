import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeComoTrabajo, SeccionDeFaq, SeccionDeProposito } from "@axs/cms-client";
import { REGISTRO_DE_CATALOGO, Renderizador } from "@axs/secciones";
import { describe, expect, it } from "vitest";
import { AxsPasos } from "@/components/vidriera/AxsPasos";
import { AxsPreguntas, AxsPreguntasAbiertas } from "@/components/vidriera/AxsPreguntas";
import { AxsProposito, partirElProposito } from "@/components/vidriera/AxsProposito";
import { COLUMNA_ANCHA, COLUMNA_ANGOSTA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, TITULO_DE_SECCION } from "@/components/vidriera/clases";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { PRECIOS, RAIZ_DEL_SITIO, contenidoDeLaVidriera, documentoDe } from "./soporte/vidriera";

/**
 * El propósito, los pasos y las preguntas frecuentes de la vidriera (D96, la crítica de Fabricio: «hay cosas que no se ven
 * simetricas»): el sitio de Axs registra sus propios componentes para esas tres secciones, con el diseño de la maqueta aprobada y sobre
 * la columna de la página. Los del catálogo no cambian: los siguen usando los otros sitios.
 */

const CONTENIDO = contenidoDeLaVidriera();
const AJUSTES = CONTENIDO.ajustes;
const PROPOSITO = CONTENIDO.secciones.find((una): una is SeccionDeProposito => una.tipo === "proposito")!;
const PASOS = CONTENIDO.secciones.find((una): una is SeccionDeComoTrabajo => una.tipo === "comoTrabajo")!;
const PREGUNTAS = CONTENIDO.secciones.find((una): una is SeccionDeFaq => una.tipo === "faq")!;

function lleva(elemento: Element | null | undefined, clases: string): boolean {
  if (!elemento) return false;
  const propias = new Set(elemento.className.split(/\s+/));
  return clases.split(/\s+/).every((clase) => propias.has(clase));
}

/** Si un elemento está dentro del contenedor de la página (la columna de 1328 px de las otras secciones). */
function dentroDelContenedor(elemento: Element | null): boolean {
  for (let actual = elemento; actual !== null; actual = actual.parentElement) if (lleva(actual, CONTENEDOR)) return true;
  return false;
}

describe("el registro: el propósito, los pasos y las preguntas son de Axs", () => {
  it("las tres secciones las dibujan los componentes del sitio, en las dos páginas y con y sin precios", () => {
    for (const pagina of ["inicio", "completa"] as const) {
      for (const precios of [PRECIOS, null]) {
        const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(CONTENIDO, precios, null), pagina);

        expect(registro.proposito).toEqual({ frase: AxsProposito });
        expect(registro.comoTrabajo).toEqual({ pasos: AxsPasos });
        expect(registro.faq).toEqual({ acordeon: AxsPreguntas, abierta: AxsPreguntasAbiertas });
      }
    }
  });

  it("armar el registro de la vidriera no cambia el del catálogo: los otros sitios siguen dibujando sus componentes", () => {
    const antes = Object.fromEntries(Object.entries(REGISTRO_DE_CATALOGO).map(([tipo, variantes]) => [tipo, { ...variantes }]));

    crearRegistroDeLaVidriera(datosDelRegistroDe(CONTENIDO, PRECIOS, null), "inicio");
    crearRegistroDeLaVidriera(datosDelRegistroDe(CONTENIDO, PRECIOS, null), "completa");

    expect(REGISTRO_DE_CATALOGO).toEqual(antes);
    expect(REGISTRO_DE_CATALOGO.proposito?.frase?.name).toBe("Frase");
    expect(REGISTRO_DE_CATALOGO.comoTrabajo?.pasos?.name).toBe("Pasos");
    expect(REGISTRO_DE_CATALOGO.faq?.acordeon?.name).toBe("Acordeon");
    expect(REGISTRO_DE_CATALOGO.faq?.abierta?.name).toBe("Abierta");
    // Lo que dibuja el catálogo para otro sitio, igual que antes: la frase centrada con su ícono.
    const otro = documentoDe(<Renderizador secciones={[PROPOSITO]} ajustes={AJUSTES} registro={REGISTRO_DE_CATALOGO} />);
    expect(otro.querySelector("section")?.getAttribute("style")).toContain("linear-gradient");
  });
});

describe("el propósito", () => {
  it("la frase es la primera oración del texto del CMS y la aclaración es el resto (D103)", () => {
    expect(partirElProposito(PROPOSITO.texto)).toEqual({
      frase: "Cada sitio sale de un molde diseñado para tu rubro.",
      aclaracion:
        "Vos elegís los colores, el orden y lo que dice, y siempre queda bien. No hay que saber de diseño ni de computación. Si sabés mandar una foto por WhatsApp, sabés cambiar tu sitio.",
    });
    // Sumar oraciones no corre el corte: la frase sigue siendo la primera.
    expect(partirElProposito("Uno. Dos. Tres. Cuatro.")).toEqual({ frase: "Uno.", aclaracion: "Dos. Tres. Cuatro." });
    expect(partirElProposito("Uno. Dos. Tres. Cuatro. Cinco.")).toEqual({ frase: "Uno.", aclaracion: "Dos. Tres. Cuatro. Cinco." });
    expect(partirElProposito("Una sola oración.")).toEqual({ frase: "Una sola oración.", aclaracion: "" });
    expect(partirElProposito("Sin punto final")).toEqual({ frase: "Sin punto final", aclaracion: "" });
    expect(partirElProposito("¿Tenés un negocio? Te armamos el sitio.")).toEqual({ frase: "¿Tenés un negocio?", aclaracion: "Te armamos el sitio." });
  });

  it("el corte no se rompe con abreviaturas, iniciales, montos ni una minúscula después del punto", () => {
    expect(partirElProposito("La Dra. López atiende en Formosa. Pedí turno.")).toEqual({ frase: "La Dra. López atiende en Formosa.", aclaracion: "Pedí turno." });
    expect(partirElProposito("Fotos de la Av. Gutnisky y del centro. Escribinos.")).toEqual({ frase: "Fotos de la Av. Gutnisky y del centro.", aclaracion: "Escribinos." });
    expect(partirElProposito("Con J. Benítez desde 2019. Escribinos.")).toEqual({ frase: "Con J. Benítez desde 2019.", aclaracion: "Escribinos." });
    expect(partirElProposito("Desde $ 29.900 por mes. Sin permanencia.")).toEqual({ frase: "Desde $ 29.900 por mes.", aclaracion: "Sin permanencia." });
    expect(partirElProposito("Fotos, videos, etc. y más. Escribinos.")).toEqual({ frase: "Fotos, videos, etc. y más.", aclaracion: "Escribinos." });
  });

  it("dibuja el ícono, la frase y la aclaración en dos columnas alineadas a la izquierda, sobre la columna de la página, sin nada escondido", () => {
    const documento = documentoDe(<AxsProposito seccion={PROPOSITO} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("proposito"))!;
    const [frase, aclaracion] = [...seccion.querySelectorAll("p")];
    const icono = seccion.querySelector("i");

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(dentroDelContenedor(frase!)).toBe(true);
    expect(lleva(aclaracion, COLUMNA_ANGOSTA)).toBe(true);
    expect(`${frase!.textContent} ${aclaracion!.textContent}`).toBe(PROPOSITO.texto);
    // El ícono que elige Axs en el panel, chico, de Phosphor, antes de la frase y fuera del árbol de accesibilidad.
    expect(icono?.className.split(/\s+/)).toEqual(expect.arrayContaining(["ph-light", `ph-${PROPOSITO.icono}`]));
    expect(icono?.getAttribute("aria-hidden")).toBe("true");
    expect(icono!.compareDocumentPosition(frase!) & 4).toBeTruthy();
    expect(seccion.outerHTML).not.toMatch(/text-center|text-align:\s*center|linear-gradient/);
  });

  it("con una sola oración, la frase sola", () => {
    const documento = documentoDe(<AxsProposito seccion={{ ...PROPOSITO, texto: "Una sola oración." }} ajustes={AJUSTES} />);

    expect([...documento.querySelectorAll("p")].map((parrafo) => parrafo.textContent)).toEqual(["Una sola oración."]);
  });
});

/** Los pasos de partida repetidos hasta `cantidad`, con su número. */
function conPasos(cantidad: number): SeccionDeComoTrabajo {
  return {
    ...PASOS,
    pasos: Array.from({ length: cantidad }, (_, indice) => ({ ...PASOS.pasos[indice % PASOS.pasos.length]!, numero: String(indice + 1).padStart(2, "0"), titulo: `Paso ${indice + 1}` })),
  };
}

describe("los pasos", () => {
  it("dibujan el copete, el título como las otras secciones y los pasos en una lista ordenada, cada uno con su número chico (D103)", () => {
    const documento = documentoDe(<AxsPasos seccion={PASOS} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("comoTrabajo"))!;
    const titulo = seccion.querySelector("h2");
    const pasos = [...seccion.querySelectorAll("ol > li")];
    const copete = titulo?.previousElementSibling;

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(titulo?.textContent).toBe(PASOS.titulo);
    expect(titulo?.className).toBe(TITULO_DE_SECCION);
    expect(dentroDelContenedor(titulo)).toBe(true);
    // El copete, una línea discreta sobre el título: no en mayúsculas espaciadas (anti-IA, sección 4).
    expect(copete?.textContent).toBe(PASOS.copete);
    expect(copete?.className).not.toMatch(/uppercase|tracking-\[0\.|tracking-wide/);
    expect(pasos.map((paso) => [paso.querySelector("[data-numero]")?.textContent, paso.querySelector("h3")?.textContent, paso.querySelector("p")?.textContent])).toEqual(
      PASOS.pasos.map((paso) => [paso.numero, paso.titulo, paso.descripcion]),
    );
    // El número es chico, en el texto tenue y del tamaño del texto: no el numerito grande del catálogo.
    for (const numero of seccion.querySelectorAll("[data-numero]")) {
      expect(numero.className).toContain("text-[var(--texto-tenue)]");
      expect(numero.className).not.toMatch(/acento|text-\[clamp/);
    }
  });

  it("las columnas se reparten parejas según la cantidad: 1 a la columna entera, 2 a media, 3 a un tercio y 4 a un cuarto, en una sola fila", () => {
    for (const [cantidad, ancho] of [[1, "col-span-full"], [2, "col-span-6"], [3, "col-span-4"], [4, "col-span-3"]] as const) {
      const documento = documentoDe(<AxsPasos seccion={conPasos(cantidad)} ajustes={AJUSTES} />);
      const lista = documento.querySelector("ol")!;

      expect(lista.getAttribute("data-disposicion"), String(cantidad)).toBe("columnas");
      expect(lista.children).toHaveLength(cantidad);
      for (const paso of lista.children) expect(lleva(paso, ancho), `${cantidad}`).toBe(true);
    }
  });

  it("con 5 pasos o más, cada uno es una fila completa de la grilla, con su filete: ninguno queda suelto en una fila a medias", () => {
    for (const cantidad of [5, 6, 7]) {
      const documento = documentoDe(<AxsPasos seccion={conPasos(cantidad)} ajustes={AJUSTES} />);
      const lista = documento.querySelector("ol")!;

      expect(lista.getAttribute("data-disposicion"), String(cantidad)).toBe("filas");
      // Las filas se tocan por sus filetes: sin el hueco de 40 px entre filas de la grilla, que le ganaría a un `gap-y-0` (D108).
      expect(lista.className.split(/\s+/), String(cantidad)).not.toContain("gap-y-10");
      expect(lista.className.split(/\s+/), String(cantidad)).toEqual(expect.arrayContaining(["grid", "grid-cols-12", "gap-x-[var(--hueco)]"]));
      expect(lista.children).toHaveLength(cantidad);
      for (const paso of lista.children) {
        expect(lleva(paso, "col-span-full"), String(cantidad)).toBe(true);
        expect(lleva(paso, "border-t"), String(cantidad)).toBe(true);
        // El título y la descripción entran juntos: los dos dentro de la misma entrada (antes la descripción quedaba afuera, quieta).
        const entrada = paso.querySelector(".revelar");
        expect(entrada?.querySelector("h3"), String(cantidad)).not.toBeNull();
        expect(entrada?.querySelector("p"), String(cantidad)).not.toBeNull();
      }
    }
  });
});

describe("las preguntas frecuentes", () => {
  it("el acordeón es una lista de <details> sobre la columna de la página: se abre sin JavaScript y cada respuesta está en el HTML", () => {
    const documento = documentoDe(<AxsPreguntas seccion={PREGUNTAS} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("faq"))!;
    const titulo = seccion.querySelector("h2");
    const items = [...seccion.querySelectorAll("details")];

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(titulo?.className).toBe(TITULO_DE_SECCION);
    expect(dentroDelContenedor(titulo)).toBe(true);
    expect(items.map((item) => [item.querySelector("summary")?.textContent, item.querySelector("p")?.textContent])).toEqual(
      PREGUNTAS.items.map((item) => [item.pregunta, item.respuesta]),
    );
    expect(items.every((item) => !item.hasAttribute("open"))).toBe(true);
    expect(seccion.querySelector("button")).toBeNull();
    // Un componente del servidor: nada que esperar del JavaScript.
    expect(readFileSync(join(RAIZ_DEL_SITIO, "components", "vidriera", "AxsPreguntas.tsx"), "utf8")).not.toMatch(/^["']use client["']/m);
  });

  it("la marca de cada pregunta va al final de la fila, contra el borde derecho de la lista, como el «+» de la maqueta (D114)", () => {
    const documento = documentoDe(<AxsPreguntas seccion={PREGUNTAS} ajustes={AJUSTES} />);

    for (const resumen of documento.querySelectorAll("summary")) {
      const marca = resumen.lastElementChild!;
      expect(marca.tagName).toBe("I");
      expect(marca.getAttribute("aria-hidden")).toBe("true");
      expect(marca.className.split(/\s+/)).toContain("ph-plus");
      expect(lleva(resumen, "justify-between")).toBe(true);
      expect(resumen.firstElementChild?.textContent).toBe(resumen.textContent);
    }
  });

  it("la lista va sobre la grilla de 12, de la columna 1 a la 8, con su filete arriba: no con un ancho fijo que la deja entre dos columnas (D121)", () => {
    for (const Variante of [AxsPreguntas, AxsPreguntasAbiertas]) {
      const documento = documentoDe(<Variante seccion={PREGUNTAS} ajustes={AJUSTES} />);
      const seccion = documento.getElementById(anclaDe("faq"))!;
      // La primera pregunta: el `<details>` del acordeón o la fila de la abierta, con su título.
      const primera = seccion.querySelector("details") ?? seccion.querySelector("h3")!.parentElement!;
      const lista = primera.parentElement!;

      expect(lleva(lista, COLUMNA_ANCHA), Variante.name).toBe(true);
      expect(lleva(lista, "border-t"), Variante.name).toBe(true);
      expect(lleva(lista.parentElement, COLUMNAS_DE_LA_GRILLA), Variante.name).toBe(true);
      expect(seccion.innerHTML, Variante.name).not.toMatch(/max-w-\[\d+px\]/);
    }
  });

  it("la variante abierta muestra todas las respuestas, cada pregunta con su título, sobre la misma columna", () => {
    const documento = documentoDe(<AxsPreguntasAbiertas seccion={{ ...PREGUNTAS, variante: "abierta" }} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("faq"))!;

    expect(seccion.querySelector("details")).toBeNull();
    expect(dentroDelContenedor(seccion.querySelector("h2"))).toBe(true);
    expect([...seccion.querySelectorAll("h3")].map((pregunta) => [pregunta.textContent, pregunta.nextElementSibling?.textContent])).toEqual(
      PREGUNTAS.items.map((item) => [item.pregunta, item.respuesta]),
    );
  });
});
