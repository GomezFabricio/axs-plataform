import type { PayloadRequest } from "payload";
import { ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA } from "../../collections/cobros/Suscripciones";
import { clientaDelEspacio } from "../../panel/filtroDelEspacio";
import type { Suscripcion } from "../../payload-types";
import { exigir } from "../../permisos/acceso";
import { PermisoDenegado, ReglaIncumplida } from "../../permisos/errores";
import { dependenciasDeCobros } from "../proveedor";
import type { DependenciasDeCobros } from "../puertos";
import { completarLinkCortado } from "./cobroUnico";
import { MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE, completarDebitoCortado, pedirDebito, suscripcionTerminada } from "./iniciarSuscripcion";
import { MENSAJE_DEL_COBRO_AJENO } from "./transferencias";

/**
 * Pagar desde el panel de la clienta (diseño de suscripciones y cobros, secciones 8.5 y 11; D34, D47): «Pagar ahora» y «Cambiar el
 * medio de pago». Comprar una sección adicional es `comprarSeccionAdicional` (`cobroUnico.ts`).
 *
 * Opera una persona con `cobros.pagar`, sobre la suscripción del cliente del espacio en que está (`clientaDelEspacio`, que ya se validó
 * contra su alcance) y que alcanza con su propio acceso (`overrideAccess: false`): dos barreras, así una persona de un cliente nunca paga
 * ni cambia lo de otro. **Ningún monto llega de afuera:** el débito sale de la suscripción y el link, del cobro guardado. Los dos devuelven
 * el link de Mercado Pago al que va quien paga; lo que diga la vuelta del checkout no cambia nada (lo cambia el aviso).
 */

export const MENSAJE_SIN_CLIENTE_ELEGIDO_PARA_PAGAR = "Elegí un cliente para pagar su suscripción.";
export const MENSAJE_SIN_SUSCRIPCION = "Este cliente no tiene una suscripción para pagar.";
export const MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA = "Esta suscripción terminó: ya no se paga.";
export const MENSAJE_POR_TRANSFERENCIA = "Esta suscripción se paga por transferencia: avisá con «Ya transferí» cuando la hagas.";
export const MENSAJE_SOLO_DEBITO = "El medio de pago se cambia en una suscripción por débito automático.";
export const MENSAJE_SIN_PRIMER_PAGO = "Todavía no hay un primer pago: usá «Pagar ahora».";
export const MENSAJE_CON_LA_BAJA_PEDIDA = "Con la baja pedida, el medio de pago no se cambia.";
export const MENSAJE_SIN_NADA_QUE_PAGAR = "Ese cobro no tiene nada para pagar ahora.";

type Dependencias = Pick<DependenciasDeCobros, "proveedor" | "reloj">;

// Un tipo y no una interfaz: la respuesta de la ruta lo copia como un registro.
export type PagoPedido = {
  /** El link de Mercado Pago al que va quien paga. */
  urlDePago: string;
};

/** La suscripción viva del cliente del espacio, leída con el acceso de quien pide. */
async function suscripcionDelEspacio(req: PayloadRequest): Promise<Suscripcion> {
  const clientaId = await clientaDelEspacio({ req });
  if (clientaId === undefined) throw new PermisoDenegado(MENSAJE_SIN_CLIENTE_ELEGIDO_PARA_PAGAR);
  const { docs } = await req.payload.find({
    collection: "suscripciones",
    where: { and: [{ clienta: { equals: clientaId } }, { estado: { not_in: [...ESTADOS_DE_UNA_SUSCRIPCION_TERMINADA] } }] },
    limit: 1,
    depth: 0,
    overrideAccess: false,
    req,
  });
  const suscripcion = docs[0];
  if (suscripcion === undefined) throw new ReglaIncumplida(MENSAJE_SIN_SUSCRIPCION);
  return suscripcion;
}

/** Desde cuándo cobra un débito nuevo: desde `pagadoHasta`, o desde ahora si ya pasó (en la gracia, sección 8.5). */
function inicioDelDebitoNuevo(s: Suscripcion, ahora: Date): Date {
  const pagadoHasta = s.pagadoHasta == null ? null : new Date(s.pagadoHasta);
  return pagadoHasta !== null && pagadoHasta.getTime() > ahora.getTime() ? pagadoHasta : ahora;
}

/**
 * El link de un cobro único del cliente del espacio (el diseño o un extra que le cargó Axs): el que ya tiene, o el que completa si se
 * cortó (`completarLinkCortado`, la misma clave). Un cobro de otro cliente y uno que no existe dan el mismo rechazo.
 */
async function linkDeUnCobro(req: PayloadRequest, cobroId: number, deps: Dependencias): Promise<PagoPedido> {
  const clientaId = await clientaDelEspacio({ req });
  if (clientaId === undefined) throw new PermisoDenegado(MENSAJE_SIN_CLIENTE_ELEGIDO_PARA_PAGAR);
  let cobro;
  try {
    ({
      docs: [cobro],
    } = await req.payload.find({
      collection: "cobros",
      where: { and: [{ id: { equals: cobroId } }, { clienta: { equals: clientaId } }] },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      req,
    }));
  } catch {
    cobro = undefined;
  }
  if (cobro === undefined) throw new PermisoDenegado(MENSAJE_DEL_COBRO_AJENO);
  if (cobro.medio !== "mercadoPago" || cobro.concepto === "periodo" || cobro.estado !== "pendiente") {
    throw new ReglaIncumplida(MENSAJE_SIN_NADA_QUE_PAGAR);
  }
  if (cobro.venceEl != null && Date.parse(cobro.venceEl) < deps.reloj.ahora().getTime()) throw new ReglaIncumplida(MENSAJE_DEL_PEDIDO_QUE_YA_NO_VALE);
  const link = await completarLinkCortado(req.payload, cobroId, deps);
  if (link?.urlDePago === undefined) throw new ReglaIncumplida(MENSAJE_SIN_NADA_QUE_PAGAR);
  return { urlDePago: link.urlDePago };
}

/**
 * «Pagar ahora» (sección 11). Con `cobroId`, el link de ese cobro único. Sin él, el de la suscripción por débito automático: el débito
 * vigente si su link sirve, o el que se había cortado, completado con su misma clave (`completarDebitoCortado`). Si no queda ninguno que
 * sirva (Mercado Pago lo pausó o lo canceló), pide uno nuevo que empieza en `pagadoHasta`, o ahora si ya pasó. Una suscripción por
 * transferencia se paga con «Ya transferí».
 */
export async function pagarAhora(
  req: PayloadRequest,
  pedido: { cobroId?: number | undefined },
  deps: Dependencias = dependenciasDeCobros(req.payload),
): Promise<PagoPedido> {
  await exigir(req, "cobros.pagar");
  if (pedido.cobroId !== undefined) return linkDeUnCobro(req, pedido.cobroId, deps);

  const s = await suscripcionDelEspacio(req);
  const ahora = deps.reloj.ahora();
  if (suscripcionTerminada(s, ahora)) throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA);
  if (s.medio === "transferencia") throw new ReglaIncumplida(MENSAJE_POR_TRANSFERENCIA);
  if (s.medio !== "automatico") throw new ReglaIncumplida(MENSAJE_SIN_NADA_QUE_PAGAR);

  const vigente = await completarDebitoCortado(req.payload, s.id, deps);
  if (vigente !== null) return { urlDePago: vigente.urlDePago };
  const nuevo = await pedirDebito(req.payload, s.id, deps, { inicio: inicioDelDebitoNuevo(s, ahora) });
  return { urlDePago: nuevo.urlDePago };
}

function sinId(fila: NonNullable<Suscripcion["debitos"]>[number]): boolean {
  return fila.idDelDebito == null || fila.idDelDebito === "";
}

/**
 * «Cambiar el medio de pago» (sección 8.5, D34, D47): Mercado Pago cambia la tarjeta de un débito solo con un token del navegador, así que
 * se pide **otro débito** con `inicio` en `pagadoHasta` (o ahora, si está en la gracia) y `vigenteAlAutorizar`: el débito de antes sigue
 * cobrando hasta que la clienta autorice el nuevo, y ahí pasa a `cancelando` (lo hace el aviso de la autorización o la conciliación).
 *
 * Pedirlo dos veces devuelve el mismo: si ya hay un débito nuevo esperando la autorización, su link. Uno que se cortó se completa antes con
 * su misma clave.
 */
export async function cambiarMedioDePago(req: PayloadRequest, deps: Dependencias = dependenciasDeCobros(req.payload)): Promise<PagoPedido> {
  await exigir(req, "cobros.pagar");
  let s = await suscripcionDelEspacio(req);
  const ahora = deps.reloj.ahora();
  if (s.medio !== "automatico") throw new ReglaIncumplida(MENSAJE_SOLO_DEBITO);
  if (suscripcionTerminada(s, ahora)) throw new ReglaIncumplida(MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA);
  if (s.bajaPedidaEn != null) throw new ReglaIncumplida(MENSAJE_CON_LA_BAJA_PEDIDA);
  if (s.pagadoHasta == null) throw new ReglaIncumplida(MENSAJE_SIN_PRIMER_PAGO);

  if ((s.debitos ?? []).some((fila) => sinId(fila) && fila.estado !== "cancelado")) {
    // Un débito cortado se completa con su clave antes de pedir otro (D79): sin su id no se lo podría cancelar.
    await completarDebitoCortado(req.payload, s.id, deps);
    s = await req.payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true, req });
  }
  const esperando = (s.debitos ?? []).find((fila) => fila.vigente !== true && fila.estado === "pendiente" && Boolean(fila.urlDePago));
  if (esperando?.urlDePago) return { urlDePago: esperando.urlDePago };

  const nuevo = await pedirDebito(req.payload, s.id, deps, { inicio: inicioDelDebitoNuevo(s, ahora), vigenteAlAutorizar: true });
  return { urlDePago: nuevo.urlDePago };
}
