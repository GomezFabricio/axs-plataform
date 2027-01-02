import type { Ajustes, Boton } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BotonDeAccion,
  CLASE_DEL_BOTON_DE_ACCION,
  ESTILO_BASE_DEL_BOTON_DE_ACCION,
  FOCO_DEL_BOTON_DE_ACCION,
  VARIANTES_DEL_BOTON_DE_ACCION,
} from "../src/basicos";

/**
 * Los estilos de `BotonDeAccion` salen del paquete para el botón al alta del sitio de Axs (D64 del sitio de Axs): un enlace de Next que
 * no lleva una acción del contrato y que tiene que verse igual que el principal y el secundario. Exportarlos no cambia lo que dibuja
 * `BotonDeAccion`: su HTML es el mismo, carácter por carácter, que el de antes de exportarlos.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const BOTON: Boton = { texto: "Escribinos", accion: { tipo: "whatsapp", mensaje: "Hola" } };

// El HTML de `BotonDeAccion` antes de exportar sus estilos, tal cual.
const HTML_DEL_PRINCIPAL =
  '<style data-precedence="default" data-href="axs-boton-de-accion">.axs-boton-de-accion:focus-visible {\n  outline: 2px solid var(--acento-texto);\n  outline-offset: 3px;\n}</style><a href="https://wa.me/5493704000000?text=Hola" target="_blank" rel="noopener" data-boton-de-accion="" class="axs-boton-de-accion" style="display:inline-flex;align-items:center;gap:10px;padding:15px 26px;border-radius:var(--radio-pill, 999px);font-family:var(--fuente-texto);font-weight:600;font-size:15px;line-height:1.3;text-decoration:none;background:var(--acento-texto);color:var(--texto-sobre-acento);box-shadow:var(--sombra-acento)"><i class="ph-light ph-whatsapp-logo" aria-hidden="true" style="font-size:19px;color:var(--texto-sobre-acento);line-height:1"></i>Escribinos</a>';
const HTML_DEL_SECUNDARIO =
  '<style data-precedence="default" data-href="axs-boton-de-accion">.axs-boton-de-accion:focus-visible {\n  outline: 2px solid var(--acento-texto);\n  outline-offset: 3px;\n}</style><a href="https://wa.me/5493704000000?text=Hola" target="_blank" rel="noopener" data-boton-de-accion="" class="axs-boton-de-accion" style="display:inline-flex;align-items:center;gap:10px;padding:15px 22px;border-radius:var(--radio-pill, 999px);font-family:var(--fuente-texto);font-weight:600;font-size:15px;line-height:1.3;text-decoration:none;background:var(--boton-secundario-fondo);color:var(--texto-secundario);border:1px solid var(--boton-secundario-borde)">Escribinos</a>';

describe("los estilos de BotonDeAccion", () => {
  it("el HTML de BotonDeAccion no cambia", () => {
    const principal = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" />);
    const secundario = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="secundario" />);

    expect(principal).toBe(HTML_DEL_PRINCIPAL);
    expect(secundario).toBe(HTML_DEL_SECUNDARIO);
  });

  it("exporta la clase y el foco con que dibuja el botón", () => {
    const html = renderToStaticMarkup(<BotonDeAccion boton={BOTON} ajustes={AJUSTES} variante="principal" />);

    expect(html).toContain(`class="${CLASE_DEL_BOTON_DE_ACCION}"`);
    expect(FOCO_DEL_BOTON_DE_ACCION).toContain(`.${CLASE_DEL_BOTON_DE_ACCION}:focus-visible`);
    expect(FOCO_DEL_BOTON_DE_ACCION).toContain("outline: 2px solid var(--acento-texto)");
  });

  it("el principal pinta con --acento-texto y el secundario con su borde, sobre la base común", () => {
    expect(VARIANTES_DEL_BOTON_DE_ACCION.principal.background).toBe("var(--acento-texto)");
    expect(VARIANTES_DEL_BOTON_DE_ACCION.principal.color).toBe("var(--texto-sobre-acento)");
    expect(VARIANTES_DEL_BOTON_DE_ACCION.secundario.border).toBe("1px solid var(--boton-secundario-borde)");
    expect(ESTILO_BASE_DEL_BOTON_DE_ACCION.borderRadius).toBe("var(--radio-pill, 999px)");
  });
});
