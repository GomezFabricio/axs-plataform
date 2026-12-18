import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MENSAJE_EN_PRODUCCION, OPCION_PARA_FORZAR, motivoParaNoSembrar } from "@/seed/barreraDeProduccion";

/**
 * `cms:seed` reinicia el sitio de Sabrina y lo vuelve a publicar con el contenido de referencia, encima de lo que haya.
 * Con `NODE_ENV=production` no corre, salvo que se lo pida con `--forzar`: corrido por error contra producción, pisaría
 * lo publicado de verdad.
 */

const DIR_CMS = path.resolve(import.meta.dirname, "../../..");

describe("la barrera de cms:seed en producción", () => {
  it("con NODE_ENV=production se niega y dice cómo forzarlo", () => {
    const motivo = motivoParaNoSembrar("production", []);

    expect(motivo).toBe(MENSAJE_EN_PRODUCCION);
    expect(MENSAJE_EN_PRODUCCION).toContain("NODE_ENV=production");
    expect(MENSAJE_EN_PRODUCCION).toContain(`-- ${OPCION_PARA_FORZAR}`);
    expect(MENSAJE_EN_PRODUCCION).not.toContain("—");
  });

  it("con --forzar corre también en producción", () => {
    expect(motivoParaNoSembrar("production", [OPCION_PARA_FORZAR])).toBeNull();
  });

  it("fuera de producción corre como siempre", () => {
    expect(motivoParaNoSembrar("development", [])).toBeNull();
    expect(motivoParaNoSembrar("test", [])).toBeNull();
    expect(motivoParaNoSembrar(undefined, [])).toBeNull();
  });

  it("el comando se niega antes de conectarse: sale con 1 y el mensaje, aunque la base no exista", () => {
    const medios = mkdtempSync(path.join(tmpdir(), "axs-seed-"));
    try {
      // Una base a la que no se puede llegar: si el comando se conectara, el error sería otro.
      const corrida = spawnSync("pnpm", ["exec", "payload", "run", "src/seed/index.ts"], {
        cwd: DIR_CMS,
        encoding: "utf8",
        timeout: 60_000,
        env: {
          ...process.env,
          NODE_ENV: "production",
          DATABASE_URI: "postgres://nadie:nada@127.0.0.1:1/axs_verif_nunca",
          PAYLOAD_SECRET: "barrera-del-seed",
          MEDIA_DIR: medios,
        },
      });

      expect(corrida.status).toBe(1);
      expect(corrida.stderr).toContain(MENSAJE_EN_PRODUCCION);
      expect(corrida.stderr).not.toContain("Error en el seed");
    } finally {
      rmSync(medios, { recursive: true, force: true });
    }
  }, 90_000);
});
