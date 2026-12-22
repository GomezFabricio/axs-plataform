import type { FieldAccess, RelationshipField, TextField } from "payload";
import type { TipoDeLujo } from "@axs/cms-client";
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

/** Los campos que arma Axs en cada sección de lujo: los que tienen `ACCESO_DE_AXS`. Un test los ata a la configuración. */
export const CAMPOS_QUE_ARMA_AXS: Readonly<Record<TipoDeLujo, readonly string[]>> = {
  pasarelaDeProductos: ["diapositivas"],
  productoEstrella: ["producto", "material"],
};

/** La marca del campo de la clave de material: la regla de cada guardado la compara con el material del molde del sitio. */
export const ES_MATERIAL_DE_LUJO = "esMaterialDeLujo";

/** El largo de una clave de material: un `slug` con un sufijo. */
const LARGO_DE_UNA_CLAVE = 60;

/**
 * El producto de una sección de lujo: una relación con los productos del cliente del sitio, que guarda solo el id (quien arma lo
 * busca aparte, con el cliente del sitio). Que sea del cliente del sitio lo pide la regla de los productos en cada guardado.
 */
export function campoProductoDeLujo(acceso?: typeof ACCESO_DE_AXS): RelationshipField {
  return {
    name: "producto",
    type: "relationship",
    label: "Producto",
    relationTo: "productos",
    required: true,
    maxDepth: 0,
    filterOptions: soloProductosDeLaClientaDelSitio,
    ...(acceso ? { access: acceso } : {}),
  };
}

/** La clave del material de lujo: texto, no un tipo enumerado (D19); tiene que estar en el material del molde del sitio. */
export function campoMaterial(acceso?: typeof ACCESO_DE_AXS): TextField {
  return {
    name: "material",
    type: "text",
    label: "Material",
    required: true,
    maxLength: LARGO_DE_UNA_CLAVE,
    custom: { [ES_MATERIAL_DE_LUJO]: true },
    admin: { description: "La clave del material de lujo de este producto. La elige Axs." },
    ...(acceso ? { access: acceso } : {}),
  };
}
