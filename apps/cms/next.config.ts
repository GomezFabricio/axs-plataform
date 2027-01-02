import path from "path";
import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image; tracing starts at the monorepo root.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  logging: {
    // Las rutas del alta llevan la clave del enlace en una cabecera y la aplicación genérica pide la vista con un token, pero el servidor
    // de desarrollo escribe cada pedido con su dirección entera y sus parámetros (la de la vista lleva el `slug` de quien la abre): ninguna
    // del alta se escribe en la terminal. `next start` no registra pedidos; el proxy inverso del despliegue es cosa aparte (D54).
    incomingRequests: { ignore: [/^\/api\/altas(?:[/?#]|$)/] },
  },
};

export default withPayload(nextConfig);
