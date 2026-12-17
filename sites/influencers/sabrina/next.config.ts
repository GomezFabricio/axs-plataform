import path from "path";
import type { NextConfig } from "next";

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
};

export default nextConfig;
