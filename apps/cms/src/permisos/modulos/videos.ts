import type { Permiso } from "../tipos";

export const PERMISOS_VIDEOS = [
  {
    clave: "videos.ver",
    etiqueta: "Ver videos",
    descripcion: "Ver la biblioteca de videos en el panel.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "videos.subir",
    etiqueta: "Subir videos",
    descripcion: "Subir videos nuevos a la biblioteca.",
    nivel: "clienta",
    requiere: ["videos.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "videos.editar",
    etiqueta: "Editar videos",
    descripcion: "Cambiar los datos de un video, como su descripción.",
    nivel: "clienta",
    requiere: ["videos.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "videos.borrar",
    etiqueta: "Borrar videos",
    descripcion: "Eliminar videos de la biblioteca.",
    nivel: "clienta",
    requiere: ["videos.ver"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
