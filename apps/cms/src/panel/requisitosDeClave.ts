/**
 * El requisito que se comprueba en el navegador mientras se escribe la contraseña nueva. Solo avisa:
 * el servidor decide (`POST /api/usuarios/clave-nueva`). "Distinta de la provisoria" no está acá a
 * propósito: el navegador no conoce la provisoria, así que esa regla es un texto fijo de la pantalla
 * que nunca se tilda, y la comprueba el servidor. Módulo puro: lo importa un componente de cliente.
 */

export interface RequisitosDeLaClave {
  /** Tiene al menos el largo mínimo. */
  largo: boolean;
}

/** El largo se cuenta por caracteres (un emoji vale uno), igual que en el servidor, y sin recortar espacios. */
export function requisitosDeLaClave(clave: string, largoMinimo: number): RequisitosDeLaClave {
  return { largo: Array.from(clave).length >= largoMinimo };
}
