import type { Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Reveal } from "../../basicos/Reveal";

/*
 * Lo que comparten las dos variantes del catálogo (diseño del molde de perfumerías, sección 6.1): qué productos se ven, los
 * filtros, «Ver más» y el encabezado. Los productos llegan armados por el CMS (solo los activos del cliente, en el orden del
 * panel); el servidor dibuja los primeros 12 y el resto llega en el mismo contenido, así filtrar y ver más no le piden nada a
 * nadie.
 */

/** Cuántos productos dibuja el servidor y cuántos suma «Ver más». */
export const TANDA = 12;

/** Desde cuántos productos se ofrecen los filtros (D14 del molde de perfumerías). */
export const MINIMO_PARA_FILTROS = 9;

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
  for (const producto of productos) if (!vistos.has(producto[campo].clave)) vistos.set(producto[campo].clave, producto[campo]);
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

/** Los productos que pasan el filtro: el género y la familia elegidos se combinan. */
export function filtrar(productos: readonly Producto[], filtro: Filtro): Producto[] {
  return productos.filter(
    (producto) => (filtro.genero === null || producto.genero.clave === filtro.genero) && (filtro.familia === null || producto.familia.clave === filtro.familia),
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

/** La sección: el fondo, la fuente y el aire de las demás secciones de catálogo. */
export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  color: "var(--texto)",
  padding: "clamp(72px,10vw,128px) clamp(20px,5vw,64px)",
};

export const ANCHO: CSSProperties = { maxWidth: 1240, margin: "0 auto" };

const TITULO: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(32px,4.6vw,56px)",
  lineHeight: 1.04,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

const BAJADA: CSSProperties = {
  margin: "16px 0 0",
  maxWidth: "56ch",
  fontSize: "clamp(16px,1.3vw,18px)",
  lineHeight: 1.55,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

/**
 * El título y la bajada. Solo el título entra con `Reveal`: los productos y sus precios se ven sin JavaScript (D47), así que
 * nada de lo que va debajo arranca con opacidad 0.
 */
export function Encabezado({ seccion }: { seccion: Pick<SeccionDeCatalogo, "titulo" | "bajada"> }): ReactNode {
  return (
    <header style={{ marginBottom: "clamp(32px,4vw,52px)" }}>
      <Reveal desplazamiento={14} duracion={0.7}>
        <h2 style={TITULO}>{seccion.titulo}</h2>
      </Reveal>
      {seccion.bajada === null ? null : <p style={BAJADA}>{seccion.bajada}</p>}
    </header>
  );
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

/**
 * Las reglas que los estilos en línea no pueden escribir (el `hover`, el foco, el ancho de la pantalla, el fondo de la ficha),
 * una sola vez por página: React sube este `<style>` al `<head>`. El zoom de la foto al pasar el mouse es solo `transform` y
 * va con `data-zoom`, que el producto lleva solo si `useSeMueve` dice que se mueve (menos movimiento o `sin-animacion`, sin zoom).
 */
export const ESTILO_DEL_CATALOGO = `.catalogo-control {
  appearance: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.catalogo-control:focus-visible,
.catalogo-ver-mas:focus-visible,
.catalogo-consulta:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 4px;
}
.catalogo-producto {
  display: block;
  width: 100%;
  padding: 0;
  margin: 0;
  border: 0;
  background: none;
  text-align: left;
  border-radius: var(--radio-sm, 12px);
}
.catalogo-producto[data-zoom] img {
  transition: transform 0.6s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.catalogo-producto[data-zoom]:hover img {
  transform: scale(1.035);
}
.catalogo-producto:hover [data-nombre] {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}
.catalogo-grilla {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: clamp(16px, 2vw, 28px);
  row-gap: clamp(36px, 4vw, 56px);
  margin: 0;
  padding: 0;
  list-style: none;
}
.catalogo-fila {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: clamp(20px, 3vw, 40px);
  margin: 0;
  padding: 0;
  list-style: none;
}
.catalogo-fila > li {
  flex: 0 1 clamp(220px, 26vw, 340px);
}
@media (max-width: 1023px) {
  .catalogo-grilla {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 719px) {
  .catalogo-grilla {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .catalogo-fila > li {
    flex-basis: calc(50% - 10px);
  }
}
.catalogo-filtros {
  display: flex;
  align-items: center;
  gap: 4px 22px;
  overflow-x: auto;
  scrollbar-width: none;
  margin: 0 0 clamp(28px, 3.4vw, 44px);
  padding: 4px 0;
  border-top: 1px solid var(--borde-tenue);
  border-bottom: 1px solid var(--borde-tenue);
}
.catalogo-filtros::-webkit-scrollbar {
  display: none;
}
.catalogo-filtros [role="group"] {
  display: flex;
  gap: 2px 18px;
  flex-shrink: 0;
}
.catalogo-filtros [role="group"] + [role="group"] {
  padding-left: 22px;
  border-left: 1px solid var(--borde-tenue);
}
.catalogo-filtro {
  flex-shrink: 0;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  font-size: 15px;
  white-space: nowrap;
  color: var(--texto-secundario);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-decoration-thickness: 1px;
  text-underline-offset: 6px;
}
.catalogo-filtro:hover {
  color: var(--texto);
}
.catalogo-filtro[aria-pressed="true"] {
  color: var(--texto);
  text-decoration-color: var(--acento-texto);
}
@media (max-width: 719px) {
  .catalogo-filtros {
    margin-left: calc(-1 * clamp(20px, 5vw, 64px));
    margin-right: calc(-1 * clamp(20px, 5vw, 64px));
    padding-left: clamp(20px, 5vw, 64px);
    padding-right: clamp(20px, 5vw, 64px);
  }
}
.catalogo-ver-mas {
  appearance: none;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  padding: 14px 28px;
  border-radius: var(--radio-pill, 999px);
  border: 1px solid var(--boton-secundario-borde);
  background: var(--boton-secundario-fondo);
  color: var(--texto);
}
.catalogo-ver-mas:hover {
  background: var(--fondo-alterno);
}
.catalogo-consulta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: var(--radio-pill, 999px);
  border: 1px solid var(--borde);
  color: var(--acento-texto);
  text-decoration: none;
}
.catalogo-consulta:hover {
  background: var(--acento-suave);
}`;

/** El `<style>` del catálogo, que comparten las dos variantes y la ficha. */
export function EstiloDelCatalogo(): ReactNode {
  return (
    <style href="axs-catalogo" precedence="default">
      {ESTILO_DEL_CATALOGO}
    </style>
  );
}
