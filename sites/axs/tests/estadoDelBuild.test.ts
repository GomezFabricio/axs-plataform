import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { estadoDelBuild, exigeElBuild } from "./soporte/build";

/**
 * Cuándo los tests que miran el build (`sinTerceros` y el peso del inicio, D123) tienen un build que mirar: que exista y que no sea más viejo
 * que el código del sitio. Con un build viejo pasaban mirando un HTML que ya no es el del sitio.
 */

const carpetas: string[] = [];

/** Un sitio de mentira en una carpeta temporal, con un archivo en `lib/` y, si se pide, un build de cuándo se diga. */
function sitio({ build, codigo }: { build: Date | null; codigo: Date }): string {
  const raiz = mkdtempSync(join(tmpdir(), "estado-del-build-"));
  carpetas.push(raiz);
  mkdirSync(join(raiz, "lib"));
  writeFileSync(join(raiz, "lib", "uno.ts"), "export const uno = 1;\n");
  utimesSync(join(raiz, "lib", "uno.ts"), codigo, codigo);
  if (build !== null) {
    mkdirSync(join(raiz, ".next", "server", "app"), { recursive: true });
    writeFileSync(join(raiz, ".next", "BUILD_ID"), "abc\n");
    utimesSync(join(raiz, ".next", "BUILD_ID"), build, build);
  }
  return raiz;
}

const AYER = new Date("2026-12-29T12:00:00Z");
const HOY = new Date("2026-12-30T12:00:00Z");

afterEach(() => {
  for (const carpeta of carpetas.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

describe("el estado del build", () => {
  it("sin build, no está listo y dice que falta", () => {
    const estado = estadoDelBuild(sitio({ build: null, codigo: AYER }), ["lib"]);

    expect(estado.listo).toBe(false);
    expect(estado.motivo).toMatch(/no hay build/);
  });

  it("un build más viejo que un archivo del código no está listo y nombra ese archivo", () => {
    const estado = estadoDelBuild(sitio({ build: AYER, codigo: HOY }), ["lib"]);

    expect(estado.listo).toBe(false);
    expect(estado.motivo).toMatch(/más viejo que lib\/uno\.ts/);
  });

  it("un build posterior a todo el código está listo", () => {
    expect(estadoDelBuild(sitio({ build: HOY, codigo: AYER }), ["lib"])).toEqual({ listo: true, motivo: null });
  });

  it("una carpeta de código que no existe no cuenta", () => {
    expect(estadoDelBuild(sitio({ build: HOY, codigo: AYER }), ["lib", "no-existe"]).listo).toBe(true);
  });

  it("el código que mira es el del sitio y el de los paquetes que se construyen con él, no los tests ni las pruebas", async () => {
    const { FUENTES_DEL_BUILD } = await import("./soporte/build");

    expect(FUENTES_DEL_BUILD).toEqual(
      expect.arrayContaining(["app", "components", "lib", "next.config.ts", "proxy.ts", "../../packages/secciones/src", "../../packages/cms-client/src"]),
    );
    expect(FUENTES_DEL_BUILD.some((fuente) => /tests|pruebas/.test(fuente))).toBe(false);
  });

  it("EXIGIR_BUILD_DE_AXS=1 exige el build; sin la variable, o con otro valor, no", () => {
    expect(exigeElBuild({ EXIGIR_BUILD_DE_AXS: "1" })).toBe(true);
    expect(exigeElBuild({})).toBe(false);
    expect(exigeElBuild({ EXIGIR_BUILD_DE_AXS: "0" })).toBe(false);
  });
});
