import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // El tsconfig del sitio deja el JSX en `preserve` (lo compila Next): en los tests se compila con el
  // runtime automático de React, sin `@vitejs/plugin-react` (Vite 8 transforma el JSX con Oxc).
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    // El mismo alias que usa el sitio (`@/lib/...`), apuntando a la carpeta del sitio.
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
