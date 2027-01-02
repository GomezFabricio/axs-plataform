import {
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ProductoSchema,
  textosDeEjemploDelProducto,
  type FamiliaOlfativa,
  type Genero,
  type Producto as ProductoDelContrato,
} from "@axs/cms-client";
import type { Producto } from "../../payload-types";
import { idDeRelacion } from "../../permisos/persona";
import { aMedioOpcional, aPrecio, type ContextoDeArmado } from "./comunes";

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

/**
 * Un producto guardado en la forma del contrato, o `null` si no puede salir: no es del cliente del sitio, está inactivo, o en lo
 * publicado es de ejemplo o no tiene una foto del cliente (la foto de un producto que se mudó a otro cliente no se sirve, y sin
 * ella el producto tampoco). En la vista previa, sin foto sale con la foto nula (silueta). Cada precio pasa por `aPrecio` con el
 * instante del armado, así una promoción vencida no llega. Lo que el contrato no acepta (un dato guardado saltando las reglas)
 * tampoco sale: un producto roto no puede tirar abajo el sitio entero.
 */
export function aProducto(producto: Producto, contexto: ContextoDeArmado): ProductoDelContrato | null {
  if (idDeRelacion(producto.clienta) !== contexto.clientaId) return null;
  if (producto.activo === false) return null;
  const imagen = aMedioOpcional(producto.imagen, contexto.clientaId);
  if (!contexto.vistaPrevia && (producto.deEjemplo === true || imagen === null || textosDeEjemploDelProducto(producto).length > 0)) return null;
  const armado = ProductoSchema.safeParse({
    id: producto.id,
    nombre: producto.nombre,
    casa: producto.casa,
    descripcion: producto.descripcion || null,
    genero: { clave: producto.genero, etiqueta: etiquetaDeGenero(producto.genero) },
    familia: { clave: producto.familia, etiqueta: etiquetaDeFamilia(producto.familia) },
    notas: { salida: producto.notas?.salida || null, corazon: producto.notas?.corazon || null, fondo: producto.notas?.fondo || null },
    presentaciones: (producto.presentaciones ?? []).map((presentacion) => ({
      etiqueta: presentacion.etiqueta,
      precio: aPrecio(presentacion.precio, contexto.ahora),
    })),
    imagen,
  });
  return armado.success ? armado.data : null;
}

/** Todos los productos que el armado puede mostrar, en el orden en que llegaron (el del panel). */
export function productosDelContexto(contexto: ContextoDeArmado): ProductoDelContrato[] {
  return (contexto.productos ?? []).flatMap((producto) => aProducto(producto, contexto) ?? []);
}

/**
 * Los productos que el armado puede mostrar, por id: de donde eligen las secciones que nombran productos (los destacados y las
 * dos de lujo). Un id que no está acá (desactivado, de otro cliente, inexistente o algo que no es un id) no se muestra.
 */
export function productosDisponibles(contexto: ContextoDeArmado): ReadonlyMap<number, ProductoDelContrato> {
  return new Map(productosDelContexto(contexto).map((producto) => [producto.id, producto]));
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
  return productosDelContexto(contexto)
    .filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null))
    .slice(0, maximo);
}
