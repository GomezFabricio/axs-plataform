/**
 * Las palabras de perfume que un sitio de comercios no dice (diseño del molde de comercios, 5.3). Copia de la original, en
 * `apps/cms/tests/soporte/palabrasDePerfume.ts`: esta aplicación no depende de `apps/cms`.
 */
export const PALABRAS_DE_PERFUME = /perfum|fragan|olfat|decant|#perfume\//i;

/** Cada atributo que una persona lee o sigue: el destino de un enlace, el ancla, el texto alternativo y el rótulo accesible. */
const ATRIBUTOS_QUE_SE_LEEN = /\s(?:href|id|alt|aria-label|title|placeholder)="([^"]*)"/g;

/**
 * Lo que dice un HTML dibujado: su texto visible (sin las etiquetas ni las hojas de estilo) y los atributos que se leen o se siguen.
 * Los nombres de las clases quedan afuera (F7 del molde de comercios): son del paquete de secciones, compartidas con perfumes y
 * decants, y cambiarlos cambiaría el HTML de esos sitios.
 */
export function loQueSeLee(html: string): string[] {
  const sinEstilos = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, " ");
  const atributos = [...sinEstilos.matchAll(ATRIBUTOS_QUE_SE_LEEN)].map((encontrado) => encontrado[1]!);
  const texto = sinEstilos
    .replace(/<[^>]+>/g, "\n")
    .split("\n")
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);
  return [...texto, ...atributos];
}

/** Lo que dice un HTML que es una palabra de perfume, o `[]`. */
export function palabrasDePerfumeEn(html: string): string[] {
  return loQueSeLee(html).filter((texto) => PALABRAS_DE_PERFUME.test(texto));
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Cada texto de un valor: los valores y no las claves, porque el contrato de un producto trae `imagenDelDecant`, nula, en todos los
 * moldes (lo mismo mira `packages/cms-client/tests/plantilla-de-comercios.test.ts`).
 */
export function textosDe(valor: unknown, salida: string[] = []): string[] {
  if (typeof valor === "string") salida.push(valor);
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, salida));
  else if (esRegistro(valor)) Object.values(valor).forEach((hijo) => textosDe(hijo, salida));
  return salida;
}
