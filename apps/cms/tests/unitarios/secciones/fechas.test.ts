import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { Productos } from "@/collections/Productos";
import { CAMPOS_DE_AJUSTES } from "@/secciones/ajustes";
import { BLOQUES } from "@/secciones/bloques";

/**
 * Las fechas que carga el cliente en el panel (el vencimiento de una promoción y el de la bandera) se ven y se escriben como
 * día/mes/año. Sin `displayFormat`, Payload 3.93 muestra `dayOnly` como «MMM dd» y lee lo que se escribe con ese mismo formato.
 */

type CampoDeFecha = { ruta: string; formato: unknown };

function fechasDe(campos: readonly Field[], ruta: string): CampoDeFecha[] {
  return campos.flatMap((campo): CampoDeFecha[] => {
    const nombre = "name" in campo ? `${ruta}.${campo.name}` : ruta;
    if (campo.type === "date") return [{ ruta: nombre, formato: campo.admin?.date?.displayFormat }];
    if ("fields" in campo) return fechasDe(campo.fields, nombre);
    if (campo.type === "tabs") return campo.tabs.flatMap((pestana) => fechasDe(pestana.fields, nombre));
    if (campo.type === "blocks") return (campo.blocks ?? []).flatMap((bloque) => fechasDe(bloque.fields, `${nombre}.${bloque.slug}`));
    return [];
  });
}

describe("las fechas del panel", () => {
  const fechas = [
    ...BLOQUES.flatMap((bloque) => fechasDe(bloque.fields, bloque.slug)),
    ...fechasDe(CAMPOS_DE_AJUSTES, "ajustes"),
    ...fechasDe(Productos.fields, "productos"),
  ];

  it("están las del vencimiento de la promoción y de la bandera", () => {
    const rutas = fechas.map((fecha) => fecha.ruta);
    expect(rutas).toContain("ajustes.bandera.venceEl");
    expect(rutas).toContain("propuestas.propuestas.precio.promocionHasta");
    expect(rutas.some((ruta) => ruta.startsWith("productos.") && ruta.endsWith(".promocionHasta"))).toBe(true);
  });

  it("todas se ven y se escriben como día/mes/año", () => {
    expect(fechas.filter((fecha) => fecha.formato !== "dd/MM/yyyy")).toEqual([]);
  });
});
