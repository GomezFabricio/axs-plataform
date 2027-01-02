import { join } from "node:path";
import { MOLDES } from "@axs/cms-client/moldes";
import { describe, expect, it } from "vitest";
// La constante vive en un archivo sin importaciones, así se lee sin cargar Payload (D86).
import { CAPTURAS_DEL_SITIO_DE_AXS } from "../../../apps/cms/src/seed/capturasDelSitioDeAxs";
import {
  ABANICO,
  CAPTURAS_DE_DECANTS,
  CAPTURAS_DE_SABRINA,
  MUESTRAS,
  RUTA_DEL_MUESTRARIO,
  TIRA_DEL_CELULAR,
  direccionDelMuestrario,
  leerArgumentos,
  nombresDeSalida,
} from "../pruebas/capturas/ejemplos.mjs";
import { RAIZ_DEL_SITIO } from "./soporte/vidriera";

/**
 * El script que saca las capturas de los ejemplos (sección 14 del diseño, D63, D64), sin navegador: sus argumentos, las direcciones del
 * muestrario de la aplicación genérica y los nombres que escribe, que son los que busca la carga del sitio de Axs.
 */

/** Los nombres que la carga espera de este script (los del panel se recortan a mano). */
const DEL_SCRIPT = CAPTURAS_DEL_SITIO_DE_AXS.filter((captura) => captura.produce.includes("ejemplos.mjs")).map((captura) => captura.nombre);

describe("los argumentos", () => {
  it("sin argumentos: la salida de siempre, la aplicación genérica en 3102, decants en 3105 y sin Sabrina", () => {
    expect(leerArgumentos([])).toEqual({
      salida: join(RAIZ_DEL_SITIO, "pruebas", "capturas", "salida"),
      genericos: "http://localhost:3102",
      decants: "http://localhost:3105",
      sabrina: null,
      fuente: null,
    });
  });

  it("cada dirección se puede cambiar, y la salida es relativa a donde se escribió el comando", () => {
    const argumentos = leerArgumentos([
      "--salida",
      "otra",
      "--genericos",
      "http://127.0.0.1:4102/",
      "--decants",
      "http://127.0.0.1:4105",
      "--sabrina",
      "http://127.0.0.1:4103/",
      "--fuente",
      "/tmp/bricolage.woff2",
    ]);

    expect(argumentos).toEqual({
      salida: join(process.cwd(), "otra"),
      genericos: "http://127.0.0.1:4102",
      decants: "http://127.0.0.1:4105",
      sabrina: "http://127.0.0.1:4103",
      fuente: "/tmp/bricolage.woff2",
    });
  });

  it("una dirección que no es http(s), con camino, o una opción que no existe frenan antes de abrir el navegador", () => {
    expect(() => leerArgumentos(["--genericos", "localhost:3102"])).toThrow();
    expect(() => leerArgumentos(["--decants", "ftp://localhost:3105"])).toThrow();
    expect(() => leerArgumentos(["--genericos", "http://localhost:3102/rocio"])).toThrow();
    expect(() => leerArgumentos(["--otra", "x"])).toThrow();
  });
});

describe("las direcciones del muestrario", () => {
  it("el host sin slug, con el molde, el tipo, la variante, la paleta y el contenido de muestra; Acosta pide molde=perfumes", () => {
    const rocio = new URL(direccionDelMuestrario("http://localhost:3102", { molde: "marcaPersonal", tipo: "portada", variante: "retratoAlCostado", paleta: "laguna" }));
    const acosta = new URL(direccionDelMuestrario("http://localhost:3102", { molde: "perfumes", tipo: "catalogo", variante: "grilla", paleta: "oud" }));

    for (const direccion of [rocio, acosta]) {
      expect(direccion.host).toBe("localhost:3102");
      expect(direccion.pathname).toBe(RUTA_DEL_MUESTRARIO);
      expect(direccion.searchParams.get("contenido")).toBe("muestra");
    }
    expect(Object.fromEntries(rocio.searchParams)).toMatchObject({ molde: "marcaPersonal", tipo: "portada", variante: "retratoAlCostado", paleta: "laguna" });
    expect(Object.fromEntries(acosta.searchParams)).toMatchObject({ molde: "perfumes", tipo: "catalogo", variante: "grilla", paleta: "oud" });
  });

  it("cada muestra es de un molde genérico, con una variante que el molde ofrece y todas sus paletas, en su orden", () => {
    expect(MUESTRAS.map((muestra) => muestra.molde)).toEqual(["marcaPersonal", "comercios", "perfumes"]);
    for (const muestra of MUESTRAS) {
      const molde = MOLDES[muestra.molde as keyof typeof MOLDES];
      expect(molde.tipos[muestra.tipo as keyof typeof molde.tipos], muestra.molde).toContain(muestra.variante);
      expect(muestra.paletas.map((paleta) => paleta.clave)).toEqual(molde.paletas);
    }
    // Rocío muestra su portada; Costanera y Acosta, su catálogo, que es lo que define el rubro (D63).
    expect(MUESTRAS.map((muestra) => muestra.tipo)).toEqual(["portada", "catalogo", "catalogo"]);
  });

  it("el abanico son cinco tiras: Rocío en Lapacho, Laguna y Noche y Acosta en Azahar y Oud; el celular, Rocío en Lapacho", () => {
    expect(ABANICO.map((tira) => `${tira.molde}-${tira.paleta}`).sort()).toEqual(
      ["marcaPersonal-lapacho", "marcaPersonal-laguna", "marcaPersonal-noche", "perfumes-azahar", "perfumes-oud"].sort(),
    );
    for (const tira of [...ABANICO, TIRA_DEL_CELULAR]) {
      const molde = MOLDES[tira.molde as keyof typeof MOLDES];
      expect(molde.tipos.portada, tira.molde).toContain(tira.variante);
      expect(molde.paletas).toContain(tira.paleta);
    }
    expect(`${TIRA_DEL_CELULAR.molde}-${TIRA_DEL_CELULAR.paleta}`).toBe("marcaPersonal-lapacho");
    // La del medio queda derecha: el abanico se abre alrededor de ella.
    expect(ABANICO.filter((tira) => tira.giro === 0)).toEqual([expect.objectContaining({ paleta: "lapacho" })]);
  });

  it("decants: el catálogo, a 1440, del sitio de decants; la portada de /a-medida es la de Sabrina (D108)", () => {
    expect(CAPTURAS_DE_DECANTS.map(({ nombre, ancho }) => [nombre, ancho])).toEqual([["decants-catalogo.jpg", 1440]]);
  });

  it("Sabrina: su portada a 1440 (la imagen de /a-medida) y su sitio a 390 (su ejemplo)", () => {
    expect(CAPTURAS_DE_SABRINA.map(({ nombre, ancho }) => [nombre, ancho])).toEqual([
      ["sabrina-1440.jpg", 1440],
      ["sabrina-390.jpg", 390],
    ]);
  });
});

describe("los nombres que escribe", () => {
  it("con la dirección de Sabrina, exactamente los de CAPTURAS_DEL_SITIO_DE_AXS que produce el script", () => {
    const nombres = nombresDeSalida(leerArgumentos(["--sabrina", "http://localhost:3103"]));

    expect([...nombres].sort()).toEqual([...DEL_SCRIPT].sort());
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(DEL_SCRIPT.length).toBe(CAPTURAS_DEL_SITIO_DE_AXS.length - 3);
  });

  it("sin la dirección de Sabrina no saca ninguna de las suyas", () => {
    const nombres = nombresDeSalida(leerArgumentos([]));

    expect([...nombres].sort()).toEqual(DEL_SCRIPT.filter((nombre) => !nombre.startsWith("sabrina-")).sort());
  });

  it("las capturas de los sitios son JPEG y las del abanico PNG (con fondo transparente)", () => {
    const nombres = nombresDeSalida(leerArgumentos(["--sabrina", "http://localhost:3103"]));

    expect(nombres.filter((nombre) => nombre.endsWith(".png")).sort()).toEqual(["portada-abanico.png", "portada-celular.png"]);
    expect(nombres.filter((nombre) => !nombre.endsWith(".png")).every((nombre) => nombre.endsWith(".jpg"))).toBe(true);
  });
});
