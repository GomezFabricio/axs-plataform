import { randomBytes } from "node:crypto";
import { esSlugReservado } from "@axs/cms-client/claves";

/**
 * La dirección del sitio que arma el alta (diseño, sección 5, D7, D59, D77): sale de la marca, la persona no la elige. Es una
 * etiqueta de nombre de dominio (`esSlugDeSubdominio` del proyecto 4): minúsculas ASCII, números y guiones, sin guion en los
 * extremos y de hasta 63 caracteres.
 */

/** El largo de la dirección que sale de la marca, antes de un sufijo. */
const LARGO_MAXIMO_DE_LA_DIRECCION = 40;
/** Hasta qué número se prueba el sufijo `-N` antes de pasar al azar. */
const ULTIMO_SUFIJO_NUMERICO = 50;
const LETRAS_AL_AZAR = 4;

/** De un texto cualquiera a una dirección: sin tildes (`ñ` es `n`), en minúsculas, cualquier otra cosa es un guion. Puede dar `""`. */
function direccionDe(texto: string): string {
  const sinTildes = texto.normalize("NFD").replace(/\p{Mn}/gu, "");
  const plana = sinTildes.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return plana.slice(0, LARGO_MAXIMO_DE_LA_DIRECCION).replace(/-+$/, "");
}

function letrasAlAzar(azar: (largo: number) => Uint8Array): string {
  return Array.from(azar(LETRAS_AL_AZAR), (byte) => String.fromCharCode(97 + (byte % 26))).join("");
}

/**
 * La dirección para una marca. Si la marca no da ninguna letra ni número («✨💄») toma el nombre de la persona y, si tampoco da,
 * `sitio-` con cuatro letras al azar. Un slug reservado lleva `-sitio` al final. Si `tomada` dice que ya existe, prueba `-2`,
 * `-3`, hasta `-50` y después le suma cuatro letras al azar (esa última no se consulta: el índice único del cliente decide, y el
 * reintento de `crearAlta` usa `siguienteDireccion`).
 */
export async function direccionDesdeMarca(
  marca: string,
  nombre: string,
  tomada: (slug: string) => Promise<boolean>,
  azar: (largo: number) => Uint8Array = randomBytes,
): Promise<string> {
  let base = direccionDe(marca) || direccionDe(nombre) || `sitio-${letrasAlAzar(azar)}`;
  if (esSlugReservado(base)) base = `${base}-sitio`;

  if (!(await tomada(base))) return base;
  for (let numero = 2; numero <= ULTIMO_SUFIJO_NUMERICO; numero++) {
    const candidata = `${base}-${numero}`;
    if (!(await tomada(candidata))) return candidata;
  }
  return `${base}-${letrasAlAzar(azar)}`;
}

/** Un sufijo de la secuencia `-2` a `-50`, sin ceros a la izquierda: `perfumes-2024` no lo tiene, es parte de la marca. */
const SUFIJO_NUMERICO = /^(.+)-([2-9]|[1-4][0-9]|50)$/;

/**
 * La dirección que sigue a `slug` para el reintento de la tarea 6: `-2` si no tiene sufijo de la secuencia y el número
 * siguiente si lo tiene (`-50` sigue con `-51`). Nunca da una dirección de más de 63 caracteres para una que salió de
 * `direccionDesdeMarca`.
 */
export function siguienteDireccion(slug: string): string {
  const sufijo = SUFIJO_NUMERICO.exec(slug);
  if (sufijo === null) return `${slug}-2`;
  return `${sufijo[1]}-${Number(sufijo[2]) + 1}`;
}
