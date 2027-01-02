import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, describe, expect, it } from "vitest";
import { medirLaRuta } from "../pruebas/pesoDeLaPagina.mjs";
import { estadoDelBuild, siElBuildNoEstaListo } from "./soporte/build";
import { RAIZ_DEL_SITIO } from "./soporte/vidriera";

/**
 * El presupuesto de JavaScript del inicio (sección 17 del diseño, D117 a, D123): la base de una página de la vidriera (220,8 KB comprimidos)
 * más 15 KB, sin Zod. Se mide como `pruebas/pesoDeLaPagina.mjs --hasta 235.8` (la misma función): la suma comprimida (gzip) de los archivos
 * de `/_next/static/` que el HTML del inicio pide con `<script src>`. Como `sinTerceros`, necesita un build fresco: sin él se salta con un
 * aviso, y con `EXIGIR_BUILD_DE_AXS=1` falla.
 */

/** En KB comprimidos (D117 a). */
const PRESUPUESTO_DEL_INICIO = 235.8;

describe("la medición, sobre un build de mentira", () => {
  const raiz = mkdtempSync(join(tmpdir(), "peso-del-inicio-"));
  afterAll(() => rmSync(raiz, { recursive: true, force: true }));

  it("suma, comprimidos, los scripts de /_next/static/ que pide el HTML, una vez cada uno, y cuenta Zod", () => {
    const uno = "console.log('uno');".repeat(50);
    const dos = "throw new ZodError('invalid_type');";
    mkdirSync(join(raiz, ".next", "server", "app"), { recursive: true });
    mkdirSync(join(raiz, ".next", "static", "chunks"), { recursive: true });
    writeFileSync(join(raiz, ".next", "static", "chunks", "uno.js"), uno);
    writeFileSync(join(raiz, ".next", "static", "chunks", "dos.js"), dos);
    writeFileSync(
      join(raiz, ".next", "server", "app", "index.html"),
      '<script src="/_next/static/chunks/uno.js" async=""></script><script src="/_next/static/chunks/uno.js"></script>' +
        '<script src="/_next/static/chunks/dos.js"></script><script src="https://otro.example/x.js"></script>',
    );

    const medida = medirLaRuta(raiz, "/");

    expect(medida.archivos.map(({ direccion }) => direccion)).toEqual(["/_next/static/chunks/uno.js", "/_next/static/chunks/dos.js"]);
    expect(medida.comprimido).toBe(gzipSync(uno).length + gzipSync(dos).length);
    expect(medida.zod).toBe(2);
  });

  it("sin el HTML de la ruta, lanza diciendo cuál falta", () => {
    expect(() => medirLaRuta(raiz, "/planes")).toThrow(/no hay .*planes\.html/);
  });
});

describe("el inicio, en el build", () => {
  const build = estadoDelBuild();
  siElBuildNoEstaListo(build, "el presupuesto de JavaScript del inicio");

  it.runIf(build.listo)(`pesa ${PRESUPUESTO_DEL_INICIO} KB comprimidos o menos, sin Zod`, () => {
    const medida = medirLaRuta(RAIZ_DEL_SITIO, "/");

    expect(medida.archivos.length).toBeGreaterThan(0);
    expect(medida.comprimido / 1024).toBeLessThanOrEqual(PRESUPUESTO_DEL_INICIO);
    expect(medida.zod).toBe(0);
  });
});
