import { mkdir } from "fs/promises";
import path from "path";
import { APIError } from "payload";
import type { CollectionBeforeOperationHook, CollectionConfig } from "payload";
import { validateMimeType } from "payload/shared";
import { filtroDelEspacio } from "../panel/filtroDelEspacio";
import { ocultarSinPermiso } from "../permisos/acceso";
import {
  accesoArchivosDeClienta,
  asignarClientaDelArchivo,
  campoClientaDelArchivo,
  impedirBorrarArchivoEnUso,
  rechazarClientaFueraDelAlcance,
  rechazarTextoVacioAlReemplazar,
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

/** Subcarpeta de la de medios: esa carpeta ya es un volumen en el despliegue (D5). */
const CARPETA_DE_VIDEOS = path.join(process.env["MEDIA_DIR"] || "media", "videos");

/**
 * Crea la carpeta de videos si no existe. Corre al arrancar Payload (onInit en payload.config.ts).
 * Payload la crearía recién con el primer video aceptado, y como vive dentro de la carpeta de
 * fotos, una foto subida antes con el nombre `videos` ocuparía su lugar y ningún video se podría
 * subir más. Con la carpeta ya creada, Payload guarda esa foto con otro nombre.
 */
export async function crearCarpetaDeVideos(): Promise<void> {
  await mkdir(CARPETA_DE_VIDEOS, { recursive: true });
}

const MENSAJE_TIPO_NO_PERMITIDO = "El archivo tiene que ser un video MP4.";

/**
 * Al reemplazar el archivo de un video, Payload 3.93 borra el archivo anterior y escribe el nuevo
 * antes de validar el tipo que declaró el navegador (collections/operations/utilities/update.js).
 * Si ese tipo no está permitido, la edición se rechaza, pero el archivo publicado ya no existe y
 * el sitio queda con un video roto. Por eso el tipo declarado se revisa acá, antes de que Payload
 * toque el disco, con la misma comparación que usa Payload al validar. Corre en la edición por id
 * y en la edición en lote. En una subida nueva no hace falta: ahí el rechazo no deja rastros.
 */
const rechazarReemplazoConTipoNoPermitido: CollectionBeforeOperationHook = ({ operation, req }) => {
  if (operation !== "update" || !req.file) return;
  if (!validateMimeType(req.file.mimetype ?? "", TIPOS_VIDEO_PERMITIDOS)) {
    throw new APIError(MENSAJE_TIPO_NO_PERMITIDO, 400, undefined, true);
  }
};

export const Videos: CollectionConfig = {
  slug: "videos",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote (D14 del panel por espacios): las acciones en lote del panel arman
  // su `where` sin el filtro del espacio y actuarían sobre todas las clientas que la persona ve.
  // Payload las apaga en la lista y responde 403 a todo lote sin `overrideAccess`. Editar y borrar
  // por id sigue igual, y la subida en lote es una creación por archivo.
  disableBulkEdit: true,
  disableBulkDelete: true,
  labels: { singular: "Video", plural: "Videos" },
  upload: {
    staticDir: CARPETA_DE_VIDEOS,
    mimeTypes: TIPOS_VIDEO_PERMITIDOS,
    displayPreview: true,
  },
  admin: {
    useAsTitle: "nombre",
    // `filename` es la columna que dibuja la miniatura: con `useAsTitle` Payload no la muestra sola.
    defaultColumns: ["filename", "nombre", "clienta", "updatedAt"],
    hidden: ocultarSinPermiso("videos.ver"),
    // Solo presentación (DP14): el acceso lo deciden las reglas de `accesoArchivosDeClienta`.
    baseFilter: filtroDelEspacio("clienta"),
  },
  access: accesoArchivosDeClienta("videos"),
  hooks: {
    beforeOperation: [
      rechazarClientaFueraDelAlcance,
      rechazarTextoVacioAlReemplazar("nombre", "El nombre no puede quedar vacío."),
      rechazarReemplazoConTipoNoPermitido,
    ],
    beforeDelete: [
      // Un video usado en el sitio no se borra. El sitio guarda sus videos en campos `video`.
      impedirBorrarArchivoEnUso(
        "video",
        "Este video está en uso en el sitio. Primero hay que reemplazarlo en el contenido.",
      ),
    ],
    beforeChange: [asignarClientaDelArchivo],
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
