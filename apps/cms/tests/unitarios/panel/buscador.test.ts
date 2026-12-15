import { describe, expect, it } from "vitest";
import { comandosDelBuscador, filtrarComandos, type Comando } from "@/panel/buscador";
import { itemsDelMenu, type ContextoDelMenu } from "@/panel/menu";
import type { Espacio } from "@/panel/eleccionDelEspacio";
import type { Persona, TipoDePersona } from "@/permisos/tipos";

/** El ⌘K ofrece lo que ofrece el menú, más subir archivos, restablecer y cambiar de espacio. */

const AXS: Espacio = { tipo: "axs" };
const SABRINA: Espacio = { tipo: "clienta", clienta: 1 };
const OTRA: Espacio = { tipo: "clienta", clienta: 2 };

const ESPACIOS = [
  { espacio: AXS, nombre: "Axs" },
  { espacio: SABRINA, nombre: "Sabrina Báez" },
  { espacio: OTRA, nombre: "Lúa Hogar" },
];

function persona(tipo: TipoDePersona, permisos: readonly string[]): Persona {
  return {
    id: 1,
    tipo,
    alcance: tipo === "axs" ? "todas" : "asignadas",
    clientas: tipo === "axs" ? [] : [1],
    perfiles: [{ id: null, tipo, clave: null, permisos }],
  };
}

const EN_SABRINA: ContextoDelMenu = {
  espacio: SABRINA,
  rutaDelSitio: "/admin/globals/sitio-sabrina",
  urlDelSitio: "https://sabrina.example.com",
};
const EN_AXS: ContextoDelMenu = { espacio: AXS, rutaDelSitio: null, urlDelSitio: null };

const PERMISOS_DE_CLIENTA = ["sitio.ver", "fotos.ver", "personas.ver"];

function comandosDe(quien: Persona, contexto: ContextoDelMenu, espacios = ESPACIOS): Comando[] {
  const items = itemsDelMenu(quien, contexto);
  return comandosDelBuscador(items, espacios, contexto.espacio ?? AXS);
}

function etiquetas(comandos: readonly Comando[]): string[] {
  return comandos.map((comando) => comando.etiqueta);
}

describe("comandosDelBuscador", () => {
  it("ofrece lo mismo que el menú, más subir y cambiar de espacio", () => {
    const comandos = comandosDe(persona("axs", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(comandos).toEqual([
      { etiqueta: "Resumen", icono: "house", tipo: "Ir a", destino: { ruta: "/admin" } },
      { etiqueta: "Sitio", icono: "browser", tipo: "Ir a", destino: { ruta: "/admin/globals/sitio-sabrina" } },
      { etiqueta: "Fotos y videos", icono: "images-square", tipo: "Ir a", destino: { ruta: "/admin/fotos-y-videos" } },
      { etiqueta: "Equipo", icono: "users", tipo: "Ir a", destino: { ruta: "/admin/equipo" } },
      { etiqueta: "Subir fotos o videos", icono: "upload-simple", tipo: "Acción", destino: { ruta: "/admin/fotos-y-videos" } },
      { etiqueta: "Restablecer una contraseña", icono: "key", tipo: "Acción", destino: { ruta: "/admin/equipo" } },
      { etiqueta: "Ir al espacio de Lúa Hogar", icono: "storefront", tipo: "Clienta", destino: { espacio: OTRA } },
      { etiqueta: "Volver a Axs", icono: "house", tipo: "Espacio", destino: { espacio: AXS } },
    ]);
  });

  it("no ofrece ir a lo externo", () => {
    const comandos = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(etiquetas(comandos)).not.toContain("Ver el sitio");
  });

  it("sin Fotos y videos no ofrece subir", () => {
    const comandos = comandosDe(persona("clienta", ["personas.ver"]), EN_SABRINA);
    expect(etiquetas(comandos)).not.toContain("Subir fotos o videos");
  });

  it("restablecer va a Personas en el espacio Axs", () => {
    const comandos = comandosDe(persona("axs", ["personas.ver"]), EN_AXS);
    expect(comandos.find((comando) => comando.etiqueta === "Restablecer una contraseña")?.destino).toEqual({
      ruta: "/admin/personas",
    });
  });

  it("sin Personas ni Equipo no ofrece restablecer", () => {
    const comandos = comandosDe(persona("clienta", ["fotos.ver"]), EN_SABRINA);
    expect(etiquetas(comandos)).not.toContain("Restablecer una contraseña");
  });

  it("en el espacio de una clienta ofrece volver a Axs solo a quien es de Axs", () => {
    const deAxs = comandosDe(persona("axs", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(etiquetas(deAxs)).toContain("Volver a Axs");
    const deClienta = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA, [
      { espacio: SABRINA, nombre: "Sabrina Báez" },
    ]);
    expect(etiquetas(deClienta)).not.toContain("Volver a Axs");
  });

  it("en el espacio Axs no ofrece volver a Axs, y ofrece ir a cada clienta", () => {
    const comandos = comandosDe(persona("axs", ["personas.ver"]), EN_AXS);
    expect(etiquetas(comandos)).not.toContain("Volver a Axs");
    expect(comandos.filter((comando) => comando.tipo === "Clienta").map((comando) => comando.destino)).toEqual([
      { espacio: SABRINA },
      { espacio: OTRA },
    ]);
  });

  it("no ofrece ir al espacio en que ya está", () => {
    const comandos = comandosDe(persona("axs", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(etiquetas(comandos)).not.toContain("Ir al espacio de Sabrina Báez");
  });
});

describe("filtrarComandos", () => {
  const comandos = comandosDe(
    persona("axs", ["parametros.ver", "personas.ver", "clientas.ver"]),
    EN_AXS,
  );

  it("filtrar ignora mayúsculas y tildes", () => {
    expect(etiquetas(filtrarComandos(comandos, "parametros"))).toEqual(["Parámetros"]);
    expect(etiquetas(filtrarComandos(comandos, "PARÁMETROS"))).toEqual(["Parámetros"]);
    expect(etiquetas(filtrarComandos(comandos, "lua"))).toEqual(["Ir al espacio de Lúa Hogar"]);
  });

  it("sin texto devuelve todos", () => {
    expect(filtrarComandos(comandos, "")).toEqual(comandos);
    expect(filtrarComandos(comandos, "   ")).toEqual(comandos);
  });

  it("sin coincidencias, ninguno", () => {
    expect(filtrarComandos(comandos, "zzz")).toEqual([]);
  });
});
