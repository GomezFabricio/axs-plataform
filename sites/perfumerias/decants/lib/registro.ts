import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import { REGISTRO_DE_DECANTS_EXCLUSIVAS } from "@/components/exclusivas";

/**
 * Qué componente dibuja cada tipo y variante del molde de decants: las secciones de catálogo que comparte con todo sitio y sus tres
 * exclusivas (`components/exclusivas.ts`). `combinarRegistros` falla si las dos dibujan lo mismo. El registro del lujo
 * (`crearRegistroDeLujo`, con el manifiesto del material) entra en la tarea 17: el molde todavía no lista la pasarela (DP12).
 */
export const REGISTRO_DE_DECANTS: Registro = combinarRegistros(REGISTRO_DE_CATALOGO, REGISTRO_DE_DECANTS_EXCLUSIVAS);
