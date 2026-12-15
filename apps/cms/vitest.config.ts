import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const DIR_CMS = path.dirname(fileURLToPath(import.meta.url));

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
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/soporte/preparacionGlobal.ts",
    setupFiles: ["tests/soporte/preparacionArchivo.ts"],
    pool: "forks",
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
