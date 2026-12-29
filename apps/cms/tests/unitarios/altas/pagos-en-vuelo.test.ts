import { afterEach, describe, expect, it } from "vitest";
import { MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO, MS_DE_UN_PAGO_EN_VUELO, huellaDelPedidoDePago, reservarElPago, soltarElPago } from "@/altas/servicios/pagosEnVuelo";
import type { ReservaDeUnPago } from "@/altas/servicios/pagosEnVuelo";

const AHORA = new Date("2027-03-10T15:00:00.000Z");
const MENSUAL = huellaDelPedidoDePago({ medio: "automatico", periodicidad: "mensual" });
const ANUAL = huellaDelPedidoDePago({ medio: "automatico", periodicidad: "anual" });

const tomadas: ReservaDeUnPago[] = [];

function tomar(altaId: number, huella: string, ahora: Date = AHORA): ReservaDeUnPago {
  const resultado = reservarElPago(altaId, huella, ahora);
  if (resultado.estado !== "tomada") throw new Error(`Se esperaba tomarla: ${resultado.estado}`);
  tomadas.push(resultado.reserva);
  return resultado.reserva;
}

afterEach(() => {
  while (tomadas.length > 0) soltarElPago(tomadas.pop()!);
});

describe("la huella de un pedido de pago", () => {
  it("es igual para el mismo medio, período y cupón, sin mirar mayúsculas ni espacios del código", () => {
    const con = (codigoDeCupon?: string) => huellaDelPedidoDePago({ medio: "transferencia", periodicidad: "anual", ...(codigoDeCupon === undefined ? {} : { codigoDeCupon }) });
    expect(con(" bienvenida15 ")).toBe(con("BIENVENIDA15"));
    expect(con("")).toBe(con());
    expect(con("OTRO")).not.toBe(con("BIENVENIDA15"));
    expect(ANUAL).not.toBe(MENSUAL);
    expect(huellaDelPedidoDePago({ medio: "transferencia", periodicidad: "mensual" })).not.toBe(MENSUAL);
  });
});

describe("un solo inicio de pago en vuelo por alta", () => {
  it("el primero la toma; uno igual es el mismo y uno distinto es otro", () => {
    tomar(1, MENSUAL);

    expect(reservarElPago(1, MENSUAL, AHORA)).toEqual({ estado: "identica" });
    expect(reservarElPago(1, ANUAL, AHORA)).toEqual({ estado: "otra" });
  });

  it("cada alta tiene la suya", () => {
    tomar(1, MENSUAL);

    tomar(2, ANUAL);
    tomar(3, ANUAL);
  });

  it("soltarla deja tomar otra forma; solo la suelta quien la tomó", () => {
    const reserva = tomar(1, MENSUAL);
    const ajena: ReservaDeUnPago = { altaId: 1, token: Symbol("ajena") };

    soltarElPago(ajena);
    expect(reservarElPago(1, ANUAL, AHORA)).toEqual({ estado: "otra" });
    soltarElPago(reserva);
    soltarElPago(reserva);
    tomar(1, ANUAL);
  });

  it("vence sola pasado su tiempo: un pedido que quedó colgado no traba el alta para siempre", () => {
    tomar(1, MENSUAL);

    expect(reservarElPago(1, ANUAL, new Date(AHORA.getTime() + MS_DE_UN_PAGO_EN_VUELO - 1))).toEqual({ estado: "otra" });
    const despues = reservarElPago(1, ANUAL, new Date(AHORA.getTime() + MS_DE_UN_PAGO_EN_VUELO));
    expect(despues.estado).toBe("tomada");
    if (despues.estado === "tomada") tomadas.push(despues.reserva);
  });

  it("está acotada: con el máximo de altas en vuelo, una alta nueva espera (otra) y una que ya está sigue igual", () => {
    for (let id = 1; id <= MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO; id++) tomar(id, MENSUAL);

    expect(reservarElPago(MAXIMO_DE_ALTAS_CON_UN_PAGO_EN_VUELO + 1, MENSUAL, AHORA)).toEqual({ estado: "otra" });
    expect(reservarElPago(1, MENSUAL, AHORA)).toEqual({ estado: "identica" });
  });
});
