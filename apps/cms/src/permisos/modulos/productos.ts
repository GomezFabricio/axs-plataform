import type { Permiso } from "../tipos";

/**
 * Los productos del catálogo de un cliente (diseño del molde de perfumerías, sección 3). Editar incluye crear y borrar, y
 * pide ver las fotos para poder elegir la de cada producto.
 */
export const PERMISOS_PRODUCTOS = [
  {
    clave: "productos.ver",
    etiqueta: "Ver los productos",
    descripcion: "Ver el catálogo de productos en el panel.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "productos.editar",
    etiqueta: "Editar los productos",
    descripcion: "Crear, cambiar y borrar productos del catálogo. Incluye ver las fotos para poder elegir la de cada uno.",
    nivel: "clienta",
    requiere: ["productos.ver", "fotos.ver"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
