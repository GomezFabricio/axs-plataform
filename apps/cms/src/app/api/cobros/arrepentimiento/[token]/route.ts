import { createLocalReq, getPayload } from "payload";
import type { Payload } from "payload";
import configPromise from "@payload-config";
import { after } from "next/server";
import type { NextRequest } from "next/server";
import { entregarSucesos } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO } from "@/cobros/puertos";
import type { DependenciasDeCobros } from "@/cobros/puertos";
import {
  LIMITE_POR_ENLACE,
  TOPE_DE_TODOS_LOS_ENLACES,
  confirmarArrepentimiento,
  huellaDe,
  pedidoVigente,
} from "@/cobros/servicios/arrepentimientoSinSesion";
import { CLAVE_PARA_TODOS, direccionDeConfianza } from "@/cobros/servicios/direccion";
import { MENSAJE_DEL_ENLACE_QUE_NO_SIRVE, MENSAJE_DE_DEMASIADOS_PEDIDOS, MENSAJE_DE_LA_CONFIRMACION_QUE_NO_ENTRO } from "@/cobros/textos";
import { textosDeCobros } from "@/globals/Parametros";
import { consultarRateLimit } from "@/lib/rateLimit";
import { respuestaConPagina } from "../pagina";

/**
 * GET y POST /api/cobros/arrepentimiento/<token>
 *
 * El enlace del correo `arrepentimientoPedido` (diseño de suscripciones y cobros, sección 14; D55). El `GET` **no cambia nada**: muestra la
 * página con «Confirmar el arrepentimiento» (los textos de `paginaDelArrepentimiento` de los parámetros), porque los programas de correo
 * abren los enlaces para armar una vista previa. El `POST` (el botón de esa página) confirma: llama `confirmarArrepentimiento`, que gasta el
 * enlace y arrepiente la suscripción en el momento. Sin sesión y sin cookies.
 *
 * Un enlace usado, vencido o inventado responde lo mismo, 404 con «Este enlace ya no sirve. Pedí el arrepentimiento de nuevo.», sin ningún
 * dato del pedido. Si el servicio lo rechaza (la suscripción ya terminó o pasó el plazo), 409 con su mensaje. Si Mercado Pago no contesta,
 * 503 y el enlace sigue sirviendo. Límite: 20 por minuto por dirección de confianza, con el prefijo `cobros:arrepentimiento:enlace:`
 * (el token tiene 256 bits: el límite frena el ruido, no la adivinanza). Sin una dirección de confianza (la misma clave para todos), 10 por
 * minuto por la huella del token y 600 por minuto para todos como respaldo: nadie deja en 429 el enlace de otra persona (ronda 1).
 */

const PREFIJO_DEL_LIMITE = "cobros:arrepentimiento:enlace:";
const LIMITE = { tope: 20, ventanaMs: 60_000 } as const;

type Contexto = { params: Promise<{ token: string }> };

/** 429 con la página, o `null` si no pasó el límite. Cuentan el `GET` y el `POST`. */
function limitePasado(req: NextRequest, ahora: number, token: string): Response | null {
  const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
  let limite =
    direccion === CLAVE_PARA_TODOS
      ? consultarRateLimit(`${PREFIJO_DEL_LIMITE}todos`, ahora, TOPE_DE_TODOS_LOS_ENLACES)
      : consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora, LIMITE);
  if (limite.permitido && direccion === CLAVE_PARA_TODOS) limite = consultarRateLimit(`${PREFIJO_DEL_LIMITE}token:${huellaDe(token)}`, ahora, LIMITE_POR_ENLACE);
  if (limite.permitido) return null;
  const segundos = Math.max(1, Math.ceil((limite.reiniciaEn - ahora) / 1000));
  return respuestaConPagina({ parrafos: [MENSAJE_DE_DEMASIADOS_PEDIDOS] }, 429, { "Retry-After": String(segundos) });
}

function enlaceQueNoSirve(): Response {
  return respuestaConPagina({ parrafos: [MENSAJE_DEL_ENLACE_QUE_NO_SIRVE] }, 404);
}

function nombreDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

/** Los textos de la página, de los parámetros. */
async function textosDeLaPagina(payload: Payload) {
  return (await textosDeCobros(await createLocalReq({}, payload))).paginaDelArrepentimiento;
}

/** El arrepentimiento anotó `suscripcionDadaDeBaja` (el correo `arrepentimientoRecibido`): se entrega después de responder. */
function entregarDespues(payload: Payload, deps: DependenciasDeCobros): void {
  const tarea = async (): Promise<void> => {
    await entregarSucesos(payload, deps).catch((error: unknown) =>
      payload.logger.error({ error: nombreDelError(error) }, "[POST /api/cobros/arrepentimiento/<token>] no se entregaron los sucesos: los entrega la conciliación."),
    );
  };
  try {
    after(tarea);
  } catch {
    payload.logger.warn("[POST /api/cobros/arrepentimiento/<token>] sin una petición de Next: los sucesos los entrega la conciliación.");
  }
}

export async function GET(req: NextRequest, contexto: Contexto): Promise<Response> {
  try {
    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();
    const { token } = await contexto.params;
    const pasado = limitePasado(req, ahora.getTime(), token);
    if (pasado !== null) return pasado;

    if ((await pedidoVigente(payload, token, ahora)) === null) return enlaceQueNoSirve();
    const textos = await textosDeLaPagina(payload);
    return respuestaConPagina({ parrafos: [textos.explicacion], formulario: { accion: req.nextUrl.pathname, boton: textos.boton } }, 200);
  } catch (error: unknown) {
    // Nunca el token ni el mensaje: solo el nombre del error.
    console.error("[GET /api/cobros/arrepentimiento/<token>] no se pudo mostrar el enlace:", nombreDelError(error));
    return respuestaConPagina({ parrafos: [MENSAJE_DE_LA_CONFIRMACION_QUE_NO_ENTRO] }, 500);
  }
}

export async function POST(req: NextRequest, contexto: Contexto): Promise<Response> {
  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const { token } = await contexto.params;
    const pasado = limitePasado(req, deps.reloj.ahora().getTime(), token);
    if (pasado !== null) return pasado;

    const resultado = await confirmarArrepentimiento(payload, token, deps);
    if (resultado.estado === "noSirve") return enlaceQueNoSirve();
    if (resultado.estado === "rechazado") return respuestaConPagina({ parrafos: [resultado.mensaje] }, 409);
    entregarDespues(payload, deps);
    return respuestaConPagina({ parrafos: [(await textosDeLaPagina(payload)).hecho] }, 200);
  } catch (error: unknown) {
    if (error instanceof ErrorDelProveedor) return respuestaConPagina({ parrafos: [MENSAJE_PROVEEDOR_NO_RESPONDIO] }, 503);
    console.error("[POST /api/cobros/arrepentimiento/<token>] no se pudo confirmar:", nombreDelError(error));
    return respuestaConPagina({ parrafos: [MENSAJE_DE_LA_CONFIRMACION_QUE_NO_ENTRO] }, 500);
  }
}
