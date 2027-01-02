import type { Precio } from "../../tipos";
import type { FamiliaOlfativa, Genero } from "../productos";

/**
 * Un producto de ejemplo de una plantilla (diseño del molde de perfumerías, sección 7): lo que el CMS guarda en la colección de
 * productos al crear el sitio, sin foto, con las claves del género y la familia. Lo guarda el hook de la plantilla
 * (`llenarConLaPlantilla`) como del cliente del sitio y con `deEjemplo` encendido.
 */
export interface ProductoDeEjemplo {
  nombre: string;
  /** La marca; vacía si el producto no la tiene (la gorra de ejemplo de comercios). */
  casa: string;
  /** La categoría con que el cliente filtra el catálogo; solo la traen los productos de comercios. */
  categoria?: string;
  descripcion: string;
  /** El género, la familia y las notas son datos de perfume: un producto de comercios no los trae. */
  genero?: Genero;
  familia?: FamiliaOlfativa;
  notas?: { salida: string; corazon: string; fondo: string };
  presentaciones: ReadonlyArray<{ etiqueta: string; precio: Precio }>;
}

/** Un producto de ejemplo de perfumes: con el género, la familia y las notas que el molde de perfumes pide. */
export type ProductoDeEjemploDePerfumes = ProductoDeEjemplo & Required<Pick<ProductoDeEjemplo, "genero" | "familia" | "notas">>;

function precio(monto: number, promocional: number | null = null): Precio {
  return { monto, desde: false, promocional, promocionHasta: null };
}

/**
 * Los seis productos con que nace un sitio de perfumes, para que su vista previa muestre un catálogo vivo, con siluetas (D49).
 * Dos tienen una promoción sin fecha, así las promociones tampoco nacen vacías. Los tres primeros nacen destacados.
 *
 * Las casas y los perfumes son inventados y se buscaron en la web antes de escribirlos (D71): un producto deja de ser de ejemplo
 * cuando tiene foto y un nombre distinto de estos, así que ningún cliente puede vender de verdad uno que se llame así. No repiten
 * ninguno de los 18 de demostración (`PRODUCTOS_DE_DEMOSTRACION`), que son productos de verdad del sitio de muestra.
 *
 * La casa, la descripción y las notas tampoco se publican tal cual en un producto que dejó de ser de ejemplo (D72): se comparan
 * por igualdad, así que las notas son combinaciones poco probables («Cedro, cuero y hoja de mburucuyá»), nunca una nota suelta que
 * un perfume de verdad lleve («Cedro»).
 */
export const PRODUCTOS_DE_EJEMPLO_PERFUMES: readonly ProductoDeEjemploDePerfumes[] = [
  {
    nombre: "Rocío de Monte",
    casa: "Taller Ñandutí",
    descripcion: "Floral verde y liviano, para usar de día.",
    genero: "femenino",
    familia: "floral",
    notas: { salida: "Pera verde, hoja de tilo y rocío", corazon: "Jazmín, azucena y flor de ceibo", fondo: "Almizcle blanco y palo santo claro" },
    presentaciones: [
      { etiqueta: "50 ml", precio: precio(47200) },
      { etiqueta: "100 ml", precio: precio(69400) },
    ],
  },
  {
    nombre: "Noche de Riacho",
    casa: "Destilería Pindó",
    descripcion: "Amaderado seco, para la noche.",
    genero: "masculino",
    familia: "amaderada",
    notas: { salida: "Pimienta negra, lima y junco", corazon: "Cedro, cuero y hoja de mburucuyá", fondo: "Vetiver, musgo y tierra de riacho" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(73900, 63700) }],
  },
  {
    nombre: "Lluvia en el Alero",
    casa: "Taller Ñandutí",
    descripcion: "Acuático y limpio, de todos los días.",
    genero: "unisex",
    familia: "acuatica",
    notas: { salida: "Lluvia de verano, limón y camalote", corazon: "Lavanda, menta y teja mojada", fondo: "Ámbar, maderas claras y barro" },
    presentaciones: [
      { etiqueta: "100 ml", precio: precio(58300, 49800) },
      { etiqueta: "Decant 10 ml", precio: precio(7900) },
    ],
  },
  {
    nombre: "Hoja de Pomelo",
    casa: "Taller Ñandutí",
    descripcion: "Cítrico fresco para el calor.",
    genero: "unisex",
    familia: "citrica",
    notas: { salida: "Pomelo rosado, bergamota y sal", corazon: "Hoja de naranjo y hoja de pomelo", fondo: "Cedro blanco y palo borracho" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(54600) }],
  },
  {
    nombre: "Brasa Lenta",
    casa: "Destilería Pindó",
    descripcion: "Ámbar y especias, de invierno.",
    genero: "masculino",
    familia: "oriental",
    notas: { salida: "Cardamomo, canela y brasa", corazon: "Ámbar, tabaco y quebracho", fondo: "Vainilla, benjuí y humo de leña" },
    presentaciones: [
      { etiqueta: "100 ml", precio: precio(81300) },
      { etiqueta: "Decant 5 ml", precio: precio(4600) },
    ],
  },
  {
    nombre: "Durazno al Sol",
    casa: "Destilería Pindó",
    descripcion: "Frutal y dulce, para regalar.",
    genero: "femenino",
    familia: "frutal",
    notas: { salida: "Durazno al sol, mandarina y lima", corazon: "Flor de azahar y flor de durazno", fondo: "Almizcle, vainilla y siesta de enero" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(52800) }],
  },
];
