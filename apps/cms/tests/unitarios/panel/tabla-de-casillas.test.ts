import { createElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TablaDeCasillas } from "@/panel/campos/TablaDeCasillas";
import type { PropsDeLaTabla } from "@/panel/campos/TablaDeCasillas";
import { CATALOGO } from "@/permisos/catalogo";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * La tabla de casillas del editor de perfiles, sin navegador: lo que dibuja para cada tipo, cómo se
 * nombra cada casilla, qué queda deshabilitado y qué le avisa a quien no puede repartir un permiso
 * reservado. Quien decide qué se guarda es el servidor (los hooks de `perfiles`); esto solo presenta.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.permisos;

function propiedades(cambios: Partial<PropsDeLaTabla> = {}): PropsDeLaTabla {
  return { tipo: "axs", marcadas: [], puedeReservados: true, soloLectura: false, protegido: false, alCambiar: () => {}, ...cambios };
}

const html = (cambios?: Partial<PropsDeLaTabla>): string => renderToStaticMarkup(createElement(TablaDeCasillas, propiedades(cambios)));

/** Las etiquetas `<input ...>` de la tabla, de a una. */
const casillas = (marcado: string): string[] => marcado.match(/<input[^>]*>/g) ?? [];
const nombreDe = (casilla: string): string => /aria-label="([^"]*)"/.exec(casilla)?.[1] ?? "";
const casillaDe = (marcado: string, nombre: string): string => {
  const casilla = casillas(marcado).find((candidata) => nombreDe(candidata) === nombre);
  if (!casilla) throw new Error(`No hay una casilla llamada «${nombre}»`);
  return casilla;
};

/** Todos los elementos del árbol, en orden: se recorre la salida de la función sin dibujarla. */
function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

describe("TablaDeCasillas", () => {
  it("sin tipo todavía pide elegirlo antes y no dibuja ninguna casilla", () => {
    const marcado = html({ tipo: undefined });

    expect(marcado).toContain(TEXTOS.sinTipo);
    expect(marcado).not.toContain(TEXTOS.aviso);
    expect(marcado).not.toContain("<table");
    expect(casillas(marcado)).toEqual([]);
  });

  it("dibuja los módulos en filas y las acciones en columnas, con encabezados de fila y de columna", () => {
    const marcado = html();

    const columnas = (marcado.match(/<th scope="col">[^<]*<\/th>/g) ?? []).map((th) => th.replace(/<[^>]*>/g, ""));
    const filas = (marcado.match(/<th scope="row">[^<]*<\/th>/g) ?? []).map((th) => th.replace(/<[^>]*>/g, ""));
    expect(columnas).toEqual([
      "Módulo",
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
    expect(filas).toEqual([
      "Contenido del sitio",
      "Productos",
      "Fotos",
      "Videos",
      "Personas",
      "Clientes",
      "Altas",
      "Perfiles",
      "Registro de cambios",
      "Parámetros",
      "Cobros",
      "Precios",
      "Cupones",
    ]);
  });

  it("un perfil de clienta dibuja solo las columnas que usa, sin las de plataforma vacías", () => {
    const marcado = html({ tipo: "clienta" });

    const columnas = (marcado.match(/<th scope="col">[^<]*<\/th>/g) ?? []).map((th) => th.replace(/<[^>]*>/g, ""));
    expect(columnas).toEqual(["Módulo", "Ver", "Crear", "Editar", "Publicar", "Borrar", "Asignar", "Pagar", "Dar de baja"]);
    // Cada fila tiene una celda por columna: ninguna queda corrida.
    const filas = marcado.match(/<tr>[\s\S]*?<\/tr>/g) ?? [];
    expect(filas.length).toBeGreaterThan(1);
    for (const fila of filas) expect((fila.match(/<t[hd][ >]/g) ?? []).length).toBe(columnas.length);
  });

  it("cada permiso del catálogo tiene una casilla, y cada una se llama «<acción>: <módulo>»", () => {
    const nombres = casillas(html()).map(nombreDe);

    expect(nombres).toHaveLength(CATALOGO.claves().length);
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(nombres).toContain("Crear: Fotos");
    expect(nombres).toContain("Ver: Contenido del sitio");
    expect(nombres).toContain("Asignar: Personas (reservado)");
  });

  it("las casillas reservadas lo dicen en su nombre y llevan un candado, y solo ellas", () => {
    const marcado = html();

    const conCandado = (marcado.match(/<label[^>]*>.*?<\/label>/g) ?? []).filter((celda) => celda.includes("ph-lock-simple"));
    expect(conCandado).toHaveLength(CATALOGO.reservados().length);
    for (const celda of conCandado) {
      expect(celda).toMatch(/aria-label="[^"]*\(reservado\)"/);
      expect(celda).toMatch(/<i aria-hidden="true" class="ph ph-lock-simple[^"]*"><\/i>/);
    }
    expect(casillas(marcado).filter((casilla) => nombreDe(casilla).endsWith("(reservado)"))).toHaveLength(CATALOGO.reservados().length);
  });

  it("marca las casillas de los permisos que tiene el perfil y ninguna más", () => {
    const marcado = html({ marcadas: ["clientas.ver", "fotos.ver", "fotos.subir"] });

    const tildadas = casillas(marcado).filter((casilla) => casilla.includes("checked")).map(nombreDe);
    expect(tildadas.sort()).toEqual(["Crear: Fotos", "Ver: Clientes", "Ver: Fotos"]);
  });

  it("quien no puede repartir reservados las ve deshabilitadas y con el motivo para un lector de pantalla", () => {
    const marcado = html({ puedeReservados: false });

    const reservadas = casillas(marcado).filter((casilla) => nombreDe(casilla).endsWith("(reservado)"));
    expect(reservadas).toHaveLength(CATALOGO.reservados().length);
    const idDelMotivo = /aria-describedby="([^"]+)"/.exec(reservadas[0] ?? "")?.[1];
    expect(idDelMotivo).toBeDefined();
    for (const casilla of reservadas) {
      expect(casilla).toContain("disabled");
      expect(casilla).toContain(`aria-describedby="${idDelMotivo}"`);
    }
    expect(marcado).toMatch(new RegExp(`<[a-z]+ [^>]*id="${idDelMotivo}"[^>]*>${TEXTOS.soloElDueno}<`));
    expect(casillaDe(marcado, "Ver: Fotos")).not.toContain("disabled");
    expect(casillaDe(marcado, "Ver: Fotos")).not.toContain("aria-describedby");
  });

  it("quien puede repartir reservados no tiene ninguna casilla deshabilitada ni motivo que leer", () => {
    const marcado = html({ puedeReservados: true });

    expect(casillas(marcado).filter((casilla) => casilla.includes("disabled"))).toEqual([]);
    expect(marcado).not.toContain(TEXTOS.soloElDueno);
  });

  it("en solo lectura ninguna casilla se puede tocar", () => {
    const marcado = html({ soloLectura: true });

    expect(casillas(marcado).every((casilla) => casilla.includes("disabled"))).toBe(true);
  });

  it("un perfil protegido dice que no se edita y se ve con todo lo de su tipo marcado", () => {
    const marcado = html({ protegido: true, soloLectura: true, tipo: "clienta", marcadas: [] });

    expect(marcado).toContain(TEXTOS.protegido);
    expect(casillas(marcado).length).toBeGreaterThan(0);
    expect(casillas(marcado).every((casilla) => casilla.includes("checked") && casilla.includes("disabled"))).toBe(true);
  });

  it("un perfil con reservados que quien mira no puede cambiar lo dice con texto visible, con todas las casillas deshabilitadas", () => {
    const marcado = html({ puedeReservados: false, soloLectura: true, bloqueadoPorReservados: true, marcadas: ["perfiles.crear", "perfiles.ver"] });

    expect(marcado).toMatch(new RegExp(`<p class="axs-permisos__nota">${TEXTOS.bloqueadoPorReservados}</p>`));
    expect(casillas(marcado).every((casilla) => casilla.includes("disabled"))).toBe(true);
    expect(html()).not.toContain(TEXTOS.bloqueadoPorReservados);
    expect(html({ protegido: true, soloLectura: true })).not.toContain(TEXTOS.bloqueadoPorReservados);
  });

  it("el aviso de la maqueta va debajo de la tabla, con su candado", () => {
    const marcado = html();

    expect(marcado).toContain(TEXTOS.aviso);
    expect(marcado.indexOf(TEXTOS.aviso)).toBeGreaterThan(marcado.indexOf("</table>"));
  });

  it("la tabla se desliza de costado en una pantalla angosta: su región se alcanza con el teclado y tiene nombre", () => {
    const marcado = html();

    expect(marcado).toMatch(/<div[^>]*role="region"[^>]*>/);
    const region = /<div[^>]*role="region"[^>]*>/.exec(marcado)?.[0] ?? "";
    expect(region).toContain('tabindex="0"');
    expect(region).toContain(`aria-label="${TEXTOS.tablaEtiqueta}"`);
  });

  it("un perfil de clienta no muestra los módulos de plataforma, y Perfiles solo tiene «Ver»", () => {
    const marcado = html({ tipo: "clienta" });

    expect(marcado).not.toContain("Registro de cambios");
    expect(marcado).not.toContain("Parámetros");
    const nombres = casillas(marcado).map(nombreDe);
    expect(nombres.filter((nombre) => nombre.endsWith(": Perfiles"))).toEqual(["Ver: Perfiles"]);
  });

  it("un error del servidor sobre el campo se anuncia", () => {
    const marcado = html({ error: "Un perfil de tipo cliente solo puede tener permisos de nivel cliente." });

    expect(marcado).toMatch(/<p[^>]*role="alert"[^>]*>Un perfil de tipo cliente solo puede tener permisos de nivel cliente\.<\/p>/);
    expect(html()).not.toContain('role="alert"');
  });

  it("al tocar una casilla avisa qué clave cambió y si quedó marcada", () => {
    const alCambiar = vi.fn();
    const arbol = TablaDeCasillas(propiedades({ alCambiar }));

    const casilla = elementos(arbol).find((elemento) => elemento.type === "input" && elemento.props["aria-label"] === "Crear: Fotos");
    expect(casilla).toBeDefined();
    (casilla?.props["onChange"] as (evento: { target: { checked: boolean } }) => void)({ target: { checked: true } });
    expect(alCambiar).toHaveBeenCalledExactlyOnceWith("fotos.subir", true);
  });
});
