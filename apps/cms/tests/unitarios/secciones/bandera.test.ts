import { describe, expect, it } from "vitest";
import { banderaVigente } from "@/secciones/contrato/bandera";

/**
 * La bandera vence al terminar el día `venceEl`, en hora de Argentina (DP16). Payload guarda la fecha
 * de solo día como el mediodía UTC de ese día (el selector del panel fija las 12:00 UTC) o, si llega
 * por la API como `2026-12-14`, como la medianoche UTC: en los dos casos el día es el de la fecha UTC.
 * Argentina es UTC-3 todo el año: el día 14 termina el 15 a las 03:00 UTC.
 */

const EL_14_AL_MEDIODIA = "2026-12-14T12:00:00.000Z";
const BANDERA = { texto: "Envío gratis", accion: { tipo: "whatsapp" as const, mensaje: "Hola" }, venceEl: EL_14_AL_MEDIODIA };

describe("banderaVigente", () => {
  it("se ve el 14 a las 23:59 de Argentina", () => {
    expect(banderaVigente(BANDERA, new Date("2026-12-15T02:59:00Z"))).toEqual({
      texto: "Envío gratis",
      accion: { tipo: "whatsapp", mensaje: "Hola" },
    });
  });

  it("se ve hasta el último milisegundo del día 14 de Argentina", () => {
    expect(banderaVigente(BANDERA, new Date("2026-12-15T02:59:59.999Z"))).not.toBeNull();
  });

  it("no se ve el 15 a las 00:00 de Argentina", () => {
    expect(banderaVigente(BANDERA, new Date("2026-12-15T03:00:00Z"))).toBeNull();
  });

  it("se ve el mismo día 14 por la mañana, y no se ve una semana después", () => {
    expect(banderaVigente(BANDERA, new Date("2026-12-14T09:00:00Z"))).not.toBeNull();
    expect(banderaVigente(BANDERA, new Date("2026-12-21T12:00:00Z"))).toBeNull();
  });

  it("una fecha guardada como la medianoche UTC del día 14 vence igual que la del mediodía", () => {
    const deMedianoche = { ...BANDERA, venceEl: "2026-12-14T00:00:00.000Z" };
    expect(banderaVigente(deMedianoche, new Date("2026-12-15T02:59:00Z"))).not.toBeNull();
    expect(banderaVigente(deMedianoche, new Date("2026-12-15T03:00:00Z"))).toBeNull();
  });

  it("el cambio de año no rompe el vencimiento", () => {
    const fin = { ...BANDERA, venceEl: "2026-12-31T12:00:00.000Z" };
    expect(banderaVigente(fin, new Date("2027-01-01T02:59:00Z"))).not.toBeNull();
    expect(banderaVigente(fin, new Date("2027-01-01T03:00:00Z"))).toBeNull();
  });

  it("sin vencimiento se ve siempre", () => {
    for (const venceEl of [undefined, null, ""]) {
      expect(banderaVigente({ ...BANDERA, venceEl }, new Date("2099-01-01T00:00:00Z")), String(venceEl)).not.toBeNull();
    }
  });

  it("sin texto no hay bandera, aunque tenga acción y fecha", () => {
    for (const texto of [undefined, null, "", "   "]) {
      expect(banderaVigente({ ...BANDERA, texto }, new Date("2026-12-14T09:00:00Z")), String(texto)).toBeNull();
    }
    expect(banderaVigente(undefined, new Date("2026-12-14T09:00:00Z"))).toBeNull();
  });

  it("una fecha que no se puede leer no muestra la bandera", () => {
    expect(banderaVigente({ ...BANDERA, venceEl: "mañana" }, new Date("2026-12-14T09:00:00Z"))).toBeNull();
  });

  it("sin acción elegida la acción es nula", () => {
    const sinAccion = { texto: "Envío gratis", accion: { tipo: null }, venceEl: null };
    expect(banderaVigente(sinAccion, new Date("2026-12-14T09:00:00Z"))).toEqual({ texto: "Envío gratis", accion: null });
    expect(banderaVigente({ texto: "Envío gratis" }, new Date("2026-12-14T09:00:00Z"))).toEqual({
      texto: "Envío gratis",
      accion: null,
    });
  });
});
