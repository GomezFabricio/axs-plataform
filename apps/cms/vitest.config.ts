import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const DIR_CMS = path.dirname(fileURLToPath(import.meta.url));

// La suite corre siempre en UTC, como el CI y el servidor, y no en la hora de la máquina (en Argentina, -03): así los días de cobros, que
// se cuentan en el calendario de Argentina (D50), se prueban con los bordes del día en otra zona (ola final de la revisión de cobros, M4).
// Se fija antes de que arranquen los procesos de los tests, que la heredan.
process.env["TZ"] = "UTC";

export default defineConfig({
  // El `tsconfig.json` deja el JSX como está (`jsx: "preserve"`, lo compila Next): para que los tests
  // puedan importar las vistas `.tsx` del panel, Vitest lo compila con el runtime automático de React
  // (en Vitest 5, sobre Vite 8, la opción se llama `oxc`).
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@payload-config": path.resolve(DIR_CMS, "payload.config.ts"),
      "@": path.resolve(DIR_CMS, "src"),
    },
  },
  test: {
    environment: "node",
    env: { TZ: "UTC" },
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/soporte/preparacionGlobal.ts",
    setupFiles: ["tests/soporte/preparacionArchivo.ts"],
    pool: "forks",
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
