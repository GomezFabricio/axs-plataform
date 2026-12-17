import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import type { Seccion } from "@axs/cms-client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { combinarRegistros, Renderizador, type Registro } from "../src/renderizador";

const { ajustes } = contenidoDeSabrina;

function seccion(tipo: string): Seccion {
  const encontrada = contenidoDeSabrina.secciones.find((candidata) => candidata.tipo === tipo);
  if (!encontrada) throw new Error(`El contenido de referencia no tiene ${tipo}`);
  return encontrada;
}

/** Un componente que solo deja ver qué sección recibió. */
const REGISTRO: Registro = {
  faq: { acordeon: ({ seccion: s }) => <p data-tipo={s.tipo}>{s.titulo}</p> },
  proposito: { frase: ({ seccion: s }) => <p data-tipo={s.tipo}>{s.texto}</p> },
  marcas: { franja: ({ seccion: s }) => <p data-tipo={s.tipo}>{s.copete}</p> },
};

describe("Renderizador", () => {
  it("dibuja las secciones en el orden recibido", () => {
    const html = renderToStaticMarkup(
      <Renderizador secciones={[seccion("marcas"), seccion("faq"), seccion("proposito")]} ajustes={ajustes} registro={REGISTRO} />,
    );

    const orden = [...html.matchAll(/data-tipo="(\w+)"/g)].map((coincidencia) => coincidencia[1]);
    expect(orden).toEqual(["marcas", "faq", "proposito"]);
  });

  it("no dibuja lo que no recibe: una sección ausente no deja hueco ni ancla", () => {
    const html = renderToStaticMarkup(<Renderizador secciones={[seccion("faq")]} ajustes={ajustes} registro={REGISTRO} />);

    expect(html).not.toContain("proposito");
    expect(html).not.toContain("marcas");
  });

  it("falla con un tipo sin componente", () => {
    const sinMarcas: Registro = { faq: REGISTRO.faq! };

    expect(() => renderToStaticMarkup(<Renderizador secciones={[seccion("marcas")]} ajustes={ajustes} registro={sinMarcas} />)).toThrow(
      "Sin componente para marcas.franja",
    );
  });

  it("falla con una variante sin componente", () => {
    const sinVariante: Registro = { faq: {} };

    expect(() => renderToStaticMarkup(<Renderizador secciones={[seccion("faq")]} ajustes={ajustes} registro={sinVariante} />)).toThrow(
      "Sin componente para faq.acordeon",
    );
  });
});

describe("combinarRegistros", () => {
  it("junta los registros: cada uno aporta sus tipos", () => {
    const juntos = combinarRegistros({ faq: REGISTRO.faq! }, { marcas: REGISTRO.marcas! });

    expect(Object.keys(juntos).sort()).toEqual(["faq", "marcas"]);
  });

  it("dos registros pueden aportar variantes distintas del mismo tipo", () => {
    const abierta = REGISTRO.faq!.acordeon!;
    const juntos = combinarRegistros({ faq: REGISTRO.faq! }, { faq: { abierta } });

    expect(Object.keys(juntos.faq!).sort()).toEqual(["abierta", "acordeon"]);
  });

  it("combinar dos registros que repiten un tipo y una variante falla", () => {
    expect(() => combinarRegistros({ faq: REGISTRO.faq! }, { faq: REGISTRO.faq! })).toThrow("Dos registros dibujan faq.acordeon");
  });
});
