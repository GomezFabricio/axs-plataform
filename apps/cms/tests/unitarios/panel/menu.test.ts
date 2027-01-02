import { describe, expect, it } from "vitest";
import { altoDeLaBarraDelMenu, altoDeLosDatosDelDocumento, idDelItemActual, itemsDelMenu, type ContextoDelMenu, type ItemDelMenu } from "@/panel/menu";
import type { Espacio } from "@/panel/eleccionDelEspacio";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "@/permisos/perfilesDuenos";
import type { Persona, PerfilDePersona, TipoDePersona } from "@/permisos/tipos";

/**
 * Qué ve cada persona en el menú lateral, según su espacio. Es presentación: el menú no da ni quita
 * acceso. Las personas se arman con listas de claves (o con las claves de los perfiles dueños).
 */

const AXS: Espacio = { tipo: "axs" };
const EN_LA_CLIENTA: Espacio = { tipo: "clienta", clienta: 1 };

function perfil(tipo: TipoDePersona, permisos: readonly string[], clave: string | null = null): PerfilDePersona {
  return { id: null, tipo, clave, permisos };
}

function deClienta(permisos: readonly string[], sobre: Partial<Persona> = {}): Persona {
  return { id: 1, tipo: "clienta", alcance: "asignadas", clientas: [1], perfiles: [perfil("clienta", permisos)], ...sobre };
}

function deAxs(permisos: readonly string[], sobre: Partial<Persona> = {}): Persona {
  return { id: 2, tipo: "axs", alcance: "todas", clientas: [], perfiles: [perfil("axs", permisos)], ...sobre };
}

const CONTEXTO_DE_CLIENTA: ContextoDelMenu = {
  rutaDelAdmin: "/admin",
  espacio: EN_LA_CLIENTA,
  rutaDelSitio: "/admin/collections/sitios/7",
  urlDelSitio: "https://sabrina.example.com",
};

const CONTEXTO_DE_AXS: ContextoDelMenu = { rutaDelAdmin: "/admin", espacio: AXS, rutaDelSitio: null, urlDelSitio: null };

const TODO_LO_DE_UNA_CLIENTA = ["sitio.ver", "fotos.ver", "videos.ver", "personas.ver"];

function etiquetas(items: readonly ItemDelMenu[]): string[] {
  return items.map((item) => item.etiqueta);
}

function ids(items: readonly ItemDelMenu[]): string[] {
  return items.map((item) => item.id);
}

describe("el menú en el espacio de una clienta", () => {
  it("con los permisos de ver sitio, productos, fotos, videos, personas y cobros, una persona de la clienta ve Inicio, Mi sitio, Primeros pasos, Productos, Fotos y videos, Mi equipo, Suscripción y Ver el sitio, en ese orden", () => {
    const persona = deClienta([], { perfiles: [perfil("clienta", [], CLAVE_DUENA_CLIENTA)] });
    const items = itemsDelMenu(persona, CONTEXTO_DE_CLIENTA);
    expect(items).toEqual([
      { id: "inicio", etiqueta: "Inicio", icono: "house", ruta: "/admin", grupo: null, externo: false },
      { id: "sitio", etiqueta: "Mi sitio", icono: "browser", ruta: "/admin/collections/sitios/7", grupo: null, externo: false },
      { id: "primerosPasos", etiqueta: "Primeros pasos", icono: "list-checks", ruta: "/admin/primeros-pasos", grupo: null, externo: false },
      { id: "productos", etiqueta: "Productos", icono: "package", ruta: "/admin/collections/productos", grupo: null, externo: false },
      { id: "archivos", etiqueta: "Fotos y videos", icono: "images-square", ruta: "/admin/fotos-y-videos", grupo: null, externo: false },
      { id: "equipo", etiqueta: "Mi equipo", icono: "users", ruta: "/admin/equipo", grupo: null, externo: false },
      { id: "suscripcion", etiqueta: "Suscripción", icono: "receipt", ruta: "/admin/suscripcion", grupo: null, externo: false },
      { id: "verSitio", etiqueta: "Ver el sitio", icono: "globe", ruta: "https://sabrina.example.com", grupo: null, externo: true },
    ]);
  });

  it("Productos pide productos.ver, y aparece aunque la clienta todavía no tenga sitio", () => {
    expect(ids(itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), CONTEXTO_DE_CLIENTA))).not.toContain("productos");
    const sinSitio: ContextoDelMenu = { ...CONTEXTO_DE_CLIENTA, rutaDelSitio: null };
    expect(etiquetas(itemsDelMenu(deClienta(["productos.ver"]), sinSitio))).toEqual(["Inicio", "Productos", "Ver el sitio"]);
    expect(etiquetas(itemsDelMenu(deAxs(["productos.ver"]), CONTEXTO_DE_CLIENTA))).toEqual(["Resumen", "Productos", "Ver el sitio"]);
    expect(ids(itemsDelMenu(deAxs(["productos.ver"]), CONTEXTO_DE_AXS))).not.toContain("productos");
  });

  it("Primeros pasos pide sitio.editar y un sitio donde editar: sin cualquiera de los dos, no está", () => {
    expect(ids(itemsDelMenu(deClienta(["sitio.ver", "sitio.editar"]), CONTEXTO_DE_CLIENTA))).toContain("primerosPasos");
    expect(ids(itemsDelMenu(deClienta(["sitio.ver"]), CONTEXTO_DE_CLIENTA))).not.toContain("primerosPasos");
    expect(ids(itemsDelMenu(deClienta(["sitio.ver", "sitio.editar"]), { ...CONTEXTO_DE_CLIENTA, rutaDelSitio: null }))).not.toContain("primerosPasos");
    // En el espacio Axs no hay sitio propio.
    expect(ids(itemsDelMenu(deAxs(["sitio.ver", "sitio.editar"]), CONTEXTO_DE_AXS))).not.toContain("primerosPasos");
  });

  it("sin personas.ver no ve Mi equipo", () => {
    const items = itemsDelMenu(deClienta(["sitio.ver", "fotos.ver", "videos.ver"]), CONTEXTO_DE_CLIENTA);
    expect(etiquetas(items)).toEqual(["Inicio", "Mi sitio", "Fotos y videos", "Ver el sitio"]);
  });

  it("sin sitio.ver no ve Mi sitio", () => {
    const items = itemsDelMenu(deClienta(["fotos.ver", "personas.ver"]), CONTEXTO_DE_CLIENTA);
    expect(ids(items)).not.toContain("sitio");
  });

  it("sin sitio no aparece Mi sitio, y sin dominio no aparece Ver el sitio", () => {
    const sinNada: ContextoDelMenu = { rutaDelAdmin: "/admin", espacio: EN_LA_CLIENTA, rutaDelSitio: null, urlDelSitio: null };
    const items = itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), sinNada);
    expect(etiquetas(items)).toEqual(["Inicio", "Fotos y videos", "Mi equipo"]);
  });

  it("«Ver el sitio» no pide ningún permiso de ver: es la dirección pública", () => {
    const items = itemsDelMenu(deClienta([]), CONTEXTO_DE_CLIENTA);
    expect(etiquetas(items)).toEqual(["Inicio", "Ver el sitio"]);
  });

  it("quien solo ve videos ve Fotos y videos", () => {
    const items = itemsDelMenu(deClienta(["videos.ver"]), CONTEXTO_DE_CLIENTA);
    expect(ids(items)).toContain("archivos");
  });

  it("quien solo ve fotos ve Fotos y videos", () => {
    const items = itemsDelMenu(deClienta(["fotos.ver"]), CONTEXTO_DE_CLIENTA);
    expect(ids(items)).toContain("archivos");
  });

  it("sin fotos.ver ni videos.ver no ve Fotos y videos", () => {
    const items = itemsDelMenu(deClienta(["sitio.ver", "personas.ver"]), CONTEXTO_DE_CLIENTA);
    expect(ids(items)).not.toContain("archivos");
  });

  it("Suscripción pide cobros.ver, para una persona de la clienta y para alguien de Axs en su espacio", () => {
    expect(ids(itemsDelMenu(deClienta(["cobros.ver"]), CONTEXTO_DE_CLIENTA))).toEqual(["inicio", "suscripcion", "verSitio"]);
    expect(ids(itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), CONTEXTO_DE_CLIENTA))).not.toContain("suscripcion");
    expect(etiquetas(itemsDelMenu(deAxs([...TODO_LO_DE_UNA_CLIENTA, "cobros.ver"]), CONTEXTO_DE_CLIENTA))).toEqual([
      "Resumen",
      "Sitio",
      "Fotos y videos",
      "Equipo",
      "Suscripción",
      "Ver el sitio",
    ]);
  });

  it("Suscripción no está en el espacio Axs, aunque la persona vea los cobros", () => {
    expect(ids(itemsDelMenu(deAxs(["cobros.ver", "cobros.administrar"]), CONTEXTO_DE_AXS))).not.toContain("suscripcion");
  });

  it("alguien de Axs en el espacio de una clienta ve Resumen, Sitio, Fotos y videos y Equipo", () => {
    const persona = deAxs(TODO_LO_DE_UNA_CLIENTA);
    const items = itemsDelMenu(persona, CONTEXTO_DE_CLIENTA);
    expect(etiquetas(items)).toEqual(["Resumen", "Sitio", "Fotos y videos", "Equipo", "Ver el sitio"]);
  });

  it("alguien de Axs con alcance asignadas ve lo mismo en las clientas de su alcance", () => {
    const persona = deAxs(TODO_LO_DE_UNA_CLIENTA, { alcance: "asignadas", clientas: [1] });
    const items = itemsDelMenu(persona, CONTEXTO_DE_CLIENTA);
    expect(etiquetas(items)).toEqual(["Resumen", "Sitio", "Fotos y videos", "Equipo", "Ver el sitio"]);
  });
});

describe("el menú en el espacio Axs", () => {
  it("el dueño de Axs ve Inicio, Clientes, Altas, Cobros, Para revisar, Personas, Perfiles, Registro de cambios, Parámetros, Precios, Cupones, Avisos de pago y Mercado Pago, con su ruta, y los tres de Accesos agrupados", () => {
    const dueno = deAxs([], { perfiles: [perfil("axs", [], CLAVE_DUENO_AXS)] });
    expect(itemsDelMenu(dueno, CONTEXTO_DE_AXS)).toEqual([
      { id: "inicio", etiqueta: "Inicio", icono: "house", ruta: "/admin", grupo: null, externo: false },
      { id: "clientas", etiqueta: "Clientes", icono: "storefront", ruta: "/admin/clientas", grupo: null, externo: false },
      { id: "altas", etiqueta: "Altas", icono: "user-plus", ruta: "/admin/altas", grupo: null, externo: false },
      { id: "cobros", etiqueta: "Cobros", icono: "receipt", ruta: "/admin/cobros", grupo: null, externo: false },
      { id: "revisar", etiqueta: "Para revisar", icono: "tray", ruta: "/admin/cobros/revisar", grupo: null, externo: false },
      { id: "personas", etiqueta: "Personas", icono: "users", ruta: "/admin/personas", grupo: "Accesos", externo: false },
      { id: "perfiles", etiqueta: "Perfiles", icono: "identification-badge", ruta: "/admin/collections/perfiles", grupo: "Accesos", externo: false },
      { id: "registro", etiqueta: "Registro de cambios", icono: "clock-counter-clockwise", ruta: "/admin/collections/cambios-de-acceso", grupo: "Accesos", externo: false },
      { id: "parametros", etiqueta: "Parámetros", icono: "sliders-horizontal", ruta: "/admin/globals/parametros", grupo: null, externo: false },
      { id: "precios", etiqueta: "Precios", icono: "tag", ruta: "/admin/collections/listas-de-precios", grupo: null, externo: false },
      { id: "cupones", etiqueta: "Cupones", icono: "ticket", ruta: "/admin/collections/cupones", grupo: null, externo: false },
      { id: "avisosDePago", etiqueta: "Avisos de pago", icono: "bell-ringing", ruta: "/admin/collections/avisos-de-pago", grupo: null, externo: false },
      { id: "mercadoPago", etiqueta: "Mercado Pago", icono: "key", ruta: "/admin/cobros/mercado-pago", grupo: null, externo: false },
    ]);
  });

  it("«Mercado Pago» pide cobros.configurarCredenciales: quien solo administra los cobros no lo ve, y en su página es el ítem actual", () => {
    expect(itemsDelMenu(deAxs(["cobros.administrar"]), CONTEXTO_DE_AXS).map((item) => item.id)).not.toContain("mercadoPago");
    const conElPermiso = itemsDelMenu(deAxs(["cobros.configurarCredenciales"]), CONTEXTO_DE_AXS);
    expect(conElPermiso.map((item) => item.id)).toContain("mercadoPago");
    expect(idDelItemActual(conElPermiso, "/admin/cobros/mercado-pago")).toBe("mercadoPago");
    expect(idDelItemActual(conElPermiso, "/admin/cobros")).toBe("cobros");
  });

  it("«Para revisar» lleva cuántas revisiones hay abiertas, y ningún número si no hay ninguna", () => {
    const administra = deAxs(["cobros.administrar"]);
    const conTres = itemsDelMenu(administra, { ...CONTEXTO_DE_AXS, revisionesAbiertas: 3 });
    expect(conTres.find((item) => item.id === "revisar")?.contador).toBe(3);
    expect(conTres.filter((item) => item.contador !== undefined).map((item) => item.id)).toEqual(["revisar"]);
    expect(itemsDelMenu(administra, { ...CONTEXTO_DE_AXS, revisionesAbiertas: 0 }).find((item) => item.id === "revisar")).not.toHaveProperty("contador");
    expect(itemsDelMenu(administra, CONTEXTO_DE_AXS).find((item) => item.id === "revisar")).not.toHaveProperty("contador");
  });

  it("la ficha de una suscripción es de Cobros y «Para revisar» es de su ítem", () => {
    const items = itemsDelMenu(deAxs(["cobros.administrar"]), CONTEXTO_DE_AXS);
    expect(idDelItemActual(items, "/admin/cobros")).toBe("cobros");
    expect(idDelItemActual(items, "/admin/cobros/12")).toBe("cobros");
    expect(idDelItemActual(items, "/admin/cobros/revisar")).toBe("revisar");
  });

  it("en el espacio Axs, cada ítem aparece solo con su permiso de ver", () => {
    const soloPersonas = itemsDelMenu(deAxs(["personas.ver"]), CONTEXTO_DE_AXS);
    expect(soloPersonas.map(({ id, grupo }) => ({ id, grupo }))).toEqual([
      { id: "inicio", grupo: null },
      { id: "personas", grupo: "Accesos" },
    ]);
    const ninguno = itemsDelMenu(deAxs(["fotos.ver"]), CONTEXTO_DE_AXS);
    expect(ids(ninguno)).toEqual(["inicio"]);
  });

  it.each([
    ["clientas", "clientas.ver"],
    ["personas", "personas.ver"],
    ["perfiles", "perfiles.ver"],
    ["registro", "registro.ver"],
    ["parametros", "parametros.ver"],
    ["precios", "parametros.ver"],
    ["cupones", "cobros.administrar"],
    ["cobros", "cobros.administrar"],
    ["revisar", "cobros.administrar"],
    ["avisosDePago", "cobros.administrar"],
  ])("el ítem %s exige %s", (id, permiso) => {
    const con = itemsDelMenu(deAxs([permiso]), CONTEXTO_DE_AXS);
    expect(ids(con)).toContain(id);
    const sin = itemsDelMenu(deAxs(["fotos.ver"]), CONTEXTO_DE_AXS);
    expect(ids(sin)).not.toContain(id);
  });

  it("Registro de cambios exige registro.ver, y Parámetros y Precios parametros.ver", () => {
    expect(ids(itemsDelMenu(deAxs(["registro.ver"]), CONTEXTO_DE_AXS))).toEqual(["inicio", "registro"]);
    expect(ids(itemsDelMenu(deAxs(["parametros.ver"]), CONTEXTO_DE_AXS))).toEqual(["inicio", "parametros", "precios"]);
  });

  it("Cupones exige cobros.administrar, no parametros.ver: es el permiso con que se leen los cupones", () => {
    // `cobros.administrar` pide `clientas.ver` y `cobros.ver` (D59): la persona ve también Clientas, pero no Precios.
    const conCobros = ids(itemsDelMenu(deAxs(["cobros.administrar"]), CONTEXTO_DE_AXS));
    expect(conCobros).toContain("cupones");
    expect(conCobros).not.toContain("precios");
    expect(ids(itemsDelMenu(deAxs(["parametros.ver", "cupones.editar", "precios.editar"]), CONTEXTO_DE_AXS))).not.toContain("cupones");
  });

  it("una persona de clienta no ve Precios ni Cupones, tenga las claves que tenga", () => {
    const persona = deClienta(["parametros.ver", "cobros.administrar"]);
    expect(ids(itemsDelMenu(persona, CONTEXTO_DE_AXS))).toEqual(["inicio"]);
  });

  it("una persona de Axs con alcance asignadas no ve lo de plataforma", () => {
    const persona = deAxs(["registro.ver", "parametros.ver", "personas.ver"], { alcance: "asignadas", clientas: [1] });
    expect(ids(itemsDelMenu(persona, CONTEXTO_DE_AXS))).toEqual(["inicio", "personas"]);
  });

  it("una persona de clienta no ve lo de Axs ni aunque el espacio llegue como Axs", () => {
    const persona = deClienta(["clientas.ver", "personas.ver", "perfiles.ver"]);
    expect(ids(itemsDelMenu(persona, CONTEXTO_DE_AXS))).toEqual(["inicio"]);
  });
});

describe("el menú de quien no tiene espacio o no está activa", () => {
  it("sin persona (una sesión sin perfiles que leer) solo ve Inicio", () => {
    expect(itemsDelMenu(null, CONTEXTO_DE_CLIENTA)).toEqual([
      { id: "inicio", etiqueta: "Inicio", icono: "house", ruta: "/admin", grupo: null, externo: false },
    ]);
  });

  it("sin espacio solo ve Inicio", () => {
    const sinEspacio: ContextoDelMenu = { ...CONTEXTO_DE_CLIENTA, espacio: null };
    expect(ids(itemsDelMenu(deAxs(["personas.ver", "fotos.ver"]), sinEspacio))).toEqual(["inicio"]);
  });

  it("una persona inactiva solo ve Inicio", () => {
    const sinPerfiles = deClienta([], { perfiles: [] });
    expect(ids(itemsDelMenu(sinPerfiles, CONTEXTO_DE_CLIENTA))).toEqual(["inicio"]);
    const sinClientas = deClienta(TODO_LO_DE_UNA_CLIENTA, { clientas: [] });
    expect(ids(itemsDelMenu(sinClientas, CONTEXTO_DE_CLIENTA))).toEqual(["inicio"]);
  });
});

describe("idDelItemActual", () => {
  const deLaClienta = itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), CONTEXTO_DE_CLIENTA);
  const deAxsEnAxs = itemsDelMenu(
    deAxs(["clientas.ver", "personas.ver", "perfiles.ver", "registro.ver", "parametros.ver", "cobros.administrar"]),
    CONTEXTO_DE_AXS,
  );

  it("el inicio es la ruta del panel, con o sin barra al final", () => {
    expect(idDelItemActual(deLaClienta, "/admin")).toBe("inicio");
    expect(idDelItemActual(deLaClienta, "/admin/")).toBe("inicio");
  });

  it("cada vista marca su ítem", () => {
    expect(idDelItemActual(deLaClienta, "/admin/fotos-y-videos")).toBe("archivos");
    expect(idDelItemActual(deLaClienta, "/admin/equipo")).toBe("equipo");
    expect(idDelItemActual(deLaClienta, "/admin/collections/sitios/7")).toBe("sitio");
    expect(idDelItemActual(deAxsEnAxs, "/admin/clientas")).toBe("clientas");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/perfiles/3")).toBe("perfiles");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/cambios-de-acceso")).toBe("registro");
    expect(idDelItemActual(deAxsEnAxs, "/admin/globals/parametros")).toBe("parametros");
  });

  it("la lista, el alta y la ficha de una lista de precios marcan Precios, y las de un cupón marcan Cupones", () => {
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/listas-de-precios")).toBe("precios");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/listas-de-precios/create")).toBe("precios");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/listas-de-precios/4")).toBe("precios");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/cupones")).toBe("cupones");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/cupones/9")).toBe("cupones");
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/cupones-viejos")).toBeNull();
  });

  it("la página de un archivo marca Fotos y videos", () => {
    expect(idDelItemActual(deLaClienta, "/admin/collections/medios/5")).toBe("archivos");
    expect(idDelItemActual(deLaClienta, "/admin/collections/videos/create")).toBe("archivos");
  });

  it("la ficha de una persona marca Personas en el espacio Axs y el equipo en el de una clienta", () => {
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/usuarios/7")).toBe("personas");
    expect(idDelItemActual(deLaClienta, "/admin/collections/usuarios/7")).toBe("equipo");
  });

  it("la lista y la ficha de un producto marcan Productos", () => {
    const conProductos = itemsDelMenu(deClienta([...TODO_LO_DE_UNA_CLIENTA, "productos.ver"]), CONTEXTO_DE_CLIENTA);
    expect(idDelItemActual(conProductos, "/admin/collections/productos")).toBe("productos");
    expect(idDelItemActual(conProductos, "/admin/collections/productos/12")).toBe("productos");
    expect(idDelItemActual(conProductos, "/admin/collections/productos/create")).toBe("productos");
  });

  it("la ficha de una clienta marca Clientas", () => {
    expect(idDelItemActual(deAxsEnAxs, "/admin/collections/clientas/create")).toBe("clientas");
  });

  it("una ruta sin ítem no marca ninguno", () => {
    expect(idDelItemActual(deLaClienta, "/admin/account")).toBeNull();
    expect(idDelItemActual(deLaClienta, "/admin/clientas")).toBeNull();
  });

  it("una ruta que solo empieza con las mismas letras no es la del ítem", () => {
    expect(idDelItemActual(deAxsEnAxs, "/admin/clientas-viejas")).toBeNull();
  });

  it("una página asociada no marca un ítem que la persona no tiene", () => {
    const sinArchivos = itemsDelMenu(deClienta(["personas.ver"]), CONTEXTO_DE_CLIENTA);
    expect(idDelItemActual(sinArchivos, "/admin/collections/medios/5")).toBeNull();
  });
});

describe("con otra ruta del panel", () => {
  const EN_PANEL: ContextoDelMenu = { ...CONTEXTO_DE_CLIENTA, rutaDelAdmin: "/panel", rutaDelSitio: "/panel/collections/sitios/7" };
  const EN_PANEL_DE_AXS: ContextoDelMenu = { ...CONTEXTO_DE_AXS, rutaDelAdmin: "/panel" };
  const cuelgaDeLaRuta = (items: readonly ItemDelMenu[]) =>
    items.filter((item) => !item.externo).every((item) => item.ruta === "/panel" || item.ruta.startsWith("/panel/"));

  it("todos los ítems del menú cuelgan de ella, en los dos espacios", () => {
    const deLaClienta = itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), EN_PANEL);
    const deAxsEnAxs = itemsDelMenu(
      deAxs(["clientas.ver", "personas.ver", "perfiles.ver", "registro.ver", "parametros.ver", "cobros.administrar"]),
      EN_PANEL_DE_AXS,
    );
    expect(deLaClienta.map((item) => item.ruta)).toEqual(["/panel", "/panel/collections/sitios/7", "/panel/fotos-y-videos", "/panel/equipo", "https://sabrina.example.com"]);
    expect(deAxsEnAxs.map((item) => item.ruta)).toEqual([
      "/panel",
      "/panel/clientas",
      "/panel/cobros",
      "/panel/cobros/revisar",
      "/panel/personas",
      "/panel/collections/perfiles",
      "/panel/collections/cambios-de-acceso",
      "/panel/globals/parametros",
      "/panel/collections/listas-de-precios",
      "/panel/collections/cupones",
      "/panel/collections/avisos-de-pago",
    ]);
    expect(cuelgaDeLaRuta(deLaClienta) && cuelgaDeLaRuta(deAxsEnAxs)).toBe(true);
  });

  it("marca el ítem actual con ella, también en las páginas asociadas", () => {
    const deLaClienta = itemsDelMenu(deClienta(TODO_LO_DE_UNA_CLIENTA), EN_PANEL);
    const deAxsEnAxs = itemsDelMenu(deAxs(["clientas.ver", "personas.ver"]), EN_PANEL_DE_AXS);
    expect(idDelItemActual(deLaClienta, "/panel")).toBe("inicio");
    expect(idDelItemActual(deLaClienta, "/panel/fotos-y-videos")).toBe("archivos");
    expect(idDelItemActual(deLaClienta, "/panel/collections/medios/5")).toBe("archivos");
    expect(idDelItemActual(deLaClienta, "/panel/collections/usuarios/7")).toBe("equipo");
    expect(idDelItemActual(deAxsEnAxs, "/panel/collections/clientas/create")).toBe("clientas");
    // Las rutas de `/admin` ya no son del panel.
    expect(idDelItemActual(deLaClienta, "/admin/fotos-y-videos")).toBeNull();
  });
});

/**
 * En el celular, la barra de guardar de Payload se pega debajo de la barra del menú. Su alto no es fijo: con
 * el texto agrandado la barra crece, así que el navegador la mide y deja el valor en `--axs-alto-de-la-barra`.
 */
describe("altoDeLaBarraDelMenu", () => {
  it("suma la línea de 1px de abajo y redondea hacia arriba", () => {
    expect(altoDeLaBarraDelMenu(56)).toBe("57px");
    expect(altoDeLaBarraDelMenu(72.4)).toBe("74px");
  });

  it("con la barra oculta (en la computadora mide 0) no da ningún valor", () => {
    expect(altoDeLaBarraDelMenu(0)).toBeNull();
  });
});

/**
 * Lo que va arriba de la fila de guardar en el celular («Última modificación», «Creado»): se corre bajo la barra
 * al pegarse, y su alto real (cambia con el texto, y en un global puede estar vacía) queda en una variable.
 */
describe("altoDeLosDatosDelDocumento", () => {
  it("redondea hacia abajo: la fila de guardar nunca queda debajo de la barra", () => {
    expect(altoDeLosDatosDelDocumento(55.6)).toBe("55px");
  });

  it("sin la fila (una vista sin documento) no da ningún valor", () => {
    expect(altoDeLosDatosDelDocumento(0)).toBeNull();
  });
});
