import { MINIMO_PARA_FILTROS } from "@axs/cms-client/claves";
import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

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

/** Un valor de un filtro: la clave de un género o de una familia, con la etiqueta que trae el contrato. */
export interface OpcionDeFiltro {
  clave: string;
  etiqueta: string;
}

/** Lo elegido en los filtros: un género y una familia, o ninguno (`null` es «Todos»). */
export interface Filtro {
  genero: string | null;
  familia: string | null;
}

export const SIN_FILTRO: Filtro = { genero: null, familia: null };

/** Los valores distintos de `campo` entre los productos, en el orden en que aparecen. */
function valoresDe(productos: readonly Producto[], campo: "genero" | "familia"): OpcionDeFiltro[] {
  const vistos = new Map<string, OpcionDeFiltro>();
  for (const producto of productos) {
    // Un producto sin el dato (género o familia nulos) no aporta ningún valor: solo aparece con «Todos».
    const valor = producto[campo];
    if (valor !== null && !vistos.has(valor.clave)) vistos.set(valor.clave, valor);
  }
  return [...vistos.values()];
}

/**
 * Los filtros que se ofrecen: un grupo de géneros y uno de familias, cada uno solo si tiene al menos dos valores; ninguno con
 * menos de 9 productos, con `mostrarFiltros` apagado o si ningún grupo tiene dos valores. Con pocos productos estorban.
 */
export function filtrosDe(seccion: Pick<SeccionDeCatalogo, "mostrarFiltros" | "productos">): { generos: OpcionDeFiltro[]; familias: OpcionDeFiltro[] } | null {
  if (!seccion.mostrarFiltros || seccion.productos.length < MINIMO_PARA_FILTROS) return null;
  const generos = valoresDe(seccion.productos, "genero");
  const familias = valoresDe(seccion.productos, "familia");
  if (generos.length < 2 && familias.length < 2) return null;
  return { generos: generos.length < 2 ? [] : generos, familias: familias.length < 2 ? [] : familias };
}

/** Los productos que pasan el filtro: el género y la familia elegidos se combinan. Uno sin el dato solo pasa con «Todos» de ese grupo. */
export function filtrar(productos: readonly Producto[], filtro: Filtro): Producto[] {
  return productos.filter(
    (producto) => (filtro.genero === null || producto.genero?.clave === filtro.genero) && (filtro.familia === null || producto.familia?.clave === filtro.familia),
  );
}

/**
 * El estado del catálogo en el navegador: el filtro, cuántos se ven y qué hacer al tocar «Ver más». Cambiar el filtro vuelve a
 * los primeros 12. Después de «Ver más», el foco pasa al primer producto que llegó (su primer control), así quien usa el teclado
 * sigue donde estaba. `lista` es el contenedor de los productos, cada uno con `data-producto` y su id.
 */
export function useCatalogo(productos: readonly Producto[]) {
  const [filtro, setFiltro] = useState<Filtro>(SIN_FILTRO);
  const [cuantos, setCuantos] = useState(TANDA);
  const [enfocar, setEnfocar] = useState<Producto["id"] | null>(null);
  const lista = useRef<HTMLElement>(null);
  const filtrados = useMemo(() => filtrar(productos, filtro), [productos, filtro]);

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
    sinResultados: filtrados.length === 0,
    elegir(campo: keyof Filtro, clave: string | null) {
      // Tocar el que ya está elegido lo suelta.
      setFiltro((antes) => (clave === null ? SIN_FILTRO : { ...antes, [campo]: antes[campo] === clave ? null : clave }));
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
