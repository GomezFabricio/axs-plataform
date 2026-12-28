import { origenDelSitioDeAxs } from "@/cobros/servicios/avisar";
import { TEXTO_DEL_ENLACE_DE_VUELTA, TITULO_DE_LAS_PAGINAS_DEL_ARREPENTIMIENTO } from "@/cobros/textos";

/**
 * Las páginas mínimas del arrepentimiento sin sesión (sección 14, D65): la respuesta del formulario sin JavaScript y las del enlace del
 * correo. Sin scripts, sin cookies y sin nada de afuera: la política de contenido no deja cargar nada y solo deja mandar un formulario al
 * mismo CMS. Ningún buscador las guarda, ninguna caché tampoco, y el navegador no manda la dirección (que lleva el token) a otro sitio.
 * Todo texto llega escapado.
 */

export interface ContenidoDeLaPagina {
  /** Los párrafos, en orden. */
  parrafos: readonly string[];
  /** Un formulario que se manda a esta misma dirección, con un solo botón. */
  formulario?: { accion: string; boton: string };
}

const CABECERAS_DE_LAS_PAGINAS: Readonly<Record<string, string>> = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

export function escaparHtml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Los tokens de diseño de la página: un solo acento y una sombra tintada, como CSS variables. */
const ESTILO = `
:root { --fondo: #f6f3ee; --texto: #2b2723; --suave: #6b635b; --acento: #7a4b2a; --superficie: #fffdf9; --sombra: 0 10px 30px rgba(122, 75, 42, 0.12); }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; background: var(--fondo); color: var(--texto);
  font: 1rem/1.6 ui-sans-serif, system-ui, sans-serif; }
main { max-width: 34rem; width: 100%; background: var(--superficie); border-radius: 0.75rem; padding: 2rem; box-shadow: var(--sombra); }
h1 { font-size: 1.375rem; line-height: 1.3; margin: 0 0 1rem; }
p { margin: 0 0 1rem; }
form { margin: 1.5rem 0 1rem; }
button { font: inherit; font-weight: 600; color: var(--superficie); background: var(--acento); border: 0; border-radius: 0.5rem; padding: 0.75rem 1.25rem; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 3px solid var(--acento); outline-offset: 3px; }
a { color: var(--acento); }
.vuelta { color: var(--suave); font-size: 0.9375rem; margin-top: 1.5rem; }
`;

/** El HTML de la página, con el enlace de vuelta a `URL_DEL_SITIO_DE_AXS` si la variable está bien. */
export function paginaDelArrepentimiento(contenido: ContenidoDeLaPagina): string {
  const origen = origenDelSitioDeAxs();
  const parrafos = contenido.parrafos.map((parrafo) => `<p>${escaparHtml(parrafo)}</p>`).join("");
  const formulario =
    contenido.formulario === undefined
      ? ""
      : `<form method="post" action="${escaparHtml(contenido.formulario.accion)}"><button type="submit">${escaparHtml(contenido.formulario.boton)}</button></form>`;
  const vuelta = origen === null ? "" : `<p class="vuelta"><a href="${escaparHtml(origen)}">${escaparHtml(TEXTO_DEL_ENLACE_DE_VUELTA)}</a></p>`;
  const titulo = escaparHtml(TITULO_DE_LAS_PAGINAS_DEL_ARREPENTIMIENTO);
  return (
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<meta name="robots" content="noindex, nofollow"><title>${titulo}</title><style>${ESTILO}</style></head>` +
    `<body><main><h1>${titulo}</h1>${parrafos}${formulario}${vuelta}</main></body></html>`
  );
}

/** La respuesta con la página, sin caché y con las cabeceras de arriba. */
export function respuestaConPagina(contenido: ContenidoDeLaPagina, estado: number, cabeceras: Record<string, string> = {}): Response {
  return new Response(paginaDelArrepentimiento(contenido), { status: estado, headers: { ...CABECERAS_DE_LAS_PAGINAS, ...cabeceras } });
}
