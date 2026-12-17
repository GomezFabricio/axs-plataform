import { describe, expect, it } from "vitest";
import type { Persona } from "@/permisos/tipos";
import { puedeVerElSitioDe } from "@/secciones/vistaPrevia/acceso";

/**
 * Quién puede ver el borrador de un sitio: `sitio.ver` sobre el cliente del sitio. Es la primera de las dos barreras
 * del endpoint con token (la segunda es la regla de lectura de `sitios`, que `vista-previa-acceso.test.ts` aísla).
 */

function persona(datos: Partial<Persona> & { permisos?: string[] }): Persona {
  const { permisos = ["sitio.ver"], ...resto } = datos;
  return {
    id: 5,
    tipo: "clienta",
    alcance: "asignadas",
    clientas: [10],
    perfiles: [{ id: 1, tipo: datos.tipo ?? "clienta", clave: null, permisos }],
    ...resto,
  };
}

describe("puedeVerElSitioDe", () => {
  it("quien tiene sitio.ver sobre ese cliente puede", () => {
    expect(puedeVerElSitioDe(persona({}), 10)).toBe(true);
  });

  it("sin persona (sin sesión, o con la marca de la contraseña provisoria) nadie", () => {
    expect(puedeVerElSitioDe(null, 10)).toBe(false);
  });

  it("sin sitio.ver no, aunque el cliente sea el suyo", () => {
    expect(puedeVerElSitioDe(persona({ permisos: ["fotos.ver"] }), 10)).toBe(false);
  });

  it("con sitio.ver pero de otro cliente no", () => {
    expect(puedeVerElSitioDe(persona({}), 11)).toBe(false);
  });

  it("una persona de Axs con todos los clientes puede ver el de cualquiera", () => {
    expect(puedeVerElSitioDe(persona({ tipo: "axs", alcance: "todas", clientas: [] }), 999)).toBe(true);
  });

  it("una persona de Axs con clientes asignados solo ve los suyos", () => {
    const deAxs = persona({ tipo: "axs", alcance: "asignadas", clientas: [10] });

    expect(puedeVerElSitioDe(deAxs, 10)).toBe(true);
    expect(puedeVerElSitioDe(deAxs, 11)).toBe(false);
  });

  it("una persona sin perfiles o sin clientes (inactiva) no puede", () => {
    expect(puedeVerElSitioDe({ ...persona({}), perfiles: [] }, 10)).toBe(false);
    expect(puedeVerElSitioDe(persona({ clientas: [] }), 10)).toBe(false);
  });
});
