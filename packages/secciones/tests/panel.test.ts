import { afterEach, describe, expect, it, vi } from "vitest";
import { VARIABLE_DEL_PANEL, origenDelPanel } from "../src/vistaPrevia/panel";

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
