import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image; tracing starts at the monorepo root.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila.
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  // Ningún componente usa `next/image`: las fotos del CMS llegan con su dirección completa y las del muestrario se sirven tal cual. Sin
  // esto, `/_next/image` (que el proxy deja afuera) respondería en todos los hosts, también en el de un cliente con un borrador abierto.
  images: {
    unoptimized: true,
  },
  logging: {
    // El token de la vista previa viaja en la dirección de `/vista-previa?token=` (el panel abre esa dirección): el servidor de
    // desarrollo no la escribe en la terminal. `next start` no registra pedidos; el proxy inverso del despliegue es cosa aparte (D72).
    incomingRequests: { ignore: [/^\/vista-previa(?:[/?#]|$)/] },
  },
  experimental: {
    // Sin layout común (cada grupo de rutas tiene su layout raíz), el 404 propio va en `app/global-not-found.tsx` (DP14).
    globalNotFound: true,
  },
};

export default nextConfig;
