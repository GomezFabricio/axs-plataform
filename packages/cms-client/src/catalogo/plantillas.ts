import type { Ajustes, RubroDeAxs, SeccionDe } from "../tipos";
import { PLANTILLA_AXS } from "./axs/plantilla";
import { PLANTILLA_COMERCIOS } from "./comercios/plantilla";
import type { ClaveMoldeVigente, TipoDeAxs, TipoDeCatalogo } from "./claves";
import type { TipoDeDecants } from "./decants/claves";
import { PLANTILLA_DECANTS } from "./decants/plantilla";
import { PLANTILLA_MARCA_PERSONAL } from "./marcaPersonal/plantilla";
import { PLANTILLA_PERFUMES } from "./perfumes/plantilla";
import type { PresentacionSinPrecio } from "./productos";
import type { ProductoDeEjemplo } from "./perfumes/productosDeEjemplo";
import { esTextoAReemplazar, type TextoAReemplazar } from "./reemplazar";

export { reemplazar, type TextoAReemplazar } from "./reemplazar";
export { PRODUCTOS_DE_EJEMPLO_PERFUMES, type ProductoDeEjemplo, type ProductoDeEjemploDePerfumes } from "./perfumes/productosDeEjemplo";
export { PRODUCTOS_DE_EJEMPLO_COMERCIOS } from "./comercios/productosDeEjemplo";

/**
 * La plantilla de un molde (diseño, sección 7): las secciones y los ajustes con que nace un sitio, con sus textos de
 * ejemplo escritos y ninguna foto. Cada texto es de una de dos clases: a reemplazar (marcado con `reemplazar`: habla del
 * cliente y no se publica tal cual) o aceptable (un rótulo que sirve igual para cualquiera). Admite dos marcadores,
 * `{nombre}` y `{marca}`, que se ponen con los datos de la generación del sitio.
 *
 * Todo es puro: la forma es la del contrato (`ContenidoDeSitioSchema`), sin `id` y con `visible`. Lo que guarda Payload se
 * diferencia en tres cosas, y `textosQueSiguenDeEjemplo` las conoce: el tipo va en `blockType`, cada texto suelto de una
 * lista es una fila `{ texto }` y los `null` no viajan. Los mensajes los arma el CMS (D49).
 */

/**
 * Cada texto libre de `T` puede ir marcado. Los textos de valores cerrados (el tipo, la variante, un ícono, una paleta)
 * no: son una lista de opciones, no algo que el cliente escribe.
 */
export type ConTextosAReemplazar<T> = T extends string
  ? string extends T
    ? T | TextoAReemplazar
    : T
  : T extends ReadonlyArray<infer E>
    ? ReadonlyArray<ConTextosAReemplazar<E>>
    : T extends object
      ? { readonly [K in keyof T]: ConTextosAReemplazar<T[K]> }
      : T;

/**
 * Los ajustes que trae la plantilla. El nombre y el molde son del sitio, la dirección la arma el CMS y la bandera nace
 * vacía.
 */
export type AjustesDeLaPlantilla = Pick<
  Ajustes,
  "paleta" | "estiloDeAnimacion" | "datosDeContacto" | "seo" | "cabecera" | "pie" | "botonFlotante" | "textosDePrecios"
> &
  // Los textos de las fotos ilustrativas: solo los trae la plantilla de decants, vacíos, para que el sitio no muestre la leyenda (D8
  // del rediseño). Sin ellos, el sitio nace con el texto de partida de la colección.
  Partial<Pick<Ajustes, "textosDeFotos">>;

/** Los tipos que nacen de una plantilla: los del catálogo, las exclusivas de decants y las de Axs. */
type TipoDePlantilla = TipoDeCatalogo | TipoDeDecants | TipoDeAxs;

/**
 * Lo que una plantilla escribe de una sección, sin su `id`. Al catálogo le cambia tres cosas, y las tres son del molde y no de la
 * plantilla: el mínimo de los filtros lo decide el molde (`Molde.minimoParaFiltros`) y lo arma el endpoint, así que la plantilla
 * no lo repite (Payload lo descartaría: no es un campo guardado); las etiquetas de los filtros y el prefijo de la ficha también
 * los arma el endpoint según el molde (`vocabularioDeProducto`); y `presentacionesSinPrecio` es un campo del bloque que el
 * contrato no entrega (lo aplica el CMS).
 *
 * A las de Axs, otras dos: cada rubro no trae sus `lugares` (los pone el armado con el parámetro de su molde, sección 11 del diseño del
 * sitio de Axs) y el lujo no trae su `video` (se sube desde el panel y la sección nace oculta, sin él).
 */
type DeLaPlantilla<T extends TipoDePlantilla> = T extends "catalogo"
  ? Omit<SeccionDe<T>, "id" | "minimoParaFiltros" | "etiquetasDeLosFiltros" | "prefijoDeLaFicha"> & {
      minimoParaFiltros?: number;
      presentacionesSinPrecio?: PresentacionSinPrecio;
    }
  : T extends "axsRubros"
    ? Omit<SeccionDe<T>, "id" | "rubros"> & { rubros: Array<Omit<RubroDeAxs, "lugares">> }
    : T extends "axsLujo"
      ? Omit<SeccionDe<T>, "id" | "video">
      : Omit<SeccionDe<T>, "id">;

/** Una sección de un sitio nuevo: la del contrato sin `id`, con si se ve. */
export type SeccionNueva = { [T in TipoDePlantilla]: DeLaPlantilla<T> & { visible: boolean } }[TipoDePlantilla];

export type PlantillaDeSeccion = {
  [T in TipoDePlantilla]: ConTextosAReemplazar<DeLaPlantilla<T>> & { readonly visible: boolean };
}[TipoDePlantilla];

export type PlantillaDeAjustes = ConTextosAReemplazar<AjustesDeLaPlantilla>;

export interface Plantilla {
  molde: ClaveMoldeVigente;
  ajustes: PlantillaDeAjustes;
  /** Una por tipo del molde, en el orden en que nace el sitio. */
  secciones: readonly PlantillaDeSeccion[];
  /**
   * El nombre con que nace un sitio al que no se le puso uno, para un negocio que todavía no eligió el suyo (el de decants). Es un
   * valor fijo: un sitio de este molde no se publica mientras su nombre sea este (regla de publicación del nombre provisorio). Un
   * sitio que Axs creó con un nombre propio no lo tiene, así que no se toma por provisorio. Sin esto, el nombre no bloquea nada.
   */
  nombreProvisorio?: string;
  /**
   * Los productos con que nace el sitio, si el molde muestra productos (el de perfumes, D49 del molde de perfumerías, y el de comercios): el CMS los
   * crea al crear el sitio, solo si el cliente no tiene ninguno, y destaca los tres primeros. Sin foto y de ejemplo: no llegan
   * al público y no dejan publicar mientras estén activos.
   */
  productosDeEjemplo?: readonly ProductoDeEjemplo[];
}

/** Lo que sale de aplicar una plantilla: sus textos con los marcadores puestos y sin marcas. */
export interface DatosDeSitioNuevo {
  ajustes: AjustesDeLaPlantilla;
  secciones: SeccionNueva[];
}

/** Con qué nombre y qué marca se generó un sitio: lo que va en `{nombre}` y `{marca}`. */
export interface GeneracionDelSitio {
  nombre: string;
  marca: string;
}

/** Un texto que sigue igual al de la plantilla: su ruta en la forma de Payload y el nombre del campo. */
export interface TextoDeEjemplo {
  ruta: string;
  /** El campo del contrato: el del texto, o el de su lista si es un texto suelto (`parrafos`). */
  campo: string;
}

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Pone el nombre y la marca en sus marcadores, en una sola pasada: un nombre que trae `{marca}` escrito queda así. */
function conMarcadores(texto: string, generacion: GeneracionDelSitio): string {
  return texto.replace(/\{(nombre|marca)\}/g, (_marcador, clave: "nombre" | "marca") => generacion[clave]);
}

function aplicar(valor: unknown, generacion: GeneracionDelSitio): unknown {
  if (esTextoAReemplazar(valor)) return conMarcadores(valor.aReemplazar, generacion);
  if (typeof valor === "string") return conMarcadores(valor, generacion);
  if (Array.isArray(valor)) return valor.map((elemento) => aplicar(elemento, generacion));
  if (esRegistro(valor)) return Object.fromEntries(Object.entries(valor).map(([clave, hijo]) => [clave, aplicar(hijo, generacion)]));
  return valor;
}

/** Los datos de un sitio nuevo: la plantilla con `{nombre}` y `{marca}` puestos y sin las marcas de los textos a reemplazar. */
export function aplicarPlantilla(plantilla: Plantilla, datos: GeneracionDelSitio): DatosDeSitioNuevo {
  return {
    ajustes: aplicar(plantilla.ajustes, datos) as AjustesDeLaPlantilla,
    secciones: plantilla.secciones.map((seccion) => aplicar(seccion, datos) as SeccionNueva),
  };
}

function rutasDe(valor: unknown, ruta: string, salida: Set<string>): void {
  if (esTextoAReemplazar(valor)) salida.add(ruta);
  else if (Array.isArray(valor)) for (const elemento of valor) rutasDe(elemento, `${ruta}[]`, salida);
  else if (esRegistro(valor)) for (const [clave, hijo] of Object.entries(valor)) rutasDe(hijo, ruta ? `${ruta}.${clave}` : clave, salida);
}

/**
 * Dónde están los textos a reemplazar, sin repetir: `secciones[portada].titulo`,
 * `secciones[testimonios].testimonios[].cita`, `secciones[sobreMi].parrafos[]` (un texto suelto de una lista),
 * `seo.descripcion`. Primero los de las secciones, en su orden, y después los de los ajustes.
 */
export function rutasAReemplazar(plantilla: Plantilla): readonly string[] {
  const salida = new Set<string>();
  for (const { tipo, ...resto } of plantilla.secciones) rutasDe(resto, `secciones[${tipo}]`, salida);
  rutasDe(plantilla.ajustes, "", salida);
  return [...salida];
}

/**
 * Compara `valor` (lo guardado, en la forma de Payload) con `modelo` (lo de la plantilla en ese lugar) y anota en
 * `salida` cada texto a reemplazar que sigue igual. En una lista, cada fila se compara con todos los elementos de la
 * lista de la plantilla: un testimonio de ejemplo cuenta igual aunque se haya movido o se haya borrado otro. Los espacios
 * de las puntas no cuentan.
 */
function comparar(modelo: unknown, valor: unknown, ruta: string, campo: string, generacion: GeneracionDelSitio, salida: Map<string, TextoDeEjemplo>): void {
  if (esTextoAReemplazar(modelo)) {
    if (typeof valor === "string" && valor.trim() === conMarcadores(modelo.aReemplazar, generacion).trim()) salida.set(ruta, { ruta, campo });
    return;
  }
  if (Array.isArray(modelo)) {
    if (!Array.isArray(valor)) return;
    valor.forEach((fila: unknown, indice) => {
      for (const elemento of modelo) {
        // Un texto suelto de una lista se guarda como la fila `{ texto }` (`listaDeTextos` del CMS).
        if (typeof elemento === "string" || esTextoAReemplazar(elemento)) {
          comparar(elemento, esRegistro(fila) ? fila["texto"] : undefined, `${ruta}.${indice}.texto`, campo, generacion, salida);
        } else {
          comparar(elemento, fila, `${ruta}.${indice}`, campo, generacion, salida);
        }
      }
    });
    return;
  }
  if (esRegistro(modelo) && esRegistro(valor)) {
    for (const [clave, hijo] of Object.entries(modelo)) comparar(hijo, valor[clave], `${ruta}.${clave}`, clave, generacion, salida);
  }
}

/** Lo que identifica a una sección y no es contenido: no se compara. */
const CAMPOS_DE_LA_SECCION = ["tipo", "variante", "visible"];

/**
 * Los textos a reemplazar de `datos` (un documento de `sitios`, en la forma de Payload) que siguen iguales a los de la
 * plantilla con los marcadores puestos con `generacion`. Se miran las secciones visibles (una oculta no se publica) y los
 * ajustes, que se ven siempre. Cada sección se compara con la de su tipo en la plantilla. La ruta es la de Payload:
 * `secciones.2.titulo`, `secciones.0.parrafos.1.texto`, `seo.titulo`.
 */
export function textosQueSiguenDeEjemplo(
  datos: Record<string, unknown>,
  plantilla: Plantilla,
  generacion: GeneracionDelSitio,
): ReadonlyArray<TextoDeEjemplo> {
  const salida = new Map<string, TextoDeEjemplo>();
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  secciones.forEach((fila: unknown, indice) => {
    if (!esRegistro(fila) || fila["visible"] !== true) return;
    const modelo = plantilla.secciones.find((seccion) => seccion.tipo === fila["blockType"]);
    if (!modelo) return;
    for (const [clave, hijo] of Object.entries(modelo)) {
      if (!CAMPOS_DE_LA_SECCION.includes(clave)) comparar(hijo, fila[clave], `secciones.${indice}.${clave}`, clave, generacion, salida);
    }
  });
  for (const [clave, hijo] of Object.entries(plantilla.ajustes)) comparar(hijo, datos[clave], clave, clave, generacion, salida);
  return [...salida.values()];
}

/** La plantilla de cada molde que tiene una. Un molde sin plantilla (el de Sabrina, a medida) nace vacío. */
export const PLANTILLAS: Readonly<Partial<Record<ClaveMoldeVigente, Plantilla>>> = {
  marcaPersonal: PLANTILLA_MARCA_PERSONAL,
  perfumes: PLANTILLA_PERFUMES,
  decants: PLANTILLA_DECANTS,
  axs: PLANTILLA_AXS,
  comercios: PLANTILLA_COMERCIOS,
};

/**
 * ¿Ese nombre es el de un producto de ejemplo de alguna plantilla? Los espacios de las puntas no cuentan, como en los textos de
 * ejemplo. Un producto de ejemplo deja de serlo cuando tiene foto y un nombre que no es ninguno de estos.
 */
export function esNombreDeEjemplo(nombre: unknown): boolean {
  if (typeof nombre !== "string") return false;
  return todosLosProductosDeEjemplo().some((producto) => producto.nombre.trim() === nombre.trim());
}

function todosLosProductosDeEjemplo(): ProductoDeEjemplo[] {
  return Object.values(PLANTILLAS).flatMap((plantilla) => plantilla?.productosDeEjemplo ?? []);
}

let textosDeLosEjemplosArmados: { casas: Set<string>; descripciones: Set<string>; notas: Set<string> } | undefined;

/** Los textos de todos los productos de ejemplo, sin los espacios de las puntas. Se arman una vez: las plantillas no cambian. */
function textosDeLosEjemplos(): { casas: Set<string>; descripciones: Set<string>; notas: Set<string> } {
  if (!textosDeLosEjemplosArmados) {
    const ejemplos = todosLosProductosDeEjemplo();
    textosDeLosEjemplosArmados = {
      casas: new Set(ejemplos.map((ejemplo) => ejemplo.casa.trim())),
      descripciones: new Set(ejemplos.map((ejemplo) => ejemplo.descripcion.trim())),
      notas: new Set(ejemplos.flatMap((ejemplo) => Object.values(ejemplo.notas ?? {}).map((nota) => nota.trim()))),
    };
  }
  return textosDeLosEjemplosArmados;
}

/** Los textos de un producto que se comparan con los de los productos de ejemplo, en el orden en que se nombran. */
export const TEXTOS_DE_UN_PRODUCTO = ["casa", "descripcion", "salida", "corazon", "fondo"] as const;
export type TextoDeUnProducto = (typeof TEXTOS_DE_UN_PRODUCTO)[number];

/** Lo que se compara de un producto guardado: puede faltar cualquier texto. */
export interface TextosDeUnProducto {
  casa?: string | null;
  descripcion?: string | null;
  notas?: { salida?: string | null; corazon?: string | null; fondo?: string | null } | null;
}

/**
 * Los textos de un producto que siguen siendo, por igualdad y sin los espacios de las puntas, los de algún producto de ejemplo
 * de alguna plantilla (D72): la casa con las casas, la descripción con las descripciones y cada nota con cualquier nota de
 * ejemplo. Un texto vacío no cuenta. Sirve para que un producto que dejó de ser de ejemplo (cambió el nombre y la foto) no
 * publique la casa, la descripción o las notas inventadas.
 */
export function textosDeEjemploDelProducto(producto: TextosDeUnProducto): TextoDeUnProducto[] {
  const { casas, descripciones, notas } = textosDeLosEjemplos();
  const de = (texto: string | null | undefined, conjunto: Set<string>) => typeof texto === "string" && texto.trim() !== "" && conjunto.has(texto.trim());
  const valores: Record<TextoDeUnProducto, boolean> = {
    casa: de(producto.casa, casas),
    descripcion: de(producto.descripcion, descripciones),
    salida: de(producto.notas?.salida, notas),
    corazon: de(producto.notas?.corazon, notas),
    fondo: de(producto.notas?.fondo, notas),
  };
  return TEXTOS_DE_UN_PRODUCTO.filter((campo) => valores[campo]);
}
