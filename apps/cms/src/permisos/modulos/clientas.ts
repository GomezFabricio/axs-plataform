import type { Permiso } from "../tipos";

export const PERMISOS_CLIENTAS = [
  {
    clave: "clientas.ver",
    etiqueta: "Ver clientas",
    descripcion: "Ver los datos de las clientas a las que pertenece la persona.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "clientas.crear",
    etiqueta: "Crear clientas",
    descripcion: "Dar de alta una clienta nueva.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: false,
  },
  {
    clave: "clientas.editar",
    etiqueta: "Editar clientas",
    descripcion: "Cambiar los datos de una clienta, como su plan y el máximo de personas.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: false,
  },
  {
    clave: "clientas.borrar",
    etiqueta: "Borrar clientas (reservado)",
    descripcion: "Dar de baja una clienta. Sus personas quedan sin ninguna clienta asignada.",
    nivel: "plataforma",
    requiere: ["clientas.ver"],
    reservado: true,
  },
] as const satisfies readonly Permiso[];
