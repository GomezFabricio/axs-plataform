import { moldeDe } from "./reglas/cadaGuardado";

/**
 * ¿El molde deja que los productos de su cliente no tengan género ni familia olfativa (`generoYFamiliaOpcionales`, D36 y DP4)?
 * Un molde que no existe, o que no lo declara, no lo permite. Es el único criterio: lo usan los dos lados de la regla, la de cada
 * guardado de `productos` (`generoYFamiliaSegunElMolde`) y la de cada guardado de `sitios` (`productosSinGeneroSegunElMolde`), así
 * la lista de moldes que lo permiten vive solo en los moldes.
 */
export function elMoldePermiteProductosSinGenero(molde: unknown): boolean {
  return moldeDe(molde)?.generoYFamiliaOpcionales === true;
}
