import { ESTACIONES, GRUPOS_DE_FILTROS, MOMENTOS, claveDeComparacion, type GrupoDeFiltro } from "@axs/cms-client/claves";
import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Lo que comparten las dos variantes del catálogo (diseño del molde de perfumerías, sección 6.1): qué productos se ven, los
 * filtros, «Ver más» y la ficha abierta. Los productos llegan armados por el CMS (solo los activos del cliente, en el orden del
 * panel); el servidor dibuja los primeros 12 y el resto llega en el mismo contenido, así filtrar y ver más no le piden nada a
 * nadie.
 */

/** Cuántos productos dibuja el servidor y cuántos suma «Ver más». */
export const TANDA = 12;

/** Hasta cuántos productos la grilla es una sola fila, centrada y con fotos más grandes. */
export const HASTA_UNA_FILA = 4;

/** Un valor de un filtro: la clave de un género, una familia, una casa, un momento o una estación, con la etiqueta que se lee. */
export interface OpcionDeFiltro {
  clave: string;
  etiqueta: string;
}

/** Lo elegido en los filtros: un valor por grupo. Un grupo sin clave es «Todos». */
export type Filtro = Readonly<Partial<Record<GrupoDeFiltro, string>>>;

export const SIN_FILTRO: Filtro = {};

/** Un grupo de filtros con los valores que ofrece. */
export interface GrupoConOpciones {
  grupo: GrupoDeFiltro;
  opciones: OpcionDeFiltro[];
}

/** Un texto libre del producto como valor de un filtro: su escritura sin espacios a los lados y la clave que lo compara. En blanco no es un valor. */
function opcionDeTexto(texto: string): readonly OpcionDeFiltro[] {
  const etiqueta = texto.trim();
  const clave = claveDeComparacion(etiqueta);
  return clave === "" ? [] : [{ clave, etiqueta }];
}

/**
 * Los valores de un producto en un grupo, con su etiqueta. El género y la familia son los del contrato (o ninguno: pueden ser
 * nulos); la casa y la categoría (comercios) son la escritura del producto sin espacios a los lados, con la clave que la compara sin
 * mayúsculas ni tildes (`claveDeComparacion`); el momento y la estación, los de «para cuándo». Una casa o una categoría en blanco, o
 * una categoría nula, no es un valor.
 */
function opcionesDelProducto(producto: Producto, grupo: GrupoDeFiltro): readonly OpcionDeFiltro[] {
  switch (grupo) {
    case "genero":
      return producto.genero === null ? [] : [producto.genero];
    case "familia":
      return producto.familia === null ? [] : [producto.familia];
    case "casa":
      return opcionDeTexto(producto.casa);
    case "momento":
      return producto.paraCuando.momentos;
    case "estacion":
      return producto.paraCuando.estaciones;
    case "categoria":
      return opcionDeTexto(producto.categoria ?? "");
  }
}

/** Las claves de un producto en un grupo: un producto de día y de noche tiene las dos. */
export function valoresDelProducto(producto: Producto, grupo: GrupoDeFiltro): string[] {
  return opcionesDelProducto(producto, grupo).map(({ clave }) => clave);
}

/** El orden de los valores de un grupo cuando no es el de aparición: el de su vocabulario («Día» antes de «Noche»). */
const VOCABULARIO: Readonly<Partial<Record<GrupoDeFiltro, readonly string[]>>> = { momento: MOMENTOS, estacion: ESTACIONES };

/**
 * Los valores distintos de un grupo entre los productos. Salen en el orden en que aparecen, con la etiqueta del primero que tiene
 * cada clave: así «Lattafa» y «lattafa » son una sola casa y se lee como la escribió el primero en el orden del panel. El momento y
 * la estación salen en el orden de su vocabulario, no en el de aparición.
 */
function opcionesDelGrupo(productos: readonly Producto[], grupo: GrupoDeFiltro): OpcionDeFiltro[] {
  const vistos = new Map<string, OpcionDeFiltro>();
  for (const producto of productos) {
    for (const opcion of opcionesDelProducto(producto, grupo)) {
      if (opcion.etiqueta.trim() !== "" && !vistos.has(opcion.clave)) vistos.set(opcion.clave, { clave: opcion.clave, etiqueta: opcion.etiqueta });
    }
  }
  const vocabulario = VOCABULARIO[grupo];
  const opciones = [...vistos.values()];
  return vocabulario === undefined ? opciones : opciones.sort((a, b) => vocabulario.indexOf(a.clave) - vocabulario.indexOf(b.clave));
}

/**
 * Los filtros que se ofrecen, en el orden de `gruposDeFiltros`, cada grupo solo si tiene al menos dos valores distintos. Ninguno
 * con menos productos que `minimoParaFiltros` (lo decide el molde del sitio y viaja en la sección), con `mostrarFiltros` apagado
 * o si ningún grupo tiene dos valores: con pocos productos estorban.
 */
export function filtrosDe(seccion: Pick<SeccionDeCatalogo, "mostrarFiltros" | "productos" | "gruposDeFiltros" | "minimoParaFiltros">): GrupoConOpciones[] | null {
  if (!seccion.mostrarFiltros || seccion.productos.length < seccion.minimoParaFiltros) return null;
  const grupos = [...new Set(seccion.gruposDeFiltros)]
    .map((grupo) => ({ grupo, opciones: opcionesDelGrupo(seccion.productos, grupo) }))
    .filter(({ opciones }) => opciones.length >= 2);
  return grupos.length === 0 ? null : grupos;
}

/**
 * Los productos que pasan el filtro: lo elegido en cada grupo se combina con lo de los otros. Uno sin el dato en un grupo con algo
 * elegido no pasa; solo se ve mientras ese grupo no tenga nada elegido.
 */
export function filtrar(productos: readonly Producto[], filtro: Filtro): Producto[] {
  const elegidos = GRUPOS_DE_FILTROS.flatMap((grupo) => {
    const clave = filtro[grupo];
    return clave === undefined ? [] : [{ grupo, clave }];
  });
  return productos.filter((producto) => elegidos.every(({ grupo, clave }) => valoresDelProducto(producto, grupo).includes(clave)));
}

/**
 * El estado del catálogo en el navegador: el filtro, cuántos se ven y qué hacer al tocar «Ver más». `grupos` son los grupos de
 * filtros que se están ofreciendo: lo elegido en un grupo que la sección ya no ofrece (el panel lo cambió con la vista al costado
 * abierta) no filtra a escondidas. Cambiar el filtro vuelve a los primeros 12. Después de «Ver más», el foco pasa al primer
 * producto que llegó (su primer control), así quien usa el teclado sigue donde estaba. `lista` es el contenedor de los productos,
 * cada uno con `data-producto` y su id.
 */
export function useCatalogo(productos: readonly Producto[], grupos: readonly GrupoDeFiltro[]) {
  const [elegido, setElegido] = useState<Filtro>(SIN_FILTRO);
  const [cuantos, setCuantos] = useState(TANDA);
  const [enfocar, setEnfocar] = useState<Producto["id"] | null>(null);
  const lista = useRef<HTMLElement>(null);
  const filtro: Filtro = Object.fromEntries(grupos.flatMap((grupo) => (elegido[grupo] === undefined ? [] : [[grupo, elegido[grupo]]])));
  const filtrados = filtrar(productos, filtro);

  useEffect(() => {
    if (enfocar === null) return;
    // Por id y no por posición: la lista agrupa por casa, y el primero que llegó puede quedar arriba de otros que ya estaban.
    const producto = lista.current?.querySelector(`[data-producto="${enfocar}"]`);
    producto?.querySelector<HTMLElement>("button, a")?.focus();
    setEnfocar(null);
  }, [enfocar]);

  return {
    filtro,
    lista,
    visibles: filtrados.slice(0, cuantos),
    hayMas: filtrados.length > cuantos,
    /** Cuántos pasan el filtro, se vean ya o lleguen con «Ver más»: lo que dice el contador de la vitrina. */
    total: filtrados.length,
    sinResultados: filtrados.length === 0,
    /** Elige un valor de un grupo; tocar el que ya está elegido lo suelta. */
    elegir(grupo: GrupoDeFiltro, clave: string) {
      setElegido(({ [grupo]: actual, ...resto }) => (actual === clave ? resto : { ...resto, [grupo]: clave }));
      setCuantos(TANDA);
    },
    /** «Todos»: suelta lo elegido en todos los grupos. */
    soltar() {
      setElegido(SIN_FILTRO);
      setCuantos(TANDA);
    },
    verMas() {
      setEnfocar(filtrados[cuantos]?.id ?? null);
      setCuantos(cuantos + TANDA);
    },
  };
}

/**
 * La ficha de un producto, abierta o no: quién la abrió (su botón) y a quién devolverle el foco al cerrarla. La usan el catálogo en
 * grilla y los destacados, que tocan un producto y abren la misma `FichaDeProducto`.
 */
export function useFicha() {
  const [abierto, setAbierto] = useState<Producto | null>(null);
  const abridor = useRef<HTMLButtonElement | null>(null);
  return {
    abierto,
    abrir(producto: Producto, boton: HTMLButtonElement) {
      abridor.current = boton;
      setAbierto(producto);
    },
    cerrar() {
      setAbierto(null);
      abridor.current?.focus();
    },
  };
}

/** El pie de la lista: «Ver más» mientras queden, o el texto de sin resultados si el filtro no deja ninguno. */
export function PieDelCatalogo({ hayMas, sinResultados, textos, alVerMas }: { hayMas: boolean; sinResultados: boolean; textos: SeccionDeCatalogo["textos"]; alVerMas: () => void }): ReactNode {
  if (sinResultados) {
    return (
      <p data-sin-resultados="" style={{ margin: "8px 0 0", fontSize: 16, color: "var(--texto-secundario)" }}>
        {textos.sinResultados}
      </p>
    );
  }
  if (!hayMas) return null;
  return (
    <div style={{ display: "flex", justifyContent: "center", marginTop: "clamp(40px,5vw,64px)" }}>
      <button type="button" data-ver-mas="" className="catalogo-ver-mas" onClick={alVerMas}>
        {textos.verMas}
      </button>
    </div>
  );
}
