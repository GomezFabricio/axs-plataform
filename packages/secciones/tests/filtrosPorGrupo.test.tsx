// @vitest-environment happy-dom
import {
  ESTACIONES,
  ETIQUETAS_DE_ESTACION,
  ETIQUETAS_DE_LOS_FILTROS,
  ETIQUETAS_DE_MOMENTO,
  MOMENTOS,
  type EstacionDelAnio,
  type GrupoDeFiltro,
  type MomentoDelDia,
} from "@axs/cms-client/claves";
import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeAcosta, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { productosDeMuestra } from "./soporte/productos";

/**
 * Los filtros por grupo del catálogo (diseño del sitio de decants, sección 9): casa, momento y estación además de género y
 * familia, un valor elegido por grupo, en el orden que dice `gruposDeFiltros` y desde el mínimo que dice la sección. Lo de
 * género y familia de siempre sigue en `catalogoEnElNavegador.test.tsx`.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const AJUSTES = contenidoDeAcosta.ajustes;
const MUESTRA = seccionesDeMuestraDePerfumes.catalogo;
const TODOS = MUESTRA.textos.todos;

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

interface Datos {
  casa: string;
  momentos?: readonly MomentoDelDia[];
  estaciones?: readonly EstacionDelAnio[];
}

/** Un producto de la muestra con la casa y el para cuándo que se piden; sin género ni familia, como los de decants. */
function perfume(indice: number, { casa, momentos = [], estaciones = [] }: Datos): Producto {
  return {
    ...structuredClone(productosDeMuestra(1)[0]!),
    id: 500 + indice,
    nombre: `Perfume ${indice}`,
    casa,
    genero: null,
    familia: null,
    paraCuando: {
      momentos: momentos.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_MOMENTO[clave] })),
      estaciones: estaciones.map((clave) => ({ clave, etiqueta: ETIQUETAS_DE_ESTACION[clave] })),
      frase: null,
    },
  };
}

/** Diez perfumes: cuatro formas de escribir una casa, dos casas que solo se distinguen por el guion, y uno sin momento ni estación. */
const DATOS: readonly Datos[] = [
  { casa: "Lattafa", momentos: ["dia"], estaciones: ["primavera", "verano"] },
  { casa: "lattafa ", momentos: ["noche"], estaciones: ["otono", "invierno"] },
  { casa: "LATTAFA", momentos: ["dia", "noche"], estaciones: ["verano"] },
  { casa: "Láttafa" },
  { casa: "Al Haramain", momentos: ["noche"], estaciones: ["invierno"] },
  { casa: "Al-Haramain", momentos: ["dia"], estaciones: ["primavera"] },
  { casa: "Armaf", momentos: ["noche"], estaciones: ["otono"] },
  { casa: "Armaf", momentos: ["dia"], estaciones: ["verano", "otono"] },
  { casa: "Maison Alhambra", momentos: ["noche"], estaciones: ["invierno"] },
  { casa: "Afnan", momentos: ["dia", "noche"], estaciones: ["primavera", "verano", "otono", "invierno"] },
];
const PERFUMES = DATOS.map((datos, i) => perfume(i + 1, datos));
const LATTAFA = ["Perfume 1", "Perfume 2", "Perfume 3", "Perfume 4"];

function catalogo(cambios: Partial<SeccionDeCatalogo> = {}): SeccionDeCatalogo {
  return { ...structuredClone(MUESTRA), productos: PERFUMES, gruposDeFiltros: ["casa", "momento", "estacion"], minimoParaFiltros: 6, ...cambios };
}

/** Dibuja el catálogo como lo manda el servidor y lo hidrata. Sin animación: las entradas no son lo que se prueba. */
async function hidratar(cambios: Partial<SeccionDeCatalogo> = {}, variante: "grilla" | "lista" = "grilla"): Promise<HTMLElement> {
  const Componente = REGISTRO_DE_CATALOGO.catalogo![variante]!;
  const elemento = (
    <ProveedorDeMovimiento estilo="sin-animacion">
      <Componente seccion={{ ...catalogo(cambios), variante }} ajustes={AJUSTES} />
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

function grupos(contenedor: HTMLElement): Array<{ nombre: string | null; botones: string[] }> {
  return [...contenedor.querySelectorAll("[data-filtros] [role='group']")].map((grupo) => ({
    nombre: grupo.getAttribute("aria-label"),
    botones: [...grupo.querySelectorAll("button")].map((boton) => boton.textContent ?? ""),
  }));
}

function nombresDe(donde: (producto: Producto) => boolean): string[] {
  return PERFUMES.filter(donde).map((producto) => producto.nombre);
}

describe("los filtros por casa, momento y estación", () => {
  it("la casa escrita de varias formas es un solo valor, con la escritura del primero, y elegirlo muestra los cuatro", async () => {
    const contenedor = await hidratar();
    const casas = grupos(contenedor).find((grupo) => grupo.nombre === ETIQUETAS_DE_LOS_FILTROS.casa)!;

    // «Al Haramain» y «Al-Haramain» son dos casas: sin tildes ni mayúsculas, pero con guiones.
    expect(casas.botones).toEqual(["Lattafa", "Al Haramain", "Al-Haramain", "Armaf", "Maison Alhambra", "Afnan"]);

    await tocar(filtro(contenedor, "Lattafa"));
    expect(nombresVisibles(contenedor)).toEqual(LATTAFA);
    await tocar(filtro(contenedor, "Al Haramain"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 5"]);
  });

  it("la etiqueta de la casa es la escritura del primer producto en el orden del panel, sin espacios a los lados", async () => {
    const contenedor = await hidratar({ productos: [...PERFUMES].reverse() });
    const casas = grupos(contenedor).find((grupo) => grupo.nombre === ETIQUETAS_DE_LOS_FILTROS.casa)!;

    // Al revés, el primero con esa clave es «Láttafa».
    expect(casas.botones).toContain("Láttafa");
    expect(casas.botones).not.toContain("Lattafa");
    const conEspacio = await hidratar({ productos: [PERFUMES[1]!, ...PERFUMES.filter((_, i) => i !== 1)] });
    expect(grupos(conEspacio)[0]!.botones[0]).toBe("lattafa");
  });

  it("casa, momento y estación se combinan, un valor por grupo", async () => {
    const contenedor = await hidratar();

    await tocar(filtro(contenedor, "Lattafa"));
    await tocar(filtro(contenedor, "Noche"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 2", "Perfume 3"]);

    await tocar(filtro(contenedor, "Invierno"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 2"]);
    expect(["Lattafa", "Noche", "Invierno"].map((texto) => filtro(contenedor, texto).getAttribute("aria-pressed"))).toEqual(["true", "true", "true"]);

    // Un valor por grupo: elegir otra casa deja la anterior sin elegir y conserva los otros dos grupos.
    await tocar(filtro(contenedor, "Al Haramain"));
    expect(filtro(contenedor, "Lattafa").getAttribute("aria-pressed")).toBe("false");
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 5"]);
  });

  it("tocar el elegido lo suelta y Todos suelta todo", async () => {
    const contenedor = await hidratar();

    await tocar(filtro(contenedor, "Armaf"));
    await tocar(filtro(contenedor, "Verano"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 8"]);

    await tocar(filtro(contenedor, "Verano"));
    expect(filtro(contenedor, "Verano").getAttribute("aria-pressed")).toBe("false");
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 7", "Perfume 8"]);

    await tocar(filtro(contenedor, "Noche"));
    await tocar(filtro(contenedor, TODOS));
    expect(nombresVisibles(contenedor)).toEqual(PERFUMES.map((producto) => producto.nombre));
    for (const boton of contenedor.querySelectorAll("[data-filtros] button")) {
      expect(boton.getAttribute("aria-pressed"), boton.textContent ?? "").toBe(boton.textContent === TODOS ? "true" : "false");
    }
  });

  it("un producto de día y de noche aparece con los dos", async () => {
    const contenedor = await hidratar();
    const deDiaYDeNoche = ["Perfume 3", "Perfume 10"];

    await tocar(filtro(contenedor, "Día"));
    expect(nombresVisibles(contenedor)).toEqual(nombresDe((producto) => producto.paraCuando.momentos.some(({ clave }) => clave === "dia")));
    expect(nombresVisibles(contenedor)).toEqual(expect.arrayContaining(deDiaYDeNoche));

    await tocar(filtro(contenedor, "Noche"));
    expect(nombresVisibles(contenedor)).toEqual(nombresDe((producto) => producto.paraCuando.momentos.some(({ clave }) => clave === "noche")));
    expect(nombresVisibles(contenedor)).toEqual(expect.arrayContaining(deDiaYDeNoche));
  });

  it("un producto con varias estaciones aparece con cualquiera de ellas", async () => {
    const contenedor = await hidratar();

    for (const clave of ["primavera", "verano", "otono", "invierno"] as const) {
      await tocar(filtro(contenedor, ETIQUETAS_DE_ESTACION[clave]));
      expect(nombresVisibles(contenedor), clave).toEqual(nombresDe((producto) => producto.paraCuando.estaciones.some((estacion) => estacion.clave === clave)));
      expect(nombresVisibles(contenedor)).toContain("Perfume 10");
    }
  });

  it("uno sin momento ni estación solo se ve con Todos de ese grupo", async () => {
    const contenedor = await hidratar();
    const sinDatos = "Perfume 4";
    expect(nombresVisibles(contenedor)).toContain(sinDatos);

    await tocar(filtro(contenedor, "Día"));
    expect(nombresVisibles(contenedor)).not.toContain(sinDatos);
    await tocar(filtro(contenedor, "Día"));
    expect(nombresVisibles(contenedor)).toContain(sinDatos);

    // Elegir otro grupo tampoco lo trae: sin estación, no es de ninguna.
    await tocar(filtro(contenedor, "Invierno"));
    expect(nombresVisibles(contenedor)).not.toContain(sinDatos);
  });

  it("los grupos van en el orden de gruposDeFiltros", async () => {
    const nombres = (contenedor: HTMLElement) => grupos(contenedor).map((grupo) => grupo.nombre);

    expect(nombres(await hidratar({ gruposDeFiltros: ["casa", "momento", "estacion"] }))).toEqual([ETIQUETAS_DE_LOS_FILTROS.casa, ETIQUETAS_DE_LOS_FILTROS.momento, ETIQUETAS_DE_LOS_FILTROS.estacion]);
    document.body.innerHTML = "";
    expect(nombres(await hidratar({ gruposDeFiltros: ["estacion", "casa", "momento"] }))).toEqual([ETIQUETAS_DE_LOS_FILTROS.estacion, ETIQUETAS_DE_LOS_FILTROS.casa, ETIQUETAS_DE_LOS_FILTROS.momento]);
  });

  it("los momentos y las estaciones van en el orden del vocabulario, no en el que aparecen", async () => {
    // El primer producto es de noche y de invierno: por orden de aparición, «Noche» e «Invierno» irían primero.
    const productos = [perfume(1, { casa: "Armaf", momentos: ["noche"], estaciones: ["invierno"] }), ...PERFUMES.slice(1)];
    const lista = grupos(await hidratar({ productos }));

    expect(lista.find((grupo) => grupo.nombre === ETIQUETAS_DE_LOS_FILTROS.momento)!.botones).toEqual(MOMENTOS.map((clave) => ETIQUETAS_DE_MOMENTO[clave]));
    expect(lista.find((grupo) => grupo.nombre === ETIQUETAS_DE_LOS_FILTROS.estacion)!.botones).toEqual(ESTACIONES.map((clave) => ETIQUETAS_DE_ESTACION[clave]));
  });

  it("la categoría filtra como la casa", async () => {
    // « Remeras » y «remeras» son un valor, con la escritura del primero sin espacios; vacía, en blanco o nula no cuenta.
    const categorias = [" Remeras ", "remeras", "Calzado", "", "   ", null, "Calzado", "REMERAS", null, "Accesorios"];
    const productos = PERFUMES.map((producto, i) => ({ ...producto, categoria: categorias[i]! }));
    const contenedor = await hidratar({ productos, gruposDeFiltros: ["categoria"] });

    expect(grupos(contenedor)).toEqual([{ nombre: ETIQUETAS_DE_LOS_FILTROS.categoria, botones: ["Remeras", "Calzado", "Accesorios"] }]);
    await tocar(filtro(contenedor, "Remeras"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 1", "Perfume 2", "Perfume 8"]);
    await tocar(filtro(contenedor, "Calzado"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 3", "Perfume 7"]);
  });

  it("un grupo con un solo valor no se muestra, y sin ningún grupo con dos no hay filtros", async () => {
    const soloDeDia = PERFUMES.map((producto) => ({ ...producto, paraCuando: { ...producto.paraCuando, momentos: producto.paraCuando.momentos.filter(({ clave }) => clave === "dia") } }));
    const contenedor = await hidratar({ productos: soloDeDia });
    expect(grupos(contenedor).map((grupo) => grupo.nombre)).toEqual([ETIQUETAS_DE_LOS_FILTROS.casa, ETIQUETAS_DE_LOS_FILTROS.estacion]);

    document.body.innerHTML = "";
    const todosIguales = PERFUMES.map((producto) => ({ ...producto, casa: "Lattafa" }));
    const sinGrupos = await hidratar({ productos: todosIguales.map((producto) => ({ ...producto, paraCuando: { momentos: [], estaciones: [], frase: null } })) });
    expect(sinGrupos.querySelector("[data-filtros]")).toBeNull();
  });

  it("con menos productos que el mínimo de la sección no hay filtros, con 6 y con 9", async () => {
    for (const minimo of [6, 9]) {
      document.body.innerHTML = "";
      const conMenos = await hidratar({ minimoParaFiltros: minimo, productos: PERFUMES.slice(0, minimo - 1) });
      expect(conMenos.querySelector("[data-filtros]"), `${minimo - 1} con mínimo ${minimo}`).toBeNull();

      document.body.innerHTML = "";
      const justo = await hidratar({ minimoParaFiltros: minimo, productos: PERFUMES.slice(0, minimo) });
      expect(justo.querySelector("[data-filtros]"), `${minimo} con mínimo ${minimo}`).not.toBeNull();
    }
  });

  it("con mostrarFiltros apagado no hay ninguno", async () => {
    expect((await hidratar({ mostrarFiltros: false })).querySelector("[data-filtros]")).toBeNull();
  });

  it("una combinación sin resultados dice el texto de sin resultados y Todos la suelta", async () => {
    const contenedor = await hidratar();

    await tocar(filtro(contenedor, "Al Haramain"));
    await tocar(filtro(contenedor, "Primavera"));
    await tocar(filtro(contenedor, "Noche"));
    expect(nombresVisibles(contenedor)).toEqual([]);
    expect(contenedor.querySelector("[data-sin-resultados]")?.textContent).toBe(MUESTRA.textos.sinResultados);

    await tocar(filtro(contenedor, TODOS));
    expect(contenedor.querySelector("[data-sin-resultados]")).toBeNull();
    expect(nombresVisibles(contenedor).length).toBe(PERFUMES.length);
  });

  it("un género o una familia que ningún producto tiene no muestra una opción vacía", async () => {
    const conUnGenero = PERFUMES.map((producto, i) => (i === 0 ? { ...producto, genero: productosDeMuestra(1)[0]!.genero } : producto));
    const contenedor = await hidratar({ productos: conUnGenero, gruposDeFiltros: ["genero", "familia", "casa"] });

    // Un solo género y ninguna familia: ninguno de los dos grupos tiene dos valores, y no queda un grupo ni un botón vacío.
    expect(grupos(contenedor).map((grupo) => grupo.nombre)).toEqual([ETIQUETAS_DE_LOS_FILTROS.casa]);
    for (const boton of contenedor.querySelectorAll("[data-filtros] button")) expect((boton.textContent ?? "").trim()).not.toBe("");
  });

  it("un grupo que la sección dejó de ofrecer no sigue filtrando a escondidas", async () => {
    const Componente = REGISTRO_DE_CATALOGO.catalogo!.grilla!;
    const contenedor = document.createElement("div");
    document.body.append(contenedor);
    const raiz = createRoot(contenedor);
    raices.push(raiz);
    await act(async () => raiz.render(<Componente seccion={catalogo()} ajustes={AJUSTES} />));
    await tocar(filtro(contenedor, "Noche"));
    expect(nombresVisibles(contenedor).length).toBeLessThan(PERFUMES.length);

    // Como en la vista al costado: el panel cambia los grupos y el contenido llega de nuevo.
    await act(async () => raiz.render(<Componente seccion={catalogo({ gruposDeFiltros: ["casa"] })} ajustes={AJUSTES} />));
    expect(nombresVisibles(contenedor)).toEqual(PERFUMES.map((producto) => producto.nombre));
  });

  it("en la lista también se combinan los grupos", async () => {
    const contenedor = await hidratar({}, "lista");

    expect(grupos(contenedor).map((grupo) => grupo.nombre)).toEqual([ETIQUETAS_DE_LOS_FILTROS.casa, ETIQUETAS_DE_LOS_FILTROS.momento, ETIQUETAS_DE_LOS_FILTROS.estacion]);
    await tocar(filtro(contenedor, "Lattafa"));
    await tocar(filtro(contenedor, "Día"));
    expect(nombresVisibles(contenedor)).toEqual(["Perfume 1", "Perfume 3"]);
    await tocar(filtro(contenedor, TODOS));
    expect(nombresVisibles(contenedor).length).toBe(PERFUMES.length);
  });
});

describe("la lista agrupa por casa como el filtro", () => {
  it("la casa escrita de varias formas es un solo título, con la escritura del primero", async () => {
    const contenedor = await hidratar({}, "lista");
    const titulos = [...contenedor.querySelectorAll("[data-casa]")].map((casa) => casa.getAttribute("data-casa"));

    expect(titulos).toEqual(["Lattafa", "Al Haramain", "Al-Haramain", "Armaf", "Maison Alhambra", "Afnan"]);
    const deLattafa = contenedor.querySelector("[data-casa='Lattafa']")!;
    expect([...deLattafa.querySelectorAll("[data-nombre]")].map((nombre) => nombre.textContent)).toEqual(LATTAFA);
    expect(deLattafa.querySelector("h3")?.textContent).toBe("Lattafa");
  });
});

describe("los productos y los filtros se ven sin JavaScript", () => {
  it("el HTML del servidor trae los productos y los botones de cada grupo, sin nada elegido", () => {
    for (const variante of ["grilla", "lista"] as const) {
      const Componente = REGISTRO_DE_CATALOGO.catalogo![variante]!;
      const documento = document.implementation.createHTMLDocument();
      documento.body.innerHTML = renderToString(<Componente seccion={{ ...catalogo(), variante }} ajustes={AJUSTES} />);

      expect([...documento.querySelectorAll("[data-producto] [data-nombre]")].map((nombre) => nombre.textContent), variante).toEqual(PERFUMES.map((producto) => producto.nombre));
      const botones = [...documento.querySelectorAll("[data-filtros] button")];
      expect(botones.map((boton) => boton.textContent), variante).toEqual([TODOS, "Lattafa", "Al Haramain", "Al-Haramain", "Armaf", "Maison Alhambra", "Afnan", "Día", "Noche", "Primavera", "Verano", "Otoño", "Invierno"]);
      expect(botones.map((boton) => boton.getAttribute("aria-pressed")), variante).toEqual(botones.map((_, i) => (i === 0 ? "true" : "false")));
      expect(documento.querySelector("[data-filtros]")!.getAttribute("data-grupos"), variante).toBe("3");
    }
  });
});

describe("con tres grupos, cada uno se recorre de costado", () => {
  it("la hoja apila los grupos solo cuando hay tres, y los deja con su propio recorrido", () => {
    const Grilla = REGISTRO_DE_CATALOGO.catalogo!.grilla!;
    const html = renderToString(<Grilla seccion={catalogo()} ajustes={AJUSTES} />);
    const reglas = [...html.matchAll(/\.catalogo-filtros\[data-grupos="(\d)"\][^{]*\{[^}]*\}/g)].map((regla) => regla[1]);

    expect(reglas.length).toBeGreaterThan(0);
    expect(new Set(reglas)).toEqual(new Set(["3"]));
    // Cada grupo se recorre de costado por su cuenta, sin barra visible.
    expect(/\.catalogo-filtros\[data-grupos="3"\] > \[role="group"\]\s*\{[^}]*overflow-x:\s*auto/.test(html)).toBe(true);
  });
});

describe("los grupos de filtros se nombran con los del catálogo", () => {
  it("cada grupo lleva el nombre de ETIQUETAS_DE_LOS_FILTROS", async () => {
    const todos: GrupoDeFiltro[] = ["casa", "momento", "estacion"];
    const contenedor = await hidratar({ gruposDeFiltros: todos });

    expect(grupos(contenedor).map((grupo) => grupo.nombre)).toEqual(todos.map((grupo) => ETIQUETAS_DE_LOS_FILTROS[grupo]));
  });

  it("con las etiquetas de la sección (un comercio: Categoría y Marca), cada grupo lleva la suya, también en la lista", async () => {
    const categorias = ["Remeras", "Calzado", "Remeras", "Accesorios", "Calzado", "Remeras", "Calzado", "Remeras", "Accesorios", "Calzado"];
    const productos = PERFUMES.map((producto, i) => ({ ...producto, categoria: categorias[i]! }));
    const cambios: Partial<SeccionDeCatalogo> = { productos, gruposDeFiltros: ["categoria", "casa"], etiquetasDeLosFiltros: { categoria: "Categoría", casa: "Marca" } };

    for (const variante of ["grilla", "lista"] as const) {
      const contenedor = await hidratar(cambios, variante);
      expect(grupos(contenedor).map((grupo) => grupo.nombre), variante).toEqual(["Categoría", "Marca"]);
      // Filtra igual que siempre: el nombre del grupo no cambia lo que hace.
      await tocar(filtro(contenedor, "Accesorios"));
      expect(nombresVisibles(contenedor), variante).toEqual(["Perfume 4", "Perfume 9"]);
      contenedor.remove();
    }
  });
});
