import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes, seccionesSinFotosDePerfumes } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO } from "../src";
import { FichaDeProducto } from "../src/catalogo/catalogo/FichaDeProducto";
import { productosDeMuestra } from "./soporte/productos";

/**
 * El catálogo de productos tal como lo dibuja el servidor (diseño del molde de perfumerías, sección 6.1, y D47): lo que se ve
 * antes de que cargue JavaScript. Lo que pasa al tocar (filtrar, «Ver más», la ficha) está en `catalogoEnElNavegador.test.tsx`.
 */

const AJUSTES = contenidoDeAcosta.ajustes;
const MUESTRA = seccionesDeMuestraDePerfumes.catalogo;
const Grilla = REGISTRO_DE_CATALOGO.catalogo!.grilla!;
const Lista = REGISTRO_DE_CATALOGO.catalogo!.lista!;

function catalogo(cambios: Partial<SeccionDeCatalogo> = {}): SeccionDeCatalogo {
  return { ...structuredClone(MUESTRA), ...cambios };
}

function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

function grilla(seccion: SeccionDeCatalogo): Document {
  return documentoDe(renderToStaticMarkup(<Grilla seccion={seccion} ajustes={AJUSTES} />));
}

function lista(seccion: SeccionDeCatalogo): Document {
  return documentoDe(renderToStaticMarkup(<Lista seccion={{ ...seccion, variante: "lista" }} ajustes={AJUSTES} />));
}

/** El estilo en línea de un elemento, sin espacios: `aspect-ratio:1 / 1` y `aspect-ratio:1/1` son lo mismo. */
function estiloDe(elemento: Element): string {
  return (elemento.getAttribute("style") ?? "").replace(/\s+/g, "");
}

describe("el catálogo en grilla, desde el servidor", () => {
  it("el servidor dibuja los primeros 12, con el botón de Ver más", () => {
    const documento = grilla(catalogo({ productos: productosDeMuestra(30) }));

    expect(documento.querySelectorAll("[data-producto]").length).toBe(12);
    expect(documento.querySelector("[data-ver-mas]")?.textContent).toBe(MUESTRA.textos.verMas);
    // Con 12 o menos no hay nada más que mostrar.
    expect(grilla(catalogo({ productos: productosDeMuestra(12) })).querySelector("[data-ver-mas]")).toBeNull();
  });

  it("los filtros aparecen con 9 productos o más y dos valores distintos", () => {
    const documento = grilla(catalogo({ productos: productosDeMuestra(9) }));

    const filtros = documento.querySelector("[data-filtros]");
    expect(filtros).not.toBeNull();
    const botones = [...filtros!.querySelectorAll("button")];
    expect(botones[0]!.textContent).toBe(MUESTRA.textos.todos);
    expect(botones[0]!.getAttribute("aria-pressed")).toBe("true");
    // Los géneros y las familias de esos nueve, con su etiqueta del contrato, sin repetir.
    const productos = productosDeMuestra(9);
    const etiquetas = new Set([...productos.map((p) => p.genero!.etiqueta), ...productos.map((p) => p.familia!.etiqueta)]);
    expect(new Set(botones.slice(1).map((boton) => boton.textContent))).toEqual(etiquetas);
    expect(botones.slice(1).every((boton) => boton.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  it("los filtros no aparecen con menos de 9 productos", () => {
    expect(grilla(catalogo({ productos: productosDeMuestra(8) })).querySelector("[data-filtros]")).toBeNull();
  });

  it("los filtros no aparecen con 9 productos o más si todos tienen el mismo género y la misma familia", () => {
    const iguales = productosDeMuestra(10).map((producto) => ({ ...producto, genero: MUESTRA.productos[0]!.genero, familia: MUESTRA.productos[0]!.familia }));

    expect(grilla(catalogo({ productos: iguales })).querySelector("[data-filtros]")).toBeNull();
  });

  it("los filtros no aparecen ni con mostrarFiltros apagado", () => {
    const documento = grilla(catalogo({ productos: productosDeMuestra(18), mostrarFiltros: false }));

    expect(documento.querySelector("[data-filtros]")).toBeNull();
    expect(documento.querySelectorAll("[data-producto]").length).toBe(12);
  });

  it("con 4 productos o menos es una fila sin filtros", () => {
    for (const cantidad of [1, 4]) {
      const documento = grilla(catalogo({ productos: productosDeMuestra(cantidad) }));

      expect(documento.querySelector("[data-una-fila]"), `${cantidad}`).not.toBeNull();
      expect(documento.querySelector("[data-filtros]")).toBeNull();
      expect(documento.querySelectorAll("[data-producto]").length).toBe(cantidad);
    }
    expect(grilla(catalogo({ productos: productosDeMuestra(5) })).querySelector("[data-una-fila]")).toBeNull();
  });

  it("los productos no tienen borde ni sombra de tarjeta", () => {
    const documento = grilla(catalogo());
    const productos = [...documento.querySelectorAll("[data-producto]")];

    expect(productos.length).toBe(12);
    for (const producto of productos) {
      for (const elemento of [producto, ...producto.querySelectorAll("*")]) {
        const estilo = estiloDe(elemento);
        expect(estilo, elemento.tagName).not.toMatch(/box-shadow|(?:^|;)border(?:-width)?:(?!none|0)/);
      }
    }
  });

  it("la foto de un producto llena su caja 1:1 y los primeros 12 no cargan tarde", () => {
    const documento = grilla(catalogo());

    const fotos = [...documento.querySelectorAll("[data-producto] img")];
    expect(fotos.length).toBe(12);
    for (const foto of fotos) {
      expect(estiloDe(foto)).toContain("object-fit:cover");
      expect(foto.getAttribute("loading")).not.toBe("lazy");
      const caja = foto.closest("[data-foto]")!;
      expect(estiloDe(caja)).toContain("aspect-ratio:1/1");
    }
  });

  it("sin foto, el producto dibuja la silueta cuadrada con drop", () => {
    const documento = grilla(structuredClone(seccionesSinFotosDePerfumes.catalogo));

    const cajas = [...documento.querySelectorAll("[data-producto] [data-foto]")];
    expect(cajas.length).toBe(12);
    expect(documento.querySelector("[data-producto] img")).toBeNull();
    for (const caja of cajas) {
      expect(estiloDe(caja)).toContain("aspect-ratio:1/1");
      expect(caja.querySelector("div[aria-hidden] i")?.getAttribute("class")).toBe("ph-light ph-drop");
    }
  });

  it("el precio de un producto se ve sin JavaScript", () => {
    const documento = grilla(catalogo());

    // Cada producto con su precio en el HTML del servidor, y nada entre el producto y la sección arranca con opacidad 0.
    const productos = [...documento.querySelectorAll("[data-producto]")];
    for (const producto of productos) {
      expect(producto.querySelector("[data-precio]"), producto.textContent ?? "").not.toBeNull();
      for (let elemento: Element | null = producto; elemento && elemento.tagName !== "SECTION"; elemento = elemento.parentElement) {
        expect(estiloDe(elemento)).not.toMatch(/opacity:0(?![.\d])/);
      }
    }
    expect(productos[0]!.textContent).toContain("82.400");
  });

  it("la tarjeta sin familia no deja un hueco: ni la línea, ni un texto suelto", () => {
    const conFamilia = productosDeMuestra(1)[0]!;
    const sinFamilia = { ...conFamilia, familia: null, genero: null };
    const botonDe = (producto: typeof conFamilia) => grilla(catalogo({ productos: [producto] })).querySelector("[data-producto] button[aria-haspopup='dialog']")!;

    // Con familia hay cuatro cajas en el botón (foto, casa, nombre y familia); sin ella, tres, y ningún texto de más.
    expect(botonDe(conFamilia).querySelectorAll(":scope > span").length).toBe(4);
    const boton = botonDe(sinFamilia);
    expect(boton.querySelectorAll(":scope > span").length).toBe(3);
    expect(boton.textContent).not.toContain(conFamilia.familia!.etiqueta);
    expect(boton.textContent).not.toMatch(/null|undefined/);
  });

  describe("la línea bajo el nombre", () => {
    const base = productosDeMuestra(1)[0]!;
    const cajasDe = (producto: typeof base) => grilla(catalogo({ productos: [producto] })).querySelector("[data-producto] button[aria-haspopup='dialog']")!;
    const notas = (producto: typeof base) => cajasDe(producto).querySelector("[data-notas-simples]");

    it("la tarjeta muestra las notas simples en una línea", () => {
      const boton = cajasDe({ ...base, notasSimples: ["ciruela", "cacao", "vainilla"] });

      expect(boton.querySelector("[data-notas-simples]")?.textContent).toBe("ciruela, cacao y vainilla");
      // Una sola línea más: foto, casa, nombre y notas.
      expect(boton.querySelectorAll(":scope > span").length).toBe(4);
    });

    it("con notas simples la familia no se repite, y sin notas la tarjeta muestra la familia", () => {
      expect(cajasDe({ ...base, notasSimples: ["ciruela", "cacao"] }).textContent).not.toContain(base.familia!.etiqueta);

      const sinNotas = cajasDe({ ...base, notasSimples: [] });
      expect(sinNotas.querySelector("[data-notas-simples]")).toBeNull();
      expect(sinNotas.textContent).toContain(base.familia!.etiqueta);
    });

    it("sin notas simples ni familia no dibuja nada más, ni un texto suelto", () => {
      const boton = cajasDe({ ...base, notasSimples: [], familia: null });

      expect(notas({ ...base, notasSimples: [], familia: null })).toBeNull();
      expect(boton.querySelectorAll(":scope > span").length).toBe(3);
      expect(boton.textContent).not.toMatch(/null|undefined/);
    });

    it("la unión de las notas la escribe el idioma: «e» delante de una «i», y una sola nota va sola", () => {
      expect(notas({ ...base, notasSimples: ["cacao", "incienso"] })?.textContent).toBe("cacao e incienso");
      expect(notas({ ...base, notasSimples: ["ciruela"] })?.textContent).toBe("ciruela");
    });

    it("las notas se guardan en minúscula y se leen con la primera letra en mayúscula, por CSS", () => {
      const hoja = renderToStaticMarkup(<Grilla seccion={catalogo({ productos: [{ ...base, notasSimples: ["ciruela"] }] })} ajustes={AJUSTES} />);

      expect(notas({ ...base, notasSimples: ["ciruela"] })?.className).toBe("catalogo-notas");
      expect(/\.catalogo-notas::first-letter\s*\{[^}]*text-transform:\s*uppercase/.test(hoja)).toBe(true);
    });
  });

  it("cada producto muestra la casa, el nombre, la familia y la presentación de su precio", () => {
    const documento = grilla(catalogo());
    const primero = documento.querySelector("[data-producto]")!;
    const producto = MUESTRA.productos[0]!;

    for (const texto of [producto.casa, producto.nombre, producto.familia!.etiqueta, producto.presentaciones[0]!.etiqueta]) {
      expect(primero.textContent).toContain(texto);
    }
    // Lo que abre la ficha es un botón del producto: con el nombre y la casa.
    const boton = primero.querySelector("button[aria-haspopup='dialog']")!;
    const nombre = (boton.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent);
    expect(nombre).toEqual([producto.casa, producto.nombre]);
  });

  it("un catálogo sin productos no se dibuja", () => {
    expect(renderToStaticMarkup(<Grilla seccion={catalogo({ productos: [] })} ajustes={AJUSTES} />)).toBe("");
    expect(renderToStaticMarkup(<Lista seccion={catalogo({ productos: [], variante: "lista" })} ajustes={AJUSTES} />)).toBe("");
  });
});

describe("el catálogo en lista, desde el servidor", () => {
  it("la lista agrupa por casa", () => {
    const documento = lista(catalogo());
    const grupos = [...documento.querySelectorAll("[data-casa]")];

    // Una vez cada casa, en el orden en que aparece; adentro, solo sus productos.
    expect(grupos.map((grupo) => grupo.querySelector("h3")?.textContent)).toEqual(["Dar Al Rimal", "Velarde", "Atelier Pirané"]);
    for (const grupo of grupos) {
      const casa = grupo.getAttribute("data-casa");
      const nombres = [...grupo.querySelectorAll("[data-producto]")].map((fila) => fila.getAttribute("data-producto"));
      expect(nombres.length).toBeGreaterThan(0);
      for (const nombre of nombres) expect(MUESTRA.productos.find((producto) => String(producto.id) === nombre)?.casa).toBe(casa);
    }
    // Los primeros 12, como la grilla.
    expect(documento.querySelectorAll("[data-producto]").length).toBe(12);
  });

  it("cada presentación tiene su precio y su consulta por WhatsApp", () => {
    const documento = lista(catalogo());
    const producto = MUESTRA.productos[0]!;
    const fila = documento.querySelector(`[data-producto="${producto.id}"]`)!;
    const presentaciones = [...fila.querySelectorAll("[data-presentacion]")];

    expect(presentaciones.length).toBe(producto.presentaciones.length);
    presentaciones.forEach((presentacion, i) => {
      const { etiqueta } = producto.presentaciones[i]!;
      expect(presentacion.textContent).toContain(etiqueta);
      expect(presentacion.querySelector("[data-precio]")).not.toBeNull();
      const consulta = presentacion.querySelector("a")!;
      const mensaje = MUESTRA.mensajeDeConsulta.replace("{producto}", producto.nombre).replace("{presentacion}", etiqueta);
      expect(consulta.getAttribute("href")).toBe(`https://wa.me/${AJUSTES.datosDeContacto.whatsapp}?text=${encodeURIComponent(mensaje)}`);
      expect(consulta.getAttribute("aria-label")).toBe(`${MUESTRA.textos.consultar}: ${producto.nombre}, ${etiqueta}`);
    });
  });

  it("la miniatura de la lista llena su caja y sin foto dibuja la silueta con drop", () => {
    const conFoto = lista(catalogo());
    const sinFoto = lista(structuredClone(seccionesSinFotosDePerfumes.catalogo));

    for (const foto of conFoto.querySelectorAll("[data-producto] img")) expect(estiloDe(foto)).toContain("object-fit:cover");
    expect(sinFoto.querySelector("[data-producto] [data-foto] i")?.getAttribute("class")).toBe("ph-light ph-drop");
  });
});

/*
 * Un producto de un comercio (diseño del molde de comercios, 5.2): la marca puede quedar vacía y, con una sola opción, su nombre
 * también. Lo que falta no se dibuja: ni el elemento ni el espacio que ocupaba.
 */

/** Los elementos de texto que quedaron vacíos (o en blanco): una línea en blanco que se ve o un nombre vacío que se lee. */
function textosVacios(raiz: ParentNode): string[] {
  return [...raiz.querySelectorAll("p, span, h2, h3, h4, legend, label")]
    .filter((elemento) => elemento.children.length === 0 && (elemento.textContent ?? "").trim() === "")
    .map((elemento) => elemento.outerHTML);
}

/** Lo que se lee como nombre de un elemento con `aria-labelledby`: el texto de cada id, que tiene que existir. */
function nombreLeido(documento: Document, elemento: Element): string[] {
  return (elemento.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent ?? `(falta ${id})`);
}

const SIN_NOMBRE = { monto: 18500, desde: false, promocional: null, promocionHasta: null } as const;

/** Un producto de la muestra como lo cargaría un comercio: sin datos de perfume, con la marca y las opciones que se pidan. */
function deUnComercio(indice: number, cambios: Partial<Producto> = {}): Producto {
  return {
    ...structuredClone(MUESTRA.productos[indice % MUESTRA.productos.length]!),
    id: 700 + indice,
    nombre: `Remera ${indice}`,
    casa: "",
    genero: null,
    familia: null,
    notasSimples: [],
    notas: { salida: null, corazon: null, fondo: null },
    paraCuando: { momentos: [], estaciones: [], frase: null },
    ...cambios,
  };
}

function ficha(producto: Producto, seccion: SeccionDeCatalogo = catalogo()): Document {
  return documentoDe(renderToStaticMarkup(<FichaDeProducto producto={producto} seccion={seccion} ajustes={AJUSTES} alCerrar={() => undefined} />));
}

describe("un producto sin marca o con una sola opción sin nombre (molde de comercios)", () => {
  it("la tarjeta de un producto sin marca no dibuja la línea de la marca", () => {
    // Vacía o en blanco es lo mismo: sin marca.
    const productos = [deUnComercio(1), deUnComercio(2, { casa: "   " }), deUnComercio(3, { casa: "Costanera" })];
    const documento = grilla(catalogo({ productos }));

    for (const producto of productos.slice(0, 2)) {
      const tarjeta = documento.querySelector(`[data-producto="${producto.id}"]`)!;
      expect(tarjeta.querySelector("[id$='-casa']"), producto.nombre).toBeNull();
      expect(textosVacios(tarjeta), producto.nombre).toEqual([]);
      // El botón se nombra con el nombre del producto, sin un id que no existe.
      expect(nombreLeido(documento, tarjeta.querySelector("button")!), producto.nombre).toEqual([producto.nombre]);
    }
    // Con marca, la de siempre.
    const conMarca = documento.querySelector(`[data-producto="${productos[2]!.id}"]`)!;
    expect(nombreLeido(documento, conMarca.querySelector("button")!)).toEqual(["Costanera", productos[2]!.nombre]);
  });

  it("la ficha tampoco", () => {
    const documento = ficha(deUnComercio(1));

    expect(textosVacios(documento.querySelector(".catalogo-ficha-datos")!)).toEqual([]);
    expect(documento.querySelector(".catalogo-ficha-datos")!.firstElementChild?.tagName).toBe("H2");
    // Con marca, la marca va primero, como siempre.
    expect(ficha(deUnComercio(1, { casa: "Costanera" })).querySelector(".catalogo-ficha-datos")!.firstElementChild?.textContent).toBe("Costanera");
  });

  it("una sola opción sin nombre muestra solo el precio", () => {
    const remera = deUnComercio(1, { presentaciones: [{ etiqueta: "", precio: SIN_NOMBRE }] });
    const seccion = catalogo({ productos: [remera], mensajeDeConsulta: "Hola, quiero consultar por {producto} ({presentacion})." });

    // En la tarjeta de la grilla: el precio, sin un rótulo vacío al lado.
    const tarjeta = grilla(seccion).querySelector(`[data-producto="${remera.id}"]`)!;
    expect(tarjeta.querySelector("[data-precio]")).not.toBeNull();
    expect(textosVacios(tarjeta)).toEqual([]);
    // En la ficha: el precio y la consulta, con el mensaje sin paréntesis vacíos.
    const enLaFicha = ficha(remera, seccion);
    const opcion = enLaFicha.querySelector(".catalogo-presentacion")!;
    expect(opcion.querySelector("[data-precio]")).not.toBeNull();
    expect(textosVacios(opcion)).toEqual([]);
    expect(decodeURIComponent(opcion.querySelector("a")!.getAttribute("href") ?? "")).toContain("text=Hola, quiero consultar por Remera 1.");
    // En la lista: el precio y la consulta, que se nombra sin una coma suelta.
    const fila = lista(seccion).querySelector("[data-presentacion]")!;
    expect(fila.querySelector("[data-precio]")).not.toBeNull();
    expect(textosVacios(fila)).toEqual([]);
    expect(fila.querySelector("a")!.getAttribute("aria-label")).toBe(`${seccion.textos.consultar}: Remera 1`);
    expect(decodeURIComponent(fila.querySelector("a")!.getAttribute("href") ?? "")).toContain("text=Hola, quiero consultar por Remera 1.");
  });

  it("la lista pone los productos sin marca en un grupo sin título", () => {
    const productos = [
      deUnComercio(1, { casa: "Costanera" }),
      deUnComercio(2),
      deUnComercio(3, { casa: "Norte" }),
      deUnComercio(4, { casa: "  " }),
      deUnComercio(5, { casa: "costanera" }),
    ];
    const documento = lista(catalogo({ productos }));

    const grupos = [...documento.querySelectorAll("[data-casa]")].map((grupo) => ({
      titulo: grupo.querySelector("h3")?.textContent ?? null,
      productos: [...grupo.querySelectorAll("[data-nombre]")].map((nombre) => nombre.textContent),
    }));
    // Las marcas en el orden en que aparecen y, al final, los que no tienen, sin título.
    expect(grupos).toEqual([
      { titulo: "Costanera", productos: ["Remera 1", "Remera 5"] },
      { titulo: "Norte", productos: ["Remera 3"] },
      { titulo: null, productos: ["Remera 2", "Remera 4"] },
    ]);
    expect(textosVacios(documento)).toEqual([]);
    // Sin ninguna marca, un solo grupo sin título.
    const sinMarcas = lista(catalogo({ productos: [deUnComercio(1), deUnComercio(2)] }));
    expect(sinMarcas.querySelectorAll("[data-casa]").length).toBe(1);
    expect(sinMarcas.querySelector("h3")).toBeNull();
  });

  it("los filtros se llaman como dice la sección", () => {
    const categorias = ["Remeras", "Calzado", "Remeras", "Accesorios", "Calzado", "Remeras", "Calzado", "Remeras", "Accesorios"];
    const productos = categorias.map((categoria, i) => deUnComercio(i, { categoria, casa: i % 2 === 0 ? "Costanera" : "Norte" }));
    const seccion = catalogo({
      productos,
      gruposDeFiltros: ["categoria", "casa"],
      etiquetasDeLosFiltros: { categoria: "Categoría", casa: "Marca" },
    });

    for (const documento of [grilla(seccion), lista(seccion)]) {
      const grupos = [...documento.querySelectorAll("[data-filtros] [role='group']")];
      expect(grupos.map((grupo) => grupo.getAttribute("aria-label"))).toEqual(["Categoría", "Marca"]);
    }
  });
});
