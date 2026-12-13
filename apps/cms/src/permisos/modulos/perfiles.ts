import type { Permiso } from "../tipos";

export const PERMISOS_PERFILES = [
  {
    clave: "perfiles.ver",
    etiqueta: "Ver perfiles",
    descripcion: "Ver los perfiles y los permisos que agrupan.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "perfiles.crear",
    etiqueta: "Crear perfiles (reservado)",
    descripcion: "Armar un perfil nuevo con los permisos que se elijan.",
    nivel: "plataforma",
    requiere: ["perfiles.ver"],
    reservado: true,
  },
  {
    clave: "perfiles.editar",
    etiqueta: "Editar perfiles (reservado)",
    descripcion: "Cambiar los permisos de un perfil existente.",
    nivel: "plataforma",
    requiere: ["perfiles.ver"],
    reservado: true,
  },
  {
    clave: "perfiles.borrar",
    etiqueta: "Borrar perfiles (reservado)",
    descripcion: "Eliminar un perfil que no esté protegido.",
    nivel: "plataforma",
    requiere: ["perfiles.ver"],
    reservado: true,
  },
] as const satisfies readonly Permiso[];
