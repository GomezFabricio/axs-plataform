/**
 * Lo que `/alta/**` le deja cargar al navegador (tarea 16, D59): ninguna otra página enmarca el pago (`frame-ancestors 'none'`) y el único
 * marco que dibuja es el de la vista previa, que sirve la aplicación genérica desde un subdominio de los sitios (`frame-src`).
 *
 * El dominio de los sitios es el mismo que arma la dirección de la vista en el CMS: `URL_BASE_DE_VISTA_PREVIA_GENERICOS`
 * (`https://{slug}.axs.example`, en desarrollo `http://{slug}.localhost:3102`). Acá el `{slug}` pasa a ser un comodín del subdominio:
 * `https://*.axs.example`. Nada más ancho: ni `*`, ni un esquema suelto, ni otro nombre de dominio.
 *
 * Se arma en cada pedido (`proxy.ts`) y no en `headers()` de `next.config.ts`, que se calcula al construir y deja fijo en el build lo que
 * es del despliegue.
 */

export const VARIABLE_DE_LA_BASE_DE_LOS_SITIOS = "URL_BASE_DE_VISTA_PREVIA_GENERICOS";

const MARCA_DEL_SLUG = "{slug}";
/** En lugar del `{slug}` mientras se juzga la dirección: una etiqueta de dominio válida que no puede ser parte del resto. */
const ETIQUETA_DE_PRUEBA = "etiqueta-de-prueba-del-slug";

/** Los únicos nombres para los que se acepta `http://`: el desarrollo. */
function esServidorLocal(nombre: string): boolean {
  return nombre === "localhost" || nombre === "127.0.0.1" || nombre.endsWith(".localhost");
}

/**
 * El origen de los sitios con un comodín en el subdominio (`https://*.axs.example`), o `null` si la variable no está o no sirve. Sirve una
 * dirección `https://` (o `http://` de un servidor local) con `{slug}` como primera etiqueta del nombre, sin usuario, ruta, parámetros ni
 * fragmento: lo que se escribe en una cabecera nunca sale de un texto que se cuele.
 */
export function origenDeLosSitios(base: string | undefined): string | null {
  const dicha = base?.trim() ?? "";
  if (dicha === "" || dicha.split(MARCA_DEL_SLUG).length !== 2) return null;
  let url: URL;
  try {
    url = new URL(dicha.replace(MARCA_DEL_SLUG, ETIQUETA_DE_PRUEBA));
  } catch {
    return null;
  }
  const vaciaLaRuta = url.pathname === "/" && url.search === "" && url.hash === "";
  const protocoloValido = url.protocol === "https:" || (url.protocol === "http:" && esServidorLocal(url.hostname));
  if (!vaciaLaRuta || !protocoloValido || url.username !== "" || url.password !== "") return null;
  if (!url.hostname.startsWith(`${ETIQUETA_DE_PRUEBA}.`)) return null;
  // El comodín reemplaza la etiqueta; el resto del origen (esquema, dominio y puerto) queda como lo dice la variable.
  return url.origin.replace(ETIQUETA_DE_PRUEBA, "*");
}

/** El valor de `Content-Security-Policy` de las respuestas de `/alta/**`. */
export function politicaDeContenidoDelAlta(base: string | undefined): string {
  const origen = origenDeLosSitios(base);
  return `frame-ancestors 'none'; frame-src ${origen ?? "'none'"}`;
}
