import type { Producto, SeccionDeCatalogo, SeccionDeDestacados, SeccionDePromociones } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO, Renderizador } from "../src";
import { LeyendaIlustrativa } from "../src/basicos";
import { crearRegistroDeLujo } from "../src/lujo";
import { MANIFIESTO_DE_LA_ESTRELLA, seccionDeEstrella } from "./soporte/estrella";
import { DIAPOSITIVAS_DE_PRUEBA, MANIFIESTO_DE_PRUEBA, seccionDePasarela } from "./soporte/pasarela";

/**
 * La leyenda «Imagen ilustrativa» (diseño del sitio de decants, sección 16): toda sección que dibuja la foto de un producto la
 * escribe debajo de la foto, nunca dentro de su caja, cuando el contrato dice que la foto está marcada. El texto sale de
 * `ajustes.textosDeFotos`, ningún componente lo escribe. Lo que se prueba es lo que dibuja el servidor.
 */

const AJUSTES = contenidoDeAcosta.ajustes;
const LEYENDA = AJUSTES.textosDeFotos.ilustrativa;
const MUESTRA = seccionesDeMuestraDePerfumes;

function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

/** Los mismos productos, con la foto marcada en los que dice `marcar`. */
function conMarcas(productos: readonly Producto[], marcar: (producto: Producto, posicion: number) => boolean): Producto[] {
  return productos.map((producto, posicion) => ({ ...structuredClone(producto), imagenIlustrativa: marcar(producto, posicion) }));
}

type Ajustes = typeof AJUSTES;

interface Caso {
  nombre: string;
  /** La sección dibujada con estos productos y estos ajustes. */
  dibujar: (productos: Producto[], ajustes: Ajustes) => Document;
  /** Los productos con los que se prueba. */
  productos: readonly Producto[];
  /** Lo que contiene a un producto: su fila, su tarjeta o, en el protagonista, el artículo. */
  contenedorDe: (documento: Document, producto: Producto, posicion: number) => Element;
  /** La caja de la foto: la leyenda nunca va adentro. */
  caja: string;
}

const productoDe = (documento: Document, producto: Producto) => documento.querySelector(`[data-producto="${producto.id}"]`)!;

const CASOS: Caso[] = [
  ...(["grilla", "lista"] as const).map(
    (variante): Caso => ({
      nombre: `el catálogo en ${variante}`,
      productos: MUESTRA.catalogo.productos.slice(0, 5),
      dibujar: (productos, ajustes) => {
        const Componente = REGISTRO_DE_CATALOGO.catalogo![variante]!;
        const seccion: SeccionDeCatalogo = { ...structuredClone(MUESTRA.catalogo), variante, productos };
        return documentoDe(renderToStaticMarkup(<Componente seccion={seccion} ajustes={ajustes} />));
      },
      contenedorDe: productoDe,
      caja: "[data-foto]",
    }),
  ),
  ...(["tira", "protagonista"] as const).map(
    (variante): Caso => ({
      nombre: `los destacados en ${variante}`,
      productos: MUESTRA.destacados.productos.slice(0, 4),
      dibujar: (productos, ajustes) => {
        const Componente = REGISTRO_DE_CATALOGO.destacados![variante]!;
        const seccion: SeccionDeDestacados = { ...structuredClone(MUESTRA.destacados), variante, productos };
        return documentoDe(renderToStaticMarkup(<Componente seccion={seccion} ajustes={ajustes} />));
      },
      // El protagonista es el primero y no lleva `data-producto`: es el artículo entero.
      contenedorDe: (documento, producto, posicion) => (variante === "protagonista" && posicion === 0 ? documento.querySelector("[data-protagonista]")! : productoDe(documento, producto)),
      caja: "[data-foto]",
    }),
  ),
  ...(["precios", "vitrina"] as const).map(
    (variante): Caso => ({
      nombre: `las promociones en ${variante}`,
      productos: MUESTRA.promociones.productos.slice(0, 4),
      dibujar: (productos, ajustes) => {
        const Componente = REGISTRO_DE_CATALOGO.promociones![variante]!;
        const seccion: SeccionDePromociones = { ...structuredClone(MUESTRA.promociones), variante, productos };
        return documentoDe(renderToStaticMarkup(<Componente seccion={seccion} ajustes={ajustes} />));
      },
      contenedorDe: productoDe,
      caja: "[data-foto]",
    }),
  ),
  {
    nombre: "la pasarela de productos, sin material",
    productos: DIAPOSITIVAS_DE_PRUEBA.map(({ producto }) => producto),
    dibujar: (productos, ajustes) => {
      const diapositivas = productos.map((producto, posicion) => ({ producto, material: DIAPOSITIVAS_DE_PRUEBA[posicion]!.material }));
      return documentoDe(renderToStaticMarkup(estaticaDeLujo(<Renderizador secciones={[seccionDePasarela({ diapositivas })]} ajustes={ajustes} registro={crearRegistroDeLujo({})} />)));
    },
    // El servidor dibuja la primera diapositiva: la leyenda es del producto que se ve, y va en la información, al costado.
    contenedorDe: (documento) => documento.querySelector("[data-informacion]")!,
    caja: "[data-escenario]",
  },
  {
    nombre: "el producto estrella, sin material",
    productos: [seccionDeEstrella().producto!],
    dibujar: ([producto], ajustes) =>
      documentoDe(renderToStaticMarkup(estaticaDeLujo(<Renderizador secciones={[seccionDeEstrella({ producto })]} ajustes={ajustes} registro={crearRegistroDeLujo({})} />))),
    contenedorDe: (documento) => documento.querySelector("[data-estrella]")!,
    caja: ".estrella-foto",
  },
];

function estaticaDeLujo(hijo: React.ReactNode) {
  return <ProveedorDeMovimiento estilo="suave">{hijo}</ProveedorDeMovimiento>;
}

/** Las leyendas del documento. */
const leyendasDe = (documento: Document | Element) => [...documento.querySelectorAll("[data-leyenda-ilustrativa]")];

describe.each(CASOS)("la leyenda ilustrativa en $nombre", (caso) => {
  it("una foto marcada lleva la leyenda debajo y fuera de la caja de la foto", () => {
    const documento = caso.dibujar(conMarcas(caso.productos, (_, posicion) => posicion === 0), AJUSTES);
    const [leyenda, ...otras] = leyendasDe(documento);

    expect(otras).toEqual([]);
    expect(leyenda?.textContent).toBe(LEYENDA);
    // Hermana de la caja, no hija: ni la caja ni nada que la contenga adentro de ella.
    expect(leyenda!.closest(caso.caja)).toBeNull();
    // Del producto marcado y después de su foto, que es lo que la deja debajo.
    const contenedor = caso.contenedorDe(documento, caso.productos[0]!, 0);
    expect(contenedor.contains(leyenda!)).toBe(true);
    const foto = contenedor.querySelector(caso.caja) ?? documento.querySelector(caso.caja);
    expect(foto).not.toBeNull();
    expect(foto!.compareDocumentPosition(leyenda!) & 4).toBe(4);
  });

  it("una foto sin marcar no lleva nada", () => {
    const documento = caso.dibujar(conMarcas(caso.productos, () => false), AJUSTES);

    expect(leyendasDe(documento)).toEqual([]);
    expect(documento.body.textContent).not.toContain(LEYENDA);
  });

  it("una silueta no lleva nada", () => {
    // La silueta solo la arma la vista previa y nunca trae la marca; si llegara marcada igual, no hay foto que ilustrar.
    const productos = conMarcas(caso.productos, () => true).map((producto) => ({ ...producto, imagen: null }));
    const documento = caso.dibujar(productos, AJUSTES);

    expect(leyendasDe(documento)).toEqual([]);
  });

  it("una foto cuyo archivo ya no está no lleva nada", () => {
    // `ImagenOSilueta` no dibuja un medio sin dirección (D74 del proyecto 3): no queda foto bajo la que escribir.
    const productos = conMarcas(caso.productos, () => true).map((producto) => ({ ...producto, imagen: { ...producto.imagen!, url: "" } }));
    const documento = caso.dibujar(productos, AJUSTES);

    expect(leyendasDe(documento)).toEqual([]);
  });

  it("el texto sale de los ajustes", () => {
    const ajustes = { ...structuredClone(AJUSTES), textosDeFotos: { ilustrativa: "Foto de referencia", ilustrativaDetalle: "Detalle de la referencia" } };
    const documento = caso.dibujar(conMarcas(caso.productos, (_, posicion) => posicion === 0), ajustes);

    expect(leyendasDe(documento).map((leyenda) => leyenda.textContent)).toEqual(["Foto de referencia"]);
    expect(documento.body.textContent).not.toContain(LEYENDA);
  });

  it("sin texto en los ajustes no dibuja una leyenda vacía", () => {
    const ajustes = { ...structuredClone(AJUSTES), textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" } };
    const documento = caso.dibujar(conMarcas(caso.productos, () => true), ajustes);

    expect(leyendasDe(documento)).toEqual([]);
  });
});

describe("la leyenda ilustrativa, producto por producto", () => {
  it("cada foto marcada lleva la suya y las demás nada", () => {
    for (const caso of CASOS.filter(({ nombre }) => !/pasarela|estrella/.test(nombre))) {
      const productos = conMarcas(caso.productos, (_, posicion) => posicion % 2 === 1);
      const documento = caso.dibujar(productos, AJUSTES);
      const conLeyenda = productos.flatMap((producto, posicion) => (leyendasDe(caso.contenedorDe(documento, producto, posicion)).length === 1 ? [producto.id] : []));

      expect(conLeyenda, caso.nombre).toEqual(productos.filter((_, posicion) => posicion % 2 === 1).map(({ id }) => id));
    }
  });

  it("la tarjeta del catálogo describe su botón con la leyenda, porque el botón oculta lo que tiene adentro", () => {
    const productos = conMarcas(MUESTRA.catalogo.productos.slice(0, 2), (_, posicion) => posicion === 0);
    const documento = CASOS[0]!.dibujar(productos, AJUSTES);
    const botones = [...documento.querySelectorAll("button.catalogo-producto")];
    const [marcado, sinMarcar] = botones;

    const descripcion = marcado!.getAttribute("aria-describedby")!;
    expect(documento.getElementById(descripcion)?.textContent).toBe(LEYENDA);
    // Su nombre sigue siendo la casa y el nombre: la leyenda describe, no renombra.
    expect(marcado!.getAttribute("aria-labelledby")).toBeTruthy();
    expect(sinMarcar!.hasAttribute("aria-describedby")).toBe(false);
  });
});

describe("la leyenda ilustrativa en el lujo con material", () => {
  it("la pasarela con póster no lleva la leyenda: el escenario muestra el material, no la foto del CMS", () => {
    const diapositivas = DIAPOSITIVAS_DE_PRUEBA.map(({ producto, material }) => ({ producto: { ...producto, imagenIlustrativa: true }, material }));
    const html = renderToStaticMarkup(
      estaticaDeLujo(<Renderizador secciones={[seccionDePasarela({ diapositivas })]} ajustes={AJUSTES} registro={crearRegistroDeLujo(MANIFIESTO_DE_PRUEBA)} />),
    );

    expect(leyendasDe(documentoDe(html))).toEqual([]);
  });

  it("el producto estrella con póster no lleva la leyenda", () => {
    const producto = { ...seccionDeEstrella().producto!, imagenIlustrativa: true };
    const html = renderToStaticMarkup(
      estaticaDeLujo(<Renderizador secciones={[seccionDeEstrella({ producto })]} ajustes={AJUSTES} registro={crearRegistroDeLujo(MANIFIESTO_DE_LA_ESTRELLA)} />),
    );

    expect(leyendasDe(documentoDe(html))).toEqual([]);
  });

  it("la pasarela no escribe la leyenda de una diapositiva que no se ve", () => {
    const diapositivas = DIAPOSITIVAS_DE_PRUEBA.map(({ producto, material }, posicion) => ({ producto: { ...producto, imagenIlustrativa: posicion === 1 }, material }));
    const html = renderToStaticMarkup(
      estaticaDeLujo(<Renderizador secciones={[seccionDePasarela({ diapositivas })]} ajustes={AJUSTES} registro={crearRegistroDeLujo({})} />),
    );

    // El servidor dibuja la primera, que no está marcada.
    expect(leyendasDe(documentoDe(html))).toEqual([]);
  });
});

describe("LeyendaIlustrativa", () => {
  const TEXTOS = { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella." };

  it("es un párrafo con la leyenda corta, en el tono tenue y sin fondo", () => {
    const leyenda = documentoDe(renderToStaticMarkup(<LeyendaIlustrativa textos={TEXTOS} />)).querySelector("[data-leyenda-ilustrativa]")!;

    expect(leyenda.tagName).toBe("P");
    expect(leyenda.textContent).toBe(TEXTOS.ilustrativa);
    const estilo = (leyenda.getAttribute("style") ?? "").replace(/\s+/g, "");
    expect(estilo).toContain("color:var(--texto-tenue)");
    expect(estilo).not.toMatch(/background|position:absolute|border/);
  });

  it("con el detalle suma la línea de la botella, en el mismo párrafo", () => {
    const leyenda = documentoDe(renderToStaticMarkup(<LeyendaIlustrativa textos={TEXTOS} conDetalle />)).querySelector("[data-leyenda-ilustrativa]")!;

    expect(leyenda.textContent).toContain(TEXTOS.ilustrativa);
    expect(leyenda.textContent).toContain(TEXTOS.ilustrativaDetalle);
    // Sin detalle en los ajustes, queda la corta sola.
    const corta = documentoDe(renderToStaticMarkup(<LeyendaIlustrativa textos={{ ...TEXTOS, ilustrativaDetalle: "" }} conDetalle />)).querySelector("[data-leyenda-ilustrativa]")!;
    expect(corta.textContent).toBe(TEXTOS.ilustrativa);
  });

  it("dentro de un botón se dibuja como `span`, porque un párrafo no cabe ahí", () => {
    const leyenda = documentoDe(renderToStaticMarkup(<LeyendaIlustrativa textos={TEXTOS} como="span" id="leyenda-1" />)).querySelector("[data-leyenda-ilustrativa]")!;

    expect(leyenda.tagName).toBe("SPAN");
    expect(leyenda.id).toBe("leyenda-1");
  });
});
