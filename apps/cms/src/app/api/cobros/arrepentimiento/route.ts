import { getPayload } from "payload";
import type { Payload } from "payload";
import configPromise from "@payload-config";
import { NextResponse, after } from "next/server";
import type { NextRequest } from "next/server";
import { PedidoDeArrepentimientoSchema, leerCuerpoConTope } from "@axs/cms-client";
import type { PedidoDeArrepentimiento } from "@axs/cms-client";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import type { DependenciasDeCobros } from "@/cobros/puertos";
import { LIMITE_POR_PAR, TOPE_DE_TODOS_LOS_PEDIDOS, claveDelPar, pedirArrepentimientoSinSesion } from "@/cobros/servicios/arrepentimientoSinSesion";
import { origenDelSitioDeAxs } from "@/cobros/servicios/avisar";
import { CLAVE_PARA_TODOS, direccionDeConfianza } from "@/cobros/servicios/direccion";
import { respuestaDeDemasiadasSolicitudes } from "@/cobros/servicios/limites";
import {
  MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO,
  MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO,
  MENSAJE_DEL_PEDIDO_QUE_NO_ENTRO,
  MENSAJE_DE_DEMASIADOS_PEDIDOS,
} from "@/cobros/textos";
import { consultarRateLimit } from "@/lib/rateLimit";
import type { ResultadoRateLimit } from "@/lib/rateLimit";
import { respuestaConPagina } from "./pagina";

/**
 * POST /api/cobros/arrepentimiento (y su OPTIONS)
 *
 * El botón de arrepentimiento sin sesión (diseño de suscripciones y cobros, sección 14; D55, D64, D65): `{ correo, sitio }`. Público, sin
 * sesión y sin cookies. Responde **siempre** `Recibimos tu pedido. Te mandamos un correo con el código del trámite.`, coincida o no con una
 * suscripción, y el trabajo (buscar la suscripción, guardar el pedido, mandar el correo) corre con `after()`, cuando la respuesta ya salió:
 * ni el cuerpo ni la demora dicen si un correo o un sitio existen. No da de baja nada: eso lo hace el enlace del correo.
 *
 * - **Dos formas de cuerpo.** `application/json` (el botón con JavaScript, `pedirArrepentimiento` de `cms-client`) responde JSON;
 *   `application/x-www-form-urlencoded` (el `<form method="post">` sin JavaScript, D65) responde una página mínima con el mismo mensaje y un
 *   enlace de vuelta al sitio de Axs. Otra cosa, 415. Las dos validan igual y cuentan para el mismo límite.
 * - **CORS** (D64) solo para el origen de `URL_DEL_SITIO_DE_AXS`: `Access-Control-Allow-Origin` con ese origen exacto, `POST`,
 *   `Content-Type` y sin `Access-Control-Allow-Credentials`. Otro origen no recibe la cabecera. `OPTIONS` no cuenta para el límite.
 * - **Límite** (DP11, D54): 5 por hora por dirección de confianza (`direccionDeConfianza`), con el prefijo `cobros:arrepentimiento:`. Sin
 *   una dirección de confianza (sin `PROXIES_DE_CONFIANZA`, la misma clave para todos), 5 por hora por par de correo y sitio
 *   (`cobros:arrepentimiento:par:<huella del par>`, contado después de validar) y 300 por hora para todos como respaldo
 *   (`cobros:arrepentimiento:todos`, contado antes de leer el cuerpo): así nadie deja el botón en 429 para el resto (ronda 1).
 * - Un pedido que no valida: 400 sin detalle con JSON; con el formulario, la página con lo que falta en cada campo.
 */

const PREFIJO_DEL_LIMITE = "cobros:arrepentimiento:";
const LIMITE = { tope: 5, ventanaMs: 3_600_000 } as const;
const BYTES_MAXIMOS_DEL_PEDIDO = 4 * 1024;

const SIN_CACHE = { "Cache-Control": "no-store" };
const PEDIDO_NO_VALIDO = { error: "Pedido no válido" };
const NOMBRE = "POST /api/cobros/arrepentimiento";

type FormaDelCuerpo = "json" | "formulario";

function formaDelCuerpo(tipo: string | null): FormaDelCuerpo | null {
  const medio = (tipo ?? "").split(";")[0]?.trim().toLowerCase();
  if (medio === "application/json") return "json";
  if (medio === "application/x-www-form-urlencoded") return "formulario";
  return null;
}

/** Las cabeceras de CORS si el pedido viene del sitio de Axs; si no, ninguna. `Vary: Origin` siempre: la respuesta depende del origen. */
function cabecerasDeCors(req: NextRequest, preflight = false): Record<string, string> {
  const origen = origenDelSitioDeAxs();
  const pide = req.headers.get("origin");
  if (origen === null || pide !== origen) return { Vary: "Origin" };
  return {
    Vary: "Origin",
    "Access-Control-Allow-Origin": origen,
    ...(preflight ? { "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600" } : {}),
  };
}

function conCabeceras<T extends Response>(respuesta: T, cabeceras: Record<string, string>): T {
  for (const [nombre, valor] of Object.entries(cabeceras)) respuesta.headers.set(nombre, valor);
  return respuesta;
}

/** Lo que dice la página de un formulario que no validó: un mensaje por campo, sin el detalle de Zod. */
function mensajesDeLosCampos(error: { issues: readonly { path: readonly PropertyKey[] }[] }): string[] {
  const campos = new Set(error.issues.map((problema) => String(problema.path[0])));
  return (["correo", "sitio"] as const).filter((campo) => campos.has(campo)).map((campo) => MENSAJES_DE_LOS_CAMPOS_DEL_ARREPENTIMIENTO[campo]);
}

/** El pedido corre después de responder; si falla, una línea con el nombre del error y nada del pedido. */
function pedirDespues(payload: Payload, pedido: PedidoDeArrepentimiento, deps: DependenciasDeCobros): void {
  const tarea = async (): Promise<void> => {
    try {
      await pedirArrepentimientoSinSesion(payload, pedido, deps);
    } catch (error) {
      payload.logger.error({ error: error instanceof Error ? error.name : "error desconocido" }, `[${NOMBRE}] no se pudo atender el pedido.`);
    }
  };
  try {
    after(tarea);
  } catch {
    // Sin una petición de Next (un comando): corre igual, sin esperarlo.
    void tarea();
  }
}

export function OPTIONS(req: NextRequest): NextResponse {
  return new NextResponse(null, { status: 204, headers: { ...SIN_CACHE, ...cabecerasDeCors(req, true) } });
}

export async function POST(req: NextRequest): Promise<Response> {
  const cors = cabecerasDeCors(req);
  const forma = formaDelCuerpo(req.headers.get("content-type"));
  if (forma === null) return NextResponse.json({ error: "El pedido tiene que ser JSON o un formulario" }, { status: 415, headers: { ...SIN_CACHE, ...cors } });
  const comoJson = forma === "json";
  const pagina = (parrafos: string[], estado: number, cabeceras: Record<string, string> = {}): Response =>
    respuestaConPagina({ parrafos }, estado, { ...cors, ...cabeceras });

  try {
    const payload = await getPayload({ config: configPromise });
    const deps = dependenciasDeCobros(payload);
    const ahora = deps.reloj.ahora().getTime();

    const demasiadas = (limite: ResultadoRateLimit): Response => {
      const respuesta = respuestaDeDemasiadasSolicitudes(limite.reiniciaEn, ahora);
      if (comoJson) return conCabeceras(respuesta, cors);
      return pagina([MENSAJE_DE_DEMASIADOS_PEDIDOS], 429, { "Retry-After": respuesta.headers.get("Retry-After") ?? "3600" });
    };

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const sinDireccion = direccion === CLAVE_PARA_TODOS;
    const limite = sinDireccion
      ? consultarRateLimit(`${PREFIJO_DEL_LIMITE}todos`, ahora, TOPE_DE_TODOS_LOS_PEDIDOS)
      : consultarRateLimit(`${PREFIJO_DEL_LIMITE}${direccion}`, ahora, LIMITE);
    if (!limite.permitido) return demasiadas(limite);

    const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_PEDIDO);
    if (cuerpo.estado === "grande") {
      return comoJson ? NextResponse.json({ error: "El pedido es demasiado grande" }, { status: 413, headers: { ...SIN_CACHE, ...cors } }) : pagina([MENSAJE_DEL_PEDIDO_QUE_NO_ENTRO], 413);
    }
    let datos: unknown;
    if (comoJson) {
      try {
        datos = JSON.parse(cuerpo.texto);
      } catch {
        return NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: { ...SIN_CACHE, ...cors } });
      }
    } else {
      datos = Object.fromEntries(new URLSearchParams(cuerpo.texto));
    }
    const pedido = PedidoDeArrepentimientoSchema.safeParse(datos);
    if (!pedido.success) {
      return comoJson ? NextResponse.json(PEDIDO_NO_VALIDO, { status: 400, headers: { ...SIN_CACHE, ...cors } }) : pagina(mensajesDeLosCampos(pedido.error), 400);
    }

    if (sinDireccion) {
      const delPar = consultarRateLimit(`${PREFIJO_DEL_LIMITE}par:${claveDelPar(pedido.data)}`, ahora, LIMITE_POR_PAR);
      if (!delPar.permitido) return demasiadas(delPar);
    }

    pedirDespues(payload, pedido.data, deps);
    if (comoJson) return NextResponse.json({ mensaje: MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO }, { headers: { ...SIN_CACHE, ...cors } });
    return pagina([MENSAJE_DEL_PEDIDO_DE_ARREPENTIMIENTO], 200);
  } catch (error: unknown) {
    // Nunca el mensaje ni el pedido: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo recibir el pedido:`, error instanceof Error ? error.name : "error desconocido");
    return comoJson ? NextResponse.json({ error: "No se pudo recibir el pedido" }, { status: 500, headers: { ...SIN_CACHE, ...cors } }) : pagina([MENSAJE_DEL_PEDIDO_QUE_NO_ENTRO], 500);
  }
}
