import { getPayload } from "payload";
import configPromise from "@payload-config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { tieneFormaDeSlug } from "@/secciones/contrato/slug";
import { abrirVistaPrevia } from "@/secciones/vistaPrevia/abrir";

/**
 * GET /api/sitios/<slug>/abrir-vista-previa
 *
 * El botón «Vista previa» del panel apunta acá (`admin.preview` de `sitios`). Mira la sesión, firma un token de vista
 * previa nuevo para esa persona y ese sitio y redirige a `/vista-previa` del sitio con él. El token nace en el clic y
 * nunca queda escrito en el HTML del panel. Cualquier rechazo (sin sesión, sin permiso, otro cliente, sin sitio, sin
 * adónde mandarla) es el mismo 401 sin redirigir.
 */
type Parametros = { params: Promise<{ slug: string }> };

const NO_VALIDA = { error: "Vista previa no válida" };

/** La redirección lleva un token: nada la guarda ni la comparte, y el destino no se entera de dónde viene. */
const CABECERAS = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function GET(req: NextRequest, { params }: Parametros): Promise<NextResponse> {
  try {
    const { slug } = await params;
    if (!tieneFormaDeSlug(slug)) return NextResponse.json(NO_VALIDA, { status: 401, headers: CABECERAS });
    const payload = await getPayload({ config: configPromise });

    const direccion = await abrirVistaPrevia(payload, req.headers, slug, new Date());
    if (direccion === null) return NextResponse.json(NO_VALIDA, { status: 401, headers: CABECERAS });
    return new NextResponse(null, { status: 307, headers: { ...CABECERAS, Location: direccion } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error interno del servidor";
    console.error("[GET /api/sitios/[slug]/abrir-vista-previa]", message);
    return NextResponse.json({ error: "No se pudo abrir la vista previa" }, { status: 500, headers: CABECERAS });
  }
}
