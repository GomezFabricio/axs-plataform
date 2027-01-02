import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import { crearRegistroDeLujo } from "@axs/secciones/lujo";
import { REGISTRO_DE_DECANTS_EXCLUSIVAS } from "@/components/exclusivas";
import { MANIFIESTO } from "./lujo/manifiesto";

/**
 * Qué componente dibuja cada tipo y variante del molde de decants: las secciones de catálogo que comparte con todo sitio y sus tres
 * exclusivas (`components/exclusivas.ts`), más las dos de lujo y la portada con giro con el manifiesto del material del sitio (DP7, y
 * DP8 del rediseño de los sitios).
 * `combinarRegistros` falla si dos dibujan lo mismo. El molde ofrece las dos de lujo (D4 del rediseño de los sitios); el manifiesto
 * tiene los cinco giros (tarea 16 del rediseño) y nada para la pasarela por tramos ni el producto estrella: una clave de material sin
 * entrada en el manifiesto deja su sección en la versión estática, con las fotos del CMS.
 */
export const REGISTRO_DE_DECANTS: Registro = combinarRegistros(REGISTRO_DE_CATALOGO, REGISTRO_DE_DECANTS_EXCLUSIVAS, crearRegistroDeLujo(MANIFIESTO));
