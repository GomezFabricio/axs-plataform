import type { MaterialDeLujo } from "../moldes";

/**
 * Las claves del material de lujo de Casa Benítez (diseño del molde de perfumerías, secciones 11 y 12): la pasarela con Ámbar
 * Zarqa, Midad Noir, Patio de Azahar, Lapacho y Monte Adentro (cada clave es el `slug` del producto de demostración), y el
 * producto estrella con la secuencia de Lapacho. Son texto y no un tipo enumerado de la base (D19): sumar un producto al lujo es
 * sumar su clave acá. El sitio busca cada clave en su manifiesto (`lib/lujo/manifiesto.ts`, tarea 13); una clave sin material
 * cae a la versión estática.
 */
export const MATERIAL_DE_LUJO_CASA_BENITEZ = {
  pasarelaDeProductos: ["ambar-zarqa", "midad-noir", "patio-de-azahar", "lapacho", "monte-adentro"],
  productoEstrella: ["lapacho-secuencia"],
} as const satisfies MaterialDeLujo;
