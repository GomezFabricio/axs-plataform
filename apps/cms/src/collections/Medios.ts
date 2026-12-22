import type { CollectionBeforeOperationHook, CollectionConfig } from "payload";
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
 * Upload collection de medios. Mapea a MedioSchema del DTO:
 * { url, textoAlternativo, ancho?, alto? }.
 * Las fotos de los sitios (colección `sitios`) son campos upload que apuntan acá;
 * la clienta las sube desde el panel.
 *
 * El aislamiento por clienta (acceso, campo `clienta` y los hooks que la asignan y la protegen) y
 * la protección de borrado de un archivo en uso son los mismos que los de `videos` y viven en
 * archivosDeClienta.ts.
 */

/** Formatos aceptados. SVG queda afuera: puede llevar scripts y se sirve desde el origen del CMS. */
export const TIPOS_IMAGEN_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** El ancho más grande con el que se guarda una foto, en píxeles. */
export const ANCHO_MAXIMO_DE_UNA_FOTO = 2000;

/**
 * El cajón «Editar imagen» del panel manda, al guardar, el recorte, el tamaño en píxeles y el punto de enfoque en la consulta
 * de la petición (`uploadEdits`), y manda el recorte aunque no se haya tocado (por defecto, la foto entera). Cuando hay recorte,
 * Payload guarda lo que sale de recortar en lugar de lo que sale del procesado de arriba: sin recorte cambiado deja los bytes
 * originales (con el GPS y el tamaño completo), con uno de verdad se salta el tope de 2000 píxeles, y el recorte corre sobre los
 * píxeles sin girar, así que una foto de teléfono en vertical sale de costado o falla. Acá se descartan el recorte y el tamaño
 * y queda el punto de enfoque, que Payload aplica sobre el procesado. `crop: false` solo esconde la herramienta del cajón
 * (el cajón igual manda el recorte entero), así que no alcanza por sí solo.
 */
export const descartarRecorteDeLaFoto: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (operation !== "create" && operation !== "update") return args;
  const ediciones: unknown = args.req?.query?.["uploadEdits"];
  if (ediciones && typeof ediciones === "object") {
    const e = ediciones as Record<string, unknown>;
    delete e["crop"];
    delete e["widthInPixels"];
    delete e["heightInPixels"];
  }
  return args;
};

export const Medios: CollectionConfig = {
  slug: "medios",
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
  upload: {
    // MEDIA_DIR permite que los tests guarden los archivos fuera del repo. Sin la variable, o con
    // la variable vacía (como la deja un compose o un .env sin valor), se usa "media".
    staticDir: process.env["MEDIA_DIR"] || "media",
    mimeTypes: TIPOS_IMAGEN_PERMITIDOS,
    // Cada foto pasa por sharp al subirla (necesita `sharp` en `buildConfig`): se achica a 2000 píxeles de ancho como mucho,
    // nunca se agranda, y se guarda sin sus metadatos (sharp los descarta y `withMetadata` queda apagado), así el lugar donde
    // la sacó el teléfono no llega al sitio (S3 de la revisión final de los proyectos 4 y 4b). Gira la foto según su EXIF antes.
    resizeOptions: { width: ANCHO_MAXIMO_DE_UNA_FOTO, withoutEnlargement: true },
    // Sin la herramienta de recortar en el cajón «Editar imagen»: queda el punto de enfoque (sus columnas ya existen). Ver
    // `descartarRecorteDeLaFoto`, que es la que garantiza que el recorte no llegue al guardado.
    crop: false,
    // La miniatura al elegir una foto ya subida (ver `defaultColumns`).
    displayPreview: true,
  },
  labels: { singular: "Foto", plural: "Fotos" },
  admin: {
    useAsTitle: "textoAlternativo",
    // `filename` es la columna que dibuja la miniatura: con `useAsTitle` Payload no la muestra sola.
    defaultColumns: ["filename", "textoAlternativo", "clienta", "updatedAt"],
    hidden: ocultarSinPermiso("fotos.ver"),
    // Solo presentación (DP14): el acceso lo deciden las reglas de `accesoArchivosDeClienta`.
    baseFilter: filtroDelEspacio("clienta"),
  },
  access: accesoArchivosDeClienta("fotos"),
  hooks: {
    beforeOperation: [
      descartarRecorteDeLaFoto,
      rechazarClientaFueraDelAlcance,
      rechazarTextoVacioAlReemplazar("textoAlternativo", "El texto alternativo no puede quedar vacío."),
    ],
    beforeDelete: [
      // Una foto usada en un sitio no se borra, en lo publicado ni en el último borrador (las
      // portadas de los reels y la imagen del SEO incluidas).
      impedirBorrarArchivoEnUso(
        "medios",
        "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.",
      ),
    ],
    beforeChange: [asignarClientaDelArchivo],
  },
  fields: [
    {
      name: "textoAlternativo",
      type: "text",
      required: true,
      label: "Texto alternativo",
    },
    campoClientaDelArchivo("Cliente al que pertenece esta foto."),
  ],
};
