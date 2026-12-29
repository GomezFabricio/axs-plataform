import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // `next dev` escribiría un AGENTS.md de herramientas en el sitio: sin él, el árbol queda limpio.
  agentRules: false,
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila. Sin `output: "standalone"`: el Dockerfile del sitio
  // lo pone el proyecto 8, o el 7 si lo necesita antes (D40).
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  // El sitio no usa `next/image` todavía: sin esto, `/_next/image` quedaría abierto al optimizador sin que nada lo pida.
  images: {
    unoptimized: true,
  },
  logging: {
    // La clave del alta viaja en la dirección de `/alta/<clave>`, `/alta/abrir/<clave>` y `/alta/listo/<referencia>`: el servidor de
    // desarrollo no las escribe en la terminal (D54). `/alta` sola, con sus parámetros, no lleva ningún secreto y se sigue
    // registrando. `next start` no registra pedidos; el proxy inverso del despliegue es cosa del proyecto 8.
    incomingRequests: { ignore: [/^\/alta\/[^?#]/] },
  },
  experimental: {
    // Sin layout común (cada grupo de rutas tiene su layout raíz), el 404 propio va en `app/global-not-found.tsx` (D61).
    globalNotFound: true,
  },
  async headers() {
    // Todo `/alta/**` es de esta aplicación (D61) y es donde se paga: ninguna otra página puede enmarcarlo (`frame-ancestors 'none'`,
    // D59) y la dirección no viaja como referente. El `noindex` lo ponen el layout de `alta/` y la regla de `X-Robots-Tag` de abajo. El `frame-src` hacia el
    // dominio de los sitios lo suma la tarea 16, que dibuja el marco: si sale de una variable de entorno, `headers()` se calcula al
    // construir y queda fijo en el build (nota de D61).
    return [
      {
        source: "/alta/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      // Debajo de `/alta` no se indexa nada (la puerta de entrada, `/alta` sola, queda afuera: `:path+` pide al menos un tramo). El layout
      // de `alta/` pone el `robots` de las páginas; esto cubre también lo que no es una página, como el manejador de `abrir`.
      {
        source: "/alta/:path+",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
