import type { Ajustes, ContenidoDeSitio, SeccionDe } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pack } from "@/components/Pack";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";

/**
 * La bandera de descuento y el botón del pack en la página de Sabrina (tarea 18, diseño sección 5). Sin bandera el
 * público no ve nada distinto: lo que va antes de las secciones es, carácter por carácter, lo de antes de esta tarea
 * (el archivo de `__snapshots__` se escribió con el código anterior). Con bandera, la franja va en el flujo de la
 * página, arriba de todo, y la cabecera fija se corre solo mientras la franja se ve (CSS, sin escuchar el scroll).
 */

const BANDERA: NonNullable<Ajustes["bandera"]> = {
  texto: "Hasta el viernes 19, el Pack de Contenido para locales de Formosa sale con 15% menos.",
  accion: { tipo: "whatsapp", mensaje: "Hola Sabrina, vi la promo del pack" },
};

function conBandera(bandera: Ajustes["bandera"]): ContenidoDeSitio {
  const copia = structuredClone(contenidoDeSabrina);
  return { ...copia, ajustes: { ...copia.ajustes, bandera } };
}

function paginaCon(contenido: ContenidoDeSitio): string {
  return renderToStaticMarkup(<PaginaDelSitio sitio={contenido} />);
}

/**
 * Lo que la página dibuja antes de las secciones: los datos estructurados, el ancla de arriba, la bandera y la
 * cabecera. Empieza en la raíz de la página: lo de antes son las fotos y los estilos que React sube al `<head>` desde
 * las secciones, que la bandera no toca.
 */
function antesDeLasSecciones(html: string): string {
  return html.slice(html.indexOf('<div><script type="application/ld+json">'), html.indexOf("<main>"));
}

/** Desde las secciones hasta el final: lo que la bandera no toca. */
function desdeLasSecciones(html: string): string {
  return html.slice(html.indexOf("<main>"));
}

describe("la bandera en la página", () => {
  it("sin bandera no se dibuja nada: el HTML es el de antes", async () => {
    const html = paginaCon(conBandera(null));

    expect(html).not.toContain("data-bandera");
    expect(html).not.toContain("axs-bandera");
    await expect(antesDeLasSecciones(html)).toMatchFileSnapshot("./__snapshots__/antesDeLasSeccionesSinBandera.html");
  });

  it("una bandera ausente (no nula) tampoco dibuja nada ni corre la cabecera: la página y la cabecera deciden igual", () => {
    const sinLaClave = structuredClone(contenidoDeSabrina);
    delete (sinLaClave.ajustes as Partial<Ajustes>).bandera;

    expect(antesDeLasSecciones(paginaCon(sinLaClave))).toEqual(antesDeLasSecciones(paginaCon(conBandera(null))));
  });

  it("con bandera, la franja va arriba de todo y antes de la cabecera, y las secciones no cambian", () => {
    const sin = paginaCon(conBandera(null));
    const con = paginaCon(conBandera(BANDERA));

    const antes = antesDeLasSecciones(con);
    expect(antes).toContain(BANDERA.texto);
    expect(antes.indexOf('id="top"')).toBeLessThan(antes.indexOf("data-bandera"));
    expect(antes.indexOf("data-bandera")).toBeLessThan(antes.indexOf("<header"));
    expect(desdeLasSecciones(con)).toEqual(desdeLasSecciones(sin));
  });

  it("con bandera, la cabecera se corre con la franja: va en un contenedor pegajoso, no fija a la ventana", () => {
    const sin = antesDeLasSecciones(paginaCon(conBandera(null)));
    const con = antesDeLasSecciones(paginaCon(conBandera(BANDERA)));

    // Sin bandera, la cabecera fija de siempre.
    expect(sin).toMatch(/<header style="position:fixed;top:0/);
    // Con bandera, la cabecera cuelga de un contenedor `sticky` de alto cero que va después de la franja: mientras la
    // franja se ve, el contenedor está debajo de ella; cuando se va, se pega arriba.
    expect(con).not.toContain("position:fixed");
    expect(con).toMatch(/<div style="position:sticky;top:0;height:0;z-index:50"><header style="position:absolute;top:0/);
  });
});

describe("el botón del pack", () => {
  const pack = (): SeccionDe<"sabrinaPack"> =>
    structuredClone(contenidoDeSabrina.secciones.find((s): s is SeccionDe<"sabrinaPack"> => s.tipo === "sabrinaPack")!);

  it("el pack con botón lo dibuja y sin botón no", () => {
    const sinBoton = renderToStaticMarkup(<Pack seccion={pack()} ajustes={contenidoDeSabrina.ajustes} />);
    const conBoton = renderToStaticMarkup(
      <Pack
        seccion={{ ...pack(), boton: { texto: "Quiero el pack para mi local", accion: { tipo: "seccion", destino: "contacto" } } }}
        ajustes={contenidoDeSabrina.ajustes}
      />,
    );

    expect(sinBoton).not.toContain("<a");
    expect(conBoton).toContain("Quiero el pack para mi local");
    expect(conBoton).toMatch(/<a href="#contacto"/);
  });
});
