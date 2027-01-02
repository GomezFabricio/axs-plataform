/** Tipos del motor de permisos. Este archivo no importa Payload. */

export type TipoDePersona = "axs" | "clienta";
export type Alcance = "todas" | "asignadas";
export type Nivel = "clienta" | "plataforma";

/**
 * Cómo se nombra un tipo de persona ante quien lee un mensaje. El valor guardado es `clienta` y no
 * cambia; la persona lee «cliente».
 */
export function etiquetaDelTipo(tipo: unknown): string {
  return tipo === "clienta" ? "cliente" : String(tipo);
}

export interface Permiso {
  /** `recurso.accion`, por ejemplo `fotos.subir`. */
  clave: string;
  etiqueta: string;
  descripcion: string;
  /** Los de nivel `plataforma` exigen alcance `todas`. */
  nivel: Nivel;
  /** Permisos sin los que este no tiene sentido; se suman solos. */
  requiere: readonly string[];
  /** Los reservados los reparte solo un dueño. Vive en el código, no en la base. */
  reservado: boolean;
}

/** `id` null: perfil armado en código (actor de sistema, tests del motor). */
export interface PerfilDePersona {
  id: number | null;
  tipo: TipoDePersona;
  clave: string | null;
  permisos: readonly string[];
}

export interface Persona {
  id: number;
  tipo: TipoDePersona;
  alcance: Alcance;
  clientas: readonly number[];
  perfiles: readonly PerfilDePersona[];
}

export type FiltroDeClientas = { todas: true } | { todas: false; ids: readonly number[] };
