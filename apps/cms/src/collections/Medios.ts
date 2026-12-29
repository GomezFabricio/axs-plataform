import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook, CollectionConfig, PayloadRequest } from "payload";
import { filtroDelEspacio } from "../panel/filtroDelEspacio";
import { ocultarSinPermiso } from "../permisos/acceso";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";
import { puede } from "../permisos/motor";
import { resolverPersona } from "../permisos/persona";
import { lugaresDondeSeUsaLaFoto } from "../secciones/archivosEnUso";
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

export const MENSAJE_SOLO_AXS_DESMARCA = "Solo Axs puede desmarcar «Foto ilustrativa».";

/** Lo que dice la marca en el panel, y lo que escriben las reglas que la cuidan. */
const ROTULO_DE_LA_MARCA = "Foto ilustrativa (generada con IA o de un tercero)";

function mensajeDeFotoEnUso(lugar: string): string {
  return `Esta foto se usa en «${lugar}». Sacala de ahí antes de marcarla como ilustrativa.`;
}

/** Una persona del cliente no desmarca una foto: se juzga por el permiso `clientas.editar` y nunca por un rol (CLAUDE.md). */
async function exigirQueSoloAxsDesmarque(req: PayloadRequest, antes: unknown, despues: unknown): Promise<void> {
  if (antes !== true || despues === undefined || despues === true) return;
  if (!puede(await resolverPersona(req), "clientas.editar")) throw new PermisoDenegado(MENSAJE_SOLO_AXS_DESMARCA);
}

/**
 * Una foto que ya está en uso fuera de la foto 1 y de la foto del decant de un producto no se marca: una sección, la imagen al compartir o la foto de prueba
 * de un producto la mostrarían sin la leyenda que la marca promete (sección 16 del diseño). Dice el primer lugar. Se mira con
 * `overrideAccess`, así que quien no ve el sitio tampoco la marca. Lo que usa un sitio cuyo molde acepta las ilustrativas en todo el
 * sitio (el de decants, D8 del rediseño) no cuenta: `lugaresDondeSeUsaLaFoto` lo saltea.
 */
async function exigirQueNoEsteEnUso(req: PayloadRequest, id: number, antes: unknown, despues: unknown): Promise<void> {
  if (antes === true || despues !== true) return;
  const [lugar] = await lugaresDondeSeUsaLaFoto(req, id);
  if (lugar === undefined) return;
  throw new ValidationError({ errors: [{ message: mensajeDeFotoEnUso(lugar), path: "esIlustrativa" }], req }, req.t);
}

/**
 * Solo quien tiene `clientas.editar` (Axs) apaga la marca. Se juzga comparando lo guardado (`originalDoc`) con el resultado, en
 * cada guardado y para todos: el acceso de campo no corre con `overrideAccess: true`. El actor de sistema (la carga inicial) pasa:
 * el motor lo resuelve como una persona de Axs con todos los permisos.
 */
export const soloAxsDesmarcaLaIlustrativa: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation === "update") await exigirQueSoloAxsDesmarque(req, originalDoc?.["esIlustrativa"], data["esIlustrativa"]);
  return data;
};

export const noSeMarcaUnaFotoEnUso: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation === "update") await exigirQueNoEsteEnUso(req, Number(originalDoc?.["id"]), originalDoc?.["esIlustrativa"], data["esIlustrativa"]);
  return data;
};

/**
 * Las dos reglas de arriba, antes de que Payload toque el archivo cuando el pedido trae uno nuevo: al reemplazar el archivo,
 * Payload escribe el nuevo y borra el anterior antes de correr `beforeChange` (collections/operations/utilities/update.js:91 y
 * :153), así que un rechazo desde ahí dejaría el sitio con una foto sin archivo. Sin archivo nuevo no hace nada: lo juzgan los
 * hooks de `beforeChange`. Este hook corre antes del acceso, así que solo responde a quien podría editar esa foto (la lee con su
 * acceso y tiene `fotos.editar`): para el resto contesta el acceso, igual que sin este hook.
 */
export const juzgarLaMarcaAntesDeReemplazarElArchivo: CollectionBeforeOperationHook = async ({ args, operation, overrideAccess, req }) => {
  if (operation !== "update" || !req.file) return;
  const { data, id } = args as { data?: Record<string, unknown>; id?: number | string };
  const despues = data?.["esIlustrativa"];
  if (despues === undefined || id === undefined) return;
  const delSistema = overrideAccess === true || esActorDeSistema(req.user);
  if (!delSistema) {
    if (!req.user || !puede(await resolverPersona(req), "fotos.editar")) return;
  }
  const foto = await req.payload
    .findByID({ collection: "medios", id, depth: 0, overrideAccess: delSistema, req })
    .catch(() => null);
  if (!foto) return;
  await exigirQueSoloAxsDesmarque(req, foto.esIlustrativa, despues);
  await exigirQueNoEsteEnUso(req, foto.id, foto.esIlustrativa, despues);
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
  // Sin duplicar: la copia de una foto marcada nacería sin la marca (los hooks solo juzgan las ediciones), y así una persona del
  // cliente le sacaría la leyenda a una foto del fabricante sin ser de Axs. Subir de nuevo el mismo archivo no es lo mismo: esa
  // foto nace como cualquier foto nueva, y la marca la pone la carga o Axs.
  disableDuplicate: true,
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
      juzgarLaMarcaAntesDeReemplazarElArchivo,
    ],
    beforeDelete: [
      // Una foto usada en un sitio no se borra, en lo publicado ni en el último borrador (las
      // portadas de los reels y la imagen del SEO incluidas).
      impedirBorrarArchivoEnUso(
        "medios",
        "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.",
      ),
    ],
    beforeChange: [asignarClientaDelArchivo, soloAxsDesmarcaLaIlustrativa, noSeMarcaUnaFotoEnUso],
  },
  fields: [
    {
      name: "textoAlternativo",
      type: "text",
      required: true,
      label: "Texto alternativo",
    },
    {
      name: "esIlustrativa",
      type: "checkbox",
      label: ROTULO_DE_LA_MARCA,
      defaultValue: false,
      admin: {
        description:
          "Marcala si no es una foto real del producto: así se sabe qué fotos cambiar cuando lleguen las propias. En la mayoría de los sitios va solo como la foto de un producto, con una leyenda. Solo Axs puede sacarle la marca.",
      },
    },
    // `filename` lo suma Payload a toda colección de archivos; declararlo acá solo cambia cómo se dibuja su celda en la lista y en el
    // cajón de elegir una foto: la miniatura de siempre y, debajo, «Ilustrativa» si la foto está marcada (el resto del campo lo
    // pone Payload y no cambia el esquema).
    {
      name: "filename",
      type: "text",
      admin: { components: { Cell: "/src/panel/campos/CeldaDeFoto#CeldaDeFoto" } },
    },
    campoClientaDelArchivo("Cliente al que pertenece esta foto."),
  ],
};
