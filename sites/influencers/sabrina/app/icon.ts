import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { PALETA_NEUTRA, PALETA_SABRINA_ROSA } from "@axs/secciones/paletas";
import { SLUG_DEL_SITIO } from "@/lib/sitio";

/**
 * El ícono de la pestaña. Con el servicio disponible es la marca de siempre, la «S» sobre el rosa con el acento y el fondo de la Rosa:
 * el mismo SVG, byte por byte, que el `app/icon.svg` fijo que reemplaza, así la pestaña se ve igual. Sin servicio (el sitio muestra la
 * página neutra, sección 18 del diseño de cobros, D12: «sin marca de la clienta») es un cuadrado de la paleta neutra, sin la inicial.
 *
 * Es un archivo y no `metadata.icons`: en Next el ícono por archivo le gana al de los metadatos. El ícono no es motivo para que la pestaña
 * falle: si el CMS no responde, se dibuja la marca de siempre.
 */
export const size = { width: 64, height: 64 };
export const contentType = "image/svg+xml";

const MARCA = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="${PALETA_SABRINA_ROSA.acento}"/>
  <text x="32" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="38" fill="${PALETA_SABRINA_ROSA.fondo}">S</text>
</svg>
`;

const NEUTRO = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="${PALETA_NEUTRA.acentoSuave}"/>
</svg>
`;

async function sinServicio(): Promise<boolean> {
  try {
    await obtenerSitio(SLUG_DEL_SITIO);
    return false;
  } catch (error) {
    return error instanceof SitioNoDisponible;
  }
}

export default async function Icono(): Promise<Response> {
  return new Response((await sinServicio()) ? NEUTRO : MARCA, { headers: { "Content-Type": contentType } });
}
