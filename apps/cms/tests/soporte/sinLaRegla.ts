import type { Incumplimiento } from "@/secciones/reglas/cadaGuardado";

/** Un incumplimiento como lo ve la persona: la ruta del campo y el mensaje, sin la regla que lo produjo. */
export type IncumplimientoVisible = Pick<Incumplimiento, "ruta" | "mensaje">;

/**
 * Los incumplimientos sin su `regla`. Los tests de cada regla comparan lo que la persona lee (la ruta y el mensaje, que no cambiaron al sumarle
 * la regla al tipo); la regla de cada una se prueba aparte, en `regla-del-incumplimiento.test.ts`.
 */
export function sinLaRegla(incumplimientos: readonly Incumplimiento[]): IncumplimientoVisible[] {
  return incumplimientos.map(({ ruta, mensaje }) => ({ ruta, mensaje }));
}
