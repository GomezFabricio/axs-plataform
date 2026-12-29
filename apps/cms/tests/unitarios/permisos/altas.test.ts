import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/permisos/catalogo";
import { PERMISOS_ALTAS } from "@/permisos/modulos/altas";
import { completarPermisos, permisosEfectivos, puede, puedeRepartir, tieneReservados } from "@/permisos/motor";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import type { PerfilDePersona, Persona, TipoDePersona } from "@/permisos/tipos";

/**
 * Los dos permisos del proyecto del alta con vista previa (diseño del alta con vista previa, sección 16 y D28): `altas.ver` y
 * `altas.administrar`, de plataforma y no reservados (no mueven dinero: el cobro lo inicia quien paga). Las pruebas con personas de
 * verdad, armadas por las fábricas, están en `tests/integracion/permisos-de-altas.test.ts`.
 */

const LOS_DOS = ["altas.ver", "altas.administrar"] as const;

function perfil(tipo: TipoDePersona, permisos: readonly string[], clave: string | null = null): PerfilDePersona {
  return { id: null, tipo, clave, permisos };
}

function persona(sobre: Partial<Persona> = {}): Persona {
  return { id: 1, tipo: "clienta", alcance: "asignadas", clientas: [1], perfiles: [], ...sobre };
}

const dueno = () => persona({ id: 10, tipo: "axs", alcance: "todas", clientas: [], perfiles: [perfil("axs", [], CLAVE_DUENO_AXS)] });
const titular = () => persona({ id: 20, perfiles: [perfil("clienta", [], CLAVE_DUENA_CLIENTA)] });

describe("los permisos de altas", () => {
  it("el módulo trae los dos, y el catálogo los tiene", () => {
    expect(PERMISOS_ALTAS.map((permiso) => permiso.clave).sort()).toEqual([...LOS_DOS].sort());
    for (const clave of LOS_DOS) expect(CATALOGO.permisos.has(clave), clave).toBe(true);
  });

  it("cada uno tiene el nivel y lo requerido del diseño, y ninguno es reservado", () => {
    const esperado: ReadonlyArray<readonly [string, readonly string[]]> = [
      ["altas.ver", ["clientas.ver"]],
      ["altas.administrar", ["altas.ver", "clientas.crear"]],
    ];
    for (const [clave, requiere] of esperado) {
      const permiso = CATALOGO.permisos.get(clave);
      expect(permiso?.nivel, clave).toBe("plataforma");
      expect(permiso?.reservado, clave).toBe(false);
      expect([...(permiso?.requiere ?? [])].sort(), clave).toEqual([...requiere].sort());
      expect(CATALOGO.reservados(), clave).not.toContain(clave);
      expect(CATALOGO.delNivel("plataforma"), clave).toContain(clave);
      expect(CATALOGO.delNivel("clienta"), clave).not.toContain(clave);
    }
  });

  it("el Dueño de Axs tiene los dos", () => {
    for (const clave of LOS_DOS) expect(puede(dueno(), clave), clave).toBe(true);
  });

  it("la Titular y la Editora no tienen ninguno", () => {
    const editora = persona({ perfiles: [perfil("clienta", ["clientas.ver", "fotos.ver", "sitio.ver", "sitio.editar", "videos.ver"])] });
    for (const clave of LOS_DOS) {
      expect(puede(titular(), clave), clave).toBe(false);
      expect(puede(editora, clave), clave).toBe(false);
    }
    expect(LOS_DOS.filter((clave) => permisosEfectivos(titular()).has(clave))).toEqual([]);
  });

  it("una persona de cliente con un perfil que lista altas.ver no lo tiene (nivel)", () => {
    const gestora = persona({ perfiles: [perfil("clienta", ["altas.ver", "altas.administrar"])] });
    for (const clave of LOS_DOS) expect(puede(gestora, clave), clave).toBe(false);
    // Las claves de plataforma se descartan antes de sumar lo requerido: tampoco recibe clientas.crear por ellas.
    expect(puede(gestora, "clientas.crear")).toBe(false);
  });

  it("una persona de Axs con una lista de clientes (sin alcance todas) no tiene ninguno", () => {
    const atiende = persona({ id: 50, tipo: "axs", alcance: "asignadas", clientas: [1], perfiles: [perfil("axs", ["altas.administrar"])] });
    for (const clave of LOS_DOS) expect(puede(atiende, clave), clave).toBe(false);
  });

  it("altas.administrar trae altas.ver, clientas.ver y clientas.crear, y altas.ver trae solo clientas.ver", () => {
    expect(completarPermisos(["altas.administrar"])).toEqual(["altas.administrar", "altas.ver", "clientas.crear", "clientas.ver"]);
    expect(completarPermisos(["altas.ver"])).toEqual(["altas.ver", "clientas.ver"]);
  });

  it("quien tiene altas.ver no tiene altas.administrar", () => {
    const quienMira = persona({ id: 40, tipo: "axs", alcance: "todas", clientas: [], perfiles: [perfil("axs", ["altas.ver"])] });
    expect(puede(quienMira, "altas.ver")).toBe(true);
    expect(puede(quienMira, "clientas.ver")).toBe(true);
    expect(puede(quienMira, "altas.administrar")).toBe(false);
    expect(puede(quienMira, "clientas.crear")).toBe(false);
  });

  it("no son reservados: quien edita perfiles de Axs sin ser dueño reparte un perfil con altas.administrar", () => {
    const conAltas = perfil("axs", ["altas.administrar"]);
    const gestor = persona({
      id: 60,
      tipo: "axs",
      alcance: "todas",
      clientas: [],
      perfiles: [perfil("axs", ["clientas.ver", "clientas.crear", "altas.ver", "altas.administrar", "personas.ver", "personas.editar", "perfiles.ver", "personas.asignarPerfiles"])],
    });
    expect(tieneReservados(conAltas)).toBe(false);
    expect(puedeRepartir(gestor, conAltas, [])).toBe(true);
  });
});
