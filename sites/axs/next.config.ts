import path from "node:path";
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

/**
 * Los orígenes desde los que `next/image` optimiza fotos, leídos al construir (D42): el CMS de `NEXT_PUBLIC_URL_DEL_CMS` (la dirección
 * pública de `serverURL` de Payload, con que llegan las fotos) y, solo en desarrollo, el CMS local. Ningún otro, y solo su carpeta de
 * fotos.
 *
 * Next 16 no optimiza una foto de una dirección local o privada (protege contra pedidos del servidor a la red interna): solo con
 * `dangerouslyAllowLocalIP`. Se enciende únicamente con `NODE_ENV=development` (un valor raro cierra, no abre) o, para una copia de
 * medición construida contra un CMS local (tareas 15 y 17), con `OPTIMIZAR_FOTOS_DEL_CMS_LOCAL=1`, apagada por omisión y nunca en el
 * despliegue (D89). El optimizador no sigue redirecciones (`maximumRedirects: 0`): Next no vuelve a mirar `remotePatterns` en cada salto
 * y, con el permiso encendido, tampoco si la dirección es privada. Las fotos de Payload se sirven sin redirigir.
 */
function imagenesDelCms(): ImagenesDeNext {
  const enDesarrollo = process.env.NODE_ENV === "development";
  const patrones = [...patronDe(process.env.NEXT_PUBLIC_URL_DEL_CMS), ...(enDesarrollo ? patronDe(CMS_DE_DESARROLLO) : [])];
  const sinRepetir = patrones.filter((patron, indice) => patrones.findIndex((otro) => JSON.stringify(otro) === JSON.stringify(patron)) === indice);
  return {
    remotePatterns: sinRepetir,
    dangerouslyAllowLocalIP: enDesarrollo || process.env.OPTIMIZAR_FOTOS_DEL_CMS_LOCAL === "1",
    maximumRedirects: 0,
  };
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // `next dev` escribiría un AGENTS.md de herramientas en el sitio: sin él, el árbol queda limpio.
  agentRules: false,
  // El servidor autónomo para la imagen del `Dockerfile` (lo puso el 7, que lo necesitó antes que el proyecto 8: D40 del 6, D109); el
  // rastreo de archivos arranca en la raíz del monorepo, como decants.
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  // El build revisa los tipos con un tsconfig que deja afuera `tests/` y `pruebas/`: la imagen no tiene que copiar lo que solo ellos importan
  // (la lista de capturas de la semilla del CMS). `pnpm typecheck` sigue con `tsconfig.json`, que los incluye.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  // Los paquetes compartidos se distribuyen como TS fuente; Next los transpila.
  transpilePackages: ["@axs/cms-client", "@axs/secciones"],
  // Las fotos de la vidriera llegan del CMS, de otro origen (D42): `next/image` las optimiza solo desde sus archivos de fotos.
  images: imagenesDelCms(),
  logging: {
    // La clave del alta viaja en la dirección de `/alta/<clave>`, `/alta/abrir/<clave>` y `/alta/listo/<referencia>`: el servidor de
    // desarrollo no las escribe en la terminal (D54). `/alta` sola, con sus parámetros, no lleva ningún secreto y se sigue
    // registrando. La vista previa lleva su token en la query (`/vista-previa?token=`, `/vista-previa/en-vivo?token=`): tampoco se escribe.
    // `next start` no registra pedidos; el proxy inverso del despliegue es cosa del proyecto 8.
    incomingRequests: { ignore: [/^\/alta\/[^?#]/, /^\/vista-previa(\/en-vivo)?\?/] },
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
      // Ninguna otra página se deja enmarcar (la vidriera y `/legales/arrepentimiento`, la de una obligación legal). Queda afuera lo que ya
      // tiene su política en `proxy.ts`: `/alta` ('none') y `/vista-previa` (el origen del panel), ellas y lo que cuelga de ellas, por tramo: `/altair` no es de `/alta` y lleva el marco. Dos `Content-Security-Policy` se combinan
      // y gana la más estricta, así que una regla de más acá taparía la vista previa en el panel. No depende del despliegue: puede ir al construir.
      {
        source: "/((?!(?:alta|vista-previa)(?:/|$)).*)",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }],
      },
    ];
  },
};

export default nextConfig;
