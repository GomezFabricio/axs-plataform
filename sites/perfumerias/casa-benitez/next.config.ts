import path from "path";
import type { NextConfig } from "next";

// Copiado de `sites/influencers/sabrina/next.config.ts` (D36), con la caché del material de lujo y el registro sin el token.

/**
 * El material de lujo (`public/lujo/`, fuera de git) se guarda un año en el navegador (D67): el producto estrella suelta los cuadros
 * que salen de su ventana y los vuelve a pedir (D66), y así no los descarga otra vez. Cada dirección del manifiesto lleva la versión
 * de su contenido (`?v=`, `pruebas/lujo/armarManifiesto.mjs`): un archivo rehecho tiene otra dirección y nunca se sirve uno viejo.
 */
const CACHE_DEL_MATERIAL = "public, max-age=31536000, immutable";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image; tracing starts at the monorepo root.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../../.."),
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila.
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  logging: {
    // El token de la vista previa viaja en la dirección de `/vista-previa?token=`: el servidor de desarrollo no la escribe en la
    // terminal, como la aplicación genérica (D72 del proyecto 3).
    incomingRequests: { ignore: [/^\/vista-previa(?:[/?#]|$)/] },
  },
  async headers() {
    return [{ source: "/lujo/:ruta*", headers: [{ key: "Cache-Control", value: CACHE_DEL_MATERIAL }] }];
  },
};

export default nextConfig;
