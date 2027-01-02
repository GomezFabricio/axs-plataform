import { describe, expect, it } from "vitest";
import { PESTANAS_DE_ALTAS, motivoDeAtencion, pestanaDeLaDireccion } from "@/panel/datos/altas";
import { MINUTOS_DE_UN_ENVIO_COLGADO } from "@/altas/dominio/tokenDeVista";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/** Lo puro de la lista de altas del panel de Axs (diseño del alta con vista previa, sección 12; D44). */

const AHORA = new Date("2027-03-10T15:00:00.000Z");
const hace = (minutos: number): string => new Date(AHORA.getTime() - minutos * 60_000).toISOString();

describe("la pestaña que pide la dirección", () => {
  it("una que existe se respeta; ninguna, una que no existe o un valor raro dan la primera", () => {
    for (const pestana of PESTANAS_DE_ALTAS) expect(pestanaDeLaDireccion(pestana)).toBe(pestana);
    expect(pestanaDeLaDireccion(undefined)).toBe("vistasPrevias");
    expect(pestanaDeLaDireccion("otra")).toBe("vistasPrevias");
    expect(pestanaDeLaDireccion(["consultas", "pagadas"])).toBe("consultas");
    expect(pestanaDeLaDireccion(42)).toBe("vistasPrevias");
  });

  it("cada pestaña tiene sus textos", () => {
    for (const pestana of PESTANAS_DE_ALTAS) {
      expect(TEXTOS_DEL_PANEL.axs.altas.pestanas[pestana], pestana).toBeTruthy();
      expect(TEXTOS_DEL_PANEL.axs.altas.vacio[pestana], pestana).toBeTruthy();
      expect(TEXTOS_DEL_PANEL.axs.altas.listaEtiqueta[pestana], pestana).toBeTruthy();
    }
  });
});

describe("cuándo una alta pagada pide atención (D44)", () => {
  it("un envío fallido o con el correo en uso, siempre", () => {
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "fallido", entregadosEn: hace(1) } }, AHORA)).toBe("fallido");
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "correoEnUso" } }, AHORA)).toBe("correoEnUso");
  });

  it("un envío pendiente, solo pasados los minutos de un envío colgado", () => {
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "pendiente", entregadosEn: hace(MINUTOS_DE_UN_ENVIO_COLGADO) } }, AHORA)).toBeNull();
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "pendiente", entregadosEn: hace(MINUTOS_DE_UN_ENVIO_COLGADO + 1) } }, AHORA)).toBe("pendiente");
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "pendiente" } }, AHORA)).toBe("pendiente");
  });

  it("un envío que salió, o un alta sin accesos o que no está pagada, no", () => {
    expect(motivoDeAtencion({ estado: "pagada", accesos: { envio: "enviado", entregadosEn: hace(500) } }, AHORA)).toBeNull();
    expect(motivoDeAtencion({ estado: "pagada" }, AHORA)).toBeNull();
    expect(motivoDeAtencion({ estado: "vistaPrevia", accesos: { envio: "fallido" } }, AHORA)).toBeNull();
  });
});
