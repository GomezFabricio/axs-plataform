import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PALETA_DE_AXS } from "@/lib/paleta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Lo que se ve si falla un layout raíz (el de la vidriera lanza con el CMS en 500 y sin caché): sin `app/global-error.tsx`, Next dibuja
 * su página de fábrica, en inglés. No pide nada al CMS, que puede ser lo que falló: una frase de `lib/textos.ts`, un botón que vuelve a
 * intentar y el marco claro de Axs. No muestra qué falló.
 */

vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }),
}));

type ErrorGlobal = { default: (props: { error: Error & { digest?: string }; reset: () => void }) => ReactElement };

/** El botón del árbol que devuelve el componente, sin dibujarlo: así se aprieta sin un `<html>` adentro de otro. */
function botonDe(nodo: ReactNode): ReactElement<{ onClick: () => void }> | null {
  if (nodo === null || typeof nodo !== "object") return null;
  if (Array.isArray(nodo)) return nodo.map(botonDe).find((boton) => boton !== null) ?? null;
  const elemento = nodo as ReactElement<{ children?: ReactNode; onClick?: () => void }>;
  if (elemento.type === "button") return elemento as ReactElement<{ onClick: () => void }>;
  return botonDe(elemento.props.children);
}

describe("el error de todo el sitio", () => {
  it("dice una frase en castellano y ofrece volver a intentar, sin contar qué falló", async () => {
    const modulo = (await import("@/app/global-error")) as ErrorGlobal;
    const reset = vi.fn();
    const arbol = modulo.default({ error: Object.assign(new Error("ErrorCms 500 en http://cms.interno"), { digest: "123" }), reset });
    const html = renderToStaticMarkup(arbol);

    expect(arbol.type).toBe("html");
    expect((arbol.props as { lang: string }).lang).toBe("es-AR");
    expect((arbol.props as { style: unknown }).style).toEqual(estiloDeLaRaiz(PALETA_DE_AXS));
    expect(html).toContain(`>${TEXTOS_DEL_SITIO.errorGlobal.mensaje}</h1>`);
    expect(html).toContain(`>${TEXTOS_DEL_SITIO.errorGlobal.reintentar}</button>`);
    expect(html).not.toContain("ErrorCms");
    expect(html).not.toContain("cms.interno");
    botonDe(arbol)!.props.onClick();
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("sus textos son del sitio, no del CMS", () => {
    expect(TEXTOS_DEL_SITIO.errorGlobal).toEqual({ mensaje: "No pudimos mostrar esta página.", reintentar: "Volver a intentar" });
  });
});
