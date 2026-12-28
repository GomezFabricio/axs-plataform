// @vitest-environment happy-dom
import { ETIQUETAS_DE_LOS_FILTROS } from "@axs/cms-client/claves";
import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";

/**
 * El catálogo en la variante «vitrina» (tarea 10 del rediseño de los sitios, la sección «Los perfumes» de la maqueta
 * `direccion-a-v5.html`): la grilla con su tarjeta, la etiqueta del decant y la celda de ayuda. Lo del servidor se mira con el HTML
 * estático; lo que pasa al tocar (filtrar, el primer puntero), hidratando en happy-dom. La ficha que abre cada tarjeta es de la
 * tarea 11: acá la tarjeta es solo el enlace a `#perfume/<ancla>`.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SITIO = contenidoDeDecants;
const AJUSTES: Ajustes = SITIO.ajustes;
const MUESTRA = SITIO.secciones.find((seccion): seccion is SeccionDeCatalogo => seccion.tipo === "catalogo")!;
const Vitrina = REGISTRO_DE_CATALOGO.catalogo!.vitrina!;

/** La foto del decant de un perfume de prueba: una dirección que no se repite, así se la busca en el HTML. */
function fotoDelDecant(producto: Producto): NonNullable<Producto["imagenDelDecant"]> {
  return { url: `/decants/${producto.ancla}-decant.webp`, textoAlternativo: `El decant de ${producto.nombre}` };
}

/** El catálogo de muestra de decants, con la foto del decant en cada perfume y los cambios pedidos. */
function vitrina(cambios: Partial<SeccionDeCatalogo> = {}): SeccionDeCatalogo {
  const seccion = structuredClone(MUESTRA);
  return { ...seccion, productos: seccion.productos.map((producto) => ({ ...producto, imagenDelDecant: fotoDelDecant(producto) })), ...cambios };
}

function documentoDe(html: string): Document {
  const documento = document.implementation.createHTMLDocument("");
  documento.body.innerHTML = html;
  return documento;
}

function servidor(seccion: SeccionDeCatalogo, ajustes: Ajustes = AJUSTES): Document {
  return documentoDe(renderToStaticMarkup(<Vitrina seccion={seccion} ajustes={ajustes} />));
}

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

/** La vitrina como la manda el servidor, hidratada. */
async function hidratar(seccion: SeccionDeCatalogo, ajustes: Ajustes = AJUSTES): Promise<HTMLElement> {
  const elemento = (
    <ProveedorDeMovimiento estilo="suave">
      <Vitrina seccion={seccion} ajustes={ajustes} />
    </ProveedorDeMovimiento>
  );
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

async function tocar(elemento: Element): Promise<void> {
  await act(async () => (elemento as HTMLElement).click());
}

/** El puntero entra en un elemento: React arma su `pointerenter` con el `pointerover` que sube desde ahí. */
async function apuntar(elemento: Element, tipo: "mouse" | "touch"): Promise<void> {
  await act(async () => {
    elemento.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: tipo }));
  });
}

function nombresVisibles(raiz: ParentNode): string[] {
  return [...raiz.querySelectorAll("[data-producto] h3")].map((nombre) => nombre.textContent ?? "");
}

function chip(raiz: ParentNode, texto: string): HTMLButtonElement {
  const boton = [...raiz.querySelectorAll<HTMLButtonElement>("[data-filtros] button")].find((candidato) => candidato.textContent === texto);
  if (!boton) throw new Error(`No hay un filtro «${texto}»`);
  return boton;
}

describe("la vitrina, desde el servidor", () => {
  it("cada tarjeta es un solo enlace a la ficha de su perfume", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const tarjetas = [...documento.querySelectorAll("[data-producto]")];

    expect(tarjetas.length).toBe(seccion.productos.length);
    tarjetas.forEach((tarjeta, i) => {
      const producto = seccion.productos[i]!;
      const enfocables = tarjeta.querySelectorAll("a, button, input, select, textarea, [tabindex]");
      expect(enfocables.length, producto.nombre).toBe(1);
      const enlace = enfocables[0]!;
      expect(enlace.tagName).toBe("A");
      // El ancla es la del contrato (G4): la vitrina no la calcula.
      expect(enlace.getAttribute("href")).toBe(`#perfume/${producto.ancla}`);
      // Su nombre lo arman la casa y el nombre del perfume, que están en la tarjeta: ningún texto del componente.
      const nombre = (enlace.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent);
      expect(nombre).toEqual([producto.casa, producto.nombre]);
      // «Ver la ficha» se ve, pero no es otro enlace ni se lee dos veces.
      const ver = tarjeta.querySelector("[data-ver-la-ficha]");
      expect(ver?.textContent).toBe(seccion.textos.verLaFicha);
      expect(ver?.getAttribute("aria-hidden")).toBe("true");
    });
  });

  it("un ancla que el CMS desambiguó llega tal cual al enlace", () => {
    const seccion = vitrina();
    seccion.productos[1] = { ...seccion.productos[1]!, ancla: `${seccion.productos[1]!.ancla}-2` };

    const enlaces = [...servidor(seccion).querySelectorAll("[data-producto] a")].map((enlace) => enlace.getAttribute("href"));
    expect(enlaces[1]).toBe(`#perfume/${seccion.productos[1]!.ancla}`);
  });

  it("la foto del decant no está en el HTML hasta el primer puntero", () => {
    const seccion = vitrina();
    const html = renderToStaticMarkup(<Vitrina seccion={seccion} ajustes={AJUSTES} />);

    for (const producto of seccion.productos) expect(html).not.toContain(producto.imagenDelDecant!.url);
    // La foto 1 sí: es lo que se ve.
    for (const producto of seccion.productos) expect(html).toContain(producto.imagen!.url);
  });

  it("una foto 1 ilustrativa lleva la leyenda fuera de la foto, si el sitio escribió el texto", () => {
    const seccion = vitrina();
    seccion.productos[0] = { ...seccion.productos[0]!, imagenIlustrativa: true };
    const conTexto: Ajustes = { ...AJUSTES, textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "" } };

    const tarjeta = servidor(seccion, conTexto).querySelector("[data-producto]")!;
    const leyenda = tarjeta.querySelector("[data-leyenda-ilustrativa]");
    expect(leyenda?.textContent).toBe("Imagen ilustrativa");
    // Debajo de la caja de la foto y fuera de ella, nunca encima de la imagen.
    expect(leyenda!.closest("[data-foto]")).toBeNull();
    expect(tarjeta.querySelector("[data-foto]")!.nextElementSibling).toBe(leyenda);
    // Las demás no son ilustrativas: no llevan leyenda.
    expect(servidor(seccion, conTexto).querySelectorAll("[data-leyenda-ilustrativa]").length).toBe(1);
  });

  it("sin el texto de la leyenda (decants, D8) una foto ilustrativa no lleva leyenda", () => {
    const seccion = vitrina();
    seccion.productos[0] = { ...seccion.productos[0]!, imagenIlustrativa: true };

    expect(AJUSTES.textosDeFotos.ilustrativa).toBe("");
    expect(servidor(seccion).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
  });

  it("con números de botella y la leyenda, la etiqueta dibuja el primero: el número, el perfume, la casa con la presentación y el sitio", () => {
    const seccion = vitrina();
    const conNumero = seccion.productos.find((producto) => producto.numeroDeBotella !== null)!;

    const etiqueta = servidor(seccion).querySelector("[data-etiqueta-del-decant]")!;
    expect(etiqueta).not.toBeNull();
    expect(etiqueta.querySelector("[data-numero]")?.textContent).toBe(conNumero.numeroDeBotella);
    // El número es una cifra: cómo se ve lo decide el sitio (DP11).
    expect(etiqueta.querySelector("[data-numero]")?.hasAttribute("data-cifra")).toBe(true);
    expect(etiqueta.querySelector("[data-perfume]")?.textContent).toBe(conNumero.nombre);
    expect(etiqueta.querySelector("[data-casa]")?.textContent).toBe(`${conNumero.casa} · ${conNumero.presentaciones[0]!.etiqueta}`);
    expect(etiqueta.querySelector("[data-marca]")?.textContent).toBe(AJUSTES.nombre);
    expect(etiqueta.querySelector("figcaption")?.textContent).toBe(seccion.textos.etiquetaLeyenda);
  });

  it("sin números de botella no hay etiqueta", () => {
    const seccion = vitrina();
    seccion.productos = seccion.productos.map((producto) => ({ ...producto, numeroDeBotella: null }));

    expect(servidor(seccion).querySelector("[data-etiqueta-del-decant]")).toBeNull();
  });

  it("con la leyenda de la etiqueta vacía tampoco", () => {
    const seccion = vitrina();
    seccion.textos = { ...seccion.textos, etiquetaLeyenda: "  " };

    expect(seccion.productos.some((producto) => producto.numeroDeBotella !== null)).toBe(true);
    expect(servidor(seccion).querySelector("[data-etiqueta-del-decant]")).toBeNull();
  });

  it("los filtros son fichas: «Todos» y un grupo por fila con su nombre a la vista", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const filtros = documento.querySelector("[data-filtros]")!;

    expect(filtros.querySelector("button")!.textContent).toBe(seccion.textos.todos);
    expect(filtros.querySelector("button")!.getAttribute("aria-pressed")).toBe("true");
    const grupos = [...filtros.querySelectorAll('[role="group"]')];
    expect(grupos.length).toBe(seccion.gruposDeFiltros.length);
    grupos.forEach((grupo, i) => {
      // El nombre del grupo se ve y es lo que lo nombra para el lector.
      const nombre = documento.getElementById(grupo.getAttribute("aria-labelledby") ?? "");
      expect(nombre?.textContent).toBe(ETIQUETAS_DE_LOS_FILTROS[seccion.gruposDeFiltros[i]!]);
      expect(grupo.contains(nombre)).toBe(true);
      expect([...grupo.querySelectorAll("button")].every((boton) => boton.getAttribute("aria-pressed") === "false")).toBe(true);
    });
  });

  it("sin ayuda no hay celda", () => {
    expect(servidor(vitrina({ ayuda: null })).querySelector("[data-ayuda]")).toBeNull();
  });

  it("con ayuda, la celda va al final de la grilla con su título, su texto y el botón de WhatsApp de la sección", () => {
    const seccion = vitrina();
    const grilla = servidor(seccion).querySelector("[data-grilla]")!;
    const ayuda = grilla.lastElementChild!;

    expect(ayuda.hasAttribute("data-ayuda")).toBe(true);
    expect(ayuda.textContent).toContain(seccion.ayuda!.titulo);
    expect(ayuda.textContent).toContain(seccion.ayuda!.texto);
    const boton = ayuda.querySelector("a[data-boton-de-accion]")!;
    expect(boton.textContent).toBe(seccion.ayuda!.boton);
    expect(boton.getAttribute("href")).toContain(`wa.me/${AJUSTES.datosDeContacto.whatsapp}`);
    // `soloWhatsApp` (tarea 8): el botón que lleva a WhatsApp lleva su logo.
    expect(boton.querySelector(".ph-whatsapp-logo")).not.toBeNull();
  });

  it("la vitrina se ve entera sin JavaScript: nombres, notas y precios", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const tarjetas = [...documento.querySelectorAll("[data-producto]")];

    expect(nombresVisibles(documento)).toEqual(seccion.productos.map((producto) => producto.nombre));
    tarjetas.forEach((tarjeta, i) => {
      const producto = seccion.productos[i]!;
      expect(tarjeta.textContent).toContain(producto.casa);
      expect(tarjeta.querySelector("[data-notas-simples]")?.textContent).toBe(new Intl.ListFormat("es-AR", { type: "conjunction" }).format(producto.notasSimples));
      const monto = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(
        producto.presentaciones[0]!.precio.monto!,
      );
      expect(tarjeta.querySelector("[data-cifra] [data-precio-monto]")?.textContent).toBe(monto);
      expect(tarjeta.textContent).toContain(producto.presentaciones[0]!.etiqueta);
    });
    // Nada de lo que se ve arranca escondido: ni opacidad 0 en línea ni `hidden`.
    expect(documento.querySelector('[style*="opacity:0"], [hidden]')).toBeNull();
  });

  it("la vitrina mide 1232 px de contenido, el contenedor de 1360 de la maqueta v5 menos sus márgenes", () => {
    const contenedor = [...servidor(vitrina()).querySelectorAll("section [style]")].find((elemento) => /max-width/.test(elemento.getAttribute("style") ?? ""));

    expect((contenedor?.getAttribute("style") ?? "").replace(/\s+/g, "")).toContain("max-width:1232px");
  });

  it("sin productos no se dibuja", () => {
    expect(renderToStaticMarkup(<Vitrina seccion={vitrina({ productos: [] })} ajustes={AJUSTES} />)).toBe("");
  });
});

describe("la vitrina en el navegador", () => {
  it("los filtros filtran y Todos suelta todo; sin resultados se ve el estado vacío", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const todos = seccion.productos.map((producto) => producto.nombre);
    const casa = seccion.productos[0]!.casa;

    await tocar(chip(contenedor, casa));
    expect(nombresVisibles(contenedor)).toEqual(seccion.productos.filter((producto) => producto.casa === casa).map((producto) => producto.nombre));
    expect(chip(contenedor, casa).getAttribute("aria-pressed")).toBe("true");
    expect(chip(contenedor, seccion.textos.todos).getAttribute("aria-pressed")).toBe("false");

    // Un valor de otro grupo se combina con la casa.
    await tocar(chip(contenedor, "Verano"));
    const deCasaYVerano = seccion.productos.filter((producto) => producto.casa === casa && producto.paraCuando.estaciones.some(({ clave }) => clave === "verano"));
    expect(nombresVisibles(contenedor)).toEqual(deCasaYVerano.map((producto) => producto.nombre));
    expect(deCasaYVerano.length).toBe(0);
    const vacio = contenedor.querySelector("[data-sin-resultados]");
    expect(vacio?.textContent).toBe(seccion.textos.sinResultados);
    // Va debajo de los filtros y antes de la grilla, donde queda la ayuda: no después de ella.
    expect(vacio!.compareDocumentPosition(contenedor.querySelector("[data-grilla]")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(contenedor.querySelectorAll("[data-sin-resultados]").length).toBe(1);

    await tocar(chip(contenedor, seccion.textos.todos));
    expect(nombresVisibles(contenedor)).toEqual(todos);
    expect(contenedor.querySelector("[data-sin-resultados]")).toBeNull();
    expect([...contenedor.querySelectorAll('[data-filtros] [role="group"] button')].every((boton) => boton.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  it("la foto del decant se baja la primera vez que entra el puntero, una sola vez, y no con el dedo", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const [primera, segunda] = [...contenedor.querySelectorAll("[data-producto] article")];
    const urlDe = (i: number) => seccion.productos[i]!.imagenDelDecant!.url;
    const fotosDelDecant = (tarjeta: Element) => tarjeta.querySelectorAll(`img[src="${urlDe([...contenedor.querySelectorAll("[data-producto] article")].indexOf(tarjeta))}"]`).length;

    await apuntar(segunda!, "touch");
    expect(fotosDelDecant(segunda!)).toBe(0);

    await apuntar(primera!, "mouse");
    expect(fotosDelDecant(primera!)).toBe(1);
    // Queda adentro de la caja de la foto, sin nombre para el lector (la foto 1 ya dice qué perfume es).
    const decant = primera!.querySelector(`img[src="${urlDe(0)}"]`)!;
    expect(decant.closest("[data-foto]")).not.toBeNull();
    expect(decant.getAttribute("alt")).toBe("");
    await apuntar(primera!, "mouse");
    expect(fotosDelDecant(primera!)).toBe(1);
    // Las demás no se bajaron.
    expect(contenedor.querySelectorAll('[data-foto] img[src*="-decant.webp"]').length).toBe(1);
  });

  it("sin foto del decant, el puntero no suma nada", async () => {
    const seccion = vitrina();
    seccion.productos = seccion.productos.map((producto) => ({ ...producto, imagenDelDecant: null }));
    const contenedor = await hidratar(seccion);
    const tarjeta = contenedor.querySelector("[data-producto] article")!;

    await apuntar(tarjeta, "mouse");
    expect(tarjeta.querySelectorAll("img").length).toBe(1);
  });
});
