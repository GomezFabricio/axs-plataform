import type { PayloadRequest } from "payload";
import type { Clienta, Medio, Producto, Sitio, Video } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { PermisoDenegado } from "../../permisos/errores";
import { idDeRelacion } from "../../permisos/persona";
import { nombreDelSitio } from "./avisar";

/**
 * «Descargar mi contenido» (diseño de suscripciones y cobros, sección 14; D13, L16 del preflight): un JSON con los textos del sitio
 * publicado y del borrador, cada foto y video con su dirección pública, y los productos con todos sus campos (también los de decants:
 * `notasSimples`, `paraCuando`, `imagenDePrueba`). Un ZIP con los archivos necesitaría una dependencia: queda para después.
 *
 * - **Quién:** una persona con `cobros.ver` (la clienta puede descargar mientras su contenido esté guardado, también dada de baja), sobre
 *   un cliente que alcanza con su propio acceso (`overrideAccess: false` sobre `clientas`): uno de otro cliente y uno que no existe dan el
 *   mismo rechazo.
 * - **Qué no:** nada de otro cliente (cada lectura filtra por ese cliente, y la foto de un producto que no es suya no lleva dirección), ni
 *   cobros, ni la suscripción, ni las personas del panel, ni lo interno de cada fila (el cliente al que pertenece, la marca de ejemplo, la
 *   miniatura de un video).
 */

export const MENSAJE_DEL_CLIENTE_AJENO = "Ese cliente no es tuyo.";
export const MENSAJE_SIN_CLIENTE_PARA_DESCARGAR = "Elegí un cliente para descargar su contenido.";

/** Lo de cada fila que no es contenido del cliente: quién es su dueño y marcas internas del panel. */
const CAMPOS_INTERNOS = new Set(["clienta", "generacion", "deEjemplo"]);

/** Los campos de un producto que son una foto: van con su dirección. Cualquier otro campo nuevo del producto va tal cual. */
const FOTOS_DEL_PRODUCTO = ["imagen", "imagenDePrueba"] as const;

export interface FotoDescargada {
  id: number;
  url: string | null;
  textoAlternativo: string;
  nombreDelArchivo: string | null;
}

export interface VideoDescargado {
  id: number;
  url: string | null;
  nombre: string;
  nombreDelArchivo: string | null;
}

export interface ContenidoDescargado {
  cliente: { nombre: string; sitio: string };
  sitio: { publicado: Record<string, unknown> | null; borrador: Record<string, unknown> | null };
  fotos: FotoDescargada[];
  videos: VideoDescargado[];
  productos: Array<Record<string, unknown>>;
}

function sinLoInterno(fila: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fila).filter(([campo]) => !CAMPOS_INTERNOS.has(campo)));
}

/** El cliente, si quien pide lo alcanza con su propio acceso. Uno ajeno y uno que no existe dan el mismo rechazo. */
async function clienteQueAlcanza(req: PayloadRequest, clientaId: number): Promise<Clienta> {
  let clienta: Clienta | undefined;
  try {
    ({
      docs: [clienta],
    } = await req.payload.find({ collection: "clientas", where: { id: { equals: clientaId } }, limit: 1, depth: 0, overrideAccess: false, req }));
  } catch {
    clienta = undefined;
  }
  if (clienta === undefined) throw new PermisoDenegado(MENSAJE_DEL_CLIENTE_AJENO);
  return clienta;
}

async function sitioDe(req: PayloadRequest, clientaId: number): Promise<ContenidoDescargado["sitio"]> {
  const { docs } = await req.payload.find({
    collection: "sitios",
    where: { clienta: { equals: clientaId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const fila: Sitio | undefined = docs[0];
  if (fila === undefined) return { publicado: null, borrador: null };
  // La fila principal es lo publicado; el borrador es la última versión guardada (lo publicado, si no hay una más nueva).
  const borrador = await req.payload.findByID({ collection: "sitios", id: fila.id, draft: true, depth: 0, overrideAccess: true, req });
  return { publicado: fila._status === "published" ? sinLoInterno(fila) : null, borrador: sinLoInterno(borrador) };
}

async function fotosDe(req: PayloadRequest, clientaId: number): Promise<FotoDescargada[]> {
  const { docs } = await req.payload.find({ collection: "medios", where: { clienta: { equals: clientaId } }, sort: "id", pagination: false, depth: 0, overrideAccess: true, req });
  return docs.map((medio: Medio) => ({ id: medio.id, url: medio.url ?? null, textoAlternativo: medio.textoAlternativo, nombreDelArchivo: medio.filename ?? null }));
}

async function videosDe(req: PayloadRequest, clientaId: number): Promise<VideoDescargado[]> {
  const { docs } = await req.payload.find({ collection: "videos", where: { clienta: { equals: clientaId } }, sort: "id", pagination: false, depth: 0, overrideAccess: true, req });
  return docs.map((video: Video) => ({ id: video.id, url: video.url ?? null, nombre: video.nombre, nombreDelArchivo: video.filename ?? null }));
}

/** Un producto tal como se guardó, sin lo interno, con cada foto como su id y su dirección (solo las del mismo cliente la llevan). */
function productoDescargado(producto: Producto, fotos: ReadonlyMap<number, FotoDescargada>): Record<string, unknown> {
  const fila = sinLoInterno(producto);
  for (const campo of FOTOS_DEL_PRODUCTO) {
    const id = idDeRelacion(producto[campo]);
    if (id !== undefined) fila[campo] = { id, url: fotos.get(id)?.url ?? null };
  }
  return fila;
}

async function productosDe(req: PayloadRequest, clientaId: number, fotos: readonly FotoDescargada[]): Promise<Array<Record<string, unknown>>> {
  const { docs } = await req.payload.find({ collection: "productos", where: { clienta: { equals: clientaId } }, sort: "id", pagination: false, depth: 0, overrideAccess: true, req });
  const porId = new Map(fotos.map((foto) => [foto.id, foto]));
  return docs.map((producto) => productoDescargado(producto, porId));
}

/** El contenido del cliente para descargar (ver arriba). Pide `cobros.ver` y que quien pide alcance a ese cliente. */
export async function contenidoParaDescargar(req: PayloadRequest, clientaId: number): Promise<ContenidoDescargado> {
  await exigir(req, "cobros.ver");
  const clienta = await clienteQueAlcanza(req, clientaId);
  const fotos = await fotosDe(req, clienta.id);
  return {
    cliente: { nombre: clienta.nombre, sitio: nombreDelSitio(clienta) },
    sitio: await sitioDe(req, clienta.id),
    fotos,
    videos: await videosDe(req, clienta.id),
    productos: await productosDe(req, clienta.id, fotos),
  };
}
