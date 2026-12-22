import { REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";

/**
 * Qué componente dibuja cada tipo y variante en un sitio genérico: el registro de catálogo del paquete, sin exclusivas. Las
 * secciones nuevas de un molde genérico se suman a ese registro (en `packages/secciones`), no acá: un molde la ofrece recién
 * cuando su componente existe.
 */
export const REGISTRO_GENERICO: Registro = REGISTRO_DE_CATALOGO;
