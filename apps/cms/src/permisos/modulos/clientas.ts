import type { Permiso } from "../tipos";

export const PERMISOS_CLIENTAS = [
  {
    clave: "clientas.ver",
    etiqueta: "Ver clientes",
    descripcion: "Ver los datos de los clientes a los que pertenece la persona.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "clientas.crear",
    etiqueta: "Crear clientes",
    descripcion: "Dar de alta un cliente nuevo.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: false,
  },
  {
    clave: "clientas.editar",
    etiqueta: "Editar clientes",
    descripcion: "Cambiar los datos de un cliente, como su plan y el máximo de personas.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: false,
  },
  {
    clave: "clientas.borrar",
    etiqueta: "Borrar clientes (reservado)",
    descripcion: "Dar de baja a un cliente. Sus personas quedan sin ningún cliente asignado.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: true,
  },
] as const satisfies readonly Permiso[];
