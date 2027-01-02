/**
 * Un valor del contrato (`@axs/cms-client`) en la forma en que lo guarda Payload. La usan la plantilla de un sitio nuevo
 * (`secciones/plantilla.ts`) y las cargas iniciales (`seed/`), que antes tenían cada una la suya (H10 del escaneo previo,
 * D64). Vive acá, y no en `seed/`, porque la plantilla corre en un hook de la colección.
 */

type Registro = Record<string, unknown>;

export function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Una foto del contrato: tiene `url` y `textoAlternativo` (una acción de enlace tiene `url`, pero no texto alternativo). */
export function esFoto(valor: unknown): valor is { url: string; textoAlternativo: string } {
  return esRegistro(valor) && typeof valor["url"] === "string" && "textoAlternativo" in valor;
}

/** Un video del contrato: un objeto cuya única clave es `url`. */
export function esVideo(valor: unknown): valor is { url: string } {
  return esRegistro(valor) && Object.keys(valor).length === 1 && typeof valor["url"] === "string";
}

/** Una foto o un video del contrato: lo que en Payload es el id de un archivo de la biblioteca. */
export type ArchivoDelContrato = { url: string; textoAlternativo: string } | { url: string };

export interface OpcionesDeLaForma {
  /**
   * Qué guardar en lugar de una foto o un video: el id de su archivo (subiéndolo si falta). `nombre` es el título de la
   * sección donde está, que le da nombre a un video. Sin esto, un archivo es un error: la plantilla no trae ninguno.
   */
  archivo?: (archivo: ArchivoDelContrato, nombre: string) => Promise<unknown>;
  /** Lo que ya tiene el documento en ese lugar (ver `enFormaDePayload`). */
  guardado?: unknown;
  nombre?: string;
}

/**
 * Los campos cuyo valor es una lista de opciones de un `select` de varias opciones (los grupos de filtros del catálogo): quedan
 * como lista de textos. Cualquier otra lista de textos sueltos es un `array` de un campo `texto` (`listaDeTextos`).
 */
const LISTAS_DE_OPCIONES: ReadonlySet<string> = new Set(["gruposDeFiltros"]);

/** Lo guardado sin contenido: cada hoja en `null`, con la misma forma (un grupo sigue siendo un grupo). */
function vaciado(guardado: unknown): unknown {
  if (!esRegistro(guardado)) return null;
  return Object.fromEntries(Object.entries(guardado).map(([clave, hijo]) => [clave, vaciado(hijo)]));
}

/**
 * El valor en la forma de Payload: cada lista de textos sueltos como filas `{ texto }` (`listaDeTextos`), cada foto y cada
 * video como lo que devuelve `archivo`, y sin los `null` (Payload rechaza un grupo en `null`, D69 del proyecto 3, y un campo
 * que no viaja queda vacío). Si `guardado` tiene algo donde el contrato trae `null`, va vacío con la forma de lo guardado:
 * así volver a cargar no deja, por ejemplo, una bandera que alguien puso.
 */
export async function enFormaDePayload(valor: unknown, opciones: OpcionesDeLaForma = {}): Promise<unknown> {
  const { archivo, guardado, nombre = "" } = opciones;
  if (Array.isArray(valor)) {
    const filas: unknown[] = [];
    for (const elemento of valor) {
      filas.push(typeof elemento === "string" ? { texto: elemento } : await enFormaDePayload(elemento, { archivo, nombre }));
    }
    return filas;
  }
  if (!esRegistro(valor)) return valor;
  if (esFoto(valor) || esVideo(valor)) {
    if (!archivo) throw new Error(`Un archivo (${valor.url}) sin dónde subirlo: este valor no debería traer fotos ni videos.`);
    return archivo(valor, nombre);
  }
  const campos: Registro = {};
  const tituloDeEste = typeof valor["titulo"] === "string" ? valor["titulo"] : nombre;
  for (const [clave, hijo] of Object.entries(valor)) {
    const guardadoDelHijo = esRegistro(guardado) ? guardado[clave] : undefined;
    if (hijo === null) {
      if (guardadoDelHijo !== undefined && guardadoDelHijo !== null) campos[clave] = vaciado(guardadoDelHijo);
      continue;
    }
    if (LISTAS_DE_OPCIONES.has(clave) && Array.isArray(hijo)) {
      campos[clave] = [...hijo];
      continue;
    }
    campos[clave] = await enFormaDePayload(hijo, { archivo, nombre: tituloDeEste, guardado: guardadoDelHijo });
  }
  return campos;
}
