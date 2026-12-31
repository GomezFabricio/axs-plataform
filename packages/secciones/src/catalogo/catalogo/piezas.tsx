import type { Accion, Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import { Icono } from "../../basicos/Icono";
import { Reveal } from "../../basicos/Reveal";
import { atributosDeAccion, iconoDeAccion } from "../../enlaces";

/*
 * Lo que dibujan en común las secciones de productos (catálogo, destacados y promociones; diseño del molde de perfumerías, sección
 * 6): el fondo y el aire de la sección, su encabezado, la consulta por una presentación y la hoja de estilos que los estilos en
 * línea no pueden escribir. No usa ningún hook: lo importan tanto secciones de cliente como de servidor (`partes.tsx`, que sí los
 * usa, lo reexporta para las que ya lo importaban de ahí).
 */

/** La sección: el fondo, la fuente y el aire de las demás secciones de catálogo. */
export const SECCION: CSSProperties = {
  fontFamily: "var(--fuente-texto)",
  background: "var(--fondo)",
  color: "var(--texto)",
  padding: "clamp(72px,10vw,128px) clamp(20px,5vw,64px)",
};

export const ANCHO: CSSProperties = { maxWidth: 1160, margin: "0 auto" };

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
 * nada de lo que va debajo arranca con opacidad 0. `id` es el del título cuando algo de la sección lo nombra (la pista de una
 * tira); `sinAire` quita el espacio de abajo cuando quien lo contiene ya pone el suyo.
 */
export function Encabezado({
  seccion,
  id,
  sinAire = false,
}: {
  seccion: Pick<SeccionDeCatalogo, "titulo" | "bajada">;
  id?: string;
  sinAire?: boolean;
}): ReactNode {
  return (
    <header style={sinAire ? undefined : { marginBottom: "clamp(32px,4vw,52px)" }}>
      <Reveal desplazamiento={14} duracion={0.7}>
        <h2 id={id} style={TITULO}>
          {seccion.titulo}
        </h2>
      </Reveal>
      {seccion.bajada === null ? null : <p style={BAJADA}>{seccion.bajada}</p>}
    </header>
  );
}

/**
 * Si un producto tiene marca (la casa, en perfumes): en un comercio puede quedar vacía (diseño del molde de comercios, 5.2), y entonces
 * ninguna sección dibuja su línea, ni el espacio que ocupaba. En blanco es lo mismo que vacía.
 */
export function tieneMarca(producto: Pick<Producto, "casa">): boolean {
  return producto.casa.trim() !== "";
}

/**
 * Si una presentación tiene nombre: la única opción de un producto de un comercio puede no tenerlo (diseño 5.2), y entonces no se
 * dibuja su rótulo y queda solo el precio. En blanco es lo mismo que vacío.
 */
export function tieneNombre(etiqueta: string): boolean {
  return etiqueta.trim() !== "";
}

/**
 * La consulta de una presentación como enlace con el ícono de la acción (el de WhatsApp, casi siempre): su nombre se arma con el
 * texto `consultar` de la sección, el producto y la presentación, sin ningún texto del componente (D50). Una opción sin nombre no
 * deja una coma suelta. La usan la lista del catálogo y las promociones.
 */
export function EnlaceDeConsulta({ accion, ajustes, consultar, producto, presentacion }: { accion: Accion; ajustes: Ajustes; consultar: string; producto: string; presentacion: string }): ReactNode {
  return (
    <a
      {...atributosDeAccion(accion, ajustes)}
      className="catalogo-consulta"
      aria-label={tieneNombre(presentacion) ? `${consultar}: ${producto}, ${presentacion}` : `${consultar}: ${producto}`}
    >
      <Icono nombre={iconoDeAccion(accion)} peso="regular" size={20} color="currentColor" />
    </a>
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
.catalogo-notas::first-letter {
  text-transform: uppercase;
}
.catalogo-etiqueta::first-letter {
  text-transform: uppercase;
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
/* Con tres grupos ya no entran en una línea: «Todos» y el primer grupo van juntos, y cada otro grupo es una fila que se recorre
   de costado. Con uno o dos grupos no cambia nada. */
@media (max-width: 1023px) {
  .catalogo-filtros[data-grupos="3"] {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0;
    padding: 0;
    overflow: visible;
  }
  .catalogo-filtros[data-grupos="3"] > .catalogo-filtro {
    padding-right: 22px;
  }
  .catalogo-filtros[data-grupos="3"] > [role="group"] {
    overflow-x: auto;
    scrollbar-width: none;
    padding-left: 0;
    border-left: 0;
  }
  .catalogo-filtros[data-grupos="3"] > [role="group"]::-webkit-scrollbar {
    display: none;
  }
  .catalogo-filtros[data-grupos="3"] > [role="group"] ~ [role="group"] {
    grid-column: 1 / -1;
    border-top: 1px solid var(--borde-tenue);
  }
}
@media (max-width: 719px) {
  .catalogo-filtros[data-grupos="3"] {
    padding-left: 0;
    padding-right: 0;
  }
  .catalogo-filtros[data-grupos="3"] > .catalogo-filtro {
    padding-left: clamp(20px, 5vw, 64px);
  }
  .catalogo-filtros[data-grupos="3"] > [role="group"] {
    padding-right: clamp(20px, 5vw, 64px);
  }
  .catalogo-filtros[data-grupos="3"] > [role="group"] ~ [role="group"] {
    padding-left: clamp(20px, 5vw, 64px);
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
.catalogo-presentacion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px 20px;
  padding: 16px 0;
  border-top: 1px solid var(--borde-tenue);
}
.catalogo-presentacion:last-child {
  border-bottom: 1px solid var(--borde-tenue);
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
