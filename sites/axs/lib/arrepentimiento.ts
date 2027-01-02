import { completarMarcas } from "./marcas";
import { sePuedeIndexar } from "./sitio";
import { CONTACTO_DE_EJEMPLO, TEXTOS_DEL_SITIO } from "./textos";

/**
 * La página del botón de arrepentimiento (`RUTA_DEL_ARREPENTIMIENTO`, tarea 12b, sección 15 del diseño): adónde manda su formulario, qué
 * plazo dice y los otros dos caminos (el correo y el WhatsApp de Axs). Nada de esto lee el CMS: la página se dibuja aunque no responda.
 */

const T = TEXTOS_DEL_SITIO.formularioDeArrepentimiento;

/** El camino del pedido sin sesión en el CMS (el de `pedirArrepentimiento`, D55 y D65 del proyecto 5). */
const CAMINO_DEL_PEDIDO = "/api/cobros/arrepentimiento";

/**
 * La dirección del `action` del formulario: la que alcanza el navegador de quien lo usa, porque sin JavaScript es el navegador el que
 * manda (B4, D64). Sale de `NEXT_PUBLIC_URL_DEL_CMS` y nunca de `URL_DEL_CMS`, que puede ser una dirección interna (`opcionesDelCms()` la
 * usa en el servidor). En desarrollo, sin la variable, el CMS local, como `opcionesDelCms`; en producción no adivina a quién mandarle lo
 * que la persona escribe: lanza con un mensaje que nombra la variable. `lib/cms.ts` del 6 no cambia.
 */
export function accionDelFormularioDeArrepentimiento(): string {
  const publica = process.env.NEXT_PUBLIC_URL_DEL_CMS?.trim();
  if (publica) return `${publica.replace(/\/+$/, "")}${CAMINO_DEL_PEDIDO}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta NEXT_PUBLIC_URL_DEL_CMS: el formulario de arrepentimiento se manda desde el navegador, a la dirección pública del CMS.");
  }
  return `http://localhost:3101${CAMINO_DEL_PEDIDO}`;
}

/**
 * El plazo de arrepentimiento como lo dice la página (D87 c, D111): los días del parámetro de cobros (`diasDeArrepentimiento`, que llega
 * con los precios públicos) o, sin el dato, el mínimo de la ley. Es el valor de la marca `{plazo}`, en el texto del código y en el
 * documento del CMS.
 */
export function plazoDeArrepentimiento(dias: number | null | undefined): string {
  return dias == null ? T.plazoSinDato : completarMarcas(T.plazoConDias, { dias: String(dias) });
}

/** Los otros dos caminos para pedirlo: el correo y el WhatsApp de Axs, del código (sin el CMS no hay otros). */
export const OTROS_CAMINOS = [
  { direccion: `mailto:${T.correoDeAxs}`, texto: T.correoDeAxs },
  { direccion: `https://wa.me/${T.whatsappDeAxs.numero}`, texto: T.whatsappDeAxs.texto },
] as const;

/** El contacto de Axs que la guarda mira: el correo, el número del enlace de WhatsApp y el texto que lo dice a la vista. */
interface ContactoDeAxs {
  correo: string;
  whatsapp: string;
  textoDelWhatsapp: string;
}

const CONTACTO_DE_HOY: ContactoDeAxs = { correo: T.correoDeAxs, whatsapp: T.whatsappDeAxs.numero, textoDelWhatsapp: T.whatsappDeAxs.texto };

/**
 * La guarda del correo y el WhatsApp de ejemplo (D112): con la señal de indexar (`sePuedeIndexar()`, la de producción), si alguno de los dos
 * sigue siendo el de ejemplo (`CONTACTO_DE_EJEMPLO`), lanza con un mensaje que nombra los textos que faltan. También si las cifras del
 * texto del WhatsApp no son las de su número (D124): el texto se escribe a mano y, al poner el número real, el enlace iría al real y la
 * persona leería el de ejemplo. La página la llama al armarse, así el build de producción no pasa con un correo o un número que no son de
 * Axs. Sin la señal (desarrollo, la copia de prueba), no hace nada.
 */
export function comprobarElContactoDeAxs(contacto: ContactoDeAxs = CONTACTO_DE_HOY): void {
  if (!sePuedeIndexar()) return;
  const deEjemplo = [
    ...(contacto.correo === CONTACTO_DE_EJEMPLO.correo ? ["correoDeAxs"] : []),
    ...(contacto.whatsapp === CONTACTO_DE_EJEMPLO.whatsapp ? ["whatsappDeAxs"] : []),
    ...(contacto.whatsapp !== CONTACTO_DE_EJEMPLO.whatsapp && contacto.textoDelWhatsapp.replace(/\D/g, "") !== contacto.whatsapp ? ["whatsappDeAxs.texto"] : []),
  ];
  if (deEjemplo.length > 0) {
    throw new Error(
      `El botón de arrepentimiento tiene el contacto de ejemplo o un WhatsApp que no dice su número: cambiá ${deEjemplo.join(" y ")} de TEXTOS_DEL_SITIO.formularioDeArrepentimiento (lib/textos.ts) por los reales de Axs antes de publicar.`,
    );
  }
}
