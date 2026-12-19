import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image; tracing starts at the monorepo root.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila.
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // Sin layout común (cada grupo de rutas tiene su layout raíz), el 404 propio va en `app/global-not-found.tsx` (DP14).
    globalNotFound: true,
  },
};

export default nextConfig;
