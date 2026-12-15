/**
 * Los requisitos que muestra la pantalla de la contraseña nueva mientras se escribe. Solo avisan: el
 * servidor decide (`POST /api/usuarios/clave-nueva`) y es quien comprueba que sea distinta de la
 * provisoria, porque en el navegador no se conoce. Módulo puro: lo importa un componente de cliente.
 */

export interface RequisitosDeLaClave {
  /** Tiene al menos el largo mínimo. */
  largo: boolean;
  /** Hay texto: la comparación con la provisoria la hace el servidor. */
  distinta: boolean;
}

/** El largo se cuenta por caracteres (un emoji vale uno), igual que en el servidor, y sin recortar espacios. */
export function requisitosDeLaClave(clave: string, largoMinimo: number): RequisitosDeLaClave {
  return { largo: Array.from(clave).length >= largoMinimo, distinta: clave.length > 0 };
}
