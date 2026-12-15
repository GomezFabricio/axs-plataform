/**
 * Cómo se nombra a una persona en el panel (listas, ficha, saludos, registro): su nombre, o su
 * correo si no tiene. El nombre es opcional y el adaptador de Postgres guarda `""` tal cual, así que
 * un nombre vacío o de puros espacios cuenta como sin nombre. No importa `payload`: lo usan también
 * los componentes del panel.
 */
export function nombreVisible(persona: { nombre?: string | null; email: string }): string {
  const nombre = persona.nombre?.trim() ?? "";
  return nombre === "" ? persona.email : nombre;
}
