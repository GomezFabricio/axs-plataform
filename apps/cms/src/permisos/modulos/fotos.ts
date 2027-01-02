import type { Permiso } from "../tipos";

export const PERMISOS_FOTOS = [
  {
    clave: "fotos.ver",
    etiqueta: "Ver fotos",
    descripcion: "Ver la biblioteca de fotos en el panel.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "fotos.subir",
    etiqueta: "Subir fotos",
    descripcion: "Subir fotos nuevas a la biblioteca.",
    nivel: "clienta",
    requiere: ["fotos.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "fotos.editar",
    etiqueta: "Editar fotos",
    descripcion: "Cambiar los datos de una foto, como su descripción.",
    nivel: "clienta",
    requiere: ["fotos.ver", "clientas.ver"],
    reservado: false,
  },
  {
    clave: "fotos.borrar",
    etiqueta: "Borrar fotos",
    descripcion: "Eliminar fotos de la biblioteca.",
    nivel: "clienta",
    requiere: ["fotos.ver"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
