import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeContacto, SeccionDeTestimonios, Testimonio } from "@axs/cms-client";
import { REGISTRO_DE_CATALOGO, Renderizador } from "@axs/secciones";
import { CLASE_DEL_BOTON_DE_ACCION } from "@axs/secciones/basicos";
import { describe, expect, it } from "vitest";
import { AxsContacto } from "@/components/vidriera/AxsContacto";
import { AxsTestimonios } from "@/components/vidriera/AxsTestimonios";
import { COLUMNA_ANCHA, COLUMNA_ANCHA_A_LA_DERECHA, COLUMNA_ANGOSTA, COLUMNA_ANGOSTA_A_LA_IZQUIERDA, CONTENEDOR, GRILLA, TITULO_DE_PAGINA, TITULO_DE_SECCION } from "@/components/vidriera/clases";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { PRECIOS, RAIZ_DEL_SITIO, contenidoDeLaVidriera, documentoDe } from "./soporte/vidriera";

/**
 * Los testimonios y el contacto de la vidriera (D106, la crítica de Fabricio: «hay cosas que no se ven simetricas»): como el propósito, los
 * pasos y las preguntas (D96), el sitio de Axs los dibuja con componentes propios sobre la grilla de la página, con su fondo declarado, y el
 * botón del formulario tiene la forma de todo botón del sitio (D100). Los del catálogo no cambian para los otros sitios.
 */

const CONTENIDO = contenidoDeLaVidriera();
const AJUSTES = CONTENIDO.ajustes;
const CONTACTO = CONTENIDO.secciones.find((una): una is SeccionDeContacto => una.tipo === "contacto")!;

function testimonio(nombre: string, destacado = false): Testimonio {
  return { cita: `Lo que dice ${nombre}.`, nombre, rol: "Clienta de Axs", destacado };
}

const TESTIMONIOS: SeccionDeTestimonios = {
  id: "id-testimonios",
  tipo: "testimonios",
  variante: "destacadoYLista",
  titulo: "Lo que dicen quienes ya tienen su sitio",
  testimonios: [testimonio("Lucía Benítez"), testimonio("Marta Acosta", true), testimonio("Ana Gauna")],
};

function lleva(elemento: Element | null | undefined, clases: string): boolean {
  if (!elemento) return false;
  const propias = new Set(elemento.className.split(/\s+/));
  return clases.split(/\s+/).every((clase) => propias.has(clase));
}

function dentroDelContenedor(elemento: Element | null): boolean {
  for (let actual = elemento; actual !== null; actual = actual.parentElement) if (lleva(actual, CONTENEDOR)) return true;
  return false;
}

/** Lo que está dentro de una columna de la grilla: sube hasta el hijo directo de la fila. */
function columnaDe(elemento: Element, fila: Element): Element {
  let actual = elemento;
  while (actual.parentElement !== null && actual.parentElement !== fila) actual = actual.parentElement;
  return actual;
}

describe("el registro: los testimonios y el contacto son de Axs", () => {
  it("las dos secciones las dibujan los componentes del sitio en las dos páginas, y el catálogo sigue igual para los otros sitios", () => {
    for (const pagina of ["inicio", "completa"] as const) {
      const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(CONTENIDO, PRECIOS, null), pagina);

      expect(registro.testimonios, pagina).toEqual({ destacadoYLista: AxsTestimonios });
      expect(registro.contacto, pagina).toEqual({ formulario: AxsContacto });
    }
    expect(REGISTRO_DE_CATALOGO.testimonios?.destacadoYLista?.name).toBe("DestacadoYLista");
    expect(REGISTRO_DE_CATALOGO.contacto?.formulario?.name).toBe("Formulario");
    // El formulario del catálogo, como lo ve otro sitio: su botón sigue siendo la píldora con la sombra del acento.
    const otro = documentoDe(<Renderizador secciones={[CONTACTO]} ajustes={AJUSTES} registro={REGISTRO_DE_CATALOGO} />);
    expect(otro.querySelector("button")?.getAttribute("style")).toContain("border-radius:var(--radio-pill, 999px)");
    expect(otro.querySelector("button")?.getAttribute("style")).toContain("box-shadow:var(--sombra-acento)");
  });
});

describe("los testimonios", () => {
  it("el destacado va grande en la columna ancha y los otros en la angosta, sobre la grilla de la página, con todos los del CMS", () => {
    const documento = documentoDe(<AxsTestimonios seccion={TESTIMONIOS} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("testimonios"))!;
    const titulo = seccion.querySelector("h2");
    const citas = [...seccion.querySelectorAll("blockquote")];
    const fila = citas[0]!.closest(`.${GRILLA.split(" ")[1]}`)!;

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(titulo?.className).toBe(TITULO_DE_SECCION);
    expect(dentroDelContenedor(titulo)).toBe(true);
    expect(lleva(fila, GRILLA)).toBe(true);
    expect(citas.map((cita) => cita.querySelector("p")?.textContent)).toEqual(["Lo que dice Marta Acosta.", "Lo que dice Lucía Benítez.", "Lo que dice Ana Gauna."]);
    expect(lleva(columnaDe(citas[0]!, fila), COLUMNA_ANCHA)).toBe(true);
    for (const cita of citas.slice(1)) expect(lleva(columnaDe(cita, fila), COLUMNA_ANGOSTA)).toBe(true);
    // Sin tarjetas ni sombras de catálogo: los testimonios se separan con filetes.
    expect(seccion.outerHTML).not.toMatch(/sombra-(?:testimonio|destacado)|linear-gradient/);
  });

  it("con dos destacados, el segundo no se pierde: va con los otros", () => {
    const documento = documentoDe(<AxsTestimonios seccion={{ ...TESTIMONIOS, testimonios: [testimonio("Uno", true), testimonio("Dos", true)] }} ajustes={AJUSTES} />);

    expect([...documento.querySelectorAll("blockquote footer")].map((pie) => pie.textContent)).toEqual(["Uno, Clienta de Axs", "Dos, Clienta de Axs"]);
  });

  it("sin destacado, los testimonios se reparten en columnas parejas (hasta 3) o en filas completas", () => {
    for (const [cantidad, ancho] of [[1, "col-span-full"], [2, "col-span-6"], [3, "col-span-4"], [4, "col-span-full"], [5, "col-span-full"]] as const) {
      const lista = Array.from({ length: cantidad }, (_, indice) => testimonio(`Clienta ${indice + 1}`));
      const documento = documentoDe(<AxsTestimonios seccion={{ ...TESTIMONIOS, testimonios: lista }} ajustes={AJUSTES} />);
      const citas = [...documento.querySelectorAll("blockquote")];

      expect(citas, String(cantidad)).toHaveLength(cantidad);
      for (const cita of citas) expect(lleva(cita.parentElement, ancho), String(cantidad)).toBe(true);
    }
  });
});

describe("el contacto", () => {
  it("el título y la descripción en la angosta de la izquierda y el formulario en la ancha, sobre la grilla de la página", () => {
    const documento = documentoDe(<AxsContacto seccion={CONTACTO} ajustes={AJUSTES} />);
    const seccion = documento.getElementById(anclaDe("contacto"))!;
    // El contacto vive en su página (`/contacto`): su título es el `h1`, con la forma del de las otras páginas (D109).
    const titulo = seccion.querySelector("h1")!;
    const formulario = seccion.querySelector("form")!;

    expect(seccion.getAttribute("data-fondo")).toBe("base");
    expect(titulo.className).toBe(TITULO_DE_PAGINA);
    expect(lleva(columnaDe(titulo, titulo.closest(`.grid-cols-12`)!), COLUMNA_ANGOSTA_A_LA_IZQUIERDA)).toBe(true);
    expect(lleva(columnaDe(formulario, formulario.closest(`.grid-cols-12`)!), COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
    expect(seccion.textContent).toContain(CONTACTO.descripcion);
    // Los tres campos con su etiqueta del CMS; el nombre y el contacto, obligatorios.
    const campos = [...formulario.querySelectorAll("label")].map((etiqueta) => [etiqueta.textContent, etiqueta.querySelector("input, textarea")?.getAttribute("name")]);
    expect(campos).toEqual([
      [CONTACTO.formulario.etiquetaNombre, "nombre"],
      [CONTACTO.formulario.etiquetaContacto, "contacto"],
      [CONTACTO.formulario.etiquetaMensaje, "mensaje"],
    ]);
    expect(formulario.querySelector('input[name="nombre"]')?.hasAttribute("required")).toBe(true);
    expect(formulario.querySelector('input[name="contacto"]')?.hasAttribute("required")).toBe(true);
  });

  it("el botón del formulario tiene la forma de todo botón del sitio, sin la sombra del acento (D100)", () => {
    const boton = documentoDe(<AxsContacto seccion={CONTACTO} ajustes={AJUSTES} />).querySelector('button[type="submit"]')!;
    const estilo = boton.getAttribute("style") ?? "";

    expect(boton.textContent).toBe(CONTACTO.formulario.textoDelBoton);
    expect(boton.getAttribute("class")).toBe(CLASE_DEL_BOTON_DE_ACCION);
    expect(estilo).toContain("border-radius:var(--radio-boton)");
    expect(estilo).toContain("box-shadow:none");
    expect(estilo).not.toContain("--radio-pill");
  });

  it("es un componente de cliente que abre el WhatsApp del sitio con lo escrito, con la función del paquete", () => {
    const fuente = readFileSync(join(RAIZ_DEL_SITIO, "components", "vidriera", "AxsContacto.tsx"), "utf8");

    expect(fuente).toMatch(/^"use client";/);
    expect(fuente).toContain("enlaceDelFormulario");
  });
});
