import type { Condition, FieldAccess, RelationshipField, TextField } from "payload";
import type { TipoDeSeccion } from "@axs/cms-client";
import { reglaDeCampo } from "../../../permisos/acceso";
import { soloProductosDeLaClientaDelSitio } from "../deProductos";

/**
 * Lo que comparten los bloques de las secciones de lujo (diseño del molde de perfumerías, sección 8). Axs arma la sección: qué
 * producto va con qué material (D18). El cliente la muestra, la oculta, la mueve y edita sus textos.
 *
 * Dos barreras: el acceso de campo de abajo (por la API, una persona sin `clientas.editar` que manda otras diapositivas deja las
 * guardadas: Payload vuelve a poner lo guardado de la misma sección, que reconoce por su `id`) y la regla `soloAxsSumaOQuitaElLujo`
 * de cada guardado (`reglas/lujo.ts`), que corre también con `overrideAccess: true`, donde el acceso de campo no corre.
 */

/** Escribir el campo es de Axs: la decisión es de plataforma (`clientas.editar`), no del cliente. */
export const ACCESO_DE_AXS: { create: FieldAccess; update: FieldAccess } = {
  create: reglaDeCampo("clientas.editar"),
  update: reglaDeCampo("clientas.editar"),
};

/**
 * Los campos que arma Axs en cada sección de lujo y en la portada con giro (DP8 del rediseño de los sitios): los que tienen
 * `ACCESO_DE_AXS`. La portada no es una sección de lujo: sumarla o quitarla es del cliente, y solo su producto y su material son de
 * Axs. Un test los ata a la configuración.
 */
export const CAMPOS_QUE_ARMA_AXS: Readonly<Partial<Record<TipoDeSeccion, readonly string[]>>> = {
  pasarelaDeProductos: ["diapositivas"],
  productoEstrella: ["producto", "material"],
  portada: ["producto", "material"],
};

/** Las opciones de los campos de producto y de material cuando no son los de una sección de lujo (la portada con giro). */
export interface OpcionesDelCampoDeLujo {
  /** Por defecto el campo es obligatorio. */
  obligatorio?: boolean;
  /** Cuándo el panel lo muestra. */
  condicion?: Condition;
}

/** La marca del campo de la clave de material: la regla de cada guardado la compara con el material del molde del sitio. */
export const ES_MATERIAL_DE_LUJO = "esMaterialDeLujo";

/** El largo de una clave de material: un `slug` con un sufijo. */
const LARGO_DE_UNA_CLAVE = 60;

/**
 * El producto de una sección de lujo: una relación con los productos del cliente del sitio, que guarda solo el id (quien arma lo
 * busca aparte, con el cliente del sitio). Que sea del cliente del sitio lo pide la regla de los productos en cada guardado.
 */
export function campoProductoDeLujo(acceso?: typeof ACCESO_DE_AXS, opciones: OpcionesDelCampoDeLujo = {}): RelationshipField {
  return {
    name: "producto",
    type: "relationship",
    label: "Producto",
    relationTo: "productos",
    required: opciones.obligatorio ?? true,
    maxDepth: 0,
    filterOptions: soloProductosDeLaClientaDelSitio,
    ...(acceso ? { access: acceso } : {}),
    ...(opciones.condicion ? { admin: { condition: opciones.condicion } } : {}),
  };
}

/** La clave del material de lujo: texto, no un tipo enumerado (D19); tiene que estar en el material del molde del sitio. */
export function campoMaterial(acceso?: typeof ACCESO_DE_AXS, opciones: OpcionesDelCampoDeLujo = {}): TextField {
  return {
    name: "material",
    type: "text",
    label: "Material",
    required: opciones.obligatorio ?? true,
    maxLength: LARGO_DE_UNA_CLAVE,
    custom: { [ES_MATERIAL_DE_LUJO]: true },
    admin: { description: "La clave del material de lujo de este producto. La elige Axs.", ...(opciones.condicion ? { condition: opciones.condicion } : {}) },
    ...(acceso ? { access: acceso } : {}),
  };
}
