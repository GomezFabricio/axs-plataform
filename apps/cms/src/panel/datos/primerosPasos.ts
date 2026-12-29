import type { PayloadRequest } from "payload";
import { formatAdminURL } from "payload/shared";
import { pasosDelSitio, type Paso } from "../../altas/dominio/primerosPasos";
import { puede } from "../../permisos/motor";
import { resolverPersona } from "../../permisos/persona";
import { moldeDe } from "../../secciones/reglas/cadaGuardado";
import { armarContextoDePublicacion, contextoParaLaPersona } from "../../secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "../../secciones/reglas/publicacion";
import type { DestinosDeLosPasos } from "../primerosPasos";
import { RUTA_DE_PRIMEROS_PASOS, RUTA_DE_PRODUCTOS } from "../rutas";
import { rutaDelEditorDelSitio, sitioDeLaClienta } from "../sitio";

/**
 * Lo que lee «Primeros pasos» (diseño del alta con vista previa, sección 11) y la tarjeta del inicio. Se lee con el acceso de quien mira
 * (`sitioDeLaClienta`, `overrideAccess: false`): una persona solo ve los pasos del sitio que puede ver, así que ninguna ve los de otro
 * cliente. Los incumplimientos son los de publicación del último borrador, con el mismo contexto que la vista al costado
 * (`contextoParaLaPersona`): lo que dice acá es lo que diría el botón de publicar.
 */

export interface DatosDePrimerosPasos {
  pasos: Paso[];
  /** Cuántos pasos de los que se piden están hechos, y cuántos son. El opcional (el logo) no cuenta: no frena nada. */
  hechos: number;
  total: number;
  /** El sitio ya se publicó alguna vez: la tarjeta del inicio desaparece. */
  publicado: boolean;
  destinos: DestinosDeLosPasos;
  /** La pantalla de «Primeros pasos», con la ruta del panel por delante. */
  ruta: string;
}

/** Si alguna versión del sitio se publicó. Despublicarlo después no lo borra. Cuenta con el sitio que quien mira ya pudo leer. */
async function sePublicoAlgunaVez(req: PayloadRequest, idDelSitio: number): Promise<boolean> {
  const { totalDocs } = await req.payload.countVersions({
    collection: "sitios",
    where: { and: [{ parent: { equals: idDelSitio } }, { "version._status": { equals: "published" } }] },
    overrideAccess: true,
    req,
  });
  return totalDocs > 0;
}

/**
 * Los pasos del sitio de la clienta, para quien mira. `null` si la persona no puede editar el sitio (`sitio.editar`), si no hay sitio (o no
 * lo ve: el de otro cliente, sin `sitio.ver`) o si su molde no se conoce. No escribe nada.
 */
export async function datosDePrimerosPasos(req: PayloadRequest, idClienta: number): Promise<DatosDePrimerosPasos | null> {
  const persona = await resolverPersona(req);
  if (!persona || !puede(persona, "sitio.editar")) return null;
  const sitio = await sitioDeLaClienta(req, idClienta);
  const molde = sitio === null ? undefined : moldeDe(sitio.contenido.molde);
  if (sitio === null || molde === undefined) return null;

  const datos = sitio.contenido as unknown as Record<string, unknown>;
  const contexto = await contextoParaLaPersona(req, await armarContextoDePublicacion(req.payload, datos, req));
  const publicado = await sePublicoAlgunaVez(req, sitio.id);
  const pasos = pasosDelSitio(incumplimientosDePublicacion(datos, molde, contexto), { cabecera: sitio.contenido.cabecera ?? null, publicadoAlgunaVez: publicado }, molde);

  const adminRoute = req.payload.config.routes.admin;
  const pedidos = pasos.filter(({ opcional }) => !opcional);
  return {
    pasos,
    hechos: pedidos.filter(({ hecho }) => hecho).length,
    total: pedidos.length,
    publicado,
    destinos: {
      editor: rutaDelEditorDelSitio(formatAdminURL({ adminRoute, path: "" }), sitio),
      productos: puede(persona, "productos.ver") ? formatAdminURL({ adminRoute, path: RUTA_DE_PRODUCTOS }) : null,
    },
    ruta: formatAdminURL({ adminRoute, path: RUTA_DE_PRIMEROS_PASOS }),
  };
}

/** La tarjeta del inicio: el avance hasta la primera publicación. */
export interface TarjetaDePrimerosPasos {
  hechos: number;
  total: number;
  ruta: string;
}

/**
 * La tarjeta «Primeros pasos» del inicio de la clienta: `null` si la persona no edita el sitio, si no hay sitio o si ya se publicó (el avance
 * es hasta la primera publicación).
 */
export async function tarjetaDePrimerosPasos(req: PayloadRequest, idClienta: number): Promise<TarjetaDePrimerosPasos | null> {
  const datos = await datosDePrimerosPasos(req, idClienta);
  if (datos === null || datos.publicado) return null;
  return { hechos: datos.hechos, total: datos.total, ruta: datos.ruta };
}
