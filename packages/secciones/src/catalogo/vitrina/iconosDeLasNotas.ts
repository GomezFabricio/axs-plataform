import { claveDeComparacion } from "@axs/cms-client/claves";

/**
 * Los íconos de Phosphor que puede llevar una nota de la pirámide (DP4 del rediseño de los sitios, la tabla de la v3 de
 * `direcciones.md`). Están todos en `@phosphor-icons/web` 2.1.2, la versión que cargan los sitios. Es una lista propia de la ficha, no
 * la de `ICONOS` del CMS: el cliente no elige estos íconos, salen del nombre de la nota (L6 del preflight).
 */
export const ICONOS_DE_LAS_NOTAS = ["orange-slice", "flower", "leaf", "tree", "tree-evergreen", "plant", "cookie", "coffee", "waves"] as const;

export type IconoDeNota = (typeof ICONOS_DE_LAS_NOTAS)[number];

/**
 * Qué nota nombra cada ícono, escrita como la deja `claveDeComparacion` (sin mayúsculas ni tildes). Solo donde un ícono nombra bien la
 * nota: los cítricos, las flores, las hierbas y hojas, las maderas, las coníferas, el vetiver y el musgo, lo gourmand y el caramelo, el
 * café y la sal marina. Las frutas, las especias, las resinas y los almizcles van sin ícono: ninguno de la lista los nombra.
 *
 * Las de una palabra valen también como primera palabra de la nota («Limón italiano», «Madera de deriva», «Flor de naranjo»); las de
 * dos, solo enteras («Notas verdes»: «notas» sola no nombra nada).
 */
const NOTAS_POR_ICONO: Readonly<Record<IconoDeNota, readonly string[]>> = {
  "orange-slice": ["bergamota", "limon", "lima", "mandarina", "naranja", "pomelo", "yuzu", "citricos"],
  flower: ["azahar", "calendula", "flor", "gardenia", "geranio", "iris", "jazmin", "lavanda", "lirio", "magnolia", "neroli", "peonia", "rosa", "tuberosa", "violeta"],
  leaf: ["albahaca", "menta", "romero", "salvia", "tabaco", "notas verdes"],
  tree: ["abedul", "madera", "maderas", "oud", "sandalo", "notas amaderadas"],
  "tree-evergreen": ["abeto", "cedro", "cipres", "enebro", "pino"],
  plant: ["musgo", "vetiver"],
  cookie: ["caramelo", "praline", "acorde gourmand"],
  coffee: ["cafe"],
  waves: ["sal marina", "notas marinas"],
};

const ICONO_DE_CADA_NOTA: ReadonlyMap<string, IconoDeNota> = new Map(
  ICONOS_DE_LAS_NOTAS.flatMap((icono) => NOTAS_POR_ICONO[icono].map((nota) => [nota, icono] as const)),
);

/**
 * El ícono de una nota, o nulo si ninguno la nombra: se busca la nota entera y, si no está, su primera palabra, las dos con
 * `claveDeComparacion` («LIMON», «Limón italiano» y «limón» dan `orange-slice`). Quien lo dibuja lo esconde del lector
 * (`aria-hidden`): la nota ya dice lo que es.
 */
export function iconoDeLaNota(nota: string): IconoDeNota | null {
  const clave = claveDeComparacion(nota).replace(/\s+/g, " ");
  if (clave === "") return null;
  return ICONO_DE_CADA_NOTA.get(clave) ?? ICONO_DE_CADA_NOTA.get(clave.split(" ")[0]!) ?? null;
}
