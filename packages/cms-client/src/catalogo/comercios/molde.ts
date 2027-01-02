import type { Molde } from "../moldes";
import { MOLDE_PERFUMES } from "../perfumes/molde";

/**
 * El molde de comercios (diseño del molde de comercios, sección 5.1): el tercero del plan genérico, para cualquier negocio que muestra
 * productos o servicios con precio y cierra por WhatsApp (una tienda de ropa, una zapatería, una barbería). Reusa las secciones de
 * catálogo de perfumes, con las mismas variantes, obligatorias, orden inicial, mínimo de visibles y estilos de animación: por eso
 * parte de `MOLDE_PERFUMES`.
 *
 * Lo que cambia:
 * - Las paletas son las cuatro de marca personal (Lapacho, Bañado, Laguna y Noche, la oscura), con nombres de Formosa y no de
 *   perfume (D4). Reusarlas evita una migración de paletas.
 * - `generoYFamiliaOpcionales`, como decants: un comercio no tiene género ni familia olfativa.
 * - `productoSinDatosDePerfume` (DP1): su producto no tiene notas, «para cuándo», fotos de decant ni de prueba, y la marca y el nombre
 *   de una opción única pueden quedar vacíos. Todo lo que cambia por eso sale de `vocabularioDeProducto`.
 *
 * `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_COMERCIOS: Molde = {
  ...MOLDE_PERFUMES,
  clave: "comercios",
  paletas: ["lapacho", "banado", "laguna", "noche"],
  generoYFamiliaOpcionales: true,
  productoSinDatosDePerfume: true,
};
