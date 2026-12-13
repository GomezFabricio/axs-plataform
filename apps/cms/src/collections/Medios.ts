import { APIError } from "payload";
import type { CollectionConfig } from "payload";
import {
  accesoArchivosDeClienta,
  asignarClientaDeLaEditora,
  campoClientaDelArchivo,
} from "./archivosDeClienta";

/** Recorre el contenido del sitio buscando algún campo `imagen` que apunte al medio. */
function usaMedio(valor: unknown, medioId: string | number): boolean {
  if (Array.isArray(valor)) return valor.some((item) => usaMedio(item, medioId));
  if (typeof valor !== "object" || valor === null) return false;
  return Object.entries(valor).some(([clave, hijo]) =>
    clave === "imagen" && (typeof hijo === "number" || typeof hijo === "string")
      ? String(hijo) === String(medioId)
      : usaMedio(hijo, medioId),
  );
}

/**
 * Upload collection de medios. Mapea a MedioSchema del DTO:
 * { url, textoAlternativo, ancho?, alto? }.
 * Las imágenes del sitio (global sitio-sabrina) son campos upload que apuntan acá;
 * la clienta las sube desde el panel.
 *
 * El aislamiento por clienta (acceso, campo `clienta` y el hook que se la asigna a la editora)
 * es el mismo que el de `videos` y vive en archivosDeClienta.ts.
 */

/** Formatos aceptados. SVG queda afuera: puede llevar scripts y se sirve desde el origen del CMS. */
export const TIPOS_IMAGEN_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export const Medios: CollectionConfig = {
  slug: "medios",
  upload: {
    // MEDIA_DIR permite que los tests guarden los archivos fuera del repo. Sin la variable, o con
    // la variable vacía (como la deja un compose o un .env sin valor), se usa "media".
    staticDir: process.env["MEDIA_DIR"] || "media",
    mimeTypes: TIPOS_IMAGEN_PERMITIDOS,
  },
  admin: {
    useAsTitle: "textoAlternativo",
  },
  access: accesoArchivosDeClienta,
  hooks: {
    beforeDelete: [
      // Una foto usada en el sitio no se borra: la base lo rechazaría (FK NOT NULL), pero
      // Payload ya habría eliminado el archivo del disco y el sitio quedaría con la imagen rota.
      async ({ req, id }) => {
        const sitio = await req.payload.findGlobal({ slug: "sitio-sabrina", depth: 0, req });
        if (usaMedio(sitio, id)) {
          throw new APIError(
            "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.",
            400,
            undefined,
            true,
          );
        }
      },
    ],
    beforeChange: [asignarClientaDeLaEditora],
  },
  fields: [
    {
      name: "textoAlternativo",
      type: "text",
      required: true,
      label: "Texto alternativo",
    },
    campoClientaDelArchivo("Clienta a la que pertenece este medio."),
  ],
};
