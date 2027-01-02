/**
 * Los campos de la persona que guardan la contraseña provisoria: la marca de que tiene que elegir
 * una nueva, cuándo vence la provisoria y la huella con que se comprueba que la nueva sea distinta.
 * Los escribe solo el código (nadie los pone por HTTP) y la huella no sale nunca por la API.
 */
export const CAMPOS_DE_CLAVE_PROVISORIA = [
  "debeCambiarClave",
  "vencimientoDeClaveProvisoria",
  "huellaDeClaveProvisoria",
] as const;
