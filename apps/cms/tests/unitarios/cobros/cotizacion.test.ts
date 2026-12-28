import { describe, expect, it } from "vitest";
import { pesos } from "@/cobros/dominio/dinero";
import {
  ErrorDeCotizacion,
  cotizar,
  cuponVale,
  precioDeLista,
  type CuponParaCotizar,
  type ListaParaCotizar,
} from "@/cobros/dominio/cotizacion";

/** La lista inicial de diciembre de 2026 (diseño, sección 5), congelada para que ningún test la pueda cambiar. */
const LISTA: ListaParaCotizar = Object.freeze({
  generico: Object.freeze({ mensual: pesos(29900) }),
  aMedida: Object.freeze({ mensual: pesos(49900), diseno: pesos(300000), cuotasDelDiseno: 3 }),
  descuentoAnual: 20,
});

const AHORA = new Date("2027-03-01T15:00:00-03:00");

function cupon(cambios: Partial<CuponParaCotizar> = {}): CuponParaCotizar {
  return {
    codigo: "PRIMAVERA",
    tipo: "porcentaje",
    valor: 15,
    planes: ["generico", "aMedida"],
    periodicidades: ["mensual", "anual"],
    duracion: "unPeriodo",
    cantidadDePeriodos: null,
    venceEl: null,
    usosMaximos: null,
    usos: 0,
    activo: true,
    ...cambios,
  };
}

describe("precioDeLista", () => {
  it("el anual de la lista inicial es 287040 en el genérico y 479040 en el a medida", () => {
    expect(precioDeLista(LISTA, "generico", "anual")).toBe(287040);
    expect(precioDeLista(LISTA, "aMedida", "anual")).toBe(479040);
  });

  it("el mensual es el de la lista", () => {
    expect(precioDeLista(LISTA, "generico", "mensual")).toBe(29900);
    expect(precioDeLista(LISTA, "aMedida", "mensual")).toBe(49900);
  });

  it("el anual sigue el descuento de la lista, redondeado hacia abajo", () => {
    const otra: ListaParaCotizar = { ...LISTA, generico: { mensual: pesos(33333) }, descuentoAnual: 15 };
    // 33333 × 12 × 85 / 100 = 339996,6
    expect(precioDeLista(otra, "generico", "anual")).toBe(339996);
  });
});

describe("cotizar sin cupón", () => {
  it("da el precio de lista como total y como total siguiente", () => {
    expect(cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: null, ahora: AHORA })).toEqual({
      plan: "generico",
      periodicidad: "mensual",
      moneda: "ARS",
      precioDeLista: 29900,
      descuentoAnual: 20,
      cupon: null,
      total: 29900,
      totalSiguiente: 29900,
    });
  });

  it("el anual da el precio con el descuento anual", () => {
    const cotizacion = cotizar(LISTA, { plan: "aMedida", periodicidad: "anual", cupon: null, ahora: AHORA });
    expect(cotizacion).toMatchObject({ precioDeLista: 479040, total: 479040, totalSiguiente: 479040, cupon: null });
  });
});

describe("cotizar con cupón", () => {
  it("un cupón del 15 % sobre 29900 da 25415 y sobre 287040 da 243984", () => {
    expect(cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: cupon(), ahora: AHORA }).total).toBe(25415);
    expect(cotizar(LISTA, { plan: "generico", periodicidad: "anual", cupon: cupon(), ahora: AHORA }).total).toBe(243984);
  });

  it("un cupón de monto 5000 sobre 29900 da 24900", () => {
    const cotizacion = cotizar(LISTA, {
      plan: "generico",
      periodicidad: "mensual",
      cupon: cupon({ tipo: "monto", valor: 5000 }),
      ahora: AHORA,
    });
    expect(cotizacion.total).toBe(24900);
    expect(cotizacion.cupon).toEqual({ codigo: "PRIMAVERA", descuento: 5000, periodos: 1 });
  });

  it("el cupón se aplica después del descuento anual", () => {
    const cotizacion = cotizar(LISTA, {
      plan: "generico",
      periodicidad: "anual",
      cupon: cupon({ valor: 10 }),
      ahora: AHORA,
    });
    // piso(287040 × 0,9): sobre el precio con el 20 % anual ya aplicado, no sobre 12 meses de lista.
    expect(cotizacion.precioDeLista).toBe(287040);
    expect(cotizacion.total).toBe(258336);
    expect(cotizacion.cupon).toEqual({ codigo: "PRIMAVERA", descuento: 28704, periodos: 1 });
  });

  it("un cupón de monto sobre el anual resta del precio que ya tiene el descuento anual", () => {
    const cotizacion = cotizar(LISTA, {
      plan: "generico",
      periodicidad: "anual",
      cupon: cupon({ tipo: "monto", valor: 5000 }),
      ahora: AHORA,
    });
    // 287040 − 5000. Restarlo antes del descuento anual daría (358800 − 5000) × 0,8 = 283040.
    expect(cotizacion.total).toBe(282040);
  });

  it("un porcentaje que da decimales se redondea hacia abajo, a favor de la clienta", () => {
    const lista: ListaParaCotizar = { ...LISTA, generico: { mensual: pesos(30001) } };
    // 30001 × 0,85 = 25500,85: se cobra 25500, no 25501.
    const cotizacion = cotizar(lista, { plan: "generico", periodicidad: "mensual", cupon: cupon(), ahora: AHORA });
    expect(cotizacion.total).toBe(25500);
    expect(cotizacion.cupon?.descuento).toBe(4501);
  });

  it("totalSiguiente es el precio de lista con un cupón de un período y el total con uno para siempre", () => {
    const deUnPeriodo = cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: cupon(), ahora: AHORA });
    expect(deUnPeriodo).toMatchObject({ total: 25415, totalSiguiente: 29900 });
    expect(deUnPeriodo.cupon?.periodos).toBe(1);

    const paraSiempre = cotizar(LISTA, {
      plan: "generico",
      periodicidad: "mensual",
      cupon: cupon({ duracion: "siempre" }),
      ahora: AHORA,
    });
    expect(paraSiempre).toMatchObject({ total: 25415, totalSiguiente: 25415 });
    expect(paraSiempre.cupon?.periodos).toBeNull();
  });

  it("con un cupón de varios períodos, el siguiente sigue con descuento", () => {
    const cotizacion = cotizar(LISTA, {
      plan: "generico",
      periodicidad: "mensual",
      cupon: cupon({ duracion: "periodos", cantidadDePeriodos: 3 }),
      ahora: AHORA,
    });
    expect(cotizacion).toMatchObject({ total: 25415, totalSiguiente: 25415 });
    expect(cotizacion.cupon?.periodos).toBe(3);
  });

  it("cotizar del a medida no toca el diseño: el total es el mensual con cupón y el diseño de la lista no cambia", () => {
    const cotizacion = cotizar(LISTA, { plan: "aMedida", periodicidad: "mensual", cupon: cupon(), ahora: AHORA });
    // piso(49900 × 0,85) = 42415: nada del diseño (300000) entra en el total ni se descuenta.
    expect(cotizacion.total).toBe(42415);
    expect(cotizacion.totalSiguiente).toBe(49900);
    expect(LISTA.aMedida.diseno).toBe(300000);
    expect(JSON.stringify(cotizacion)).not.toContain("300000");
  });

  it("un cupón que no vale no se cotiza: lanza el mensaje de siempre", () => {
    expect(() =>
      cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: cupon({ activo: false }), ahora: AHORA }),
    ).toThrow("Ese cupón no existe o ya no vale.");
  });

  it("un cupón que dejaría el precio en cero no se cotiza", () => {
    for (const grande of [cupon({ tipo: "monto", valor: 29900 }), cupon({ valor: 100 })]) {
      expect(() => cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: grande, ahora: AHORA })).toThrow(
        "El descuento tiene que ser menor que el precio al que se aplica.",
      );
    }
  });
});

describe("el error de cotizar", () => {
  it("un cupón que no vale y uno que deja el precio en cero lanzan ErrorDeCotizacion, cada uno con su motivo", () => {
    const sinValer = () => cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: cupon({ activo: false }), ahora: AHORA });
    const enCero = () => cotizar(LISTA, { plan: "generico", periodicidad: "mensual", cupon: cupon({ tipo: "monto", valor: 29900 }), ahora: AHORA });
    expect(sinValer).toThrow(expect.objectContaining({ name: "ErrorDeCotizacion", motivo: "cuponQueNoVale" }));
    expect(enCero).toThrow(expect.objectContaining({ name: "ErrorDeCotizacion", motivo: "totalEnCero" }));
    expect(sinValer).toThrow(ErrorDeCotizacion);
  });

  it("un defecto (un monto que no es entero) sigue siendo un Error común, no un ErrorDeCotizacion", () => {
    const rota = { ...LISTA, generico: { mensual: 1.5 as never } };
    try {
      cotizar(rota, { plan: "generico", periodicidad: "anual", cupon: null, ahora: AHORA });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(ErrorDeCotizacion);
    }
  });
});

describe("cuponVale", () => {
  const pedido = { plan: "generico", periodicidad: "mensual", ahora: AHORA } as const;

  it("un cupón en regla vale", () => {
    expect(cuponVale(cupon(), pedido)).toBe(true);
  });

  it("un cupón vencido, apagado, agotado o de otro plan no vale", () => {
    expect(cuponVale(cupon({ venceEl: "2027-02-28" }), pedido)).toBe(false);
    expect(cuponVale(cupon({ activo: false }), pedido)).toBe(false);
    expect(cuponVale(cupon({ usosMaximos: 5, usos: 5 }), pedido)).toBe(false);
    expect(cuponVale(cupon({ planes: ["aMedida"] }), pedido)).toBe(false);
  });

  it("un cupón de otra periodicidad no vale", () => {
    expect(cuponVale(cupon({ periodicidades: ["anual"] }), pedido)).toBe(false);
  });

  it("con usos por debajo del máximo vale", () => {
    expect(cuponVale(cupon({ usosMaximos: 5, usos: 4 }), pedido)).toBe(true);
  });

  it("un cupón vence al final del día de Argentina", () => {
    const cuponDelDiez = cupon({ venceEl: "2027-03-10" });
    // Con el reloj en UTC: el 10 a las 23:59 de Argentina ya es el 11 a las 02:59 UTC.
    expect(cuponVale(cuponDelDiez, { ...pedido, ahora: new Date("2027-03-10T23:59:00-03:00") })).toBe(true);
    expect(cuponVale(cuponDelDiez, { ...pedido, ahora: new Date("2027-03-11T00:00:00-03:00") })).toBe(false);
    expect(cuponVale(cuponDelDiez, { ...pedido, ahora: new Date("2027-03-11T02:59:59Z") })).toBe(true);
    expect(cuponVale(cuponDelDiez, { ...pedido, ahora: new Date("2027-03-11T03:00:00Z") })).toBe(false);
  });

  it("el día guardado como Payload lo guarda (a las 12:00 UTC) vence igual", () => {
    expect(cuponVale(cupon({ venceEl: "2027-03-10T12:00:00.000Z" }), { ...pedido, ahora: new Date("2027-03-10T23:59:00-03:00") })).toBe(true);
    expect(cuponVale(cupon({ venceEl: "2027-03-10T12:00:00.000Z" }), { ...pedido, ahora: new Date("2027-03-11T00:00:00-03:00") })).toBe(false);
  });

  it("un día que no se puede leer no vale (falla cerrado)", () => {
    expect(cuponVale(cupon({ venceEl: "no es un día" }), pedido)).toBe(false);
  });

  it("un cupón por varios períodos sin su cantidad no vale", () => {
    expect(cuponVale(cupon({ duracion: "periodos", cantidadDePeriodos: null }), pedido)).toBe(false);
    expect(cuponVale(cupon({ duracion: "periodos", cantidadDePeriodos: 6 }), pedido)).toBe(true);
  });
});
