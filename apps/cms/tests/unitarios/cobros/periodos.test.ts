import { diaDeHoyEnArgentina } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { diaArgentino, finDelDiaArgentino, sumarDias, sumarPeriodo } from "@/cobros/dominio/periodos";

/**
 * Los instantes se escriben con su hora de Argentina (UTC-3 todo el año) y se leen de vuelta con la misma hora, así
 * ningún test depende de la zona del servidor: el cálculo del código tiene que dar lo mismo con el reloj en UTC.
 */
function enArgentina(texto: string): Date {
  return new Date(`${texto}-03:00`);
}

function comoArgentina(instante: Date): string {
  return new Date(instante.getTime() - 3 * 3_600_000).toISOString().replace("Z", "");
}

describe("sumarPeriodo", () => {
  it("31 de enero más un mes es 28 de febrero; en 2028, 29", () => {
    expect(comoArgentina(sumarPeriodo(enArgentina("2027-01-31T12:00:00.000"), "mensual"))).toBe("2027-02-28T12:00:00.000");
    expect(comoArgentina(sumarPeriodo(enArgentina("2028-01-31T12:00:00.000"), "mensual"))).toBe("2028-02-29T12:00:00.000");
  });

  it("31 de marzo más un mes es 30 de abril", () => {
    expect(comoArgentina(sumarPeriodo(enArgentina("2027-03-31T12:00:00.000"), "mensual"))).toBe("2027-04-30T12:00:00.000");
  });

  it("29 de febrero de 2028 más doce meses es 28 de febrero de 2029", () => {
    expect(comoArgentina(sumarPeriodo(enArgentina("2028-02-29T12:00:00.000"), "anual"))).toBe("2029-02-28T12:00:00.000");
  });

  it("pasa de diciembre a enero del año siguiente", () => {
    expect(comoArgentina(sumarPeriodo(enArgentina("2027-12-15T12:00:00.000"), "mensual"))).toBe("2028-01-15T12:00:00.000");
  });

  it("conserva la hora de Argentina, con los milisegundos", () => {
    expect(comoArgentina(sumarPeriodo(enArgentina("2027-05-10T21:30:15.250"), "mensual"))).toBe("2027-06-10T21:30:15.250");
  });

  it("el 30 de abril a las 22:00 de Argentina más un mes es el 30 de mayo a las 22:00 de Argentina", () => {
    const desde = enArgentina("2027-04-30T22:00:00.000");
    // En UTC es del 1 de mayo a la 01:00: sumar el mes en UTC daría el 31 de mayo a las 22:00 de Argentina.
    expect(desde.toISOString()).toBe("2027-05-01T01:00:00.000Z");
    const hasta = sumarPeriodo(desde, "mensual");
    expect(hasta.toISOString()).toBe("2027-05-31T01:00:00.000Z");
    expect(comoArgentina(hasta)).toBe("2027-05-30T22:00:00.000");
  });

  it("rechaza un instante que no es una fecha", () => {
    expect(() => sumarPeriodo(new Date("no es una fecha"), "mensual")).toThrow(RangeError);
  });
});

describe("sumarDias", () => {
  it("suma días enteros de 24 horas y conserva la hora de Argentina", () => {
    expect(comoArgentina(sumarDias(enArgentina("2027-02-25T21:30:00.000"), 7))).toBe("2027-03-04T21:30:00.000");
  });

  it("acepta cero y rechaza un número de días que no es entero", () => {
    const desde = enArgentina("2027-02-25T21:30:00.000");
    expect(sumarDias(desde, 0).getTime()).toBe(desde.getTime());
    expect(() => sumarDias(desde, 1.5)).toThrow(RangeError);
    expect(() => sumarDias(new Date("no es una fecha"), 1)).toThrow(RangeError);
  });
});

describe("finDelDiaArgentino", () => {
  it("el 10 a las 21:30 de Argentina es el 10 a las 23:59:59,999 de Argentina", () => {
    const fin = finDelDiaArgentino(enArgentina("2027-03-10T21:30:00.000"));
    // 21:30 de Argentina es el 11 a las 00:30 UTC: tomar el día UTC daría el 11.
    expect(comoArgentina(fin)).toBe("2027-03-10T23:59:59.999");
    expect(fin.toISOString()).toBe("2027-03-11T02:59:59.999Z");
  });

  it("el primer y el último instante del día de Argentina dan el mismo fin", () => {
    const fin = "2027-03-10T23:59:59.999";
    expect(comoArgentina(finDelDiaArgentino(enArgentina("2027-03-10T00:00:00.000")))).toBe(fin);
    expect(comoArgentina(finDelDiaArgentino(enArgentina("2027-03-10T23:59:59.999")))).toBe(fin);
    expect(comoArgentina(finDelDiaArgentino(enArgentina("2027-03-11T00:00:00.000")))).toBe("2027-03-11T23:59:59.999");
  });

  it("rechaza un instante que no es una fecha", () => {
    expect(() => finDelDiaArgentino(new Date("no es una fecha"))).toThrow(RangeError);
  });
});

describe("diaArgentino", () => {
  it("es el mismo cálculo que el de los sitios, no una copia", () => {
    expect(diaArgentino).toBe(diaDeHoyEnArgentina);
  });

  it("es el día de Argentina del instante, no el de UTC", () => {
    expect(diaArgentino(enArgentina("2027-03-10T21:30:00.000"))).toBe("2027-03-10");
    expect(diaArgentino(enArgentina("2027-03-11T00:00:00.000"))).toBe("2027-03-11");
  });
});

describe("la zona de la suite (ola final, M4)", () => {
  it("los tests corren en UTC y no en la hora de la máquina: los días de Argentina se prueban con los bordes del día en otra zona", () => {
    expect(process.env["TZ"]).toBe("UTC");
    expect(new Date("2027-03-10T12:00:00-03:00").getTimezoneOffset()).toBe(0);
    // A las 22:00 de Argentina ya es el día siguiente en el servidor, y el día de cobros sigue siendo el de Argentina.
    const noche = new Date("2027-03-10T22:00:00-03:00");
    expect(noche.getDate()).toBe(11);
    expect(diaArgentino(noche)).toBe("2027-03-10");
  });
});
