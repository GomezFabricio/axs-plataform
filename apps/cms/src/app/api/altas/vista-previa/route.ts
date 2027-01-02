import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CABECERA_DEL_TOKEN_DEL_ALTA } from "@axs/cms-client";
import { leerTokenDelAlta } from "@/altas/dominio/tokenDeVista";
import { leerLaVistaDelAlta } from "@/altas/servicios/vistaPrevia";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { tieneFormaDeSlug } from "@/secciones/contrato/slug";
import { SIN_CACHE, respuestaDelEnlaceQueNoVale, respuestaSiPasoElLimiteDeLaClave, responderJson } from "../comun";

/**
 * GET /api/altas/vista-previa?slug=<slug del host> (con `X-Token-Del-Alta`)
 *
 * El borrador de un alta para que lo dibuje la aplicación genérica dentro del marco de la pantalla del enlace (diseño del alta con vista
 * previa, sección 8; D54, D59). La lee el servidor de esa aplicación, no el navegador: sin CORS, sin sesión y sin mirar `req.user`. El
 * token firmado (`firmarTokenDelAlta`, 30 minutos) va en la cabecera y nunca en la dirección.
 *
 * El CMS decide cada vez: la firma y el vencimiento del token, que el alta siga en `vistaPrevia` o `pagando` y vigente, que el sitio sea
 * el del alta y del cliente del alta, que la clave del token sea la de la huella de hoy y que el cliente tenga el `slug` del host. **Todo
 * lo que falla es el mismo 404 con el mismo cuerpo** (Foco 1). Arma el contenido como sistema y sin avisos ni advertencias. 120 por
 * minuto por alta: solo cuentan los pedidos con un token que vale, así uno inventado no llena el limitador.
 */

const NOMBRE = "GET /api/altas/vista-previa";

export async function GET(req: NextRequest): Promise<Response> {
  const cors: Record<string, string> = {};
  try {
    const token = req.headers.get(CABECERA_DEL_TOKEN_DEL_ALTA);
    const slug = req.nextUrl.searchParams.get("slug");
    const payload = await getPayload({ config: configPromise });
    const ahora = dependenciasDeCobros(payload).reloj.ahora();

    const datos = token === null ? null : leerTokenDelAlta(token, payload.secret, ahora);
    if (datos === null) return respuestaDelEnlaceQueNoVale(cors);

    const demasiadas = respuestaSiPasoElLimiteDeLaClave("vista", String(datos.alta), ahora.getTime(), cors);
    if (demasiadas !== null) return demasiadas;

    if (slug === null || !tieneFormaDeSlug(slug)) return respuestaDelEnlaceQueNoVale(cors);
    const contenido = await leerLaVistaDelAlta(payload, datos, slug, ahora);
    if (contenido === null) return respuestaDelEnlaceQueNoVale(cors);
    // Una vista es de una persona y de un momento: ningún intermediario la guarda, y el destino no se entera de dónde viene.
    return responderJson(contenido, 200, cors, { "Referrer-Policy": "no-referrer" });
  } catch (error: unknown) {
    // Nunca el mensaje ni el token: solo el nombre del error.
    console.error(`[${NOMBRE}] no se pudo leer la vista:`, error instanceof Error ? error.name : "error desconocido");
    return NextResponse.json({ error: "No se pudo leer la vista previa" }, { status: 500, headers: SIN_CACHE });
  }
}
