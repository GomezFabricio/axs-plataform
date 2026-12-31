import type { Precio } from "../../tipos";
import type { ProductoDeEjemplo } from "../perfumes/productosDeEjemplo";

/**
 * Los seis productos con que nace un sitio de comercios (diseño del molde de comercios, 5.4; DP8): una tienda de ropa y calzado de
 * Formosa, para que su vista previa muestre un catálogo vivo, con siluetas. Sin foto, como los de perfumes: la regla de la foto y la
 * de los productos de ejemplo dependen de eso. Dos tienen una promoción sin fecha, así las promociones tampoco nacen vacías, y los
 * tres primeros nacen destacados.
 *
 * Las marcas y los productos son inventados y se buscaron en la web antes de escribirlos, como los de perfumes (D71): un producto
 * deja de ser de ejemplo cuando tiene foto y un nombre distinto de estos, así que ningún cliente puede vender de verdad uno que se
 * llame así. No repiten ninguno de los diez de demostración (`PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS`) ni de los de otras plantillas.
 * Cubren lo que el molde tiene que mostrar: opciones de talle con el mismo precio y con otro, opciones de color, una marca que se
 * repite, un producto sin marca y uno con una sola opción sin nombre.
 *
 * Ni un dato de perfume: sin género, familia ni notas. La marca, la descripción y los demás textos se comparan por igualdad
 * (`textosDeEjemploDelProducto`), así que son combinaciones poco probables y un producto sin marca (`casa` vacía) no cuenta.
 */

function precio(monto: number, promocional: number | null = null): Precio {
  return { monto, desde: false, promocional, promocionHasta: null };
}

/** Las opciones de un producto, todas con el mismo precio. */
function opciones(etiquetas: readonly string[], valor: Precio): ProductoDeEjemplo["presentaciones"] {
  return etiquetas.map((etiqueta) => ({ etiqueta, precio: { ...valor } }));
}

export const PRODUCTOS_DE_EJEMPLO_COMERCIOS: readonly ProductoDeEjemplo[] = [
  {
    nombre: "Remera Siesta Larga",
    casa: "Taller Guaicurú",
    categoria: "Remeras",
    descripcion: "Algodón peinado, de manga corta y caída larga, para los días de calor.",
    presentaciones: opciones(["S", "M", "L"], precio(18700)),
  },
  {
    nombre: "Camisa Lino del Puerto",
    casa: "Taller Guaicurú",
    categoria: "Camisas",
    descripcion: "Lino liviano con cuello suelto, para usar abierta o abotonada.",
    presentaciones: [...opciones(["M", "L"], precio(41300)), ...opciones(["XL"], precio(42800))],
  },
  {
    nombre: "Zapatilla Tierra Colorada",
    casa: "Paso Formoseño",
    categoria: "Calzado",
    descripcion: "Lona gruesa y suela de goma con dibujo profundo, cómoda para caminar todo el día.",
    presentaciones: opciones(["39", "40", "41"], precio(64900, 57200)),
  },
  {
    nombre: "Bermuda Cañada Seca",
    casa: "Algodonera Clorinda",
    categoria: "Pantalones",
    descripcion: "Gabardina de algodón con cintura elástica y bolsillos al costado.",
    presentaciones: [...opciones(["40", "42"], precio(32600)), ...opciones(["44"], precio(33900))],
  },
  {
    nombre: "Gorra Mediodía",
    casa: "",
    categoria: "Accesorios",
    descripcion: "Visera curva de tela cruda con cierre ajustable atrás.",
    presentaciones: opciones([""], precio(12400, 10900)),
  },
  {
    nombre: "Mochila Riacho Negro",
    casa: "Paso Formoseño",
    categoria: "Accesorios",
    descripcion: "Lona impermeable con dos bolsillos laterales y un compartimiento para el cuaderno.",
    presentaciones: opciones(["Negra", "Verde oliva"], precio(48700)),
  },
];
