import type { Reloj } from "./puertos";

/**
 * El reloj de verdad (DP9). Todo servicio de cobros recibe un `Reloj` y nunca llama a `new Date()` por su cuenta: los tests pasan uno
 * fijo y prueban los bordes del día en Argentina con el servidor en UTC.
 */
export const relojDelSistema: Reloj = Object.freeze({ ahora: () => new Date() });
