import type { GlobalConfig, PayloadRequest } from "payload";
import { number } from "payload/shared";
import type { NumberFieldValidation } from "payload/shared";
import { ocultarSinPermiso, regla } from "../permisos/acceso";

/**
 * Horas que dura una contraseña provisoria cuando nace el global. Es el valor inicial del parámetro
 * `horasDeClaveProvisoria`, que después edita Axs.
 */
export const HORAS_DE_CLAVE_PROVISORIA_INICIAL = 24;

/** Es una cantidad de horas: sin decimales. Lo demás (obligatorio, mínimo) lo valida Payload. */
const validarCantidadDeHoras: NumberFieldValidation = (valor, opciones) => {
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
