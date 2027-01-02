import type { Producto, SeccionDeDestacados, SeccionDePromociones } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes, seccionesMaximasDePerfumes, seccionesMinimasDePerfumes, seccionesSinFotosDePerfumes } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_CATALOGO } from "../src";

/**
 * Destacados y promociones tal como las dibuja el servidor (diseño del molde de perfumerías, secciones 6.2 y 6.3, y D47): lo que
 * se ve antes de que cargue JavaScript. La ficha de un destacado está en `destacadosEnElNavegador.test.tsx`.
 */

const AJUSTES = contenidoDeAcosta.ajustes;
const DESTACADOS = seccionesDeMuestraDePerfumes.destacados;
const PROMOCIONES = seccionesDeMuestraDePerfumes.promociones;

type VarianteDeDestacados = SeccionDeDestacados["variante"];
type VarianteDePromociones = SeccionDePromociones["variante"];

const VARIANTES_DE_DESTACADOS: readonly VarianteDeDestacados[] = ["protagonista", "tira"];
const VARIANTES_DE_PROMOCIONES: readonly VarianteDePromociones[] = ["precios", "vitrina"];

function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

function destacados(cambios: Partial<SeccionDeDestacados> = {}): SeccionDeDestacados {
  return { ...structuredClone(DESTACADOS), ...cambios };
}

function promociones(cambios: Partial<SeccionDePromociones> = {}): SeccionDePromociones {
  return { ...structuredClone(PROMOCIONES), ...cambios };
}

function htmlDeDestacados(seccion: SeccionDeDestacados): string {
  const Componente = REGISTRO_DE_CATALOGO.destacados![seccion.variante]!;
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={AJUSTES} />);
}

function htmlDePromociones(seccion: SeccionDePromociones): string {
  const Componente = REGISTRO_DE_CATALOGO.promociones![seccion.variante]!;
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={AJUSTES} />);
}

function deDestacados(variante: VarianteDeDestacados, cambios: Partial<SeccionDeDestacados> = {}): Document {
  return documentoDe(htmlDeDestacados(destacados({ variante, ...cambios })));
}

function dePromociones(variante: VarianteDePromociones, cambios: Partial<SeccionDePromociones> = {}): Document {
  return documentoDe(htmlDePromociones(promociones({ variante, ...cambios })));
}

/** El estilo en línea de un elemento, sin espacios: `aspect-ratio:4 / 5` y `aspect-ratio:4/5` son lo mismo. */
function estiloDe(elemento: Element): string {
  return (elemento.getAttribute("style") ?? "").replace(/\s+/g, "");
}

/** El texto que ve el visitante: sin las hojas de estilo, que también son texto del documento. */
function textoVisible(documento: Document): string {
  const copia = documento.body.cloneNode(true) as HTMLElement;
  for (const estilo of copia.querySelectorAll("style")) estilo.remove();
  return copia.textContent ?? "";
}

function nombresDe(elementos: Iterable<Element>): string[] {
  return [...elementos].map((elemento) => elemento.querySelector("[data-nombre]")?.textContent ?? "");
}

/** Los productos de la muestra que tienen alguna presentación en promoción. */
function conPromocion(producto: Producto): boolean {
  return producto.presentaciones.some(({ precio }) => precio.promocional !== null);
}

describe("los destacados en protagonista", () => {
  it("un protagonista sin género ni familia no deja una coma suelta", () => {
    const producto: Producto = { ...DESTACADOS.productos[0]!, genero: null, familia: null };
    const protagonista = deDestacados("protagonista", { productos: [producto] }).querySelector("[data-protagonista]")!;

    expect(protagonista.querySelector("[data-nombre]")!.nextElementSibling?.textContent).toBe(producto.descripcion);
    expect(textoVisible(documentoDe(protagonista.outerHTML))).not.toMatch(/(^|\s),(\s|$)/);
  });

  it("con familia y género los dice, en ese orden y separados por una coma", () => {
    const producto = DESTACADOS.productos[0]!;
    const protagonista = deDestacados("protagonista", { productos: [producto] }).querySelector("[data-protagonista]")!;

    expect(protagonista.textContent).toContain(`${producto.familia!.etiqueta}, ${producto.genero!.etiqueta}`);
  });

  it("el protagonista es el primero y los demás van en una fila", () => {
    const documento = deDestacados("protagonista");

    const protagonista = documento.querySelector("[data-protagonista]")!;
    expect(protagonista).not.toBeNull();
    expect(protagonista.querySelector("[data-nombre]")?.textContent).toBe(DESTACADOS.productos[0]!.nombre);
    // Los otros tres van debajo, en el orden que eligió el cliente, y el primero no se repite en la fila.
    const fila = documento.querySelector("[data-fila-compacta]")!;
    expect(nombresDe(fila.querySelectorAll("[data-producto]"))).toEqual(DESTACADOS.productos.slice(1).map((producto) => producto.nombre));
    expect(fila.textContent).not.toContain(DESTACADOS.productos[0]!.nombre);
    expect(protagonista.compareDocumentPosition(fila) & 4).toBeTruthy();
  });

  it("uno solo es el protagonista sin fila", () => {
    const documento = deDestacados("protagonista", { productos: [DESTACADOS.productos[0]!] });

    expect(documento.querySelector("[data-protagonista]")).not.toBeNull();
    expect(documento.querySelector("[data-fila-compacta]")).toBeNull();
    expect(documento.querySelectorAll("[data-producto]").length).toBe(0);
  });

  it("el protagonista trae todo lo del producto a la vista: casa, descripción, notas, precios y una consulta por presentación", () => {
    const producto: Producto = DESTACADOS.productos.find((candidato) => candidato.presentaciones.length > 1) ?? DESTACADOS.productos[0]!;
    const documento = deDestacados("protagonista", { productos: [producto] });
    const protagonista = documento.querySelector("[data-protagonista]")!;

    for (const texto of [producto.casa, producto.nombre, producto.descripcion ?? "", producto.notas.salida ?? "", producto.notas.corazon ?? "", producto.notas.fondo ?? "", DESTACADOS.textos.salida, DESTACADOS.textos.corazon, DESTACADOS.textos.fondo]) {
      expect(protagonista.textContent, texto).toContain(texto);
    }
    expect(protagonista.querySelectorAll("[data-precio]").length).toBe(producto.presentaciones.length);
    const consultas = [...protagonista.querySelectorAll("a[data-boton-de-accion]")];
    expect(consultas.length).toBe(producto.presentaciones.length);
    // Cada consulta es el botón lleno de siempre, con el mensaje de esa presentación (D29, DP5).
    for (const [posicion, consulta] of consultas.entries()) {
      expect(consulta.textContent).toBe(DESTACADOS.textos.consultar);
      expect(decodeURIComponent(consulta.getAttribute("href") ?? "")).toContain(`${producto.nombre} en ${producto.presentaciones[posicion]!.etiqueta}`);
    }
  });

  it("la foto del protagonista llena una caja 4:5 y las de la fila, la suya, y solo la primera no carga tarde", () => {
    const documento = deDestacados("protagonista");

    const fotos = [...documento.querySelectorAll("img")];
    expect(fotos.length).toBe(DESTACADOS.productos.length);
    for (const foto of fotos) {
      expect(estiloDe(foto)).toContain("object-fit:cover");
      expect(estiloDe(foto.closest("[data-foto]")!)).toContain("aspect-ratio:4/5");
    }
    expect(fotos[0]!.getAttribute("loading")).not.toBe("lazy");
    for (const foto of fotos.slice(1)) expect(foto.getAttribute("loading")).toBe("lazy");
  });

  it("cada destacado de la fila trae su precio, con la promoción si la tiene", () => {
    const documento = deDestacados("protagonista");

    const filas = [...documento.querySelectorAll("[data-fila-compacta] [data-producto]")];
    expect(filas.length).toBe(3);
    for (const fila of filas) expect(fila.querySelectorAll("[data-precio]").length).toBe(1);
    // Midad Noir está en promoción: se ve el precio de antes tachado y el de ahora.
    expect(filas[0]!.querySelector("[data-precio-anterior]")).not.toBeNull();
    expect(filas[0]!.querySelector("[data-precio-promocional]")).not.toBeNull();
  });

  it("la fila compacta no es una fila de tarjetas: sin borde ni sombra", () => {
    const documento = deDestacados("protagonista");

    for (const producto of documento.querySelectorAll("[data-fila-compacta] [data-producto]")) {
      for (const elemento of [producto, ...producto.querySelectorAll("*")]) {
        expect(estiloDe(elemento), elemento.tagName).not.toMatch(/box-shadow|(?:^|;)border(?:-width)?:(?!none|0)/);
      }
    }
  });
});

describe("los destacados en tira", () => {
  it("cada destacado es una foto 4:5 con su nombre y su precio debajo", () => {
    const documento = deDestacados("tira");

    const figuras = [...documento.querySelectorAll("figure[data-producto]")];
    expect(nombresDe(figuras)).toEqual(DESTACADOS.productos.map((producto) => producto.nombre));
    for (const figura of figuras) {
      const caja = figura.querySelector("[data-foto]")!;
      expect(estiloDe(caja)).toContain("aspect-ratio:4/5");
      expect(estiloDe(figura.querySelector("img")!)).toContain("object-fit:cover");
      // Debajo de la foto, nunca encima: ni el nombre ni el precio están dentro de su caja.
      expect(caja.textContent).toBe("");
      expect(caja.querySelector("[data-precio]")).toBeNull();
      expect(caja.compareDocumentPosition(figura.querySelector("[data-nombre]")!) & 4).toBeTruthy();
      expect(caja.compareDocumentPosition(figura.querySelector("[data-precio]")!) & 4).toBeTruthy();
    }
  });

  it("solo la primera foto no carga tarde", () => {
    const fotos = [...deDestacados("tira").querySelectorAll("figure img")];

    expect(fotos[0]!.getAttribute("loading")).not.toBe("lazy");
    for (const foto of fotos.slice(1)) expect(foto.getAttribute("loading")).toBe("lazy");
  });

  it("la pista se llama como el título de la sección", () => {
    const documento = deDestacados("tira");

    const pista = documento.querySelector("[role=region]")!;
    expect(documento.getElementById(pista.getAttribute("aria-labelledby")!)?.textContent).toBe(DESTACADOS.titulo);
  });
});

describe("los destacados, en cualquier variante", () => {
  it("sin productos no dibujan nada", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      expect(htmlDeDestacados(destacados({ variante, productos: [] })), variante).toBe("");
    }
  });

  it("los productos y sus precios se ven sin JavaScript: ninguno entra con Reveal desde opacidad 0", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      const documento = deDestacados(variante);

      const productos = [...documento.querySelectorAll("[data-producto], [data-protagonista]")];
      expect(productos.length, variante).toBeGreaterThan(0);
      for (const producto of productos) {
        for (let ancestro: Element | null = producto; ancestro !== null; ancestro = ancestro.parentElement) {
          expect(estiloDe(ancestro), `${variante} ${ancestro.tagName}`).not.toContain("opacity:0");
        }
      }
      // El título sí entra con Reveal: es lo único.
      expect(estiloDe(documento.querySelector("h2")!.parentElement!)).toContain("opacity:0");
    }
  });

  it("el título y la bajada son los de la sección y la sección lleva su ancla", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      const documento = deDestacados(variante);

      expect(documento.querySelector("section")?.id).toBe("destacados");
      expect(documento.querySelector("h2")?.textContent).toBe(DESTACADOS.titulo);
      expect(documento.body.textContent).toContain(DESTACADOS.bajada);
    }
  });

  it("el máximo (cuatro productos de seis presentaciones con todos los textos en su tope) se dibuja entero", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      const maxima = { ...seccionesMaximasDePerfumes.destacados, variante };
      const documento = documentoDe(htmlDeDestacados(maxima));

      expect(documento.querySelectorAll("img").length, variante).toBe(4);
      expect(documento.body.textContent, variante).toContain(maxima.productos[0]!.nombre);
    }
  });

  it("sin fotos dibuja la silueta de un producto en la misma caja, sin ninguna imagen", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      const sinFotos = { ...seccionesSinFotosDePerfumes.destacados, variante };
      const documento = documentoDe(htmlDeDestacados(sinFotos));

      expect(documento.querySelectorAll("img").length, variante).toBe(0);
      const siluetas = [...documento.querySelectorAll("[data-foto] > [aria-hidden=true]")];
      expect(siluetas.length, variante).toBe(sinFotos.productos.length);
      expect(documento.querySelectorAll(".ph-drop").length, variante).toBe(sinFotos.productos.length);
    }
  });

  it("uno solo se dibuja bien en las dos variantes (el mínimo)", () => {
    for (const variante of VARIANTES_DE_DESTACADOS) {
      const documento = documentoDe(htmlDeDestacados({ ...seccionesMinimasDePerfumes.destacados, variante }));

      expect(documento.querySelectorAll("img").length, variante).toBe(1);
    }
  });
});

describe("las promociones", () => {
  it("promociones sin productos no dibuja nada", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      expect(htmlDePromociones(promociones({ variante, productos: [] })), variante).toBe("");
    }
  });

  it("ninguna promoción pone un porcentaje ni va encima de la foto", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      for (const contenido of [seccionesDeMuestraDePerfumes.promociones, seccionesMaximasDePerfumes.promociones, seccionesMinimasDePerfumes.promociones]) {
        const documento = documentoDe(htmlDePromociones({ ...contenido, variante }));

        // Ni «20 %» ni «-15%»: el precio tachado ya dice cuánto bajó.
        expect(textoVisible(documento), variante).not.toContain("%");
        const cajas = [...documento.querySelectorAll("[data-foto]")];
        expect(cajas.length, variante).toBeGreaterThan(0);
        for (const caja of cajas) {
          // La foto está sola en su caja: ningún precio, ninguna etiqueta y ningún elemento encima.
          expect(caja.textContent, variante).toBe("");
          expect(caja.querySelector("[data-precio], s, [style*=absolute]"), variante).toBeNull();
        }
      }
    }
  });

  it("cada promoción muestra el precio de antes tachado, el de ahora y el día en que vence", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante);

      const precios = [...documento.querySelectorAll("[data-precio]")];
      expect(precios.length, variante).toBeGreaterThan(0);
      for (const precio of precios) {
        expect(precio.querySelector("[data-precio-anterior]"), variante).not.toBeNull();
        expect(precio.querySelector("[data-precio-promocional]"), variante).not.toBeNull();
      }
      // Midad Noir vence el 31 de enero; Brisa de Junio no vence nunca y no dice ningún día.
      expect(documento.body.textContent, variante).toContain("Hasta el 31 de enero");
      const brisa = [...documento.querySelectorAll("[data-producto]")].find((producto) => producto.querySelector("[data-nombre]")?.textContent === "Brisa de Junio")!;
      expect(brisa.querySelector("[data-precio-hasta]"), variante).toBeNull();
    }
  });

  it("solo se ven las presentaciones en promoción, no el frasco que está a su precio de siempre", () => {
    const midad = PROMOCIONES.productos.find((producto) => producto.nombre === "Midad Noir")!;
    expect(midad.presentaciones.length).toBe(2);
    expect(conPromocion(midad)).toBe(true);

    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante, { productos: [midad] });

      expect(documento.querySelectorAll("[data-precio]").length, variante).toBe(1);
      expect(documento.body.textContent, variante).toContain("100 ml");
      expect(documento.body.textContent, variante).not.toContain("Decant 10 ml");
    }
  });

  it("cada promoción tiene su consulta por WhatsApp con ese producto y esa presentación", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante);

      const consultas = [...documento.querySelectorAll("a[data-boton-de-accion], a.catalogo-consulta")];
      expect(consultas.length, variante).toBeGreaterThan(0);
      for (const consulta of consultas) expect(decodeURIComponent(consulta.getAttribute("href") ?? ""), variante).toContain("wa.me");
      const hrefs = consultas.map((consulta) => decodeURIComponent(consulta.getAttribute("href") ?? ""));
      expect(hrefs.some((href) => href.includes("Midad Noir en 100 ml")), variante).toBe(true);
    }
  });

  it("los precios se ven sin JavaScript: nada entra con Reveal desde opacidad 0", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante);

      for (const precio of documento.querySelectorAll("[data-precio]")) {
        for (let ancestro: Element | null = precio; ancestro !== null; ancestro = ancestro.parentElement) {
          expect(estiloDe(ancestro), `${variante} ${ancestro.tagName}`).not.toContain("opacity:0");
        }
      }
    }
  });

  it("el título y la bajada son los de la sección y la sección lleva su ancla", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante);

      expect(documento.querySelector("section")?.id).toBe("promociones");
      expect(documento.querySelector("h2")?.textContent).toBe(PROMOCIONES.titulo);
    }
  });

  it("sin fotos dibuja la silueta de un producto en cada caja, sin ninguna imagen", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const sinFotos = { ...seccionesSinFotosDePerfumes.promociones, variante };
      const documento = documentoDe(htmlDePromociones(sinFotos));

      expect(documento.querySelectorAll("img").length, variante).toBe(0);
      expect(documento.querySelectorAll("[data-foto] .ph-drop").length, variante).toBe(sinFotos.productos.length);
    }
  });

  it("el máximo (ocho productos) se dibuja entero", () => {
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const maxima = { ...seccionesMaximasDePerfumes.promociones, variante };
      const documento = documentoDe(htmlDePromociones(maxima));

      expect(documento.querySelectorAll("img").length, variante).toBe(8);
    }
  });
});

describe("la lista de promociones", () => {
  it("cada fila tiene la miniatura cuadrada de su producto, el nombre y la casa", () => {
    const documento = dePromociones("precios");

    const filas = [...documento.querySelectorAll("[data-producto]")];
    expect(nombresDe(filas)).toEqual(PROMOCIONES.productos.map((producto) => producto.nombre));
    for (const [posicion, fila] of filas.entries()) {
      expect(estiloDe(fila.querySelector("[data-foto]")!)).toContain("aspect-ratio:1/1");
      expect(fila.textContent).toContain(PROMOCIONES.productos[posicion]!.casa);
    }
  });

  it("solo la primera miniatura no carga tarde", () => {
    const fotos = [...dePromociones("precios").querySelectorAll("img")];

    expect(fotos[0]!.getAttribute("loading")).not.toBe("lazy");
    for (const foto of fotos.slice(1)) expect(foto.getAttribute("loading")).toBe("lazy");
  });
});

describe("la vitrina de promociones", () => {
  it("la primera promoción es la grande y las demás van aparte, más chicas", () => {
    const documento = dePromociones("vitrina");

    const grande = documento.querySelector("[data-destacada]")!;
    expect(grande.querySelector("[data-nombre]")?.textContent).toBe(PROMOCIONES.productos[0]!.nombre);
    const resto = documento.querySelector("[data-resto]")!;
    expect(nombresDe(resto.querySelectorAll("[data-producto]"))).toEqual(PROMOCIONES.productos.slice(1).map((producto) => producto.nombre));
    expect(grande.compareDocumentPosition(resto) & 4).toBeTruthy();
    expect(resto.contains(grande)).toBe(false);
  });

  it("la foto grande y las chicas llenan su caja 4:5 y los precios van debajo de cada foto", () => {
    const documento = dePromociones("vitrina");

    const items = [...documento.querySelectorAll("[data-destacada], [data-resto] [data-producto]")];
    expect(items.length).toBe(PROMOCIONES.productos.length);
    for (const item of items) {
      const caja = item.querySelector("[data-foto]")!;
      expect(estiloDe(caja)).toContain("aspect-ratio:4/5");
      expect(estiloDe(item.querySelector("img")!)).toContain("object-fit:cover");
      expect(caja.compareDocumentPosition(item.querySelector("[data-precio]")!) & 4).toBeTruthy();
    }
  });

  it("una sola promoción es la grande y no deja una grilla vacía", () => {
    const documento = dePromociones("vitrina", { productos: [PROMOCIONES.productos[0]!] });

    expect(documento.querySelector("[data-destacada]")).not.toBeNull();
    expect(documento.querySelector("[data-resto]")).toBeNull();
  });

  it("solo la foto grande no carga tarde", () => {
    const fotos = [...dePromociones("vitrina").querySelectorAll("img")];

    expect(fotos[0]!.getAttribute("loading")).not.toBe("lazy");
    for (const foto of fotos.slice(1)) expect(foto.getAttribute("loading")).toBe("lazy");
  });
});

/*
 * Un producto de un comercio (diseño del molde de comercios, 5.2): la marca puede quedar vacía y, con una sola opción, su nombre
 * también. Las secciones que dibujan la marca la omiten sin dejar una línea en blanco, y una opción sin nombre deja solo el precio.
 */

/** Los elementos de texto que quedaron vacíos (o en blanco): una línea en blanco que se ve o un nombre vacío que se lee. */
function textosVacios(raiz: ParentNode): string[] {
  return [...raiz.querySelectorAll("p, span, h2, h3, h4")]
    .filter((elemento) => elemento.children.length === 0 && (elemento.textContent ?? "").trim() === "")
    .map((elemento) => elemento.outerHTML);
}

/** Un producto en promoción de la muestra como lo cargaría un comercio: sin marca, con los cambios que se pidan. */
function sinMarca(producto: Producto, cambios: Partial<Producto> = {}): Producto {
  return { ...structuredClone(producto), casa: "", genero: null, familia: null, notasSimples: [], ...cambios };
}

describe("las secciones de productos con un producto de un comercio", () => {
  it("protagonista, precios y vitrina sin marca no dejan línea en blanco", () => {
    const destacadosSinMarca = DESTACADOS.productos.map((producto, i) => sinMarca(producto, { casa: i === 1 ? "  " : "" }));
    const promocionesSinMarca = PROMOCIONES.productos.map((producto) => sinMarca(producto));
    expect(destacadosSinMarca.length).toBeGreaterThan(1);
    expect(promocionesSinMarca.length).toBeGreaterThan(1);

    for (const variante of VARIANTES_DE_DESTACADOS) {
      const documento = deDestacados(variante, { productos: destacadosSinMarca });
      expect(textosVacios(documento), variante).toEqual([]);
      expect(documento.querySelector("[id$='-casa']"), variante).toBeNull();
      // Cada botón se nombra con lo que existe: el nombre del producto.
      for (const boton of documento.querySelectorAll("button[aria-labelledby]")) {
        const nombre = (boton.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent ?? `(falta ${id})`);
        expect(nombre.length, variante).toBe(1);
        expect(destacadosSinMarca.map((producto) => producto.nombre), variante).toContain(nombre[0]);
      }
    }
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      expect(textosVacios(dePromociones(variante, { productos: promocionesSinMarca })), variante).toEqual([]);
    }
    // Con marca, se ve como siempre.
    for (const variante of VARIANTES_DE_PROMOCIONES) {
      expect(textoVisible(dePromociones(variante)), variante).toContain(PROMOCIONES.productos[0]!.casa);
    }
  });

  it("una opción sin nombre en promoción muestra el precio y la promoción sin paréntesis vacíos", () => {
    const enPromocion = PROMOCIONES.productos.find(conPromocion)!;
    const precio = enPromocion.presentaciones.find(({ precio }) => precio.promocional !== null)!.precio;
    const remera = sinMarca(enPromocion, { nombre: "Remera Siesta Larga", presentaciones: [{ etiqueta: "", precio }] });
    // Dos: en la vitrina, la primera es la grande y la segunda, una chica, que dibujan sus opciones cada una a su manera.
    const productos = [remera, { ...remera, id: remera.id + 1, nombre: "Remera Siesta Corta" }];
    const mensajeDeConsulta = "Hola, quiero consultar por {producto} ({presentacion}).";

    for (const variante of VARIANTES_DE_PROMOCIONES) {
      const documento = dePromociones(variante, { productos, mensajeDeConsulta });
      const filas = [...documento.querySelectorAll("[data-producto]")];
      expect(filas.length, variante).toBe(2);
      for (const fila of filas) {
        expect(fila.querySelector("[data-precio-anterior]"), variante).not.toBeNull();
        expect(fila.querySelector("[data-precio-promocional]"), variante).not.toBeNull();
      }
      expect(textosVacios(documento), variante).toEqual([]);
      const consultas = [...documento.querySelectorAll("a[data-boton-de-accion], a.catalogo-consulta")];
      expect(consultas.length, variante).toBe(2);
      consultas.forEach((consulta, i) => {
        const nombre = productos[i]!.nombre;
        expect(decodeURIComponent(consulta.getAttribute("href") ?? ""), variante).toContain(`text=Hola, quiero consultar por ${nombre}.`);
        // El nombre de la consulta no termina en una coma suelta.
        const rotulo = consulta.getAttribute("aria-label");
        if (rotulo !== null) expect(rotulo, variante).toBe(`${PROMOCIONES.textos.consultar}: ${nombre}`);
      });
      expect(textoVisible(documento), variante).not.toContain("()");
    }
  });
});
