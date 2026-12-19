import { afterEach, describe, expect, it, vi } from "vitest";
import { baseDeLaVistaPrevia } from "@/secciones/vistaPrevia/direccion";

/**
 * La dirección donde se abre la vista previa de un cliente (DP12). Un sitio genérico se dibuja en una aplicación común
 * por su subdominio y lo dice `URL_BASE_DE_VISTA_PREVIA_GENERICOS`, con `{slug}`; uno a medida, en su propio sitio, y lo
 * dice `URL_BASE_DE_VISTA_PREVIA`. Cada variable es solo de su plan.
 */

const GENERICOS = "URL_BASE_DE_VISTA_PREVIA_GENERICOS";
const A_MEDIDA = "URL_BASE_DE_VISTA_PREVIA";
const ANA = { dominio: null, slug: "ana-gauna" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** Sin ninguna variable: lo que hay en la máquina de quien corre los tests no cuenta. */
function sinVariables(): void {
  vi.stubEnv(GENERICOS, "");
  vi.stubEnv(A_MEDIDA, "");
  vi.stubEnv("DOMINIO_DE_SITIOS", "");
}

describe("la base de la vista previa de un sitio genérico", () => {
  it("reemplaza {slug} por el del cliente", () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");

    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBe("http://ana-gauna.localhost:3102");
  });

  it("sin barra final ni camino de más, con https y un camino si la variable lo trae", () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "https://{slug}.vista.axs.test/");
    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBe("https://ana-gauna.vista.axs.test");

    vi.stubEnv(GENERICOS, "https://vista.axs.test/{slug}");
    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBe("https://vista.axs.test/ana-gauna");
  });

  it("una base sin {slug} se ignora: vale el dominio del cliente o su subdominio", () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://localhost:3102");
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBe("https://ana-gauna.sitios.axs.test");
    expect(baseDeLaVistaPrevia({ dominio: "anagauna.com.ar", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
    // El aviso dice cuál variable se ignora y no repite su valor.
    expect(error).toHaveBeenCalledWith(expect.stringContaining(GENERICOS));
    expect(JSON.stringify(error.mock.calls)).not.toContain("3102");
  });

  it("http:// de un subdominio de localhost vale, y el de otro lado no", () => {
    sinVariables();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const buenas = ["http://{slug}.localhost:3102", "http://localhost:3102/{slug}", "http://127.0.0.1:3102/{slug}", "http://{slug}.sitios.localhost"];
    for (const buena of buenas) {
      vi.stubEnv(GENERICOS, buena);

      expect(baseDeLaVistaPrevia(ANA, "marcaPersonal"), buena).not.toBeNull();
    }

    for (const mala of ["http://{slug}.prueba.test", "http://{slug}.localhost.prueba.test", "http://{slug}localhost", "http://localhost@{slug}.prueba.test", "http://{slug}.localhost@prueba.test", "http://prueba.test/{slug}"]) {
      vi.stubEnv(GENERICOS, mala);

      expect(baseDeLaVistaPrevia(ANA, "marcaPersonal"), mala).toBeNull();
    }
  });

  it("no lleva usuario, parámetros ni fragmento", () => {
    sinVariables();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const mala of ["https://usuario:clave@{slug}.axs.test", "https://{slug}.axs.test?x=1", "https://{slug}.axs.test#a", "ftp://{slug}.axs.test", "esto no es una dirección {slug}"]) {
      vi.stubEnv(GENERICOS, mala);

      expect(baseDeLaVistaPrevia(ANA, "marcaPersonal"), mala).toBeNull();
    }
  });

  it("un slug que no es una etiqueta de dominio no se pone en la dirección", () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "https://{slug}.axs.test");

    for (const slug of ["Ana", "ana.gauna", "ana gauna", "ana/../x", "ana@otro", "-ana", "", "a".repeat(64)]) {
      expect(baseDeLaVistaPrevia({ dominio: null, slug }, "marcaPersonal"), slug).toBeNull();
    }
    // Con dominio propio, el cliente igual tiene adónde ir.
    expect(baseDeLaVistaPrevia({ dominio: "anagauna.com.ar", slug: "Ana" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
  });

  it("la variable de los sitios a medida no cuenta: sin la de genéricos, vale el dominio o el subdominio", () => {
    sinVariables();
    vi.stubEnv(A_MEDIDA, "https://vista.axs.test");

    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBeNull();
    expect(baseDeLaVistaPrevia({ dominio: "anagauna.com.ar", slug: "ana-gauna" }, "marcaPersonal")).toBe("https://anagauna.com.ar");
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBe("https://ana-gauna.sitios.axs.test");
  });

  it("sin las variables de entorno y sin dominio, sin dirección", () => {
    sinVariables();

    expect(baseDeLaVistaPrevia(ANA, "marcaPersonal")).toBeNull();
    expect(baseDeLaVistaPrevia({ dominio: "http://sin-candado.com", slug: "ana-gauna" }, "marcaPersonal")).toBeNull();
  });
});

describe("la base de la vista previa de un sitio a medida", () => {
  const SABRINA = { dominio: "sabrinabaez.com.ar", slug: "sabrina" };

  it("la variable de genéricos no la cambia", () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");

    expect(baseDeLaVistaPrevia(SABRINA, "sabrina")).toBe("https://sabrinabaez.com.ar");
    expect(baseDeLaVistaPrevia({ dominio: null, slug: "sabrina" }, "sabrina")).toBeNull();
    vi.stubEnv(A_MEDIDA, "https://vista.axs.test");
    expect(baseDeLaVistaPrevia(SABRINA, "sabrina")).toBe("https://vista.axs.test");
  });

  it("DOMINIO_DE_SITIOS tampoco le inventa un subdominio", () => {
    sinVariables();
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");

    expect(baseDeLaVistaPrevia({ dominio: null, slug: "sabrina" }, "sabrina")).toBeNull();
  });

  it("sigue siendo lo de siempre: https, o http solo de localhost y 127.0.0.1", () => {
    sinVariables();
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    vi.stubEnv(A_MEDIDA, "http://localhost:3100/");
    expect(baseDeLaVistaPrevia(SABRINA, "sabrina")).toBe("http://localhost:3100");
    // `<algo>.localhost` es solo de los genéricos.
    vi.stubEnv(A_MEDIDA, "http://sabrina.localhost:3100");
    expect(baseDeLaVistaPrevia(SABRINA, "sabrina")).toBe("https://sabrinabaez.com.ar");
  });
});
