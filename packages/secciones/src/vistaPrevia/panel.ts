// Vive acá porque lo comparten el sitio de Sabrina y la aplicación genérica (DP15). Es una entrada liviana propia
// (`@axs/secciones/panel`) y no sale del barril de `vista-previa`: ese trae `VistaEnVivo`, de cliente, y el `proxy.ts` de cada
// sitio, que corre en cada pedido, importa esta función sin traer nada más (D49).

/** La variable de entorno con la dirección del panel del CMS, el único que puede enmarcar la vista al costado del editor. */
export const VARIABLE_DEL_PANEL = "URL_DEL_PANEL";

/** La variable de entorno con la dirección del sitio de Axs, el único que puede enmarcar la vista del alta (proyecto 6, tarea 15). */
export const VARIABLE_DEL_SITIO_DE_AXS = "URL_DEL_SITIO_DE_AXS";

/** Los únicos nombres para los que se acepta `http://`: el desarrollo. Todo lo demás, `https://`. */
const SERVIDORES_LOCALES = new Set(["localhost", "127.0.0.1"]);

/**
 * El origen (`https://panel.axs.test`, sin ruta ni barra final) de la dirección que dice la variable `nombre`, o `undefined` si no está
 * o no sirve. Es lo que se escribe en `frame-ancestors`, así que sirve solo una dirección `https://` (o `http://` de `localhost` o
 * `127.0.0.1`), sin usuario: nunca un `*` ni un texto que se cuele en una cabecera.
 */
function origenDeLaVariable(nombre: string): string | undefined {
  const dicha = process.env[nombre]?.trim() ?? "";
  if (dicha === "") return undefined;
  let url: URL;
  try {
    url = new URL(dicha);
  } catch {
    return undefined;
  }
  const sirve = url.username === "" && url.password === "" && (url.protocol === "https:" || (url.protocol === "http:" && SERVIDORES_LOCALES.has(url.hostname)));
  return sirve ? url.origin : undefined;
}

/**
 * El origen del panel, leído de `URL_DEL_PANEL`, o `undefined` si la variable no está o no sirve. Es lo que se escribe en
 * `frame-ancestors` y contra lo que la vista compara cada mensaje.
 */
export function origenDelPanel(): string | undefined {
  return origenDeLaVariable(VARIABLE_DEL_PANEL);
}

/**
 * El origen del sitio de Axs, leído de `URL_DEL_SITIO_DE_AXS`, o `undefined` si la variable no está o no sirve (D72: hermana de
 * `origenDelPanel`, con la misma validación). Es lo que la vista del alta escribe en `frame-ancestors`: solo el sitio de Axs la enmarca.
 */
export function origenDelSitioDeAxs(): string | undefined {
  return origenDeLaVariable(VARIABLE_DEL_SITIO_DE_AXS);
}
