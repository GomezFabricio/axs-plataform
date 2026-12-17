/**
 * Para comparar lo que el CMS sirve con el contenido de referencia: encontrar las fotos y los videos de una
 * respuesta, y quitar lo único que depende de dónde se guarda el archivo. Lo comparten los tests de los dos
 * endpoints públicos (`/api/sitios/sabrina` y `/api/sitios/<slug>/contenido`).
 */

export type Imagen = { ruta: string; imagen: Record<string, unknown> };
export type VideoEncontrado = { ruta: string; video: Record<string, unknown> };

/** Una imagen es cualquier objeto con `url` y `textoAlternativo` (las redes tienen `url` sin texto alternativo). */
function esImagen(valor: unknown): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor) &&
    typeof (valor as Record<string, unknown>)["url"] === "string" &&
    typeof (valor as Record<string, unknown>)["textoAlternativo"] === "string"
  );
}

/**
 * Un video es un objeto que trae solo `url` (VideoSchema). Sin texto alternativo no es una imagen,
 * y con una sola clave no se confunde con una red, que trae `url` junto a su icono y su etiqueta.
 */
function esVideo(valor: unknown): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor) &&
    Object.keys(valor).length === 1 &&
    typeof (valor as Record<string, unknown>)["url"] === "string"
  );
}

/** Los objetos de una estructura que cumplen `reconoce`, con la ruta donde está cada uno (por ejemplo `hero.escenas.0.imagen`). */
function buscar(
  valor: unknown,
  reconoce: (valor: unknown) => valor is Record<string, unknown>,
  ruta = "",
): Array<{ ruta: string; objeto: Record<string, unknown> }> {
  if (reconoce(valor)) return [{ ruta, objeto: valor }];
  if (Array.isArray(valor)) return valor.flatMap((v, i) => buscar(v, reconoce, `${ruta}.${i}`));
  if (typeof valor === "object" && valor !== null) {
    return Object.entries(valor).flatMap(([clave, v]) => buscar(v, reconoce, ruta ? `${ruta}.${clave}` : clave));
  }
  return [];
}

/** Todas las imágenes de una estructura, con la ruta donde está cada una. */
export function imagenesDe(valor: unknown): Imagen[] {
  return buscar(valor, esImagen).map(({ ruta, objeto }) => ({ ruta, imagen: objeto }));
}

/** Todos los videos de una estructura, con la ruta donde está cada uno (por ejemplo `reels.reels.0.video`). */
export function videosDe(valor: unknown): VideoEncontrado[] {
  return buscar(valor, esVideo).map(({ ruta, objeto }) => ({ ruta, video: objeto }));
}

/**
 * Copia de la estructura sin `url`, `ancho` ni `alto` en cada imagen, ni `url` en cada video: lo
 * único que depende de dónde se guarda el archivo.
 */
export function sinDatosDelArchivo(valor: unknown): unknown {
  if (esImagen(valor)) {
    const { url: _url, ancho: _ancho, alto: _alto, ...resto } = valor;
    return resto;
  }
  if (esVideo(valor)) {
    const { url: _url, ...resto } = valor;
    return resto;
  }
  if (Array.isArray(valor)) return valor.map(sinDatosDelArchivo);
  if (typeof valor === "object" && valor !== null) {
    return Object.fromEntries(Object.entries(valor).map(([clave, v]) => [clave, sinDatosDelArchivo(v)]));
  }
  return valor;
}

/**
 * Copia del contenido sin el `id` de cada sección: Payload se lo pone al guardarla y el contenido de
 * referencia usa el tipo como `id`.
 */
export function sinIdDeSecciones<T extends { secciones: Array<Record<string, unknown>> }>(contenido: T): T {
  return { ...contenido, secciones: contenido.secciones.map(({ id: _id, ...resto }) => resto) };
}
