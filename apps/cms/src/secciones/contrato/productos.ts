import {
  ESTACIONES,
  MOLDES,
  ETIQUETAS_DE_ESTACION,
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_MOMENTO,
  MOMENTOS,
  ProductoSchema,
  anclaDeProducto,
  elMoldeTieneDatosDePerfume,
  textosDeEjemploDelProducto,
  vocabularioDeProducto,
  type ClaveMoldeVigente,
  type FamiliaOlfativa,
  type Genero,
  type Producto as ProductoDelContrato,
} from "@axs/cms-client";
import type { Producto } from "../../payload-types";
import { idDeRelacion } from "../../permisos/persona";
import { aMedioDePrueba, aMedioOpcional, aPrecio, esFotoIlustrativa, type ContextoDeArmado } from "./comunes";

/**
 * Los productos de las secciones de catálogo, destacados y promociones, en la forma del contrato (diseño del molde de
 * perfumerías, sección 9). Los busca antes de armar `productosDelSitio`, con el cliente del sitio leído de la base, y llegan en
 * `ContextoDeArmado.productos`; acá solo se eligen y se arman, sin pedir nada a la base (los mapeadores son síncronos, D33).
 *
 * El armado no da por sentado lo que filtró la búsqueda: un producto que no es del cliente del sitio, uno inactivo y, en lo
 * publicado, uno de ejemplo o sin una foto del cliente no salen nunca. Es la misma regla dos veces a propósito: si una de las
 * dos barreras fallara, la otra sigue en pie (cada una tiene su test).
 *
 * En lo publicado tampoco sale un producto que conserva la casa, la descripción o una nota de uno de ejemplo (D73): los productos
 * no pasan por el borrador del sitio, así que uno renombrado o reactivado después de publicar llegaría al público sin que la regla
 * de publicación lo vea. Esta barrera va solo en el armado, porque la comparación no distingue los espacios de las puntas y una
 * consulta por igualdad sí. La vista previa lo muestra y lo avisa.
 */

/** Cuántas promociones muestra la sección como mucho (diseño, sección 6.3). */
export const MAXIMO_DE_PROMOCIONES = 8;

function etiquetaDeGenero(clave: string): string | undefined {
  return Object.hasOwn(ETIQUETAS_DE_GENERO, clave) ? ETIQUETAS_DE_GENERO[clave as Genero] : undefined;
}

function etiquetaDeFamilia(clave: string): string | undefined {
  return Object.hasOwn(ETIQUETAS_DE_FAMILIA_OLFATIVA, clave) ? ETIQUETAS_DE_FAMILIA_OLFATIVA[clave as FamiliaOlfativa] : undefined;
}

/** El género o la familia en la forma del contrato: nulo si el producto no lo tiene (sección 6.3 del diseño del sitio de decants). */
function claveConEtiqueta(clave: string | null | undefined, etiqueta: (clave: string) => string | undefined): { clave: string; etiqueta: string | undefined } | null {
  return clave === null || clave === undefined || clave === "" ? null : { clave, etiqueta: etiqueta(clave) };
}

/**
 * Lo elegido de una lista cerrada, en el orden del vocabulario y no en el de carga, con su etiqueta. Lo que no es de la lista
 * (un dato guardado saltando las reglas) no sale, y lo repetido sale una vez.
 */
function enElOrdenDelVocabulario<T extends string>(elegidas: readonly string[] | null | undefined, vocabulario: readonly T[], etiquetas: Record<T, string>): Array<{ clave: T; etiqueta: string }> {
  const conjunto = new Set(elegidas ?? []);
  return vocabulario.filter((clave) => conjunto.has(clave)).map((clave) => ({ clave, etiqueta: etiquetas[clave] }));
}

/**
 * Un producto guardado en la forma del contrato, o `null` si no puede salir: no es del cliente del sitio, está inactivo, o en lo
 * publicado es de ejemplo o no tiene una foto del cliente (la foto de un producto que se mudó a otro cliente no se sirve, y sin
 * ella el producto tampoco). En la vista previa, sin foto sale con la foto nula (silueta). Cada precio pasa por `aPrecio` con el
 * instante del armado, así una promoción vencida no llega. Lo que el contrato no acepta (un dato guardado saltando las reglas)
 * tampoco sale: un producto roto no puede tirar abajo el sitio entero.
 *
 * Según el molde del sitio (diseño del molde de comercios, 5.2): en uno sin datos de perfume (comercios) los datos de perfume que el
 * producto conserva de cuando el sitio era de perfumes no se mandan (llegan nulos o vacíos, con la forma de siempre), la categoría sí
 * (sin espacios a los lados, o nula) y un nombre que no deja ancla se ancla como `producto`. En los demás, la categoría llega nula y
 * todo lo demás como siempre. Nada se borra: si el sitio vuelve a su molde, los datos reaparecen.
 */
export function aProducto(producto: Producto, contexto: ContextoDeArmado): ProductoDelContrato | null {
  if (idDeRelacion(producto.clienta) !== contexto.clientaId) return null;
  if (producto.activo === false) return null;
  const imagen = aMedioOpcional(producto.imagen, contexto.clientaId);
  if (!contexto.vistaPrevia && (producto.deEjemplo === true || imagen === null || textosDeEjemploDelProducto(producto).length > 0)) return null;
  const armado = ProductoSchema.safeParse({
    ...enElContrato(producto, contexto, imagen),
    ...(elMoldeTieneDatosDePerfume(contexto.molde) ? { categoria: null } : sinDatosDePerfume(producto)),
    ancla: contexto.anclas?.get(producto.id) ?? anclaDeProducto(producto.casa ?? "", producto.nombre, vocabularioDeProducto(contexto.molde).reservaDelAncla),
  });
  return armado.success ? armado.data : null;
}

/** Lo que llega en lugar de los datos de perfume en un molde que no los tiene, y la categoría guardada. */
function sinDatosDePerfume(producto: Producto) {
  const categoria = producto.categoria?.trim() ?? "";
  return {
    categoria: categoria === "" ? null : categoria,
    genero: null,
    familia: null,
    notasSimples: [],
    notas: { salida: null, corazon: null, fondo: null },
    paraCuando: { momentos: [], estaciones: [], frase: null },
    numeroDeBotella: null,
    imagenDePrueba: null,
    imagenDelDecant: null,
    imagenDelDecantIlustrativa: false,
  };
}

/** El producto en la forma del contrato, con los datos de perfume como están guardados y sin la categoría ni el ancla. */
function enElContrato(producto: Producto, contexto: ContextoDeArmado, imagen: ReturnType<typeof aMedioOpcional>) {
  return {
    id: producto.id,
    nombre: producto.nombre,
    // La marca y el nombre de una opción ya no son obligatorios en la colección (molde de comercios): vacíos llegan como texto vacío.
    casa: producto.casa ?? "",
    descripcion: producto.descripcion || null,
    genero: claveConEtiqueta(producto.genero, etiquetaDeGenero),
    familia: claveConEtiqueta(producto.familia, etiquetaDeFamilia),
    notasSimples: (producto.notasSimples ?? []).map((fila) => fila.nota),
    notas: { salida: producto.notas?.salida || null, corazon: producto.notas?.corazon || null, fondo: producto.notas?.fondo || null },
    paraCuando: {
      momentos: enElOrdenDelVocabulario(producto.paraCuando?.momentos, MOMENTOS, ETIQUETAS_DE_MOMENTO),
      estaciones: enElOrdenDelVocabulario(producto.paraCuando?.estaciones, ESTACIONES, ETIQUETAS_DE_ESTACION),
      frase: producto.paraCuando?.frase || null,
    },
    presentaciones: (producto.presentaciones ?? []).map((presentacion) => ({
      etiqueta: presentacion.etiqueta ?? "",
      precio: aPrecio(presentacion.precio, contexto.ahora),
    })),
    numeroDeBotella: producto.numeroDeBotella || null,
    imagen,
    imagenIlustrativa: esFotoIlustrativa(producto.imagen, contexto.clientaId),
    imagenDePrueba: aMedioDePrueba(producto.imagenDePrueba, contexto),
    // Una foto de producto como la foto 1 (DP5 del rediseño): la marca de ilustrativa viaja y no la saca del contrato, a diferencia
    // de la de prueba. Nunca silueta: nula si falta, si no está poblada o si es de otro cliente, también en la vista previa.
    imagenDelDecant: aMedioOpcional(producto.imagenDelDecant, contexto.clientaId),
    imagenDelDecantIlustrativa: esFotoIlustrativa(producto.imagenDelDecant, contexto.clientaId),
  };
}

/**
 * Si la presentación tiene un monto. Una sin monto es «a consultar» (D19): la opción de ocultarlas del catálogo (sitio de decants,
 * sección 8.4) y la cuenta de la regla de publicación preguntan por esto, así las dos dicen lo mismo.
 */
export function presentacionConMonto(presentacion: { precio?: { monto?: number | null } | null }): boolean {
  return typeof presentacion.precio?.monto === "number";
}

/**
 * Los productos con solo las presentaciones que tienen monto, sin los que no tienen ninguna: lo que muestra un catálogo que
 * oculta lo que no tiene precio.
 */
export function soloLoQueTienePrecio(productos: readonly ProductoDelContrato[]): ProductoDelContrato[] {
  return productos.flatMap((producto) => {
    const presentaciones = producto.presentaciones.filter(presentacionConMonto);
    return presentaciones.length === 0 ? [] : [{ ...producto, presentaciones }];
  });
}

/**
 * Si el sitio entero oculta las presentaciones sin precio (D22 del sitio de decants, decidido por Axs el 2026-12-26): solo si el
 * molde lo declara (`ocultaSinPrecioEnTodoElSitio`) y su catálogo guarda `presentacionesSinPrecio: "ocultar"`. Mira todo catálogo
 * guardado, esté visible o no: es lo que el sitio decidió. En un molde que no lo declara (perfumes, Sabrina), o en un sitio sin
 * catálogo o con uno «a consultar», la opción del catálogo vale solo para el catálogo: Acosta, Rocío y Sabrina no cambian. Quien
 * arma el contexto (`armarContenidoDeSitio` y la vista previa) lo pone en `ocultarSinPrecio`.
 */
export function elSitioOcultaLoQueNoTienePrecio(
  molde: unknown,
  secciones: ReadonlyArray<{ blockType: string; presentacionesSinPrecio?: string | null }> | null | undefined,
): boolean {
  if (typeof molde !== "string" || !Object.hasOwn(MOLDES, molde) || MOLDES[molde as ClaveMoldeVigente].ocultaSinPrecioEnTodoElSitio !== true) return false;
  return (secciones ?? []).some((seccion) => seccion.blockType === "catalogo" && seccion.presentacionesSinPrecio === "ocultar");
}

/** Todos los productos que el armado puede mostrar, en el orden en que llegaron (el del panel). El catálogo aplica su propia opción. */
export function productosDelContexto(contexto: ContextoDeArmado): ProductoDelContrato[] {
  return (contexto.productos ?? []).flatMap((producto) => aProducto(producto, contexto) ?? []);
}

/**
 * Los productos que muestran las secciones que no son el catálogo (destacados, promociones, los combos y las dos de lujo): los
 * del armado, y si el sitio oculta lo que no tiene precio (D22, solo en un molde que lo declara), con solo las presentaciones con monto y sin los que no tienen
 * ninguna. Es la misma función que usa el catálogo con `ocultar`.
 */
export function productosParaMostrar(contexto: ContextoDeArmado): ProductoDelContrato[] {
  const productos = productosDelContexto(contexto);
  return contexto.ocultarSinPrecio === true ? soloLoQueTienePrecio(productos) : productos;
}

/**
 * Los productos que el armado puede mostrar, por id: de donde eligen las secciones que nombran productos (los destacados, los
 * combos y las dos de lujo). Un id que no está acá (desactivado, de otro cliente, inexistente o algo que no es un id) no se
 * muestra, ni uno que el sitio oculta por no tener precio (D22).
 */
export function productosDisponibles(contexto: ContextoDeArmado): ReadonlyMap<number, ProductoDelContrato> {
  return new Map(productosParaMostrar(contexto).map((producto) => [producto.id, producto]));
}

/** El producto que nombra un campo de una sección, si el armado lo puede mostrar; si no, `null`. */
export function productoElegido(elegido: unknown, disponibles: ReadonlyMap<number, ProductoDelContrato>): ProductoDelContrato | null {
  const id = idDeRelacion(elegido);
  return id === undefined ? null : (disponibles.get(id) ?? null);
}

/**
 * Los productos que eligió una sección (los destacados), en el orden elegido y sin repetir. Un id que no está entre los del
 * contexto (desactivado, de otro cliente, inexistente o algo que no es un id) simplemente no está: no se muestra.
 */
export function productosElegidos(elegidos: unknown, contexto: ContextoDeArmado, maximo: number): ProductoDelContrato[] {
  const disponibles = productosDisponibles(contexto);
  const ids = [...new Set((Array.isArray(elegidos) ? elegidos : []).map((elegido) => idDeRelacion(elegido)))];
  return ids.flatMap((id) => (id === undefined ? [] : (disponibles.get(id) ?? []))).slice(0, maximo);
}

/** Los productos con alguna presentación en promoción vigente en el instante del armado, en el orden del panel, hasta `maximo`. */
export function productosEnPromocion(contexto: ContextoDeArmado, maximo: number = MAXIMO_DE_PROMOCIONES): ProductoDelContrato[] {
  return productosParaMostrar(contexto)
    .filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null))
    .slice(0, maximo);
}
