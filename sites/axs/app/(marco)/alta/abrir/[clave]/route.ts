import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { FORMA_DE_LA_CLAVE_DEL_ALTA, leerParametrosDelAlta, type ParametrosDelAlta } from "@axs/cms-client/claves";
import { opcionesDelCms } from "@/lib/cms";
import { NOMBRE_DE_LA_COOKIE_DEL_ALTA, opcionesDeLaCookie, vencimientoDeLaCookie } from "@/lib/alta/cookie";
import { leerElAlta } from "@/lib/alta/vistaViva";

/**
 * `GET /alta/abrir/<clave>`: el enlace que abre una vista previa recién creada (y el que le llega a quien Axs dio de alta). Guarda la clave
 * en la cookie `axs_alta` (DP6) y redirige con 303 a `/alta/<clave>`, conservando la periodicidad y el cupón que la persona traía. Nada más
 * viaja: ni el plan ni el rubro, que ya son de la vista previa.
 *
 * - Una clave con otra forma no se pregunta ni se guarda: la redirección lleva a la pantalla del enlace vencido.
 * - Si el CMS no reconoce la clave (404: vencida, pagada, descartada o inventada), tampoco deja cookie. Si no contesta, se guarda por la vida
 *   máxima de una vista previa: la clave acaba de crearse, y la pantalla de destino le dirá la verdad a quien la abra.
 * - La clave viaja al CMS solo en la cabecera `X-Clave-Del-Alta`. La redirección es relativa (`Location: /alta/<clave>`): detrás de un proxy
 *   inverso, la dirección que ve este servidor no es la de la persona. Nada se guarda en ninguna caché y el `Referrer-Policy` de `/alta/**` es
 *   `no-referrer`.
 */

function direccionDeLaVista(clave: string, parametros: ParametrosDelAlta): string {
  const consulta = new URLSearchParams();
  if (parametros.periodicidad !== undefined) consulta.set("periodicidad", parametros.periodicidad);
  if (parametros.cupon !== undefined) consulta.set("cupon", parametros.cupon);
  const texto = consulta.toString();
  return `/alta/${encodeURIComponent(clave)}${texto === "" ? "" : `?${texto}`}`;
}

function redirigir(direccion: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: direccion, "Cache-Control": "no-store" } });
}

export async function GET(pedido: NextRequest, { params }: { params: Promise<{ clave: string }> }): Promise<NextResponse> {
  const { clave } = await params;
  // `rubros` vacío: acá solo importan la periodicidad y el cupón; lo demás que traiga la dirección se descarta.
  const { parametros } = leerParametrosDelAlta(pedido.nextUrl.searchParams, []);
  const destino = direccionDeLaVista(clave, parametros);
  if (!FORMA_DE_LA_CLAVE_DEL_ALTA.test(clave)) return redirigir(destino);

  const lectura = await leerElAlta(clave, opcionesDelCms());
  if (lectura.tipo === "noVale") return redirigir(destino);

  const respuesta = redirigir(destino);
  const venceEl = lectura.tipo === "viva" ? lectura.resumen.venceEl : null;
  const vence = vencimientoDeLaCookie(venceEl, new Date());
  respuesta.cookies.set(NOMBRE_DE_LA_COOKIE_DEL_ALTA, clave, opcionesDeLaCookie(vence));
  return respuesta;
}
