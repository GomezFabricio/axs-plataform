import type { TipoDePersona } from "./tipos";

/** Claves internas de los dos perfiles dueños. Las reglas nombran a los dueños solo por estas claves. */
export const CLAVE_DUENO_AXS = "duenoAxs";
export const CLAVE_DUENA_CLIENTA = "duenaClienta";

/** Tipo de persona al que pertenece cada perfil dueño. */
export const TIPO_DEL_DUENO: Readonly<Record<string, TipoDePersona>> = Object.freeze({
  [CLAVE_DUENO_AXS]: "axs",
  [CLAVE_DUENA_CLIENTA]: "clienta",
});
