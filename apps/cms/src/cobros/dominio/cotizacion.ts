import type { ClaveDePlan, Periodicidad } from "@axs/cms-client/claves";
import { finDelDia } from "@/secciones/contrato/promocion";
import { porcentajeHaciaAbajo, pesos, type Pesos } from "./dinero";

/**
 * La cotización de una suscripción (diseño, sección 5): funciones puras sobre una lista de precios y un cupón ya leídos. No
 * importan Payload ni leen el reloj: lo que necesitan llega por parámetro (`ahora`).
 */

/** Lo que la cotización necesita de una lista de precios (la lista de la base se convierte con `aListaParaCotizar`, tarea 4). */
export interface ListaParaCotizar {
  generico: { mensual: Pesos };
  aMedida: { mensual: Pesos; diseno: Pesos; cuotasDelDiseno: number };
  /** Por ciento (20 es el veinte por ciento) que el anual descuenta de doce meses de lista. */
  descuentoAnual: number;
}

export interface CuponParaCotizar {
  codigo: string;
  tipo: "porcentaje" | "monto";
  /** El porcentaje (de 1 a 90) o el monto en pesos que descuenta. */
  valor: number;
  planes: readonly ClaveDePlan[];
  periodicidades: readonly Periodicidad[];
  duracion: "unPeriodo" | "periodos" | "siempre";
  /** Solo con `duracion: "periodos"`. */
  cantidadDePeriodos: number | null;
  /**
   * El día de Argentina en que vence, tal como se guarda (un campo de solo fecha: `2027-03-10` o la fecha completa que escribe
   * Payload). Vale hasta que termina ese día en Argentina (`finDelDia`, no `finDelDiaArgentino`: no es un instante).
   */
  venceEl: string | null;
  usosMaximos: number | null;
  usos: number;
  activo: boolean;
}

/** La forma de `CotizacionSchema` (diseño, sección 19), que el contrato de `cms-client` valida con Zod en la tarea 13. */
export interface Cotizacion {
  plan: ClaveDePlan;
  periodicidad: Periodicidad;
  moneda: "ARS";
  /** El precio de la lista para esa periodicidad, ya con el descuento anual si es anual y sin el cupón. */
  precioDeLista: number;
  /** El descuento anual de la lista, por ciento. Se informa también en una cotización mensual (es el de la lista). */
  descuentoAnual: number;
  /** `descuento` es lo que el cupón descuenta en el primer período, en pesos; `periodos` cuántos períodos dura (`null`: siempre). */
  cupon: { codigo: string; descuento: number; periodos: number | null } | null;
  /** Lo que se cobra el primer período. */
  total: number;
  /** Lo que se cobra el período siguiente al primero. */
  totalSiguiente: number;
}

export const MENSAJE_DE_CUPON_QUE_NO_VALE = "Ese cupón no existe o ya no vale.";
const MENSAJE_DE_DESCUENTO_QUE_DEJA_EN_CERO = "El descuento tiene que ser menor que el precio al que se aplica.";

/**
 * Lo que `cotizar` lanza cuando el pedido no se puede cotizar por culpa del cupón: no vale (`cuponQueNoVale`) o dejaría el período en
 * cero (`totalEnCero`, un cupón que pasó `cuponVale` y que una lista más barata deja sin precio). Es la única que lanza a propósito:
 * quien responde al público la atrapa por tipo y contesta con el mensaje único, sin confundirla con un defecto (que sigue siendo un
 * `Error` común y un 500).
 */
export class ErrorDeCotizacion extends Error {
  constructor(
    public readonly motivo: "cuponQueNoVale" | "totalEnCero",
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorDeCotizacion";
  }
}

/** El precio de la lista: el mensual, o el anual, que es doce meses con el descuento anual, redondeado hacia abajo. */
export function precioDeLista(lista: ListaParaCotizar, plan: ClaveDePlan, periodicidad: Periodicidad): Pesos {
  const mensual = lista[plan].mensual;
  if (periodicidad === "mensual") return mensual;
  return porcentajeHaciaAbajo(pesos(mensual * 12), 100 - lista.descuentoAnual);
}

/**
 * ¿El cupón se puede usar ahora para ese plan y esa periodicidad? Falla cerrado: un vencimiento que no se lee, o un cupón por
 * varios períodos sin su cantidad, no vale.
 */
export function cuponVale(
  cupon: CuponParaCotizar,
  pedido: { plan: ClaveDePlan; periodicidad: Periodicidad; ahora: Date },
): boolean {
  if (!cupon.activo) return false;
  if (!cupon.planes.includes(pedido.plan) || !cupon.periodicidades.includes(pedido.periodicidad)) return false;
  if (cupon.usosMaximos !== null && cupon.usos >= cupon.usosMaximos) return false;
  if (cupon.duracion === "periodos" && cupon.cantidadDePeriodos === null) return false;
  if (cupon.venceEl !== null) {
    const fin = finDelDia(cupon.venceEl);
    if (fin === null || pedido.ahora.getTime() >= fin) return false;
  }
  return true;
}

/** Cuántos períodos dura el descuento: uno, los que diga el cupón o `null` (siempre). */
function periodosDelDescuento(cupon: CuponParaCotizar): number | null {
  if (cupon.duracion === "siempre") return null;
  if (cupon.duracion === "unPeriodo") return 1;
  return cupon.cantidadDePeriodos;
}

function aplicarCupon(precio: Pesos, cupon: CuponParaCotizar): Pesos {
  if (cupon.tipo === "porcentaje") return porcentajeHaciaAbajo(precio, 100 - cupon.valor);
  if (cupon.valor >= precio) throw new ErrorDeCotizacion("totalEnCero", MENSAJE_DE_DESCUENTO_QUE_DEJA_EN_CERO);
  return pesos(precio - cupon.valor);
}

/**
 * La cotización: el precio de la lista y, con un cupón, el total del primer período y el de los siguientes. El cupón se aplica
 * después del descuento anual (D8) y nunca deja el período en cero (D9). El diseño del plan a medida no entra: no lleva cupón
 * y se cobra aparte, con el precio de `lista.aMedida.diseno`.
 *
 * Un cupón que no vale (`cuponVale`) o que dejaría el precio en cero lanza: quien cotiza lo comprueba antes para dar su mensaje
 * (`MENSAJE_DE_CUPON_QUE_NO_VALE`), y cotizar sin cupón a quien pidió uno sería cobrarle de más sin avisarle.
 */
export function cotizar(
  lista: ListaParaCotizar,
  pedido: { plan: ClaveDePlan; periodicidad: Periodicidad; cupon: CuponParaCotizar | null; ahora: Date },
): Cotizacion {
  const { plan, periodicidad, cupon, ahora } = pedido;
  const precio = precioDeLista(lista, plan, periodicidad);
  const base = { plan, periodicidad, moneda: "ARS" as const, precioDeLista: precio, descuentoAnual: lista.descuentoAnual };
  if (cupon === null) return { ...base, cupon: null, total: precio, totalSiguiente: precio };

  if (!cuponVale(cupon, { plan, periodicidad, ahora })) throw new ErrorDeCotizacion("cuponQueNoVale", MENSAJE_DE_CUPON_QUE_NO_VALE);
  const total = aplicarCupon(precio, cupon);
  if (total < 1) throw new ErrorDeCotizacion("totalEnCero", MENSAJE_DE_DESCUENTO_QUE_DEJA_EN_CERO);
  const periodos = periodosDelDescuento(cupon);
  return {
    ...base,
    cupon: { codigo: cupon.codigo, descuento: precio - total, periodos },
    total,
    totalSiguiente: periodos === null || periodos > 1 ? total : precio,
  };
}
