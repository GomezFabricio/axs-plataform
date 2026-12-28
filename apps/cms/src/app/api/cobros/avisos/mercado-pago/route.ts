import { getPayload } from "payload";
import type { Payload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { leerCuerpoConTope } from "@axs/cms-client";
import { BYTES_MAXIMOS_DEL_CUERPO } from "@/collections/cobros/AvisosDePago";
import { sinSecretos } from "@/cobros/adaptadores/mercadoPago/cliente";
import { DIFERENCIA_QUE_SE_ANOTA_MS } from "@/cobros/adaptadores/mercadoPago/firma";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { direccionDeConfianza } from "@/cobros/servicios/direccion";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { consultarRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";

/**
 * POST /api/cobros/avisos/mercado-pago
 *
 * Los avisos (webhooks) de Mercado Pago (diseño de suscripciones y cobros, sección 9; D28, D45, D54, D60):
 *
 * 1. **Límite solo a las firmas que fallan:** cada 401 cuenta para la dirección de confianza (`direccionDeConfianza`, sección 21);
 *    con 30 en un minuto, esa dirección recibe 429 sin verificar. Un aviso con firma válida nunca suma.
 * 2. **Tamaño:** un cuerpo de más de 16 KB, 413, sin verificar.
 * 3. **Firma** con el proveedor (`verificarAviso`, que es síncrona y no consulta nada): si no vale, 401 con el mismo cuerpo
 *    siempre, sin decir por qué, y una línea en el log sin el cuerpo. El `ts` nunca rechaza: si se aleja más de 10 minutos del
 *    reloj, solo se anota (D45).
 * 4. **Guardar** la fila `recibido` en su propia transacción (`guardarAviso`); repetido, no inserta. Si la base falla, 500 y Mercado
 *    Pago reintenta.
 * 5. **200** recién con la fila confirmada.
 *
 * La ruta nunca llama a Mercado Pago: procesar el aviso es de la tarea 12, que suma acá `after(() => procesarAvisosPendientes(...))`.
 * Nada de la firma ni de los secretos llega a un log: todo pasa por `sinSecretos()`.
 */

/** 30 firmas inválidas por minuto por dirección de confianza (DP11, D54). */
const LIMITE_DE_FIRMAS_INVALIDAS = { tope: 30, ventanaMs: 60_000 } as const;

/** El prefijo de los buckets de esta ruta: el limitador es uno solo para todas (M4 del preflight). */
const PREFIJO_DEL_LIMITE = "cobros:avisos:";

const SIN_CACHE = { "Cache-Control": "no-store" };

const RECIBIDO = { recibido: true };
const NO_VALIDO = { error: "Aviso no válido" };
const DEMASIADO_GRANDE = { error: "El aviso es demasiado grande" };
const DEMASIADAS = { error: "Demasiadas solicitudes" };
const NO_SE_PUDO = { error: "No se pudo guardar el aviso" };

/** Los valores que ningún log puede llevar, aunque aparezcan dentro de un mensaje de error. */
function secretosDelEntorno(): string[] {
  return [process.env["MP_ACCESS_TOKEN"] ?? "", process.env["MP_SECRETO_DE_AVISOS"] ?? ""];
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let payload: Payload | undefined;
  try {
    payload = await getPayload({ config: configPromise });
    const { proveedor, reloj } = dependenciasDeCobros(payload);
    const ahora = reloj.ahora();

    const direccion = direccionDeConfianza(req.headers, { PROXIES_DE_CONFIANZA: process.env["PROXIES_DE_CONFIANZA"] });
    const claveDelLimite = `${PREFIJO_DEL_LIMITE}${direccion}`;
    const limite = consultarRateLimit(claveDelLimite, ahora.getTime(), { ...LIMITE_DE_FIRMAS_INVALIDAS, contar: false });
    if (!limite.permitido) {
      const retryAfterSecs = Math.max(1, Math.ceil((limite.reiniciaEn - ahora.getTime()) / 1000));
      return NextResponse.json(DEMASIADAS, { status: 429, headers: { ...SIN_CACHE, "Retry-After": String(retryAfterSecs) } });
    }

    const cuerpo = await leerCuerpoConTope(req, BYTES_MAXIMOS_DEL_CUERPO);
    if (cuerpo.estado === "grande") return NextResponse.json(DEMASIADO_GRANDE, { status: 413, headers: SIN_CACHE });

    const aviso = proveedor.verificarAviso({ consulta: req.nextUrl.searchParams, cabeceras: req.headers, cuerpo: cuerpo.texto });
    if (aviso === null) {
      const cuenta = sumarAlRateLimit(claveDelLimite, ahora.getTime(), LIMITE_DE_FIRMAS_INVALIDAS);
      payload.logger.warn(
        sinSecretos({ restantes: cuenta.restantes }, secretosDelEntorno()) as object,
        "Aviso de Mercado Pago con la firma inválida: 401 y no se guarda.",
      );
      return NextResponse.json(NO_VALIDO, { status: 401, headers: SIN_CACHE });
    }

    const diferencia = aviso.diferenciaDeTs;
    if (diferencia !== undefined && diferencia !== null && diferencia > DIFERENCIA_QUE_SE_ANOTA_MS) {
      payload.logger.warn(
        sinSecretos({ diferenciaDeTsMs: diferencia, topico: aviso.topico, idDeLaPeticion: aviso.idDeLaPeticion }, secretosDelEntorno()) as object,
        "Aviso de Mercado Pago con el ts lejos del reloj: pasa igual y se anota (D45).",
      );
    }

    await guardarAviso(payload, aviso, ahora);
    return NextResponse.json(RECIBIDO, { headers: SIN_CACHE });
  } catch (error: unknown) {
    // Nunca el mensaje: el de la base puede traer valores del aviso. Solo el nombre del error, y también por `sinSecretos()`.
    const linea = sinSecretos({ error: error instanceof Error ? error.name : "error desconocido" }, secretosDelEntorno()) as object;
    const mensaje = "[POST /api/cobros/avisos/mercado-pago] no se pudo guardar el aviso.";
    if (payload === undefined) console.error(mensaje, linea);
    else payload.logger.error(linea, mensaje);
    return NextResponse.json(NO_SE_PUDO, { status: 500, headers: SIN_CACHE });
  }
}
