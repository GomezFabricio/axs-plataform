import { describe, expect, it } from "vitest";
import { armarCatalogo, CATALOGO } from "@/permisos/catalogo";
import type { Permiso } from "@/permisos/tipos";

/** La tabla del diseño (sección 3): clave, nivel, lo que requiere y si es reservado. */
const TABLA: ReadonlyArray<readonly [string, "clienta" | "plataforma", readonly string[], boolean]> = [
  ["clientas.ver", "clienta", [], false],
  ["clientas.crear", "plataforma", ["clientas.ver"], false],
  ["clientas.editar", "plataforma", ["clientas.ver"], false],
  ["clientas.borrar", "plataforma", ["clientas.ver"], true],
  ["personas.ver", "clienta", [], false],
  ["personas.crear", "clienta", ["clientas.ver", "personas.ver"], false],
  ["personas.editar", "clienta", ["clientas.ver", "personas.ver"], false],
  ["personas.borrar", "clienta", ["personas.ver"], false],
  ["personas.asignarPerfiles", "clienta", ["perfiles.ver", "personas.editar"], true],
  ["perfiles.ver", "clienta", [], false],
  ["perfiles.crear", "plataforma", ["perfiles.ver"], true],
  ["perfiles.editar", "plataforma", ["perfiles.ver"], true],
  ["perfiles.borrar", "plataforma", ["perfiles.ver"], true],
  ["fotos.ver", "clienta", [], false],
  ["fotos.subir", "clienta", ["clientas.ver", "fotos.ver"], false],
  ["fotos.editar", "clienta", ["clientas.ver", "fotos.ver"], false],
  ["fotos.borrar", "clienta", ["fotos.ver"], false],
  ["videos.ver", "clienta", [], false],
  ["videos.subir", "clienta", ["clientas.ver", "videos.ver"], false],
  ["videos.editar", "clienta", ["clientas.ver", "videos.ver"], false],
  ["videos.borrar", "clienta", ["videos.ver"], false],
  ["sitio.ver", "clienta", [], false],
  ["sitio.editar", "clienta", ["fotos.ver", "sitio.ver", "videos.ver"], false],
  ["sitio.publicar", "clienta", ["sitio.editar"], false],
  ["productos.ver", "clienta", [], false],
  ["productos.editar", "clienta", ["fotos.ver", "productos.ver"], false],
  ["registro.ver", "plataforma", [], false],
  ["parametros.ver", "plataforma", [], false],
  ["parametros.editar", "plataforma", ["parametros.ver"], false],
  ["cobros.ver", "clienta", ["clientas.ver"], true],
  ["cobros.pagar", "clienta", ["cobros.ver"], true],
  ["cobros.darDeBaja", "clienta", ["cobros.ver"], true],
  ["cobros.administrar", "plataforma", ["clientas.ver", "cobros.ver"], true],
  ["cobros.confirmarTransferencias", "plataforma", ["cobros.administrar"], true],
  ["cobros.configurarCredenciales", "plataforma", ["cobros.administrar"], true],
  ["precios.editar", "plataforma", ["parametros.ver"], true],
  ["cupones.editar", "plataforma", ["parametros.ver"], true],
  ["altas.ver", "plataforma", ["clientas.ver"], false],
  ["altas.administrar", "plataforma", ["altas.ver", "clientas.crear"], false],
];

function permiso(clave: string, sobre: Partial<Permiso> = {}): Permiso {
  return {
    clave,
    etiqueta: `Etiqueta de ${clave}`,
    descripcion: `Descripcion de ${clave}`,
    nivel: "clienta",
    requiere: [],
    reservado: false,
    ...sobre,
  };
}

describe("CATALOGO", () => {
  it("tiene exactamente las claves de la tabla del diseño", () => {
    expect(CATALOGO.claves().sort()).toEqual(TABLA.map(([clave]) => clave).sort());
    expect(CATALOGO.claves()).toHaveLength(TABLA.length);
  });

  it("cada clave tiene el nivel del diseño", () => {
    expect(CATALOGO.delNivel("plataforma").sort()).toEqual(
      [
        "clientas.crear",
        "clientas.editar",
        "clientas.borrar",
        "perfiles.crear",
        "perfiles.editar",
        "perfiles.borrar",
        "registro.ver",
        "parametros.ver",
        "parametros.editar",
        "cobros.administrar",
        "cobros.confirmarTransferencias",
        "cobros.configurarCredenciales",
        "precios.editar",
        "cupones.editar",
        "altas.ver",
        "altas.administrar",
      ].sort(),
    );
    expect(CATALOGO.delNivel("clienta").sort()).toEqual(
      TABLA.filter(([, nivel]) => nivel === "clienta")
        .map(([clave]) => clave)
        .sort(),
    );
    expect(CATALOGO.delNivel("clienta")).toHaveLength(TABLA.filter(([, nivel]) => nivel === "clienta").length);
  });

  it("cada permiso requiere lo que dice la tabla", () => {
    for (const [clave, , requiere] of TABLA) {
      expect([...(CATALOGO.permisos.get(clave)?.requiere ?? [])].sort(), clave).toEqual([...requiere].sort());
    }
  });

  it("los permisos reservados son los del diseño", () => {
    expect(CATALOGO.reservados().sort()).toEqual([
      "clientas.borrar",
      "cobros.administrar",
      "cobros.configurarCredenciales",
      "cobros.confirmarTransferencias",
      "cobros.darDeBaja",
      "cobros.pagar",
      "cobros.ver",
      "cupones.editar",
      "perfiles.borrar",
      "perfiles.crear",
      "perfiles.editar",
      "personas.asignarPerfiles",
      "precios.editar",
    ]);
    const noReservados = TABLA.filter(([, , , reservado]) => !reservado);
    expect(noReservados).toHaveLength(TABLA.length - CATALOGO.reservados().length);
    for (const [clave] of noReservados) {
      expect(CATALOGO.permisos.get(clave)?.reservado, clave).toBe(false);
    }
  });

  it("cada permiso reservado lo dice en su etiqueta", () => {
    for (const p of CATALOGO.permisos.values()) {
      expect(p.etiqueta.endsWith(" (reservado)"), p.clave).toBe(p.reservado);
    }
  });

  it("cada permiso tiene etiqueta y descripción, sin em-dash", () => {
    for (const p of CATALOGO.permisos.values()) {
      expect(p.etiqueta.trim().length, p.clave).toBeGreaterThan(0);
      expect(p.descripcion.trim().length, p.clave).toBeGreaterThan(0);
      expect(p.etiqueta, p.clave).not.toContain("—");
      expect(p.descripcion, p.clave).not.toContain("—");
    }
  });
});

describe("armarCatalogo", () => {
  it("falla al armarse con dos permisos de la misma clave", () => {
    expect(() =>
      armarCatalogo([[permiso("fotos.subir")], [permiso("fotos.subir")]]),
    ).toThrow(/Permiso duplicado: fotos\.subir/);
  });

  it("falla al armarse con un requiere que no existe", () => {
    expect(() =>
      armarCatalogo([[permiso("fotos.ver"), permiso("fotos.subir", { requiere: ["fotos.verr"] })]]),
    ).toThrow(/fotos\.subir requiere fotos\.verr, que no existe/);
  });

  it("falla si un permiso de nivel clienta requiere uno de plataforma", () => {
    expect(() =>
      armarCatalogo([
        [
          permiso("registro.ver", { nivel: "plataforma" }),
          permiso("fotos.ver", { requiere: ["registro.ver"] }),
        ],
      ]),
    ).toThrow(/fotos\.ver es de nivel clienta y requiere registro\.ver, que es de nivel plataforma/);
  });

  it("permite que uno de plataforma requiera uno de nivel clienta", () => {
    const catalogo = armarCatalogo([
      [permiso("fotos.ver"), permiso("registro.ver", { nivel: "plataforma", requiere: ["fotos.ver"] })],
    ]);
    expect(catalogo.claves().sort()).toEqual(["fotos.ver", "registro.ver"]);
  });
});
