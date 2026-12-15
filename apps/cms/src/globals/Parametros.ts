import type { GlobalConfig, PayloadRequest } from "payload";
import { number } from "payload/shared";
import type { NumberFieldValidation } from "payload/shared";
import { ocultarSinPermiso, regla } from "../permisos/acceso";

/**
 * Horas que dura una contraseña provisoria cuando nace el global. Es el valor inicial del parámetro
 * `horasDeClaveProvisoria`, que después edita Axs.
 */
export const HORAS_DE_CLAVE_PROVISORIA_INICIAL = 24;

/**
 * Lo más que dura una provisoria: una semana. Una que dura más deja de ser provisoria (`decisiones.md`,
 * D10). El panel no deja guardar más; al calcular el vencimiento se vuelve a acotar, por si la base
 * guarda un valor de antes del tope.
 */
export const MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA = 168;

/**
 * Es una cantidad de horas: sin decimales y como mucho una semana. El tope va antes que la validación
 * de Payload, que también mira `max` pero responde en inglés ("169 is greater than the max allowed
 * Value of 168." en 3.93.0). Lo demás (obligatorio, mínimo) lo valida Payload.
 */
const validarCantidadDeHoras: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && valor > MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA) {
    return `Una contraseña provisoria dura como mucho ${MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA} horas (una semana).`;
  }
  const resultado = number(valor, opciones);
  if (resultado !== true) return resultado;
  return typeof valor === "number" && !Number.isInteger(valor) ? "Tiene que ser un número entero de horas." : true;
};

/**
 * Los parámetros de la plataforma: decisiones de negocio que cambian sin que cambie el producto
 * (CLAUDE.md, "Parámetros"). Son de Axs: los permisos son de nivel plataforma, así que solo los
 * tiene quien administra todas las clientas.
 */
export const Parametros: GlobalConfig = {
  slug: "parametros",
  label: "Parámetros",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents` (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  admin: {
    hidden: ocultarSinPermiso("parametros.ver"),
  },
  access: {
    read: regla("parametros.ver"),
    update: regla("parametros.editar"),
  },
  fields: [
    {
      name: "horasDeClaveProvisoria",
      type: "number",
      label: "Horas que dura una contraseña provisoria",
      required: true,
      defaultValue: HORAS_DE_CLAVE_PROVISORIA_INICIAL,
      min: 1,
      max: MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA,
      validate: validarCantidadDeHoras,
    },
  ],
};

/**
 * Cuántas horas dura una contraseña provisoria. Lee el global como sistema, con la petición de quien
 * llama (así comparte su transacción). Si todavía no se guardó ningún valor, Payload devuelve el
 * `defaultValue` del campo, que es el inicial (payload/dist/fields/hooks/afterRead/promise.js:240-249).
 */
export async function horasDeClaveProvisoria(req: PayloadRequest): Promise<number> {
  const parametros = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  return parametros.horasDeClaveProvisoria;
}
