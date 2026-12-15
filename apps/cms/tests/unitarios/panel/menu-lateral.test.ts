import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DatosDelMenu } from "@/panel/datos/menu";
import { Buscador } from "@/panel/componentes/Buscador";
import { MenuCliente } from "@/panel/componentes/MenuCliente";

/**
 * Lo que dibuja el menú lateral propio (tarea 19), sin navegador: los ganchos de Next se simulan y se mira
 * el HTML. Lo que se decide al pulsar teclas está en `teclado.ts`, y lo que se guarda, en
 * `preferencias.ts`, cada uno con su test; el resto se comprueba en el navegador.
 */

const ruta = vi.hoisted(() => ({ actual: "/admin" }));

vi.mock("next/navigation", () => ({
  usePathname: () => ruta.actual,
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));
vi.mock("@payloadcms/ui", () => ({ toast: { error: () => undefined } }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: { href: string; children: ReactNode }) => createElement("a", { href, ...resto }, children),
}));

beforeEach(() => {
  ruta.actual = "/admin";
});

const CUENTA = { inicial: "S", nombre: "Sabrina Báez", correo: "sabrina@ejemplo.com", rutaDeLaCuenta: "/admin/account", rutaDeSalida: "/admin/logout" };

/** La Dueña de Sabrina: un solo espacio, sin selector. */
const DE_LA_DUENA: DatosDelMenu = {
  rutaDelAdmin: "/admin",
  rutaDeLaApi: "/api",
  actual: { espacio: { tipo: "clienta", clienta: 1 }, nombre: "Sabrina Báez", detalle: "Sitio a medida", inicial: "S" },
  opciones: [],
  rutaDeNuevaClienta: null,
  items: [
    { id: "inicio", etiqueta: "Inicio", icono: "house", ruta: "/admin", grupo: null, externo: false },
    { id: "sitio", etiqueta: "Mi sitio", icono: "browser", ruta: "/admin/globals/sitio-sabrina", grupo: null, externo: false },
    { id: "archivos", etiqueta: "Fotos y videos", icono: "images-square", ruta: "/admin/fotos-y-videos", grupo: null, externo: false },
    { id: "equipo", etiqueta: "Mi equipo", icono: "users", ruta: "/admin/equipo", grupo: null, externo: false },
    { id: "verSitio", etiqueta: "Ver el sitio", icono: "globe", ruta: "https://sabrinabaez.com", grupo: null, externo: true },
  ],
  comandos: [
    { etiqueta: "Inicio", icono: "house", tipo: "Ir a", destino: { ruta: "/admin" } },
    { etiqueta: "Subir fotos o videos", icono: "upload-simple", tipo: "Acción", destino: { ruta: "/admin/fotos-y-videos" } },
  ],
  clientaVisitada: null,
  cuenta: CUENTA,
  achicado: false,
};

/** El Dueño de Axs en el espacio Axs: selector con Axs y dos clientas. */
const DEL_DUENO_EN_AXS: DatosDelMenu = {
  ...DE_LA_DUENA,
  actual: { espacio: { tipo: "axs" }, nombre: "Axs", detalle: "Plataforma", inicial: "a" },
  opciones: [
    { espacio: { tipo: "axs" }, nombre: "Axs", detalle: "Plataforma", inicial: "a", actual: true },
    { espacio: { tipo: "clienta", clienta: 2 }, nombre: "Lúa Hogar", detalle: "Sitio a medida", inicial: "L", actual: false },
    { espacio: { tipo: "clienta", clienta: 1 }, nombre: "Sabrina Báez", detalle: "Sitio a medida", inicial: "S", actual: false },
  ],
  rutaDeNuevaClienta: "/admin/collections/clientas/create",
  items: [
    { id: "inicio", etiqueta: "Inicio", icono: "house", ruta: "/admin", grupo: null, externo: false },
    { id: "clientas", etiqueta: "Clientas", icono: "storefront", ruta: "/admin/clientas", grupo: null, externo: false },
    { id: "personas", etiqueta: "Personas", icono: "users", ruta: "/admin/personas", grupo: "Accesos", externo: false },
    { id: "perfiles", etiqueta: "Perfiles", icono: "identification-badge", ruta: "/admin/collections/perfiles", grupo: "Accesos", externo: false },
    { id: "parametros", etiqueta: "Parámetros", icono: "sliders-horizontal", ruta: "/admin/globals/parametros", grupo: null, externo: false },
  ],
  cuenta: { ...CUENTA, inicial: "F", nombre: "Fabricio", correo: "admin@axs.dev" },
};

function html(datos: DatosDelMenu): string {
  return renderToStaticMarkup(createElement(MenuCliente, { datos }));
}

/** El HTML del elemento que abre con `<etiqueta` y contiene `marca`, hasta su cierre (sin anidar el mismo tipo). */
function elemento(todo: string, etiqueta: string, marca: string): string {
  const fin = todo.indexOf(marca);
  const inicio = todo.lastIndexOf(`<${etiqueta}`, fin);
  return todo.slice(inicio, todo.indexOf(`</${etiqueta}>`, fin) + etiqueta.length + 3);
}

describe("los ítems del menú", () => {
  it("van en una sola navegación «Panel», como lista de enlaces", () => {
    const menu = html(DE_LA_DUENA);

    expect(menu.match(/<nav /g)).toHaveLength(1);
    expect(menu).toContain('aria-label="Panel"');
    for (const ruta of ["/admin", "/admin/globals/sitio-sabrina", "/admin/fotos-y-videos", "/admin/equipo"]) {
      expect(menu).toContain(`href="${ruta}"`);
    }
  });

  it("el de la página actual va marcado con aria-current y con el ícono relleno; los demás, no", () => {
    ruta.actual = "/admin/fotos-y-videos";
    const menu = html(DE_LA_DUENA);

    expect(menu.match(/aria-current="page"/g)).toHaveLength(1);
    const actual = elemento(menu, "a", 'aria-current="page"');
    expect(actual).toContain("Fotos y videos");
    expect(actual).toContain("ph-fill ph-images-square");
    expect(elemento(menu, "a", 'href="/admin/equipo"')).not.toContain("ph-fill");
  });

  it("en una página que no es de ningún ítem, ninguno va marcado", () => {
    ruta.actual = "/admin/account";
    expect(html(DE_LA_DUENA)).not.toContain("aria-current");
  });

  it("el grupo «Accesos» es una lista con su nombre", () => {
    const menu = html(DEL_DUENO_EN_AXS);
    const id = /id="([^"]+)"[^>]*>Accesos</.exec(menu)?.[1];

    expect(id).toBeTruthy();
    const grupo = elemento(menu, "ul", `aria-labelledby="${id}"`);
    expect(grupo).toContain("Personas");
    expect(grupo).toContain("Perfiles");
    expect(grupo).not.toContain("Parámetros");
  });

  it("«Ver el sitio» abre el sitio en otra pestaña y lo dice", () => {
    const enlace = elemento(html(DE_LA_DUENA), "a", 'href="https://sabrinabaez.com"');

    expect(enlace).toContain('target="_blank"');
    expect(enlace).toContain('rel="noopener noreferrer"');
    expect(enlace).toContain("Ver el sitio");
    expect(enlace).toContain("(se abre en otra pestaña)");
  });
});

describe("el espacio y el selector", () => {
  it("con un solo espacio se ve el espacio, sin selector", () => {
    const menu = html(DE_LA_DUENA);

    expect(menu).toContain("Sabrina Báez");
    expect(menu).toContain("Sitio a medida");
    expect(menu).not.toContain("Cambiar de espacio");
    expect(menu).not.toContain("Axs, plataforma");
  });

  it("con más de un espacio, un botón abre «Cambiar de espacio» con Axs, las clientas y «Nueva clienta»", () => {
    const menu = html(DEL_DUENO_EN_AXS);

    expect(menu).toContain('aria-label="Cambiar de espacio. Estás en Axs"');
    expect(menu).toContain('aria-haspopup="menu"');
    const selector = elemento(menu, "div", 'aria-label="Cambiar de espacio"');
    expect(selector).toContain('role="menu"');
    expect(selector).toContain('popover="auto"');
    expect(selector).toContain("Axs, plataforma");
    expect(selector).toContain("Clientas");
    expect(selector).toContain("Lúa Hogar");
    expect(selector).toContain("Sabrina Báez");
    expect(elemento(selector, "a", "Nueva clienta")).toContain('href="/admin/collections/clientas/create"');
  });

  it("el espacio actual va marcado en el selector; los otros, no", () => {
    const selector = elemento(html(DEL_DUENO_EN_AXS), "div", 'aria-label="Cambiar de espacio"');

    expect(selector.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(elemento(selector, "button", 'aria-checked="true"')).toContain("Axs, plataforma");
    expect(selector.match(/role="menuitemradio"/g)).toHaveLength(3);
  });

  it("sin «Nueva clienta» cuando no se puede crear", () => {
    expect(html({ ...DEL_DUENO_EN_AXS, rutaDeNuevaClienta: null })).not.toContain("Nueva clienta");
  });

  it("una persona de clienta con dos clientas no ve el grupo de Axs en el selector", () => {
    const menu = html({
      ...DE_LA_DUENA,
      opciones: [
        { espacio: { tipo: "clienta", clienta: 1 }, nombre: "Sabrina Báez", detalle: "Sitio a medida", inicial: "S", actual: true },
        { espacio: { tipo: "clienta", clienta: 2 }, nombre: "Lúa Hogar", detalle: "Sitio a medida", inicial: "L", actual: false },
      ],
    });

    expect(menu).toContain('aria-label="Cambiar de espacio. Estás en Sabrina Báez"');
    expect(menu).not.toContain("Axs, plataforma");
  });

  it("alguien de Axs en el espacio de una clienta ve dónde está y cómo salir", () => {
    const menu = html({ ...DE_LA_DUENA, clientaVisitada: "Sabrina Báez" });

    expect(menu).toContain("Estás en el espacio de Sabrina Báez");
    expect(elemento(menu, "button", 'aria-label="Salir del espacio de Sabrina Báez y volver a Axs"')).toContain(">Salir<");
  });

  it("la persona de la clienta no ve ese aviso", () => {
    expect(html(DE_LA_DUENA)).not.toContain("Estás en el espacio de");
  });
});

describe("achicar el menú", () => {
  it("abierto: «Achicar el menú», con aria-expanded en true", () => {
    const boton = elemento(html(DE_LA_DUENA), "button", 'aria-label="Achicar el menú"');

    expect(boton).toContain('aria-expanded="true"');
  });

  it("achicado: «Mostrar el menú», con aria-expanded en false, y cada ítem conserva su nombre", () => {
    const menu = html({ ...DE_LA_DUENA, achicado: true });

    expect(menu).toContain("axs-menu--achicado");
    expect(elemento(menu, "button", 'aria-label="Mostrar el menú"')).toContain('aria-expanded="false"');
    const inicio = elemento(menu, "a", 'href="/admin/fotos-y-videos"');
    expect(inicio).toContain('title="Fotos y videos"');
    expect(inicio).toContain(">Fotos y videos<");
  });
});

describe("el buscador y la cuenta", () => {
  it("el botón «Buscar» muestra el atajo, y la barra del celular tiene su lupa", () => {
    const menu = html(DE_LA_DUENA);

    expect(menu).toContain("Buscar");
    expect(menu).toContain("<kbd");
    expect(menu).toContain("⌘K");
    expect(menu.match(/aria-label="Buscar"/g)).toHaveLength(1);
  });

  it("la cuenta dice la inicial, el nombre y el correo, con Mi cuenta, Cambiar contraseña y Salir", () => {
    const menu = html(DE_LA_DUENA);
    const cuenta = elemento(menu, "div", "Mi cuenta");

    expect(menu).toContain("sabrina@ejemplo.com");
    expect(cuenta).toContain('role="menu"');
    expect(cuenta).toContain('aria-label="Tu cuenta: Sabrina Báez"');
    expect(elemento(cuenta, "a", "Mi cuenta")).toContain('href="/admin/account"');
    expect(elemento(cuenta, "a", "Cambiar contraseña")).toContain('href="/admin/account"');
    expect(elemento(cuenta, "a", ">Salir<")).toContain('href="/admin/logout"');
  });

  it("sin sesión no hay cuenta", () => {
    expect(html({ ...DE_LA_DUENA, cuenta: null })).not.toContain("Tu cuenta");
  });
});

describe("Buscador", () => {
  const PROPS = { abierto: false, alAbrir: () => undefined, alCerrar: () => undefined, alElegir: async () => true };

  it("es un diálogo con el campo «¿Qué querés hacer?» y la lista de comandos", () => {
    const buscador = renderToStaticMarkup(createElement(Buscador, { ...PROPS, comandos: DE_LA_DUENA.comandos }));

    expect(buscador).toContain("<dialog");
    expect(buscador).toContain('aria-label="Buscar en el panel"');
    expect(buscador).toContain('placeholder="¿Qué querés hacer?"');
    expect(buscador).toContain('role="combobox"');
    expect(buscador).toContain('role="listbox"');
    expect(buscador.match(/role="option"/g)).toHaveLength(2);
    expect(buscador).toContain("Subir fotos o videos");
    expect(buscador).toContain("Acción");
  });

  it("la primera opción arranca activa", () => {
    const buscador = renderToStaticMarkup(createElement(Buscador, { ...PROPS, comandos: DE_LA_DUENA.comandos }));
    const activa = /aria-activedescendant="([^"]+)"/.exec(buscador)?.[1];

    expect(activa).toBeTruthy();
    expect(elemento(buscador, "li", `id="${activa}"`)).toContain("Inicio");
    expect(elemento(buscador, "li", `id="${activa}"`)).toContain('aria-selected="true"');
  });

  it("sin comandos dice «No hay resultados.»", () => {
    const buscador = renderToStaticMarkup(createElement(Buscador, { ...PROPS, comandos: [] }));

    expect(buscador).toContain("No hay resultados.");
    expect(buscador).not.toContain('role="option"');
  });
});
