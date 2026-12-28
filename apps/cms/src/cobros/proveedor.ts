import type { Payload } from "payload";
import { ProveedorFalso, SECRETO_DE_AVISOS_DEL_FALSO } from "./adaptadores/falso";
import { ProveedorMercadoPago } from "./adaptadores/mercadoPago";
import type { RegistroDelAdaptador } from "./adaptadores/mercadoPago/cliente";
import type { Correo, DependenciasDeCobros, MensajeDeCorreo, ProveedorDePagos } from "./puertos";
import { relojDelSistema } from "./reloj";

export { relojDelSistema };

/**
 * La elección del proveedor de pagos (diseño de suscripciones y cobros, sección 4): `PROVEEDOR_DE_PAGOS=mercadoPago` y los dos
 * secretos (`MP_ACCESS_TOKEN`, `MP_SECRETO_DE_AVISOS`) en el entorno del servidor; si falta cualquiera, el falso. Con
 * `NODE_ENV=production` y el falso, `elegirProveedor` lanza: el CMS no cobra con un proveedor de mentira. En los tests el arnés
 * fija el falso.
 *
 * Los secretos salen solo del entorno y no se escriben en ningún mensaje de error.
 */

export interface EntornoDeCobros {
  PROVEEDOR_DE_PAGOS?: string | undefined;
  MP_ACCESS_TOKEN?: string | undefined;
  MP_SECRETO_DE_AVISOS?: string | undefined;
  NODE_ENV?: string | undefined;
}

export interface ConfiguracionDeMercadoPago {
  accessToken: string;
  secretoDeAvisos: string;
}

export type FabricaDeMercadoPago = (configuracion: ConfiguracionDeMercadoPago) => ProveedorDePagos;

/**
 * La fábrica de producción: el adaptador de Mercado Pago con el `fetch` del proceso y los errores anotados en `registro` (por
 * omisión, la consola), siempre por `sinSecretos()`. Armarlo no llama a nadie.
 */
export function fabricaDeMercadoPago(registro?: RegistroDelAdaptador): FabricaDeMercadoPago {
  return ({ accessToken, secretoDeAvisos }) =>
    new ProveedorMercadoPago({
      token: accessToken,
      secretoDeAvisos,
      fetch: (entrada, init) => globalThis.fetch(entrada, init),
      ...(registro === undefined ? {} : { registro }),
    });
}

function hayTexto(valor: string | undefined): valor is string {
  return valor !== undefined && valor.trim() !== "";
}

export function elegirProveedor(entorno: EntornoDeCobros, fabrica: FabricaDeMercadoPago = fabricaDeMercadoPago()): ProveedorDePagos {
  const accessToken = entorno.MP_ACCESS_TOKEN;
  const secretoDeAvisos = entorno.MP_SECRETO_DE_AVISOS;
  if (entorno.PROVEEDOR_DE_PAGOS === "mercadoPago" && hayTexto(accessToken) && hayTexto(secretoDeAvisos)) {
    return fabrica({ accessToken, secretoDeAvisos });
  }
  if (entorno.NODE_ENV === "production") {
    throw new Error(
      "En producción el CMS no puede usar el proveedor de pagos falso. Hace falta PROVEEDOR_DE_PAGOS=mercadoPago con MP_ACCESS_TOKEN y MP_SECRETO_DE_AVISOS en el entorno del servidor.",
    );
  }
  return new ProveedorFalso({ secreto: hayTexto(secretoDeAvisos) ? secretoDeAvisos : SECRETO_DE_AVISOS_DEL_FALSO });
}

/** Lo único que el correo provisorio necesita de `payload.logger`. */
interface RegistroDeTexto {
  info(objeto: object, mensaje: string): void;
}

/**
 * El `Correo` provisorio (L13 del preflight): no manda nada, deja una línea en el log hasta que la tarea 17 lo reemplace por el que
 * usa `payload.sendEmail`. Anota solo el asunto: ni el texto (puede llevar el enlace de un trámite) ni el destinatario.
 */
export function correoAlLog(registro: RegistroDeTexto): Correo {
  return {
    async enviar(mensaje: MensajeDeCorreo): Promise<void> {
      registro.info({ asunto: mensaje.asunto }, "Correo de cobros sin enviar: el envío real llega con la tarea 17.");
    },
  };
}

/**
 * El falso guarda su estado en memoria: una instancia por proceso, en `globalThis` por la misma razón que los oyentes de
 * `eventos.ts` (cada ruta de Next trae su copia de los módulos).
 */
const CLAVE_DEL_PROVEEDOR = Symbol.for("axs.cobros.proveedor");

function proveedorDelProceso(registro: RegistroDelAdaptador): ProveedorDePagos {
  const global = globalThis as { [CLAVE_DEL_PROVEEDOR]?: ProveedorDePagos };
  return (global[CLAVE_DEL_PROVEEDOR] ??= elegirProveedor(process.env, fabricaDeMercadoPago(registro)));
}

/** Las dependencias que todo servicio de cobros recibe (DP9), armadas con el entorno del proceso. */
export function dependenciasDeCobros(payload: Payload): DependenciasDeCobros {
  return { proveedor: proveedorDelProceso(payload.logger), correo: correoAlLog(payload.logger), reloj: relojDelSistema };
}
