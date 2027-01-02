import { APIError, NotFound, createLocalReq, getPayload } from "payload";
import type { Payload, PayloadRequest } from "payload";
import configPromise from "@payload-config";
import { NextResponse, after } from "next/server";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import { leerCuerpoConTope } from "@axs/cms-client";
import { entregarSucesos } from "@/cobros/eventos";
import { esCambioDeCuentaSinConfirmar } from "@/cobros/credenciales/credenciales";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { ErrorDelProveedor, MENSAJE_PROVEEDOR_NO_RESPONDIO } from "@/cobros/puertos";
import type { DependenciasDeCobros } from "@/cobros/puertos";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import { consultarRateLimit } from "@/lib/rateLimit";
import { esPermisoDenegado, esReglaIncumplida } from "@/permisos/errores";

/**
 * Lo que comparten las rutas del panel de cobros (diseño de suscripciones y cobros, secciones 8.3, 11 y 14, DP7): las tres de las
 * transferencias (`informar`, `confirmar` y `rechazar`), las tres de pagar (`ahora`, `medio` y `seccion`), las tres de la baja (`baja`,
 * `baja/deshacer` y `arrepentimiento`) y las del panel de Axs (`axs/...`, sección 12). Cada una es un `POST` con un
 * cuerpo JSON que valida su esquema de Zod y llama a su servicio con la persona de la sesión. Los permisos los juzga el servicio
 * (`exigir`), no la ruta.
 *
 * - **Límite** de 30 pedidos por minuto por dirección de confianza (`direccionDeConfianza`, DP11, D54), con un prefijo por grupo
 *   (`cobros:transferencias:`, `cobros:pagar:`, `cobros:baja:` y `cobros:axs:`), antes de mirar la sesión.
 * - **Solo JSON:** un pedido sin `Content-Type: application/json`, 415, antes de mirar la sesión (un formulario de otra página no lo
 *   manda sin pasar por CORS).
 * - **Sin sesión**, 401. Un cuerpo de más de 4 KB, 413; uno que no es JSON o no cumple el esquema, 400. Lo que el esquema no nombra se
 *   descarta: ningún monto entra por el pedido.
 * - **Respuestas:** 200 con `{ ok: true }` y lo que devuelva el servicio (el link de pago); un permiso que falta, 403 con su mensaje; una regla del servicio, 400 con su mensaje; un cobro
 *   (o lo que nombre `noExiste`: las rutas de las altas lo usan) que no existe (solo lo ve quien alcanza todos), 404; Mercado Pago que no contesta o dice que no, 503 con
 *   `Mercado Pago no respondió. Probá de nuevo en unos minutos.`. Un token de otra cuenta de Mercado Pago que pide confirmación (D95),
 *   409 con `{ error, confirmar: true }`. Cualquier otra cosa, 500 sin el mensaje. Nada se guarda en caché.
 * - Después de responder, con `after()` de Next, entrega los sucesos que el cambio anotó (`suscripcionActivada` o
 *   `transferenciaRechazada`); si falla, o fuera de una petición de Next, los entrega la conciliación.
 */

export const PREFIJO_DE_LAS_TRANSFERENCIAS = "cobros:transferencias:";
export const PREFIJO_DE_PAGAR = "cobros:pagar:";
export const PREFIJO_DE_LA_BAJA = "cobros:baja:";
export const PREFIJO_DE_AXS = "cobros:axs:";
const LIMITE = { tope: 30, ventanaMs: 60_000 } as const;
/** Un pedido legítimo pesa unos 400 bytes (300 caracteres de texto con tildes): lo que pase de esto no es uno. */
const BYTES_MAXIMOS_DEL_PEDIDO = 4 * 1024;

const SIN_CACHE = { "Cache-Control": "no-store" };
const MENSAJE_DE_UN_COBRO_QUE_NO_EXISTE = "Ese cobro no existe.";
const PEDIDO_NO_VALIDO = { error: "Pedido no válido" };

/** Lo que hace la ruta con el pedido válido. Lo que devuelve va en la respuesta, junto a `ok`. */
export type AccionDelPanel<T> = (pedido: T, req: PayloadRequest, deps: DependenciasDeCobros) => Promise<void | Record<string, unknown>>;

/** El tipo de contenido es `application/json`, con o sin parámetros (`; charset=utf-8`). */
function esJson(tipo: string | null): boolean {
  return (tipo ?? "").split(";")[0]!.trim().toLowerCase() === "application/json";
}

function responder(cuerpo: unknown, status: number): NextResponse {
  return NextResponse.json(cuerpo, { status, headers: SIN_CACHE });
}

/** Lo que va después de responder: entregar los sucesos anotados. Fuera de una petición de Next `after` lanza: queda para la conciliación. */
function entregarDespues(payload: Payload, deps: DependenciasDeCobros, nombre: string): void {
  const tarea = async (): Promise<void> => {
    await entregarSucesos(payload, deps).catch((error: unknown) =>
      payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, `[${nombre}] no se pudieron entregar los sucesos: los entrega la conciliación.`),
    );
  };
  try {
    after(tarea);
  } catch {
    payload.logger.warn(`[${nombre}] sin una petición de Next: los sucesos los entrega la conciliación.`);
  }
}

export async function atenderPedidoDelPanel<T>(
  req: NextRequest,
  nombre: string,
  esquema: z.ZodType<T>,
  accion: AccionDelPanel<T>,
  prefijo: string = PREFIJO_DE_LAS_TRANSFERENCIAS,
  noExiste: string = MENSAJE_DE_UN_COBRO_QUE_NO_EXISTE,
): Promise<NextResponse> {
  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const ahora = deps.reloj.ahora().getTime();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const limite = consultarRateLimit(`${prefijo}${direccion}`, ahora, LIMITE);
    if (!limite.permitido) return respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora);

    // Un formulario de otra página del mismo sitio (los sitios genéricos viven en subdominios) puede mandar la cookie con `text/plain`, pero
    // no con `application/json` sin pasar por CORS: pedirlo cierra ese camino (ronda 1 de la tarea 20).
    if (!esJson(req.headers.get("content-type"))) return responder({ error: "El pedido tiene que ser JSON" }, 415);

    const { user } = await payload.auth({ headers: req.headers });
    if (!user) return responder({ error: "Iniciá sesión para seguir." }, 401);

    const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_PEDIDO);
    if (cuerpo.estado === "grande") return responder({ error: "El pedido es demasiado grande" }, 413);
    let json: unknown;
    try {
      json = JSON.parse(cuerpo.texto);
    } catch {
      return responder(PEDIDO_NO_VALIDO, 400);
    }
    const pedido = esquema.safeParse(json);
    if (!pedido.success) return responder(PEDIDO_NO_VALIDO, 400);

    const resultado = await accion(pedido.data, await createLocalReq({ user }, payload), deps);
    entregarDespues(payload, deps, nombre);
    return responder({ ...(resultado ?? {}), ok: true }, 200);
  } catch (error: unknown) {
    // Por la marca y no por `instanceof`: un error que lanza un hook es de otra copia del módulo (D86).
    if (esPermisoDenegado(error)) return responder({ error: error.message }, 403);
    // Antes que la regla, de la que hereda: no es un error, es una pregunta que el panel le hace a quien guarda (D95).
    if (esCambioDeCuentaSinConfirmar(error)) return responder({ error: error.message, confirmar: true }, 409);
    if (esReglaIncumplida(error)) return responder({ error: error.message }, 400);
    if (error instanceof NotFound) return responder({ error: noExiste }, 404);
    // Mercado Pago no contestó o dijo que no: el pedido queda para reintentar con la misma clave (D58), y quien pide puede volver a probar.
    if (error instanceof ErrorDelProveedor) return responder({ error: MENSAJE_PROVEEDOR_NO_RESPONDIO }, 503);
    if (error instanceof APIError && error.status < 500) return responder(PEDIDO_NO_VALIDO, error.status);
    // Nunca el mensaje: solo el nombre del error.
    console.error(`[${nombre}] no se pudo atender el pedido:`, error instanceof Error ? error.name : "error desconocido");
    return responder({ error: "No se pudo atender el pedido" }, 500);
  }
}
