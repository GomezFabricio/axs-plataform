// @vitest-environment happy-dom
import { ETIQUETAS_DE_LOS_FILTROS } from "@axs/cms-client/claves";
import type { SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { productosDeMuestra } from "./soporte/productos";

/**
 * El catálogo al hidratar (diseño del molde de perfumerías, sección 6.1, y D47): «Ver más», los filtros y la ficha. La ficha es
 * un `<dialog>` nativo, pero happy-dom no traduce Escape en `cancel` ni devuelve el foco al cerrarla: el componente lo hace de
 * forma explícita y estos tests prueban eso. Lo que hace el navegador de verdad se mira en Chromium (paso 6 de la tarea 8).
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const AJUSTES = contenidoDeAcosta.ajustes;
const MUESTRA = seccionesDeMuestraDePerfumes.catalogo;

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

/** Dibuja el catálogo como lo manda el servidor y lo hidrata. Sin animación: las entradas no son lo que se prueba. */
async function hidratar(cambios: Partial<SeccionDeCatalogo> = {}, variante: "grilla" | "lista" = "grilla"): Promise<HTMLElement> {
  const Componente = REGISTRO_DE_CATALOGO.catalogo![variante]!;
  const seccion: SeccionDeCatalogo = { ...structuredClone(MUESTRA), variante, ...cambios };
  const elemento = (
    <ProveedorDeMovimiento estilo="sin-animacion">
      <Componente seccion={seccion} ajustes={AJUSTES} />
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

function nombresVisibles(contenedor: HTMLElement): string[] {
  return [...contenedor.querySelectorAll("[data-producto] [data-nombre]")].map((nombre) => nombre.textContent ?? "");
}

function filtro(contenedor: HTMLElement, texto: string): HTMLButtonElement {
  const boton = [...contenedor.querySelectorAll<HTMLButtonElement>("[data-filtros] button")].find((candidato) => candidato.textContent === texto);
  if (!boton) throw new Error(`No hay un filtro «${texto}»`);
  return boton;
}

describe("el catálogo en el navegador", () => {
  it("el servidor dibuja los primeros 12 y Ver más suma de a 12", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(30) });
    const productos = () => contenedor.querySelectorAll("[data-producto]").length;
    expect(productos()).toBe(12);

    await tocar(contenedor.querySelector("[data-ver-mas]")!);
    expect(productos()).toBe(24);
    // El foco pasa al primero que llegó, así el teclado sigue donde estaba la lista.
    expect(document.activeElement?.closest("[data-producto]")).toBe(contenedor.querySelectorAll("[data-producto]")[12]);

    await tocar(contenedor.querySelector("[data-ver-mas]")!);
    expect(productos()).toBe(30);
    expect(contenedor.querySelector("[data-ver-mas]")).toBeNull();
  });

  it("la foto de un producto llena su caja 1:1 y después del producto 12 carga tarde", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });
    await tocar(contenedor.querySelector("[data-ver-mas]")!);

    const fotos = [...contenedor.querySelectorAll("[data-producto] img")];
    expect(fotos.length).toBe(18);
    fotos.forEach((foto, i) => {
      expect((foto.getAttribute("style") ?? "").replace(/\s+/g, "")).toContain("object-fit:cover");
      expect((foto.closest("[data-foto]")!.getAttribute("style") ?? "").replace(/\s+/g, "")).toContain("aspect-ratio:1/1");
      expect(foto.getAttribute("loading"), `foto ${i + 1}`).toBe(i < 12 ? null : "lazy");
    });
  });

  it("filtrar por género deja solo ese género y Todos los vuelve a mostrar", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });
    const femeninos = MUESTRA.productos.filter((producto) => producto.genero!.clave === "femenino").map((producto) => producto.nombre);

    await tocar(filtro(contenedor, "Femenino"));
    expect(nombresVisibles(contenedor)).toEqual(femeninos);
    expect(filtro(contenedor, "Femenino").getAttribute("aria-pressed")).toBe("true");
    expect(filtro(contenedor, MUESTRA.textos.todos).getAttribute("aria-pressed")).toBe("false");

    await tocar(filtro(contenedor, MUESTRA.textos.todos));
    expect(nombresVisibles(contenedor)).toEqual(MUESTRA.productos.slice(0, 12).map((producto) => producto.nombre));
    expect(filtro(contenedor, MUESTRA.textos.todos).getAttribute("aria-pressed")).toBe("true");
  });

  it("un producto sin género no aparece al elegir un género y sí con Todos", async () => {
    const productos = productosDeMuestra(18);
    const sinGenero = { ...productos[0]!, genero: null, familia: null };
    const contenedor = await hidratar({ productos: [sinGenero, ...productos.slice(1)] });
    const conGenero = (clave: string) => productos.slice(1).filter((producto) => producto.genero!.clave === clave).map((producto) => producto.nombre);

    // El primero de la lista no tiene género: no es de ninguno de los tres.
    await tocar(filtro(contenedor, "Unisex"));
    expect(nombresVisibles(contenedor)).toEqual(conGenero("unisex"));
    expect(nombresVisibles(contenedor)).not.toContain(sinGenero.nombre);

    await tocar(filtro(contenedor, MUESTRA.textos.todos));
    expect(nombresVisibles(contenedor)[0]).toBe(sinGenero.nombre);
  });

  it("la ficha de un producto sin género ni familia no deja una coma suelta", async () => {
    const productos = productosDeMuestra(9);
    const contenedor = await hidratar({ productos: [{ ...productos[0]!, genero: null, familia: null }, ...productos.slice(1)] });
    await tocar(contenedor.querySelector("[data-producto] button[aria-haspopup='dialog']")!);

    const ficha = document.querySelector("dialog")!;
    const nombre = ficha.querySelector("h2")!;
    // Después del nombre viene la descripción, sin una línea de «familia, género» en el medio.
    expect(nombre.nextElementSibling?.textContent).toBe(productos[0]!.descripcion);
    expect(ficha.textContent).not.toMatch(/(^|\s),(\s|$)/);
  });

  it("un género y una familia se combinan, y sin ninguno dice el texto de sin resultados", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });

    await tocar(filtro(contenedor, "Masculino"));
    await tocar(filtro(contenedor, "Floral"));
    // Ningún masculino floral entre los 18.
    expect(nombresVisibles(contenedor)).toEqual([]);
    expect(contenedor.querySelector("[data-sin-resultados]")?.textContent).toBe(MUESTRA.textos.sinResultados);

    await tocar(filtro(contenedor, "Femenino"));
    const esperados = MUESTRA.productos.filter((p) => p.genero!.clave === "femenino" && p.familia!.clave === "floral").map((p) => p.nombre);
    expect(esperados.length).toBeGreaterThan(0);
    expect(nombresVisibles(contenedor)).toEqual(esperados);

    // «Todos» suelta los dos.
    await tocar(filtro(contenedor, MUESTRA.textos.todos));
    expect(nombresVisibles(contenedor)).toEqual(MUESTRA.productos.slice(0, 12).map((producto) => producto.nombre));
    expect(filtro(contenedor, "Floral").getAttribute("aria-pressed")).toBe("false");
  });

  it("la ficha se cierra al recibir cancel y el foco vuelve al producto que la abrió", async () => {
    const contenedor = await hidratar();
    const abridor = contenedor.querySelectorAll<HTMLButtonElement>("[data-producto] button[aria-haspopup='dialog']")[2]!;

    await act(async () => abridor.focus());
    await tocar(abridor);
    const ficha = document.querySelector("dialog")!;
    expect(ficha.open).toBe(true);
    expect(ficha.textContent).toContain(MUESTRA.productos[2]!.nombre);

    // Lo que dispara el navegador cuando se aprieta Escape.
    await act(async () => {
      ficha.dispatchEvent(new Event("cancel", { cancelable: true }));
    });

    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(document.activeElement).toBe(abridor);
  });

  it("el botón de cerrar de la ficha lleva el texto de cerrar del catálogo y también devuelve el foco", async () => {
    const contenedor = await hidratar();
    const abridor = contenedor.querySelector<HTMLButtonElement>("[data-producto] button[aria-haspopup='dialog']")!;
    await tocar(abridor);

    const cerrar = document.querySelector(`dialog button[aria-label="${MUESTRA.textos.cerrar}"]`)!;
    expect(cerrar).not.toBeNull();
    await tocar(cerrar);

    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(document.activeElement).toBe(abridor);
  });

  it("el botón de consulta abre WhatsApp con el producto y la presentación", async () => {
    const contenedor = await hidratar();
    const producto = MUESTRA.productos[0]!;
    await tocar(contenedor.querySelector("[data-producto] button[aria-haspopup='dialog']")!);

    const ficha = document.querySelector("dialog")!;
    const consultas = [...ficha.querySelectorAll("a[data-boton-de-accion]")];
    expect(consultas.map((consulta) => consulta.textContent)).toEqual(producto.presentaciones.map(() => MUESTRA.textos.consultar));
    consultas.forEach((consulta, i) => {
      const mensaje = `Hola, ¿tienen ${producto.nombre} en ${producto.presentaciones[i]!.etiqueta}?`;
      expect(consulta.getAttribute("href")).toBe(`https://wa.me/${AJUSTES.datosDeContacto.whatsapp}?text=${encodeURIComponent(mensaje)}`);
      expect(consulta.getAttribute("target")).toBe("_blank");
    });
    // La ficha trae todo lo del producto: la descripción, las tres notas con sus rótulos y cada presentación con su precio.
    for (const texto of [producto.descripcion!, producto.notas.salida!, producto.notas.corazon!, producto.notas.fondo!, MUESTRA.textos.salida]) {
      expect(ficha.textContent).toContain(texto);
    }
    expect(ficha.querySelectorAll("[data-precio]").length).toBe(producto.presentaciones.length);
  });

  it("el botón de consulta va sobre --acento-texto con --texto-sobre-acento", async () => {
    const contenedor = await hidratar();
    await tocar(contenedor.querySelector("[data-producto] button[aria-haspopup='dialog']")!);

    const consulta = document.querySelector("dialog a[data-boton-de-accion]")!;
    const estilo = (consulta.getAttribute("style") ?? "").replace(/\s+/g, "");
    expect(estilo).toContain("background:var(--acento-texto)");
    expect(estilo).toContain("color:var(--texto-sobre-acento)");
    expect(estilo).not.toMatch(/background:var\(--acento\)/);
  });

  it("en la lista, después de Ver más el foco va al primer producto que llegó aunque su casa esté más arriba", async () => {
    // Doce de varias casas y, en el lugar 13, uno de la primera casa: agrupado por casa, queda en el primer grupo y no en el
    // lugar 13 de la página.
    const deRimal = MUESTRA.productos.filter((producto) => producto.casa === "Dar Al Rimal");
    const otros = MUESTRA.productos.filter((producto) => producto.casa !== "Dar Al Rimal");
    const productos = [...deRimal.slice(0, 5), ...otros.slice(0, 7), deRimal[5]!, ...otros.slice(7)];
    const contenedor = await hidratar({ productos }, "lista");

    await tocar(contenedor.querySelector("[data-ver-mas]")!);

    expect(document.activeElement?.closest("[data-producto]")?.getAttribute("data-producto")).toBe(String(deRimal[5]!.id));
    expect(contenedor.querySelectorAll("[data-producto]")[12]?.getAttribute("data-producto")).not.toBe(String(deRimal[5]!.id));
  });

  it("«Todos» no está en ningún grupo: suelta los dos filtros, así no se lee como una opción del género", async () => {
    // P9 de la revisión final: estaba dentro del grupo «Género» y soltaba también la familia.
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });
    const todos = filtro(contenedor, MUESTRA.textos.todos);

    expect(todos.closest("[role='group']")).toBeNull();
    expect(todos.closest("[data-filtros]")).not.toBeNull();
    const grupos = [...contenedor.querySelectorAll("[data-filtros] [role='group']")];
    for (const grupo of grupos) expect(grupo.textContent).not.toContain(MUESTRA.textos.todos);
  });

  it("la ficha vela la página con su fondo, no con el color del texto: en una paleta oscura no la lava a gris", () => {
    // P6 de la revisión final: el velo era 46 % de `--texto`, que en Noche y Oud (texto claro) dejaba la página gris. La hoja se lee
    // del archivo: React sube la de la ficha al abrirla una sola vez por documento, y otro test pudo haberla subido antes.
    const hoja = readFileSync(join(process.cwd(), "src/catalogo/catalogo/FichaDeProducto.tsx"), "utf8");
    const velo = /\.catalogo-ficha::backdrop\s*\{([^}]*)\}/.exec(hoja);

    expect(velo).not.toBeNull();
    expect(velo![1]).toContain("var(--fondo)");
    expect(velo![1]).not.toContain("var(--texto)");
  });

  it("los dos grupos de filtros se llaman como los campos del producto en el catálogo: género y familia", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });

    const grupos = [...contenedor.querySelectorAll("[data-filtros] [role='group']")];
    expect(grupos.map((grupo) => grupo.getAttribute("aria-label"))).toEqual([ETIQUETAS_DE_LOS_FILTROS.genero, ETIQUETAS_DE_LOS_FILTROS.familia]);
  });

  it("género y familia siguen siendo dos grupos en una sola línea: el apilado del celular es de tres grupos", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) });

    expect(contenedor.querySelector("[data-filtros]")?.getAttribute("data-grupos")).toBe("2");
  });

  it("dos presentaciones con la misma etiqueta no repiten la clave", async () => {
    const errores: unknown[] = [];
    const original = console.error;
    console.error = (...argumentos: unknown[]) => errores.push(argumentos);
    try {
      const producto = MUESTRA.productos[0]!;
      const repetida = { ...producto, presentaciones: [producto.presentaciones[0]!, producto.presentaciones[0]!] };
      const contenedor = await hidratar({ productos: [repetida, ...MUESTRA.productos.slice(1)] });
      await tocar(contenedor.querySelector("[data-producto] button[aria-haspopup='dialog']")!);
      const lista = await hidratar({ productos: [repetida, ...MUESTRA.productos.slice(1)] }, "lista");

      expect(document.querySelectorAll("dialog a[data-boton-de-accion]").length).toBe(2);
      expect(lista.querySelectorAll(`[data-producto="${producto.id}"] [data-presentacion]`).length).toBe(2);
      expect(errores.filter((error) => String((error as unknown[])[0]).includes("same key"))).toEqual([]);
    } finally {
      console.error = original;
    }
  });

  it("el título de la ficha tiene un id único aunque haya dos catálogos con el mismo producto", async () => {
    const uno = await hidratar();
    const otro = await hidratar();
    await tocar(uno.querySelector("[data-producto] button[aria-haspopup='dialog']")!);
    const primera = document.querySelector("dialog")!;
    await act(async () => {
      primera.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    await tocar(otro.querySelector("[data-producto] button[aria-haspopup='dialog']")!);
    const idDeLaSegunda = document.querySelector("dialog")!.getAttribute("aria-labelledby")!;

    await act(async () => {
      document.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    await tocar(uno.querySelector("[data-producto] button[aria-haspopup='dialog']")!);
    const idDeLaPrimera = document.querySelector("dialog")!.getAttribute("aria-labelledby")!;

    expect(idDeLaPrimera).not.toBe(idDeLaSegunda);
    expect(document.getElementById(idDeLaPrimera)?.textContent).toBe(MUESTRA.productos[0]!.nombre);
  });

  it("en la lista también se filtra y se ve más", async () => {
    const contenedor = await hidratar({ productos: productosDeMuestra(18) }, "lista");

    expect(contenedor.querySelectorAll("[data-producto]").length).toBe(12);
    await tocar(contenedor.querySelector("[data-ver-mas]")!);
    expect(contenedor.querySelectorAll("[data-producto]").length).toBe(18);
    await tocar(filtro(contenedor, "Unisex"));
    const unisex = MUESTRA.productos.filter((producto) => producto.genero!.clave === "unisex").map((producto) => producto.nombre);
    expect(nombresVisibles(contenedor)).toEqual(unisex);
  });
});
