import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import { crearRegistroDeLujo } from "@axs/secciones/lujo";
import { MANIFIESTO } from "./lujo/manifiesto";

/**
 * Qué componente dibuja cada tipo y variante del molde de Casa Benítez (diseño del molde de perfumerías, sección 11): las secciones
 * de catálogo que comparte con todo sitio y las dos de lujo, con el manifiesto del material del sitio (DP7). La demo no tiene
 * exclusivas. `combinarRegistros` falla si las dos dibujan lo mismo. Una clave de material sin entrada en el manifiesto deja su
 * sección en la versión estática, con las fotos del CMS.
 */
export const REGISTRO_DE_CASA_BENITEZ: Registro = combinarRegistros(REGISTRO_DE_CATALOGO, crearRegistroDeLujo(MANIFIESTO));
