import { describe, expect, it } from "vitest";
import { pesos } from "@/cobros/dominio/dinero";
import type { DiasDeCobro, EstadoDeCobro } from "@/cobros/dominio/estados";
import { TIPOS_DE_REVISION, aplicarPago, esUnaLecturaVieja } from "@/cobros/dominio/pagos";

/** Los instantes se escriben con su hora de Argentina y se comparan como instantes exactos: ningún test lee la zona del servidor. */
function enArgentina(texto: string): Date {
  return new Date(`${texto}-03:00`);
}

function comoArgentina(instante: Date | null): string | null {
  return instante === null ? null : new Date(instante.getTime() - 3 * 3_600_000).toISOString().replace("Z", "");
}

const DIAS: DiasDeCobro = Object.freeze({ diasDeGracia: 7, diasDeConservacion: 60, diasDeArrepentimiento: 10 });
const PAGADO_HASTA = enArgentina("2027-03-10T15:00:00.000");
const MONTO = pesos(29900);

type Antes = Parameters<typeof aplicarPago>[0];
type Pago = Parameters<typeof aplicarPago>[1];
type Suscripcion = Parameters<typeof aplicarPago>[2];

function pago(cambios: Partial<Pago> = {}): Pago {
  return { estado: "aprobado", fecha: enArgentina("2027-03-10T10:00:00.000"), monto: MONTO, origen: "debitoVigente", ...cambios };
}

function suscripcion(cambios: Partial<Suscripcion> = {}): Suscripcion {
  return { pagadoHasta: PAGADO_HASTA, periodicidad: "mensual", montoEsperado: MONTO, medio: "automatico", terminada: false, ...cambios };
}

function aplicar(
  antes: Antes,
  elPago: Pago,
  cambiosDeLaSuscripcion: Partial<Suscripcion> = {},
  ahora: Date = enArgentina("2027-03-20T12:00:00.000"),
) {
  return aplicarPago(antes, elPago, suscripcion(cambiosDeLaSuscripcion), ahora, DIAS);
}

describe("un pago aprobado por primera vez extiende un período", () => {
  it("el primer pago aprobado extiende un período desde la fecha del pago", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-02-10T15:00:00.000") }), { pagadoHasta: null });
    expect(efectos.estadoDelCobro).toBe("aprobado");
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-03-10T15:00:00.000");
    expect(comoArgentina(efectos.aprobadoEn)).toBe("2027-02-10T15:00:00.000");
    expect(efectos.diasAdelantados).toBe(0);
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.cambio).toBe(true);
  });

  it("un período anual extiende doce meses", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-02-10T15:00:00.000") }), { pagadoHasta: null, periodicidad: "anual" });
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2028-02-10T15:00:00.000");
  });

  it("el período se cuenta en el calendario de Argentina: el 30 de abril a las 22:00 más un mes es el 30 de mayo a las 22:00", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-04-30T22:00:00.000") }), { pagadoHasta: null }, enArgentina("2027-04-30T23:00:00.000"));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-05-30T22:00:00.000");
  });

  it("un pago aprobado dentro de la gracia extiende desde el pagadoHasta anterior", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-14T09:00:00.000"), origen: "cobroUnico" }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.revisiones).toEqual([]);
  });

  it("uno después de la gracia extiende desde el día del pago", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-18T00:00:00.000"), origen: "cobroUnico" }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-18T00:00:00.000");
  });

  it("el último instante de la gracia es el 17 a las 23:59:59.999 de Argentina", () => {
    const dentro = aplicar(null, pago({ fecha: enArgentina("2027-03-17T23:59:59.999"), origen: "cobroUnico" }));
    expect(comoArgentina(dentro.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
  });

  it("una suscripción pagada hasta el 10 a las 21:30 de Argentina está pausada el 18 a las 00:00: un pago a esa hora cuenta desde su día", () => {
    const pagadoHasta = enArgentina("2027-03-10T21:30:00.000");
    const dentro = aplicar(null, pago({ fecha: enArgentina("2027-03-17T23:59:59.999"), origen: "cobroUnico" }), { pagadoHasta });
    expect(comoArgentina(dentro.nuevoPagadoHasta)).toBe("2027-04-10T21:30:00.000");
    const fuera = aplicar(null, pago({ fecha: enArgentina("2027-03-18T00:00:00.000"), origen: "cobroUnico" }), { pagadoHasta });
    expect(comoArgentina(fuera.nuevoPagadoHasta)).toBe("2027-04-18T00:00:00.000");
  });

  it("un pago de transferencia extiende igual que uno de cobro único", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-05T09:00:00.000"), origen: "transferencia" }), { medio: "transferencia" });
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
  });
});

describe("el pago automático tardío (D41)", () => {
  it("un pago automático aprobado después de la gracia extiende desde su fecha y el cobro siguiente del débito, que llega antes de ese pagadoHasta, extiende desde ese pagadoHasta y anota sus días adelantados", () => {
    // Pagada hasta el 10 de marzo; el cobro automático del 20 de marzo entra con la gracia vencida: cuenta desde el 20.
    const tardio = aplicar(null, pago({ fecha: enArgentina("2027-03-20T08:00:00.000") }));
    expect(comoArgentina(tardio.nuevoPagadoHasta)).toBe("2027-04-20T08:00:00.000");
    expect(tardio.diasAdelantados).toBe(0);

    // Mercado Pago sigue con su calendario: el cobro de abril llega el 10 de abril, diez días antes del nuevo pagadoHasta.
    const siguiente = aplicar(
      null,
      pago({ fecha: enArgentina("2027-04-10T08:00:00.000") }),
      { pagadoHasta: tardio.nuevoPagadoHasta },
      enArgentina("2027-04-10T09:00:00.000"),
    );
    expect(comoArgentina(siguiente.nuevoPagadoHasta)).toBe("2027-05-20T08:00:00.000");
    expect(siguiente.diasAdelantados).toBe(10);
  });

  it("un cobro automático que llega unas horas antes de pagadoHasta no anota días adelantados: no hay un día entero", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-10T03:00:00.000") }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.diasAdelantados).toBe(0);
  });

  it("un cobro automático que llega después de pagadoHasta pero dentro de la gracia extiende desde pagadoHasta y no anota adelanto", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-12T08:00:00.000") }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.diasAdelantados).toBe(0);
  });

  it("solo el pago automático anota días adelantados: una transferencia hecha con tiempo no", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-01T08:00:00.000"), origen: "transferencia" }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.diasAdelantados).toBe(0);
  });
});

describe("una transferencia cuenta desde informadaEn (D39)", () => {
  it("una transferencia confirmada cuenta desde informadaEn, no desde la confirmación", () => {
    // Informada el 15 de marzo (dentro de la gracia) y confirmada por Axs el 25 de marzo (ya fuera de ella).
    const informadaEn = enArgentina("2027-03-15T11:00:00.000");
    const confirmacion = enArgentina("2027-03-25T16:00:00.000");
    const efectos = aplicar(
      { estado: "pendiente", aprobadoEn: null },
      pago({ fecha: informadaEn, origen: "transferencia" }),
      { medio: "transferencia" },
      confirmacion,
    );
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(comoArgentina(efectos.aprobadoEn)).toBe("2027-03-15T11:00:00.000");
  });

  it("una transferencia informada después de la gracia y confirmada más tarde cuenta desde el día en que se informó", () => {
    const efectos = aplicar(
      null,
      pago({ fecha: enArgentina("2027-03-22T11:00:00.000"), origen: "transferencia" }),
      { medio: "transferencia" },
      enArgentina("2027-03-30T16:00:00.000"),
    );
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-22T11:00:00.000");
  });

  it("una fecha de pago que todavía no llegó no se usa: se toma la hora de ahora", () => {
    const ahora = enArgentina("2027-03-12T10:00:00.000");
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-30T10:00:00.000"), origen: "transferencia" }), { pagadoHasta: null }, ahora);
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-12T10:00:00.000");
    expect(comoArgentina(efectos.aprobadoEn)).toBe("2027-03-12T10:00:00.000");
  });
});

describe("lo que nunca extiende", () => {
  it("un pago aprobado sobre una suscripción terminada no extiende y pide reembolsoPedido", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-12T08:00:00.000") }), { terminada: true });
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.diasAdelantados).toBe(0);
    expect(efectos.revisiones).toEqual(["reembolsoPedido"]);
    expect(efectos.estadoDelCobro).toBe("aprobado");
    expect(efectos.cambio).toBe(true);
  });

  it("un pago aprobado de un débito no vigente no extiende y pide cobroDuplicado", () => {
    const efectos = aplicar(null, pago({ origen: "debitoNoVigente" }));
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.revisiones).toEqual(["cobroDuplicado"]);
    expect(efectos.estadoDelCobro).toBe("aprobado");
  });

  it("un pago de un débito no vigente sobre una suscripción terminada pide solo reembolsoPedido", () => {
    const efectos = aplicar(null, pago({ origen: "debitoNoVigente" }), { terminada: true });
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.revisiones).toEqual(["reembolsoPedido"]);
  });

  it("el dinero que no extiende queda registrado como aprobado: aprobadoEn se escribe igual", () => {
    const efectos = aplicar(null, pago({ origen: "debitoNoVigente", fecha: enArgentina("2027-03-11T08:00:00.000") }));
    expect(comoArgentina(efectos.aprobadoEn)).toBe("2027-03-11T08:00:00.000");
  });

  it("un rechazo no extiende", () => {
    const efectos = aplicar(null, pago({ estado: "rechazado" }));
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.aprobadoEn).toBeNull();
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.estadoDelCobro).toBe("rechazado");
    expect(efectos.cambio).toBe(true);
  });

  it("un pendiente no extiende", () => {
    const efectos = aplicar(null, pago({ estado: "pendiente" }));
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.aprobadoEn).toBeNull();
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.estadoDelCobro).toBe("pendiente");
  });

  it("un anulado no extiende", () => {
    const efectos = aplicar(null, pago({ estado: "anulado" }));
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.estadoDelCobro).toBe("anulado");
  });

  it("un cobro rechazado que más tarde se aprueba extiende, una sola vez", () => {
    const efectos = aplicar({ estado: "rechazado", aprobadoEn: null }, pago({ fecha: enArgentina("2027-03-12T08:00:00.000") }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.cambio).toBe(true);
  });
});

describe("un cobro no extiende dos veces", () => {
  it("un cobro ya aprobado no vuelve a extender", () => {
    const aprobadoEn = enArgentina("2027-03-10T10:00:00.000");
    const efectos = aplicar({ estado: "aprobado", aprobadoEn }, pago());
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.cambio).toBe(false);
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.estadoDelCobro).toBe("aprobado");
    expect(efectos.aprobadoEn).toBe(aprobadoEn);
    expect(efectos.diasAdelantados).toBe(0);
  });

  it("repetir un pago aprobado que abrió una revisión no la abre otra vez", () => {
    const aprobadoEn = enArgentina("2027-03-10T10:00:00.000");
    const efectos = aplicar({ estado: "aprobado", aprobadoEn }, pago({ origen: "debitoNoVigente" }), { terminada: true });
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.cambio).toBe(false);
  });

  it("aprobadoEn queda con el valor que ya tenía, aunque llegue otra fecha", () => {
    const aprobadoEn = enArgentina("2027-03-10T10:00:00.000");
    const efectos = aplicar({ estado: "aprobado", aprobadoEn }, pago({ fecha: enArgentina("2027-03-11T10:00:00.000") }));
    expect(efectos.aprobadoEn).toBe(aprobadoEn);
    expect(efectos.nuevoPagadoHasta).toBeNull();
  });

  it("un pendiente repetido no cambia nada", () => {
    const efectos = aplicar({ estado: "pendiente", aprobadoEn: null }, pago({ estado: "pendiente" }));
    expect(efectos.cambio).toBe(false);
    expect(efectos.nuevoPagadoHasta).toBeNull();
  });
});

describe("después de aprobado: reembolsos y contracargos (D13)", () => {
  const APROBADO: Antes = { estado: "aprobado", aprobadoEn: enArgentina("2027-03-10T10:00:00.000") };

  it("un reembolso o contracargo después de aprobado no recorta el período y pide una revisión", () => {
    const reembolso = aplicar(APROBADO, pago({ estado: "reembolsado" }));
    expect(reembolso.estadoDelCobro).toBe("reembolsado");
    expect(reembolso.nuevoPagadoHasta).toBeNull();
    expect(reembolso.revisiones).toEqual(["reembolsoPedido"]);
    expect(reembolso.aprobadoEn).toBe(APROBADO!.aprobadoEn);
    expect(reembolso.cambio).toBe(true);

    const contracargo = aplicar(APROBADO, pago({ estado: "contracargo" }));
    expect(contracargo.estadoDelCobro).toBe("contracargo");
    expect(contracargo.nuevoPagadoHasta).toBeNull();
    expect(contracargo.revisiones).toEqual(["contracargo"]);
    expect(contracargo.cambio).toBe(true);
  });

  it("un cobro en disputa después de aprobado tampoco recorta el período y pide la revisión de contracargo", () => {
    const efectos = aplicar(APROBADO, pago({ estado: "enDisputa" }));
    expect(efectos.estadoDelCobro).toBe("enDisputa");
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.revisiones).toEqual(["contracargo"]);
  });

  it("el mismo reembolso otra vez no abre otra revisión", () => {
    const efectos = aplicar({ estado: "reembolsado", aprobadoEn: APROBADO!.aprobadoEn }, pago({ estado: "reembolsado" }));
    expect(efectos.revisiones).toEqual([]);
    expect(efectos.cambio).toBe(false);
  });

  it("un reembolso que se procesa antes que su aprobación no extiende el período ni pide revisión: el estado es el del proveedor", () => {
    const efectos = aplicar(null, pago({ estado: "reembolsado" }));
    expect(efectos.estadoDelCobro).toBe("reembolsado");
    expect(efectos.aprobadoEn).toBeNull();
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.revisiones).toEqual([]);
  });

  it("un cobro reembolsado que el proveedor vuelve a dar por aprobado cambia de estado pero no extiende de nuevo", () => {
    const efectos = aplicar({ estado: "reembolsado", aprobadoEn: APROBADO!.aprobadoEn }, pago());
    expect(efectos.estadoDelCobro).toBe("aprobado");
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.cambio).toBe(true);
  });
});

describe("el monto", () => {
  it("un pago con otro monto se aplica y pide montoDistinto", () => {
    const efectos = aplicar(null, pago({ monto: pesos(25000), fecha: enArgentina("2027-03-12T08:00:00.000") }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(efectos.revisiones).toEqual(["montoDistinto"]);
  });

  it("un pago con el monto esperado no pide ninguna revisión", () => {
    expect(aplicar(null, pago()).revisiones).toEqual([]);
  });
});

describe("la fecha inválida", () => {
  it("un pago con una fecha que no es un instante lanza", () => {
    expect(() => aplicar(null, pago({ fecha: new Date(Number.NaN) }))).toThrow(RangeError);
  });

  it("un ahora que no es un instante lanza", () => {
    expect(() => aplicar(null, pago(), {}, new Date(Number.NaN))).toThrow(RangeError);
  });
});

describe("TIPOS_DE_REVISION", () => {
  it("son los diez tipos del diseño", () => {
    expect([...TIPOS_DE_REVISION].sort()).toEqual(
      [
        "avisoQueFalla",
        "cancelacionQueNoEntra",
        "cobroDuplicado",
        "contenidoParaBorrar",
        "contracargo",
        "debitoCanceladoPorMercadoPago",
        "extraPagado",
        "montoDistinto",
        "pagoSinCobro",
        "reembolsoPedido",
      ].sort(),
    );
  });
});

describe("un cobro que se conoció antes de aprobarse", () => {
  it("al aprobarse extiende una vez desde la fecha del pago, con la gracia ya contada", () => {
    const efectos = aplicar({ estado: "pendiente", aprobadoEn: null }, pago({ fecha: enArgentina("2027-03-11T08:00:00.000") }));
    expect(comoArgentina(efectos.nuevoPagadoHasta)).toBe("2027-04-10T15:00:00.000");
    expect(comoArgentina(efectos.aprobadoEn)).toBe("2027-03-11T08:00:00.000");
  });
});

describe("desde dónde corre el período que se extendió", () => {
  it("el período nuevo dice desde dónde corre: el pagadoHasta anterior dentro de la gracia", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-03-12T08:00:00.000") }));
    expect(comoArgentina(efectos.periodoDesde)).toBe("2027-03-10T15:00:00.000");
  });

  it("el primer pago corre desde su fecha", () => {
    const efectos = aplicar(null, pago({ fecha: enArgentina("2027-02-10T15:00:00.000") }), { pagadoHasta: null });
    expect(comoArgentina(efectos.periodoDesde)).toBe("2027-02-10T15:00:00.000");
  });

  it("un pago que no extiende no tiene período", () => {
    expect(aplicar(null, pago({ estado: "rechazado" })).periodoDesde).toBeNull();
    expect(aplicar(null, pago({ origen: "debitoNoVigente" })).periodoDesde).toBeNull();
  });
});

describe("una lectura vieja del proveedor no pisa lo que ya se aplicó (consulta fuera del candado, D49)", () => {
  const conocido = (estado: EstadoDeCobro, aprobadoEn: Date | null = null) => ({
    estado,
    idDelPago: "1000001",
    aprobadoEn,
  });
  const APROBADO_EN = enArgentina("2027-03-10T10:00:00.000");

  it("un aprobado del mismo pago sobre un cobro reembolsado es viejo", () => {
    expect(esUnaLecturaVieja(conocido("reembolsado"), { id: "1000001", estado: "aprobado" })).toBe(true);
    expect(esUnaLecturaVieja(conocido("reembolsado", APROBADO_EN), { id: "1000001", estado: "aprobado" })).toBe(true);
  });

  it("un aprobado del mismo pago sobre un contracargo es viejo", () => {
    expect(esUnaLecturaVieja(conocido("contracargo", APROBADO_EN), { id: "1000001", estado: "aprobado" })).toBe(true);
  });

  it("un pendiente o un rechazo del mismo pago sobre un aprobado es viejo", () => {
    expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000001", estado: "pendiente" })).toBe(true);
    expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000001", estado: "rechazado" })).toBe(true);
  });

  it("lo que sigue de verdad a un aprobado no es viejo: el reembolso, el contracargo y la disputa", () => {
    for (const estado of ["reembolsado", "contracargo", "enDisputa"] as const) {
      expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000001", estado })).toBe(false);
    }
  });

  it("una disputa que se resuelve vuelve a aprobado y no es viejo", () => {
    expect(esUnaLecturaVieja(conocido("enDisputa", APROBADO_EN), { id: "1000001", estado: "aprobado" })).toBe(false);
  });

  it("desde un pendiente todo puede seguir, y el mismo estado no es viejo", () => {
    for (const estado of ["aprobado", "rechazado", "reembolsado"] as const) {
      expect(esUnaLecturaVieja(conocido("pendiente"), { id: "1000001", estado })).toBe(false);
    }
    expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000001", estado: "aprobado" })).toBe(false);
  });

  it("otro intento rechazado o pendiente sobre un cobro ya aprobado es un intento viejo", () => {
    expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000002", estado: "rechazado" })).toBe(true);
    expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000002", estado: "pendiente" })).toBe(true);
  });

  it("ningún otro intento reemplaza al pago aprobado de un cobro: el id del pago aprobado queda (nota a D48)", () => {
    for (const estado of ["aprobado", "reembolsado", "contracargo", "enDisputa"] as const) {
      expect(esUnaLecturaVieja(conocido("aprobado", APROBADO_EN), { id: "1000002", estado })).toBe(true);
      expect(esUnaLecturaVieja(conocido("reembolsado", APROBADO_EN), { id: "1000002", estado })).toBe(true);
    }
  });

  it("otro intento sobre un cobro rechazado es el reintento del proveedor y no es viejo (D48)", () => {
    expect(esUnaLecturaVieja(conocido("rechazado"), { id: "1000002", estado: "aprobado" })).toBe(false);
  });

  it("un cobro sin ningún pago conocido no tiene lecturas viejas", () => {
    expect(esUnaLecturaVieja({ estado: "pendiente", idDelPago: null, aprobadoEn: null }, { id: "1000001", estado: "rechazado" })).toBe(false);
    expect(esUnaLecturaVieja(null, { id: "1000001", estado: "aprobado" })).toBe(false);
  });
});

describe("un contracargo que se ve antes que su aprobación", () => {
  it.each(["contracargo", "enDisputa"] as const)("un %s abre su revisión aunque el cobro nunca se haya visto aprobado, y no extiende", (estado) => {
    const efectos = aplicar(null, pago({ estado }));
    expect(efectos.revisiones).toEqual(["contracargo"]);
    expect(efectos.nuevoPagadoHasta).toBeNull();
    expect(efectos.aprobadoEn).toBeNull();
  });

  it("un reembolso que se ve antes que su aprobación no abre nada: el dinero ya volvió", () => {
    expect(aplicar(null, pago({ estado: "reembolsado" })).revisiones).toEqual([]);
  });
});
