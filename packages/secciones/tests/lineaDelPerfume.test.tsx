import type { Producto } from "@axs/cms-client";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { lineaDelPerfume } from "../src/basicos/lineaDelPerfume";

/**
 * La línea de un perfume con su familia y su género (diseño del sitio de decants, secciones 3 y 6.3). Con los dos, la línea dibuja
 * el mismo DOM que antes de decants: tres nodos de texto (la familia, la coma y el género), no uno. Sale del servidor con los
 * comentarios que React deja entre ellos, y el navegador los suaviza como tres tramos de texto: un solo nodo cambia el suavizado
 * de unos píxeles de Acosta y de Casa Benítez (la comparación de capturas de la tarea 9 midió 22 píxeles). Con uno solo o con
 * ninguno (solo los moldes que los declaran opcionales) no hay ninguna coma suelta.
 */

const FAMILIA = { clave: "oriental", etiqueta: "Oriental" } as const;
const GENERO = { clave: "unisex", etiqueta: "Unisex" } as const;

function perfume(parte: Pick<Producto, "familia" | "genero">): Pick<Producto, "familia" | "genero"> {
  return parte;
}

/** Lo que dibuja el servidor para el párrafo que lleva la línea. */
function dibujada(producto: Pick<Producto, "familia" | "genero">): string {
  return renderToString(<p>{lineaDelPerfume(producto)}</p>);
}

describe("lineaDelPerfume", () => {
  it("con familia y género dibuja el DOM de siempre: la familia, la coma y el género, cada uno su nodo de texto", () => {
    expect(dibujada(perfume({ familia: FAMILIA, genero: GENERO }))).toBe("<p>Oriental<!-- -->, <!-- -->Unisex</p>");
  });

  it("con familia y género es el mismo HTML que escribía cada componente antes: {familia}, {género}", () => {
    const deAntes = renderToString(
      <p>
        {FAMILIA.etiqueta}, {GENERO.etiqueta}
      </p>,
    );
    expect(dibujada(perfume({ familia: FAMILIA, genero: GENERO }))).toBe(deAntes);
  });

  it("con uno solo dice ese, sin coma", () => {
    expect(dibujada(perfume({ familia: FAMILIA, genero: null }))).toBe("<p>Oriental</p>");
    expect(dibujada(perfume({ familia: null, genero: GENERO }))).toBe("<p>Unisex</p>");
  });

  it("sin ninguno no hay línea", () => {
    expect(lineaDelPerfume(perfume({ familia: null, genero: null }))).toBeNull();
  });
});
