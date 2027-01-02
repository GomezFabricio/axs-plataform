import type { Permiso } from "../tipos";

export const PERMISOS_SITIO = [
  {
    clave: "sitio.ver",
    etiqueta: "Ver el contenido del sitio",
    descripcion: "Ver los textos y secciones del sitio en el panel.",
    nivel: "clienta",
    requiere: [],
    reservado: false,
  },
  {
    clave: "sitio.editar",
    etiqueta: "Editar el contenido del sitio",
    descripcion: "Cambiar los textos y secciones del sitio. Incluye ver las fotos y los videos para poder elegirlos.",
    nivel: "clienta",
    requiere: ["sitio.ver", "fotos.ver", "videos.ver"],
    reservado: false,
  },
] as const satisfies readonly Permiso[];
