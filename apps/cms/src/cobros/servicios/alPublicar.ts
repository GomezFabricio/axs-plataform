import { after } from "next/server";
import type { CollectionAfterChangeHook, Payload, PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { diasDeCobros } from "../../globals/Parametros";
import type { Suscripcion } from "../../payload-types";
import { peticionDelSistema } from "../../permisos/actorDeSistema";
import { idDeRelacion } from "../../permisos/persona";
import { efectoDeLaOperacion } from "../../secciones/publicacion";
import { calcularEstado, empiezaAlPublicar } from "../dominio/estados";
import { anotarSuceso, entregarSucesos } from "../eventos";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros } from "../puertos";
import { tomarOtroCandado } from "./candado";
import { agregarDebito } from "./debitos";
import { completarDebitoCortado, crearCobroDeTransferencia, quienOpera } from "./iniciarSuscripcion";
import { aSuscripcionParaEstado } from "./servicioDisponible";

/**
 * La suscripción a medida empieza cuando el sitio se publica (diseño de suscripciones y cobros, sección 8.2; D20, D47, D49, D53, D58; M3
 * del preflight). Axs crea antes la suscripción `pendiente`; la primera publicación del sitio fija `inicioDelServicio`, y desde ahí la
 * clienta tiene `diasDeGracia` días para autorizar el débito: si no, el sitio se pausa como cualquier impago.
 *
 * **En la transacción del guardado solo se escribe** (M3): `inicioDelServicio` y el estado que da el reloj, el débito `pedido` sin id
 * (con `agregarDebito`, la escritura de siempre de `debitos`, D47) o, por transferencia, el cobro del primer período, y el suceso
 * `suscripcionActivada` en `sucesos-pendientes`. Todo con el candado de la suscripción tomado en esa misma transacción: si la publicación
 * se deshace, no queda nada.
 *
 * **El proveedor se llama después de confirmar** (D49): con `after()` de `next/server`, que corre cuando la respuesta ya salió, se
 * completa el débito con `completarDebitoCortado` (la misma clave `<referencia>-<intento>`, D58; nunca otro débito) y se entregan los
 * sucesos. Fuera de una petición de Next (la carga inicial, un comando) `after` no existe: el débito queda `pedido` y lo completa la
 * conciliación, que también entrega el suceso. Si la publicación se deshizo, `completarDebitoCortado` no encuentra ningún débito cortado
 * y no llama a nadie.
 */

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

async function suscripcionVivaDe(req: PayloadRequest, clientaId: number): Promise<Suscripcion | null> {
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/** Ya hay un débito que puede cobrar (vigente y ni cancelándose ni cancelado): la publicación no agrega otro. */
function tieneUnDebitoVivo(s: Suscripcion): boolean {
  return (s.debitos ?? []).some((fila) => fila.vigente === true && fila.estado !== "cancelando" && fila.estado !== "cancelado");
}

/**
 * Lo que hace la primera publicación del sitio sobre la suscripción a medida del cliente, dentro de la transacción de `req` (la del
 * guardado). Sin una suscripción que empiece al publicar (genérica, cortesía, o ya empezada) no hace nada. `deps` puede llegar como una
 * función: así el proveedor se arma solo cuando hace falta (con `NODE_ENV=production` y sin secretos, armarlo lanza).
 */
export async function alPublicar(req: PayloadRequest, sitio: { id: number }, deps: Dependencias | (() => Dependencias)): Promise<void> {
  // El cliente del sitio se lee de la base: el `doc` del hook viene recortado por el `select` de quien guarda.
  const fila = (await req.payload.db.findOne({ collection: "sitios", where: { id: { equals: sitio.id } }, req })) as { clienta?: unknown; _status?: unknown } | null;
  const clientaId = idDeRelacion(fila?.clienta);
  if (clientaId === undefined || fila?._status !== "published") return;
  const viva = await suscripcionVivaDe(req, clientaId);
  if (viva === null || !empiezaAlPublicar(viva)) return;

  // El candado de la suscripción, en la transacción del guardado: un aviso, la conciliación o un pedido de débito esperan a que confirme.
  await tomarOtroCandado(req, viva.referencia);
  const s = await req.payload.findByID({ collection: "suscripciones", id: viva.id, depth: 0, overrideAccess: true, req });
  if (!empiezaAlPublicar(s)) return;

  const dependencias = typeof deps === "function" ? deps() : deps;
  const ahora = dependencias.reloj.ahora();
  const dias = await diasDeCobros(req);
  const inicioDelServicio = ahora.toISOString();
  const estado = calcularEstado(aSuscripcionParaEstado({ ...s, inicioDelServicio }, false), ahora, dias);
  const quien = quienOpera(req);
  const sistema = peticionDelSistema(req);

  await req.payload.update({
    collection: "suscripciones",
    id: s.id,
    data: {
      inicioDelServicio,
      ...(estado === s.estado
        ? {}
        : { estado, historial: [...(s.historial ?? []), { en: inicioDelServicio, de: s.estado, a: estado, porque: "Se publicó el sitio por primera vez.", quien }] }),
    },
    depth: 0,
    overrideAccess: true,
    req: sistema,
  });

  const pideDebito = s.medio === "automatico" && !tieneUnDebitoVivo(s);
  if (pideDebito) {
    const intento = (s.debitos ?? []).reduce((mayor, una) => Math.max(mayor, una.intento), 0) + 1;
    await agregarDebito(req, s.id, { intento, vigente: true });
  }
  if (s.medio === "transferencia") await crearCobroDeTransferencia(sistema, { ...s, inicioDelServicio }, ahora, quien);

  if (estado === "activa" && s.estado !== "activa") {
    await anotarSuceso(req, { tipo: "suscripcionActivada", clientaId, suscripcionId: s.id, primeraVez: s.pagadoHasta == null }, dependencias.reloj);
  }

  despuesDeConfirmar(req.payload, s.id, s.medio === "automatico", dependencias);
}

/**
 * Lo que va después de confirmar el guardado (M3, D49, D53): completar el débito pedido con su misma clave y entregar los sucesos. Va en
 * `after()` de Next. Un error de cualquiera de los dos no se pierde: el débito queda `pedido` y el suceso sin entregar, y los dos los
 * retoma la conciliación. Fuera de una petición de Next `after` lanza: se deja todo para la conciliación.
 */
function despuesDeConfirmar(payload: Payload, suscripcionId: number, completarDebito: boolean, deps: Dependencias): void {
  const anotar = (error: unknown, mensaje: string) =>
    payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, mensaje);
  const tarea = async (): Promise<void> => {
    if (completarDebito) {
      await completarDebitoCortado(payload, suscripcionId, deps).catch((error: unknown) =>
        anotar(error, "[al publicar] no se pudo pedir el débito del sitio a medida: queda pedido y lo completa la conciliación."),
      );
    }
    await entregarSucesos(payload, deps).catch((error: unknown) => anotar(error, "[al publicar] no se pudieron entregar los sucesos de cobro: los entrega la conciliación."));
  };
  try {
    after(tarea);
  } catch {
    payload.logger.warn("[al publicar] sin una petición de Next: el débito del sitio a medida queda pedido y lo completa la conciliación.");
  }
}

/**
 * El `afterChange` de `sitios`: cuando la operación deja el sitio publicado, `alPublicar`. Lo decide el efecto que anotó `anotarEfecto`
 * en el `beforeOperation` (DP10), no el `data`: un borrador no empieza nada. Corre en la transacción del guardado.
 */
export const alPublicarElSitio: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (efectoDeLaOperacion(req) !== "publica") return doc;
  await alPublicar(req, doc as { id: number }, () => dependenciasDeCobros(req.payload));
  return doc;
};
