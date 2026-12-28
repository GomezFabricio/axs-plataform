import type { MaterialDeLujo } from "../moldes";

/**
 * Las claves del material de lujo del molde de decants (D4 del rediseño de los sitios, DP18): el giro de la portada, la pasarela de
 * giros con cinco perfumes y el producto estrella con la secuencia de una botella. Son identificadores, no contenido: el `slug` de
 * cada perfume del catálogo real, sin precios ni textos (D33 del sitio de decants pide que el catálogo real no esté en el repositorio;
 * una clave sí puede estarlo). El producto estrella sigue con su clave provisoria, hasta que el cliente elija su botella (DP12 del
 * sitio de decants). Son texto y no un tipo enumerado de la base (D19 del molde de perfumerías): cambiar una clave no pide una
 * migración.
 *
 * La portada usa el giro de uno de los de la pasarela, así que la misma clave está en las dos listas: es la única repetición que
 * `armarMolde` acepta (D9 del rediseño) y las dos comparten la carpeta del material. El sitio busca cada clave en su manifiesto
 * (`lib/lujo/manifiesto.ts`): una clave sin material cae a la versión quieta, con las fotos del CMS.
 */
export const MATERIAL_DE_LUJO_DECANTS = {
  portada: ["al-haramain-amber-oud-gold-edition"],
  pasarelaDeProductos: ["afnan-9pm", "rasasi-hawas-ice", "armaf-club-de-nuit-intense-man", "lattafa-asad-bourbon", "al-haramain-amber-oud-gold-edition"],
  productoEstrella: ["zahir-noir-secuencia"],
} as const satisfies MaterialDeLujo;
