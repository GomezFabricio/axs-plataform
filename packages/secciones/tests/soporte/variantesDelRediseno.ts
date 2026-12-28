import { VARIANTES, VARIANTES_DE_LUJO, type TipoDeSeccion } from "@axs/cms-client";

/**
 * Las variantes del catálogo que todavía no dibuja el registro común (DP1 del rediseño de los sitios). `portada.giro` es de lujo y
 * nunca va a estar en él: sale por `@axs/secciones/lujo` (ADR-007, punto 5), y `VARIANTES_DE_LUJO` la excluye para siempre.
 * `enlaces.conFoto` llega con su componente en la tarea 12 del rediseño: al llegar, sale de esta lista y los tests de cobertura vuelven
 * a pedir que el registro la dibuje. `catalogo.vitrina` ya salió (tarea 10).
 */
const AUN_SIN_COMPONENTE: Partial<Record<TipoDeSeccion, readonly string[]>> = {
  enlaces: ["conFoto"],
};

/** Las variantes de un tipo que el registro común de catálogo tiene que dibujar hoy. */
export function variantesDelRegistroComun(tipo: TipoDeSeccion): string[] {
  const deLujo: readonly string[] = (VARIANTES_DE_LUJO as Partial<Record<string, readonly string[]>>)[tipo] ?? [];
  const sinComponente = AUN_SIN_COMPONENTE[tipo] ?? [];
  return VARIANTES[tipo].filter((variante) => !deLujo.includes(variante) && !sinComponente.includes(variante));
}
