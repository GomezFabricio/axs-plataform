import type { Registro } from "@axs/secciones";

/**
 * Las exclusivas del sitio de decants: lo que solo este sitio dibuja («Qué es un decant», «Cómo pedir» y «Combos», DP1). Cada una vive
 * en cuatro lugares (diseño, sección 4): su clave en el molde, su esquema, su bloque y este registro. Vacío hasta la tarea 15, que
 * suma los tres componentes: mientras no estén, una sección de esos tipos en el contenido no se puede dibujar (el renderizador lanza,
 * porque un tipo sin componente es un defecto del registro y no contenido del cliente).
 */
export const REGISTRO_DE_DECANTS_EXCLUSIVAS: Registro = {};
