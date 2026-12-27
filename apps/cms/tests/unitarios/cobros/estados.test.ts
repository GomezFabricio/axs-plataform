import { describe, expect, it } from "vitest";
import {
  ESTADOS_DE_COBRO,
  ESTADOS_DE_SUSCRIPCION,
  calcularEstado,
  estaTerminada,
  estadoDeMercadoPago,
  servicioDisponibleEn,
  type DiasDeCobro,
  type EstadoDeSuscripcion,
  type SuscripcionParaEstado,
} from "@/cobros/dominio/estados";

/**
 * Los instantes se escriben con su hora de Argentina (UTC-3 todo el año) y se comparan como instantes exactos: ningún test
 * depende de la zona del servidor, y uno que leyera la hora local o el día UTC fallaría en cualquier máquina.
 */
function enArgentina(texto: string): Date {
  return new Date(`${texto}-03:00`);
}

const DIAS: DiasDeCobro = Object.freeze({ diasDeGracia: 7, diasDeConservacion: 60, diasDeArrepentimiento: 10 });

/** Pagada hasta el 10 de marzo a las 15:00 de Argentina. */
const PAGADO_HASTA = enArgentina("2027-03-10T15:00:00.000");

function suscripcion(cambios: Partial<SuscripcionParaEstado> = {}): SuscripcionParaEstado {
  return {
    medio: "automatico",
    pagadoHasta: PAGADO_HASTA,
    inicioDelServicio: enArgentina("2027-02-10T15:00:00.000"),
    bajaPedidaEn: null,
    terminadaEn: null,
    borrada: false,
    transferenciaEnEspera: false,
    ...cambios,
  };
}

function estadoEn(instante: string, cambios: Partial<SuscripcionParaEstado> = {}, dias: DiasDeCobro = DIAS): EstadoDeSuscripcion {
  return calcularEstado(suscripcion(cambios), enArgentina(instante), dias);
}

describe("las listas de estados", () => {
  it("los estados de la suscripción son los de DP3, en ese orden", () => {
    expect(ESTADOS_DE_SUSCRIPCION).toEqual(["pendiente", "activa", "enGracia", "pausada", "vencida", "dadaDeBaja", "borrada"]);
  });

  it("los estados del cobro son los de DP3, en ese orden", () => {
    expect(ESTADOS_DE_COBRO).toEqual(["pendiente", "aprobado", "rechazado", "reembolsado", "contracargo", "enDisputa", "anulado"]);
  });
});

describe("estadoDeMercadoPago", () => {
  it.each([
    ["approved", "aprobado"],
    ["pending", "pendiente"],
    ["in_process", "pendiente"],
    ["authorized", "pendiente"],
    ["rejected", "rechazado"],
    ["cancelled", "rechazado"],
    ["refunded", "reembolsado"],
    ["charged_back", "contracargo"],
    ["in_mediation", "enDisputa"],
  ])("%s es %s", (estadoDelProveedor, esperado) => {
    expect(estadoDeMercadoPago(estadoDelProveedor)).toBe(esperado);
  });

  it("un estado desconocido es pendiente", () => {
    expect(estadoDeMercadoPago("algo_nuevo")).toBe("pendiente");
    expect(estadoDeMercadoPago("")).toBe("pendiente");
  });

  it("un nombre que el objeto heredaría tampoco es un estado: es pendiente", () => {
    for (const nombre of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
      expect(estadoDeMercadoPago(nombre)).toBe("pendiente");
    }
  });
});

describe("calcularEstado, la tabla de la sección 7 en su orden", () => {
  it("una cortesía es siempre activa, aunque su pagadoHasta haya pasado hace años", () => {
    expect(estadoEn("2031-01-01T12:00:00.000", { medio: "cortesia" })).toBe("activa");
    expect(estadoEn("2031-01-01T12:00:00.000", { medio: "cortesia", pagadoHasta: null, inicioDelServicio: null })).toBe("activa");
  });

  it("sin pago ni inicio del servicio es pendiente", () => {
    expect(estadoEn("2027-03-01T12:00:00.000", { pagadoHasta: null, inicioDelServicio: null })).toBe("pendiente");
    expect(estadoEn("2029-03-01T12:00:00.000", { pagadoHasta: null, inicioDelServicio: null })).toBe("pendiente");
  });

  it("pagada hasta el 10 a las 15:00 es activa hasta ese instante inclusive", () => {
    expect(estadoEn("2027-03-10T14:59:00.000")).toBe("activa");
    expect(estadoEn("2027-03-10T15:00:00.000")).toBe("activa");
    expect(estadoEn("2027-03-10T15:00:00.001")).toBe("enGracia");
  });

  it("pagada hasta el 10 a las 15:00 está enGracia el 17 a las 23:59 de Argentina y pausada el 18 a las 00:00", () => {
    expect(estadoEn("2027-03-17T23:59:00.000")).toBe("enGracia");
    expect(estadoEn("2027-03-17T23:59:59.999")).toBe("enGracia");
    expect(estadoEn("2027-03-18T00:00:00.000")).toBe("pausada");
  });

  it("una suscripción pagada hasta el 10 a las 21:30 de Argentina está pausada el 18 a las 00:00 de Argentina, no un día después", () => {
    const pagadoHasta = enArgentina("2027-03-10T21:30:00.000");
    // Son las 00:30 del 11 en UTC: un cálculo con el día UTC le daría un día de gracia más.
    expect(pagadoHasta.toISOString()).toBe("2027-03-11T00:30:00.000Z");
    expect(estadoEn("2027-03-17T23:59:59.999", { pagadoHasta })).toBe("enGracia");
    expect(estadoEn("2027-03-18T00:00:00.000", { pagadoHasta })).toBe("pausada");
  });

  it("la conservación cuenta los días desde el fin de la gracia: pausada hasta el día 67 inclusive y vencida el día 68", () => {
    // 10 de marzo + 7 de gracia + 60 de conservación = 16 de mayo; el 17 de mayo ya está vencida.
    expect(estadoEn("2027-05-16T23:59:59.999")).toBe("pausada");
    expect(estadoEn("2027-05-17T00:00:00.000")).toBe("vencida");
    expect(estadoEn("2028-01-01T00:00:00.000")).toBe("vencida");
  });

  it("la conservación también cuenta el día de Argentina: pagada hasta las 21:30, vencida el 17 de mayo a las 00:00 de Argentina", () => {
    const pagadoHasta = enArgentina("2027-03-10T21:30:00.000");
    expect(estadoEn("2027-05-16T23:59:59.999", { pagadoHasta })).toBe("pausada");
    expect(estadoEn("2027-05-17T00:00:00.000", { pagadoHasta })).toBe("vencida");
  });

  it("los días de gracia y de conservación son los que llegan, no unos fijos", () => {
    const otros: DiasDeCobro = { diasDeGracia: 3, diasDeConservacion: 10, diasDeArrepentimiento: 10 };
    expect(estadoEn("2027-03-13T23:59:59.999", {}, otros)).toBe("enGracia");
    expect(estadoEn("2027-03-14T00:00:00.000", {}, otros)).toBe("pausada");
    expect(estadoEn("2027-03-23T23:59:59.999", {}, otros)).toBe("pausada");
    expect(estadoEn("2027-03-24T00:00:00.000", {}, otros)).toBe("vencida");
  });

  it("sin pago pero con inicio del servicio, la cuenta corre desde el inicio", () => {
    const inicioDelServicio = enArgentina("2027-03-10T15:00:00.000");
    const sinPago = { pagadoHasta: null, inicioDelServicio };
    expect(estadoEn("2027-03-10T15:00:00.000", sinPago)).toBe("activa");
    expect(estadoEn("2027-03-17T23:59:59.999", sinPago)).toBe("enGracia");
    expect(estadoEn("2027-03-18T00:00:00.000", sinPago)).toBe("pausada");
  });

  it("calcularEstado con una transferencia en espera da enGracia aunque la gracia haya pasado", () => {
    expect(estadoEn("2027-03-18T00:00:00.000", { medio: "transferencia", transferenciaEnEspera: true })).toBe("enGracia");
    expect(estadoEn("2027-06-01T00:00:00.000", { medio: "transferencia", transferenciaEnEspera: true })).toBe("enGracia");
  });

  it("calcularEstado sin una transferencia en espera, pasada la gracia, da pausada", () => {
    expect(estadoEn("2027-03-18T00:00:00.000", { medio: "transferencia", transferenciaEnEspera: false })).toBe("pausada");
  });

  it("una transferencia en espera no cambia el estado mientras el período sigue pagado", () => {
    expect(estadoEn("2027-03-09T12:00:00.000", { medio: "transferencia", transferenciaEnEspera: true })).toBe("activa");
  });

  it("con la baja pedida es activa hasta pagadoHasta y dadaDeBaja después", () => {
    const baja = { bajaPedidaEn: enArgentina("2027-03-02T10:00:00.000") };
    expect(estadoEn("2027-03-10T14:59:59.999", baja)).toBe("activa");
    expect(estadoEn("2027-03-10T15:00:00.000", baja)).toBe("activa");
    expect(estadoEn("2027-03-10T15:00:00.001", baja)).toBe("dadaDeBaja");
    expect(estadoEn("2027-03-12T00:00:00.000", baja)).toBe("dadaDeBaja");
  });

  it("con la baja pedida y nada pagado no queda período que servir: dadaDeBaja", () => {
    expect(
      estadoEn("2027-03-01T12:00:00.000", { bajaPedidaEn: enArgentina("2027-03-01T10:00:00.000"), pagadoHasta: null, inicioDelServicio: null }),
    ).toBe("dadaDeBaja");
  });

  it("con terminadaEn escrito, calcularEstado da dadaDeBaja desde ese instante aunque pagadoHasta no haya llegado", () => {
    const terminadaEn = enArgentina("2027-03-05T12:00:00.000");
    expect(estadoEn("2027-03-05T11:59:59.999", { terminadaEn })).toBe("activa");
    expect(estadoEn("2027-03-05T12:00:00.000", { terminadaEn })).toBe("dadaDeBaja");
    expect(estadoEn("2027-03-06T00:00:00.000", { terminadaEn })).toBe("dadaDeBaja");
  });

  it("terminadaEn manda sobre una cortesía y sobre una transferencia en espera", () => {
    const terminadaEn = enArgentina("2027-03-05T12:00:00.000");
    expect(estadoEn("2027-03-06T00:00:00.000", { terminadaEn, medio: "cortesia" })).toBe("dadaDeBaja");
    expect(estadoEn("2027-03-06T00:00:00.000", { terminadaEn, transferenciaEnEspera: true })).toBe("dadaDeBaja");
  });

  it("borrada manda sobre todo lo demás", () => {
    expect(estadoEn("2027-03-01T12:00:00.000", { borrada: true })).toBe("borrada");
    expect(
      estadoEn("2027-03-01T12:00:00.000", { borrada: true, medio: "cortesia", terminadaEn: enArgentina("2027-02-01T00:00:00.000") }),
    ).toBe("borrada");
  });

  it("un instante que no es una fecha lanza en vez de caer en vencida", () => {
    expect(() => calcularEstado(suscripcion(), new Date(Number.NaN), DIAS)).toThrow(RangeError);
  });
});

describe("servicioDisponibleEn", () => {
  it("el sitio sale al público solo en activa y enGracia", () => {
    const disponibles = ESTADOS_DE_SUSCRIPCION.filter((estado) => servicioDisponibleEn(estado));
    expect(disponibles).toEqual(["activa", "enGracia"]);
  });
});

describe("estaTerminada", () => {
  const AHORA = enArgentina("2027-03-01T12:00:00.000");

  it("con terminadaEn escrito está terminada, aunque ese instante no haya llegado", () => {
    expect(estaTerminada({ terminadaEn: enArgentina("2027-03-20T00:00:00.000"), bajaPedidaEn: null, pagadoHasta: PAGADO_HASTA }, AHORA)).toBe(true);
  });

  it("sin terminadaEn ni baja pedida no está terminada", () => {
    expect(estaTerminada({ terminadaEn: null, bajaPedidaEn: null, pagadoHasta: PAGADO_HASTA }, AHORA)).toBe(false);
    expect(estaTerminada({ terminadaEn: null, bajaPedidaEn: null, pagadoHasta: null }, AHORA)).toBe(false);
  });

  it("con la baja pedida está terminada recién cuando pagadoHasta pasó", () => {
    const baja = { terminadaEn: null, bajaPedidaEn: enArgentina("2027-02-20T00:00:00.000"), pagadoHasta: PAGADO_HASTA };
    expect(estaTerminada(baja, PAGADO_HASTA)).toBe(false);
    expect(estaTerminada(baja, enArgentina("2027-03-10T15:00:00.001"))).toBe(true);
  });

  it("con la baja pedida y nada pagado está terminada", () => {
    expect(estaTerminada({ terminadaEn: null, bajaPedidaEn: enArgentina("2027-02-20T00:00:00.000"), pagadoHasta: null }, AHORA)).toBe(true);
  });

  it("coincide con calcularEstado: una suscripción terminada que no es borrada es dadaDeBaja cuando llega su hora", () => {
    const terminadaEn = enArgentina("2027-03-05T12:00:00.000");
    const s = suscripcion({ terminadaEn });
    expect(estaTerminada(s, AHORA)).toBe(true);
    expect(calcularEstado(s, terminadaEn, DIAS)).toBe("dadaDeBaja");
  });

  it("un instante que no es una fecha lanza", () => {
    expect(() => estaTerminada({ terminadaEn: null, bajaPedidaEn: null, pagadoHasta: null }, new Date(Number.NaN))).toThrow(RangeError);
  });
});
