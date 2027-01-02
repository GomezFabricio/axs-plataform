import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { baseDeLaLineaDeComandos } from "@/scripts/baseDeLaLinea";

/**
 * Los comandos de servidor que escriben (`sitios:copiar`) solo corren sobre la base que vino en la línea de
 * comando: `payload run` carga el `.env` antes de importar el script, así que la base del `.env` (la local)
 * se vería igual que una pasada a propósito. Sin base real: se prueba la decisión con entornos armados.
 */

const COMANDO = "pnpm --filter @axs/cms sitios:copiar";
const DE_LA_LINEA = "postgres://axs:clave@localhost:5432/axs_verif_x";
const DEL_ENV = "postgres://axs:axsdev@localhost:5432/axs_cms";

describe("baseDeLaLineaDeComandos", () => {
  it("toma la base que vino en la línea de comando", () => {
    const resultado = baseDeLaLineaDeComandos({ DATABASE_URI: DE_LA_LINEA }, { DATABASE_URI: DE_LA_LINEA }, COMANDO);

    expect(resultado).toEqual({ url: DE_LA_LINEA });
  });

  it("se niega si la línea no la trae, aunque el .env sí: el entorno de ahora ya la tiene y el de antes no", () => {
    const resultado = baseDeLaLineaDeComandos({ PAYLOAD_SECRET: "x" }, { PAYLOAD_SECRET: "x", DATABASE_URI: DEL_ENV }, COMANDO);

    expect(resultado).toHaveProperty("motivo");
    expect((resultado as { motivo: string }).motivo).toContain("Falta DATABASE_URI en la línea de comando");
    expect((resultado as { motivo: string }).motivo).toContain(COMANDO);
    expect(JSON.stringify(resultado)).not.toContain(DEL_ENV);
  });

  it("se niega si la de la línea está vacía", () => {
    const resultado = baseDeLaLineaDeComandos({ DATABASE_URI: "" }, { DATABASE_URI: DEL_ENV }, COMANDO);

    expect(resultado).toHaveProperty("motivo");
  });

  it("se niega si no se pudo saber qué había antes de cargar el .env: no adivina", () => {
    const resultado = baseDeLaLineaDeComandos(undefined, { DATABASE_URI: DE_LA_LINEA }, COMANDO);

    expect(resultado).toEqual({ motivo: expect.stringContaining("No se pudo comprobar") });
  });

  it("se niega si la del entorno de ahora no es la de la línea", () => {
    const resultado = baseDeLaLineaDeComandos({ DATABASE_URI: DE_LA_LINEA }, { DATABASE_URI: DEL_ENV }, COMANDO);

    expect(resultado).toEqual({ motivo: expect.stringContaining("no es la de la línea de comando") });
  });
});

describe("entornoDeLaLineaDeComandos, con un .env de verdad", () => {
  const DIR_CMS = fileURLToPath(new URL("../../..", import.meta.url));
  const ARCHIVO = path.join(DIR_CMS, "src/scripts/baseDeLaLinea.ts");

  /**
   * Corre un proceso aparte, como `payload run`: carga un `.env` con `@next/env` (a través de `payload`, que es quien
   * lo carga) y después pregunta de dónde sale `DATABASE_URI`. El `.env` es de una carpeta temporal (corre desde
   * `apps/cms` solo para resolver `payload`): no toca ninguna base ni ningún archivo del repo.
   */
  function correr(entorno: Record<string, string>): { enElProceso: string | undefined; veredicto: unknown } {
    const carpeta = mkdtempSync(path.join(tmpdir(), "axs-env-"));
    try {
      writeFileSync(path.join(carpeta, ".env"), `DATABASE_URI=${DEL_ENV}\n`);
      const programa = `
        import { createRequire } from "node:module";
        const { loadEnvConfig } = createRequire(import.meta.resolve("payload"))("@next/env");
        loadEnvConfig(${JSON.stringify(carpeta)}, true);
        const { entornoDeLaLineaDeComandos, baseDeLaLineaDeComandos } = await import(${JSON.stringify(pathToFileURL(ARCHIVO).href)});
        const veredicto = baseDeLaLineaDeComandos(entornoDeLaLineaDeComandos(), process.env, "comando");
        console.log(JSON.stringify({ enElProceso: process.env.DATABASE_URI, veredicto }));`;
      const salida = execFileSync(process.execPath, ["--input-type=module", "--no-warnings", "-e", programa], {
        cwd: DIR_CMS,
        env: { PATH: process.env["PATH"] ?? "", NODE_ENV: "development", ...entorno },
        encoding: "utf8",
      });
      return JSON.parse(salida.trim().split("\n").pop() ?? "{}") as { enElProceso: string | undefined; veredicto: unknown };
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  }

  it("sin DATABASE_URI en la línea, el .env la pone en el proceso pero la comprobación la rechaza", () => {
    const { enElProceso, veredicto } = correr({});

    expect(enElProceso).toBe(DEL_ENV);
    expect(veredicto).toEqual({ motivo: expect.stringContaining("Falta DATABASE_URI en la línea de comando") });
  });

  it("con DATABASE_URI en la línea, gana sobre el .env y la comprobación la acepta", () => {
    const { enElProceso, veredicto } = correr({ DATABASE_URI: DE_LA_LINEA });

    expect(enElProceso).toBe(DE_LA_LINEA);
    expect(veredicto).toEqual({ url: DE_LA_LINEA });
  });
});
