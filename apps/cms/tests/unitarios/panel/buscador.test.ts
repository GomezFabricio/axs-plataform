import { describe, expect, it } from "vitest";
import { accionesDelBuscador, comandosDelBuscador, filtrarComandos, type AccionesDelBuscador, type Comando } from "@/panel/buscador";
import { itemsDelMenu, type ContextoDelMenu } from "@/panel/menu";
import type { Espacio } from "@/panel/eleccionDelEspacio";
import type { Persona, TipoDePersona } from "@/permisos/tipos";

/** El ⌘K ofrece lo que ofrece el menú, más los atajos al editor del sitio, subir archivos, restablecer y cambiar de espacio. */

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
  rutaDelAdmin: "/admin",
  espacio: SABRINA,
  rutaDelSitio: "/admin/collections/sitios/7",
  urlDelSitio: "https://sabrina.example.com",
};
const EN_AXS: ContextoDelMenu = { rutaDelAdmin: "/admin", espacio: AXS, rutaDelSitio: null, urlDelSitio: null };

const PERMISOS_DE_CLIENTA = ["sitio.ver", "fotos.ver", "personas.ver"];

/** Con las dos acciones permitidas: los tests de cada acción las apagan una por una. */
const TODAS_LAS_ACCIONES: AccionesDelBuscador = { editarSitio: true, subirArchivos: true, restablecerClaves: true };

function comandosDe(
  quien: Persona,
  contexto: ContextoDelMenu,
  espacios = ESPACIOS,
  acciones: AccionesDelBuscador = TODAS_LAS_ACCIONES,
): Comando[] {
  const items = itemsDelMenu(quien, contexto);
  return comandosDelBuscador(items, espacios, contexto.espacio ?? AXS, acciones);
}

function etiquetas(comandos: readonly Comando[]): string[] {
  return comandos.map((comando) => comando.etiqueta);
}

describe("comandosDelBuscador", () => {
  it("ofrece lo mismo que el menú, más los atajos al sitio, subir y cambiar de espacio", () => {
    const comandos = comandosDe(persona("axs", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(comandos).toEqual([
      { etiqueta: "Resumen", icono: "house", tipo: "Ir a", destino: { ruta: "/admin" } },
      { etiqueta: "Sitio", icono: "browser", tipo: "Ir a", destino: { ruta: "/admin/collections/sitios/7" } },
      { etiqueta: "Fotos y videos", icono: "images-square", tipo: "Ir a", destino: { ruta: "/admin/fotos-y-videos" } },
      { etiqueta: "Equipo", icono: "users", tipo: "Ir a", destino: { ruta: "/admin/equipo" } },
      { etiqueta: "Cambiar la portada", icono: "image-square", tipo: "Acción", destino: { ruta: "/admin/collections/sitios/7?parte=secciones" } },
      { etiqueta: "Ordenar las secciones", icono: "arrows-down-up", tipo: "Acción", destino: { ruta: "/admin/collections/sitios/7?parte=secciones" } },
      { etiqueta: "Actualizar WhatsApp y enlaces", icono: "whatsapp-logo", tipo: "Acción", destino: { ruta: "/admin/collections/sitios/7?parte=contacto" } },
      { etiqueta: "Cambiar los colores", icono: "palette", tipo: "Acción", destino: { ruta: "/admin/collections/sitios/7?parte=colores" } },
      { etiqueta: "Subir fotos o videos", icono: "upload-simple", tipo: "Acción", destino: { ruta: "/admin/fotos-y-videos" } },
      { etiqueta: "Restablecer una contraseña", icono: "key", tipo: "Acción", destino: { ruta: "/admin/equipo" } },
      { etiqueta: "Ir al espacio de Lúa Hogar", icono: "storefront", tipo: "Cliente", destino: { espacio: OTRA } },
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
    expect(comandos.filter((comando) => comando.tipo === "Cliente").map((comando) => comando.destino)).toEqual([
      { espacio: SABRINA },
      { espacio: OTRA },
    ]);
  });

  it("no ofrece ir al espacio en que ya está", () => {
    const comandos = comandosDe(persona("axs", PERMISOS_DE_CLIENTA), EN_SABRINA);
    expect(etiquetas(comandos)).not.toContain("Ir al espacio de Sabrina Báez");
  });

  it("sin espacio actual ofrece ir a cada espacio que se le pasa, sin excluir ninguno", () => {
    const comandos = comandosDelBuscador([], ESPACIOS, null, TODAS_LAS_ACCIONES);
    expect(etiquetas(comandos)).toEqual(["Ir al espacio de Sabrina Báez", "Ir al espacio de Lúa Hogar", "Volver a Axs"]);
  });

  it("sin permiso de subir no ofrece «Subir fotos o videos», aunque vea Fotos y videos", () => {
    const comandos = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA, ESPACIOS, {
      ...TODAS_LAS_ACCIONES,
      subirArchivos: false,
    });
    expect(etiquetas(comandos)).toContain("Fotos y videos");
    expect(etiquetas(comandos)).not.toContain("Subir fotos o videos");
  });

  it("sin permiso de editar personas no ofrece «Restablecer una contraseña», aunque vea el equipo", () => {
    const comandos = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA, ESPACIOS, {
      ...TODAS_LAS_ACCIONES,
      restablecerClaves: false,
    });
    expect(etiquetas(comandos)).toContain("Mi equipo");
    expect(etiquetas(comandos)).not.toContain("Restablecer una contraseña");
  });
});

describe("los atajos al editor del sitio", () => {
  const ATAJOS = ["Cambiar la portada", "Ordenar las secciones", "Actualizar WhatsApp y enlaces", "Cambiar los colores"];

  it("sin permiso de editar el sitio no ofrece ninguno, aunque vea el sitio", () => {
    const comandos = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA, ESPACIOS, { ...TODAS_LAS_ACCIONES, editarSitio: false });

    expect(etiquetas(comandos)).toContain("Mi sitio");
    for (const atajo of ATAJOS) expect(etiquetas(comandos)).not.toContain(atajo);
  });

  it("sin el sitio en el menú (no lo ve o no tiene) no ofrece ninguno, aunque pueda editar", () => {
    const comandos = comandosDe(persona("clienta", ["fotos.ver"]), EN_SABRINA);

    for (const atajo of ATAJOS) expect(etiquetas(comandos)).not.toContain(atajo);
  });

  it("subir no se repite: queda solo «Subir fotos o videos»", () => {
    const comandos = comandosDe(persona("clienta", PERMISOS_DE_CLIENTA), EN_SABRINA);

    expect(etiquetas(comandos)).not.toContain("Subir fotos");
    expect(etiquetas(comandos).filter((etiqueta) => etiqueta === "Subir fotos o videos")).toHaveLength(1);
  });
});

describe("accionesDelBuscador", () => {
  it("editar el sitio se habilita con sitio.editar, no con sitio.ver", () => {
    expect(accionesDelBuscador(persona("clienta", ["sitio.editar"])).editarSitio).toBe(true);
    expect(accionesDelBuscador(persona("clienta", ["sitio.ver"])).editarSitio).toBe(false);
  });

  it("subir archivos se habilita con fotos.subir", () => {
    expect(accionesDelBuscador(persona("clienta", ["fotos.subir"])).subirArchivos).toBe(true);
  });

  it("subir archivos se habilita con videos.subir", () => {
    expect(accionesDelBuscador(persona("clienta", ["videos.subir"])).subirArchivos).toBe(true);
  });

  it("solo con ver fotos y videos no se sube", () => {
    expect(accionesDelBuscador(persona("clienta", ["fotos.ver", "videos.ver"])).subirArchivos).toBe(false);
  });

  it("restablecer contraseñas se habilita con personas.editar, no con personas.ver", () => {
    expect(accionesDelBuscador(persona("clienta", ["personas.editar"])).restablecerClaves).toBe(true);
    expect(accionesDelBuscador(persona("clienta", ["personas.ver"])).restablecerClaves).toBe(false);
  });

  it("una persona inactiva no tiene ninguna acción", () => {
    const sinClientas: Persona = { ...persona("clienta", ["sitio.editar", "fotos.subir", "personas.editar"]), clientas: [] };
    expect(accionesDelBuscador(sinClientas)).toEqual({ editarSitio: false, subirArchivos: false, restablecerClaves: false });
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
