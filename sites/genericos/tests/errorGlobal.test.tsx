import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorGlobal from "@/app/global-error";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

/**
 * Lo que se ve si falla el layout raíz (S2 de la revisión final): sin `app/global-error.tsx`, Next dibujaba su página en inglés. Es la
 * excepción a «todo texto sale del CMS» (D104): una frase neutra y un botón que vuelve a intentar, de los textos del sitio.
 */

/** El botón del árbol que devuelve el componente, sin dibujarlo: así se aprieta sin un `<html>` adentro de otro. */
function botonDe(nodo: ReactNode): ReactElement<{ onClick: () => void }> | null {
  if (nodo === null || typeof nodo !== "object") return null;
  if (Array.isArray(nodo)) return nodo.map(botonDe).find((boton) => boton !== null) ?? null;
  const elemento = nodo as ReactElement<{ children?: ReactNode; onClick?: () => void }>;
  if (elemento.type === "button") return elemento as ReactElement<{ onClick: () => void }>;
  return botonDe(elemento.props.children);
}

describe("el error de todo el sitio", () => {
  it("dice una frase neutra en español y ofrece volver a intentar, con los textos del sitio", () => {
    const reset = vi.fn();
    const arbol = ErrorGlobal({ error: new Error("falló"), reset });
    const html = renderToStaticMarkup(arbol);

    expect(html).toMatch(/^<html lang="es"/);
    expect(html).toContain(`>${TEXTOS_DE_LA_APLICACION.errorGlobal}</p>`);
    expect(html).toContain(`>${TEXTOS_DE_LA_APLICACION.volverAIntentar}</button>`);
    // No cuenta qué falló: el mensaje del error no llega a la página.
    expect(html).not.toContain("falló");
    botonDe(arbol)!.props.onClick();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("los dos textos son los de la excepción de D104, sin raya larga", () => {
    expect(TEXTOS_DE_LA_APLICACION.errorGlobal).toBe("No pudimos mostrar esta página.");
    expect(TEXTOS_DE_LA_APLICACION.volverAIntentar).toBe("Volver a intentar");
    expect(`${TEXTOS_DE_LA_APLICACION.errorGlobal}${TEXTOS_DE_LA_APLICACION.volverAIntentar}`).not.toContain("\u2014");
  });
});
