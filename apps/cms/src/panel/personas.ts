import { TEXTOS_DEL_PANEL } from "./textos";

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

/**
 * Lo que dice la lista de personas bajo cada nombre: sus perfiles y, donde la lista mezcla clientas
 * (`mostrarClientas`), a qué clientas pertenece: «Dueña, Sabrina Báez». Quien ve todas las clientas
 * dice «Todas las clientas». Es solo texto: lo que se lista lo decide el acceso de quien mira.
 */
export function lineaDeLaPersona(
  persona: { perfiles: readonly string[]; clientas: readonly string[]; todasLasClientas: boolean },
  mostrarClientas: boolean,
): string {
  const deClientas = persona.todasLasClientas ? [TEXTOS_DEL_PANEL.axs.personas.todasLasClientas] : persona.clientas;
  return [...persona.perfiles, ...(mostrarClientas ? deClientas : [])].join(", ");
}
