import type { PayloadRequest } from "payload";
import {
  CLAVES_DE_EXTRA,
  CLAVES_DE_PLAN,
  type PedidoDeCotizacion,
  type PreciosPublicos,
  type RespuestaDeCotizacion,
} from "@axs/cms-client";
import { diasDeCobros } from "@/globals/Parametros";
import { diaDeCalendario } from "@/secciones/contrato/promocion";
import { ErrorDeCotizacion, MENSAJE_DE_CUPON_QUE_NO_VALE, cotizar, precioDeLista } from "../dominio/cotizacion";
import { aListaParaCotizar, buscarCupon, listaVigente, proximaLista } from "./listaVigente";

/**
 * Lo que el público lee de los cobros (diseño de suscripciones y cobros, sección 19): los precios del sitio de Axs y la cotización de
 * la pantalla de pago. Todo monto sale de la lista de precios vigente y de los cupones, leídos como sistema con la petición de quien
 * llama: ningún monto entra por el pedido (D1), y de la lista solo sale lo que el esquema nombra, campo por campo.
 */

/** Un día `AAAA-MM-DD` de una lista guardada. Lanza si el valor no se lee: una lista dañada no se publica a medias. */
function diaDeLaLista(valor: string): string {
  const dia = diaDeCalendario(valor);
  if (dia === null) throw new Error("La fecha de una lista de precios no se puede leer.");
  return dia;
}

/**
 * Los precios de la lista vigente en `ahora` y la fecha de la próxima, en la forma de `PreciosPublicosSchema`, con el plazo de
 * arrepentimiento de los parámetros de cobros (lo dice la página del botón de arrepentimiento, D111 del sitio de Axs).
 */
export async function preciosPublicos(req: PayloadRequest, ahora: Date): Promise<PreciosPublicos> {
  const lista = await listaVigente(req, ahora);
  // Solo una lista ya avisada: una sin avisar todavía se puede editar o borrar, y el público no se entera antes que las clientas.
  const siguiente = await proximaLista(req, ahora, { soloAvisada: true });
  const { diasDeArrepentimiento } = await diasDeCobros(req);
  const paraCotizar = aListaParaCotizar(lista);
  return {
    moneda: "ARS",
    vigenteDesde: diaDeLaLista(lista.vigenteDesde),
    proximaLista: siguiente === null ? null : { vigenteDesde: diaDeLaLista(siguiente.vigenteDesde) },
    descuentoAnual: lista.descuentoAnual,
    diasDeArrepentimiento,
    planes: CLAVES_DE_PLAN.map((clave) => ({
      clave,
      nombre: lista[clave].nombre,
      descripcion: lista[clave].descripcion,
      // El genérico no tiene pago inicial: un solo pago de cero. El diseño del a medida se cobra aparte y nunca lleva cupón.
      pagoInicial: clave === "aMedida" ? paraCotizar.aMedida.diseno : 0,
      cuotasDelPagoInicial: clave === "aMedida" ? paraCotizar.aMedida.cuotasDelDiseno : 1,
      mensual: precioDeLista(paraCotizar, clave, "mensual"),
      anual: precioDeLista(paraCotizar, clave, "anual"),
    })),
    extras: CLAVES_DE_EXTRA.map((clave) => ({
      clave,
      nombre: lista.extras[clave].nombre,
      descripcion: lista.extras[clave].descripcion,
      monto: lista.extras[clave].monto,
      desde: lista.extras[clave].desde ?? false,
    })),
  };
}

/**
 * La cotización de un pedido del público. Un cupón que no existe, que no vale para ese plan y esa periodicidad, o que la lista vigente
 * deja sin precio (`ErrorDeCotizacion`), da el mismo `{ ok: false, mensaje }` sin decir cuál: quien prueba códigos no distingue un
 * caso de otro. Cualquier otro error es un defecto y sube. Un código vacío es no pedir cupón.
 */
export async function cotizarParaElPublico(req: PayloadRequest, pedido: PedidoDeCotizacion, ahora: Date): Promise<RespuestaDeCotizacion> {
  const lista = aListaParaCotizar(await listaVigente(req, ahora));
  const codigo = pedido.codigoDeCupon?.trim() ?? "";
  const cupon = codigo === "" ? null : await buscarCupon(req, codigo);
  if (codigo !== "" && cupon === null) return { ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE };
  try {
    return { ok: true, cotizacion: cotizar(lista, { plan: pedido.plan, periodicidad: pedido.periodicidad, cupon, ahora }) };
  } catch (error: unknown) {
    if (error instanceof ErrorDeCotizacion) return { ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE };
    throw error;
  }
}
