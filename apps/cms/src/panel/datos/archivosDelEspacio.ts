import type { PayloadRequest, Where } from "payload";
import { puede } from "../../permisos/motor";
import { resolverPersona } from "../../permisos/persona";
import { whereDelEspacio } from "../filtroDelEspacio";
import { usosEnElSitio } from "../sitio";
import type { UsosEnElSitio } from "../sitio";

/**
 * Lo que lee la vista de fotos y videos (DP19): los archivos de la clienta del espacio, de las dos
 * bibliotecas juntas, con dónde se usa cada uno. Es presentación: se lee con el acceso de quien mira
 * (`overrideAccess: false`), así que lo que cada persona ve lo sigue decidiendo el acceso de `medios` y
 * `videos`; el espacio solo elige de qué clienta.
 */

export interface ArchivoDeLaBiblioteca {
  coleccion: "medios" | "videos";
  id: number;
  titulo: string;
  url: string;
  /** Las etiquetas de las secciones del sitio que usan el archivo; vacío si ninguna o si quien mira no ve el sitio. */
  enUso: string[];
  /** Cuándo se subió, en ISO. */
  creado: string;
}

/** El campo del sitio que guarda cada tipo de archivo (`imagen` para las fotos, `video` para los videos). */
const CAMPO_DEL_SITIO = { medios: "imagen", videos: "video" } as const;

/** Las dos bibliotecas, con el permiso que hace falta para verlas. */
const BIBLIOTECAS = [
  { coleccion: "medios", permiso: "fotos.ver" },
  { coleccion: "videos", permiso: "videos.ver" },
] as const;

type Coleccion = (typeof BIBLIOTECAS)[number]["coleccion"];

/** Los datos de un archivo que la lista necesita, vengan de la foto o del video. */
interface DocumentoDeArchivo {
  id: number;
  url?: string | null;
  filename?: string | null;
  createdAt: string;
  textoAlternativo?: string;
  nombre?: string;
}

/**
 * La dirección del archivo sin el origen: Payload la arma con `serverURL`, y el panel la pide desde el
 * mismo origen en que está abierto (en una vista previa, otro puerto), así que va relativa.
 */
function rutaDelArchivo(url: string | null | undefined): string {
  if (!url) return "";
  const { pathname, search } = new URL(url, "http://origen.invalido");
  return `${pathname}${search}`;
}

function aArchivo(coleccion: Coleccion, documento: DocumentoDeArchivo, usos: UsosEnElSitio): ArchivoDeLaBiblioteca {
  const titulo = (coleccion === "medios" ? documento.textoAlternativo : documento.nombre) ?? "";
  return {
    coleccion,
    id: documento.id,
    titulo: titulo === "" ? (documento.filename ?? "") : titulo,
    url: rutaDelArchivo(documento.url),
    enUso: usos(CAMPO_DEL_SITIO[coleccion], documento.id),
    creado: documento.createdAt,
  };
}

/** La clienta que nombra el filtro del espacio (`{ clienta: { equals: id } }`); sin filtro, ninguna. */
function idDeLaClientaDelFiltro(donde: Where | null): number | undefined {
  const condicion = donde?.["clienta"] as { equals?: unknown } | undefined;
  return typeof condicion?.equals === "number" ? condicion.equals : undefined;
}

/** La clienta del espacio vuelve con su slug: el sitio de cada clienta se busca por él. */
async function slugDeLaClienta(req: PayloadRequest, id: number): Promise<string | null> {
  // Sin acceso a propósito: el id sale de `espacioDeLaPeticion`, ya validado contra el alcance, y solo se
  // lee el slug; quien ve fotos no necesita `clientas.ver` para que se sepa en qué sitio se usan.
  const { docs } = await req.payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    select: { slug: true },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs[0]?.slug ?? null;
}

/**
 * Los archivos de la clienta del espacio, más nuevos primero (fotos y videos mezclados). Null fuera del
 * espacio de una clienta: en el espacio Axs no hay biblioteca. Una biblioteca que la persona no puede ver
 * (`fotos.ver`, `videos.ver`) no se lee. Quien no ve el sitio (`sitio.ver`) recibe todos los `enUso` vacíos.
 */
export async function archivosDelEspacio(req: PayloadRequest): Promise<ArchivoDeLaBiblioteca[] | null> {
  const donde = await whereDelEspacio(req, "clienta");
  const clienta = idDeLaClientaDelFiltro(donde);
  // Sin filtro no hay clienta: el espacio Axs, o sin sesión, o sin persona.
  if (donde === null || clienta === undefined) return null;

  const persona = await resolverPersona(req);
  const usos = await usosEnElSitio(req, await slugDeLaClienta(req, clienta));
  const porBiblioteca = await Promise.all(
    BIBLIOTECAS.filter(({ permiso }) => puede(persona, permiso)).map(async ({ coleccion }) => {
      const { docs } = await req.payload.find({
        collection: coleccion,
        where: donde,
        sort: "-createdAt",
        depth: 0,
        pagination: false,
        overrideAccess: false,
        req,
      });
      return (docs as DocumentoDeArchivo[]).map((documento) => aArchivo(coleccion, documento, usos));
    }),
  );

  // Más nuevos primero; a igual fecha, el id más alto (el que se subió después).
  return porBiblioteca.flat().sort((a, b) => b.creado.localeCompare(a.creado) || b.id - a.id);
}
