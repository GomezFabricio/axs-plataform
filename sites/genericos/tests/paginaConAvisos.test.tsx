import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import { describe, expect, it } from "vitest";
import { PaginaConAvisos } from "@/components/PaginaConAvisos";

/**
 * La página con la franja de avisos arriba si el contenido los trae (solo la vista previa los trae). La cabecera genérica va
 * en el flujo, no fija: la franja no necesita el `paddingTop` que Sabrina le pone para no quedar tapada.
 */

describe("PaginaConAvisos", () => {
  it("con avisos pone la franja arriba de la página, sin nada que la baje, como lo haría una cabecera fija", () => {
    const avisos = ["Falta la foto en «Portada».", "Tu plan incluye 4 lugares y el sitio muestra 5 secciones."];

    const html = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeRocio, avisos }} />);

    for (const aviso of avisos) expect(html).toContain(aviso);
    expect(html.indexOf(avisos[0]!)).toBeLessThan(html.indexOf(contenidoDeRocio.ajustes.nombre));
    // La franja es el primer hijo, sin un contenedor con estilo que la baje (las secciones sí llevan `padding-top` en su CSS).
    const [franja] = React.Children.toArray((PaginaConAvisos({ sitio: { ...contenidoDeRocio, avisos } }) as React.ReactElement<{ children: React.ReactNode }>).props.children) as React.ReactElement<{ avisos?: string[]; style?: unknown }>[];
    expect(franja!.type).toBe(AvisosDeVistaPrevia);
    expect(franja!.props.style).toBeUndefined();
  });

  it("con solo advertencias también pone la franja arriba, con su nota aparte", () => {
    const advertencias = ["Este cliente no tiene suscripción."];

    const html = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeRocio, avisos: undefined, advertencias }} />);

    expect(html).toContain(advertencias[0]!);
    expect(html).toContain("Advertencias de la vista previa");
    expect(html).not.toContain("Avisos de la vista previa");
    expect(html.indexOf(advertencias[0]!)).toBeLessThan(html.indexOf(contenidoDeRocio.ajustes.nombre));
  });

  it("sin avisos dibuja solo la página", () => {
    const html = renderToStaticMarkup(<PaginaConAvisos sitio={{ ...contenidoDeRocio, avisos: undefined }} />);

    expect(html).toContain(contenidoDeRocio.ajustes.nombre);
    expect(html).not.toContain("Falta la foto");
  });
});
