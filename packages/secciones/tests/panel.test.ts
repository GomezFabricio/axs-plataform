import { afterEach, describe, expect, it, vi } from "vitest";
import { VARIABLE_DEL_PANEL, VARIABLE_DEL_SITIO_DE_AXS, origenDelPanel, origenDelSitioDeAxs } from "../src/vistaPrevia/panel";

/**
 * El origen del panel (DP15): lo único que puede enmarcar la vista al costado del editor y a quien la vista le habla. Lo usan
 * los dos sitios (el de Sabrina y la aplicación genérica), cada uno en su proxy y en su página en vivo: vive acá para que no
 * difieran. Los casos son los que tenía el sitio de Sabrina (`tests/vistaEnVivo.test.tsx`) antes de mudarse.
 */

const PANEL = "https://panel.prueba.test";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("origenDelPanel", () => {
  it("lee la variable URL_DEL_PANEL", () => {
    expect(VARIABLE_DEL_PANEL).toBe("URL_DEL_PANEL");
  });

  it("es el origen de URL_DEL_PANEL, sin ruta ni barra final", () => {
    vi.stubEnv("URL_DEL_PANEL", PANEL);
    expect(origenDelPanel()).toBe(PANEL);
    vi.stubEnv("URL_DEL_PANEL", "https://panel.prueba.test/admin/");
    expect(origenDelPanel()).toBe(PANEL);
    vi.stubEnv("URL_DEL_PANEL", "http://localhost:3101");
    expect(origenDelPanel()).toBe("http://localhost:3101");
  });

  it("no hay panel si la variable falta o no sirve: ni `*`, ni http fuera de localhost, ni usuario", () => {
    for (const valor of ["", "   ", "*", "no es una dirección", "http://panel.prueba.test", "http://localhost.otro.test", "https://usuario:clave@panel.prueba.test", "javascript:alert(1)", "ftp://panel.prueba.test"]) {
      vi.stubEnv("URL_DEL_PANEL", valor);
      expect(origenDelPanel(), valor).toBeUndefined();
    }
  });

  it("un `;` o un espacio escritos en la variable no llegan a una cabecera: lo que sale es solo el origen", () => {
    vi.stubEnv("URL_DEL_PANEL", "https://panel.prueba.test; script-src *");
    expect(origenDelPanel()).toBeUndefined();
    vi.stubEnv("URL_DEL_PANEL", "https://panel.prueba.test/ruta?x=1;y#z");
    expect(origenDelPanel()).toBe(PANEL);
  });

  it("sin la variable no hay panel", () => {
    vi.stubEnv("URL_DEL_PANEL", undefined);
    expect(origenDelPanel()).toBeUndefined();
  });
});

/**
 * El origen del sitio de Axs (proyecto 6, tarea 15): el único que puede enmarcar la vista del alta. Hermana de `origenDelPanel`, con
 * la misma validación y otra variable: lo que sirve para una cabecera `frame-ancestors` es lo mismo en los dos.
 */
describe("origenDelSitioDeAxs", () => {
  const AXS = "https://axs.prueba.test";

  it("lee la variable URL_DEL_SITIO_DE_AXS, no la del panel", () => {
    expect(VARIABLE_DEL_SITIO_DE_AXS).toBe("URL_DEL_SITIO_DE_AXS");
    vi.stubEnv("URL_DEL_PANEL", "https://panel.prueba.test");
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", undefined);
    expect(origenDelSitioDeAxs()).toBeUndefined();
    vi.stubEnv("URL_DEL_PANEL", undefined);
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);
    expect(origenDelPanel()).toBeUndefined();
  });

  it("es el origen de la variable, sin ruta ni barra final, y el desarrollo en localhost sirve", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", AXS);
    expect(origenDelSitioDeAxs()).toBe(AXS);
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.prueba.test/alta/");
    expect(origenDelSitioDeAxs()).toBe(AXS);
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "http://localhost:3106");
    expect(origenDelSitioDeAxs()).toBe("http://localhost:3106");
  });

  it("no hay sitio si la variable falta o no sirve: ni `*`, ni http fuera de localhost, ni usuario, ni un `;`", () => {
    for (const valor of ["", "   ", "*", "no es una dirección", "http://axs.prueba.test", "https://usuario:clave@axs.prueba.test", "javascript:alert(1)", "https://axs.prueba.test; script-src *"]) {
      vi.stubEnv("URL_DEL_SITIO_DE_AXS", valor);
      expect(origenDelSitioDeAxs(), valor).toBeUndefined();
    }
  });
});
