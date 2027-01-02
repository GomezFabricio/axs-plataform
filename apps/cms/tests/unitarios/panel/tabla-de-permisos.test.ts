import { describe, expect, it } from "vitest";
import { armarCatalogo, CATALOGO } from "@/permisos/catalogo";
import type { Permiso } from "@/permisos/tipos";
import {
  alCambiarCasilla,
  alDesmarcar,
  alMarcar,
  clavesQueMuestra,
  columnasDe,
  COLUMNAS,
  conLoDelTipo,
  contieneReservadas,
  podarAlCambiarElTipo,
  tablaDePermisos,
  type FilaDePermisos,
} from "@/panel/tablaDePermisos";

/**
 * La tabla de permisos del editor de perfiles como datos: módulos en filas, acciones en columnas.
 * Es presentación: el servidor completa y juzga los permisos como siempre.
 */

function clavesDeLaTabla(filas: readonly FilaDePermisos[]): string[] {
  return filas.flatMap((fila) => Object.values(fila.celdas).map((celda) => celda.clave));
}

describe("tabla de permisos de un perfil", () => {
  it("cada clave del catálogo ocupa exactamente una celda de la tabla de Axs", () => {
    const enLaTabla = clavesDeLaTabla(tablaDePermisos("axs"));
    expect([...enLaTabla].sort()).toEqual(CATALOGO.claves().sort());
  });

  it("el editor de perfiles muestra la fila Productos con sus dos permisos", () => {
    for (const tipo of ["clienta", "axs"] as const) {
      const filas = tablaDePermisos(tipo);
      const productos = filas.find((fila) => fila.modulo === "productos");
      expect(productos?.nombre, tipo).toBe("Productos");
      expect(productos?.celdas.ver?.clave, tipo).toBe("productos.ver");
      expect(productos?.celdas.editar?.clave, tipo).toBe("productos.editar");
      expect(Object.keys(productos?.celdas ?? {}).sort(), tipo).toEqual(["editar", "ver"]);
      // Junto al contenido del sitio, que es lo que los muestra.
      expect(filas.map((fila) => fila.modulo).indexOf("productos"), tipo).toBe(filas.map((fila) => fila.modulo).indexOf("sitio") + 1);
    }
  });

  it("el editor de perfiles muestra Cobros, Precios y Cupones con sus ocho permisos", () => {
    const filaDe = (filas: readonly FilaDePermisos[], modulo: string) => filas.find((fila) => fila.modulo === modulo);
    const claves = (fila: FilaDePermisos | undefined) => Object.fromEntries(Object.entries(fila?.celdas ?? {}).map(([columna, celda]) => [columna, celda.clave]));

    const deAxs = tablaDePermisos("axs");
    expect(filaDe(deAxs, "cobros")?.nombre).toBe("Cobros");
    expect(claves(filaDe(deAxs, "cobros"))).toEqual({
      ver: "cobros.ver",
      pagar: "cobros.pagar",
      darDeBaja: "cobros.darDeBaja",
      administrar: "cobros.administrar",
      confirmarTransferencias: "cobros.confirmarTransferencias",
      configurarCredenciales: "cobros.configurarCredenciales",
    });
    expect(filaDe(deAxs, "precios")?.nombre).toBe("Precios");
    expect(claves(filaDe(deAxs, "precios"))).toEqual({ editar: "precios.editar" });
    expect(filaDe(deAxs, "cupones")?.nombre).toBe("Cupones");
    expect(claves(filaDe(deAxs, "cupones"))).toEqual({ editar: "cupones.editar" });

    // Un perfil de cliente ve solo los tres de su nivel: Precios y Cupones no tienen nada que mostrarle.
    const deClienta = tablaDePermisos("clienta");
    expect(claves(filaDe(deClienta, "cobros"))).toEqual({ ver: "cobros.ver", pagar: "cobros.pagar", darDeBaja: "cobros.darDeBaja" });
    expect(filaDe(deClienta, "precios")).toBeUndefined();
    expect(filaDe(deClienta, "cupones")).toBeUndefined();
  });

  it("el editor de perfiles muestra la fila Altas con Ver y Administrar, solo a un perfil de Axs", () => {
    const filaDe = (filas: readonly FilaDePermisos[], modulo: string) => filas.find((fila) => fila.modulo === modulo);

    const altas = filaDe(tablaDePermisos("axs"), "altas");
    expect(altas?.nombre).toBe("Altas");
    expect(Object.fromEntries(Object.entries(altas?.celdas ?? {}).map(([columna, celda]) => [columna, celda.clave]))).toEqual({
      ver: "altas.ver",
      administrar: "altas.administrar",
    });
    expect(Object.values(altas?.celdas ?? {}).map((celda) => celda.reservado)).toEqual([false, false]);
    // Las dos son de plataforma: un perfil de cliente no tiene nada que mostrar en esa fila.
    expect(filaDe(tablaDePermisos("clienta"), "altas")).toBeUndefined();
  });

  it("las columnas propias de cobros las usa solo la fila Cobros, y «Administrar» también la fila Altas", () => {
    const filas = tablaDePermisos("axs");
    for (const columna of ["pagar", "darDeBaja", "confirmarTransferencias", "configurarCredenciales"] as const) {
      expect(filas.filter((fila) => fila.celdas[columna]).map((fila) => fila.modulo), columna).toEqual(["cobros"]);
    }
    expect(filas.filter((fila) => fila.celdas.administrar).map((fila) => fila.modulo)).toEqual(["altas", "cobros"]);
  });

  it("un perfil de clienta no muestra las columnas que ninguna fila suya usa, y uno de Axs las muestra todas", () => {
    // «Administrar» y «Confirmar transferencias» son de plataforma: en un perfil de clienta quedarían vacías de arriba abajo.
    expect(columnasDe("clienta").map(({ columna }) => columna)).toEqual(["ver", "crear", "editar", "publicar", "borrar", "asignar", "pagar", "darDeBaja"]);
    expect(columnasDe("axs")).toEqual(COLUMNAS);
    for (const tipo of ["clienta", "axs"] as const) {
      const usadas = new Set(tablaDePermisos(tipo).flatMap((fila) => Object.keys(fila.celdas)));
      expect(columnasDe(tipo).every(({ columna }) => usadas.has(columna)), tipo).toBe(true);
    }
  });

  it("un perfil de tipo clienta no muestra claves de plataforma", () => {
    const filas = tablaDePermisos("clienta");
    expect([...clavesDeLaTabla(filas)].sort()).toEqual(CATALOGO.delNivel("clienta").sort());
    expect(filas.every((fila) => Object.keys(fila.celdas).length > 0)).toBe(true);
    const modulos = filas.map((fila) => fila.modulo);
    expect(modulos).not.toContain("registro");
    expect(modulos).not.toContain("parametros");
  });

  it("las celdas reservadas llevan la marca, y solo esas", () => {
    const celdas = tablaDePermisos("axs").flatMap((fila) => Object.values(fila.celdas));
    const marcadas = celdas.filter((celda) => celda.reservado).map((celda) => celda.clave);
    expect([...marcadas].sort()).toEqual(CATALOGO.reservados().sort());
  });

  it("subir cae en la columna Crear y asignar perfiles en la columna Asignar", () => {
    const filas = tablaDePermisos("axs");
    const fotos = filas.find((fila) => fila.modulo === "fotos");
    const personas = filas.find((fila) => fila.modulo === "personas");
    expect(fotos?.celdas.crear?.clave).toBe("fotos.subir");
    expect(fotos?.celdas.ver?.clave).toBe("fotos.ver");
    expect(personas?.celdas.asignar?.clave).toBe("personas.asignarPerfiles");
    expect(COLUMNAS.map((columna) => columna.etiqueta)).toEqual([
      "Ver",
      "Crear",
      "Editar",
      "Publicar",
      "Borrar",
      "Asignar",
      "Pagar",
      "Dar de baja",
      "Administrar",
      "Confirmar transferencias",
      "Configurar credenciales",
    ]);
  });

  it("publicar el sitio tiene su columna y aparece en la fila del contenido del sitio, y solo en esa", () => {
    const filas = tablaDePermisos("clienta");
    const sitio = filas.find((fila) => fila.modulo === "sitio");
    expect(sitio?.celdas.publicar?.clave).toBe("sitio.publicar");
    expect(filas.filter((fila) => fila.celdas.publicar).map((fila) => fila.modulo)).toEqual(["sitio"]);
  });

  it("marcar subir fotos marca ver fotos y ver clientas", () => {
    expect(alMarcar([], "fotos.subir")).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
  });

  it("desmarcar ver fotos desmarca subir, editar y borrar fotos, y editar el sitio", () => {
    const marcadas = ["clientas.ver", "fotos.ver", "fotos.subir", "fotos.editar", "fotos.borrar", "videos.ver", "sitio.ver", "sitio.editar"];
    expect(alDesmarcar(marcadas, "fotos.ver")).toEqual(["clientas.ver", "sitio.ver", "videos.ver"]);
  });

  it("desmarcar algo que no estaba no cambia nada", () => {
    const marcadas = ["clientas.ver", "fotos.ver"];
    expect(alDesmarcar(marcadas, "videos.ver")).toEqual(marcadas);
  });

  it("desmarcar una acción desmarca lo que depende de lo que depende de ella", () => {
    const permiso = (clave: string, requiere: string[]): Permiso => ({
      clave,
      etiqueta: clave,
      descripcion: clave,
      nivel: "clienta",
      requiere,
      reservado: false,
    });
    // Los que dependen van listados antes que de lo que dependen: un solo recorrido no alcanza.
    const encadenado = armarCatalogo([[permiso("c.ver", ["b.ver"]), permiso("b.ver", ["a.ver"]), permiso("a.ver", [])]]);
    expect(alDesmarcar(["a.ver", "b.ver", "c.ver"], "a.ver", encadenado)).toEqual([]);
    expect(alDesmarcar(["a.ver", "b.ver", "c.ver"], "b.ver", encadenado)).toEqual(["a.ver"]);
  });

  it("alDesmarcar devuelve siempre un conjunto cerrado: con una entrada sin cerrar suma lo que falta, como el servidor al guardar", () => {
    expect(alDesmarcar(["fotos.subir"], "videos.ver")).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
  });

  it("una tabla de tipo clienta muestra las claves de nivel clienta y una de tipo axs, todas", () => {
    expect([...clavesQueMuestra("clienta")].sort()).toEqual(CATALOGO.delNivel("clienta").sort());
    expect([...clavesQueMuestra("axs")].sort()).toEqual(CATALOGO.claves().sort());
  });

  it("al pasar de axs a clienta se descartan las claves que la tabla de clienta no muestra", () => {
    const marcadas = ["clientas.ver", "fotos.ver", "parametros.ver", "perfiles.crear", "perfiles.ver"];
    expect(conLoDelTipo(marcadas, "clienta")).toEqual(["clientas.ver", "fotos.ver", "perfiles.ver"]);
    expect(conLoDelTipo(marcadas, "axs")).toEqual(marcadas);
  });

  it("tocar una casilla la marca con lo que necesita, y soltarla la desmarca con lo que la necesita", () => {
    expect(alCambiarCasilla([], "fotos.subir", true)).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
    expect(alCambiarCasilla(["clientas.ver", "fotos.subir", "fotos.ver"], "fotos.ver", false)).toEqual(["clientas.ver"]);
  });

  it("al cambiar el tipo se poda lo que la tabla nueva no muestra, y si no hay nada que podar devuelve la misma lista", () => {
    const marcadas = ["clientas.ver", "parametros.ver", "perfiles.crear", "perfiles.ver"];

    expect(podarAlCambiarElTipo(marcadas, "clienta", false)).toEqual(["clientas.ver", "perfiles.ver"]);
    expect(podarAlCambiarElTipo(marcadas, "axs", false)).toBe(marcadas);
  });

  it("sin tipo, o en solo lectura, no se poda nada", () => {
    const marcadas = ["clientas.ver", "parametros.ver", "no.existe"];

    expect(podarAlCambiarElTipo(marcadas, undefined, false)).toBe(marcadas);
    expect(podarAlCambiarElTipo(marcadas, "clienta", true)).toBe(marcadas);
  });

  it("una lista con una clave reservada contiene reservadas, y una sin ellas o con claves desconocidas, no", () => {
    expect(contieneReservadas(["fotos.ver", "perfiles.crear"])).toBe(true);
    expect(contieneReservadas(["fotos.ver", "personas.ver"])).toBe(false);
    expect(contieneReservadas(["fotos.ver", "no.existe"])).toBe(false);
    expect(contieneReservadas([])).toBe(false);
  });
});
