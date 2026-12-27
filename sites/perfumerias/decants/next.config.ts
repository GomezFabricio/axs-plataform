import path from "path";
import type { NextConfig } from "next";
import { reglasDeLaCacheDelMaterial } from "./lib/lujo/cache";
import { MANIFIESTO } from "./lib/lujo/manifiesto";

// Copiado de `sites/perfumerias/casa-benitez/next.config.ts` (D18, D36), con la caché del material de lujo (tarea 17).

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image; tracing starts at the monorepo root.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../../.."),
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila.
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  // Ningún componente usa `next/image`: las fotos del CMS llegan con su dirección completa, también las del fabricante (D35), que
  // viven en el CMS y nunca en `public/`. Sin esto, `/_next/image` respondería en el host del sitio, también con un borrador
  // abierto (D73, S10 de la revisión final; como la aplicación genérica).
  images: {
    unoptimized: true,
  },
  logging: {
    // El token de la vista previa viaja en la dirección de `/vista-previa?token=`: el servidor de desarrollo no la escribe en la
    // terminal, como la aplicación genérica (D72 del proyecto 3).
    incomingRequests: { ignore: [/^\/vista-previa(?:[/?#]|$)/] },
  },
  experimental: {
    // Sin layout común (cada grupo de rutas tiene su layout raíz), el 404 propio va en `app/global-not-found.tsx`, como en la
    // aplicación genérica (DP14).
    globalNotFound: true,
  },
  // El material de lujo (`public/lujo/`, fuera de git) se guarda un año, archivo por archivo del manifiesto (`lib/lujo/cache.ts`).
  async headers() {
    return reglasDeLaCacheDelMaterial(MANIFIESTO);
  },
};

export default nextConfig;
