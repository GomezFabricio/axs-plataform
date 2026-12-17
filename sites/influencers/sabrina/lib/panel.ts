/** La variable de entorno con la dirección del panel del CMS, el único que puede enmarcar la vista al costado del editor. */
export const VARIABLE_DEL_PANEL = "URL_DEL_PANEL";

/** Los únicos nombres para los que se acepta `http://`: el desarrollo. Todo lo demás, `https://`. */
const SERVIDORES_LOCALES = new Set(["localhost", "127.0.0.1"]);

/**
 * El origen del panel (`https://panel.axs.test`, sin ruta ni barra final), leído de `URL_DEL_PANEL`, o `undefined` si la
 * variable no está o no sirve. Es lo que se escribe en `frame-ancestors` y contra lo que la vista compara cada mensaje,
 * así que sirve solo una dirección `https://` (o `http://` de `localhost` o `127.0.0.1`), sin usuario: nunca un `*` ni
 * un texto que se cuele en una cabecera.
 */
export function origenDelPanel(): string | undefined {
  const dicha = process.env[VARIABLE_DEL_PANEL]?.trim() ?? "";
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
