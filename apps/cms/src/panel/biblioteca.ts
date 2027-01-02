import { TEXTOS_DEL_PANEL } from "./textos";

/**
 * Las decisiones de la biblioteca de fotos y videos que no necesitan navegador: qué se muestra con cada
 * filtro, a qué biblioteca va lo que se suelta y qué dice cada archivo de dónde se usa. Módulo puro (no
 * importa `payload`): lo usa el componente de cliente de `Biblioteca`.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.biblioteca;

export type FiltroDeLaBiblioteca = "todo" | "fotos" | "videos";

type Coleccion = "medios" | "videos";

/** Los archivos que se ven con ese filtro, en el mismo orden. */
export function filtrarArchivos<T extends { coleccion: Coleccion }>(archivos: readonly T[], filtro: FiltroDeLaBiblioteca): T[] {
  if (filtro === "todo") return [...archivos];
  const coleccion: Coleccion = filtro === "fotos" ? "medios" : "videos";
  return archivos.filter((archivo) => archivo.coleccion === coleccion);
}

/**
 * A qué biblioteca va lo que se suelta, según el tipo de cada archivo. Fotos y videos juntos no se suben
 * en un mismo cajón (cada biblioteca acepta un solo tipo): `mezcla`. Un archivo que no es foto ni video no
 * cuenta (el cajón de Payload lo descarta con su propio aviso); si no queda ninguno, `ninguno`.
 */
export function destinoDeLaSubida(tipos: readonly string[]): Coleccion | "mezcla" | "ninguno" {
  const hayFotos = tipos.some((tipo) => tipo.startsWith("image/"));
  const hayVideos = tipos.some((tipo) => tipo.startsWith("video/"));
  if (hayFotos && hayVideos) return "mezcla";
  if (hayFotos) return "medios";
  if (hayVideos) return "videos";
  return "ninguno";
}

/** Une con comas y «y» antes del último: «Portada», «Portada y Reels», «Portada, Reels y Contacto». */
function unir(secciones: readonly string[]): string {
  if (secciones.length <= 1) return secciones.join("");
  return `${secciones.slice(0, -1).join(", ")}${TEXTOS.unirY}${secciones[secciones.length - 1]}`;
}

/**
 * Lo que dice un archivo bajo su título: qué es y dónde se usa. Quien no ve el sitio (`mostrarUsos` en
 * falso) solo ve qué es: decirle «sin usar» sería afirmar algo que no puede comprobar.
 */
export function lineaDelArchivo(archivo: { coleccion: Coleccion; enUso: readonly string[] }, mostrarUsos: boolean): string {
  const tipo = archivo.coleccion === "medios" ? TEXTOS.foto : TEXTOS.video;
  if (!mostrarUsos) return tipo;
  const uso = archivo.enUso.length === 0 ? TEXTOS.sinUsar : TEXTOS.enUso.replace("{{secciones}}", unir(archivo.enUso));
  return `${tipo}, ${uso}`;
}
