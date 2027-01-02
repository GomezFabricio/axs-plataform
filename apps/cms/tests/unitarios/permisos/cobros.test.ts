import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/permisos/catalogo";
import { PERMISOS_COBROS } from "@/permisos/modulos/cobros";
import { completarPermisos, permisosEfectivos, puede, puedeRepartir, tieneReservados } from "@/permisos/motor";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import type { PerfilDePersona, Persona, TipoDePersona } from "@/permisos/tipos";

/**
 * Los ocho permisos del proyecto de cobros (diseño de suscripciones y cobros, sección 16, y D92 para las credenciales de Mercado
 * Pago), todos reservados: «lo de plata entra como reservado» (modelo de negocio, sección 3.1). Las pruebas con personas de verdad, armadas por las fábricas, están
 * en `tests/integracion/permisos-de-cobros.test.ts`.
 */

const DE_NIVEL_CLIENTA = ["cobros.ver", "cobros.pagar", "cobros.darDeBaja"];
const DE_NIVEL_PLATAFORMA = ["cobros.administrar", "cobros.confirmarTransferencias", "cobros.configurarCredenciales", "precios.editar", "cupones.editar"];
const LOS_OCHO = [...DE_NIVEL_CLIENTA, ...DE_NIVEL_PLATAFORMA];

function perfil(tipo: TipoDePersona, permisos: readonly string[], clave: string | null = null): PerfilDePersona {
  return { id: null, tipo, clave, permisos };
}

function persona(sobre: Partial<Persona> = {}): Persona {
  return { id: 1, tipo: "clienta", alcance: "asignadas", clientas: [1], perfiles: [], ...sobre };
}

const dueno = () => persona({ id: 10, tipo: "axs", alcance: "todas", clientas: [], perfiles: [perfil("axs", [], CLAVE_DUENO_AXS)] });
const titular = () => persona({ id: 20, perfiles: [perfil("clienta", [], CLAVE_DUENA_CLIENTA)] });

describe("los permisos de cobros", () => {
  it("el módulo trae los ocho, y el catálogo los tiene", () => {
    expect(PERMISOS_COBROS.map((permiso) => permiso.clave).sort()).toEqual([...LOS_OCHO].sort());
    for (const clave of LOS_OCHO) expect(CATALOGO.permisos.has(clave), clave).toBe(true);
  });

  it("los ocho permisos de cobros son reservados", () => {
    for (const clave of LOS_OCHO) expect(CATALOGO.permisos.get(clave)?.reservado, clave).toBe(true);
    for (const clave of LOS_OCHO) expect(CATALOGO.reservados(), clave).toContain(clave);
  });

  it("cada uno tiene el nivel y lo requerido del diseño", () => {
    const esperado: ReadonlyArray<readonly [string, "clienta" | "plataforma", readonly string[]]> = [
      ["cobros.ver", "clienta", ["clientas.ver"]],
      ["cobros.pagar", "clienta", ["cobros.ver"]],
      ["cobros.darDeBaja", "clienta", ["cobros.ver"]],
      ["cobros.administrar", "plataforma", ["clientas.ver", "cobros.ver"]],
      ["cobros.confirmarTransferencias", "plataforma", ["cobros.administrar"]],
      ["cobros.configurarCredenciales", "plataforma", ["cobros.administrar"]],
      ["precios.editar", "plataforma", ["parametros.ver"]],
      ["cupones.editar", "plataforma", ["parametros.ver"]],
    ];
    for (const [clave, nivel, requiere] of esperado) {
      const permiso = CATALOGO.permisos.get(clave);
      expect(permiso?.nivel, clave).toBe(nivel);
      expect([...(permiso?.requiere ?? [])].sort(), clave).toEqual([...requiere].sort());
    }
    expect(CATALOGO.delNivel("clienta")).toEqual(expect.arrayContaining(DE_NIVEL_CLIENTA));
    expect(CATALOGO.delNivel("plataforma")).toEqual(expect.arrayContaining(DE_NIVEL_PLATAFORMA));
  });

  it("la Titular tiene los tres de nivel cliente y ninguno de plataforma", () => {
    const propios = permisosEfectivos(titular());
    for (const clave of DE_NIVEL_CLIENTA) expect(propios.has(clave as never), clave).toBe(true);
    for (const clave of DE_NIVEL_PLATAFORMA) expect(propios.has(clave as never), clave).toBe(false);
  });

  it("la Editora no tiene ninguno", () => {
    const editora = persona({ perfiles: [perfil("clienta", ["clientas.ver", "fotos.ver", "sitio.ver", "sitio.editar", "videos.ver"])] });
    for (const clave of LOS_OCHO) expect(puede(editora, clave as never), clave).toBe(false);
  });

  it("el Dueño de Axs tiene los ocho", () => {
    for (const clave of LOS_OCHO) expect(puede(dueno(), clave as never), clave).toBe(true);
  });

  it("una persona de cliente con un perfil que lista cobros.administrar no lo tiene", () => {
    const gestora = persona({ perfiles: [perfil("clienta", ["cobros.administrar", "cobros.confirmarTransferencias", "precios.editar", "cupones.editar"])] });
    for (const clave of DE_NIVEL_PLATAFORMA) expect(puede(gestora, clave as never), clave).toBe(false);
    // Las claves de plataforma se descartan antes de sumar lo requerido: tampoco recibe cobros.ver por ellas.
    expect(puede(gestora, "cobros.ver")).toBe(false);
  });

  it("solo un dueño reparte un perfil con cobros.ver", () => {
    const conCobros = perfil("clienta", ["cobros.ver"]);
    const quienEdita = persona({ id: 30, perfiles: [perfil("clienta", ["clientas.ver", "personas.ver", "personas.editar", "perfiles.ver", "personas.asignarPerfiles"])] });

    expect(tieneReservados(conCobros)).toBe(true);
    expect(puedeRepartir(quienEdita, conCobros, [1])).toBe(false);
    expect(puedeRepartir(titular(), conCobros, [1])).toBe(true);
    expect(puedeRepartir(dueno(), conCobros, [1])).toBe(true);
    // La Titular reparte solo dentro de sus clientes.
    expect(puedeRepartir(titular(), conCobros, [2])).toBe(false);
  });

  it("quien tiene cobros.administrar tiene cobros.ver por lo requerido (D59)", () => {
    expect(completarPermisos(["cobros.administrar"])).toEqual(["clientas.ver", "cobros.administrar", "cobros.ver"]);
    const quienAdministra = persona({ id: 40, tipo: "axs", alcance: "todas", clientas: [], perfiles: [perfil("axs", ["cobros.administrar"])] });
    expect(puede(quienAdministra, "cobros.ver")).toBe(true);
    expect(puede(quienAdministra, "clientas.ver")).toBe(true);
    expect(puede(quienAdministra, "cobros.confirmarTransferencias")).toBe(false);
    // Las credenciales de Mercado Pago no vienen con administrar: hace falta el permiso propio (D92).
    expect(puede(quienAdministra, "cobros.configurarCredenciales")).toBe(false);
  });

  it("configurar las credenciales de Mercado Pago trae administrar y, con él, ver; la etiqueta es la de D92", () => {
    expect(completarPermisos(["cobros.configurarCredenciales"])).toEqual(["clientas.ver", "cobros.administrar", "cobros.configurarCredenciales", "cobros.ver"]);
    expect(CATALOGO.permisos.get("cobros.configurarCredenciales")?.etiqueta).toBe("Configurar las credenciales de Mercado Pago (reservado)");
  });

  it("confirmar transferencias trae administrar y, con él, ver", () => {
    expect(completarPermisos(["cobros.confirmarTransferencias"])).toEqual([
      "clientas.ver",
      "cobros.administrar",
      "cobros.confirmarTransferencias",
      "cobros.ver",
    ]);
  });

  it("precios y cupones piden ver los parámetros", () => {
    expect(completarPermisos(["precios.editar"])).toEqual(["parametros.ver", "precios.editar"]);
    expect(completarPermisos(["cupones.editar"])).toEqual(["cupones.editar", "parametros.ver"]);
  });
});
