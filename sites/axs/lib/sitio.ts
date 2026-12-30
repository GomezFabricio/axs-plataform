/**
 * El sitio que sirve la vidriera y su dirección pública (DP6 y DP9 del plan del sitio de Axs).
 */

/** El slug del cliente de la vidriera en el CMS (D3): Axs es un cliente más, con el molde `axs`. Es un identificador, no un texto. */
export const SLUG_DEL_SITIO = "sitio-de-axs";

/**
 * La dirección pública de la vidriera, de `URL_DEL_SITIO_DE_AXS` (la misma que usan los proyectos 5 y 6 para los correos, el CORS y las
 * vueltas del pago, D44). Es la única fuente de `metadataBase`, de las canónicas y del `sitemap`. Vale solo `https://` y el dominio, sin
 * camino, consulta, fragmento ni usuario: cualquier otra forma da `null` y lo avisa en el registro, así un error de despliegue no
 * publica canónicas rotas. Sin la variable, `null` sin aviso (desarrollo).
 */
export function direccionDelSitio(): URL | null {
  const escrita = process.env.URL_DEL_SITIO_DE_AXS?.trim();
  if (!escrita) return null;
  let direccion: URL;
  try {
    direccion = new URL(escrita);
  } catch {
    console.warn("URL_DEL_SITIO_DE_AXS no es una dirección: la vidriera sigue sin canónicas.");
    return null;
  }
  const soloElDominio = direccion.pathname === "/" && direccion.search === "" && direccion.hash === "" && direccion.username === "" && direccion.password === "";
  if (direccion.protocol !== "https:" || !soloElDominio || /[?#]$/.test(escrita)) {
    console.warn("URL_DEL_SITIO_DE_AXS tiene que ser https:// y el dominio, sin camino: la vidriera sigue sin canónicas.");
    return null;
  }
  return direccion;
}

/**
 * Si los buscadores pueden indexar la vidriera (D50): con la dirección y con `INDEXAR_SITIO_DE_AXS=1`, que se pone solo en producción.
 * La dirección existe también en desarrollo y en la copia de prueba, así que sola no alcanza. Decide `robots`, el `sitemap` y el `robots`
 * de los metadatos de cada página.
 */
export function sePuedeIndexar(): boolean {
  return process.env.INDEXAR_SITIO_DE_AXS === "1" && direccionDelSitio() !== null;
}
