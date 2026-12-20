import type { Precio } from "../../tipos";
import type { FamiliaOlfativa, Genero } from "../productos";

/**
 * Un producto de ejemplo de una plantilla (diseño del molde de perfumerías, sección 7): lo que el CMS guarda en la colección de
 * productos al crear el sitio, sin foto, con las claves del género y la familia. Lo guarda el hook de la plantilla
 * (`llenarConLaPlantilla`) como del cliente del sitio y con `deEjemplo` encendido.
 */
export interface ProductoDeEjemplo {
  nombre: string;
  casa: string;
  descripcion: string;
  genero: Genero;
  familia: FamiliaOlfativa;
  notas: { salida: string; corazon: string; fondo: string };
  presentaciones: ReadonlyArray<{ etiqueta: string; precio: Precio }>;
}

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
 */
export const PRODUCTOS_DE_EJEMPLO_PERFUMES: readonly ProductoDeEjemplo[] = [
  {
    nombre: "Rocío de Monte",
    casa: "Taller Ñandutí",
    descripcion: "Floral verde y liviano, para usar de día. Cambialo por uno de tus perfumes.",
    genero: "femenino",
    familia: "floral",
    notas: { salida: "Hojas verdes y pera", corazon: "Jazmín y azucena", fondo: "Almizcle blanco" },
    presentaciones: [
      { etiqueta: "50 ml", precio: precio(47200) },
      { etiqueta: "100 ml", precio: precio(69400) },
    ],
  },
  {
    nombre: "Noche de Riacho",
    casa: "Destilería Pindó",
    descripcion: "Amaderado seco, para la noche. Cambialo por uno de tus perfumes.",
    genero: "masculino",
    familia: "amaderada",
    notas: { salida: "Pimienta y lima", corazon: "Cedro y cuero", fondo: "Vetiver y musgo" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(73900, 63700) }],
  },
  {
    nombre: "Lluvia en el Alero",
    casa: "Taller Ñandutí",
    descripcion: "Acuático y limpio, de todos los días. Cambialo por uno de tus perfumes.",
    genero: "unisex",
    familia: "acuatica",
    notas: { salida: "Notas marinas y limón", corazon: "Lavanda y menta", fondo: "Ámbar y maderas claras" },
    presentaciones: [
      { etiqueta: "100 ml", precio: precio(58300, 49800) },
      { etiqueta: "Decant 10 ml", precio: precio(7900) },
    ],
  },
  {
    nombre: "Hoja de Pomelo",
    casa: "Taller Ñandutí",
    descripcion: "Cítrico fresco para el calor. Cambialo por uno de tus perfumes.",
    genero: "unisex",
    familia: "citrica",
    notas: { salida: "Pomelo y bergamota", corazon: "Hoja de naranjo", fondo: "Cedro" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(54600) }],
  },
  {
    nombre: "Brasa Lenta",
    casa: "Destilería Pindó",
    descripcion: "Ámbar y especias, de invierno. Cambialo por uno de tus perfumes.",
    genero: "masculino",
    familia: "oriental",
    notas: { salida: "Cardamomo y canela", corazon: "Ámbar y tabaco", fondo: "Vainilla y benjuí" },
    presentaciones: [
      { etiqueta: "100 ml", precio: precio(81300) },
      { etiqueta: "Decant 5 ml", precio: precio(4600) },
    ],
  },
  {
    nombre: "Durazno al Sol",
    casa: "Destilería Pindó",
    descripcion: "Frutal y dulce, para regalar. Cambialo por uno de tus perfumes.",
    genero: "femenino",
    familia: "frutal",
    notas: { salida: "Durazno y mandarina", corazon: "Flor de azahar", fondo: "Almizcle y vainilla" },
    presentaciones: [{ etiqueta: "100 ml", precio: precio(52800) }],
  },
];
