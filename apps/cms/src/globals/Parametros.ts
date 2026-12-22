import type { GlobalConfig, NumberField, Payload, PayloadRequest } from "payload";
import { number } from "payload/shared";
import type { NumberFieldValidation } from "payload/shared";
import { CLAVES_DE_MOLDE_GENERICO, MOLDES, type ClaveMoldeGenerico } from "@axs/cms-client";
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
 * Cuántos productos puede tener un cliente cuando nace el global (diseño del molde de perfumerías, sección 13). Es el valor
 * inicial del parámetro `maximoDeProductos`, que después edita Axs. Protege el peso de la página del catálogo y la base.
 */
export const MAXIMO_DE_PRODUCTOS_INICIAL = 300;

/** Los topes del parámetro: un cliente puede tener al menos un producto y nunca más de 2000. */
const TOPES_DEL_MAXIMO_DE_PRODUCTOS = { minimo: 1, maximo: 2000 } as const;

/**
 * Es una cantidad de productos: un entero entre los dos topes. El mensaje va antes que el de Payload, que también mira
 * `min` y `max` pero responde en inglés.
 */
const validarMaximoDeProductos: NumberFieldValidation = (valor, opciones) => {
  const { minimo, maximo } = TOPES_DEL_MAXIMO_DE_PRODUCTOS;
  if (typeof valor === "number" && (valor < minimo || valor > maximo || !Number.isInteger(valor))) {
    return `El máximo de productos va de ${minimo} a ${maximo}.`;
  }
  return number(valor, opciones);
};

/**
 * Los lugares que tiene un sitio de cada molde genérico cuando nace el global: cuántas secciones puede mostrar a la
 * vez (diseño, sección 4). Es el valor inicial del parámetro `lugaresPorMolde.<molde>`, que después edita Axs.
 */
export const LUGARES_INICIALES: Readonly<Record<ClaveMoldeGenerico, number>> = { marcaPersonal: 5, perfumes: 6 };

/** Cómo se nombra cada molde genérico en la etiqueta de su parámetro de lugares. */
const NOMBRES_PARA_LOS_LUGARES: Readonly<Record<ClaveMoldeGenerico, string>> = {
  marcaPersonal: "marca personal",
  perfumes: "perfumería",
};

/** Lo menos y lo más que puede tener un sitio de este molde: sus visibles mínimos y la cantidad de secciones que ofrece. */
function topesDeLugares(molde: ClaveMoldeGenerico): { minimo: number; maximo: number } {
  return { minimo: MOLDES[molde].minimoDeVisibles, maximo: Object.keys(MOLDES[molde].tipos).length };
}

/**
 * Un parámetro de lugares es una cantidad de secciones: un entero entre lo que el molde pide mostrar y lo que ofrece.
 * Los topes se leen del molde cuando se carga la configuración, así crecen solos cuando el molde suma secciones. El
 * mensaje va antes que el de Payload, que también mira `min` y `max` pero responde en inglés.
 */
function validarCantidadDeLugares(molde: ClaveMoldeGenerico): NumberFieldValidation {
  const { minimo, maximo } = topesDeLugares(molde);
  return (valor, opciones) => {
    if (typeof valor === "number" && (valor < minimo || valor > maximo)) {
      return `Un sitio de este molde necesita entre ${minimo} y ${maximo} lugares.`;
    }
    const resultado = number(valor, opciones);
    if (resultado !== true) return resultado;
    return typeof valor === "number" && !Number.isInteger(valor) ? "Tiene que ser un número entero de lugares." : true;
  };
}

function campoDeLugares(molde: ClaveMoldeGenerico): NumberField {
  const { minimo, maximo } = topesDeLugares(molde);
  return {
    name: molde,
    type: "number",
    label: `Lugares de un sitio de ${NOMBRES_PARA_LOS_LUGARES[molde]}`,
    required: true,
    defaultValue: LUGARES_INICIALES[molde],
    min: minimo,
    max: maximo,
    validate: validarCantidadDeLugares(molde),
    admin: {
      description: "Cuántas secciones puede mostrar a la vez. Un cliente suma más con sus lugares adicionales.",
    },
  };
}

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
    {
      name: "maximoDeProductos",
      type: "number",
      label: "Máximo de productos de un cliente",
      required: true,
      defaultValue: MAXIMO_DE_PRODUCTOS_INICIAL,
      min: TOPES_DEL_MAXIMO_DE_PRODUCTOS.minimo,
      max: TOPES_DEL_MAXIMO_DE_PRODUCTOS.maximo,
      validate: validarMaximoDeProductos,
      admin: {
        step: 1,
        description: "Cuántos productos puede cargar cada cliente, activos o no. Al llegar, el panel no deja crear otro.",
      },
    },
    {
      name: "lugaresPorMolde",
      type: "group",
      label: "Lugares por molde",
      fields: CLAVES_DE_MOLDE_GENERICO.map(campoDeLugares),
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

/**
 * Cuántos lugares tiene un sitio de ese molde, sin los adicionales de su cliente. Lee el global como sistema, con la
 * petición de quien llama si la hay (así comparte su transacción). Si todavía no se guardó ningún valor, Payload
 * devuelve el `defaultValue` del campo, que es el inicial.
 */
export async function lugaresDeMolde(payload: Payload, molde: ClaveMoldeGenerico, req?: PayloadRequest): Promise<number> {
  const parametros = await payload.findGlobal({ slug: "parametros", overrideAccess: true, ...(req ? { req } : {}) });
  return parametros.lugaresPorMolde[molde];
}

/**
 * Cuántos productos puede tener un cliente. Lee el global como sistema, con la petición de quien llama (así comparte su
 * transacción). Si todavía no se guardó ningún valor, Payload devuelve el `defaultValue` del campo, que es el inicial.
 */
export async function maximoDeProductos(req: PayloadRequest): Promise<number> {
  const parametros = await req.payload.findGlobal({ slug: "parametros", overrideAccess: true, req });
  return parametros.maximoDeProductos;
}
