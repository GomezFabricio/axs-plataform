import path from "path";
import type { CollectionConfig } from "payload";
import {
  accesoArchivosDeClienta,
  asignarClientaDeLaEditora,
  campoClientaDelArchivo,
  impedirBorrarArchivoEnUso,
} from "./archivosDeClienta";

/**
 * Upload collection de videos: los clips que muestra el sitio de la clienta. Va aparte de
 * `medios` para que cada biblioteca acepte un solo tipo de archivo (D2 en decisiones.md de la
 * pasarela de reels). Tiene el mismo aislamiento por clienta que `medios` (archivosDeClienta.ts).
 */

/**
 * Formatos aceptados: solo MP4, que se ve en todos los navegadores (D3). Payload mira el
 * contenido del archivo, así que un MOV no entra aunque se declare como MP4.
 */
export const TIPOS_VIDEO_PERMITIDOS = ["video/mp4"];

export const Videos: CollectionConfig = {
  slug: "videos",
  labels: { singular: "Video", plural: "Videos" },
  upload: {
    // Subcarpeta de la de medios: esa carpeta ya es un volumen en el despliegue (D5).
    staticDir: path.join(process.env["MEDIA_DIR"] || "media", "videos"),
    mimeTypes: TIPOS_VIDEO_PERMITIDOS,
  },
  admin: {
    useAsTitle: "nombre",
  },
  access: accesoArchivosDeClienta,
  hooks: {
    beforeDelete: [
      // Un video usado en el sitio no se borra. El sitio guarda sus videos en campos `video`.
      impedirBorrarArchivoEnUso(
        "video",
        "Este video está en uso en el sitio. Primero hay que reemplazarlo en el contenido.",
      ),
    ],
    beforeChange: [asignarClientaDeLaEditora],
  },
  fields: [
    {
      name: "nombre",
      type: "text",
      required: true,
      label: "Nombre",
    },
    campoClientaDelArchivo("Clienta a la que pertenece este video."),
  ],
};
