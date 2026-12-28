import type { MaterialDeLujo } from "../moldes";

/**
 * Las claves del material de lujo del molde de decants (D4 del rediseño de los sitios): la pasarela con cuatro botellas y el producto
 * estrella con la secuencia de una. Son provisorias: cada clave es el `slug` de un perfume de prueba (`PRODUCTOS_DE_DECANTS`), las
 * cuatro botellas numeradas, porque el cliente todavía no eligió las suyas (DP12 del sitio de decants). Cuando se filme el material,
 * la tarea 18 las cambia por las de sus botellas. Son texto y no un tipo enumerado de la base (D19 del molde de perfumerías): cambiar
 * una clave no pide una migración. El sitio busca cada clave en su manifiesto (`lib/lujo/manifiesto.ts`), que está vacío: una clave
 * sin material cae a la versión estática, con las fotos del CMS.
 */
export const MATERIAL_DE_LUJO_DECANTS = {
  pasarelaDeProductos: ["zahir-noir", "ambar-wadi", "noche-de-oud", "cedron-17"],
  productoEstrella: ["zahir-noir-secuencia"],
} as const satisfies MaterialDeLujo;
