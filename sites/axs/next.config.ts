import type { NextConfig } from "next";

/** El CMS local de desarrollo: el mismo que usa `lib/cms.ts` sin variables. */
const CMS_DE_DESARROLLO = "http://localhost:3101";

/** Los archivos de fotos del CMS (`/api/medios/file/<nombre>`, la colección `medios` de Payload): lo único que se optimiza. */
const CAMINO_DE_LAS_FOTOS = "/api/medios/file/**";

type ImagenesDeNext = NonNullable<NextConfig["images"]>;
type PatronDeImagen = Exclude<NonNullable<ImagenesDeNext["remotePatterns"]>[number], URL>;

/** El patrón de las fotos de un origen del CMS, o nada si lo escrito no es una dirección `http(s)://`. */
function patronDe(origen: string | undefined): PatronDeImagen[] {
  if (!origen) return [];
  try {
    const { protocol, hostname, port } = new URL(origen);
    if (protocol !== "https:" && protocol !== "http:") return [];
    return [{ protocol: protocol === "https:" ? "https" : "http", hostname, port, pathname: CAMINO_DE_LAS_FOTOS }];
  } catch {
    return [];
  }
}

/** Una dirección de la propia máquina, que Next 16 no deja optimizar sin `dangerouslyAllowLocalIP`. */
function esLocal({ hostname }: PatronDeImagen): boolean {
  return hostname === "localhost" || hostname === "[::1]" || /^127\./.test(hostname);
}

/**
 * Los orígenes desde los que `next/image` optimiza fotos, leídos al construir (D42): el CMS de producción, la dirección pública de
 * `NEXT_PUBLIC_URL_DEL_CMS` (la de `serverURL` de Payload, con que llegan las fotos), y fuera de producción el CMS local. Ningún otro.
 *
 * Next 16 no optimiza una foto de una dirección local o privada (protege contra pedidos al servidor hacia la red interna): solo la deja
 * con `dangerouslyAllowLocalIP`. Se enciende en desarrollo y en una copia construida contra un CMS local, como la de las mediciones; en
 * producción el CMS es público y queda apagado. Como el único origen permitido es el del CMS y solo su carpeta de fotos, encenderlo no
 * abre otras direcciones de la red.
 */
function imagenesDelCms(): ImagenesDeNext {
  const patrones = [...patronDe(process.env.NEXT_PUBLIC_URL_DEL_CMS), ...(process.env.NODE_ENV === "production" ? [] : patronDe(CMS_DE_DESARROLLO))];
  const sinRepetir = patrones.filter((patron, indice) => patrones.findIndex((otro) => JSON.stringify(otro) === JSON.stringify(patron)) === indice);
  return { remotePatterns: sinRepetir, dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || sinRepetir.some(esLocal) };
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // `next dev` escribiría un AGENTS.md de herramientas en el sitio: sin él, el árbol queda limpio.
  agentRules: false,
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila. Sin `output: "standalone"`: el Dockerfile del sitio
  // lo pone el proyecto 8, o el 7 si lo necesita antes (D40).
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  // Las fotos de la vidriera llegan del CMS, de otro origen (D42): `next/image` las optimiza solo desde sus archivos de fotos.
  images: imagenesDelCms(),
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
    // Todo `/alta/**` es de esta aplicación (D61) y es donde se paga: la dirección no viaja como referente. El `noindex` lo ponen el layout de
    // `alta/` y la regla de `X-Robots-Tag` de abajo. La política de contenido (`frame-ancestors 'none'`, D59, y `frame-src` hacia el dominio de
    // los sitios, que dibuja la vista previa) la pone `proxy.ts` en cada pedido: `headers()` se calcula al construir y deja fijo en el build el
    // dominio, que es del despliegue (nota de D61).
    return [
      {
        source: "/alta/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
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
